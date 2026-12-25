// Если она проснётся, clip 1 of films/it_wakes/it_wakes.json: Sagittarius A* asleep. A thin faint disc, for a
// second as bright as it could be, then its everyday flares as hot spots circling near the last stable orbit.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/01_asleep.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  hook: 'Прямо сейчас в центре нашей Галактики спит чёрная дыра. Четыре миллиона солнечных масс. А если она проснётся?',
  sleep: 'Спящая дыра почти не ест. Газа к ней падает так мало, что она в сотни миллионов раз тусклее, чем могла бы быть.',
  stir: 'Но сон беспокойный. Телескоп Уэбб насчитал у неё по нескольку ярких вспышек в сутки.'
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
// The disc as light sees it (flowTrace), faint: Sgr A* is seen by us some 30 degrees off its face, here from
// nearer its rim, so the far side arches over the shadow. ASLEEP and AWAKE are its light; nature's ratio is
// hundreds of millions, which no screen holds, so the words say it
const ASLEEP = 0.42
const AWAKE = 5
// A flare is a hot spot on a circle 1.7 radii out (4.4 Schwarzschild radii, where GRAVITY followed one): flow B
// born on one arm a twentieth of a turn wide, the arm carried round at the gas's own rate
const SPOT = 1.7
const SWIRL = 0.6
const RATE = 360 * SWIRL / SPOT ** 1.5
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0,
    blackHoleSize: 3, blackHoleY: 0.42, cameraZoom: 3.4, cameraYaw: -14, cameraPitch: -79, cameraFloat: 0.4,
    starsBrightness: 1.6, starDensity: 0.3, starsTwinkle: 0,
    flowTrace: 1, flowTraceHeat: 0, flowA: ASLEEP, flowACount: 14000, flowAFrom: 5, flowATo: 1.2, flowASpread: 4,
    flowASwirl: SWIRL, flowALife: 40, flowATrail: 3, flowASize: 0.6, flowAThick: 0, flowAColor: '#e8a35c',
    flowB: 0, flowBCount: 1200, flowBFrom: SPOT, flowBTo: SPOT, flowBSpread: 0.5, flowBSwirl: SWIRL, flowBLife: 0.35,
    flowBTrail: 0.2, flowBSize: 0.8, flowBThick: 0, flowBArms: 1, flowBArmWidth: 0.06, flowBArmPitch: 90, flowArmTurn: 20, flowBColor: '#fff1dc',
    bloom: 2, bloomThreshold: 0.2, filmGrain: 0.04
  }
})
// A flare: up in a third of a second, down in a second, never before the last one is over
let quiet = 0
const flare = (peak, start) => {
  const from = Math.max(start, quiet)
  quiet = from + 1.4
  at(from, () => { to({ flowB: peak }, 0.35, 'out'); to({ flowB: 0 }, 1, 'in') })
}

const HOOK = long('hook')
const SLEEP = long('sleep')
const STIR = long('stir')
const END = 0.4 + HOOK + 0.35 + SLEEP + 0.9 + STIR + 0.5
meanwhile(() => { to({ cameraYaw: 16, cameraPitch: -66, cameraZoom: 5 }, END) })
// A turn is a glide from -180 to 180 and a step back
meanwhile(() => {
  let angle = 20
  while (now() < END - 0.05) {
    const seconds = Math.min((180 - angle) / RATE, END - now())
    to({ flowArmTurn: angle + seconds * RATE }, seconds, 'linear')
    set({ flowArmTurn: -180 })
    angle = -180
  }
})

shot('asleep', () => {
  // A flare in the first second: the frame moves before a word is said
  flare(2.2, 0.1)
  wait(0.4)
  const start = now()
  at(start + heard('hook', 'Четыре', 0.52), () => { fact('Стрелец А*', 3, {}); small('4 000 000 масс Солнца', 3) })
  say('hook')
  flare(3, start + HOOK - 1.5)
  until(start + HOOK + 0.35)
})
shot('what it could be', () => {
  const start = now()
  const blaze = start + heard('sleep', 'могла', 0.86) - 0.2
  at(blaze, () => { to({ flowA: AWAKE }, 0.35, 'in'); wait(1.3); to({ flowA: ASLEEP }, 1, 'out') })
  at(blaze + 0.1, () => { small('это её предел', 1.9, { at: [0.5, 0.17], color: INK, fade: 0.25 }) })
  say('sleep')
  until(start + SLEEP + 0.9)
})
shot('restless', () => {
  const start = now()
  flare(3.4, start + 0.9)
  flare(4.4, start + heard('stir', 'нескольку', 0.62))
  flare(3.2, start + STIR - 0.7)
  at(start + heard('stir', 'Уэбб', 0.32), () => { small('Уэбб, 2023–2024', 2.6, { at: [0.5, 0.17] }) })
  say('stir')
  until(END)
})
