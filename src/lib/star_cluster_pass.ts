// The star cluster on the card (star_cluster.ts; programs in star_cluster_shaders.ts): its GPU state and a frame's
// draws.
//
// All is made by the first frame that shows a cluster, the dust's volume by the first with dust. A frame marches the
// dust and draws the stars, brightest first, into a light of their own, and joins it with the field's trails in the layer
// the composite reads in the trails' stead (body_layer.ts). Where something stands at the centre, both once more up to the
// plane through it: what lies before that goes into the bodies' near layer.

import { LAID, LEFT, NEVER, createViewSets, type BodyCamera, type BodyLayers, type BodyPass } from './body_layer'
import { SKY_ROWS, STAR_SIZE, STAR_SPREAD, TELESCOPE_READS, TELESCOPE_SPREAD } from './composite_sky'
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put3, put4, rowUniforms, setUniform1f, setUniform2f } from './gl_uniforms'
import { CLUSTER_KINDS, CLUSTER_STARS_MOST, kingWithin, type ClusterFrame } from './star_cluster'
import {
  CLUSTER_ROWS, CLUSTER_VOLUME, clusterDustFragmentShaderSource, clusterDustVertexShaderSource, clusterJoinFragmentShaderSource, clusterJoinVertexShaderSource,
  clusterStarFragmentShaderSource, clusterStarVertexShaderSource, clusterVolumeFragmentShaderSource
} from './star_cluster_shaders'
import { SCREEN_GAMMA } from './shift_light'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { SUPERNOVA_VERTEX } from './supernova_glsl'
import { ARRAY_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

export const CLUSTER_PROGRAMS = ['volume', 'dust', 'stars', 'join'] as const
export type ClusterBuilds = Record<typeof CLUSTER_PROGRAMS[number], ProgramBuild | null>
export type ClusterBuilt = Record<typeof CLUSTER_PROGRAMS[number], WebGLProgram>

export function startClusterPrograms (gl: WebGL2RenderingContext): ClusterBuilds {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return {
    volume: startProgram(gl, SUPERNOVA_VERTEX, clusterVolumeFragmentShaderSource, quad),
    dust: startProgram(gl, clusterDustVertexShaderSource, clusterDustFragmentShaderSource, quad),
    stars: startProgram(gl, clusterStarVertexShaderSource, clusterStarFragmentShaderSource, {}),
    join: startProgram(gl, clusterJoinVertexShaderSource, clusterJoinFragmentShaderSource, quad)
  }
}

// The least step of the picture a star's edge may leave, a level of 255
const SEEN_STEP = 1 / 255
// The Milky Way dust's albedo in the green (Draine 2003)
const GRAINS_THROW = 0.67
// The level a star's halo fills up to, in light and as the picture shows it (telescopeStar, the green)
const HALO_LIGHT = 0.42
const HALO_SHOWN = HALO_LIGHT ** (1 / SCREEN_GAMMA)
// The light under which nothing of a star shows on the picture
const leastSeen = ({ clusterRange }: ClusterFrame) => SEEN_STEP * Math.asinh(clusterRange) / clusterRange
// No light, all the light behind let by
const DARK = new Float32Array([0, 0, 0, 1])

function createClusterPass (gl: WebGL2RenderingContext, built: ClusterBuilt) {
  const views = createViewSets(
    () => ({ light: null as WebGLTexture | null, buffers: [gl.createFramebuffer(), gl.createFramebuffer()], layers: 0, width: 0, height: 0 }),
    ({ light }) => {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.clusterLight)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, light)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    })
  let kept = views.sets[0]
  function size ({ width, height, second }: BodyCamera, layers: number) {
    kept = views.take(second)
    if (width === kept.width && height === kept.height && layers <= kept.layers) return
    kept.layers = layers
    kept.width = width
    kept.height = height
    gl.deleteTexture(kept.light)
    kept.light = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.clusterLight)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, kept.light)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, width, height, layers)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    for (let layer = 0; layer < layers; layer++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, kept.buffers[layer])
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept.light, 0, layer)
    }
  }

  const samplers = { u_clusterRays: ARRAY_UNITS.clusterLight, u_clusterNoise: VOLUME_UNITS.clusterNoise, u_trails: TEXTURE_UNITS.scene }
  const uniformsOf = (program: WebGLProgram) => {
    gl.useProgram(program)
    for (const [name, unit] of Object.entries(samplers)) gl.uniform1i(gl.getUniformLocation(program, name), unit)
    return {
      ...rowUniforms(gl, program, CLUSTER_ROWS),
      resolution: getUniform(gl, program, 'u_resolution'),
      ...rowUniforms(gl, program, { starLook: SKY_ROWS.starLook }),
      telescope: TELESCOPE_READS.map(key => getUniform(gl, program, `u_${key}`)),
      kinds: gl.getUniformLocation(program, 'u_clusterKinds'),
      more: gl.getUniformLocation(program, 'u_clusterMore')
    }
  }
  type Uniforms = ReturnType<typeof uniformsOf>
  const dustUniforms = uniformsOf(built.dust)
  const starUniforms = uniformsOf(built.stars)
  const joinUniforms = uniformsOf(built.join)
  // The tables a program was last sent, by their count
  const sent = { stars: -1, dust: -1, join: -1 }
  function sendTables (u: Uniforms, f: ClusterFrame, program: 'stars' | 'dust' | 'join') {
    if (sent[program] === f.population.version) return
    sent[program] = f.population.version
    gl.uniform4fv(u.kinds, f.population.kinds)
    gl.uniform4fv(u.more, f.population.more)
  }

  // The dust's turbulence, a slice a draw, with its coarser levels
  let noise: WebGLTexture | null = null
  function layNoise () {
    if (noise) return
    noise = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.clusterNoise)
    gl.bindTexture(gl.TEXTURE_3D, noise)
    gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(CLUSTER_VOLUME), gl.RGBA8, CLUSTER_VOLUME, CLUSTER_VOLUME, CLUSTER_VOLUME)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.useProgram(built.volume)
    gl.uniform1f(gl.getUniformLocation(built.volume, 'u_salt'), 977)
    const slice = gl.getUniformLocation(built.volume, 'u_slice')
    gl.viewport(0, 0, CLUSTER_VOLUME, CLUSTER_VOLUME)
    for (let i = 0; i < CLUSTER_VOLUME; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, noise, 0, i)
      gl.uniform1f(slice, i)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(framebuffer)
  }

  // The stars' corners by their numbers alone: an array that reads no attribute, two triangles a star
  const starArray = gl.createVertexArray()
  const corners = gl.createBuffer()
  let cornersFor = 0

  function send (u: Uniforms, f: ClusterFrame, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number, side: number, which: number, bends: number, glows = true) {
    const v = f.view
    const p = f.population
    const focal = f.focal * zoom
    const lifts = f.clusterRange
    const scale = 1 / Math.asinh(lifts)
    // The layer keeps the picture's top in its first row, as the trails' does
    put4(gl, u.clusterEye, 'at.x', v[0], 'at.y', v[1], 'at.z', v[2], 'focal', focal)
    put4(gl, u.clusterRight, 'to.x', v[3], 'to.y', v[4], 'to.z', v[5], 'middleX', zoomX + (f.middleX - zoomX) * zoom)
    put4(gl, u.clusterDown, 'to.x', v[6], 'to.y', v[7], 'to.z', v[8], 'middleY', zoomY + (f.middleY - zoomY) * zoom)
    put4(gl, u.clusterAhead, 'to.x', v[9], 'to.y', v[10], 'to.z', v[11], 'seed', f.clusterSeed)
    put4(gl, u.clusterLight, 'stars', f.clusterStars, 'ranks', p.ranks, 'exposure', f.exposure, 'least', leastSeen(f))
    put3(gl, u.clusterCrowd, 'clumps', f.clusterClumps, 'segregation', f.clusterSegregation, 'drift', f.drift)
    // One telescope for these stars and the sky's. Its halo's fill level is on the picture's own scale, which this
    // picture's curve lifts, so it is handed over as the light the curve brings to that level
    const point = f.clusterPoint * f.starsSize / STAR_SIZE
    put4(gl, u.starLook, 'radiusSq', STAR_SPREAD * point * point, 'steady', 0, 'swing', 0, 'rate', 0)
    for (let i = 0; i < TELESCOPE_READS.length; i++) {
      const key = TELESCOPE_READS[i]
      // The map of heat is the sky's alone
      if (key === 'starMap') setUniform1f(gl, u.telescope[i], 0)
      else setUniform1f(gl, u.telescope[i], key === 'starHalo' ? f.starHalo * Math.sinh(HALO_SHOWN / scale) / lifts / HALO_LIGHT : f[key])
    }
    put4(gl, u.clusterTint, 'white', f.clusterWhite, 'deep', f.clusterColor, 'low', p.low, 'span', p.span)
    put4(gl, u.clusterCurve, 'lifts', lifts, 'scale', scale, 'trail', trail, 'ratio', ratio)
    const spread = TELESCOPE_SPREAD[f.starTelescope]
    // A star puts TELESCOPE_SPREAD of its flux over the picture, and a unit of sky at a distance covers focal /
    // distance pixels a side, so distance cancels from a crowd's light
    const shines = f.clusterStars * p.mean * (1 + p.unseen) * spread * point * point
    const crowd = shines / (Math.PI * p.core * p.core * kingWithin(p.edge, p.edge)) * f.exposure / (focal * focal)
    // With dust its march lays the glow, each piece behind the dust before it, and the join none
    put3(gl, u.clusterKing, 'core', 1 / (p.core * p.core), 'edge', 1 / Math.sqrt(1 + p.edge), 'light', glows ? crowd : 0)
    // Depth through the middle is Dust: a bell of dust holds 1.447 of its reach there. A grain throws a share of the
    // light it stops over the whole sphere round it; on the picture, over a star's own (TELESCOPE_SPREAD)
    put3(gl, u.clusterPart, 'side', side, 'which', which, 'bends', bends * Math.hypot(v[0], v[1], v[2]))
    const { hole } = f
    // The join is told the parts it lays by `which`, 1 and 2 of a parted one
    if (side > 0 || which === 1 || which === 2) put3(gl, u.clusterHole, 'is.x', hole[0], 'is.y', hole[1], 'is.z', hole[2])
    else put3(gl, u.clusterHole, 'is.x', 0, 'is.y', 0, 'is.z', 0)
    const reach = f.clusterDustSize
    put4(gl, u.clusterCloud, 'depth', f.clusterDust / (1.447 * reach), 'reach', 1 / (reach * reach), 'streaks', f.clusterStreaks, 'from', f.clusterSeed)
    put2(gl, u.clusterThrown, 'light', f.clusterDustLight * GRAINS_THROW * spread * point * point * f.exposure / (4 * Math.PI * focal * focal), 'blue', f.clusterDustColor)
  }

  // The numbers of the stars that can be seen: the brightest first, down to one that would be lost at the cluster's near rim
  function seenCount ({ population, view, exposure, clusterSegregation }: ClusterFrame, least: number) {
    const { kinds, more, count, ranks, core, edge } = population
    const lightest = more[4 * CLUSTER_KINDS - 3]
    const rim = core * Math.sqrt(edge) * Math.max(lightest ** (-0.5 * clusterSegregation), 1)
    const near = Math.hypot(view[0], view[1], view[2]) - rim
    if (near <= 0) return count
    const faintest = Math.log(least * near * near / exposure)
    let point = CLUSTER_KINDS - 1
    while (point > 0 && kinds[4 * point - 4] < faintest) point--
    return Math.min(Math.ceil(Math.expm1(point / ranks)) + 1, count)
  }

  function drawStars (f: ClusterFrame) {
    const count = Math.min(seenCount(f, leastSeen(f)), CLUSTER_STARS_MOST)
    if (count <= 0) return
    gl.bindVertexArray(starArray)
    if (count > cornersFor) {
      const index = new Uint32Array(6 * count)
      for (let star = 0; star < count; star++) {
        for (let k = 0; k < 6; k++) index[6 * star + k] = 4 * star + (k < 3 ? k : 6 - k)
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
      cornersFor = count
    }
    sendTables(starUniforms, f, 'stars')
    setUniform2f(gl, starUniforms.resolution, kept.width, kept.height)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.drawElements(gl.TRIANGLES, 6 * count, gl.UNSIGNED_INT, 0)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
  }

  // The dust's light and the stars', all of it or of one side of the centre (`side`, as galaxyPart's), into a layer of the light
  function gather (f: ClusterFrame, { ratio, zoom, zoomX, zoomY, bends }: BodyCamera, layer: number, side: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.buffers[layer])
    if (f.clusterDust > 0) {
      gl.useProgram(built.dust)
      send(dustUniforms, f, ratio, zoom, zoomX, zoomY, 0, side, 0, bends)
      sendTables(dustUniforms, f, 'dust')
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    } else gl.clearBufferfv(gl.COLOR, 0, DARK)
    gl.useProgram(built.stars)
    send(starUniforms, f, ratio, zoom, zoomX, zoomY, 0, side, 0, bends)
    drawStars(f)
  }

  /** Lays the cluster, as the galaxy's pass does */
  function draw (f: ClusterFrame, camera: BodyCamera, layers: BodyLayers, behind: boolean, before: boolean) {
    const { width, height, ratio, zoom, zoomX, zoomY, trail } = camera
    const parted = behind && before
    size(camera, parted ? 2 : 1)
    gl.disable(gl.BLEND)
    if (f.clusterDust > 0) layNoise()
    gl.viewport(0, 0, width, height)
    gather(f, camera, 0, !camera.parted ? 0 : behind ? 2 : 1)
    if (parted) gather(f, camera, 1, 1)
    gl.useProgram(built.join)
    sendTables(joinUniforms, f, 'join')
    const glows = f.clusterDust <= 0
    if (behind) {
      if (camera.parted) layers.openWide()
      else layers.openBehind()
      send(joinUniforms, f, ratio, zoom, zoomX, zoomY, trail, 0, parted ? 1 : camera.parted ? 3 : 0, camera.bends, glows)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    if (before) {
      layers.openNear(true)
      send(joinUniforms, f, ratio, zoom, zoomX, zoomY, 0, 0, parted ? 2 : 3, camera.bends, glows)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    layers.close()
  }

  function dispose () {
    for (const { light, buffers } of views.sets) {
      for (const buffer of buffers) gl.deleteFramebuffer(buffer)
      gl.deleteTexture(light)
    }
    gl.deleteTexture(noise)
    gl.deleteVertexArray(starArray)
    gl.deleteBuffer(corners)
    for (const name of CLUSTER_PROGRAMS) gl.deleteProgram(built[name])
  }

  return { draw, dispose }
}
type ClusterPass = ReturnType<typeof createClusterPass>

/** The cluster as the renderer holds it (bodies.ts): nothing on the card until a frame shows one or its programs are started */
export function createClusterBody (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): BodyPass<{ cluster: ClusterFrame }> {
  let builds: ClusterBuilds | null = null
  let pass: ClusterPass | null = null
  let failed = false
  // Which sides of the centre it stands on, as `nearest` found it
  let behind = true
  let before = false
  let halved = false

  function start () {
    if (!builds && !pass && !failed) builds = startClusterPrograms(gl)
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of CLUSTER_PROGRAMS) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }

  return {
    starts: { cluster: start },
    waiting,
    stands (_, camera) {
      if (failed) return NEVER
      if (pass) return 0
      const started = !builds
      start()
      if (!builds || (!camera.whole && (started || waiting() > 0))) return LEFT
      const built = {} as ClusterBuilt
      for (const name of CLUSTER_PROGRAMS) {
        const program = finishProgram(gl, builds[name])
        if (program) built[name] = program
        else failed = true
      }
      builds = null
      if (failed) for (const name of CLUSTER_PROGRAMS) gl.deleteProgram(built[name] ?? null)
      else pass = createClusterPass(gl, built)
      return failed ? NEVER : 0
    },
    nearest ({ cluster: { view, centre, across, population, clusterDust, clusterDustSize } }, camera) {
      // Out to its last stars, and to where its dust is too thin to see (the dust's own bound)
      const reaches = Math.max(population.core * Math.sqrt(population.edge), clusterDust > 0 ? 3 * clusterDustSize : 0)
      const middle = -(view[0] * view[9] + view[1] * view[10] + view[2] * view[11])
      halved = camera.parted
      const parted = halved && centre > 0
      behind = !parted || middle + reaches > centre
      before = parted && middle - reaches < centre
      // Half its stars stand within a unit of its middle
      return (parted ? 0.5 * (Math.min(centre, middle + 1) + middle - 1) : middle) * across
    },
    underTrails: () => !halved,
    draw ({ cluster }, camera, layers) {
      if (!pass) return LEFT
      pass.draw(cluster, camera, layers, behind, before)
      return LAID
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of CLUSTER_PROGRAMS) dropProgram(gl, builds[name])
    }
  }
}
