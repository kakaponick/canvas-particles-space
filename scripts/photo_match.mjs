// How far a picture of the scene is from a photograph, in numbers, and a search of knobs for the least distance.
//
//   node scripts/photo_match.mjs score <picture> <photo> --film <film> [--crop x,y,w,h] [--photo-crop x,y,w,h]
//   node scripts/photo_match.mjs check <picture> <photo> [--crop ...] [--photo-crop ...]
//   node scripts/photo_match.mjs passes
//   node scripts/photo_match.mjs pair <picture> <photo> <out.jpg> [--crop ...] [--photo-crop ...]
//   node scripts/photo_match.mjs fit <film.json> <photo> --at <second> --knobs <key>[:<from>:<to>],... [--rounds 12]
//        [--each 12] [--photo-crop ...] [--out scratch/fit]
//   node scripts/photo_match.mjs more <photo> <passes> "<why>"
//
// A photograph has a budget of passes. A pass is one picture scored against it, or one whole `fit`, so a sweep of a knob is
// a `fit`. The passes end at the distance the work was given for its goal, after PASSES of them, or once DRY in a row came
// no nearer than the best before them by NEARER (the constants below). From then on the tool says OVER, and `score` and
// `fit` of a new picture end with the code OVER. Each pass is kept in scratch/photo_match: its picture, its numbers, its
// film (--film, the film the picture was drawn from) and the code it was drawn by, as a commit no branch holds.
// At the end the best is put back by edits: `git diff <commit> -- src` shows them, since a checkout of src would undo what
// landed meanwhile, and its kept film is laid over yours. `check` proves it (whether a picture stands where the best did;
// no pass, so it serves after a rebase and another's change too), and it is reported with its distance and with what the
// eye still finds in it; one that `fell` with the passes over is reported so. `more` gives passes anew, once a photograph,
// by the word of whoever handed the work out. All of it is called plainly, `fit` too, which sends itself: under `pod.mjs
// run` the passes made here are not seen. Another worktree that goes on with a photograph copies its folder of passes.
//
// A crop is told in shares of the picture. Both are brought to one size (SIDE on the short side), so frame the film as
// the photograph is framed: what is a hair in one is to be a hair in the other. The distance is the mean of five parts,
// each 0 for the same and about 1 where two pictures have nothing in common in it:
//   light    how bright the frame is from its darkest twentieth to its brightest two hundredth
//   colour   which hues stand, how deep, in what share of the light, the faint half and the bright half each by itself
//   detail   how much stands at each size, from a pixel to a sixteenth of the frame, the points of light taken out
//   threads  at each size, whether it runs along a line (threads, sheets) or every way (blots), and how bunched it is
//   points   how many points of light there are, and how bright: stars, or the sand a broken thread falls into
// Two photographs of one object give the floor: nothing is asked to come nearer than they stand to each other. The
// measure knows nothing of the layout and of what a thing is, so a low distance is held against the pair (`pair`) by eye.
// A pair is shown to the operator once it passes for the photograph (the distance at its goal, and at full size no
// difference a stranger names at first glance), or as the best of a spent budget, called that, with its distance and what
// is still off. One on the way there stays among the agents.
//
// fit draws stills of the film at --at with the knobs moved, keeps the better third of each round and draws the next
// round about them (a cross-entropy search, each knob by itself, a wide range in its logarithm), and writes to --out the
// best settings, its still, the pair and every try (tries.jsonl). It draws hundreds of stills on a shared pod, or
// on the one SPACE_POD names, and gives the card back every TURN_MS.
import { Buffer } from 'node:buffer'
import { spawnSync } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { startFilms } from './film_client.mjs'
import { podFirst } from './pod_first.mjs'
import { takeTurn } from './turn.mjs'

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const SPACE = path.join(ROOT, '.claude', 'skills', 'space-scene', 'scripts', 'space.mjs')
// The short side both pictures are measured at, and the sizes of detail told, each twice the last
const SIDE = 720
const LEVELS = 6
// Light under this (Oklab's lightness) is black sky: it has no hue to speak of
const BLACK = 0.14
// The budget (the header)
const PASSES = 12
const DRY = 4
const NEARER = 0.01
const PASSED = 'scratch/photo_match'
// How long a search draws before it gives the card back to those who wait for it (gates.mjs's own)
const TURN_MS = 20e3
// Its end's own code, beside the pods' 3 and 75 (pod.mjs)
const OVER = 4

function findFfmpeg () {
  const exe = process.platform === 'win32' ? '.exe' : ''
  const found = process.env.SPACE_FFMPEG ?? [path.join(os.homedir(), '.space-film'), ...(process.env.PATH ?? '').split(path.delimiter)]
    .map(dir => path.join(dir, `ffmpeg${exe}`)).find(file => fs.existsSync(file))
  if (!found) throw new Error('No ffmpeg: set SPACE_FFMPEG, or put it in ~/.space-film or on the PATH')
  return found
}

// ---- A picture read ----

const cropOf = told => told ? `crop=${['iw', 'ih', 'iw', 'ih'].map((side, at) => `${side}*${Number(told.split(',')[[2, 3, 0, 1][at]])}`).join(':')},` : ''

// A file's (or bytes') pixels at the measure's size, its lightness and its two colours in Oklab
function readPicture (source, crop) {
  const input = Buffer.isBuffer(source) ? { args: ['-i', 'pipe:0'], input: source } : { args: ['-i', source] }
  const size = `${cropOf(crop)}scale=w='if(gt(iw,ih),-2,${SIDE})':h='if(gt(iw,ih),${SIDE},-2)':flags=area`
  const got = spawnSync(findFfmpeg(), ['-hide_banner', '-loglevel', 'error', ...input.args, '-frames:v', '1', '-vf', size, '-f', 'image2pipe', '-c:v', 'ppm', 'pipe:1'], { input: input.input, maxBuffer: 1 << 28 })
  if (got.status !== 0) throw new Error(`ffmpeg cannot read ${Buffer.isBuffer(source) ? 'the still' : source}: ${got.stderr}`)
  const head = /^P6\s+(\d+)\s+(\d+)\s+\d+\s/.exec(got.stdout.subarray(0, 40).toString('latin1'))
  const [width, height] = [Number(head[1]), Number(head[2])]
  const bytes = got.stdout.subarray(head[0].length)
  const linear = Float32Array.from({ length: 256 }, (_, i) => i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4)
  const count = width * height
  const [L, A, B] = [new Float32Array(count), new Float32Array(count), new Float32Array(count)]
  for (let i = 0; i < count; i++) {
    const [r, g, b] = [linear[bytes[3 * i]], linear[bytes[3 * i + 1]], linear[bytes[3 * i + 2]]]
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
    L[i] = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
    A[i] = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
    B[i] = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  }
  return { width, height, L, A, B }
}

// ---- What is told of it ----

const QUANTILES = [0.05, 0.25, 0.5, 0.75, 0.9, 0.97, 0.995]
function quantiles (values, at) {
  const sorted = Float32Array.from(values).sort()
  return at.map(q => sorted.length ? sorted[Math.min(Math.floor(q * sorted.length), sorted.length - 1)] : 0)
}

// The hues of one half of the light: a map of Oklab's two colours, each pixel by its light, smoothed over the step
// two hues are told apart by. The map's sum is 1
const HUES = 41
const HUE_STEP = 0.016
function hues ({ L, A, B }, from, to) {
  const map = new Float32Array(HUES * HUES)
  let sum = 0
  for (let i = 0; i < L.length; i++) {
    if (L[i] < from || L[i] >= to) continue
    const x = Math.min(Math.max(Math.round(A[i] / HUE_STEP + (HUES - 1) / 2), 0), HUES - 1)
    const y = Math.min(Math.max(Math.round(B[i] / HUE_STEP + (HUES - 1) / 2), 0), HUES - 1)
    map[y * HUES + x] += L[i]
    sum += L[i]
  }
  return { share: sum, map: blurred(map.map(v => v / Math.max(sum, 1e-9)), HUES, HUES, 2) }
}

// A picture smoothed by `times` passes of the 1 2 1 kernel each way
function blurred (values, width, height, times = 1) {
  let from = Float32Array.from(values)
  for (let pass = 0; pass < times; pass++) {
    const across = new Float32Array(from.length)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        across[i] = 0.25 * from[x > 0 ? i - 1 : i] + 0.5 * from[i] + 0.25 * from[x < width - 1 ? i + 1 : i]
      }
    }
    const down = new Float32Array(from.length)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x
        down[i] = 0.25 * across[y > 0 ? i - width : i] + 0.5 * across[i] + 0.25 * across[y < height - 1 ? i + width : i]
      }
    }
    from = down
  }
  return from
}

const RING = 5
const AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]].map(([x, y]) => [Math.round(x * RING), Math.round(y * RING)])
// The points of light: brighter than everything near them, and falling away on every side, which a thread does not along
// itself. Gives how far each stands out, and the picture with them taken out down to what lies round them
function points ({ width, height, L }) {
  const found = []
  const left = Float32Array.from(L)
  for (let y = RING; y < height - RING; y++) {
    for (let x = RING; x < width - RING; x++) {
      const i = y * width + x
      if (L[i] < BLACK) continue
      let most = true
      for (let dy = -2; dy <= 2 && most; dy++) for (let dx = -2; dx <= 2; dx++) if (L[i + dy * width + dx] > L[i] || (L[i + dy * width + dx] === L[i] && dy * width + dx < 0)) { most = false; break }
      if (!most) continue
      let round = 0
      for (const [dx, dy] of AROUND) round = Math.max(round, L[i + dy * width + dx])
      const out = L[i] - round
      if (out < 0.08) continue
      found.push(out)
      for (let dy = -RING; dy <= RING; dy++) for (let dx = -RING; dx <= RING; dx++) if (dx * dx + dy * dy < RING * RING) left[i + dy * width + dx] = Math.min(left[i + dy * width + dx], round)
    }
  }
  return { out: found, left }
}

const halved = (values, width, height) => {
  const [w, h] = [width >> 1, height >> 1]
  const out = new Float32Array(w * h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 2 * y * width + 2 * x
      out[y * w + x] = 0.25 * (values[i] + values[i + 1] + values[i + width] + values[i + width + 1])
    }
  }
  return [out, w, h]
}

// At one size of detail: how strong it is, how bunched (1 for noise all over, more for a few strong threads on nothing)
// and how far it runs along lines (0 every way alike, 1 all along one line), told where it stands
function band (values, width, height) {
  const smooth = blurred(values, width, height, 2)
  let square = 0
  let whole = 0
  const xx = new Float32Array(values.length)
  const yy = new Float32Array(values.length)
  const xy = new Float32Array(values.length)
  const fine = new Float32Array(values.length)
  for (let i = 0; i < values.length; i++) {
    fine[i] = values[i] - smooth[i]
    square += fine[i] * fine[i]
    whole += Math.abs(fine[i])
  }
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      const gx = fine[i + 1] - fine[i - 1]
      const gy = fine[i + width] - fine[i - width]
      xx[i] = gx * gx
      yy[i] = gy * gy
      xy[i] = gx * gy
    }
  }
  const [sx, sy, sc] = [xx, yy, xy].map(one => blurred(one, width, height, 4))
  let along = 0
  let all = 0
  for (let i = 0; i < values.length; i++) {
    all += sx[i] + sy[i]
    along += Math.hypot(sx[i] - sy[i], 2 * sc[i])
  }
  return {
    strong: Math.sqrt(square / values.length),
    bunched: square / values.length / Math.max((whole / values.length) ** 2, 1e-12),
    lines: along / Math.max(all, 1e-12)
  }
}

function told (picture) {
  const { out, left } = points(picture)
  const bands = []
  let at = [left, picture.width, picture.height]
  for (let level = 0; level < LEVELS; level++) {
    bands.push(band(...at))
    at = halved(...at)
  }
  const middle = quantiles(picture.L.filter(l => l >= BLACK), [0.6])[0]
  return {
    light: quantiles(picture.L, QUANTILES),
    faint: hues(picture, BLACK, middle),
    bright: hues(picture, middle, 9),
    bands,
    points: out.length / (picture.width * picture.height) * 1e6,
    pointsOut: quantiles(out, [0.5, 0.9, 0.99])
  }
}

// ---- Two of them held together ----

const mean = values => values.reduce((sum, v) => sum + v, 0) / values.length
const apart = (one, other) => one.map.reduce((sum, v, i) => sum + Math.abs(v - other.map[i]), 0) / 2
const octaves = (one, other) => Math.abs(Math.log2(Math.max(one, 1e-5) / Math.max(other, 1e-5)))

function distance (a, b) {
  const parts = {
    // A quarter of the way from black to white is as far as two pictures of anything lie on the whole
    light: mean(a.light.map((v, i) => Math.abs(v - b.light[i]))) / 0.25,
    colour: (apart(a.faint, b.faint) + apart(a.bright, b.bright)) / 2,
    detail: mean(a.bands.map((one, i) => octaves(one.strong, b.bands[i].strong))) / 2,
    threads: mean(a.bands.map((one, i) => Math.abs(one.lines - b.bands[i].lines) / 0.3 + octaves(one.bunched, b.bands[i].bunched) / 2)) / 2,
    points: (Math.min(octaves(a.points + 20, b.points + 20) / 4, 1) + mean(a.pointsOut.map((v, i) => Math.abs(v - b.pointsOut[i]))) / 0.3) / 2
  }
  return { parts, whole: mean(Object.values(parts)) }
}

const HUE_NAMES = ['red', 'orange', 'gold', 'yellow', 'green', 'green', 'teal', 'cyan', 'blue', 'blue', 'violet', 'rose']
// The hues that hold most of the light, by name and share
function hueWords ({ map }) {
  const by = new Map()
  for (let y = 0; y < HUES; y++) {
    for (let x = 0; x < HUES; x++) {
      const [a, b] = [(x - (HUES - 1) / 2) * HUE_STEP, (y - (HUES - 1) / 2) * HUE_STEP]
      const deep = Math.hypot(a, b)
      const name = deep < 0.03 ? 'grey' : HUE_NAMES[Math.floor(((Math.atan2(b, a) * 180 / Math.PI - 14 + 720) % 360) / 30)]
      by.set(name, (by.get(name) ?? 0) + map[y * HUES + x])
    }
  }
  return [...by].filter(([, share]) => share > 0.03).sort((one, other) => other[1] - one[1]).map(([name, share]) => `${name} ${Math.round(share * 100)}`).join(', ')
}

function print (a, b, { parts, whole }) {
  const row = (name, mine, theirs) => console.log(`  ${name.padEnd(24)} ${mine}\n  ${''.padEnd(24)} ${theirs}   <- the photograph`)
  const list = (values, digits) => values.map(v => v.toFixed(digits).padStart(6)).join(' ')
  console.log(`distance ${whole.toFixed(3)}: ${Object.entries(parts).map(([name, v]) => `${name} ${v.toFixed(2)}`).join(', ')}`)
  row('light, dark to bright', list(a.light, 2), list(b.light, 2))
  row('hues of the faint half', hueWords(a.faint), hueWords(b.faint))
  row('hues of the bright half', hueWords(a.bright), hueWords(b.bright))
  row(`detail, ${LEVELS} sizes, x1000`, list(a.bands.map(one => one.strong * 1000), 1), list(b.bands.map(one => one.strong * 1000), 1))
  row('along lines, 0 to 1', list(a.bands.map(one => one.lines), 2), list(b.bands.map(one => one.lines), 2))
  row('bunched, 1.6 is noise', list(a.bands.map(one => one.bunched), 1), list(b.bands.map(one => one.bunched), 1))
  row('points a megapixel', `${a.points.toFixed(0)}, standing out ${list(a.pointsOut, 2)}`, `${b.points.toFixed(0)}, standing out ${list(b.pointsOut, 2)}`)
}

function pair (picture, photo, out, crop, photoCrop) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
  const same = 'scale=-2:1080:flags=lanczos'
  const made = spawnSync(findFfmpeg(), ['-hide_banner', '-loglevel', 'error', '-y', '-i', picture, '-i', photo, '-filter_complex', `[0]${cropOf(crop)}${same},setsar=1[a];[1]${cropOf(photoCrop)}${same},setsar=1[b];[a][b]hstack`, '-frames:v', '1', '-q:v', '2', out], { encoding: 'utf8' })
  if (made.status !== 0) throw new Error(`ffmpeg cannot lay the pair: ${made.stderr}`)
}

// ---- The budget ----

const hashOf = file => crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex')
const nameOf = file => path.basename(file, path.extname(file)).replace(/[^\w.-]/g, '-')
// A pass is a file of its own, named by its moment, so those made on a pod lie beside those made here once they come back
const folderOf = photo => path.join(ROOT, PASSED, `${nameOf(photo)}-${hashOf(photo).slice(0, 8)}`)
const kept = folder => {
  let names = []
  try { names = fs.readdirSync(folder).filter(name => name.endsWith('.json') && !name.includes('.film.')).sort() } catch { return [] }
  return names.map(name => ({ id: name.slice(0, -5), ...JSON.parse(fs.readFileSync(path.join(folder, name), 'utf8')) }))
}

function standing (folder) {
  const all = kept(folder)
  const passes = all.filter(one => one.whole !== undefined)
  const best = passes.reduce((least, one, at) => !least || one.whole < least.whole ? { ...one, at: at + 1 } : least, null)
  // `more` counts anew from its moment, the best before it still the one to come nearer than
  const from = all.findLastIndex(one => one.more)
  const allowed = from < 0 ? PASSES : all[from].more
  const since = all.slice(from + 1).filter(one => one.whole !== undefined).length
  let near = Infinity
  let dry = 0
  for (const one of all) {
    if (one.more) { dry = 0; continue }
    if (one.whole < near - NEARER) { near = one.whole; dry = 0 } else { near = Math.min(near, one.whole); dry++ }
  }
  return { passes, best, allowed, since, dry, over: since >= allowed || dry >= DRY }
}

const bestSaid = (folder, { best }) => {
  const own = fs.readdirSync(folder).filter(name => name.startsWith(best.id))
  const film = own.find(name => name.includes('.film.'))
  const picture = own.find(name => name !== film && !name.endsWith('.json'))
  return `${best.whole.toFixed(3)} at pass ${best.at}: ${path.relative(ROOT, path.join(folder, picture)).replaceAll(path.sep, '/')}, its film ${film} beside it, its code \`git diff ${best.code} -- src\``
}
// On a pod the passes made before are not known: they are told of here, once what it kept has come back
const ELSEWHERE = Boolean(process.env.SPACE_HERE)
function tellBudget (folder) {
  if (ELSEWHERE) return
  const now = standing(folder)
  if (now.over) console.log(`OVER, ${now.since >= now.allowed ? `all ${now.allowed} passes made` : `${now.dry} passes in a row brought it nearer by less than ${NEARER}`}. The best is ${bestSaid(folder, now)}. Put it back, prove it by \`check\` and report it with its distance and what the eye still finds (the header of photo_match.mjs)`)
  else console.log(`pass ${now.since} of ${now.allowed}${now.dry > 0 ? `, ${now.dry} in a row no nearer, ${DRY} end it` : ''}; the best is ${bestSaid(folder, now)}`)
}
// Ends the process where the photograph's passes are over
function refuseOver (photo) {
  const folder = folderOf(photo)
  if (!standing(folder).over) return
  tellBudget(folder)
  process.exit(OVER)
}

const git = (args, env = {}) => spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...env } }).stdout.trim()
// The working tree, new files and all, as a commit no branch holds: nothing of the checkout or its index moves
function codeNow () {
  const index = path.join(os.tmpdir(), `photo-index-${process.pid}`)
  const env = { GIT_INDEX_FILE: index }
  try {
    fs.copyFileSync(path.resolve(ROOT, git(['rev-parse', '--git-path', 'index'])), index)
    git(['add', '-A'], env)
    return git(['commit-tree', git(['write-tree'], env), '-p', 'HEAD', '-m', 'a pass of photo_match.mjs']).slice(0, 12)
  } finally {
    fs.rmSync(index, { force: true })
  }
}
function keepPass (photo, picture, { parts, whole }, { film, tries } = {}) {
  const folder = folderOf(photo)
  fs.mkdirSync(folder, { recursive: true })
  const id = `${String(Date.now()).padStart(15, '0')}-${crypto.randomBytes(3).toString('hex')}`
  fs.copyFileSync(picture, path.join(folder, `${id}${path.extname(picture)}`))
  if (typeof film === 'string') fs.copyFileSync(film, path.join(folder, `${id}.film${path.extname(film)}`))
  else fs.writeFileSync(path.join(folder, `${id}.film.json`), JSON.stringify(film, null, 1))
  fs.writeFileSync(path.join(folder, `${id}.json`), JSON.stringify({ whole, parts, drawn: hashOf(picture), of: picture, code: codeNow(), tries }))
  return folder
}

// ---- The search ----

// A knob's own range where the line gives none, off its slider
function rangeOf (told_) {
  const [key, from, to] = told_.split(':')
  const said = spawnSync(process.execPath, [SPACE, 'describe', key], { cwd: ROOT, encoding: 'utf8' }).stdout
  if (!new RegExp(`^  ${key}  `, 'm').test(said)) throw new Error(`no setting ${key}: ${said.trim().split('\n')[0]}`)
  if (to !== undefined) return { key, from: Number(from), to: Number(to) }
  const line = new RegExp(`^  ${key}  (-?[\\d.]+)\\.\\.(-?[\\d.]+), default (-?[\\d.]+)`, 'm').exec(said)
  if (!line) throw new Error(`${key} is no slider; give it as ${key}:<from>:<to>`)
  return { key, from: Number(line[1]), to: Number(line[2]), start: Number(line[3]) }
}

async function fit (film, photo, { at, knobs, rounds = 12, each = 12, photoCrop, out = 'scratch/fit' }) {
  const base = JSON.parse(fs.readFileSync(film, 'utf8'))
  const goal = told(readPicture(photo, photoCrop))
  const space = knobs.split(',').map(rangeOf).map(({ key, from, to, start }) => {
    // A range of more than a decade above 0 is walked in its logarithm; one that starts at 0, in its square
    const [into, back] = from > 0 && to / from > 10 ? [Math.log, Math.exp] : from === 0 && to > 1 ? [Math.sqrt, v => v * v] : [v => v, v => v]
    const [lo, hi] = [into(from), into(to)]
    const now = base.settings?.[key] ?? start ?? back((lo + hi) / 2)
    return { key, value: t => Number(back(lo + (hi - lo) * t).toPrecision(4)), middle: Math.min(Math.max((into(now) - lo) / (hi - lo), 0), 1), spread: 0.25 }
  })
  fs.mkdirSync(out, { recursive: true })
  const tries = fs.createWriteStream(path.join(out, 'tries.jsonl'))
  const films = startFilms(ROOT)
  await films.open()
  let best = null
  const draw = async settings => {
    const { image } = await films.preview({ film: { ...base, settings: { ...base.settings, ...settings } }, at: [Number(at)], still: true })
    const bytes = Buffer.from(image, 'base64')
    const seen = told(readPicture(bytes))
    const { parts, whole } = distance(seen, goal)
    tries.write(JSON.stringify({ whole, parts, settings }) + '\n')
    if (!best || whole < best.whole) best = { whole, parts, settings, bytes, seen }
    return whole
  }
  const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random())
  try {
    for (let round = 0; round < Number(rounds); round++) {
      let release = await takeTurn('photo_match.mjs fit')
      let taken = Date.now()
      const drawn = []
      try {
        for (let i = 0; i < Number(each); i++) {
          if (Date.now() - taken > TURN_MS) {
            release()
            release = await takeTurn('photo_match.mjs fit')
            taken = Date.now()
          }
          // The first of a round stands where the search does, so the search never loses its place
          const point = space.map(one => Math.min(Math.max(one.middle + (i === 0 ? 0 : one.spread * normal()), 0), 1))
          drawn.push({ point, whole: await draw(Object.fromEntries(space.map((one, k) => [one.key, one.value(point[k])]))) })
        }
      } finally {
        release()
      }
      drawn.sort((a, b) => a.whole - b.whole)
      const kept = drawn.slice(0, Math.max(3, Math.round(drawn.length / 3)))
      space.forEach((one, k) => {
        const middle = mean(kept.map(({ point }) => point[k]))
        const wide = Math.sqrt(mean(kept.map(({ point }) => (point[k] - middle) ** 2)))
        one.middle = 0.8 * middle + 0.2 * one.middle
        one.spread = Math.max(0.5 * wide + 0.5 * one.spread, 0.01)
      })
      console.log(`round ${round + 1}: ${drawn[0].whole.toFixed(3)} (best so far ${best.whole.toFixed(3)}); ${space.map(one => `${one.key} ${one.value(one.middle)} ±${(one.spread * 100).toFixed(0)}%`).join(', ')}`)
    }
  } finally {
    await films.close()
    tries.end()
  }
  const still = path.join(out, 'best.jpg')
  fs.writeFileSync(still, best.bytes)
  fs.writeFileSync(path.join(out, 'best.json'), JSON.stringify({ distance: best.whole, parts: best.parts, settings: best.settings }, null, 1))
  pair(still, photo, path.join(out, 'pair.jpg'), undefined, photoCrop)
  print(best.seen, goal, best)
  console.log(JSON.stringify(best.settings))
  tellBudget(keepPass(photo, still, best, { film: { ...base, settings: { ...base.settings, ...best.settings } }, tries: Number(rounds) * Number(each) }))
}

// ---- The line ----

const words = process.argv.slice(2)
const named = {}
const plain = []
while (words.length > 0) {
  const word = words.shift()
  if (word.startsWith('--')) named[word.slice(2).replace(/-(\w)/g, (_, letter) => letter.toUpperCase())] = words.shift()
  else plain.push(word)
}
const [command, one, photo, out] = plain
if (command === 'score' && photo) {
  // One picture scored again is no new pass
  const again = kept(folderOf(photo)).some(pass => pass.drawn === hashOf(one))
  if (!again) refuseOver(photo)
  if (!again && !named.film) throw new Error('score wants --film <film>, the film the picture was drawn from: the best is put back by it')
  const [a, b] = [told(readPicture(one, named.crop)), told(readPicture(photo, named.photoCrop))]
  const apartBy = distance(a, b)
  print(a, b, apartBy)
  tellBudget(again ? folderOf(photo) : keepPass(photo, one, apartBy, named))
} else if (command === 'check' && photo) {
  const { best } = standing(folderOf(photo))
  if (!best) throw new Error(`no pass was made against ${photo}: score it first`)
  const { whole } = distance(told(readPicture(one, named.crop)), told(readPicture(photo, named.photoCrop)))
  const holds = whole < best.whole + NEARER
  console.log(holds ? `holds: it stands where the best did (${best.whole.toFixed(3)}, pass ${best.at})` : `fell: ${whole.toFixed(3)}, where the best stood at ${best.whole.toFixed(3)} (pass ${best.at})`)
  process.exitCode = holds ? 0 : 1
} else if (command === 'passes') {
  const all = path.join(ROOT, PASSED)
  for (const name of fs.existsSync(all) ? fs.readdirSync(all) : []) {
    console.log(`${name}: ${standing(path.join(all, name)).passes.map(pass => pass.whole.toFixed(3)).join(' ')}`)
    tellBudget(path.join(all, name))
  }
} else if (command === 'more' && Number(photo) > 0 && out) {
  const folder = folderOf(one)
  fs.mkdirSync(folder, { recursive: true })
  fs.writeFileSync(path.join(folder, `${String(Date.now()).padStart(15, '0')}-more.json`), JSON.stringify({ more: Number(photo), why: out }))
  console.log(`${photo} passes more against ${one}: ${out}`)
} else if (command === 'pair' && out) pair(one, photo, out, named.crop, named.photoCrop)
else if (command === 'fit' && photo && named.at && named.knobs) {
  refuseOver(photo)
  // A word that is no setting is told here, before a pod is asked for
  if (!ELSEWHERE) named.knobs.split(',').forEach(rangeOf)
  if (!ELSEWHERE) process.on('exit', () => { if (standing(folderOf(photo)).best) tellBudget(folderOf(photo)) })
  podFirst(import.meta.url, { back: named.out ? [named.out] : [] })
  await fit(one, photo, named)
} else {
  console.error('node scripts/photo_match.mjs score | check | passes | pair | fit | more (its header says how)')
  process.exitCode = 2
}
