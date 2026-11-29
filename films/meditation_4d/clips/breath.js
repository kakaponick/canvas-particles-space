// Переход в 4D реальность: one breath, in the voice of the author of the video the text was written after,
// said as it is done, so no stretch of it is silent.
//
// - The image kept: a ring of starlight round a gold point, "you", that swells with the in-breath and settles
//   with the out-breath, lit only while it moves.
// - The question: what does a breath look like when nothing here shines by itself?
// - The turn: on "Подержи" the ring holds still at its widest and goes dark.
// - The climax: on "Выдох" it settles back, lit again, slower than it grew.
// - The ending: on "тепло" a warm glow spreads round the point, and the picture goes to black.
//
// The ring gathers round "you" out of the dark while the breath is named; on "Вдох" it swells, lit by its own
// growth, while the camera opens toward facing it.

const LINES = {
  breath: 'Теперь дыхание. Его не надо делать, оно уже идёт.',
  in: 'Вдох, и живот поднимается сам.',
  hold: 'Подержи.',
  out: 'Выдох длиннее вдоха.',
  warm: 'Найди, где в теле тепло. Ладони, грудь. Просто найди.'
}

const lines = input.lines ?? {}
// The warm gold of "you"
const GOLD = '#ffc46b'
// The field's colour: starlight, white with a little blue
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
// A breath between two lines
const GAP = 0.7
// "You" stands at the camera's pivot, the frame's middle, so a turn of the camera keeps it where it is
const CX = 0.5
const CY = 0.5
// The ring round "you", a band whose inner edge is 0.8 of its outer
const RING = 'path:M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z M10 50 A40 40 0 1 0 90 50 A40 40 0 1 0 10 50 Z'
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
// The ring at rest and at the top of the in-breath: its light is the speed of its growth, so a deep breath is a
// bright one; at 0.48 its lower edge ran through the subtitles at the top of the breath
const REST = 0.26
const FULL = 0.38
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
    // No flight (Base Speed 0, Scale Flight 0) and no pull, so the field stands still and dark until the ring
    // moves it, and a particle is lit only while it moves; all of it goes to the ring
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
    baseBrightness: 3,
    colorPalette: PALE,
    // The 3D camera held still in the hand (no float, no bank): "you" is drawn over the frame, and a sway or a
    // lean would turn the picture under it; the ring stands in space (Face Camera 0), so a turn shows it in depth
    cameraYaw: 0,
    cameraPitch: 0,
    cameraFloat: 0,
    cameraBank: 0,
    shapeA: RING,
    // Six in ten of the field: all of it flying in at once filled the frame with crossing streaks
    shapeShare: 0.6,
    shapeX: CX,
    shapeY: CY,
    shapeSize: REST,
    shapeFace: 0,
    shapeStirRate: 2.5,
    // A slow gather, with short trails while it flies, so each stroke is one particle's own fine path
    shapeGather: 3,
    shapeBounce: 0.1,
    trailIntensity: 0.45
  }
})

// ---- the voice's seconds: the breath's parts follow the lines that say them ----
const T_BREATH = 0.9
const T_IN = T_BREATH + long('breath') + GAP
// The in-breath goes on a second and a half past its line, the hold as long past "Подержи", and the warm line
// comes while the out-breath is still settling
const IN_END = T_IN + long('in') + 1.5
const T_HOLD = IN_END - 0.2
const T_OUT = T_HOLD + long('hold') + 1.4
const OUT_END = T_OUT + 4.6
const T_WARM = T_OUT + long('out') + 2
const T_HEAT = T_WARM + spokenAt('warm', 'тепло', 0.35)
const END = Math.max(T_WARM + long('warm') + 2.2, OUT_END + 0.5)

// In from black and out to it; the point and its warmth by the same curve, since shapes lie over the fade
const dark = s => Math.max(1 - smooth((s - 0.1) / 1), smooth((s - (END - 1.4)) / 1.4))
const breath = s => s < T_IN ? 0 : s < IN_END ? smooth((s - T_IN) / (IN_END - T_IN)) : s < T_OUT ? 1 : 1 - smooth((s - T_OUT) / (OUT_END - T_OUT))
meanwhile(() => drive({
  fade: dark,
  // The ring gathers out of the dark while the breath is named, each particle at its own moment
  shape: s => smooth((s - (T_BREATH + 0.2)) / 3.6),
  trailIntensity: s => 0.45 - 0.35 * smooth((s - (T_BREATH + 3.8)) / 1),
  shapeSize: s => REST + (FULL - REST) * breath(s),
  // The camera comes round to the side as the ring gathers, then opens toward it with the in-breath
  cameraYaw: s => s < T_IN ? SIDE * smooth((s - T_BREATH) / (T_IN - T_BREATH)) : SIDE + (OPEN - SIDE) * breath(s),
  // Its own circles small while it breathes, so its light is the breath; none at the hold, so it goes dark
  // there, and back as it settles; warmer and brighter with the warmth
  shapeStir: s => s < T_IN ? 0.004 - 0.0025 * smooth((s - (T_IN - 0.6)) / 0.6) : s < T_HOLD ? 0.0015 : s < T_OUT ? 0.0015 * (1 - smooth((s - T_HOLD) / 0.5)) : s < T_HEAT ? 0.0015 * smooth((s - T_OUT) / 0.8) : 0.0015 + 0.0035 * smooth((s - T_HEAT) / 1.5)
}, END))

// "You", a gold point at the middle, and the warmth, a wider, softer gold spreading round it as "тепло" is said
draw({ kind: 'circle', center: [CX, CY], radius: 0.008, fill: GOLD, color: GOLD, glow: 0.02, fade: 0, opacity: 'o', values: { o: s => 1 - dark(s) } }, END)
// (no outline: drawn with one it read as a target round the point)
draw({ kind: 'circle', center: [CX, CY], radius: 0.022, fill: GOLD, color: GOLD, width: 0, glow: 0.12, fillOpacity: 0.4, fade: 0, opacity: 'o', values: { o: s => 0.8 * smooth((s - T_HEAT + 0.1) / 2) * (1 - dark(s)) } }, END)

at(T_BREATH, () => { say('breath') })
at(T_IN, () => { say('in') })
at(T_HOLD, () => { say('hold') })
at(T_OUT, () => { say('out') })
at(T_WARM, () => { say('warm') })

wait(END)
