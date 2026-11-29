// Переход в 4D, clip 1 of films/meditation_4d/meditation_4d.json: the universe narrows to "you", a gold point,
// and the field that stood dark all the way down gathers round it; then the camera goes into the ring and the
// dive goes on inward, to an atom.
// The image kept: thousands of streaks out of a black frame converging on one gold point, the only thing lit.
// The question: where does what you want come from?
// The turn: the field was there all along, standing still and so unseen; it lights only as it gathers to you.
// The climax: the camera enters the ring, which passes out past the frame's edges as a grey rustle: inside.
// The ending: the atom, held, as the line says that what is not made inside has nowhere to come from; black.
// The whole reel keeps one law of the engine as its grammar: the field's flight is off, so a particle is lit
// only while something moves it, here the shape it gathers into; a camera that moves streaks it and lights
// nothing. The dive is the engine's journey through the powers of ten (powers), shot straight down the line of
// sight for the whole clip: the ruler's grid lies on the sky's box, square only on its front face, and the
// reel's first turn off the axis is saved for clip 2.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/01_only.js
/* global film, wait, at, caption, draw, mark, now, meanwhile, drive, powers, input */
const LINES = {
  title: 'Переход в четыре-дэ реальность.',
  only: 'В четыре-дэ реальности есть только ты.',
  inside: 'Если ты внутри себя не создашь то, что тебе хочется иметь в материи, этому неоткуда будет взяться.'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the ink, a quieter ink, and the warm gold of "you"
const INK = '#eef2ff'
const SOFT = '#9fb0c4'
const GOLD = '#ffc46b'
// The field's colour in every clip: starlight, white with a little blue
const PALE = [{ r: 232, g: 238, b: 252, enabled: true, percent: 80 }, { r: 190, g: 214, b: 255, enabled: true, percent: 20 }]
// Until the voice has spoken a line it takes what its words would at 125 a minute, the author's calm pace
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 125).toFixed(1)
// Marks where a line starts, which is where the voice is laid and its subtitles shown, and tells its length
const say = name => { mark('say:' + name); return long(name) }
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
// The second a word of a line is said at, as the voice's own words give it, or this share of the line
const spokenAt = (name, word, share) => {
  const found = (input.words?.[name] ?? []).find(each => each[0].toLowerCase().replace(/[^a-zа-яё-]/g, '') === word)
  return found ? found[1] : +(long(name) * share).toFixed(2)
}
const until = second => wait(Math.max(0, second - now()))
// A breath between two lines
const GAP = 0.7
// The field in every clip: no flight (Base Speed 0, Scale Flight 0) and no pull, so it stands still and dark
// until a shape moves it, and a particle is lit only while something moves it; all of it goes to the shape.
// The 3D camera is held still in the hand (no float, no bank): "you" is drawn over the frame, and a sway or a
// lean would turn the picture under it. The forms stand in space (Face Camera 0), so a turn shows them as bodies
const FIELD = {
  baseSpeed: 0,
  scaleFlight: 0,
  gravityStrength: 0,
  horizonScale: 0,
  lensingEnabled: false,
  ringEnabled: false,
  blackHoleSize: 0,
  numParticles: 24000,
  trailIntensity: 0.1,
  baseBrightness: 3,
  colorPalette: PALE,
  shapeShare: 1,
  shapeStirRate: 2.5,
  cameraFloat: 0,
  cameraBank: 0,
  shapeFace: 0
}
// The drain, the reel's only hole, opened once (clip 3) to take a thought and its words: its shadow drawn round
// by its photon ring's own glow on black; no lens (it would mirror the frame's edge and bend the forms), no
// swirl (in 3D a turning particle orbits instead of falling), no Doppler (the fall is a picture, not a body
// near the speed of light)
const DRAIN = { horizonScale: 1, ringEnabled: true, ringBase: 0.8, ringGlow: 0.35, ringDoppler: 0, orbitalStrength: 0, particleDoppler: 0 }
// The two states: the ring round "you", a band whose inner edge is 0.8 of its outer, and the doorway, an arch
// open at the foot
const RING = 'path:M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z M10 50 A40 40 0 1 0 90 50 A40 40 0 1 0 10 50 Z'
const DOOR = 'path:M0 100 V30 A30 30 0 0 1 60 30 V100 Z M52 100 V30 A22 22 0 0 0 8 30 V100 Z'
// The banknote, the author's own example of an offer from outside: a frame, an oval medallion and a mark in two
// corners, in a square box as the ring's (two specks above and below it), so the two share one size and the
// note stands inside the ring with its medallion on "you"
const NOTE = 'path:M0 0 H220 V100 H0 Z M10 10 V90 H210 V10 Z M110 22 A28 28 0 0 1 110 78 A28 28 0 0 1 110 22 Z ' +
  'M27 30 A8 8 0 1 1 43 30 A8 8 0 1 1 27 30 Z M177 70 A8 8 0 1 1 193 70 A8 8 0 1 1 177 70 Z ' +
  'M110 -60 h1 v1 h-1 Z M110 159 h1 v1 h-1 Z'
// "You": a gold point, the one thing of the reel no particle draws, over whatever stands at its place. Shapes
// lie over the fade, so it fades with the picture by its own opacity (with no seconds it lasts the shot it is
// in; an opacity is a function of its own seconds). A form round it stays round it while the camera only turns
// about the vertical through it (pitch 0), or while it stands at the camera's pivot, the frame's middle
const you = (center, seconds, opacity) => draw({ kind: 'circle', center, radius: 0.008, fill: GOLD, color: GOLD, glow: 0.02, fade: 0, ...(opacity ? { opacity: 'o', values: { o: opacity } } : {}) }, seconds)
// A chapter's card on black: its number in gold over its name
const card = (number, name, seconds) => {
  caption(`*{${number}}`, seconds, { at: [0.5, 0.4], size: 0.07, font: 'unbounded', accent: GOLD, fade: 0.4 })
  caption(name, seconds, { at: [0.5, 0.5], size: 0.06, font: 'unbounded', color: INK, fade: 0.4, width: 0.74 })
}
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
// ---- end of the kit ----

// Where "you" stands, the bodies of the dive with it: the frame's middle, the camera's pivot
const CX = 0.5
const CY = 0.5
// A share of the short side (the width, in a vertical frame) as a share of the frame's height
const TALL = 1080 / 1920

film({
  size: 'vertical',
  fps: 30,
  seed: 61,
  warmup: 0,
  calm: true,
  settings: {
    ...FIELD,
    // Straight down the line of sight: the map of the world in powers of ten
    cameraYaw: 0,
    cameraPitch: 0,
    blackHoleX: CX,
    blackHoleY: CY,
    // The ring the field gathers into, round "you", sized below by the frame as the dive lands
    shapeA: RING,
    shapeX: CX,
    shapeY: CY,
    shapeSize: 0.05,
    shapeGather: 1.2,
    shapeBounce: 0,
    // A released particle stops where it stands, and so goes dark there
    gravityInertia: 0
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
const T_IN = T_INSIDE + heard('inside', 'внутри', 0.12)

// ---- the dive: the frame's short side in metres, a power of ten, each stop where the voice reaches it ----
const KEYS = [
  [0, 27.3], // the observable universe, its wall of the microwave background a ring round the middle
  [T_TITLE_END + 0.3, 24.6], // into the cosmic web and the map of real galaxies
  [T_GAL, 21.2], // the Milky Way
  [T_GAL + 1.6, 20.95],
  [T_ONLY - 0.2, 9.5], // through the Sun's neighbours down to the Sun
  [T_ONLY + heard('only', 'реальности', 0.4), 7.4], // the Earth
  [T_ONLY + long('only') + 0.3, 1.0], // you, on "ты"
  [T_IN + 0.2, 0.85], // a breath at you, then inward on "внутри"
  [T_IN + 1.1, 0.25],
  [T_INSIDE + heard('inside', 'материи', 0.62), -9.85], // a cell, then an atom on "в материи"
  [END, -10.05] // the atom, held
]
// Keys at least 0.3 s apart, so a voice faster than the guess never folds the curve back
for (let k = 1; k < KEYS.length; k++) KEYS[k][0] = Math.max(KEYS[k][0], KEYS[k - 1][0] + 0.3)

const scale = powers({
  keys: KEYS,
  at: [CX, CY],
  // Not the man ("you" is the gold point), nor the Sun and the cell: each grows to fill the frame across a
  // spoken line, its outline running through the subtitles (the render's Crowded lines at 8.7 and 16.1 s)
  bodies: ['plasma', 'web', 'galaxies', 'milkyWay', 'neighbours', 'stars', 'earth', 'atom'],
  // The counter comes in once the title has gone, so the opening holds one line of type at a time, and stands
  // below the platforms' headers (Instagram's reaches 0.115 of the height, where powers puts it by default)
  ruler: { at: [0.07, 0.15], from: T_TITLE_END + 0.8, to: END - 0.9, unit: 'м', label: 'одна клетка сетки' }
})

// The ring round "you" is 3.5 m across, a person's reach and some: it grows as the dive lands on you
const REACH = 1.77
const ringSize = t => clamp(2 * scale.share(REACH, t) * TALL, 0.02, 3)

// ---- the field: dark through the whole dive, gathered round "you" on "есть только ты" ----
const T_GATHER = T_ONLY + heard('only', 'реальности', 0.4) + 0.5
const T_HELD = T_ONLY + long('only') + 0.2
// After the gather the ring holds its size, and the camera goes into it instead: growing the ring moved its
// particles and flooded the frame white (the first cut), while a camera that moves streaks them and lights
// nothing. The camera stands D units of Move In from its pivot (with no hole the unit is Lattice Unit, 0.08 of
// the short side, and the pivot half the long side away: scene.ts, moveUnit), so the ring stands S0 D / (D - m)
// on the screen, as large as the dive would have grown it
const D = 11.1
const S0 = ringSize(T_HELD)
// The ring is let go once its inner edge has passed the frame's corners, six times its held size, where its
// particles stop unseen; the camera then goes back to its place before the dive's cell and atom, while nothing
// it could show moves (the sky and its grid are at infinity, the field is dark)
const PASSED = 6
const T_LET = scale.when(REACH, PASSED * scale.share(REACH, T_HELD), T_HELD) ?? T_IN + 1.2
const M_LET = D * (1 - 1 / PASSED)
const inward = s => s < T_HELD ? 0 : s < T_LET ? clamp(D * (1 - S0 / ringSize(s)), 0, M_LET) : M_LET * (1 - smooth((s - T_LET - 0.4) / 0.8))

meanwhile(() => drive({
  fade: s => Math.max(1 - smooth((s - 0.1) / 1.2), smooth((s - (END - 0.9)) / 0.9)),
  // Each particle leaves the dark for its place in the ring at its own moment of the ramp, so the streaks come
  // in over a second and a half from the whole column of the field, from the near half and from the depth
  shape: s => s < T_LET ? smooth((s - T_GATHER) / (T_HELD - T_GATHER)) : 1 - smooth((s - T_LET) / 0.4),
  shapeSize: s => s < T_HELD ? ringSize(s) : S0,
  cameraMoveIn: inward,
  // A settled ring is lit by its Stir alone: brighter while it is held round you, and down to a grey rustle as
  // the camera passes through it
  shapeStir: s => s < T_IN ? 0.004 + 0.003 * smooth((s - T_HELD) / 0.8) : 0.007 - 0.0058 * smooth((s - T_IN) / 0.6),
  // Short trails while the camera passes, so the strokes it streaks do not stack into a tunnel
  trailIntensity: s => 0.1 + 0.25 * smooth((s - (T_IN - 0.3)) / 0.3) * (1 - smooth((s - (T_LET + 0.3)) / 0.5))
}, END))

// "You" comes in as the Earth falls away, and goes out as the camera goes inside; named the first time it shows,
// while the field gathers round it
at(T_GATHER - 0.4, () => {
  you([CX, CY], T_IN + 1.2 - (T_GATHER - 0.4), s => smooth(s / 0.8) * (1 - smooth((s - (T_IN + 0.2 - (T_GATHER - 0.4))) / 1)))
})
at(T_GATHER - 0.2, () => {
  caption('ты', T_HELD + 0.8 - (T_GATHER - 0.2), { at: [CX + 0.03, CY - 0.012], anchor: 'left', size: 0.032, font: 'noto', weight: 600, color: GOLD, fade: 0.5, plate: 'auto' })
})

// ---- the words: the voice's lines are its subtitles; the display type is the title and the names ----
const label = (text, from, to) => at(from, () => caption(text, to - from, { at: [0.5, 0.29], size: 0.032, font: 'noto', color: SOFT, fade: 0.4, plate: 0.3 }))
at(T_TITLE, () => {
  const spoken = say('title')
  // A plate as dark as each frame needs: over the young universe's plasma the words read at 1.4:1 without one
  caption('ПЕРЕХОД\nВ 4D РЕАЛЬНОСТЬ', spoken + 0.8, { at: [0.5, 0.31], size: 0.075, font: 'unbounded', color: INK, fade: 0.5, plate: 'auto' })
})
label('Млечный Путь', T_GAL - 0.2, T_GAL + 1.8)
at(T_ONLY, () => {
  say('only')
})
at(T_INSIDE, () => {
  say('inside')
  // The atom named once the dive has slowed on it
  label('атом водорода', T_INSIDE + heard('inside', 'материи', 0.62) + 0.5, END - 1)
})

wait(END)
