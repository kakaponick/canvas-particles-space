#!/usr/bin/env node
// Packs the page's first script for the wire: beside dist/assets/first-<hash>.js, its brotli at the highest level, a fifth
// smaller than what Cloudflare packs on its way out. `wrangler deploy` runs it (wrangler.jsonc, "build"), after the
// page is built; worker/site.mjs hands the packed file out under the script's own name.
//
//   node scripts/pack_first.mjs [dist]
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { brotliCompressSync, constants } from 'node:zlib'

const folder = path.join(process.argv[2] ?? 'dist', 'assets')
const scripts = fs.readdirSync(folder).filter(name => /^first-.*\.js$/.test(name))
if (scripts.length === 0) throw new Error(`no first script in ${folder}: build the page first`)
for (const name of scripts) {
  const text = fs.readFileSync(path.join(folder, name))
  const packed = brotliCompressSync(text, {
    params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: text.length }
  })
  fs.writeFileSync(path.join(folder, `${name}.br`), packed)
  console.log(`${name}: ${text.length} bytes, packed ${packed.length}`)
}
