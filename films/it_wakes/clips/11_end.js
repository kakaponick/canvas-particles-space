// Если она проснётся, clip 11 of films/it_wakes/it_wakes.json: asleep again, the frame of clip 1, and one flare as
// the question is asked, so the last frame runs on into the film's first.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/11_end.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  now: 'Но сегодня она спит.',
  ask: 'Как думаете, застанут ли люди её пробуждение?'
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
const ASLEEP = 0.42
const SPOT = 1.7
const SWIRL = 0.6
const RATE = 360 * SWIRL / SPOT ** 1.5
const NOW = long('now')
const ASK = long('ask')
const START = 0.3
const ASK_AT = START + NOW + 0.45
const END = ASK_AT + ASK + 1.2
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0,
    blackHoleSize: 3, blackHoleY: 0.42, cameraZoom: 6, cameraYaw: 20, cameraPitch: -62, cameraFloat: 0.4,
    starsBrightness: 1.6, starDensity: 0.3, starsTwinkle: 0,
    flowTrace: 1, flowTraceHeat: 0, flowA: ASLEEP, flowACount: 14000, flowAFrom: 5, flowATo: 1.2, flowASpread: 4,
    flowASwirl: SWIRL, flowALife: 40, flowATrail: 3, flowASize: 0.6, flowAThick: 0, flowAColor: '#e8a35c',
    flowB: 0, flowBCount: 1200, flowBFrom: SPOT, flowBTo: SPOT, flowBSpread: 0.5, flowBSwirl: SWIRL, flowBLife: 0.35,
    flowBTrail: 0.2, flowBSize: 0.8, flowBThick: 0, flowBArms: 1, flowBArmWidth: 0.06, flowBArmPitch: 90, flowArmTurn: 20, flowBColor: '#fff1dc',
    bloom: 2, bloomThreshold: 0.2, filmGrain: 0.04
  }
})
// Back to the camera of the film's first frame
meanwhile(() => { to({ cameraYaw: -14, cameraPitch: -79, cameraZoom: 3.4 }, END) })
meanwhile(() => {
  let angle = 20
  while (now() < END - 0.05) {
    const seconds = Math.min((180 - angle) / RATE, END - now())
    to({ flowArmTurn: angle + seconds * RATE }, seconds, 'linear')
    set({ flowArmTurn: -180 })
    angle = -180
  }
})
// A flare: up in a third of a second, down in a second, never before the last one is over
let quiet = 0
const flare = (peak, start) => {
  const from = Math.max(start, quiet)
  quiet = from + 1.4
  at(from, () => { to({ flowB: peak }, 0.35, 'out'); to({ flowB: 0 }, 1, 'in') })
}
shot('asleep', () => {
  flare(2, START + 0.3)
  wait(START)
  say('now')
  until(ASK_AT)
})
shot('the question', () => {
  say('ask')
  // It stirs as the last word is said
  flare(5, ASK_AT + ASK - 0.35)
  until(END)
})
