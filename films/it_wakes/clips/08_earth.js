// Если она проснётся, clip 8 of films/it_wakes/it_wakes.json: is it dangerous? The rain of clip 3 at full strength,
// then what the Galaxy's dust leaves of it.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/08_earth.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  danger: 'Опасно ли это для нас? Почти весь её свет застрянет в пыли Галактики. Долетит жёсткий рентген, примерно столько же, сколько идёт от спокойного Солнца.'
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
const START = 0.2
const END = START + long('danger') + 0.4
film({
  size: 'vertical', fps: 60, seed: 9, warmup: 4,
  settings: {
    blackHoleSize: 17, blackHoleY: 0.44, planet: 1, planetSurface: 1.5, planetMass: 0, planetLatitude: -58, planetLongitude: 100,
    planetSunX: -1.1, planetSunY: 0.9, planetNight: 0.05, planetHaze: 0.7, planetSpin: 1,
    cameraYaw: 0, cameraPitch: 80, cameraFloat: 0.2, ringEnabled: false, lensingEnabled: false, gravityStrength: 0,
    baseSpeed: 0.35, numParticles: 36000, spawnRadius: 1300, colorPalette: [{ r: 159, g: 216, b: 255, enabled: true, percent: 100 }],
    baseBrightness: 2, minOpacity: 0, particleSize: 1.6, particleDoppler: 0, flightTintLimit: 0, starsBrightness: 1.2, starsTwinkle: 0, filmGrain: 0.04
  }
})
meanwhile(() => { to({ blackHoleSize: 20 }, END) })
shot('what gets through', () => {
  const dust = START + heard('danger', 'застрянет', 0.3)
  at(dust, () => { to({ baseBrightness: 0.35 }, 1.6) })
  at(START + heard('danger', 'Долетит', 0.52), () => {
    fact('*{≈ спокойное Солнце}', END - now() - 0.1, { plate: 'auto' })
    small('жёсткий рентген у Земли', END - now() - 0.1, { plate: 'auto' })
  })
  wait(START)
  say('danger')
  until(END)
})
