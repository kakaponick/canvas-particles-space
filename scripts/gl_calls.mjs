#!/usr/bin/env node
// Every call a scene makes on WebGL, recorded in Node by a stand-in for the context: what proves that a
// change to the renderer's code (a send written another way, a texture unit by its name, a function moved)
// hands the graphics card the same commands, with no browser. Run it before and after such a change; equal
// lines are the proof, and both go into the commit message. scripts/shader_hash.mjs is its other half: the
// text of the shaders those commands run.
//
//   node scripts/gl_calls.mjs                    a line for each scene as it ends, then one for all of them
//   node scripts/gl_calls.mjs --dump <file>      also writes every call, to compare two builds
//   node scripts/gl_calls.mjs --against <file>   compares with a dump: each scene, and where the first
//                                                call that differs stands
//   node scripts/gl_calls.mjs --tree <dir>       records another tree's src/ with this checkout's packages:
//                                                git archive <commit> src | tar -x -C <dir>
//   node scripts/gl_calls.mjs --rows             which rows of the uniforms' tables (uniform_rows.ts) the
//                                                scenes sent, and which they never did: the renderer's,
//                                                the photons' and Sheet Marks', by a uniform's name
//   node scripts/gl_calls.mjs --sources <dir>    writes every shader source the scenes hand over, a file
//                                                to a text, named by its hash: the photons', Sheet Marks'
//                                                and the step's programs among them, which are joined
//                                                inside their modules
//   node scripts/gl_calls.mjs --seen <dir> [--seen <dir> ...]
//                                                counts the lines of those sources that stand in the
//                                                folders' files, folder by folder, and prints the lines
//                                                that stand in none: for a text merged from two that
//                                                were each compiled (--sources of each, or --dump of
//                                                shader_hash.mjs), the lines no driver has seen
//
// The scene (src/lib/scene.ts) is bundled with the esbuild vite carries and run as a film's render runs it:
// made for a seed, sized, handed a title and a planet's map, stepped FRAMES times. It reads no store, no
// window and no clock, so the stand-in is all it needs. SCENES below are settings laid over the defaults:
// the defaults, straight on too and with the lens off, every slider at a share of its range, every effect that
// is off raised, a traced disc; between them they send every row of every table.
//
// What is recorded: each call in order, by its name and its arguments. An object of the card is its kind
// and its number in the order made; an array is its length and the hash of its bytes; a uniform's location
// is its program and its name. Left out of the order, since it is the code's and not the card's:
// getUniformLocation, and the text of a shader, which shader_hash.mjs holds (a scene's line gives the count
// of its sources apart). A name looked up that no shader of its program declares gets no location, as on a
// card, and is listed.
//
// No call is kept. Each is hashed and counted as the scene makes it; --dump writes it then, and --against
// reads its twin from the dump then. So the census holds as little over a newborn's past of millions of
// steps, a draw or more each, as over none: keeping the calls filled Node's heap. A dump is JSON with a call
// to a line, which --against reads a line at a time; one written on a single line, as this script once wrote
// it, is read whole. Each scene's time goes to stderr as it ends, and a scene still running after half a
// minute says so there, with how much of the newborn's past is left.
//
// The newborn's past is bounded as the frames and the particles are: a scene carries it for PAST_MOST steps
// at most, and where it is cut, a line among the calls gives its whole span, so a change to the span still
// changes the scene's line. Every past shorter than that runs whole, as on the page. A run's length is
// reckoned from the span the frame gives (`scene.frame.fieldSettle`), never guessed from the code: the
// sweeps' pasts are 1e10 to 1e20 steps, where the stand-in runs some 24 000 a second.
// The sweeps lay every slider at a share of its range for the uniforms' sake, not for a scene: at a half,
// the second hole is 550 times the main one and takes the whole field. Before a run is taken as a scene's
// check, read where its holes' spheres stand against the field (`companionCapture`, `captureRadius` times the
// step's scene units a pixel, against the column's farthest place).
//
// What it does not tell: whether a shader compiles, what a pass costs, what the picture is. Constants are
// numbers of the stand-in's own but for the two the code adds to (TEXTURE0, COLOR_ATTACHMENT0).
// scripts/laws/stand_in.mjs is the stand-in a law reads through: it answers and keeps nothing, for what
// `advance` hands the renderer. This one hashes what the renderer hands the card.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const args = process.argv.slice(2)
function taken (name, valued = true) {
  const at = args.indexOf(name)
  if (at < 0) return null
  return valued ? args.splice(at, 2)[1] : args.splice(at, 1).length > 0
}
const dumpTo = taken('--dump')
const against = taken('--against')
const tree = path.resolve(taken('--tree') ?? root)
const rows = taken('--rows', false)
const sourcesTo = taken('--sources')
const seenIn = []
for (let dir = taken('--seen'); dir; dir = taken('--seen')) seenIn.push(dir)
if (args.length > 0) {
  console.error('node scripts/gl_calls.mjs [--dump <file>] [--against <file>] [--tree <dir>] [--rows] [--sources <dir>] [--seen <dir> ...]')
  process.exit(1)
}
if (dumpTo && against && path.resolve(dumpTo) === path.resolve(against)) {
  console.error(`--dump and --against name one file, ${against}: it would be written while it is read`)
  process.exit(1)
}

// The steps a scene is taken through, and the particles of every scene but the defaults': enough for
// every pass to draw, few enough for a second's run
const FRAMES = 5
const FEW = 3000
const SEED = 20261208
// The most steps of a newborn's past a scene carries. The scene carries its newborn through all of their fall
// from the field's far end (settleSteps in particle_simulation.ts), one draw or more a step, and the scene's
// own loop makes those calls: once the sliders' ends moved (65a1f3e), the sweeps at a half of every range and
// above stood in pasts of 6e10 to 3.5e20 steps, which the stand-in takes about 24 000 a second to run with
// nothing recorded. A longer past is carried for its first PAST_MOST steps. The longest any scene carried
// before is 206 007 (every slider at its top, on 9a1b853's tree), so every scene that ran then runs as it did
const PAST_MOST = 250_000
// How many characters of calls go to the hash or a dump's file at once, and how often a scene still running
// says so, in milliseconds
const CHUNK = 1 << 16
const TELL_EVERY = 30_000

const ENTRY = `
export { createScene } from './src/lib/scene.ts'
export { useParticleStore } from './src/store/particle_store.ts'
export { SIMULATION_SETTING_SPECS } from './src/lib/simulation_specs.ts'
export * as door from './src/lib/webgl_shaders.ts'
export * as photons from './src/lib/photon_program.ts'
export * as marks from './src/lib/marks_program.ts'
`

async function load () {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-calls-')), 'scene.mjs')
  try {
    await esbuild.build({
      stdin: { contents: ENTRY, resolveDir: tree, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent',
      nodePaths: [path.join(root, 'node_modules')]
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

const hashOf = (bytes, length = 12) => crypto.createHash('sha256').update(bytes).digest('hex').slice(0, length)

// WebGL's constants: a number of its own to each name, the same in every run. The two the code adds to (a
// unit to TEXTURE0, a target to COLOR_ATTACHMENT0) and the one it tests against are WebGL's own
const KNOWN = { TEXTURE0: 0x84C0, COLOR_ATTACHMENT0: 0x8CE0, FRAMEBUFFER_COMPLETE: 0x8CD5 }
const constantOf = name => KNOWN[name] ?? 1000000 + parseInt(hashOf(name, 6), 16)
const isConstant = key => /^[A-Z][A-Z0-9_]*$/.test(key)

// The shader sources every scene handed over, by their hash; the uniforms sent by name, for --rows
const allTexts = new Map()
const sent = rows ? new Set() : null
const SENT = /^uniform\w+\(\w+#\d+:(u_\w+)/

// The scene being recorded, for the line that says it still runs
let running = null
function tell (calls) {
  const now = performance.now()
  if (!running || now - running.told < TELL_EVERY) return
  running.told = now
  const span = running.scene?.pastSpan?.() ?? 0
  const past = span > 0 ? `, the newborn's past ${running.scene.past()} of its ${span} steps left` : ''
  console.error(`  ... ${running.name}: ${calls} calls in ${((now - running.started) / 1000).toFixed(0)} s${past}`)
}

// Bounds the newborn's past the scene hands its renderer, the span `advance` sets on the frame each frame
// (frame.fieldSettle), at PAST_MOST steps: a span over it is cut there, with a line among the calls that
// gives the whole of it. Gives the longest span cut so far; a tree whose frame has no such span is left as
// it is
function boundPast (scene, calls) {
  const bound = { cut: 0 }
  const frame = scene.frame
  if (!frame || typeof frame.fieldSettle !== 'number') return bound
  let steps = frame.fieldSettle
  Object.defineProperty(frame, 'fieldSettle', {
    get: () => steps,
    set: span => {
      steps = Math.min(span, PAST_MOST)
      if (!(span > PAST_MOST)) return
      calls.push(`--- the newborn's past: ${span} steps, the first ${PAST_MOST} carried`)
      bound.cut = Math.max(bound.cut, span)
    }
  })
  return bound
}

// A scene's calls as it makes them: each counted, hashed, written to the dump and held against its twin
// there, then let go. `end` closes the scene with the names it looked up that no shader declares, and gives
// what its line says
function tapeOf (dump, twin) {
  const hash = crypto.createHash('sha256')
  let pending = ''
  let calls = 0
  let uniforms = 0
  let draws = 0
  return {
    push (call) {
      calls++
      if (call.startsWith('uniform')) {
        uniforms++
        const found = sent && SENT.exec(call)
        if (found) sent.add(found[1])
      } else if (call.startsWith('draw')) draws++
      pending += call + '\n'
      if (pending.length > CHUNK) {
        hash.update(pending)
        pending = ''
      }
      dump?.call(call)
      twin?.see(call)
      if ((calls & 0xffff) === 0) tell(calls)
    },
    end (unknown) {
      // The calls joined by newlines, a newline, and the names joined so
      hash.update(pending + (calls === 0 ? '\n' : '') + unknown.join('\n'))
      return { hash: hash.digest('hex').slice(0, 16), calls, uniforms, draws }
    }
  }
}

// What starts a scene's calls in a dump, after its name
const OPENS = ': {"calls": ['

// A dump written as the calls are made: JSON with a call to a line, the first of a scene's after the line
// that names it, the rest each after a comma, and a line that closes them with its sources and its unknown
// names
function dumpOf (file) {
  const fd = fs.openSync(file, 'w')
  let pending = ''
  let scenes = 0
  let first = true
  const put = text => {
    pending += text
    if (pending.length > CHUNK) {
      fs.writeSync(fd, pending)
      pending = ''
    }
  }
  return {
    begin (name) {
      put(`${scenes++ === 0 ? '{' : ','}${JSON.stringify(name)}${OPENS}\n`)
      first = true
    },
    call (call) {
      put(`${first ? '' : ','}${JSON.stringify(call)}\n`)
      first = false
    },
    end (sources, unknown) {
      put(`], "sources": ${JSON.stringify(sources)}, "unknown": ${JSON.stringify(unknown)}}\n`)
    },
    close () {
      fs.writeSync(fd, pending + (scenes === 0 ? '{}\n' : '}\n'))
      fs.closeSync(fd)
    }
  }
}

// The lines of an open file from byte `from` on, each with the byte it starts at, a megabyte read at a time
function * linesFrom (fd, from) {
  const chunk = Buffer.alloc(1 << 20)
  let rest = Buffer.alloc(0)
  let at = from
  for (;;) {
    const read = fs.readSync(fd, chunk, 0, chunk.length, at + rest.length)
    if (read === 0) {
      if (rest.length > 0) yield [rest.toString('utf8'), at]
      return
    }
    const data = Buffer.concat([rest, chunk.subarray(0, read)])
    let start = 0
    for (let end = data.indexOf(10); end >= 0; end = data.indexOf(10, start)) {
      yield [data.toString('utf8', start, end), at + start]
      start = end + 1
    }
    rest = data.subarray(start)
    at += start
  }
}

// A dump read back: its scenes' names in its order, and a scene's calls one at a time, from the byte its
// first stands at. A dump on a single line is read whole
function readDump (file) {
  const fd = fs.openSync(file, 'r')
  const head = Buffer.alloc(1 << 16)
  const text = head.toString('utf8', 0, fs.readSync(fd, head, 0, head.length, 0))
  const newline = text.indexOf('\n')
  if (newline < 0 || !text.slice(0, newline).endsWith(OPENS)) {
    fs.closeSync(fd)
    const whole = JSON.parse(fs.readFileSync(file, 'utf8'))
    return { names: Object.keys(whole), calls: name => (whole[name]?.calls ?? [])[Symbol.iterator](), close () {} }
  }
  const starts = new Map()
  for (const [line, at] of linesFrom(fd, 0)) {
    if (line.endsWith(OPENS)) starts.set(JSON.parse(line.slice(1, -OPENS.length)), at + Buffer.byteLength(line) + 1)
  }
  return {
    names: [...starts.keys()],
    * calls (name) {
      if (!starts.has(name)) return
      for (const [line] of linesFrom(fd, starts.get(name))) {
        if (line.startsWith(']')) return
        yield JSON.parse(line.startsWith(',') ? line.slice(1) : line)
      }
    },
    close: () => fs.closeSync(fd)
  }
}

// A scene's calls held against its twin in a dump as they are made: where the first that differs stands,
// the calls round it on either side, and how many each has. `end` gives null when they are the same
function twinOf (dumped) {
  let index = 0
  let theirs = 0
  let mine = 0
  let at = -1
  let before = null
  const round = new Map()
  const take = () => {
    const next = dumped.next()
    if (next.done) return undefined
    theirs++
    return next.value
  }
  const compare = (there, here) => {
    if (at < 0) {
      if (there === here) {
        before = there
        index++
        return
      }
      at = index
      if (at > 0) round.set(at - 1, [before, before])
      round.set(at, [there, here])
    } else if (index === at + 1) round.set(index, [there, here])
    index++
  }
  return {
    see (call) {
      mine++
      compare(take(), call)
    },
    end () {
      for (let there = take(); there !== undefined; there = take()) compare(there, undefined)
      return at < 0 ? null : { at, theirs, mine, round }
    }
  }
}

// A WebGL2 context that draws nothing and hands what it is asked to `calls`
function standIn (calls) {
  const sources = []
  const unknown = new Set()
  const counts = {}
  const names = new WeakMap()
  const textOf = new WeakMap()
  const textsOf = new WeakMap()
  const made = kind => {
    counts[kind] = (counts[kind] ?? 0) + 1
    const object = {}
    names.set(object, `${kind}#${counts[kind]}`)
    return object
  }
  const written = value => {
    if (value === null) return 'null'
    if (value === undefined) return 'undefined'
    if (typeof value === 'number') return Object.is(value, -0) ? '-0' : String(value)
    if (typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value)
    if (ArrayBuffer.isView(value)) {
      return `${value.constructor.name}[${value.length}]:${hashOf(new Uint8Array(value.buffer, value.byteOffset, value.byteLength))}`
    }
    if (value instanceof ArrayBuffer) return `ArrayBuffer[${value.byteLength}]:${hashOf(new Uint8Array(value))}`
    if (Array.isArray(value)) return `[${value.map(written).join(', ')}]`
    if (names.has(value)) return names.get(value)
    if (value.uniform) return `${names.get(value.program)}:${value.uniform}`
    // A picture handed over (a title's canvas, a planet's map): by its size
    return `{${Object.keys(value).sort().map(key => `${key}: ${written(value[key])}`).join(', ')}}`
  }
  const record = (name, list) => calls.push(`${name}(${list.map(written).join(', ')})`)
  const extension = name => new Proxy({}, {
    get (_, key) {
      if (typeof key !== 'string') return undefined
      if (isConstant(key)) return constantOf(key)
      return (...list) => { record(`${name}.${key}`, list); return null }
    }
  })
  const answers = {
    // A context that cannot be lost by asking, as a film's has none to lose
    getExtension: ([name]) => name === 'WEBGL_lose_context' ? null : extension(name),
    getParameter: ([what]) => what === constantOf('MAX_TEXTURE_SIZE') ? 16384 : what === constantOf('MAX_TEXTURE_MAX_ANISOTROPY_EXT') ? 16 : 0,
    getProgramParameter: () => true,
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getProgramInfoLog: () => '',
    getAttribLocation: () => 0,
    getBufferSubData: () => undefined,
    getError: () => 0,
    isContextLost: () => false,
    checkFramebufferStatus: () => KNOWN.FRAMEBUFFER_COMPLETE,
    fenceSync: () => made('Sync'),
    clientWaitSync: () => constantOf('CONDITION_SATISFIED')
  }
  const canvas = { width: 300, height: 150 }
  const own = {
    canvas,
    get drawingBufferWidth () { return canvas.width },
    get drawingBufferHeight () { return canvas.height }
  }
  const gl = new Proxy(own, {
    get (object, key) {
      if (key in object) return object[key]
      if (typeof key !== 'string') return undefined
      if (isConstant(key)) return constantOf(key)
      return (...list) => {
        if (key === 'shaderSource') {
          textOf.set(list[0], list[1])
          calls.push(`shaderSource(${written(list[0])})`)
          return undefined
        }
        if (key === 'getUniformLocation') {
          const [program, name] = list
          const base = name.replace(/\[\d+\]$/, '')
          const declared = new RegExp(`uniform\\s+(?:(?:lowp|mediump|highp)\\s+)?\\w+\\s+${base}\\b`)
          if ((textsOf.get(program) ?? []).some(text => declared.test(text))) return { uniform: name, program }
          unknown.add(`${names.get(program)}:${name}`)
          return null
        }
        if (key === 'attachShader') {
          const text = textOf.get(list[1]) ?? ''
          const hash = hashOf(text)
          textsOf.set(list[0], [...(textsOf.get(list[0]) ?? []), text])
          sources.push(hash)
          if (!allTexts.has(hash)) {
            allTexts.set(hash, text)
            if (sourcesTo) fs.writeFileSync(path.join(sourcesTo, `${hash}.glsl`), text)
          }
        }
        record(key, list)
        if (key.startsWith('create')) return made(key.slice(6))
        if (key in answers) return answers[key](list)
        if (/^(get|is|check)/.test(key)) throw new Error(`the stand-in has no answer for gl.${key}: give it one in answers`)
        return undefined
      }
    }
  })
  return { gl, sources, unknown }
}

// The scenes: settings laid over the defaults
function scenesOf (defaults, specs) {
  // Every slider a share of the way along its range, on its step; `only` picks the sliders
  const along = (share, only = () => true) => {
    const over = {}
    for (const [key, spec] of Object.entries(specs)) {
      if (typeof defaults[key] !== 'number' || !only(key, spec)) continue
      const stepped = spec.min + Math.round((spec.max - spec.min) * share / spec.step) * spec.step
      over[key] = Math.min(spec.max, Math.max(spec.min, Number(stepped.toFixed(6))))
    }
    return over
  }
  // What stands at the foot of its range by default is mostly an effect that is off
  const off = (key, spec) => defaults[key] === spec.min
  const few = { numParticles: FEW }
  // The camera at rest: on the line of flight, with no turn, no head and no move
  const straightOn = Object.fromEntries(['cameraYaw', 'cameraPitch', 'cameraSpin', 'cameraFloat', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch', 'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn'].map(key => [key, 0]))
  // What a traced disc asks of the flows: none tilted, turned to face or round a second hole, none on the sheet
  const flatDisc = { gridRide: 0, companionSize: 0 }
  for (const flow of ['flowA', 'flowB', 'flowC']) Object.assign(flatDisc, { [`${flow}Tilt`]: 0, [`${flow}Face`]: 0, [`${flow}Pair`]: -1 })
  return {
    'the defaults': {},
    'the defaults, straight on': { ...straightOn },
    'the defaults, no lens': { lensingEnabled: false },
    'every effect that is off raised a third': { ...along(0.34, off), ...few },
    'the same, straight on': { ...along(0.34, off), ...few, ...straightOn },
    'every effect that is off raised to its top': { ...along(1, off), ...few },
    'every slider at a fifth': { ...along(0.2), ...few },
    'every slider at a half': { ...along(0.5), ...few },
    'every slider at a half, straight on': { ...along(0.5), ...few, ...straightOn },
    'every slider at four fifths': { ...along(0.8), ...few },
    'every slider at its top': { ...along(1), ...few },
    'every slider at its foot': { ...along(0), ...few },
    'a flow round the hole, its disc traced': { flowA: 0.8, ...few },
    'the traced disc beside every effect it stands with': { ...along(0.34, off), ...few, ...flatDisc },
    'a star system\'s star, its world and a moon': { starSystem: '[{"name":"Sun","mass":0.3,"radius":0.5,"closest":9,"heat":5800},{"name":"Earth","round":"Sun","closest":1.4},{"name":"Moon","mass":0,"radius":0.05,"closest":4}]', ...few }
  }
}

// The settings that are clocks: a film moves them, and so does a scene here after its first step
const CLOCKS = ['blast', 'ringing', 'title', 'titleLeave']

const lineOf = scene => `${scene.hash}  ${String(scene.calls).padStart(5)} calls  ${String(scene.uniforms).padStart(4)} uniforms  ` +
  `${String(scene.draws).padStart(3)} draws  ${String(scene.sources).padStart(2)} sources  ${scene.name}`

// Runs every scene, printing its line as it ends
function run (m, dump, dumped) {
  const state = m.useParticleStore.getState()
  const defaults = {}
  for (const [key, value] of Object.entries(state)) if (typeof value !== 'function') defaults[key] = value
  const specs = m.SIMULATION_SETTING_SPECS
  const sprite = { canvas: { width: 640, height: 160 }, width: 640, height: 160, textWidth: 520, textHeight: 90 }
  const scenes = []
  for (const [name, over] of Object.entries(scenesOf(defaults, specs))) {
    dump?.begin(name)
    const twin = dumped ? twinOf(dumped.calls(name)) : null
    const calls = tapeOf(dump, twin)
    const { gl, sources, unknown } = standIn(calls)
    const settings = { ...defaults, ...over }
    const input = { settings, reducedMotion: false, tilt: { x: 0, y: 0 } }
    running = { name, scene: null, started: performance.now(), told: performance.now() }
    const scene = m.createScene(gl, SEED, input)
    running.scene = scene
    const bound = boundPast(scene, calls)
    scene.resize(1280, 720, 1, true)
    if (!scene.ready(true)) throw new Error(`${name}: the scene did not come up`)
    scene.prepare()
    scene.placeHole(input)
    scene.useTitle(sprite)
    scene.setPlanetMap({ width: 256, height: 128 })
    for (let frame = 0; frame < FRAMES; frame++) {
      calls.push(`--- step ${frame}`)
      if (frame > 0 && name !== 'the defaults') {
        for (const key of CLOCKS) if (key in specs) settings[key] = Math.min(specs[key].max, settings[key] + specs[key].step * 3)
      }
      scene.advance(1 / 60, input)
    }
    scene.dispose()
    const looked = [...unknown].sort()
    dump?.end(sources, looked)
    const done = { name, ...calls.end(looked), sources: sources.length, unknown: looked, differs: twin?.end() ?? null }
    done.line = lineOf(done)
    console.log(done.line)
    const cut = bound.cut > 0 ? `, the newborn's past cut to ${PAST_MOST} of its ${bound.cut} steps` : ''
    console.error(`  ${name}: ${done.calls} calls in ${((performance.now() - running.started) / 1000).toFixed(1)} s${cut}`)
    running = null
    scenes.push(done)
  }
  return scenes
}

const m = await load()
if (sourcesTo) fs.mkdirSync(sourcesTo, { recursive: true })
const dump = dumpTo ? dumpOf(dumpTo) : null
const dumped = against ? readDump(against) : null
const all = run(m, dump, dumped)
dump?.close()
const sum = word => all.reduce((total, scene) => total + scene[word], 0)
console.log(`${crypto.createHash('sha256').update(all.map(scene => scene.line).join('\n')).digest('hex')}  all ${all.length} scenes: ${sum('calls')} calls, ${sum('uniforms')} uniforms sent, ${sum('draws')} draws`)
const unknown = [...new Set(all.flatMap(scene => scene.unknown))]
if (unknown.length > 0) console.log(`looked up, and declared by no shader of its program: ${unknown.join(', ')}`)

if (sourcesTo) console.log(`${allTexts.size} shader sources written to ${sourcesTo}`)

if (seenIn.length > 0) {
  const linesOf = text => text.replace(/\r/g, '').split('\n')
  const folders = seenIn.map(dir => new Set(fs.readdirSync(dir).flatMap(name => linesOf(fs.readFileSync(path.join(dir, name), 'utf8')))))
  const found = seenIn.map(() => 0)
  const unseen = new Set()
  let total = 0
  for (const text of allTexts.values()) {
    for (const line of linesOf(text)) {
      total++
      const at = folders.findIndex(lines => lines.has(line))
      if (at < 0) unseen.add(line)
      else found[at]++
    }
  }
  console.log(`${allTexts.size} sources, ${total} lines: ${seenIn.map((dir, i) => `${found[i]} in ${dir}`).join(', then ')}; ${unseen.size} in none`)
  for (const line of unseen) console.log(`  ${line}`)
  if (unseen.size > 0) process.exitCode = 1
}

if (rows) {
  let total = 0
  const never = []
  // The renderer's tables stand in its door; the photons' and Sheet Marks' in the modules that build them
  for (const [table, value] of [...Object.entries(m.door), ...Object.entries(m.photons), ...Object.entries(m.marks)]) {
    // The composite's table is its parts' joined, counted once
    if (!table.endsWith('_ROWS')) continue
    for (const row of Object.keys(value)) {
      total++
      if (!sent.has(`u_${row}`)) never.push(`${table}.${row}`)
    }
  }
  console.log(`${sent.size} uniforms sent by name; of the tables' ${total} rows ${total - never.length} sent${never.length > 0 ? `, never: ${never.join(', ')}` : ''}`)
}

if (dumped) {
  // In the dump's order, then the scenes it does not hold
  const ran = new Map(all.map(scene => [scene.name, scene.differs]))
  const names = [...new Set([...dumped.names, ...ran.keys()])]
  let differ = 0
  for (const name of names) {
    const differs = ran.has(name) ? ran.get(name) : twinOf(dumped.calls(name)).end()
    if (!differs) continue
    differ++
    const { at, theirs, mine, round } = differs
    console.log(`DIFFERS  ${name}: at call ${at} of ${theirs} in ${against} and ${mine} here`)
    for (let i = Math.max(0, at - 1); i < at + 2; i++) {
      const [there, here] = round.get(i) ?? []
      console.log(`  ${i === at ? '>' : ' '} there: ${(there ?? '(no call)').slice(0, 160)}`)
      console.log(`  ${i === at ? '>' : ' '}  here: ${(here ?? '(no call)').slice(0, 160)}`)
    }
  }
  dumped.close()
  console.log(differ === 0 ? `the same calls in the same order as ${against}` : `${differ} scenes differ from ${against}`)
  if (differ > 0) process.exit(1)
}
