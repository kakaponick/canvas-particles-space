// A supernova's passes on the card (supernova.ts, supernova_glsl.ts, supernova_knots.ts): the maps its shape is read
// from, laid once for a seed, and each frame the march along the picture's rays, the haze (supernova_haze.ts) and the
// knots over it, into two layers of light and of what it lets through: what lies behind the blast's middle, which the composite reads through
// the holes' lens, and what lies before it.

import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put3, put4, rowUniforms, setUniform2f, setUniform3f, setUniform4f } from './gl_uniforms'
import { KNOTS_MAPS, KNOTS_MOST, KNOTS_SIDE, supernovaKnotFragment, supernovaKnotVertex, supernovaKnotsFragment } from './supernova_knots'
import {
  SUPERNOVA_ROWS, SUPERNOVA_VERTEX, SUPERNOVA_VOLUME, supernovaMarchFragment, supernovaVolumeFragment
} from './supernova_glsl'
import { HAZE_VOLUME, hazeFragment, hazeLayFragment } from './supernova_haze'
import { THREAD_ROWS, THREAD_SHARE, THREAD_WAVES, netHigh, netTiles, threadFragment, threadLayFragment, threadWavesFragment } from './supernova_threads'
import { CLOUD_ROWS, DUST_CLOUD, DUST_MAP, DUST_ROWS, DUST_SHADE, blastDustFragment, dustCloudFragment, dustMapFragment, dustShadeFragment, type BlastDust } from './blast_dust'
import { LAID, LEFT, NEVER, createViewSets, type BodyLayers, type BodyPass } from './body_layer'
import type { SceneColor } from './scene_color'
import { bentShare, hazeShown, layBodyView, threadsShown, type SupernovaFrame, type SupernovaLaid, type SupernovaLook, type SupernovaView } from './supernova'
import { SCREEN_GAMMA } from './shift_light'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

// Slices of the stirring's map a frame of the page lays: some 2 ms of an RTX 3070 each, the whole map in half a second
const STIRRED_A_FRAME = 4
// What the dust's cloud is laid from
const CLOUD_KEYS = ['depth', 'hollows', 'tile', 'level', 'edge', 'curl', 'threads', 'contrast', 'rough', 'seed'] as const satisfies readonly (keyof BlastDust)[]

// The passes in the order the driver is handed their programs, the parts a frame may do without after the body's, and each
// part's own: a page waits for those its frame draws, not for all, and a film's render starts those its frames draw alone
const PROGRAMS = {
  volume: [SUPERNOVA_VERTEX, supernovaVolumeFragment],
  knots: [SUPERNOVA_VERTEX, supernovaKnotsFragment],
  march: [SUPERNOVA_VERTEX, supernovaMarchFragment],
  knot: [supernovaKnotVertex, supernovaKnotFragment],
  lay: [SUPERNOVA_VERTEX, threadLayFragment],
  hazeLay: [SUPERNOVA_VERTEX, hazeLayFragment],
  haze: [SUPERNOVA_VERTEX, hazeFragment],
  waves: [SUPERNOVA_VERTEX, threadWavesFragment],
  threads: [SUPERNOVA_VERTEX, threadFragment],
  dustMap: [SUPERNOVA_VERTEX, dustMapFragment],
  dustCloud: [SUPERNOVA_VERTEX, dustCloudFragment],
  dustShade: [SUPERNOVA_VERTEX, dustShadeFragment],
  dust: [SUPERNOVA_VERTEX, blastDustFragment]
} as const
type ProgramName = keyof typeof PROGRAMS
const PARTS = {
  body: ['volume', 'knots', 'march', 'knot', 'lay'],
  haze: ['hazeLay', 'haze'],
  threads: ['waves', 'threads'],
  dust: ['dustMap', 'dustCloud', 'dustShade', 'dust']
} as const satisfies Record<string, readonly ProgramName[]>
export type SupernovaPart = keyof typeof PARTS
type Taken<Names extends readonly ProgramName[]> = { [Index in keyof Names]: WebGLProgram }

/** The programs handed to the driver: null one that was taken or could not be made, no key one not started yet */
export type SupernovaPrograms = Partial<Record<ProgramName, ProgramBuild | null>>

/** Hands a part's programs to the driver, those of `builds` left as they are */
export function startSupernovaPart (gl: WebGL2RenderingContext, builds: SupernovaPrograms, part: SupernovaPart) {
  for (const name of PARTS[part]) {
    if (builds[name] !== undefined) continue
    const [vertex, fragment] = PROGRAMS[name]
    builds[name] = startProgram(gl, vertex, fragment, name === 'knot' ? {} : { a_position: ATTRIBUTE_LOCATIONS.position })
  }
}

/** Hands every part's programs to the driver */
export function startSupernovaPrograms (gl: WebGL2RenderingContext): SupernovaPrograms {
  const builds: SupernovaPrograms = {}
  for (const part of Object.keys(PARTS) as SupernovaPart[]) startSupernovaPart(gl, builds, part)
  return builds
}

// Whether the driver has a part's programs, which are started if they are not
function partDone (gl: WebGL2RenderingContext, builds: SupernovaPrograms, part: SupernovaPart, parallel: KHR_parallel_shader_compile | null) {
  startSupernovaPart(gl, builds, part)
  for (const name of PARTS[part]) if (!programDone(gl, builds[name] ?? null, parallel)) return false
  return true
}

/** Whether the driver has every program a frame's blast and dust are drawn by */
export function supernovaReady (gl: WebGL2RenderingContext, builds: SupernovaPrograms, look: SupernovaLook, frame: SupernovaFrame, dusty: boolean, parallel: KHR_parallel_shader_compile | null) {
  const done = (part: SupernovaPart) => partDone(gl, builds, part, parallel)
  return done('body') && (!hazeShown(look, frame) || done('haze')) && (!threadsShown(look, frame) || done('threads')) && (!dusty || done('dust'))
}

/**
 * The passes, their maps and layers made; null where the body's programs do not build. `builds` are those started, all of them
 * (startSupernovaPrograms) or a part at a time (startSupernovaPart); a part but the body is taken by the first frame that draws
 * it, which on the page does without one the driver still compiles.
 */
export function createSupernovaPass (gl: WebGL2RenderingContext, builds: SupernovaPrograms, parallel: KHR_parallel_shader_compile | null) {
  const programs: WebGLProgram[] = []
  const start = (part: SupernovaPart) => { startSupernovaPart(gl, builds, part) }
  // A part's programs, each a call; null where one does not build
  function finish<Name extends SupernovaPart> (part: Name) {
    start(part)
    const made = PARTS[part].map(name => {
      const program = finishProgram(gl, builds[name] ?? null)
      builds[name] = null
      if (program) programs.push(program)
      return program
    })
    return made.every(program => program !== null) ? made as unknown as Taken<typeof PARTS[Name]> : null
  }
  const body = finish('body')
  if (!body) {
    for (const program of programs) gl.deleteProgram(program)
    for (const build of Object.values(builds)) dropProgram(gl, build)
    return null
  }
  const [volumeProgram, knotsProgram, marchProgram, knotProgram, layProgram] = body

  const volume = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.supernova)
  gl.bindTexture(gl.TEXTURE_3D, volume)
  // Its coarser levels are the turbulence averaged, for a march whose step is longer than its finest eddies
  gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(SUPERNOVA_VOLUME), gl.RGBA8, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
  // The strokes' three maps, a layer each, read a texel a stroke
  const knots = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.supernovaKnots)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, knots)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, KNOTS_SIDE, KNOTS_SIDE, KNOTS_MAPS)
  for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.NEAREST)
  const views = createViewSets(
    () => ({ threads: null as WebGLTexture | null, buffer: gl.createFramebuffer(), width: 0, height: 0 }),
    ({ threads }) => {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.supernovaThreads)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, threads)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    })
  let kept = views.sets[0]
  const framebuffer = gl.createFramebuffer()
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
  gl.useProgram(layProgram)
  gl.uniform1i(gl.getUniformLocation(layProgram, 'u_snThreads'), ARRAY_UNITS.supernovaThreads)
  const laySize = getUniform(gl, layProgram, 'u_snSize')
  // The picture's camera at the size the threads are drawn at
  const threadView: SupernovaView = { width: 1, height: 1, axisX: 0, axisY: 0, focal: 1, x: 0, y: 0, z: 1, unit: 1, turn: [1, 0, 0, 0, 1, 0, 0, 0, 1] }
  gl.useProgram(marchProgram)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_snVolume'), VOLUME_UNITS.supernova)
  gl.useProgram(knotProgram)
  gl.uniform1i(gl.getUniformLocation(knotProgram, 'u_snMaps'), ARRAY_UNITS.supernovaKnots)

  // The haze's part, its volume made with it, and the seed that is laid from
  function makeHaze () {
    const made = finish('haze')
    if (!made) return null
    const [lay, program] = made
    const texture = volumeOf(VOLUME_UNITS.supernovaHaze, gl.RG8, HAZE_VOLUME, gl.CLAMP_TO_EDGE, 1)
    const uniforms = uniformsOf(program)
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_snHaze'), VOLUME_UNITS.supernovaHaze)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return { lay, program, texture, uniforms, laid: NaN }
  }

  // An old shock's: the waves its front stands in (supernova_threads.ts), their value and their slope, and how they bend
  function makeThreads () {
    const made = finish('threads')
    if (!made) return null
    const [lay, program] = made
    const waves = volumeOf(VOLUME_UNITS.supernovaWaves, gl.RGBA16F, THREAD_WAVES, gl.REPEAT, 3)
    const bends = volumeOf(VOLUME_UNITS.supernovaBends, gl.RGBA16F, THREAD_WAVES, gl.REPEAT, 3)
    const uniforms = { ...uniformsOf(program), ...rowUniforms(gl, program, THREAD_ROWS) }
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_snVolume'), VOLUME_UNITS.supernova)
    gl.uniform1i(gl.getUniformLocation(program, 'u_snRipples'), VOLUME_UNITS.supernovaWaves)
    gl.uniform1i(gl.getUniformLocation(program, 'u_snBends'), VOLUME_UNITS.supernovaBends)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return { lay, program, waves, bends, uniforms, laid: NaN }
  }

  // The dust's
  function makeDust () {
    const made = finish('dust')
    if (!made) return null
    const [map, cloud, shade, program] = made
    const uniforms = {
      ...rowUniforms(gl, program, DUST_ROWS),
      right: getUniform(gl, program, 'u_snRight'),
      down: getUniform(gl, program, 'u_snDown'),
      ahead: getUniform(gl, program, 'u_snAhead'),
      fresh: getUniform(gl, program, 'u_dustFresh'),
      old: getUniform(gl, program, 'u_dustOld'),
      core: getUniform(gl, program, 'u_dustCore')
    }
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_dustCloud'), VOLUME_UNITS.dustCloud)
    gl.uniform1i(gl.getUniformLocation(program, 'u_dustShade'), VOLUME_UNITS.dustShade)
    gl.uniform1i(gl.getUniformLocation(program, 'u_snVolume'), VOLUME_UNITS.supernova)
    gl.useProgram(shade)
    gl.uniform1i(gl.getUniformLocation(shade, 'u_dustCloud'), VOLUME_UNITS.dustCloud)
    gl.uniform1i(gl.getUniformLocation(shade, 'u_dustMap'), VOLUME_UNITS.dustMap)
    gl.uniform1i(gl.getUniformLocation(shade, 'u_snVolume'), VOLUME_UNITS.supernova)
    gl.useProgram(cloud)
    gl.uniform1i(gl.getUniformLocation(cloud, 'u_snVolume'), VOLUME_UNITS.supernova)
    gl.uniform1i(gl.getUniformLocation(cloud, 'u_dustMap'), VOLUME_UNITS.dustMap)
    return { map, cloud, shade, program, uniforms, shadeUniforms: rowUniforms(gl, shade, CLOUD_ROWS), cloudUniforms: rowUniforms(gl, cloud, CLOUD_ROWS) }
  }

  // The parts taken: null one that does not build, undefined one no frame has drawn yet
  let haze: ReturnType<typeof makeHaze> | undefined
  let threads: ReturnType<typeof makeThreads> | undefined
  let dusts: ReturnType<typeof makeDust> | undefined
  // Whether a part may be taken now: a frame drawn whole waits for the driver, the page's asks it
  const may = (part: SupernovaPart, whole: boolean) => whole || partDone(gl, builds, part, parallel)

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
    slices(volumeProgram, seed, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, volume, 0, slice))
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.supernova)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    slices(knotsProgram, seed, KNOTS_MAPS, KNOTS_SIDE, map => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, knots, 0, map))
    gl.enable(gl.BLEND)
  }

  // The same of a part's own maps, by the first frame that draws it
  function layHaze (made: NonNullable<typeof haze>, seed: number) {
    if (made.laid === seed) return
    made.laid = seed
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.disable(gl.BLEND)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    slices(made.lay, seed, HAZE_VOLUME, HAZE_VOLUME, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, made.texture, 0, slice))
    gl.enable(gl.BLEND)
  }
  function layWaves (made: NonNullable<typeof threads>, seed: number) {
    if (made.laid === seed) return
    made.laid = seed
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.disable(gl.BLEND)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    slices(made.lay, seed, 2 * THREAD_WAVES, THREAD_WAVES, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, slice < THREAD_WAVES ? made.waves : made.bends, 0, slice % THREAD_WAVES))
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.supernovaWaves)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.enable(gl.BLEND)
  }

  function volumeOf (unit: number, format: number, side: number, wrap: number, levels = 1 + Math.floor(Math.log2(side))) {
    const made = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_3D, made)
    gl.texStorage3D(gl.TEXTURE_3D, levels, format, side, side, side)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, wrap)
    return made
  }

  // The dust's cloud, laid anew when a number it is laid from has moved: some milliseconds of the card. The stirring's map
  // under it, laid once, takes a quarter of a second: on the page a few slices a frame, the dust left out meanwhile, and in
  // a frame drawn whole all at once, the same bytes. False while the cloud is not there yet
  function layDust (made: NonNullable<typeof dusts>, dust: BlastDust, whole: boolean) {
    const { cloudUniforms, shadeUniforms } = made
    if (stirred < DUST_MAP) {
      dustMap ??= volumeOf(VOLUME_UNITS.dustMap, gl.RGBA16F, DUST_MAP, gl.REPEAT)
      const until = whole ? DUST_MAP : Math.min(stirred + STIRRED_A_FRAME, DUST_MAP)
      gl.disable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
      gl.drawBuffers([gl.COLOR_ATTACHMENT0])
      slices(made.map, 0, until, DUST_MAP, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dustMap, 0, slice), stirred)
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
    gl.useProgram(made.cloud)
    put2(gl, cloudUniforms.cloudShape, 'depth', dust.depth, 'hollows', dust.hollows)
    put4(gl, cloudUniforms.cloudGas, 'tile', dust.tile, 'level', dust.level, 'edge', dust.edge, 'curl', dust.curl)
    put3(gl, cloudUniforms.cloudFolds, 'threads', dust.threads, 'contrast', dust.contrast, 'rough', dust.rough)
    slices(made.cloud, 0.001 * dust.seed, DUST_CLOUD, DUST_CLOUD, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dustCloud, 0, slice))
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.dustCloud)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.useProgram(made.shade)
    put2(gl, shadeUniforms.cloudShape, 'depth', dust.depth, 'hollows', dust.hollows)
    put4(gl, shadeUniforms.cloudGas, 'tile', dust.tile, 'level', dust.level, 'edge', dust.edge, 'curl', dust.curl)
    slices(made.shade, 0.001 * dust.seed, DUST_SHADE, DUST_SHADE, slice => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, dustShade, 0, slice))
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

  function resize (wide: number, high: number, second: boolean) {
    kept = views.take(second)
    width = wide
    height = high
    threadView.width = Math.max(Math.round(width * THREAD_SHARE), 1)
    threadView.height = Math.max(Math.round(height * THREAD_SHARE), 1)
    if (wide === kept.width && high === kept.height) return
    kept.width = wide
    kept.height = high
    gl.deleteTexture(kept.threads)
    kept.threads = layer(ARRAY_UNITS.supernovaThreads, kept.buffer, threadView.width, threadView.height)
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

  // What is drawn at a size of its own, cleared for it: the haze, and an old shock's threads added to it
  function aside (view: SupernovaView) {
    threadView.axisX = view.axisX * threadView.width / view.width
    threadView.axisY = view.axisY * threadView.height / view.height
    threadView.focal = view.focal * threadView.width / view.width
    threadView.x = view.x
    threadView.y = view.y
    threadView.z = view.z
    threadView.unit = view.unit
    threadView.turn = view.turn
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.buffer)
    gl.viewport(0, 0, threadView.width, threadView.height)
    gl.clearBufferfv(gl.COLOR, 0, clear)
    gl.clearBufferfv(gl.COLOR, 1, clear)
    adds()
  }
  // and laid over the light the march left, letting through what it does
  function layAside (layers: BodyLayers, share: number) {
    layers.open(share)
    adds()
    gl.useProgram(layProgram)
    setUniform2f(gl, laySize, width, height)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }
  // Light alone, over what is there and letting it all through
  function adds () {
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
  }

  function drawHaze (made: NonNullable<typeof haze>, look: SupernovaLook, frame: SupernovaFrame) {
    gl.useProgram(made.program)
    send(made.uniforms, look, frame, threadView)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }

  function drawThreads (made: NonNullable<typeof threads>, look: SupernovaLook, frame: SupernovaFrame) {
    const u = made.uniforms
    gl.useProgram(made.program)
    send(u, look, frame, threadView)
    // Tiles of the waves on a radius for ripples as long as the setting: their longest is 0.4 of a tile
    const tiles = 0.4 / look.supernovaRippleSize
    put4(gl, u.snWaves, 'broad', 0.28 * look.supernovaFolds, 'ripple', 0.0056 * look.supernovaRipples * look.supernovaRippleSize / 0.027, 'tiles', tiles, 'step', 0.16 * look.supernovaRippleSize)
    put4(gl, u.snZones, 'thin', look.supernovaThread, 'cooling', look.supernovaCooling, 'cooled', look.supernovaCooled, 'veil', look.supernovaVeil)
    put4(gl, u.snClouds, 'cover', look.supernovaCover, 'torn', look.supernovaTorn, 'bare', look.supernovaBare, 'stretch', look.supernovaStretch)
    put4(gl, u.snNet, 'tiles', netTiles(look.supernovaNetSize), 'deep', look.supernovaNetDepth, 'light', look.supernovaNetLight, 'high', netHigh(look.supernovaNetSize))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }

  // Lays the frame's blast over what the layers hold, its far part read by `share` of the sky's bend; leaves the scene's array
  // as it found it, the blending and the target to its caller. Returns whether nothing of it was left out for the driver's sake
  function draw (look: SupernovaLook, frame: SupernovaFrame, view: SupernovaView, whole: boolean, layers: BodyLayers, share: number) {
    lay(look.supernovaSeed)
    let all = true
    const smoky = hazeShown(look, frame), threaded = threadsShown(look, frame)
    if (smoky) {
      if (haze === undefined && may('haze', whole)) haze = makeHaze()
      if (haze) layHaze(haze, look.supernovaSeed)
      else if (haze === undefined) all = false
    }
    if (threaded) {
      if (threads === undefined && may('threads', whole)) threads = makeThreads()
      if (threads) layWaves(threads, look.supernovaSeed)
      else if (threads === undefined) all = false
    }
    if (frame.stage > 0) {
      layers.open(share)
      gl.useProgram(marchProgram)
      send(marchUniforms, look, frame, view)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      if ((smoky && haze) || (threaded && threads)) {
        aside(view)
        if (smoky && haze) drawHaze(haze, look, frame)
        if (threaded && threads) drawThreads(threads, look, frame)
        layAside(layers, share)
      }
      const count = Math.min(Math.round(look.supernovaKnots * 1000), KNOTS_MOST)
      if (frame.stage > 1 && count > 0 && look.supernovaKnotLight > 0) {
        gl.useProgram(knotProgram)
        send(knotUniforms, look, frame, view)
        const degree = Math.PI / 180
        setUniform4f(gl, knotUniforms.knots, count, 5.6 * look.supernovaKnotLight / count, look.supernovaKnotSize, look.supernovaHairs)
        setUniform4f(gl, knotUniforms.ring, look.supernovaRing, look.supernovaRingSize / frame.reach, look.supernovaRingTilt * degree, look.supernovaRingTurn * degree)
        setUniform2f(gl, knotUniforms.target, width, height)
        adds()
        const held = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
        gl.bindVertexArray(bare)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count)
        gl.bindVertexArray(held)
      }
    }
    return all
  }

  // Adds the dust a blast's light echoes on to the layers draw left, `fresh` the colour of the light it was just struck by
  // and `old` the one it cools to
  function drawDust (dust: BlastDust, fresh: SceneColor, old: SceneColor, core: SceneColor, view: SupernovaView, whole: boolean, layers: BodyLayers, share: number) {
    const { turn, unit } = view
    if (dusts === undefined && may('dust', whole)) dusts = makeDust()
    // One that does not build is left out for good, one the driver still compiles for now
    if (!dusts) return dusts === null
    const u = dusts.uniforms
    if (!layDust(dusts, dust, whole)) return false
    // The dust lies round all the blast has thrown so far, so it stands before the layers it is laid on
    layers.open(share)
    gl.useProgram(dusts.program)
    put4(gl, u.dustView, 'axis.x', view.axisX, 'axis.y', view.axisY, 'focal', view.focal, 'height', view.height)
    put4(gl, u.dustPlace,
      'x', (view.x * turn[0] + view.y * turn[3] + view.z * turn[6]) / unit,
      'y', (view.x * turn[1] + view.y * turn[4] + view.z * turn[7]) / unit,
      'z', (view.x * turn[2] + view.y * turn[5] + view.z * turn[8]) / unit, 'light', dust.light)
    put4(gl, u.dustGlow, 'decay', dust.decay, 'swell', dust.swell, 'floor', dust.floor, 'swept', dust.swept)
    put3(gl, u.dustLight, 'power', dust.power, 'forward', dust.forward, 'sweep', dust.sweep)
    put3(gl, u.dustShell, 'radius', dust.shell, 'dims', dust.dims, 'starlight', dust.starlight)
    put4(gl, u.dustTone, 'cools', dust.cools, 'haze', dust.haze, 'threads', dust.threads, 'comb', 13 * dust.contrast * dust.rough)
    setUniform3f(gl, u.core, dust.core * core.r ** SCREEN_GAMMA, dust.core * core.g ** SCREEN_GAMMA, dust.core * core.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.right, turn[0], turn[1], turn[2])
    setUniform3f(gl, u.down, turn[3], turn[4], turn[5])
    setUniform3f(gl, u.ahead, turn[6], turn[7], turn[8])
    setUniform3f(gl, u.fresh, fresh.r ** SCREEN_GAMMA, fresh.g ** SCREEN_GAMMA, fresh.b ** SCREEN_GAMMA)
    setUniform3f(gl, u.old, old.r ** SCREEN_GAMMA, old.g ** SCREEN_GAMMA, old.b ** SCREEN_GAMMA)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    return true
  }

  function dispose () {
    for (const program of programs) gl.deleteProgram(program)
    for (const build of Object.values(builds)) dropProgram(gl, build)
    for (const texture of [volume, haze?.texture, threads?.waves, threads?.bends, knots, dustMap, dustCloud, dustShade]) gl.deleteTexture(texture ?? null)
    gl.deleteFramebuffer(framebuffer)
    for (const { threads, buffer } of views.sets) {
      gl.deleteTexture(threads)
      gl.deleteFramebuffer(buffer)
    }
    gl.deleteVertexArray(bare)
  }

  // How much of the sky's bend its far layer shows: the gas that shines behind the middle lies about 0.8 of the way out to
  // the contact between the ejecta and the swept gas, the dust at its shell
  function bent (frame: SupernovaFrame, dust: BlastDust, view: SupernovaView) {
    const behind = frame.stage > 1 ? 0.8 * Math.min(frame.edge, frame.contact) * frame.reach : dust.shell
    return bentShare(behind * view.unit, Math.hypot(view.x, view.y, view.z))
  }

  // How many of its programs the driver still compiles
  function waiting () {
    let left = 0
    for (const build of Object.values(builds)) if (!programDone(gl, build, parallel)) left++
    return left
  }

  return { resize, draw, drawDust, bent, start, waiting, dispose }
}

type SupernovaPass = NonNullable<ReturnType<typeof createSupernovaPass>>

/** What the blast's pass reads of a frame: its numbers, the dust its flash lights and the colours that dust takes */
export interface SupernovaInput {
  supernova: SupernovaLaid
  dust: BlastDust
  composite: { colorLight: SceneColor, colorDust: SceneColor, colorEmber: SceneColor }
}

/**
 * The exploding star and its dust as the renderer holds them (bodies.ts), made by the first frame that shows either. On the
 * page the first of them hands every part's programs to the driver, a frame drawn whole those it draws, as the pass takes them.
 */
export function createSupernovaBody (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): BodyPass<SupernovaInput> {
  let builds: SupernovaPrograms | null = null
  let pass: SupernovaPass | null = null
  let failed = false
  const start = (part: SupernovaPart) => {
    if (pass) pass.start(part)
    else if (!failed) startSupernovaPart(gl, builds ??= {}, part)
  }
  return {
    starts: {
      supernova: () => start('body'), supernovaHaze: () => start('haze'), supernovaThreads: () => start('threads'), supernovaDust: () => start('dust')
    },
    waiting () {
      let left = pass?.waiting() ?? 0
      for (const build of Object.values(builds ?? {})) if (!programDone(gl, build, parallel)) left++
      return left
    },
    stands ({ supernova, dust }, camera) {
      if (failed) return NEVER
      if (pass) return 0
      const started = !builds
      builds ??= camera.whole ? {} : startSupernovaPrograms(gl)
      if (!camera.whole && (started || !supernovaReady(gl, builds, supernova.look, supernova.frame, dust.on > 0, parallel))) return LEFT
      pass = createSupernovaPass(gl, builds, parallel)
      builds = null
      failed = !pass
      return failed ? NEVER : 0
    },
    nearest ({ supernova, dust }, camera) {
      const { view, frame } = supernova
      layBodyView(view, camera, supernova.scale)
      return Math.hypot(view.x, view.y, view.z) - Math.max(frame.stage > 0 ? frame.reach : 0, dust.on > 0 ? dust.shell : 0) * view.unit
    },
    draw ({ supernova, dust, composite: c }, camera, layers) {
      if (!pass) return LEFT
      const { view, look, frame } = supernova
      pass.resize(camera.width, camera.height, camera.second)
      const share = pass.bent(frame, dust, view)
      let all = pass.draw(look, frame, view, camera.whole, layers, share)
      if (dust.on > 0 && !pass.drawDust(dust, c.colorLight, c.colorDust, c.colorEmber, view, camera.whole, layers, share)) all = false
      layers.close()
      return all ? LAID : LAID | LEFT
    },
    dispose () {
      pass?.dispose()
      for (const build of Object.values(builds ?? {})) dropProgram(gl, build)
    }
  }
}
