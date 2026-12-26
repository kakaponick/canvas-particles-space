// О чём стучат мёртвые звёзды, clip 10 of films/dead_stars/dead_stars.json: the map home. The Galaxy with the fourteen
// pulsars of the Voyagers' golden record at their true places, each blinking at its own period (the slowest 3.7 s, the
// fastest 33 thousandths); the record; its lines grown to the true distances, and the Sun.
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
// frame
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
// Its two radio beams, light no eye sees: as wide as a young pulsar's of ten turns a second, whatever turn is shown. The
// record holder's, at 716, would wind round it in a spiral
const BEAMS = { neutronBeam: 0.8, neutronPeriod: 0.1, neutronField: 12, neutronBeamColor: RADIO }
// The same star through a lens twice as long, from twice as far: the camera stands farther off than a beam is seen to
// reach, so one that swings toward it still runs out of the frame. Zooms beside it are doubled
const AFAR = { blackHoleSize: 3, skySize: 1920, fieldLineWidth: 1 }
// The star turning `rate` times a second, its magnetic north pole at `from` degrees round the axis (0 right, 90 away from
// the camera, 180 left, 270 toward it) as the film starts
const turning = (rate, from = 0) => set({ neutronTurn: rate, neutronPhase: (from + 180) % 360 - 180 })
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
// The Galaxy is the scene's own, seen from its north, where it turns clockwise (the engine's other face, Galaxy Tilt 180),
// its middle SUN kiloparsecs to the right of the Sun, which stands at the hole's place. Its bar lies 28 degrees off the line
// between them, the near end at the longitudes past 0 (Bland-Hawthorn and Gerhard 2016). Seen by a long lens, so the frame
// is a flat map: a kiloparsec is wide(s) / ACROSS of its width
const ACROSS = 30
const SUN = 8.2
const LENS = 4
const TALL = 1080 / 1920
// The Sun on the frame and the Galaxy's disc across, in shares of the width: over the first shot, then for the last
const FIRST = { sun: 0.34, y: 0.42 }
const wide = s => 0.8 + 0.75 * smooth(s / (RECORD + 0.6))
const CLOSE = 3.4
const framed = (x, y, across) => ({ blackHoleX: x, blackHoleY: y, galaxySize: 100 * across / LENS })
film({
  size: 'vertical', fps: 60, seed: 3, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0, blackHoleFollowing: false, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraZoom: LENS,
    galaxy: 0.8, galaxyTilt: 180, galaxyNode: 0, galaxyTurn: 28, galaxyPace: 0, galaxyAcross: SUN / 0.3066, ...framed(FIRST.sun, FIRST.y, wide(0)),
    starsBrightness: 1, starDensity: 0.25, starsTwinkle: 0, bloom: 1.2, bloomThreshold: 0.6, filmGrain: 0.03
  }
})
// How brightly a pulsar of a period stands at second s: a short knock each turn, its glow gone in a tenth of a second
const beat = (period, s) => { const since = ((s % period) + period) % period; return Math.exp(-since / 0.09) }
const pulsars = seconds => PULSARS.forEach(pulsar => {
  const from = now()
  const kpc = s => wide(from + s) / ACROSS
  draw({ kind: 'circle', center: ['x', 'y'], radius: 0.0095, color: '#ffffff', fill: RADIO, fillOpacity: 1, width: 0.0025, glow: 0.035, opacity: 'on', fade: 0.3,
    values: { x: s => FIRST.sun + pulsar.x * kpc(s), y: s => FIRST.y - pulsar.y * kpc(s) * TALL, on: s => 0.5 + 0.5 * beat(pulsar.period, from + s) } }, seconds)
})

shot('fourteen clocks in the Galaxy', () => {
  meanwhile(() => { drive({ galaxySize: s => framed(FIRST.sun, FIRST.y, wide(s)).galaxySize }, RECORD + 0.55) })
  pulsars(RECORD + 0.25)
  small('14 пульсаров на своих местах в Галактике', RECORD - 0.5, { at: [0.5, 0.135], size: 0.036, color: INK, plate: 'auto' })
  wait(START)
  say('clocks')
  until(RECORD)
})
// The record's picture on the frame: where its map's middle stands and how long its unit is, in shares of the width
const DISC = 0.9
const MIDDLE = 0.42
const UNIT = DISC / 2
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
  at(RECORD + 0.6, () => { set({ ...framed(0.5, MIDDLE, CLOSE), galaxy: 0.5 }) })
  say('record')
  until(HOME)
})
shot('fourteen rhythms, one Sun', () => {
  // Each line of the map leaves the gold and grows to its pulsar's true distance, the Sun in the middle: a kiloparsec is
  // SCALE of the frame's width
  const SCALE = CLOSE / ACROSS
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
