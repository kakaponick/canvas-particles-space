// Films read in Node, with no browser and no turn on the machine: the guide, what can be set, and what a film will be.
// It bundles src/lib/film_reading.ts with the project's esbuild, at the first question and again after a source
// changes, so it reads the checkout's sources as they stand, where a drawing reads dist/ as last built. The bundle stays in
// the temporary folder for the checkout's next reader: made anew by each, it held every command of space.mjs for 0.4 s.
//
//   const reader = createReader(root)
//   await reader.ask('checkFilm', film, input)     an export of film_reading.ts, called; what it throws is thrown here
//   reader.close()
//
// A film's script is a program somebody wrote, so it runs in a process of its own (film_reader_child.mjs) that may read
// its bundle and nothing else, starts no other process, and is killed when it does not answer in ANSWER_MS: a script
// that never ends costs one answer, not the server.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const CHILD = path.join(path.dirname(fileURLToPath(import.meta.url)), 'film_reader_child.mjs')
const ANSWER_MS = 30_000
const BUNDLES = 'space-reader-'
// Written last, so a bundle that has it is whole
const ABOUT = 'about.json'
// A bundle goes a day after it was made, one whose sources have moved on once no reader can be about to start from it
const LEFT_MS = 24 * 3600 * 1000
const STALE_MS = 10 * 60 * 1000

const changedAt = file => {
  try {
    return fs.statSync(file).mtimeMs
  } catch {
    // Gone since it was bundled, which is a change too
    return Infinity
  }
}

const current = ({ at, sources }) => !sources.some(file => changedAt(file) > at)

// The bundle a reader of this checkout left whole, its sources as they were
function keptBundle (mine) {
  for (const name of fs.readdirSync(os.tmpdir())) {
    if (!name.startsWith(BUNDLES)) continue
    const folder = path.join(fs.realpathSync.native(os.tmpdir()), name)
    try {
      const about = name.startsWith(mine) ? { folder, ...JSON.parse(fs.readFileSync(path.join(folder, ABOUT), 'utf8')) } : null
      if (about && current(about)) return about
      if (Date.now() - changedAt(folder) > (about ? STALE_MS : LEFT_MS)) fs.rmSync(folder, { recursive: true, force: true })
    } catch {
      // One being made this moment, or taken away by another reader
    }
  }
  return null
}

export function createReader (root) {
  const mine = `${BUNDLES}${crypto.createHash('sha1').update(root).digest('hex').slice(0, 12)}-`
  let bundle = null
  let child = null
  let nextId = 0
  const waiting = new Map()

  const drop = () => {
    child?.kill()
    child = null
    bundle = null
  }

  async function build () {
    const kept = keptBundle(mine)
    if (kept) return kept
    const folder = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), mine))
    const at = Date.now()
    try {
      const esbuild = createRequire(path.join(root, 'package.json'))('esbuild')
      const { metafile } = await esbuild.build({
        entryPoints: [path.join(root, 'src', 'lib', 'film_reading.ts')], absWorkingDir: root, bundle: true, format: 'esm', platform: 'node',
        outfile: path.join(folder, 'reading.mjs'), metafile: true, logLevel: 'silent'
      })
      fs.copyFileSync(CHILD, path.join(folder, 'child.mjs'))
      const sources = [CHILD, ...Object.keys(metafile.inputs).map(file => path.resolve(root, file))]
      fs.writeFileSync(path.join(folder, ABOUT), JSON.stringify({ at, sources }))
      return { folder, at, sources }
    } catch (error) {
      fs.rmSync(folder, { recursive: true, force: true })
      throw error
    }
  }

  function start () {
    const started = fork(path.join(bundle.folder, 'child.mjs'), [], {
      cwd: os.tmpdir(), execArgv: ['--permission', `--allow-fs-read=${bundle.folder}`], stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      // Nothing of this process's environment is a film's to read
      env: process.platform === 'win32' ? { SystemRoot: process.env.SystemRoot } : {}
    })
    started.on('message', ({ id, value, error }) => {
      const asked = waiting.get(id)
      waiting.delete(id)
      if (error === undefined) asked?.resolve(value)
      else asked?.reject(new Error(error))
    })
    // A message to a child on its way out fails here; its exit answers who waits
    started.on('error', () => {})
    started.once('exit', () => {
      if (child === started) child = null
      for (const [id, asked] of waiting) {
        if (asked.of !== started) continue
        waiting.delete(id)
        asked.reject(new Error('The film\'s reader stopped before it answered'))
      }
    })
    return started
  }

  async function ask (call, ...args) {
    if (bundle && (!current(bundle) || !fs.existsSync(bundle.folder))) drop()
    bundle ??= await build()
    child ??= start()
    const of = child
    const id = ++nextId
    let timer
    try {
      return await new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject, of })
        timer = setTimeout(() => {
          waiting.delete(id)
          if (child === of) child = null
          reject(new Error(`The film was not read in ${ANSWER_MS / 1000} s: a script that never ends, or one that writes far too much`))
          of.kill()
        }, ANSWER_MS)
        of.send({ id, call, args })
      })
    } finally {
      clearTimeout(timer)
    }
  }

  return { ask, close: drop }
}
