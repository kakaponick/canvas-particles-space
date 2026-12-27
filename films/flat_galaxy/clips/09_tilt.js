// Почему Галактика плоская, clip 9: the riddle the film ends on. The Milky Way as the sky the Sun has, its plane level, and
// the planets' circles before it as they really lean to it, 60 degrees, seen a little to the right of the Galaxy's middle.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/09_tilt.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  tilt: 'И последнее. Солнечная система наклонена к диску Галактики на шестьдесят градусов.',
  why: 'Почему, как думаете?'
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
const WHY = START + long('tilt') + 0.6
const END = WHY + long('why') + 1.8
// The sky the Earth has, as in films/it_wakes, turned until the Galaxy's north stands up the frame
const looking = (x, y) => ({ cameraYaw: Math.atan((0.5 - x) / 0.883) / DEG, cameraPitch: Math.atan((0.498 - y) / 0.497) / DEG })
const [CX, CY] = [0.5, 0.42]
film({
  size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 0,
  settings: {
    ...BARE, blackHoleSize: 0.1, galaxy: 0.65, galaxySize: 30000, galaxyAway: 26.7, galaxyTilt: 90, galaxyNode: 180, galaxyTurn: -117, galaxyPace: 0, galaxySeed: 4, galaxyHydrogenLight: 0,
    starsBrightness: 1.4, starDensity: 0.35, starsSize: 1.4, gradeContrast: 1.9, ...looking(0.18, CY)
  }
})
// The planets' north in the Galaxy's longitude and latitude, and the longitude the frame's middle looks at: 20 degrees
// right of the Galaxy's middle, so the circles open
const [L, B] = [96.38, 29.81]
const LOOK = -20
const north = [-Math.cos(B * DEG) * Math.sin((L - LOOK) * DEG), Math.sin(B * DEG), Math.cos(B * DEG) * Math.cos((L - LOOK) * DEG)]
const open = Math.abs(north[2])
const lean = Math.atan2(-north[0], north[1]) / DEG // of the circles' long axis from the Galaxy's plane, anticlockwise
const PLANETS = [[0.387, 258, '#b9a89a'], [0.723, 129, '#f1d9a6'], [1, 93, '#8fc7ff'], [1.524, 119, '#ff8a63'], [5.203, 133, '#e8c39a'], [9.54, 20, '#efd9a0'], [19.19, 69, '#a8e6ea'], [30.07, 4, '#7f9dff']]
const wide = au => 0.4 * Math.sqrt(au / 30.07)
shot('sixty degrees', () => {
  for (const [au, , color] of PLANETS) draw({ kind: 'circle', center: [CX, CY], radius: wide(au), radiusY: wide(au) * open, turn: lean, color, width: 0.003, opacity: 0.9, draw: 1, fade: 0.2 }, END)
  draw({ kind: 'circle', center: [CX, CY], radius: 0.013, color: '#ffe3a6', fill: '#ffe3a6', fillOpacity: 1, width: 0.0005, glow: 0.035, fade: 0.2 }, END)
  for (const [au, from, color] of PLANETS) {
    const place = s => { const w = (from + 26 * s / au ** 0.75) * DEG; const [x, y] = [wide(au) * Math.cos(w), wide(au) * open * Math.sin(w)]; const [c, d] = [Math.cos(lean * DEG), Math.sin(lean * DEG)]; return [x * c - y * d, x * d + y * c] }
    draw({ kind: 'circle', center: ['x', 'y'], radius: au > 4 ? 0.0095 : 0.0065, color, fill: color, fillOpacity: 1, width: 0.0005, glow: 0.012, fade: 0.2, values: { x: s => CX + place(s)[0], y: s => CY - place(s)[1] * 9 / 16 } }, END)
  }
  at(START, () => say('tilt'))
  at(START + long('tilt') * 0.45, () => {
    const seconds = END - now()
    draw({ kind: 'line', points: [[CX, CY], [CX + 0.36, CY]], color: GOLD, width: 0.0035, dash: true, fade: 0.25 }, seconds)
    draw({ kind: 'circle', center: [CX, CY], radius: 0.27, arc: [0, lean], arrow: 'end', color: GOLD, width: 0.005, glow: 0.01, draw: 0.9, fade: 0.2 }, seconds)
    at(now() + 0.7, () => caption('60°', END - now(), { at: [CX + 0.35, CY - 0.09], font: 'unbounded', size: 0.07, weight: 700, color: GOLD, fade: 0.25 }))
  })
  at(WHY, () => say('why'))
  until(END)
})
