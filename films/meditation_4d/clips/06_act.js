// Переход в 4D реальность, clip 6: the act, the reel's climax and its ending. The doorway stands round "you" as
// clip 5 leaves it, an ember; the camera comes slowly nearer through the day's question. On "Знание без
// движения" its circles stop and it goes dark while the camera comes round to face it. "Встань": the point
// wakes, a gold glow round it. "Действуй": the doorway is thrown open past the frame and let go mid-flight, its
// particles coasting on out past the camera, lit by their own speed. Then the frame grows from "you" out to the
// Earth, as far as one movement reaches, with the ruler that in clip 3 measured how far the attention went, and
// holds there under the title.

const LINES = {
  question: 'На весь день один вопрос: что я сегодня делаю для этого своими руками?',
  still: 'Знание без движения здесь не светится.',
  act: 'Встань. Действуй.'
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

// The doorway as clip 5 leaves it, "you" standing low in its opening
const DOOR_SIZE = 0.36
const DOOR_Y = 0.39
// The frame's short side, as the log of metres: a person's reach, and the Earth whole in the frame
const HOME = 0.4
const EARTH = 7.35

film({
  size: 'vertical',
  fps: 30,
  seed: 13,
  warmup: 6,
  calm: true,
  settings: {
    ...FIELD,
    cameraYaw: 30,
    cameraPitch: 0,
    shape: 1,
    shapeA: DOOR,
    shapeY: DOOR_Y,
    shapeSize: DOOR_SIZE,
    shapeStir: 0.001,
    shapeGather: 1.5
  }
})

// ---- the voice's seconds ----
const T_Q = 0.5
const T_STILL = T_Q + long('question') + GAP
const T_NO_MOTION = T_STILL + spokenAt('still', 'движения', 0.3)
const T_ACT = T_STILL + long('still') + GAP + 0.4
const T_DO = T_ACT + spokenAt('act', 'действуй', 0.6)
// The frame starts to grow a second after the throw, so the doorway's flight reads first, and reaches the
// Earth four and a half seconds later
const T_BACK = T_DO + 1
const T_EARTH = T_BACK + 4.6
const T_TITLE = T_EARTH + 0.5
const END = T_TITLE + 3.6

const scale = powers({
  keys: [[0, HOME], [T_BACK, HOME], [T_EARTH, EARTH], [END, EARTH + 0.12]],
  at: [CX, CY],
  bodies: ['stars', 'earth'],
  // The counter goes as the title comes in, whose lines would otherwise stand by its words
  ruler: { from: T_BACK, to: T_TITLE, unit: 'м', label: 'куда дошло движение' }
})

const dark = s => smooth((s - (END - 1.2)) / 1.2)
meanwhile(() => drive({ fade: dark }, END))
you(END, s => 1 - dark(s))
// "Встань": the point wakes, a gold glow spreading round it, and it stays awake to the end
draw({ kind: 'circle', center: [CX, CY], radius: 0.02, fill: GOLD, color: GOLD, glow: 0.06, fillOpacity: 0.3, fade: 0, opacity: 'o', values: { o: s => 0.6 * smooth((s - T_ACT) / 0.6) * (1 - dark(s)) } }, END)

// The day's question: the camera comes slowly nearer and round toward the doorway's face
at(T_Q, () => {
  meanwhile(() => { to({ cameraMoveIn: 1 }, T_STILL - T_Q) })
  to({ cameraYaw: 12 }, T_STILL - T_Q)
})
// "без движения": its circles stop and it goes dark, while the camera comes round to face it
at(T_NO_MOTION - 0.2, () => {
  meanwhile(() => { to({ cameraYaw: 0 }, 1.6) })
  to({ shapeStir: 0 }, 1)
})
// "Встань": its circles wake again
at(T_ACT, () => { to({ shapeStir: 0.004 }, 0.8) })
// "Действуй": the doorway is thrown open past the frame and let go mid-flight; inertia keeps the speed the throw
// gave, so its particles coast on out past the camera, which moves in a little to meet them; then the camera
// goes back to its place as the frame starts to grow
at(T_DO - 0.1, () => {
  set({ shapeGather: 0.8, gravityInertia: 0.94 })
  meanwhile(() => { to({ cameraMoveIn: 3 }, 0.9); wait(T_BACK + 0.2 - now()); to({ cameraMoveIn: 0 }, 1.4) })
  to({ shapeSize: 1.8 }, 0.9)
  set({ shape: 0 })
})

at(T_Q, () => { say('question') })
at(T_STILL, () => { say('still') })
at(T_ACT, () => { say('act') })
// The title over the Earth, above it, once the counter has gone
at(T_TITLE, () => {
  caption('ПЕРЕХОД\nВ 4D РЕАЛЬНОСТЬ', END - T_TITLE, { at: [0.5, 0.25], size: 0.068, font: 'unbounded', color: INK, fade: 0.8 })
})

wait(END)
