// Переход в 4D реальность: a meditation of two minutes in the author's voice, over a field that gives no light
// of its own. The text is new, written after her video: her two states, her "first" and "second", her plain
// imperatives, in words of its own.
//
// The idea, for the whole reel:
// - The image kept: a dark field where only what moves shines, and a gold point, "you", that the frame flies
//   away from whenever a thought takes the attention, and comes back to.
// - The question: where does what you want come from, if nothing here shines by itself?
// - The turn (clip 3): two thoughts gather out of the field as words, and the frame flies to where each one
//   takes the attention, the Earth, then the edge of everything there is, with a ruler that says how far; on
//   "Мимо" and "Отпусти" it comes back to "you" and the hole takes the words.
// - The climax (clip 6): the doorway that has stood dark round "you" since the wish is thrown into motion, and
//   the field lights.
// - The ending: the frame grows from "you" as far as the Earth, the reach of one movement, and stays there.
//
// The shots, each with its pace: a dark field lit by its first motion (slow); the scene's time slowing and the
// field let go (slower); two thoughts and two flights out and back (the reel's fastest); one breath said as it
// is done (slow, even); a wish lit where it already stood (still); a throw and the frame growing (fast, then
// held).
//
// This clip: the law, shown before it is said. The title gathers out of the dark field, lit while its particles
// fly, and goes dark by itself once they stand still, so the frame is black again when the voice says
// "здесь темно"; on "движется" the title's particles fly to a ring, lit while they fly, the camera coming
// round into depth; on "Это ты" the point comes up in its middle, and on "шевельнётся" the ring stirs in place.

const LINES = {
  title: 'Переход в 4D реальность. Можно прямо так, как ты сейчас сидишь. Две минуты.',
  dark: 'Посмотри: здесь темно. Здесь светится только то, что движется.',
  you: 'Это ты. Всё, что потом появится вокруг, сначала шевельнётся здесь.'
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

// The title, made of the field: three short lines facing the camera at the frame's middle; it and the ring
// share one place and one size, which grows from the title's to the ring's as the one becomes the other
const TITLE = 'переход\nв 4D\nреальность'
const TITLE_SIZE = 0.16
const RING_SIZE = 0.3

film({
  size: 'vertical',
  fps: 30,
  seed: 61,
  warmup: 0,
  calm: true,
  settings: {
    ...FIELD,
    // Straight on while the title stands, then round to the page's own place, 40° round and 20° above, as the
    // title becomes the ring
    cameraYaw: 0,
    cameraPitch: 0,
    shapeA: TITLE,
    shapeB: RING,
    shapeMorph: 0,
    shapeSize: TITLE_SIZE,
    // A slow gather: the particles cross one another on their way, and a quick one filled the frame with
    // crossing streaks; short trails while they fly, so each stroke is a particle's own path and not a web
    shapeGather: 1.8,
    shapeBounce: 0.1,
    shapeShuffle: 0,
    shapeStagger: 0,
    trailIntensity: 0.6
  }
})

// ---- the voice's seconds: each line starts a breath after the one before ----
const T_TITLE = 0.9
const T_SIT = T_TITLE + spokenAt('title', 'можно', 0.42)
const T_DARK = T_TITLE + long('title') + GAP
const T_MOVES = T_DARK + spokenAt('dark', 'движется', 0.85)
// "Это ты" waits until the ring has settled, so it has gone dark round an empty middle when the point comes up
const T_YOU = T_DARK + long('dark') + GAP + 1.4
const T_STIR = T_YOU + spokenAt('you', 'шевельнётся', 0.72)
const END = T_YOU + long('you') + 1.6
const TURN = 3

meanwhile(() => drive({
  fade: s => 1 - smooth((s - 0.1) / 1),
  // The reel's first light: the title gathers out of the dark field, lit while its particles fly, each leaving
  // at its own moment of the ramp
  shape: s => smooth((s - 0.2) / 1.8),
  // Small circles keep it lit while its name is said; then they all but stop, and the title goes dark by
  // itself, as a still form does, a ghost of it left while the voice goes on to "здесь темно"
  shapeStir: s => s < T_MOVES ? 0.001 + 0.005 * smooth((s - 0.8) / 1) * (1 - smooth((s - T_SIT) / 2.4)) : 0.001 + 0.005 * smooth((s - (T_STIR - 0.15)) / 1.2),
  // "движется": the title's particles fly to the ring round where "you" will stand, lit while they fly, and the
  // camera comes round to the page's place
  shapeMorph: s => smooth((s - (T_MOVES - 0.2)) / 2.4),
  shapeSize: s => TITLE_SIZE + (RING_SIZE - TITLE_SIZE) * smooth((s - (T_MOVES - 0.2)) / 2.4),
  cameraYaw: s => s < T_MOVES ? 0 : 40 * smooth((s - T_MOVES) / TURN) - 10 * smooth((s - T_MOVES - TURN) / (END - T_MOVES - TURN)),
  cameraPitch: s => 20 * smooth((s - T_MOVES) / TURN),
  trailIntensity: s => 0.6 - 0.5 * smooth((s - (T_MOVES + 2.6)) / 1)
}, END))

// ---- the words: the voice's lines are its subtitles; the title is the field's own ----
at(T_TITLE, () => { say('title') })
at(T_DARK, () => { say('dark') })
at(T_YOU, () => {
  say('you')
  // "You" comes up in the ring's middle and is named the first time it shows
  you(END - T_YOU, s => smooth(s / 0.8))
  caption('ты', 2.6, { at: [CX + 0.03, CY - 0.012], anchor: 'left', size: 0.032, font: 'noto', weight: 600, color: GOLD, fade: 0.5, plate: 'auto' })
})

wait(END)
