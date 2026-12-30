#!/usr/bin/env node
// A film told on a page, without drawing it: for whoever is to choose a second of it, describe it, borrow from it or
// change it.
//
//   node scripts/film_card.mjs <film>            the card (--words: with every caption and every line said)
//   node scripts/film_card.mjs sheet <film>      its frames, some to a scene, into scratch/cards/<film>_1.jpg and on:
//                                                what the seen part is written from; with --seen a frame just after
//                                                each second seen.md names inside a scene, to prove it by
//   node scripts/film_card.mjs stamp <film>      films/<film>/seen.md holds for the scenes as they stand now
//   node scripts/film_card.mjs check             every film's seen.md reads; part of pnpm lint
//
// The length, the frame, the language, the scenes and the words are read off the film each time, so they are never
// old. What is in the frame is written once, in films/<film>/seen.md, by one who saw the frames:
//
//   best: 5 @ 1.2                        the film's most telling second: a scene's number @ a second of that scene
//
//   ## Holds by                          two to four devices the film stands on, each with its second and what is
//   - 1 @ 11: ...                        seen to do it, in no word that would fit another film
//
//   ## 1 asleep (3f2a9c01)               every scene in order, its files' print in brackets (stamp writes it)
//   - 0: ...                             what is in the frame from this second of the scene on, and what happens
//
// A scene whose files changed since says so in the card. The engine's own changes leave no mark there, so a line tells
// what happens ("the hole covers the Sun, which closes into a ring"), never a shade or a brightness. Which knobs make
// it is craft/start.md's to say
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createReader } from '../mcp/film_reader.mjs'
import { filmNames, filmsDir, readMeta, root } from './films.mjs'

const START = '.claude/skills/space-scene/references/craft/start.md'
const SPACE = path.join(root, '.claude/skills/space-scene/scripts/space.mjs')
const SEEN = 'seen.md'
// A frame each this many seconds of a scene, farther apart in a long film, which has about this many of them; and the
// frames of one sheet
const SHEET_EVERY = 6
const FILM_FRAMES = 45
const SHEET_FRAMES = 15
// The most of a scene's words the card shows
const WORDS = 160

const textOf = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n')
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
// How long after a second of seen.md its frame is drawn: what the line tells has begun
const BEGUN = 0.8
const near = value => String(+value.toFixed(1))

/** The film as its planner takes it, a clip's file in the place of its path, and each scene's print */
function sourceOf (name) {
  const meta = readMeta(path.join(filmsDir, name))
  const file = `films/${name}/${meta.film}`
  const text = textOf(file)
  const print = value => crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 8)
  const film = file.endsWith('.json') ? JSON.parse(text) : text
  if (!Array.isArray(film.clips)) return { meta, file, film, prints: [print(film)] }
  const clips = film.clips.map(clip => {
    if (typeof clip.film !== 'string' || !/\.(js|json)$/.test(clip.film)) return clip
    const own = textOf(clip.film)
    return { ...clip, film: clip.film.endsWith('.json') ? JSON.parse(own) : own }
  })
  // A scene's name and the way it arrives change nothing of what is in it
  return { meta, file, film: { ...film, clips }, prints: clips.map(({ name: _, transition: __, ...clip }) => print(clip)) }
}

const MOMENT = /^(?:(\d+) @ )?(\d+(?:\.\d+)?)$/

/** seen.md read: { best, holds, scenes } with each moment as { scene, at, text }, and what does not read */
export function readSeen (text) {
  const seen = { best: null, holds: [], scenes: [] }
  const problems = []
  let into = null
  const moment = (words, number) => {
    const found = MOMENT.exec(words)
    if (!found || (found[1] === undefined && number === undefined)) return null
    return { scene: Number(found[1] ?? number), at: Number(found[2]) }
  }
  text.replaceAll('\r\n', '\n').split('\n').forEach((line, index) => {
    const scene = /^## (\d+)(?: .*?)??(?: \(([0-9a-f]{8})\))?$/.exec(line)
    const item = /^- ([\d.@ ]+): (.+)$/.exec(line)
    if (line.startsWith('best: ')) seen.best = moment(line.slice(6))
    else if (line === '## Holds by') into = { rows: seen.holds }
    else if (scene) {
      into = { number: Number(scene[1]), print: scene[2] ?? null, rows: [] }
      seen.scenes.push(into)
    } else if (item && into && moment(item[1], into.number)) into.rows.push({ ...moment(item[1], into.number), text: item[2] })
    else if (line.trim() !== '' && !line.startsWith('# ')) problems.push(`line ${index + 1} does not read: ${line.slice(0, 60)}`)
  })
  return { seen, problems }
}

const seenFile = name => path.join(filmsDir, name, SEEN)
const seenOf = name => fs.existsSync(seenFile(name)) ? readSeen(fs.readFileSync(seenFile(name), 'utf8')) : null

/** What of a seen.md does not stand against the film's scenes */
function misfits ({ seen, problems }, scenes) {
  const found = [...problems]
  if (!seen.best) found.push('no "best: <scene> @ <second>"')
  if (seen.holds.length < 2 || seen.holds.length > 4) found.push(`"## Holds by" has ${seen.holds.length} devices, it takes 2 to 4`)
  if (seen.scenes.map(scene => scene.number).join() !== scenes.map((_, index) => index + 1).join()) {
    found.push(`the film has ${scenes.length} ${scenes.length === 1 ? 'scene' : 'scenes'}, seen.md has "## ${seen.scenes.map(scene => scene.number).join(', ')}"`)
  }
  for (const scene of seen.scenes) if (scene.rows.length === 0) found.push(`scene ${scene.number} says nothing`)
  for (const { scene, at } of [seen.best, ...seen.holds, ...seen.scenes.flatMap(one => one.rows)].filter(Boolean)) {
    const its = scenes[scene - 1]
    if (its && at > its.end - its.start) found.push(`${scene} @ ${at}: scene ${scene} is ${near(its.end - its.start)} s long`)
  }
  return found
}

// Russian when a tenth of the letters are Cyrillic: names and formulas stay Latin in a Russian film
function languageOf (scenes) {
  const words = scenes.flatMap(scene => [...scene.says, ...scene.captions]).map(one => one.text.replace(/\{[^}]*\}/g, match => match.slice(1, -1))).join(' ')
  const cyrillic = (words.match(/[а-яё]/gi) ?? []).length
  const latin = (words.match(/[a-z]/gi) ?? []).length
  if (cyrillic + latin === 0) return null
  return cyrillic > 0.1 * (cyrillic + latin) ? 'Russian' : 'English'
}

const cut = text => text.length > WORDS ? `${text.slice(0, WORDS).trimEnd()}…` : text

function card (name, source, told, everyWord) {
  const { meta, file, prints } = source
  const { scenes } = told
  const read = seenOf(name)
  const seen = read?.seen
  const at = ({ scene, at: second }) => (scenes[scene - 1]?.start ?? 0) + second
  const said = scenes.reduce((sum, scene) => sum + scene.says.length, 0)
  const captions = scenes.reduce((sum, scene) => sum + scene.captions.length, 0)
  const language = languageOf(scenes)
  const shape = told.width === told.height ? 'square' : told.width > told.height ? 'wide' : 'vertical'
  const lines = [
    `${meta.title} (${file}, live at ?film=${name})`,
    meta.about,
    `${clock(told.duration)} (${near(told.duration)} s), ${told.width}x${told.height} ${shape}, ${told.fps} fps, ${scenes.length} ${scenes.length === 1 ? 'scene' : 'scenes'}`,
    language ? `Words in ${language}: ${captions} captions${said > 0 ? `, ${said} lines said, shown as subtitles` : ', nothing said'}` : 'No words'
  ]
  if (seen?.best) lines.push(`Best second: ${near(at(seen.best))} (scene ${seen.best.scene})`)
  const start = textOf(START).split('\n')
  const line = start.findIndex(one => one.startsWith('- ') && one.includes(`${meta.film}\``)) + 1
  if (line > 0) lines.push(`Its knobs and laws: ${START}:${line}`)
  if (!read) lines.push(`What is in the frame is not written yet: node scripts/film_card.mjs sheet ${name}, then films/${name}/${SEEN} (this file's head says how)`)
  if (seen?.holds.length > 0) lines.push('', 'Holds by', ...seen.holds.map(one => `  ${near(at(one))} s  ${one.text}`))
  lines.push('', 'Scenes, in the film\'s seconds')
  scenes.forEach((scene, index) => {
    const its = seen?.scenes.find(one => one.number === index + 1)
    const old = its && its.print !== prints[index] ? '  [changed since it was described: look again]' : ''
    lines.push(`${index + 1}. ${near(scene.start)}-${near(scene.end)} s${scene.name ? `  ${scene.name}` : ''}${old}`)
    for (const row of its?.rows ?? []) lines.push(`   ${near(at(row))} s  ${row.text}`)
    if (everyWord) {
      const words = [...scene.says.map(one => ({ ...one, kind: 'says' })), ...scene.captions.map(one => ({ ...one, kind: 'caption' }))]
      for (const { at: second, kind, text } of words.sort((a, b) => a.at - b.at)) lines.push(`   ${near(second)} s  ${kind} "${text}"`)
    } else {
      const words = (scene.says.length > 0 ? scene.says : scene.captions).map(one => one.text).join(' ')
      if (words) lines.push(`   ${scene.says.length > 0 ? 'says' : 'captions'}: ${cut(words)}`)
    }
  })
  return lines.join('\n')
}

/** The seconds the sheets show: the middle of each such stretch, one to a scene at least */
const sheetSeconds = scenes => scenes.flatMap(({ start, end }) => {
  const count = Math.max(1, Math.round((end - start) / Math.max(SHEET_EVERY, scenes[scenes.length - 1].end / FILM_FRAMES)))
  return Array.from({ length: count }, (_, index) => near(start + (end - start) * (index + 0.5) / count))
})

/** The seconds to prove seen.md by: its lines past a scene's start, whose place no cut gives, and the best one */
const seenSeconds = ({ seen }, scenes) => [...seen.scenes.flatMap(scene => scene.rows.slice(1).map(row => ({ ...row, at: row.at + BEGUN }))), seen.best]
  .map(({ scene, at }) => near(Math.min(scenes[scene - 1].start + at, scenes[scene - 1].end - 0.1)))
  .sort((a, b) => a - b)

function sheet (name, source, seconds) {
  const folder = path.join(root, 'scratch', 'cards')
  fs.mkdirSync(folder, { recursive: true })
  for (let from = 0, number = 1; from < seconds.length; from += SHEET_FRAMES, number++) {
    const out = path.join('scratch', 'cards', `${name}_${number}.jpg`)
    execFileSync(process.execPath, [SPACE, 'preview', source.file, out, seconds.slice(from, from + SHEET_FRAMES).join(',')], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
    console.log(out)
  }
}

function stamp (name, prints) {
  const file = seenFile(name)
  let number = 0
  const text = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n').split('\n').map(line => {
    const head = /^(## \d+(?: .*?)??)(?: \([0-9a-f]{8}\))?$/.exec(line)
    return head ? `${head[1]} (${prints[number++]})` : line
  }).join('\n')
  fs.writeFileSync(file, text)
  console.log(`films/${name}/${SEEN}: ${number} scenes as they stand`)
}

async function main () {
  const words = process.argv.slice(2)
  const everyWord = words.includes('--words')
  const [first, second] = words.filter(word => !word.startsWith('--'))
  const command = ['sheet', 'stamp', 'check'].includes(first) ? first : 'card'
  const named = (command === 'card' ? first : second)?.replaceAll('\\', '/').replace(/^films\//, '').replace(/\/+$/, '')
  if (command !== 'check' && !filmNames().includes(named)) {
    throw new Error(`${named ? `No film ${named}` : 'Which film?'}: ${filmNames().join(', ')}`)
  }
  const reader = createReader(root)
  try {
    if (command === 'check') {
      const problems = []
      const old = []
      for (const name of filmNames()) {
        const read = seenOf(name)
        if (!read) {
          problems.push(`films/${name}/${SEEN}: missing (node scripts/film_card.mjs sheet ${name}; the head of scripts/film_card.mjs says how it is written)`)
          continue
        }
        const source = sourceOf(name)
        const { scenes } = await reader.ask('tellScenes', source.film)
        for (const problem of misfits(read, scenes)) problems.push(`films/${name}/${SEEN}: ${problem}`)
        const changed = read.seen.scenes.filter((scene, index) => scene.print !== source.prints[index]).map(scene => scene.number)
        if (changed.length > 0) old.push(`${name} ${changed.join(', ')}`)
      }
      for (const problem of problems) console.log(problem)
      console.log(`film cards: ${filmNames().length} films, ${problems.length === 0 ? 'each described' : `${problems.length} to mend`}${old.length > 0 ? `; scenes changed since: ${old.join('; ')}` : ''}`)
      if (problems.length > 0) process.exitCode = 1
      return
    }
    const source = sourceOf(named)
    const told = await reader.ask('tellScenes', source.film)
    if (command === 'sheet') return sheet(named, source, words.includes('--seen') ? seenSeconds(seenOf(named), told.scenes) : sheetSeconds(told.scenes))
    if (command === 'stamp') return stamp(named, source.prints)
    console.log(card(named, source, told, everyWord))
  } finally {
    reader.close()
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await main()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
