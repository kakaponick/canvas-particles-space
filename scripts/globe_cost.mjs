#!/usr/bin/env node
// What a film's globe costs the graphics card a frame, milliseconds: its own draw (film_globe.ts), at the film's size, on a
// rented pod (pod_first.mjs).
//
//   node scripts/globe_cost.mjs <film.js|film.json>[@<second>][=<dist>] ... [--rounds 3]
//
// Each film's frame at the second (0) is drawn as a still. In that frame's call the globe's draw is made again, 41 times and
// once, each run waited for by reading a pixel back, and the difference over 40 is a draw with the wait taken out; the median
// of nine such is a round's number. A draw of over 40 ms is made fewer times, for a run of a second and a half at most: the
// browser takes a card that is silent for ten seconds for a dead one and ends the context, which the script tells as an error.
// The films take turns round by round, so a card that slows down slows all of them: two films are compared inside one call
// alone. The clouds' own passes (globe_clouds_lay.ts), laid before that draw, are not in it.
// The page is the one the pod built for this checkout (SPACE_DIST), or dist/. =<dist> draws the film by another build: a folder
// of the pod that an earlier command built there, from a checkout of the other commit (`node scripts/pod.mjs run --no-page --
// pnpm exec vite build --outDir /w/<name>`). A path of the pod's own goes there only by `node scripts/pod.mjs run --with <film> --
// node scripts/globe_cost.mjs <film> <film>=/w/<name>`.
import { createServer } from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { openBrowser } from './chrome.mjs'
import { podFirst } from './pod_first.mjs'

const args = process.argv.slice(2)
const option = name => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const films = args.filter((word, at) => !word.startsWith('--') && !args[at - 1]?.startsWith('--'))
const rounds = Number(option('--rounds') ?? 3)
if (films.length === 0 || !(rounds >= 1)) {
  console.error('node scripts/globe_cost.mjs <film.js|film.json>[@<second>][=<dist>] ... [--rounds 3]')
  process.exit(1)
}
// A film git ignores (scratch/) goes along by its name alone, which its second is no part of
process.env.SPACE_POD_WITH = [process.env.SPACE_POD_WITH, ...films.map(word => word.replace(/(@[\d.]+)?(=.+)?$/, ''))].filter(Boolean).join(',')
podFirst(import.meta.url)

const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.woff2': 'font/woff2'
}
const isFile = file => fs.existsSync(file) && fs.statSync(file).isFile()

// Put into the page before its own scripts: the globe's program is the one that holds u_nearBox
const TIMER = `(() => {
  const P = WebGL2RenderingContext.prototype
  const sourceOf = new WeakMap()
  const textOf = new WeakMap()
  let program = null
  window.globeCost = []
  const wrap = (name, make) => { P[name] = make(P[name]) }
  wrap('shaderSource', original => function (shader, source) { sourceOf.set(shader, source); return original.call(this, shader, source) })
  wrap('attachShader', original => function (to, shader) { textOf.set(to, (textOf.get(to) ?? '') + sourceOf.get(shader)); return original.call(this, to, shader) })
  wrap('useProgram', original => function (used) { program = used; return original.call(this, used) })
  wrap('drawArrays', original => function (mode, first, count) {
    original.call(this, mode, first, count)
    if (!(textOf.get(program) ?? '').includes('u_nearBox')) return
    const pixel = new Uint8Array(4)
    const drawn = times => {
      const start = performance.now()
      for (let i = 0; i < times; i++) original.call(this, mode, first, count)
      this.readPixels(0, 0, 1, 1, this.RGBA, this.UNSIGNED_BYTE, pixel)
      return performance.now() - start
    }
    // The first draws wake the card, the next tells how many a run holds
    drawn(2)
    const more = Math.max(1, Math.min(40, Math.floor(1500 / drawn(1))))
    drawn(more >> 1)
    const each = Array.from({ length: 9 }, () => (drawn(more + 1) - drawn(1)) / more).sort((a, b) => a - b)
    window.globeCost.push({ ms: each[4], size: this.canvas.width + 'x' + this.canvas.height, lost: this.isContextLost() })
  })
})()`

const jobs = films.map(word => {
  const [, file, second, dist] = /^(.*?)(?:@([\d.]+))?(?:=(.+))?$/.exec(word)
  const text = fs.readFileSync(file, 'utf8')
  return { name: word, dist: dist ?? process.env.SPACE_DIST ?? 'dist', film: file.endsWith('.json') ? text : JSON.stringify(text), second: Number(second ?? 0), ms: [], size: '' }
})
for (const { dist } of jobs) {
  if (!isFile(path.join(dist, 'index.html'))) throw new Error(`${dist} has no index.html; run pnpm build`)
}
let card = ''
for (let round = 0; round < rounds; round++) {
  for (const job of jobs) {
    // The page's own files, and the films' pictures by their paths in the checkout
    const server = createServer((request, response) => {
      const name = decodeURIComponent(new URL(request.url, 'http://x').pathname)
      const file = [path.join(job.dist, name), path.join('.', name)].find(isFile) ?? path.join(job.dist, 'index.html')
      response.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
      fs.createReadStream(file).pipe(response)
    })
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
    const page = await openBrowser()
    try {
      await page.send('Page.enable')
      await page.send('Page.addScriptToEvaluateOnNewDocument', { source: TIMER })
      await page.send('Page.navigate', { url: `http://127.0.0.1:${server.address().port}/?agent` })
      const until = Date.now() + 60000
      while (!await page.evaluate('Boolean(window.space?.film?.preview)').catch(() => false)) {
        if (Date.now() > until) throw new Error(`the page of ${job.dist} did not come up in a minute`)
        await new Promise(resolve => setTimeout(resolve, 200))
      }
      await page.evaluate(`window.space.film.preview(${job.film}, { still: true, at: [${job.second}] }).then(() => 1)`)
      const told = await page.evaluate('window.globeCost')
      if (told.length === 0) throw new Error(`${job.name} draws no globe at ${job.second} s`)
      if (told.some(one => one.lost || !(one.ms > 0))) throw new Error(`${job.name}: the card's context was lost while the globe was drawn, and no time was taken: a smaller frame or a lower \`fine\``)
      // A frame with several globes costs all of them
      job.ms.push(told.reduce((sum, one) => sum + one.ms, 0))
      job.size = told[0].size
      card ||= await page.evaluate(`(() => {
        const gl = document.createElement('canvas').getContext('webgl2')
        const told = gl.getExtension('WEBGL_debug_renderer_info')
        return gl.getParameter(told ? told.UNMASKED_RENDERER_WEBGL : gl.RENDERER)
      })()`)
    } finally {
      await page.close()
      server.close()
    }
  }
}
console.log(card)
for (const { name, size, ms } of jobs) console.log(`${name}: ${ms.map(one => one.toFixed(2)).join(', ')} ms at ${size}`)
console.log(`VERDICT ${jobs.map(({ name, ms }) => `${name} ${[...ms].sort((a, b) => a - b)[ms.length >> 1].toFixed(2)} ms`).join('; ')}`)
