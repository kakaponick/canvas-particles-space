// Переход в 4D, clip 6 of films/meditation_4d/meditation_4d.json: attention focused on the questions, then
// knowledge and action. A haze round "you", seen at an angle, draws in to a sharp ring as the camera comes round
// to look straight at it: focus by two laws at once. Asked how to make your reality, the ring swarms into the
// doorway with "you" standing in it; on "действуй" the doorway is thrown open past the frame and let go, its
// particles coasting out past the camera, and a second later the frame pulls back from "you" through twenty
// powers of ten to the cosmic web.
// The image kept: the doorway bursting outward, and the universe opening behind it with "you" a gold point.
// The question: how do I make my reality myself, how do I want to live this life?
// The turn: the questions are answered by an act: what was made is not walked into but let go into the world.
// The climax: "действуй", the throw, and the pull back that follows it.
// The ending: the web, the gold point, the title, black.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/06_focus.js
/* global film, wait, at, set, to, caption, draw, mark, now, meanwhile, drive, powers, input */
const LINES = {
  focus: 'Каждый день фокус твоего внимания на вопросы.',
  how: 'Как мне самому создать свою реальность?',
  life: 'Как я хочу прожить эту жизнь?',
  act: 'Получай знания и действуй.'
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

// "You" at the camera's pivot, the frame's middle, so a turn, a tilt and a move in all keep it where it is; the
// bodies of the pull back stand there with it
const CX = 0.5
const CY = 0.5
// The doorway's height, and its middle placed so "you" stands low in its opening, above the subtitles
const DOOR_SIZE = 0.36
const DOOR_Y = CY + 0.07 - DOOR_SIZE / 2

film({
  size: 'vertical',
  fps: 30,
  seed: 13,
  warmup: 4,
  calm: true,
  settings: {
    ...FIELD,
    // At an angle and a little above: the haze is a layer with depth (Spread in 3D), seen as a cloud
    cameraYaw: 35,
    cameraPitch: 12,
    blackHoleX: CX,
    blackHoleY: CY,
    // The ring, gathered in the warm-up out of focus: each particle scattered a quarter of its height off its place
    shape: 1,
    shapeA: RING,
    shapeB: DOOR,
    shapeX: CX,
    shapeY: CY,
    shapeSize: 0.3,
    shapeSpread: 0.25,
    shapeGather: 1.2,
    shapeShuffle: 0.35,
    shapeStagger: 0.5
  }
})

// ---- the voice's seconds: each line starts a breath after the one before ----
const T_FOCUS = 1.4
const T_HOW = T_FOCUS + long('focus') + GAP
const T_LIFE = T_HOW + long('how') + GAP
const T_ACT = T_LIFE + long('life') + GAP + 0.6
const T_DO = T_ACT + spokenAt('act', 'действуй', 0.6)
// The pull back reaches the Milky Way after the last line ends, drifts over it, then runs on to the web
const T_GAL = T_ACT + long('act') + 0.8
const END = T_GAL + 5.4
// The pull back waits a second after the throw, so the doorway's flight reads before the frame grows
const T_BACK = T_DO + 1

// ---- the frame: the short side in metres, a power of ten, held at a person's size until the throw ----
const scale = powers({
  keys: [[0, 1.18], [T_BACK, 1.18], [T_GAL + 1.6, 21.0], [T_GAL + 2.6, 21.35], [T_GAL + 4.2, 25.6], [END, 26.0]],
  at: [CX, CY],
  bodies: ['web', 'galaxies', 'milkyWay', 'neighbours', 'stars', 'sun', 'earth'],
  // Below the platforms' headers (Instagram's reaches 0.115 of the height, where powers puts it by default),
  // and gone as the closing title comes in, whose top its long bar ran through (the render, 19.9-20.8 s)
  ruler: { at: [0.07, 0.15], from: T_BACK, to: T_GAL + 2.8, unit: 'м' }
})

// The second the Milky Way's disc, 50 000 light years, has shrunk to a speck
const T_GAL_OUT = scale.when(4.73e20, 0.004, T_BACK) ?? T_GAL + 3
// In from black and out to it; "you" by the same curve, since shapes lie over the fade
const dark = s => Math.max(1 - smooth((s - 0.1) / 1.2), smooth((s - (END - 1.2)) / 1.2))
meanwhile(() => drive({ fade: dark }, END))
// "You", a gold point at the middle from the first frame to the last: the frame pulls back from it to the web
at(0, () => { you([CX, CY], END, s => 1 - dark(s)) })

// "фокус": the haze draws in to a sharp ring, each particle flying the quarter of the ring's height to its place,
// while the camera comes round to look straight at it
at(T_FOCUS + heard('focus', 'фокус', 0.35), () => {
  meanwhile(() => { to({ cameraYaw: 0, cameraPitch: 0 }, 2.2) })
  to({ shapeSpread: 0.004 }, 1.6)
})
// "создать": the ring swarms into the doorway, "you" standing low in its opening
at(T_HOW + spokenAt('how', 'создать', 0.32) - 0.2, () => { to({ shapeMorph: 1, shapeSize: DOOR_SIZE, shapeY: DOOR_Y }, 2) })
// "Как я хочу прожить эту жизнь?": the camera comes slowly nearer, and the doorway brightens toward the act
at(T_LIFE, () => { to({ cameraMoveIn: 1.2 }, T_DO - 0.1 - T_LIFE) })
at(T_ACT, () => { to({ shapeStir: 0.01 }, T_DO - 0.1 - T_ACT) })
// "действуй": the doorway is thrown open past the frame and let go mid-flight; inertia keeps the speed the throw
// gave, so its particles coast on out past the camera, which moves in a little to meet them, dimming as they go;
// then the camera goes back to its place as the frame starts to grow
at(T_DO - 0.1, () => {
  set({ shapeGather: 0.8, gravityInertia: 0.94 })
  meanwhile(() => { to({ cameraMoveIn: 3 }, 0.9); wait(T_BACK + 0.2 - now()); to({ cameraMoveIn: 0 }, 1.4) })
  to({ shapeSize: 1.8 }, 0.9)
  set({ shape: 0 })
})

// Its word, once the galaxy round it is a speck, and long enough to be read before the end
const T_WORD = Math.min(T_GAL_OUT + 0.4, END - 2.8)
at(T_WORD, () => {
  caption('ты', END - 0.4 - T_WORD, { at: [CX + 0.045, CY - 0.012], anchor: 'left', size: 0.032, font: 'noto', weight: 600, color: GOLD, fade: 0.5 })
})

// ---- the words: the voice's lines are its subtitles; the display type is the closing title ----
at(T_FOCUS, () => { say('focus') })
at(T_HOW, () => { say('how') })
at(T_LIFE, () => { say('life') })
at(T_ACT, () => { say('act') })
// The closing title over the web
at(T_GAL + 2.5, () => {
  caption('ПЕРЕХОД\nВ 4D РЕАЛЬНОСТЬ', END - (T_GAL + 2.5), { at: [0.5, 0.27], size: 0.075, font: 'unbounded', color: INK, fade: 0.8 })
})

wait(END)
