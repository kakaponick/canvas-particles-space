#!/usr/bin/env node
// Everything a change is read by without being run: `pnpm lint`. Its steps go side by side, since each reads the
// checkout and writes nothing another reads, and it takes as long as the longest.
//
//   node scripts/lint.mjs          each step's output whole, in the order of STEPS, and every step that failed by name
//
// A new check of the whole repository is a row of STEPS; its own message says what to do.
import { Buffer } from 'node:buffer'
import path from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// TypeScript 7 stands under a name of its own: `typescript` is 5.9, which ESLint's parser and scene_kinds.mjs need
const TSC = 'node_modules/typescript7/bin/tsc'
const STEPS = [
  [TSC, '-p', 'tsconfig.json'],
  [TSC, '-p', 'tsconfig.node.json', '--noEmit'],
  ['node_modules/eslint/bin/eslint.js', '.', '--ext', 'ts,tsx', '--report-unused-disable-directives', '--max-warnings', '0', '--cache', '--cache-strategy', 'content', '--cache-location', 'node_modules/.cache/eslint/'],
  ['scripts/films.mjs', 'check'],
  ['scripts/scene_kinds.mjs'],
  ['scripts/step_parts.mjs'],
  ['scripts/doc_sizes.mjs'],
  ['scripts/doc_rot.mjs'],
  ['scripts/preset_stills.mjs', 'check'],
  ['scripts/film_stills.mjs', 'check'],
  ['scripts/film_card.mjs', 'check'],
  ['scripts/prop.mjs', 'check'],
  ['.claude/skills/space-scene/scripts/audit.mjs']
]

const run = words => new Promise(resolve => {
  const began = Date.now()
  const said = []
  const child = spawn(process.execPath, words, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  child.stdout.on('data', part => said.push(part))
  child.stderr.on('data', part => said.push(part))
  child.once('error', error => resolve({ code: error.message, seconds: 0, said: '' }))
  child.once('close', (code, signal) => resolve({ code: code ?? signal, seconds: (Date.now() - began) / 1000, said: Buffer.concat(said).toString('utf8').trimEnd() }))
})

const began = Date.now()
const running = STEPS.map(run)
const failed = []
for (const [at, words] of STEPS.entries()) {
  const { code, seconds, said } = await running[at]
  const step = `node ${words.join(' ')}`
  console.log(`> ${step}  ${seconds.toFixed(1)} s${code === 0 ? '' : `  FAILED (${code})`}`)
  if (said) console.log(said)
  if (code !== 0) failed.push(step)
}
const all = `${STEPS.length} steps in ${((Date.now() - began) / 1000).toFixed(1)} s`
if (failed.length > 0) {
  console.log(`\nlint: ${failed.length} of ${all} failed, their output above:\n${failed.map(step => `  ${step}`).join('\n')}`)
  process.exitCode = 1
} else console.log(`\nlint: clean, ${all}`)
