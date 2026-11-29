// Sixty-one orders, the first clip: one pull back from the Planck length to the edge of the observable
// universe, the frame's height running from 10^-34 to 10^27 metres; the second clip (02_back.js) runs time
// back from there to the Big Bang. The journey is the film's "powers" (src/lib/film_powers.ts): its keys are the
// log of the frame's height in metres, and it draws on the way every body it knows at its true size, the
// ruler (the lensed grid in powers of ten, with the counter and the bar of one cell), the background stars,
// the Earth (NASA's Blue Marble on a globe), the Sun (SDO's photograph), a man, a red blood cell, the atom
// with its electron's cloud, the Sun's real neighbours, the Milky Way of three flows on circular orbits at its
// flat rotation curve (the hole carried to its centre), the real galaxies of two catalogues in eleven levels,
// the cosmic web round them and the young universe's plasma past the wall of the microwave background.
//
// What is this film's own is drawn here by the same frame's size (scale.L): a black hole at every scale it
// can have, each at its true size for the frame (a Planck-mass hole that evaporates, the Earth squeezed into
// one, Cygnus X-1 with Moscow inside its shadow and its disc (flow A), Sgr A* with the Sun a dot in its middle,
// M87* with the Solar System and Voyager 1 inside its shadow), the collider's limit, the proton, a virus, the
// Moon's orbit, the planets, Andromeda and the Triangulum (NASA's GALEX photographs), the Virgo Cluster with the
// infall round it (flow A), Laniakea with its motions converging on the Great Attractor (flow C), the Hubble
// sphere, and every word. Its flows are measured in metres, so the zoom alone sizes them, and powers borrows
// flows A, B and C only while the atom and the Milky Way show. Labels ride what they name.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/scale/clips/01_space.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/scale/scale.json films/scale/out/scale.mp4
// The narration is LINES below and in the second clip, spoken by films/scale/voice.mjs into
// films/scale/out/scale.wav.
/* global film, set, drive, wait, caption, draw, meanwhile, at, mark, powers */
film({
  size: '1080p', fps: 60, seed: 61, preset: 'Schwarzschild',
  settings: {
    fieldEnabled: false, blackHoleSize: 26, followFrequency: 60, cameraFloat: 0, cameraBank: 0,
    // Flow A: Cygnus X-1's disc, in the hole's radii, drawn as light sees it; the infall round the Virgo
    // Cluster later
    flowACount: 7000, flowAFrom: 1.9, flowATo: 1.9, flowASpread: 1, flowASwirl: 0.5, flowALife: 10, flowATrail: 0.6,
    flowASize: 1.3, flowAColor: '#ffcf9a', flowTrace: 1
  }
})

// --- The narration ----------------------------------------------------------------------------------------

// What the narrator says (films/scale/voice.mjs speaks it), by name, spelled the way it is spoken, and the
// second each line starts at. The film does not wait for the voice: each line must end before the next one
// starts, which the mix checks
const LINES = {
  title: 'Шестьдесят один порядок. От планковской длины до края Вселенной.',
  planck: 'Планковская длина. Самая лёгкая чёрная дыра весит здесь двадцать два микрограмма, и по формуле Хокинга она испаряется почти мгновенно.',
  collider: 'Следующие шестнадцать порядков не видел никто. Коллайдер различает только десять в минус девятнадцатой метра.',
  proton: 'Протон. Три кварка и поле, которое их держит.',
  atom: 'Атом водорода. Облако показывает, где может быть электрон, а ядро в шестьдесят тысяч раз меньше.',
  virus: 'Вирус, сто нанометров.',
  cell: 'Эритроцит, восемь микрон.',
  earthHole: 'Чтобы стать чёрной дырой, Земле пришлось бы сжаться в шарик в восемнадцать миллиметров.',
  man: 'А это человек.',
  cygnus: 'Лебедь икс один, первая признанная чёрная дыра. Вся Москва поместилась бы в её тени.',
  earth: 'Земля, почти тринадцать тысяч километров в поперечнике.',
  sun: 'Солнце. Орбита Луны поместилась бы внутри него.',
  sgr: 'Стрелец А со звёздочкой, чёрная дыра в центре Галактики. Солнце в её тени — просто точка.',
  m87: 'Эм восемьдесят семь, шесть с половиной миллиардов Солнц. В её тени поместится вся Солнечная система вместе с «Вояджером».',
  stars: 'Соседи Солнца, вид сверху на плоскость Галактики. Ближайшая звезда — в четырёх световых годах.',
  milky: 'Млечный Путь, сто тысяч световых лет. Звёзды кружат вокруг центра, и Солнцу на один оборот нужно двести тридцать миллионов лет.',
  group: 'Местная группа, около восьмидесяти галактик. Андромеда в двух с половиной миллионах световых лет, и она сближается с нами.',
  virgo: 'Скопление Девы, больше тысячи галактик. Местная группа тоже понемногу падает к нему.',
  laniakea: 'Ланиакея: сто тысяч галактик, и все их движения сходятся к Великому аттрактору. Мы живём на её окраине.',
  web: 'Космическая паутина. Галактики лежат на нитях и стенах вокруг огромных пустот.',
  even: 'А на самых больших масштабах Вселенная везде одинакова.',
  universe: 'Наблюдаемая Вселенная. Масса внутри хаббловской сферы дала бы радиус Шварцшильда, равный самой сфере.',
  outside: 'Но мы не внутри чёрной дыры: у Вселенной нет ни центра, ни «снаружи».'
}
const SAID = {
  title: 0.4, planck: 4.7, collider: 13.6, proton: 21, atom: 26.3, virus: 33.3, cell: 37.6, earthHole: 42.2,
  man: 49, cygnus: 57.3, earth: 66.2, sun: 72.2, sgr: 78.3, m87: 89.3, stars: 99.6, milky: 108.3, group: 119.8,
  virgo: 132.3, laniakea: 143, web: 154, even: 160.8, universe: 167.3, outside: 174.5
}
for (const [name, second] of Object.entries(SAID)) at(second, () => mark('say:' + name))

// --- The zoom ---------------------------------------------------------------------------------------------

// [second, log10 of the frame's height in metres]: travel between the stops, a slow drift at each
const KEYS = [
  [0, -33.5], [9, -33.3], // the Planck-mass hole
  [13, -18.7], [16, -18.3], // the collider's limit
  [19, -14.8], [22.5, -14.35], // the proton
  [26.5, -10.0], [30.5, -9.75], // the atom
  [32.8, -6.75], [35.3, -6.55], // a virus
  [37.3, -4.85], [39.8, -4.65], // a red blood cell
  [42, -1.25], [45, -1.0], // the Earth as a black hole
  [49, 0.45], [51.5, 0.6], // a man
  [56, 5.65], [62, 5.85], // Cygnus X-1
  [65.5, 7.35], [68, 7.5], // the Earth
  [71, 9.25], [74, 9.4], // the Sun
  [77, 11.55], [84, 11.75], // Sgr A*
  [88, 14.0], [95, 14.2], // M87*
  [99, 17.05], [102.5, 17.3], // the Sun's neighbours
  [107, 20.95], [114, 21.15], // the Milky Way
  [119.5, 22.7], [126, 22.9], // the Local Group
  [131.5, 24.15], [138, 24.35], // the Virgo Cluster
  [142.5, 24.95], [149.5, 25.1], // Laniakea
  [153.5, 25.45], [160, 25.6], // the cosmic web
  [167, 27.05], [180, 27.35] // the observable universe
]
const END = 180

// The journey: the frame's height glides through the keys (a monotone cubic, so the zoom never turns back) and
// every body powers knows is met on the way; scale.L is the frame's log at a second, as the film plays it
const scale = powers({ keys: KEYS, ruler: { from: 2.5, unit: 'м', label: 'одна клетка сетки' } })
const L = scale.L

// A length of R metres as a share of the frame's short side at second t
const share = (R, t) => R / Math.pow(10, L(t))
// The second at which R metres have shrunk to `s` of the short side
const when = (R, s) => {
  if (share(R, 0) <= s) return 0
  if (share(R, END) > s) return END
  let lo = 0
  let hi = END
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2
    if (share(R, mid) > s) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

const W = 1080 / 1920 // a share of the short side, as a share of the frame's width
const POINT = 0.0018 // the radius of a thing smaller than a point, a share of the short side: two pixels
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
const rad = a => a * Math.PI / 180
// The place on the frame R metres from the middle at `a` degrees (0 right, 90 up)
const placeAt = (R, a, t) => [0.5 + share(R, t) * Math.cos(rad(a)) * W, 0.5 - share(R, t) * Math.sin(rad(a))]

// --- Lengths, in metres -----------------------------------------------------------------------------------

const AU = 1.496e11
const LY = 9.461e15
const SHADOW = 2.598 // the shadow's radius in Schwarzschild radii
const RS_SUN = 2953 // the Schwarzschild radius of one solar mass
const PLANCK_RS = 2 * 1.616e-35
const PROTON = 0.84e-15
const EARTH_RS = 8.87e-3
const MOON = 3.844e8
const SUN = 6.957e8
const MKAD = 1.8e4
const MPC = 3.086e22
const GALAXY = 4.73e20 // the Milky Way's disc, 50 000 light years
const SUN_FROM_CENTRE = 2.46e20 // 26 000 light years
const HUBBLE = 1.32e26 // c / H0 at 70 km/s/Mpc
const LAST_SCATTERING = 4.32e26 // the wall of the microwave background, 45.7 billion light years

// The holes, by their shadows: when each grows into the frame, how bright its disc, and when it evaporates
const HOLES = [
  { R: SHADOW * PLANCK_RS, grow: null, gone: 8, disc: 0 },
  { R: SHADOW * EARTH_RS, grow: when(SHADOW * EARTH_RS, 0.46), disc: 0 },
  { R: SHADOW * 21.2 * RS_SUN, grow: 56.5, disc: 0.55 },
  { R: SHADOW * 4.3e6 * RS_SUN, grow: 77.5, disc: 0 },
  { R: SHADOW * 6.5e9 * RS_SUN, grow: 88.5, disc: 0 }
]
for (const hole of HOLES) {
  // A hole leaves once its shadow is under 2% of the short side, so no dot stays in the next thing's middle
  hole.fade = hole.gone ?? when(hole.R, 0.02)
  hole.fadeFor = hole.gone ? 0.5 : 1
}
const holeAt = t => {
  for (const hole of HOLES) {
    const up = hole.grow === null ? 1 : smooth((t - hole.grow) / 1.5)
    const down = 1 - smooth((t - hole.fade) / hole.fadeFor)
    const g = (hole.grow === null || t >= hole.grow) ? up * down : 0
    if (g > 0) return { hole, g }
  }
  return null
}
const holeSize = t => {
  const on = holeAt(t)
  if (!on) return 0
  const size = Math.min(60, 100 * share(on.hole.R, t)) * on.g
  return size < 0.1 ? 0 : size
}

// The Milky Way, which powers draws, out once its disc is a speck
const GAL_OUT = when(GALAXY, 0.004)
const GAL_ANGLE = 200
const lit = (t, from, to) => smooth((t - from) / 1.5) * (1 - smooth((t - (to - 1.5)) / 1.5))
const galaxyCentre = t => placeAt(SUN_FROM_CENTRE, GAL_ANGLE, t)
// The second at which the frame's log reaches `value`
const atL = value => {
  let lo = 0
  let hi = END
  for (let k = 0; k < 50; k++) {
    const mid = (lo + hi) / 2
    if (L(mid) < value) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

// Beyond the Milky Way the map is the supergalactic plane, the plane the nearby universe lies in: a place
// stands at its supergalactic longitude from SG_ANGLE, its distance projected onto the plane (the catalogue
// map is drawn the same way). The Milky Way's disc stays face on, as its own map had it
const SG_ANGLE = 47.1
const onPlane = (mpc, sgl, sgb) => ({ R: mpc * MPC * Math.cos(rad(sgb)), a: SG_ANGLE + sgl })
const VIRGO = onPlane(16.5, 102.9, -2.3) // the Virgo Cluster, 54 million light years
const ATTRACTOR = onPlane(65, 169.8, -9.2) // the Great Attractor, at Laniakea's heart
const LANIAKEA = 80 * MPC // Laniakea's radius, 260 million light years
// The stretches the flows stand round each: the cluster's infall, then Laniakea's motions
const V_IN = atL(23.98)
const V_OUT = atL(24.5)
const G_IN = atL(24.75)
const G_OUT = atL(25.35)

// Where the hole stands, which the flows turn round: the frame's middle, then the cluster and the attractor in
// turn while their flows are on, gliding from the last over the second and a half before, and back to the
// middle at the end; nothing is drawn round it while it glides. Powers carries it to the galaxy's centre from
// here while the Milky Way's flows show
const ANCHORS = [
  { from: V_IN, to: V_OUT, at: t => placeAt(VIRGO.R, VIRGO.a, t) },
  { from: G_IN, to: G_OUT, at: t => placeAt(ATTRACTOR.R, ATTRACTOR.a, t) }
]
const holePlace = (t, k) => {
  let value = 0.5
  for (const anchor of ANCHORS) {
    const there = clamp(anchor.at(clamp(t, anchor.from, anchor.to))[k], 0, 1)
    value += (there - value) * smooth((t - (anchor.from - 1.5)) / 1.5)
  }
  return value + (0.5 - value) * smooth((t - G_OUT) / 1.5)
}
// The second between the galaxy and the cluster, while the flows are dark: flows A and C become the cluster's
// infall and Laniakea's motions there
const C_TO_STREAMS = (GAL_OUT + V_IN) / 2

meanwhile(() => drive({
  fade: s => s < 2.5 ? 1 : 1 - smooth((s - 2.5) / 1.5),
  blackHoleSize: s => holeSize(s),
  blackHoleX: s => holePlace(s, 0),
  blackHoleY: s => holePlace(s, 1),
  // Cygnus X-1's disc while its hole is up; the infall into the cluster
  flowA: s => {
    if (s > C_TO_STREAMS) return 0.3 * lit(s, V_IN, V_OUT)
    const on = holeAt(s)
    return on && holeSize(s) > 0 ? on.hole.disc * on.g : 0
  },
  // Laniakea's motions
  flowC: s => s > C_TO_STREAMS ? 0.45 * lit(s, G_IN, G_OUT) : 0
}, END))

// The traced disc is Cygnus X-1's: off before the Milky Way's flows, which are drawn straight
at(100, () => set({ flowTrace: 0 }))
// Flow A becomes the infall (a straight fall into the cluster from every side, the motion the galaxies round it
// have on top of the universe's expansion) and flow C Laniakea's motions (a fall from the whole basin to the
// Great Attractor), both measured in metres: their radii are megaparsecs and Laniakea's radius
at(C_TO_STREAMS, () => set({
  flowAMetres: Math.log10(MPC), flowAFrom: 11, flowATo: 1.2, flowASpread: 4, flowASwirl: 0, flowALife: 20, flowATrail: 1.5,
  flowAFall: 1.5, flowAFalloff: 0, flowACount: 1500, flowASize: 1.3, flowAColor: '#ffd9b0',
  flowCMetres: Math.log10(LANIAKEA), flowCFrom: 0.95, flowCTo: 0.06, flowCSpread: 0.25, flowCSwirl: 0, flowCArms: 0,
  flowCFalloff: 0, flowCLife: 40, flowCTrail: 3, flowCFall: 1.5, flowCCount: 12000, flowCSize: 1, flowCColor: '#ffd9b0'
}))

// --- Words ------------------------------------------------------------------------------------------------

const WHITE = '#ffffff'
const SOFT = '#9fb0c8'
const BLUE = '#8fc7ff'
const GOLD = '#ffd27a'
// A plate under the words, which the dark leaves unseen and the young universe's bright plasma needs
const name = { at: [0.955, 0.1], anchor: 'right', align: 'right', font: 'noto', size: 0.032, weight: 600, fade: 0.5, plate: 0.45 }
const note = { at: 'bottom', font: 'noto', size: 0.03, plate: 0.45, fade: 0.5 }
const named = (text, from, to) => at(from, () => caption(text, to - from, name))
const noted = (text, from, to) => at(from, () => caption(text, to - from, note))

// A label that rides what it names: held a little off the point, outward at `a` degrees, and standing by
// its near edge, so it follows a circle's edge as the zoom shrinks it
// (`reach`, a function of the second, holds the words that far off instead, past another circle, with a
// thin lead back to the point)
function tag (text, from, to, point, a, color = SOFT, reach = null) {
  const off = s => reach ? reach(from + s) : 0.018
  const x = s => point(from + s)[0] + off(s) * Math.cos(rad(a)) * W
  const y = s => point(from + s)[1] - off(s) * Math.sin(rad(a))
  at(from, () => {
    caption(text, to - from, {
      at: ['x', 'y'], anchor: Math.cos(rad(a)) >= 0 ? 'left' : 'right', font: 'noto', size: 0.022, color, fade: 0.4, plate: 'auto',
      values: { x, y }
    })
    if (reach) {
      const end = k => s => point(from + s)[k] + (off(s) - 0.006) * (k === 0 ? Math.cos(rad(a)) * W : -Math.sin(rad(a)))
      draw({
        kind: 'line', points: [['px', 'py'], ['ex', 'ey']], color, width: 0.0014, opacity: 'o',
        values: { px: s => point(from + s)[0], py: s => point(from + s)[1], ex: end(0), ey: end(1), o: s => 0.7 * smooth(s / 0.4) * smooth((to - from - s) / 0.4) }
      }, to - from)
    }
  })
}
const edge = (R, a) => t => placeAt(R, a, t)

// A circle of R metres round the frame's middle, from when it is `hi` of the short side to when it is `lo`
// (`peak` its brightest opacity, `start` the earliest second it may come in, `glow` its widest glow, which
// shrinks with it once the circle is under twice as wide)
function body (R, { peak = 1, start = 0, stop = END, glow = 0, ...spec }, hi = 1.5, lo = 0.003) {
  const from = Math.max(when(R, hi), start)
  const to = Math.min(when(R, lo), stop)
  if (to - from < 0.2) return
  at(from, () => draw({
    kind: 'circle', center: [0.5, 0.5], radius: 'r', opacity: 'o', glow: 'g', ...spec,
    values: {
      r: s => share(R, from + s),
      g: s => Math.min(glow, 0.5 * share(R, from + s)),
      o: s => (from === 0 ? 1 : smooth(s / 0.6)) * smooth(Math.log(share(R, from + s) / lo) / Math.log(2.5)) * smooth((to - from - s) / 0.8) * peak
    }
  }, to - from))
}

const credit = (text, from, to) => at(from, () => caption(text, to - from, { ...name, at: [0.955, 0.19], size: 0.02, weight: 400, color: SOFT }))

// A thing of `size` metres across at R metres and `a` degrees, a point once it is smaller than one: a probe,
// a star
function dot (R, a, color, size, hi, lo) {
  const from = when(R, hi)
  const to = when(R, lo)
  const r = s => Math.max(share(size / 2, from + s), POINT)
  at(from, () => draw({
    kind: 'circle', center: ['x', 'y'], radius: 'r', fill: color, color, glow: 'g', opacity: 'o',
    values: {
      x: s => placeAt(R, a, from + s)[0],
      y: s => placeAt(R, a, from + s)[1],
      r,
      g: s => 1.6 * r(s),
      o: s => smooth(s / 0.6) * smooth((to - from - s) / 0.8)
    }
  }, to - from))
}

// The opening card, on black
at(0.4, () => {
  caption('Шестьдесят один порядок', 3.4, { at: [0.5, 0.45], font: 'unbounded', size: 0.06, fade: 0.6 })
  caption('от планковской длины до края Вселенной', 3.4, { at: [0.5, 0.56], font: 'noto', size: 0.03, color: SOFT, fade: 0.6 })
})

// --- The Planck scale -------------------------------------------------------------------------------------

named('Планковская длина\n1,6·10^{-35} м', 3.5, 10.5)
noted('Чёрная дыра планковской массы, 22 микрограмма:\nменьше чёрной дыры не бывает', 3.3, 8.5)
noted('По формуле Хокинга она испаряется за 10^{-39} секунды', 8.6, 12.6)
// Its evaporation: a flash where it was
at(8, () => draw({
  kind: 'circle', center: [0.5, 0.5], radius: 'r', fill: WHITE, color: WHITE, glow: 0.05, opacity: 'o',
  values: { r: s => 0.02 + 0.5 * smooth(s / 1.2), o: s => 1 - smooth(s / 1.2) }
}, 1.3))
at(12.7, () => caption('Следующие 16 порядков не видел никто:\nБольшой адронный коллайдер различает около 10^{-19} м', 6.5, note))
// The collider's limit, passing through the frame where the zoom slows for it
const LHC = 1e-19
body(LHC, { color: SOFT, dash: [0.01, 0.008], width: 0.002 }, 0.35, 0.02)
tag('предел разрешения БАК', when(LHC, 0.35), when(LHC, 0.03), edge(LHC, 35), 35)

// --- The proton and the atom ------------------------------------------------------------------------------

body(PROTON, { color: '#ffb38a', fill: '#ff7a4a', fillOpacity: 0.18, glow: 0.01, width: 0.002 }, 0.6, 0.0015)
{
  // Three quarks, turning slowly inside it
  const from = when(PROTON, 0.6)
  const to = when(PROTON, 0.004)
  ;['#ff6a6a', '#6aff8a', '#6a9aff'].forEach((color, k) => at(from, () => draw({
    kind: 'circle', center: ['x', 'y'], radius: 'r', fill: color, color, glow: 'g', opacity: 'o',
    values: {
      x: s => 0.5 + 0.42 * share(PROTON, from + s) * Math.cos(rad(90 + 120 * k + 12 * s)) * W,
      y: s => 0.5 - 0.42 * share(PROTON, from + s) * Math.sin(rad(90 + 120 * k + 12 * s)),
      r: s => 0.16 * share(PROTON, from + s),
      g: s => Math.min(0.006, 0.16 * share(PROTON, from + s)),
      o: s => smooth(s / 0.6) * smooth((to - from - s) / 0.6)
    }
  }, to - from)))
}
named('Протон\n0,84·10^{-15} м', 19.5, 25)
noted('Три кварка и поле, которое их держит', 20.5, 25)

named('Атом водорода\n0,53·10^{-10} м', 26, 32.2)
noted('Облако — где может оказаться электрон.\nЯдро в 60 000 раз меньше самого атома', 26.8, 32.2)

// --- Life ---------------------------------------------------------------------------------------------------

const VIRUS = 5e-8
const CELL = 3.9e-6
body(VIRUS, { color: '#9be39b', fill: '#4fae4f', fillOpacity: 0.15, dash: [0.006, 0.004], width: 0.003 }, 0.8, 0.004)
tag('вирус · 100 нм', when(VIRUS, 0.5), when(VIRUS, 0.04), edge(VIRUS, 35), 35, '#9be39b')
tag('эритроцит · 8 мкм', when(CELL, 0.5), when(CELL, 0.04), edge(CELL, 145), 145, '#ff9a9a')

// --- The Earth as a black hole ------------------------------------------------------------------------------

body(EARTH_RS, { color: BLUE, dash: [0.008, 0.006], width: 0.0016, start: 42.3 }, 0.3, 0.012)
tag('горизонт событий', 42.5, 47.5, edge(EARTH_RS, 40), 40, BLUE)
named('Земля, сжатая в чёрную дыру\nгоризонт — 9 мм', 41.5, 47.8)
noted('Чтобы стать чёрной дырой, Земле нужно сжаться\nв шарик 18 мм. Тень в 2,6 раза шире горизонта', 42, 48.2)

// --- A man --------------------------------------------------------------------------------------------------

named('Человек\n1,7 м', 48.5, 52.3)

// --- Cygnus X-1 ---------------------------------------------------------------------------------------------

const CYG_RS = 21.2 * RS_SUN
body(MKAD, { color: GOLD, width: 0.002 }, 0.6, 0.004)
tag('Москва в пределах МКАД', 58, 64, edge(MKAD, 55), 55, GOLD, t => share(CYG_RS * SHADOW, t) - share(MKAD, t) + 0.03)
body(CYG_RS, { color: BLUE, dash: [0.008, 0.006], width: 0.0016, start: 58 }, 0.3, 0.012)
tag('горизонт событий', 58.5, 64, edge(CYG_RS, -35), -35, BLUE)
named('Лебедь X-1\n21 масса Солнца', 57, 64.5)
noted('Первая признанная чёрная дыра, 1972 год.\nВся Москва — маленький круг в её тени', 58, 64.5)

// --- The Earth and the Sun ----------------------------------------------------------------------------------

// The Earth is powers' globe in NASA's Blue Marble; the Sun its SDO photograph of a day in November 2026
named('Земля\n12 742 км', 66, 70.5)
credit('карта NASA Blue Marble', 66, 70.5)
body(MOON, { color: WHITE, dash: [0.006, 0.006], width: 0.0014, peak: 0.8 }, 0.85, 0.004)
tag('орбита Луны', 72.5, 76.5, edge(MOON, 42), 42, WHITE, t => share(SUN, t) - share(MOON, t) + 0.04)
named('Солнце\n1,39 млн км', 72, 76.3)
credit('снимок NASA SDO, 28.11.2026', 72, 76.3)
noted('Орбита Луны поместилась бы внутри Солнца', 72.5, 76.8)

// --- Sgr A* and the planets ---------------------------------------------------------------------------------

const PLANETS = [0.387, 1, 5.2, 9.58, 19.2, 30.1]
PLANETS.forEach(a => body(a * AU, { color: a === 1 ? BLUE : '#a9bcd8', width: 0.0014, peak: a === 1 ? 0.9 : 0.55 }, 0.85, 0.005))
tag('Солнце', 79, 84.2, edge(SUN, -135), -135, '#ffe7a0')
tag('орбита Меркурия', 79.5, 83, edge(0.387 * AU, 52), 52)
tag('орбита Земли', 80, 84.2, edge(AU, 172), 172, BLUE)
named('Sgr A* · центр Млечного Пути\n4,3 млн масс Солнца', 78, 84.3)
noted('Солнце — точка в центре её тени.\nОрбита Меркурия шире тени всего в 1,75 раза', 78.8, 84.3)

// --- M87* ---------------------------------------------------------------------------------------------------

const VOYAGER = 173 * AU // one light day, which it reaches in November 2026
dot(VOYAGER, -25, WHITE, 0, 0.85, 0.004)
tag('Вояджер-1 · 1 световые сутки', 90, 96.5, t => placeAt(VOYAGER, -25, t), -25, WHITE)
tag('орбита Нептуна', 90.5, 96.5, edge(30.1 * AU, 50), 50)
named('M87*\n6,5 млрд масс Солнца', 89, 97)
noted('В её тени поместится вся Солнечная система\nвместе с «Вояджером-1», который летит уже 49 лет', 90, 97)

// --- The stars ----------------------------------------------------------------------------------------------

// The Sun's real neighbours, which powers draws seen from above the Galaxy's plane: distance in light years,
// galactic longitude and latitude in degrees, set at the distance they lie from the Sun along the plane.
// Longitude 0 points at the Galaxy's centre, at GAL_ANGLE as powers has it; two of them are named here
const NEIGHBOURS = [
  ['Проксима Центавра', 4.24, 313.9, -1.9, '#ffb08a'], ['α Центавра', 4.37, 315.7, -0.7, '#fff1d0'],
  ['звезда Барнарда', 5.96, 31.0, 14.1, '#ffb08a'], ['Вольф 359', 7.86, 244.1, 56.1, '#ff9a7a'],
  ['Лаланд 21185', 8.31, 185.1, 65.4, '#ffb08a'], ['Сириус', 8.6, 227.2, -8.9, '#dfe9ff'],
  ['ε Эридана', 10.47, 195.8, -48.1, '#ffd9a0'], ['Процион', 11.46, 213.7, 13.0, '#fff4dc'],
  ['61 Лебедя', 11.4, 82.3, -5.8, '#ffc890'], ['ε Индейца', 11.87, 336.2, -48.0, '#ffc890'],
  ['τ Кита', 11.9, 173.1, -73.4, '#fff1d0']
]
const starPlace = ([, ly, l, b]) => ({ R: ly * LY * Math.cos(rad(b)), a: GAL_ANGLE + l })
body(LY, { color: SOFT, dash: [0.008, 0.008], width: 0.0014, peak: 0.7 }, 1, 0.004)
tag('1 световой год', 98.5, 103.5, edge(LY, 290), 290)
for (const k of [0, 2]) {
  const { R, a } = starPlace(NEIGHBOURS[k])
  tag(NEIGHBOURS[k][0], 100, 104.8, t => placeAt(R, a, t), a, NEIGHBOURS[k][4])
}
named('Соседи Солнца\nдо 12 световых лет', 99.5, 105.8)
// Gone before the first of the real stars, which close in on the middle, passes under it
noted('Ближайшая звезда — в 4,2 светового года', 99.4, 102.8)

// --- The Milky Way ------------------------------------------------------------------------------------------

tag('Солнце', 108.5, 116, () => [0.5, 0.5], 30, GOLD)
tag('Sgr A*', 109, 116, galaxyCentre, 200, '#ffd9a0')
named('Млечный Путь\n100 000 световых лет', 108, 116.5)
noted('Солнце — в 26 000 световых лет от центра,\nгде живёт Sgr A*', 109, 116.5)

// --- The real galaxies ---------------------------------------------------------------------------------------

// The map of the nearby universe is powers': 47 000 real galaxies from the Updated Nearby Galaxy Catalog and
// the 2MASS Redshift Survey on the supergalactic plane, in eleven levels a power of two apart

// --- The Local Group ----------------------------------------------------------------------------------------

// Andromeda and the Triangulum are NASA's GALEX photographs, cut out by their own light, each disc spanning
// 0.926 of its picture's width, laid over their own discs on the map, which carries them on once they go.
// The Magellanic Clouds are the map's
const M31 = { ...onPlane(2.5e6 * LY / MPC, -23.8, 12.5), width: 1.44e21 / 0.926 }
const M33 = { ...onPlane(2.73e6 * LY / MPC, -31.5, -0.1), width: 5.77e20 / 0.926 }
const LMC = onPlane(0.05, -144.2, -34.1)
function galaxyPicture (src, g) {
  const from = when(g.R, 0.85)
  const to = when(g.width, 0.004)
  at(from, () => draw({
    kind: 'image', src, center: ['x', 'y'], width: 'w', opacity: 'o',
    values: {
      x: s => placeAt(g.R, g.a, from + s)[0],
      y: s => placeAt(g.R, g.a, from + s)[1],
      w: s => share(g.width, from + s),
      o: s => smooth(s / 0.8) * smooth((to - from - s) / 0.8)
    }
  }, to - from))
}
galaxyPicture('films/scale/m31.png', M31)
galaxyPicture('films/scale/m33.png', M33)
tag('Андромеда', 120.5, 125.8, t => placeAt(M31.R, M31.a, t), 180, '#cfe0ff')
tag('Треугольник', 121, 125.8, t => placeAt(M33.R, M33.a, t), 0, '#cfe0ff')
tag('Магеллановы Облака', 121, 125.5, t => placeAt(LMC.R, LMC.a, t), 120, '#cfe0ff')
tag('Млечный Путь', 120.5, 125.8, galaxyCentre, -60, GOLD)
named('Местная группа\nоколо 80 галактик в 10 млн световых лет', 119.5, 126.6)
credit('снимки NASA GALEX', 119.5, 126.6)
noted('Андромеда — в 2,5 млн световых лет.\nОна сближается с нами со скоростью 110 км/с', 120.3, 126.6)

// --- The Virgo Cluster --------------------------------------------------------------------------------------

tag('скопление Девы', 132.5, 138.3, t => placeAt(VIRGO.R, VIRGO.a, t), 30, '#ffe9cf')
tag('Местная группа', 133, 138.3, () => [0.5, 0.5], -30, GOLD)
named('Скопление Девы\n54 млн световых лет', 132, 138.8)
noted('Больше тысячи галактик. Галактики вокруг падают\nв него, и Местная группа тоже тянется к нему', 132.8, 138.8)
credit('карта: каталоги 2MRS и UNGC', 132, 150)

// --- Laniakea -----------------------------------------------------------------------------------------------

// Laniakea's edge round the Great Attractor, which the cosmic web then shows as one of its cells
{
  const from = G_IN + 1
  const to = 165.5
  const centre = k => s => placeAt(ATTRACTOR.R, ATTRACTOR.a, from + s)[k]
  at(from, () => draw({
    kind: 'circle', center: ['x', 'y'], radius: 'r', color: '#ffe9cf', width: 0.0016, dash: [0.01, 0.007], opacity: 'o',
    values: { x: centre(0), y: centre(1), r: s => share(LANIAKEA, from + s), o: s => 0.8 * smooth(s / 1) * smooth((to - from - s) / 0.8) }
  }, to - from))
  tag('Ланиакея', 154, 164.5, t => placeAt(ATTRACTOR.R + LANIAKEA, ATTRACTOR.a, t), ATTRACTOR.a, '#ffe9cf')
}
tag('Великий аттрактор', 143, 148, t => placeAt(ATTRACTOR.R, ATTRACTOR.a, t), -90, '#ffe9cf')
tag('Местная группа', 143.5, 149.3, () => [0.5, 0.5], 200, GOLD)
named('Ланиакея\n520 млн световых лет', 142.8, 150)
noted('Сто тысяч галактик, чьи движения сходятся\nк Великому аттрактору. Мы — на её окраине', 144.4, 150)

// --- The cosmic web -----------------------------------------------------------------------------------------

named('Космическая паутина', 153.8, 160.4)
credit('в середине — карта 2MRS, вокруг — модель паутины', 153.8, 160.4)
noted('Галактики лежат на стенах и нитях вокруг пустот\nв десятки и сотни миллионов световых лет', 154.2, 160.4)
noted('Дальше паутина сливается: на самых больших\nмасштабах Вселенная одинакова повсюду', 160.6, 166.6)

// --- The universe -------------------------------------------------------------------------------------------

// Today's, so it leaves before the second clip turns time back
body(HUBBLE, { color: GOLD, width: 0.0018, dash: [0.01, 0.006], start: 166.7, stop: 179 }, 0.85, 0.0001)
tag('хаббловская сфера\n14 млрд св. лет', 168, 173.5, edge(HUBBLE, 25), 25, GOLD, t => share(LAST_SCATTERING, t) - share(HUBBLE, t) + 0.035)
tag('реликтовое излучение', 168.5, 177.4, edge(LAST_SCATTERING, 205), 205, '#ffb27a')
named('Наблюдаемая Вселенная\n93 млрд световых лет', 167, 177)
noted('Масса внутри хаббловской сферы дала бы\nрадиус Шварцшильда, равный самой сфере', 167.7, 173.1)
noted('Но мы не внутри чёрной дыры:\nу Вселенной нет центра и нет «снаружи»', 173.2, 177.7)

wait(END)
