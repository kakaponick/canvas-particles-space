// Переход в 4D, clip 1 of films/meditation_4d/meditation_4d.json: the whole universe narrows to one warm
// point, "you", and the dive goes on inward, through a cell to an atom: inside is where matter is made.
// The image kept: the observable universe, a galaxy of particles, the Sun and the Earth falling away into one
// warm ball, the field streaking past as fast as the dive goes and standing still where it stops.
// The question: where does what you want come from?
// The turn: the dive does not stop at "you": it goes inside, through a cell, down to an atom.
// The climax: the atom, held, as the line says that what is not made inside has nowhere to come from.
// The ending: the atom's cloud fades to black; the next clip opens on its chapter card.
// Made blind (no browser, at the operator's word). The scale is films/scale/clips/01_space.js's run the other
// way, every thing at its own size: L(t), the base-10 logarithm of the frame's short side in metres, a
// monotone curve through keys the voice's seconds set; a thing of R metres is R / 10^L of the short side. The
// ruler is the lensed grid in powers of ten with its counter, as there. The particles carry the scale: the
// field's flight runs as fast as the frame falls through the powers of ten (Base Speed follows the slope of
// L), so it streaks between the stops and stands dark at each; the Milky Way is three flows at its own size
// (films/scale's old disc, young arms and bulge, their radii in Lattice Units read from L); the atom is flow B
// as its electron's cloud.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/01_only.js
/* global film, wait, at, set, caption, draw, mark, meanwhile, drive, input */
const LINES = {
  title: 'Переход в четыре-дэ реальность.',
  only: 'В четыре-дэ реальности есть только ты.',
  inside: 'Если ты внутри себя не создашь то, что тебе хочется иметь в материи, этому неоткуда будет взяться.'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the ink, a quieter ink, and the warm gold of "you": the core and every word about it
const INK = '#eef2ff'
const SOFT = '#9fb0c4'
const GOLD = '#ffc46b'
// The field's colour in every clip: starlight, white with a little blue
const PALE = [{ r: 232, g: 238, b: 252, enabled: true, percent: 80 }, { r: 190, g: 214, b: 255, enabled: true, percent: 20 }]
// Until the voice has spoken a line it takes what its words would at 125 a minute, the author's calm pace
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 125).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length
const say = name => { mark('say:' + name); return long(name) }
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
// A breath between two lines
const GAP = 0.7
// The phrase of a line the viewer keeps, low on the frame and clear of a reel's buttons
const keep = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.71], size: 0.05, font: 'noto', weight: 500, color: INK, accent: GOLD, plate: 0.3, fade: 0.5, width: 0.8, ...more })
// "You": a warm core, a neutron star's ball drawn in the hole's stead (its lens and ring are a hole's, so off)
const CORE = {
  lensingEnabled: false,
  ringEnabled: false,
  neutronStar: 1.4,
  neutronSurface: 1.4,
  neutronColor: '#5a2600',
  neutronVeinColor: '#ffc46b',
  neutronCoreColor: '#fff6e0',
  neutronGlow: 1.2,
  neutronGlowLight: 0.8,
  neutronTurn: 0.03
}
// ---- end of the kit ----

// Where every thing stands: the frame's middle a little high, so the words below keep clear
const CX = 0.5
const CY = 0.45
// A share of the short side (the width, in a vertical frame) as a share of the frame's height
const TALL = 1080 / 1920

film({
  size: 'vertical',
  fps: 30,
  seed: 61,
  warmup: 0,
  calm: true,
  settings: {
    ...CORE,
    // No core yet: it grows in once "you" is larger than a point
    neutronStar: 0,
    blackHoleSize: 0,
    blackHoleX: CX,
    blackHoleY: CY,
    followFrequency: 60,
    cameraFloat: 0,
    cameraBank: 0,
    // The field: the flight alone moves it (no pull, nothing taken), so its light is the dive's pace
    baseSpeed: 0,
    gravityStrength: 0,
    horizonScale: 0,
    trailIntensity: 0.08,
    colorPalette: PALE,
    // The ruler: the lensed grid drawn in powers of ten, one cell one power of ten of metres
    gridLatticeUnit: 0.01,
    gridSky: 0.3,
    gridCell: 40,
    gridSkyDecades: 1,
    gridSkyLine: 1.4,
    starsBrightness: 0,
    starDensity: 0.25,
    // The Milky Way, films/scale's: flow A its old disc on circular orbits at a flat rotation curve, flow C its
    // young stars born on two arms they then drift through, flow B its bulge turning as a wheel
    flowA: 0,
    flowACount: 14000,
    flowAFalloff: 1,
    flowALife: 40,
    flowATrail: 1,
    flowASize: 1,
    flowAColor: '#ffe2bd',
    flowB: 0,
    flowBCount: 7000,
    flowBFalloff: 0,
    flowBSwirl: 0.08,
    flowBLife: 14,
    flowBTrail: 1.2,
    flowBSize: 1.3,
    flowBColor: '#ffd9a0',
    flowC: 0,
    flowCCount: 12000,
    flowCFalloff: 1,
    flowCLife: 2.2,
    flowCTrail: 0.8,
    flowCSize: 1,
    flowCColor: '#cfe0ff',
    flowCArms: 2,
    flowCArmWidth: 0.1,
    flowCArmPitch: 13,
    // The cosmic web's galaxies; its brightness and voids are driven below
    cosmicWebGalaxies: 16,
    cosmicWebSize: 0.14,
    // The young universe's plasma past the wall of the microwave background, the edge of all we can see
    plasma: 1,
    plasmaGrain: 60,
    plasmaMottle: 0.3,
    plasmaBoil: 0,
    plasmaColor: '#ff7a2e',
    plasmaHotColor: '#ffc88a'
  }
})

// ---- the voice's seconds: each line starts a breath after the one before ----
const T_TITLE = 0.9
const T_TITLE_END = T_TITLE + long('title')
// The dive reaches the Milky Way a little after the title, drifts over it, then falls to the Sun
const T_GAL = T_TITLE_END + 1.8
const T_ONLY = T_GAL + 3.4
const T_INSIDE = T_ONLY + long('only') + GAP
const END = T_INSIDE + long('inside') + 2.4

// ---- the dive: one number, L(t) ----

// [second, log10 of the frame's short side in metres], each stop where the voice reaches it
const KEYS = [
  [0, 27.3], // the observable universe, its wall of the microwave background a ring round the middle
  [T_TITLE_END + 0.3, 24.6], // into the cosmic web and the map of real galaxies
  [T_GAL, 21.2], // the Milky Way
  [T_GAL + 1.6, 20.95],
  [T_ONLY - 0.2, 9.5], // through the Sun's neighbours down to the Sun
  [T_ONLY + heard('only', 'реальности', 0.4), 7.4], // the Earth
  [T_ONLY + long('only') + 0.3, 1.0], // you, on "ты"
  [T_INSIDE + heard('inside', 'внутри', 0.12) + 0.2, 0.85], // a breath at you, then inward on "внутри"
  // slowly through the ball while its light goes, so it darkens over half a second rather than flashing gold
  // across the frame (the first render: 30 to 108 and back to 20 in 0.5 s)
  [T_INSIDE + heard('inside', 'внутри', 0.12) + 1.1, 0.25],
  [T_INSIDE + heard('inside', 'материи', 0.62), -9.85], // a cell, then an atom on "в материи"
  [END, -10.05] // the atom, held
]
// Keys at least 0.3 s apart, so a voice faster than the guess never folds the curve back
for (let k = 1; k < KEYS.length; k++) KEYS[k][0] = Math.max(KEYS[k][0], KEYS[k - 1][0] + 0.3)

// A monotone cubic through the keys (Fritsch and Carlson): it never overshoots, so the dive never turns back
const L = (() => {
  const n = KEYS.length
  const x = KEYS.map(k => k[0])
  const y = KEYS.map(k => k[1])
  const d = []
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]))
  const m = [d[0]]
  for (let i = 1; i < n - 1; i++) {
    const h0 = x[i] - x[i - 1]
    const h1 = x[i + 1] - x[i]
    const w1 = 2 * h1 + h0
    const w2 = h1 + 2 * h0
    m.push((w1 + w2) / (w1 / d[i - 1] + w2 / d[i]))
  }
  m.push(d[n - 2])
  return t => {
    const at = Math.min(Math.max(t, x[0]), x[n - 1])
    let i = 0
    while (i < n - 2 && x[i + 1] < at) i++
    const h = x[i + 1] - x[i]
    const u = (at - x[i]) / h
    const u2 = u * u
    const u3 = u2 * u
    return (2 * u3 - 3 * u2 + 1) * y[i] + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * y[i + 1] + (u3 - u2) * h * m[i + 1]
  }
})()

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
const rad = a => a * Math.PI / 180
// A length of R metres as a share of the frame's short side at second t
const share = (R, t) => R / Math.pow(10, L(t))
// The place on the frame R metres from the middle at `a` degrees (0 right, 90 up)
const placeAt = (R, a, t) => [CX + share(R, t) * Math.cos(rad(a)), CY - share(R, t) * Math.sin(rad(a)) * TALL]
// The second at which the frame's log has fallen to `value` (L only falls)
const atL = value => {
  let lo = 0
  let hi = END
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2
    if (L(mid) > value) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
// The second at which R metres have grown to `s` of the short side
const grown = (R, s) => atL(Math.log10(R / s))
// How lit a thing of R metres is at second t: in as it grows out of a point (`lo` of the short side), out as
// it grows past `hi`, which the dive goes through
const litBy = (R, t, lo, hi) => smooth(Math.log(share(R, t) / lo) / Math.log(2.5)) * (1 - smooth(Math.log(share(R, t) / (hi / 2)) / Math.log(2)))
// On over [from, to]: in over `rise` seconds, out over `fall` before `to`
const lit = (t, from, to, rise, fall) => smooth((t - from) / rise) * (1 - smooth((t - (to - fall)) / fall))
const POINT = 0.0018 // the radius of a thing smaller than a point, a share of the short side: two pixels

// ---- lengths, in metres ----
const MPC = 3.086e22
const SUN = 6.957e8
const EARTH = 6.371e6
const CELL = 3.9e-6 // a red blood cell's radius
const BOHR = 5.29e-11
const GALAXY = 4.73e20 // the Milky Way's disc, 50 000 light years
const SUN_FROM_CENTRE = 2.46e20 // 26 000 light years
const VOID = 50 * MPC // the gap between two voids' middles
const OBSERVABLE = 4.40e26 // the Big Bang's horizon, 46.5 billion light years
const LAST_SCATTERING = 4.32e26 // the wall of the microwave background
// "You": a ball as tall as a person, 1.7 m; the hole under the core is its 1.4th, which the neutron star's
// ball covers
const YOU = 0.85 / 1.4
// Going in, its light goes while the ball grows from 0.15 to 0.3 of the short side (0.42 to 0.84 of the
// width): a neutron star's ball darkens toward black as its brightness falls and never lets through what is
// behind it, so a gold ball left lit until it filled the frame was a flash
const youLight = t => litBy(YOU, t, 0.002, 0.3)
// As it darkens, its surface comes down from 1.4 radii to the shadow's own edge (1), so the dark disc holds its
// size instead of growing; once the light is out, the hole under it, as black and as large, closes like an iris
// onto the inside instead of vanishing on a frame
const youSurface = t => 1 + 0.4 * (1 - smooth(Math.log(share(YOU, t) / 0.22) / Math.log(0.3 / 0.22)))
const T_ENTER = grown(YOU, 0.3)
const youSize = t => t >= T_ENTER ? 30 * (1 - smooth((t - T_ENTER) / 0.7)) : youLight(t) > 0 ? Math.min(60, 100 * share(YOU, t)) : 0

// The galaxy: in once its disc is more than a speck, out once its middle leaves the frame. The flows turn round
// the hole, which stands at the galaxy's middle while they are lit (it has no size then): the Sun, at the
// frame's middle, is 26 000 light years out from there
const GAL_IN = grown(GALAXY, 0.004)
const GAL_OUT = grown(SUN_FROM_CENTRE, 0.889)
const GAL_ANGLE = 200
const galaxyLight = t => lit(t, GAL_IN, GAL_OUT, 0.8, 0.6)
const galaxyCentre = t => placeAt(SUN_FROM_CENTRE, GAL_ANGLE, clamp(t, GAL_IN, GAL_OUT))
const holePlace = (t, k) => {
  const base = k === 0 ? CX : CY
  const there = clamp(galaxyCentre(t)[k], 0, 1)
  return base + (there - base) * smooth((t - (GAL_IN - 0.6)) / 0.6) * (1 - smooth((t - GAL_OUT) / 1.2))
}
// The atom's cloud: in once the atom is more than a few pixels
const ATOM_IN = grown(BOHR, 0.004)
// over a power of ten of its growth, so the fast dive lights it over a few frames, not one
const atomLight = t => smooth(Math.log(share(BOHR, t) / 0.004) / Math.log(10))
// Flow radii with no hole are in Lattice Unit, 1% of the short side
const units = R => t => clamp(share(R, t) / 0.01, 0.2, 200)
// Flow B is the bulge, then the atom's cloud: between the two, while it is dark, its radii pass from one to
// the other on a log scale, so no track leaps
const B_SWITCH = (GAL_OUT + ATOM_IN) / 2
const blend = (first, second) => t => {
  const u = smooth((t - (GAL_OUT + 0.6)) / Math.max(ATOM_IN - 0.6 - (GAL_OUT + 0.6), 0.1))
  return Math.exp(Math.log(first(t)) * (1 - u) + Math.log(second(t)) * u)
}
// The galaxy's pace: turns a second at the Sun's orbit. At a flat rotation curve (Falloff 1) Swirl is the pace at
// one Lattice Unit, so it is driven as this pace times the orbit's radius, and the zoom leaves the pace alone
const GALAXY_PACE = 0.03
const discRadius = units(SUN_FROM_CENTRE)
// The dive's pace, powers of ten a second
const pace = t => Math.abs(L(t + 0.02) - L(t - 0.02)) / 0.04

meanwhile(() => drive({
  fade: s => Math.max(1 - smooth((s - 0.1) / 1.2), smooth((s - (END - 0.9)) / 0.9)),
  // The field flies as fast as the frame falls through the powers of ten: streaks while it dives, dark where it
  // stops (at the galaxy, at you, at the atom), since a particle's light is its own speed
  baseSpeed: s => Math.min(10, 1.8 * pace(s)),
  blackHoleSize: s => youSize(s),
  neutronStar: s => 1.4 * youLight(s),
  neutronSurface: s => youSurface(s),
  blackHoleX: s => holePlace(s, 0),
  blackHoleY: s => holePlace(s, 1),
  flowA: s => 0.7 * galaxyLight(s),
  flowAFrom: discRadius,
  flowATo: discRadius,
  flowASpread: units(0.85 * GALAXY),
  flowASwirl: s => Math.min(GALAXY_PACE * discRadius(s), 5),
  flowC: s => 1.1 * galaxyLight(s),
  flowCFrom: discRadius,
  flowCTo: discRadius,
  flowCSpread: units(0.85 * GALAXY),
  flowCSwirl: s => Math.min(GALAXY_PACE * discRadius(s), 5),
  flowB: s => s < B_SWITCH ? 2 * galaxyLight(s) : 1.1 * atomLight(s),
  flowBFrom: blend(units(0.07 * GALAXY), units(0.9 * BOHR)),
  flowBTo: blend(units(0.07 * GALAXY), units(0.9 * BOHR)),
  flowBSpread: blend(units(0.14 * GALAXY), units(1.8 * BOHR)),
  // The cosmic web round the catalogues' map, gone as the frame comes down to one galaxy
  cosmicWeb: s => 1.6 * smooth((L(s) - 24.9) / 0.4),
  cosmicWebHole: s => Math.min(100 * share(250 * MPC, s), 400),
  cosmicWebCell: s => clamp(100 * VOID / Math.pow(10, L(s)), 0.05, 2000),
  // The wall of the microwave background and the hotter plasma past it, out to the Big Bang's horizon
  plasmaRadius: s => Math.min(100 * share(LAST_SCATTERING, s), 400),
  plasmaDepth: s => Math.min(100 * share(OBSERVABLE - LAST_SCATTERING, s), 100),
  // The ruler: Grid Zoom is the log of the frame itself, which only falls, so the scene folds the cell back
  // with no jump on any track; brighter in the small, where there are no stars
  gridSkyZoom: s => L(s) + Math.log10(0.4) + 40,
  gridSky: s => 0.2 + 0.1 * (1 - smooth((L(s) + 0.5) / 2)),
  // The stars come in over four powers of ten, so the fast dive past them brightens them over a few frames
  starsBrightness: s => 1.3 * smooth((L(s) - 0.5) / 2) * (1 - smooth((L(s) - 14) / 4))
}, END))

// Flow B becomes the atom's cloud while it is dark: a quick, short-lived blur round the nucleus
at(B_SWITCH, () => set({ flowBSwirl: 1.2, flowBLife: 0.5, flowBTrail: 0.02, flowBSize: 1.2, flowBColor: '#9fd0ff', flowBCount: 9000 }))

// ---- what is passed on the way, each at its own size round the middle ----

// The real galaxies: films/scale's map of the nearby universe in eleven levels a power of two apart, each
// strongest where its pixel is the frame's (films/scale/clips/01_space.js says how it is drawn)
const MAPS = [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512]
const native = E => Math.log10(2 * E * MPC / (2048 / 1080))
const OCTAVE = Math.log10(2)
MAPS.forEach((E, k) => {
  const first = k === 0
  const last = k === MAPS.length - 1
  const into = first ? 21.75 : native(MAPS[k - 1])
  const away = last ? 26.3 : native(MAPS[k + 1])
  const from = atL(away)
  const to = atL(into)
  const weight = l => {
    if (l < native(E)) return first ? smooth((l - 21.75) / 0.25) : 1 - (native(E) - l) / OCTAVE
    return last ? 1 - smooth((l - 26.0) / 0.3) : 1 - (l - native(E)) / OCTAVE
  }
  if (to - from < 0.05) return
  at(from, () => draw({
    kind: 'image', src: `films/pictures/map_${E}.png`, center: [CX, CY], width: 'w', opacity: 'o',
    values: { w: s => share(2 * E * MPC, from + s), o: s => clamp(weight(L(from + s)), 0, 1) }
  }, to - from))
})

// A photograph of a body R metres in radius at the middle, its disc `disc` of the picture's half side, from a
// point until it fills the frame
function picture (R, src, disc, lo, hi) {
  const from = grown(R, lo)
  const to = grown(R, hi)
  at(from, () => draw({
    kind: 'image', src, center: [CX, CY], width: 'w', opacity: 'o',
    values: { w: s => 2 * share(R, from + s) / disc, o: s => litBy(R, from + s, lo, hi) }
  }, to - from))
}
// The Sun from SDO and the Earth from Apollo 17, NASA's, as films/scale has them
picture(SUN, 'films/pictures/sun.png', 1, 0.0005, 0.9)
picture(EARTH, 'films/fourth_dimension/earth.png', 0.78, 0.002, 0.9)

// Inside: a red blood cell's outline, then the atom's nucleus, a point in the middle of its cloud
{
  const from = grown(CELL, 0.004)
  const to = grown(CELL, 1.2)
  at(from, () => draw({
    kind: 'circle', center: [CX, CY], radius: 'r', color: '#ff7a7a', fill: '#ff5a5a', fillOpacity: 0.2, width: 0.003, opacity: 'o',
    values: { r: s => share(CELL, from + s), o: s => litBy(CELL, from + s, 0.004, 1.2) }
  }, to - from))
}
at(ATOM_IN, () => draw({
  kind: 'circle', center: [CX, CY], radius: POINT, fill: '#ffb38a', color: '#ffb38a', glow: 1.6 * POINT, opacity: 'o',
  values: { o: s => smooth(s / 0.6) * (1 - smooth((ATOM_IN + s - (END - 0.9)) / 0.9)) }
}, END - ATOM_IN))

// The counter: one cell of the grid as a power of ten of metres, a bar one cell long under it. Each power is a
// caption and a bar of its own, from the second the cell becomes it to the second it falls past it
{
  const START = 1.6
  const STOP = END - 0.9
  const cellPower = t => Math.floor(L(t) + Math.log10(0.4))
  const steps = [START]
  for (let t = START; t < STOP; t += 1 / 240) {
    if (cellPower(t) !== cellPower(steps[steps.length - 1])) steps.push(t)
  }
  steps.push(STOP)
  const o = (a, s) => smooth((a + s - START) / 0.8)
  const ruler = { kind: 'line', color: INK, width: 0.003, opacity: 'o' }
  for (let k = 0; k < steps.length - 1; k++) {
    const a = steps[k]
    const n = cellPower(a + 1e-6)
    const cell = s => 0.07 + Math.pow(10, n - L(a + s))
    const span = steps[k + 1] - a - 1e-4
    at(a, () => {
      caption(`10^{${n}} м`, span, { at: [0.07, 0.115], anchor: 'left', align: 'left', font: 'unbounded', size: 0.05, fade: 0, opacity: 'o', plate: 0.35, values: { o: s => o(a, s) } })
      draw({ ...ruler, points: [[0.07, 0.15], ['x', 0.15]], values: { x: cell, o: s => o(a, s) } }, span)
      draw({ ...ruler, points: [['x', 0.143], ['x', 0.157]], values: { x: cell, o: s => o(a, s) } }, span)
    })
  }
  at(START, () => {
    draw({ ...ruler, points: [[0.07, 0.143], [0.07, 0.157]], values: { o: s => o(START, s) } }, STOP - START)
    caption('одна клетка сетки', STOP - START, { at: [0.07, 0.175], anchor: 'left', align: 'left', font: 'noto', size: 0.026, color: SOFT, fade: 0, plate: 0.35, opacity: 'o', values: { o: s => smooth(s / 0.8) } })
  })
}

// ---- the words ----

const label = (text, from, to) => at(from, () => caption(text, to - from, { at: [0.5, 0.29], size: 0.032, font: 'noto', color: SOFT, fade: 0.4, plate: 0.3 }))
at(T_TITLE, () => {
  const spoken = say('title')
  caption('ПЕРЕХОД\nВ 4D РЕАЛЬНОСТЬ', spoken + 0.8, { at: [0.5, 0.29], size: 0.075, font: 'unbounded', color: INK, fade: 0.5 })
  caption('наблюдаемая Вселенная', spoken + 0.6, { at: [0.5, 0.71], size: 0.03, font: 'noto', color: SOFT, fade: 0.5, plate: 0.3 })
})
label('Млечный Путь', T_GAL - 0.2, T_GAL + 1.8)
at(T_ONLY, () => {
  const spoken = say('only')
  // Held into the next line, until the words of the inside come
  const from = T_ONLY + spoken - 0.2
  at(from, () => { keep('только *{ты}', T_INSIDE + heard('inside', 'материи', 0.62) - 0.9 - from) })
})
at(T_INSIDE, () => {
  const spoken = say('inside')
  const from = T_INSIDE + heard('inside', 'материи', 0.62) - 0.3
  at(from, () => { keep('*{внутри} → в материи', END - 0.6 - from) })
  // The atom named once the dive has slowed on it
  label('атом водорода', from + 0.8, END - 1)
})

wait(END)
