// A near star's passes on the card (sun.ts, sun_glsl.ts, sun_corona.ts), which the list's pass (system_pass.ts) calls at the star's
// turn among the bodies: the noise volume its face is cut from, laid once; for the ultraviolet and the white corona the field's
// cubes and lines, laid when the field changes; and each frame, on the lattice of its body, the face with what stands round it.
//
// - Its colours go over the farther bodies with no test, by the share of each pixel they cover; gas covers none. Then its disc is
//   marked in the depth the strokes, the lines and the beams are tested against. So a nearer body, laid after, covers the corona
//   with its own soft edge, and what stands behind the corona alone is seen through it.
// - One look, so the field, its cubes and its lines are one set for every star of the list with the face.
//
// A simplification (the operator's standing word of 09.12.2026, taken 28.12.2026): the gas round a star is laid whole before or behind
// another body, by which middle is nearer. It leaves out the part of the gas on the body's other side. It stops holding for a world
// within the corona, some two radii of the star from its middle in white light and one and a half in the ultraviolet: the glow over it
// is right to a half. Nature's would cost the glow summed only up to the world, a depth read and a second sum a pixel, and the strands
// parted by it, a second layer of them: some 0.3 ms in the ultraviolet, 2 ms in white light.

import { createViewSets } from './body_layer'
import { dropProgram, finishProgram, programDone, startProgram, ATTRIBUTE_LOCATIONS, type ProgramBuild } from './gl_program'
import { getUniform, put2, put4, rowUniforms, setUniform1f, setUniform2f } from './gl_uniforms'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { SUPERNOVA_VERTEX, SUPERNOVA_VOLUME, supernovaVolumeFragment } from './supernova_glsl'
import { SUN_PROMINENCES, SUN_REACH_MOST, coronaShown, type SunFrame } from './sun'
import {
  PROMINENCE_THREADS, SUN_FAR_ROWS, SUN_LINE_POINTS, SUN_LINES_SIDE, SUN_REACH, SUN_SKIN, THREAD_POINTS, sunFarFragment, sunLineFragment, sunReachFragment, sunSkinFragment,
  sunStrandFragment, sunStrandVertex
} from './sun_corona'
import { SUN_ROWS, sunBeamFragment, sunFaceFragment, sunMarkFragment } from './sun_glsl'
import { systemBodyVertexShaderSource } from './system_shaders'
import { ARRAY_UNITS, CUBE_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

const TEXTS = {
  noise: supernovaVolumeFragment, face: sunFaceFragment, mark: sunMarkFragment, beam: sunBeamFragment,
  reach: sunReachFragment, skin: sunSkinFragment, line: sunLineFragment, strand: sunStrandFragment, far: sunFarFragment
} as const
type SunProgram = keyof typeof TEXTS
const NAMES = Object.keys(TEXTS) as SunProgram[]
// Those drawn on the lattice of the star's body, by the list's own vertex shader
const ON_LATTICE: readonly SunProgram[] = ['face', 'mark', 'far']
export const SUN_PROGRAMS = NAMES.length
// The light of the white corona, past the choices of Seen in (sunLine.seen of sun_corona.ts)
const WHITE_CORONA = 4
// The field's lines shown by themselves over the white face, drawn as strands from feet of their own
const FIELD_LINES = 5
export type SunPrograms = Record<SunProgram, ProgramBuild | null>

/** Hands the passes' programs to the driver */
export function startSunPrograms (gl: WebGL2RenderingContext): SunPrograms {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return Object.fromEntries(NAMES.map(name => {
    const lattice = ON_LATTICE.includes(name)
    return [name, startProgram(gl, lattice ? systemBodyVertexShaderSource : name === 'strand' ? sunStrandVertex : SUPERNOVA_VERTEX, TEXTS[name], lattice || name === 'strand' ? {} : quad)]
  })) as SunPrograms
}

/** A star of the list as its pass is handed it, an image of it at a time */
export interface SunSeen {
  /** Its radius on the picture, device pixels */
  radius: number
  /** Where its own directions point in the camera's frame (laySunAxes) */
  turned: Float32Array
  /** The share of its face no nearer body covers */
  bare: number
  /** Whether it stands behind what is drawn at the centre */
  behind: boolean
  /** Whether its gas goes over a body behind the centre while it stands before it: the layer tells the two sides by the sign of the
   *  light, so what joins that body's pixel joins its side */
  veils: boolean
  /** How many of its radii of space the lattice has round it before the camera's plane or a hole cuts it */
  room: number
}
/** What the list's pass draws a star by: `Seen` the uniforms every program of a body's face has */
export interface SunStage<Seen> {
  /** The layer the bodies are drawn into, with their depth */
  target: WebGLFramebuffer | null
  /** Points a program at the tables every face reads, and finds its uniforms */
  uniforms: (program: WebGLProgram) => Seen
  /** Sends a program in use what every face is sent of this body, the lattice's ball `swell` of its radii; `behind`: whether its light is told as one's behind the centre;
   *  `deep`: whether it is drawn for its depth */
  send: (u: Seen, swell: number, behind: boolean, deep: boolean) => void
  /** Draws the lattice sent, and leaves none bound */
  lattice: (swell: number, deep: boolean) => void
}

// How far out, in the star's radii, what is drawn round it reaches: a giant's limb out of round, a unit of Uneven Limb; its thin
// air, and the ultraviolet's strands; its glow, in heights of it; the white corona by SUN_REACH_MOST
const UNEVEN_REACH = 0.07
const AIR_REACH = 2.6
const GLOW_REACH = 6
// The field's lines shown by themselves; and the largest granules, percent of the radius, of a star that has spots (Granule Size)
const FIELD_REACH = 2.6
const FIELD_CELLS = 5
// Under so many pixels of radius the strands round a star are not drawn, and up to so many they come
const GAS_FROM = 1.5
const GAS_WHOLE = 5

/** null where a program does not build */
export function createSunPass<Seen> (gl: WebGL2RenderingContext, builds: SunPrograms, stage: SunStage<Seen>) {
  const programs = Object.fromEntries(NAMES.map(name => [name, finishProgram(gl, builds[name])])) as Record<SunProgram, WebGLProgram>
  if (NAMES.some(name => !programs[name])) {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    return null
  }
  const framebuffer = gl.createFramebuffer()
  const noise = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.sunNoise)
  gl.bindTexture(gl.TEXTURE_3D, noise)
  gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(SUPERNOVA_VOLUME), gl.RGBA8, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
  // As large as the picture, a set for each view: the picture before a telescope's beam is laid over it and the strands' light, each with
  // its smaller levels, made by the first frame that blurs and the first that shows strands
  const views = createViewSets(
    () => ({
      plate: null as WebGLTexture | null, plateBuffer: gl.createFramebuffer(), glowing: null as WebGLTexture | null, glowBuffer: gl.createFramebuffer(), width: 0, height: 0
    }),
    ({ plate, glowing }) => {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunPlate)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, plate)
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunGlowing)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, glowing)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    })
  let kept = views.sets[0]
  // What the ultraviolet and an eclipse are drawn from, made by the first frame that shows one
  let farMade = false
  const reach = gl.createTexture()
  const skin = gl.createTexture()
  const lines = [gl.createTexture(), gl.createTexture()]
  const bare = gl.createVertexArray()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

  const uniformsOf = (program: WebGLProgram) => ({
    ...rowUniforms(gl, program, SUN_ROWS),
    ...rowUniforms(gl, program, SUN_FAR_ROWS),
    slice: getUniform(gl, program, 'u_slice'),
    turn: gl.getUniformLocation(program, 'u_bodyTurn'),
    charges: gl.getUniformLocation(program, 'u_sunCharges'),
    stands: gl.getUniformLocation(program, 'u_sunStands'),
    spines: gl.getUniformLocation(program, 'u_sunSpines'),
    // The settings the field it holds was laid from
    held: new Float64Array(4).fill(NaN)
  })
  const face = uniformsOf(programs.face)
  const faceSeen = stage.uniforms(programs.face)
  const markSeen = stage.uniforms(programs.mark)
  const farSeen = stage.uniforms(programs.far)
  const strandSeen = stage.uniforms(programs.strand)
  const reachUniforms = uniformsOf(programs.reach)
  const skinUniforms = uniformsOf(programs.skin)
  const lineUniforms = uniformsOf(programs.line)
  const strandUniforms = uniformsOf(programs.strand)
  const farUniforms = uniformsOf(programs.far)
  for (const name of ['face', 'skin', 'strand', 'far'] as const) {
    gl.useProgram(programs[name])
    gl.uniform1i(gl.getUniformLocation(programs[name], 'u_sunNoise'), VOLUME_UNITS.sunNoise)
    gl.uniform1i(gl.getUniformLocation(programs[name], 'u_sunReach'), CUBE_UNITS.sunReach)
    gl.uniform1i(gl.getUniformLocation(programs[name], 'u_sunSkin'), CUBE_UNITS.sunSkin)
    gl.uniform1i(gl.getUniformLocation(programs[name], 'u_sunEven'), ARRAY_UNITS.sunEven)
    gl.uniform1i(gl.getUniformLocation(programs[name], 'u_sunOdd'), ARRAY_UNITS.sunOdd)
    gl.uniform1i(gl.getUniformLocation(programs[name], 'u_sunGlowing'), ARRAY_UNITS.sunGlowing)
  }
  gl.useProgram(programs.line)
  const before = getUniform(gl, programs.line, 'u_sunBefore')

  const beam = {
    size: getUniform(gl, programs.beam, 'u_sunTarget'),
    wide: getUniform(gl, programs.beam, 'u_sunBeam'),
    behind: getUniform(gl, programs.beam, 'u_sunBehind')
  }
  gl.useProgram(programs.beam)
  gl.uniform1i(gl.getUniformLocation(programs.beam, 'u_sunPlate'), ARRAY_UNITS.sunPlate)

  let noiseLaid = false
  let width = 0
  let height = 0

  function layNoise () {
    if (noiseLaid) return
    noiseLaid = true
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.disable(gl.BLEND)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    gl.useProgram(programs.noise)
    gl.uniform1f(gl.getUniformLocation(programs.noise, 'u_salt'), 7)
    const slice = gl.getUniformLocation(programs.noise, 'u_slice')
    gl.viewport(0, 0, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
    for (let i = 0; i < SUPERNOVA_VOLUME; i++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, noise, 0, i)
      gl.uniform1f(slice, i)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0)
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.sunNoise)
    gl.generateMipmap(gl.TEXTURE_3D)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.enable(gl.BLEND)
  }

  // Takes a view of this size
  function resize (wide: number, high: number, second: boolean) {
    kept = views.take(second)
    width = wide
    height = high
    if (wide === kept.width && high === kept.height) return
    kept.width = wide
    kept.height = high
    gl.deleteTexture(kept.plate)
    kept.plate = null
    gl.deleteTexture(kept.glowing)
    kept.glowing = null
  }

  // The cubes and the lines' arrays
  function makeFar () {
    if (farMade) return
    farMade = true
    for (const [unit, cube, size, format] of [[CUBE_UNITS.sunReach, reach, SUN_REACH, gl.RGBA16F], [CUBE_UNITS.sunSkin, skin, SUN_SKIN, gl.RGBA16F]] as const) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube)
      gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 1 + Math.floor(Math.log2(size)), format, size, size)
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    }
    for (let i = 0; i < 2; i++) {
      gl.activeTexture(gl.TEXTURE0 + (i === 0 ? ARRAY_UNITS.sunEven : ARRAY_UNITS.sunOdd))
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, lines[i])
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32F, SUN_LINES_SIDE, SUN_LINES_SIDE, SUN_LINE_POINTS / 2)
      for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.NEAREST)
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // A cube of the star, a face a draw, with its smaller levels
  function layCube (program: WebGLProgram, u: Uniforms, cube: WebGLTexture, size: number, unit: number, frame: SunFrame) {
    gl.useProgram(program)
    send(u, frame)
    gl.viewport(0, 0, size, size)
    for (let i = 0; i < 6; i++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, cube, 0)
      setUniform1f(gl, u.slice, i)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  type Uniforms = ReturnType<typeof uniformsOf>

  // What the cubes were laid from: the field's own settings, then those of the skin; and the lines: the field's, and whether their
  // feet are those of the field shown by itself
  const laidFrom = new Float64Array(7).fill(NaN)
  const linesFrom = new Float64Array(5).fill(NaN)

  function layLines (frame: SunFrame, light: number) {
    const { from } = frame
    const own = light === FIELD_LINES ? 1 : 0
    if (linesFrom[0] === from[0] && linesFrom[1] === from[1] && linesFrom[2] === from[2] && linesFrom[3] === from[3] && linesFrom[4] === own) return
    linesFrom.set(from)
    linesFrom[4] = own
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    gl.useProgram(programs.line)
    send(lineUniforms, frame, nowhere, light)
    gl.viewport(0, 0, SUN_LINES_SIDE, SUN_LINES_SIDE)
    for (let point = 0; point < SUN_LINE_POINTS; point++) {
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, lines[point & 1], 0, point >> 1)
      gl.uniform1i(before.location, (point & 1) === 0 ? ARRAY_UNITS.sunOdd : ARRAY_UNITS.sunEven)
      setUniform1f(gl, lineUniforms.slice, point)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0)
  }

  function layFar (frame: SunFrame, light: number) {
    makeFar()
    layLines(frame, light)
    if (light === FIELD_LINES) return
    const { from, look } = frame
    const moved = laidFrom[0] !== from[0] || laidFrom[1] !== from[1] || laidFrom[2] !== from[2] || laidFrom[3] !== from[3]
    const reskinned = light < WHITE_CORONA && (moved || laidFrom[4] !== light || laidFrom[5] !== look.sunHoles || laidFrom[6] !== look.sunFilaments)
    if (!moved && !reskinned) return
    laidFrom.set(from)
    if (moved) laidFrom[4] = NaN
    if (reskinned) {
      laidFrom[4] = light
      laidFrom[5] = look.sunHoles
      laidFrom[6] = look.sunFilaments
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    if (moved) layCube(programs.reach, reachUniforms, reach, SUN_REACH, CUBE_UNITS.sunReach, frame)
    if (reskinned) layCube(programs.skin, skinUniforms, skin, SUN_SKIN, CUBE_UNITS.sunSkin, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X, null, 0)
  }

  // The strands' light, a layer of its own with its smaller levels, which the far picture reads
  function drawStrands (frame: SunFrame, seen: SunSeen, light: number) {
    if (!kept.glowing) {
      kept.glowing = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunGlowing)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, kept.glowing)
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(Math.max(width, height))), gl.RGBA16F, width, height, 1)
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
      gl.bindFramebuffer(gl.FRAMEBUFFER, kept.glowBuffer)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept.glowing, 0, 0)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.glowBuffer)
    gl.viewport(0, 0, width, height)
    gl.clearBufferfv(gl.COLOR, 0, dark)
    gl.useProgram(programs.strand)
    stage.send(strandSeen, 1, false, false)
    send(strandUniforms, frame, seen, light, 1)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.bindVertexArray(bare)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * SUN_LINE_POINTS, linesOf(frame, light))
    // The prominences' threads, a draw of their own by fewer places: the instances past the lines, of which it has none
    if (light !== FIELD_LINES && frame.look.sunFilaments > 0) {
      const { look } = frame
      put4(gl, strandUniforms.sunGlow, 'loops', look.sunLoops, 'count', 0, 'corona', look.sunCorona, 'height', look.sunCoronaHeight / 100)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * THREAD_POINTS, SUN_PROMINENCES * PROMINENCE_THREADS)
    }
    gl.bindVertexArray(null)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (light === WHITE_CORONA) {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunGlowing)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    }
  }

  const linesOf = ({ look }: SunFrame, light: number) => Math.min(Math.round((light === FIELD_LINES ? look.sunFieldCount : look.sunStrands) * 1000), SUN_LINES_SIDE * SUN_LINES_SIDE)
  const dark = new Float32Array(4)

  function layPlate () {
    if (kept.plate) return
    kept.plate = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunPlate)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, kept.plate)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(Math.max(width, height))), gl.RGBA16F, width, height, 1)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.plateBuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, kept.plate, 0, 0)
  }

  const nowhere: SunSeen = { radius: 1, turned: new Float32Array(9), bare: 1, behind: false, veils: false, room: 1 }

  function send (u: Uniforms, frame: SunFrame, seen = nowhere, light = frame.look.sunSeen, swell = 1, shown = 1) {
    const { look, field } = frame
    put4(gl, u.sunStar, 'limb', look.sunLimb, 'lives', frame.lives, 'swell', swell, 'veils', seen.veils ? 1 : 0)
    put4(gl, u.sunCell, 'size', look.sunCells / 100, 'granules', look.sunGranules, 'fibres', look.sunPenumbra, 'faculae', look.sunFaculae)
    put4(gl, u.sunSeen, 'tint', look.sunTint, 'uneven', look.sunUneven, 'air', look.sunAir, 'soft', look.sunSoft / 100)
    put4(gl, u.sunMore, 'bands', look.sunBands, 'seed', look.sunSeed, 'dipole', field.dipole, 'source', field.source)
    put4(gl, u.sunSpot, 'flow', look.sunFlow, 'waves', look.sunWaves, 'shed', look.sunShed, 'polarity', look.sunPolarity)
    put4(gl, u.sunLine, 'seen', light, 'network', look.sunNetwork, 'holes', look.sunHoles, 'cool', look.sunFilaments)
    put4(gl, u.sunGlow, 'loops', look.sunLoops, 'count', linesOf(frame, light), 'corona', look.sunCorona, 'height', look.sunCoronaHeight / 100)
    put4(gl, u.sunShow, 'range', look.sunRange, 'shown', shown, 'rays', look.sunRays, 'pixel', 1 / seen.radius)
    put2(gl, u.sunUnder, 'down', look.sunFieldLines * look.sunFieldUnder, '', 0)
    put4(gl, u.sunFieldShow, 'lines', look.sunFieldLines, 'waves', look.sunFieldWaves, 'turned', look.sunFieldReflection, 'sway', look.sunFieldSway)
    put4(gl, u.sunLive, 'stir', look.sunStir, 'sparks', look.sunSparks, 'waves', look.sunLoopWaves, '', 0)
    if (u.turn) gl.uniform3fv(u.turn, seen.turned)
    const { held } = u
    const { from } = frame
    if (held[0] !== from[0] || held[1] !== from[1] || held[2] !== from[2] || held[3] !== from[3]) {
      held.set(from)
      gl.uniform4fv(u.charges, field.charges)
      if (u.stands) gl.uniform1fv(u.stands, field.stands)
      if (u.spines) gl.uniform4fv(u.spines, field.spines)
    }
  }

  // The layer the star is drawn into and how it goes over what is there
  function onto (target: WebGLFramebuffer | null) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.viewport(0, 0, width, height)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }

  /**
   * Lays the star over what the layer holds, and marks its disc in the bodies' depth. Finds and leaves the layer bound, the depth
   * test on and what is laid going over what is there by its alpha; another program, and no lattice, may be in use
   */
  function draw (frame: SunFrame, seen: SunSeen) {
    const { look } = frame
    layNoise()
    gl.disable(gl.DEPTH_TEST)
    gl.disable(gl.BLEND)
    // What of the gas is seen: a wavelength's with the skin under it, or over the white face the corona a body lays bare
    const light = look.sunSeen
    const shown = look.sunSeen > 0 ? 1 : look.sunCorona > 0 ? coronaShown(seen.bare) : 0
    const gas = Math.min(Math.max((seen.radius - GAS_FROM) / (GAS_WHOLE - GAS_FROM), 0), 1) * shown
    const white = look.sunSeen === 0
    if (!white || gas > 0) {
      layFar(frame, white ? WHITE_CORONA : light)
      drawStrands(frame, seen, white ? WHITE_CORONA : light)
    }
    // The beam's width at half its height is Softness of the radius
    const wide = look.sunSoft / 100 * seen.radius / 2.3548
    const blurred = wide > 0.3
    const behind = seen.behind && !blurred
    if (blurred) {
      layPlate()
      onto(kept.plateBuffer)
      gl.clearBufferfv(gl.COLOR, 0, dark)
    } else onto(stage.target)
    // A face wholly behind a nearer body is not drawn; beside a hole, whose rays may show it round that body, it is
    const hidden = seen.bare <= 0 && seen.room === Infinity && look.sunUneven === 0 && look.sunAir === 0
    if (white && !hidden) {
      const swell = Math.max(Math.min(Math.max(1 + UNEVEN_REACH * look.sunUneven, look.sunAir > 0 ? AIR_REACH : 1), seen.room), 1)
      gl.useProgram(programs.face)
      stage.send(faceSeen, swell, behind, false)
      send(face, frame, seen, light, swell)
      stage.lattice(swell, false)
    }
    // Its lines lie over the face, and give way to the corona an eclipse shows, whose lines take their place
    if (white && !hidden && gas <= 0 && look.sunFieldLines > 0 && look.sunCells <= FIELD_CELLS) {
      const swell = Math.max(Math.min(FIELD_REACH, seen.room), 1)
      layFar(frame, FIELD_LINES)
      drawStrands(frame, seen, FIELD_LINES)
      onto(blurred ? kept.plateBuffer : stage.target)
      gl.useProgram(programs.far)
      stage.send(farSeen, swell, behind, false)
      send(farUniforms, frame, seen, FIELD_LINES, swell)
      stage.lattice(swell, false)
    }
    if (!white || gas > 0) {
      const swell = Math.max(Math.min(white ? SUN_REACH_MOST : Math.max(look.sunCorona > 0 ? 1 + GLOW_REACH * look.sunCoronaHeight / 100 : 1, AIR_REACH), seen.room), 1)
      gl.useProgram(programs.far)
      stage.send(farSeen, swell, behind, false)
      send(farUniforms, frame, seen, white ? WHITE_CORONA : light, swell, gas)
      stage.lattice(swell, false)
    }
    if (blurred) {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunPlate)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
      onto(stage.target)
      gl.useProgram(programs.beam)
      setUniform2f(gl, beam.size, width, height)
      setUniform1f(gl, beam.wide, wide)
      setUniform1f(gl, beam.behind, seen.behind ? 1 : 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.enable(gl.DEPTH_TEST)
    gl.colorMask(false, false, false, false)
    gl.useProgram(programs.mark)
    stage.send(markSeen, 1, false, true)
    stage.lattice(1, true)
    gl.colorMask(true, true, true, true)
  }

  function dispose () {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    for (const texture of [noise, reach, skin, ...lines, ...views.sets.flatMap(({ plate, glowing }) => [plate, glowing])]) gl.deleteTexture(texture)
    for (const buffer of [framebuffer, ...views.sets.flatMap(({ plateBuffer, glowBuffer }) => [plateBuffer, glowBuffer])]) gl.deleteFramebuffer(buffer)
    gl.deleteVertexArray(bare)
  }

  return { resize, draw, dispose }
}

export type SunPass = NonNullable<ReturnType<typeof createSunPass>>

/** Programs the driver still compiles of those it was handed */
export function sunWaiting (gl: WebGL2RenderingContext, builds: SunPrograms, parallel: KHR_parallel_shader_compile | null) {
  let left = 0
  for (const name of NAMES) if (!programDone(gl, builds[name], parallel)) left++
  return left
}
export function dropSunPrograms (gl: WebGL2RenderingContext, builds: SunPrograms) {
  for (const name of NAMES) dropProgram(gl, builds[name])
}
