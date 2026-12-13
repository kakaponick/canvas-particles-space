// The fog lifts: the universe goes clear. One ability of the scene taken to its end, the primordial plasma
// (docs/scene/sky.md, "The primordial plasma") with the cosmic web inside its wall, on a camera that never moves.
//
// The image kept: a frame full of glowing fog that draws back on every side into a far wall, leaving clear dark
//   space with the web of galaxies in it, the wall still standing at the edge.
// The question: what is the oldest light there is, and why does it come from every side?
// The turn: the fog cleared everywhere at once, yet seen from inside the clearing is a wall drawing away: at
//   any moment the last fog is seen as far off as light has come since.
// The climax: the wall as it stands today, the whole circle of it round the dot in the middle, the web inside,
//   one radius measured.
// The ending: the answer in two notes (this wall's light is the oldest there is, from every side because the
//   fog was everywhere; stretched 1100 times since, no eye sees it), the picture going dark on those last
//   words, then the title on black.
//
// The frame is a map that stands still: we are its middle, a length on it is a distance as it is today (the
// frame's height is 99 billion light years), and each thing is drawn as its light shows it, so the plasma glows
// as it did when its light left, an orange 3000 K at the wall. Time runs forward under it. The wall's radius is
// the way light has covered since the fog cleared, the universe's age beside it is the age at which light had
// covered that way (the clock below), and the scene sees the web at that age (Seen At): a point of it a share of
// the way out to the wall as it stood that share of the way back to the fog, its galaxies holding the stars made
// by then (docs/scene/sky.md, "The cosmic web"), so they light up from the middle and the wall keeps a dark shell
// of the years before the first galaxies. There are no particles in it: the field is off, as in
// films/scale/clips/02_back.js, which runs this time backward and gave the plasma's look.
//
// Written blind, then drawn and reviewed: each value is named with its source where it is set. Three stand-ins,
// each said on the screen: the web's voids are drawn 50 times their true width (at this frame the true web is an
// even glow, a void 1.8 px wide), the plasma's mottles 30 000 times their contrast (0.3 against 1e-5), and the
// wall glows as it glowed then, where today its light is microwaves, which the last note takes back: the wall
// walks down a black body's colours into the dark.
/* global film, set, to, wait, shot, drive, caption, draw, at */

// --- The seconds ----------------------------------------------------------------------------------------------
// The picture cuts in from black, the fog starts to clear, the wall takes this long to reach where it stands
// today; the radius is measured, the oldest light comes in from every side, it stretches out of sight, the
// picture goes dark on the last words, the title, the film ends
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

// --- The frame ------------------------------------------------------------------------------------------------
// The wall's radius today, % of the short side: the whole circle inside a 16:9 frame with a band of plasma over
// and under it (the Observable Universe preset stands it at 44). What follows is nature's at that frame, from the
// lengths of src/lib/film_powers.ts (the wall 4.32e26 m, the Big Bang's horizon 4.40e26 m, a void 50 Mpc)
const WALL = 46
// How far past the wall the plasma is hottest: the way light came before the fog cleared, 0.063 c / H0 against
// the 3.117 it has come since (the scene's clock, cosmic_clock.ts), 46 * 0.0202 = 0.93 on the slider's step; it
// stays as wide on the map while the wall goes out
const DEPTH = 0.9
// A void's true width at this frame is 100 * 50 Mpc / (4.32e26 m / 0.46) = 0.164 % of the short side; the web is
// drawn 50 times that (the preset's own stand-in, 8 at a wall of 44), which a note says on the screen
const VOID = 8.2
// The web's brightness with every star of today lit: the Observable Universe preset's
const WEB = 1.2

const clamp = (value, low, high) => Math.min(Math.max(value, low), high)
// The share of its way the wall has gone at a second of the film. Taste, not a law: it sets how fast the film's
// time runs, quick while there is nothing to see but the dark and slowing into today
const gone = second => 1 - Math.pow(1 - clamp((second - CLEAR) / RUN, 0, 1), 1.6)

// --- The clock ------------------------------------------------------------------------------------------------
// The universe's age when light has covered a share of the way to today's wall, for the counter and for Seen At:
// the scene's own clock (cosmic_clock.ts, whose numbers units.ts holds), which a film cannot import, summed here
// the same way: the Friedmann equation of a flat universe with Planck's 2018 numbers (H0 67.4 km/s/Mpc, matter
// 0.315, radiation with three neutrinos 9.2e-5, the rest vacuum), summed over x, the root of the scale factor a,
// where
//   the way light covers (conformal time) grows by 2x dx / sqrt(radiation + matter x^2 + vacuum x^8), in c / H0
//   the age grows by x^2 of that, in 1 / H0
// and the wall's distance is the way covered since a = 1 / 1090.9, when the light was let go (z 1089.9).
// Worked by hand, to check a run against: the age comes to 0.47 billion years with 0.306 of the way gone
// (a = 1 / 11), 2.14 at 0.531 (a = 1 / 4), 5.84 at 0.755 (a = 1 / 2) and 13.79 at the end; the whole way is
// 3.18 c / H0, 46.1 billion light years, and the light was let go at 372 000 years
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
    // No hole, no field, no stars, a camera that stands: the head of films/scale/clips/02_back.js
    fieldEnabled: false, blackHoleSize: 0, cameraFloat: 0, cameraBank: 0, starsBrightness: 0,
    // The plasma fills the frame (Last Scattering 0), white hot and bright as the picture cuts in, its white the
    // 7000 K of 02_back.js's black body colours: 1.35, as bright as its mottles still show (at 2.6, under the flash
    // 02_back.js ends on, the frame stood flat white for two seconds, the mottles past the grade's knee). Mottle Size
    // and Mottling are that film's; Boil is the default, held all film long, since the mottles' place in their
    // boil is the scene's time times Boil and a Boil moved late in a film churns them
    plasma: 1.35, plasmaRadius: 0, plasmaDepth: DEPTH, plasmaGrain: 60, plasmaMottle: 0.3, plasmaBoil: 0.3,
    plasmaHotColor: '#f6f4ff',
    // The wall's own colour, unseen until there is a wall: 3000 K, the colour the fog cools to, and as bright as
    // the fog past it, which is drawn in the wall's colour too: whatever lies past the wall, its light reaches us
    // only from the wall. A hotter plasma past it (the scene's Hot Color) whitened the fog as the words said it
    // cooled, and a wall at 1800 K (02_back.js's '#ff7a2e') and half the light stood round the clearing as a
    // rust-red stroke (the reviewer, 13.12.2026)
    plasmaColor: '#ffb46b', plasmaWall: 1,
    // The web, seen first at the fog's own age, before any galaxy; the rest of it as the scene has it
    cosmicWeb: WEB, cosmicWebCell: VOID, cosmicWebAge: 0,
    // The film guide's grain against bands: the mottles are slow gradients, and the picture ends through the dark
    filmGrain: 0.04
  }
})

// --- The picture ----------------------------------------------------------------------------------------------

// In from black at a stroke, out to it at the end; words stay above it
set({ fade: 1 })
at(BURST, () => to({ fade: 0 }, 0.3, 'out'))
at(DARK, () => to({ fade: 1 }, 1.8))

// The glare settles, and the plasma dims a little as it cools (1.15 down to 1, as 02_back.js has it brighter
// where it is hotter)
at(BURST, () => {
  to({ plasma: 1.15 }, 2.2, 'out')
  wait(1.4)
  to({ plasma: 1 }, 2.6)
})
// It cools from white through a pale 5000 K to the orange of 3000 K, a black body's colours as 02_back.js
// writes them, and stays so: the fog the wall leaves is the fog as it cleared
at(BURST + 1, () => {
  to({ plasmaHotColor: '#ffe4c4' }, 2.6)
  to({ plasmaHotColor: '#ffb46b' }, 2.6)
})
// Out of sight: stretched 1100 times on its way, the wall's light walks down a black body's colours, 2000 K,
// 1000 K, into the infrared, where no eye sees it, while the web stays lit; the plasma is kept above 0, since
// the web is seen at its age only while the plasma stands (Seen At). The picture goes dark after, on the last words
at(OUT + 0.3, () => {
  to({ plasmaColor: '#ff8912', plasmaHotColor: '#ff8912', plasma: 0.75 }, 1.4)
  to({ plasmaColor: '#ff3800', plasmaHotColor: '#ff3800', plasma: 0.35 }, 1.4)
  to({ plasma: 0.02 }, 1.2)
})
// The fog clears: the wall goes out to where it stands today, and the web is seen at the universe's age
at(CLEAR, () => drive({
  plasmaRadius: s => WALL * gone(CLEAR + s),
  // The film's sum ends at 13.7908, a thousandth past Seen At's end, today's 13.79 on its slider
  cosmicWebAge: s => Math.min(age(CLEAR + s), 13.79)
}, RUN))

// --- Words and marks ------------------------------------------------------------------------------------------

const WHITE = '#ffffff'
// Over the plasma, on the plates 02_back.js reads on; inside the clearing, bare on the dark
const NOTE = { at: 'bottom', font: 'noto', size: 0.03, plate: 0.55, fade: 0.5 }
const NAME = { at: [0.955, 0.1], anchor: 'right', align: 'right', font: 'noto', size: 0.032, weight: 600, fade: 0.5, plate: 0.45 }
// Inside the clearing on plates too, which keep the web's bright knots under the words from reading through them
const INSIDE = { at: [0.5, 0.64], font: 'noto', size: 0.03, fade: 0.5, plate: 0.45 }
const LAST = { at: [0.5, 0.665], font: 'noto', size: 0.028, fade: 0.5, plate: 0.45 }
const words = (text, from, until, style) => at(from, () => caption(text, until - from, style))

// On black, before the picture answers
words('Самый древний свет приходит\nсо всех сторон сразу. Почему?', 0.3, 4.4, { at: 'center', font: 'noto', size: 0.046, fade: 0.35 })

words('Юная Вселенная заполнена раскалённой плазмой.\nСвет вязнет в ней, как в тумане', 5.5, 11.3, NOTE)
words('380 000 лет · 3000 K\nпятна плазмы усилены в 30 000 раз', 10.2, 14.2, NAME)
words('Плазма остыла, и туман рассеялся —\nсразу во всей Вселенной', 12, 16.3, NOTE)
words('Но издалека свет идёт долго:\nдальние места мы всё ещё видим в тумане', 16.9, 22.5, NOTE)
words('В темноте загораются галактики.\nИх паутина нарисована в 50 раз крупнее настоящей', 23.1, 29.5, NOTE)
// The wall slows: a year of light's way in the young universe is stretched the most by today, on this map of
// today's distances, so the first two billion years take the wall half way (0.52, the clock below) and the
// last ten a third (0.65 to 1)
words('Стена замедляется: путь, пройденный светом\nв юной Вселенной, растянулся сильнее всего', 32.8, 39.4, INSIDE)

// The universe's age, the film's one ruler: it comes in once the wall has left the middle (0.09 billion years),
// and once the wall stops it gives way to today
at(14.8, () => caption('возраст Вселенной\n#{age:2,} млрд лет', TODAY - 14.8, { ...NAME, values: { age: s => age(14.8 + s) } }))
words('сегодня\n13,79 млрд лет', TODAY + 0.6, OUT - 0.3, NAME)

// Where we are: the middle the wall draws away from, named while the clearing round it is small
at(CLEAR + 1.2, () => draw({ kind: 'circle', center: [0.5, 0.5], radius: 0.0045, color: WHITE, width: 0.0016, fade: 0.6 }, DARK - 0.2 - CLEAR - 1.2))
words('мы здесь', 14.3, 21, { at: [0.5, 0.538], font: 'noto', size: 0.024, fade: 0.5, plate: 'auto' })

// Today, named: the wall where light has only now come from, round everything seen
words('Стена тумана — там, откуда свет\nдошёл до нас только сейчас.\nВсё, что мы видим, — внутри неё', TODAY + 0.6, RULER - 0.3, INSIDE)

// Then one radius measured, from us to the wall (45.7 billion light years as the scene has it, Last
// Scattering's description), a distance of today: the frame is 16:9, so the wall crosses the middle line
// 0.46 * 9 / 16 of the width out
const EDGE = 0.5 + WALL / 100 * 9 / 16
at(RULER, () => draw({
  kind: 'line', points: [[0.508, 0.5], [EDGE - 0.004, 0.5]], color: WHITE, width: 0.0016, dash: [0.008, 0.008], opacity: 0.8, draw: 1.2, fade: 0.5
}, OLDEST - RULER))
words('≈ 46 млрд световых лет\nдо стены сегодня:\nпространство растянулось', RULER + 0.8, OLDEST - 0.2, { at: [0.63, 0.435], font: 'noto', size: 0.026, fade: 0.5, plate: 0.45 })

// The oldest light comes in from every side: rays from the wall to us, straight radii on a map of a flat
// universe, each drawn from the wall inward
const RAYS = 8
for (let k = 0; k < RAYS; k++) {
  const turn = (k + 0.5) / RAYS * 2 * Math.PI
  const point = share => [0.5 + share * WALL / 100 * 9 / 16 * Math.cos(turn), 0.5 + share * WALL / 100 * Math.sin(turn)]
  at(OLDEST + 0.4 + 0.08 * k, () => draw({
    kind: 'line', points: [point(0.985), point(0.07)], color: '#ffb46b', width: 0.0018, opacity: 0.75, draw: 1.6, fade: 0.6
  }, OUT - 0.2 - (OLDEST + 0.4 + 0.08 * k)))
}

// Beside the circle, in the plasma's band on the left, on a plate: inside it every place lies on a ray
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
