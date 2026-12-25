// Если она проснётся, clip 6 of films/it_wakes/it_wakes.json: the cone of radiation reaches the Magellanic Stream.
// To scale: a radius is 1% of the short side and 1.67 kiloparsecs, the Galaxy's disc 9 radii (15 kpc), the Stream
// 45 out (75 kpc), the cone 60 degrees wide and leaning 15 from the pole (Bland-Hawthorn et al., 2019).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/06_stream.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  stream: 'Её излучение дотянулось до Магелланова Потока. Это хвост газа далеко за краем Галактики, и следы той засветки видны до сих пор.'
}

// ---- the film's kit: the same text in every clip of films/it_wakes/it_wakes.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: X-rays are the cold blue, whether they fly, echo or fall on the
// Earth; hydrogen they light is its own red; starlight and hot gas are warm
const XRAY = '#9fd8ff'
const INK = '#eef2f7'
// Until a voice has spoken a line it takes what its words would at 135 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 135).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length. A line no voice has spoken
// yet is still drawn as subtitles, its words spread by their letters
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// The one number of a shot, over the picture
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.17], font: 'unbounded', size: 0.044, weight: 600, color: INK, accent: XRAY, fade: 0.35, ...more })
// A quiet word beside what it names, or what a picture is
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.225], font: 'noto', size: 0.037, color: '#c6d1df', fade: 0.35, ...more })
// The Galaxy's middle, old warm stars, as a soft light: discs one in another, each a share of the light, so it has
// no rim. `swell` is its size at each second, 1 the size given in the hole's radii
const core = (radius, seconds, swell = () => 1) => [[1, 0.03], [0.88, 0.05], [0.77, 0.07], [0.67, 0.09], [0.57, 0.12], [0.48, 0.16], [0.4, 0.2], [0.32, 0.28], [0.24, 0.4], [0.16, 0.8]].forEach(([share, light], i) => {
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'r', radiusY: 'ry', color: '#ffe9c8', fill: '#ffe9c8', fillOpacity: 1, width: 0.0002, opacity: light, fade: 0.01, ...(i === 9 ? { glow: 0.03 } : {}),
    values: { r: s => radius * share * swell(s), ry: s => radius * share * 0.8 * swell(s) } }, seconds)
})
const bump = (s, from, rise, fall) => s < from ? 0 : s < from + rise ? (s - from) / rise : Math.exp(-(s - from - rise) / fall)
// ---- end of the kit ----
const HYDROGEN = '#ff4a3a'
const LEAN = 15
const AXIS = -90 + LEAN
const START = 0.3
const REACH = START + heard('stream', 'Потока', 0.32)
const END = START + long('stream') + 0.5
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 4,
  settings: {
    ringEnabled: false, lensingEnabled: false, blackHoleSize: 1, blackHoleY: 0.5, cameraLookPitch: -14, cameraYaw: 0, cameraPitch: -76, cameraFloat: 0.3,
    starsBrightness: 1.2, starDensity: 0.2, starsTwinkle: 0, flowDimmest: 0.05, flowArmTurn: AXIS,
    // The Galaxy is the field: matter in orbit in the hole's equator
    fieldOrbit: 1, fieldOrbitRadius: 5.2, fieldOrbitSpread: 8, fieldOrbitThick: 0.05, numParticles: 9000, baseBrightness: 0.2, particleSize: 1.2, trailIntensity: 0.3,
    particleDoppler: 0, colorPalette: [{ r: 255, g: 232, b: 205, enabled: true, percent: 70 }, { r: 190, g: 212, b: 255, enabled: true, percent: 30 }],
    // The Stream: gas on an arc of a polar circle, and the part of it inside the cone, lit
    flowA: 1.5, flowACount: 9000, flowAFrom: 45, flowATo: 45, flowASpread: 11, flowAFalloff: 0, flowASwirl: 0, flowATilt: 90, flowANode: 90, flowALife: 60,
    flowAArms: 1, flowAArmWidth: 0.36, flowAArmPitch: 14, flowAThick: 0.07, flowABell: 1, flowATrail: 0.5, flowASize: 1.8, flowAColor: '#a9b7c9',
    flowB: 0, flowBCount: 8000, flowBFrom: 45, flowBTo: 45, flowBSpread: 11, flowBFalloff: 0, flowBSwirl: 0, flowBTilt: 90, flowBNode: 90, flowBLife: 60,
    flowBArms: 1, flowBArmWidth: 0.17, flowBArmPitch: 90, flowBThick: 0.07, flowBBell: 1, flowBTrail: 0.5, flowBSize: 2.2, flowBColor: HYDROGEN,
    // The radiation, both ways along the axis
    flowC: 0, flowCCount: 5000, flowCFrom: 2, flowCTo: 90, flowCSpread: 1, flowCTilt: 90, flowCNode: 90, flowCSwirl: 0, flowCLife: 2.4, flowCFall: 1,
    flowCTrail: 0.22, flowCSize: 1.3, flowCThick: 0.4, flowSeed: 3, flowCArms: 2, flowCArmWidth: 0.33, flowCArmPitch: 90, flowCColor: XRAY,
    bloom: 3, bloomThreshold: 0.3, filmGrain: 0.04
  }
})
core(3.4, END, s => 1 + 0.8 * bump(s, START, 0.4, 1.5))
meanwhile(() => { to({ cameraPitch: -80 }, END) })
shot('the cone and the Stream', () => {
  at(START, () => { to({ flowC: 2.4 }, 0.4) })
  at(REACH, () => { to({ flowB: 4.5 }, 1.2); caption('Магелланов\nПоток', END - REACH - 0.2, { at: [0.18, 0.575], font: 'unbounded', size: 0.03, weight: 600, color: INK, fade: 0.4 }) })
  at(START + 0.1, () => { caption('Галактика', END - START - 0.3, { at: [0.17, 0.372], font: 'noto', size: 0.032, color: '#d8dfe8', fade: 0.4 }) })
  // The flare over, the light goes out and the gas still glows
  at(START + heard('stream', 'следы', 0.72), () => { to({ flowC: 0 }, 1.2) })
  wait(START)
  say('stream')
  until(END)
})
