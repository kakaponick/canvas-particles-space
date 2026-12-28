#!/usr/bin/env node
// What a stopped render leaves and who may go on from it (mcp/render_keep.mjs), held on a video ffmpeg makes, with no page
// and no card: node scripts/keep_cases.mjs, some 5 s, on a pod by itself. A render that goes on in earnest is resume_check.mjs's.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawnSync } from 'node:child_process'
import { podFirst } from './pod_first.mjs'
import { findFfmpeg } from './ffmpeg.mjs'

podFirst(import.meta.url, { page: false })

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-keep-cases-'))
process.env.POD_KEPT = folder
const { openKeep } = await import('../mcp/render_keep.mjs')
const ffmpeg = findFfmpeg()
const FPS = 60
const APART = 120
const run = (...args) => {
  const { status, stderr, stdout } = spawnSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { encoding: 'utf8', timeout: 30_000 })
  if (status !== 0) throw new Error(`ffmpeg ${args.join(' ')}: ${stderr || 'did not end'}`)
  return stdout
}
// Frames `from` to `to` of one moving picture, as the encoder outside the browser writes them
const encode = (out, from, to) => run('-f', 'lavfi', '-i', `testsrc2=s=320x180:r=${FPS}`, '-vf', `trim=start_frame=${from}:end_frame=${to},setpts=PTS-STARTPTS`, '-fps_mode', 'passthrough',
  '-c:v', 'libx264', '-preset', 'veryfast', '-qp', '0', '-g', String(APART), '-force_key_frames', `expr:not(mod(n,${APART}))`,
  '-pix_fmt', 'yuv420p', '-movflags', '+frag_keyframe+delay_moov+default_base_moof', '-f', 'mp4', out)
const hashes = file => run('-i', file, '-map', '0:v', '-fps_mode', 'passthrough', '-f', 'framemd5', '-').split('\n').filter(line => /^0/.test(line)).map(line => line.split(',').at(-1).trim())
const soundOf = file => /time=.*|^out_time_us=(\d+)/m.exec(run('-i', file, '-map', '0:a', '-f', 'null', '-progress', 'pipe:1', '-'))?.[1] / 1e6

const wrong = []
const is = (what, got, law) => {
  const holds = JSON.stringify(got) === JSON.stringify(law)
  console.log(`${holds ? 'ok ' : 'OUT'} ${what}: ${JSON.stringify(got)}${holds ? '' : `, to be ${JSON.stringify(law)}`}`)
  if (!holds) wrong.push(what)
}
const out = path.join(folder, 'film.mp4')
// Longer than the film, and shorter
const sound = path.join(folder, 'sound.wav')
const brief = path.join(folder, 'brief.wav')
const render = { film: 'a film', code: 'a page', card: 'a card', place: 'here/film.mp4', ffmpeg }
let said = []
const open = (over = {}) => {
  said = []
  return openKeep({ ...render, ...over, say: line => said.push(line) })
}
const copy = (keep, frame) => {
  fs.writeFileSync(keep.incoming(), `a copy at ${frame}`)
  keep.keep(keep.incoming(), frame)
}
// A render that encodes frames `from` to `to`, leaves its copies and stops
const stop = (over, to, copies) => {
  const keep = open(over)
  encode(keep.begin(`${out}.part`), keep.frame, to)
  for (const frame of copies) copy(keep, frame)
  keep.end(true)
  fs.rmSync(`${out}.part`, { force: true })
}
const foldersLeft = () => fs.readdirSync(path.join(folder, 'renders')).length

try {
  run('-f', 'lavfi', '-i', 'sine=d=14', sound)
  run('-f', 'lavfi', '-i', 'sine=d=3', brief)
  const whole = path.join(folder, 'whole.mp4')
  encode(whole, 0, 600)
  const frames = hashes(whole)

  stop({}, 400, [120, 240, 360])
  let keep = open()
  is('the newest copy whose frames are in the video', [keep.frame, fs.readFileSync(keep.copy, 'utf8')], [360, 'a copy at 360'])
  is('another of the same render while it works', open(), null)
  // Killed before its encoder had a whole fragment past the copy, and gone on with once more
  encode(keep.begin(`${out}.part`), 360, 500)
  copy(keep, 480)
  copy(keep, 600)
  keep.end(true)
  keep = open()
  is('a copy past what the video holds gives way to the one before it', [keep.frame, said.length], [480, 0])
  encode(keep.begin(`${out}.part`), 480, 600)
  keep.finish(out, 600, { file: brief, seconds: 10 })
  is('frames under a sound shorter than the film', hashes(out).length, 600)
  keep.finish(out, 600, { file: sound, seconds: 10 })
  keep.end(false)
  is('frames of the video three renders made that are not the whole one\'s', hashes(out).filter((hash, at) => hash !== frames[at]).length, 0)
  is('its frames', hashes(out).length, 600)
  is('seconds of its sound, to a tenth', Math.round(soundOf(out) * 10) / 10, 10)
  is('folders left by a render that ended', foldersLeft(), 0)

  // A part of a film from its frame 240 on, whose video begins there and whose copies go by the film's frames
  const part = { place: 'here/part.mp4', first: 240 }
  const begun = open(part)
  is('a part begins at its own first frame', [begun.frame, begun.copy], [240, null])
  encode(begun.begin(`${out}.part`), 240, 500)
  copy(begun, 360)
  copy(begun, 480)
  begun.end(true)
  fs.rmSync(`${out}.part`, { force: true })
  keep = open(part)
  is('and goes on from its newest copy', keep.frame, 480)
  encode(keep.begin(`${out}.part`), 480, 600)
  keep.finish(out, 360)
  keep.end(false)
  is('frames of a part stopped once that are not the whole one\'s', hashes(out).filter((hash, at) => hash !== frames[240 + at]).length, 0)
  is('its frames, the part\'s', hashes(out).length, 360)

  for (const key of ['film', 'code', 'card']) {
    stop({}, 300, [240])
    const next = open({ [key]: 'another' })
    is(`with another ${key} it begins again`, next.frame, 0)
    is(`and says why`, said, [`A render to this place stopped past its frame 240 and is not gone on with: the ${key} it was begun with has changed. This one begins at the first frame.`])
    is('the folder of the one before is gone', foldersLeft(), 1)
    next.end(true)
    is('and one that left no copy leaves no folder', foldersLeft(), 0)
  }
  stop({}, 300, [240])
  const elsewhere = open({ place: 'here/other.mp4' })
  is('a render to another place says nothing of it', [elsewhere.frame, said.length, foldersLeft()], [0, 0, 2])
  elsewhere.end(false)
} finally {
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
console.log(wrong.length > 0 ? `VERDICT a stopped render's leavings do not hold: ${wrong.join('; ')}` : 'VERDICT a stopped render is gone on with by its own film, page and card, and by no other')
process.exit(wrong.length > 0 ? 1 : 0)
