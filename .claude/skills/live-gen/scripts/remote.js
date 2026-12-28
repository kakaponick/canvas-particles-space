// A show the viewer turns by hand: a panel over the open page with back, again, next and the list of every scene, for a show
// told whole beforehand. Loaded from the dev server into the page after a module that holds the stages:
//
//   const { remote } = await import('/.claude/skills/live-gen/scripts/remote.js?' + Date.now()); await remote(parts)
//
// `parts` is ({ flow, cam, k, star }) => [{ title, about, stages }], the stages player.js's own, `about` what the part shows.
// - Any scene is opened at once: what the scenes before it leave is worked out from the stages and set before its `pre`, so it looks
//   as it does in turn. The camera flies on from where it is.
// - A scene plays once and then lives on till the viewer turns it; "one after another" turns them by itself.
// - A scene whose shaders were not built in its first half plays once more by itself.
// - After a reload of the page the same line comes back to the scene it stood on.
import { FILM_SETTING_KEYS } from '/src/lib/simulation_presets.ts'

const KEY = 'live-gen-remote'
const LOST_MS = 60 * 60 * 1000
const STEERED = new Set(['see', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraZoom', 'cameraSpin', 'cameraMoveIn', 'cameraMoveRight', 'cameraMoveUp', 'blackHoleSize'])
const goal = v => Array.isArray(v) ? v[2] : v !== null && typeof v === 'object' ? v.keys[v.keys.length - 1][1] : v
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const STYLE = `
  .lg { position: fixed; left: 1rem; bottom: 1rem; z-index: 60; width: min(24rem, calc(100vw - 2rem)); font: 400 .8125rem/1.25rem 'Noto Sans', sans-serif; color: hsl(43 14% 90%); }
  .lg * { box-sizing: border-box; }
  .lg-box { background: hsl(0 0% 7% / .94); border: 1px solid hsl(0 0% 30%); }
  .lg-list { max-height: min(26rem, calc(100vh - 16rem)); overflow-y: auto; overscroll-behavior: contain; margin-bottom: .5rem; padding: .25rem 0; }
  .lg-list h3 { margin: 0; padding: .625rem .75rem .125rem; font-size: .8125rem; font-weight: 600; }
  .lg-list p { margin: 0; padding: 0 .75rem .25rem; }
  .lg-list button { display: grid; grid-template-columns: 1.75rem 1fr; width: 100%; min-height: 2rem; padding: .375rem .75rem; text-align: left; align-items: start; }
  .lg-num, .lg-dim, .lg-list p { color: hsl(43 4% 65%); font-size: .75rem; }
  .lg-num { font-family: 'Geist Mono', monospace; font-variant-numeric: tabular-nums; }
  .lg button { appearance: none; border: 0; background: none; color: inherit; font: inherit; cursor: pointer; }
  .lg button:hover:not(:disabled) { background: hsl(0 0% 14%); }
  .lg button:focus-visible { outline: 2px solid hsl(43 14% 90%); outline-offset: -2px; }
  .lg button:disabled { color: hsl(43 4% 45%); cursor: default; }
  .lg-list button[aria-current] { background: hsl(43 14% 90%); color: hsl(0 0% 4.3%); }
  .lg-list button[aria-current] .lg-num { color: inherit; }
  .lg-head { display: flex; align-items: center; min-height: 2.25rem; padding-left: .75rem; gap: .5rem; border-bottom: 1px solid hsl(0 0% 20%); }
  .lg-head .lg-dim { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .lg-head button { min-width: 2.25rem; height: 2.25rem; padding: 0 .625rem; }
  .lg-now { padding: .625rem .75rem .5rem; }
  .lg-name { font-size: .9375rem; font-weight: 600; min-height: 2.5rem; }
  .lg-state { min-height: 1.25rem; }
  .lg-run { height: 2px; background: hsl(0 0% 20%); }
  .lg-run i { display: block; height: 100%; width: 100%; transform-origin: 0 50%; transform: scaleX(0); background: hsl(43 14% 90%); }
  .lg-turn { display: grid; grid-template-columns: 1fr 1fr 1.4fr; }
  .lg-turn button { min-height: 2.75rem; border-right: 1px solid hsl(0 0% 20%); }
  .lg-turn button:last-child { border-right: 0; background: hsl(43 14% 90%); color: hsl(0 0% 4.3%); font-weight: 600; }
  .lg-turn button:last-child:hover:not(:disabled) { background: hsl(43 14% 80%); }
  .lg-turn button:last-child:disabled { background: hsl(0 0% 14%); }
  .lg-foot { display: flex; justify-content: space-between; border-top: 1px solid hsl(0 0% 20%); }
  .lg-foot button { min-height: 2.25rem; padding: 0 .75rem; }
  .lg-foot [role=switch]::before { content: ''; display: inline-block; width: .625rem; height: .625rem; margin-right: .5rem; border: 1px solid currentColor; }
  .lg-foot [role=switch][aria-checked=true]::before { background: currentColor; }
  .lg[data-small] { width: auto; }
  .lg[data-small] .lg-now, .lg[data-small] .lg-foot, .lg[data-small] .lg-list, .lg[data-small] .lg-again { display: none; }
  .lg[data-small] .lg-turn { grid-template-columns: 1fr 1fr; }
  .lg[data-small] .lg-turn button { padding: 0 1rem; }
`

const make = (tag, props = {}, ...inside) => {
  const node = document.createElement(tag)
  for (const [key, v] of Object.entries(props)) key.startsWith('on') ? node.addEventListener(key.slice(2), v) : node.setAttribute(key, v)
  node.append(...inside)
  return node
}

export async function remote (parts) {
  window.liveGenRemote?.close()
  const s = window.space
  const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  const back = kept && Date.now() - kept.when < LOST_MS ? kept : null
  await import('/.claude/skills/live-gen/scripts/player.js?' + Date.now())
  const player = () => window.liveGen
  const told = parts(player())
  const scenes = told.flatMap(part => part.stages.map(stage => ({ stage, part })))
  const read = () => s.get([...FILM_SETTING_KEYS])
  // What the page holds before the first scene, the player's opening look with it, and what each scene leaves behind it
  const base = back?.base ?? { ...read(), ...player().plan().ends }
  const before = i => scenes.slice(0, i).reduce((held, { stage }) => ({ ...held, ...stage.pre, ...Object.fromEntries(Object.entries(stage.to).map(([key, v]) => [key, goal(v)])) }), base)

  let at = -1
  let auto = back?.auto ?? false
  // Counted on from the names a player before this one told: a name told twice is REJECTED
  let takes = Math.max(0, ...player().plan().told.map(x => Number(x.split(' · ').pop()) || 0))
  let name = null
  let began = false
  let unbuilt = false
  let again = false
  const save = () => localStorage.setItem(KEY, JSON.stringify({ when: Date.now(), at, auto, base }))

  function open (i, once = false) {
    if (i < 0 || i >= scenes.length) return
    const { stage } = scenes[i]
    const now = read()
    const from = Object.fromEntries(Object.entries(before(i)).filter(([key, v]) => !STEERED.has(key) && !same(v, now[key])))
    name = `${stage.name} · ${++takes}`
    const [line] = player().tell([{ ...stage, from, name }], 'instead')
    if (line.includes(': REJECTED ')) console.warn(line)
    window.liveGenRemote.lines.push(line)
    at = i
    began = false
    unbuilt = false
    again = once
    save()
    draw()
  }

  // ---- The panel
  const list = make('nav', { class: 'lg-box lg-list', 'aria-label': 'Все сцены', hidden: '' })
  const rows = []
  for (const part of told) {
    list.append(make('h3', {}, part.title), make('p', {}, part.about))
    for (const stage of part.stages) {
      const i = rows.length
      const row = make('button', { type: 'button', onclick: () => open(i) }, make('span', { class: 'lg-num' }, String(i + 1)), stage.name)
      rows.push(row)
      list.append(row)
    }
  }
  const count = make('span', { class: 'lg-num' })
  const partName = make('span', { class: 'lg-dim' })
  const title = make('div', { class: 'lg-name', 'aria-live': 'polite' })
  const state = make('div', { class: 'lg-dim lg-state' })
  const run = make('i')
  const turn = (label, keys, act, extra = '') => make('button', { type: 'button', class: extra, title: `${label} (${keys})`, onclick: act }, label)
  const previous = turn('Назад', 'P', () => open(at - 1))
  const repeat = turn('Ещё раз', 'R', () => open(at), 'lg-again')
  const next = turn('Дальше', 'N', () => open(at + 1))
  const byItself = make('button', { type: 'button', role: 'switch', onclick: () => { auto = !auto; save(); draw() } }, 'Сами по очереди')
  const small = make('button', { type: 'button', onclick: () => { root.toggleAttribute('data-small'); draw() } })
  const all = make('button', { type: 'button', onclick: () => showList(list.hidden) })
  const root = make('section', { class: 'lg', 'aria-label': 'Пульт показа' }, make('style', {}, STYLE), list,
    make('div', { class: 'lg-box' },
      make('div', { class: 'lg-head' }, count, partName, all, small),
      make('div', { class: 'lg-now' }, title, state),
      make('div', { class: 'lg-run', 'aria-hidden': 'true' }, run),
      make('div', { class: 'lg-turn' }, previous, repeat, next),
      make('div', { class: 'lg-foot' }, byItself, make('button', { type: 'button', onclick: () => { close(); player()?.stop(); localStorage.removeItem(KEY) } }, 'Закончить показ'))))
  // The page's own keys stay out of a button of the panel that is pressed by them
  root.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Enter') event.stopPropagation()
    if (event.key === 'Escape' && !list.hidden) { event.stopPropagation(); showList(false); all.focus() }
  })

  function showList (shown) {
    list.hidden = !shown
    draw()
    if (shown) (rows[at] ?? rows[0]).scrollIntoView({ block: 'center' })
  }
  function draw () {
    const tiny = root.hasAttribute('data-small')
    count.textContent = `${at + 1}/${scenes.length}`
    partName.textContent = at < 0 ? 'Показ' : scenes[at].part.title
    title.textContent = at < 0 ? 'Нажмите «Начать» или выберите сцену' : scenes[at].stage.name
    next.textContent = at < 0 ? 'Начать' : 'Дальше'
    previous.disabled = at <= 0
    repeat.disabled = at < 0
    next.disabled = at >= scenes.length - 1
    byItself.setAttribute('aria-checked', String(auto))
    all.textContent = list.hidden ? 'Все сцены' : 'Закрыть список'
    all.setAttribute('aria-expanded', String(!list.hidden))
    all.hidden = tiny
    small.textContent = tiny ? 'Развернуть' : 'Свернуть'
    rows.forEach((row, i) => i === at ? row.setAttribute('aria-current', 'true') : row.removeAttribute('aria-current'))
  }

  // Twice a second or so: where the scene is, and what comes after it
  const timer = setInterval(() => {
    const show = player()
    if (!show || at < 0) return
    const { compiling } = s.readout()
    const { T } = scenes[at].stage
    if (show.now === name) {
      began = true
      const second = s.film.liveTime()?.second ?? 0
      if (compiling > 0 && second > T / 2) unbuilt = true
      run.style.transform = `scaleX(${Math.min(second / T, 1)})`
      state.textContent = compiling > 0 ? 'Собираются эффекты, сцена покажется ещё раз' : again ? 'Эффекты собраны, показываю снова' : `Осталось ${Math.max(1, Math.ceil(T - second))} с`
    } else if (began && show.now === null) {
      run.style.transform = 'scaleX(1)'
      if (unbuilt && !again) {
        state.textContent = 'Собираются эффекты…'
        if (compiling === 0) open(at, true)
      } else if (auto && at < scenes.length - 1) open(at + 1)
      else state.textContent = at < scenes.length - 1 ? 'Сцена доиграла и живёт дальше' : 'Это последняя сцена'
    }
  }, 150)

  const onKey = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.target.closest?.('input,textarea,[contenteditable],[role="menu"],[role="dialog"]')) return
    const act = { KeyN: () => open(at + 1), KeyP: () => open(at - 1), KeyR: () => at >= 0 && open(at) }[event.code]
    if (!act) return
    event.preventDefault()
    event.stopPropagation()
    act()
  }
  addEventListener('keydown', onKey, true)
  function close () {
    clearInterval(timer)
    removeEventListener('keydown', onKey, true)
    root.remove()
    delete window.liveGenRemote
  }
  document.body.append(root)
  window.liveGenRemote = { open, close, lines: [], at: () => at, scenes: scenes.length }
  draw()
  if (back && back.at >= 0) open(back.at)
  return window.liveGenRemote
}
