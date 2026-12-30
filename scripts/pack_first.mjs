#!/usr/bin/env node
// Packs the page's first script for the wire. `wrangler deploy` runs it (wrangler.jsonc, "build"), after the page is
// built; worker/site.mjs hands the packed files out under the script's own name.
//
// - Whole: its brotli at the highest level, a fifth smaller than what Cloudflare packs on its way out (<name>.br)
// - As a difference from a script the visitor's browser holds already (<name>.<that script's hash>.dcb, RFC 9842), some
//   40-100 KB instead of 700. The site is published twenty times a day, so nobody holds the last script: a browser
//   is given a **base**, the script of some earlier deploy, to hold beside its own. The page asks for the base
//   (`rel="compression-dictionary"`) AFTER_MS after its own script has come, as a difference from that script, and every
//   script to come is packed against it. A base that has fallen REBASE_BYTES behind gives way to this deploy's script; the
//   last BASES of them stay on the site for who comes back later. bases.json lists them, newest first, and the next
//   deploy takes them from the site itself: a build starts with an empty folder
//
//   node scripts/pack_first.mjs [dist] [the site's address]
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { brotliCompress, brotliDecompressSync, constants } from 'node:zlib'

const REBASE_BYTES = 100_000
// Some week of them at the pace the script changes; each costs a deploy one packing, 2-4 s of a core
const BASES = 7
// A link that stands in the page is fetched when the browser thinks itself idle, on a slow line before the script it is to
// be unpacked from has come: that visitor would leave with no base
const AFTER_MS = 3000
const TRIES = 6
const DCB_MAGIC = Buffer.from([0xff, 0x44, 0x43, 0x42])

const dist = process.argv[2] ?? 'dist'
const site = process.argv[3] ?? 'https://space.xn--c6t.net'
const folder = path.join(dist, 'assets')

const hashOf = text => createHash('sha256').update(text).digest()
const shortOf = text => hashOf(text).toString('hex').slice(0, 16)
const packing = promisify(brotliCompress)
const pack = (text, dictionary) => packing(text, {
  ...(dictionary && { dictionary }),
  params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: text.length }
})

// `text` as a difference from `from`, written beside `name`; a Node that packs with no dictionary, or a difference no
// smaller than the script, leaves no file and the visitor gets the script whole
async function packFrom (name, text, from, whole) {
  const packed = await pack(text, from)
  if (packed.length >= whole) return console.log(`${name}: no gain from ${shortOf(from)}`)
  if (!brotliDecompressSync(packed, { dictionary: from }).equals(text)) throw new Error(`${name} does not unpack from ${shortOf(from)}`)
  fs.writeFileSync(path.join(folder, `${name}.${shortOf(from)}.dcb`), Buffer.concat([DCB_MAGIC, hashOf(from), packed]))
  console.log(`${name}: ${packed.length} bytes from ${shortOf(from)}`)
  return packed.length
}

// A file of the site as it stands; null where it has none. Asked for again on a 404 too: for a minute and a half after a
// deploy some of Cloudflare's servers still answer with the deploy before it
async function live (name) {
  for (let tried = 0; tried < TRIES; tried++) {
    if (tried > 0) await delay(1500)
    try {
      const answer = await fetch(`${site}/${name}`)
      if (answer.ok) return Buffer.from(await answer.arrayBuffer())
      console.log(`${site}/${name}: ${answer.status}`)
    } catch (error) {
      console.log(`${site}/${name}: ${error.message}`)
    }
  }
  return null
}

// The bases the site holds. One out of reach, or with something else in their place, costs its visitors one whole script,
// never the deploy
async function liveBases () {
  const list = await live('bases.json')
  const bases = await Promise.all((list ? JSON.parse(list) : []).map(async short => {
    const packed = await live(`assets/first-${short}.base.br`)
    const text = packed && brotliDecompressSync(packed)
    if (text && shortOf(text) !== short) throw new Error(`the site's base ${short} is another file`)
    return text && { short, text, packed }
  }))
  return bases.filter(Boolean)
}

const scripts = fs.readdirSync(folder).filter(name => /^first-.*\.js$/.test(name))
if (scripts.length !== 1) throw new Error(`${scripts.length} first scripts in ${folder}: build the page anew`)
const [name] = scripts
const text = fs.readFileSync(path.join(folder, name))
const [packed, held] = await Promise.all([pack(text), liveBases().catch(error => {
  console.log(`the site's bases are not read, a new one starts: ${error.message}`)
  return []
})])
fs.writeFileSync(path.join(folder, `${name}.br`), packed)
console.log(`${name}: ${text.length} bytes, packed ${packed.length}`)

const behind = await Promise.all(held.map(base => packFrom(name, text, base.text, packed.length)))
const own = { short: shortOf(text), text, packed }
const bases = (behind[0] <= REBASE_BYTES ? held : [own, ...held.filter(({ short }) => short !== own.short)]).slice(0, BASES)
for (const base of bases) fs.writeFileSync(path.join(folder, `first-${base.short}.base.br`), base.packed)
fs.writeFileSync(path.join(dist, 'bases.json'), JSON.stringify(bases.map(({ short }) => short)))

const [base] = bases
await packFrom(`first-${base.short}.base`, base.text, text, base.packed.length)
const page = path.join(dist, 'index.html')
const html = fs.readFileSync(page, 'utf8').replace(/\s*<script data-base>.*?<\/script>/, '')
const ask = `document.querySelector('script[src^="/assets/first-"]').addEventListener('load',()=>setTimeout(()=>{const l=document.createElement('link');l.rel='compression-dictionary';l.crossOrigin='';l.href='/assets/first-${base.short}.base';document.head.append(l)},${AFTER_MS}))`
fs.writeFileSync(page, html.replace('</head>', () => `  <script data-base>${ask}</script>\n</head>`))
console.log(`base ${base.short}${base === own ? ', new' : ''}, of ${bases.length}`)
