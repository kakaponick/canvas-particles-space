// The page's interface in a headless Chrome on this machine, with no scene behind it: the bar, the cards, the menus, the
// search and their words stand in some two seconds, where the page with its scene takes ten and the card besides. For
// pictures of the panels and for checks that press, type and measure them. It draws nothing, so it needs no pod, no
// SPACE_HERE and no turn.
//
//   node scripts/ui_page.mjs '<frames>' [--viewport 1440x900] [--touch] [--forced] [--reduced] [--scene] [--fresh]
//
// takes every frame in one browser, each into scratch/shots/<name>.png, and prints a JSON line a frame (ok, out, ms, errors:
// the page's own). <frames> is a JSON array, in the line or in a file:
//   name      the PNG's name
//   url       what follows the page's address, no leading slash (Git Bash rewrites one): "", "?preset=kerr"
//   storage   {"<localStorage key>": <value>}, laid before the page starts; a frame starts with nothing else stored.
//             A card kept open: {"deck-v1": {"open": ["camera"], "places": {"camera": {"dock": "left"}}}}
//   size      [width, height] of this frame alone
//   steps     in order: {"click": sel} {"hover": sel} {"press": "?" | "Control+z" | "Escape"} {"fill": [sel, text]}
//             {"wait": sel} {"gone": sel} {"sleep": ms} {"eval": "<expression>"} (window.space.set({...}))
//   region    a selector: the frame is what of that element stands in the window; or [x, y, width, height]
//
// What the page's parts answer to: [data-preset-in-use] the scene's name, [data-palette] the search, [data-hit] a line it
// found, [data-family="0".."6"] View to Image, then [data-category="<id>"] a row of its menu, [data-all-families] the menu
// of a narrow bar, [data-changed-button], [data-bench-button], [data-films-toggle], [data-main-menu-button] the main menu,
// [data-main-menu] it as it stands;
// [data-card="<id>"] a card: a category's id (settings_categories.ts), "changed", "bench", "controls"; in it
// [data-setting-key="<key>"] a row of a setting, [data-preset-id="<id>"] one of a preset.
//
// A check of its own is a script in scratch/, run from the worktree's root:
//
//   import { openUi } from '../scripts/ui_page.mjs'
//   const p = await openUi({ width: 1440, height: 900 })       every option: url, storage, touch, forced, reduced, scene, fresh, most
//   try {
//     await p.click('[data-family="2"]')                       a selector, or '(an expression giving an element)'
//     console.log(await p.evaluate('document.activeElement.textContent'), await p.box('[role="menu"]'))
//     await p.shot('menu')                                     scratch/shots/menu.png; a second argument is the region
//   } finally { await p.close() }
//
//   p.hover p.press p.fill p.step(<a step as above>) p.touch(sel, ms)  p.line(from, to, ms): the pointer straight from one
//   element to another at a hand's pace, since a click jumps over what lies between  p.size(w, h)  p.go(url, storage)
//   p.errors()  p.send(<DevTools command>, params)
//
// `most` seconds (60) after the start the browser is closed and the script ends with 124, its last step named: no
// `timeout` in front, which kills the script alone and leaves its browser and profile behind.
//
// --scene (`scene: true`) draws the scene too, some ten seconds a page, and asks SPACE_HERE=operator (CLAUDE.md): for what
// lies over the scene and follows it (the hints, the gizmo, a hole's handles), a film, a preset's still, a frame's cost.
//
// The page is this worktree's dev server (screen.mjs), started where none runs, and left running: the next call is faster,
// and `node scripts/screen.mjs stop` ends it. --fresh starts it again, after a change of tailwind.config.js, or where "the rows of the settings" never come after an edit (Vite then serves hosts.ts under a second address); after a rebase it does so itself.
import { Buffer } from 'node:buffer'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { openBrowser } from './chrome.mjs'
import { devServer } from './screen.mjs'

const SELF = fileURLToPath(import.meta.url)
const root = path.resolve(path.dirname(SELF), '..')
const OUT = path.join(root, 'scratch', 'shots')
const MOST_S = 60
const UP_MS = 45e3
const SELECTOR_MS = 5e3
// The longest a colour or a card takes to come (DESIGN.md, "Elevation & Depth")
const CALM_MS = 400
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

const KEYS = { Escape: 27, Enter: 13, Tab: 9, Backspace: 8, Delete: 46, Home: 36, End: 35, PageUp: 33, PageDown: 34, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, F10: 121, Space: 32 }
const CODES = { '?': 'Slash', '/': 'Slash', '\\': 'Backslash', '[': 'BracketLeft', ']': 'BracketRight', ',': 'Comma', '.': 'Period' }
const MODIFIERS = { Alt: 1, Control: 2, Meta: 4, Shift: 8 }

const one = selector => selector.startsWith('(') ? selector : `document.querySelector(${JSON.stringify(selector)})`

export async function openUi ({ width = 1440, height = 900, url = '', storage = {}, touch = false, forced = false, reduced = false, scene = false, fresh = false, most = MOST_S } = {}) {
  let at = 'the dev server'
  let browser = null
  const deadline = setTimeout(async () => {
    console.error(`ui_page: over ${most} s, at ${at}`)
    await browser?.close()
    process.exit(124)
  }, most * 1000)
  try {
    const port = await devServer(root, fresh)
    at = 'the browser'
    browser = await openBrowser({ width, height, draws: scene })
    const { send, evaluate } = browser
    await send('Page.enable')
    const size = (w, h) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch })
    await size(width, height)
    if (touch) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
    const features = [...(forced ? [{ name: 'forced-colors', value: 'active' }] : []), ...(reduced ? [{ name: 'prefers-reduced-motion', value: 'reduce' }] : [])]
    if (features.length > 0) await send('Emulation.setEmulatedMedia', { features })

    const until = async (what, expression, ms) => {
      at = what
      for (const from = Date.now(); Date.now() - from < ms;) {
        if (await evaluate(expression).catch(() => false)) return
        await sleep(30)
      }
      throw new Error(`not in ${ms / 1000} s: ${what}`)
    }
    // What a step did is drawn, and what it set moving has come to rest
    const calm = () => evaluate(`new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => {
      const moving = document.getAnimations().filter(one => one.effect?.getTiming().iterations !== Infinity).map(one => one.finished.catch(() => {}))
      Promise.race([Promise.all(moving), new Promise(over => setTimeout(over, ${CALM_MS}))]).then(() => requestAnimationFrame(() => done(true)))
    })))`)

    let laid = null
    let times = 0
    async function go (to = url, stored = storage) {
      const address = new URL(to, `http://127.0.0.1:${port}/`)
      if (!scene) {
        if (address.searchParams.has('film') || address.searchParams.has('live')) throw new Error('a film draws: ask for the scene (--scene, scene: true)')
        address.searchParams.set('noscene', '')
      }
      if (laid) await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: laid })
      const entries = Object.entries(stored).map(([key, value]) => [key, typeof value === 'string' ? value : JSON.stringify(value)])
      // Once an opening: a reload among the steps keeps what the page has stored since
      const { result } = await send('Page.addScriptToEvaluateOnNewDocument', {
        source: `if (sessionStorage.getItem('ui') !== '${++times}') { localStorage.clear(); sessionStorage.setItem('ui', '${times}'); for (const [key, value] of ${JSON.stringify(entries)}) localStorage.setItem(key, value) }
          window.uiErrors = []; addEventListener('error', event => window.uiErrors.push(String(event.message))); addEventListener('unhandledrejection', event => window.uiErrors.push(String(event.reason)));
          { const say = console.error; console.error = (...words) => { window.uiErrors.push(words.map(String).join(' ').slice(0, 300)); say(...words) } }`
      })
      laid = result?.identifier
      // From a blank page: an address that differs by its # alone would load nothing
      await send('Page.navigate', { url: 'about:blank' })
      await send('Page.navigate', { url: address.href })
      await until('the bar and the agent API', 'Boolean(window.space && document.querySelector("[data-deck-bar]"))', UP_MS)
      await until('the rows of the settings', 'import("/src/components/deck/hosts.ts").then(({ settingIndex }) => settingIndex().length > 0)', UP_MS)
      if (scene) await until('the scene', 'window.space.readout().openingOver && window.space.readout().fps > 0', UP_MS)
      await evaluate('document.fonts.ready.then(() => true)')
      await calm()
    }

    async function box (selector) {
      await until(selector, `${one(selector)} != null`, SELECTOR_MS)
      return evaluate(`(() => { const element = ${one(selector)}; element.scrollIntoView({ block: 'nearest', inline: 'nearest' }); const { x, y, width, height } = element.getBoundingClientRect(); return { x, y, width, height } })()`)
    }
    // What of an element stands in the window: a docked card is as tall as its rows, and past the window a picture is black
    async function inView (selector) {
      const rect = await box(selector)
      const window = await evaluate('({ width: innerWidth, height: innerHeight })')
      const [x, y] = [Math.max(rect.x, 0), Math.max(rect.y, 0)]
      const seen = { x, y, width: Math.min(rect.x + rect.width, window.width) - x, height: Math.min(rect.y + rect.height, window.height) - y }
      if (!(seen.width > 0 && seen.height > 0)) throw new Error(`${selector} stands outside the window`)
      return seen
    }
    async function middle (selector) {
      const { x, y, width: w, height: h } = await box(selector)
      if (!(w > 0 && h > 0)) throw new Error(`${selector} takes no room on the page`)
      return { x: x + w / 2, y: y + h / 2 }
    }
    const mouse = (type, spot, more = {}) => send('Input.dispatchMouseEvent', { type, ...spot, ...more })
    async function hover (selector) {
      await mouse('mouseMoved', await middle(selector))
      await calm()
    }
    async function finger (selector, ms = 0) {
      const spot = await middle(selector)
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [spot] })
      if (ms > 0) await sleep(ms)
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await calm()
    }
    async function click (selector) {
      if (touch) return finger(selector)
      const spot = await middle(selector)
      await mouse('mouseMoved', spot)
      await mouse('mousePressed', spot, { button: 'left', buttons: 1, clickCount: 1 })
      await mouse('mouseReleased', spot, { button: 'left', clickCount: 1 })
      await calm()
    }
    async function line (from, to, ms = 250) {
      const [start, end] = [await middle(from), await middle(to)]
      const moves = Math.max(Math.round(ms / 16), 1)
      for (let move = 0; move <= moves; move++) {
        await mouse('mouseMoved', { x: start.x + (end.x - start.x) * move / moves, y: start.y + (end.y - start.y) * move / moves })
        await sleep(12)
      }
      await calm()
    }
    async function press (chord) {
      const words = chord.length > 1 ? chord.split('+') : [chord]
      const name = words.pop()
      if (words.some(word => !(word in MODIFIERS)) || (name.length !== 1 && !(name in KEYS))) throw new Error(`no key ${chord}`)
      const key = name === 'Space' ? ' ' : name
      const modifiers = words.reduce((sum, word) => sum + MODIFIERS[word], /^[A-Z?<>+_|:"~!@#$%^&*(){}]$/.test(key) ? MODIFIERS.Shift : 0)
      const event = {
        key, modifiers, windowsVirtualKeyCode: KEYS[name] ?? (/^[a-z0-9]$/i.test(key) ? key.toUpperCase().charCodeAt(0) : 0),
        code: /^[a-z]$/i.test(key) ? `Key${key.toUpperCase()}` : /^\d$/.test(key) ? `Digit${key}` : CODES[key] ?? name
      }
      const text = key === 'Enter' ? '\r' : key.length === 1 && (modifiers & ~MODIFIERS.Shift) === 0 ? key : undefined
      await send('Input.dispatchKeyEvent', { type: text ? 'keyDown' : 'rawKeyDown', text, ...event })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', ...event })
      await calm()
    }
    async function fill (selector, text) {
      await box(selector)
      await evaluate(`(() => { const field = ${one(selector)}; field.focus(); field.select?.() })()`)
      await send('Input.insertText', { text })
      await calm()
    }
    async function step (what) {
      const [kind, value] = Object.entries(what)[0] ?? []
      at = JSON.stringify(what)
      if (kind === 'click') await click(value)
      else if (kind === 'hover') await hover(value)
      else if (kind === 'press') await press(value)
      else if (kind === 'fill') await fill(value[0], value[1])
      else if (kind === 'wait') await until(value, `${one(value)} != null`, SELECTOR_MS)
      else if (kind === 'gone') await until(`${value} gone`, `${one(value)} == null`, SELECTOR_MS)
      else if (kind === 'sleep') await sleep(value)
      else if (kind === 'eval') {
        await evaluate(`(async () => { await (${value}) })()`)
        await calm()
      } else throw new Error(`unknown step ${JSON.stringify(what)}`)
    }
    async function shot (name, region) {
      at = `the picture ${name}`
      const rect = Array.isArray(region) ? { x: region[0], y: region[1], width: region[2], height: region[3] } : region ? await inView(region) : null
      const answer = await send('Page.captureScreenshot', { format: 'png', ...(rect ? { clip: { scale: 1, ...rect } } : {}) })
      if (answer.error) throw new Error(answer.error.message)
      fs.mkdirSync(OUT, { recursive: true })
      const file = path.join(OUT, `${name}.png`)
      fs.writeFileSync(file, Buffer.from(answer.result.data, 'base64'))
      return file
    }
    const close = async () => {
      clearTimeout(deadline)
      await browser.close()
    }
    await go()
    return { send, evaluate, size, go, box, hover, click, touch: finger, line, press, fill, step, shot, calm, close, errors: () => evaluate('window.uiErrors') }
  } catch (error) {
    clearTimeout(deadline)
    await browser?.close()
    throw error
  }
}

async function main () {
  const words = process.argv.slice(2)
  const flag = name => { const index = words.indexOf(name); if (index >= 0) words.splice(index, 1); return index >= 0 }
  const [touch, forced, reduced, scene, fresh] = ['--touch', '--forced', '--reduced', '--scene', '--fresh'].map(flag)
  const at = words.indexOf('--viewport')
  const [width, height] = (at < 0 ? '1440x900' : words.splice(at, 2)[1] ?? '').split('x').map(Number)
  let frames
  try {
    if (!(width > 0 && height > 0)) throw new Error('--viewport is <width>x<height>')
    if (words.length !== 1) throw new Error('one word is asked: the frames')
    frames = JSON.parse(/^\s*\[/.test(words[0]) ? words[0] : fs.readFileSync(words[0], 'utf8'))
    for (const { name } of frames) if (!/^[\w.-]+$/.test(name ?? '')) throw new Error('a frame has a name of letters, digits, dots and dashes')
  } catch (error) {
    console.error(`${error.message}\nnode scripts/ui_page.mjs '[{"name":"bodies","steps":[{"click":"[data-family=\\"2\\"]"}]}]' [--viewport 1440x900] [--touch] [--scene]`)
    process.exit(4)
  }
  // The first frame opens the page, the others on the same one
  const [first] = frames
  let page
  try {
    page = await openUi({ width, height, url: first?.url, storage: first?.storage, touch, forced, reduced, scene, fresh, most: MOST_S + 15 * frames.length })
  } catch (error) {
    console.error(`ui_page: ${error.message}`)
    process.exit(2)
  }
  let missed = 0
  try {
    for (const [index, { name, url = '', storage = {}, size, steps = [], region }] of frames.entries()) {
      const began = Date.now()
      try {
        if (size || index > 0) await page.size(...(size ?? [width, height]))
        if (index > 0) await page.go(url, storage)
        for (const one of steps) await page.step(one)
        console.log(JSON.stringify({ ok: true, out: path.relative(root, await page.shot(name, region)).replaceAll(path.sep, '/'), ms: Date.now() - began, errors: await page.errors() }))
      } catch (error) {
        missed++
        console.log(JSON.stringify({ ok: false, name, error: error.message, ms: Date.now() - began }))
      }
    }
  } finally {
    await page.close()
  }
  process.exitCode = missed > 0 ? 2 : 0
}

if (process.argv[1] && path.resolve(process.argv[1]) === SELF) await main()
