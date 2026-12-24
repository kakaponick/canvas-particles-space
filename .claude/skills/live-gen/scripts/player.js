// The live show's player: one scene on the open page that evolves stage by stage and is never cut (SKILL.md
// beside this folder says how a show is told). The agent loads it from the dev server into the page:
//
//   await import('/.claude/skills/live-gen/scripts/player.js?' + Date.now())
//
// That opens the show from the scene as it stands, takes it over from a player already running, or goes on with
// the one the page lost to a reload in the last ten minutes (it is kept in localStorage). It is window.liveGen from then on:
//
//   tell(stages, when)   'after' the queue; 'now', cut in at this moment with the queue going on behind; or
//                        'instead' of the queue. A line for each stage: ok, what to look at, or why it is REJECTED
//   status()             where the show is, the seconds left, what was shown since the last call
//   plan()               the settings the queue ends in, apart from the defaults, and every name told
//   sheet()              the stages shown since the last sheet as one picture, sent to sheet.mjs
//   was(name, second)    the settings the page had at a second of a stage shown in the last fifteen minutes, apart from the defaults
//   bar(key, why)        keeps an effect out of the show: its stages leave the queue and new ones are REJECTED
//   stop()               ends the show and puts the settings from before it back
//   flow(letter, look), cam(see, pitch, spin, roll), k(kelvin)   short forms for writing stages
//
// A stage is { name, T, pre, to }. `to` eases settings from where they stand to a target over T seconds:
// key: target, or key: [from, till, target] in shares of T, or key: { keys: [[second, value, ease?], ...] }.
// `pre` is set at its start, for what shows nothing yet. With the queue empty the camera glides to rest and the
// scene lives on by its own laws until more is told.
const KEY = 'live-gen'
const PORT = 5198
// How long a hand keeps the camera after its last touch, seconds
const HAND = 120
const SHOTS = 40
const s = window.space
const wait = ms => new Promise(done => setTimeout(done, ms))
const clock = () => performance.now() / 1000
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const goal = v => Array.isArray(v) ? v[2] : v !== null && typeof v === 'object' ? v.keys[v.keys.length - 1][1] : v

const known = s.describe({ fields: ['key', 'default'] })
const DEFAULTS = Object.fromEntries([...known.sliders, ...known.toggles, ...known.colors, ...known.shapes].map(x => [x.key, x.default]))
// Every setting a film takes: the page's own (its counter, its cap, the hole and the camera on the cursor) are no film's
const read = () => { const { fpsCounter: _, frameRateCap: __, blackHoleFollowing: ___, cameraFollowing: ____, ...settings } = s.get(); return settings }

// The film look the show opens with
const CINEMA = { letterbox: 0.08, vignette: 0.4, filmGrain: 0.03, gradeContrast: 1.12, cameraFloat: 1, cameraBank: 0.25, lensFringe: 0, bloom: 1.2, bloomThreshold: 0.2 }

// What was seen to spoil the picture past a value: [the value, what it does]
const SPOILS = {
  bloom: [1.6, 'light runs into white fog'],
  lensFringe: [0, 'points and thin strokes turn green'],
  neutronSpot: [0, 'hotter than its star it reads as white fog going round it'],
  orbitalStrength: [200, 'the frame burns white']
}
// What a flow's place is counted from: moved while the flow shows, every particle of it swings round at once
const PHASE = /^(flow[ABC])(Life|Swirl|Arms|Falloff)$/
// Matter glows by its heat; nebulae and grids have colours of their own
const HEAT = /^(flow[ABC]Color|gradeTint|ringColor|flightTint\w+|neutron\w*Color)$/

// A black body's colour
const hex = v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')
const k = kelvin => {
  const t = kelvin / 100
  const r = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332
  const g = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.12 * (t - 60) ** -0.0755
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04
  return '#' + hex(r) + hex(g) + hex(b)
}
const rgb = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16))
const GLOWS = Array.from({ length: 60 }, (_, i) => rgb(k(1500 * 1.055 ** i)))
const glows = color => { const c = rgb(color); return GLOWS.some(p => Math.hypot(...c.map((v, i) => v - p[i])) < 26) }

// A flow's whole look for `pre`, unlit: what is not given is a thin disc's
const flow = (letter, { kelvin = 6500, ...look } = {}) => Object.fromEntries([['flow' + letter, 0],
  ...Object.entries({ Count: 30000, From: 9, To: 1.3, Spread: 3, Swirl: 0.6, Life: 26, Trail: 1.6, Color: k(kelvin), Size: 1.2, Thick: 0.02, Tilt: 0, Arms: 0, Bell: 0, Falloff: 1.5, ...look }).map(([key, v]) => ['flow' + letter + key, v])])
const cam = (see, cameraPitch, cameraSpin, cameraRoll = 0) => ({ see, cameraPitch, cameraSpin, cameraRoll })

// A show left without stop() goes on after a reload; one left longer ago than this is over
const LOST = 10 * 60 * 1000
const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null')
const saved = kept && Date.now() - kept.at < LOST ? kept : null
const old = window.liveGen
const from = old ?? saved
// The stage it was in is played again: from its start after a reload, whose settings were kept there, or from where
// the scene stands. Left out, what it was to leave behind (a star gone, a shadow back) would never come
const broken = from?.playing?.name ? [old ? { ...from.playing, pre: {} } : from.playing] : []
const e = { stages: [], told: [], barred: {}, handUntil: 0, ...(from && { stages: [...broken, ...from.stages], told: from.told.filter(name => name !== broken[0]?.name), barred: from.barred, handUntil: old?.handUntil ?? 0 }), now: null, idle: 0, log: [], errors: [], shots: [], k, flow, cam }
let state = old || !saved ? read() : { ...read(), ...saved.state }
const save = () => localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), state, playing: e.playing, stages: e.stages, told: e.told, barred: e.barred }))

// ---- The camera. It is a heavy thing of its own: the stages say only where it should come to, and it follows
// through a lag and a critically damped spring, its speed carried from one stage into the next, so it never
// starts or stops at a stage's edge. Distance, zoom and the hole's size go by their logarithms, as the eye reads
// them. Lengths here are hundredths of the page's short side, as blackHoleSize is.
const LAG = 1.5
const SPRING = 1 / 1.8
const POSE = ['cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraZoom', 'cameraMoveIn', 'cameraMoveRight', 'cameraMoveUp', 'cameraSpin']
const STEERED = ['see', 'cameraPitch', 'cameraRoll', 'cameraZoom', 'cameraSpin', 'blackHoleSize']
// The camera's home, half the page's long side from the hole (three-d.md)
const home = () => 50 * Math.max(innerWidth, innerHeight) / Math.min(innerWidth, innerHeight)
// Its moves are counted in radii of the hole as it stands, and a merger grows that by the second hole's mass in a
// moment: the hole two left is flown by its grown radius, and two that may still merge from home, by the lens
const grown = () => s.measure({}).pair.growth
const mayMerge = settings => settings.companionSize > 0 && s.measure({}).pair.since < 0
let flight = null
const rest = () => {
  const v = s.get([...POSE, 'blackHoleSize']), hole = Math.max(0.3, v.blackHoleSize), unit = hole * grown()
  const x = { pitch: v.cameraPitch, roll: v.cameraRoll, zoom: Math.log(v.cameraZoom), size: Math.log(hole), dist: Math.log(Math.max(2.4 * unit, home() - v.cameraMoveIn * unit)), spin: v.cameraSpin, right: v.cameraMoveRight * unit, up: v.cameraMoveUp * unit }
  flight = { x, u: { ...x }, v: Object.fromEntries(Object.keys(x).map(c => [c, 0])), aim: { ...x }, way: Math.sign(x.spin) || 1, legs: flight?.legs ?? 0 }
}
const flyTo = (stage, byLens) => {
  const { aim } = flight, to = key => stage.to[key] === undefined ? undefined : goal(stage.to[key])
  // A hand's slide off the hole is let go
  aim.right = 0; aim.up = 0
  aim.pitch = clamp(to('cameraPitch') ?? aim.pitch, -84, 84)
  aim.roll = clamp(to('cameraRoll') ?? aim.roll, -15, 15)
  if (to('blackHoleSize') !== undefined) aim.size = Math.log(Math.max(0.3, to('blackHoleSize')))
  // `see`: how many of the hole's radii reach from the middle to the page's nearer edge. The traced disc is
  // darker the nearer the camera, so it is brought closer by the lens; all else by the camera itself
  const growth = grown(), hole = Math.exp(aim.size) * growth, see = to('see')
  if (see !== undefined) aim.zoom = Math.log(byLens ? Math.max(1, 50 / (hole * see)) : to('cameraZoom') ?? 1)
  else if (to('cameraZoom') !== undefined) aim.zoom = Math.log(to('cameraZoom'))
  if (see !== undefined) aim.dist = Math.log(hole * see * home() / 50 * Math.exp(aim.zoom))
  aim.dist = Math.max(aim.dist, Math.log(2.6 * hole))
  // The orbit goes one way for six stages, then turns through a slow standstill
  if (stage.name && flight.legs++ % 6 === 5) { flight.way *= -1; aim.spin *= -1 }
  if (to('cameraSpin') !== undefined) aim.spin = flight.way * Math.min(14, Math.abs(to('cameraSpin')))
  const keys = Object.fromEntries([...POSE.slice(1), 'blackHoleSize'].map(key => [key, []])), { x, u, v } = flight, dt = 1 / 60, steps = Math.round(stage.T / dt)
  flight.path = []
  for (let i = 0; i <= steps; i++) {
    if (i % 6 === 0 || i === steps) {
      const at = +(i * dt).toFixed(3), size = Math.exp(x.size), unit = size * growth, put = (key, value) => keys[key].push([at, +value.toFixed(5), 'linear'])
      put('cameraPitch', x.pitch); put('cameraRoll', x.roll); put('cameraZoom', Math.max(1, Math.exp(x.zoom))); put('cameraSpin', x.spin); put('blackHoleSize', size)
      put('cameraMoveIn', (home() - Math.max(Math.exp(x.dist), 2.3 * unit)) / unit); put('cameraMoveRight', x.right / unit); put('cameraMoveUp', x.up / unit)
      flight.path.push({ at, x: { ...x }, u: { ...u }, v: { ...v } })
    }
    if (i === steps) break
    for (const c of Object.keys(x)) { u[c] += (aim[c] - u[c]) * dt / LAG; v[c] += (SPRING * SPRING * (u[c] - x[c]) - 2 * SPRING * v[c]) * dt; x[c] += v[c] * dt }
  }
  return keys
}
// The camera as it was at a second of the stage it flies, for a stage cut into
const flownTo = second => {
  const i = clamp(flight.path.findIndex(p => p.at >= second), 1, flight.path.length - 1), a = flight.path[i - 1], b = flight.path[i], share = clamp((second - a.at) / (b.at - a.at), 0, 1)
  for (const part of ['x', 'u', 'v']) for (const c of Object.keys(flight[part])) flight[part][c] = a[part][c] + (b[part][c] - a[part][c]) * share
}

// ---- Telling
const tracksOf = (stage, start, but) => Object.fromEntries(Object.entries(stage.to).filter(([key]) => !but.includes(key)).map(([key, v]) => {
  if (!Array.isArray(v) && typeof v === 'object') return [key, v.keys]
  const [a, b, target] = Array.isArray(v) ? v : [0, 1, v]
  return [key, [[0, start[key]], ...(a > 0 ? [[a * stage.T, start[key]]] : []), [b * stage.T, target]]]
}))
// The settings that change nothing in a state of the scene
const shut = settings => new Set(s.film.check({ duration: 1, warmup: 0, settings }).inert.map(x => x.key))
// What a gate does not tell: these show nothing while the brightness over them is 0
const DARK = [
  [/^orbit[A-Z]/, now => !now.orbitBrightness || !now.orbitCount],
  [/^(field[A-Z]|numParticles|baseSpeed|trailIntensity|gravityStrength|gravityInertia|magnet|jetLength|lightEnergy)/, now => !now.fieldEnabled || !now.lightEnergy],
  [/^star(Density|Cell|sSize)/, now => !now.starsBrightness],
  [/^neutron[A-Z]/, now => !now.neutronStar]
]
const unseen = settings => { const inert = shut(settings), dark = DARK.filter(([, off]) => off(settings)); return key => inert.has(key) || dark.some(([keys]) => keys.test(key)) }
let planned = { ...state }
const after = (stage, start) => ({ ...start, ...stage.pre, ...Object.fromEntries(Object.entries(stage.to).filter(([key]) => key !== 'see').map(([key, v]) => [key, goal(v)])) })
for (const stage of e.stages) planned = after(stage, planned)

const add = stage => {
  const no = why => `${stage.name}: REJECTED ${why}`
  if (!stage.name || !(stage.T > 0) || !stage.to) return no('a stage is { name, T, pre, to }')
  if (e.told.includes(stage.name) || e.stages.some(x => x.name === stage.name)) return no('already told')
  const sets = { ...stage.pre, ...stage.to }, look = []
  const own = Object.keys(sets).find(key => (POSE.includes(key) && !STEERED.includes(key)) || (key in (stage.pre ?? {}) && STEERED.includes(key)))
  if (own) return no(`${own}: the camera is steered in \`to\` by ${STEERED.join(', ')}`)
  const barred = Object.keys(e.barred).find(bar => Object.keys(sets).some(key => key.startsWith(bar) && goal(sets[key])))
  if (barred) return no(`${barred} is barred: ${e.barred[barred]}`)
  const odd = Object.entries(sets).filter(([key, v]) => HEAT.test(key) && !glows(goal(v)))
  if (odd.length) return no(`no heat glows so, take k(kelvin): ${odd.map(([key, v]) => `${key} ${goal(v)}`)}`)
  const start = { ...planned, ...stage.pre }
  const swung = Object.keys(stage.to).filter(key => { const flowKey = PHASE.exec(key)?.[1]; return flowKey && (start[flowKey] || goal(stage.to[flowKey] ?? 0)) })
  if (swung.length) return no(`${swung} moved while the flow shows swings all its matter round at once: set it in \`pre\` with the flow at 0`)
  try {
    const checked = s.film.check({ duration: stage.T, warmup: 0, settings: start, tracks: tracksOf(stage, start, STEERED) })
    const moved = Object.keys(stage.pre ?? {}).filter(key => JSON.stringify(stage.pre[key]) !== JSON.stringify(planned[key]))
    if (moved.length) { const before = unseen(planned), then = unseen(start), seen = moved.filter(key => !(before(key) && then(key))); if (seen.length) look.push('SEEN AT ONCE ' + seen) }
    const clamped = checked.clamped.filter(x => x.why !== 'step' && x.key in sets).map(x => `${x.key} ${x.asked}>${x.set}`)
    if (clamped.length) look.push('CLAMPED ' + clamped)
    const inert = checked.inert.filter(x => x.key in stage.to).map(x => `${x.key} (${x.because})`)
    if (inert.length) look.push('SHOWS NOTHING ' + inert)
    for (const [key, [most, why]] of Object.entries(SPOILS)) if (sets[key] !== undefined && goal(sets[key]) > most) look.push(`${key} over ${most}: ${why}`)
  } catch (x) { return no(x.message.slice(0, 300)) }
  e.stages.push(stage); planned = after(stage, planned)
  return `${stage.name}: ok${look.map(x => ' | ' + x).join('')}`
}
const taken = line => !line.includes(': REJECTED ')
e.tell = (list, when = 'after') => {
  // (a film writes each frame only what its tracks move, so what is lit now stays lit)
  if (when === 'after') { const lines = list.map(add); save(); if (e.playing) s.set(lightAhead(e.playing)); return lines }
  const queue = e.stages, plannedWas = planned
  e.stages = []; planned = read()
  const lines = list.map(add)
  if (!lines.some(taken)) { e.stages = queue; planned = plannedWas; return lines }
  const fell = when === 'now' ? queue.map(add).filter(line => !taken(line)) : []
  e.cut = true; save()
  return [...lines, ...fell.map(line => 'from the queue, ' + line)]
}
e.bar = (key, why) => {
  e.barred[key] = why
  const queue = e.stages; e.stages = []; planned = after({ to: {}, ...e.playing }, state)
  const left = queue.map(add).filter(line => !taken(line)); save()
  return left
}

// ---- Looking
// The page's own canvas, small, how bright it is, and how far it is from the last one looked at
let last = null
const look = () => new Promise(done => setTimeout(() => requestAnimationFrame(() => {
  const page = document.querySelector('main canvas'), canvas = document.createElement('canvas'), g = canvas.getContext('2d')
  canvas.width = 400; canvas.height = Math.round(400 * page.height / page.width); g.drawImage(page, 0, 0, canvas.width, canvas.height)
  const { data } = g.getImageData(0, 0, canvas.width, canvas.height), grey = new Uint8Array(data.length / 4)
  let sum = 0, max = 0, off = 0
  for (let i = 0; i < grey.length; i++) { const v = grey[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3; sum += v; max = Math.max(max, v); if (last?.length === grey.length) off += Math.abs(v - last[i]) }
  const changed = last?.length === grey.length ? +(off / Math.max(1, sum)).toFixed(2) : null
  last = grey; done({ mean: +(sum / grey.length).toFixed(1), max, changed, canvas })
}), 0))
e.sheet = async () => {
  const list = [...e.shots], W = 400, H = 250, cols = Math.min(4, list.length), sheet = document.createElement('canvas'), g = sheet.getContext('2d')
  if (!list.length) return 'nothing shown since the last sheet'
  sheet.width = cols * W; sheet.height = Math.ceil(list.length / cols) * H; g.font = '15px sans-serif'
  list.forEach(({ name, canvas }, i) => {
    const x = i % cols * W, y = Math.floor(i / cols) * H, fit = Math.min(W / canvas.width, (H - 24) / canvas.height)
    g.drawImage(canvas, x + (W - canvas.width * fit) / 2, y + 24, canvas.width * fit, canvas.height * fit); g.fillStyle = '#fff'; g.fillText(name, x + 6, y + 17)
  })
  const body = await new Promise(done => sheet.toBlob(done, 'image/jpeg', 0.85))
  for (let i = 0; i < 16; i++) { try { await fetch(`http://127.0.0.1:${PORT}/`, { method: 'POST', mode: 'no-cors', body }); e.shots.splice(0, list.length); return list.map(x => x.name) } catch { await wait(500) } }
  return 'sheet.mjs did not answer'
}
e.status = () => {
  const t = s.film.liveTime(), { fps, hidden, paused, compiling } = s.readout()
  return { now: e.now, left: Math.round(e.stages.reduce((sum, x) => sum + x.T, 0) + (e.now && t ? t.duration - t.second : 0)), queued: e.stages.length, idle: Math.round(e.idle), hand: Math.max(0, Math.round(e.handUntil - clock())), hidden, paused, fps, compiling, errors: e.errors.splice(0), shown: e.log.splice(0) }
}
const apart = settings => Object.fromEntries(Object.entries(settings).filter(([key, v]) => JSON.stringify(v) !== JSON.stringify(DEFAULTS[key])))
e.plan = () => ({ ends: apart(planned), told: e.told, barred: e.barred })
// What the page had each second, so a frame the viewer liked can be set up again after the show has gone on
const PAST = 900
const past = old?.past ?? []
e.past = past
let keptAt = 0
const keep = (name, second) => {
  if (clock() - keptAt < 1) return
  keptAt = clock(); past.push({ name, second: +second.toFixed(1), set: apart(read()) })
  if (past.length > PAST) past.shift()
}
e.was = (name, second = 0) => past.filter(x => x.name === name).sort((a, b) => Math.abs(a.second - second) - Math.abs(b.second - second))[0] ?? [...new Set(past.map(x => x.name))]

// ---- Playing
const play = (film, second = 0) => { e.film = film; return s.film.live(film, { loop: false, from: second }) }
// A hand on the camera takes it: the stage goes on without its flight
const hand = () => {
  e.handUntil = clock() + HAND
  const t = s.film.liveTime()
  if (e.held || !e.film || !t?.running) return
  e.held = true
  play({ ...e.film, settings: { ...e.film.settings, ...s.get(POSE) }, tracks: Object.fromEntries(Object.entries(e.film.tracks).filter(([key]) => !POSE.includes(key))) }, t.second).catch(x => e.errors.push('hand: ' + x.message))
}
const offs = []
const listen = () => {
  const main = document.querySelector('main'), keys = new Set(['arrowleft', 'arrowright', 'arrowup', 'arrowdown', '+', '-', '=', 'i', 'j', 'k', 'l', '1', '3', '7', 'f', 'home', 'backspace'])
  let down = null
  const on = (type, fn) => { addEventListener(type, fn, { capture: true, passive: true }); offs.push(() => removeEventListener(type, fn, { capture: true })) }
  on('pointerdown', v => { if (!main.contains(v.target)) return; if (v.target.closest('[role="toolbar"]')) hand(); else down = [v.clientX, v.clientY] })
  on('pointermove', v => { if (down && Math.hypot(v.clientX - down[0], v.clientY - down[1]) > 2) hand() })
  on('pointerup', () => { down = null }); on('pointercancel', () => { down = null })
  on('wheel', v => { if (main.contains(v.target)) hand() })
  on('keydown', v => { if (!v.ctrlKey && !v.metaKey && !v.target.closest?.('input,textarea,[contenteditable],[role="menu"],[role="dialog"]') && keys.has(v.key.toLowerCase())) hand() })
}

// What comes in with the stages of the next seconds stands lit by its slider's least from the moment it is told, too
// faint to see, so its programs are built by the time it is shown: on a page that has not drawn them before a flow and
// the sheet take the driver 23 s together, and a stage whose effect is not built plays without it (`unbuilt`)
const AHEAD = 45
const LIGHTS = { flowA: 0.01, flowB: 0.01, flowC: 0.01, nebula: 0.01, gridSheet: 0.01, gridSky: 0.01, gridLattice: 0.01, gridHorizon: 0.01, cosmicWeb: 0.01, fieldLines: 0.05 }
let ahead = {}
const lightAhead = stage => {
  const lit = {}
  let left = AHEAD
  for (const next of e.stages) {
    for (const [key, least] of Object.entries(LIGHTS)) if (!state[key] && !(key in stage.to) && goal(next.to[key] ?? 0) > 0) lit[key] = least
    if ((left -= next.T) < 0) break
  }
  return ahead = lit
}

// The hole back to the middle of the page over a stage: the cursor it followed before the show, or a hand, may have left
// it by an edge, where a stage's events pass out of the frame
const centred = stage => Object.fromEntries(['blackHoleX', 'blackHoleY'].filter(key => !(key in stage.to) && Math.abs(state[key] - 0.5) > 0.001).map(key => [key, [[0, state[key]], [stage.T, 0.5]]]))

const run = async () => {
  const mine = e.turn = {}, on = () => e.turn === mine
  let wasHeld = false
  while (on()) {
    const stage = e.stages.shift() ?? { name: null, T: 6, to: {} }, began = clock(), rec = { name: stage.name }
    e.cut = false; e.held = clock() < e.handUntil; e.now = stage.name; e.playing = stage
    if (stage.name) e.told.push(stage.name)
    try {
      Object.assign(state, stage.pre); save()
      if (!flight || e.held || wasHeld) rest()
      const path = flyTo(stage, state.flowTrace > 0 || goal(stage.to.flowTrace ?? 0) > 0 || mayMerge({ ...state, ...(stage.to.companionSize !== undefined && { companionSize: goal(stage.to.companionSize) }) }))
      const tracks = e.held ? tracksOf(stage, state, STEERED.filter(key => key !== 'blackHoleSize')) : { ...centred(stage), ...tracksOf(stage, state, STEERED), ...path }
      await play({ duration: stage.T, warmup: 0, settings: { ...state, ...lightAhead(stage) }, tracks, fade: 0 })
      let seen = !stage.name
      while (on() && !e.cut && !(!stage.name && e.stages.length)) {
        const t = s.film.liveTime(); if (!t?.running) break
        if (stage.name) keep(stage.name, t.second)
        if (!seen && t.second > stage.T * 0.6 && !document.hidden) { seen = true; const { canvas, ...light } = await look(); Object.assign(rec, light, { fps: s.readout().fps }); e.shots.push({ name: stage.name, canvas }); if (e.shots.length > SHOTS) e.shots.shift() }
        rec.unbuilt = Math.max(rec.unbuilt ?? 0, s.readout().compiling && t.second > stage.T / 2 ? s.readout().compiling : 0)
        await wait(40)
      }
      if (!on()) return
      const t = s.film.liveTime(), whole = !t?.running
      state = read()
      for (const key of Object.keys(ahead)) state[key] = 0
      if (whole) for (const [key, v] of Object.entries(stage.to)) if (!STEERED.includes(key)) state[key] = goal(v)
      if (!e.held) flownTo(whole ? stage.T : t.second)
      wasHeld = e.held
      if (stage.name) e.log.push(rec); else e.idle += clock() - began
    } catch (x) { e.errors.push(`${stage.name}: ${x.message}`); await wait(800) }
  }
}
e.stop = () => {
  if (!e.turn) return { stopped: false }
  e.turn = null; offs.splice(0).forEach(off => off()); localStorage.removeItem(KEY); delete window.liveGen
  return s.film.liveStop()
}
// Another player takes over: this one lets go of the scene as it stands
e.yield = () => { e.turn = null; offs.splice(0).forEach(off => off()) }

old?.yield()
window.liveGen = e
if (!from) e.stages.push({ name: 'opening', T: 5, to: CINEMA })
planned = e.stages.reduce((start, stage) => after(stage, start), { ...state })
listen()
void run()
export default e
