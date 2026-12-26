// The fourth dimension as popular science, clip 10 of films/fourth_dimension_pop/fourth_dimension_pop.json: what else W
// would explain, each a reading beside the known physics it reads: a body stretched thin falling into a hole, space
// growing between galaxies, galaxies spinning too fast for what we see.
// - The narration sets the pace: LINES is what is said, say() marks a line's start; input.lines and input.cues bring a
//   voice's seconds, until then a line takes what its words would.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/fourth_dimension_pop/clips/10_more.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, hide, random, pick */
const LINES = {
  others: 'If W is real, a few other puzzles would read differently.',
  noodle: 'Fall into a black hole feet first, and your feet are pulled harder than your head. You are stretched thin. Physicists call it spaghettification.',
  noodlew: 'Here that stretch would be the well itself, pulling you along W.',
  grows: 'The space between galaxies is growing. Cosmology needs nothing for it to grow into.',
  growsw: 'This picture would give it somewhere: the sheet stretching along W.',
  missing: 'Galaxies spin as if they held about five times more matter than we can see.',
  missingw: 'Perhaps some of that missing mass sits along W, where we cannot look.',
  reading: 'Each of these is a reading, not a result. None of them has been tested.'
}

// ---- the film's kit: the same text in every clip of films/fourth_dimension_pop/fourth_dimension_pop.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the three directions of space, the fourth (W, and every word about it), the ink, a quieter
// ink for what stands beside it, and gold for what was measured
const X = '#ffb347'
const Y = '#5dff9b'
const Z = '#4da3ff'
const W = '#ff3b30'
const INK = '#eef2ff'
const SOFT = '#b4c2c8'
const GOLD = '#ffd27a'
// Until a voice has spoken a line it takes what its words would at 155 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 155).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length
const say = name => { mark('say:' + name); return long(name) }
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// The chapter's card on black; the picture comes up under its last CARD_FADE, and the first line follows at CARD. A 2.8
// s card, 4.2 s of silence between chapters, is too long for the operator
const CARD_FADE = 0.7
const CARD = 1.1 + CARD_FADE
const chapter = (number, name) => {
  set({ fade: 1 })
  caption(`*{${number}}`, CARD, { at: [0.5, 0.43], size: 0.03, font: 'unbounded', accent: W, fade: 0.4 })
  caption(name, CARD, { at: [0.5, 0.52], size: 0.052, font: 'unbounded', color: INK, fade: 0.4 })
  wait(CARD - CARD_FADE)
  to({ fade: 0 }, CARD_FADE)
}
// What kind of claim is on the screen: measured physics, plain geometry, the hypothesis, or a question
// nobody has answered. A line that claims nothing about nature (a question, a thought experiment) has none
const STATUS = { known: ['KNOWN PHYSICS', GOLD], math: ['GEOMETRY', SOFT], idea: ['HYPOTHESIS', W], open: ['OPEN QUESTION', INK] }
const status = (kind, seconds) => caption(STATUS[kind][0], seconds, { at: [0.11, 0.94], size: 0.022, font: 'unbounded', color: STATUS[kind][1], fade: 0.4 })
// The one sentence of a shot a viewer should keep, at the foot of the frame
const keep = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.86], size: 0.038, font: 'noto', accent: W, plate: 0.35, fade: 0.4, ...more })
// The clip leaves through black
const LEAVE = 0.5
const leave = () => { to({ fade: 1 }, LEAVE) }
// ---- end of the kit ----

// Three puzzles, two lines each: the known physics under KNOWN PHYSICS in gold, then the hypothesis's reading under
// HYPOTHESIS, W in red. The reading is never offered as support for what general relativity or cosmology already
// explain. Each has its own picture, through black between them

// ---- the first picture: the well, a body falling into it feet first ----
// Chapter 09's sheet from the side, the hole at its bottom, matter winding in as flow A, dimmer than chapter 09's so
// the falling body reads over it
const GRID = '#4de3ff'
const PITCH = -66
const DEPTH = 5
const HOLE_Y = 0.68
const WHIRL = 0.7
film({
  fps: 60,
  seed: 10,
  warmup: 0,
  settings: {
    // Field at Hole puts the point the camera circles on the hole, so the fall swings on from beside the sheet with
    // nothing cut
    fieldAtHole: 1,
    cameraYaw: 0,
    cameraPitch: PITCH,
    cameraMoveIn: 0,
    cameraFloat: 0,
    fieldEnabled: false,
    lensingEnabled: false,
    // No nebula: its violet and pink read as stock space
    starsBrightness: 1.6,
    starDensity: 0.22,
    ringDoppler: 0.6,
    ringGlow: 0.6,
    gridColor: GRID,
    gridSheet: 0.85,
    gridSpokes: 24,
    gridSpan: 0.6,
    gridFade: 0.3,
    gridDepth: DEPTH,
    gridRings: 40,
    gridCell: 4,
    gridRide: 1,
    blackHoleSize: 8,
    blackHoleY: HOLE_Y,
    // Chapter 09's whirl at the same framing, dimmed to WHIRL
    flowA: WHIRL,
    flowACount: 5000,
    flowAFrom: 7,
    flowATo: 0.8,
    flowASpread: 4,
    flowASwirl: 0.7,
    flowALife: 8,
    flowATrail: 0.6,
    flowASize: 1.2,
    flowAColor: '#aeeeff'
  }
})
chapter('10', 'WHAT ELSE WOULD IT EXPLAIN?')

const part = value => +value.toFixed(4)
// Goes through black to the next picture: the shapes of the last one end before it
const dip = change => {
  to({ fade: 1 }, 0.5)
  change()
  wait(0.3)
  to({ fade: 0 }, 0.7)
}
// The three puzzles, named as the chapter opens and again at its end
const PUZZLES = ['a body stretched thin', 'space growing', 'mass we cannot see']
const listAt = row => [0.07, part(0.3 + row * 0.08)]

shot('others', () => {
  const start = now()
  const spoken = say('others')
  const end = start + spoken + 0.6
  status('idea', spoken + 0.4)
  // W down the well's middle, in the space round the hole: z = DEPTH is the flat sheet's height, the hole at the well's
  // bottom
  at(start + 0.2, () => {
    draw({ kind: 'line', points: [{ space: [0, 0, part(DEPTH * 0.95)] }, { space: [0, 0, part(DEPTH * 0.15)] }], arrow: 'end', color: W, width: 0.006, draw: 0.6, fade: 0.4 }, end - now())
    caption('W', end - now(), { at: { space: [0.6, 0, part(DEPTH * 0.55)] }, size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 'auto' })
  })
  PUZZLES.forEach((text, row) => {
    at(start + heard('others', 'puzzles', 0.6) + row * 0.35, () => {
      caption(text, end - now(), { at: listAt(row), anchor: 'left', size: 0.032, font: 'unbounded', color: SOFT, fade: 0.4, plate: 'auto' })
    })
  })
  wait(spoken + 0.6)
})

// The body that falls is the five regular solids Kepler nested in 1596 to explain the spacing of the planets' orbits
// round the Sun (gravity's architecture as he read it, a reading that failed, as this chapter's may), taken out of each
// other and lined up pointing at the hole in his order from the middle: octahedron (Mercury) nearest, then icosahedron,
// dodecahedron, tetrahedron, cube (Jupiter and Saturn) farthest. Lit solids in depth, falling in three dimensions.
// - Known physics: the camera swings off the diagram's side to stand behind the line, over its shoulder (as chapter
//   03's lamp stands behind its ball), then round to the line's side and past the hole to its far side, zooming in
//   (CAMERA, below).
// - The scene drops them (shape "body", film_body.ts): every point falls from rest straight at the hole's middle by the
//   radial geodesic of a Schwarzschild hole, so the tide shows twice: inside each solid, longer toward the hole and
//   narrower across, and along the line, the nearest running ahead while the farthest has hardly started.
// - Seen as a camera sees them: by its clock, so each slows and freezes, flattened, against the horizon, never
//   crossing; along the bent light, its picture wrapping the shadow's edge with a thin second one on the far side;
//   reddening and dimming as the light climbs out, so a frozen one fades to black. The nearest freezes first, the
//   others one after another.
// - On the hypothesis line W runs down the well's middle under them: here the same pull would be the well.
// COME, below, is the way the line comes in from, out of the hole's middle, in the space round it (film_body.ts). With
// the hole not spinning its equator faces the camera's first line of sight: x right, y up, z toward that camera, out of
// the well (rim at z = Well Depth, the hole at its bottom). At CAMERA's first pose the camera stands over the rim,
// along [-0.08, -0.66, 0.75] from the hole (Camera Pitch below 0), so the well goes down the frame as the diagram's
// did: turned up, the well hangs over the hole and W points up. The line lies 24 degrees off the camera's way, toward
// the upper left, seen from behind and above, the solids receding down the well
const COME = (() => {
  const way = [-0.454, -0.484, 0.748]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
// "Up" off the line, as film_body.ts stands a body's own up: for the pulls drawn over the solids
const LEVEL = (() => {
  const way = [COME[1], -COME[0], 0]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
const RISE = [LEVEL[1] * COME[2] - LEVEL[2] * COME[1], LEVEL[2] * COME[0] - LEVEL[0] * COME[2], LEVEL[0] * COME[1] - LEVEL[1] * COME[0]]
// Hole radii. REACH: a solid's corners from its middle; GAP: between two solids; NEAREST: where the nearest one's
// middle starts
const REACH = 0.42
const GAP = 0.25
const NEAREST = 3.9
// The farthest solid's back is seen at FROZEN r_s, flattened onto the horizon, LAST_IN seconds before the line's end.
// One pace throughout, set from how long the two lines run, so every solid comes down
const LAST_IN = 0.8
const FROZEN = 1.15
// Share of the real shift: enough that a nearing solid reddens and dims and a frozen one fades out, not so much that
// one goes black before its picture wraps the shadow
const SHIFT = 0.25
// Seconds the line keeps falling, without words, after each of its two lines is said
const HOLD = 2.6
const HOLDW = 2.4
// Twin of seenTimes in film_body.ts. R_S: r_s in a hole radius. seenTime: the camera's time (r_s / c) when a point
// falling from rest at r0 (r_s) is seen at r: its Schwarzschild time (in the fall's angle e, r = r0 cos^2 e) plus the
// light's way out. Below it, the radius seen at a time
const R_S = Math.sqrt(27) / 2
const seenTime = (r0, r) => {
  const energy = Math.sqrt(1 - 1 / r0)
  const rate = e => {
    const c2 = Math.cos(e) ** 2
    return 2 * r0 ** 1.5 * energy * c2 / (1 - 1 / (r0 * c2))
  }
  const end = Math.acos(Math.sqrt(Math.min(r / r0, 1)))
  const pieces = 400
  const width = end / pieces
  let sum = rate(0) + rate(end)
  for (let i = 1; i < pieces; i++) sum += (i % 2 ? 4 : 2) * rate(i * width)
  const tortoise = x => x + Math.log(x - 1)
  return sum * width / 3 - tortoise(r) + tortoise(r0)
}
const seenRadius = (r0, time) => {
  if (time <= 0) return r0
  // Bisection in ln(r - 1), in which the time grows evenly near the horizon
  let low = Math.log(1e-6)
  let high = Math.log(r0 - 1)
  for (let round = 0; round < 40; round++) {
    const middle = (low + high) / 2
    if (seenTime(r0, 1 + Math.exp(middle)) > time) low = middle
    else high = middle
  }
  return 1 + Math.exp((low + high) / 2)
}
// PACE: camera time (r_s / c) per film second, set in the shot from the voice. fallTime: that clock at a film second
let PACE = 1
const fallTime = s => s * PACE
// Kepler's order from the hole out: [shape, turn about its own three directions (shows its depth), colour]. The
// direction colours of chapter 02 and the gold mean nothing else in this picture
const LINE = [
  ['octahedron', [35, 0, 20], GOLD],
  ['icosahedron', [0, 20, 32], Z],
  ['dodecahedron', [20, 31, 0], Y],
  ['tetrahedron', [10, 0, 25], X],
  ['cube', [0, 25, 15], INK]
]
const middles = LINE.map((solid, index) => NEAREST + index * (2 * REACH + GAP))
// SWING: seconds to swing off the sheet's side. CAMERA: [seconds after the line is released, pose], the first where the
// swing ends (degrees round the hole and above it, radii moved in). It starts over the line's shoulder, the whole line
// and the diagram's well in frame; as the sheet fades it swings to the line's side, where each solid's stretch and
// narrowing show in profile at the shadow; then past the hole to its far side, zooming in: the last solids fall from
// beyond it, two pictures each on opposite sides of the shadow, drawn into thin arcs as they freeze
const SWING = 2.6
const CAMERA = [
  [0, { cameraYaw: 6, cameraPitch: -50, cameraMoveIn: -4, cameraZoom: 1 }],
  [3.5, { cameraYaw: -20, cameraPitch: -46, cameraMoveIn: -3, cameraZoom: 1.2 }],
  [6, { cameraYaw: -75, cameraPitch: -35, cameraMoveIn: -1.5, cameraZoom: 2.2 }],
  [9, { cameraYaw: -115, cameraPitch: -8, cameraMoveIn: 0, cameraZoom: 3 }],
  ['end', { cameraYaw: -140, cameraPitch: 15, cameraMoveIn: 1, cameraZoom: 3.6 }]
]
let released = 0
let falls = 0

shot('noodle', () => {
  const start = now()
  const spoken = say('noodle')
  const end = start + spoken + 0.6 + HOLD
  status('known', spoken + 0.4 + HOLD)
  meanwhile(() => { to({ ...CAMERA[0][1], cameraFloat: 0.3 }, SWING) })
  meanwhile(() => { to({ flowA: 0 }, SWING) })
  released = start + heard('noodle', 'Fall', 0.03) + 0.3
  // The solids fall through this narration line and the next, into the hole
  falls = end + long('noodlew') + 0.6 + HOLDW - released
  PACE = seenTime((middles[LINE.length - 1] + REACH) * R_S, FROZEN) / (falls - LAST_IN)
  const rate = 24
  const steps = Math.ceil(falls * rate)
  const values = {}
  const keyed = name => { values[name] = values[name] ?? []; return values[name] }
  // Pull arrows on the nearest and farthest solid, length as 1 / r^2, toward the hole's middle
  const pull = radius => 18 / (radius * radius)
  const OVER = REACH + 0.3
  for (let step = 0; step <= steps; step++) {
    const s = falls * step / steps
    const second = +(released + s).toFixed(3)
    const t = fallTime(s)
    for (const [name, middle] of [['f', middles[0]], ['h', middles[4]]]) {
      const radius = seenRadius(middle * R_S, t) / R_S
      const tip = Math.max(radius - pull(radius), 1)
      const over = OVER * radius / middle
      ;[['', radius], ['t', tip]].forEach(([end, along]) => {
        for (let k = 0; k < 3; k++) keyed(name + end + 'xyz'[k]).push([second, part(COME[k] * along + RISE[k] * over), 'linear'])
      })
    }
  }
  at(released, () => {
    LINE.forEach(([shape, spin, color], index) => {
      draw({ kind: 'body', shape, middle: COME.map(value => part(value * middles[index])), reach: REACH, spin, color, pace: part(PACE), redshift: SHIFT, fade: 0.6 }, falls)
    })
  })
  // 3 seconds into the fall the diagram gives way to the eye's view: the sheet fades (Particles on Sheet keeps it laid,
  // so the solids keep its camera), the Ray Traced lens bends the sky, the hole comes to the frame's middle for the
  // zoom. The next picture's dip turns the lens off
  meanwhile(() => {
    until(start + SWING)
    meanwhile(() => { until(released + 3); set({ lensingEnabled: true }); to({ gridSheet: 0, blackHoleY: 0.52 }, 4) })
    for (const [after, pose] of CAMERA.slice(1)) to(pose, released + (after === 'end' ? falls : after) - now(), 'ease')
  })
  const pulled = start + heard('noodle', 'feet', 0.27)
  const stretched = start + heard('noodle', 'stretched', 0.62)
  at(pulled, () => {
    for (const name of ['f', 'h']) {
      draw({ kind: 'line', points: [{ space: [name + 'x', name + 'y', name + 'z'] }, { space: [name + 'tx', name + 'ty', name + 'tz'] }], arrow: 'end', color: GOLD, width: 0.004, draw: 0.4, fade: 0.4, values }, stretched + 1.2 - now())
    }
    caption('feet pulled harder than the head', stretched - now(), { at: [0.5, 0.1], size: 0.034, font: 'unbounded', color: GOLD, fade: 0.4 })
  })
  at(stretched, () => {
    keep('Stretched thin: *{spaghettification}.', end - now(), { accent: GOLD })
  })
  wait(spoken + 0.6 + HOLD)
})

shot('noodlew', () => {
  const start = now()
  const spoken = say('noodlew')
  const end = start + spoken + 0.6 + HOLDW
  status('idea', spoken + 0.4 + HOLDW)
  at(start + heard('noodlew', 'well', 0.4) - 1.2, () => { to({ gridSheet: 0.3 }, 1.2) })
  at(start + heard('noodlew', 'well', 0.4) - 0.3, () => {
    draw({ kind: 'line', points: [{ space: [0, 0, DEPTH * 0.5] }, { space: [0, 0, 0.6] }], arrow: 'end', color: W, width: 0.006, draw: 0.6, fade: 0.4 }, end - now())
    caption('W', end - now(), { at: { space: [0, 0, DEPTH * 0.3], shift: [0.7, 0] }, size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 'auto' })
  })
  at(start + heard('noodlew', 'well', 0.4), () => {
    keep('The stretch would be the well, pulling along *{W}.', end - now())
  })
  wait(spoken + 0.6 + HOLDW)
})

// ---- the second picture: space growing between galaxies ----
// A flat sheet of square cells, no well, only galaxies on it. The hole stays (hidden, it would take every place laid at
// it or on the sheet to its middle) but shrinks to a speck under the middle galaxy, its well flattened.
// - The places below are in radii of the hole as it was (size 8), scaled by SCALE to the speck's.
// - Space grows: Grid Spacing widens GROW times over the two lines and the galaxies move apart with it, each keeping
//   its own size, as bound galaxies do.
// - Galaxies are pale blue-white or warm, no violet.
const FLAT_TILT = 62
const CELL = 3
const GROW = 1.7
// Places before the growth, from the middle, in size-8 hole radii
const GALAXIES = [[0, 0], [-4.6, 2.2], [-2.1, -1.4], [-0.6, 3.6], [1.4, 0.8], [3.3, -1.8], [4.9, 2.9], [-3.9, -3.4], [2.6, 4.6], [0.3, -3.6], [-5.4, 0.2], [5.6, -0.5]]
const PAIR = [2, 4]
const SPECK = 1
const SCALE = 8 / SPECK

// A galaxy is its stars, points lying flat on the sheet (a shaded oval reads as a cheap sticker: the operator). Mostly
// spirals: two logarithmic arms (pitch 17 degrees, the Milky Way's), stars scattered, thinning and dimming outward
// round a dense warm core; a few warm ellipticals thinning as a Gaussian. Each star is off the galaxy's place by
// `shift` (the speck's radii, the disc turned in its plane and foreshortened by the sheet's tilt) and keeps the offset
// as space grows, as in a bound galaxy. The scatter is the film's seeded chance
const GALAXY_RADIUS = 1.1 * SCALE
const ELLIPTICAL = new Set([2, 6, 10])
const ARM_STAR = ['#cfdcff', '#e4ecff', '#ffffff', '#bcd0ff']
const CORE_STAR = ['#ffe9c4', '#fff3dc', '#ffdca8']
const galaxyOf = index => {
  const stars = []
  const turn = random(0, 2 * Math.PI)
  const flatten = Math.cos(FLAT_TILT * Math.PI / 180)
  const size = GALAXY_RADIUS * random(0.75, 1.15)
  const place = (along, across) => {
    const a = along * Math.cos(turn) - across * Math.sin(turn)
    const b = along * Math.sin(turn) + across * Math.cos(turn)
    return [part(a * size), part(b * size * flatten)]
  }
  // The unresolved light: nested faint ovals, so no edge; a circle on the tipped sheet is a level oval whatever the
  // galaxy's turn
  const halo = (reach, color, light) => {
    for (const share of [0.3, 0.48, 0.65, 0.82, 1]) stars.push({ at: [0, 0], size: part(size * reach * share), sizeY: part(size * reach * share * flatten), color, light, glow: 0 })
  }
  // gauss: the sum of three draws, about -1 to 1
  const gauss = () => (random() + random() + random() - 1.5) / 1.5
  if (ELLIPTICAL.has(index)) {
    halo(0.5, '#ffe2b0', 0.035)
    for (let count = 0; count < 160; count++) {
      const r = Math.abs(gauss()) * 0.6
      const angle = random(0, 2 * Math.PI)
      stars.push({ at: place(r * Math.cos(angle), r * Math.sin(angle) * 0.8), size: part(random(0.06, 0.15)), color: pick(CORE_STAR), light: part(Math.max(0.2, 0.95 - r * 1.1)), glow: 0 })
    }
    stars.push({ at: [0, 0], size: part(size * 0.08), color: '#fff0d0', light: 0.7, glow: 0.008 })
    return stars
  }
  const pitch = Math.tan(17 * Math.PI / 180)
  halo(0.8, '#b8ccff', 0.028)
  for (let arm = 0; arm < 2; arm++) {
    for (let count = 0; count < 120; count++) {
      // t: how far round the arm, r growing from a tenth of the galaxy to its edge
      const t = random() ** 0.8 * Math.log(10) / pitch
      const r = 0.1 * Math.exp(pitch * t)
      const angle = t + arm * Math.PI + gauss() * 0.25
      const spread = 1 + gauss() * 0.12
      stars.push({ at: place(r * spread * Math.cos(angle), r * spread * Math.sin(angle)), size: part(random(0.05, 0.14)), color: pick(ARM_STAR), light: part(Math.max(0.2, 0.95 - r * 0.7) * random(0.5, 1)), glow: 0 })
    }
  }
  for (let count = 0; count < 50; count++) {
    const r = Math.abs(gauss()) * 0.16
    const angle = random(0, 2 * Math.PI)
    stars.push({ at: place(r * Math.cos(angle), r * Math.sin(angle)), size: part(random(0.06, 0.14)), color: pick(CORE_STAR), light: 0.9, glow: 0 })
  }
  stars.push({ at: [0, 0], size: part(size * 0.06), color: '#fff0d0', light: 0.8, glow: 0.01 })
  return stars
}

const grow = []
dip(() => {
  // the camera back at the film's own framing after the fall's close shots
  set({ fieldAtHole: 0, cameraZoom: 1, cameraX: 0, cameraY: 0, cameraYaw: 0, cameraPitch: -FLAT_TILT, cameraMoveIn: 0, cameraFloat: 0, lensingEnabled: false, flowA: 0, gridRings: 0, gridDepth: 0, blackHoleY: 0.5, blackHoleSize: SPECK, gridCell: CELL, gridSheet: 0.45, gridSpan: 1.6, gridFade: 0.4, ringFormed: 0 })
})

shot('grows', () => {
  const start = now()
  const spoken = say('grows')
  const end = start + spoken + 0.6
  status('known', spoken + 0.4)
  const over = end + long('growsw') + 0.6 - start
  // How many times wider space is, the same share for the cells and the galaxies' places
  grow.push([start, 1], [start + over, GROW, 'linear'])
  meanwhile(() => { to({ gridCell: CELL * GROW }, over, 'linear') })
  // A place of the sheet carried out by the growth
  const grown = (x, y) => ({
    gx: grow.map(([second, share, ease]) => ease ? [second, part(x * SCALE * share), ease] : [second, part(x * SCALE * share)]),
    gy: grow.map(([second, share, ease]) => ease ? [second, part(y * SCALE * share), ease] : [second, part(y * SCALE * share)])
  })
  GALAXIES.forEach(([x, y], index) => {
    const values = grown(x, y)
    for (const star of galaxyOf(index)) {
      const oval = star.sizeY ? { radiusY: star.sizeY } : {}
      draw({ kind: 'circle', center: { sheet: ['gx', 'gy'], shift: star.at }, radius: star.size, ...oval, fill: star.color, color: star.color, width: 0, opacity: star.light, glow: star.glow, fade: 0.5, values }, over)
    }
  })
  // The way between two galaxies, its length growing; gone before the next line's drawing
  at(start + heard('grows', 'between', 0.25), () => {
    const [ax, ay] = GALAXIES[PAIR[0]]
    const [bx, by] = GALAXIES[PAIR[1]]
    const from = grown(ax, ay)
    const to = grown(bx, by)
    draw({ kind: 'line', points: [{ sheet: ['ax', 'ay'] }, { sheet: ['bx', 'by'] }], color: GOLD, width: 0.0025, dash: true, draw: 0.5, fade: 0.4, values: { ax: from.gx, ay: from.gy, bx: to.gx, by: to.gy } }, end - now())
    const middle = grown((ax + bx) / 2, (ay + by) / 2 + 0.9)
    caption('×#{a:2}', end - now(), { at: { sheet: ['gx', 'gy'] }, size: 0.03, font: 'unbounded', color: GOLD, fade: 0.4, values: { a: grow, ...middle } })
  })
  at(start + heard('grows', 'nothing', 0.68) - 0.3, () => {
    keep('Space grows, with *{nothing} to grow into.', end - now(), { accent: GOLD })
  })
  wait(spoken + 0.6)
})

// The flat sheet as one slice of something that grows along W: the same patch drawn where it would be later, further
// along W and wider, the corners joined. flatAt: a point x across, y toward the camera, `down` along W (size-8 radii)
// as a place in the space round the hole; the flat sheet is at the hole's middle, so down is z below it in the speck's
// radii
const flatAt = (x, y, down) => ({ space: [part(x * SCALE), part(-y * SCALE), part(-down * SCALE)] })

shot('growsw', () => {
  const start = now()
  const spoken = say('growsw')
  const end = start + spoken + 0.6
  status('idea', spoken + 0.4)
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const PATCH = 1.8
  const slices = [[0, 1], [1.1, 1.22], [2.2, 1.44]]
  at(start + heard('growsw', 'somewhere', 0.3) - 0.3, () => {
    slices.forEach(([down, wide], index) => {
      at(now() + index * 0.5, () => {
        const points = corners.map(([x, y]) => flatAt(x * PATCH * wide, y * PATCH * wide, down))
        draw({ kind: 'line', points, close: true, color: index ? W : INK, width: index ? 0.0025 : 0.003, ...(index ? { dash: true } : {}), draw: 0.5, fade: 0.4 }, end - now())
      })
    })
    for (const [x, y] of corners) {
      const [last, wide] = slices[slices.length - 1].slice(0, 2)
      draw({ kind: 'line', points: [flatAt(x * PATCH, y * PATCH, 0), flatAt(x * PATCH * wide, y * PATCH * wide, last)], color: W, width: 0.0016, opacity: 0.6, draw: 1, fade: 0.4 }, end - now())
    }
  })
  at(start + heard('growsw', 'stretching', 0.62) - 0.2, () => {
    draw({ kind: 'line', points: [flatAt(0, 0, 0.2), flatAt(0, 0, 2.4)], arrow: 'end', color: W, width: 0.006, draw: 0.5, fade: 0.4 }, end - now())
    caption('W', end - now(), { at: flatAt(0.8, 0, 1.6), size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 0.4 })
    keep('The sheet would grow *{along W}.', end - now())
  })
  wait(spoken + 0.6)
})

// ---- the third picture: a galaxy spinning too fast for what we see ----
// Flow A on a sheet the galaxy dents, a wide band on circles (From = To) at one speed at every radius (Turn Falloff 1,
// a flat rotation curve, as galaxies are measured to turn; Kepler's 1.5 would have its outer part crawl). The hole is
// hidden under a lit core.
// - Flow A Count, swept at this framing over 2500 / 4000 / 6000 / 9000: 2500 reads as streaks turning round the well,
//   the sheet between them; from 4000 the disc is a solid carpet like a record.
// - Seen nearly from the side, so a mass under the sheet hangs clear below the disc: at 64 degrees it projects onto the
//   disc's near edge and reads as lying on it.
const DISC_TILT = 76
// The hole a speck (at size 8 its shadow peeks above the core), its well widened as many times as it shrank (Well
// Width), so the dish is as wide as the size-8 well. Lengths below are size-8 radii, times GROWN
const DISC_SIZE = 3
const GROWN = 8 / DISC_SIZE
// A shallow dish, not a throat: at depth 3 (size-8 radii) the throat hangs under the disc, its core like a ball below
// the galaxy
const DISC_DEPTH = 1.2
dip(() => {
  set({
    blackHoleSize: DISC_SIZE,
    gridWellWidth: GROWN,
    gridCell: 4,
    gridRings: 40,
    // 22 spokes, so none points at the camera or away from it: of 24, those two make one vertical line through the
    // hole, down the W arrow and through the dashed mass under it
    gridSpokes: 22,
    gridDepth: +(DISC_DEPTH * GROWN).toFixed(3),
    cameraPitch: -DISC_TILT,
    gridSheet: 0.55,
    gridSpan: 0.8,
    gridFade: 0.35,
    flowA: 1.6,
    flowACount: 2500,
    flowAFrom: +(4.3 * GROWN).toFixed(3),
    flowATo: +(4.3 * GROWN).toFixed(3),
    flowASpread: +(5.4 * GROWN).toFixed(3),
    // turns a second at one radius: the same speed on the frame as 0.9 at size 8 (the rate falls as 1 / r)
    flowASwirl: +(0.9 * GROWN).toFixed(3),
    flowAFalloff: 1,
    flowALife: 20,
    flowATrail: 0.5,
    flowASize: 1.2,
    flowAColor: '#d6e4ff'
  })
})

shot('missing', () => {
  const start = now()
  const spoken = say('missing')
  const end = start + spoken + 0.6
  const lasts = end + long('missingw') + 0.6 + long('reading') + 0.6 - start
  status('known', spoken + 0.4)
  // The core's glow: layers in the disc's plane, each wider and fainter, so no hard edge, reading as light, not a ball
  // (one ellipse shaded to a dark rim reads as an opaque beige plate over the disc). The smallest is opaque and still
  // wider and taller than the hole's shadow
  for (let layer = 0; layer < 6; layer++) {
    const grow = 1 + layer * 0.5
    draw({ kind: 'circle', center: { hole: [0, 0] }, radius: part(0.45 * grow * GROWN), radiusY: part(0.4 * (1 + layer * 0.18) * GROWN), fill: '#fff3dc', fillOpacity: layer === 0 ? 1 : part(0.9 / (layer + 0.8)), color: '#fff3dc', width: 0, glow: layer === 0 ? 0.1 : 0, fade: 0.6 }, lasts)
  }
  // Rotation curve: what the visible matter would give (falling off past the bright middle) against the measured flat
  // one
  at(start + heard('missing', 'spin', 0.15), () => {
    // Visible matter as a core of radius CORE: speed sqrt(M(r) / r), M(r) ~ r^2 / (r^2 + CORE^2), fullest at CORE, then
    // falling as 1 / sqrt(r). The measured speed rises with it and stays
    const CORE = 1.8
    const speedSeen = r => 1.1 * Math.sqrt(2 * CORE * r / (r * r + CORE * CORE))
    const seen = []
    const measured = []
    for (let step = 0; step <= 40; step++) {
      const r = 0.25 + step * 0.25
      seen.push([part(r), part(speedSeen(r))])
      measured.push([part(r), part(r < CORE ? speedSeen(r) : speedSeen(CORE))])
    }
    draw({ kind: 'plot', box: [0.64, 0.075, 0.3, 0.2], x: [0, 10], y: [0, 1.3], series: [{ points: seen, color: SOFT }, { points: measured, color: GOLD }], xLabel: 'distance from the centre', yLabel: 'speed', labelSize: 0.022, plate: 0.6, fade: 0.4 }, lasts - (now() - start))
    caption('measured', lasts - (now() - start), { at: [0.86, 0.08], size: 0.022, font: 'unbounded', color: GOLD, fade: 0.4 })
    caption('from what we see', lasts - (now() - start), { at: [0.85, 0.205], size: 0.022, font: 'unbounded', color: SOFT, fade: 0.4 })
  })
  at(start + heard('missing', 'five', 0.62) - 0.2, () => {
    keep('As if they held *{about five times} the matter we see.', end - now(), { accent: GOLD })
  })
  wait(spoken + 0.6)
})

shot('missingw', () => {
  const start = now()
  const spoken = say('missingw')
  const end = start + spoken + 0.6
  const lasts = end + long('reading') + 0.6 - start
  status('idea', spoken + 0.4)
  // Unseen mass off the sheet along W, dashed since nobody has seen it: in the space round the hole, 2.9 size-8 radii
  // down from the dish's bottom, where the hole is, which at DISC_TILT stands it under the hole on the frame, clear of
  // the disc's near edge. Arrow and name are placed from it on the frame
  const below = { space: [0, 0, part(-2.9 * GROWN)] }
  const MASS = 0.8 * GROWN
  const fromMass = shift => ({ ...below, shift: shift.map(part) })
  at(start + heard('missingw', 'mass', 0.4) - 0.2, () => {
    draw({ kind: 'circle', center: below, radius: MASS, fill: W, fillOpacity: 0.14, color: W, width: 0.0022, dash: true, glow: 0.02, draw: 0.8, fade: 0.6 }, lasts - (now() - start))
    draw({ kind: 'line', points: [fromMass([0, 2.4 * GROWN]), fromMass([0, MASS + 0.08 * GROWN])], arrow: 'end', color: W, width: 0.005, draw: 0.5, fade: 0.4 }, lasts - (now() - start))
    caption('W', lasts - (now() - start), { at: fromMass([1.6 * GROWN, 1.4 * GROWN]), size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 'auto' })
  })
  at(start + heard('missingw', 'look', 0.85) - 0.6, () => {
    keep('Some of the missing mass along *{W}, out of sight?', end - now())
  })
  wait(spoken + 0.6)
})

shot('reading', () => {
  const start = now()
  const spoken = say('reading')
  const end = start + spoken + 1.2
  status('open', spoken + 0.4)
  // The three again, each a reading, none tested
  PUZZLES.forEach((text, row) => {
    at(start + heard('reading', 'reading', 0.3) + row * 0.3, () => {
      caption(`${text}: *{a reading}`, end - now(), { at: listAt(row), anchor: 'left', size: 0.03, font: 'unbounded', color: SOFT, accent: W, plate: 0.5, fade: 0.4 })
    })
  })
  at(start + heard('reading', 'tested', 0.85) - 0.6, () => {
    keep('Readings, not results. None of them tested.', end - now(), { accent: INK })
  })
  wait(spoken + 1.2)
})

leave()
