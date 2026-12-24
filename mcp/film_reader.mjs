// Films read in Node, with no browser and no turn on the machine: the guide, what can be set, and what a film will
// be. It bundles src/lib/film_reading.ts with the esbuild vite carries and answers from that, so it reads the
// checkout's sources as they stand, where a drawing reads dist/ as it was last built. The bundle is made at the
// first question and again after a source changes.
//
//   const reader = createReader(root)
//   await reader.ask('checkFilm', film, input)     an export of film_reading.ts, called; what it throws is thrown here
//   reader.close()
//
// A film's script is a program somebody wrote, so it runs in a process of its own (film_reader_child.mjs) that may
// read its bundle and nothing else, starts no other process, and is killed when it does not answer (ANSWER_MS): a script
// that never ends costs one answer, not the server.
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
// A bundle lasts as long as its reader; one older than this was left by a reader that was killed
const LEFT_MS = 24 * 3600 * 1000

const changedAt = file => {
  try {
    return fs.statSync(file).mtimeMs
  } catch {
    // Gone since it was bundled, which is a change too
    return Infinity
  }
}

function sweepLeft () {
  for (const name of fs.readdirSync(os.tmpdir())) {
    const left = path.join(os.tmpdir(), name)
    if (name.startsWith(BUNDLES) && Date.now() - changedAt(left) > LEFT_MS) fs.rmSync(left, { recursive: true, force: true })
  }
}

export function createReader (root) {
  // The bundle's folder, the sources it was made of, and when
  let bundle = null
  let child = null
  let nextId = 0
  const waiting = new Map()

  const drop = () => {
    child?.kill()
    child = null
    if (bundle) fs.rmSync(bundle.folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 })
    bundle = null
  }

  async function build () {
    sweepLeft()
    const folder = fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()), BUNDLES))
    const at = Date.now()
    try {
      const esbuild = createRequire(createRequire(path.join(root, 'package.json')).resolve('vite'))('esbuild')
      const { metafile } = await esbuild.build({
        entryPoints: [path.join(root, 'src', 'lib', 'film_reading.ts')], absWorkingDir: root, bundle: true, format: 'esm', platform: 'node',
        outfile: path.join(folder, 'reading.mjs'), metafile: true, logLevel: 'silent'
      })
      fs.copyFileSync(CHILD, path.join(folder, 'child.mjs'))
      return { folder, at, sources: Object.keys(metafile.inputs).map(file => path.resolve(root, file)) }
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
    if (bundle?.sources.some(file => changedAt(file) > bundle.at)) drop()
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
