// The star cluster on the card (star_cluster.ts, whose programs are star_cluster_shaders.ts's): what it keeps there and a
// frame's draws.
//
// The volume the dust is cut from is laid once, by the first frame with dust in it. A frame marches the dust and draws the
// stars into a light of their own, the brightest first, and joins it with the field's trails in the layer the composite
// reads in the trails' stead (body_layer.ts), over a galaxy where one is there. Everything is made by the first frame that
// shows a cluster.

import type { BodyLayer } from './body_layer'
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

/** Hands the cluster's programs to the driver */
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
// The share of the light a grain of the Milky Way's dust stops that it throws on (Draine 2003, the green)
const GRAINS_THROW = 0.67
// The level a star's halo fills up to, in light and as the picture shows it (telescopeStar, the green)
const HALO_LIGHT = 0.42
const HALO_SHOWN = HALO_LIGHT ** (1 / SCREEN_GAMMA)
// No light, all the light behind let by
const DARK = new Float32Array([0, 0, 0, 1])

export function createClusterPass (gl: WebGL2RenderingContext, built: ClusterBuilt, layer: BodyLayer) {
  let light: WebGLTexture | null = null
  const lightBuffer = gl.createFramebuffer()
  let sizedWidth = 0
  let sizedHeight = 0
  function size (width: number, height: number) {
    if (width === sizedWidth && height === sizedHeight) return
    sizedWidth = width
    sizedHeight = height
    gl.deleteTexture(light)
    light = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.clusterLight)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, light)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, width, height, 1)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightBuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, light, 0, 0)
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
  const sent = { stars: -1, dust: -1 }
  function sendTables (u: Uniforms, f: ClusterFrame, program: 'stars' | 'dust') {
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

  function send (u: Uniforms, f: ClusterFrame, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number) {
    const v = f.view
    const p = f.population
    const focal = f.focal * zoom
    const lifts = f.clusterRange
    const scale = 1 / Math.asinh(lifts)
    // Its layer keeps the picture's top in its first row, as the trails' does
    put4(gl, u.clusterEye, 'at.x', v[0], 'at.y', v[1], 'at.z', v[2], 'focal', focal)
    put4(gl, u.clusterRight, 'to.x', v[3], 'to.y', v[4], 'to.z', v[5], 'middleX', zoomX + (f.middleX - zoomX) * zoom)
    put4(gl, u.clusterDown, 'to.x', v[6], 'to.y', v[7], 'to.z', v[8], 'middleY', zoomY + (f.middleY - zoomY) * zoom)
    put4(gl, u.clusterAhead, 'to.x', v[9], 'to.y', v[10], 'to.z', v[11], 'seed', f.clusterSeed)
    put4(gl, u.clusterLight, 'stars', f.clusterStars, 'ranks', (CLUSTER_KINDS - 1) / Math.log(1 + f.clusterStars), 'exposure', f.exposure, 'least', SEEN_STEP / (scale * lifts))
    put2(gl, u.clusterCrowd, 'clumps', f.clusterClumps, 'segregation', f.clusterSegregation)
    // The telescope, one for these stars and the sky's; its halo fills up to a level told on the picture's own scale, which
    // this picture's curve lifts, so it is handed over as the light the curve brings to that level
    const point = f.clusterPoint * f.starsSize / STAR_SIZE
    put4(gl, u.starLook, 'radiusSq', STAR_SPREAD * point * point, 'steady', 0, 'swing', 0, 'rate', 0)
    for (let i = 0; i < TELESCOPE_READS.length; i++) {
      const key = TELESCOPE_READS[i]
      // The map of heat is the sky's alone
      if (key === 'starMap') setUniform1f(gl, u.telescope[i], 0)
      else setUniform1f(gl, u.telescope[i], key === 'starHalo' ? f.starHalo * Math.sinh(HALO_SHOWN / scale) / lifts / HALO_LIGHT : f[key])
    }
    put2(gl, u.clusterTint, 'white', f.clusterWhite, 'deep', f.clusterColor)
    put4(gl, u.clusterCurve, 'lifts', lifts, 'scale', scale, 'trail', trail, 'ratio', ratio)
    const spread = TELESCOPE_SPREAD[f.starTelescope]
    // The light of a star is TELESCOPE_SPREAD of its flux over the picture, and a square of the sky's side at a distance as
    // many pixels as the focal length holds of it, so the distance goes out of a crowd's light
    const undrawn = f.clusterStars * p.mean * p.unseen * spread * point * point
    const crowd = undrawn / (Math.PI * p.core * p.core * kingWithin(p.edge, p.edge)) * f.exposure / (focal * focal)
    put4(gl, u.clusterKing, 'core', 1 / (p.core * p.core), 'edge', 1 / Math.sqrt(1 + p.edge), 'light', crowd, 'kelvin', p.kinds[4 * CLUSTER_KINDS - 3])
    // Its depth through the middle is Dust: a bell of dust holds 1.447 of its reach there. A grain throws a share of the
    // light it stops, over the whole sphere round it: on the picture, over a star's own (TELESCOPE_SPREAD)
    const reach = f.clusterDustSize
    put4(gl, u.clusterCloud, 'depth', f.clusterDust / (1.447 * reach), 'reach', 1 / (reach * reach), 'streaks', f.clusterStreaks, 'from', f.clusterSeed)
    put3(gl, u.clusterThrown, 'light', f.clusterDustLight * GRAINS_THROW * spread * point * point * f.exposure / (4 * Math.PI * focal * focal), 'blue', f.clusterDustColor, 'sheets', 1.6 / reach)
  }

  function drawStars (f: ClusterFrame) {
    const count = Math.min(Math.round(f.clusterStars), CLUSTER_STARS_MOST)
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
    setUniform2f(gl, starUniforms.resolution, sizedWidth, sizedHeight)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.drawElements(gl.TRIANGLES, 6 * count, gl.UNSIGNED_INT, 0)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
  }

  /**
   * Draws the cluster over a picture of `width` by `height` device pixels, `ratio` of them a CSS pixel, into the layer:
   * the trails, each unit of theirs `trail` of light, over it. `zoom` about `zoomX`, `zoomY` is the zoom the layers are
   * drawn at. Leaves the screen bound, the viewport the picture's
   */
  function draw (f: ClusterFrame, width: number, height: number, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number) {
    size(width, height)
    gl.disable(gl.BLEND)
    if (f.clusterDust > 0) layNoise()
    gl.viewport(0, 0, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightBuffer)
    if (f.clusterDust > 0) {
      gl.useProgram(built.dust)
      send(dustUniforms, f, ratio, zoom, zoomX, zoomY, trail)
      sendTables(dustUniforms, f, 'dust')
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    } else gl.clearBufferfv(gl.COLOR, 0, DARK)
    gl.useProgram(built.stars)
    send(starUniforms, f, ratio, zoom, zoomX, zoomY, trail)
    drawStars(f)
    layer.open(width, height)
    gl.useProgram(built.join)
    send(joinUniforms, f, ratio, zoom, zoomX, zoomY, trail)
    // Over a galaxy, whose light its dust dims
    if (layer.shown) {
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.SRC_ALPHA)
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    layer.shown = true
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function dispose () {
    gl.deleteFramebuffer(lightBuffer)
    gl.deleteTexture(light)
    gl.deleteTexture(noise)
    gl.deleteVertexArray(starArray)
    gl.deleteBuffer(corners)
    for (const name of CLUSTER_PROGRAMS) gl.deleteProgram(built[name])
  }

  return { draw, dispose }
}
export type ClusterPass = ReturnType<typeof createClusterPass>

export interface ClusterHand {
  /** Whether its programs stand, so a frame with a cluster draws one */
  readonly stands: boolean
  /** Hands the programs to the driver, if they are not there yet */
  start: () => void
  /** How many of them the driver still compiles */
  waiting: () => number
  /** Whether this frame's cluster can be drawn: true with none to draw, false while the page's driver is not done */
  ready: (frame: ClusterFrame, whole: boolean) => boolean
  /** Draws a frame's cluster into the layer (createClusterPass), once ready */
  draw: ClusterPass['draw']
  dispose: () => void
}

/** The cluster as the renderer holds it: nothing on the card until a frame shows one or start is called */
export function createClusterHand (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null, layer: BodyLayer): ClusterHand {
  let builds: ClusterBuilds | null = null
  let pass: ClusterPass | null = null
  let failed = false

  function start () {
    if (!builds && !pass && !failed) builds = startClusterPrograms(gl)
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of CLUSTER_PROGRAMS) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }

  return {
    get stands () { return pass !== null },
    start,
    waiting,
    ready (frame, whole) {
      if (frame.brightness <= 0 || pass || failed) return true
      const started = !builds
      start()
      if (!builds || (!whole && (started || waiting() > 0))) return false
      const built = {} as ClusterBuilt
      for (const name of CLUSTER_PROGRAMS) {
        const program = finishProgram(gl, builds[name])
        if (program) built[name] = program
        else failed = true
      }
      builds = null
      if (failed) for (const name of CLUSTER_PROGRAMS) gl.deleteProgram(built[name] ?? null)
      else pass = createClusterPass(gl, built, layer)
      return true
    },
    draw (frame, width, height, ratio, zoom, zoomX, zoomY, trail) {
      if (frame.brightness > 0) pass?.draw(frame, width, height, ratio, zoom, zoomX, zoomY, trail)
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of CLUSTER_PROGRAMS) dropProgram(gl, builds[name])
    }
  }
}
