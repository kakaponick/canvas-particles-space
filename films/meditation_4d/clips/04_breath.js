// Переход в 4D, clip 4 of films/meditation_4d/meditation_4d.json: attention on the true reality, the breath and
// the body. "You" is back, a gold point, and the field gathers round it into the ring again, where the note was
// taken from; the ring takes one deep breath in silence and the camera breathes with it: on the in-breath the
// ring swells and turns to face you, the hold is dark, the out-breath brings it back and turns it away.
// The image kept: the ring opening wide toward you on the in-breath and going dark at the top of it.
// The question: what is it to attend to the breath?
// The turn: the hold, where nothing moves and so nothing is lit, long enough to be a held breath.
// The climax: the out-breath bringing the ring back out of the dark.
// The ending: "Сделай": the ring closes in at once, and the picture goes to black.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/04_breath.js
/* global film, set, to, wait, shot, draw, mark, now, at, meanwhile, drive, input */
const LINES = {
  truth: 'а на твою истинную реальность: на дыхание, на ощущения в теле.',
  do: 'Не ленись. Сделай.'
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

const CY = 0.42
// The ring at rest and at the top of the in-breath. The breath is silent, no subtitle stands, so it may fill the
// frame; its light is the speed of its growth, so a deep breath is a bright one (0.30 to 0.38, the lab's first
// breath, lit no more than the ring's own circles)
const REST = 0.3
// 0.55 put the near side past the frame's left edge at the top of the breath, the camera turned to 30°
const FULL = 0.5
// The camera's turn round the ring's own vertical, so "you" on it holds still: from the side at rest, toward
// facing it at the top of the breath
const YAW = 52
const OPEN = 30
const ease = u => u * u * (3 - 2 * u)

film({
  size: 'vertical',
  fps: 30,
  seed: 11,
  warmup: 0,
  calm: true,
  settings: {
    ...FIELD,
    cameraYaw: YAW,
    cameraPitch: 0,
    shapeA: RING,
    shapeY: CY,
    shapeSize: REST,
    // A slow gather: the particles cross one another on their way to the ring, and a quick one filled the frame
    // with crossing streaks (the first cut's preview at 1.2 s)
    shapeGather: 2.5,
    shapeBounce: 0.1
  }
})

shot('truth', () => {
  // "You" comes back as the dissolve from the fall ends
  you([0.5, CY], undefined, s => ease(Math.min(s / 1.2, 1)))
  wait(0.6)
  const start = now()
  const spoken = say('truth')
  // The dark field gathers back round "you" out of the slanted column of the field, each particle at its own
  // moment of the ramp
  meanwhile(() => { wait(0.2); to({ shape: 1 }, 3.2, 'linear') })
  until(start + spoken + GAP)
})

shot('breath', () => {
  you([0.5, CY])
  // One breath in silence: in over 4 s, held for 2.5, out over 4. The ring's light is its motion: its own
  // circles are made small, so it brightens as it swells, goes dark at the hold, and comes back as it settles
  const IN = 4
  const HOLD = 2.5
  const OUT = 4
  const breath = (s, rest, full) => s < IN ? rest + (full - rest) * ease(s / IN) : s < IN + HOLD ? full : full - (full - rest) * ease(Math.min((s - IN - HOLD) / OUT, 1))
  set({ shapeGather: 1.5 })
  drive({
    shapeSize: s => breath(s, REST, FULL),
    cameraYaw: s => breath(s, YAW, OPEN),
    shapeStir: s => s < 0.8 ? 0.006 - 0.0045 * ease(s / 0.8) : s < IN ? 0.0015 : s < IN + HOLD ? 0.0015 - 0.001 * ease(Math.min((s - IN) / 0.6, 1)) : 0.0005 + 0.001 * ease(Math.min((s - IN - HOLD) / 0.6, 1))
  }, IN + HOLD + OUT)
})

shot('do', () => {
  const start = now()
  const spoken = say('do')
  // "You" goes out with the picture, by its own opacity
  const out = spoken + GAP + 0.6
  you([0.5, CY], undefined, s => 1 - ease(Math.min(Math.max((s - out) / 0.9, 0), 1)))
  // The circles come back, and on "Сделай" the ring closes in at once
  meanwhile(() => { to({ shapeStir: 0.006 }, 0.8) })
  at(start + spokenAt('do', 'сделай', 0.43), () => {
    set({ shapeGather: 0.3 })
    to({ shapeSize: 0.22 }, 0.25)
  })
  until(start + spoken + GAP + 0.6)
  to({ fade: 1 }, 0.9)
})
