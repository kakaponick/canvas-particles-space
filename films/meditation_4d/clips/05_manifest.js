// Переход в 4D, clip 5 of films/meditation_4d/meditation_4d.json: the second state, postulation. The warm
// core alone; on "так уже есть" the sheet of space comes up under it, already bent into a bowl round it; matter
// laid on the sheet starts down the bowl toward it; the camera rises until the rings and spokes stand round the
// core like a mandala; on "да будет так" the scene's time stops.
// The image kept: the core at the bottom of the bowl its own state has made, matter rolling to it, then still.
// The question: does what you wish for have to be made, or is it already there?
// The turn: the sheet is not built in front of the viewer: it comes up whole, as if it had always been there.
// The climax: "Да будет так": a still frame, the rings and the matter fixed round the core.
// The ending: the still frame goes to black.
// Made blind (no browser, at the operator's word), from tracer round 4: the core on the sheet at tilt 66 with
// depth 8 (its well a bowl, since the star's surface closes it), a flow laid on the sheet running down it,
// the camera rising to tilt 30; here the flow is thinned from 9000 to 2500 with longer trails, so its strokes
// show which way they go rather than lie as a carpet.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/05_manifest.js
/* global film, set, to, wait, shot, caption, mark, now, at, slow, meanwhile, input */
const LINES = {
  second: 'Второе. Постулирование.',
  wish: 'Манифестация твоих желаний.',
  already: 'Всё то, о чём ты мечтаешь, всё то, чего ты хочешь, так уже есть.',
  willbe: 'Так это и будет.',
  fix: 'Манифестация — это закрепление твоего состояния знанием.',
  amen: 'Да будет так.'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the ink, a quieter ink, and the warm gold of "you": the core and every word about it
const INK = '#eef2ff'
const SOFT = '#9fb0c4'
const GOLD = '#ffc46b'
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
  seed: 11,
  warmup: 0,
  calm: true,
  settings: {
    ...CORE,
    // Low in the frame while the sheet is seen from the side: the bowl rises above the core, as a textbook
    // draws a well with its body at the bottom
    blackHoleY: 0.56,
    blackHoleSize: 4,
    cameraFloat: 0,
    fieldEnabled: false,
    // The sheet, dark until "уже есть": rings at the well's contour lines with spokes across them, ending
    // before its near side runs under the core; the core's surface closes the well in a bowl (Star Surface)
    gridSheet: 0,
    gridTilt: 66,
    gridDepth: 8,
    gridRings: 40,
    gridSpokes: 24,
    gridCell: 4,
    gridSpan: 0.6,
    gridFade: 0.3,
    gridColor: '#8fb8ff',
    gridClearing: 1.4,
    gridClearingEdge: 1.6,
    // A star's well, not a hole's: no throat to glow, no light slowed
    gridThroatGlow: 0,
    gravityRedshift: 0,
    gridLight: 1.5,
    // Matter laid on the sheet (its gate: Particles on Sheet, and the lens off), running down the bowl to the
    // core and winding as it goes; dark until "так это и будет"
    gridRide: 1,
    flowA: 0,
    flowACount: 2500,
    flowAFrom: 8,
    flowATo: 1.5,
    flowASpread: 5,
    flowASwirl: 0.6,
    flowALife: 8,
    flowATrail: 1,
    flowASize: 1.4,
    flowAColor: '#ffe2b0'
  }
})
set({ fade: 1 })

shot('second', () => {
  wait(0.4)
  const start = now()
  const spoken = say('second')
  card('2', 'ПОСТУЛИРОВАНИЕ', spoken + 1.1)
  until(start + spoken + 1.1)
  // The picture comes up once the card is gone: the core alone in the dark
  to({ fade: 0 }, 1.2)
})

shot('wish', () => {
  const start = now()
  const spoken = say('wish')
  const end = start + spoken + GAP
  at(start + 0.2, () => { keep('манифестация *{желаний}', end + 0.7 - now()) })
  until(end + 0.7)
})

shot('already', () => {
  const start = now()
  const spoken = say('already')
  const end = start + spoken + GAP
  // On "уже есть" the sheet comes up whole, already bent into a bowl round the core: nothing is built, it is
  // shown
  const there = start + heard('already', 'уже', 0.85) - 0.3
  at(there, () => {
    to({ gridSheet: 0.75 }, 2.6)
  })
  at(there, () => { keep('так *{уже есть}', end + 0.3 - now()) })
  until(end + 0.3)
})

shot('willbe', () => {
  const start = now()
  const spoken = say('willbe')
  const end = start + spoken + GAP + 0.6
  // and so it will be: matter on the sheet starts down the bowl toward the core
  meanwhile(() => { to({ flowA: 1.8 }, 2.6) })
  at(start + heard('willbe', 'будет', 0.7) - 0.4, () => { keep('так это и *{будет}', end - now()) })
  until(end)
})

shot('fix', () => {
  const start = now()
  const spoken = say('fix')
  const end = start + spoken + GAP + 0.4
  // Fixed by knowing: the camera rises over the sheet until its rings and spokes stand round the core, the
  // core coming up to the middle as the bowl turns to face the camera
  meanwhile(() => { to({ gridTilt: 14, blackHoleY: 0.45, gridSheet: 0.9 }, end - now() + 0.6, 'ease') })
  at(start + heard('fix', 'закрепление', 0.3) - 0.3, () => { keep('закрепление состояния\n*{знанием}', end + 0.4 - now()) })
  until(end + 0.4)
})

shot('amen', () => {
  const start = now()
  const spoken = say('amen')
  const end = start + spoken + 2.2
  // So be it: the scene's time stops, the rings and the matter held round the core
  keep('да будет *{так}', end + 0.6 - now())
  slow(0, () => { until(end) })
  to({ fade: 1 }, 1)
})
