// A film rendered on several pods at once and joined here: a reel is split at its cuts, each part goes to the next free
// pod (pod.mjs) and comes back as it encodes, ffmpeg joins them without re-encoding the picture. A dissolve or black
// between two clips keeps them in one part. A stretch without cuts, a film's or a reel's, is cut further where there are more
// places for parts than cuts give: one pod walks its matter to where each part begins, and each part goes on from the walk's copy
// there (docs/film_rules/parts.md).
//
//   node scripts/pod_film.mjs <film or reel> <out.mp4> [--pods <pod>,<pod>,...] [--at-once 4] [--audio <file>] [--scale 2] [--quality medium] [--told]
//
// Run from the root of the checkout whose page draws the film, the pods up (`pod.mjs up <pod> --encoder`).
// - Every pod that is up takes part unless --pods names them. A shared pod's part goes to whichever of those has a
//   place (pod_queue.mjs), taking turns at its card with other threads' work.
// - A pod draws --at-once parts side by side. A film that fills the card or its encoder alone gains nothing by it: the
//   default scene gives 257 frames a second at 1080p and 70 in 4K alone on an RTX A4000, four at once 257 and 62 in all, and a glow slows it by nothing.
//   One whose page waits for the card at every frame (words on an automatic plate, a globe under them) gains: 240 frames of the film
//   tenfold's globe at 1080p take 4.2 s, four such renders at once 7.2. The
//   times below are from before one alone could (it drew 92 and 44). The film it_wakes in 4K, 6 894 frames in four parts:
//   RTX PRO 6000 Blackwell, $2.69/h     177 s, its four parts side by side; 114 s were the render, the rest its way here
//   RTX 3090 and RTX A4000, $0.47/h     480 s, one part at a time on each (19 to 28 frames a second, and 7 to 11)
// - A card for models alone (H100, H200, A100) has no encoder and little that draws.
// - --scale 2 is the same picture at twice the pixels, 4K of a 1080p film. A larger width and height in the film
//   instead draws its strokes and stars, told in pixels, that much finer.
// - --quality max is 40 MB a second of a 4K film: a part of 25 s passes the gigabyte a pod sends back and stays there, and the
//   film is not joined. In 4K take high at most.
// - A part that was cut off goes on where this is run again and the part falls to the pod that began it (docs/film_rules/resume.md).
// - The parts of a stretch without cuts are drawn by one model of card: with two among the pods it says so and draws nothing. Each
//   draws the next one's first frame too, and where the two differ by a byte nothing is joined.
// - A minute of a film without cuts, m87 in 4K at 60 frames a second, on RTX A4000 pods at $0.17 to $0.25/h:
//   one pod     258 s in one part, 110 s in four side by side
//   three pods  126 s in three parts, one on each; 65 s in twelve, four on each
// - --told leaves the hash of every frame handed to an encoder in <out>.frames.txt, for two renders to be held together.
// - Sound stays here, laid under the whole.
// - ffmpeg is the film server's: SPACE_FFMPEG, ~/.space-film or the PATH.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { findFfmpeg } from './ffmpeg.mjs'
import { SPACE, cutFilm, newCopies, partWords, walkWords, writtenFilm } from './film_cut.mjs'
import { isShared } from './pod_queue.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const AUDIO_BITRATE = '256k'

const words = process.argv.slice(2)
const named = {}
const plain = []
while (words.length > 0) {
  const word = words.shift()
  if (!word.startsWith('--')) { plain.push(word); continue }
  if (word === '--told') { named.told = true; continue }
  if (!['--pods', '--at-once', '--audio', '--scale', '--quality'].includes(word) || words.length === 0) throw new Error(`no ${word}, or no value after it: --pods, --at-once, --audio, --scale, --quality, --told`)
  named[word.slice(2)] = words.shift()
}
const [film, out] = plain
if (!film || !out?.endsWith('.mp4')) {
  console.error('node scripts/pod_film.mjs <film or reel> <out.mp4> [--pods <pod>,<pod>,...] [--at-once 4] [--audio <file>] [--scale 2] [--quality medium] [--told] (its header says how)')
  process.exit(2)
}

const ffmpeg = findFfmpeg()
if (!ffmpeg) throw new Error('No ffmpeg to join the parts: set SPACE_FFMPEG, or put it in ~/.space-film or on the PATH')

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

const whole = film.endsWith('.json') ? JSON.parse(fs.readFileSync(film, 'utf8')) : film.endsWith('.js') ? await writtenFilm(fs.readFileSync(film, 'utf8')) : null
if (!whole) throw new Error(`${film} is no .json and no .js film`)
if (named.scale) whole.scale = Number(named.scale)
const folder = `scratch/parts/${path.basename(out, '.mp4')}`
fs.rmSync(folder, { recursive: true, force: true })
fs.mkdirSync(folder, { recursive: true })
const stretches = []
if (whole.clips) {
  // Frames on the two sides of a cut know nothing of each other
  const { clips, ...rest } = whole
  let part = []
  const close = () => stretches.push({ ...rest, clips: part })
  clips.forEach((clip, index) => {
    if (index > 0 && (clip.transition ?? 'cut') === 'cut') {
      close()
      part = []
    }
    part.push(clip)
  })
  close()
} else stretches.push(whole)
const lengths = stretches.map((stretch, index) => {
  const source = `${folder}/${index + 1}.json`
  fs.writeFileSync(source, JSON.stringify(stretch))
  const checked = spawnSync(process.execPath, [SPACE, 'check', source], { encoding: 'utf8' })
  const length = /The film: ([\d.]+) s/.exec(checked.stdout)
  if (!length) throw new Error(`${source} does not check:\n${`${checked.stdout}${checked.stderr}`.trim().slice(0, 1500)}`)
  return { source, seconds: Number(length[1]) }
})
const total = lengths.reduce((sum, { seconds }) => sum + seconds, 0)
const atOnce = Number(named['at-once'] ?? 4)

// A stretch is cut where its share of the film is more than one of the places there are for parts. Cut finer, for the faster pod to
// take more, it ended no sooner: a part costs 12 to 14 s besides its drawing (125 s for 126, six parts for three on three pods)
const places = pods.length * atOnce
const counts = lengths.map(({ seconds }) => Math.max(1, Math.round(places * seconds / total)))
const jobs = []
const walks = []
for (const [index, { source, seconds }] of lengths.entries()) {
  if (counts[index] === 1) {
    jobs.push({ source, seconds })
    continue
  }
  const cut = await cutFilm(stretches[index], counts[index])
  if (cut.parts.length === 1) {
    jobs.push({ source, seconds })
    continue
  }
  const copies = newCopies()
  const walk = walkWords(source, cut, copies)
  if (walk) walks.push({ words: walk, source, before: jobs.length + cut.parts.length - 1 })
  cut.parts.forEach((part, at) => jobs.push({ source, seconds: (part.to - part.from) / cut.fps, part, copies, goesOn: at > 0 }))
}
jobs.forEach((job, index) => Object.assign(job, { index, out: `${folder}/part-${index + 1}.mp4` }))
console.log(`${film}: ${total.toFixed(1)} s in ${jobs.length} part${jobs.length === 1 ? '' : 's'} (${jobs.map(job => job.seconds.toFixed(1)).join(', ')} s) on ${pods.join(', ')}`)

// Longest first, each to the next free pod. A pod that failed a part may be gone: it takes no more, and the part goes
// to another
const began = Date.now()
const since = from => ((Date.now() - from) / 1000).toFixed(0)
const waiting = [...jobs].sort((a, b) => b.seconds - a.seconds)
const good = new Set(pods)
const running = new Set()
const pod = (...args) => new Promise(resolve => {
  const child = spawn(process.execPath, [path.join(HERE, 'pod.mjs'), ...args], { stdio: ['ignore', 'pipe', 'pipe'] })
  let said = ''
  for (const pipe of [child.stdout, child.stderr]) pipe.on('data', bytes => { said += bytes })
  child.once('close', code => resolve({ code, said }))
})
// The cards the parts of a stretch without cuts are drawn by: one model rounds a sine one way
const cardOf = said => /^(.+), (\d[\d.]+)\s*$/m.exec(said)
if (walks.length > 0) {
  const cards = await Promise.all(pods.map(async name => [name, cardOf((await pod('run', '--pod', name, '--bare', '--', 'nvidia-smi', '--query-gpu=name,driver_version', '--format=csv,noheader')).said)]))
  const mute = cards.filter(([, card]) => !card).map(([name]) => name)
  if (mute.length > 0) {
    console.error(`pod_film: ${mute.join(' and ')} did not say which card it has`)
    process.exit(3)
  }
  console.log(cards.map(([name, [, card, driver]]) => `${name}: ${card}, driver ${driver}`).join('; '))
  const models = Map.groupBy(cards, ([, [, card]]) => card)
  if (models.size > 1) {
    console.error(`pod_film: a stretch without cuts is drawn by one model of card, since another rounds its numbers otherwise and the seam shows it, and here are ${[...models].map(([card, of]) => `${card} (${of.map(([name]) => name).join(',')})`).join(' and ')}. Name pods of one by --pods.`)
    process.exit(2)
  }
}

// One send at a time to a pod: each is a commit of the whole tree, and the first brings the pod all the others need.
// The shared pods are one line, whose wait holds up no other pod's
const sends = new Map()
// Sends `words` to pod `name` and hears it to its end
async function ask (name, words, env = []) {
  // Detached, a part has a folder of its own there; on a pod of this film's own SPACE_TURN_HELD lets it draw beside the
  // others with no turn between them
  const line = isShared(name) ? 'shared' : name
  const said = [...(isShared(name) ? [] : ['SPACE_TURN_HELD=1']), ...env]
  const sent = (sends.get(line) ?? Promise.resolve()).then(() => pod('run', '--pod', name, '--detach', '--', ...(said.length > 0 ? ['env', ...said] : []), 'node', ...words))
  sends.set(line, sent)
  const { code: refused, said: order } = await sent
  const id = /^(\S+) runs on /m.exec(order)?.[1]
  if (refused !== 0 || !id) return { code: refused || 1, said: order }
  running.add(id)
  const ended = await pod('follow', id)
  running.delete(id)
  return ended
}
async function render (name, job) {
  const asked = Date.now()
  const { part, copies } = job
  const quality = named.quality ?? 'medium'
  // Sent a second time it steps every frame before its own itself: the pod that walked may be the one that is gone
  const { again } = job
  job.again = true
  const words = part ? partWords(job.source, job.out, quality, again ? { ...part, copy: 0 } : part, copies) : [SPACE, 'render', job.source, job.out, quality]
  const { code, said } = await ask(name, words, named.told ? [`SPACE_FRAMES_TOLD=${job.out}.txt`] : [])
  job.first = /firstFrame: (\w+)/.exec(said)?.[1]
  job.next = /nextFrame: (\w+)/.exec(said)?.[1]
  fs.writeFileSync(`${folder}/${job.index + 1}.log`, said)
  const ok = code === 0 && fs.existsSync(job.out)
  console.log(ok
    ? `part ${job.index + 1} on ${name}: ${since(asked)} s, ${/renderSeconds: ([\d.]+)/.exec(said)?.[1] ?? '?'} of them the render${/came after ([\d.]+) s/.test(said) ? `, ${/came after ([\d.]+) s/.exec(said)[1]} waiting for its copy` : ''}, ${(fs.statSync(job.out).size / 1e6).toFixed(0)} MB, encoded by ${/encoder: ([^\n]*?), megabytes/.exec(said)?.[1] ?? '?'}`
    : `part ${job.index + 1} failed on ${name} after ${since(asked)} s: ${said.trim().split('\n').slice(-2).join(' | ')}`)
  return ok
}
async function work (name) {
  while (waiting.length > 0 && good.has(name)) {
    const job = waiting.shift()
    if (await render(name, job)) continue
    good.delete(name)
    waiting.push(job)
    return
  }
}
// The walks go first, beside the parts, each on the pod whose part waits for it the longest, the last of its stretch, and where
// it fails there on each other pod in turn. Where none walks, the parts that wait for the copies end too
let failed = null
const walked = walks.map(async ({ words, source, before }) => {
  const from = waiting.indexOf(jobs[before]) % pods.length
  for (const name of [...pods.slice(from), ...pods.slice(0, from)]) {
    const asked = Date.now()
    const { code, said } = await ask(name, words)
    fs.writeFileSync(`${source}.walk.log`, said)
    if (code === 0) return console.log(`${source} walked on ${name}: ${since(asked)} s, ${/walkSeconds: ([\d.]+)/.exec(said)?.[1] ?? '?'} of them the walk to frame ${/frames: (\d+)/.exec(said)?.[1] ?? '?'}`)
    console.log(`the walk of ${source} failed on ${name}: ${said.trim().split('\n').slice(-2).join(' | ')}`)
  }
  failed = `no pod walked ${source}, whose parts wait for its copies`
  waiting.length = 0
  if (running.size > 0) await pod('stop', ...running)
})
// Every pod's first part before any pod's second
while (waiting.length > 0 && good.size > 0) await Promise.all(Array.from({ length: atOnce }, () => [...good]).flat().map(work))
await Promise.all(walked)
if (failed) {
  console.error(`pod_film: ${failed}`)
  process.exit(1)
}
if (waiting.length > 0) {
  console.error(`pod_film: ${waiting.map(job => `part ${job.index + 1}`).join(', ')} did not come; what the pods said is in ${folder}`)
  process.exit(1)
}

// Two parts that meet have drawn one frame both, each on its own card
const apart = jobs.filter(job => job.goesOn && (!job.first || job.first !== jobs[job.index - 1].next))
if (apart.length > 0) {
  console.error(`pod_film: nothing is joined, since the cards draw one frame otherwise: ${apart.map(({ index, part }) => `parts ${index} and ${index + 1} at frame ${part.from}`).join(', ')}. Draw it on one pod (--pods), or on pods of one driver; the parts are in ${folder}`)
  process.exit(1)
}
if (named.told) fs.writeFileSync(`${out}.frames.txt`, jobs.map(job => fs.readFileSync(`${job.out}.txt`, 'utf8')).join(''))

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
