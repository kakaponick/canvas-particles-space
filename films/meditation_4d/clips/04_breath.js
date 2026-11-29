// Переход в 4D реальность, clip 4: one breath, said as it is done, so no stretch of it is silent. The ring
// gathers back round "you" out of the dark while the breath is named; on "Вдох" it swells, lit by its own
// growth, while the camera opens toward facing it; on "Подержи" it holds and goes dark; on "Выдох" it settles
// back, lit again, slower than it grew. On "тепло" a warm glow spreads round the point.

const LINES = {
  breath: 'Теперь дыхание. Его не надо делать, оно уже идёт.',
  in: 'Вдох, и живот поднимается сам.',
  hold: 'Подержи.',
  out: 'Выдох длиннее вдоха.',
  warm: 'Найди, где в теле тепло. Ладони, грудь. Просто найди.'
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

// The ring at rest and at the top of the in-breath: its light is the speed of its growth, so a deep breath is a
// bright one; 0.55 put the near side past the frame's edge with the camera turned
const REST = 0.3
const FULL = 0.48
// The camera's turn round the vertical through "you": from the side at rest, toward facing the ring at the top
// of the breath
const SIDE = 38
const OPEN = 16

film({
  size: 'vertical',
  fps: 30,
  seed: 11,
  warmup: 0,
  calm: true,
  settings: {
    ...FIELD,
    cameraYaw: 0,
    cameraPitch: 0,
    shapeA: RING,
    shapeSize: REST,
    // A slow gather, with short trails while it flies (a quick one filled the frame with crossing streaks)
    shapeGather: 2.5,
    shapeBounce: 0.1,
    trailIntensity: 0.3
  }
})

// ---- the voice's seconds: the breath's parts follow the lines that say them ----
const T_BREATH = 0.5
const T_IN = T_BREATH + long('breath') + GAP
// The in-breath goes on a second and a half past its line, the hold as long past "Подержи", and the warm line
// comes while the out-breath is still settling
const IN_END = T_IN + long('in') + 1.5
const T_HOLD = IN_END - 0.2
const T_OUT = T_HOLD + long('hold') + 1.4
const OUT_END = T_OUT + 4.6
const T_WARM = T_OUT + long('out') + 2
const T_HEAT = T_WARM + spokenAt('warm', 'тепло', 0.35)
const END = Math.max(T_WARM + long('warm') + 1.3, OUT_END + 0.5)

you(END)
// The warmth: a wider, softer gold round the point, spreading as "тепло" is said
draw({ kind: 'circle', center: [CX, CY], radius: 0.03, fill: GOLD, color: GOLD, glow: 0.09, fillOpacity: 0.25, fade: 0, opacity: 'o', values: { o: s => 0.7 * smooth((s - T_HEAT + 0.1) / 2) } }, END)

const ease = u => smooth(u)
const breath = s => s < T_IN ? 0 : s < IN_END ? ease((s - T_IN) / (IN_END - T_IN)) : s < T_OUT ? 1 : 1 - ease((s - T_OUT) / (OUT_END - T_OUT))
meanwhile(() => drive({
  // The ring gathers back out of the dark while the breath is named, each particle at its own moment
  shape: s => smooth((s - (T_BREATH + 0.2)) / 3),
  trailIntensity: s => 0.3 - 0.2 * smooth((s - (T_BREATH + 3.2)) / 1),
  shapeSize: s => REST + (FULL - REST) * breath(s),
  // The camera comes round to the side as the ring gathers, then opens toward it with the in-breath
  cameraYaw: s => s < T_IN ? SIDE * smooth((s - T_BREATH) / (T_IN - T_BREATH)) : SIDE + (OPEN - SIDE) * breath(s),
  // Its own circles small while it breathes, so its light is the breath; none at the hold, so it goes dark
  // there, and back as it settles; warmer and brighter with the warmth
  shapeStir: s => s < T_IN ? 0.004 - 0.0025 * smooth((s - (T_IN - 0.6)) / 0.6) : s < T_HOLD ? 0.0015 : s < T_OUT ? 0.0015 * (1 - smooth((s - T_HOLD) / 0.5)) : s < T_HEAT ? 0.0015 * smooth((s - T_OUT) / 0.8) : 0.0015 + 0.0035 * smooth((s - T_HEAT) / 1.5)
}, END))

at(T_BREATH, () => { say('breath') })
at(T_IN, () => { say('in') })
at(T_HOLD, () => { say('hold') })
at(T_OUT, () => { say('out') })
at(T_WARM, () => { say('warm') })

wait(END)
