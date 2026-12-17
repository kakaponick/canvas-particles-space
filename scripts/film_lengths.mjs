// How long each film of films/ runs, in seconds by its folder's name, as the page's own planners plan it: a
// film or its script by planFilm, a fractal film by planFractal, a reel by planReel over its clips, each read
// from its file with the input the reel hands it. The build reads it for the library's list (vite.config.ts,
// virtual:film-lengths), and scripts/film_stills.mjs for the second a film's still is drawn at.
//
//   node scripts/film_lengths.mjs        every film's length, and the films that do not plan
//
// A film that does not plan has no length here, and the list shows none: films.mjs check and the audit, in
// pnpm lint, are what say why
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const CLIP_KINDS = ['film', 'fractal']

// The page's planners, bundled for Node as the audit bundles them
async function loadPlanners (root) {
  const esbuild = createRequire(createRequire(path.join(root, 'package.json')).resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-lengths-')), 'planners.mjs')
  const source = file => JSON.stringify(path.join(root, 'src', 'lib', file).replaceAll(path.sep, '/'))
  try {
    await esbuild.build({
      stdin: {
        contents: `export { planFilm } from ${source('film.ts')}
export { writeFilm, writeFractal } from ${source('film_script.ts')}
export { planFractal } from ${source('fractal.ts')}
export { planReel } from ${source('reel.ts')}`,
        resolveDir: root,
        loader: 'ts'
      },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(`${pathToFileURL(out).href}?${Date.now()}`)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

/**
 * Every film folder's length in seconds, by the folder's name in lower case, and why each film without one
 * has none
 */
export async function filmLengths (root) {
  const { planFilm, planFractal, planReel, writeFilm, writeFractal } = await loadPlanners(root)
  // A film's file as the planners take it: a script written, a JSON film read, and a reel's clips that name
  // a file read the same way
  const read = (file, kind, input) => {
    const text = fs.readFileSync(path.join(root, file), 'utf8')
    if (/\.js$/i.test(file)) return kind === 'fractal' ? writeFractal(text, input).film : writeFilm(text, input).film
    const film = JSON.parse(text)
    if (!Array.isArray(film.clips)) return film
    return {
      ...film,
      clips: film.clips.map((clip) => {
        const kind = CLIP_KINDS.find(each => typeof clip[each] === 'string')
        if (!kind) return clip
        const { input: handed, ...rest } = clip
        return { ...rest, [kind]: read(clip[kind], kind, handed ?? {}) }
      })
    }
  }
  const lengths = {}
  const failed = {}
  const films = path.join(root, 'films')
  for (const entry of fs.readdirSync(films, { withFileTypes: true })) {
    const metaFile = path.join(films, entry.name, 'meta.json')
    if (!entry.isDirectory() || !fs.existsSync(metaFile)) continue
    try {
      const meta = JSON.parse(fs.readFileSync(metaFile, 'utf8'))
      const film = read(`films/${entry.name}/${meta.film}`, meta.kind, {})
      const plan = Array.isArray(film.clips) ? planReel(film) : meta.kind === 'fractal' ? planFractal(film) : planFilm(film)
      if (Number.isFinite(plan.duration)) lengths[entry.name.toLowerCase()] = plan.duration
    } catch (error) {
      failed[entry.name] = String(error instanceof Error ? error.message : error).split('\n')[0]
    }
  }
  return { lengths, failed }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const { lengths, failed } = await filmLengths(root)
  for (const [name, seconds] of Object.entries(lengths).sort((a, b) => a[0].localeCompare(b[0]))) console.log(`${String(seconds).padStart(8)} s  ${name}`)
  for (const [name, why] of Object.entries(failed)) console.log(`      none  ${name}: ${why}`)
  console.log(`film lengths: ${Object.keys(lengths).length} films planned, ${Object.keys(failed).length} without a length`)
}
