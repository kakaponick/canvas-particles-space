// Если она проснётся, clip 10 of films/it_wakes/it_wakes.json: the Large Magellanic Cloud falls into the Galaxy, its
// gas runs to the centre and the hole wakes. The Cloud rides the scene's second hole (Cautun et al., 2019).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/10_cloud.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  cloud: 'Разбудить её может Большое Магелланово Облако. Через два с лишним миллиарда лет оно врежется в нашу Галактику,',
  gas: 'погонит газ к центру, и дыра, по расчётам, снова начнёт есть.'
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
const CLOUD = long('cloud')
const GAS = long('gas')
const START = 0.25
const HIT = START + heard('cloud', 'врежется', 0.78) + 0.2
const GAS_AT = START + CLOUD + 0.15
const WAKE = GAS_AT + heard('gas', 'снова', 0.72)
const END = GAS_AT + GAS + 1.1
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 1, blackHoleY: 0.42, cameraYaw: 0, cameraPitch: -62, cameraMoveIn: 4, cameraFloat: 0.3,
    starsBrightness: 1.2, starDensity: 0.2, starsTwinkle: 0, flowDimmest: 0.12, flowTraceDoppler: 0,
    companionSize: 0.3, companionDistance: 60, companionPhase: 155, companionTilt: 35, companionNode: 0, flowArmTurn: 160,
    flowA: 1.8, flowACount: 12000, flowAFrom: 18, flowATo: 18, flowASpread: 32, flowALife: 60, flowATrail: 0.6, flowASize: 1.5, flowAThick: 0.03, flowAFalloff: 1, flowASwirl: 0.35, flowAColor: '#ffe2b8',
    flowC: 2.4, flowCCount: 10000, flowCFrom: 20, flowCTo: 20, flowCSpread: 30, flowCArms: 4, flowCArmWidth: 0.22, flowCArmPitch: 13, flowCLife: 4, flowCTrail: 0.6, flowCSize: 1.7, flowCThick: 0.03, flowCFalloff: 1, flowCSwirl: 0.35, flowCColor: '#cfe0ff',
    flowB: 3, flowBCount: 2600, flowBPair: 1, flowBFrom: 11, flowBTo: 11, flowBSpread: 20, flowBSwirl: 0.6, flowBFalloff: 1, flowBLife: 20, flowBTrail: 0.4, flowBSize: 1.7, flowBThick: 0.25, flowBColor: '#8fc0ff',
    bloom: 4, bloomThreshold: 0.35, filmGrain: 0.04
  }
})
core(4.6, END, s => 1 + 0.4 * Math.min(1, Math.max(0, (s - HIT) / (WAKE - HIT))) + (s < WAKE ? 0 : 2.4 * Math.min(1, (s - WAKE) / 0.4)))
meanwhile(() => { to({ cameraPitch: -52, cameraMoveIn: 20 }, END) })
shot('the Cloud comes', () => {
  meanwhile(() => { to({ companionDistance: 18 }, HIT, 'in') })
  at(START + heard('cloud', 'Большое', 0.2), () => { caption('Магелланово Облако', HIT * 0.68 - now(), { plate: 'auto', at: 'companion', angle: 90, font: 'noto', size: 0.032, color: '#cfe0ff', fade: 0.4 }) })
  at(START + heard('cloud', 'Через', 0.42), () => { fact('через *{2,4 млрд лет}', WAKE - now()) })
  wait(START)
  say('cloud')
  until(GAS_AT)
})
shot('it wakes', () => {
  // Torn apart, the Cloud's gas is told to fall: flow B goes over from its circle round the second hole to a
  // winding fall into the first
  at(HIT, () => { to({ flowB: 0 }, 0.35) })
  at(HIT + 0.35, () => {
    set({ flowBPair: -1, flowBCount: 5000, flowBFrom: 24, flowBTo: 0.8, flowBSpread: 12, flowBArms: 1, flowBArmWidth: 0.3, flowBArmPitch: 90, flowBSwirl: 1, flowBFalloff: 1, flowBLife: 3, flowBTrail: 0.35, flowBThick: 0.05, companionSize: 0 })
    to({ flowB: 3 }, 0.5)
    // By the time the hole wakes the gas has run all the way round it
    to({ flowBArmWidth: 1 }, Math.max(0.3, WAKE - now()))
  })
  at(WAKE + 0.2, () => {
    set({ flowC: 0, flowCCount: 3600, flowCFrom: 3, flowCTo: 100, flowCSpread: 1, flowCTilt: 90, flowCNode: 90, flowCSwirl: 0, flowCLife: 1.6, flowCFall: 1, flowCFalloff: 0,
      flowCTrail: 0.16, flowCSize: 1.4, flowCThick: 0.4, flowCArms: 2, flowCArmWidth: 0.33, flowCArmPitch: 90, flowArmTurn: 90, flowCColor: XRAY })
    to({ flowC: 2.4 }, 0.5)
  })
  say('gas')
  until(END)
})
