// The galaxy on the card (galaxy.ts; programs in galaxy_shaders.ts).
// - tiles are laid when the seed or the gas's law moves; the disc's map, and the shade its dust casts round the middle,
//   when the galaxy's clock or shape does
// - a frame marches the rays, draws the stars, those of the families and the crowd's, and joins all with the field's trails into the layer the composite reads in
//   the trails' stead (body_layer.ts): so the galaxy takes none of its sixteen samplers and stands behind the lens
// - where something stands at the centre and the galaxy reaches both sides of it, each side has a march and a draw of the
//   stars of its own, the rays beyond turned by the hole there (PARTED_GLSL), and goes into the bodies' layers (body_layer.ts)

import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put3, put4, rowUniforms, setUniform2f, setUniform1f } from './gl_uniforms'
import { LAID, LEFT, NEVER, createViewSets, type BodyCamera, type BodyLayers, type BodyPass } from './body_layer'
import { GALAXY_ACROSS, type GalaxyFrame } from './galaxy'
import { CROWD_AXES, CROWD_BATCH, CROWD_FLOATS, GIANT, createGalaxyCrowd } from './galaxy_crowd'
import { DUST_FORWARD, gasWidth } from './nebula'
import {
  GALAXY_CROWD_ATTRIBUTES, GALAXY_EDGE, GALAXY_FAMILY, GALAXY_MAP_HEIGHT, GALAXY_MAP_WIDTH, GALAXY_ROWS, GALAXY_SHADE_HEIGHT, GALAXY_SHADE_LAYERS, GALAXY_SHADE_WIDTH, GALAXY_STARS_MOST, GALAXY_TILE, galaxyCrowdFragmentShaderSource,
  galaxyCrowdVertexShaderSource, galaxyJoinFragmentShaderSource,
  galaxyMapFragmentShaderSource, galaxyMarchFragmentShaderSource, galaxyScreenVertexShaderSource, galaxyShadeFragmentShaderSource, galaxyStarFragmentShaderSource,
  galaxyStarVertexShaderSource, galaxyTileFragmentShaderSource
} from './galaxy_shaders'
import type { SceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'
import { DEGREE, KPC_PER_KLY } from './units'

// Max anisotropy: reads along the longer side of the strip of the disc a step takes in; a longer strip is read coarser
const STRIP_READS = 8
// Steps of a ray across the slab of the gas: more leave the picture as it is
const STEPS = 24
// The light at which the picture's curve reaches white, against a disc whose middle gives 1 seen from above
const WHITE_LIGHT = 5
// How far from its middle the drum the rays are followed in reaches, kiloparsecs (EDGE and TOP of the march)
const REACHES = Math.hypot(GALAXY_EDGE, 7)
// and how far out most of its light is given: half of GALAXY_ACROSS, its disc
const SHINES = 0.5 * GALAXY_ACROSS

export const GALAXY_PROGRAMS = ['tile', 'map', 'shade', 'march', 'stars', 'crowd', 'join'] as const
export type GalaxyBuilds = Record<typeof GALAXY_PROGRAMS[number], ProgramBuild | null>
export type GalaxyBuilt = Record<typeof GALAXY_PROGRAMS[number], WebGLProgram>

export function startGalaxyPrograms (gl: WebGL2RenderingContext): GalaxyBuilds {
  const attributes = { a_position: ATTRIBUTE_LOCATIONS.position }
  const over = (fragment: string) => startProgram(gl, galaxyScreenVertexShaderSource, fragment, attributes)
  return {
    tile: over(galaxyTileFragmentShaderSource),
    map: over(galaxyMapFragmentShaderSource),
    shade: over(galaxyShadeFragmentShaderSource),
    march: over(galaxyMarchFragmentShaderSource),
    stars: startProgram(gl, galaxyStarVertexShaderSource, galaxyStarFragmentShaderSource, {}),
    crowd: startProgram(gl, galaxyCrowdVertexShaderSource, galaxyCrowdFragmentShaderSource, GALAXY_CROWD_ATTRIBUTES),
    join: over(galaxyJoinFragmentShaderSource)
  }
}

export interface GalaxyPass {
  /** Lays the galaxy: what of it lies beyond the centre (`behind`), and what lies before it (`before`) */
  draw: (frame: GalaxyFrame, camera: BodyCamera, layers: BodyLayers, behind: boolean, before: boolean) => void
  dispose: () => void
}

function createTarget (gl: WebGL2RenderingContext) {
  return { framebuffer: gl.createFramebuffer() }
}

export function createGalaxyPass (gl: WebGL2RenderingContext, built: GalaxyBuilt): GalaxyPass {
  const strips = gl.getExtension('EXT_texture_filter_anisotropic')
  const array = (unit: number, width: number, height: number, layers: number, levels: number, repeats: boolean) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA16F, width, height, layers)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, repeats ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    if (levels > 1 && strips) gl.texParameterf(gl.TEXTURE_2D_ARRAY, strips.TEXTURE_MAX_ANISOTROPY_EXT, STRIP_READS)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return texture
  }
  const framed = (texture: WebGLTexture | null, layer: number) => {
    const { framebuffer } = createTarget(gl)
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, layer)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return framebuffer
  }
  const tiles = array(ARRAY_UNITS.galaxyTiles, GALAXY_TILE, GALAXY_TILE, 3, Math.log2(GALAXY_TILE) + 1, true)
  gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.galaxyTiles)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  const map = array(ARRAY_UNITS.galaxyMap, GALAXY_MAP_WIDTH, GALAXY_MAP_HEIGHT, 1, Math.log2(GALAXY_MAP_WIDTH) + 1, true)
  const tileBuffers = [framed(tiles, 0), framed(tiles, 1), framed(tiles, 2)]
  const mapBuffer = framed(map, 0)
  const shade = array(ARRAY_UNITS.galaxyShade, GALAXY_SHADE_WIDTH, GALAXY_SHADE_HEIGHT, GALAXY_SHADE_LAYERS, 1, true)
  const shadeBuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer)
  const shadeLayers = Array.from({ length: GALAXY_SHADE_LAYERS }, (_, k) => gl.COLOR_ATTACHMENT0 + k)
  for (let k = 0; k < GALAXY_SHADE_LAYERS; k++) gl.framebufferTextureLayer(gl.FRAMEBUFFER, shadeLayers[k], shade, 0, k)
  gl.drawBuffers(shadeLayers)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  // The light of the march and the stars, as large as the picture: of all of it and, from the first frame that parts it, of what
  // lies before the centre; and where the march last drawn met its dust, by which the stars after it are dimmed
  const views = createViewSets(
    () => ({
      light: null as WebGLTexture | null, dusts: null as WebGLTexture | null, buffers: [gl.createFramebuffer(), gl.createFramebuffer()],
      marches: [gl.createFramebuffer(), gl.createFramebuffer()], layers: 0, width: 0, height: 0
    }),
    ({ light, dusts }) => {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.galaxyLight)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, light)
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.galaxyDusts)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, dusts)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    })
  let kept = views.sets[0]

  const marched = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]
  function size ({ width, height, second }: BodyCamera, layers: number) {
    kept = views.take(second)
    if (width === kept.width && height === kept.height && layers <= kept.layers) return
    kept.width = width
    kept.height = height
    kept.layers = layers
    gl.deleteTexture(kept.light)
    gl.deleteTexture(kept.dusts)
    kept.dusts = array(ARRAY_UNITS.galaxyDusts, width, height, 1, 1, false)
    kept.light = array(ARRAY_UNITS.galaxyLight, width, height, layers, 1, false)
    for (let layer = 0; layer < layers; layer++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, kept.buffers[layer])
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept.light, 0, layer)
      gl.bindFramebuffer(gl.FRAMEBUFFER, kept.marches[layer])
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept.light, 0, layer)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, kept.dusts, 0, 0)
      gl.drawBuffers(marched)
    }
  }

  const samplers = {
    u_galaxyTiles: ARRAY_UNITS.galaxyTiles, u_galaxyMap: ARRAY_UNITS.galaxyMap, u_galaxyRays: ARRAY_UNITS.galaxyLight,
    u_galaxyShade: ARRAY_UNITS.galaxyShade, u_galaxyDusts: ARRAY_UNITS.galaxyDusts,
    u_trails: TEXTURE_UNITS.scene
  }
  const uniformsOf = (program: WebGLProgram) => {
    gl.useProgram(program)
    for (const [name, unit] of Object.entries(samplers)) gl.uniform1i(gl.getUniformLocation(program, name), unit)
    return {
      ...rowUniforms(gl, program, GALAXY_ROWS),
      resolution: getUniform(gl, program, 'u_resolution'),
      pixelRatio: getUniform(gl, program, 'u_pixelRatio')
    }
  }
  const mapUniforms = uniformsOf(built.map)
  uniformsOf(built.shade)
  const marchUniforms = uniformsOf(built.march)
  const starUniforms = uniformsOf(built.stars)
  const crowdUniforms = uniformsOf(built.crowd)
  const crowdAxes = gl.getUniformLocation(built.crowd, 'u_crowdAxes')
  const joinUniforms = uniformsOf(built.join)
  const tileAt = gl.getUniformLocation(built.tile, 'u_tile')
  const tileGasAt = gl.getUniformLocation(built.tile, 'u_tileGas')

  // The stars' corners by their numbers alone: an array that reads no attribute, two triangles a star
  const starArray = gl.createVertexArray()
  const corners = gl.createBuffer()
  let cornersFor = 0

  // The crowd's: the corners of one batch, and a row for each batch of the frame's list
  const crowd = createGalaxyCrowd()
  const crowdArray = gl.createVertexArray()
  const crowdRows = gl.createBuffer()
  const crowdCorners = gl.createBuffer()
  let crowdSent = -1
  gl.bindVertexArray(crowdArray)
  gl.bindBuffer(gl.ARRAY_BUFFER, crowdRows)
  gl.bufferData(gl.ARRAY_BUFFER, crowd.batches.byteLength, gl.DYNAMIC_DRAW)
  Object.values(GALAXY_CROWD_ATTRIBUTES).forEach((location, k) => {
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, 4, gl.FLOAT, false, 4 * CROWD_FLOATS, 16 * k)
    gl.vertexAttribDivisor(location, 1)
  })
  const batchIndex = new Uint16Array(6 * CROWD_BATCH)
  for (let i = 0; i < batchIndex.length; i++) batchIndex[i] = 4 * Math.floor(i / 6) + (i % 6 < 3 ? i % 6 : 6 - i % 6)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, crowdCorners)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, batchIndex, gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER, null)

  type Uniforms = typeof marchUniforms
  function putColour (uniform: Uniforms['galaxyOld'] | Uniforms['galaxyYoung'] | Uniforms['galaxyHydrogen'], colour: SceneColor) {
    put4(gl, uniform, 'colour.r', colour.r ** SCREEN_GAMMA, 'colour.g', colour.g ** SCREEN_GAMMA, 'colour.b', colour.b ** SCREEN_GAMMA, '', 0)
  }
  function send (u: Uniforms, f: GalaxyFrame, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number, side: number, which: number, bends: number) {
    const v = f.view
    put4(gl, u.galaxyCentre, 'at.x', f.centreAt[0], 'at.y', f.centreAt[1], 'at.z', f.centreAt[2], 'bends', bends * Math.hypot(v[0] - f.centreAt[0], v[1] - f.centreAt[1], v[2] - f.centreAt[2]))
    const { hole } = f
    if (side > 0) put3(gl, u.galaxyHole, 'is.x', hole[0], 'is.y', hole[1], 'is.z', hole[2])
    else put3(gl, u.galaxyHole, 'is.x', 0, 'is.y', 0, 'is.z', 0)
    // Its layer keeps the picture's top in its first row, as the trails' does
    put4(gl, u.galaxyEye, 'at.x', v[0], 'at.y', v[1], 'at.z', v[2], 'focal', f.focal * ratio)
    put4(gl, u.galaxyRight, 'to.x', v[3], 'to.y', v[4], 'to.z', v[5], 'middleX', f.middleX * ratio)
    put4(gl, u.galaxyDown, 'to.x', v[6], 'to.y', v[7], 'to.z', v[8], 'middleY', f.middleY * ratio)
    put4(gl, u.galaxyAhead, 'to.x', v[9], 'to.y', v[10], 'to.z', v[11], 'steps', STEPS)
    put4(gl, u.galaxyZoom, 'centre.x', zoomX * ratio, 'centre.y', zoomY * ratio, 'zoom', zoom, 'seed', f.galaxySeed)
    put4(gl, u.galaxyWave, 'clock', f.clock, 'arms', f.galaxyArms, 'wind', 1 / Math.tan(f.galaxyPitch * DEGREE), 'strength', f.galaxyWave)
    put4(gl, u.galaxyShape, 'ragged', f.galaxyRagged, 'barLength', f.galaxyBarLength, 'bar', f.galaxyBar, 'bulge', f.galaxyBulge)
    put4(gl, u.galaxyLight, 'core', f.galaxyCore, 'young', f.galaxyYoungLight, 'hydrogen', f.galaxyHydrogenLight, 'dust', f.galaxyDust)
    put4(gl, u.galaxyGas, 'width', gasWidth(f.galaxyMach), 'scatter', f.galaxyScatter, 'forward', DUST_FORWARD, 'reddens', f.galaxyRedden)
    put4(gl, u.galaxyBody, 'thick', f.galaxyThick, 'stars', f.galaxyStars, 'starLight', f.galaxyStarLight, 'brightness', f.brightness)
    const bend = WHITE_LIGHT / f.galaxyContrast
    put4(gl, u.galaxyCurve, 'bend', bend, 'scale', 1 / Math.asinh(f.galaxyContrast), 'trail', trail, 'glare', 1 / WHITE_LIGHT)
    put4(gl, u.galaxyFront, 'reach', f.galaxyFront * KPC_PER_KLY, 'depth', Math.max(f.galaxyFrontDepth, 0.01) * KPC_PER_KLY, 'strength', f.galaxyFront > 0 ? f.galaxyFrontLight : 0, 'delay', f.galaxyFrontDelay)
    put2(gl, u.galaxyPart, 'side', side, 'which', which)
    put2(gl, u.galaxyCrowd, 'least', crowd.least, 'giant', GIANT * f.galaxyStarLight)
    putColour(u.galaxyOld, f.old)
    putColour(u.galaxyYoung, f.young)
    putColour(u.galaxyHydrogen, f.hydrogen)
    put4(gl, u.galaxyFlash, 'colour.r', f.flash.r ** SCREEN_GAMMA, 'colour.g', f.flash.g ** SCREEN_GAMMA, 'colour.b', f.flash.b ** SCREEN_GAMMA, 'dim', f.galaxyFrontDim)
  }

  const tileKey = new Float64Array(3).fill(NaN)
  const mapKey = new Float64Array(9).fill(NaN)
  const moved = new Float64Array(9)
  let shadeOld = true
  function keep (key: Float64Array) {
    let same = true
    for (let i = 0; i < key.length; i++) {
      same &&= key[i] === moved[i]
      key[i] = moved[i]
    }
    return same
  }

  function layTiles (f: GalaxyFrame) {
    moved[0] = f.galaxySeed
    moved[1] = f.galaxyRoughness
    moved[2] = f.galaxyFilaments
    if (keep(tileKey)) return false
    gl.useProgram(built.tile)
    gl.viewport(0, 0, GALAXY_TILE, GALAXY_TILE)
    gl.uniform2f(tileGasAt, f.galaxyRoughness, f.galaxyFilaments)
    for (let which = 0; which < tileBuffers.length; which++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, tileBuffers[which])
      gl.uniform4f(tileAt, which, f.galaxySeed, 1 / GALAXY_TILE, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.galaxyTiles)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return true
  }

  function layMap (f: GalaxyFrame, fresh: boolean) {
    moved[0] = f.clock
    moved[1] = f.galaxyArms
    moved[2] = f.galaxyPitch
    moved[3] = f.galaxyWave
    moved[4] = f.galaxyRagged
    moved[5] = f.galaxyBar
    moved[6] = f.galaxyBarLength
    moved[7] = f.galaxyMach
    moved[8] = f.galaxySeed
    if (keep(mapKey) && !fresh) return
    shadeOld = true
    gl.useProgram(built.map)
    gl.viewport(0, 0, GALAXY_MAP_WIDTH, GALAXY_MAP_HEIGHT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, mapBuffer)
    send(mapUniforms, f, 1, 1, 0, 0, 1, 0, 0, 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.galaxyMap)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // Only while there is a light in the middle to dim
  function layShade (f: GalaxyFrame) {
    if (!shadeOld || (f.galaxyCore <= 0 && (f.galaxyFront <= 0 || f.galaxyFrontLight <= 0))) return
    shadeOld = false
    gl.useProgram(built.shade)
    gl.viewport(0, 0, GALAXY_SHADE_WIDTH, GALAXY_SHADE_HEIGHT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }

  function drawStars (f: GalaxyFrame, width: number, height: number, ratio: number) {
    const count = Math.floor(Math.min(f.galaxyStars, GALAXY_STARS_MOST) / GALAXY_FAMILY) * GALAXY_FAMILY
    if (count <= 0 || f.galaxyStarLight <= 0) return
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
    gl.useProgram(built.stars)
    setUniform2f(gl, starUniforms.resolution, width, height)
    setUniform1f(gl, starUniforms.pixelRatio, ratio)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.drawElements(gl.TRIANGLES, 6 * count, gl.UNSIGNED_INT, 0)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
  }

  function drawCrowd (width: number, height: number, ratio: number) {
    if (crowd.count === 0) return
    gl.useProgram(built.crowd)
    gl.bindVertexArray(crowdArray)
    if (crowdSent !== crowd.version) {
      crowdSent = crowd.version
      gl.bindBuffer(gl.ARRAY_BUFFER, crowdRows)
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, crowd.batches, 0, CROWD_FLOATS * crowd.count)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.uniform3fv(crowdAxes, crowd.axes, 0, 9 * CROWD_AXES)
    }
    setUniform2f(gl, crowdUniforms.resolution, width, height)
    setUniform1f(gl, crowdUniforms.pixelRatio, ratio)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.drawElementsInstanced(gl.TRIANGLES, 6 * CROWD_BATCH, gl.UNSIGNED_SHORT, 0, crowd.count)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(null)
  }

  // The rays' light and the stars', all of it or of one side of the centre (`side`, as galaxyPart's), into a layer of the light
  function gather (f: GalaxyFrame, { width, height, ratio, zoom, zoomX, zoomY, bends }: BodyCamera, layer: number, side: number) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.marches[layer])
    gl.useProgram(built.march)
    send(marchUniforms, f, ratio, zoom, zoomX, zoomY, 0, side, 0, bends)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.buffers[layer])
    gl.useProgram(built.stars)
    send(starUniforms, f, ratio, zoom, zoomX, zoomY, 0, side, 0, bends)
    drawStars(f, width, height, ratio)
    gl.useProgram(built.crowd)
    send(crowdUniforms, f, ratio, zoom, zoomX, zoomY, 0, side, 0, bends)
    drawCrowd(width, height, ratio)
  }

  function draw (f: GalaxyFrame, camera: BodyCamera, layers: BodyLayers, behind: boolean, before: boolean) {
    const { width, height, ratio, zoom, zoomX, zoomY, trail } = camera
    const parted = behind && before
    size(camera, parted ? 2 : 1)
    gl.disable(gl.BLEND)
    layMap(f, layTiles(f))
    layShade(f)
    crowd.lay(f, camera)
    gl.viewport(0, 0, width, height)
    gather(f, camera, 0, !camera.parted ? 0 : behind ? 2 : 1)
    if (parted) gather(f, camera, 1, 1)
    gl.useProgram(built.join)
    if (behind) {
      if (camera.parted) layers.openWide()
      else layers.openBehind()
      send(joinUniforms, f, ratio, zoom, zoomX, zoomY, trail, 0, parted ? 1 : camera.parted ? 3 : 0, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    if (before) {
      layers.openNear(true)
      send(joinUniforms, f, ratio, zoom, zoomX, zoomY, 0, 0, parted ? 2 : 3, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    layers.close()
  }

  function dispose () {
    for (const buffer of [...tileBuffers, mapBuffer, shadeBuffer, ...views.sets.flatMap(({ buffers, marches }) => [...buffers, ...marches])]) gl.deleteFramebuffer(buffer)
    for (const texture of [tiles, map, shade, ...views.sets.flatMap(({ light, dusts }) => [light, dusts])]) gl.deleteTexture(texture)
    gl.deleteVertexArray(starArray)
    gl.deleteBuffer(corners)
    gl.deleteVertexArray(crowdArray)
    gl.deleteBuffer(crowdRows)
    gl.deleteBuffer(crowdCorners)
    for (const name of GALAXY_PROGRAMS) gl.deleteProgram(built[name])
  }

  return { draw, dispose }
}

/** The galaxy as the renderer holds it (bodies.ts): nothing on the card until a frame shows one or its programs are started */
export function createGalaxyBody (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): BodyPass<{ galaxy: GalaxyFrame }> {
  let builds: GalaxyBuilds | null = null
  let pass: GalaxyPass | null = null
  let failed = false
  // Which sides of the centre it stands on, as `nearest` found it
  let behind = true
  let before = false
  let halved = false

  function start () {
    if (!builds && !pass && !failed) builds = startGalaxyPrograms(gl)
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of GALAXY_PROGRAMS) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }

  return {
    starts: { galaxy: start },
    waiting,
    // The pass is made once the driver has every program, or never where one does not build
    stands (_, camera) {
      if (failed) return NEVER
      if (pass) return 0
      const started = !builds
      start()
      if (!builds || (!camera.whole && (started || waiting() > 0))) return LEFT
      const built = {} as GalaxyBuilt
      for (const name of GALAXY_PROGRAMS) {
        const program = finishProgram(gl, builds[name])
        if (program) built[name] = program
        else failed = true
      }
      builds = null
      if (failed) for (const name of GALAXY_PROGRAMS) gl.deleteProgram(built[name] ?? null)
      else pass = createGalaxyPass(gl, built)
      return failed ? NEVER : 0
    },
    nearest ({ galaxy: { view, centre, across } }, camera) {
      const middle = -(view[0] * view[9] + view[1] * view[10] + view[2] * view[11])
      halved = camera.parted
      const parted = halved && centre > 0
      behind = !parted || middle + REACHES > centre
      before = parted && middle - REACHES < centre
      return (parted ? 0.5 * (Math.min(centre, middle + SHINES) + middle - SHINES) : middle) * across
    },
    underTrails: () => !halved,
    draw ({ galaxy }, camera, layers) {
      if (!pass) return LEFT
      pass.draw(galaxy, camera, layers, behind, before)
      return LAID
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of GALAXY_PROGRAMS) dropProgram(gl, builds[name])
    }
  }
}
