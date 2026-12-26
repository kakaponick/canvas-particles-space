// The galaxy on the card (galaxy.ts, whose programs are galaxy_shaders.ts's): what it keeps there and a frame's draws.
//
// The tiles are laid when the seed or the gas's law moves, the disc's map and the shade its dust casts round the middle
// when the galaxy's clock or its shape does, and
// a frame marches the rays, draws the stars and joins both with the field's trails into one layer, which the composite
// reads in the trails' stead: so the galaxy takes no sampler of the composite's sixteen and stands behind the lens.
// Everything is made by the first frame that shows a galaxy.

import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put4, rowUniforms, setUniform2f, setUniform1f } from './gl_uniforms'
import type { GalaxyFrame } from './galaxy'
import { DUST_FORWARD, gasWidth } from './nebula'
import {
  GALAXY_MAP_HEIGHT, GALAXY_MAP_WIDTH, GALAXY_ROWS, GALAXY_SHADE_HEIGHT, GALAXY_SHADE_LAYERS, GALAXY_SHADE_WIDTH, GALAXY_STARS_MOST, GALAXY_TILE, galaxyJoinFragmentShaderSource,
  galaxyMapFragmentShaderSource, galaxyMarchFragmentShaderSource, galaxyScreenVertexShaderSource, galaxyShadeFragmentShaderSource, galaxyStarFragmentShaderSource,
  galaxyStarVertexShaderSource, galaxyTileFragmentShaderSource
} from './galaxy_shaders'
import type { SceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'
import { DEGREE, KPC_PER_KLY } from './units'

// Reads of the map along the longer side of the strip of the disc a step takes in; a longer strip is read coarser
const STRIP_READS = 8
// Steps of a ray across the slab of the gas: the picture stands still past these
const STEPS = 24
// The light at which the picture's curve reaches white, against a disc whose middle gives 1 seen from above
const WHITE_LIGHT = 5

export const GALAXY_PROGRAMS = ['tile', 'map', 'shade', 'march', 'stars', 'join'] as const
export type GalaxyBuilds = Record<typeof GALAXY_PROGRAMS[number], ProgramBuild | null>
export type GalaxyBuilt = Record<typeof GALAXY_PROGRAMS[number], WebGLProgram>

/** Hands the galaxy's programs to the driver */
export function startGalaxyPrograms (gl: WebGL2RenderingContext): GalaxyBuilds {
  const attributes = { a_position: ATTRIBUTE_LOCATIONS.position }
  const over = (fragment: string) => startProgram(gl, galaxyScreenVertexShaderSource, fragment, attributes)
  return {
    tile: over(galaxyTileFragmentShaderSource),
    map: over(galaxyMapFragmentShaderSource),
    shade: over(galaxyShadeFragmentShaderSource),
    march: over(galaxyMarchFragmentShaderSource),
    stars: startProgram(gl, galaxyStarVertexShaderSource, galaxyStarFragmentShaderSource, {}),
    join: over(galaxyJoinFragmentShaderSource)
  }
}

export interface GalaxyPass {
  /**
   * Draws the galaxy over a picture of `width` by `height` device pixels, `ratio` of them a CSS pixel, into its layer
   * (TEXTURE_UNITS.galaxy): the trails, each unit of theirs `trail` of light, over it. `zoom` about `zoomX`, `zoomY` is
   * the zoom the layers are drawn at. Leaves the screen bound, the viewport the picture's
   */
  draw: (frame: GalaxyFrame, width: number, height: number, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number) => void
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
  // The shade's layers, laid in one draw
  const shade = array(ARRAY_UNITS.galaxyShade, GALAXY_SHADE_WIDTH, GALAXY_SHADE_HEIGHT, GALAXY_SHADE_LAYERS, 1, true)
  const shadeBuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer)
  const shadeLayers = Array.from({ length: GALAXY_SHADE_LAYERS }, (_, k) => gl.COLOR_ATTACHMENT0 + k)
  for (let k = 0; k < GALAXY_SHADE_LAYERS; k++) gl.framebufferTextureLayer(gl.FRAMEBUFFER, shadeLayers[k], shade, 0, k)
  gl.drawBuffers(shadeLayers)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  // The light of the march and the stars, and the layer it is joined with the trails in, as large as the picture
  let light: WebGLTexture | null = null
  const lightBuffer = gl.createFramebuffer()
  const layer = gl.createTexture()
  const layerBuffer = gl.createFramebuffer()
  let sizedWidth = 0
  let sizedHeight = 0
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.galaxy)
  gl.bindTexture(gl.TEXTURE_2D, layer)
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D, name, value)
  }
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

  function size (width: number, height: number) {
    if (width === sizedWidth && height === sizedHeight) return
    sizedWidth = width
    sizedHeight = height
    gl.deleteTexture(light)
    light = array(ARRAY_UNITS.galaxyLight, width, height, 1, 1, false)
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightBuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, light, 0, 0)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.galaxy)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layerBuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layer, 0)
  }

  const samplers = {
    u_galaxyTiles: ARRAY_UNITS.galaxyTiles, u_galaxyMap: ARRAY_UNITS.galaxyMap, u_galaxyRays: ARRAY_UNITS.galaxyLight,
    u_galaxyShade: ARRAY_UNITS.galaxyShade,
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
  const joinUniforms = uniformsOf(built.join)
  const tileAt = gl.getUniformLocation(built.tile, 'u_tile')
  const tileGasAt = gl.getUniformLocation(built.tile, 'u_tileGas')

  // The stars' corners by their numbers alone: an array that reads no attribute, two triangles a star
  const starArray = gl.createVertexArray()
  const corners = gl.createBuffer()
  let cornersFor = 0

  type Uniforms = typeof marchUniforms
  // A colour of the store's, the screen's numbers, as light
  function putColour (uniform: Uniforms['galaxyOld'] | Uniforms['galaxyYoung'] | Uniforms['galaxyHydrogen'], colour: SceneColor) {
    put4(gl, uniform, 'colour.r', colour.r ** SCREEN_GAMMA, 'colour.g', colour.g ** SCREEN_GAMMA, 'colour.b', colour.b ** SCREEN_GAMMA, '', 0)
  }
  function send (u: Uniforms, f: GalaxyFrame, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number) {
    const v = f.view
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
    putColour(u.galaxyOld, f.old)
    putColour(u.galaxyYoung, f.young)
    putColour(u.galaxyHydrogen, f.hydrogen)
    put4(gl, u.galaxyFlash, 'colour.r', f.flash.r ** SCREEN_GAMMA, 'colour.g', f.flash.g ** SCREEN_GAMMA, 'colour.b', f.flash.b ** SCREEN_GAMMA, 'dim', f.galaxyFrontDim)
  }

  // What the tiles and the map were last laid from
  const tileKey = new Float64Array(3).fill(NaN)
  const mapKey = new Float64Array(9).fill(NaN)
  const moved = new Float64Array(9)
  // Whether the map has moved since the shade was laid from it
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
    send(mapUniforms, f, 1, 1, 0, 0, 1)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.galaxyMap)
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The shade, while there is a light in the middle to dim
  function layShade (f: GalaxyFrame) {
    if (!shadeOld || (f.galaxyCore <= 0 && (f.galaxyFront <= 0 || f.galaxyFrontLight <= 0))) return
    shadeOld = false
    gl.useProgram(built.shade)
    gl.viewport(0, 0, GALAXY_SHADE_WIDTH, GALAXY_SHADE_HEIGHT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadeBuffer)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }

  function drawStars (f: GalaxyFrame, width: number, height: number, ratio: number) {
    const count = Math.min(Math.round(f.galaxyStars), GALAXY_STARS_MOST)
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

  function draw (f: GalaxyFrame, width: number, height: number, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number) {
    size(width, height)
    gl.disable(gl.BLEND)
    layMap(f, layTiles(f))
    layShade(f)
    gl.viewport(0, 0, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, lightBuffer)
    gl.useProgram(built.march)
    send(marchUniforms, f, ratio, zoom, zoomX, zoomY, trail)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.useProgram(built.stars)
    send(starUniforms, f, ratio, zoom, zoomX, zoomY, trail)
    drawStars(f, width, height, ratio)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layerBuffer)
    gl.useProgram(built.join)
    send(joinUniforms, f, ratio, zoom, zoomX, zoomY, trail)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function dispose () {
    for (const buffer of [...tileBuffers, mapBuffer, shadeBuffer, lightBuffer, layerBuffer]) gl.deleteFramebuffer(buffer)
    for (const texture of [tiles, map, shade, light, layer]) gl.deleteTexture(texture)
    gl.deleteVertexArray(starArray)
    gl.deleteBuffer(corners)
    for (const name of GALAXY_PROGRAMS) gl.deleteProgram(built[name])
  }

  return { draw, dispose }
}

export interface GalaxyHand {
  /** Whether the layer the composite reads holds a galaxy this frame */
  readonly shown: boolean
  /** Hands the programs to the driver, if they are not there yet */
  start: () => void
  /** How many of them the driver still compiles */
  waiting: () => number
  /** Draws a frame's galaxy into its layer (GalaxyPass); false where the page's driver is not done with its programs */
  draw: (frame: GalaxyFrame, whole: boolean, width: number, height: number, ratio: number, zoom: number, zoomX: number, zoomY: number, trail: number) => boolean
  /** Points the composite program in use at the galaxy's layer, or at the trails while there is none */
  point: (program: WebGLProgram) => void
  dispose: () => void
}

/** The galaxy as the renderer holds it: nothing on the card until a frame shows one or start is called */
export function createGalaxyHand (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): GalaxyHand {
  let builds: GalaxyBuilds | null = null
  let pass: GalaxyPass | null = null
  let failed = false
  let shown = false
  const pointed = new Map<WebGLProgram, { at: WebGLUniformLocation | null, unit: number }>()

  function start () {
    if (!builds && !pass && !failed) builds = startGalaxyPrograms(gl)
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of GALAXY_PROGRAMS) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }

  // The pass, made once the driver has every program; null until then, or for good where one does not build
  function ready (whole: boolean) {
    if (pass || failed) return pass
    const started = !builds
    start()
    if (!builds || (!whole && (started || waiting() > 0))) return null
    const built = {} as GalaxyBuilt
    for (const name of GALAXY_PROGRAMS) {
      const program = finishProgram(gl, builds[name])
      if (program) built[name] = program
      else failed = true
    }
    builds = null
    if (failed) for (const name of GALAXY_PROGRAMS) gl.deleteProgram(built[name] ?? null)
    else pass = createGalaxyPass(gl, built)
    return pass
  }

  return {
    get shown () { return shown },
    start,
    waiting,
    draw (frame, whole, width, height, ratio, zoom, zoomX, zoomY, trail) {
      shown = false
      if (frame.brightness <= 0) return true
      const drawer = ready(whole)
      if (!drawer) return failed
      drawer.draw(frame, width, height, ratio, zoom, zoomX, zoomY, trail)
      shown = true
      return true
    },
    point (program) {
      let held = pointed.get(program)
      if (!held) {
        held = { at: gl.getUniformLocation(program, 'u_image'), unit: TEXTURE_UNITS.scene }
        pointed.set(program, held)
      }
      const unit = shown ? TEXTURE_UNITS.galaxy : TEXTURE_UNITS.scene
      if (held.unit === unit) return
      held.unit = unit
      gl.uniform1i(held.at, unit)
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of GALAXY_PROGRAMS) dropProgram(gl, builds[name])
    }
  }
}
