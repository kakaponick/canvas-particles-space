// What a render that stops leaves for the next one to go on from, on the machine that draws it: the video encoded so far
// and the last two copies of the scene (src/lib/render_copy.ts).
// - A folder of KEPT stands for one render: a film with its pictures, sound and quality, drawn by one page on one card (another
//   rounds its numbers otherwise) to one place.
//   The same render sent again goes on from its newest copy whose frames are all in the video; the last fragment may have
//   gone with the encoder, so the copy before it is kept too.
// - Another film, page or card to the same place finds the folder and does not take it: it says why, takes it away
//   and draws from the first frame.
// - The folder goes with the render's last frame, with a render that left no copy, and after OLD_MS untouched. One whose
//   render is still at work is nobody else's: a second of the same draws without copies.
// - The video in the render's own place is this folder's by a second name for one file, so it is written once, and stays here
//   when the pod clears the place.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawnSync } from 'node:child_process'

const KEPT = path.join(process.env.POD_KEPT ?? path.join(os.tmpdir(), 'space-film-kept'), 'renders')
const OLD_MS = 48 * 3600e3
// A render at work touches its folder this often, and is gone once it has not for ALIVE_MS
const TOUCH_MS = 5000
const ALIVE_MS = 30_000
const COPIES = 2
const AUDIO_BITRATE = '160k'

const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null } }
const hash = text => crypto.createHash('sha256').update(text).digest('hex').slice(0, 24)
const running = pid => { try { process.kill(pid, 0); return true } catch (error) { return error.code === 'EPERM' } }
const atWork = folder => {
  const stat = fs.statSync(path.join(folder, 'work'), { throwIfNoEntry: false })
  return Boolean(stat) && Date.now() - stat.mtimeMs < ALIVE_MS && running(Number(fs.readFileSync(path.join(folder, 'work'), 'utf8')))
}

/** The page's files by name and size, and its index, whose scripts are named by what they hold */
export function pageHash (dist) {
  const sum = crypto.createHash('sha256').update(fs.readFileSync(path.join(dist, 'index.html')))
  const files = fs.readdirSync(dist, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile())
    .map(entry => path.join(entry.parentPath, entry.name)).map(file => `${path.relative(dist, file)}:${fs.statSync(file).size}`)
  return sum.update(files.sort().join('\n')).digest('hex').slice(0, 24)
}

/**
 * The folder of the render of `film` by the page `code` on `card` to `place` (two hashes and two names), and what it is to go on
 * from: `frame` and `copy`, a file, or none. `first`: the film's frame its video begins at, a part's own. `say` hears why a render left there is not gone on with. Null where another
 * process draws the same.
 */
export function openKeep ({ film, code, card, place, ffmpeg, say, first = 0 }) {
  fs.mkdirSync(KEPT, { recursive: true })
  const folder = path.join(KEPT, hash(JSON.stringify([film, code, card, place])))
  for (const name of fs.readdirSync(KEPT)) {
    const other = path.join(KEPT, name)
    if (other === folder || atWork(other)) continue
    const about = readJson(path.join(other, 'about.json'))
    if (about?.place === place) {
      const changed = Object.entries({ film, code, card }).filter(([key, value]) => about[key] !== value).map(([key]) => key)
      const { frame } = copiesOf(other)[0] ?? {}
      if (frame) say(`A render to this place stopped past its frame ${frame} and is not gone on with: the ${changed.join(' and the ')} it was begun with ${changed.length > 1 ? 'have' : 'has'} changed. This one begins at the first frame.`)
    } else if (Date.now() - (fs.statSync(other, { throwIfNoEntry: false })?.mtimeMs ?? 0) < OLD_MS) continue
    fs.rmSync(other, { recursive: true, force: true })
  }
  if (atWork(folder)) return null
  fs.mkdirSync(folder, { recursive: true })
  const work = path.join(folder, 'work')
  const touch = () => { try { fs.writeFileSync(work, String(process.pid)) } catch { /* the folder went with the render */ } }
  touch()
  const timer = setInterval(touch, TOUCH_MS)
  timer.unref()

  // The video so far: `whole`, the frames of the renders before this one, `frames` of them, and `last`, what the last encoded
  const aboutFile = path.join(folder, 'about.json')
  const about = { film, code, card, place, whole: null, frames: 0, last: null, ...readJson(aboutFile) }
  const write = () => {
    fs.writeFileSync(`${aboutFile}.new`, JSON.stringify(about))
    fs.renameSync(`${aboutFile}.new`, aboutFile)
  }
  const at = name => path.join(folder, name)

  // Lays `names`, videos of this folder in their order, end to end as they are encoded, `frames` of them at most, into
  // `out`; how many it laid. `sound`: the file of its sound and the film's seconds, past which none of it is heard; `own`: with
  // the sound the video has
  function lay (names, frames, out, sound = null, own = false) {
    const list = at('list.txt')
    fs.writeFileSync(list, names.map(name => `file '${name}'`).join('\n'))
    const run = spawnSync(ffmpeg, [
      '-hide_banner', '-loglevel', 'error', '-nostdin', '-y', '-f', 'concat', '-safe', '0', '-i', list, ...(sound ? ['-t', String(sound.seconds), '-i', sound.file] : []),
      '-map', '0:v', '-c:v', 'copy', '-frames:v', String(frames), ...(sound ? ['-map', '1:a', '-c:a', 'aac', '-b:a', AUDIO_BITRATE] : own ? ['-map', '0:a?', '-c:a', 'copy'] : []),
      '-movflags', '+faststart', '-progress', 'pipe:1', '-f', 'mp4', out
    ], { encoding: 'utf8', windowsHide: true })
    if (run.status !== 0) throw new Error(`ffmpeg could not lay the parts of the video: ${(run.stderr || run.error?.message || '').trim().slice(0, 400)}`)
    return Number([...run.stdout.matchAll(/^frame=\s*(\d+)/gm)].at(-1)?.[1] ?? 0)
  }

  // The newest copy whose frames are all in the video, that video cut to them
  function find () {
    for (const { frame, file } of copiesOf(folder)) {
      const names = [about.whole, about.last].filter(name => name && fs.existsSync(at(name)))
      const whole = `whole-${frame}.mp4`
      try {
        const laid = frame - first
        if (names.length > 0 && (laid === about.frames || lay(names, laid, at(`${whole}.new`)) === laid)) {
          if (laid !== about.frames) fs.renameSync(at(`${whole}.new`), at(whole))
          Object.assign(about, { whole, frames: laid, last: null })
          write()
          for (const name of names) if (name !== whole) fs.rmSync(at(name), { force: true })
          return { frame, copy: file }
        }
      } catch (error) {
        say(`The copy at frame ${frame} is left out: ${error.message}`)
      }
      fs.rmSync(at(`${whole}.new`), { force: true })
      fs.rmSync(file, { force: true })
    }
    return { frame: first, copy: null }
  }
  // Whatever this one goes on from, no other's leavings stand beside it
  const clear = () => {
    for (const name of fs.readdirSync(folder)) if (name !== 'work') fs.rmSync(at(name), { force: true })
    Object.assign(about, { whole: null, frames: 0, last: null })
  }
  const found = find()
  if (!found.copy) clear()

  return {
    ...found,
    /** Where this render's encoder writes: `place` while it is one file with this folder's, or a file here */
    begin (target) {
      const name = `last-${about.frames}.mp4`
      Object.assign(about, { last: name })
      write()
      fs.rmSync(at(name), { force: true })
      if (about.frames > 0) return at(name)
      try {
        fs.writeFileSync(target, '')
        fs.linkSync(target, at(name))
        return target
      } catch {
        // Another disk
        return at(name)
      }
    },
    /** A copy that came whole into `file`, of the render that goes on with `frame`: it takes the place of the oldest */
    keep (file, frame) {
      fs.renameSync(file, at(`copy-${frame}`))
      for (const { file: old } of copiesOf(folder).slice(COPIES)) fs.rmSync(old, { force: true })
    },
    incoming: () => at('copy.new'),
    /** Lays the whole film into `out`, with its `sound`, its file and the film's seconds, which a render never stopped has in its video */
    finish (out, frames, sound = null) {
      const names = [about.whole, about.last].filter(Boolean)
      const laid = lay(names, frames, out, sound, !sound)
      if (laid !== frames) throw new Error(`the video came to ${laid} frames of ${frames}`)
    },
    /** The render is over: its leavings go, or, where it stopped (`stopped`) with a copy left, stay for the next */
    end (stopped) {
      clearInterval(timer)
      if (stopped && copiesOf(folder).length > 0) fs.rmSync(work, { force: true })
      else fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
    }
  }
}

function copiesOf (folder) {
  return fs.readdirSync(folder).map(name => ({ frame: Number(/^copy-(\d+)$/.exec(name)?.[1]), file: path.join(folder, name) }))
    .filter(({ frame }) => frame > 0).sort((a, b) => b.frame - a.frame)
}
