// Переход в 4D, clip 6 of films/meditation_4d/meditation_4d.json: attention focused on the questions, then
// knowledge and action: the frame closes in on the warm core, matter streams out of it as the questions are
// asked, and the frame pulls back from "you" through the Earth, the Sun and a galaxy of particles to the cosmic
// web, "you" a gold point at its middle.
// The image kept: the cosmic web, and in its middle one gold point that is "you".
// The question: how do I make my reality myself, how do I want to live this life?
// The turn: the questions are not answered in words: the frame answers by pulling back to the whole universe.
// The climax: "Получай знания и действуй" as the pull back runs through twenty powers of ten.
// The ending: the web, the gold point, the title, black.
// Made blind (no browser, at the operator's word). The scale is films/scale/clips/01_space.js's in its own
// direction, every thing at its own size: L(t), the base-10 logarithm of the frame's short side in metres,
// through keys the voice's seconds set, and a thing of R metres is R / 10^L of the short side; the core
// itself is sized by it, a ball 1.7 m across, so the focus is the frame closing in, not a lens. The particles
// carry the scale at both ends: matter made by "you" (flow C, an outflow from the core as in tracer round 1)
// is at your scale and shrinks away with you; the Milky Way is clip 1's three flows at their own size.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/06_focus.js
/* global film, wait, at, set, caption, draw, mark, meanwhile, drive, input */
const LINES = {
  focus: 'Каждый день фокус твоего внимания на вопросы.',
  how: 'Как мне самому создать свою реальность?',
  life: 'Как я хочу прожить эту жизнь?',
  act: 'Получай знания и действуй.'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the ink, a quieter ink, and the warm gold of "you": the core and every word about it
const INK = '#eef2ff'
const SOFT = '#9fb0c4'
const GOLD = '#ffc46b'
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

// Where every thing stands: the core where the clips before had it
const CX = 0.5
const CY = 0.42
// A share of the short side (the width, in a vertical frame) as a share of the frame's height
const TALL = 1080 / 1920

film({
  size: 'vertical',
  fps: 30,
  seed: 13,
  warmup: 0,
  calm: true,
  settings: {
    ...CORE,
    blackHoleSize: 4,
    blackHoleX: CX,
    blackHoleY: CY,
    followFrequency: 60,
    cameraFloat: 0,
    cameraBank: 0,
    fieldEnabled: false,
    // The ruler: the lensed grid in powers of ten, as clip 1 has it; dark until the pull back
    gridLatticeUnit: 0.01,
    gridSky: 0,
    gridCell: 40,
    gridSkyDecades: 1,
    gridSkyLine: 1.4,
    starsBrightness: 0.5,
    starDensity: 0.25,
    // Matter made by "you": flow C leaving the core's surface (1.5 of its radii) out past the frame, in the
    // core's radii, so it is at your scale and shrinks with you; dark until the questions
    flowC: 0,
    flowCCount: 1500,
    flowCFrom: 1.5,
    flowCTo: 14,
    flowCSpread: 0.4,
    flowCSwirl: 0,
    flowCLife: 3.5,
    flowCTrail: 0.3,
    flowCSize: 1.4,
    flowCColor: '#ffd9a0',
    // The Milky Way, clip 1's (films/scale's): flow A its old disc, flow B its bulge. Its young arms, flow C
    // there, are left out: flow C here is the matter "you" make, gone with you before the galaxy comes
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
    // The cosmic web at the end
    cosmicWeb: 0,
    cosmicWebGalaxies: 16,
    cosmicWebSize: 0.14
  }
})

// ---- the voice's seconds: each line starts a breath after the one before ----
const T_FOCUS = 1.4
const T_HOW = T_FOCUS + long('focus') + GAP
const T_LIFE = T_HOW + long('how') + GAP
const T_ACT = T_LIFE + long('life') + GAP + 0.6
// The pull back reaches the Milky Way as the last line ends, drifts over it, then runs on to the web
const T_GAL = T_ACT + long('act') + 0.8
const END = T_GAL + 5.4

// ---- the frame: one number, L(t) ----

// [second, log10 of the frame's short side in metres]. At 1.18 the core is the size the clips before drew it
// (Black Hole Size 4)
const KEYS = [
  [0, 1.18],
  [T_FOCUS + heard('focus', 'фокус', 0.35), 1.12],
  [T_HOW - 0.2, 0.75], // closed in on the core as attention is named
  [T_LIFE + 0.2, 0.7], // held while matter starts out of it
  [T_ACT, 7.4], // pulled back to the Earth by the last line
  [T_GAL, 21.0], // the Milky Way
  [T_GAL + 1.6, 21.35],
  [T_GAL + 3.8, 25.6], // the cosmic web
  [END, 26.0]
]
for (let k = 1; k < KEYS.length; k++) KEYS[k][0] = Math.max(KEYS[k][0], KEYS[k - 1][0] + 0.3)

// A monotone cubic through the keys (Fritsch and Carlson). The first stretch falls and the rest rises; where
// the slope changes sign the cubic is given a flat tangent, so it never overshoots either way
const L = (() => {
  const n = KEYS.length
  const x = KEYS.map(k => k[0])
  const y = KEYS.map(k => k[1])
  const d = []
  for (let i = 0; i < n - 1; i++) d.push((y[i + 1] - y[i]) / (x[i + 1] - x[i]))
  const m = [d[0]]
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) {
      m.push(0)
      continue
    }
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
const share = (R, t) => R / Math.pow(10, L(t))
const placeAt = (R, a, t) => [CX + share(R, t) * Math.cos(rad(a)), CY - share(R, t) * Math.sin(rad(a)) * TALL]
// The second, after the pull back starts, at which the frame's log has risen to `value`
const atL = value => {
  let lo = T_LIFE
  let hi = END
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2
    if (L(mid) < value) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}
// The second at which R metres have shrunk to `s` of the short side
const when = (R, s) => atL(Math.log10(R / s))
// How lit a thing of R metres is in the pull back: in as it shrinks below `hi` of the short side, out as it
// shrinks to a point (`lo`)
const litBy = (R, t, hi, lo) => smooth(Math.log(share(R, t) / lo) / Math.log(2.5)) * (1 - smooth(Math.log(share(R, t) / hi) / Math.log(2)))
const lit = (t, from, to, rise, fall) => smooth((t - from) / rise) * (1 - smooth((t - (to - fall)) / fall))
const POINT = 0.0018

// ---- lengths, in metres ----
const MPC = 3.086e22
const SUN = 6.957e8
const EARTH = 6.371e6
const GALAXY = 4.73e20
const SUN_FROM_CENTRE = 2.46e20
const VOID = 50 * MPC
const YOU = 0.85 / 1.4
// The core is sized by the frame until it is smaller than a point, where the gold point below takes it over
const youShare = t => share(YOU, t)
const youSize = t => youShare(t) >= 0.001 ? Math.min(60, 100 * youShare(t)) : 0
const youLight = t => smooth(Math.log(youShare(t) / 0.001) / Math.log(3))
const T_POINT = when(YOU, 0.003)

// The galaxy, in the pull back: in once its middle comes into the frame, out once its disc is a speck; the flows
// turn round the hole, which glides to the galaxy's middle while they are lit (the core is gone by then)
const GAL_IN = when(SUN_FROM_CENTRE, 0.889)
const GAL_OUT = when(GALAXY, 0.004)
const GAL_ANGLE = 200
const galaxyLight = t => lit(t, GAL_IN, GAL_OUT, 0.8, 0.8)
const galaxyCentre = t => placeAt(SUN_FROM_CENTRE, GAL_ANGLE, clamp(t, GAL_IN, GAL_OUT))
const holePlace = (t, k) => {
  const base = k === 0 ? CX : CY
  const there = clamp(galaxyCentre(t)[k], 0, 1)
  return base + (there - base) * smooth((t - (GAL_IN - 0.6)) / 0.6) * (1 - smooth((t - GAL_OUT) / 1.2))
}
const units = R => t => clamp(share(R, t) / 0.01, 0.2, 200)
const GALAXY_PACE = 0.03
const discRadius = units(SUN_FROM_CENTRE)

meanwhile(() => drive({
  fade: s => Math.max(1 - smooth((s - 0.1) / 1.2), smooth((s - (END - 1.2)) / 1.2)),
  blackHoleSize: s => youSize(s),
  neutronStar: s => 1.4 * youLight(s),
  blackHoleX: s => holePlace(s, 0),
  blackHoleY: s => holePlace(s, 1),
  // Matter made by "you" from the first question on, at your scale: it shrinks with the core and goes with it
  flowC: s => 2 * smooth((s - (T_HOW + heard('how', 'создать', 0.5) - 0.4)) / 1.6) * smooth(Math.log(youShare(s) / 0.004) / Math.log(4)),
  flowA: s => 0.8 * galaxyLight(s),
  flowAFrom: discRadius,
  flowATo: discRadius,
  flowASpread: units(0.85 * GALAXY),
  flowASwirl: s => Math.min(GALAXY_PACE * discRadius(s), 5),
  flowB: s => 2 * galaxyLight(s),
  flowBFrom: units(0.07 * GALAXY),
  flowBTo: units(0.07 * GALAXY),
  flowBSpread: units(0.14 * GALAXY),
  // in over a power and a half of ten, so the fast pull back past it brightens it over seconds
  cosmicWeb: s => 1.6 * smooth((L(s) - 24.3) / 1.5),
  cosmicWebHole: s => Math.min(100 * share(250 * MPC, s), 400),
  cosmicWebCell: s => clamp(100 * VOID / Math.pow(10, L(s)), 0.05, 2000),
  // The ruler comes in as the pull back starts
  gridSkyZoom: s => L(s) + Math.log10(0.4) + 40,
  gridSky: s => (0.2 + 0.1 * (1 - smooth((L(s) + 0.5) / 2))) * smooth((s - T_LIFE) / 1.2),
  starsBrightness: s => 0.5 + 0.8 * smooth((L(s) - 1) / 3) * (1 - smooth((L(s) - 14) / 4)) - 0.5 * smooth((L(s) - 14) / 4)
}, END))

// ---- what is passed on the way, each at its own size round the middle ----

// The real galaxies, films/scale's map in eleven levels, in its own direction
const MAPS = [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512]
const native = E => Math.log10(2 * E * MPC / (2048 / 1080))
const OCTAVE = Math.log10(2)
MAPS.forEach((E, k) => {
  const first = k === 0
  const last = k === MAPS.length - 1
  const into = first ? 21.75 : native(MAPS[k - 1])
  const away = last ? 26.3 : native(MAPS[k + 1])
  const from = atL(into)
  const to = atL(away)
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

// A photograph of a body at the middle, from when it shrinks below `hi` of the short side to a point
function picture (R, src, disc, hi, lo) {
  const from = when(R, hi)
  const to = when(R, lo)
  if (to - from < 0.05) return
  at(from, () => draw({
    kind: 'image', src, center: [CX, CY], width: 'w', opacity: 'o',
    values: { w: s => 2 * share(R, from + s) / disc, o: s => litBy(R, from + s, hi, lo) }
  }, to - from))
}
picture(EARTH, 'films/fourth_dimension/earth.png', 0.78, 0.45, 0.002)
picture(SUN, 'films/pictures/sun.png', 1, 0.45, 0.0005)

// "You", once smaller than a point: a gold point at the middle of everything that follows, with its word
at(T_POINT, () => {
  draw({ kind: 'circle', center: [CX, CY], radius: 2 * POINT, fill: GOLD, color: GOLD, glow: 4 * POINT, opacity: 'o', values: { o: s => smooth(s / 0.6) } }, END - T_POINT)
})
at(GAL_OUT + 0.4, () => {
  caption('ты', END - 0.4 - (GAL_OUT + 0.4), { at: [CX + 0.045, CY - 0.012], anchor: 'left', size: 0.032, font: 'noto', weight: 600, color: GOLD, fade: 0.5 })
})

// The counter, as clip 1 has it, from the pull back on
{
  const START = T_LIFE + 0.4
  const STOP = END - 1.2
  const cellPower = t => Math.floor(L(t) + Math.log10(0.4))
  const steps = [START]
  for (let t = START; t < STOP; t += 1 / 240) {
    if (cellPower(t) !== cellPower(steps[steps.length - 1])) steps.push(t)
  }
  steps.push(STOP)
  const o = (a, s) => smooth((a + s - START) / 0.8) * (1 - smooth((a + s - (STOP - 0.6)) / 0.6))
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
  })
}

// ---- the words ----

const label = (text, from, to) => at(from, () => caption(text, to - from, { at: [0.5, 0.27], size: 0.032, font: 'noto', color: SOFT, fade: 0.4, plate: 0.3 }))
at(T_FOCUS, () => {
  say('focus')
  const from = T_FOCUS + heard('focus', 'фокус', 0.35) - 0.3
  at(from, () => { keep('*{фокус} внимания', T_HOW + 0.1 - from) })
})
at(T_HOW, () => {
  const spoken = say('how')
  const from = T_HOW + 0.6
  at(from, () => { keep('как мне самому создать\n*{свою реальность}?', T_LIFE + 0.1 - from, { reveal: 'words', revealOver: Math.max(0.8, spoken - 0.6) }) })
})
at(T_LIFE, () => {
  const spoken = say('life')
  const from = T_LIFE + 0.6
  at(from, () => { keep('как я хочу прожить\n*{эту жизнь}?', T_ACT - from, { reveal: 'words', revealOver: Math.max(0.8, spoken - 0.6) }) })
})
at(T_ACT, () => {
  const spoken = say('act')
  const from = T_ACT + 0.5
  at(from, () => { keep('получай знания\nи *{действуй}', T_GAL + 2.2 - from) })
})
label('Млечный Путь', T_GAL - 0.1, T_GAL + 1.8)
// The closing title over the web
at(T_GAL + 2.6, () => {
  caption('ПЕРЕХОД\nВ 4D РЕАЛЬНОСТЬ', END - (T_GAL + 2.6), { at: [0.5, 0.27], size: 0.075, font: 'unbounded', color: INK, fade: 0.8 })
})

wait(END)
