// The fog lifts: the universe goes clear. The primordial plasma (docs/scene/sky.md, "The primordial plasma") taken to
// its end, the cosmic web inside its wall, on a camera that never moves.
//
// - Image kept: a frame full of glowing fog draws back on every side into a far wall, leaving clear dark space with the
//   web of galaxies in it, the wall still at the edge.
// - Question: what is the oldest light there is, and why from every side? Turn: the fog cleared everywhere at once, yet
//   from inside, the clearing is a wall drawing away: the last fog is always seen as far off as light has come since.
// - Climax: today's wall, its whole circle round the dot in the middle, the web inside, one radius measured.
// - Ending: the answer in two notes (this light is the oldest, from every side because the fog was everywhere;
//   stretched 1100 times since, no eye sees it), dark on those words, then the title on black.
//
// The frame is a still map with us at its middle: a length on it is a distance today (the frame's height is 99 billion
// light years), and each thing is drawn as its light shows it, so the wall glows the orange 3000 K of when its light
// left. Time runs forward under it: the wall's radius is the way light has covered since the fog cleared, the age
// beside it is the age when light had covered that way (the clock below), and the web is seen at that age (Seen At): a
// point a share of the way to the wall as it stood that share of the way back to the fog, holding the stars made by
// then (docs/scene/sky.md, "The cosmic web"), so galaxies light from the middle and the wall keeps a dark shell of the
// years before the first. No particles: the field is off, as in films/scale/clips/02_back.js, which runs this time
// backward and gave the plasma's look.
//
// Three stand-ins, each said on screen: the web's voids drawn 50 times their true width (the true web here is an even
// glow, a void 1.8 px wide), the plasma's mottles 30 000 times their contrast (0.3 against 1e-5), and the wall glowing
// as then, where today its light is microwaves: the last note takes that back, the wall walking down a black body's
// colours into the dark.
/* global film, set, to, wait, shot, drive, caption, draw, at */

// ---- The seconds ----
// In order: the cut in from black, the fog starts to clear, RUN for the wall to reach today; the radius measured, the
// oldest light from every side, stretched out of sight, dark on the last words, the title, the end
const BURST = 4.6
const CLEAR = 11.6
const RUN = 31
const TODAY = CLEAR + RUN
const RULER = TODAY + 6.8
const OLDEST = TODAY + 13.4
const OUT = OLDEST + 6.6
const DARK = OUT + 4
const TITLE = OUT + 6
const END = TITLE + 4.4

// ---- The frame ----
// The wall's radius today, % of the short side: the whole circle in a 16:9 frame with plasma over and under it (the
// Observable Universe preset: 44). What follows is nature's at that frame, from src/lib/film_powers.ts (the wall
// 4.32e26 m, the Big Bang's horizon 4.40e26 m, a void 50 Mpc)
const WALL = 46
// How far past the wall the plasma is hottest: light's way before the fog cleared, 0.063 c / H0 against 3.117 since
// (cosmic_clock.ts), 46 * 0.0202 = 0.93 on the slider's step; it keeps its map width as the wall goes out
const DEPTH = 0.9
// A void's true width here is 100 * 50 Mpc / (4.32e26 m / 0.46) = 0.164 % of the short side; drawn 50 times that (the
// preset's stand-in, 8 at a wall of 44)
const VOID = 8.2
// The web's brightness with every star of today lit: the Observable Universe preset's
const WEB = 1.2

const clamp = (value, low, high) => Math.min(Math.max(value, low), high)
// The share of the wall's way gone at a film second. Taste, not a law: film time runs quick while only dark shows,
// slowing into today
const gone = second => 1 - Math.pow(1 - clamp((second - CLEAR) / RUN, 0, 1), 1.6)

// ---- The clock ----
// The universe's age when light has covered a share of the way to today's wall, for the counter and Seen At: the
// scene's clock (cosmic_clock.ts, numbers in units.ts), which a film cannot import, summed here the same way: a flat
// universe's Friedmann equation with Planck's 2018 numbers (H0 67.4 km/s/Mpc, matter 0.315, radiation with three
// neutrinos 9.2e-5, the rest vacuum), over x, the root of the scale factor a:
//   light's way (conformal time) grows by 2x dx / sqrt(radiation + matter x^2 + vacuum x^8), in c / H0
//   the age grows by x^2 of that, in 1 / H0
// The wall's distance is the way since a = 1 / 1090.9, the light let go (z 1089.9). By hand, to check a run: the age is
// 0.47 billion years with 0.306 of the way gone (a = 1 / 11), 2.14 at 0.531 (a = 1 / 4), 5.84 at 0.755 (a = 1 / 2),
// 13.79 at the end; the whole way 3.18 c / H0, 46.1 billion light years; the light let go at 372 000 years
const HUBBLE_TIME = 977.8 / 67.4
const MATTER = 0.315
const RADIATION = 9.2e-5
const VACUUM = 1 - MATTER - RADIATION
const LET_GO = Math.sqrt(1 / 1090.9)
const STEPS = 4000
const WAY = [0]
const AGE = [0]
for (let step = 0; step < STEPS; step++) {
  const x = (step + 0.5) / STEPS
  const piece = 2 * x / Math.sqrt(RADIATION + MATTER * x * x + VACUUM * Math.pow(x, 8)) / STEPS
  WAY.push(WAY[step] + piece)
  AGE.push(AGE[step] + piece * x * x)
}
// A table read at a root of the scale factor, between its steps
const read = (table, x) => {
  const place = clamp(x, 0, 1) * STEPS
  const step = Math.min(Math.floor(place), STEPS - 1)
  return table[step] + (table[step + 1] - table[step]) * (place - step)
}
const WAY_THEN = read(WAY, LET_GO)
const WAY_NOW = WAY[STEPS]
// The age, in billions of years, with that share of the way gone: the root of the scale factor found by halving
const ageAt = share => {
  const way = WAY_THEN + clamp(share, 0, 1) * (WAY_NOW - WAY_THEN)
  let low = LET_GO
  let high = 1
  for (let pass = 0; pass < 40; pass++) {
    const middle = (low + high) / 2
    if (read(WAY, middle) < way) low = middle
    else high = middle
  }
  return HUBBLE_TIME * read(AGE, (low + high) / 2)
}
const age = second => ageAt(gone(second))

film({
  size: '1080p', fps: 60, seed: 380, preset: 'Schwarzschild', warmup: 0,
  settings: {
    fieldEnabled: false, blackHoleSize: 0, cameraFloat: 0, cameraBank: 0, starsBrightness: 0,
    // plasmaRadius 0: the plasma fills the frame. Its white is 7000 K of 02_back.js's black body colours. 1.35 is as
    // bright as the mottles still show: at 2.6, under the flash 02_back.js ends on, the frame stands flat white, the
    // mottles past the grade's knee. Mottle Size and Mottling are that film's. Boil is the default, held all film: a
    // mottle's place in its boil is the scene's time times Boil, so a Boil moved late churns them
    plasma: 1.35, plasmaRadius: 0, plasmaDepth: DEPTH, plasmaGrain: 60, plasmaMottle: 0.3, plasmaBoil: 0.3,
    plasmaHotColor: '#f6f4ff',
    // 3000 K, the colour the fog cools to; unseen until there is a wall. plasmaWall 1: as bright as the fog past it,
    // drawn in the wall's colour too, since light from past the wall reaches us only from the wall. A hotter Hot Color
    // past it would whiten the fog as the words say it cools; a wall of 1800 K (02_back.js's '#ff7a2e') at half the
    // light would ring the clearing with a rust-red stroke
    plasmaColor: '#ffb46b', plasmaWall: 1,
    // cosmicWebAge 0: the web is first seen at the fog's own age, before any galaxy
    cosmicWeb: WEB, cosmicWebCell: VOID, cosmicWebAge: 0,
    // The film guide's grain against bands: the mottles are slow gradients, and the picture ends through the dark
    filmGrain: 0.04
  }
})

// --- The picture ----------------------------------------------------------------------------------------------

// Captions stay above the fade
set({ fade: 1 })
at(BURST, () => to({ fade: 0 }, 0.3, 'out'))
at(DARK, () => to({ fade: 1 }, 1.8))

// The plasma dims as it cools, as 02_back.js has it brighter where hotter
at(BURST, () => {
  to({ plasma: 1.15 }, 2.2, 'out')
  wait(1.4)
  to({ plasma: 1 }, 2.6)
})
// 5000 K, then 3000 K, a black body's colours as 02_back.js writes them; it stays at 3000 K: the fog the wall leaves is
// the fog as it cleared
at(BURST + 1, () => {
  to({ plasmaHotColor: '#ffe4c4' }, 2.6)
  to({ plasmaHotColor: '#ffb46b' }, 2.6)
})
// Stretched 1100 times on its way, the wall's light walks down a black body's colours, 2000 K, 1000 K, into the
// infrared, the web still lit. The plasma stays above 0: the web is seen at its age (Seen At) only while the plasma
// stands
at(OUT + 0.3, () => {
  to({ plasmaColor: '#ff8912', plasmaHotColor: '#ff8912', plasma: 0.75 }, 1.4)
  to({ plasmaColor: '#ff3800', plasmaHotColor: '#ff3800', plasma: 0.35 }, 1.4)
  to({ plasma: 0.02 }, 1.2)
})
// The fog clears
at(CLEAR, () => drive({
  plasmaRadius: s => WALL * gone(CLEAR + s),
  // The film's sum ends at 13.7908, past the end of Seen At's slider (today, 13.79)
  cosmicWebAge: s => Math.min(age(CLEAR + s), 13.79)
}, RUN))

// --- Words and marks ------------------------------------------------------------------------------------------

const WHITE = '#ffffff'
// Over the plasma, on the plates 02_back.js reads on
const NOTE = { at: 'bottom', font: 'noto', size: 0.03, plate: 0.55, fade: 0.5 }
const NAME = { at: [0.955, 0.1], anchor: 'right', align: 'right', font: 'noto', size: 0.032, weight: 600, fade: 0.5, plate: 0.45 }
// Plates inside the clearing too: they keep the web's bright knots from reading through the words
const INSIDE = { at: [0.5, 0.64], font: 'noto', size: 0.03, fade: 0.5, plate: 0.45 }
const LAST = { at: [0.5, 0.665], font: 'noto', size: 0.028, fade: 0.5, plate: 0.45 }
const words = (text, from, until, style) => at(from, () => caption(text, until - from, style))

words('Самый древний свет приходит\nсо всех сторон сразу. Почему?', 0.3, 4.4, { at: 'center', font: 'noto', size: 0.046, fade: 0.35 })

words('Юная Вселенная заполнена раскалённой плазмой.\nСвет вязнет в ней, как в тумане', 5.5, 11.3, NOTE)
words('380 000 лет · 3000 K\nпятна плазмы усилены в 30 000 раз', 10.2, 14.2, NAME)
words('Плазма остыла, и туман рассеялся —\nсразу во всей Вселенной', 12, 16.3, NOTE)
words('Но издалека свет идёт долго:\nдальние места мы всё ещё видим в тумане', 16.9, 22.5, NOTE)
words('В темноте загораются галактики.\nИх паутина нарисована в 50 раз крупнее настоящей', 23.1, 29.5, NOTE)
// On this map of today's distances, light's way in the young universe is stretched the most by today, so the first two
// billion years take the wall half way (0.52, the clock) and the last ten a third (0.65 to 1)
words('Стена замедляется: путь, пройденный светом\nв юной Вселенной, растянулся сильнее всего', 32.8, 39.4, INSIDE)

// The film's one ruler: in once the wall has left the middle (0.09 billion years), giving way to today when the wall
// stops
at(14.8, () => caption('возраст Вселенной\n#{age:2,} млрд лет', TODAY - 14.8, { ...NAME, values: { age: s => age(14.8 + s) } }))
words('сегодня\n13,79 млрд лет', TODAY + 0.6, OUT - 0.3, NAME)

// Us, the middle the wall draws away from, named while the clearing is small
at(CLEAR + 1.2, () => draw({ kind: 'circle', center: [0.5, 0.5], radius: 0.0045, color: WHITE, width: 0.0016, fade: 0.6 }, DARK - 0.2 - CLEAR - 1.2))
words('мы здесь', 14.3, 21, { at: [0.5, 0.538], font: 'noto', size: 0.024, fade: 0.5, plate: 'auto' })

// Today's wall
words('Стена тумана — там, откуда свет\nдошёл до нас только сейчас.\nВсё, что мы видим, — внутри неё', TODAY + 0.6, RULER - 0.3, INSIDE)

// One radius measured, a distance of today (45.7 billion light years, Last Scattering's description). 9 / 16 turns a
// share of the short side into one of a 16:9 frame's width
const EDGE = 0.5 + WALL / 100 * 9 / 16
at(RULER, () => draw({
  kind: 'line', points: [[0.508, 0.5], [EDGE - 0.004, 0.5]], color: WHITE, width: 0.0016, dash: [0.008, 0.008], opacity: 0.8, draw: 1.2, fade: 0.5
}, OLDEST - RULER))
words('≈ 46 млрд световых лет\nдо стены сегодня:\nпространство растянулось', RULER + 0.8, OLDEST - 0.2, { at: [0.63, 0.435], font: 'noto', size: 0.026, fade: 0.5, plate: 0.45 })

// The oldest light from every side: on a map of a flat universe its rays are straight radii, drawn from the wall inward
const RAYS = 8
for (let k = 0; k < RAYS; k++) {
  const turn = (k + 0.5) / RAYS * 2 * Math.PI
  const point = share => [0.5 + share * WALL / 100 * 9 / 16 * Math.cos(turn), 0.5 + share * WALL / 100 * Math.sin(turn)]
  at(OLDEST + 0.4 + 0.08 * k, () => draw({
    kind: 'line', points: [point(0.985), point(0.07)], color: '#ffb46b', width: 0.0018, opacity: 0.75, draw: 1.6, fade: 0.6
  }, OUT - 0.2 - (OLDEST + 0.4 + 0.08 * k)))
}

// Left of the circle, in the plasma: inside it every place lies on a ray
words('Свет этой стены —\nсамый древний:\nреликтовое излучение.\nОн идёт со всех сторон —\nтуман был везде', OLDEST + 0.1, OUT - 0.3, { at: [0.12, 0.5], font: 'noto', size: 0.028, fade: 0.5, plate: 0.55 })
words('Пока он шёл, пространство растянуло его\nв 1100 раз: глазу он больше не виден', OUT + 0.3, TITLE - 0.3, LAST)
words('Туман рассеялся', TITLE + 0.4, END - 0.4, { at: 'center', font: 'unbounded', size: 0.06, weight: 600, fade: 0.8 })

// --- The shots ------------------------------------------------------------------------------------------------

shot('the question, on black', () => wait(BURST))
shot('the frame full of fog', () => wait(CLEAR - BURST))
shot('a clear spot opens round us', () => wait(5))
shot('the wall draws away', () => wait(6.4))
shot('galaxies light up in the dark', () => wait(9.4))
shot('the wall slows into its place', () => wait(TODAY - 32.4))
shot('today: the wall round everything seen', () => wait(OLDEST - TODAY))
shot('the oldest light', () => wait(OUT - OLDEST))
shot('out of sight', () => wait(TITLE - OUT))
shot('the title', () => wait(END - TITLE))
