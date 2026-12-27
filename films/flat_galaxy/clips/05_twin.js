// Почему Галактика плоская, clip 5: the turn. The same cloud twice over, the same places and speeds in the same pull: the
// particles of the upper one collide, those of the lower pass through each other, and only one comes out flat.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/05_twin.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  twin: 'А теперь два одинаковых облака. В верхнем частицы сталкиваются, в нижнем — нет.',
  ball: 'Верхнее стало диском. Нижнее осталось почти шаром.',
  stars: 'Так и в эллиптических галактиках: звёзды почти никогда не сталкиваются, и сплющить их нечему.'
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
// ---- the two clouds, in clips 4 and 5 alike ----
// clouds.py worked them out: at each stage its time and how far its axes have turned (stages.json). The colliding cloud
// stands above the other on the spin's axis, APART of its first radii from the middle between them. They are drawn small
// and seen through a long lens, so neither leans
const TIMES = [0, 0.488, 0.864, 1.168, 1.456, 1.764, 2.076, 2.36, 2.6, 2.832, 3.076, 3.34, 3.616, 3.888, 4.16, 4.432, 4.704, 4.972, 5.236, 5.496, 5.748, 6]
const TURNS = [0, 16.74, 37.29, 72.79, 114.06, 151.09, 186.92, 223.27, 259.02, 294.39, 329.09, 364.2, 400.17, 437.2, 475.72, 514.21, 552.22, 589.39, 625.94, 662.02, 697.08, 732.26]
const APART = 1.65
const RADIUS = 0.045 // of the frame's height, at a zoom of 1
// Camera Pan counts in a hole's radii, so there is one, a speck on the black between the clouds
const HOLE = 0.1
const LAST = TIMES.length - 1
const cloud = k => 'points:films/flat_galaxy/cloud' + k + '.f32#ordered'
const CLOUDS = {
  ...BARE, blackHoleSize: HOLE, fieldEnabled: true, numParticles: 65500, baseSpeed: 0, gravityStrength: 0, minOpacity: 0, depthFade: 0,
  shape: 1, shapeShare: 1, shapeFace: 0, shapeReach: 110, shapeGather: 0.001, shapeBounce: 0, shapeStir: 0, shapeSpread: 0, shapeStagger: 0, shapeShuffle: 0,
  shapeX: 0.5, shapeY: 0.5, shapeSize: RADIUS, shapeA: cloud(0), shapeB: cloud(1),
  colorPalette: [{ r: 214, g: 228, b: 255, enabled: true, percent: 100 }], bloom: 0.4, bloomThreshold: 0.6
}
// The Camera Pan Y that stands a cloud (side 1 the colliding one, -1 the other, 0 the middle between them) at `y` of the frame
const pan = (zoom, pitch, side, y = 0.41) => (side * APART * RADIUS * Math.sin(Math.abs(pitch) * DEG) - (0.5 - y) / zoom) * 1920 / (HOLE * 10.8)
// Plays the clouds by `time`, a function of the clip's second that never falls: the morph runs to the next stage's file
// and back in turn, and the file it has left changes while nothing stands by it
const play = (time, end) => {
  const way = s => { const t = Math.min(TIMES[LAST], Math.max(0, time(s))); let k = 0; while (k < LAST - 1 && t >= TIMES[k + 1]) k++; return k + (t - TIMES[k]) / (TIMES[k + 1] - TIMES[k]) }
  const stage = s => Math.min(LAST - 1, Math.floor(way(s)))
  // The jump to the first places is dark, so no stroke of it is drawn
  meanwhile(() => { set({ lightEnergy: 0 }); wait(0.2); set({ lightEnergy: 0.12 }) })
  meanwhile(() => drive({ shapeMorph: s => { const k = stage(s); const u = way(s) - k; return k % 2 ? 1 - u : u } }, end))
  // Past half a circle the turn starts over from the other side, by a step and not by a glide back
  const angle = s => { const k = stage(s); return TURNS[k] + (way(s) - k) * (TURNS[k + 1] - TURNS[k]) }
  meanwhile(() => {
    let from = 0
    for (let round = 0; from < end - 1 / 120; round++) {
      let to_ = from
      while (to_ < end && angle(to_) < 180 + 360 * round) to_ = Math.round((to_ + 1 / 60) * 60) / 60
      const [start, last] = [from, Math.min(end, to_)]
      const at_ = s => Math.max(-180, Math.min(180, angle(start + s) - 360 * round))
      if (round) set({ shapeTurn: at_(0) })
      if (last > start) drive({ shapeTurn: at_ }, last - start)
      from = last
    }
  })
  let when = 0
  for (let k = 1; k < LAST; k++) {
    while (when < end && way(when) < k) when += 1 / 60
    if (when >= end) break
    const [slot, next] = [k % 2 ? 'shapeA' : 'shapeB', cloud(k + 1)]
    at(when, () => set({ [slot]: next }))
  }
}
// ---- end of the clouds ----
const START = 0.3
const BALL = START + long('twin') + 2.2
const STARS = BALL + long('ball') + 0.4
const END = STARS + long('stars') + 0.6
const GO = START + long('twin') * 0.35
const time = s => 0.08 * s + (4.6 - 0.08 * STARS) * Math.min(1, Math.max(0, (s - GO) / (STARS - GO))) + 0.12 * Math.max(0, s - STARS)
film({ size: 'vertical', fps: 60, seed: 3, platforms: 'all', warmup: 0, settings: { ...CLOUDS, cameraPitch: -78, particleSize: 0.5, particleSizeMin: 0.5, baseBrightness: 0.8 } })
const down = s => smooth((s - STARS + 0.2) / 4.5)
const near = s => 2.1 * (3.1 / 2.1) ** down(s)
shot('one collides, one does not', () => {
  play(time, END)
  const name = (text, y, from, to_, color) => at(from, () => caption(text, to_ - from, { at: [0.5, y], font: 'unbounded', size: 0.036, weight: 700, color, fade: 0.3 }))
  meanwhile(() => drive({ cameraZoom: near, cameraY: s => pan(near(s), 78, 0) + down(s) * (pan(3.1, 78, -1) - pan(3.1, 78, 0)) }, END))
  name('сталкиваются', 0.135, START + long('twin') * 0.5, STARS, GOLD)
  name('не сталкиваются', 0.42, START + long('twin') * 0.8, STARS, SOFT)
  at(START, () => say('twin'))
  at(BALL, () => say('ball'))
  // Down to the ball, which takes the light of old stars
  at(STARS - 0.2, () => {
    meanwhile(() => to({ gradeTint: '#ffdcae' }, 2.6))
    say('stars')
  })
  until(END)
})
