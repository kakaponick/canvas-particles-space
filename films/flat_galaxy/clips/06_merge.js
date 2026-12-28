// Почему Галактика плоская, clip 6: where many of the balls come from: two discs, the Milky Way and Andromeda, till they are one.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/06_merge.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  merge: 'Многие из них, как считают, получились из дисков, которые слились.',
  us: 'Так может стать и с нами, если мы сольёмся с Андромедой.'
}
// ---- the film's kit: the same text in every clip of films/flat_galaxy/flat_galaxy.json ----
// One colour a thing in every clip: words and light cold white, what is measured or named gold
const INK = '#eef2f7'
const SOFT = '#b4c0d0'
const GOLD = '#ffd98a'
const lines = input.lines ?? {}
// A line lasts its words at 150 a minute: it is read, no voice says it
const long = name => lines[name] ?? +Math.max(1.6, LINES[name].split(/\s+/).length * 60 / 150).toFixed(2)
// Marks where a line starts, draws it as subtitles and tells its length
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
const until = second => wait(Math.max(0, second - now()))
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
const DEG = Math.PI / 180
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.15], font: 'unbounded', size: 0.062, weight: 700, color: INK, accent: GOLD, fade: 0.25, ...more })
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.2], font: 'noto', size: 0.034, color: SOFT, fade: 0.25, ...more })
const BARE = { fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, nebula: 0, starsTwinkle: 0, starsBrightness: 0.7, filmGrain: 0.02 }
// Lifts the scene's middle by a share of the frame's height, at any zoom, in a frame rolled by `roll` degrees: the head
// turned down and aside
const lift = (share, roll) => ({ cameraLookPitch: s => -Math.atan(2 * share * Math.cos(roll(s) * DEG)) / DEG, cameraLookYaw: s => -Math.atan(2 * share * Math.sin(roll(s) * DEG)) / DEG })
// ---- end of the kit ----
const START = 0.3
const US = START + long('merge') + 0.35
const END = 12.8
// Both galaxies star by star, from today's measured places, speeds and tilts (Galaxies Meet). The clock runs evenly from first to last, a quarter
// of a thousand million years a second: they pass at 3.86, come back at 5.3 and are one by 5.5
const FROM = 3520
const TILL = 6650
const clock = s => FROM + (TILL - FROM) * s / END
film({ size: 'vertical', fps: 60, seed: 8, platforms: 'all', warmup: 0, settings: { ...BARE, starsBrightness: 1, bloom: 0.35, meet: 1, meetPace: 0, meetClock: FROM, meetSpan: 440, meetStars: 700000, blackHoleY: 0.38, cameraPitch: -14 } })
shot('two discs', () => {
  meanwhile(() => drive({ meetClock: clock, cameraYaw: s => -8 + 34 * s / END, cameraPitch: s => -14 - 30 * smooth(s / END), cameraZoom: s => 1 + 0.95 * smooth((s - 4) / 5) }, END))
  small('через *{#{whole:0},#{tenth:0} млрд лет}', END - 0.5, { at: [0.5, 0.15], size: 0.042, color: INK, accent: GOLD, values: { whole: s => Math.floor(clock(s) / 1000), tenth: s => Math.floor(clock(s) / 100) % 10 } })
  at(START, () => say('merge'))
  at(0.2, () => {
    small('Андромеда', 1.6, { at: [0.7, 0.29] })
    small('Млечный Путь', 1.6, { at: [0.26, 0.52] })
  })
  at(US, () => say('us'))
  until(END)
})
