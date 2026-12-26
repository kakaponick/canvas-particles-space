// A supernova's passes on the card (supernova.ts, supernova_glsl.ts, supernova_knots.ts): the maps its shape is read
// from, laid once for a seed, and each frame the march along the picture's rays and the knots over it, into two
// layers of light and of what it lets through: what lies behind the blast's middle, which the composite reads through
// the holes' lens, and what lies before it.

import { ATTRIBUTE_LOCATIONS, finishProgram, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put3, put4, rowUniforms, setUniform2f, setUniform3f, setUniform4f } from './gl_uniforms'
import { KNOTS_MOST, KNOTS_SIDE, supernovaKnotFragment, supernovaKnotVertex, supernovaKnotsFragment } from './supernova_knots'
import {
  SUPERNOVA_ROWS, SUPERNOVA_VERTEX, SUPERNOVA_VOLUME, supernovaMarchFragment, supernovaVolumeFragment
} from './supernova_glsl'
import { THREAD_ROWS, THREAD_SHARE, THREAD_WAVES, netHigh, netTiles, threadFragment, threadLayFragment, threadWavesFragment } from './supernova_threads'
import { CLOUD_ROWS, DUST_CLOUD, DUST_MAP, DUST_ROWS, DUST_SHADE, blastDustFragment, dustCloudFragment, dustMapFragment, dustShadeFragment, type BlastDust } from './blast_dust'
import type { SceneColor } from './scene_color'
import { bentShare, type SupernovaFrame, type SupernovaLook, type SupernovaView } from './supernova'
import { SCREEN_GAMMA } from './shift_light'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

// Slices of the stirring's map a frame of the page lays: some 2 ms of an RTX 3070 each, the whole map in half a second
const STIRRED_A_FRAME = 4
// What the dust's cloud is laid from
const CLOUD_KEYS = ['depth', 'hollows', 'tile', 'level', 'edge', 'curl', 'threads', 'contrast', 'rough', 'seed'] as const satisfies readonly (keyof BlastDust)[]

export interface SupernovaPrograms {
  volume: ProgramBuild | null
  knots: ProgramBuild | null
  march: ProgramBuild | null
  knot: ProgramBuild | null
  dust: ProgramBuild | null
  waves: ProgramBuild | null
  threads: ProgramBuild | null
  threadLay: ProgramBuild | null
  dustMap: ProgramBuild | null
  dustCloud: ProgramBuild | null
  dustShade: ProgramBuild | null
}

/** Hands the passes' programs to the driver */
export function startSupernovaPrograms (gl: WebGL2RenderingContext): SupernovaPrograms {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return {
    volume: startProgram(gl, SUPERNOVA_VERTEX, supernovaVolumeFragment, quad),
    knots: startProgram(gl, SUPERNOVA_VERTEX, supernovaKnotsFragment, quad),
    march: startProgram(gl, SUPERNOVA_VERTEX, supernovaMarchFragment, quad),
    knot: startProgram(gl, supernovaKnotVertex, supernovaKnotFragment, {}),
    dust: startProgram(gl, SUPERNOVA_VERTEX, blastDustFragment, quad),
    waves: startProgram(gl, SUPERNOVA_VERTEX, threadWavesFragment, quad),
    threads: startProgram(gl, SUPERNOVA_VERTEX, threadFragment, quad),
    threadLay: startProgram(gl, SUPERNOVA_VERTEX, threadLayFragment, quad),
    dustMap: startProgram(gl, SUPERNOVA_VERTEX, dustMapFragment, quad),
    dustCloud: startProgram(gl, SUPERNOVA_VERTEX, dustCloudFragment, quad),
    dustShade: startProgram(gl, SUPERNOVA_VERTEX, dustShadeFragment, quad)
  }
}

/** The passes, their maps and layers made; null where a program does not build. `builds` are startSupernovaPrograms' */
export function createSupernovaPass (gl: WebGL2RenderingContext, builds = startSupernovaPrograms(gl)) {
  const volumeProgram = finishProgram(gl, builds.volume)
  const knotsProgram = finishProgram(gl, builds.knots)
  const marchProgram = finishProgram(gl, builds.march)
  const knotProgram = finishProgram(gl, builds.knot)
  const dustProgram = finishProgram(gl, builds.dust)
  const wavesProgram = finishProgram(gl, builds.waves)
  const threadsProgram = finishProgram(gl, builds.threads)
  const threadLayProgram = finishProgram(gl, builds.threadLay)
  const dustMapProgram = finishProgram(gl, builds.dustMap)
  const dustCloudProgram = finishProgram(gl, builds.dustCloud)
  const dustShadeProgram = finishProgram(gl, builds.dustShade)
  const programs = [
    volumeProgram, knotsProgram, marchProgram, knotProgram, wavesProgram, threadsProgram, threadLayProgram, dustProgram, dustMapProgram, dustCloudProgram, dustShadeProgram
  ]
  if (
    !wavesProgram || !threadsProgram || !threadLayProgram || !dustProgram || !dustMapProgram || !dustCloudProgram || !dustShadeProgram || !volumeProgram || !knotsProgram || !marchProgram ||
    !knotProgram
  ) {
    for (const program of programs) gl.deleteProgram(program)
    return null
  }

  const volume = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.supernova)
  gl.bindTexture(gl.TEXTURE_3D, volume)
  // Its coarser levels are the turbulence averaged, for a march whose step is longer than its finest eddies
  gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(SUPERNOVA_VOLUME), gl.RGBA8, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
  // The waves an old shock's front stands in (supernova_threads.ts), their value and their slope, and how they bend
  const [waves, bends] = [VOLUME_UNITS.supernovaWaves, VOLUME_UNITS.supernovaBends].map(unit => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_3D, texture)
    gl.texStorage3D(gl.TEXTURE_3D, 3, gl.RGBA16F, THREAD_WAVES, THREAD_WAVES, THREAD_WAVES)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
    return texture
  })
  // The strokes' three maps, a layer each, read a texel a stroke
  const knots = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.supernovaKnots)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, knots)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, KNOTS_SIDE, KNOTS_SIDE, 3)
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.NEAREST)
  let layers = gl.createTexture()
  let threadLayers = gl.createTexture()
  const threadBuffer = gl.createFramebuffer()
  const framebuffer = gl.createFramebuffer()
  const layersBuffer = gl.createFramebuffer()
  // The knots take no attribute: an array of their own, with none on
  const bare = gl.createVertexArray()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

  const uniformsOf = (program: WebGLProgram) => ({
    ...rowUniforms(gl, program, SUPERNOVA_ROWS),
    right: getUniform(gl, program, 'u_snRight'),
    down: getUniform(gl, program, 'u_snDown'),
    ahead: getUniform(gl, program, 'u_snAhead'),
    hydrogen: getUniform(gl, program, 'u_snHydrogen'),
    oxygen: getUniform(gl, program, 'u_snOxygen'),
    sulphur: getUniform(gl, program, 'u_snSulphur'),
    smoke: getUniform(gl, program, 'u_snSmoke'),
    knots: getUniform(gl, program, 'u_snKnots'),
    ring: getUniform(gl, program, 'u_snRing'),
    target: getUniform(gl, program, 'u_snTarget')
  })
  const marchUniforms = uniformsOf(marchProgram)
  const knotUniforms = uniformsOf(knotProgram)
  const threadUniforms = { ...uniformsOf(threadsProgram), ...rowUniforms(gl, threadsProgram, THREAD_ROWS) }
  gl.useProgram(threadsProgram)
  gl.uniform1i(gl.getUniformLocation(threadsProgram, 'u_snVolume'), VOLUME_UNITS.supernova)
  gl.uniform1i(gl.getUniformLocation(threadsProgram, 'u_snRipples'), VOLUME_UNITS.supernovaWaves)
  gl.uniform1i(gl.getUniformLocation(threadsProgram, 'u_snBends'), VOLUME_UNITS.supernovaBends)
  gl.useProgram(threadLayProgram)
  gl.uniform1i(gl.getUniformLocation(threadLayProgram, 'u_snThreads'), ARRAY_UNITS.supernovaThreads)
  const threadSize = getUniform(gl, threadLayProgram, 'u_snSize')
  // The picture's camera at the size the threads are drawn at
  const threadView: SupernovaView = { width: 1, height: 1, axisX: 0, axisY: 0, focal: 1, x: 0, y: 0, z: 1, unit: 1, turn: [1, 0, 0, 0, 1, 0, 0, 0, 1] }
  gl.useProgram(marchProgram)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_snVolume'), VOLUME_UNITS.supernova)
  const dustUniforms = {
    ...rowUniforms(gl, dustProgram, DUST_ROWS),
    right: getUniform(gl, dustProgram, 'u_snRight'),
    down: getUniform(gl, dustProgram, 'u_snDown'),
    ahead: getUniform(gl, dustProgram, 'u_snAhead'),
    fresh: getUniform(gl, dustProgram, 'u_dustFresh'),
    old: getUniform(gl, dustProgram, 'u_dustOld'),
    core: getUniform(gl, dustProgram, 'u_dustCore')
  }
  gl.useProgram(dustProgram)
  gl.uniform1i(gl.getUniformLocation(dustProgram, 'u_dustCloud'), VOLUME_UNITS.dustCloud)
  gl.uniform1i(gl.getUniformLocation(dustProgram, 'u_dustShade'), VOLUME_UNITS.dustShade)
  gl.uniform1i(gl.getUniformLocation(dustProgram, 'u_snVolume'), VOLUME_UNITS.supernova)
  gl.useProgram(dustShadeProgram)
  gl.uniform1i(gl.getUniformLocation(dustShadeProgram, 'u_dustCloud'), VOLUME_UNITS.dustCloud)
  gl.uniform1i(gl.getUniformLocation(dustShadeProgram, 'u_dustMap'), VOLUME_UNITS.dustMap)
  gl.uniform1i(gl.getUniformLocation(dustShadeProgram, 'u_snVolume'), VOLUME_UNITS.supernova)
  const shadeUniforms = rowUniforms(gl, dustShadeProgram, CLOUD_ROWS)
  const cloudUniforms = rowUniforms(gl, dustCloudProgram, CLOUD_ROWS)
  gl.useProgram(dustCloudProgram)
  gl.uniform1i(gl.getUniformLocation(dustCloudProgram, 'u_snVolume'), VOLUME_UNITS.supernova)
  gl.uniform1i(gl.getUniformLocation(dustCloudProgram, 'u_dustMap'), VOLUME_UNITS.dustMap)
  gl.useProgram(knotProgram)
  gl.uniform1i(gl.getUniformLocation(knotProgram, 'u_snMaps'), ARRAY_UNITS.supernovaKnots)

  // The dust's stirring and its cloud, made by the first frame that draws them, and what the cloud was laid from
  let dustMap: WebGLTexture | null = null
  let dustCloud: WebGLTexture | null = null
  let dustShade: WebGLTexture | null = null
  // How many slices of the stirring's map are laid
  let stirred = 0
  const cloudLaid = new Float64Array(CLOUD_KEYS.length).fill(NaN)
  let laid = NaN
  let width = 0
  let height = 0

  // A map laid a slice a draw, "attach" pointing the framebuffer at each
  function slices (program: WebGLProgram, seed: number, count: number, size: number, attach: (slice: number) => void, from = 0) {
    gl.useProgram(program)
    gl.uniform1f(gl.getUniformLocation(program, 'u_salt'), 1000 * seed)
    const slice = gl.getUniformLocation(program, 'u_slice')
    gl.viewport(0, 0, size, size)
    for (let i = from; i < count; i++) {
      attach(i)
      gl.uniform1f(slice, i)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
  }

  // The maps of a seed, laid whole: a few milliseconds of the card, once
  function lay (seed: number) {
    if (laid === seed) return
    laid = seed
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.disable(gl.BLEND)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    slices(volumeProgram!, seed, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, volume, 0, slice))
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.supernova)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    slices(wavesProgram!, seed, THREAD_WAVES, THREAD_WAVES, slice => {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, waves, 0, slice)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, bends, 0, slice)
    })
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, null, 0, 0)
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.supernovaWaves)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    const maps = [gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1, gl.COLOR_ATTACHMENT2]
    maps.forEach((attachment, layer) => gl.framebufferTextureLayer(gl.FRAMEBUFFER, attachment, knots, 0, layer))
    gl.drawBuffers(maps)
    slices(knotsProgram!, seed, 1, KNOTS_SIDE, () => {})
    for (const attachment of maps.slice(1)) gl.framebufferTextureLayer(gl.FRAMEBUFFER, attachment, null, 0, 0)
    gl.enable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  function volumeOf (unit: number, format: number, side: number, wrap: number) {
    const made = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_3D, made)
    gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.floor(Math.log2(side)), format, side, side, side)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, wrap)
    return made
  }

  // The dust's cloud, laid anew when a number it is laid from has moved: some milliseconds of the card. The stirring's map
  // under it, laid once, takes a quarter of a second: on the page a few slices a frame, the dust left out meanwhile, and in
  // a frame drawn whole all at once, the same bytes. False while the cloud is not there yet
  function layDust (dust: BlastDust, whole: boolean) {
    if (stirred < DUST_MAP) {
      dustMap ??= volumeOf(VOLUME_UNITS.dustMap, gl.RGBA16F, DUST_MAP, gl.REPEAT)
      const until = whole ? DUST_MAP : Math.min(stirred + STIRRED_A_FRAME, DUST_MAP)
      gl.disable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0])
      slices(dustMapProgram!, 0, until, DUST_MAP, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dustMap, 0, slice), stirred)
      stirred = until
      if (stirred === DUST_MAP) {
        gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.dustMap)
        gl.generateMipmap(gl.TEXTURE_3D)
      }
      gl.enable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
      if (!whole) return false
    }
    let moved = false
    for (let i = 0; i < CLOUD_KEYS.length; i++) {
      if (cloudLaid[i] === dust[CLOUD_KEYS[i]]) continue
      cloudLaid[i] = dust[CLOUD_KEYS[i]]
      moved = true
    }
    if (!moved) return true
    gl.disable(gl.BLEND)
    dustCloud ??= volumeOf(VOLUME_UNITS.dustCloud, gl.R16F, DUST_CLOUD, gl.CLAMP_TO_EDGE)
    dustShade ??= volumeOf(VOLUME_UNITS.dustShade, gl.RGBA16F, DUST_SHADE, gl.CLAMP_TO_EDGE)
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    gl.useProgram(dustCloudProgram)
    put2(gl, cloudUniforms.cloudShape, 'depth', dust.depth, 'hollows', dust.hollows)
    put4(gl, cloudUniforms.cloudGas, 'tile', dust.tile, 'level', dust.level, 'edge', dust.edge, 'curl', dust.curl)
    put3(gl, cloudUniforms.cloudFolds, 'threads', dust.threads, 'contrast', dust.contrast, 'rough', dust.rough)
    slices(dustCloudProgram!, 0.001 * dust.seed, DUST_CLOUD, DUST_CLOUD, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dustCloud, 0, slice))
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.dustCloud)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.useProgram(dustShadeProgram)
    put2(gl, shadeUniforms.cloudShape, 'depth', dust.depth, 'hollows', dust.hollows)
    put4(gl, shadeUniforms.cloudGas, 'tile', dust.tile, 'level', dust.level, 'edge', dust.edge, 'curl', dust.curl)
    slices(dustShadeProgram!, 0.001 * dust.seed, DUST_SHADE, DUST_SHADE, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dustShade, 0, slice))
    gl.enable(gl.BLEND)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return true
  }

  // Two layers of light, bound at `unit` and drawn into by `buffer`
  function layer (unit: number, buffer: WebGLFramebuffer | null, wide: number, high: number) {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, wide, high, 2)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, 0)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, texture, 0, 1)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    return texture
  }

  function resize (wide: number, high: number) {
    if (wide === width && high === height) return
    width = wide
    height = high
    gl.deleteTexture(layers)
    gl.deleteTexture(threadLayers)
    layers = layer(ARRAY_UNITS.supernovaLayers, layersBuffer, width, height)
    threadView.width = Math.max(Math.round(width * THREAD_SHARE), 1)
    threadView.height = Math.max(Math.round(height * THREAD_SHARE), 1)
    threadLayers = layer(ARRAY_UNITS.supernovaThreads, threadBuffer, threadView.width, threadView.height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  const clear = new Float32Array([0, 0, 0, 1])

  function send (u: typeof marchUniforms, look: SupernovaLook, frame: SupernovaFrame, view: SupernovaView) {
    const radius = frame.reach * view.unit
    // The blast's middle, against what it left (kicked the other way), in the scene's axes and the shock's radii
    const { turn } = view
    const x = (view.x * turn[0] + view.y * turn[3] + view.z * turn[6]) / radius - 0.80 * frame.kicked
    const y = (view.x * turn[1] + view.y * turn[4] + view.z * turn[7]) / radius + 0.45 * frame.kicked
    const z = (view.x * turn[2] + view.y * turn[5] + view.z * turn[8]) / radius - 0.40 * frame.kicked
    put4(gl, u.snView, 'axis.x', view.axisX, 'axis.y', view.axisY, 'focal', view.focal, 'height', view.height)
    put4(gl, u.snPlace, 'x', x, 'y', y, 'z', z, 'pixels', view.focal * radius / view.z)
    put4(gl, u.snShock, 'edge', frame.edge, 'reverse', frame.reverse, 'contact', frame.contact, 'aged', frame.aged)
    put4(gl, u.snLight, 'photosphere', frame.photosphere, 'kelvin', frame.kelvin, 'depth', frame.depth, 'glow', frame.glow)
    put4(gl, u.snStage, 'stage', frame.stage, 'grown', frame.stage < 2 ? frame.breakout : frame.flown, 'shocked', frame.shocked, 'bright', look.supernova * frame.flash)
    put4(gl, u.snGas, 'drawn', look.supernovaDrawn, 'sheets', look.supernovaSheets * frame.shocked, 'haze', look.supernovaHaze, 'lumps', look.supernovaLumps)
    put4(gl, u.snWind, 'light', look.supernovaWind * frame.shocked, 'reach', look.supernovaWindSize, 'lopsided', look.supernovaLopsided * frame.lopsided, 'age', frame.age)
    setUniform3f(gl, u.right, turn[0], turn[1], turn[2])
    setUniform3f(gl, u.down, turn[3], turn[4], turn[5])
    setUniform3f(gl, u.ahead, turn[6], turn[7], turn[8])
    setUniform3f(gl, u.hydrogen, look.hydrogen.r ** SCREEN_GAMMA, look.hydrogen.g ** SCREEN_GAMMA, look.hydrogen.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.oxygen, look.oxygen.r ** SCREEN_GAMMA, look.oxygen.g ** SCREEN_GAMMA, look.oxygen.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.sulphur, look.sulphur.r ** SCREEN_GAMMA, look.sulphur.g ** SCREEN_GAMMA, look.sulphur.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.smoke, look.smoke.r ** SCREEN_GAMMA, look.smoke.g ** SCREEN_GAMMA, look.smoke.b ** SCREEN_GAMMA)
  }

  // An old shock's threads, drawn at a size of their own and added to the light the march left, letting through what it does
  function drawThreads (look: SupernovaLook, frame: SupernovaFrame, view: SupernovaView) {
    const u = threadUniforms
    gl.useProgram(threadsProgram)
    threadView.axisX = view.axisX * threadView.width / view.width
    threadView.axisY = view.axisY * threadView.height / view.height
    threadView.focal = view.focal * threadView.width / view.width
    threadView.x = view.x
    threadView.y = view.y
    threadView.z = view.z
    threadView.unit = view.unit
    threadView.turn = view.turn
    send(u, look, frame, threadView)
    // Tiles of the waves on a radius for ripples as long as the setting: their longest is 0.4 of a tile
    const tiles = 0.4 / look.supernovaRippleSize
    put4(gl, u.snWaves, 'broad', 0.28 * look.supernovaFolds, 'ripple', 0.0056 * look.supernovaRipples * look.supernovaRippleSize / 0.027, 'tiles', tiles, 'step', 0.16 * look.supernovaRippleSize)
    put4(gl, u.snZones, 'thin', look.supernovaThread, 'cooling', look.supernovaCooling, 'cooled', look.supernovaCooled, 'veil', look.supernovaVeil)
    put4(gl, u.snClouds, 'cover', look.supernovaCover, 'torn', look.supernovaTorn, 'bare', look.supernovaBare, 'stretch', look.supernovaStretch)
    put4(gl, u.snNet, 'tiles', netTiles(look.supernovaNetSize), 'deep', look.supernovaNetDepth, 'light', look.supernovaNetLight, 'high', netHigh(look.supernovaNetSize))
    gl.bindFramebuffer(gl.FRAMEBUFFER, threadBuffer)
    gl.viewport(0, 0, threadView.width, threadView.height)
    gl.clearBufferfv(gl.COLOR, 0, clear)
    gl.clearBufferfv(gl.COLOR, 1, clear)
    gl.disable(gl.BLEND)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
    gl.viewport(0, 0, width, height)
    gl.useProgram(threadLayProgram)
    setUniform2f(gl, threadSize, width, height)
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }

  // Draws the frame's blast into the layers; leaves the page's blending and the scene's array as it found them, the
  // screen bound, and the viewport to its caller
  function draw (look: SupernovaLook, frame: SupernovaFrame, view: SupernovaView) {
    lay(look.supernovaSeed)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
    gl.viewport(0, 0, width, height)
    gl.clearBufferfv(gl.COLOR, 0, clear)
    gl.clearBufferfv(gl.COLOR, 1, clear)
    if (frame.stage > 0) {
      gl.disable(gl.BLEND)
      gl.useProgram(marchProgram)
      send(marchUniforms, look, frame, view)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      gl.enable(gl.BLEND)
      if (frame.stage > 1 && frame.aged > 0 && look.supernovaSheets > 0) drawThreads(look, frame, view)
      const count = Math.min(Math.round(look.supernovaKnots * 1000), KNOTS_MOST)
      if (frame.stage > 1 && count > 0 && look.supernovaKnotLight > 0) {
        gl.useProgram(knotProgram)
        send(knotUniforms, look, frame, view)
        const degree = Math.PI / 180
        setUniform4f(gl, knotUniforms.knots, count, 5.6 * look.supernovaKnotLight / count, look.supernovaKnotSize, look.supernovaHairs)
        setUniform4f(gl, knotUniforms.ring, look.supernovaRing, look.supernovaRingSize / frame.reach, look.supernovaRingTilt * degree, look.supernovaRingTurn * degree)
        setUniform2f(gl, knotUniforms.target, width, height)
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
        const held = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
        gl.bindVertexArray(bare)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
        gl.bindVertexArray(held)
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // Adds the dust a blast's light echoes on to the layers draw left, `fresh` the colour of the light it was just struck by
  // and `old` the one it cools to
  function drawDust (dust: BlastDust, fresh: SceneColor, old: SceneColor, core: SceneColor, view: SupernovaView, whole: boolean) {
    const { turn, unit } = view
    const u = dustUniforms
    if (!layDust(dust, whole)) return false
    gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
    gl.viewport(0, 0, width, height)
    gl.useProgram(dustProgram)
    put4(gl, u.dustView, 'axis.x', view.axisX, 'axis.y', view.axisY, 'focal', view.focal, 'height', view.height)
    put4(gl, u.dustPlace,
      'x', (view.x * turn[0] + view.y * turn[3] + view.z * turn[6]) / unit,
      'y', (view.x * turn[1] + view.y * turn[4] + view.z * turn[7]) / unit,
      'z', (view.x * turn[2] + view.y * turn[5] + view.z * turn[8]) / unit, 'light', dust.light)
    put4(gl, u.dustGlow, 'decay', dust.decay, 'swell', dust.swell, 'floor', dust.floor, 'swept', dust.swept)
    put4(gl, u.dustLight, 'power', dust.power, 'reach', dust.reach, 'forward', dust.forward, 'sweep', dust.sweep)
    put3(gl, u.dustShell, 'radius', dust.shell, 'dims', dust.dims, 'starlight', dust.starlight)
    put4(gl, u.dustTone, 'cools', dust.cools, 'haze', dust.haze, 'threads', dust.threads, 'comb', 13 * dust.contrast * dust.rough)
    setUniform3f(gl, u.core, dust.core * core.r ** SCREEN_GAMMA, dust.core * core.g ** SCREEN_GAMMA, dust.core * core.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.right, turn[0], turn[1], turn[2])
    setUniform3f(gl, u.down, turn[3], turn[4], turn[5])
    setUniform3f(gl, u.ahead, turn[6], turn[7], turn[8])
    setUniform3f(gl, u.fresh, fresh.r ** SCREEN_GAMMA, fresh.g ** SCREEN_GAMMA, fresh.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.old, old.r ** SCREEN_GAMMA, old.g ** SCREEN_GAMMA, old.b ** SCREEN_GAMMA)
    // The dust lies round all the blast has thrown so far, so it stands before the layer it is laid on
    gl.blendFuncSeparate(gl.ONE, gl.SRC_ALPHA, gl.ZERO, gl.SRC_ALPHA)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return true
  }

  function dispose () {
    for (const program of programs) gl.deleteProgram(program)
    for (const texture of [volume, waves, bends, knots, layers, threadLayers, dustMap, dustCloud, dustShade]) gl.deleteTexture(texture)
    gl.deleteFramebuffer(framebuffer)
    gl.deleteFramebuffer(layersBuffer)
    gl.deleteFramebuffer(threadBuffer)
    gl.deleteVertexArray(bare)
  }

  // How much of the sky's bend its far layer shows: the gas that shines behind the middle lies about 0.8 of the way out to
  // the contact between the ejecta and the swept gas, the dust at its shell
  function bent (frame: SupernovaFrame, dust: BlastDust, view: SupernovaView) {
    const behind = frame.stage > 1 ? 0.8 * Math.min(frame.edge, frame.contact) * frame.reach : dust.shell
    return bentShare(behind * view.unit, Math.hypot(view.x, view.y, view.z))
  }

  return { resize, draw, drawDust, bent, dispose, layers: () => layers }
}

export type SupernovaPass = NonNullable<ReturnType<typeof createSupernovaPass>>
