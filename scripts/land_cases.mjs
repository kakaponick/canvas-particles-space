#!/usr/bin/env node
// Holds what a landing owes (land.mjs, land_owes.mjs) to a change of each kind, both ways: a word of the interface,
// a comment or a skill owes no long check, and a shader, a law or the check's own code owes its own. A check made
// owed by every change fails the first cases: that rule compiled the shaders for hours over changes that moved none
// (docs/checks.md, "A check runs where what it reads moved"). A landing that changes the rules runs it.
//
//   node scripts/land_cases.mjs
//
// Each case is a clone of HEAD in the temporary folder, master at the same commit, with the checkout's scripts/, one
// edit, and `land.mjs owes` asked there. No browser, no card, some 20 s.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { execFile } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const run = promisify(execFile)
const LINT = ['pnpm lint']
const BUILT = ['pnpm build', 'pnpm lint']
const CASES = [
  { name: 'code of the interface', file: 'src/components/scene_menu.tsx', at: /$/, puts: '\nexport const caseOfTheInterface = 1\n', owes: BUILT },
  { name: 'a comment in a law', file: 'src/lib/units.ts', at: /^/, puts: '// a word\n', owes: BUILT },
  { name: 'a comment in the scene', file: 'src/lib/scene.ts', at: /^/, puts: '// a word\n', owes: BUILT },
  { name: 'a skill\'s script', file: '.claude/skills/live-gen/scripts/player.js', at: /^/, puts: '// a word\n', owes: LINT },
  { name: 'a script the build reads', file: 'scripts/film_lengths.mjs', at: /\n/, puts: '\n// a word\n', owes: BUILT },
  { name: 'a shader of a variant alone', file: 'src/lib/composite_shader.ts', at: '#ifdef TRACED_DISC', puts: '#ifdef TRACED_DISC\nfloat caseOfADisc;', owes: [...BUILT, 'lab.mjs disc', 'lab.mjs shaders', 'pnpm test'] },
  { name: 'a number of the laws and the shaders', file: 'src/lib/units.ts', at: 'export const PHOTON_SPHERE = ', puts: 'export const PHOTON_SPHERE = 0.001 + ', owes: [...BUILT, 'lab.mjs mirrors', 'lab.mjs shaders', 'pnpm test'] },
  { name: 'the clock of a piece of the step', file: 'src/lib/step_space_clock.ts', at: 'float piece = left;', puts: 'float piece = 1.0 * left;', owes: [...BUILT, 'lab.mjs mirrors', 'lab.mjs shaders', 'lab.mjs system', 'pnpm test'] },
  { name: 'the shader check\'s own code', file: 'scripts/lab/shaders.js', at: /^/, puts: '// a word\n', owes: [...LINT, 'lab.mjs shaders', 'land_cases.mjs'] }
]
const AT_ONCE = 4

async function told ({ name, file, at, puts, owes }, folder) {
  const clone = path.join(folder, name.replaceAll(/\W+/g, '_'))
  const modules = path.join(clone, 'node_modules')
  await run('git', ['clone', '--quiet', '--shared', root, clone])
  await run('git', ['checkout', '--quiet', '-B', 'case'], { cwd: clone })
  // The checkout's own rules, committed or not, stand on master there, so the edit is the one change
  fs.cpSync(path.join(root, 'scripts'), path.join(clone, 'scripts'), { recursive: true })
  await run('git', ['add', '-A', 'scripts'], { cwd: clone })
  await run('git', ['-c', 'user.name=case', '-c', 'user.email=case@case', 'commit', '--quiet', '--allow-empty', '-m', 'the rules'], { cwd: clone })
  await run('git', ['branch', '-f', 'master'], { cwd: clone })
  fs.symlinkSync(path.join(root, 'node_modules'), modules, 'junction')
  try {
    const where = path.join(clone, file)
    const text = fs.readFileSync(where, 'utf8')
    const edited = text.replace(at, puts)
    if (edited === text) return `${name}: ${file} no longer holds ${at}, where the case edits it`
    fs.writeFileSync(where, edited)
    const { stdout } = await run(process.execPath, ['scripts/land.mjs', 'owes'], { cwd: clone })
    const list = stdout.split('Run by land.mjs')[1]?.split('\n').slice(1) ?? []
    const owed = list.slice(0, list.findIndex(line => !line.startsWith('  '))).map(line => line.trim().split(/\s{2,}/)[0]).sort()
    const want = [...owes].sort()
    const right = owed.join() === want.join()
    console.log(`${right ? 'holds ' : 'BROKEN'}  ${name}: ${owed.join(', ')}`)
    return right ? null : `${name} (${file}) owes ${owed.join(', ') || 'nothing'} where it should owe ${want.join(', ')}`
  } finally {
    // The junction goes first: a removal that walked it would empty the checkout's node_modules
    if (process.platform === 'win32') fs.rmdirSync(modules)
    else fs.unlinkSync(modules)
  }
}

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-land-cases-'))
const wrong = []
try {
  const left = [...CASES]
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let one = left.shift(); one; one = left.shift()) {
      const why = await told(one, folder)
      if (why) wrong.push(why)
    }
  }))
} finally {
  if (!fs.readdirSync(folder).some(name => fs.existsSync(path.join(folder, name, 'node_modules')))) fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
if (wrong.length > 0) {
  console.log(`VERDICT ${wrong.length} of ${CASES.length} kinds of change owe what they should not, or not what they should:\n${wrong.join('\n')}`)
  process.exit(1)
}
console.log(`VERDICT every kind of change owes its own checks: ${CASES.length} of them`)
