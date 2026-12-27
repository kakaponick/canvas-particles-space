#!/usr/bin/env node
// Holds what keys a law (laws_kept.mjs) to an edit of each kind, both ways: a law whose numbers an edit may move is run
// again, or a broken law would print from the run before it broke; and one it cannot move is printed from its kept
// run, or every change runs the twenty minutes of them. A landing that changes the runner or its keys runs it.
//
//   node scripts/laws_cases.mjs
//
// Each case is one edit in a copy of src/ and scripts/, and the keys of a few subjects told before and after it: no
// law is run. Some ten seconds.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { lawModules } from './land.mjs'
import { esbuildOf } from './land_owes.mjs'
import { subjectKeys, waitFile } from './laws_kept.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// The subjects told: one that makes the scene, one of a table's minutes that does not, one of plain functions, and the
// mirrors, which read the shaders' text; and the step's model, whose long runs are kept by a key of its own
const SUBJECTS = ['birth', 'echo_first', 'kerr', 'mirrors']
const MODEL = 'step_model'
const ALL = [...SUBJECTS, MODEL]

const CASES = [
  { name: 'a comment', file: 'src/lib/units.ts', at: /^/, puts: '// a word\n', moves: [] },
  { name: 'a constant nothing reads', file: 'src/lib/units.ts', at: /$/, puts: '\nexport const CASE_OF_NOTHING = 1\n', moves: [] },
  { name: 'a module the laws bundle beside the others', file: 'scripts/laws.mjs', at: 'const MODULES = [', puts: 'const MODULES = [\n  \'camera_keys\',', moves: [] },
  { name: 'a comment in a law', file: 'scripts/laws/birth.mjs', at: /^/, puts: '// a word\n', moves: [] },
  { name: 'a knob\'s default', file: 'src/lib/simulation_specs.ts', at: /default: 1, real: 1/, puts: 'default: 1.01, real: 1', moves: ['birth', 'mirrors'] },
  { name: 'a line of the scene', file: 'src/lib/scene.ts', at: 'let programs: RendererPrograms | null = ', puts: 'let programs: RendererPrograms | null = Math.PI < 3 ? null : ', moves: ['birth'] },
  { name: 'a shader of the composite', file: 'src/lib/composite_shader.ts', at: '#ifdef TRACED_DISC', puts: '#ifdef TRACED_DISC\nfloat caseOfADisc;', moves: ['birth', 'mirrors'] },
  { name: 'a number of every law', file: 'src/lib/units.ts', at: 'export const PHOTON_SPHERE = ', puts: 'export const PHOTON_SPHERE = 0.001 + ', moves: ALL },
  { name: 'a number of the step', file: 'src/lib/step_laws.ts', at: 'export const FIELD_PIECE = ', puts: 'export const FIELD_PIECE = 0.001 + ', moves: ['birth', 'echo_first', 'mirrors', MODEL] },
  { name: 'a number in the step\'s GLSL alone', file: 'src/lib/step_sheet.ts', at: 'const float SHEET_PIECE = ', puts: 'const float SHEET_PIECE = 1.0 * ', moves: ['birth', 'mirrors', MODEL] },
  { name: 'a line of the step\'s model', file: 'scripts/laws/step_model.mjs', at: 'export const RECORD = 8', puts: 'export const RECORD = 4 + 4', moves: ['birth', MODEL] },
  { name: 'a line of a script a law imports', file: 'scripts/lab/sheet_tables.mjs', at: 'far: 75', puts: 'far: 70 + 5', moves: ['echo_first'] },
  { name: 'the runner\'s own code', file: 'scripts/laws.mjs', at: 'const SLOW_FROM = 1', puts: 'const SLOW_FROM = 2', moves: SUBJECTS }
]

// Where a landing takes a law that waits from: its own subject's code moves that, and nothing else does
const WAITS = [
  { name: 'a law that waits, by a number of the scene', file: 'src/lib/units.ts', at: 'export const PHOTON_SPHERE = ', puts: 'export const PHOTON_SPHERE = 0.001 + ', moves: false },
  { name: 'a law that waits, by another subject\'s code', file: 'scripts/laws/kerr.mjs', at: /$/, puts: '\nconst caseOfAWait = 1\n', moves: false },
  { name: 'a law that waits, by a comment of its own', file: 'scripts/laws/birth.mjs', at: /^/, puts: '// a word\n', moves: false },
  { name: 'a law that waits, by its own subject\'s code', file: 'scripts/laws/birth.mjs', at: /$/, puts: '\nconst caseOfAWait = 1\n', moves: true }
]

const esbuild = esbuildOf(root)
// Under node_modules, where the copy's imports of packages still resolve
const cache = path.join(root, 'node_modules', '.cache')
fs.mkdirSync(cache, { recursive: true })
const tree = fs.mkdtempSync(path.join(cache, 'space-laws-cases-'))

async function keysNow () {
  const { modules, store } = lawModules(tree)
  const files = [...modules.map(name => ({ name, file: `src/lib/${name}.ts` })), { name: store, file: `src/store/${store}.ts` }]
  const { metafile } = await esbuild.build({
    entryPoints: files.map(({ file }) => file), absWorkingDir: tree, outdir: 'told', outbase: 'src',
    bundle: true, format: 'esm', platform: 'node', write: false, metafile: true, logLevel: 'silent'
  })
  const exportsOf = new Map(Object.values(metafile.outputs).map(({ entryPoint, exports }) => [entryPoint, exports]))
  const laws = name => path.join(tree, 'scripts', 'laws', `${name}.mjs`)
  const { keys, work } = await subjectKeys(tree, SUBJECTS.map(laws), { [MODEL]: laws(MODEL) }, files.map(one => ({ ...one, exports: exportsOf.get(one.file) })),
    ['laws.mjs', 'laws_kept.mjs'].map(file => path.join(tree, 'scripts', file)), esbuild)
  return new Map([...SUBJECTS.map((name, at) => [name, keys[at]]), [MODEL, work[MODEL].key]])
}

const wrong = []
try {
  for (const folder of ['src', 'scripts']) fs.cpSync(path.join(root, folder), path.join(tree, folder), { recursive: true })
  const before = await keysNow()
  for (const { name, file, at, puts, moves } of CASES) {
    const where = path.join(tree, file)
    const text = fs.readFileSync(where, 'utf8')
    const edited = text.replace(at, () => puts)
    if (edited === text) {
      wrong.push(`${name}: ${file} no longer holds ${at}, where the case edits it`)
      continue
    }
    fs.writeFileSync(where, edited)
    const now = await keysNow()
    fs.writeFileSync(where, text)
    const moved = ALL.filter(one => now.get(one) !== before.get(one))
    const right = moved.join() === ALL.filter(one => moves.includes(one)).join()
    console.log(`${right ? 'holds ' : 'BROKEN'}  ${name}: ${moved.join(', ') || 'nothing'}`)
    if (!right) wrong.push(`${name} (${file}) moves the keys of ${moved.join(', ') || 'nothing'} where it should move ${moves.join(', ') || 'nothing'}`)
  }
  const placed = () => waitFile(path.join(tree, 'scripts', 'laws', 'birth.mjs'), 'a law', 0)
  const stood = placed()
  for (const { name, file, at, puts, moves } of WAITS) {
    const where = path.join(tree, file)
    const text = fs.readFileSync(where, 'utf8')
    fs.writeFileSync(where, text.replace(at, () => puts))
    const moved = placed() !== stood
    fs.writeFileSync(where, text)
    console.log(`${moved === moves ? 'holds ' : 'BROKEN'}  ${name}: ${moved ? 'run' : 'printed from its last run'}`)
    if (moved !== moves) wrong.push(`${name}: ${moved ? 'run' : 'printed from its last run'}`)
  }
} finally {
  fs.rmSync(tree, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
if (wrong.length > 0) {
  console.log(`VERDICT ${wrong.length} of ${CASES.length + WAITS.length} kinds of edit key the laws wrong:\n${wrong.join('\n')}`)
  process.exit(1)
}
console.log(`VERDICT every kind of edit runs the laws it may move and no other: ${CASES.length + WAITS.length} of them`)
