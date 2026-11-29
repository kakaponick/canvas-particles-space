// Переход в 4D реальность, clip 2: "first", answer nothing at once. The ring round "you" slows with the
// scene's own time on "Ничего не отвечай сразу", its circles slower and dimmer, while the camera comes round to
// face it; on "Сейчас придут мысли" it is let go, each particle stopping dead where it is and going dark, so the
// thoughts of clip 3 come into an empty dark round the point.

const LINES = {
  first: 'Первое. Ничего не отвечай сразу. Даже собственной мысли.',
  ask: 'Сейчас придут мысли. У каждой спроси: ты из моей реальности?'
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

film({
  size: 'vertical',
  fps: 30,
  seed: 7,
  warmup: 4,
  calm: true,
  settings: {
    ...FIELD,
    // Where clip 1 leaves the camera and its ring, so the dissolve between them is one picture
    cameraYaw: 30,
    cameraPitch: 20,
    shape: 1,
    shapeA: RING,
    // The thin ring clip 1 leaves, a share of the field, drawn in round "you"
    shapeShare: 0.3,
    shapeSize: 0.26,
    shapeGather: 1.2,
    shapeBounce: 0.1,
    shapeStir: 0.006,
    // A particle let go stops where it stands, and so goes dark there
    gravityInertia: 0
  }
})

// ---- the voice's seconds ----
const T_FIRST = 0.4
const T_SLOW = T_FIRST + spokenAt('first', 'ничего', 0.2)
const T_ASK = T_FIRST + long('first') + GAP
const T_LET = T_ASK + spokenAt('ask', 'мысли', 0.25)
const END = T_ASK + long('ask') + 0.9

you(END)
meanwhile(() => drive({
  // The camera comes round to face the ring straight on, as clip 3's journeys through the powers of ten are seen
  cameraYaw: s => 30 * (1 - smooth(s / (T_LET + 0.6))),
  cameraPitch: s => 20 * (1 - smooth(s / (T_LET + 0.6))),
  // "Ничего не отвечай сразу": the scene's own time slows, the ring's circles at a third of their pace, and
  // dimmer with it
  speed: s => 1 - 0.65 * smooth((s - T_SLOW) / 1.4),
  // "мысли": the ring is let go and its particles stop where they are, each at its own moment of the ramp, the
  // band going out grain by grain
  shape: s => 1 - smooth((s - T_LET) / 1.1)
}, END))

at(T_FIRST, () => { say('first') })
at(T_ASK, () => { say('ask') })

wait(END)
