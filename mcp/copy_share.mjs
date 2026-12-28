// The copies a walk of a film leaves for the pods that draw its parts (src/lib/film_walk.ts), handed from one pod to another.
// - They lie under a name of the film's own (`copies`, letters and digits, made anew by scripts/pod_film.mjs for each film) in the
//   folder a pod serves on its port 8080 (POD_ROOT, scripts/pod_start.sh), so they pass between the pods and not over this machine's
//   line. A part asks its own pod's folder and then each pod that stood as its job began (POD_KIN); off a pod, one temporary folder.
// - A part may begin before the walk: it asks until its copy is there. A walk that failed is told by whoever sent both, who ends the
//   parts (scripts/pod_film.mjs); past WAIT_MS they give up by themselves.
// - A copy goes two hours after it came, as the next walk of its pod begins.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const HERE = process.env.POD_ROOT ? path.join(process.env.POD_ROOT, 'pub') : path.join(os.tmpdir(), 'space-film-copies')
const OLD_MS = 2 * 3600e3
const ASK_MS = 300
const ASK_LIMIT_MS = 60_000
const WAIT_MS = 3600e3
const fileOf = (copies, frame) => `copy-${copies}-${frame}`
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const named = copies => {
  if (!/^\w{8,64}$/.test(copies ?? '')) throw new Error('the copies of a walk go by a name of 8 to 64 letters and digits')
  return copies
}

/** Where a walk's copies go: what openStudio's `copies` hand each to */
export function giveCopies (copies) {
  named(copies)
  fs.mkdirSync(HERE, { recursive: true })
  for (const name of fs.readdirSync(HERE)) {
    const at = path.join(HERE, name)
    if (name.startsWith('copy-') && Date.now() - (fs.statSync(at, { throwIfNoEntry: false })?.mtimeMs ?? 0) > OLD_MS) fs.rmSync(at, { force: true })
  }
  return {
    incoming: () => path.join(HERE, `${fileOf(copies, 'new')}.part`),
    keep: (file, frame) => fs.renameSync(file, path.join(HERE, fileOf(copies, frame)))
  }
}

// One file of the walk's, from this pod or another, laid in `into`; false while nobody has it
async function fetched (name, into) {
  const own = path.join(HERE, name)
  if (fs.existsSync(own)) {
    fs.copyFileSync(own, into)
    return true
  }
  for (const kin of (process.env.POD_KIN ?? '').split(' ').filter(Boolean)) {
    try {
      const answer = await fetch(`https://${kin}-8080.proxy.runpod.net/${name}`, { signal: AbortSignal.timeout(ASK_LIMIT_MS) })
      if (!answer.ok) {
        await answer.body?.cancel()
        continue
      }
      await pipeline(Readable.fromWeb(answer.body), fs.createWriteStream(into))
      const size = Number(answer.headers.get('content-length'))
      if (!size || fs.statSync(into).size === size) return true
    } catch {
      // A pod that does not answer this moment is asked again
    }
  }
  return false
}

/** The copy of the walk `copies` that comes before `frame`, once it is there, in a file of this machine that is the caller's to remove. `say` hears that it waits */
export async function takeCopy (copies, frame, say) {
  named(copies)
  const into = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-film-copy-')), String(frame))
  const drop = () => fs.rmSync(path.dirname(into), { recursive: true, force: true })
  const began = Date.now()
  for (let asked = 0; Date.now() - began < WAIT_MS; asked++) {
    if (await fetched(fileOf(copies, frame), into)) {
      say(`The copy before frame ${frame} came after ${((Date.now() - began) / 1000).toFixed(1)} s.`)
      return { file: into, drop }
    }
    if (asked === 0) say(`Waiting for the walk to come to frame ${frame}.`)
    await sleep(ASK_MS)
  }
  drop()
  throw new Error(`No copy before frame ${frame} came in ${WAIT_MS / 60e3} minutes`)
}
