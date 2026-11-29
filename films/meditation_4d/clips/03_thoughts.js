// Переход в 4D реальность, clip 3: two thoughts, the reel's turn. Each gathers out of the dark field as words
// above "you", lit while its particles fly, muttered as the mind says it to itself; meanwhile the frame flies
// to where that thought takes the attention, a journey through the powers of ten with a ruler that says how
// far: "новости" to the Earth, "всё зря" to the edge of everything there is. "You" dims as the frame leaves it.
// On the answer, "Мимо", "Не моё", the frame comes back to a person's size, and on "Отпусти" a hole opens over
// the words, the reel's only one, and takes them. The counter stands only at the stops (a power passed in
// under 0.45 s is not counted), so it reads 10^0, 10^7, 10^26 and never flickers on the flights.
// The thoughts' words are the field's own, so the clip has no subtitles: the scene cannot move a subtitle,
// and the voice's words here are the ones the field writes.

const LINES = {
  news: 'Что там опять в новостях…',
  pass: 'Мимо.',
  vain: 'А вдруг это всё зря…',
  notmine: 'Не моё. Отпусти.'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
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
// The second of a line a word is said at, as the voice's own words give it, or this share of the line until
// the line is spoken
const spokenAt = (name, word, share) => {
  const found = (input.words?.[name] ?? []).find(each => each[0].toLowerCase().replace(/[^a-zа-яё-]/g, '') === word)
  return found ? found[1] : +(long(name) * share).toFixed(2)
}
const until = second => wait(Math.max(0, second - now()))
// A breath between two lines
const GAP = 0.7
// "You" stands at the camera's pivot, the frame's middle, in every clip: a turn, a tilt and a move in keep it
// where it is, and the journeys through the powers of ten grow and shrink the world round it
const CX = 0.5
const CY = 0.5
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
  blackHoleX: CX,
  blackHoleY: CY,
  numParticles: 24000,
  trailIntensity: 0.1,
  baseBrightness: 3,
  colorPalette: PALE,
  shapeShare: 1,
  shapeStirRate: 2.5,
  shapeX: CX,
  shapeY: CY,
  cameraFloat: 0,
  cameraBank: 0,
  shapeFace: 0
}
// The drain, the reel's only hole, opened in clip 3 to take a thought's words: its shadow drawn round by its
// photon ring's own glow on black; no lens (it would mirror the frame's edge and bend the words), no swirl (in
// 3D a turning particle orbits instead of falling), no Doppler (the fall is a picture, not a body near the
// speed of light)
const DRAIN = { horizonScale: 1, ringEnabled: true, ringBase: 0.8, ringGlow: 0.35, ringDoppler: 0, orbitalStrength: 0, particleDoppler: 0 }
// The ring round "you", a band whose inner edge is 0.8 of its outer, and the doorway, an arch open at the foot
const RING = 'path:M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z M10 50 A40 40 0 1 0 90 50 A40 40 0 1 0 10 50 Z'
const DOOR = 'path:M0 100 V30 A30 30 0 0 1 60 30 V100 Z M52 100 V30 A22 22 0 0 0 8 30 V100 Z'
// "You": a gold point, the one thing of the reel no particle draws, over whatever stands at its place. Shapes
// lie over the fade, so it fades with the picture by its own opacity (with no seconds it lasts the shot it is
// in; an opacity is a function of its own seconds)
const you = (seconds, opacity) => draw({ kind: 'circle', center: [CX, CY], radius: 0.008, fill: GOLD, color: GOLD, glow: 0.02, fade: 0, ...(opacity ? { opacity: 'o', values: { o: opacity } } : {}) }, seconds)
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
// ---- end of the kit ----

// The thoughts' words stand above "you", and the hole that takes them above the words, so nothing a thought
// leaves falls toward the point: three short lines, so the widest stays inside the frame at a size that reads,
// and clear of the Earth at its stop, since the bodies of the powers of ten are drawn over the field
const WORDS_Y = 0.32
const HOLE_Y = 0.17
const NEWS = 'что там\nопять\nв новостях'
const VAIN = 'а вдруг\nэто всё\nзря'
// The frame's short side, as the log of metres: "you" (a cell of the ruler is a metre, its bar short enough to
// leave the top of the frame to the hole), the Earth whole and small under the words, and the cosmic web (the
// wall of the young universe's plasma, two powers further out, covered the frame in beige)
const HOME = 0.9
const EARTH = 7.65
const EDGE = 25.4

film({
  size: 'vertical',
  fps: 30,
  seed: 9,
  warmup: 0,
  calm: true,
  subtitles: false,
  settings: {
    ...FIELD,
    ...DRAIN,
    // Straight down the line of sight, as clip 2 leaves it: the map of the world in powers of ten
    cameraYaw: 0,
    cameraPitch: 0,
    // The hole, shut until a thought is let go. Its pull is the same at every distance (Pull Falloff 0), so a
    // let-go particle falls as by weight, and inertia keeps the speed it gains (0.97 neared the scene's speed
    // of light, and the Doppler factor dimmed the fall out); the reach covers the words and not the far field,
    // so a particle the horizon takes is made anew there and stands dark instead of raining back out of the
    // depth. What it takes lights its photon ring
    blackHoleY: HOLE_Y,
    gravityInertia: 0,
    gravityFalloff: 0,
    gravityReach: 24,
    ringFeed: 1.5,
    ringAfterglow: 0.8,
    shapeA: NEWS,
    shapeY: WORDS_Y,
    shapeSize: 0.17,
    // A slow gather with short trails: the words' particles come from the whole field, and long trails at a
    // quick gather filled the frame with crossing streaks (the first preview, 1.5 s)
    shapeGather: 2.6,
    shapeBounce: 0,
    shapeShuffle: 0,
    shapeStagger: 0,
    trailIntensity: 0.6
  }
})

// ---- the voice's seconds ----
const T_NEWS = 0.7
const T_PASS = T_NEWS + long('news') + 1.5
const T_BACK1 = T_PASS + 0.25
const T_DROP1 = T_BACK1 + 1.2
const T_VAIN = T_DROP1 + 2.8
const T_NOT = T_VAIN + long('vain') + 2.6
const T_BACK2 = T_NOT + spokenAt('notmine', 'моё', 0.3) + 0.1
const T_DROP2 = Math.max(T_NOT + spokenAt('notmine', 'отпусти', 0.55), T_BACK2 + 1.2)
const END = T_DROP2 + 2.6

// ---- where the attention goes: the frame's short side in metres, a power of ten, out with each thought and
// back on its answer ----
const KEYS = [
  [0, HOME],
  [T_NEWS + 0.4, HOME],
  [T_NEWS + 3.2, EARTH],
  [T_BACK1, EARTH],
  [T_BACK1 + 1.1, HOME],
  [T_VAIN + 0.4, HOME],
  [T_VAIN + 4.4, EDGE],
  [T_BACK2, EDGE],
  [T_BACK2 + 1.4, HOME],
  [END, HOME]
]
// Keys at least 0.3 s apart, so a voice faster than the guess never folds the curve back
for (let k = 1; k < KEYS.length; k++) KEYS[k][0] = Math.max(KEYS[k][0], KEYS[k - 1][0] + 0.3)
const scale = powers({
  keys: KEYS,
  at: [CX, CY],
  // Not the Milky Way: its body is flows with the hole carried to its middle, and the hole here is the drain;
  // nor the Sun, whose disc crossed the second thought's words on the way out
  bodies: ['earth', 'stars', 'neighbours', 'galaxies', 'web'],
  ruler: { from: 0.3, to: END - 0.6, unit: 'м', label: 'куда ушло внимание' }
})

// "You" dims as the frame leaves it, and comes back as the frame does
you(END, s => 1 - 0.8 * smooth((scale.L(s) - HOME) / 4))

// A thought: its words gather out of the dark, lit while their particles fly, and stay lit while it is held by
// circles of their own (a settled form gives no light), which stop as they are let go
const gather = (words, from) => at(from, () => {
  set({ shapeA: words, gravityInertia: 0, shapeStir: 0 })
  to({ shape: 1 }, 2, 'linear')
  to({ shapeStir: 0.006 }, 0.8)
})
// Let go into the hole: it opens over the words, the words are let go particle by particle and fall in; it
// swells a little as the bulk of them goes in (a spring overshoots and settles), then closes, and what it left
// stops where it stands, dark
const drop = from => {
  at(from, () => { to({ blackHoleSize: 3.5 }, 0.4) })
  at(from + 0.3, () => {
    set({ gravityInertia: 0.92, shapeStir: 0 })
    meanwhile(() => { to({ gravityStrength: 2 }, 0.3) })
    to({ shape: 0 }, 1, 'linear')
  })
  at(from + 1.5, () => { to({ blackHoleSize: 4 }, 0.4, 'spring') })
  at(from + 2.1, () => {
    to({ blackHoleSize: 0, gravityStrength: 0 }, 0.6)
    set({ gravityInertia: 0 })
  })
}

gather(NEWS, T_NEWS - 0.3)
at(T_NEWS, () => { say('news') })
at(T_PASS, () => { say('pass') })
drop(T_DROP1)

gather(VAIN, T_VAIN - 0.3)
at(T_VAIN, () => { say('vain') })
at(T_NOT, () => { say('notmine') })
drop(T_DROP2 - 0.3)

wait(END)
