#!/usr/bin/env node
// Holds kept.mjs to its word, on a machine with strace (a pod): a step runs again whenever something it read, looked
// for or was told changed, and never where nothing did; what it leaves is then the bytes it left before.
//
//   node scripts/pod.mjs run --pod <pod> --no-page -- node scripts/kept_cases.mjs
//
// Each case is a chain of three small steps in a folder of its own, one edit, and which steps ran. Some seconds.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const KEPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'kept.mjs')
const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'kept-cases-'))
const store = path.join(folder, 'store')
const between = path.join(folder, 'between')
const checkout = name => {
  const at = path.join(folder, name)
  fs.mkdirSync(path.join(at, 'code'), { recursive: true })
  const put = (file, text) => fs.writeFileSync(path.join(at, file), text)
  put('in.txt', 'x\n')
  put('code/shared.py', 'def add(text, word): return text.strip() + word + "\\n"\n')
  // Reads the input and a module beside it; its map lies outside the checkout
  put('code/a.py', `import os, sys\nfrom shared import add\nos.makedirs('${between}', exist_ok=True)\nopen('${between}/a.txt', 'w').write(add(open('in.txt').read(), 'a'))\nprint('a ran')\n`)
  // Its parameter by the environment; a file that may be there; written by a rename; in a process of its own
  put('code/b.py', `import os, subprocess\nk = os.environ.get('STEP', '1')\nmore = open('more.txt').read().strip() if os.path.exists('more.txt') else ''\nopen('${between}/b.part', 'w').write(open('${between}/a.txt').read().strip() + 'b' + k + more + '\\n')\nsubprocess.run(['mv', 'b.part', 'b.txt'], cwd='${between}', check=True)\nprint('b ran')\n`)
  // Reads every map of a folder
  put('code/c.py', `import glob\nopen('out \u043a.txt', 'w').write(''.join(open(f).read() for f in sorted(glob.glob('${between}/*.txt'))))\nprint('c ran')\n`)
  return { at, put }
}
const kept = (at, words, env = {}) => spawnSync(process.execPath, [KEPT, ...words], { cwd: at, encoding: 'utf8', env: { ...process.env, POD_KEPT: store, SPACE_TRACED: '', ...env } })
const chain = (at, env) => ['a', 'b', 'c'].filter(one => {
  const { status, stdout, stderr } = kept(at, ['--', 'python3', `code/${one}.py`], env)
  if (status !== 0 || stdout !== `${one} ran\n`) throw new Error(`${one} ended with ${status}: ${stdout}${stderr}`)
  return !/^kept: taken/m.test(stderr)
}).join('')
const wrong = []
const holds = (what, got, want) => {
  console.log(`${got === want ? 'holds ' : 'BROKEN'}  ${what}: ${got || 'none'}`)
  if (got !== want) wrong.push(`${what}: ${got || 'none'} where it is ${want || 'none'}`)
}

try {
  const { at, put } = checkout('one')
  const out = path.join(at, 'out \u043a.txt')
  const read = () => fs.readFileSync(out, 'utf8').replaceAll('\n', '|')
  holds('the first run', chain(at), 'abc')
  const first = read()
  holds('nothing changed', chain(at), '')
  put('code/c.py', `${fs.readFileSync(path.join(at, 'code/c.py'), 'utf8')}# a word\n`)
  holds('the last step\'s code', chain(at), 'c')
  put('in.txt', 'y\n')
  holds('the input', chain(at), 'abc')
  holds('what the input made', read(), 'ya|yab1|')
  put('in.txt', 'x\n')
  holds('the input put back', chain(at), '')
  holds('what it left, byte for byte', read(), first)
  put('code/shared.py', '# a word\ndef add(text, word): return text.strip() + word + "\\n"\n')
  holds('a module the first step reads, its map the same', chain(at), 'a')
  holds('a parameter exported to the whole chain', chain(at, { STEP: '2' }), 'abc')
  holds('the parameter put back', chain(at), '')
  put('more.txt', '!')
  holds('a file the step looked for in vain', chain(at), 'bc')
  fs.rmSync(path.join(at, 'more.txt'))
  holds('the file gone again', chain(at), '')
  fs.rmSync(between, { recursive: true })
  fs.rmSync(out)
  holds('every map gone', chain(at), '')
  holds('the maps laid out again', read(), first)
  fs.writeFileSync(path.join(between, 'z.txt'), 'z\n')
  holds('a new file in a folder a step reads whole', chain(at), 'c')
  fs.rmSync(path.join(between, 'z.txt'))
  put('code/other.py', '')
  put('code/map.npz', '')
  holds('a script and a map beside the steps\'', chain(at), '')
  const two = checkout('two')
  two.put('code/shared.py', fs.readFileSync(path.join(at, 'code/shared.py'), 'utf8'))
  two.put('code/c.py', fs.readFileSync(path.join(at, 'code/c.py'), 'utf8'))
  holds('another checkout of the same state', chain(two.at), '')

  // Python reads a module it compiled before from __pycache__, and only looks at the module itself
  put('in.txt', 'z\n')
  chain(at)
  put('code/shared.py', 'def add(text, word): return text.strip() + "_" + word + "\\n"\n')
  holds('a module read from its compiled copy', chain(at), 'abc')

  // A step that updates what it reads: each of its rounds is kept by what it began with
  put('code/round.py', 'n = int(open("state.txt").read())\nopen("state.txt", "w").write(str(n * 2))\nprint(n * 2)\n')
  const rounds = () => { put('state.txt', '1'); return [1, 2, 3].map(() => /^kept: taken/m.test(kept(at, ['--', 'python3', 'code/round.py']).stderr) ? 'taken' : 'ran').join(' ') + ` ${fs.readFileSync(path.join(at, 'state.txt'), 'utf8')}` }
  holds('three rounds over one file', rounds(), 'ran ran ran 8')
  // The first of them taught it which file that is
  holds('the three again', rounds(), 'ran taken taken 8')
  holds('and again', rounds(), 'taken taken taken 8')

  put('code/fails.py', 'open("half.txt", "w").write("h")\nraise SystemExit(7)\n')
  const fails = () => { const { status, stderr } = kept(at, ['--', 'python3', 'code/fails.py']); return `${status} ${/^kept: taken/m.test(stderr) ? 'taken' : 'ran'}` }
  fails()
  holds('a step that failed', fails(), '7 ran')
  kept(at, ['--', 'python3', 'code/a.py'])
  holds('--fresh', /^kept: ran/m.test(kept(at, ['--fresh', '--', 'python3', 'code/a.py']).stderr) ? 'ran' : 'taken', 'ran')
} finally {
  fs.rmSync(folder, { recursive: true, force: true })
}
console.log(wrong.length > 0 ? `VERDICT ${wrong.length} cases do not hold:\n${wrong.join('\n')}` : 'VERDICT every step runs when what it reads changed, and only then')
process.exitCode = wrong.length > 0 ? 1 : 0
