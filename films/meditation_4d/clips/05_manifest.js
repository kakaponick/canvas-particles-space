// Переход в 4D, clip 5 of films/meditation_4d/meditation_4d.json: the second state, postulation. Above "you",
// a gold point, a doorway stands from the first frame, gathered under the card and dark, since nothing moves it.
// While the voice names what you dream of and want, wishes stream in toward you from beyond the frame and fade
// before they arrive; on "уже" the stream stops dead, its strokes shrinking to points, and goes out, and the
// doorway lights where it has stood all along. On "закрепление" its grain locks into one swirl and the camera
// comes round to face it square.
// The image kept: a doorway of light appearing in place, not built: it was there.
// The question: where is what you want, if not on its way to you?
// The turn: "уже": the wanting stops, and what is already there becomes visible.
// The climax: the doorway lit, then fixed: one swirl, faced square on.
// The ending: "Да будет так": the scene's time stops, and black.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/05_manifest.js
/* global film, set, to, wait, shot, caption, draw, mark, now, at, slow, meanwhile, input */
const LINES = {
  second: 'Второе. Постулирование.',
  wish: 'Манифестация твоих желаний.',
  already: 'Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, так уже есть.',
  willbe: 'Так это и будет.',
  fix: 'Манифестация — это закрепление твоего состояния знанием.',
  amen: 'Да будет так.'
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

// "You" stands at the doorway's threshold, on the vertical the camera turns about
const YOU_Y = 0.6

film({
  size: 'vertical',
  fps: 30,
  seed: 5,
  warmup: 6,
  calm: true,
  settings: {
    ...FIELD,
    // The camera from the other side than the first chapter's, turned about the vertical through "you"
    cameraYaw: -32,
    cameraPitch: 0,
    // No hole: the wishes' stream turns round this place, and with no hole its unit is Lattice Unit (86 px)
    blackHoleY: YOU_Y,
    // The doorway, gathered during the warm-up with no Stir, so it stands dark (the lab's tracer: unseen at
    // 0.5 s, lit in place 1.1 s after Stir rose to 0.006)
    shape: 1,
    shapeA: DOOR,
    shapeY: 0.36,
    shapeSize: 0.42,
    shapeStir: 0,
    shapeGather: 1.5,
    // The wishes: matter told where to go (a flow, said, not a hole), coming in from beyond the frame toward
    // "you" and fading before it gets there, as wanting does
    flowA: 0,
    flowACount: 2600,
    flowAFrom: 10,
    flowATo: 1.2,
    flowASpread: 4,
    flowASwirl: 0,
    flowALife: 2.4,
    flowATrail: 0.45,
    flowASize: 1.1,
    flowAThick: 0.3,
    flowAFace: 0,
    flowAColor: '#dfe8fb',
    flowFadeIn: 0.15,
    flowFadeOut: 0.45,
    flowDimmest: 0.25
  }
})
set({ fade: 1 })

shot('second', () => {
  wait(0.4)
  const start = now()
  const spoken = say('second')
  card('2', 'ПОСТУЛИРОВАНИЕ', spoken + 1.1)
  until(start + spoken + 1.1)
  you([0.5, YOU_Y], 1.2, s => s / 1.2)
  to({ fade: 0 }, 1.2)
})

shot('wish', () => {
  you([0.5, YOU_Y])
  const start = now()
  const spoken = say('wish')
  const end = start + spoken + GAP
  // What is wished for streams in toward "you" from all round, through the doorway no one sees yet; the camera
  // drifts on round it
  meanwhile(() => { to({ flowA: 0.9 }, 1.5) })
  meanwhile(() => { to({ cameraYaw: -20 }, 9.5) })
  until(end + 0.7)
})

shot('already', () => {
  you([0.5, YOU_Y])
  const start = now()
  const spoken = say('already')
  const end = start + spoken + GAP
  // "уже": the stream stops where it is, its strokes shrinking to points as their particles slow (Life moved on a
  // track changes how fast they go, never where they are), and only then goes out; and the doorway, which has
  // stood there since the first frame, lights in place as its particles begin their circles
  at(start + heard('already', 'уже', 0.7) - 0.2, () => {
    meanwhile(() => { to({ flowALife: 120 }, 0.8); to({ flowA: 0 }, 0.6) })
    to({ shapeStir: 0.007 }, 1.6)
  })
  until(end + 0.3)
})

shot('willbe', () => {
  you([0.5, YOU_Y])
  const start = now()
  const spoken = say('willbe')
  const end = start + spoken + GAP + 0.6
  until(end)
})

shot('fix', () => {
  you([0.5, YOU_Y])
  const start = now()
  const spoken = say('fix')
  const end = start + spoken + GAP + 0.4
  // "закрепление": the grain locks, every particle on one circle at one pace and the same way, the edge comes
  // sharp as the scatter round each place goes, and the camera comes round to face the doorway square
  at(start + spokenAt('fix', 'закрепление', 0.32), () => {
    meanwhile(() => { to({ cameraYaw: 0 }, 2) })
    to({ shapeStirSpread: 0, shapeStirRateSpread: 0, shapeStirClockwise: 1, shapeSpread: 0 }, 1.6)
  })
  until(end + 0.4)
})

shot('amen', () => {
  const start = now()
  const spoken = say('amen')
  const end = start + spoken + 2.2
  // "You" goes out with the picture, by its own opacity
  you([0.5, YOU_Y], undefined, s => 1 - Math.min(Math.max((s - spoken - 2.2) / 1, 0), 1))
  // The scene's time stops on "так" and the picture holds
  slow(0, () => { until(end) })
  to({ fade: 1 }, 1)
})
