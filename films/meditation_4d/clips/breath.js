// Переход в 4D реальность: one breath, in the voice of the author of the video the text was written after,
// said as it is done, so no stretch of it is silent.
//
// - The image kept: a ring of starlight round a gold point, "you", that swells with the in-breath and settles
//   with the out-breath, lit only while it moves.
// - The question: what does a breath look like when nothing here shines by itself?
// - The turn: on "Подержи" the ring holds still at its widest and goes dark.
// - The climax: on "Выдох" it settles back, lit again, slower than it grew.
// - The ending: on "тепло" a warm glow spreads round the point, and dies down as the ring comes to rest, where
//   the film began: it plays round and round.
//
// A loop (`loop`): its last frame runs into its first, so every value ends where it began: the ring gathered
// and at rest, its circles small, the camera at the side, the warmth gone, no fade. The circles run on the
// scene's own clock and so ghost through the blend at the seam; there they are small enough not to show.
// While the breath is named the ring's circles light it; on "Вдох" it swells, lit by its own growth, while the
// camera opens toward facing it.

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

// ---- the voice's seconds: the breath's parts follow the lines that say them ----
const T_BREATH = 0.6
const T_IN = T_BREATH + long('breath') + GAP
// The in-breath goes on a second and a half past its line, the hold as long past "Подержи", and the warm line
// comes while the out-breath is still settling
const IN_END = T_IN + long('in') + 1.5
const T_HOLD = IN_END - 0.2
const T_OUT = T_HOLD + long('hold') + 1.4
const OUT_END = T_OUT + 4.6
const T_WARM = T_OUT + long('out') + 2
const T_HEAT = T_WARM + spokenAt('warm', 'тепло', 0.35)
// The ring's circles turn STIR_RATE times a second, every particle alike (Rate Spread 0), and the film lasts a
// whole number of their turns, so the scene the end dissolves into, which reads the scene's clock a
// film-length behind, has them where the first frame has them; their size where the film begins and ends is
// small, so what is left of a ghost is a speck's
const STIR_RATE = 2.5
const SEAM_STIR = 0.002
// The end: a breath of rest after the last line, the warmth dying down over it, before the first line again;
// rounded up to a whole turn of the circles (0.4 s, twelve frames)
const END = Math.ceil(Math.max(T_WARM + long('warm') + 1.6, OUT_END + 0.5) * STIR_RATE) / STIR_RATE
const COOL = END - 2.4

film({
  size: 'vertical',
  fps: 30,
  seed: 11,
  // Played round and round; the warm-up runs at the film's own last seconds and gathers the ring before the
  // first frame
  loop: true,
  warmup: 8,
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
    cameraYaw: SIDE,
    cameraPitch: 0,
    cameraFloat: 0,
    cameraBank: 0,
    shape: 1,
    shapeA: RING,
    // Six in ten of the field, the ring's density since its first cut, whose gather filled the frame with
    // crossing streaks at all of it
    shapeShare: 0.6,
    shapeX: CX,
    shapeY: CY,
    shapeSize: REST,
    shapeFace: 0,
    shapeStirRate: STIR_RATE,
    shapeStirRateSpread: 0,
    shapeStir: SEAM_STIR,
    // A slow follow of the breath, so the ring swells and settles softly
    shapeGather: 3,
    shapeBounce: 0.1,
    trailIntensity: 0.1
  }
})

const breath = s => s < T_IN ? 0 : s < IN_END ? smooth((s - T_IN) / (IN_END - T_IN)) : s < T_OUT ? 1 : 1 - smooth((s - T_OUT) / (OUT_END - T_OUT))
meanwhile(() => drive({
  shapeSize: s => REST + (FULL - REST) * breath(s),
  // The camera from the side at rest, opening toward the ring with the in-breath and back with the out-breath
  cameraYaw: s => SIDE + (OPEN - SIDE) * breath(s),
  // Brighter circles while the breath is named ("оно уже идёт"), small ones while it breathes, so its light is
  // the breath; none at the hold, so it goes dark there, and back as it settles; brighter with the warmth, and
  // down to where the film began as it ends
  shapeStir: s => s < T_IN ? SEAM_STIR + (0.004 - SEAM_STIR) * smooth((s - 0.3) / 1.5) * (1 - smooth((s - (T_IN - 0.8)) / 0.8))
    : s < T_HOLD ? SEAM_STIR
      : s < T_OUT ? SEAM_STIR * (1 - smooth((s - T_HOLD) / 0.5))
        : s < T_HEAT ? SEAM_STIR * smooth((s - T_OUT) / 0.8)
          : SEAM_STIR + 0.0035 * smooth((s - T_HEAT) / 1.5) * (1 - smooth((s - COOL) / 2))
}, END))

// "You", a gold point at the middle, and the warmth, a wider, softer gold spreading round it as "тепло" is said
// and gone again by the end, since a shape still up at the end and not at the start pops at the seam
draw({ kind: 'circle', center: [CX, CY], radius: 0.008, fill: GOLD, color: GOLD, glow: 0.02, fade: 0 }, END)
// (no outline: drawn with one it read as a target round the point)
draw({ kind: 'circle', center: [CX, CY], radius: 0.022, fill: GOLD, color: GOLD, width: 0, glow: 0.12, fillOpacity: 0.4, fade: 0, opacity: 'o', values: { o: s => 0.8 * smooth((s - T_HEAT + 0.1) / 2) * (1 - smooth((s - COOL) / 2.2)) } }, END)

at(T_BREATH, () => { say('breath') })
at(T_IN, () => { say('in') })
at(T_HOLD, () => { say('hold') })
at(T_OUT, () => { say('out') })
at(T_WARM, () => { say('warm') })

wait(END)
