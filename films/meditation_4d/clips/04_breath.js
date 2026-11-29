// Переход в 4D, clip 4 of films/meditation_4d/meditation_4d.json: but on your true reality, on the breath,
// on what the body feels. The calm ring breathes: the frame swells on the in-breath and the core's veins
// brighten, as a body is felt from inside; one whole breath passes without a word.
// The image kept: the warm core and its ring swelling and settling at the pace of a breath.
// The question: what is the true reality to meditate on?
// The turn: the noise of the rain is gone; what is left moves with the breath alone.
// The climax: the quietest stretch of the reel, a breath with no word, before "Не ленись. Сделай."
// The ending: the picture goes to black for the second state's card.
// Made blind (no browser, at the operator's word): the ring is clip 2's, tested in tracer round 3; the
// breath is films/breath's way, breathe() under the whole clip, here one round of 4 s in and 6 s out.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/04_breath.js
/* global film, to, wait, shot, mark, now, at, breathe, caption, input */
const LINES = {
  truth: 'а на твою истинную реальность: на дыхание, на ощущения в теле.',
  do: 'Не ленись. Сделай.'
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
// A breath between two lines
const GAP = 0.7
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
  seed: 7,
  warmup: 8,
  calm: true,
  settings: {
    ...CORE,
    blackHoleY: 0.42,
    blackHoleSize: 4,
    cameraFloat: 0,
    // Clip 2's calm ring of matter round the core
    numParticles: 12000,
    gravityInertia: 0.92,
    orbitalStrength: 90,
    gravityStrength: 5,
    gravityReach: 8,
    baseSpeed: 0.4,
    trailIntensity: 0.15,
    colorPalette: PALE,
    // Clip 2 ends with the camera a little closer; the breath swings round that
    cameraZoom: 1.15
  }
})

const IN = 4
const OUT = 6
// The breath under the whole clip: the camera comes in a little and the core's veins brighten on the
// in-breath, one repeating track each
const round = breathe({ cameraZoom: [1.12, 1.26], neutronVeinLight: [1.1, 2.6] }, { in: IN, hold: 0.5, out: OUT })

shot('truth', () => {
  wait(0.6)
  const start = now()
  const spoken = say('truth')
  // The breath, then the body: a line each as the voice names it
  const from = start + heard('truth', 'дыхание', 0.5) - 0.3
  const second = start + heard('truth', 'ощущения', 0.72) - 0.3
  at(from, () => { keep('*{дыхание}\nощущения в теле', start + spoken + GAP + 1.5 - now(), { reveal: 'lines', revealOver: Math.max(0.6, 2 * (second - from)) }) })
  until(start + spoken + GAP)
})

// The quietest stretch of the reel: one whole breath with no word, the ring swelling and settling
shot('breath', () => {
  wait(round)
})

shot('do', () => {
  const start = now()
  const spoken = say('do')
  at(start + heard('do', 'сделай', 0.55) - 0.3, () => { keep('*{сделай}', start + spoken + GAP + 0.8 - now()) })
  until(start + spoken + GAP + 0.6)
  to({ fade: 1 }, 0.9)
})
