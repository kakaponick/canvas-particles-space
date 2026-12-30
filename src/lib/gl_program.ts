// Making a WebGL program: the context, the attribute locations every program shares, and a program handed to the
// driver, asked about and dropped. No shader text here but the version lines, so a law's module may build its program
// with it (photon_program.ts, marks_program.ts).

// Chrome's words in the webglcontextcreationerror it fires inside getContext once it gives a site no WebGL for a lost
// context ("Web page caused context loss and was blocked", after a graphics card reset or its watchdog stopping a task
// that held it). It holds until the browser is restarted, whatever the card can do
const SITE_BLOCKED = /context loss and was blocked/i
// What helps where the browser gives no WebGL 2 for want of it
export const NEEDS_WEBGL2 = 'Turn on hardware acceleration in the browser\'s settings, or open the page in an up-to-date browser.'

// The canvas's WebGL 2 context, or why there is none, worded for the viewer: what the browser said and what helps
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

// Shared by the programs that draw from this table, where 0 is always the full-screen quad. A context is sure of 16
// locations (0 to 15), and only 14 is free. The trails' sum and table programs number their own, in vertex arrays of
// their own. fieldLeftAt and fieldSecondLeftAt (a picture's: where the light of each image left a particle) share the ring
// deposit's location and the drift's: no program reads both, and each reads the field through its own vertex array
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
  fieldLeftAt: 11,
  fieldSecondLeftAt: 9,
  secondLight: 12,
  heat: 13,
  orbitFrame: 15
} as const

// Headers that build GLSL ES 1.00 text as 3.00: vertex, fragment
export const MODERN_VERTEX = '#version 300 es\n#define attribute in\n#define varying out\n#define texture2D texture\n'
export const MODERN_FRAGMENT = '#version 300 es\n#define varying in\n#define texture2D texture\n#define textureCube texture\n#define gl_FragColor drawnColor\nout highp vec4 drawnColor;\n'

// Everything builds at full precision, whatever a driver may take for less. As GLSL ES 3.00: 1.00 makes gl_FragCoord
// mediump, and a card that takes that at its word (an RTX A4000 under Vulkan) counts it in 16 bits, so from 1024 on one
// column is read twice and the next never. With sampler2D and samplerCube highp, lowp in either version until told: the
// same drivers gave a table of full floats back in 16 bits
const built = (text: string, header: string) => (text.startsWith('#version') ? text : header + text).replace('\n', '\nprecision highp sampler2D;\nprecision highp samplerCube;\n')

// A program handed to the driver and not yet asked how it went (startProgram, finishProgram)
export interface ProgramBuild {
  program: WebGLProgram
  vertex: WebGLShader
  fragment: WebGLShader
  // Hands it to this context's driver, while a context beside links it first (linkAsideBy); null once it is handed over
  send: (() => void) | null
}

// The context's question whether a program is compiled (KHR_parallel_shader_compile), null where it cannot be asked: the
// one place that asks for it, and a scene asks after its first programs' links, never before. Chrome compiles on threads
// of its own either way, but a context that has the extension at a link has Chrome watch the program and take it the
// moment it is made, and a program taken so goes to the browser's memory alone, not to its cache on the disk: the
// browser started again compiled the field's step anew, 16 to 28 s, at every page and film. Without it at the link the
// page's own LINK_STATUS (finishProgram) takes the program, and the disk keeps it
const askable = new WeakSet<WebGL2RenderingContext>()
export function askCompiled (gl: WebGL2RenderingContext) {
  askable.add(gl)
  return gl.getExtension('KHR_parallel_shader_compile')
}

// Links a program in a context beside the scene's: `start` hands it to that context's driver, `linked` is called once it
// has it. program_aside.ts says in which browser and why; the page hands it in (linkAsideBy), and with none a program goes
// straight to the scene's context
export type LinkAside = (start: (gl: WebGL2RenderingContext) => ProgramBuild | null, linked: () => void) => void
let linkAside: LinkAside | null = null
export function linkAsideBy (aside: LinkAside | null) {
  linkAside = aside
}

interface ProgramText {
  vertex: string
  fragment: string
  attributes: Record<string, number>
  // Vertex outputs transform feedback keeps, in this order
  feedback?: readonly string[]
}

function programObjects (gl: WebGL2RenderingContext): ProgramBuild | null {
  const vertex = gl.createShader(gl.VERTEX_SHADER)
  const fragment = gl.createShader(gl.FRAGMENT_SHADER)
  const program = gl.createProgram()
  if (vertex && fragment && program) return { program, vertex, fragment, send: null }
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  gl.deleteProgram(program)
  return null
}

function linkProgram (gl: WebGL2RenderingContext, { program, vertex, fragment }: ProgramBuild, text: ProgramText) {
  gl.shaderSource(vertex, built(text.vertex, MODERN_VERTEX))
  gl.compileShader(vertex)
  gl.shaderSource(fragment, built(text.fragment, MODERN_FRAGMENT))
  gl.compileShader(fragment)
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  for (const [name, location] of Object.entries(text.attributes)) gl.bindAttribLocation(program, location, name)
  if (text.feedback) gl.transformFeedbackVaryings(program, [...text.feedback], gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(program)
}

// Hands a program to the driver with fixed attribute locations and asks nothing, so it compiles while the next ones are
// handed over: a status asked right after a compile or a link makes the page wait for that one shader. finishProgram
// asks; null only when WebGL could not make the objects. Chrome on Direct3D compiles a fragment shader here for its
// first output alone, and one drawn into several targets once more at its first draw, on the thread that draws every
// tab (D3DCompile on CrGpuMain, 11 s for a supernova's maps): so a long shader that lays maps writes one target a draw.
// In a context already asked whether its programs are compiled (askCompiled) it is linked beside first (linkAsideBy), and
// here once the browser has it, in milliseconds
export function startProgram (
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  attributes: Record<string, number>,
  feedback?: readonly string[]
): ProgramBuild | null {
  const build = programObjects(gl)
  if (!build) return null
  const text = { vertex: vertexSource, fragment: fragmentSource, attributes, feedback }
  if (!linkAside || !askable.has(gl)) {
    linkProgram(gl, build, text)
    return build
  }
  build.send = () => {
    build.send = null
    linkProgram(gl, build, text)
  }
  linkAside(side => {
    const beside = programObjects(side)
    if (beside) linkProgram(side, beside, text)
    return beside
  }, () => build.send?.())
  return build
}

// Waits for a started program and releases its shaders; logs why it failed and returns null when it did
export function finishProgram (gl: WebGL2RenderingContext, build: ProgramBuild | null): WebGLProgram | null {
  if (!build) return null
  build.send?.()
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

// Whether finishProgram would not wait: asked of KHR_parallel_shader_compile ("parallel", the context's own by
// askCompiled), which answers at once. A driver that cannot be asked, and a build WebGL could not make, count as done
export function programDone (gl: WebGL2RenderingContext, build: ProgramBuild | null, parallel: KHR_parallel_shader_compile | null) {
  return !build || !parallel || (!build.send && (gl.getProgramParameter(build.program, parallel.COMPLETION_STATUS_KHR) as boolean))
}

// Throws a started program away without waiting for the driver to finish it
export function dropProgram (gl: WebGL2RenderingContext, build: ProgramBuild | null) {
  if (!build) return
  build.send = null
  gl.deleteShader(build.vertex)
  gl.deleteShader(build.fragment)
  gl.deleteProgram(build.program)
}

// Builds one program and waits. For several, startProgram them all before finishing the first
export function createProgram (
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  attributes: Record<string, number>,
  feedback?: readonly string[]
): WebGLProgram | null {
  return finishProgram(gl, startProgram(gl, vertexSource, fragmentSource, attributes, feedback))
}
