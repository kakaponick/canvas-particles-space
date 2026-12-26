// A near star's passes on the card (sun.ts, sun_glsl.ts, sun_corona.ts): the volume of noise its face is cut from, laid
// once; for the ultraviolet and an eclipse the field's cubes and lines, laid when the field changes; and each frame its
// picture into two layers the composite reads as it reads a supernova's (composite_supernova.ts): light and, in the
// alpha, the share of what lies behind that it lets through.

import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put4, rowUniforms, setUniform1f, setUniform2f, setUniform3f } from './gl_uniforms'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { SUPERNOVA_VERTEX, SUPERNOVA_VOLUME, supernovaVolumeFragment } from './supernova_glsl'
import type { SunFrame } from './sun'
import {
  PROMINENCE_THREADS, SUN_FAR_ROWS, SUN_LINE_POINTS, SUN_LINES_SIDE, SUN_PROMINENCES, SUN_REACH, SUN_SKIN, sunFarFragment, sunLineFragment, sunReachFragment, sunSkinFragment,
  sunStrandFragment, sunStrandVertex
} from './sun_corona'
import { SUN_ROWS, sunBeamFragment, sunFaceFragment } from './sun_glsl'
import { ARRAY_UNITS, CUBE_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

const TEXTS = {
  noise: supernovaVolumeFragment, face: sunFaceFragment, beam: sunBeamFragment,
  reach: sunReachFragment, skin: sunSkinFragment, line: sunLineFragment, strand: sunStrandFragment, far: sunFarFragment
} as const
type SunProgram = keyof typeof TEXTS
const NAMES = Object.keys(TEXTS) as SunProgram[]
export type SunPrograms = Record<SunProgram, ProgramBuild | null>

/** Hands the passes' programs to the driver */
export function startSunPrograms (gl: WebGL2RenderingContext): SunPrograms {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return Object.fromEntries(NAMES.map(name => [name, startProgram(gl, name === 'strand' ? sunStrandVertex : SUPERNOVA_VERTEX, TEXTS[name], name === 'strand' ? {} : quad)])) as SunPrograms
}

/** The passes, their maps and layers made; null where a program does not build */
export function createSunPass (gl: WebGL2RenderingContext, builds = startSunPrograms(gl)) {
  const programs = Object.fromEntries(NAMES.map(name => [name, finishProgram(gl, builds[name])])) as Record<SunProgram, WebGLProgram>
  if (NAMES.some(name => !programs[name])) {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    return null
  }
  const framebuffer = gl.createFramebuffer()
  const layersBuffer = gl.createFramebuffer()
  const noise = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.sunNoise)
  gl.bindTexture(gl.TEXTURE_3D, noise)
  gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(SUPERNOVA_VOLUME), gl.RGBA8, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
  let layers = gl.createTexture()
  // The picture before a telescope's beam is laid over it, with its smaller levels; made by the first frame that blurs
  let plate: WebGLTexture | null = null
  const plateBuffer = gl.createFramebuffer()
  // What the ultraviolet and an eclipse are drawn from, made by the first frame that shows one: the field at the surface,
  // the skin, the lines' two arrays and the layer of the strands' light
  let farMade = false
  const reach = gl.createTexture()
  const skin = gl.createTexture()
  const lines = [gl.createTexture(), gl.createTexture()]
  let glowing: WebGLTexture | null = null
  const glowBuffer = gl.createFramebuffer()
  const bare = gl.createVertexArray()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

  const uniformsOf = (program: WebGLProgram) => ({
    ...rowUniforms(gl, program, SUN_ROWS),
    ...rowUniforms(gl, program, SUN_FAR_ROWS),
    target: getUniform(gl, program, 'u_sunTarget'),
    slice: getUniform(gl, program, 'u_slice'),
    right: getUniform(gl, program, 'u_sunRight'),
    up: getUniform(gl, program, 'u_sunUp'),
    toward: getUniform(gl, program, 'u_sunToward'),
    charges: gl.getUniformLocation(program, 'u_sunCharges'),
    // The settings the field it holds was laid from
    held: new Float64Array(4).fill(NaN)
  })
  const face = uniformsOf(programs.face)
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
    size: getUniform(gl, programs.beam, 'u_sunSize'),
    wide: getUniform(gl, programs.beam, 'u_sunBeam')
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

  function resize (wide: number, high: number) {
    if (wide === width && high === height) return
    width = wide
    height = high
    gl.deleteTexture(plate)
    plate = null
    gl.deleteTexture(glowing)
    glowing = null
    gl.deleteTexture(layers)
    layers = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunLayers)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, layers)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, width, height, 2)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, layers, 0, 0)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, layers, 0, 1)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // The cubes and the lines' arrays
  function makeFar () {
    if (farMade) return
    farMade = true
    for (const [unit, cube, size, format] of [[CUBE_UNITS.sunReach, reach, SUN_REACH, gl.RGBA16F], [CUBE_UNITS.sunSkin, skin, SUN_SKIN, gl.RGBA8]] as const) {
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
  function layCube (program: WebGLProgram, u: typeof face, cube: WebGLTexture, size: number, unit: number, frame: SunFrame) {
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

  // What the cubes and the lines were laid from: the field's own settings, then those of the skin
  const laidFrom = new Float64Array(8).fill(NaN)

  function layFar (frame: SunFrame) {
    makeFar()
    const { from, look } = frame
    const moved = laidFrom[0] !== from[0] || laidFrom[1] !== from[1] || laidFrom[2] !== from[2] || laidFrom[3] !== from[3]
    const reskinned = moved || laidFrom[4] !== look.sunSeen || laidFrom[5] !== look.sunNetwork || laidFrom[6] !== look.sunHoles ||
      laidFrom[7] !== look.sunFilaments
    if (!reskinned) return
    laidFrom.set(from)
    laidFrom[4] = look.sunSeen
    laidFrom[5] = look.sunNetwork
    laidFrom[6] = look.sunHoles
    laidFrom[7] = look.sunFilaments
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
    if (moved) {
      layCube(programs.reach, reachUniforms, reach, SUN_REACH, CUBE_UNITS.sunReach, frame)
      gl.useProgram(programs.line)
      send(lineUniforms, frame)
      gl.viewport(0, 0, SUN_LINES_SIDE, SUN_LINES_SIDE)
      for (let point = 0; point < SUN_LINE_POINTS; point++) {
        gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, lines[point & 1], 0, point >> 1)
        gl.uniform1i(before.location, (point & 1) === 0 ? ARRAY_UNITS.sunOdd : ARRAY_UNITS.sunEven)
        setUniform1f(gl, lineUniforms.slice, point)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      }
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, null, 0, 0)
    }
    if (look.sunSeen < 4) layCube(programs.skin, skinUniforms, skin, SUN_SKIN, CUBE_UNITS.sunSkin, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X, null, 0)
  }

  // The strands' light, a layer of its own with its smaller levels, which the far picture reads
  function drawStrands (frame: SunFrame) {
    if (!glowing) {
      glowing = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunGlowing)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, glowing)
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(Math.max(width, height))), gl.RGBA16F, width, height, 1)
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
      gl.bindFramebuffer(gl.FRAMEBUFFER, glowBuffer)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, glowing, 0, 0)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, glowBuffer)
    gl.viewport(0, 0, width, height)
    gl.clearBufferfv(gl.COLOR, 0, dark)
    gl.useProgram(programs.strand)
    send(strandUniforms, frame)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    const held = gl.getParameter(gl.VERTEX_ARRAY_BINDING) as WebGLVertexArrayObject | null
    gl.bindVertexArray(bare)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 2 * SUN_LINE_POINTS, linesOf(frame) + (frame.look.sunFilaments > 0 ? SUN_PROMINENCES * PROMINENCE_THREADS : 0))
    gl.bindVertexArray(held)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.disable(gl.BLEND)
    if (frame.look.sunSeen > 3) {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunGlowing)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    }
  }

  const linesOf = (frame: SunFrame) => Math.min(Math.round(frame.look.sunStrands * 1000), SUN_LINES_SIDE * SUN_LINES_SIDE)
  const dark = new Float32Array(4)

  function layPlate () {
    if (plate) return
    plate = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunPlate)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, plate)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1 + Math.floor(Math.log2(Math.max(width, height))), gl.RGBA16F, width, height, 1)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, plateBuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, plate, 0, 0)
    gl.drawBuffers([gl.NONE, gl.COLOR_ATTACHMENT1])
  }

  const clear = new Float32Array([0, 0, 0, 1])

  function send (u: typeof face, frame: SunFrame) {
    const { look, field, turn } = frame
    put4(gl, u.sunView, 'x', frame.x, 'y', frame.y, 'radius', frame.radius, 'height', height)
    put4(gl, u.sunStar, 'kelvin', look.sunKelvin, 'limb', look.sunLimb, 'bright', look.sun, 'lives', frame.lives)
    put4(gl, u.sunCell, 'size', look.sunCells / 100, 'granules', look.sunGranules, 'fibres', look.sunPenumbra, 'faculae', look.sunFaculae)
    put4(gl, u.sunSeen, 'tint', look.sunTint, 'uneven', look.sunUneven, 'air', look.sunAir, 'soft', look.sunSoft / 100)
    put4(gl, u.sunMore, 'bands', look.sunBands, 'seed', look.sunSeed, 'dipole', field.dipole, 'source', field.source)
    put4(gl, u.sunLine, 'seen', look.sunSeen, 'network', look.sunNetwork, 'holes', look.sunHoles, 'cool', look.sunFilaments)
    put4(gl, u.sunGlow, 'loops', look.sunLoops, 'count', linesOf(frame), 'corona', look.sunCorona, 'height', look.sunCoronaHeight / 100)
    put4(gl, u.sunShow, 'range', look.sunRange, 'sky', look.sunSky, 'rays', look.sunRays, 'pixel', 1 / frame.radius)
    setUniform2f(gl, u.target, width, height)
    setUniform3f(gl, u.right, turn[0], turn[1], turn[2])
    setUniform3f(gl, u.up, turn[3], turn[4], turn[5])
    setUniform3f(gl, u.toward, turn[6], turn[7], turn[8])
    const { held } = u
    const { from } = frame
    if (held[0] !== from[0] || held[1] !== from[1] || held[2] !== from[2] || held[3] !== from[3]) {
      held.set(from)
      gl.uniform4fv(u.charges, field.charges)
    }
  }

  /** Draws the frame's star into the layers; leaves the page's blending as it found it, the screen bound, and the viewport to its caller */
  function draw (frame: SunFrame) {
    layNoise()
    const distant = frame.look.sunSeen > 0
    gl.disable(gl.BLEND)
    if (distant) {
      layFar(frame)
      drawStrands(frame)
    }
    // The beam's width at half its height is Softness of the radius
    const wide = frame.look.sunSoft / 100 * frame.radius / 2.3548
    const blurred = wide > 0.3
    if (blurred) layPlate()
    gl.bindFramebuffer(gl.FRAMEBUFFER, blurred ? plateBuffer : layersBuffer)
    gl.viewport(0, 0, width, height)
    if (!blurred) gl.clearBufferfv(gl.COLOR, 0, clear)
    gl.clearBufferfv(gl.COLOR, 1, clear)
    gl.useProgram(distant ? programs.far : programs.face)
    send(distant ? farUniforms : face, frame)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    if (blurred) {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.sunPlate)
      gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
      gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
      gl.useProgram(programs.beam)
      setUniform2f(gl, beam.size, width, height)
      setUniform1f(gl, beam.wide, wide)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function dispose () {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    for (const texture of [noise, layers, plate, reach, skin, glowing, ...lines]) gl.deleteTexture(texture)
    gl.deleteFramebuffer(framebuffer)
    gl.deleteFramebuffer(layersBuffer)
    gl.deleteFramebuffer(plateBuffer)
    gl.deleteFramebuffer(glowBuffer)
    gl.deleteVertexArray(bare)
  }

  return { resize, draw, dispose }
}

type SunPass = NonNullable<ReturnType<typeof createSunPass>>

/** The star's hand in the renderer: its programs, its passes, and which layers a program of the composite is pointed at */
export function createSunHand (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null) {
  let builds: SunPrograms | null = null
  let pass: SunPass | null = null
  let failed = false
  let shown = false
  const pointed = new Map<WebGLProgram, { at: WebGLUniformLocation | null, unit: number }>()

  function start () {
    if (!builds && !pass && !failed) builds = startSunPrograms(gl)
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of NAMES) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }

  return {
    get shown () { return shown },
    start,
    waiting,
    /** Draws the star where there is one and it is not `hidden`; false while the driver still compiles its programs, so it is left out of the frame */
    draw (frame: SunFrame, whole: boolean, width: number, height: number, hidden: boolean) {
      shown = false
      if (frame.look.sun <= 0 || hidden || failed) return true
      if (!pass) {
        const started = !builds
        start()
        if (!builds || (!whole && (started || waiting() > 0))) return false
        pass = createSunPass(gl, builds)
        builds = null
        failed = !pass
        if (!pass) return true
      }
      pass.resize(width, height)
      pass.draw(frame)
      gl.viewport(0, 0, width, height)
      shown = true
      return true
    },
    /** Points a program that lays a supernova's layers (composite_supernova.ts) at the star's in their stead while it is shown */
    point (program: WebGLProgram) {
      let held = pointed.get(program)
      if (!held) {
        held = { at: gl.getUniformLocation(program, 'u_supernovaLayers'), unit: ARRAY_UNITS.supernovaLayers }
        pointed.set(program, held)
      }
      const unit = shown ? ARRAY_UNITS.sunLayers : ARRAY_UNITS.supernovaLayers
      if (held.unit === unit) return
      held.unit = unit
      gl.uniform1i(held.at, unit)
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of NAMES) dropProgram(gl, builds[name])
    }
  }
}
