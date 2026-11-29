// Переход в 4D реальность, clip 5: "second", the wish. A doorway has stood round "you" since before the clip
// began, gathered in the warm-up and dark, since a settled form gives no light; on "уже случилось" it lights in
// place as its particles begin their circles: it was there all along. On "не проверять" its circles die down to
// an ember, and on "смотреть" the camera swings round to look at it, which lights nothing: a camera that moves
// only turns what stands there.

const LINES = {
  second: 'Второе. Назови одно желание.',
  already: 'Не «хочу», а так, будто оно уже случилось.',
  nocheck: 'Называть и не проверять. Не бегать смотреть, взошло ли.'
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

// The doorway's height, and its middle placed so "you" stands low in its opening (0.07 under the arch's middle)
const DOOR_SIZE = 0.36
const DOOR_Y = 0.39
const EMBER = 0.001

film({
  size: 'vertical',
  fps: 30,
  seed: 5,
  warmup: 6,
  calm: true,
  settings: {
    ...FIELD,
    // From the other side than the breath's, turned about the vertical through "you"
    cameraYaw: -30,
    cameraPitch: 0,
    // The doorway, gathered during the warm-up with no Stir, so it stands dark (the lab's tracer: unseen at
    // 0.5 s, lit in place 1.1 s after Stir rose to 0.006)
    shape: 1,
    shapeA: DOOR,
    shapeY: DOOR_Y,
    shapeSize: DOOR_SIZE,
    shapeStir: 0,
    shapeGather: 1.5,
    // The wanting: matter told where to go (a flow, not a hole), coming in from beyond the frame toward "you"
    // and fading before it gets there; with no hole its unit is Lattice Unit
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

// ---- the voice's seconds ----
const T_SECOND = 0.6
const T_ALREADY = T_SECOND + long('second') + GAP
const T_NOT_WANT = T_ALREADY + spokenAt('already', 'хочу', 0.15)
const T_DONE = T_ALREADY + spokenAt('already', 'уже', 0.75)
const T_NOCHECK = T_ALREADY + long('already') + GAP + 0.5
const T_EMBER = T_NOCHECK + spokenAt('nocheck', 'проверять', 0.25)
const T_LOOK = T_NOCHECK + spokenAt('nocheck', 'смотреть', 0.65)
const END = T_NOCHECK + long('nocheck') + 1.2

you(END)
// "Назови одно желание": what is wished for streams in toward "you" from all round, through the doorway no one
// sees yet
at(T_SECOND + 0.6, () => { to({ flowA: 0.9 }, 1.5) })
// "Не «хочу»": the stream stops where it is, its strokes shrinking to points as their particles slow (Life moved
// on a track changes how fast they go, never where they are), and only then goes out
at(T_NOT_WANT - 0.1, () => { to({ flowALife: 120 }, 0.8); to({ flowA: 0 }, 0.6) })
// "уже случилось": the doorway, which has stood there since the first frame, lights in place as its particles
// begin their circles
at(T_DONE - 0.2, () => { to({ shapeStir: 0.007 }, 1.6) })
// "не проверять": its circles die down to an ember; it stands there all the same
at(T_EMBER, () => { to({ shapeStir: EMBER }, 1.2) })
// "смотреть": the camera swings round to look at it, and the look lights nothing
at(T_LOOK, () => { to({ cameraYaw: 30 }, 1.8) })

at(T_SECOND, () => { say('second') })
at(T_ALREADY, () => { say('already') })
at(T_NOCHECK, () => { say('nocheck') })

wait(END)
