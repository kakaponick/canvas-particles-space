#!/usr/bin/env node
// A film told on a page, without drawing it: for whoever is to choose a second of it, describe it, borrow from it or
// change it.
//
//   node scripts/film_card.mjs <film>            the card (--words: with every caption and every line said)
//   node scripts/film_card.mjs sheet <film>      its frames into scratch/cards/<film>_1.jpg and on, one wherever a value,
//                                                a shape or a shot of the film turns and one every few seconds between:
//                                                what the seen part is written from
//   node scripts/film_card.mjs sheet <film> --seen     a frame just after each second seen.md names, and the lines each
//                                                frame is to show: what the seen part is proved by
//   node scripts/film_card.mjs stamp <film> <scene> ...    films/<film>/seen.md holds for these scenes as they stand
//                                                now; with no scene named, for all of a file not stamped yet
//   node scripts/film_card.mjs check             every film's seen.md reads; part of pnpm lint
//
// The length, the frame, the language, the scenes and the words are read off the film each time, so they are never
// old. What is in the frame is written once, in films/<film>/seen.md, by one who saw the frames:
//
//   best: 5 @ 1.2                        the film's most telling second: a scene's number @ a second of that scene
//
//   ## Holds by                          two to four devices the film stands on, each with its second and what is
//   - 1 @ 11: ...                        seen to do it, so that another film could do the same
//
//   ## 1 asleep (3f2a9c01)               every scene in order, its print in brackets (stamp writes it)
//   - 0: ...                             what begins at this second of the scene and holds to the next line
//   - 7.2: ..., gone by {9}              a second inside the words is {9}, or {2 @ 9} in another scene: the card turns
//                                        it into the film's, as it does the one before the colon
//
// A line is in English and says what happens. A colour is named by its plain word, where it tells one thing from another
// ("the red arrow") or its change is the event ("the disc flares from gold to white"). Words on the screen are quoted as
// they stand there, in the film's language, and only where the picture is not understood without them. Which knobs make
// it is craft/start.md's to say.
//
// A scene whose clip, or a picture or file of places it draws from, changed since says so in the card. The engine's own
// changes leave no mark there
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
// A sheet's frame stands this long after a turn of the picture; two are this far apart at least, farther in a long film,
// which has about FILM_FRAMES of them at most, and this far at most. And the frames of one sheet
const TURNED = 0.3
const SHEET_LEAST = 1.5
const FILM_FRAMES = 150
const SHEET_MOST = 6
const SHEET_FRAMES = 15
// How long after a second of seen.md its frame is drawn: what the line tells has begun, and a scene that comes out of
// black or over the one before stands clear
const BEGUN = 1.2
// The most of a scene's words the card shows
const WORDS = 160

const textOf = file => fs.readFileSync(path.join(root, file), 'utf8').replaceAll('\r\n', '\n')
const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
const near = value => String(+value.toFixed(1))

/** The film as its planner takes it, a clip's file in the place of its path; each scene's file, and what its print is of */
function sourceOf (name) {
  const meta = readMeta(path.join(filmsDir, name))
  const file = `films/${name}/${meta.film}`
  const text = textOf(file)
  const film = file.endsWith('.json') ? JSON.parse(text) : text
  if (!Array.isArray(film.clips)) return { meta, file, film, clips: [film], files: [file] }
  const clips = film.clips.map(clip => {
    if (typeof clip.film !== 'string' || !/\.(js|json)$/.test(clip.film)) return clip
    const own = textOf(clip.film)
    return { ...clip, film: clip.film.endsWith('.json') ? JSON.parse(own) : own }
  })
  return {
    meta, file, film: { ...film, clips },
    // A scene's name and the way it arrives change nothing of what is in it
    clips: clips.map(({ name: _, transition: __, ...clip }) => clip),
    files: film.clips.map(clip => typeof clip.film === 'string' && /\.(js|json)$/.test(clip.film) ? clip.film : file)
  }
}

const hashes = new Map()
function hashOf (file) {
  if (!hashes.has(file)) {
    const at = path.join(root, file)
    const bytes = fs.existsSync(at) ? fs.readFileSync(at) : null
    // A text's line ends are the checkout's
    const same = bytes && !bytes.includes(0) ? bytes.toString('latin1').replaceAll('\r\n', '\n') : bytes
    hashes.set(file, same === null ? 'missing' : crypto.createHash('sha256').update(same).digest('hex'))
  }
  return hashes.get(file)
}

/** Each scene's print: of its clip as the reel plays it, and of the pictures and places it draws from */
const printsOf = ({ clips }, scenes) => clips.map((clip, index) =>
  crypto.createHash('sha256').update(JSON.stringify([clip, scenes[index].files.map(file => [file, hashOf(file)])])).digest('hex').slice(0, 8))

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

// A second inside a line's words, {9} or {2 @ 9}; and one written bare, which no change of an earlier scene would move
const INSIDE = /\{(?:(\d+) @ )?(\d+(?:\.\d+)?)\}/g
const BARE = /\b(?:at|by|from|about|until|till|after) \d+(?:\.\d+)? s\b/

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
  for (const { scene, at, text } of [...seen.holds, ...seen.scenes.flatMap(one => one.rows)]) {
    if (BARE.test(text)) found.push(`${scene} @ ${at}: a second inside the words is written {${BARE.exec(text)[0].match(/[\d.]+/)[0]}}, the scene's own`)
    for (const [, other, second] of text.matchAll(INSIDE)) {
      const its = scenes[Number(other ?? scene) - 1]
      if (!its || Number(second) > its.end - its.start) found.push(`${scene} @ ${at}: {${other ? `${other} @ ` : ''}${second}} is past its scene`)
    }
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

// A caption's marks taken off: a counted number is an ellipsis
const plain = text => text.replace(/#\{[^}]*\}/g, '…').replace(/([\^_])\{([^}]*)\}/g, '$1$2').replace(/\*\{([^}]*)\}/g, '$1')
const cut = text => text.length > WORDS ? `${text.slice(0, WORDS).trimEnd()}…` : text

function card (name, source, told, everyWord) {
  const { meta, file, files } = source
  const prints = printsOf(source, told.scenes)
  const { scenes } = told
  const read = seenOf(name)
  const seen = read?.seen
  const at = ({ scene, at: second }) => (scenes[scene - 1]?.start ?? 0) + second
  const timed = ({ scene, text }) => text.replace(INSIDE, (_, other, second) => `${near(at({ scene: Number(other ?? scene), at: Number(second) }))} s`)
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
  if (language && !everyWord) lines.push(`  below a scene's words are cut, and its captions left out where lines are said; every word: node scripts/film_card.mjs ${name} --words`)
  if (seen?.best) lines.push(`Best second: ${near(at(seen.best))} (scene ${seen.best.scene})`)
  lines.push(`Its still in the library: public/films/${name}.jpg${meta.still === undefined ? '' : `, second ${meta.still}`}`)
  const start = textOf(START).split('\n')
  const line = start.findIndex(one => one.startsWith('- ') && one.includes(`${meta.film}\``)) + 1
  if (line > 0) lines.push(`Its knobs and laws: ${START}:${line}`)
  if (!read) lines.push(`What is in the frame is not written yet: node scripts/film_card.mjs sheet ${name}, then films/${name}/${SEEN} (this file's head says how)`)
  if (seen?.holds.length > 0) lines.push('', 'Holds by', ...seen.holds.map(one => `  ${near(at(one))} s  ${timed(one)}`))
  lines.push('', `Scenes, in the film's seconds. A line begins at its second and holds to the next: for a still take ${BEGUN} s after it, since a scene may come out of black or over the one before`)
  scenes.forEach((scene, index) => {
    const its = seen?.scenes.find(one => one.number === index + 1)
    const old = its && its.print !== prints[index] ? '  [changed since it was described: look again]' : ''
    lines.push(`${index + 1}. ${near(scene.start)}-${near(scene.end)} s${scene.name ? `  ${scene.name}` : ''}${files[index] === file ? '' : `  ${files[index]}`}${old}`)
    for (const row of its?.rows ?? []) lines.push(`   ${near(at(row))} s  ${timed(row)}`)
    if (everyWord) {
      const words = [...scene.says.map(one => ({ ...one, kind: 'says' })), ...scene.captions.map(one => ({ ...one, kind: 'caption' }))]
      for (const { at: second, kind, text } of words.sort((a, b) => a.at - b.at)) lines.push(`   ${near(second)} s  ${kind} "${plain(text)}"`)
    } else {
      const words = (scene.says.length > 0 ? scene.says : scene.captions).map(one => plain(one.text)).join(' ')
      if (words) lines.push(`   ${scene.says.length > 0 ? 'says' : 'captions'}: ${cut(words)}`)
    }
  })
  return lines.join('\n')
}

/** The seconds the sheets show: just after each turn of the picture, and between two far apart */
function sheetSeconds (scenes) {
  const least = Math.max(SHEET_LEAST, scenes[scenes.length - 1].end / FILM_FRAMES)
  return scenes.flatMap(({ start, end, turns }) => {
    const shown = []
    for (const turn of [start + BEGUN - TURNED, ...turns]) {
      const at = Math.min(turn + TURNED, end - 0.1)
      if (shown.length === 0 || at - shown[shown.length - 1] >= least) shown.push(at)
    }
    return shown.flatMap((at, index) => {
      const next = shown[index + 1] ?? end
      const parts = Math.max(1, Math.ceil((next - at) / Math.max(SHEET_MOST, least)))
      return Array.from({ length: parts }, (_, part) => near(at + (next - at) * part / parts))
    })
  })
}

/** What seen.md is proved by: a frame just after each of its seconds, before the next line begins, and the lines it is to show */
function seenFrames ({ seen }, scenes) {
  const frames = new Map()
  const show = ({ scene, at, text }, next = Infinity) => {
    const { start, end } = scenes[scene - 1]
    const second = near(Math.min(start + at + BEGUN, start + next - 0.1, end - 0.1))
    frames.set(second, [...(frames.get(second) ?? []), `${scene} @ ${at}: ${text}`])
  }
  for (const { rows } of seen.scenes) rows.forEach((row, index) => show(row, rows[index + 1]?.at))
  for (const one of seen.holds) show(one)
  const best = near(scenes[seen.best.scene - 1].start + seen.best.at)
  frames.set(best, [...(frames.get(best) ?? []), 'the best second'])
  return [...frames].sort((a, b) => a[0] - b[0])
}

function draw (name, source, seconds) {
  const folder = path.join(root, 'scratch', 'cards')
  fs.mkdirSync(folder, { recursive: true })
  for (let from = 0, number = 1; from < seconds.length; from += SHEET_FRAMES, number++) {
    const out = path.join('scratch', 'cards', `${name}_${number}.jpg`)
    execFileSync(process.execPath, [SPACE, 'preview', source.file, out, seconds.slice(from, from + SHEET_FRAMES).join(',')], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] })
    console.log(out)
  }
}

function sheet (name, source, scenes, proof) {
  if (proof) {
    const read = seenOf(name)
    if (!read) throw new Error(`films/${name}/${SEEN} is not written yet: node scripts/film_card.mjs sheet ${name}`)
    const wrong = misfits(read, scenes)
    if (wrong.length > 0) throw new Error(wrong.join('\n'))
    const frames = seenFrames(read, scenes)
    for (const [second, lines] of frames) for (const line of lines) console.log(`${second} s  ${line}`)
    return draw(name, source, frames.map(([second]) => second))
  }
  scenes.forEach(({ start, end, name: called, shots }, index) => {
    console.log(`scene ${index + 1}, from ${near(start)} to ${near(end)} s: ${called}`)
    for (const shot of shots) console.log(`  ${index + 1} @ ${near(shot.at - start)}  shot "${shot.text}"`)
  })
  draw(name, source, sheetSeconds(scenes))
}

function stamp (name, prints, scenes) {
  const file = seenFile(name)
  const text = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n')
  const strange = scenes.filter(word => !/^\d+$/.test(word) || !prints[Number(word) - 1])
  if (strange.length > 0) throw new Error(`No scene ${strange.join(', ')}: the film has ${prints.length}`)
  if (scenes.length === 0 && /^## \d+.*\([0-9a-f]{8}\)$/m.test(text)) throw new Error(`Name the scenes you looked at: node scripts/film_card.mjs stamp ${name} 3 7`)
  let stamped = 0
  fs.writeFileSync(file, text.split('\n').map(line => {
    const head = /^(## (\d+)(?: .*?)??)(?: \([0-9a-f]{8}\))?$/.exec(line)
    if (!head || (scenes.length > 0 && !scenes.includes(head[2]))) return line
    stamped++
    return `${head[1]} (${prints[Number(head[2]) - 1]})`
  }).join('\n'))
  console.log(`films/${name}/${SEEN}: ${stamped} of ${prints.length} scenes stamped as they stand`)
}

async function main () {
  const words = process.argv.slice(2)
  const everyWord = words.includes('--words')
  const [first, second, ...rest] = words.filter(word => !word.startsWith('--'))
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
        const prints = printsOf(source, scenes)
        const changed = read.seen.scenes.filter(scene => scene.print !== prints[scene.number - 1]).map(scene => scene.number)
        if (changed.length > 0) old.push(`${name} ${changed.join(', ')}`)
      }
      for (const problem of problems) console.log(problem)
      console.log(`film cards: ${filmNames().length} films, ${problems.length === 0 ? 'each described' : `${problems.length} to mend`}${old.length > 0 ? `; scenes changed since, to look at again before the commit (films/README.md, "The card"): ${old.join('; ')}` : ''}`)
      if (problems.length > 0) process.exitCode = 1
      return
    }
    const source = sourceOf(named)
    const told = await reader.ask('tellScenes', source.film)
    if (command === 'sheet') return sheet(named, source, told.scenes, words.includes('--seen'))
    if (command === 'stamp') return stamp(named, printsOf(source, told.scenes), rest)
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
