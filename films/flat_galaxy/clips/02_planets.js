// Почему Галактика плоская, clip 2: the eight planets on the circles they really go by, each tipped as it is, seen from
// above and then from the side, where all of them lie in one line but Mercury.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/02_planets.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  planets: 'Планеты тоже кружат почти в одной плоскости.'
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
const END = START + long('planets') + 1.3
// Distance in astronomical units, the orbit's tilt to the Earth's, where it crosses it, a place to start from, a colour
const PLANETS = [
  [0.387, 7.0, 48.3, 258, '#b9a89a'], [0.723, 3.39, 76.7, 129, '#f1d9a6'], [1, 0, 0, 93, '#8fc7ff'], [1.524, 1.85, 49.6, 119, '#ff8a63'],
  [5.203, 1.3, 100.5, 133, '#e8c39a'], [9.54, 2.49, 113.7, 20, '#efd9a0'], [19.19, 0.77, 74, 69, '#a8e6ea'], [30.07, 1.77, 131.8, 4, '#7f9dff']
]
// The distances are drawn as their roots, or the four inner circles would be one dot
const wide = au => 0.445 * Math.sqrt(au / 30.07)
const [CX, CY] = [0.5, 0.42]
const over = s => 52 * (1 - smooth((s - 0.5) / (END - 1.6)))
// The two arms of a tipped circle on the frame, right and up, in its radii
const arms = (tilt, node, height) => {
  const [i, n, b] = [tilt * DEG, node * DEG, height * DEG]
  const flat = p => [p[0], p[1] * Math.sin(b) + p[2] * Math.cos(b)]
  return [flat([Math.cos(n), Math.sin(n), 0]), flat([-Math.sin(n) * Math.cos(i), Math.cos(n) * Math.cos(i), Math.sin(i)])]
}
// The ellipse they draw: its long and short half and the turn of the long one, degrees anticlockwise
const ellipse = ([p, q]) => {
  const xx = p[0] ** 2 + q[0] ** 2
  const yy = p[1] ** 2 + q[1] ** 2
  const xy = p[0] * p[1] + q[0] * q[1]
  const turn = Math.atan2(2 * xy, xx - yy) / 2
  const gap = Math.hypot((xx - yy) / 2, xy)
  return { a: Math.sqrt((xx + yy) / 2 + gap), b: Math.sqrt(Math.max(0, (xx + yy) / 2 - gap)), turn: turn / DEG }
}
film({ size: 'vertical', fps: 60, seed: 6, platforms: 'all', warmup: 0, settings: { ...BARE, starsBrightness: 1 } })
shot('one plane', () => {
  for (const [au, tilt, node, , color] of PLANETS) {
    const R = wide(au)
    const seen = s => ellipse(arms(tilt, node, over(s)))
    draw({ kind: 'circle', center: [CX, CY], radius: 'a', radiusY: 'b', turn: 't', color, width: 0.0026, opacity: 0.75, fade: 0, values: { a: s => R * seen(s).a, b: s => Math.max(0.0002, R * seen(s).b), t: s => seen(s).turn } }, END)
  }
  draw({ kind: 'image', src: 'films/pictures/sun.png', center: [CX, CY], width: 0.045, fade: 0 }, END)
  draw({ kind: 'circle', center: [CX, CY], radius: 0.021, color: '#ffcf70', width: 0.001, glow: 0.035, fade: 0 }, END)
  for (const [au, tilt, node, from, color] of PLANETS) {
    const R = wide(au)
    const place = s => { const [p, q] = arms(tilt, node, over(s)); const w = (from - node + 34 * s / au ** 0.75) * DEG; return [R * (p[0] * Math.cos(w) + q[0] * Math.sin(w)), R * (p[1] * Math.cos(w) + q[1] * Math.sin(w))] }
    draw({ kind: 'circle', center: ['x', 'y'], radius: au > 4 ? 0.0095 : 0.0065, color, fill: color, fillOpacity: 1, width: 0.0005, glow: 0.012, fade: 0, values: { x: s => CX + place(s)[0], y: s => CY - place(s)[1] * 9 / 16 } }, END)
  }
  at(START, () => say('planets'))
  at(1.4, () => small('расстояния сжаты, наклоны настоящие', END - 1.5, { at: [0.5, 0.6] }))
  until(END)
})
