// The making of a WebGL program: the attribute locations every program shares, and a program handed to the
// driver, asked about and thrown away. No shader's text stands here, so a law's module may build its
// program from it (photon_program.ts, marks_program.ts).

// Attribute locations shared by every program; location 0 is always the full-screen quad. All 16 a context is
// sure of hold one, so the step's when each image's light left a particle (fieldLightLeft) shares the ring
// deposit's: no program reads both, and each reads the field's records through a vertex array of its own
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
  fieldDeposit: 11,
  fieldLightLeft: 11,
  secondLight: 12,
  heat: 13,
  orbitFrame: 15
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

// Whether the driver is done with a started program, so that finishProgram will not wait for it: asked of
// KHR_parallel_shader_compile ("parallel", the context's own), which answers at once; a driver that cannot be
// asked, and a build WebGL could not make, are done
export function programDone (gl: WebGL2RenderingContext, build: ProgramBuild | null, parallel: KHR_parallel_shader_compile | null) {
  return !build || !parallel || (gl.getProgramParameter(build.program, parallel.COMPLETION_STATUS_KHR) as boolean)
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
