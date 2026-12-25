// Если она проснётся, clip 5 of films/it_wakes/it_wakes.json: awake. The disc of clip 1 fills with gas and blazes,
// and its radiation leaves in two cones along its axis.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/05_awake.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  awake: 'А три с половиной миллиона лет назад она, похоже, проснулась по-настоящему.'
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
const START = 0.3
const WAKE = START + heard('awake', 'проснулась', 0.75) - 0.25
const END = START + long('awake') + 1.3
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0,
    blackHoleSize: 3, blackHoleY: 0.42, cameraZoom: 3.4, cameraYaw: 10, cameraPitch: -76, cameraFloat: 0.4,
    starsBrightness: 1.6, starDensity: 0.3, starsTwinkle: 0,
    flowTrace: 1, flowTraceHeat: 0, flowA: 0.42, flowACount: 14000, flowAFrom: 5, flowATo: 1.2, flowASpread: 4,
    flowASwirl: 0.6, flowALife: 40, flowATrail: 3, flowASize: 0.6, flowAThick: 0, flowAColor: '#e8a35c',
    // The radiation: an outflow in the plane that holds the axis and faces us, born on two arms opposite each
    // other and a third of the gap wide, 60 degrees each, the opening the ionization cones are given
    flowC: 0, flowCCount: 3400, flowCFrom: 1.4, flowCTo: 60, flowCSpread: 1, flowCTilt: 90, flowCNode: 90, flowCSwirl: 0, flowCLife: 1.6,
    flowCFall: 1, flowCTrail: 0.12, flowCSize: 0.7, flowDimmest: 0.05, flowFadeOut: 0.4, flowCThick: 0.4, flowCArms: 2, flowCArmWidth: 0.33, flowCArmPitch: 90, flowArmTurn: 90, flowCColor: XRAY,
    bloom: 2, bloomThreshold: 0.2, filmGrain: 0.04
  }
})
meanwhile(() => { to({ cameraYaw: -4, cameraPitch: -72 }, END) })
shot('waking', () => {
  at(START + 0.2, () => { fact('3,5 млн лет назад', WAKE - START - 0.1) })
  at(WAKE, () => { to({ flowA: 6 }, 0.7, 'in') })
  at(WAKE + 0.35, () => { to({ flowC: 2.2 }, 0.6) })
  at(WAKE, () => { to({ cameraZoom: 2.2 }, END - now()) })
  wait(START)
  say('awake')
  until(END)
})
