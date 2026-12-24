#!/usr/bin/env node
// Things the scene has no law for (a probe, a clock, an observatory) as pictures a film lays over it: modelled and lit
// by Bob (github.com/Bndrwe/bob), a headless modeller and path tracer, from a short script, with nothing behind them.
// The script is the prop's source and is kept in git beside its picture, so a prop is changed by its text and comes out
// the same again. How one is modelled and lit for the scene, and laid in a film: the space-scene skill's
// references/craft/props.md.
//
//   node scripts/prop.mjs new <film>|pictures <name>     films/<film>/props/<name>.pipe, or films/pictures/<name>.pipe for
//                                                        any film: a script to start from
//   node scripts/prop.mjs draft <file.pipe>              a quick look: scratch/<name>_draft.png, 4 of the frames at most
//   node scripts/prop.mjs make <file.pipe> [--frames 1] [--size 640] [--spp 24] [--set "key=(1,-1,1)"]
//                                                        <name>.png beside the script, and the shape that draws it
//   node scripts/prop.mjs check                          every prop's picture is its script's (part of pnpm lint)
//
// --frames draws the prop so many times over, `t` running from 0 to 1 in the script (the last frame one step short of
// it, so a whole turn closes), laid in a grid on one picture; a film's "image" shows one of them by "frame", dissolving
// from each to the next, which hides steps of about a degree. --size
// is the longest side a frame is drawn at before what is clear round the prop is cut away, the same for every frame,
// so the prop holds its place.
//
// What it prints is read: Bob's own warnings and each part that leaks, a prop the picture's border cuts, a picture with
// something behind the prop. The picture carries what it was made from (a tEXt chunk), which `check` holds to the script:
// it needs no Bob. Drawing needs `bob` on the PATH, in ~/.local/bin, or named by SPACE_BOB; it takes the processor for
// seconds and no turn of the card.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readPng, writePng } from './png.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const FILMS = path.join(root, 'films')
const NAME = /^[a-z][a-z0-9_]*$/
const MADE = 'Prop'
// The longest side of a picture a browser draws from without trouble, and a file past which a film's page waits for it
const MOST_SIDE = 8192
const HEAVY_BYTES = 4e6
const MOST_FRAMES = 240
// Clear pixels left round the prop, as a share of the frame, so a smoothed edge has something to fade into
const MARGIN = 0.01

const usage = () => { throw new Error('node scripts/prop.mjs new <film>|pictures <name> | draft <file.pipe> | make <file.pipe> [--frames n] [--size n] [--spp n] [--set "name=value"] | check') }

const STARTER = name => `# ${name}: a prop for a film (node scripts/prop.mjs, the space-scene skill's craft/props.md)
# Seen from -y: x runs right, z up, y away from the viewer. \`t\` runs 0 to 1 over the frames: what turns reads it,
# the light and the camera stand still, so the light stays where the film has it.
key = (-0.7, -0.6, 0.5)
turn = 90 * t

_hull = cyl(0.3, 0.8, segs=8) | bevel(all, 0.03, segs=3)
hull = _hull | rot(0, 0, turn) | mat("aluminum", roughness=0.45, wear=0)

# Space has one light and no air: a hard key, a trace of fill, black all round
light("sun", dir=(-key[0], -key[1], -key[2]), power=4)
world(color=(1, 1, 1), strength=0.04)
camera((0, -8, 1.6), (0, 0, 0), fov=14)
render(transparent=true, ground=false, exposure=0)
`

function findBob () {
  const exe = process.platform === 'win32' ? 'bob.exe' : 'bob'
  const found = process.env.SPACE_BOB ?? [...(process.env.PATH ?? '').split(path.delimiter), path.join(os.homedir(), '.local', 'bin')]
    .map(dir => path.join(dir, exe)).find(file => fs.existsSync(file))
  if (!found || !fs.existsSync(found)) throw new Error('Bob is not on this machine: its installer is tools/install.sh or tools/install.ps1 of github.com/Bndrwe/bob; or name the program in SPACE_BOB')
  return found
}

function runBob (args, cwd) {
  const run = spawnSync(findBob(), args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28, windowsHide: true })
  if (run.error) throw run.error
  return run
}

const textOf = file => fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
const pictureOf = file => file.replace(/\.pipe$/, '.png')
const fromRoot = file => path.relative(root, file).replaceAll(path.sep, '/')
const hashOf = text => createHash('sha256').update(text).digest('hex').slice(0, 16)

function readFlags (words) {
  const flags = { frames: 1, size: 640, spp: 24, set: [] }
  const rest = []
  for (let at = 0; at < words.length; at++) {
    const name = words[at].replace(/^--/, '')
    if (words[at] === name) rest.push(words[at])
    else if (name === 'set' && words[at + 1]) flags.set.push(words[++at])
    else if (['frames', 'size', 'spp'].includes(name) && Number.isInteger(Number(words[at + 1])) && Number(words[at + 1]) > 0) flags[name] = Number(words[++at])
    else usage()
  }
  if (flags.frames > MOST_FRAMES) throw new Error(`--frames takes ${MOST_FRAMES} at most`)
  return { flags, rest }
}

// What Bob says of the model before it is drawn: its mistakes stop here, with their line
function checkModel (file, set) {
  const { stdout, stderr } = runBob(['eval', '--json', ...set, path.basename(file)], path.dirname(file))
  let told
  try {
    told = JSON.parse(stdout)
  } catch {
    throw new Error(`Bob answered with no JSON: ${(stderr || stdout).trim().slice(0, 400)}`)
  }
  if (!told.ok) throw new Error(`${fromRoot(file)}: ${told.error}`)
  for (const warning of told.warnings ?? []) console.log(`warning: ${warning}`)
  for (const [name, part] of Object.entries(told.parts ?? {})) {
    if (!part.watertight) console.log(`warning: the part "${name}" leaks${part.open_at ? ` at ${JSON.stringify(part.open_at)}` : ''}: glass and thin walls will shade wrong`)
  }
}

// The frames as Bob draws them, in order
function drawFrames (file, { frames, size, spp, set }) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-prop-'))
  try {
    // At fps = frames, t is the share of the way
    const args = ['eval', '-q', ...set, '--size', `${size}x${size}`, '--spp', String(spp), '--frames', String(frames), '--fps', String(frames), '--render', path.join(folder, 'f.png'), path.basename(file)]
    const run = runBob(args, path.dirname(file))
    if (run.status !== 0) throw new Error((run.stderr || run.stdout).trim() || `Bob stopped with ${run.status}`)
    const drawn = fs.readdirSync(folder).filter(name => name.endsWith('.png')).sort()
    if (drawn.length !== frames) throw new Error(`Bob drew ${drawn.length} frames of ${frames}`)
    return drawn.map(name => readPng(fs.readFileSync(path.join(folder, name))))
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}

// The box every frame's prop stands in, and what is wrong with how it stands
function boxOf (pictures) {
  const { width, height } = pictures[0]
  let [left, top, right, bottom] = [width, height, -1, -1]
  for (const { rgba } of pictures) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (rgba[(y * width + x) * 4 + 3] === 0) continue
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (right < 0) throw new Error('The picture is empty: the camera sees no part')
  const corners = [0, width - 1, (height - 1) * width, height * width - 1]
  if (pictures.every(({ rgba }) => corners.every(corner => rgba[corner * 4 + 3] > 0))) {
    throw new Error('The picture is covered to its corners: something stands behind the prop, which render(transparent=true, ground=false) leaves clear, or the camera is too near')
  }
  const cut = [left === 0 && 'left', right === width - 1 && 'right', top === 0 && 'top', bottom === height - 1 && 'bottom'].filter(Boolean)
  if (cut.length > 0) console.log(`warning: the picture's border cuts the prop (${cut.join(', ')}): a wider fov or a camera farther off`)
  const margin = Math.ceil(MARGIN * Math.max(width, height))
  return {
    left: Math.max(left - margin, 0), top: Math.max(top - margin, 0),
    right: Math.min(right + margin, width - 1), bottom: Math.min(bottom + margin, height - 1)
  }
}

// The frames cut to one box and laid in a full grid, near square, left to right and down
function layGrid (pictures) {
  const { left, top, right, bottom } = boxOf(pictures)
  const [wide, tall] = [right - left + 1, bottom - top + 1]
  const count = pictures.length
  let columns = count
  for (let candidate = 1; candidate <= count; candidate++) {
    const longest = Math.max(candidate * wide, count / candidate * tall)
    if (count % candidate === 0 && longest < Math.max(columns * wide, count / columns * tall)) columns = candidate
  }
  const rows = count / columns
  const [width, height] = [columns * wide, rows * tall]
  if (Math.max(width, height) > MOST_SIDE) throw new Error(`${count} frames of ${wide}x${tall} make a picture of ${width}x${height}, past ${MOST_SIDE}: fewer frames (a count with more divisors lies squarer), or a smaller --size`)
  const rgba = new Uint8Array(width * height * 4)
  pictures.forEach((picture, index) => {
    const [x, y] = [index % columns * wide, Math.floor(index / columns) * tall]
    for (let row = 0; row < tall; row++) {
      const from = ((top + row) * picture.width + left) * 4
      rgba.set(picture.rgba.subarray(from, from + wide * 4), ((y + row) * width + x) * 4)
    }
  })
  return { width, height, rgba, columns, rows, wide, tall }
}

function propFile (given) {
  if (!given || !given.endsWith('.pipe')) usage()
  const file = path.resolve(given)
  if (!fs.existsSync(file)) throw new Error(`No script at ${file}`)
  return file
}

function make (given, flags) {
  const file = propFile(given)
  const set = flags.set.flatMap(each => ['--set', each])
  checkModel(file, set)
  const grid = layGrid(drawFrames(file, { ...flags, set }))
  const out = pictureOf(file)
  const { frames, size, spp } = flags
  const bytes = writePng(grid, { [MADE]: JSON.stringify({ script: hashOf(textOf(file)), frames, size, spp, set: flags.set, grid: [grid.columns, grid.rows], bob: runBob(['version']).stdout.split('\n')[0].trim() }) })
  fs.writeFileSync(out, bytes)
  console.log(`Wrote ${fromRoot(out)}: ${frames === 1 ? 'one frame' : `${frames} frames, ${grid.columns} across and ${grid.rows} down`}, ${grid.wide}x${grid.tall} each, ${(bytes.length / 1e6).toFixed(2)} MB`)
  if (bytes.length > HEAVY_BYTES) console.log(`warning: over ${HEAVY_BYTES / 1e6} MB, which the film's page waits for: fewer frames or a smaller --size`)
  const shape = { kind: 'image', src: fromRoot(out), center: [0.7, 0.4], width: 0.3, ...(frames > 1 ? { grid: [grid.columns, grid.rows], frame: 'turn', values: { turn: [[0, 0], [8, frames - 1, 'linear']] } } : {}) }
  console.log(`The shape: ${JSON.stringify(shape)}`)
}

function draft (given, flags) {
  const file = propFile(given)
  const set = flags.set.flatMap(each => ['--set', each])
  checkModel(file, set)
  const grid = layGrid(drawFrames(file, { frames: Math.min(flags.frames, 4), size: 320, spp: 16, set }))
  // On grey, since a prop lit for space is black on whatever shows a clear picture as black
  for (let at = 0; at < grid.rgba.length; at += 4) {
    const alpha = grid.rgba[at + 3] / 255
    for (let k = 0; k < 3; k++) grid.rgba[at + k] = Math.round(grid.rgba[at + k] * alpha + 70 * (1 - alpha))
    grid.rgba[at + 3] = 255
  }
  const out = path.join(root, 'scratch', `${path.basename(file, '.pipe')}_draft.png`)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, writePng(grid))
  console.log(`Wrote ${fromRoot(out)} on grey`)
}

function start (film, name) {
  if (!film || !name) usage()
  if (!NAME.test(name)) throw new Error('A prop\'s name is small letters, figures and _')
  if (!NAME.test(film) || !fs.existsSync(path.join(FILMS, film))) throw new Error(`No folder films/${film}`)
  const file = path.join(FILMS, film, ...(film === 'pictures' ? [] : ['props']), `${name}.pipe`)
  if (fs.existsSync(file) || fs.existsSync(pictureOf(file))) throw new Error(`${fromRoot(file)} or its picture is there already`)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, STARTER(name))
  console.log(`Wrote ${fromRoot(file)}`)
}

// Every prop beside its script: a script changed since its picture was made, or never made, is a problem
function check () {
  const scripts = fs.readdirSync(FILMS, { recursive: true }).map(String).filter(file => file.endsWith('.pipe') && !file.split(path.sep).includes('out')).map(file => path.join(FILMS, file))
  const problems = scripts.flatMap(file => {
    const picture = pictureOf(file)
    if (!fs.existsSync(picture)) return [`${fromRoot(file)} has no picture: node scripts/prop.mjs make ${fromRoot(file)}`]
    const made = readPng(fs.readFileSync(picture), { pixels: false }).texts[MADE]
    if (!made) return [`${fromRoot(picture)} does not say what it was made from: make it again by node scripts/prop.mjs make`]
    const { script, frames, size, spp, set } = JSON.parse(made)
    if (script === hashOf(textOf(file))) return []
    return [`${fromRoot(file)} was changed after its picture was made: node scripts/prop.mjs make ${fromRoot(file)} --frames ${frames} --size ${size} --spp ${spp}${set.map(each => ` --set "${each}"`).join('')}`]
  })
  for (const problem of problems) console.log(`props: ${problem}`)
  console.log(`props: ${scripts.length} scripts${problems.length === 0 ? ', each picture its script\'s' : ''}`)
  if (problems.length > 0) process.exitCode = 1
}

try {
  const [command, ...words] = process.argv.slice(2)
  const { flags, rest } = readFlags(words)
  if (command === 'new') start(...rest)
  else if (command === 'draft') draft(rest[0], flags)
  else if (command === 'make') make(rest[0], flags)
  else if (command === 'check') check()
  else usage()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
