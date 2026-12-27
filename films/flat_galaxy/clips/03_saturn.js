// Почему Галактика плоская, clip 3: Saturn, a ball the scene lights, and its rings, three flows on Kepler's circles at the
// true radii of the rings C, B and A, seen from above and then from the very edge, where they are a line.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/03_saturn.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  rings: 'Кольца Сатурна — двести семьдесят тысяч километров в ширину, а в толщину метров десять.',
  paper: 'Как лист бумаги шириной почти три километра.'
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
const PAPER = START + long('rings') + 0.35
const END = PAPER + long('paper') + 0.6
// Lengths in Saturn's radii (60 268 km) times BALL: C from 1.24 to 1.53, B to 1.95, A from 2.03 to 2.27
const BALL = 2.2
const UNIT = 0.04 // of the frame's width, at a zoom of 1
const ZOOM = 2.2
const [CX, CY] = [0.5, 0.5]
const step = (x, by) => +(Math.round(x / by) * by).toFixed(2)
const ring = (name, from, to, light, count, color) => ({
  ['flow' + name]: light, ['flow' + name + 'Count']: count, ['flow' + name + 'From']: step(BALL * (from + to) / 2, 0.1), ['flow' + name + 'To']: step(BALL * (from + to) / 2, 0.1), ['flow' + name + 'Spread']: step(BALL * (to - from), 0.1),
  ['flow' + name + 'Thick']: 0, ['flow' + name + 'Trail']: 0.5, ['flow' + name + 'Size']: 0.5, ['flow' + name + 'Swirl']: 0.5, ['flow' + name + 'Life']: 60, ['flow' + name + 'Color']: color
})
film({
  size: 'vertical', fps: 60, seed: 5, platforms: 'all', warmup: 0,
  settings: {
    ...BARE, gridLatticeUnit: UNIT, cameraZoom: ZOOM, systemFill: 0.03, systemDetail: 0,
    starSystem: [
      { name: 'Saturn', mass: 1, radius: BALL, color: '#e6d3a3' },
      { name: 'Sun', mass: 0, radius: 0.5, closest: 60, heat: 5800, light: 60, tilt: 25, phase: 60 }
    ],
    ...ring('A', 1.53, 1.95, 4.5, 24000, '#f3e6c8'), ...ring('B', 2.03, 2.27, 3.2, 14000, '#d8cbb0'), ...ring('C', 1.24, 1.53, 1, 6000, '#9c9180')
  }
})
shot('a sheet ten metres thick', () => {
  const over = s => 24 * (1 - smooth((s - 0.4) / (START + long('rings') * 0.75)))
  meanwhile(() => drive({ cameraPitch: s => over(s) - 90 }, END))
  // Its bands, circles of latitude on the near side: degrees north, width, colour, strength
  const R = BALL * UNIT * ZOOM
  for (const [north, width, color, opacity] of [[-57, 0.012, '#8f7a56', 0.24], [-47, 0.012, '#fff2d2', 0.22], [-36, 0.018, '#a07c48', 0.26], [-20, 0.02, '#b98f55', 0.24], [0, 0.034, '#fff4d8', 0.3], [14, 0.012, '#b98f55', 0.26], [26, 0.022, '#a07c48', 0.26], [40, 0.012, '#fff2d2', 0.22], [54, 0.016, '#8f7a56', 0.24]]) {
    const across = 0.97 * R * Math.cos(north * DEG) - width / 2
    draw({ kind: 'circle', center: [CX, 'y'], radius: across, radiusY: 'h', arc: [181, 359], color, width, opacity, fade: 0, values: { y: s => CY - R * Math.sin(north * DEG) * Math.cos(over(s) * DEG) * 9 / 16, h: s => Math.max(0.0003, across * Math.sin(over(s) * DEG)) } }, END)
  }
  at(START, () => say('rings'))
  at(START + long('rings') * 0.25, () => fact('270 000 км', END - now()))
  at(START + long('rings') * 0.72, () => fact('≈ 10 м', END - now(), { at: [0.5, 0.2], color: GOLD }))
  at(PAPER, () => say('paper'))
  until(END)
})
