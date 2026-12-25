// О чём стучат мёртвые звёзды, clip 8 of films/dead_stars/dead_stars.json: how the first one was found. Cambridge's field of
// wires in 1967, then the pen's record of it: CP 1919, a pulse every 1.337 s, in real time (the knocks are heard).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/08_lgm.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  bell: 'Первый пульсар нашла в 1967 году аспирантка Джоселин Белл. Удары шли так ровно, что сигнал в шутку назвали «маленькие зелёные человечки».'
}

// ---- the film's kit: the same text in every clip of films/dead_stars/dead_stars.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: radio light, and what carries it, is the cold blue; gas and a living star
// are warm; the record and its map are gold
const RADIO = '#8fc6ff'
const INK = '#eef2f7'
const WARM = '#ffb46b'
const GOLD = '#ecc874'
// Until a voice has spoken a line it takes what its words would at 135 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 135).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length. A line no voice has spoken
// yet is still drawn as subtitles, its words spread by their letters
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// The one number of a shot, over the picture, and a quiet word under it or beside what it names
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.135], font: 'unbounded', size: 0.062, weight: 700, color: INK, accent: RADIO, fade: 0.3, ...more })
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.19], font: 'noto', size: 0.033, color: '#c3cede', fade: 0.3, ...more })
// The star: a neutron star's face under its dipole's heat, its magnetic axis TILT from the spin's, which stands up the
// frame. Its radio beams are light no eye sees, drawn as matter told where to go (Flow A): two cones along the
// magnetic axis, laid in the plane that holds both axes. That plane turns with the star, so the beams stand on its
// hot poles at every second (turning)
const TILT = 45
const STAR = {
  fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0, blackHoleSize: 6, blackHoleY: 0.42,
  // A spin too slow to shift any light, which lays the flows' equator across the axis
  blackHoleSpin: 0.01, orbitalSpinFollow: 1, orbitalSpinFollowCurve: 0,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, spinTilt: 75, spinAxis: 0,
  neutronStar: 1, neutronSurface: 1.6, neutronHeat: 1000000, neutronCaps: 3, neutronTilt: TILT, neutronSpot: 5000000, neutronSpotSize: 14, neutronTurn: 0,
  starsBrightness: 1.4, starDensity: 0.3, starsTwinkle: 0, bloom: 2, bloomThreshold: 0.4, filmGrain: 0.03
}
const LOOPS = { fieldLines: 1.3, fieldLineLength: 9, fieldLineFeet: 3, fieldLineCount: 8, fieldLineColor: '#86a8e8' }
const BEAMS = {
  flowACount: 14000, flowAFrom: 1.6, flowATo: 60, flowASpread: 0.5, flowASwirl: 0, flowALife: 1.2, flowAFall: 1, flowATrail: 0.1, flowASize: 2.2,
  flowATilt: 90, flowAThick: 0.09, flowABell: 1, flowAArms: 2, flowAArmWidth: 0.06, flowAArmPitch: 90, flowAColor: RADIO, flowDimmest: 0.2,
  // Light, not gas: nothing in it is shifted by its own speed, and it goes by a near camera whole
  flowTraceDoppler: 0, flowNearFade: 0.12, flowNearGone: 0.03
}
// The same star through a lens twice as long, from twice as far: the camera stands farther off than a beam is seen to
// reach, so one that swings toward it still runs out of the frame. Zooms beside it are doubled
const AFAR = { blackHoleSize: 3, skySize: 1920, fieldLineWidth: 1, flowASize: 1.1 }
// An angle that grows evenly, held in -180..180 by a step back
const glide = (key, from, rate, seconds) => meanwhile(() => {
  let angle = ((from + 180) % 360 + 360) % 360 - 180
  set({ [key]: angle })
  for (let left = seconds; left > 1e-4;) {
    const run = Math.min((180 - angle) / rate, left)
    to({ [key]: angle + run * rate }, run, 'linear')
    left -= run
    angle += run * rate
    if (left > 1e-4) { set({ [key]: -180 }); angle = -180 }
  }
})
// The star turning `rate` times a second for `seconds` from the film's first frame, its magnetic north pole at `from`
// degrees round the axis (0 right, 90 away from the camera, 180 left, 270 toward it), and the beams with it. The scene
// counts the turn from its first frame, so that frame alone turns the star to `from`
const turning = (rate, seconds, from = 0, tilt = TILT) => {
  const first = (((from + 180) % 360 + 360) % 360 - 180) / 6
  set({ neutronTurn: Math.abs(first) < 0.01 ? rate : first })
  meanwhile(() => { wait(1 / 60); set({ neutronTurn: rate }) })
  glide('flowANode', from - 90, 360 * rate, seconds)
  glide('flowArmTurn', from - 90 + tilt, 360 * rate, seconds)
}
// ---- end of the kit ----
const GREEN = '#7de08a'
const START = 0.3
const PERIOD = 1.337
const FIRST = 0.55
const END = START + long('bell') + 0.7
const PAPER = START + heard('bell', 'Удары', 0.5) - 0.2
film({
  size: 'vertical', fps: 60, seed: 21, warmup: 0,
  settings: { fieldEnabled: false, ringEnabled: false, blackHoleSize: 0, cameraFloat: 0, cameraYaw: 0, cameraPitch: 0, starsBrightness: 2.2, starDensity: 0.55, starsTwinkle: 0.3, backgroundR: 5, backgroundG: 9, backgroundB: 20, bloom: 1, filmGrain: 0.05 }
})
const beats = []
for (let s = FIRST; s < END - 0.1; s += PERIOD) beats.push(s)
beats.forEach((second, i) => at(second, () => { mark('beat:' + (i + 1)) }))
// The pulsar in the sky, seen by nobody: a point that shows where the knocks come from
draw({ kind: 'circle', center: [0.62, 0.285], radius: 0.0035, color: RADIO, fill: RADIO, fillOpacity: 1, width: 0.0005, glow: 0.05, opacity: 'on', fade: 0,
  values: { on: s => 0.25 + 0.75 * Math.max(0, ...beats.map(b => s < b ? 0 : Math.exp(-(s - b) / 0.16))) } }, PAPER + 0.3)

shot('a field of wires', () => {
  const HORIZON = 0.565
  // Rows of posts going away to the horizon, wires along them; each post stands at (x, z) on the ground
  const see = (x, h, z) => [0.5 + x / z * 0.5, HORIZON + (0.052 - h) / z * 0.9]
  const ground = PAPER + 0.35
  draw({ kind: 'rect', center: [0.5, (1 + HORIZON) / 2 + 0.001], size: [1.02, (1 - HORIZON) * 16 / 9], color: '#04070c', fill: '#0a121c', fillTo: '#03060a', fillOpacity: 1, width: 0.0004, fade: 0 }, ground)
  draw({ kind: 'line', points: [[0, HORIZON], [1, HORIZON]], color: '#2b415e', width: 0.0018, glow: 0.03, fade: 0 }, ground)
  for (const x of [-2.4, -1.5, -0.75, 0.75, 1.5, 2.4]) {
    for (const h of [0.2, 0.16]) draw({ kind: 'line', points: [see(x, h, 0.62), see(x, h, 9)], color: '#5d7898', width: 0.0012, opacity: 0.8, fade: 0 }, ground)
    for (const z of [7, 5, 3.6, 2.6, 1.9, 1.4, 1.02, 0.76]) draw({ kind: 'line', points: [see(x, 0, z), see(x, 0.215, z)], color: '#7f98b6', width: +(0.0065 / z ** 0.8).toFixed(4), opacity: +(1 / (0.75 + 0.14 * z)).toFixed(2), fade: 0 }, ground)
  }
  const year = START + heard('bell', '1967', 0.13) - 0.1
  at(year, () => {
    fact('*{1967}', PAPER - year + 0.2, { size: 0.12, accent: WARM, at: [0.5, 0.163] })
    small('Кембридж, поле радиотелескопа', PAPER - year + 0.2, { at: [0.5, 0.215], size: 0.034 })
  })
  wait(START)
  say('bell')
  until(PAPER)
})
shot('the pen’s record', () => {
  const up = s => { const v = Math.min(1, Math.max(0, s / 0.5)); return 1 - (1 - v) ** 3 }
  const Y = s => 0.395 + 0.5 * (1 - up(s))
  draw({ kind: 'rect', center: [0.5, 0.5], size: [1.04, 1.85], color: '#05080e', fill: '#05080e', fillOpacity: 1, width: 0.0004, opacity: 'on', fade: 0, values: { on: s => 0.92 * up(s) } }, END - PAPER)
  draw({ kind: 'rect', center: [0.5, 'y'], size: [0.92, 0.2 * 16 / 9], round: 0.006, color: '#d8cfae', fill: '#f1ead2', fillTo: '#ddd3b2', fillOpacity: 1, width: 0.002, fade: 0, values: { y: Y } }, END - PAPER)
  for (let i = 1; i < 8; i++) draw({ kind: 'line', points: [[0.04 + 0.92 * i / 8, 'a'], [0.04 + 0.92 * i / 8, 'b']], color: '#b9ad86', width: 0.001, opacity: 0.7, fade: 0, values: { a: s => Y(s) - 0.098, b: s => Y(s) + 0.098 } }, END - PAPER)
  // The record is written as it is heard: the pen stands at the right, the paper runs left
  const jitter = i => Math.sin(i * 12.9898) * 43758.5453 % 1
  const SPAN = 4.4
  const trace = s => Math.max(0, ...beats.map(b => Math.exp(-(((s - b) / 0.045) ** 2))))
  const COUNT = 150
  draw({ kind: 'line', points: Array.from({ length: COUNT + 1 }, (_, i) => [0.05 + 0.8 * i / COUNT, 'p' + i]), color: '#27324d', width: 0.0035, fade: 0.1,
    values: Object.fromEntries(Array.from({ length: COUNT + 1 }, (_, i) => ['p' + i, s => {
      const then = PAPER + s - SPAN * (1 - i / COUNT)
      const cell = Math.round(then * 40)
      return Y(s) + 0.055 - 0.1 * trace(then) - 0.006 * jitter(cell)
    }])) }, END - PAPER)
  draw({ kind: 'circle', center: [0.853, 'y'], radius: 0.009, color: '#c33a2c', fill: '#c33a2c', fillOpacity: 1, width: 0.0005, fade: 0.1, values: { y: s => Y(s) + 0.055 - 0.1 * trace(PAPER + s) } }, END - PAPER)
  const even = START + heard('bell', 'ровно', 0.6) - 0.1
  at(even, () => { fact('каждые *{1,337} с', END - even - 0.05, { size: 0.056, accent: WARM, at: [0.5, 0.135] }); small('запись самописца, реконструкция', END - even - 0.05, { at: [0.5, 0.175], size: 0.03 }) })
  const joke = START + heard('bell', 'маленькие', 0.8) - 0.15
  at(joke, () => {
    caption('LGM-1', END - joke - 0.05, { at: [0.5, 0.555], font: 'unbounded', size: 0.075, weight: 700, color: GREEN, fade: 0.2 })
    small('Little Green Men', END - joke - 0.05, { at: [0.5, 0.597], color: GREEN, size: 0.034 })
  })
  until(END)
})
