// Каждые три секунды вдесятеро, the one clip of films/tenfold/tenfold.json: a single pull back from the Earth to the edge
// of a galaxy survey, ten times wider every three seconds, after the beats of a short of 3Blue1Brown.
//
// The film's idea. The image the viewer keeps: the ring of light that left the Earth with us, overtaken past the Moon and
//   shrinking to nothing behind. The question: how far is it, really? The turn: the zoom we enjoyed is a cheat, billions of
//   times faster than light, and that ring has not reached the Sun yet. The climax: every particle of the field takes the
//   measured place of a real galaxy, the camera goes round what a telescope mapped, then one thin slice of that map shows
//   its filaments, walls and voids. The ending: we are the point both wedges meet in, and all of it was learnt from here.
//
// Everything stands in one space, the Galaxy's axes with the Sun in the middle, seen by the scene's one camera: the
// planets' plane as it leans to the Milky Way, the planets where they are on 25.12.2026, 65 536 real stars, Andromeda where
// and as it lies, then 65 536 real galaxies, and last the slice, laid flat on the frame (places.py). The field is those
// stars and galaxies: a shape of places in space ("points:"), measured in metres, so the frame's size alone zooms it, and
// their light falls as the inverse square of their distance.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/tenfold/clips/01_out.js out.jpg - --input <a file holding the reel's own `input`>
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak, powers */
const LINES = {
  ten: 'Каждые три секунды мир в кадре становится в десять раз больше.',
  ring: 'За Луной мы обгоняем свет. Вот он: это кольцо вылетело с Земли вместе с нами.',
  sun: 'Вот Солнце и все его планеты.',
  void: 'А дальше пусто.',
  more: 'Ещё в десять раз.',
  again: 'И ещё.',
  still: 'И ещё.',
  first: 'Вот первая звезда.',
  cheat: 'Красиво, но это обман. Камера летит в миллиарды раз быстрее света, и поэтому галактики кажутся соседними.',
  far: 'А до Андромеды свету лететь два с половиной миллиона лет.',
  slow: 'Наше кольцо ещё не добралось даже до Солнца.',
  what: 'Чем закончить такой полёт? Вселенную никто не видел со стороны.',
  map: 'Поэтому здесь не рисунок, а карта. Каждая точка — настоящая галактика, и расстояние до неё измерили по её свету.',
  empty: 'Пусто там, куда телескоп не смотрел.',
  walls: 'Долететь до них мы не можем. Но знаем, где они стоят: видим нити, стены и пустоты между ними.',
  here: 'И всё это мы узнали отсюда.'
}

// ---- the film's kit ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
const INK = '#eef2f7'
const SOFT = '#a9b8cc'
const LIGHT = '#ffd98a' // light itself: the ring and what is said of its speed
const HOME = '#8fc7ff' // the Earth, and us
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 165).toFixed(1)
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
const DEG = Math.PI / 180

// ---- the journey ----
const L0 = 6.7
const LAST = 25.68
// Three seconds a power of ten (V a second), but for one stop: past Andromeda the camera brakes from BRAKES to PASSES, goes
// on slowly for LINGERS while the galaxy it has just flown by draws away from it, and in GATHERS is at its pace again; then
// it goes on to the second it slows for the survey
const V = 1 / 3
const PACE = 0.0121
const BRAKE = 3
const LINGERS = 3.4
const GATHERS = 3.5
const PASS = 22.436 // the frame's size as the camera stands 0.5e21 m past Andromeda, 2.5 million light years from the Sun
const BRAKES = (PASS - BRAKE * (V + PACE) / 2 - L0) / V
const PASSES = BRAKES + BRAKE
const LEAVES = PASSES + LINGERS
const SLOWS = 60.5
const LANDS = 66.5
const eased = u => u ** 3 - u ** 4 / 2 // what smooth() sums to
const journey = t => {
  if (t < BRAKES) return L0 + t * V
  const u = Math.min(1, (t - BRAKES) / BRAKE)
  const v = Math.min(1, Math.max(0, (t - LEAVES) / GATHERS))
  return L0 + BRAKES * V + BRAKE * (V * u + (PACE - V) * eased(u)) + PACE * Math.min(LINGERS, Math.max(0, t - PASSES)) +
    GATHERS * (PACE * v + (V - PACE) * eased(v)) + V * Math.max(0, t - LEAVES - GATHERS)
}
// The seconds the lines start at: each waits for what it names, and for the line before it to end
const after = (name, start, gap = 0.3) => start + long(name) + gap
const T = {}
T.ten = 0.5
T.ring = Math.max(6.3, after('ten', T.ten))
T.sun = Math.max(14.1, after('ring', T.ring))
T.void = Math.max(19.4, after('sun', T.sun, 0.6))
// Each on the second the ruler's cell becomes the next power of ten (0.4 of the short side)
const steps = n => 3 * (n - Math.log10(0.4) - L0)
T.more = Math.max(steps(14), after('void', T.void))
T.again = Math.max(steps(15), after('more', T.more))
T.still = Math.max(steps(16), after('again', T.again))
T.first = Math.max(31.1, after('still', T.still))
T.cheat = Math.max(35.4, after('first', T.first))
T.far = Math.max(PASSES - 0.4, after('cheat', T.cheat))
T.slow = Math.max(LEAVES + 1.6, after('far', T.far, 0.4))
T.what = Math.max(60.2, after('slow', T.slow, 0.9))
T.map = after('what', T.what, 0.5)
T.empty = after('map', T.map, 0.8)
T.walls = after('empty', T.empty, 0.9)
T.here = after('walls', T.walls, 1.2)
const END = T.here + long('here') + 2.6
// The dark moment in which the whole survey gives way to its slice
const CUT = T.walls - 0.3

const field = {
  shapeFace: 0, shapeReach: 110, shapeGather: 0.001, shapeBounce: 0, shapeStir: 0, shapeSpread: 0,
  numParticles: 66000, baseSpeed: 0, gravityStrength: 0, minOpacity: 0, fieldEnabled: false
}
film({
  size: 'vertical', fps: 60, seed: 10, warmup: 0,
  settings: {
    ...field, blackHoleSize: 0, ringEnabled: false, lensingEnabled: false, cameraFloat: 0, cameraBank: 0, nebula: 0, starsBrightness: 0,
    shapeA: 'points:films/tenfold/stars.f32', shapeMetres: 19, shape: 0, baseBrightness: 0
  }
})
const scale = powers({
  keys: [[0, L0, 'linear'], [BRAKES, journey(BRAKES), 'linear'],
    ...Array.from({ length: 240 }, (_, k) => BRAKES + (LEAVES + GATHERS - BRAKES) * (k + 1) / 240).map(t => [+t.toFixed(3), +journey(+t.toFixed(3)).toFixed(6), 'linear']),
    [SLOWS, journey(SLOWS), 'linear'], [LANDS, LAST], [CUT - 0.05, LAST], [CUT, 25.42, 'linear'], [T.here - 1.1, 25.28, 'linear'], [END - 0.6, 25.45], [END, 25.45]],
  bodies: [], ruler: { from: 0, to: PASSES - 0.7, unit: 'м' }
})
const L = scale.L
const across = t => Math.pow(10, L(t))
// The camera stands half the frame's long side from its middle
const away = t => across(t) * 16 / 18

// ---- the camera ----
// [second, orbit angle, elevation]: the planets' plane, then the Galaxy's, level and seen from their north, 25 degrees
// above them (the turn between the two falls in the void, where nothing shows it); then the Galaxy's plane from the side,
// so the survey's wedges stand up and down the frame, and turn round its axis (SPIN). Between the two the camera goes round
// the Galaxy, through its plane, until Andromeda lies on its way out, and past it leans aside, to see its disc from above
const TURNS = [[0, -38, -117], [20.3, -38, -117], [28.4, 0, -62], [37.8, 0, -62], [45.8, -116.9, -36.93], [PASSES, -116.9, -36.93], [LEAVES, -116.9, -38.2], [LEAVES + 2, -116.9, -38.2], [LANDS, 0, -83], [CUT, 0, -97]]
const SPIN = [[SLOWS - 2, 0], [SLOWS + 6, 26], [CUT, 88]]
// The slice, at first aslant, then flat to the camera, slow enough that no galaxy streaks and the web stays sharp
const SLICE = [[CUT, -12, -32], [T.here - 0.4, 0, -10], [END, 5, 0]]
// A key's track through a cubic (Catmull-Rom), so the camera never stops between keys that go on; level where they do not
const along = (keys, t, axis) => {
  if (t <= keys[0][0]) return keys[0][axis]
  const last = keys.length - 1
  if (t >= keys[last][0]) return keys[last][axis]
  let k = 0
  while (t > keys[k + 1][0]) k++
  const rise = i => (keys[i + 1][axis] - keys[i][axis]) / (keys[i + 1][0] - keys[i][0])
  const slope = i => i === 0 ? 0 : i === last ? rise(last - 1) : rise(i - 1) * rise(i) <= 0 ? 0 : 2 * rise(i - 1) * rise(i) / (rise(i - 1) + rise(i))
  const h = keys[k + 1][0] - keys[k][0]
  const u = (t - keys[k][0]) / h
  return keys[k][axis] * (2 * u ** 3 - 3 * u ** 2 + 1) + slope(k) * h * (u ** 3 - 2 * u ** 2 + u) + keys[k + 1][axis] * (3 * u ** 2 - 2 * u ** 3) + slope(k + 1) * h * (u ** 3 - u ** 2)
}
const glide = (t, axis) => t < CUT ? along(TURNS, t, axis) : along(SLICE, t, axis)
meanwhile(() => drive({ cameraYaw: t => glide(t, 1), cameraPitch: t => glide(t, 2), shapeTurn: t => t < CUT ? along(SPIN, t, 1) : 0 }, END))
// A place of the world (metres across, down, away from the Sun) as the camera sees it at second t: across, down, ahead
const turned = (p, t) => {
  const [a, b] = [glide(t, 1) * DEG, glide(t, 2) * DEG]
  const [ca, sa, cp, sp] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)]
  return [ca * p[0] - sa * p[2], -sp * sa * p[0] + cp * p[1] - sp * ca * p[2], cp * sa * p[0] + sp * p[1] + cp * ca * p[2]]
}
// and where that stands on the frame, metres from its middle, up as a shape's metres run; null behind the camera
const seen = (p, t) => {
  const q = turned(p, t)
  const near = away(t) / (away(t) + q[2])
  return near > 0 && near < 400 ? [q[0] * near, -q[1] * near] : null
}

// ---- the Solar System ----
const AU = 1.496e11
const C = 2.998e8
const YEAR_LIGHT = 9.461e15
// The planets' plane in the world's axes: its north, and the direction of the equinox their longitudes start from
const NORTH = [0.38558, 0.77729, -0.49715]
const EQUINOX = [0.22056, 0.44554, 0.86767]
const SIDE = [NORTH[1] * EQUINOX[2] - NORTH[2] * EQUINOX[1], NORTH[2] * EQUINOX[0] - NORTH[0] * EQUINOX[2], NORTH[0] * EQUINOX[1] - NORTH[1] * EQUINOX[0]]
const onEcliptic = (r, longitude) => EQUINOX.map((e, k) => r * (Math.cos(longitude * DEG) * e + Math.sin(longitude * DEG) * SIDE[k]))
// Distance from the Sun in astronomical units and longitude on 25.12.2026
const PLANETS = [
  ['Меркурий', 0.387, 258.1, '#b9a89a'], ['Венера', 0.723, 129.4, '#f1d9a6'], ['Земля', 1, 92.7, HOME], ['Марс', 1.524, 119.3, '#ff8a63'],
  ['Юпитер', 5.203, 133.1, '#e8c39a'], ['Сатурн', 9.54, 19.5, '#efd9a0'], ['Уран', 19.19, 68.8, '#a8e6ea'], ['Нептун', 30.07, 3.8, '#7f9dff']
]
const EARTH_AT = onEcliptic(AU, 92.7)
// The frame's middle goes from the Earth, a point by then, to the Sun
const FROM_EARTH = 12.6
const AT_SUN = 17.2
const home = t => 1 - smooth((t - FROM_EARTH) / (AT_SUN - FROM_EARTH))
const middle = t => turned(EARTH_AT, t).map(v => v * home(t))
// A place given from the Sun, flat on the frame (the Solar System is drawn with no perspective)
const flat = (p, t) => {
  const q = turned(p, t)
  const o = middle(t)
  return [q[0] - o[0], -(q[1] - o[1])]
}
// A quiet word beside a place of the frame in metres, a function of the second, `off` of the short side below it
const label = (text, from, seconds, place, off, more = {}) => at(from, () => caption(text, seconds, {
  at: { metres: ['x', 'y'] }, font: 'noto', size: 0.03, color: SOFT, fade: 0.3, plate: 'auto', ...more,
  values: { ...more.values, x: s => place(from + s)[0], y: s => place(from + s)[1] - off * across(from + s) }
}))
// A dot in the world: its place a function of the second, drawn from `from` to `to`, `radius` of the short side wide.
// One that leaves 'by size' keeps its light to the last: its radius takes it below a pixel
const dot = (place, from, to, radius, color, more = {}) => at(from, () => draw({
  kind: 'circle', center: { metres: ['x', 'y'] }, radius: 'r', color, fill: color, fillOpacity: 1, width: 0.0004, glow: 'g', opacity: 'o', fade: 0,
  values: {
    x: s => place(from + s)[0], y: s => place(from + s)[1],
    r: s => (typeof radius === 'function' ? radius(from + s) : radius) * across(from + s), g: s => (typeof radius === 'function' ? radius(from + s) : radius) * (more.glow ?? 2),
    o: s => (more.peak ?? 1) * smooth(s / 0.5) * (more.leaves ? 1 : smooth((to - from - s) / 0.6))
  }
}, to - from))
// The first second after `from` at which R metres is `share` of the frame's short side
const when = (R, share, from = 0) => scale.when(R, share, from) ?? END
const TILT = Math.abs(turned(NORTH, 0)[2]) // how round the planets' circles look

// The Earth, wider than the frame on the film's first one, and a point by the time the ring is overtaken
const EARTH = 6.371e6
draw({
  kind: 'globe', src: 'films/pictures/earth_map.jpg', center: { metres: [0, 0] }, width: 2 * EARTH, face: [-3.4, 43], turn: 4.4, light: [-0.45, 0.3], night: 0.05,
  parallax: 25, seen: [0.002, 6, EARTH], fade: 0
}, when(EARTH, 0.002))

// The Moon: its orbit, and itself in it
const MOON = 3.844e8
{
  const from = when(MOON, 1.1)
  const to = when(MOON, 0.004)
  at(from, () => draw({
    kind: 'circle', center: { metres: [0, 0] }, radius: MOON, radiusY: MOON * TILT, color: SOFT, width: 0.0022, opacity: 'o', fade: 0,
    values: { o: s => 0.75 * smooth(s / 0.5) * smooth((to - from - s) / 0.6) }
  }, to - from))
  const place = [MOON * Math.cos(2.3), MOON * TILT * Math.sin(2.3)]
  dot(() => place, from, to, t => Math.max(1.737e6 / across(t), 0.0045), '#e9ecf2', { glow: 1.5 })
  label('орбита Луны', 6.9, 1.9, () => [0, MOON * TILT], -0.04, { size: 0.036 })
}

// The light that left the Earth as the film began: a ball c t in radius, which the camera is inside of until it is farther
// out than the light. From then its edge is a ring, r / sqrt(1 - (r / d)^2) wide where the camera stands d away
{
  let from = 1 // it leaves the Earth ahead of the camera, which stands off it on the first frame
  while (C * from >= away(from) * 0.985) from += 1 / 120
  const to = 19.5
  const wide = t => { const r = C * t; const u = Math.min(r / away(t), 0.985); return r / Math.sqrt(1 - u * u) }
  at(from, () => {
    draw({
      kind: 'circle', center: { metres: ['x', 'y'] }, radius: 'r', color: LIGHT, width: 0.005, glow: 'g', opacity: 'o', fade: 0, least: 0.0022,
      values: {
        x: s => flat(EARTH_AT, from + s)[0], y: s => flat(EARTH_AT, from + s)[1], r: s => wide(from + s),
        g: s => Math.min(0.03, 0.5 * wide(from + s) / across(from + s)),
        o: s => smooth(s / 0.25) * (1 - smooth((from + s - to + 1.5) / 1.5))
      }
    }, to - from)
  })
}

// The Earth once its globe is a point, and the planets on their circles: a circle bright behind its planet and faint before
// it, as a trail is
for (const [name, au, longitude, color] of PLANETS) {
  const R = au * AU
  const place = onEcliptic(R, longitude)
  const earth = name === 'Земля'
  const from = earth ? 8.3 : Math.max(FROM_EARTH, when(R, 1.4))
  const to = when(R, 0.006)
  if (to - from < 1) continue
  dot(t => flat(place, t), from, to, earth ? 0.0055 : 0.0042, color, { glow: 2.2 })
  // The ellipse's own angle the planet stands at, and the way it runs: anticlockwise seen from the north
  const q = turned(place, 16)
  const stands = Math.atan2(-q[1] / TILT, q[0]) / DEG
  const PIECES = 5
  for (let k = 0; k < PIECES; k++) {
    at(from, () => draw({
      kind: 'circle', center: { metres: ['x', 'y'] }, radius: R, radiusY: R * TILT, arc: [stands - 300 * (k + 1) / PIECES, stands - 300 * k / PIECES], color, width: 0.0026 - 0.0003 * k, opacity: 'o', fade: 0,
      values: {
        x: s => flat([0, 0, 0], from + s)[0], y: s => flat([0, 0, 0], from + s)[1],
        o: s => 0.85 * (1 - k / PIECES) ** 1.3 * smooth(s / 0.8) * smooth(share(R, from + s) / 0.012 - 0.5)
      }
    }, to - from))
  }
}
function share (R, t) { return R / across(t) }
// The Sun: its photograph while it is more than a point, and its light, a point until the ball of near stars (NEAR metres
// in radius) has shrunk to its size, and shrinking with the ball from then on
const NEAR = 7.7e18
{
  const from = 12.8
  const sun = t => flat([0, 0, 0], t)
  at(from, () => draw({ kind: 'image', src: 'films/pictures/sun.png', center: { metres: ['x', 'y'] }, width: 2 * 6.957e8, seen: [0.004, 2], fade: 0, values: { x: s => sun(from + s)[0], y: s => sun(from + s)[1] } }, 6))
  dot(sun, from, 46, t => Math.min(0.0045 + 0.012 * (1 - smooth((L(t) - 11.4) / 2.6)), 0.6 * NEAR / across(t)), '#ffe3a6', { glow: 3.2, leaves: 'by size' })
}

// ---- the stars, then the galaxies: the field ----
const STARS_OUT = 40.4
const TO_GALAXIES = 44
// The field takes its places unlit, in the void: every star of the file has a particle of its own
at(28.6, () => set({ fieldEnabled: true, shape: 1 }))
at(TO_GALAXIES, () => set({ shapeA: 'points:films/tenfold/galaxies.f32', shapeMetres: 25 }))
at(CUT, () => set({ shapeA: 'points:films/tenfold/slice.f32' }))
// The camera's exposure: closed as the frame fills with more and more of them and as they stop streaking, since a point
// that stands still lays all its light on one place. From SHRINKS on the ball of stars leaves by its size alone: its light
// falls as its area on the frame does, so every patch of it stays as bright as it was, and from KINDLES slower, so it
// gathers into a bright point before the Galaxy that comes up behind it; no wider than the Sun's point, it is covered by it
// as the field goes over to the galaxies
const SHRINKS = 36
const EASES = 0.65 // seconds the fall takes to come to its pace
const KINDLES = 38.5
const shrinking = t => {
  const s = t - SHRINKS
  const k = Math.max(0, t - KINDLES)
  return 0.55 * 10 ** (-2 * V * (s - EASES * (1 - Math.exp(-s / EASES))) + 0.25 * k * k / (k + 0.8))
}
const EXPOSURE = [[31, 0], [31.8, 5], [34, 3], [SHRINKS, 0.55], [TO_GALAXIES - 0.05, 0], [44.8, 0], [45.6, 9], [PASSES - 0.8, 6], [PASSES, 0.7], [LEAVES, 0.7], [LEAVES + 2, 5], [57, 6], [58.5, 3.5], [61, 0.7], [63, 0.22], [LANDS, 0.13], [CUT - 0.7, 0.13], [CUT - 0.15, 0],
  [CUT + 0.15, 0], [CUT + 1, 0.65], [END, 0.65]]
const exposure = t => {
  if (t > SHRINKS && t < TO_GALAXIES - 0.05) return shrinking(t)
  let k = 0
  while (k < EXPOSURE.length - 2 && t > EXPOSURE[k + 1][0]) k++
  const [[t0, a], [t1, b]] = [EXPOSURE[k], EXPOSURE[k + 1]]
  const u = smooth((t - t0) / (t1 - t0))
  return a > 0 && b > 0 ? a * (b / a) ** u : a + (b - a) * u
}
// As the ball shrinks its light goes to fewer and brighter stars: tens of thousands of faint ones on a few pixels are each
// less than a frame's layer of light can add, and the ball would dim and yellow
meanwhile(() => drive({ particleLightSpread: t => t < TO_GALAXIES ? 0.6 + 3.4 * smooth((t - 38) / 3) : 0.6 }, TO_GALAXIES + 0.1))
meanwhile(() => drive({ baseBrightness: exposure, trailIntensity: t => t < CUT ? 0.15 + 0.2 * smooth((t - 62.5) / (LANDS - 62.5)) : 0.5 }, END))
// The small galaxies round Andromeda, close by as the camera passes, are drawn as fine as the far ones
meanwhile(() => drive({ particleSize: t => t < TO_GALAXIES ? 1.5 : t < CUT ? 0.2 + 0.4 * smooth((PASSES - 0.3 - t) / 1) + 0.7 * smooth((t - LEAVES - 1) / 3) + 0.6 * smooth((t - 59) / 3) : 1, particleSizeMin: t => t < TO_GALAXIES ? 0 : 1 - smooth((t - LANDS) / 2) }, END))
// The ruler's lines guide the eye through the void, and go once there are things to see the journey by
meanwhile(() => drive({ gridSky: t => 0.2 * smooth(t / 1) * (1 - smooth((t - 31.6) / 2)) }, 36))
{
  // The nearest star, a red dwarf, and the pair it goes with
  const PROXIMA = [-0.00359e19, -0.00176e19, 0.00013e19]
  const CENTAURI = [-0.00373e19, -0.00168e19, 0.00005e19]
  const inside = place => { let t = 28; while (t < 34 && !(seen(place, t) && Math.abs(seen(place, t)[0]) < 0.52 * across(t))) t += 1 / 60; return t }
  dot(t => seen(PROXIMA, t), inside(PROXIMA), 36.6, 0.0055, '#ff9a6a', { glow: 3 })
  dot(t => seen(CENTAURI, t), inside(CENTAURI), 36.6, 0.0065, '#fff0c8', { glow: 3 })
  label('Проксима Центавра\n4,2 светового года', T.first + heard('first', 'звезда', 0.6), 2.2, t => seen(PROXIMA, t), -0.085, { size: 0.036, color: '#ffc3a0' })
}

// ---- the Milky Way, then Andromeda ----
// The scene has one galaxy, and it is both, each at its true size for the frame and seen from the Sun's place. First the
// Milky Way: its middle 26 700 light years off toward longitude 0, its bar 27 degrees from the line to us with the near end
// on the side longitudes grow to. From its north, where this map is seen from, it turns clockwise, and the scene's galaxy
// turns so when it lies face down (Tilt 180). Far enough to be a small picture of itself (milky_way.png, drawn by the scene
// from the same side), it hands the galaxy over to Andromeda, half as wide again, whose plane lies in space as it was
// measured (places.py prints its angles).
const KPC = 3.0857e19
const DISC = 30 * KPC
const KLY = 1000 * YEAR_LIGHT
const MIDDLE = [Math.cos(200 * DEG), -Math.sin(200 * DEG), 0].map(v => v * 26.7 * KLY)
const WIDER = 1.5
const direction = (l, b) => [Math.cos(b * DEG) * Math.cos((200 + l) * DEG), -Math.cos(b * DEG) * Math.sin((200 + l) * DEG), -Math.sin(b * DEG)]
const M31 = direction(121.17, -21.57).map(v => v * 770 * KPC)
const HANDS = 47.3 // the second one becomes the other, while neither is seen
const own = (place, wider) => ({ galaxyAcross: place[0] / KLY / wider, galaxyDown: place[1] / KLY / wider, galaxyAway: place[2] / KLY / wider })
set({ ...own(MIDDLE, 1), galaxyTilt: 180, galaxyTurn: 7, galaxyPace: 0 })
at(HANDS, () => set({ ...own(M31, WIDER), galaxyTilt: 120, galaxyNode: 171, galaxyTurn: 0, galaxyArms: 2, galaxyPitch: 8, galaxyWave: 0.8, galaxyBar: 0.3, galaxyBulge: 3, galaxyDust: 1.4, galaxyYoungLight: 0.8 }))
// The scene draws no galaxy under a hundredth of the frame, so there Andromeda too goes over to its picture. Both pictures
// leave by their size alone, their light kept until they are under a pixel
const SMALL = when(DISC * WIDER, 0.013, HANDS)
meanwhile(() => drive({
  galaxy: t => t < HANDS ? smooth((t - 36.6) / 4.6) ** 1.6 * (1 - smooth((t - HANDS + 0.6) / 0.55)) : smooth((t - HANDS - 0.05) / 0.6) * (1 - smooth((t - SMALL) / 0.4)),
  galaxySize: t => Math.min(100000, Math.max(1, 100 * DISC * (t < HANDS ? 1 : WIDER) / across(t))),
  // Its red clouds held back while the camera is among them, where each is a blot
  galaxyHydrogenLight: t => 0.3 + 0.7 * smooth((t - 40.5) / 2.5)
}, END))
{
  const small = (src, place, disc, from, rises) => at(from, () => draw({
    kind: 'image', src, center: { metres: ['x', 'y'] }, width: 'w', opacity: 'o', fade: 0,
    values: {
      x: s => seen(place, from + s)[0], y: s => seen(place, from + s)[1], w: s => disc / 0.75 * away(from + s) / (away(from + s) + turned(place, from + s)[2]),
      o: s => smooth(s / rises)
    }
  }, when(disc, 0.0005, HANDS) - from))
  small('films/tenfold/milky_way.png', MIDDLE, DISC, HANDS - 0.75, 0.5)
  small('films/tenfold/andromeda.png', M31, DISC * WIDER, SMALL, 0.4)
  label('Млечный Путь', 43, 2.6, t => seen(MIDDLE, t).map((v, k) => v - (1 - k) * 0.25 * across(t)), 0, { size: 0.036, color: INK })
  label('Млечный Путь', T.far + 1.6, LEAVES - T.far - 1.2, t => seen(MIDDLE, t), 0.05, { size: 0.03 })
  label('Андромеда', T.far + 0.5, LEAVES - T.far + 0.2, t => seen(M31, t), 0.22, { size: 0.04, color: INK, fade: 0.4 })
}
// Us, from the galaxies on: a blue point in the middle, and again at the end
dot(() => [0, 0], 55.3, LANDS + 2, 0.004, HOME, { glow: 2.5 })

// ---- what the zoom hides: how fast the camera would have to go ----
// It backs away as the frame grows, tenfold every three seconds, so its speed grows as much. A step of the ladder stands
// from the second the speed passes it to the next one's
const speed = t => (away(t + 0.01) - away(t - 0.01)) / 0.02 / C
const TIMES = ['быстрее света', 'в 10 раз быстрее света', 'в 100 раз быстрее света', 'в 1000 раз быстрее света', 'в 10 тысяч раз быстрее', 'в 100 тысяч раз быстрее', 'в миллион раз быстрее',
  'в 10 миллионов раз быстрее', 'в 100 миллионов раз быстрее', 'в миллиард раз быстрее', 'в 10 миллиардов раз быстрее', 'в 100 миллиардов раз быстрее', 'в триллион раз быстрее',
  'в 10 триллионов раз быстрее', 'в 100 триллионов раз быстрее', 'в квадриллион раз быстрее']
{
  const TOLD = BRAKES - 0.4
  const passes = TIMES.map((_, n) => { let t = 1; while (t < TOLD && speed(t) < 10 ** n) t += 1 / 60; return t })
  at(passes[0], () => caption('камера летит', TOLD - passes[0], { at: [0.07, 0.232], anchor: 'left', align: 'left', font: 'noto', size: 0.034, color: SOFT, fade: 0.3, plate: 'auto' }))
  TIMES.forEach((text, n) => {
    const to = passes[n + 1] ?? TOLD
    if (to - passes[n] < 0.3) return
    at(passes[n], () => caption(text, to - passes[n] - 1e-3, { at: [0.07, 0.26], anchor: 'left', align: 'left', font: 'unbounded', size: 0.04, weight: 500, color: LIGHT, fade: 0, plate: 'auto' }))
  })
}
// How far the light has got by the time it is remembered
{
  const from = T.slow + 0.2
  at(from, () => {
    caption('#{far:0},#{tenth:0} млн км из 150', long('slow') + 0.5, { at: [0.5, 0.36], font: 'unbounded', size: 0.045, weight: 600, color: LIGHT, fade: 0.3, plate: 'auto', values: { far: s => Math.floor(C * (from + s) / 1e9), tenth: s => Math.floor(C * (from + s) / 1e8) % 10 } })
    caption('столько свет прошёл от Земли\nза этот фильм', long('slow') + 0.5, { at: [0.5, 0.405], font: 'noto', size: 0.034, color: SOFT, fade: 0.3, plate: 'auto' })
  })
}

// ---- the survey ----
{
  const from = T.map + heard('map', 'Каждая', 0.36)
  at(from, () => {
    caption('65 тысяч галактик', T.empty - from, { at: [0.5, 0.135], font: 'unbounded', size: 0.05, weight: 600, color: INK, fade: 0.4 })
    caption('обзоры SDSS и 2MRS, каталог UNGC', T.empty - from, { at: [0.5, 0.172], font: 'noto', size: 0.034, color: SOFT, fade: 0.4 })
  })
  at(CUT + 0.8, () => {
    caption('Тонкий срез карты', T.here - 1 - now(), { at: [0.5, 0.135], font: 'unbounded', size: 0.05, weight: 600, color: INK, fade: 0.4, plate: 'auto' })
    caption('все галактики SDSS в полосе неба 2,5°\nближе 2 миллиардов световых лет', T.here - 1 - now(), { at: [0.5, 0.183], font: 'noto', size: 0.034, color: SOFT, fade: 0.4, plate: 'auto' })
  })
  at(T.here - 0.2, () => {
    draw({ kind: 'circle', center: { metres: [0, 0] }, radius: 'r', color: HOME, width: 0.003, glow: 0.012, fade: 0.3, values: { r: s => across(T.here - 0.2 + s) * (0.02 + 0.016 * smooth((s % 1.6) / 1.6)) } }, END - T.here + 0.2)
  })
  label('мы здесь', T.here - 0.2, END - T.here + 0.2, () => [0, 0], -0.085, { font: 'unbounded', size: 0.045, weight: 600, color: HOME, fade: 0.4 })
  dot(() => [0, 0], T.here - 0.4, END, 0.0055, HOME, { glow: 2.5 })
}

// ---- the words, read as subtitles ----
for (const name of Object.keys(LINES)) at(T[name], () => say(name))
shot('from the Earth to the last planet', () => wait(20))
shot('nothing, and nothing', () => wait(T.first - now()))
shot('the stars', () => wait(STARS_OUT - now()))
shot('the Galaxy', () => wait(46 - now()))
shot('Andromeda', () => wait(LEAVES + 1 - now()))
shot('the galaxies', () => wait(LANDS - 2 - now()))
shot('the survey', () => wait(T.walls - now()))
shot('its walls, and us', () => {
  wait(END - 1 - now())
  to({ fade: 1 }, 1)
})
