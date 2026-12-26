#!/usr/bin/env node
// Two texts of the field's step shader side by side on one graphics card: whether they write the same
// bytes, what a step of each takes, and what each takes to compile cold. It is the check of a change to the
// step's text that is to change no number (a cut, a function moved, a global made a value handed on), and
// the measure of the step on a card whose clock answers no query, where `bench.mjs passes` reads 0.0.
// Needs Node 22+ and Chrome, Chromium or Edge.
//
//   node scripts/step_pair.mjs same <other.glsl> [--dist <dist>] [--set '<json>' ...] [--steps 120]
//                                  [--within <share> [--nudge | --records <share>]] [--show <n>]
//   node scripts/step_pair.mjs compile <a.glsl> <b.glsl> [<c.glsl> ...] [--rounds 3] [--together]
//
// A text is the step's vertex shader as field_feedback.ts builds it, in a file: `node scripts/step_hash.mjs
// --text` writes this checkout's into step_hash/ of the temporary folder; for a commit's, check it out
// beside (git worktree add) and run it there.
//
// A page steps with the variant its settings take (step_gates.ts), which the card compiles to other roundings than
// the whole text: the whole text of a commit is held to a page built with VITE_STEP_WHOLE=1 (`VITE_STEP_WHOLE=1
// npx vite build --outDir scratch/dist_whole`, --dist scratch/dist_whole), or every scene off that variant DIFFERS.
//
// same loads a build (--dist, or this checkout's dist/ as it was last built) in headless Chrome with ?agent,
// as bench.mjs does, in each scene of --set (the settings go through window.space.set; with none, the page's
// defaults; a key "then" holds settings that are set a third of the way through the steps, so they see a
// shape come to hold or matter pass from one loop to another), and after every step the page makes it runs
// the step twice more on the same records, the same
// uniforms and the same textures, into buffers of its own: once with the page's own program and once with a
// program made of the other text. It compares what the three wrote, float for float by their bits, and times
// the two runs by the page's clock, each waited for (gl.finish before, a read of the buffer after), in turn.
// So a busy card weighs on both alike, and their ratio reads where no microsecond does. Where the bytes differ
// it tells the float of the record the two stand farthest apart in, a float that is no number (a NaN, an
// infinity) the farthest of all, and how many such each text wrote: a NaN a change brings is so told from
// those the step throws already (round a close pair it wrote 2 such records in 1.5 million, 11.12.2026).
// --within reads, float by float of a record, how far apart the two stand where they differ: the most units in the
// last place, the most as a share of that float's scale (the root mean square of the page's values in its step),
// and how many floats and records stand beyond that share. --nudge runs the page's own text a third time with every
// particle's place and speed moved one unit in their last place as they come in, and passes a scene where the other
// text has as few floats beyond in every float of the record, and as few records beyond, as that run: it reads
// whether a text writes what the page's writes to the card compiler's rounding, the law's own answer to a
// rounding of what it is handed. A step variant (step_gates.ts) is read so against the whole text: the page built
// with VITE_STEP_WHOLE=1 (`VITE_STEP_WHOLE=1 npx vite build`), the variant's text from `step_hash.mjs --text
// --gates <sum>` (docs/step_cost.md). Of the page's feedbacks it reads the frame's step alone (isStep), so a scene that
// stars orbit in, whose trails write feedbacks of their own, is read as any; one whose field is off makes no step.
// Where a law cut out reads apart within the nudge, whether a law moved is read off the texts: diff the two with their
// comments out, and each line left is one that ran on the cut law's 0. A control with that 0 written into the text before
// settles nothing: ANGLE kept the blocks behind it, their uniforms still live, and it read apart as well.
// --show prints the first n records this build writes a float that is no number in, beside the other text's of the same
// step, and the no-numbers are counted by the float of a record: a scratch text writing a stroke's factors into a record's
// floats no frame reads back names the factor that went infinite. The records come step by step from step 0, each headed
// by its step and its float: a scratch text that marks k records follows them through s steps with --show k * s, and a
// smaller n stops at the first steps, not the last.
// A uniform one text
// declares wider than the other (a vec2 that became a vec4) is handed its first numbers. The page's own run
// against the page's step tells a card that does not repeat itself, on which nothing can be said.
// same starts timing three seconds after --set, and once the page steps with the variant of the step those settings
// take (step_gates.ts: readout().compiling 0), while the page still grows the field and carries its
// newborn through their past: time a scene at the page's own count (numParticles 24 000, which needs no
// growth), or its frames run long, each a frameScale up to 6, and the field never settles in the run.
// The other text gets the page's uniforms, varyings and stride. Where the change moves the record or the
// numbers, the control is made so that master's arithmetic runs on the new layout:
// - a varying the change adds: master's text with it declared beside the one before and written 0 at the end
//   of main (`out float v_rushed;`, `v_rushed = 0.0;`); same then ends in exit 1, the times still read
// - a number that joins STEP_KEYS: the new text with that number written as its resting value wherever a law
//   reads it (1.0 for `s_holeMass` on every line but its #define)
// - numbers that leave STEP_KEYS: master's text with its block of u_step and #define s_<name> lines given
//   the new text's, each number that left defined from what the page still hands
//   (`#define s_<name> (s_focal > 0.0 ? 1.0 : 0.0)`), so no branch of it folds away
// Take master's lab lines (`lab.mjs step`, which bundles the source at each run) in master's own checkout or a
// worktree of it, in one sitting with the change's own: taken in the task's worktree before the step's text is
// touched, a run in the queue holds that text still for as long as the queue lasts (25 minutes, 11.12.2026).
//
// compile makes a program of each text in a context of its own on a blank page, the two in turn for --rounds
// rounds, each text with a line added that no cache has seen, and times it from linkProgram to the driver's
// word that it is done. The compile is one thread of the browser's GPU process: other agents' builds and
// browsers move it by a half, so read a difference only when every round shows it. Under a dozen agents' load
// no round agrees: then --together links every text at the same moment, each in a context of its own, polled
// together, and reads each text's ratio to the first, which holds while the seconds move from 8 to 18 (a text
// against itself read 0.93 to 1.03 over five rounds on the RTX 3070); two texts are apart when every round's ratio lies on one side of 1 by more than the ratios'
// spread over the rounds.
//
// Each command ends in a line that begins VERDICT. It takes the machine's turn alone, as bench.mjs does
// (turn.mjs).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { spawn } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const temp = fs.realpathSync.native(os.tmpdir())
const args = process.argv.slice(2)
const flags = name => {
  const values = []
  for (let at = args.indexOf(name); at >= 0; at = args.indexOf(name)) values.push(args.splice(at, 2)[1])
  return values
}
const scenes = flags('--set')
for (const scene of scenes) JSON.parse(scene)
const steps = Number(flags('--steps')[0] ?? 120)
const within = Number(flags('--within')[0] ?? 0)
const allowed = Number(flags('--records')[0] ?? 0)
const show = Number(flags('--show')[0] ?? 0)
const nudge = args.includes('--nudge')
if (nudge) args.splice(args.indexOf('--nudge'), 1)
if (nudge && !(within > 0)) throw new Error('--nudge reads its records beyond --within: name it')
const rounds = Number(flags('--rounds')[0] ?? 3)
const dist = flags('--dist')[0] ?? path.join(root, 'dist')
const together = args.includes('--together')
if (together) args.splice(args.indexOf('--together'), 1)
const [command, ...files] = args
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const USAGE = 'node scripts/step_pair.mjs same <other.glsl> [--dist <dist>] [--set \'<json>\' ...] [--steps 120]\n' +
  'node scripts/step_pair.mjs compile <a.glsl> <b.glsl> [<c.glsl> ...] [--rounds 3] [--together]'

// The browser and the server are bench.mjs's (findBrowser, serve, openBrowser there), which runs its command
// when it is imported and so lends nothing
function findBrowser () {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  const home = os.homedir()
  const candidates = process.platform === 'win32'
    ? ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
      path.join(process.env.LOCALAPPDATA ?? path.join(home, 'AppData/Local'), 'Google/Chrome/Application/chrome.exe'),
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe']
    : process.platform === 'darwin'
      ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium']
      : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  const found = candidates.find(candidate => fs.existsSync(candidate))
  if (!found) throw new Error('No Chrome, Chromium or Edge found. Set CHROME_PATH to the browser to use.')
  return found
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json', '.md': 'text/markdown', '.png': 'image/png' }

function serve (folder) {
  const missing = file => !fs.existsSync(file) || fs.statSync(file).isDirectory()
  const server = createServer((request, response) => {
    const name = decodeURIComponent(new URL(request.url, 'http://x').pathname)
    let file = path.join(folder, name)
    if (name === '/' || missing(file)) file = path.join(folder, 'index.html')
    response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
    fs.createReadStream(file).pipe(response)
  })
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)))
}

async function openBrowser () {
  const profile = fs.mkdtempSync(path.join(temp, 'space-browser-'))
  const browser = spawn(findBrowser(), [
    '--headless=new', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--ignore-gpu-blocklist', '--disable-gpu-vsync', '--disable-frame-rate-limit',
    '--window-size=1920,1080', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', 'about:blank'
  ], { stdio: 'ignore' })
  let port
  for (let i = 0; i < 100 && !port; i++) {
    await sleep(100)
    try {
      port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]
    } catch {
      // The browser has not written its port yet
    }
  }
  if (!port) throw new Error('the browser did not open its DevTools port')
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  const socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl)
  await new Promise(resolve => socket.addEventListener('open', resolve))
  let id = 0
  const pending = new Map()
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data)
    pending.get(message.id)?.(message)
    pending.delete(message.id)
  })
  const send = (method, params = {}) => new Promise(resolve => {
    pending.set(++id, resolve)
    socket.send(JSON.stringify({ id, method, params }))
  })
  const evaluate = async expression => {
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
    return result.result.value
  }
  // The profile goes once the browser has let go of its files. A process of the browser may hold one past its
  // exit on Windows, which threw the run's verdict away after it was printed (twice for F40, 13.12.2026): the
  // profile then stays in the temporary folder, named, as bench.mjs leaves it
  const close = async () => {
    socket.close()
    const exited = new Promise(resolve => browser.once('exit', resolve))
    browser.kill()
    await Promise.race([exited, sleep(5000)])
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 25, retryDelay: 200 })
    } catch (error) {
      console.error(`step_pair: the browser's profile ${profile} is still held (${error.code}), left in place`)
    }
  }
  return { send, evaluate, close }
}

const CARD = '(() => { const gl = document.createElement("canvas").getContext("webgl2"); const info = gl && gl.getExtension("WEBGL_debug_renderer_info"); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "a card it does not name" })()'

// What is put into the page before its own scripts: every step the page makes (the one draw between
// beginTransformFeedback and endTransformFeedback) is made twice more once window.stepPair.on is set
function pairInPage () {
  const proto = WebGL2RenderingContext.prototype
  const real = { begin: proto.beginTransformFeedback, end: proto.endTransformFeedback, draw: proto.drawArrays }
  // Each program's vertex shader's text, kept as the page hands it over (the page lets its shaders go once linked), for --nudge
  const sources = new WeakMap()
  const vertexOf = new WeakMap()
  const shaderSource = proto.shaderSource
  const attachShader = proto.attachShader
  proto.shaderSource = function (shader, source) { sources.set(shader, source); return shaderSource.call(this, shader, source) }
  proto.attachShader = function (program, shader) { if (this.getShaderParameter(shader, this.SHADER_TYPE) === this.VERTEX_SHADER) vertexOf.set(program, sources.get(shader)); return attachShader.call(this, program, shader) }
  const pair = window.stepPair = {
    // The other text of the step's vertex shader, the fragment shader it is linked with, and whether the
    // page's steps are made again
    other: null,
    fragment: null,
    on: false,
    error: null,
    // Steps the page has made, and those made again; how many particles the last one moved
    seen: 0,
    steps: 0,
    particles: 0,
    // Steps whose bytes the other text wrote otherwise, and those the page's own program did when run again
    differing: 0,
    unsteady: 0,
    floats: 0,
    floatsDiffering: 0,
    largest: 0,
    first: null,
    // Where the two stand farthest apart, and the floats that are no numbers, this build's and the other text's
    farthest: null,
    unsound: [0, 0],
    // this build's floats that are no numbers by the float of a record, and its NaNs and infinities apart
    unsoundAt: {},
    // --show: how many records holding a float that is no number to print, this build's and the other text's, and those taken
    show: 0,
    shown: [],
    // The kinds of particle and the strokes of the last step made again
    held: null,
    ownMs: [],
    otherMs: [],
    compileMs: 0,
    // Uniforms one text keeps and the other does not
    unmatched: [],
    // For each float of a record, over every step: the most units in the last place the two stand apart, the most
    // they stand apart as a share of that float's scale in its step (the root mean square of the page's values over
    // the particles), and the floats and records beyond --within of that scale
    within: 0,
    // --nudge: the page's own text run a third time with every particle's place moved by one unit in its last
    // place as it comes in, and how far that run stands from the page's, float by float of a record as for the
    // other text: the law's own answer to a rounding of what it is handed
    nudge: false,
    nudged: null,
    slots: null,
    offsets: null,
    beyond: 0,
    recordsBeyond: 0
  }
  // Whether a program is the frame's step: a trail's pieces, their sums and a blast's front write feedbacks too, and the
  // newborn's past steps on a text of its own, round a loop (u_steps)
  const steps = new WeakMap()
  const isStep = program => {
    if (!program) return false
    if (!steps.has(program)) {
      const text = vertexOf.get(program) ?? ''
      steps.set(program, text.includes('place = a_place;') && !text.includes('uniform uint u_steps;'))
    }
    return steps.get(program)
  }
  let stepping = null
  let count = 0
  let busy = false
  let made = null

  const SIZES = { 0x1406: 1, 0x8B50: 2, 0x8B51: 3, 0x8B52: 4 }

  function names (gl, program) {
    const list = []
    for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
      const info = gl.getActiveUniform(program, i)
      const array = info.name.endsWith('[0]')
      const base = array ? info.name.slice(0, -3) : info.name
      for (let element = 0; element < info.size; element++) list.push({ name: array ? `${base}[${element}]` : base, type: info.type })
    }
    return list
  }

  function make (gl, own) {
    const other = gl.createProgram()
    const start = performance.now()
    // The page lays its samplers' precision under each text's first line (built of gl_program.ts), and the other text
    // gets the same lines: without them Vulkan reads the step's tables at half precision, and a text parted from itself
    const added = /^#version.*\n((?:precision highp sampler\w+;\n)*)/.exec(vertexOf.get(own) ?? '')?.[1] ?? ''
    const built = [[gl.VERTEX_SHADER, pair.other], [gl.FRAGMENT_SHADER, pair.fragment]].map(([type, source]) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source.includes(added) ? source : source.replace('\n', '\n' + added))
      gl.compileShader(shader)
      gl.attachShader(other, shader)
      return shader
    })
    for (let i = 0; i < gl.getProgramParameter(own, gl.ACTIVE_ATTRIBUTES); i++) {
      const { name } = gl.getActiveAttrib(own, i)
      if (!name.startsWith('gl_')) gl.bindAttribLocation(other, gl.getAttribLocation(own, name), name)
    }
    // What the feedback writes, in the record's order, and where each part lies in it, in floats
    const varyings = []
    const offsets = {}
    let stride = 0
    for (let i = 0; i < gl.getProgramParameter(own, gl.TRANSFORM_FEEDBACK_VARYINGS); i++) {
      const info = gl.getTransformFeedbackVarying(own, i)
      varyings.push(info.name)
      offsets[info.name] = stride / 4
      stride += 4 * SIZES[info.type] * info.size
    }
    gl.transformFeedbackVaryings(other, varyings, gl.getProgramParameter(own, gl.TRANSFORM_FEEDBACK_BUFFER_MODE))
    gl.linkProgram(other)
    if (!gl.getProgramParameter(other, gl.LINK_STATUS)) {
      throw new Error('the other text did not build: ' + built.map(shader => gl.getShaderInfoLog(shader)).join(' ') + ' ' + gl.getProgramInfoLog(other))
    }
    pair.compileMs = performance.now() - start
    const uniforms = []
    const ownNames = names(gl, own)
    for (const { name, type } of names(gl, other)) {
      const from = gl.getUniformLocation(own, name)
      if (from) uniforms.push({ type, from, to: gl.getUniformLocation(other, name) })
      else pair.unmatched.push(name + ' (the other text alone)')
    }
    // The page's own uniforms are handed to itself before its run, so both runs start with every uniform
    // newly sent and neither is timed with the other's upload
    const ownUniforms = []
    for (const { name, type } of ownNames) {
      const at = gl.getUniformLocation(own, name)
      ownUniforms.push({ type, from: at, to: at })
      if (!gl.getUniformLocation(other, name)) pair.unmatched.push(name + ' (the page alone)')
    }
    let nudged = null
    let nudgedUniforms = null
    if (pair.nudge) {
      const text = vertexOf.get(own) ?? ''
      const at = 'place = a_place;'
      const atDrift = 'drift = a_drift;'
      if (text.split(at).length !== 2 || text.split(atDrift).length !== 2) throw new Error('--nudge finds no one "' + at + '" and "' + atDrift + '" in the page\'s step to move')
      nudged = gl.createProgram()
      const shaders = [[gl.VERTEX_SHADER, text.replace(at, 'place = vec4(a_place.xyz * (1.0 + 1.0 / 8388608.0), a_place.w);').replace(atDrift, 'drift = vec4(a_drift.xyz * (1.0 + 1.0 / 8388608.0), a_drift.w);')], [gl.FRAGMENT_SHADER, pair.fragment]].map(([type, source]) => {
        const shader = gl.createShader(type)
        gl.shaderSource(shader, source)
        gl.compileShader(shader)
        gl.attachShader(nudged, shader)
        return shader
      })
      for (let i = 0; i < gl.getProgramParameter(own, gl.ACTIVE_ATTRIBUTES); i++) {
        const { name } = gl.getActiveAttrib(own, i)
        if (!name.startsWith('gl_')) gl.bindAttribLocation(nudged, gl.getAttribLocation(own, name), name)
      }
      gl.transformFeedbackVaryings(nudged, varyings, gl.getProgramParameter(own, gl.TRANSFORM_FEEDBACK_BUFFER_MODE))
      gl.linkProgram(nudged)
      if (!gl.getProgramParameter(nudged, gl.LINK_STATUS)) throw new Error('the page\'s step nudged did not build: ' + shaders.map(shader => gl.getShaderInfoLog(shader)).join(' ') + ' ' + gl.getProgramInfoLog(nudged))
      nudgedUniforms = ownNames.map(({ name, type }) => ({ type, from: gl.getUniformLocation(own, name), to: gl.getUniformLocation(nudged, name) })).filter(uniform => uniform.from && uniform.to)
      pair.nudged = { slots: Array.from({ length: stride / 4 }, () => ({ ulps: 0, share: 0, beyond: 0 })), beyond: 0, recordsBeyond: 0, differing: 0, unsound: 0 }
    }
    return { gl, own, other, nudged, nudgedUniforms, uniforms, ownUniforms, stride, offsets, bytes: 0, buffers: [gl.createBuffer(), gl.createBuffer(), gl.createBuffer()], read: [] }
  }

  // The uniforms of the program in use as the page's stand, by name
  function hand (gl, uniforms, own) {
    for (const { type, from, to } of uniforms) {
      const value = gl.getUniform(own, from)
      if (type === gl.FLOAT) gl.uniform1f(to, typeof value === 'number' ? value : value[0])
      else if (type === gl.FLOAT_VEC2 || type === gl.FLOAT_VEC3 || type === gl.FLOAT_VEC4) {
        const size = SIZES[type]
        const numbers = new Float32Array(size)
        if (typeof value === 'number') numbers[0] = value
        else numbers.set(value.subarray(0, Math.min(size, value.length)))
        if (size === 2) gl.uniform2fv(to, numbers)
        else if (size === 3) gl.uniform3fv(to, numbers)
        else gl.uniform4fv(to, numbers)
      } else if (type === gl.UNSIGNED_INT) gl.uniform1ui(to, value)
      else if (type === gl.INT || type === gl.BOOL || type === gl.SAMPLER_2D || type === gl.SAMPLER_3D) gl.uniform1i(to, Number(value))
      else throw new Error('a uniform of a type the pair does not hand over: 0x' + type.toString(16))
    }
  }

  function again (gl) {
    const own = gl.getParameter(gl.CURRENT_PROGRAM)
    if (!made || made.gl !== gl || made.own !== own) made = make(gl, own)
    const out = gl.getIndexedParameter(gl.TRANSFORM_FEEDBACK_BUFFER_BINDING, 0)
    const bytes = count * made.stride
    const words = bytes / 4
    if (made.bytes < bytes) {
      for (const buffer of made.buffers) {
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer)
        gl.bufferData(gl.COPY_WRITE_BUFFER, bytes, gl.STATIC_COPY)
      }
      gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
      made.bytes = bytes
      made.read = [new Uint32Array(words), new Uint32Array(words), new Uint32Array(words), new Uint32Array(words)]
    }
    const [page, rerun, other] = made.read
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindBuffer(gl.COPY_READ_BUFFER, out)
    gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, page, 0, words)
    // The two take turns at going first
    const order = pair.steps % 2 === 0 ? [0, 1] : [1, 0]
    for (const which of order) {
      const program = which === 0 ? own : made.other
      gl.useProgram(program)
      hand(gl, which === 0 ? made.ownUniforms : made.uniforms, own)
      gl.finish()
      const start = performance.now()
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, made.buffers[which])
      real.begin.call(gl, gl.POINTS)
      real.draw.call(gl, gl.POINTS, 0, count)
      real.end.call(gl)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
      gl.bindBuffer(gl.COPY_READ_BUFFER, made.buffers[which])
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, which === 0 ? rerun : other, 0, words)
      ;(which === 0 ? pair.ownMs : pair.otherMs).push(performance.now() - start)
    }
    if (made.nudged) {
      gl.useProgram(made.nudged)
      hand(gl, made.nudgedUniforms, own)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, made.buffers[2])
      real.begin.call(gl, gl.POINTS)
      real.draw.call(gl, gl.POINTS, 0, count)
      real.end.call(gl)
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
      gl.bindBuffer(gl.COPY_READ_BUFFER, made.buffers[2])
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, made.read[3], 0, words)
    }
    gl.bindBuffer(gl.COPY_READ_BUFFER, null)
    gl.useProgram(own)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out)

    const floats = { page: new Float32Array(page.buffer), other: new Float32Array(other.buffer) }
    const perRecord = made.stride / 4
    if (!pair.slots) {
      pair.slots = Array.from({ length: perRecord }, () => ({ ulps: 0, share: 0, beyond: 0 }))
      pair.offsets = made.offsets
    }
    const scale = new Float64Array(perRecord)
    for (let i = 0; i < words; i++) if (Number.isFinite(floats.page[i])) scale[i % perRecord] += floats.page[i] * floats.page[i]
    for (let slot = 0; slot < perRecord; slot++) scale[slot] = Math.sqrt(scale[slot] / Math.max(1, words / perRecord))
    if (made.nudged) {
      const nudged = made.read[3]
      const tally = pair.nudged
      const values = new Float32Array(nudged.buffer)
      let last = -1
      let any = false
      for (let i = 0; i < words; i++) {
        if (!Number.isFinite(values[i])) tally.unsound++
        if (page[i] === nudged[i]) continue
        any = true
        const slot = tally.slots[i % perRecord]
        const ulps = (page[i] ^ nudged[i]) & 0x80000000 ? (page[i] & 0x7fffffff) + (nudged[i] & 0x7fffffff) : Math.abs((page[i] & 0x7fffffff) - (nudged[i] & 0x7fffffff))
        const apart = Math.abs(floats.page[i] - values[i])
        const share = Number.isNaN(apart) ? Infinity : apart / (scale[i % perRecord] || 1)
        slot.ulps = Math.max(slot.ulps, ulps)
        slot.share = Math.max(slot.share, share)
        if (pair.within > 0 && !(share <= pair.within)) {
          slot.beyond++
          tally.beyond++
          const record = Math.floor(i / perRecord)
          if (record !== last) tally.recordsBeyond++
          last = record
        }
      }
      if (any) tally.differing++
    }
    let lastBeyond = -1
    let differing = 0
    let unsteady = false
    for (let i = 0; i < words; i++) {
      if (page[i] !== rerun[i]) unsteady = true
      if (!Number.isFinite(floats.page[i])) {
        if (pair.shown.length < pair.show) {
          const at = i - (i % perRecord)
          if (!pair.shown.some(record => record.at === at && record.step === pair.steps)) pair.shown.push({ step: pair.steps, at, page: Array.from(floats.page.subarray(at, at + perRecord), String), other: Array.from(floats.other.subarray(at, at + perRecord), String) })
        }
        pair.unsound[0]++
        const key = (i % perRecord) + (Number.isNaN(floats.page[i]) ? ' NaN' : ' infinite')
        pair.unsoundAt[key] = (pair.unsoundAt[key] ?? 0) + 1
      }
      if (!Number.isFinite(floats.other[i])) {
        pair.unsound[1]++
        if (pair.shown.length < pair.show) {
          const at = i - (i % perRecord)
          if (!pair.shown.some(record => record.at === at && record.step === pair.steps)) pair.shown.push({ step: pair.steps, at, page: Array.from(floats.page.subarray(at, at + perRecord), String), other: Array.from(floats.other.subarray(at, at + perRecord), String) })
        }
      }
      if (page[i] === other[i]) continue
      differing++
      const apart = Math.abs(floats.page[i] - floats.other[i])
      const slot = pair.slots[i % perRecord]
      // Units in the last place: the distance of the two bit patterns, through 0 where their signs differ
      const ulps = (page[i] ^ other[i]) & 0x80000000 ? (page[i] & 0x7fffffff) + (other[i] & 0x7fffffff) : Math.abs((page[i] & 0x7fffffff) - (other[i] & 0x7fffffff))
      const share = Number.isNaN(apart) ? Infinity : apart / (scale[i % perRecord] || 1)
      slot.ulps = Math.max(slot.ulps, ulps)
      slot.share = Math.max(slot.share, share)
      if (pair.within > 0 && !(share <= pair.within)) {
        slot.beyond++
        pair.beyond++
        const record = Math.floor(i / perRecord)
        if (record !== lastBeyond) pair.recordsBeyond++
        lastBeyond = record
      }
      // Two that are no numbers, or one, are as far apart as can be
      const far = Number.isNaN(apart) ? Infinity : apart
      if (far > pair.largest || !pair.farthest) {
        pair.largest = far
        // As words: JSON has none for what is no number
        pair.farthest = { float: i % (made.stride / 4), page: String(floats.page[i]), other: String(floats.other[i]) }
      }
      if (!pair.first) {
        const perParticle = made.stride / 4
        pair.first = { step: pair.steps, particle: Math.floor(i / perParticle), float: i % perParticle, page: floats.page[i], other: floats.other[i] }
      }
    }
    pair.floats += words
    pair.floatsDiffering += differing
    if (differing > 0) pair.differing++
    if (unsteady) pair.unsteady++
    pair.particles = count
    pair.steps++
    // What the step compared held, by the marks of a particle's kind (KINDS_GLSL in step_record.ts), so a
    // scene meant to try a loop shows that it did
    const held = pair.held = { flight: 0, orbit: 0, debris: 0, sheet: 0, shape: 0, strokes: 0, front: 0, crossing: 0, shifted: 0, deposits: 0 }
    const perParticle = made.stride / 4
    const { v_place: place, v_look: look, v_style: style, v_deposit: deposit } = made.offsets
    for (let at = 0; at < words; at += perParticle) {
      const share = floats.page[at + place + 3]
      if (floats.page[at + look + 1] >= 1) held.shape++
      else if (share > 0) held.flight++
      else if (share === 0) held.orbit++
      else if (share === -2) held.sheet++
      else held.debris++
      const opacity = floats.page[at + style + 1]
      if (opacity !== 0) held.strokes++
      if (opacity < 0) held.front++
      if (floats.page[at + style + 2] !== 0) held.crossing++
      if (floats.page[at + style + 3] !== 0) held.shifted++
      if (floats.page[at + deposit + 2] !== 0) held.deposits++
    }
  }

  proto.beginTransformFeedback = function (mode) {
    stepping = this
    return real.begin.call(this, mode)
  }
  proto.drawArrays = function (mode, first, n) {
    if (stepping === this) count = n
    return real.draw.call(this, mode, first, n)
  }
  proto.endTransformFeedback = function () {
    real.end.call(this)
    const stepped = stepping === this
    stepping = null
    if (!stepped || !isStep(this.getParameter(this.CURRENT_PROGRAM))) return
    pair.seen++
    if (!pair.on || busy || count === 0) return
    busy = true
    try {
      again(this)
    } catch (error) {
      pair.error = String(error && error.stack ? error.stack : error)
      pair.on = false
    } finally {
      busy = false
    }
  }
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length === 0 ? 0 : (sorted[sorted.length >> 1] + sorted[(sorted.length - 1) >> 1]) / 2
}
const least = values => Math.min(...values)
const most = values => Math.max(...values)

// The page draws nothing until the driver has compiled its programs, each run in a fresh profile. The other text
// is compiled when the first step is made again, as long again. Since F43 the frame's step alone compiles in some
// 990 s on the RTX 3070 under load (14.12.2026; half a minute before), so a page that has made no step is waited
// for half an hour before it is called one that did not start
const FIRST_STEP_MS = 1800000
const PAIR_MS = 600000

async function same (otherFile) {
  if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
  const other = fs.readFileSync(otherFile, 'utf8').replace(/\r\n/g, '\n')
  // The page's programs keep no shader to read a source from: the fragment shader is this checkout's
  const { fieldStepFragmentShaderSource } = await stepNames()
  const server = await serve(dist)
  const { send, evaluate, close } = await openBrowser()
  const told = []
  try {
    // A page with no card makes no step and says nothing: it would be waited for the half hour a cold compile may take
    if (!(await evaluate('Boolean(document.createElement("canvas").getContext("webgl2"))'))) throw new Error('the browser gives no WebGL2 here')
    await send('Page.enable')
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false })
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `(${pairInPage})()` })
    const origin = `http://127.0.0.1:${server.address().port}`
    for (const scene of scenes.length > 0 ? scenes : [null]) {
      const label = scene ?? 'the default scene'
      await send('Storage.clearDataForOrigin', { origin, storageTypes: 'local_storage' })
      await send('Page.navigate', { url: `${origin}/?agent` })
      await sleep(2500)
      for (let waited = 0; !(await evaluate('window.stepPair.seen > 0')); waited += 500) {
        if (waited > FIRST_STEP_MS) throw new Error(`${label}: the page made no step in ${FIRST_STEP_MS / 1000} s: its programs did not compile, or it did not start`)
        await sleep(500)
      }
      for (let i = 0; i < 100 && !(await evaluate('typeof window.space === "object"')); i++) await sleep(100)
      await evaluate('window.space.opening?.skip()')
      await sleep(1500)
      // A scene's "then" is set a third of the way through its steps, so the steps compared see a change: a
      // shape that comes to hold, matter that passes from one loop to another
      const { then, ...first } = scene ? JSON.parse(scene) : {}
      const set = async settings => {
        const took = await evaluate(`(() => { try { return JSON.stringify(window.space.set(${JSON.stringify(settings)}).clamped) } catch (error) { return 'refused: ' + error.message } })()`)
        if (String(took).startsWith('refused')) throw new Error(`${label} was not taken (${took})`)
        if (took !== '[]' && took !== '{}') console.log(`${label}  set: ${took}`)
      }
      if (Object.keys(first).length > 0) await set(first)
      await sleep(3000)
      // and the variant of the step its settings take (step_gates.ts), which the page steps without while the driver
      // compiles it: its parts left out (readout().compiling) are none once it steps with its own
      for (let waited = 0; (await evaluate('window.space.readout().compiling')) > 0; waited += 500) {
        if (waited > 600000) throw new Error('the page still compiled a part of its scene after ten minutes')
        await sleep(500)
      }
      await evaluate(`window.stepPair.other = ${JSON.stringify(other)}; window.stepPair.fragment = ${JSON.stringify(fieldStepFragmentShaderSource)}; window.stepPair.within = ${within}; window.stepPair.show = ${show}; window.stepPair.nudge = ${nudge}; window.stepPair.on = true`)
      let read
      let later = then
      for (let waited = 0; ; waited += 500) {
        read = JSON.parse(await evaluate('JSON.stringify({ ...window.stepPair, other: null, fragment: null })'))
        if (later && read.steps >= steps / 3) {
          await set(later)
          later = null
        }
        if (read.error || read.steps >= steps) break
        if (waited > PAIR_MS) throw new Error(`${label}: ${read.steps} steps made again in ${PAIR_MS / 1000} s, of ${steps}`)
        await sleep(500)
      }
      await evaluate('window.stepPair.on = false')
      if (read.error) throw new Error(`${label}: ${read.error}`)
      const card = await evaluate(CARD)
      const own = median(read.ownMs)
      const others = median(read.otherMs)
      console.log(`${label}  ${read.particles} particles, ${read.steps} steps on ${card}`)
      const { flight, orbit, debris, sheet, shape, strokes, front, crossing, shifted, deposits } = read.held
      console.log(`  the last step held: the flight ${flight}, in orbit ${orbit}, debris ${debris}, on the sheet ${sheet}, in a shape ${shape}; strokes ${strokes}, in front of the holes ${front}, crossing ${crossing}, their light shifted ${shifted}; light left in a ring ${deposits}`)
      if (read.unmatched.length > 0) console.log(`  uniforms one text keeps and the other does not, left at 0: ${read.unmatched.join(', ')}`)
      if (read.unsteady > 0) console.log(`  the page's own program, run again, wrote other bytes in ${read.unsteady} steps: this card does not repeat itself`)
      for (const record of read.shown ?? []) console.log(`  a record holding no number, step ${record.step}, its record from float ${record.at}:\n    this build  ${record.page.join(' ')}\n    the other   ${record.other.join(' ')}`)
      if (read.unsound[0] + read.unsound[1] > 0) console.log(`  floats that are no numbers: ${read.unsound[0]} of this build's, ${read.unsound[1]} of the other text's; this build's by the float of a record: ${Object.entries(read.unsoundAt).map(([key, n]) => { const [slot, kind] = key.split(' '); let found = ''; for (const [varying, at] of Object.entries(read.offsets ?? {})) if (at <= +slot && at >= ((read.offsets ?? {})[found] ?? -1)) found = varying; return `${found}[${+slot - (read.offsets?.[found] ?? 0)}] ${kind} ${n}` }).join(', ')}`)
      if (read.differing === 0) console.log(`  the same bytes: ${read.floats} floats in ${read.steps} steps`)
      else {
        const { step, particle, float, page, other: theirs } = read.first
        console.log(`  DIFFERS in ${read.differing} of ${read.steps} steps: ${read.floatsDiffering} of ${read.floats} floats, the farthest apart by ${read.largest ?? 'all there is'} (float ${read.farthest.float} of a record: ${read.farthest.page} here, ${read.farthest.other} by the other text); the first in step ${step}, particle ${particle}, float ${float} of its record: ${page} here, ${theirs} by the other text`)
      }
      if (read.slots && read.differing > 0) {
        const name = slot => { let found = ''; for (const [varying, at] of Object.entries(read.offsets)) if (at <= slot && at >= (read.offsets[found] ?? -1)) found = varying; return `${found}[${slot - read.offsets[found]}]` }
        const apart = read.slots.map((slot, at) => ({ ...slot, at })).filter(slot => slot.ulps > 0).sort((a, b) => (b.share ?? Infinity) - (a.share ?? Infinity))
        console.log(`  apart, by the float of a record (most units in the last place; most apart as a share of its scale${read.within > 0 ? `; floats beyond ${read.within}` : ''}): ${apart.map(slot => `${name(slot.at)} ${slot.ulps}, ${(slot.share ?? Infinity).toExponential(2)}${read.within > 0 ? `, ${slot.beyond}` : ''}`).join('; ')}`)
        if (read.within > 0) console.log(`  beyond ${read.within} of a float's scale: ${read.beyond} floats in ${read.recordsBeyond} records of ${read.particles * read.steps} records stepped`)
      }
      if (read.nudged) {
        const nudged = read.nudged
        const wider = read.slots ? read.slots.map((slot, at) => ({ ...slot, at, nudge: nudged.slots[at].share, nudgeBeyond: nudged.slots[at].beyond })).filter(slot => slot.beyond > slot.nudgeBeyond) : []
        const name = slot => { let found = ''; for (const [varying, at] of Object.entries(read.offsets)) if (at <= slot && at >= (read.offsets[found] ?? -1)) found = varying; return `${found}[${slot - read.offsets[found]}]` }
        console.log(`  the page's own text with every place moved one unit in its last place: ${nudged.differing} of ${read.steps} steps other, ${nudged.unsound} floats no numbers, ${nudged.recordsBeyond} records beyond ${read.within} of a float's scale; most apart as a share of its scale, and floats beyond: ${nudged.slots.map((slot, at) => ({ ...slot, at })).filter(slot => slot.ulps > 0).sort((a, b) => (b.share ?? Infinity) - (a.share ?? Infinity)).map(slot => `${name(slot.at)} ${(slot.share ?? Infinity).toExponential(2)}, ${slot.beyond}`).join('; ')}`)
        console.log(wider.length === 0 && read.recordsBeyond <= nudged.recordsBeyond
          ? `  the other text stands within the nudge: as few floats beyond in every float of a record, and in ${read.recordsBeyond} records beyond against its ${nudged.recordsBeyond}`
          : `  BEYOND THE NUDGE: ${wider.map(slot => `${name(slot.at)} ${slot.beyond} floats against ${slot.nudgeBeyond}`).join('; ')}${read.recordsBeyond > nudged.recordsBeyond ? `; ${read.recordsBeyond} records beyond against its ${nudged.recordsBeyond}` : ''}`)
      }
      console.log(`  a step, ms by the page's clock: this build ${own.toFixed(3)} (${least(read.ownMs).toFixed(3)}-${most(read.ownMs).toFixed(3)}), the other text ${others.toFixed(3)} (${least(read.otherMs).toFixed(3)}-${most(read.otherMs).toFixed(3)}); this build takes ${(own / others).toFixed(3)} of the other`)
      console.log(`  the other text compiled in ${(read.compileMs / 1000).toFixed(1)} s, beside the page`)
      told.push({ label, same: read.differing === 0, steady: read.unsteady === 0, ratio: own / others, within: nudge ? !!read.nudged && read.slots.every((slot, at) => slot.beyond <= read.nudged.slots[at].beyond) && read.recordsBeyond <= read.nudged.recordsBeyond : within > 0 && read.beyond <= allowed * read.particles * read.steps })
    }
  } finally {
    await close()
    server.close()
  }
  const moved = told.filter(scene => !scene.same && !scene.within)
  const ratios = told.map(scene => scene.ratio.toFixed(3)).join(', ')
  if (moved.length > 0) process.exitCode = 1
  console.log(`VERDICT ${moved.length > 0 ? `the two texts write other bytes${nudge ? ' beyond the page\'s own text nudged' : within > 0 ? ` beyond ${within} of a float's scale` : ''} in ${moved.length} of ${told.length} scenes: ${moved.map(scene => scene.label).join('; ')}` : within > 0 ? `within ${nudge ? 'the page\'s own text nudged' : `${within} of a float's scale`} in ${told.length} scene${told.length === 1 ? '' : 's'}, the same bytes in ${told.filter(scene => scene.same).length}` : `the same bytes in ${told.length} scene${told.length === 1 ? '' : 's'}`}${told.some(scene => !scene.steady) ? '; the card did not repeat itself' : ''}; a step of this build takes ${ratios} of the other text's`)
}

// The names the step's program is linked with, from this checkout's module
async function stepNames () {
  const esbuild = createRequire(createRequire(path.join(root, 'package.json')).resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(temp, 'step-pair-')), 'step.mjs')
  try {
    await esbuild.build({
      stdin: { contents: 'export { FIELD_VARYINGS, fieldStepFragmentShaderSource } from \'./src/lib/field_step\'', resolveDir: root, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

// In the page: a program of the text, in a context of its own, from linkProgram to the driver's word
async function compileInPage (vertex, fragment, varyings) {
  const gl = document.createElement('canvas').getContext('webgl2')
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  const program = gl.createProgram()
  const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  let at = 0
  for (const [, name] of vertex.matchAll(/^\s*in\s+\w+\s+(a_\w+)\s*;/gm)) gl.bindAttribLocation(program, at++, name)
  gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS)
  const start = performance.now()
  gl.linkProgram(program)
  if (parallel) {
    while (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) await new Promise(resolve => setTimeout(resolve, 20))
  }
  const linked = gl.getProgramParameter(program, gl.LINK_STATUS)
  const ms = performance.now() - start
  const log = linked ? '' : shaders.map(shader => gl.getShaderInfoLog(shader)).join(' ') + ' ' + gl.getProgramInfoLog(program)
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return JSON.stringify({ ms, log })
}

// In the page: a program of each text, each in a context of its own, all linked at one moment and polled
// together, each timed from that moment to the driver's word that it is done
async function compileTogetherInPage (vertices, fragment, varyings) {
  const made = vertices.map(vertex => {
    const gl = document.createElement('canvas').getContext('webgl2')
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const program = gl.createProgram()
    const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, source]) => {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      return shader
    })
    let at = 0
    for (const [, name] of vertex.matchAll(/^\s*in\s+\w+\s+(a_\w+)\s*;/gm)) gl.bindAttribLocation(program, at++, name)
    gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS)
    return { gl, parallel, program, shaders, ms: 0 }
  })
  if (made.some(one => !one.parallel)) return JSON.stringify({ error: 'the browser has no KHR_parallel_shader_compile, so no two links run at once' })
  const start = performance.now()
  for (const one of made) one.gl.linkProgram(one.program)
  for (let left = made.length; left > 0;) {
    await new Promise(resolve => setTimeout(resolve, 20))
    for (const one of made) {
      if (one.ms || !one.gl.getProgramParameter(one.program, one.parallel.COMPLETION_STATUS_KHR)) continue
      one.ms = performance.now() - start
      left--
    }
  }
  const read = made.map(({ gl, program, shaders, ms }) => {
    const log = gl.getProgramParameter(program, gl.LINK_STATUS) ? '' : shaders.map(shader => gl.getShaderInfoLog(shader)).join(' ') + ' ' + gl.getProgramInfoLog(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return { ms, log }
  })
  return JSON.stringify({ read })
}

// --together: every round links all the texts at one moment, so a load that slows the GPU process slows them
// alike and their ratio to the first holds where the seconds swing. Two texts are apart when every round's ratio
// lies on one side of 1 by more than the rounds' ratios spread
async function compileTogether (named, texts, FIELD_VARYINGS, fieldStepFragmentShaderSource, evaluate) {
  const seconds = named.map(() => [])
  const ratios = named.map(() => [])
  for (let round = 0; round < rounds; round++) {
    // Each round links them in another order, so none is always the first handed to the driver
    const order = named.map((_, turn) => (turn + round) % named.length)
    const sources = order.map(which => `${texts[which]}\n// round ${round} of ${Date.now()}, ${which}\n`)
    const answer = JSON.parse(await evaluate(`(${compileTogetherInPage})(${JSON.stringify(sources)}, ${JSON.stringify(fieldStepFragmentShaderSource)}, ${JSON.stringify(FIELD_VARYINGS)})`))
    if (answer.error) throw new Error(answer.error)
    answer.read.forEach(({ ms, log }, turn) => {
      if (log) throw new Error(`${named[order[turn]]} did not build: ${log}`)
      seconds[order[turn]].push(ms / 1000)
    })
    named.forEach((_, which) => ratios[which].push(seconds[which][round] / seconds[0][round]))
    console.log(`round ${round + 1}  ${named.map((file, which) => `${file} ${seconds[which][round].toFixed(1)} s${which ? ` (${ratios[which][round].toFixed(3)} of the first)` : ''}`).join('  ')}`)
  }
  const told = named.slice(1).map((file, at) => {
    const values = ratios[at + 1]
    return `${file} ${median(values).toFixed(3)} of ${named[0]} (${least(values).toFixed(3)}-${most(values).toFixed(3)})`
  })
  const values = ratios[1]
  const spread = most(values) - least(values)
  const apart = named.length === 2 && (least(values) - 1 > spread || 1 - most(values) > spread)
  const word = named.length > 2 ? 'timed' : apart ? 'apart' : 'within the rounds\' scatter'
  console.log(`VERDICT ${word} over ${rounds} rounds linked together: ${told.join(', ')}`)
}

async function compile (named) {
  const texts = named.map(file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'))
  const { FIELD_VARYINGS, fieldStepFragmentShaderSource } = await stepNames()
  const { evaluate, close } = await openBrowser()
  const seconds = named.map(() => [])
  try {
    console.log(`on ${await evaluate(CARD)}`)
    if (together) return await compileTogether(named, texts, FIELD_VARYINGS, fieldStepFragmentShaderSource, evaluate)
    for (let round = 0; round < rounds; round++) {
      // Each round starts with another text, so none is always the one compiled first
      for (let turn = 0; turn < named.length; turn++) {
        const which = (turn + round) % named.length
        // A line no cache has seen, so the driver compiles the text anew
        const text = `${texts[which]}\n// round ${round} of ${Date.now()}, ${which}\n`
        const { ms, log } = JSON.parse(await evaluate(`(${compileInPage})(${JSON.stringify(text)}, ${JSON.stringify(fieldStepFragmentShaderSource)}, ${JSON.stringify(FIELD_VARYINGS)})`))
        if (log) throw new Error(`${named[which]} did not build: ${log}`)
        seconds[which].push(ms / 1000)
        console.log(`round ${round + 1}  ${named[which]}  ${(ms / 1000).toFixed(1)} s`)
      }
    }
  } finally {
    await close()
  }
  const told = named.map((file, which) => `${file} ${least(seconds[which]).toFixed(1)}-${most(seconds[which]).toFixed(1)} s (median ${median(seconds[which]).toFixed(1)})`)
  // Two texts are apart when no compile of one took as long as any of the other; more are only listed
  const apart = named.length === 2 && (least(seconds[0]) > most(seconds[1]) || least(seconds[1]) > most(seconds[0]))
  const word = named.length > 2 ? 'timed' : apart ? 'apart' : 'within each other\'s ranges'
  console.log(`VERDICT ${word} over ${rounds} cold compiles of each: ${told.join(', ')}`)
}

if ((command === 'same' && files.length === 1) || (command === 'compile' && files.length >= 2)) {
  const release = await takeTurn(`step_pair.mjs ${command}`, undefined, { alone: true })
  try {
    if (command === 'same') await same(files[0])
    else await compile(files)
  } finally {
    release()
  }
} else {
  console.log(USAGE)
  process.exitCode = command ? 1 : 0
}
