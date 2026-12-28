#!/usr/bin/env node
// Holds a film drawn in parts from a walk's copies to the same film drawn whole, on one card: the frames handed to the encoder, by
// their bytes, and the light of the decoded pictures at each seam.
//
//   node scripts/parts_check.mjs <film> [--parts 3] [--quality medium]
//
// The film is drawn whole (SPACE_KEEP=0), then walked, its parts drawn beside the walk, each by a browser of its own
// (scripts/film_cut.mjs), and joined as scripts/pod_film.mjs joins them. Told: the parts, the seconds of each render and of the
// walk, the frames that part, and at each seam the mean light of the frames beside it in both videos. A film whose own bytes do
// not repeat from run to run says nothing here: `--parts 1` draws it twice whole. It draws on a pod, by itself (pod_first.mjs).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawn, spawnSync } from 'node:child_process'
import { podFirst } from './pod_first.mjs'
import { SPACE, cutFilm, newCopies, partWords, walkWords, writtenFilm } from './film_cut.mjs'
import { findFfmpeg } from './ffmpeg.mjs'

const words = process.argv.slice(2)
const named = { parts: '3', quality: 'medium' }
for (let at = 0; at < words.length;) {
  const name = words[at].replace(/^--/, '')
  if (!words[at].startsWith('--')) { at++; continue }
  if (!(name in named) || words[at + 1] === undefined) throw new Error(`no ${words[at]}, or nothing after it: --parts, --quality`)
  named[name] = words.splice(at, 2)[1]
}
const [film] = words
if (!film) {
  console.error('node scripts/parts_check.mjs <film> [--parts 3] [--quality medium]')
  process.exit(2)
}
podFirst(import.meta.url)

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-parts-'))
const at = name => path.join(folder, name)
const lines = file => fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : []
const ffmpeg = findFfmpeg()
const children = new Set()
const run = (args, env = {}) => new Promise(resolve => {
  const began = Date.now()
  const child = spawn(process.execPath, args, { env: { ...process.env, POD_KEPT: at('kept'), SPACE_KEEP: '0', SPACE_STREAM: '0', SPACE_TURN_HELD: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  children.add(child)
  let said = ''
  for (const pipe of [child.stdout, child.stderr]) pipe.on('data', bytes => { said += bytes })
  child.once('close', code => resolve({ code, said, seconds: (Date.now() - began) / 1000 }))
})
const told = ({ said, seconds }) => `${seconds.toFixed(1)} s, ${/(renderSeconds|walkSeconds): ([\d.]+)/.exec(said)?.[2] ?? '?'} of them its own`
const good = (what, ran) => {
  if (ran.code !== 0) throw new Error(`${what}: ${ran.said.slice(-1500)}`)
  return ran
}
// The mean light of every decoded frame
function lightOf (file) {
  const { stdout } = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-i', file, '-vf', 'signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 1 << 28 })
  return [...stdout.matchAll(/YAVG=([\d.]+)/g)].map(match => Number(match[1]))
}

let ok = false
try {
  const source = at('film.json')
  const text = fs.readFileSync(film, 'utf8')
  const json = film.endsWith('.json') ? JSON.parse(text) : await writtenFilm(text)
  fs.writeFileSync(source, JSON.stringify(json))
  const cut = await cutFilm(json, Number(named.parts))
  console.log(`${film}: ${cut.frames} frames in ${cut.parts.length} parts: ${cut.parts.map(({ from, to, copy }) => `${from}-${to}${copy > 0 ? ` from a copy at ${copy}` : ''}`).join(', ')}${cut.light ? '; the copies hold the trails' : ''}`)
  const whole = good('the whole', await run([SPACE, 'render', source, at('whole.mp4'), named.quality], { SPACE_FRAMES_TOLD: at('whole.txt') }))
  console.log(`whole: ${told(whole)}`)
  const copies = newCopies()
  const walks = walkWords(source, cut, copies)
  const began = Date.now()
  const [walk, ...parts] = await Promise.all([
    // Without its copies the parts would wait for them
    walks ? run(walks).then(walk => { if (walk.code !== 0) for (const child of children) child.kill(); return walk }) : null,
    ...cut.parts.map((part, k) => run(partWords(source, at(`${k}.mp4`), named.quality, part, copies), { SPACE_FRAMES_TOLD: at(`${k}.txt`) }))
  ])
  if (walk) console.log(`the walk: ${told(good('the walk', walk))}; ${/Walked\. (.*)/.exec(walk.said)?.[1]}`)
  parts.forEach((part, k) => console.log(`part ${k + 1}: ${told(good(`part ${k + 1}`, part))}${/came after ([\d.]+) s/.test(part.said) ? `, ${/came after ([\d.]+) s/.exec(part.said)[1]} waiting for its copy` : ''}`))
  console.log(`all of them side by side: ${((Date.now() - began) / 1000).toFixed(1)} s`)
  const frames = lines(at('whole.txt'))
  const parted = []
  cut.parts.forEach(({ from, to }, k) => {
    const own = lines(at(`${k}.txt`))
    if (own.length !== to - from) throw new Error(`part ${k + 1} handed over ${own.length} frames of ${to - from}`)
    own.forEach((hash, index) => { if (hash !== frames[from + index]) parted.push(from + index) })
  })
  fs.writeFileSync(at('list.txt'), cut.parts.map((_, k) => `file '${k}.mp4'`).join('\n'))
  const joined = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', at('list.txt'), '-map', '0:v', '-c:v', 'copy', at('joined.mp4')], { encoding: 'utf8' })
  if (joined.status !== 0) throw new Error(joined.stderr)
  const [one, other] = [lightOf(at('whole.mp4')), lightOf(at('joined.mp4'))]
  for (const { from } of cut.parts.slice(1)) {
    const beside = list => list.slice(from - 2, from + 2).map(value => value.toFixed(3)).join(' ')
    console.log(`the seam at ${from}: mean light of the two frames before and after ${beside(other)}, in the whole's video ${beside(one)}`)
  }
  ok = parted.length === 0 && frames.length === cut.frames && other.length === cut.frames
  console.log(`frames whose bytes part: ${parted.length} of ${frames.length}${parted.length > 0 ? ` (${parted.slice(0, 12).join(', ')}...)` : ''}; the joined video holds ${other.length}; the most its light is off the whole's: ${Math.max(...one.map((value, index) => Math.abs(value - other[index]))).toFixed(3)} of 255`)
} catch (error) {
  console.error(String(error.stack ?? error).slice(-2500))
} finally {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`VERDICT ${film} in parts ${ok ? 'is the whole\'s frames' : 'does not hold'}`)
process.exit(ok ? 0 : 1)
