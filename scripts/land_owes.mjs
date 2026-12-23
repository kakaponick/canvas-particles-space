// What a change moves of what each long check reads: how land.mjs tells a check the change owes from one that
// would read the same code as at master. A file's name says too much: a word of the interface, a comment or a
// skill compiled all 31 programs on the card, in 66 of the 160 landings that ran `lab.mjs shaders` from 12 to
// 23.12.2026, 8.5 hours in which it could find nothing.
//
// Two trees are compared, each a folder with the src/ and scripts/ of one commit:
// - programsOf: every program the renderer hands the driver, its two texts and what is set on it before its link,
//   read in Node on a context that keeps them (a second): the programs `lab.mjs shaders` compiles, which calls the
//   same functions.
// - codeOf: the code an entry reaches, bundled, its comments left out and its packages by name: the same text runs the same way.
// Whatever cannot be read or bundled counts as moved, so the check is run.
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { spawnSync } from 'node:child_process'
import { pathToFileURL } from 'node:url'
import { programKey } from './lab/program_key.js'

const sha = text => crypto.createHash('sha256').update(text).digest('hex')
/** The src/ and scripts/ of a commit, unpacked into a folder of `folder` */
export function treeOf (commit, folder, root) {
  const tree = path.join(folder, 'before')
  fs.mkdirSync(tree)
  const archive = spawnSync('git', ['archive', '--format=tar', commit, 'src', 'scripts'], { cwd: root, maxBuffer: 1 << 30 })
  if (archive.status !== 0) throw new Error(`git archive ${commit}: ${archive.stderr}`)
  const unpacked = spawnSync('tar', ['-x'], { cwd: tree, input: archive.stdout })
  if (unpacked.status !== 0) throw new Error(`tar: ${unpacked.stderr}`)
  return tree
}

const slashed = file => file.replaceAll(path.sep, '/')

export function esbuildOf (root) {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  return createRequire(fromRoot.resolve('vite'))('esbuild')
}

/** The hash of the code `contents` reaches in `tree`, bundled without its comments; `root` holds node_modules */
export async function codeOf (tree, contents, root) {
  const result = await esbuildOf(root).build({
    stdin: { contents, resolveDir: tree, loader: 'ts' }, absWorkingDir: tree,
    packages: 'external', bundle: true, format: 'esm', platform: 'node', write: false, minifyWhitespace: true, legalComments: 'none', logLevel: 'silent'
  })
  return sha(result.outputFiles[0].text)
}

/** Whether the code `contents` reaches reads otherwise in `now` than in `before` */
export async function codeMoved (before, now, contents, root) {
  try {
    const [then, here] = await Promise.all([codeOf(before, contents, root), codeOf(now, contents, root)])
    return then !== here
  } catch {
    return true
  }
}

// A context that keeps what each program is linked from and answers the rest as a card that has everything would
function keepingContext (linked) {
  const attached = new Map()
  const texts = new Map()
  const set = new Map()
  const kept = (program, call) => { set.get(program).push(call) }
  let made = 0
  const answers = {
    createShader: type => ({ type, made: ++made }),
    shaderSource: (shader, text) => { texts.set(shader, text) },
    createProgram: () => {
      const program = { made: ++made }
      attached.set(program, [])
      set.set(program, [])
      return program
    },
    attachShader: (program, shader) => { attached.get(program).push(shader) },
    transformFeedbackVaryings: (program, names) => kept(program, [...names]),
    bindAttribLocation: (program, place, name) => kept(program, [place, name]),
    linkProgram: program => { linked.push(programKey(attached.get(program).map(shader => texts.get(shader)), set.get(program))) },
    getAttachedShaders: program => attached.get(program) ?? [],
    getProgramParameter: () => true,
    getShaderParameter: () => true,
    getProgramInfoLog: () => '',
    getShaderInfoLog: () => '',
    getExtension: () => ({}),
    getParameter: () => 16384,
    getUniformLocation: (_, name) => ({ name }),
    getAttribLocation: () => 0,
    checkFramebufferStatus: () => 'FRAMEBUFFER_COMPLETE',
    isContextLost: () => false,
    getError: () => 0
  }
  return new Proxy({ canvas: { width: 1600, height: 900 }, drawingBufferWidth: 1600, drawingBufferHeight: 900 }, {
    get (own, key) {
      if (key in own) return own[key]
      if (key in answers) return answers[key]
      if (typeof key !== 'string') return undefined
      // A constant answers its own name, whatever else a call that gives nothing back
      if (/^[A-Z][A-Z0-9_]*$/.test(key)) return key
      return key.startsWith('create') ? () => ({ made: ++made }) : () => {}
    }
  })
}

/** The keys of the programs the renderer of `tree` hands the driver, as scripts/lab/shaders.js starts them; `folder` is for the bundle */
export async function programsOf (tree, root, folder, label) {
  const outfile = path.join(folder, `programs-${label}.mjs`)
  await esbuildOf(root).build({
    entryPoints: [path.join(tree, 'src', 'lib', 'particle_renderer.ts')], nodePaths: [path.join(root, 'node_modules')],
    bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent'
  })
  const renderer = await import(pathToFileURL(outfile).href)
  const linked = []
  const gl = keepingContext(linked)
  const built = {
    ...renderer.startRendererPrograms(gl), flow: renderer.startFlowProgram(gl), flowMap: renderer.startFlowMapProgram(gl), flowCut: renderer.startFlowCutProgram(gl)
  }
  const made = renderer.createParticleRenderer(gl, built)
  if (!made) throw new Error('the renderer was not made on the stand-in')
  for (let stage = 0; !made.prepare(); stage++) if (stage > 100) throw new Error('the renderer\'s prepare never ends on the stand-in')
  for (let round = 0; made.waiting() > 0; round++) if (round > 100) throw new Error('the renderer waits for a program for ever on the stand-in')
  if (linked.length === 0) throw new Error('no program was linked')
  return linked
}

/** Why `lab.mjs shaders` is owed between two trees, or null where every program is handed over as it was */
export async function programsMoved (before, now, root, folder) {
  let here
  let then
  try {
    [then, here] = [await programsOf(before, root, folder, 'before'), await programsOf(now, root, folder, 'now')]
  } catch (error) {
    return `the programs could not be compared (${String(error.message ?? error).split('\n')[0]}), so they are built`
  }
  const had = new Set(then)
  const fresh = here.filter(program => !had.has(program)).length
  return fresh > 0 ? `${fresh} of the ${here.length} programs read otherwise than on master` : null
}

/** The files of `tree` outside src/ that `entries` import, they among them, followed from file to file */
export function scriptsFrom (tree, entries) {
  const seen = new Set()
  const walk = file => {
    if (seen.has(file) || file.startsWith('src/') || !fs.existsSync(path.join(tree, file))) return
    seen.add(file)
    for (const [, named] of fs.readFileSync(path.join(tree, file), 'utf8').matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
      const at = slashed(path.join(path.dirname(file), named))
      walk(/\.\w+$/.test(at) ? at : `${at}.js`)
    }
  }
  for (const entry of entries) walk(entry)
  return seen
}

/** The scripts a command of the lab runs: its browser and page, which holds every command, but of the others' only their names */
export const labScripts = (tree, command) => new Set(['scripts/lab.mjs', 'scripts/chrome.mjs', 'scripts/lab/page.js', ...scriptsFrom(tree, [`scripts/lab/${command}.js`]), ...(command === 'shaders' ? ['scripts/land_owes.mjs'] : [])])
