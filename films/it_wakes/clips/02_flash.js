// Если она проснётся, clip 2 of films/it_wakes/it_wakes.json: the light of one flare crosses the Galaxy to us.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/02_flash.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  flash: 'И однажды она вздрогнула всерьёз. Лет двести назад до Земли долетел свет её вспышки.'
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
// The Galaxy to scale: a radius is 1% of the short side and 0.375 kiloparsecs, so the disc is 40 radii (15 kpc)
// and the Sun stands 22 out (8.2 kpc). The flash is a thin shell of light; where it crosses the disc's plane it
// is a ring, here flow C with its radius on a track
const SUN = 22
const SUN_AT = 230 * Math.PI / 180
const START = 0.5
const ARRIVE = START + heard('flash', 'Земли', 0.72)
const END = Math.max(ARRIVE + 1.1, START + long('flash') + 0.45)
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, gridSheet: 0.01, gridDepth: 0,
    blackHoleSize: 1, blackHoleY: 0.42, cameraYaw: 0, cameraPitch: -58, cameraMoveIn: 14, cameraFloat: 0.3,
    starsBrightness: 1.2, starDensity: 0.2, starsTwinkle: 0, flowDimmest: 0.12, flowTraceDoppler: 0,
    flowA: 2, flowACount: 14000, flowAFrom: 21, flowATo: 21, flowASpread: 38, flowALife: 60, flowATrail: 0.6, flowASize: 1.5,
    flowAThick: 0.03, flowAFalloff: 1, flowASwirl: 0.4, flowAColor: '#ffe2b8',
    flowB: 2.4, flowBCount: 11000, flowBFrom: 23, flowBTo: 23, flowBSpread: 34, flowBArms: 4, flowBArmWidth: 0.22, flowBArmPitch: 13,
    flowBLife: 4, flowBTrail: 0.6, flowBSize: 1.7, flowBThick: 0.03, flowBFalloff: 1, flowBSwirl: 0.4, flowBColor: '#cfe0ff',
    flowC: 0, flowCCount: 9000, flowCFrom: 1, flowCTo: 1, flowCSpread: 1, flowCFalloff: 0, flowCSwirl: 0.02, flowCLife: 60,
    flowCTrail: 0.5, flowCSize: 3, flowCThick: 0, flowCColor: XRAY,
    bloom: 4, bloomThreshold: 0.35, filmGrain: 0.04
  }
})
core(5, END, s => 1 + 2.2 * bump(s, START + 0.35, 0.3, 0.7))
const place = (dx, dy) => ({ sheet: [SUN * Math.cos(SUN_AT) + dx, SUN * Math.sin(SUN_AT) + dy] })
const sun = place(0, 0)
meanwhile(() => { to({ cameraPitch: -50, cameraMoveIn: 24 }, END) })

shot('the flash crosses the Galaxy', () => {
  draw({ kind: 'circle', center: sun, radius: 0.55, fill: '#ffffff', color: '#ffffff', width: 0.002, glow: 0.012 }, END)
  caption('мы здесь', END, { at: place(0, -5), font: 'unbounded', size: 0.028, weight: 600, color: INK, plate: 'auto', fade: 0.4 })
  const run = ARRIVE - START - 0.6
  at(START + 0.6, () => {
    set({ flowC: 6 })
    fact('*{#{years:0} 000} лет в пути', END - now(), { values: { years: s => 26 * Math.min(1, s / run) } })
    drive({ flowCFrom: s => 1 + (SUN - 1) * s / run, flowCTo: s => 1 + (SUN - 1) * s / run }, END - now())
  })
  // The ring has reached us
  at(ARRIVE, () => { draw({ kind: 'circle', center: sun, radius: 'r', color: XRAY, width: 0.003, glow: 0.02, opacity: 'o', values: { r: s => 0.6 + 5 * s, o: s => Math.max(0, 1 - s / 0.9) } }, 0.95) })
  wait(START)
  say('flash')
  until(END)
})
