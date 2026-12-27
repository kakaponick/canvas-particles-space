// Почему Галактика плоская, clip 1 of films/flat_galaxy/flat_galaxy.json, after a short of HYPOTHESIS 0.
//
// The film's idea. The image the viewer keeps: two clouds alike, one above the other, and out of one comes a disc while
// the other stays a ball. The question: why is the Galaxy flat? The turn: the same cloud whose particles do not collide.
// The climax: both in one frame, the same second of the same time. The ending: there is no up in space, and our own
// system leans to the Galaxy by 60 degrees; nobody told the viewer why.
//
// This clip: the Milky Way turned over with its axis asked for up and down, then edge on, a ruler along it.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/01_flat.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  up: 'Где у Галактики верх, а где низ?',
  first: 'Начнём с другого: почему она вообще плоская?',
  wide: 'Сто тысяч световых лет в ширину, а в толщину — около тысячи. Пропорции компакт-диска.'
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
const FIRST = START + long('up') + 0.35
const WIDE = FIRST + long('first') + 0.35
const END = WIDE + long('wide') + 0.7
const FLAT = WIDE + 0.2
// The camera over the disc, degrees off its plane, and the frame's own turn: there is no up to hold on to
const over = s => 40 - 39.3 * smooth((s - FIRST + 0.3) / (FLAT - FIRST + 0.1))
const roll = s => -52 * Math.sin(Math.PI * Math.min(1, s / (FIRST + 0.2))) * smooth(s / 0.8)
film({
  size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 0,
  settings: { ...BARE, galaxy: 1, galaxySize: 15, cameraZoom: 6.2, galaxyContrast: 200, galaxyYoungLight: 1.4, galaxyHydrogenLight: 1.2, galaxyScatter: 0.4, galaxyStarLight: 0.5, galaxyPace: 4 }
})
meanwhile(() => drive({ cameraPitch: s => 90 - over(s), cameraRoll: roll, ...lift(0.07, roll) }, END))
shot('up or down', () => {
  // The spin's axis as the camera sees it: long when the disc is seen from its rim
  const Y = 0.43
  const end = (far, k) => ({ x: s => 0.5 - k * far * Math.cos(over(s) * DEG) * Math.sin(roll(s) * DEG), y: s => Y - k * far * Math.cos(over(s) * DEG) * Math.cos(roll(s) * DEG) * 9 / 16 })
  const A = end(0.37, 1)
  const B = end(0.37, -1)
  const C = end(0.08, 1)
  const D = end(0.08, -1)
  draw({ kind: 'line', points: [['cx', 'cy'], ['ax', 'ay']], arrow: 'end', color: GOLD, width: 0.004, glow: 0.008, fade: 0.3, values: { ax: A.x, ay: A.y, cx: C.x, cy: C.y } }, FIRST)
  draw({ kind: 'line', points: [['cx', 'cy'], ['ax', 'ay']], arrow: 'end', color: GOLD, width: 0.004, glow: 0.008, fade: 0.3, values: { ax: B.x, ay: B.y, cx: D.x, cy: D.y } }, FIRST)
  const P = end(0.44, 1)
  const Q = end(0.44, -1)
  caption('верх?', FIRST - 0.1, { at: ['x', 'y'], values: P, font: 'unbounded', size: 0.045, weight: 700, color: GOLD, fade: 0.25, plate: 'auto' })
  caption('низ?', FIRST - 0.1, { at: ['x', 'y'], values: Q, font: 'unbounded', size: 0.045, weight: 700, color: GOLD, fade: 0.25, plate: 'auto' })
  at(START, () => say('up'))
  until(FIRST)
})
shot('edge on', () => {
  at(FIRST, () => say('first'))
  at(WIDE, () => {
    say('wide')
    draw({ kind: 'line', points: [[0.035, 0.525], [0.965, 0.525]], arrow: 'both', color: GOLD, width: 0.0035, glow: 0.006, draw: 0.8, fade: 0.2 }, END - WIDE)
    caption('100 000 световых лет', END - WIDE, { at: [0.5, 0.553], font: 'unbounded', size: 0.04, weight: 700, color: GOLD, fade: 0.25 })
  })
  at(WIDE + long('wide') * 0.42, () => {
    const seconds = END - now()
    draw({ kind: 'line', points: [[0.78, 0.375], [0.78, 0.424]], arrow: 'end', color: GOLD, width: 0.0035, glow: 0.006, fade: 0.2 }, seconds)
    draw({ kind: 'line', points: [[0.78, 0.485], [0.78, 0.436]], arrow: 'end', color: GOLD, width: 0.0035, glow: 0.006, fade: 0.2 }, seconds)
    caption('≈ 1000', seconds, { at: [0.78, 0.355], font: 'unbounded', size: 0.04, weight: 700, color: GOLD, fade: 0.25 })
  })
  at(WIDE + long('wide') * 0.72, () => fact('100 : 1', END - now()))
  until(END)
})
