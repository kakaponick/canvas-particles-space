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
//
// Beside them two landings are run whole in a clone, with a queue and pods' folder of their own (LANDINGS): lint comes
// first and on this machine, so one that is red names each step that failed and asks no pod, and a change that owes lint
// alone lands with no pod up.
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
const LANDINGS = [
  {
    name: 'a type and a doc that are wrong',
    // A pod that no command can reach: a landing that asked it would say so
    pod: true,
    edits: [['src/lib/units.ts', '\nexport const caseOfAType: string = 1\n'], ['docs/render.md', '\nRead `docs/case_of_no_file.md`.\n']],
    says: [/^REFUSED: pnpm lint failed$/m, /^lint: 2 of /m, /^ {2}node \S*tsc -p tsconfig\.json$/m, /^ {2}node scripts\/doc_rot\.mjs$/m],
    never: [/^LANDED/m, /^(passed|FAILED) {2}(?!pnpm lint)/m, /\bpod: /, /is raised again/]
  },
  {
    name: 'a word of a doc, with no pod',
    edits: [['docs/render.md', '\nA word of a case.\n']],
    says: [/^passed {2}pnpm lint /m, /^LANDED /m],
    never: [/^REFUSED/m, /\bpod: /]
  }
]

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
    unlink(modules)
  }
}

// The junction goes first: a removal that walked it would empty the checkout's node_modules
const unlink = modules => process.platform === 'win32' ? fs.rmdirSync(modules) : fs.unlinkSync(modules)

async function landings (folder) {
  const clone = path.join(folder, 'landings')
  const as = ['-c', 'user.name=case', '-c', 'user.email=case@case']
  await run('git', ['clone', '--quiet', '--shared', root, clone])
  await run('git', ['checkout', '--quiet', '-B', 'master'], { cwd: clone })
  // What a landing and its lint run by, as the checkout holds it
  const own = ['scripts', 'package.json', 'tsconfig.json', '.claude/skills/space-scene/scripts']
  for (const one of own) fs.cpSync(path.join(root, one), path.join(clone, one), { recursive: true })
  await run('git', ['add', '-A', ...own], { cwd: clone })
  await run('git', [...as, 'commit', '--quiet', '--allow-empty', '-m', 'the rules'], { cwd: clone })
  const wrong = []
  for (const [at, { name, pod, edits, says, never }] of LANDINGS.entries()) {
    const tree = path.join(folder, `landing_${at}`)
    const machine = path.join(folder, `machine_${at}`)
    await run('git', ['worktree', 'add', '--quiet', '-b', `case-${at}`, tree, 'master'], { cwd: clone })
    fs.mkdirSync(path.join(machine, 'pods', 'landing'), { recursive: true })
    if (pod) fs.writeFileSync(path.join(machine, 'pods', 'landing', 'pod.json'), JSON.stringify({ name: 'landing', id: 'case', host: '127.0.0.1', port: 9, created: Date.now(), until: Date.now() + 3600e3, rate: 0 }))
    const modules = path.join(tree, 'node_modules')
    fs.symlinkSync(path.join(root, 'node_modules'), modules, 'junction')
    try {
      for (const [file, puts] of edits) fs.appendFileSync(path.join(tree, file), puts)
      await run('git', [...as, 'commit', '--quiet', '-am', name], { cwd: tree })
      const env = { ...process.env, SPACE_TURN_DIR: machine, SPACE_POD_DIR: path.join(machine, 'pods'), GIT_COMMITTER_NAME: 'case', GIT_COMMITTER_EMAIL: 'case@case' }
      delete env.SPACE_HERE
      const { stdout, stderr } = await run(process.execPath, ['scripts/land.mjs'], { cwd: tree, env, maxBuffer: 1e8 }).catch(error => error)
      const told = `${stdout}${stderr}`.replaceAll('\r\n', '\n')
      const missing = says.filter(one => !one.test(told))
      const unmeant = never.filter(one => one.test(told))
      const right = missing.length + unmeant.length === 0
      console.log(`${right ? 'holds ' : 'BROKEN'}  a landing of ${name}`)
      if (!right) wrong.push(`a landing of ${name}: ${[...missing.map(one => `does not say ${one}`), ...unmeant.map(one => `says ${one}`)].join(', ')}; it ends:\n${told.trim().split('\n').slice(-20).join('\n')}`)
    } finally {
      unlink(modules)
    }
  }
  return wrong
}

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-land-cases-'))
const wrong = []
try {
  const left = [...CASES]
  await Promise.all([landings(folder).then(list => wrong.push(...list)), ...Array.from({ length: AT_ONCE }, async () => {
    for (let one = left.shift(); one; one = left.shift()) {
      const why = await told(one, folder)
      if (why) wrong.push(why)
    }
  })])
} finally {
  if (!fs.readdirSync(folder).some(name => fs.existsSync(path.join(folder, name, 'node_modules')))) fs.rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
if (wrong.length > 0) {
  console.log(`VERDICT ${wrong.length} of ${CASES.length + LANDINGS.length} cases do not hold:\n${wrong.join('\n')}`)
  process.exit(1)
}
console.log(`VERDICT every kind of change owes its own checks: ${CASES.length} of them, and ${LANDINGS.length} landings lint before they seek a pod`)
