#!/usr/bin/env node
// A film checked with no browser: writes a script (or reads a film's JSON) and plans it in Node, through
// Vite's loader for the page's own TypeScript, so it answers as space.mjs check does, without the frames:
// every problem in one error, the values moved onto a slider, a track that leaps between two keys, and the
// film's length and parts. For a machine with no Chrome, or an operator who forbids the browser; a preview
// is still what shows the picture.
//
//   node .claude/skills/space-scene/scripts/plan.mjs <film> [--input <file.json>]
//
// A film is a .json file, a script (.js), or a film's folder (films/waltz), as space.mjs takes it.
// It stands in no queue for the machine's turn and reads a script in seconds: run it after every edit of a
// script (a helper named like one of the script's words, `mark` or `at`, stops it there), before the first
// call that takes the turn. A reel is planned clip by clip (it answers `Unknown key "clips"` to the reel), its
// length their lengths added, less each dissolve.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const words = process.argv.slice(2)
const inputAt = words.indexOf('--input')
const input = inputAt >= 0 ? JSON.parse(fs.readFileSync(words.splice(inputAt, 2)[1], 'utf8')) : {}
if (words.length !== 1) {
  console.error('node plan.mjs <film.json|film.js|films/<film>> [--input <file.json>]')
  process.exit(2)
}

// A film's folder names its file in meta.json
let file = path.resolve(words[0])
if (fs.statSync(file).isDirectory()) file = path.join(file, JSON.parse(fs.readFileSync(path.join(file, 'meta.json'), 'utf8')).film)
const source = fs.readFileSync(file, 'utf8')

// Vite as the repository has it, whatever folder this runs from
const viteHome = path.dirname(createRequire(path.join(root, 'package.json')).resolve('vite/package.json'))
const vite = await import(pathToFileURL(path.join(viteHome, 'dist/node/index.js')).href)
const server = await vite.createServer({
  root, configFile: false, logLevel: 'error', appType: 'custom',
  server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true }
})
let failed = false
try {
  const { writeFilm } = await server.ssrLoadModule('/src/lib/film_script.ts')
  const { planFilm } = await server.ssrLoadModule('/src/lib/film.ts')
  const film = file.endsWith('.js') ? writeFilm(source, input).film : JSON.parse(source)
  const plan = planFilm(film)
  const notes = plan.notes ?? []
  const inert = notes.filter(told => told.code === 'inert')
  const adjusted = notes.filter(told => told.code !== 'inert')
  const subtitles = plan.captions.filter(caption => caption.subtitle).length
  console.log(`${path.relative(root, file)}: ${plan.duration} s, ${plan.width}x${plan.height}, ${plan.fps} fps; ` +
    `${plan.tracks.length} tracks, ${plan.captions.length - subtitles} captions, ${plan.graphics.length} shapes` +
    (plan.speech.length > 0 ? `, ${plan.speech.length} lines of speech in ${subtitles} subtitles` : ''))
  if (inert.length > 0) console.log(`Inert: ${inert.map(told => told.message).join('; ')}`)
  if (adjusted.length > 0) console.log(`Adjusted: ${adjusted.map(told => told.message).join('; ')}`)
} catch (error) {
  failed = true
  console.error(error instanceof Error ? error.message : String(error))
} finally {
  await server.close()
}
process.exit(failed ? 1 : 0)
