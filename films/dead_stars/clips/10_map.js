// О чём стучат мёртвые звёзды, clip 10 of films/dead_stars/dead_stars.json: the map home. The Galaxy with the fourteen
// pulsars of the Voyagers' golden record at their true places, each blinking at its own period (the slowest 3.7 s, the
// fastest 33 thousandths: sound.mjs beats them too); the record; its lines grown to the true distances, and the Sun.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/10_map.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  clocks: 'Пульсары — одни из самых точных часов во Вселенной, и ритм у каждого свой.',
  record: 'Поэтому на золотых пластинках «Вояджеров» наш адрес записан по четырнадцати пульсарам.',
  home: 'Кто узнает эти четырнадцать ритмов, найдёт и Солнце.'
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
const START = 0.3
const RECORD = START + long('clocks') + 0.35
const HOME = RECORD + long('record') + 0.35
const END = HOME + long('home') + 2.4
const DEG = Math.PI / 180
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
// The record's fourteen (W. R. Johnston's reading of the map): galactic longitude and latitude, distance in kiloparsecs
// and period in seconds from the ATNF catalogue 2.6.0, and how far the record puts each, the Galaxy's middle at 100
const PULSARS = [
  ['B1727−47', 342.6, -7.7, 0.7, 0.829946, 27], ['B1451−68', 313.9, -8.5, 0.43, 0.263377, 2], ['B1240−64', 302.1, -1.5, 2, 0.388486, 56], ['B0833−45', 263.6, -2.8, 0.28, 0.089328, 15],
  ['B0950+08', 228.9, 43.7, 0.261, 0.253065, 1], ['B0823+26', 197, 31.7, 0.5, 0.530661, 2], ['B0531+21', 184.6, -5.8, 2, 0.033392, 18], ['B0525+21', 183.9, -6.9, 1.215, 3.745539, 11],
  ['B0329+54', 145, -1.2, 1.68, 0.71452, 7], ['B2217+47', 98.4, -7.6, 2.383, 0.538469, 10], ['B2016+28', 68.1, -4, 0.98, 0.557953, 3], ['B1933+16', 52.4, -2.1, 3.7, 0.358745, 40],
  ['B1929+10', 47.4, -3.9, 0.31, 0.226519, 1], ['B1642−03', 14.1, 26.1, 4, 0.387692, 4]
].map(([name, l, b, away, period, drawn]) => ({ name, period, drawn, l, x: away * Math.cos(b * DEG) * Math.cos(l * DEG), y: away * Math.cos(b * DEG) * Math.sin(l * DEG) }))
// The Galaxy: five radii a kiloparsec, its middle at the hole, the Sun 8.2 kiloparsecs to the left of it, seen from the
// north, so it turns clockwise. For the last shot the camera has come close, by the hole's size and a longer lens, and the
// Sun stands in the frame's middle
const KPC = 5
const SUN = 8.2
const WIDE = 0.5
const CLOSE = 1.2
const LENS = 1.9
const PACE = 0.05
film({
  size: 'vertical', fps: 60, seed: 3, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: WIDE, blackHoleX: 0.56, blackHoleY: 0.42, blackHoleFollowing: false, blackHoleSpin: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0,
    flowDimmest: 0.12, flowArmTurn: 20,
    flowA: 2.2, flowACount: 16000, flowAFrom: 40, flowATo: 40, flowASpread: 66, flowASwirl: -0.3, flowAFalloff: 1, flowALife: 60, flowATrail: 0.35, flowASize: 1.5, flowAThick: 0.02, flowAColor: '#e9cfa6',
    flowB: 3.2, flowBCount: 15000, flowBFrom: 42, flowBTo: 42, flowBSpread: 58, flowBSwirl: -0.3, flowBFalloff: 1, flowBLife: 3, flowBTrail: 0.35, flowBSize: 1.8, flowBThick: 0.02, flowBArms: 4, flowBArmWidth: 0.2, flowBArmPitch: 13, flowBColor: '#b8d4ff',
    flowC: 2.6, flowCCount: 3200, flowCFrom: 7, flowCTo: 7, flowCSpread: 13, flowCSwirl: -PACE, flowCFalloff: 0, flowCLife: 30, flowCTrail: 0.35, flowCSize: 1.6, flowCThick: 0.5, flowCFlare: 0, flowCBell: 1, flowCColor: '#ffd9a0',
    starsBrightness: 1, starDensity: 0.25, starsTwinkle: 0, bloom: 3, bloomThreshold: 0.45, filmGrain: 0.03
  }
})
// How brightly a pulsar of a period stands at second s: a short knock each turn, its glow gone in a tenth of a second
const beat = (period, s) => { const since = ((s % period) + period) % period; return Math.exp(-since / 0.09) }
const pulsars = (seconds, place, size) => PULSARS.forEach((pulsar, i) => {
  const from = now()
  const [x, y] = place(pulsar, i)
  draw({ kind: 'circle', center: { hole: [x, y] }, radius: size, color: RADIO, fill: RADIO, fillOpacity: 1, width: 0.0005, glow: 0.022, opacity: 'on', fade: 0.3, values: { on: s => 0.28 + 0.72 * beat(pulsar.period, from + s) } }, seconds)
})
const inGalaxy = pulsar => [KPC * (pulsar.x - SUN), KPC * pulsar.y]

shot('fourteen clocks in the Galaxy', () => {
  mark('clocks')
  at(RECORD + 0.6, () => { set({ flowA: 1.1, flowB: 1.7, flowC: 1.6, flowASize: 1.2, flowBSize: 1.5 }) })
  meanwhile(() => { to({ blackHoleSize: 0.8, blackHoleX: 0.68 }, RECORD - now() + 0.4) })
  pulsars(RECORD + 0.25, inGalaxy, 1.05)
  small('14 пульсаров на своих местах в Галактике', RECORD - 0.5, { at: [0.5, 0.135], size: 0.036, color: INK, plate: 'auto' })
  wait(START)
  say('clocks')
  until(RECORD)
})
// The record's picture on the frame: where its map's middle stands and how long its unit is, in shares of the width
const DISC = 0.9
const MIDDLE = 0.42
const UNIT = DISC / 2
const TALL = 1080 / 1920
const MAP = [0.5 - 0.2 * UNIT, MIDDLE - 0.02 * UNIT * TALL]
const RAY = r => 0.05 + r * 0.0078
shot('the golden record', () => {
  const seconds = HOME - RECORD + 0.9
  draw({ kind: 'rect', center: [0.5, 0.5], size: [1.04, 1.85], color: '#030407', fill: '#030407', fillOpacity: 1, width: 0.0004, opacity: 'on', fade: 0, values: { on: s => 0.9 * smooth(s / 0.5) * (1 - smooth((s - (HOME - RECORD)) / 0.8)) } }, seconds)
  // The record turns to face us, then stands: its large picture lies over the last of the turning ones
  const FACED = 1.7
  draw({ kind: 'image', src: 'films/dead_stars/props/record.png', center: [0.5, MIDDLE], width: DISC, grid: [4, 7], frame: 'turn', opacity: 'on', fade: 0,
    values: { turn: s => 27 * Math.min(1, s / FACED), on: s => smooth(s / 0.5) * (s < FACED + 0.35 ? 1 : 0) } }, seconds)
  draw({ kind: 'image', src: 'films/dead_stars/props/record_face.png', center: [0.5, MIDDLE], width: DISC, opacity: 'on', fade: 0,
    values: { on: s => smooth((s - FACED) / 0.3) * (1 - smooth((s - (HOME - RECORD)) / 0.8)) } }, seconds)
  at(RECORD + heard('record', 'Вояджеров', 0.3) - 0.2, () => { small('обложка «Вояджера», 1977 · карта пульсаров', HOME - now() - 0.1, { at: [0.5, 0.135], size: 0.032, color: GOLD }) })
  at(RECORD + 0.6, () => { set({ blackHoleSize: CLOSE, blackHoleX: 1, blackHoleY: 0.5 + (MIDDLE - 0.5) / LENS, cameraZoom: LENS }) })
  say('record')
  until(HOME)
})
shot('fourteen rhythms, one Sun', () => {
  // Each line of the map leaves the gold and grows to its pulsar's true distance, the Sun in the middle: a kiloparsec is
  // SCALE of the frame's width
  const SCALE = KPC * CLOSE / 100 * LENS
  const seconds = END - now()
  const lift = s => smooth((s - 0.35) / 1.5)
  const sun = [s => MAP[0] + (0.5 - MAP[0]) * lift(s), s => MAP[1] + (MIDDLE - MAP[1]) * lift(s)]
  const start = now()
  draw({ kind: 'line', points: [['ax', 'ay'], ['bx', 'ay']], color: GOLD, width: 0.0025, dash: [0.012, 0.01], fade: 0.25, values: { ax: sun[0], ay: sun[1], bx: s => sun[0](s) + 1.12 * UNIT * (1 + 1.5 * lift(s)), } }, seconds)
  PULSARS.forEach((pulsar, i) => {
    const own = [RAY(pulsar.drawn) * UNIT * Math.cos(pulsar.l * DEG), RAY(pulsar.drawn) * UNIT * Math.sin(pulsar.l * DEG)]
    const at = [pulsar.x * SCALE, pulsar.y * SCALE]
    const x = s => sun[0](s) + own[0] + (at[0] - own[0]) * lift(s)
    const y = s => sun[1](s) - (own[1] + (at[1] - own[1]) * lift(s)) * TALL
    const glowing = s => 0.4 + 0.6 * beat(pulsar.period, start + s)
    draw({ kind: 'line', points: [['ax', 'ay'], ['bx', 'by']], color: GOLD, width: 0.0035, opacity: 'on', fade: 0.25, values: { ax: sun[0], ay: sun[1], bx: x, by: y, on: glowing } }, seconds)
    draw({ kind: 'circle', center: ['x', 'y'], radius: 0.0062, color: RADIO, fill: RADIO, fillOpacity: 1, width: 0.0005, glow: 0.022, opacity: 'on', fade: 0, values: { x, y, on: s => smooth((s - 0.3 - i * 0.05) / 0.4) * (0.3 + 0.7 * beat(pulsar.period, start + s)) } }, seconds)
  })
  const found = start + heard('home', 'Солнце', 0.85) - 0.1
  at(found, () => {
    draw({ kind: 'circle', center: [0.5, MIDDLE], radius: 'r', color: '#ffe3a8', fill: '#fff4d8', fillOpacity: 1, width: 0.0005, glow: 0.06, fade: 0, values: { r: s => 0.017 * Math.min(1, s / 0.35) } }, END - found)
    draw({ kind: 'line', points: [[0.5, MIDDLE + 0.02], [0.5, MIDDLE + 0.135]], color: '#ffe3a8', width: 0.003, draw: 0.4, fade: 0.2 }, END - found)
    caption('Солнце', END - found - 0.05, { at: [0.5, MIDDLE + 0.158], font: 'unbounded', size: 0.06, weight: 700, color: '#ffe3a8', fade: 0.35 })
  })
  small('к центру Галактики →', END - start - 1.6, { at: [0.855, MIDDLE + 0.014], anchor: 'right', size: 0.023, color: GOLD, plate: 'auto' })
  say('home')
  until(END)
})
