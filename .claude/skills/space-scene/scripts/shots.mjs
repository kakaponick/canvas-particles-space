#!/usr/bin/env node
// A set of stills in one call: scenes by variants, each beside the page before the change, with the differences in numbers
// and one sheet. It goes to a pod by itself, as space.mjs does; run it from the checkout's root.
//
//   node .claude/skills/space-scene/scripts/shots.mjs <list.json> <folder> [--pods <pod>,<pod>,...]
//
// The list, a file of scratch/:
//   {
//     "scenes": [
//       { "film": "scratch/rim.json", "at": 1.5 },                       a film's file, .json or .js (with its "input")
//       { "preset": "kerr", "at": 1, "name": "pole", "settings": { "cameraPitch": 80 } }      or a preset and what it changes
//     ],
//     "variants": [{}, { "gravityInertia": 0.5 }, { "gravityInertia": 0.9 }],     settings each scene is drawn with; {} is as it is
//     "base": true,         each is drawn by the page before the change too: the commit the branch left master at
//     "width": 960          of a preset's still; a film keeps its own size
//   }
//
// - <folder> gets a PNG a still, <scene>-<variant>.png and <scene>-<variant>-base.png, and sheet.png: a row a scene, a
//   column a variant, the page before the change left of the page now.
// - A line a pair says "the same bytes", or the widest difference in levels of 255, the mean, and the share of pixels
//   that differ: each still against its own of the page before, and each variant against the first.
// - --pods shares the scenes among pods, a scene's stills on one, since two cards draw other bytes: sheet-1.png, ...
// - A scene's "settings" are rounded to their sliders' steps (Move In's is 0.1 of a radius), and stills over finer ones come out the same
//   bytes: give the exact value in a film's file as a track of one key, { "tracks": { "cameraMoveIn": [[0, -0.0205]] } }.
// - A guess dies cheapest small: try it at "width": 480 and on two scenes, and draw the whole set for the one that is left.
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import readline from 'node:readline'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readPng, writePng } from '../../../../scripts/png.mjs'
import { podFirst } from '../../../../scripts/pod_first.mjs'
import { inQueue } from '../../../../scripts/turn.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..')
const TILE = 480
const GAP = 6
const USAGE = 'node .claude/skills/space-scene/scripts/shots.mjs <list.json> <folder> [--pods <pod>,<pod>,...]'
const stop = text => { console.error(text); process.exit(2) }

const words = process.argv.slice(2)
const option = name => { const at = words.indexOf(name); return at < 0 ? undefined : words.splice(at, 2)[1] }
const pods = option('--pods')?.split(',').filter(Boolean)
const part = option('--part')?.split('/').map(Number)
const [listFile, folder] = words
if (!listFile || !folder || words.length > 2) stop(USAGE)
let list
try { list = JSON.parse(fs.readFileSync(listFile, 'utf8')) } catch (error) { stop(`${listFile}: ${error.message}`) }
const variants = list.variants ?? [{}]
if (!Array.isArray(list.scenes) || list.scenes.length === 0 || !Array.isArray(variants) || variants.length === 0) stop(`${listFile} takes "scenes", a list of at least one, and "variants", a list of settings\n${USAGE}`)
const plain = text => String(text).replaceAll(/[^\w.=-]+/g, '_').slice(0, 60)
const sceneNames = list.scenes.map((scene, at) => plain(scene.name ?? scene.preset ?? path.basename(String(scene.film), path.extname(String(scene.film)))) || `scene${at + 1}`)
const variantNames = variants.map(patch => plain(Object.entries(patch).map(([key, value]) => `${key}=${value}`).join('_')) || 'as_it_is')
for (const names of [sceneNames, variantNames]) names.forEach((name, at) => { if (names.indexOf(name) !== at) names[at] = `${name}-${at + 1}` })
for (const scene of list.scenes) {
  if (!scene.film === !scene.preset) stop(`a scene names a "film" or a "preset": ${JSON.stringify(scene)}`)
  if (!(scene.at >= 0)) stop(`a scene says its second, "at": ${JSON.stringify(scene)}`)
  if (scene.film && !fs.existsSync(scene.film)) stop(`no film at ${scene.film}`)
}

if (pods?.length > 1 && process.platform !== 'linux') {
  const parts = Math.min(pods.length, list.scenes.length)
  const codes = await Promise.all(pods.slice(0, parts).map((pod, at) => new Promise(resolve => {
    spawn(process.execPath, [fileURLToPath(import.meta.url), listFile, folder, '--part', `${at + 1}/${parts}`], { cwd: process.cwd(), stdio: 'inherit', env: { ...process.env, SPACE_POD: pod } }).once('close', resolve)
  })))
  process.exit(codes.find(code => code !== 0) ?? 0)
}
if (pods?.length === 1) process.env.SPACE_POD = pods[0]
podFirst(import.meta.url, { base: list.base === true, back: [folder], reads: list.scenes.flatMap(scene => scene.film ? [scene.film] : []) })

// ---- On the pod ----

function server (dist) {
  const child = spawn(process.execPath, [path.join(root, 'mcp', 'space_mcp.mjs')], { cwd: root, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, SPACE_DIST: dist, ...(process.env.SPACE_COLD ? {} : { SPACE_WARM: '1' }) } })
  const waiting = new Map()
  // The two pages' servers wait for each other's drawing all along: that is not told
  readline.createInterface({ input: child.stderr }).on('line', line => { if (!inQueue(line) && !/^waiting for |^the turn came after/.test(line)) console.error(line) })
  readline.createInterface({ input: child.stdout }).on('line', line => { const { id, result, error } = JSON.parse(line); waiting.get(id)?.(result ?? { isError: true, content: [{ type: 'text', text: error.message }] }); waiting.delete(id) })
  const gone = new Promise(resolve => child.once('exit', resolve))
  void gone.then(() => { for (const answer of waiting.values()) answer({ isError: true, content: [{ type: 'text', text: 'the film server stopped' }] }) })
  let id = 0
  return {
    call: (name, args) => new Promise(resolve => { waiting.set(++id, resolve); child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })}\n`) }),
    close: () => { child.stdin.end(); return gone }
  }
}
const textOf = answer => answer.content.filter(one => one.type === 'text').map(one => one.text).join('\n')

// A scene as the JSON of a film: a script is played once, and its film is then patched as a JSON one is
async function filmOf (scene, server) {
  if (scene.preset) return { duration: Math.max(1, scene.at + 0.5), width: list.width ?? 960, height: Math.round((list.width ?? 960) * 9 / 16 / 4) * 4, preset: scene.preset, settings: { ...scene.settings } }
  let film
  if (/\.[cm]?js$/i.test(scene.film)) {
    const out = path.join(os.tmpdir(), `shots-${crypto.randomUUID()}.json`)
    const answer = await server.call('space_check', { script: fs.readFileSync(scene.film, 'utf8'), ...(scene.input ? { input: scene.input } : {}), out })
    if (answer.isError) throw new Error(textOf(answer))
    film = JSON.parse(fs.readFileSync(out, 'utf8'))
    fs.rmSync(out)
  } else film = JSON.parse(fs.readFileSync(scene.film, 'utf8'))
  if (film.clips) throw new Error('a reel is drawn a clip at a time: name the clip\'s film')
  return { ...film, settings: { ...film.settings, ...scene.settings } }
}
const patched = (film, { preset, seed, ...settings }) => ({ ...film, ...(preset === undefined ? {} : { preset }), ...(seed === undefined ? {} : { seed }), settings: { ...film.settings, ...settings } })

function apart (a, b) {
  if (a.bytes.equals(b.bytes)) return 'the same bytes'
  if (a.picture.width !== b.picture.width || a.picture.height !== b.picture.height) return 'another size'
  const [one, other] = [a.picture.rgba, b.picture.rgba]
  let most = 0
  let sum = 0
  let pixels = 0
  for (let at = 0; at < one.length; at += 4) {
    const by = Math.max(Math.abs(one[at] - other[at]), Math.abs(one[at + 1] - other[at + 1]), Math.abs(one[at + 2] - other[at + 2]))
    if (by === 0) continue
    pixels++
    sum += by
    if (by > most) most = by
  }
  const all = one.length / 4
  return most === 0 ? 'the same pixels' : `${most} levels at most, ${(sum / all).toFixed(3)} in the mean, ${(100 * pixels / all).toFixed(pixels / all < 0.001 ? 3 : 1)}% of the pixels differ`
}

// The mean of the pixels a tile's pixel covers
function shrunk ({ width, height, rgba }) {
  const by = Math.max(1, Math.ceil(width / TILE))
  const [wide, tall] = [Math.floor(width / by), Math.floor(height / by)]
  const out = new Uint8Array(wide * tall * 4)
  for (let y = 0; y < tall; y++) for (let x = 0; x < wide; x++) for (let k = 0; k < 4; k++) {
    let sum = 0
    for (let j = 0; j < by; j++) for (let i = 0; i < by; i++) sum += rgba[((y * by + j) * width + x * by + i) * 4 + k]
    out[(y * wide + x) * 4 + k] = sum / (by * by)
  }
  return { width: wide, height: tall, rgba: out }
}
function sheetOf (rows) {
  const columns = Math.max(...rows.map(row => row.length))
  const wide = Array.from({ length: columns }, (_, at) => Math.max(1, ...rows.map(row => row[at]?.width ?? 1)))
  const tall = rows.map(row => Math.max(1, ...row.map(one => one?.height ?? 1)))
  const width = wide.reduce((sum, one) => sum + one + GAP, GAP)
  const height = tall.reduce((sum, one) => sum + one + GAP, GAP)
  const rgba = new Uint8Array(width * height * 4).fill(96)
  for (let at = 3; at < rgba.length; at += 4) rgba[at] = 255
  let top = GAP
  rows.forEach((row, y) => {
    let left = GAP
    row.forEach((one, x) => {
      if (one) for (let line = 0; line < one.height; line++) rgba.set(one.rgba.subarray(line * one.width * 4, (line + 1) * one.width * 4), ((top + line) * width + left) * 4)
      left += wide[x] + GAP
    })
    top += tall[y] + GAP
  })
  return { width, height, rgba }
}

const mine = list.scenes.map((scene, at) => ({ scene, name: sceneNames[at] })).filter((_, at) => !part || at % part[1] === part[0] - 1)
const pages = [...(list.base === true ? [{ name: 'base', dist: process.env.SPACE_DIST_BASE }] : []), { name: 'now', dist: process.env.SPACE_DIST ?? path.join(root, 'dist') }]
if (pages.some(page => !page.dist)) stop('the page before the change is not there: it comes with run --base-page')
for (const page of pages) page.server = server(page.dist)
fs.mkdirSync(folder, { recursive: true })
let failed = 0
try {
  const drawn = new Map()
  // Each page's stills in their order, the pages side by side: they take turns at the card
  await Promise.all(pages.map(async page => {
    for (const { scene, name } of mine) {
      let film
      try { film = await filmOf(scene, page.server) } catch (error) { failed++; console.log(`FAILED ${name}, ${page.name}: ${error.message}`); continue }
      for (const [at, patch] of variants.entries()) {
        const answer = await page.server.call('space_preview', { film: patched(film, patch), at: [scene.at], still: true, exact: true })
        if (answer.isError) { failed++; console.log(`FAILED ${name}, ${variantNames[at]}, ${page.name}: ${textOf(answer)}`); continue }
        const bytes = Buffer.from(answer.content.find(one => one.type === 'image').data, 'base64')
        const file = path.join(folder, `${name}-${variantNames[at]}${page.name === 'base' ? '-base' : ''}.png`)
        fs.writeFileSync(file, bytes)
        drawn.set(`${name} ${at} ${page.name}`, { bytes, picture: readPng(bytes) })
      }
    }
  }))
  for (const { name } of mine) {
    const of = (at, page) => drawn.get(`${name} ${at} ${page}`)
    for (const at of variants.keys()) {
      const now = of(at, 'now')
      const told = []
      if (now && of(at, 'base')) told.push(`before the change: ${apart(now, of(at, 'base'))}`)
      if (now && at > 0 && of(0, 'now')) told.push(`${variantNames[0]}: ${apart(now, of(0, 'now'))}`)
      if (told.length > 0) console.log(`${name}, ${variantNames[at]}, against ${told.join('; against ')}`)
    }
  }
  const rows = mine.map(({ name }) => [...variants.keys()].flatMap(at => pages.map(page => drawn.get(`${name} ${at} ${page.name}`))).map(one => one && shrunk(one.picture)))
  if (drawn.size > 0) {
    const sheet = path.join(folder, part ? `sheet-${part[0]}.png` : 'sheet.png')
    fs.writeFileSync(sheet, writePng(sheetOf(rows)))
    console.log(`${drawn.size} stills and ${sheet}: rows ${mine.map(one => one.name).join(', ')}; columns ${variantNames.flatMap(name => pages.map(page => pages.length > 1 ? `${name} ${page.name}` : name)).join(', ')}`)
  }
} finally {
  await Promise.all(pages.map(page => page.server.close()))
}
process.exitCode = failed > 0 ? 1 : 0
