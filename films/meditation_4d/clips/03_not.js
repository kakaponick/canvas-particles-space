// Переход в 4D, clip 3 of films/meditation_4d/meditation_4d.json: not on a banknote, not on the sound of a
// waterfall. What the mind is so often on falls past the core as rain, a noise of streaks running down the frame.
// The image kept: the warm core standing in a downpour of streaks.
// The question: what is meditation on, if not on what fills the senses from outside?
// The turn: the rain is the noise the next clip leaves: the reel dissolves it into the breathing ring.
// The climax and the ending: the line's second half, "а на твою истинную реальность", lands on the next clip.
// Made blind (no browser, at the operator's word), from tracer round 2: in 3D with no pull the flight runs
// along the line the camera looks down (Camera Pitch -80), so the field streams down the frame round the core.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/03_not.js
/* global film, wait, shot, caption, mark, now, at, input */
const LINES = {
  not: 'Не на денежную купюру и не на звуки водопада,'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the ink, a quieter ink, and the warm gold of "you": the core and every word about it
const INK = '#eef2ff'
const SOFT = '#9fb0c4'
const GOLD = '#ffc46b'
// The field's colour in every clip: starlight, white with a little blue
const PALE = [{ r: 232, g: 238, b: 252, enabled: true, percent: 80 }, { r: 190, g: 214, b: 255, enabled: true, percent: 20 }]
// Until the voice has spoken a line it takes what its words would at 125 a minute, the author's calm pace
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 125).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length
const say = name => { mark('say:' + name); return long(name) }
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// The phrase of a line the viewer keeps, low on the frame and clear of a reel's buttons
const keep = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.71], size: 0.05, font: 'noto', weight: 500, color: INK, accent: GOLD, plate: 0.3, fade: 0.5, width: 0.8, ...more })
// "You": a warm core, a neutron star's ball drawn in the hole's stead (its lens and ring are a hole's, so off)
const CORE = {
  lensingEnabled: false,
  ringEnabled: false,
  neutronStar: 1.4,
  neutronSurface: 1.4,
  neutronColor: '#5a2600',
  neutronVeinColor: '#ffc46b',
  neutronCoreColor: '#fff6e0',
  neutronGlow: 1.2,
  neutronGlowLight: 0.8,
  neutronTurn: 0.03
}
// ---- end of the kit ----

film({
  size: 'vertical',
  fps: 30,
  seed: 9,
  warmup: 3,
  calm: true,
  settings: {
    ...CORE,
    blackHoleY: 0.42,
    blackHoleSize: 4,
    // The rain: in 3D the flight runs along the camera's line, which looks down it, and with no pull and no
    // swirl nothing bends it
    threeD: true,
    threeDEase: 0,
    cameraYaw: 0,
    cameraPitch: -80,
    cameraFloat: 0,
    gravityStrength: 0,
    orbitalStrength: 0,
    gravityInertia: 0.5,
    baseSpeed: 1.2,
    trailIntensity: 0.1,
    colorPalette: PALE
  }
})

shot('not', () => {
  wait(0.4)
  const start = now()
  const spoken = say('not')
  // What it is not on, each named as it is said, in the quieter ink: a line a word
  const from = start + heard('not', 'купюру', 0.35) - 0.4
  const second = start + heard('not', 'водопада', 0.9) - 0.4
  at(from, () => { keep('не на купюру\nне на водопад', start + spoken + 1.1 - now(), { color: SOFT, reveal: 'lines', revealOver: Math.max(0.6, 2 * (second - from)) }) })
  // The reel dissolves the last 1.2 s into the breathing ring
  until(start + spoken + 1.6)
})
