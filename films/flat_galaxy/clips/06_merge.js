// Почему Галактика плоская, clip 6: where many of the balls come from: two discs, the Milky Way and Andromeda, closing.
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
const END = US + long('us') + 0.7
// The scene's own galaxy drawn from two sides as pictures (films/tenfold), their edges softened; Andromeda is half as wide again as the Milky Way
const near = s => 1 - 0.5 * (s / END) ** 1.6
film({ size: 'vertical', fps: 60, seed: 8, platforms: 'all', warmup: 0, settings: { ...BARE, starsBrightness: 1 } })
shot('two discs', () => {
  draw({ kind: 'image', src: 'films/flat_galaxy/andromeda.png', center: ['x', 'y'], width: 0.86, fade: 0.4, values: { x: s => 0.5 + 0.09 * near(s), y: s => 0.36 - 0.115 * near(s) } }, END)
  draw({ kind: 'image', src: 'films/flat_galaxy/milky_way.png', center: ['x', 'y'], width: 0.58, fade: 0.4, values: { x: s => 0.5 - 0.17 * near(s), y: s => 0.36 + 0.135 * near(s) } }, END)
  at(START, () => say('merge'))
  at(US, () => {
    say('us')
    caption('Андромеда', 2.6, { at: ['x', 'y'], font: 'noto', size: 0.036, color: SOFT, fade: 0.3, values: { x: s => 0.62 + 0.09 * near(US + s), y: s => 0.27 - 0.115 * near(US + s) } })
    caption('Млечный Путь', 2.6, { at: ['x', 'y'], font: 'noto', size: 0.036, color: SOFT, fade: 0.3, values: { x: s => 0.8 - 0.17 * near(US + s), y: s => 0.4 + 0.135 * near(US + s) } })
  })
  until(END)
})
