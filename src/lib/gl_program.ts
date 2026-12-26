// The making of a WebGL program: the context it is made in, the attribute locations every program shares, and
// a program handed to the driver, asked about and thrown away. No shader's text stands here but the words that name its
// version, so a law's module may build its program from it (photon_program.ts, marks_program.ts).

// The browser's words, in the webglcontextcreationerror it fires inside getContext, when it gives a site no
// WebGL because a context of the site was lost (Chrome: "Web page caused context loss and was blocked", after
// the graphics card was reset or its watchdog stopped a task that held it). It keeps to that until it is
// started again, whatever the card can do
const SITE_BLOCKED = /context loss and was blocked/i
// What helps where the browser gives no WebGL 2 for want of it
export const NEEDS_WEBGL2 = 'Turn on hardware acceleration in the browser\'s settings, or open the page in an up-to-date browser.'

// A WebGL 2 context of the canvas, or, where the browser gives none, why, in words for the viewer: what the
// browser said and what then helps
export function webgl2Context (canvas: HTMLCanvasElement, attributes: WebGLContextAttributes): WebGL2RenderingContext | string {
  let said = ''
  const hear = (event: Event) => { said = (event as WebGLContextEvent).statusMessage }
  canvas.addEventListener('webglcontextcreationerror', hear)
  const gl = canvas.getContext('webgl2', attributes)
  canvas.removeEventListener('webglcontextcreationerror', hear)
  if (gl) return gl
  if (SITE_BLOCKED.test(said)) return `The browser has stopped giving this site WebGL since a WebGL context of the site was lost ("${said}"). Close the browser completely and open the page again.`
  return `${said ? `The browser gave no WebGL 2 context: "${said}".` : 'The browser gave no WebGL 2 context and said no reason.'} ${NEEDS_WEBGL2}`
}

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

// What reads a text written in the words of GLSL ES 1.00 as 3.00, a vertex shader's and a fragment shader's
export const MODERN_VERTEX = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n'
export const MODERN_FRAGMENT = '#version 300 es\n#define varying in\n#define texture2D texture\n#define textureCube texture\n#define gl_FragColor drawnColor\nout highp vec4 drawnColor;\n'

// Every text is built at full precision, whatever a driver may take for less. As GLSL ES 3.00: in 1.00 gl_FragCoord is mediump
// by the language itself, and a card that takes it at its word (an RTX A4000 under Vulkan) counts it in 16 bits, so from 1024
// on one column is read twice and the next never. And with sampler2D and samplerCube highp, which either version holds lowp until told: the
// same drivers gave a table of full floats back in 16 bits
const built = (text: string, header: string) => (text.startsWith('#version') ? text : header + text).replace('\n', '\nprecision highp sampler2D;\nprecision highp samplerCube;\n')

// A program handed to the driver and not yet asked how it went (startProgram, finishProgram)
export interface ProgramBuild {
  program: WebGLProgram
  vertex: WebGLShader
  fragment: WebGLShader
}

// Hands a program to the driver with fixed attribute locations and asks nothing back, so the driver compiles
// it while the next ones are handed over: a status asked right after a compile or a link makes the page wait
// for that one shader alone. finishProgram asks; null only when WebGL could not make the objects.
// Chrome on Direct3D compiles a fragment shader here for its first output alone, and one drawn into several targets once more
// at its first draw, on the thread every tab is drawn by (its trace: D3DCompile on CrGpuMain, 11 s for a supernova's maps):
// so a long shader that lays maps writes one target a draw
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
  gl.shaderSource(vertex, built(vertexSource, MODERN_VERTEX))
  gl.compileShader(vertex)
  gl.shaderSource(fragment, built(fragmentSource, MODERN_FRAGMENT))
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
