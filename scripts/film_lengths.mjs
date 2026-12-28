// How long each film of films/ runs, in seconds by its folder's name, as the page's planners plan it: a film or script
// by planFilm, a reel by planReel over its clips, each read with the input the reel hands it; and a reel's scenes, each
// by its name and the second it starts at. The build reads both for the library's list and the palette
// (vite.config.ts, virtual:film-lengths), scripts/film_stills.mjs the lengths for the second a still is drawn at.
//
//   node scripts/film_lengths.mjs        every film's length, and the films that do not plan
//   node scripts/film_lengths.mjs --json     the lengths and the scenes alone, for the build
//
// The films are planned by threads of this file, each taking the next one: every film is some seconds of one processor,
// which the build would wait for.
// A film that does not plan has no length, and the list shows none: films.mjs check and the audit (pnpm lint) say why
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { threads } from './threads.mjs'

const THREADS = 6

// The page's planners, bundled for Node as the audit bundles them, handed to `use` by their address
async function withPlanners (root, use) {
  const esbuild = createRequire(path.join(root, 'package.json'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-lengths-')), 'planners.mjs')
  const source = file => JSON.stringify(path.join(root, 'src', 'lib', file).replaceAll(path.sep, '/'))
  try {
    await esbuild.build({
      stdin: {
        contents: `export { planFilm } from ${source('film.ts')}
export { writeFilm } from ${source('film_script.ts')}
export { planReel } from ${source('reel.ts')}`,
        resolveDir: root,
        loader: 'ts'
      },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await use(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

// A thread: how long each film it took runs, or why it does not plan
async function planned ({ root, bundle, names, next }) {
  const { planFilm, planReel, writeFilm } = await import(bundle)
  const read = (file, input) => {
    const text = fs.readFileSync(path.join(root, file), 'utf8')
    if (/\.js$/i.test(file)) return writeFilm(text, input).film
    const film = JSON.parse(text)
    if (!Array.isArray(film.clips)) return film
    return {
      ...film,
      clips: film.clips.map((clip) => {
        if (typeof clip.film !== 'string') return clip
        const { input: handed, ...rest } = clip
        return { ...rest, film: read(clip.film, handed ?? {}) }
      })
    }
  }
  const told = {}
  for (let at = Atomics.add(next, 0, 1); at < names.length; at = Atomics.add(next, 0, 1)) {
    const name = names[at]
    try {
      const meta = JSON.parse(fs.readFileSync(path.join(root, 'films', name, 'meta.json'), 'utf8'))
      const film = read(`films/${name}/${meta.film}`, {})
      const plan = Array.isArray(film.clips) ? planReel(film) : planFilm(film)
      // As the player's chapters are read off the plan (loadFilm in film_live.ts)
      const scenes = plan.clips?.length > 1 ? plan.clips.map(clip => ({ name: clip.name, start: Number((clip.start / plan.fps).toFixed(4)) })) : undefined
      told[name] = { length: plan.duration, scenes }
    } catch (error) {
      told[name] = { why: String(error instanceof Error ? error.message : error).split('\n')[0] }
    }
  }
  return told
}

/**
 * Every film folder's length in seconds and every reel's scenes, by the folder's name in lower case, and why each film
 * without a length has none
 */
export async function filmLengths (root) {
  const films = path.join(root, 'films')
  const names = fs.readdirSync(films, { withFileTypes: true }).filter(entry => entry.isDirectory() && fs.existsSync(path.join(films, entry.name, 'meta.json'))).map(entry => entry.name)
  const next = new Int32Array(new SharedArrayBuffer(4))
  const told = Object.assign({}, ...await withPlanners(root, bundle => Promise.all(Array.from({ length: Math.min(THREADS, threads()) }, () => new Promise((resolve, reject) => {
    const thread = new Worker(new URL(import.meta.url), { workerData: { lengths: { root, bundle, names, next } } })
    thread.once('message', resolve)
    thread.once('error', reject)
    thread.once('exit', code => reject(new Error(`a thread that plans films ended with ${code} and no answer`)))
  })))))
  const lengths = {}
  const scenes = {}
  const failed = {}
  for (const name of names) {
    const { length, why } = told[name]
    if (why !== undefined) failed[name] = why
    else if (Number.isFinite(length)) lengths[name.toLowerCase()] = length
    if (told[name].scenes) scenes[name.toLowerCase()] = told[name].scenes
  }
  return { lengths, scenes, failed }
}

if (!isMainThread && workerData?.lengths) parentPort.postMessage(await planned(workerData.lengths))
else if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const { lengths, scenes, failed } = await filmLengths(root)
  if (process.argv[2] === '--json') process.stdout.write(JSON.stringify({ lengths, scenes }))
  else {
    for (const [name, seconds] of Object.entries(lengths).sort((a, b) => a[0].localeCompare(b[0]))) console.log(`${String(seconds).padStart(8)} s  ${name}`)
    for (const [name, why] of Object.entries(failed)) console.log(`      none  ${name}: ${why}`)
    console.log(`film lengths: ${Object.keys(lengths).length} films planned, ${Object.keys(failed).length} without a length`)
  }
}
