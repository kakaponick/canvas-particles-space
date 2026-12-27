// Почему Галактика плоская, clip 8: back to the first question. The Galaxy turned over and over with no way up; then its
// north pole where people put it, among the real stars of Coma Berenices.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/08_north.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  where: 'Так где же верх? Настоящего верха в космосе нет.',
  pole: 'Северный полюс Галактики люди просто назначили: он в созвездии Волосы Вероники.'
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
const POLE = START + long('where') + 0.6
const END = POLE + long('pole') + 0.9
const over = s => 28 + 14 * Math.sin(s * 0.7)
const roll = s => 200 * smooth(s / (POLE + 1.5)) - 20
film({
  size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 0,
  settings: { ...BARE, galaxy: 1, galaxySize: 14, cameraZoom: 6.2, galaxyContrast: 200, galaxyYoungLight: 1.4, galaxyHydrogenLight: 1.2, galaxyScatter: 0.4, galaxyStarLight: 0.5, galaxyPace: 4 }
})
meanwhile(() => drive({ cameraPitch: s => 90 - over(s), cameraRoll: roll, ...lift(0.1, roll) }, POLE))
shot('no way up', () => {
  at(START, () => say('where'))
  until(POLE - 0.35)
  to({ fade: 1 }, 0.35)
})
// Degrees left and up of the pole, and the magnitude: every star of the HYG catalogue to 5.6 round it, the sky's own way
// round, east to the left
const SKY = [[-0.92, 11.34, 2.9], [-2.75, -16.6, 2.9], [12.19, -18.86, 4.1], [3.43, 14.62, 4.2], [-4.52, 0.84, 4.2], [5.41, 1.28, 4.3], [-4.49, -9.63, 4.3], [7.45, -9.26, 4.7], [-5.11, 13.89, 4.7], [6.54, -1.1, 4.8], [3.84, -4.45, 4.8], [-1.81, -9.8, 4.8], [-3.49, 0.55, 4.8], [-9.47, 9.82, 4.8], [-12.73, 8.32, 4.8], [8.08, -2.93, 4.9], [5.58, 0.28, 4.9], [2.46, -17.39, 4.9], [-0.06, 0.41, 4.9], [-0.44, -5.9, 4.9], [-1.9, 3.68, 4.9], [-4.38, 13.39, 4.9], [-8.83, 10.67, 4.9], [7.39, 6.26, 5], [5.09, 12.25, 5], [5.47, -0.17, 5], [3.92, -8.78, 5], [-9.3, -13.41, 5], [8.82, -12.24, 5.1], [1.17, -10.67, 5.1], [9.45, 17.06, 5.2], [6.11, -0.87, 5.2], [-2.94, 8.79, 5.2], [-6.58, -18.23, 5.2], [5.08, -1.11, 5.3], [-6.47, -13.62, 5.3], [3.75, 6.22, 5.4], [1.17, 18.97, 5.4], [6.98, -0.3, 5.5], [5.04, -2.92, 5.5], [4.66, -2.48, 5.5], [2.89, -6.06, 5.5], [-3.46, -4.48, 5.5], [-11.21, 12.44, 5.5], [10.28, 9.65, 5.6], [9.33, -6.33, 5.6], [-2.67, 18.83, 5.6], [-5.9, -16.15, 5.6], [-5.68, 13.49, 5.6], [-12.48, -16.59, 5.6], [-11.63, -4.16, 5.6], [-12.43, 4.88, 5.6]]
const SCALE = 0.045 // of the frame's width a degree
const spot = ([x, y]) => [0.5 + x * SCALE, 0.37 - y * SCALE * 9 / 16]
const [BETA, GAMMA, ALPHA] = [SKY[4], SKY[5], SKY[6]]
shot('the pole', () => {
  set({ galaxy: 0, starsBrightness: 0, cameraRoll: 0, cameraPitch: 0, cameraLookPitch: 0, cameraLookYaw: 0 })
  meanwhile(() => to({ fade: 0 }, 0.3))
  const seconds = END - now()
  for (const star of SKY) {
    const y = spot(star)[1]
    if (y > 0.64 && y < 0.73) continue // the subtitles' band
    const light = 10 ** (-0.4 * (star[2] - 4.2))
    draw({ kind: 'circle', center: spot(star), radius: 0.0022 + 0.0042 * Math.sqrt(light), color: '#eaf1ff', fill: '#ffffff', fillOpacity: 1, width: 0.0004, glow: Math.min(0.03, 0.016 * light), fade: 0.3 }, seconds)
  }
  say('pole')
  at(POLE + long('pole') * 0.35, () => {
    draw({ kind: 'circle', center: spot([0, 0]), radius: 0.032, color: GOLD, width: 0.0045, glow: 0.012, draw: 0.6, fade: 0.2 }, END - now())
    caption('северный полюс\nГалактики', END - now(), { at: [0.5, 0.305], font: 'unbounded', size: 0.036, weight: 700, color: GOLD, fade: 0.25 })
  })
  at(POLE + long('pole') * 0.72, () => {
    draw({ kind: 'line', points: [spot(ALPHA), spot(BETA), spot(GAMMA)], color: '#8fb4e8', width: 0.003, opacity: 0.85, draw: 0.8, fade: 0.2 }, END - now())
    caption('Волосы Вероники', END - now(), { at: [0.5, 0.56], font: 'noto', size: 0.042, color: SOFT, fade: 0.25 })
  })
  until(END)
})
