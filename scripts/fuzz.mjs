#!/usr/bin/env node
// Scenes nobody thought of, held to what is true of every scene. A law of pnpm test is read at the places its writer
// chose; this draws settings at random over their sliders' whole ranges, their ends as likely as the rest, several at
// once with their gates open, and asks of each scene only what no setting may break:
//
//   plans       a film of values its sliders take is read without an error
//   draws       it is drawn: no error of the page, no context lost, no call WebGL refused
//   numbers     no particle holds a place or a speed that is no number
//   count       the kinds of the field's particles add up to its particles
//   repeats     the same film drawn again has the same field and the same picture, to the bit
//
//   node scripts/fuzz.mjs [--from 0] [--minutes 1]       the scenes of the seeds from this one on that take the same
//                                                        variant of the field's step, until the minutes are up
//   node scripts/fuzz.mjs variants                       the first 1 000 seeds by the variant they take, drawn nowhere
//   node scripts/fuzz.mjs show <seed>                    the film of one seed, drawn nowhere
//   node scripts/fuzz.mjs check [<file> ...]             the kept cases again (scripts/fuzz_cases/)
//
// Needs the page built (pnpm build), Node 22+ and Chrome, Chromium or Edge; it goes to a shared pod (pod_first.mjs)
// and takes its turn at the card there. A broken case
// is made small (settings are left out while it still breaks) and kept in scripts/fuzz_cases/ by its seed: the change
// that mends it lands the file too, and `check` holds it from then on. One seed is one film for as long as the settings
// and their ranges stand, so a case is kept by its film and not by its seed.
//
// A scene draws in a second or two once its step is compiled, and a variant of the step this build has not run compiles
// for a minute or more (step_gates.ts): so a run stays in one variant, and --from a seed of another reads that one. The
// minutes and CASE_MS count drawing, not compiling.
//
// Reading it: a line a scene that does not hold, `BROKEN <what>`, or `slow`, one that was not drawn in CASE_MS (a field
// whose past takes minutes): it says nothing of the scene, and the browser is started anew. What it cannot see: a wrong
// picture that is wrong the same way twice; that is a law's.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { FILMLESS } from '../mcp/describe_text.mjs'
import { createReader } from '../mcp/film_reader.mjs'
import { startFilms } from './film_client.mjs'
import { podFirst } from './pod_first.mjs'
import { takeTurn } from './turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const KEPT = path.join(root, 'scripts', 'fuzz_cases')
const CASE_MS = 45_000
const COMPILE_MS = 10 * 60_000
const SEEDS = 1000
// A turn of the machine is given back after this long, for the others in the queue
const TURN_MS = 3 * 60_000
// Settings a case draws, before what opens their gates
const FEWEST = 2
const MOST = 7
// Sliders whose top is the machine's to bear and not the scene's to survive
const HELD = { numParticles: 24_000, flowACount: 3000, flowBCount: 3000, flowCCount: 3000 }
// What a film does not take, and the frame's size in metres, which a journey through the powers of ten moves
const LEFT_OUT = new Set([...FILMLESS, 'frameMetres'])

const args = process.argv.slice(2)
if (!['variants', 'show'].includes(args[0])) podFirst(import.meta.url, { back: ['scripts/fuzz_cases'] })
const flag = (name, otherwise) => {
  const at = args.indexOf(name)
  return at < 0 ? otherwise : args.splice(at, 2)[1]
}
const firstSeed = Number(flag('--from', 0))
const minutes = Number(flag('--minutes', 1))
const [command = 'run', ...given] = args

// A stream of chances from a seed (mulberry32)
function chanceOf (seed) {
  let state = Math.imul(seed + 1, 0x9e3779b1) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let word = Math.imul(state ^ (state >>> 15), state | 1)
    word = (word + Math.imul(word ^ (word >>> 7), word | 61)) ^ word
    return ((word ^ (word >>> 14)) >>> 0) / 0x100000000
  }
}

// The film of a seed, from the settings as describe gives them
function filmOf (seed, { sliders, toggles }, presets) {
  const chance = chanceOf(seed)
  const pick = list => list[Math.floor(chance() * list.length)]
  const known = new Map([...sliders, ...toggles].filter(({ key }) => !LEFT_OUT.has(key)).map(entry => [entry.key, entry]))
  const valueOf = ({ key, min, max, step }, open) => {
    if (min === undefined) return open || chance() < 0.5
    const top = Math.min(max, HELD[key] ?? max)
    const where = chance()
    // An end, or anywhere between; a gate is opened in the upper half, where it surely is open
    const value = open ? (Math.max(min, 0) + top) / 2 + chance() * (top - Math.max(min, 0)) / 2 : where < 0.2 ? min : where < 0.4 ? top : min + chance() * (top - min)
    return Number(Math.min(top, min + Math.round((value - min) / step) * step).toFixed(6))
  }
  const settings = {}
  const open = (gate, deep = 0) => {
    for (const entry of gate ?? []) {
      const word = pick(entry.split('|'))
      const key = word.replace(/^!/, '')
      const needed = known.get(key)
      if (!needed || key in settings) continue
      settings[key] = word.startsWith('!') ? (needed.min === undefined ? false : 0) : valueOf(needed, true)
      if (deep < 3) open(needed.gate, deep + 1)
    }
  }
  const count = FEWEST + Math.floor(chance() * (MOST - FEWEST + 1))
  for (let k = 0; k < count; k++) {
    const entry = pick([...known.values()])
    settings[entry.key] = valueOf(entry, false)
    open(entry.gate)
  }
  return {
    duration: 2, width: 640, height: 360, seed: seed + 1, warmup: pick([0, 0, 1, 3]),
    ...(chance() < 0.5 ? { preset: pick(presets).name } : {}), settings
  }
}

// What a film breaks, null when it holds. Its variants are the film twice over: two fields, two pictures
async function brokenBy (films, film, hear) {
  let drawn
  try {
    drawn = await films.preview({ film, at: [0.5, 1.9], variants: [{}, {}] }, hear)
  } catch (error) {
    return `draws: ${error.message.split('\n')[0]}`
  }
  const { tiles } = drawn
  for (const { refused, field } of tiles) {
    if (refused.length > 0) return `draws: ${refused[0]}`
    if (!field) continue
    if (field.unfinite > 0) return `numbers: ${field.unfinite} particles hold no number`
    const kinds = Object.values(field.kinds).reduce((sum, count) => sum + count, 0)
    if (kinds !== field.particles) return `count: the kinds add up to ${kinds} of ${field.particles} particles`
  }
  const half = tiles.length / 2
  for (let k = 0; k < half; k++) {
    const [one, other] = [tiles[k], tiles[k + half]]
    if (JSON.stringify(one.field) !== JSON.stringify(other.field)) return `repeats: the field at ${one.second} s differs from run to run`
    if (one.print !== other.print) return `repeats: the picture at ${one.second} s differs from run to run`
  }
  return null
}

// The film server under a clock: a case it does not answer in CASE_MS costs its browser, and the next starts another
let films = null
let turn = null
async function hold () {
  if (turn && Date.now() - turn.from > TURN_MS) release()
  if (!films) {
    const started = startFilms(root)
    films = started
    await started.open()
  }
  turn ??= { give: await takeTurn('fuzz.mjs'), from: Date.now() }
}
function release () {
  turn?.give()
  turn = null
}
// Milliseconds of drawing so far, the compiling left out
let spent = 0
async function tried (film) {
  await hold()
  let drawnFrom = null
  let timer
  const late = new Promise(resolve => {
    const asked = Date.now()
    timer = setInterval(() => {
      if (drawnFrom === null ? Date.now() - asked > COMPILE_MS : Date.now() - drawnFrom > CASE_MS) resolve('slow')
    }, 500)
  })
  const from = Date.now()
  const told = await Promise.race([brokenBy(films, film, words => {
    if (!words.startsWith('preparing')) drawnFrom ??= Date.now()
  }), late])
  clearInterval(timer)
  // A scene drawn between two words of its progress was never heard drawing, and took no longer than that
  spent += drawnFrom === null ? Math.min(Date.now() - from, 1000) : Date.now() - drawnFrom
  if (told === 'slow') {
    const stopped = films
    films = null
    await stopped.close()
  }
  return told
}

// The film with every setting left out that it breaks without, by the same rule
async function madeSmall (film, broke) {
  const rule = broke.split(':')[0]
  const same = async tryThis => (await tried(tryThis))?.split(':')[0] === rule
  let small = film
  if (small.preset) {
    const { preset: _preset, ...bare } = small
    if (await same(bare)) small = bare
  }
  for (const key of Object.keys(film.settings)) {
    const { [key]: _left, ...settings } = small.settings
    if (await same({ ...small, settings })) small = { ...small, settings }
  }
  return small
}

const reader = createReader(root)
let broken = 0
try {
  if (command === 'check') {
    const files = given.length > 0 ? given : fs.existsSync(KEPT) ? fs.readdirSync(KEPT).filter(file => file.endsWith('.json')).map(file => path.join(KEPT, file)) : []
    for (const file of files) {
      const told = await tried(JSON.parse(fs.readFileSync(file, 'utf8')).film)
      if (told) broken++
      console.log(`${path.basename(file)}: ${told === null ? 'ok' : told === 'slow' ? 'slow' : `BROKEN ${told}`}`)
    }
    console.log(files.length === 0 ? 'No case is kept.' : `${files.length} kept cases, ${broken} that do not hold.`)
  } else if (['run', 'show', 'variants'].includes(command)) {
    const [settings, presets] = await Promise.all([reader.ask('describeDefaults', { fields: ['key', 'min', 'max', 'step', 'gate'] }), reader.ask('listPresets')])
    const variantOf = film => reader.ask('stepVariantOf', film)
    if (command === 'show') console.log(JSON.stringify(filmOf(Number(given[0]), settings, presets), null, 2))
    else if (command === 'variants') {
      const seeds = new Map()
      for (let seed = 0; seed < SEEDS; seed++) {
        const variant = await variantOf(filmOf(seed, settings, presets))
        seeds.set(variant, [...(seeds.get(variant) ?? []), seed])
      }
      for (const [variant, own] of [...seeds].sort((a, b) => b[1].length - a[1].length)) console.log(`variant ${variant}: ${own.length} seeds, --from ${own[0]}`)
    } else {
      const variant = await variantOf(filmOf(firstSeed, settings, presets))
      const counts = { ok: 0, slow: 0 }
      let seed = firstSeed
      for (; seed < firstSeed + SEEDS && spent < minutes * 60_000; seed++) {
        const film = filmOf(seed, settings, presets)
        if (await variantOf(film) !== variant) continue
        const told = await tried(film)
        if (told === null || told === 'slow') {
          counts[told ?? 'ok']++
          if (told) console.log(`${seed}: slow: ${JSON.stringify(film)}`)
          continue
        }
        broken++
        console.log(`${seed}: BROKEN ${told}`)
        const small = await madeSmall(film, told)
        fs.mkdirSync(KEPT, { recursive: true })
        const file = path.join(KEPT, `${told.split(':')[0]}-${seed}.json`)
        fs.writeFileSync(file, JSON.stringify({ broke: told, film: small }, null, 2) + '\n')
        console.log(`  made small and kept in ${path.relative(root, file)}: ${JSON.stringify(small)}`)
      }
      console.log(`Step variant ${variant}, seeds ${firstSeed} to ${seed - 1}, ${(spent / 1000).toFixed(0)} s of drawing: ${counts.ok} scenes hold, ${broken} broken, ${counts.slow} slow. Go on with --from ${seed}`)
    }
  } else throw new Error('node scripts/fuzz.mjs [--from seed] [--minutes n] | variants | show <seed> | check [<file> ...]')
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  reader.close()
  release()
  await films?.close()
}
if (broken > 0) process.exitCode = 1
