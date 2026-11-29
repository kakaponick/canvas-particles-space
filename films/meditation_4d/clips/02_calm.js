// Переход в 4D, clip 2 of films/meditation_4d/meditation_4d.json: the first state, the meditative one. The two
// states gather out of the dark as signs on a wall, a ring and a doorway, and on "твоей новой реальности" the
// camera leaves the line of sight for the first time and they stand in space: the step into 4D is one move.
// The ring is the first state: it stands round "you", a gold point, lit only by the circles its particles run.
// An offer from outside is the author's own example, a banknote: half the ring flies into it, so the two stand
// on one another, the note's medallion on "you", and the scene runs faster, so the offer is brighter than calm.
// The image kept: a banknote standing half inside the ring, its medallion where "you" is.
// The question: what of what comes from outside belongs to my new reality?
// The turn: the offer is a form that has not decided: half ring, half note, held through the question.
// The climax: "игнорируй": the note's particles go back into the ring and the scene slows to calm.
// The ending: the ring's shimmer settles into one swirl as the practice is named; a dissolve to clip 3, where
// the same ring becomes the note again and the hole takes it.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/02_calm.js
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input */
const LINES = {
  two: 'Итак, два состояния твоей новой реальности.',
  first: 'Первое. Медитативное состояние.',
  slow: 'Ты не торопишься. Медленно принимаешь решения.',
  offer: 'Любое предложение извне подвергай вопросу: это входит в мою новую реальность?',
  ignore: 'Если нет, игнорируй его.',
  practice: 'Для практики такого состояния начинай медитировать.'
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

// The two states far apart across the frame's diagonal: near and level, or a step apart, a ring and an arch
// read as the letters "оп"
const TWO = 'path:M0 35 A35 35 0 1 1 70 35 A35 35 0 1 1 0 35 Z M7 35 A28 28 0 1 0 63 35 A28 28 0 1 0 7 35 Z ' +
  'M130 220 V150 A30 30 0 0 1 190 150 V220 Z M182 220 V150 A22 22 0 0 0 138 150 V220 Z'
// "You" and its ring, where clips 3 and 4 have them too
const CY = 0.42
const RING_SIZE = 0.3

film({
  size: 'vertical',
  fps: 30,
  seed: 7,
  warmup: 0,
  calm: true,
  settings: {
    ...FIELD,
    // Straight down the line of sight, as clip 1 stood: the two states come up flat, as signs on a wall
    cameraYaw: 0,
    cameraPitch: 0,
    shapeA: TWO,
    shapeY: 0.4,
    shapeSize: 0.4,
    // Short trails while the two gather: a long one drew every crossing path through the frame at once
    trailIntensity: 0.3,
    // A slow gather: the particles cross one another on their way to a wide shape, and a quick one filled the
    // frame with crossing streaks (the first cut's preview at 1.5 s)
    shapeGather: 2,
    // The offer to come: Morph toward the note takes the particles one by one (Stagger 1), so half way is half
    // the particles in each form, both legible (the lab: at Stagger 0 each went half way, a clumped hybrid)
    shapeB: NOTE,
    shapeShuffle: 0,
    shapeStagger: 1
  }
})
set({ fade: 1 })

shot('two', () => {
  // The two states gather out of the dark: each particle leaves at its own moment of the ramp
  meanwhile(() => { to({ fade: 0 }, 0.8) })
  wait(0.4)
  const start = now()
  const spoken = say('two')
  meanwhile(() => { wait(0.2); to({ shape: 1 }, 2.2, 'linear') })
  // "твоей новой реальности": the camera leaves the line of sight, the first time in the reel, and the plane the
  // two stand in goes into depth, one near and large, the other far
  at(start + spokenAt('two', 'твоей', 0.48), () => { to({ cameraYaw: 38 }, 2.2) })
  // and to black for the card, a breath after the line
  at(start + spoken + 0.2, () => { to({ fade: 1 }, 0.7) })
  until(start + spoken + GAP + 0.3)
})

shot('first', () => {
  const start = now()
  const spoken = say('first')
  card('1', 'МЕДИТАТИВНОЕ\nСОСТОЯНИЕ', spoken + 1.1)
  // Under the card the two become the ring round "you": its particles fly to their new places in the dark and
  // have settled by the time the picture comes up, an ellipse standing in space round the point
  set({ shapeA: RING, shapeY: CY, shapeSize: RING_SIZE, trailIntensity: 0.1, shapeGather: 1.2 })
  until(start + spoken + 1.1)
  you([0.5, CY], 1.4, s => s / 1.4)
  to({ fade: 0 }, 1.4)
})

shot('slow', () => {
  you([0.5, CY])
  const start = now()
  const spoken = say('slow')
  const end = start + spoken + GAP
  // A slow drift round the ring, about its own vertical, so "you" on it holds still
  meanwhile(() => { to({ cameraYaw: 46 }, end + 1.2 - start) })
  // The scene's own time slows: the ring's particles run their circles at a third of the pace, and dim with it;
  // back as the line ends
  at(start + heard('slow', 'торопишься', 0.3), () => { to({ speed: 0.35 }, 1.6) })
  at(start + spoken, () => { to({ speed: 1 }, 0.7) })
  until(end)
})

shot('offer', () => {
  you([0.5, CY])
  const start = now()
  const spoken = say('offer')
  const end = start + spoken + GAP
  // "предложение": half the ring flies into a banknote standing in it, its medallion on "you", and the scene runs
  // faster, so the offer is brighter than the calm it came into. It holds, undecided, through the question
  at(start + spokenAt('offer', 'предложение', 0.05), () => {
    meanwhile(() => { to({ speed: 1.6 }, 1) })
    to({ shapeMorph: 0.5 }, 1.6)
  })
  until(end + 0.3)
})

shot('ignore', () => {
  you([0.5, CY])
  const start = now()
  const spoken = say('ignore')
  const end = start + spoken + GAP
  // "игнорируй": the note's particles go back into the ring, attention returning, and the scene slows to calm
  at(start + heard('ignore', 'игнорируй', 0.35), () => {
    set({ shapeGather: 0.6 })
    to({ shapeMorph: 0, speed: 0.35 }, 1)
  })
  until(end + 0.4)
})

shot('practice', () => {
  you([0.5, CY])
  const start = now()
  const spoken = say('practice')
  // The clip runs on a little past the line: the reel dissolves its last second into clip 3
  const end = start + spoken + GAP + 1.4
  // The ring's shimmer, every particle on a circle of its own size, way and pace, settles into one swirl; the
  // scene's time comes back to its pace, and the camera drifts on to where clip 3 stands
  meanwhile(() => { to({ shapeStirSpread: 0, shapeStirRateSpread: 0, shapeStirClockwise: 1 }, 3) })
  meanwhile(() => { to({ speed: 1 }, 4) })
  meanwhile(() => { to({ cameraYaw: 52 }, end - start) })
  until(end)
})
