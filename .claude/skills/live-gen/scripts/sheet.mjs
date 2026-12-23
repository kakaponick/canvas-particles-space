// Takes one picture from the page and leaves: liveGen.sheet() of player.js posts the stages it showed here.
//
//   node .claude/skills/live-gen/scripts/sheet.mjs [scratch/live-gen.jpg]
//
// Started in the background before the page is asked for the sheet; prints the picture's path once it is written
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const to = path.resolve(root, process.argv[2] ?? 'scratch/live-gen.jpg')
const PORT = 5198
const WAIT_MS = 40000

setTimeout(() => { console.log('no sheet came'); process.exit(1) }, WAIT_MS)
http.createServer((request, answer) => {
  const parts = []
  request.on('data', part => parts.push(part))
  request.on('end', () => {
    answer.writeHead(204).end()
    if (request.method !== 'POST') return
    fs.writeFileSync(to, Buffer.concat(parts))
    console.log(to)
    setTimeout(() => process.exit(0), 100)
  })
}).listen(PORT, '127.0.0.1')
