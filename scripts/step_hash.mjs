// The SHA-256 of every shader source the field's step exports (src/lib/field_step.ts), which tells a cut of
// the step that changes nothing from one that changes its text: run it before and after, and the lines are
// the same or they are not.
//
//   node scripts/step_hash.mjs            a line to each source: its hash, its name, its length
//   node scripts/step_hash.mjs --text     also writes each source into step_hash/ of the temp folder, to diff
//   node scripts/step_hash.mjs --gates 0,4   also the frame's step of each variant named by its gates' sum
//                                          (src/lib/step_gates.ts), the text a scene with those gates steps with
//
// Every checkout writes --text into the same folder: copy it aside after each run, before the next writes.
// A commit's text needs a checkout of it (git worktree add --detach, pnpm install --offline); one spare
// worktree moved with `git checkout --detach <commit>` serves every commit after.
//
// It bundles the module with the esbuild Vite carries, as the audit does (audit.mjs of the space-scene
// skill), so it needs no browser and no build: a second or two. The step's vertex shader is a function of
// the two texts it is joined with; it is hashed as field_feedback.ts builds it, with RIDE_GLSL and
// BEHIND_GLSL of webgl_shaders.ts, and with two marks in their stead, which is the step's own text alone,
// and again as the step of the newborn's past (`steps`, the same text round a loop). It hashes the checkout
// it stands in: a comparison with another runs it there too.
// The last two lines are what else the module exports (the names, and the values of what is no function)
// and the numbers fillStepNumbers writes for the settings createStepSettings makes of the store's defaults.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// It hashes the checkout it stands in and takes no other: a word it does not know would leave a comparison
// with another tree reading this one twice
const words = process.argv.slice(2)
const gatesAt = words.indexOf('--gates')
const variants = gatesAt >= 0 ? (words[gatesAt + 1] ?? '').split(',').filter(Boolean).map(Number) : []
const unknown = words.filter((word, at) => word !== '--text' && at !== gatesAt && at !== gatesAt + 1)
if (unknown.length > 0 || variants.some(each => !Number.isInteger(each) || each < 0)) {
  console.error(`step_hash takes --text and --gates <sums> alone, not ${unknown.join(' ')}: run it in each checkout and compare the lines`)
  process.exit(1)
}

const ENTRY = `
export * as step from './src/lib/field_step'
export { RIDE_GLSL, BEHIND_GLSL } from './src/lib/webgl_shaders'
export { createStepSettings } from './src/lib/particle_simulation'
export { useParticleStore } from './src/store/particle_store'
`

async function load () {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'step-hash-')), 'step.mjs')
  try {
    await esbuild.build({
      stdin: { contents: ENTRY, resolveDir: root, loader: 'ts' },
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

const sha = text => crypto.createHash('sha256').update(text).digest('hex')
const { step, RIDE_GLSL, BEHIND_GLSL, createStepSettings, useParticleStore } = await load()
const sources = []
for (const name of Object.keys(step).sort()) {
  if (!name.endsWith('ShaderSource')) continue
  const source = step[name]
  if (typeof source === 'function') {
    sources.push([`${name}(RIDE_GLSL, BEHIND_GLSL)`, source(RIDE_GLSL, BEHIND_GLSL)])
    sources.push([`${name}(<ride>, <behind>)`, source('<ride>', '<behind>')])
    // The step of the newborn's past, the same text round a loop (`steps`)
    if (name === 'fieldStepVertexShaderSource') sources.push([`${name}(RIDE_GLSL, BEHIND_GLSL, steps)`, source(RIDE_GLSL, BEHIND_GLSL, true)])
    if (name === 'fieldStepVertexShaderSource') for (const gates of variants) sources.push([`${name}(RIDE_GLSL, BEHIND_GLSL, gates ${gates})`, source(RIDE_GLSL, BEHIND_GLSL, false, gates)])
  } else {
    sources.push([name, source])
  }
}

const textDir = process.argv.includes('--text') ? path.join(os.tmpdir(), 'step_hash') : null
if (textDir) fs.mkdirSync(textDir, { recursive: true })
for (const [name, source] of sources) {
  console.log(`${sha(source)}  ${name}  ${source.length} chars, ${source.split('\n').length} lines`)
  if (textDir) fs.writeFileSync(path.join(textDir, name.replace(/[^A-Za-z0-9]+/g, '_') + '.glsl'), source)
}

const rest = Object.keys(step).sort().filter(name => !name.endsWith('ShaderSource'))
  .map(name => [name, typeof step[name], typeof step[name] === 'function' ? null : step[name]])
console.log(`${sha(JSON.stringify(rest))}  what else it exports: ${rest.map(([name]) => name).join(' ')}`)

// The step's numbers as they go up, each setting its own number so that a slot that moved shows
const settings = createStepSettings(useParticleStore.getState())
let mark = 1
for (const key of Object.keys(settings).sort()) if (typeof settings[key] === 'number') settings[key] = mark++
const numbers = new Float32Array(step.STEP_VECTOR_COUNT * 4)
step.fillStepNumbers(numbers, settings, 400, 0.25)
console.log(`${sha(Array.from(numbers).join(' '))}  fillStepNumbers, ${numbers.length} floats`)
if (textDir) console.log(`the texts are in ${textDir}`)
