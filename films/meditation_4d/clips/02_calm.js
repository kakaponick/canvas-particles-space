// Переход в 4D, clip 2 of films/meditation_4d/meditation_4d.json: the first state, the meditative one. A calm
// ring of matter circles the warm core; time slows; offers from outside come as stars on long ellipses that
// swing past the core and away, while the ring keeps on as it was.
// The image kept: the ring turning slowly round "you", untouched by what swings past.
// The question: what of what comes from outside belongs to my new reality?
// The turn: the stars come close, and the ring does not change; the answer is to let them pass.
// The climax: "если нет — игнорируй", the stars' traces thinning away round an unmoved ring.
// The ending: the ring alone, the camera a little closer, as the practice is named; a dissolve to the rain.
// Made blind (no browser, at the operator's word), from tracers drawn before the word: the calm ring (round 3,
// a slow flight, short trails, half the particles) and the stars swinging past (round 3, long ellipses).
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/02_calm.js
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input */
const LINES = {
  two: 'Итак, два состояния твоей новой реальности.',
  first: 'Первое. Медитативное состояние.',
  slow: 'Ты не торопишься. Медленно принимаешь решения.',
  offer: 'Любое предложение извне подвергай вопросу: это входит в мою новую реальность?',
  ignore: 'Если нет, игнорируй его.',
  practice: 'Для практики такого состояния начинай медитировать.'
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
// A chapter's card on black: its number in gold over its name
const card = (number, name, seconds) => {
  caption(`*{${number}}`, seconds, { at: [0.5, 0.4], size: 0.07, font: 'unbounded', accent: GOLD, fade: 0.4 })
  caption(name, seconds, { at: [0.5, 0.5], size: 0.06, font: 'unbounded', color: INK, fade: 0.4 })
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
    // A calm ring of matter round the core (tracer round 3): inertia keeps the speed the pull and the swirl
    // give, so near passes close into orbits; a slow flight, short trails and half the particles keep it quiet
    numParticles: 12000,
    gravityInertia: 0.92,
    orbitalStrength: 90,
    gravityStrength: 5,
    gravityReach: 8,
    baseSpeed: 0.4,
    trailIntensity: 0.15,
    colorPalette: PALE,
    // Offers from outside: stars on long ellipses that swing past the core and away (tracer round 3); none
    // yet. Their closest pass, in Schwarzschild radii, is held outside the core's ball (1.4 shadows of 2.6)
    orbitCount: 0,
    orbitSize: 9,
    orbitEccentricity: 0.85,
    orbitEccentricitySpread: 0.1,
    orbitTrail: 6,
    orbitStarSize: 4,
    orbitInclination: 60,
    orbitClosest: 6
  }
})
set({ fade: 1 })

shot('two', () => {
  wait(0.4)
  const start = now()
  const spoken = say('two')
  caption('*{два} состояния\nтвоей новой реальности', spoken + 0.4, { at: [0.5, 0.45], size: 0.055, font: 'unbounded', color: INK, accent: GOLD, fade: 0.4, width: 0.86 })
  until(start + spoken + GAP + 0.3)
})

shot('first', () => {
  const start = now()
  const spoken = say('first')
  card('1', 'МЕДИТАТИВНОЕ\nСОСТОЯНИЕ', spoken + 1.1)
  until(start + spoken + 1.1)
  // The picture comes up once the card is gone: the core and its calm ring
  to({ fade: 0 }, 1.4)
})

shot('slow', () => {
  const start = now()
  const spoken = say('slow')
  const end = start + spoken + GAP
  // The scene's own time slows: the ring turns at a third of its pace
  at(start + heard('slow', 'торопишься', 0.3), () => { to({ speed: 0.35 }, 1.6) })
  at(start + heard('slow', 'медленно', 0.5) - 0.2, () => { keep('*{медленно}', end + 0.2 - now()) })
  until(end)
})

shot('offer', () => {
  const start = now()
  const spoken = say('offer')
  const end = start + spoken + GAP
  // Offers from outside: five stars come in on long ellipses and swing past the core, at the scene's own pace
  set({ orbitCount: 5 })
  meanwhile(() => { to({ speed: 1 }, 1.5) })
  // The question, word by word as it is asked
  at(start + heard('offer', 'это', 0.55) - 0.2, () => {
    keep('это входит в мою\n*{новую реальность}?', end + 0.3 - now(), { reveal: 'words', revealOver: Math.max(0.8, start + spoken - now() - 0.2) })
  })
  until(end + 0.3)
})

shot('ignore', () => {
  const start = now()
  const spoken = say('ignore')
  const end = start + spoken + GAP
  // and they pass by: the core and its ring keep on as they were while the stars' traces thin away
  at(start + heard('ignore', 'игнорируй', 0.45) - 0.2, () => {
    keep('если нет — *{игнорируй}', end + 0.4 - now())
    to({ orbitStarSize: 0.5 }, 2.5)
  })
  until(end + 0.4)
})

shot('practice', () => {
  const start = now()
  const spoken = say('practice')
  // The clip runs on a little past the line: the reel dissolves its last second into the rain
  const end = start + spoken + GAP + 1.4
  // The ring alone; the camera comes a little closer as the practice is named
  meanwhile(() => { to({ cameraZoom: 1.15 }, end - now()) })
  at(start + heard('practice', 'начинай', 0.6) - 0.2, () => { keep('начинай *{медитировать}', end - 0.5 - now()) })
  until(end)
})
