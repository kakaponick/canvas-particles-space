#!/usr/bin/env node
// Holds a render that was killed and sent again to one never stopped: the frames handed to the encoder, by their bytes.
//
//   node scripts/resume_check.mjs <film> [--at 0.5] [--every 2] [--quality medium]
//
// It draws the film whole (SPACE_KEEP=0), then again with a copy every --every seconds of drawing, and kills that render with
// everything it started once a copy has been taken past --at of the film; the same command sent again goes on from the copy
// (mcp/render_keep.mjs). Told: the frame it went on from, the frames that part, what the video holds, and the seconds of each
// render with what its copies took. A film ends its check with 0 where no frame parts and the video has every frame.
// It draws on a pod, by itself (pod_first.mjs), where an encoder outside the browser writes the video.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { podFirst } from './pod_first.mjs'
import { localPrograms } from '../mcp/studio.mjs'

const words = process.argv.slice(2)
const named = { at: '0.5', every: '2', quality: 'medium' }
for (let at = 0; at < words.length;) {
  const name = words[at].replace(/^--/, '')
  if (!words[at].startsWith('--')) { at++; continue }
  if (!(name in named) || words[at + 1] === undefined) throw new Error(`no ${words[at]}, or nothing after it: --at, --every, --quality`)
  named[name] = words.splice(at, 2)[1]
}
const [film] = words
if (!film) {
  console.error('node scripts/resume_check.mjs <film> [--at 0.5] [--every 2] [--quality medium]')
  process.exit(2)
}
podFirst(import.meta.url)

const SPACE = fileURLToPath(new URL('../.claude/skills/space-scene/scripts/space.mjs', import.meta.url))
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-resume-'))
const kept = path.join(folder, 'renders')
const lines = file => fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean) : []

function render (out, told, env) {
  const child = spawn(process.execPath, [SPACE, 'render', film, out, named.quality], {
    env: { ...process.env, POD_KEPT: folder, SPACE_FRAMES_TOLD: told, SPACE_KEEP_EVERY: named.every, SPACE_STREAM: '0', ...env },
    detached: true, stdio: ['ignore', 'pipe', 'pipe']
  })
  let said = ''
  for (const pipe of [child.stdout, child.stderr]) pipe.on('data', bytes => { said += bytes })
  return { child, ended: new Promise(resolve => child.once('close', code => resolve({ code, said }))) }
}
const told = said => (/Wrote[^\n]*\n([^\n]*)/.exec(said)?.[1] ?? said.trim().slice(-800))
const newest = () => {
  if (!fs.existsSync(kept)) return 0
  return Math.max(0, ...fs.readdirSync(kept).flatMap(one => fs.readdirSync(path.join(kept, one))).map(name => Number(/^copy-(\d+)$/.exec(name)?.[1] ?? 0)))
}

let ok = false
let repeats = true
try {
  const whole = path.join(folder, 'whole.txt')
  const first = await render(path.join(folder, 'whole.mp4'), whole, { SPACE_KEEP: '0' }).ended
  if (first.code !== 0) throw new Error(first.said)
  const frames = lines(whole)
  console.log(`never stopped: ${told(first.said)}`)

  const out = path.join(folder, 'out.mp4')
  const before = path.join(folder, 'before.txt')
  const stopped = render(out, before, {})
  let over = null
  void stopped.ended.then(end => { over = end })
  while (!over && newest() < Number(named.at) * frames.length) await new Promise(resolve => setTimeout(resolve, 20))
  if (over) throw new Error(`the render ended before a copy past ${named.at} of its ${frames.length} frames: ask for one sooner (--every), or a longer film. It said: ${told(over.said)}\n${over.said.slice(-600)}`)
  process.kill(-stopped.child.pid, 'SIGKILL')
  await stopped.ended
  console.log(`killed: ${lines(before).length} frames handed to the encoder, the newest copy at frame ${newest()}`)

  const after = path.join(folder, 'after.txt')
  const second = await render(out, after, {}).ended
  if (second.code !== 0) throw new Error(second.said)
  console.log(`sent again: ${told(second.said)}\n${[...new Set(second.said.split('\n').filter(line => /^(A render|The copy|The encoder)/.test(line)))].join('\n')}`)
  const from = frames.length - lines(after).length
  const unlike = lines(before).flatMap((hash, at) => hash === frames[at] ? [] : [at])
  repeats = unlike.length === 0
  const parted = [...unlike, ...lines(after).flatMap((hash, at) => hash === frames[from + at] ? [] : [from + at])]
  const counted = spawnSync(localPrograms().ffmpeg, ['-hide_banner', '-loglevel', 'error', '-i', out, '-map', '0:v', '-f', 'null', '-progress', 'pipe:1', '-'], { encoding: 'utf8' })
  const held = Number([...counted.stdout.matchAll(/^frame=\s*(\d+)/gm)].at(-1)?.[1] ?? 0)
  // The two are encoded apart, so their pictures are alike and not the same; one shifted by a frame at the join is not alike
  const alike = spawnSync(localPrograms().ffmpeg, ['-hide_banner', '-i', out, '-i', path.join(folder, 'whole.mp4'), '-lavfi', '[0:v][1:v]psnr=stats_file=-', '-f', 'null', '-'], { encoding: 'utf8' })
  const likeness = [...alike.stdout.matchAll(/psnr_y:(\S+)/g)].map(match => match[1] === 'inf' ? 100 : Number(match[1]))
  const least = list => list.length > 0 ? Math.min(...list).toFixed(1) : 'none'
  console.log(`the decoded pictures against the render never stopped, the least: ${least(likeness.slice(0, from))} dB before the join, ${least(likeness.slice(from))} after it`)
  const left = fs.existsSync(kept) ? fs.readdirSync(kept).length : 0
  ok = from > 0 && parted.length === 0 && held === frames.length && counted.stderr === '' && left === 0
  console.log(`it went on from frame ${from} of ${frames.length}; frames whose bytes part from the render never stopped: ${parted.length}${parted.length > 0 ? ` (${parted.slice(0, 8).join(', ')}...)` : ''}`)
  if (unlike.length > 0) console.log(`${unlike.length} of them were drawn before it was killed, from frame ${unlike[0]} on: the film itself does not repeat its bytes from run to run, and this check says nothing of the copy`)
  console.log(`the video holds ${held} frames${counted.stderr ? `, and says ${counted.stderr.trim().slice(0, 300)}` : ''}; folders left behind: ${left}`)
} catch (error) {
  console.error(String(error.message ?? error).slice(-2500))
} finally {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(`VERDICT a render killed and sent again ${ok ? 'gives the frames of one never stopped' : repeats ? 'does not hold' : 'is not told: the film does not repeat its bytes'}: ${film}`)
process.exit(ok ? 0 : 1)
