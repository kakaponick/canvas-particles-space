// A film rendered on several pods at once and joined here: a reel is cut where one clip follows another by a cut, each
// part goes to the next free pod (pod.mjs) and comes back while it is encoded, and ffmpeg joins them without encoding
// the picture again. A dissolve or a black between two clips keeps them in one part, and a film with no cut is one part.
//
//   node scripts/pod_film.mjs <film or reel> <out.mp4> [--pods <pod>,<pod>,...] [--audio <file>] [--scale 2] [--quality medium]
//
// Run it from the root of the checkout whose page draws the film, the pods up (`pod.mjs up`). Every pod that is up takes
// part unless --pods names them. --scale 2 is the same picture at twice the pixels, 4K of a film made at 1080p: a film
// given a larger width and height instead draws its strokes and stars, told in pixels, that much finer. The sound stays
// here and is laid under the whole. ffmpeg is the film server's: SPACE_FFMPEG, ~/.space-film, or the PATH.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const SPACE = '.claude/skills/space-scene/scripts/space.mjs'
const AUDIO_BITRATE = '256k'

const words = process.argv.slice(2)
const named = {}
const plain = []
while (words.length > 0) {
  const word = words.shift()
  if (!word.startsWith('--')) { plain.push(word); continue }
  if (!['--pods', '--audio', '--scale', '--quality'].includes(word) || words.length === 0) throw new Error(`no ${word}, or no value after it: --pods, --audio, --scale, --quality`)
  named[word.slice(2)] = words.shift()
}
const [film, out] = plain
if (!film || !out?.endsWith('.mp4')) {
  console.error('node scripts/pod_film.mjs <film or reel> <out.mp4> [--pods <pod>,<pod>,...] [--audio <file>] [--scale 2] [--quality medium] (its header says how)')
  process.exit(2)
}

function findFfmpeg () {
  const exe = process.platform === 'win32' ? '.exe' : ''
  const found = process.env.SPACE_FFMPEG ?? [path.join(os.homedir(), '.space-film'), ...(process.env.PATH ?? '').split(path.delimiter)]
    .map(dir => path.join(dir, `ffmpeg${exe}`)).find(file => fs.existsSync(file))
  if (!found) throw new Error('No ffmpeg to join the parts: set SPACE_FFMPEG, or put it in ~/.space-film or on the PATH')
  return found
}
const ffmpeg = findFfmpeg()

function podsUp () {
  const dir = process.env.SPACE_POD_DIR ?? path.join(os.homedir(), '.canvas-particles-space', 'pods')
  try {
    return fs.readdirSync(dir).filter(name => {
      try { return Date.now() < JSON.parse(fs.readFileSync(path.join(dir, name, 'pod.json'), 'utf8')).until } catch { return false }
    })
  } catch {
    return []
  }
}
const pods = named.pods?.split(',') ?? podsUp()
if (pods.length === 0) {
  console.error('pod_film: no pod is up')
  process.exit(3)
}

// ---- The parts ----

const isJson = film.endsWith('.json')
const whole = isJson ? JSON.parse(fs.readFileSync(film, 'utf8')) : null
if (named.scale && !isJson) throw new Error('--scale is laid on a JSON film or reel; a script says its own')
if (named.scale) whole.scale = Number(named.scale)
const folder = `scratch/parts/${path.basename(out, '.mp4')}`
fs.rmSync(folder, { recursive: true, force: true })
fs.mkdirSync(folder, { recursive: true })
const parts = []
if (whole?.clips) {
  // A cut is a clip with no transition: the frames on its two sides know nothing of each other
  const { clips, ...rest } = whole
  let part = []
  const close = () => parts.push({ ...rest, clips: part })
  clips.forEach((clip, index) => {
    if (index > 0 && (clip.transition ?? 'cut') === 'cut') {
      close()
      part = []
    }
    part.push(clip)
  })
  close()
} else parts.push(whole)
const jobs = parts.map((part, index) => {
  const at = `${folder}/${index + 1}`
  if (part) fs.writeFileSync(`${at}.json`, JSON.stringify(part))
  const source = part ? `${at}.json` : film
  const checked = spawnSync(process.execPath, [SPACE, 'check', source], { encoding: 'utf8' })
  const length = /The film: ([\d.]+) s/.exec(checked.stdout)
  if (!length) throw new Error(`${source} does not check:\n${`${checked.stdout}${checked.stderr}`.trim().slice(0, 1500)}`)
  return { index, source, out: `${at}.mp4`, seconds: Number(length[1]) }
})
const total = jobs.reduce((sum, job) => sum + job.seconds, 0)
console.log(`${film}: ${total.toFixed(1)} s in ${jobs.length} part${jobs.length === 1 ? '' : 's'} (${jobs.map(job => job.seconds.toFixed(1)).join(', ')} s) on ${pods.join(', ')}`)

// ---- The render ----

// The longest first, each to the next pod that is free. A pod that failed a part takes no more of them, since it may be
// gone, and the part goes to another
const began = Date.now()
const since = from => ((Date.now() - from) / 1000).toFixed(0)
const waiting = [...jobs].sort((a, b) => b.seconds - a.seconds)
const good = new Set(pods)
const render = (pod, job) => new Promise(resolve => {
  const asked = Date.now()
  const child = spawn(process.execPath, [
    path.join(HERE, 'pod.mjs'), 'run', '--pod', pod, '--stream', '--', 'node', SPACE, 'render', job.source, job.out, named.quality ?? 'medium'
  ], { stdio: ['ignore', 'pipe', 'pipe'] })
  let said = ''
  for (const pipe of [child.stdout, child.stderr]) pipe.on('data', bytes => { said += bytes })
  child.once('close', code => {
    fs.writeFileSync(`${folder}/${job.index + 1}.log`, said)
    const ok = code === 0 && fs.existsSync(job.out)
    console.log(ok
      ? `part ${job.index + 1} on ${pod}: ${since(asked)} s, ${/renderSeconds: ([\d.]+)/.exec(said)?.[1] ?? '?'} of them the render, ${(fs.statSync(job.out).size / 1e6).toFixed(0)} MB, encoded by ${/encoder: ([^\n]*?), megabytes/.exec(said)?.[1] ?? '?'}`
      : `part ${job.index + 1} failed on ${pod} after ${since(asked)} s: ${said.trim().split('\n').slice(-2).join(' | ')}`)
    resolve(ok)
  })
})
async function work (pod) {
  while (waiting.length > 0) {
    const job = waiting.shift()
    if (await render(pod, job)) continue
    good.delete(pod)
    waiting.push(job)
    return
  }
}
while (waiting.length > 0 && good.size > 0) await Promise.all([...good].map(work))
if (waiting.length > 0) {
  console.error(`pod_film: ${waiting.map(job => `part ${job.index + 1}`).join(', ')} did not come; what the pods said is in ${folder}`)
  process.exit(1)
}

// ---- The join ----

fs.writeFileSync(`${folder}/parts.txt`, jobs.map(job => `file '${path.basename(job.out)}'`).join('\n'))
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
const joined = spawnSync(ffmpeg, [
  '-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${folder}/parts.txt`,
  ...(named.audio ? ['-i', named.audio] : []),
  '-map', '0:v', '-c:v', 'copy', ...(named.audio ? ['-map', '1:a', '-c:a', 'aac', '-b:a', AUDIO_BITRATE] : []),
  '-t', String(total), '-movflags', '+faststart', out
], { encoding: 'utf8' })
if (joined.status !== 0) throw new Error(`ffmpeg could not join the parts: ${joined.stderr.trim()}`)
for (const job of jobs) fs.rmSync(job.out)
console.log(`${out}: ${(fs.statSync(out).size / 1e6).toFixed(0)} MB, ${total.toFixed(1)} s of film in ${since(began)} s`)
