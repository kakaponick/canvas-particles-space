#!/usr/bin/env node
// Two folders of shader sources compared with every name put back: what proves that a change which only
// names what a shader reads (a packed uniform's component, u_ride_share for u_ride.x) hands the driver the
// code it had. A name is a #define the driver's preprocessor puts back before it compiles, so a text given
// names is a new text and the same code.
//
//   node scripts/names_back.mjs <before> <after>
//
// The folders are what the shader scripts write: `node scripts/shader_hash.mjs --dump <dir>`, `node
// scripts/step_hash.mjs --text` (copy step_hash/ of the temporary folder before the next run writes over
// it) or `node scripts/gl_calls.mjs --sources <dir>`, run in the checkout before the change and after it.
// A file is paired with the file of its name in the other folder; one whose name is in one folder alone (the
// sources of gl_calls.mjs are named by their hash) with the text of the other folder that is the same code,
// or else the nearest by the lines the two share.
//
// Put back: comments out; each object-like #define replaced where it is used and its line dropped (a name
// for another name included); rgba members read as xyzw; a swizzle of a swizzle composed (u_frame.xy.y is
// u_frame.y, which a vector's name read by one member gives); spaces collapsed and empty lines dropped.
//
// A line to each file: `same text`, `same code` (the same once the names are back), `same lines` (the same
// lines in another order, a declaration moved: the lines are listed), or `DIFFERS` with the lines that
// stand in one text alone, - before and + after. Then a line for all of them. It exits 1 when one differs.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'

const LETTER = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3 }
const XYZW = 'xyzw'

// The lines of a shader as the compiler is handed them, its names put back
function namesBack (source) {
  const defines = new Map()
  const kept = []
  for (const raw of source.replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const line = raw.replace(/\/\/.*$/, '')
    const define = /^\s*#define\s+([A-Za-z_]\w*)(\s+(.*))?$/.exec(line)
    if (define) {
      defines.set(define[1], (define[3] ?? '').trim())
      continue
    }
    kept.push(line)
  }
  let text = kept.join('\n')
  if (defines.size > 0) {
    const pattern = new RegExp(`\\b(${[...defines.keys()].join('|')})\\b`, 'g')
    for (let pass = 0; pass < 8; pass++) {
      const next = text.replace(pattern, name => defines.get(name))
      if (next === text) break
      text = next
    }
  }
  text = text.replace(/\.([rgba]{1,4})\b/g, (_, members) => `.${[...members].map(c => XYZW[LETTER[c]]).join('')}`)
  for (let pass = 0; pass < 4; pass++) {
    const next = text.replace(/\.([xyzw]{1,4})\.([xyzw]{1,4})\b/g, (_, first, then) => `.${[...then].map(c => first[LETTER[c]]).join('')}`)
    if (next === text) break
    text = next
  }
  return text.split('\n').map(line => line.trim().replace(/\s+/g, ' ')).filter(line => line !== '')
}

// The lines of a alone (-) and of b alone (+), by their longest common run
function diff (a, b) {
  const table = Array.from({ length: a.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) table[i][j] = a[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
  }
  const out = []
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) out.push(`- ${a[i++]}`)
    else out.push(`+ ${b[j++]}`)
  }
  while (i < a.length) out.push(`- ${a[i++]}`)
  while (j < b.length) out.push(`+ ${b[j++]}`)
  return out
}

const [beforeDir, afterDir, ...rest] = process.argv.slice(2)
if (!beforeDir || !afterDir || rest.length > 0) {
  console.error('node scripts/names_back.mjs <before> <after>')
  process.exit(1)
}
const read = dir => new Map(fs.readdirSync(dir).filter(name => name.endsWith('.glsl')).sort()
  .map(name => [name, fs.readFileSync(path.join(dir, name), 'utf8')]))
const before = read(beforeDir)
const after = read(afterDir)
const beforeCode = new Map([...before].map(([name, text]) => [name, namesBack(text)]))
const byCode = new Map([...beforeCode].map(([name, lines]) => [lines.join('\n'), name]))

let same = 0
let differ = 0
let lines = 0
const paired = new Set()
for (const [name, text] of after) {
  const code = namesBack(text)
  lines += code.length
  // Its pair: the file of its name, or the text that is the same code, or the nearest
  let other = before.has(name) ? name : byCode.get(code.join('\n'))
  if (!other) {
    let most = -1
    for (const [candidate, candidateCode] of beforeCode) {
      const held = new Set(candidateCode)
      const shared = code.filter(line => held.has(line)).length
      if (shared > most) {
        most = shared
        other = candidate
      }
    }
  }
  const against = other === name ? '' : ` against ${other}`
  if (!other) {
    differ++
    console.log(`DIFFERS     ${name}: nothing before to set it against`)
    continue
  }
  paired.add(other)
  const was = beforeCode.get(other)
  const lineCount = String(code.length).padStart(5)
  if (before.get(other) === text) {
    same++
    console.log(`same text   ${lineCount} lines  ${name}${against}`)
  } else if (was.join('\n') === code.join('\n')) {
    same++
    console.log(`same code   ${lineCount} lines  ${name}${against}`)
  } else if ([...was].sort().join('\n') === [...code].sort().join('\n')) {
    same++
    const moved = diff(was, code).filter(line => line.startsWith('+ ')).map(line => line.slice(2))
    console.log(`same lines  ${lineCount} lines  ${name}${against}, ${moved.length} moved:`)
    for (const line of moved) console.log(`    ${line}`)
  } else {
    differ++
    const lost = diff(was, code)
    console.log(`DIFFERS     ${name}${against}: ${lost.length} lines`)
    for (const line of lost) console.log(`    ${line}`)
  }
}
for (const name of before.keys()) if (!paired.has(name)) console.log(`before alone ${name}`)
console.log(`${same} of ${after.size} the same once the names are back, ${differ} differ; ${lines} lines after`)
if (differ > 0) process.exitCode = 1
