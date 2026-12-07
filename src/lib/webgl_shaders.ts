// The renderer's shaders and the making of a program. The GLSL is kept by subject, and everything is
// read from here:
//   sheet_glsl.ts       the space sheet as a surface, its wells and what rides on it (shared text)
//   behind_glsl.ts      which side of the holes a thing stands on, and Ray Image (shared text)
//   stroke_shaders.ts   the trails' fade and a particle's stroke
//   line_shaders.ts     the orbits' traces, the lattice and the flows
//   grid_shaders.ts     the space sheet's lines
//   composite_shader.ts the composite pass, joined from composite_sky, _grid, _lens, _bodies, _waves,
//                       _show and _film
//   finish_shaders.ts   the bloom and the finish
// They run on WebGL2: the composite pass and the sheet are written in GLSL ES 1.00, which WebGL2 compiles
// as it is, and the programs that fade and stamp strokes are GLSL ES 3.00, which lets one draw write two
// targets.

export { SHEET_GLSL, RIDE_GLSL } from './sheet_glsl'
export { BEHIND_GLSL } from './behind_glsl'
export {
  MODERN_VERTEX, QUAD_VERTICES, QUAD_VERTEX_COUNT, STROKE_REACH,
  fadeVertexShaderSource, fadeFragmentShaderSource, particleVertexShaderSource, particleFragmentShaderSource
} from './stroke_shaders'
export { orbitVertexShaderSource, latticeVertexShaderSource, flowVertexShaderSource } from './line_shaders'
export { gridVertexShaderSource, gridFragmentShaderSource } from './grid_shaders'
export {
  NEBULA_LAYERS, NEUTRON_LAYERS, STARS_PER_CELL, STAR_RINGS,
  compositeVertexShaderSource, compositeFragmentShaderSource, compositeDiscFragmentShaderSource
} from './composite_shader'
export { bloomDownFragmentShaderSource, bloomUpFragmentShaderSource, finishFragmentShaderSource } from './finish_shaders'

// Attribute locations shared by every program; location 0 is always the full-screen quad
export const ATTRIBUTE_LOCATIONS = {
  position: 0,
  segment: 1,
  style: 2,
  color: 3,
  gridLine: 4,
  latticeLine: 5,
  flowCorner: 6,
  flowSeed: 7,
  fieldPlace: 8,
  fieldDrift: 9,
  fieldLook: 10,
  fieldDeposit: 11
} as const

// A program handed to the driver and not yet asked how it went (startProgram, finishProgram)
export interface ProgramBuild {
  program: WebGLProgram
  vertex: WebGLShader
  fragment: WebGLShader
}

// Hands a program to the driver with fixed attribute locations and asks nothing back, so the driver compiles
// it while the next ones are handed over: a status asked right after a compile or a link makes the page wait
// for that one shader alone. finishProgram asks; null only when WebGL could not make the objects
export function startProgram (
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  attributes: Record<string, number>,
  // What a transform feedback keeps of the vertex shader's outputs, in the order they are written
  feedback?: readonly string[]
): ProgramBuild | null {
  // Lets the driver compile on threads of its own (KHR_parallel_shader_compile); asking for it is enough
  gl.getExtension('KHR_parallel_shader_compile')
  const vertex = gl.createShader(gl.VERTEX_SHADER)
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)
  const program = gl.createProgram()
  if (!vertex || !fragment || !program) {
    gl.deleteShader(vertex)
    gl.deleteShader(fragment)
    gl.deleteProgram(program)
    return null
  }
  gl.shaderSource(vertex, vertexSource)
  gl.compileShader(vertex)
  gl.shaderSource(fragment, fragmentSource)
  gl.compileShader(fragment)
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  for (const [name, location] of Object.entries(attributes)) gl.bindAttribLocation(program, location, name)
  if (feedback) gl.transformFeedbackVaryings(program, [...feedback], gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(program)
  return { program, vertex, fragment }
}

// Waits for a started program and releases its shaders; logs why it failed and returns null when it did
export function finishProgram (gl: WebGL2RenderingContext, build: ProgramBuild | null): WebGLProgram | null {
  if (!build) return null
  const { program, vertex, fragment } = build
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS) as boolean
  if (!linked) {
    for (const shader of [vertex, fragment]) {
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error('Shader compilation error:', gl.getShaderInfoLog(shader))
    }
    console.error('Program linking error:', gl.getProgramInfoLog(program))
  }
  gl.detachShader(program, vertex)
  gl.detachShader(program, fragment)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (linked) return program
  gl.deleteProgram(program)
  return null
}

// Throws a started program away without waiting for the driver to finish it
export function dropProgram (gl: WebGL2RenderingContext, build: ProgramBuild | null) {
  if (!build) return
  gl.deleteShader(build.vertex)
  gl.deleteShader(build.fragment)
  gl.deleteProgram(build.program)
}

// Compiles and links one program and waits for it; a set of programs built together is started with
// startProgram, all of them, before the first is finished
export function createProgram (
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  attributes: Record<string, number>,
  feedback?: readonly string[]
): WebGLProgram | null {
  return finishProgram(gl, startProgram(gl, vertexSource, fragmentSource, attributes, feedback))
}
