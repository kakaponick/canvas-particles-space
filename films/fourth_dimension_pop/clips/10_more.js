// The fourth dimension as popular science, clip 10 of films/fourth_dimension_pop/fourth_dimension_pop.json: what else W would explain, each said as a reading beside the known physics it reads: a body stretched thin falling into a hole, space growing between galaxies, galaxies spinning too fast for what we see.
// The narration sets the pace: LINES is what is said, say() marks where a line starts, and until a voice has
// spoken the lines each takes what its words would (input.lines and input.cues bring a voice's own seconds).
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
// The chapter's card on black; the picture comes up under its last CARD_FADE, and the first line follows at
// CARD. The breaks between chapters ran 4.2 s of silence, 2.8 s of it the card: too long for the operator, so
// the card is held 1.1 s and the picture comes up in 0.7 s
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

// Three puzzles, each in two lines: the known physics under KNOWN PHYSICS in gold, then the hypothesis's reading
// of it under HYPOTHESIS, W in red; the reading never offered as support for what general relativity or
// cosmology already explain. Each has a picture of its own, and the clip goes through black between them

// ---- the first picture: the well, and a body falling into it feet first ----
// Chapter 09's sheet seen from the side, the hole at the bottom of its well, matter winding in on it: flow A
// laid on the sheet, dimmer than chapter 09's so the falling body reads over it
const GRID = '#4de3ff'
const TILT = 66
const DEPTH = 5
const HOLE_Y = 0.68
const WHIRL = 0.7
film({
  fps: 60,
  seed: 10,
  warmup: 0,
  settings: {
    // The flat mode: the sheet's camera is gridTilt, which works only there
    threeD: false,
    fieldEnabled: false,
    lensingEnabled: false,
    // Stars on black, no nebula: its violet and pink read as stock space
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
    gridTilt: TILT,
    gridRide: 1,
    blackHoleSize: 8,
    blackHoleY: HOLE_Y,
    // Chapter 09's whirl at the same framing (its count swept there: 5000 read as matter winding in with the
    // grid through it), dimmed to WHIRL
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

// Where a point of the sheet stands on the screen, from the hole in hole radii (the sums of
// films/fourth_dimension/clips/02_well.js). `level` takes the point off the surface to a share of the well's depth:
// 0 the flat sheet, 1 the bottom, past 1 below it
const LONG = 1920
const SHORT = 1080
const dent = (away, edge) => {
  const x = away > edge ? edge / away : 1
  return (1 - Math.sqrt(Math.max(1 - x / (3 * Math.cos(Math.acos(-x) / 3)), 0))) * 2.3660254
}
function laySheet (tilt, radii, holeY, size = 8) {
  const SHADOW = size / 100 * SHORT
  const distance = 2.5 * LONG
  const sin = Math.sin(tilt * Math.PI / 180)
  const cos = Math.cos(tilt * Math.PI / 180)
  const down = (holeY - 0.5) * SHORT
  let throat = SHADOW
  let depth = 0
  let away = 0
  for (let round = 0; round < 3; round++) {
    depth = radii * throat
    away = (down * (distance + depth * cos) - distance * depth * sin) / Math.max(distance * cos + down * sin, distance * 0.05)
    if (round < 2) throat = SHADOW * Math.max(distance + depth * cos - away * sin, distance * 0.05) / distance
  }
  // `below`, when given, places the point that many hole radii along W from the flat sheet's plane instead of
  // on the surface: a point of the space round the hole, for aiming the camera at a body there
  return (across, toward, level, below) => {
    const x = across * throat
    const y = toward * throat + away
    const deep = below !== undefined ? below * throat : depth * (level ?? dent(Math.hypot(x, toward * throat), throat))
    const scale = distance / (distance + deep * cos - y * sin)
    return [x * scale / SHADOW, (down - (y * cos + deep * sin) * scale) / SHADOW]
  }
}
const part = value => +value.toFixed(4)
const onScreen = ([x, y]) => ({ hole: [part(x), part(y)] })
const side = laySheet(TILT, DEPTH, HOLE_Y)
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
  // W, the well's depth, down its middle
  at(start + 0.2, () => {
    draw({ kind: 'line', points: [onScreen(side(0, 0, 0.05)), onScreen(side(0, 0, 0.85))], arrow: 'end', color: W, width: 0.006, draw: 0.6, fade: 0.4 }, end - now())
    caption('W', end - now(), { at: onScreen(side(0.6, 0, 0.45)), size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 'auto' })
  })
  // "a few other puzzles": named down the left, one after another
  PUZZLES.forEach((text, row) => {
    at(start + heard('others', 'puzzles', 0.6) + row * 0.35, () => {
      caption(text, end - now(), { at: listAt(row), anchor: 'left', size: 0.032, font: 'unbounded', color: SOFT, fade: 0.4 })
    })
  })
  wait(spoken + 0.6)
})

// The body that falls is the five regular solids Kepler nested in 1596 to explain the spacing of the planets'
// orbits round the Sun, gravity's architecture as he read it, a reading that failed as this chapter's readings
// may. Here they are taken out of each other and laid in a line pointing at the hole, in his order by distance
// from the middle: the octahedron (his Mercury) nearest, then the icosahedron, the dodecahedron, the
// tetrahedron, and the cube (Jupiter and Saturn) farthest out.
// They fall in the space round the hole, in three dimensions: the well is a diagram of it, no path for a
// body, so on the known physics the well flattens into the hole's equator, a plane to see the depth by, and
// the solids stand above it. Every corner falls straight at the hole's middle from rest by Newton's law
// (r = r0 cos^2 e, t = k r0^1.5 (e + sin e cos e)), each on its own line through the middle, so the tide shows
// twice: inside each solid, which lengthens toward the hole and closes in across both other directions as
// its corners' lines converge (no law added for the squeeze), and along the line, whose nearest solid runs
// ahead and stretches most while the farthest has hardly started. The corners are places of the space round
// the hole (`space`), laid by the scene, so the camera can move: it comes down to the line, tips lower beside
// it and holds on the ground just outside the shadow, where each solid in turn is drawn out into a thread
// and goes in edge by edge (an edge fades as its nearer end reaches the shadow's edge). On the hypothesis
// line the well comes back, deep, and the camera draws back to it: in this picture the same pull would be
// the well. Measured as it falls, each solid is 2.4 (the nearest) to 3.6 (the farthest) times its length and
// a third of its width at its front when that front reaches the shadow
// The way the line comes in from, out of the hole's middle: to the left, a little toward the camera and up
// off the equator, so it stands in front of the hole and clear of the plane
const COME = (() => {
  const way = [-0.86, -0.3, 0.42]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
// The solid's own two directions across the fall: one level with the equator, one as near straight up as
// the fall allows
const LEVEL = (() => {
  const way = [COME[1], -COME[0], 0]
  const size = Math.hypot(...way)
  return way.map(value => value / size)
})()
const RISE = [COME[1] * LEVEL[2] - COME[2] * LEVEL[1], COME[2] * LEVEL[0] - COME[0] * LEVEL[2], COME[0] * LEVEL[1] - COME[1] * LEVEL[0]].map(value => -value)
// Each solid's reach (its corners' distance from its middle), the gap between two solids and where the
// nearest one's middle starts, in hole radii
const REACH = 0.42
const GAP = 0.25
const NEAREST = 3.9
// The film's seconds after the fall begins at which the nearest solid's front reaches the shadow: the fall
// keeps one pace, so the farthest goes in about 3.4 times as late, at the end of the hypothesis line
const FIRST_IN = 5.6
// Seconds the line keeps falling, without words, after each of its two lines is said
const HOLD = 2.6
const HOLDW = 2.4
// How long the well takes to flatten into the equator before the fall, and to come back for the hypothesis
const FLATTEN = 1.6
const DEEPEN = 2.2
const timeTo = (from, radius, k) => {
  const e = Math.acos(Math.sqrt(Math.min(radius / from, 1)))
  return k * from ** 1.5 * (e + Math.sin(e) * Math.cos(e))
}
const K = 1
const radiusAt = (from, t) => {
  const goal = t / (K * from ** 1.5)
  if (goal >= Math.PI / 2) return 0
  let low = 0
  let high = Math.PI / 2
  for (let round = 0; round < 40; round++) {
    const middle = (low + high) / 2
    if (middle + Math.sin(middle) * Math.cos(middle) < goal) low = middle
    else high = middle
  }
  return from * Math.cos((low + high) / 2) ** 2
}
// The fall's own seconds at a second of the film after it began
const fallTime = s => s * timeTo(NEAREST - REACH, 1, 1) / FIRST_IN
// The five solids' corners at a reach of 1, each joined to its nearest corners
const PHI = (1 + Math.sqrt(5)) / 2
const signs = (...axes) => {
  let out = [[]]
  for (const axis of axes) out = out.flatMap(head => (axis === 0 ? [0] : [axis, -axis]).map(value => [...head, value]))
  return out
}
const cycle = ([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]
const unit = corners => corners.map(corner => { const size = Math.hypot(...corner); return corner.map(value => value / size) })
const SOLIDS = {
  octahedron: unit(cycle([1, 0, 0]).flatMap(([a, b, c]) => signs(a, b, c))),
  icosahedron: unit(cycle([0, 1, PHI]).flatMap(([a, b, c]) => signs(a, b, c))),
  dodecahedron: unit([...signs(1, 1, 1), ...cycle([0, 1 / PHI, PHI]).flatMap(([a, b, c]) => signs(a, b, c))]),
  tetrahedron: unit([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]),
  cube: unit(signs(1, 1, 1))
}
const edgesOf = corners => {
  const apart = (a, b) => Math.hypot(...corners[a].map((value, k) => value - corners[b][k]))
  let least = Infinity
  for (let a = 0; a < corners.length; a++) for (let b = a + 1; b < corners.length; b++) least = Math.min(least, apart(a, b))
  const pairs = []
  for (let a = 0; a < corners.length; a++) for (let b = a + 1; b < corners.length; b++) if (apart(a, b) < least * 1.01) pairs.push([a, b])
  return pairs
}
// Kepler's order from the hole out, each turned about its three axes by its own degrees so it shows its
// depth, with its colour: the cube in the film's ink, the others in chapter 02's direction colours and the
// gold, which mean nothing else in this picture
const LINE = [
  ['octahedron', [35, 0, 20], GOLD],
  ['icosahedron', [0, 20, 32], Z],
  ['dodecahedron', [20, 31, 0], Y],
  ['tetrahedron', [10, 0, 25], X],
  ['cube', [0, 25, 15], INK]
]
const turned = ([x, y, z], [a, b, c]) => {
  const [ca, sa, cb, sb, cc, sc] = [a, b, c].flatMap(degrees => [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)])
  const y1 = y * ca - z * sa
  const z1 = y * sa + z * ca
  const x2 = x * cb + z1 * sb
  const z2 = -x * sb + z1 * cb
  return [x2 * cc - y1 * sc, x2 * sc + y1 * cc, z2]
}
// Every corner where it starts in the space round the hole (x, y as on the sheet, z up off the equator, in
// hole radii from the hole's middle), and every edge; the middles of the solids along the line
const corners = []
const edges = []
const middles = []
LINE.forEach(([name, turn, color], index) => {
  const middle = NEAREST + index * (2 * REACH + GAP)
  middles.push(middle)
  const first = corners.length
  const own = SOLIDS[name].map(corner => turned(corner, turn))
  for (const [across, along, up] of own) {
    corners.push([0, 1, 2].map(k => COME[k] * (middle + along * REACH) + LEVEL[k] * across * REACH + RISE[k] * up * REACH))
  }
  for (const [a, b] of edgesOf(own)) edges.push({ a: first + a, b: first + b, color, width: index === 4 ? 0.0034 : 0.003 })
})
// Where a point that started at `start` is at a second of the fall: on its own line through the hole's
// middle, at the radius Newton's fall from rest gives
const fallen = (start, t) => {
  const from = Math.hypot(...start)
  const share = radiusAt(from, t) / from
  return start.map(value => value * share)
}
// Where on the frame a point of the space round the hole is seen at zoom 1, in hole radii from the hole (the
// film's copy of the sheet's projection, at a tilt and a well depth): what the camera aims at
const seenAt = ([x, y, z], tilt, depth) => laySheet(tilt, depth, HOLE_Y)(x, y, undefined, depth - z)
let released = 0
let falls = 0
let drawBack = 0

shot('noodle', () => {
  const start = now()
  const spoken = say('noodle')
  const end = start + spoken + 0.6 + HOLD
  status('known', spoken + 0.4 + HOLD)
  // The diagram gives way to the space it draws: the well flattens into the hole's equator and the matter
  // winding down it goes
  meanwhile(() => { to({ gridDepth: 0, flowA: 0, gridSheet: 0.6 }, FLATTEN) })
  released = start + heard('noodle', 'Fall', 0.03) + 0.3
  // The line lives through this line and the next, and ends in the hole
  falls = end + long('noodlew') + 0.6 + HOLDW - released
  drawBack = end + heard('noodlew', 'well', 0.4) - 0.6 - released
  const rate = 24
  const steps = Math.ceil(falls * rate)
  const values = {}
  const keyed = name => { values[name] = values[name] ?? []; return values[name] }
  // The pull on the nearest solid and on the farthest, as long as the pull, 1 / r^2, toward the hole's
  // middle, drawn from a little over each solid
  const pull = radius => 18 / (radius * radius)
  const OVER = REACH + 0.3
  for (let step = 0; step <= steps; step++) {
    const s = falls * step / steps
    const second = +(released + s).toFixed(3)
    const t = fallTime(s)
    const radii = corners.map((corner, index) => {
      const place = fallen(corner, t)
      ;['x', 'y', 'z'].forEach((axis, k) => keyed('k' + index + axis).push([second, part(place[k]), 'linear']))
      return Math.hypot(...place)
    })
    // An edge fades out over the last 0.15 radii before its nearer end reaches the shadow's edge
    edges.forEach(({ a, b }, index) => {
      keyed('o' + index).push([second, part(Math.min(Math.max((Math.min(radii[a], radii[b]) - 1) / 0.15, 0), 1)), 'linear'])
    })
    for (const [name, middle] of [['f', middles[0]], ['h', middles[4]]]) {
      const radius = Math.max(radiusAt(middle, t), 1)
      const tip = Math.max(radius - pull(radius), 1)
      const over = OVER * radius / middle
      ;[['', radius], ['t', tip]].forEach(([end, along]) => {
        for (let k = 0; k < 3; k++) keyed(name + end + 'xyz'[k]).push([second, part(COME[k] * along + RISE[k] * over), 'linear'])
      })
    }
  }
  const place = index => ({ space: ['k' + index + 'x', 'k' + index + 'y', 'k' + index + 'z'] })
  at(released, () => {
    // The farthest solid first, so the nearer ones lie over it
    for (const [index, { a, b, color, width }] of [...edges.entries()].reverse()) {
      draw({ kind: 'line', points: [place(a), place(b)], color, width, opacity: 'o' + index, fade: 0.6, values }, falls)
    }
  })
  // The camera: wide while the line appears, then down beside it, tipping lower, to the ground just outside
  // the shadow, where it holds while the solids come in one after another; it draws back for the hypothesis
  // line. Each pose is the second, the zoom, the Sheet Tilt and the radius along the line it looks at
  const shots = [
    [0, 1, 66, 6],
    [1.2, 1, 66, 6],
    [4.6, 2.1, 72, 2.2],
    [9, 2.5, 76, 1.9],
    [drawBack, 2.5, 76, 1.9],
    [drawBack + DEEPEN, 1.15, 66, 3],
    [falls, 1.15, 66, 3]
  ]
  const ease = share => share * share * (3 - 2 * share)
  const poseAt = s => {
    let k = 1
    while (k < shots.length - 1 && shots[k][0] < s) k++
    const [s0, z0, t0, f0] = shots[k - 1]
    const [s1, z1, t1, f1] = shots[k]
    const share = ease(Math.min(Math.max((s - s0) / Math.max(s1 - s0, 0.001), 0), 1))
    return [z0 + (z1 - z0) * share, t0 + (t1 - t0) * share, f0 + (f1 - f0) * share]
  }
  // The well's depth as the camera's aim reads it: flat through the fall, coming back on the hypothesis line
  const depthAt = s => s < drawBack ? 0 : DEPTH * ease(Math.min((s - drawBack) / DEEPEN, 1))
  meanwhile(() => {
    until(released)
    const STEP = 0.4
    for (let s = STEP; s <= falls + 1e-6; s += STEP) {
      const [zoom, tilt, along] = poseAt(s)
      const [lookX, lookY] = seenAt(COME.map(value => value * along), tilt, depthAt(s))
      const reach = zoom > 1 ? Math.min((zoom - 1) / 0.6, 1) : 0
      // The point looked at stands where the hole did, at 0.68 of the frame's height: looking that far below
      // it, in radii that shrink as the zoom grows, sets it about a seventh of the frame above that
      to({ cameraZoom: part(zoom), gridTilt: part(tilt), cameraX: part(lookX * reach), cameraY: part((lookY - 1.8 / zoom) * reach) }, STEP, 'linear')
    }
  })
  // "your feet are pulled harder than your head": the two pulls in gold, the nearest solid's the longer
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
  // "the well itself, pulling you along W": the well comes back under the falling line as the camera draws
  // back, and W runs down its middle, the depth the hypothesis reads the pull as
  const deepens = released + drawBack
  at(deepens, () => { to({ gridDepth: DEPTH }, DEEPEN) })
  at(deepens + DEEPEN * 0.6, () => {
    draw({ kind: 'line', points: [{ space: [0, 0, DEPTH * 0.95] }, { space: [0, 0, 0.6] }], arrow: 'end', color: W, width: 0.006, draw: 0.6, fade: 0.4 }, end - now())
    caption('W', end - now(), { at: { space: [0, 0, DEPTH * 0.55], shift: [0.7, 0] }, size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 0.4 })
  })
  at(start + heard('noodlew', 'well', 0.4), () => {
    keep('The stretch would be the well, pulling along *{W}.', end - now())
  })
  wait(spoken + 0.6 + HOLDW)
})

// ---- the second picture: space growing between galaxies ----
// The sheet flat, square cells and no well, seen from the side, nothing on it but galaxies. The hole stays
// (hidden, it would take every place laid at it or on the sheet to its middle) but shrinks to a speck under the
// middle galaxy, and its well is flattened; the places below are given in radii of the hole as it was (size 8)
// and scaled by SCALE to the speck's. Space grows: the cells widen (Grid Spacing GROW times over the two lines) and
// the galaxies on the sheet move apart with them, each keeping its own size, as bound galaxies do. A galaxy is a
// small lit oval lying on the sheet, pale blue-white or warm, no violet
const FLAT_TILT = 62
const CELL = 3
const GROW = 1.7
// Places on the sheet, in hole radii from the middle, before the growth
const GALAXIES = [[0, 0], [-4.6, 2.2], [-2.1, -1.4], [-0.6, 3.6], [1.4, 0.8], [3.3, -1.8], [4.9, 2.9], [-3.9, -3.4], [2.6, 4.6], [0.3, -3.6], [-5.4, 0.2], [5.6, -0.5]]
const PAIR = [2, 4]
const SPECK = 1
const SCALE = 8 / SPECK

// A galaxy is drawn as its stars, points of light lying flat on the sheet (an oval with a shaded fill read as a
// cheap sticker, the operator's note): most are spirals, a few round ellipticals. A spiral has two arms, each a
// logarithmic spiral (pitch 17 degrees, as the Milky Way's arms) with its stars scattered about it, thinning and
// dimming outward, round a dense warm core; an elliptical is a warm ball of stars thinning as a Gaussian. The
// stars stand off the galaxy's place by `shift`, in the speck's radii, the disc turned in its own plane and
// foreshortened by the sheet's tilt; every star rides the galaxy's place as space grows and keeps its offset,
// as a bound galaxy does. Their scatter is the film's seeded chance, so the same film draws the same galaxies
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
  // The unresolved light: five nested faint ovals, so it falls off with no edge; a circle lying on the tipped
  // sheet is a level oval whatever the galaxy's own turn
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
  // the disc's own unresolved light, faint and flattened with it
  halo(0.8, '#b8ccff', 0.028)
  for (let arm = 0; arm < 2; arm++) {
    for (let count = 0; count < 120; count++) {
      // how far round the arm, its radius growing as e^(pitch t) from a tenth of the galaxy to its edge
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
  set({ cameraZoom: 1, cameraX: 0, cameraY: 0, flowA: 0, gridRings: 0, gridDepth: 0, gridTilt: FLAT_TILT, blackHoleY: 0.5, blackHoleSize: SPECK, gridCell: CELL, gridSheet: 0.45, gridSpan: 1.6, gridFade: 0.4 })
  hide('ring')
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
  // Two of them with the way between them, its length as space grows; gone before the next line's drawing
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

// The flat sheet as one slice of something that grows along W: the same patch of it drawn where it would be
// later, further along W and wider, the corners joined, W down the middle. The sums of the sheet laid flat
// (no well): a point of the plane lifted `level` hole radii down along W
const flat = laySheet(FLAT_TILT, 0, 0.5, SPECK)
const flatAt = (x, y, down) => {
  const [sx, sy] = flat(x * SCALE, y * SCALE, 0)
  // Down along W: the flat camera sees it as the depth of a well, sin of the tilt of it straight down the frame
  return [sx, sy - down * SCALE * Math.sin(FLAT_TILT * Math.PI / 180)]
}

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
        const points = corners.map(([x, y]) => onScreen(flatAt(x * PATCH * wide, y * PATCH * wide, down)))
        draw({ kind: 'line', points, close: true, color: index ? W : INK, width: index ? 0.0025 : 0.003, ...(index ? { dash: true } : {}), draw: 0.5, fade: 0.4 }, end - now())
      })
    })
    for (const [x, y] of corners) {
      const [last, wide] = slices[slices.length - 1].slice(0, 2)
      draw({ kind: 'line', points: [onScreen(flatAt(x * PATCH, y * PATCH, 0)), onScreen(flatAt(x * PATCH * wide, y * PATCH * wide, last))], color: W, width: 0.0016, opacity: 0.6, draw: 1, fade: 0.4 }, end - now())
    }
  })
  at(start + heard('growsw', 'stretching', 0.62) - 0.2, () => {
    draw({ kind: 'line', points: [onScreen(flatAt(0, 0, 0.2)), onScreen(flatAt(0, 0, 2.4))], arrow: 'end', color: W, width: 0.006, draw: 0.5, fade: 0.4 }, end - now())
    caption('W', end - now(), { at: onScreen(flatAt(0.8, 0, 1.6)), size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 0.4 })
    keep('The sheet would grow *{along W}.', end - now())
  })
  wait(spoken + 0.6)
})

// ---- the third picture: a galaxy spinning too fast for what we see ----
// A galaxy's disc lying on a sheet dented by it, seen from the side: flow A laid on the sheet, a wide band on
// circles (From = To) turning at one speed at every radius (Turn Falloff 1, a flat rotation curve), as galaxies
// are measured to turn; Kepler's 1.5 would have its outer part crawl. The hole stays hidden under a lit core.
// Flow A Count swept at this framing a second a step, 2500 / 4000 / 6000 / 9000: 2500 reads as streaks turning
// round the well with the sheet between them, from 4000 the disc is a solid carpet like a record
// Seen nearly from the side, so a mass under the sheet hangs clear below the disc: at 64 degrees it projected
// onto the disc's near edge and read as lying on it
const DISC_TILT = 76
const DISC_Y = 0.5
// The hole a speck at the galaxy's middle (at size 8 its shadow peeked out above the core), its well widened
// as many times as it shrank (Well Width), so the dish is as wide as the size-8 well; the lengths below are in
// radii of size 8, times GROWN for the speck's
const DISC_SIZE = 3
const GROWN = 8 / DISC_SIZE
// A galaxy dents the sheet into a shallow dish, not a black hole's throat: at depth 3 (size-8 radii) the throat
// hung under the disc and its core sat at the bottom like a ball below the galaxy (the operator's note)
const DISC_DEPTH = 1.2
const disc = laySheet(DISC_TILT, DISC_DEPTH * GROWN, DISC_Y, DISC_SIZE)
dip(() => {
  set({
    blackHoleSize: DISC_SIZE,
    gridWellWidth: GROWN,
    gridCell: 4,
    gridRings: 40,
    // 22 spokes, so none points at the camera or away from it: of 24, those two stood as one vertical line
    // through the hole, down the W arrow and through the dashed mass under it ("тут тоже артефакты", 8:34)
    gridSpokes: 22,
    gridDepth: +(DISC_DEPTH * GROWN).toFixed(3),
    gridTilt: DISC_TILT,
    blackHoleY: DISC_Y,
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
  // The galaxy's core: a soft glow flattened into the disc's plane, wider than the hole's shadow it covers, with
  // no hard edge, so it reads as light and not as a ball. One ellipse shaded to a dark rim was an opaque beige
  // plate over the disc (the operator, 8:34): the glow is layers, each wider and fainter, the smallest opaque
  // and still wider and taller than the hole's shadow
  for (let layer = 0; layer < 6; layer++) {
    const grow = 1 + layer * 0.5
    draw({ kind: 'circle', center: { hole: [0, 0] }, radius: part(0.45 * grow * GROWN), radiusY: part(0.4 * (1 + layer * 0.18) * GROWN), fill: '#fff3dc', fillOpacity: layer === 0 ? 1 : part(0.9 / (layer + 0.8)), color: '#fff3dc', width: 0, glow: layer === 0 ? 0.1 : 0, fade: 0.6 }, lasts)
  }
  // The speed of the disc at each distance: what the matter we see would give (it falls off past the bright
  // middle, as round a mass that is all inside) against what is measured (flat)
  at(start + heard('missing', 'spin', 0.15), () => {
    // The matter we see as a core of radius CORE: its speed sqrt(M(r) / r), M(r) ~ r^2 / (r^2 + CORE^2) (at its
    // fullest at the core's edge, then falling as 1 / sqrt(r)); the measured speed rises with it and stays there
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
  // A faint mass under the well, off the sheet, along W: dashed, since nobody has seen it
  // under the hole on the frame, clear of the disc's near edge, whatever the dish's depth
  const below = [disc(0, 0, 1)[0], disc(0, 0, 1)[1] - 2.8 * GROWN]
  const MASS = 0.8 * GROWN
  at(start + heard('missingw', 'mass', 0.4) - 0.2, () => {
    draw({ kind: 'circle', center: onScreen(below), radius: MASS, fill: W, fillOpacity: 0.14, color: W, width: 0.0022, dash: true, glow: 0.02, draw: 0.8, fade: 0.6 }, lasts - (now() - start))
    draw({ kind: 'line', points: [onScreen([below[0], below[1] + 2.4 * GROWN]), onScreen([below[0], below[1] + MASS + 0.08 * GROWN])], arrow: 'end', color: W, width: 0.005, draw: 0.5, fade: 0.4 }, lasts - (now() - start))
    caption('W', lasts - (now() - start), { at: onScreen([below[0] + 1.6 * GROWN, below[1] + 1.4 * GROWN]), size: 0.05, font: 'unbounded', color: W, fade: 0.4 })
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
