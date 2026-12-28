#!/usr/bin/env node
// The SHA-256 of every shader source the renderer is given, taken in Node: what proves that a change which
// only moves shader text (a cut into modules, a rename of a constant of the build) hands the driver the
// same bytes. Run it before and after such a change; equal lines are the proof, and both go into the
// commit message.
//
//   node scripts/shader_hash.mjs                 a line for each source, then one for all of them
//   node scripts/shader_hash.mjs --dump <dir>    also writes each source into <dir>, to diff two builds
//
// It reads every string src/lib/webgl_shaders.ts exports (the composite with and without TRACED_DISC, the
// shared texts, each program's shaders), those of a star system's passes and the field's step joined from RIDE_GLSL and
// BEHIND_GLSL as field_feedback.ts joins it. The modules are bundled with the project's esbuild, so it needs no
// browser and no build: a second. A source built only inside a module (the photons', Sheet Marks') is not
// here; the shared text it is joined from is.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const ENTRY = `
export * as shaders from './src/lib/webgl_shaders.ts'
export { matterStepSource, pictureStepSource } from './src/lib/field_step.ts'
export { systemBodyVertexShaderSource, systemBodyFragmentShaderSource, systemWipeFragmentShaderSource } from './src/lib/system_shaders.ts'
export { particleOrderedVertexShaderSource } from './src/lib/stroke_shaders.ts'
`

async function load () {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = fromRoot('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'space-shaders-')), 'shaders.mjs')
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

const dumpAt = process.argv.indexOf('--dump')
const dump = dumpAt > 0 ? process.argv[dumpAt + 1] : null
if (dumpAt > 0 && !dump) {
  console.error('--dump takes a folder')
  process.exit(1)
}
if (dump) fs.mkdirSync(dump, { recursive: true })

const loaded = await load()
const sources = {}
for (const [name, value] of Object.entries(loaded.shaders)) {
  if (typeof value === 'string') sources[name] = value
}
for (const name of ['systemBodyVertexShaderSource', 'systemBodyFragmentShaderSource', 'systemWipeFragmentShaderSource', 'particleOrderedVertexShaderSource']) sources[name] = loaded[name]
sources['matterStepSource()'] = loaded.matterStepSource()
sources['pictureStepSource(RIDE_GLSL, BEHIND_GLSL)'] = loaded.pictureStepSource(loaded.shaders.RIDE_GLSL, loaded.shaders.BEHIND_GLSL)

const all = crypto.createHash('sha256')
for (const name of Object.keys(sources).sort()) {
  const text = sources[name]
  all.update(`${name}\0${text}\0`, 'utf8')
  console.log(`${crypto.createHash('sha256').update(text, 'utf8').digest('hex')}  ${String(text.length).padStart(6)}  ${name}`)
  if (dump) fs.writeFileSync(path.join(dump, `${name.replace(/[^A-Za-z_]/g, '_')}.glsl`), text)
}
console.log(`${all.digest('hex')}  all ${Object.keys(sources).length} together`)
