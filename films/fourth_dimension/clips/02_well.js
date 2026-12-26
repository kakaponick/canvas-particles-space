// The fourth dimension, clip 2 of films/fourth_dimension/fourth_dimension.json: the well.
// - A star collapses into a black hole under the title; our picture of one, seen straight on, tips into the textbook's:
//   a sheet of rings and spokes with a well, axes X, Y and W, its matter going down it. The camera goes down the well,
//   then rises: from above the depth is the rings crowding toward the centre, W the line from an outer circle to an
//   inner one. A flat creature of the sheet knows only that it slides inward; then the sheet gets its third dimension
//   back, a lattice of space, drawn inward into a fourth.
// - Hole to lattice is one move of one camera (cameraPitch). The sheet is drawn in rings (gridRings), particles lie on
//   it (gridRide); drawings are laid on it by { sheet } places, and in the space round the hole by { space }, which the
//   scene sees through its own camera.
// - The narration sets the pace, as in clip 1 (01_ladder.js says how).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/fourth_dimension/clips/02_well.js out.jpg - --input films/voice/fourth_dimension_lines.json
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, opening, drive, input */
const lines = input.lines ?? {}
const cues = input.cues ?? {}
const say = (name, guess) => { mark('say:' + name); return lines[name] ?? guess }
const heard = (name, word, guess) => cues[name]?.[word] ?? guess

const X = '#ffb347'
const Y = '#5dff9b'
const Z = '#4da3ff'
const W = '#ff3b5c'
const INK = '#eef2ff'
const GRID = '#4de3ff'

film({
  fps: 60,
  seed: 5,
  settings: {
    blackHoleSize: 8,
    numParticles: 40000,
    // Matter keeps most of gravity's speed and is swung round: a bright ring gathers round the shadow, as round a real
    // black hole
    gravityInertia: 0.92,
    orbitalStrength: 90,
    gravityStrength: 5,
    gravityReach: 8,
    baseSpeed: 0.03,
    trailIntensity: 0.08,
    baseBrightness: 1.1,
    nebula: 0.8,
    nebulaSize: 42,
    nebulaSparseness: 0.4,
    nebulaHydrogen: '#6a2cc0',
    nebulaOxygen: '#0f7a9a',
    nebulaStarlight: '#ff7ab8',
    starsBrightness: 1.6,
    starDensity: 0.22,
    ringDoppler: 0.6,
    ringGlow: 0.6,
    orbitSize: 4.2,
    orbitEccentricity: 0.55,
    orbitTrail: 5,
    orbitStarSize: 3,
    gridColor: GRID,
    gridCell: 4,
    gridDepth: 0,
    gridRings: 40,
    // The hole stands low under a tilted sheet: the field is born round it, so the well fills on every side, and the
    // camera circles it where it stands
    fieldAtHole: 1,
    gridSpokes: 24,
    // A disc of space round the well, as textbooks draw it: none of it lies under the hole
    gridSpan: 0.6,
    gridFade: 0.3,
    gridLatticeCell: 1.6,
    gridLatticeWarp: 0,
    gridLatticeLine: 2,
    cameraYaw: 0,
    cameraPitch: 0,
    cameraFloat: 0
  }
})
set({ fade: 0 })

// ---- a star, and what is left of it ----

// The star brightens this long under the first line and explodes as it ends. LATER: how far the opening's later moments
// move with the explosion
const COLLAPSE = 3.6
const LATER = COLLAPSE - 0.6
let holeSaid = 0
let holeSpoken = 0
// Until the blast: no hole, no field, a dim sky. The title waits in the dark as dust for the blast's light, in cold
// anamorphic glass: thin wide-set letters, long flares, colour fringes
set({
  blastBirth: 1, blackHoleFormed: 0, lensingFormed: 0, ringFormed: 0, skyLight: 0.35,
  titleText: 'THE FOURTH\nDIMENSION', title: 1, titleExit: 'Falls into the black hole',
  titleOffset: 0.22, titleSize: 0.8, titleWeight: 300, titleTracking: 0.3, titleGlow: 1.2, titleFlash: 3, titleCooling: 0.6,
  titleDust: 0.15, titlePush: 0, titleHalo: 1.8, titleHaloRadius: 22, titleStreak: 8, titleFringe: 4,
  glareRadius: 0.06, lightPower: 4, lightWidth: 0.004, dustThreshold: 0.65, dustBlow: 60, starFlare: 6,
  colorFlash: '#e6f4ff', colorLight: '#6fc8ff', colorDust: '#4f8fd6', colorTitle: '#d8f1ff',
  lensFringe: 3, letterbox: 0.11, vignette: 0.4, filmGrain: 0.04
})
shot('a star', () => {
  wait(0.6)
  const spoken = say('limit', 6.6)
  wait(Math.max(0, spoken + 0.25 - COLLAPSE))
})

shot('the fourth dimension', () => {
  const start = now()
  // The next line begins while the hole is taking the title
  holeSaid = start + COLLAPSE + 3.5
  at(holeSaid, () => { holeSpoken = say('hole', 8.8) })
  // The opening from this second: the star brightens and explodes, its light crosses the frame and lights the title,
  // the hole forms, rings and takes the title
  at(start + 0.2, () => { blast({ star: COLLAPSE - 0.2 }) })
  at(start + COLLAPSE, () => {
    meanwhile(() => { to({ skyLight: 1 }, 1.5) })
    to({ titlePush: 0.1 }, 4.7, 'out')
  })
  at(start + 1 + LATER, () => { to({ lensingFormed: 1 }, 0.95) })
  at(start + 1.3 + LATER, () => { to({ blackHoleFormed: 1 }, 0.45, 'out') })
  at(start + 1.4 + LATER, () => { to({ ringFormed: 1 }, 0.5) })
  at(start + 1.75 + LATER, () => { ringdown() })
  at(start + 2.9 + LATER, () => { to({ titleLeave: 1 }, 2.4, 'linear') })
  wait(5.8 + LATER)
  // The anamorphic fringe leaves with the opening: the grid and lattice to come are drawings, their lines single to the
  // frame's corners
  meanwhile(() => { to({ lensFringe: 0 }, 1.5) })
})

shot('a black hole', () => {
  // Stars only once the fringe is gone, so their traces are single lines
  at(now() + 1.5, () => { set({ orbitCount: 7 }) })
  const end = holeSaid + (lines.hole ?? 8.8) + 0.8
  meanwhile(() => { to({ cameraZoom: 1.7 }, end - now()) })
  const label = (word, guess, text, place) => {
    const from = Math.max(now(), holeSaid + heard('hole', word, guess))
    at(from, () => { caption(text, end - from, { size: 0.03, font: 'unbounded', color: INK, ...place }) })
  }
  label('shadow', 4.3, 'a shadow', { at: 'hole', angle: 205 })
  label('ring', 5.6, 'a ring of light', { at: 'hole', angle: 25 })
  label('sky', 7.4, 'a sky bent around it', { at: 'einstein', angle: 140 })
  wait(end - now())
})

// Seconds that come out of the narration: a caption or drawing left no time is skipped
const cap = (text, seconds, look) => { if (seconds > 0.15) caption(text, seconds, look) }
const sketch = (shape, seconds) => { if (seconds > 0.15) draw(shape, seconds) }

// ---- the clip's own tracks, which the camera and the drawings on the sheet follow ----

const EASES = { ease: share => share * share * (3 - 2 * share), out: share => 1 - (1 - share) ** 3, in: share => share ** 3 }
// A number that moves along the clip: [[second, value, how it arrives], ...], held before and after
const track = keys => second => {
  if (second <= keys[0][0]) return keys[0][1]
  for (let index = 1; index < keys.length; index++) {
    const [until, value, how = 'ease'] = keys[index]
    if (second > until) continue
    const [from, before] = keys[index - 1]
    return until === from ? value : before + (value - before) * EASES[how]((second - from) / (until - from))
  }
  return keys[keys.length - 1][1]
}

// ---- the textbook picture, and the camera that goes over it ----

// One camera move from here to the lattice (the picture tips into the textbook well, goes down it, rises, nods, comes
// down beside a creature of the sheet), so every line's seconds are worked out first; camera, well depth and hole place
// follow them
const long = (name, guess) => lines[name] ?? guess
const SHEET = now()
let second = SHEET
const beat = (name, guess, rest) => { const from = second; second += long(name, guess) + rest; return from }
const tTextbook = beat('textbook', 7.7, 1.3)
const tAxes = beat('axes', 8.8, 0.9)
const tLiterally = beat('literally', 5.1, 0.8)
const tDown = beat('down', 4.8, 1)
const tRise = second
const RISE = 5.4
const riseAt = tRise + heard('rise', 'rise', 2.1) - 0.3
second = Math.max(tRise + long('rise', 5.1) + 0.5, riseAt + RISE + 0.3)
const tVanished = beat('vanished', 10.5, 0.9)
const tCircle = beat('circle', 12.3, 0.8)
const tCreature = beat('creature', 14.6, 0.9)
const tWe = second

const TIP = 4.8
const tipAt = tTextbook + heard('textbook', 'sheet', 4.7) - 1.6
const wellAt = tTextbook + heard('textbook', 'well', 6.8) - 0.7
const nodAt = tVanished + heard('vanished', 'ring', 4.6) - 0.5
const nodBack = tVanished + heard('vanished', 'above', 7.6) - 0.4
const lookAt = tCreature + heard('creature', 'look', 6.4) - 0.6
const slideAt = tCreature + heard('creature', 'slides', 12.7) - 0.5
const FLAT = 1.4

// The camera's elevation: 0 straight over the sheet, below 0 down beside it
const pitch = track([
  [SHEET, 0], [tipAt, 0], [tipAt + TIP, -68], [riseAt, -68], [riseAt + RISE, 0],
  [nodAt, 0], [nodAt + 1.8, -44], [nodBack, -44], [nodBack + 2.2, 0],
  [lookAt, 0], [lookAt + 3, -64], [slideAt, -64], [slideAt + 3.2, -54], [tWe, -54], [tWe + FLAT, 0]
])
const depth = track([
  [SHEET, 0], [wellAt, 0], [wellAt + 2.8, 6, 'out'], [tDown, 6], [tDown + 3.4, 10],
  [riseAt, 10], [riseAt + RISE, 6], [tWe, 6], [tWe + FLAT, 0]
])
const holeY = track([
  [SHEET, 0.5], [tipAt, 0.5], [tipAt + TIP, 0.7], [tDown, 0.7], [tDown + 3.4, 0.6], [riseAt, 0.6], [riseAt + RISE, 0.5],
  [nodAt, 0.5], [nodAt + 1.8, 0.6], [nodBack, 0.6], [nodBack + 2.2, 0.5],
  [lookAt, 0.5], [lookAt + 3, 0.68], [tWe, 0.68], [tWe + FLAT, 0.5]
])
meanwhile(() => {
  drive({ cameraPitch: s => pitch(SHEET + s), gridDepth: s => depth(SHEET + s), blackHoleY: s => holeY(SHEET + s) }, tWe + FLAT - SHEET)
})

const part = value => +value.toFixed(4)
// A sheet point as [film place, values it reads]. across, toward: the well's radii from the hole, right and toward the
// camera. Without level, on the drawn surface ({ sheet }); with it, in space round the hole ({ space }), that share of
// the depth down from the flat sheet (0 its height, 1 the bottom), following depth's track from `born`. `name`: its
// height's key in the values
const placeOf = ([across, toward, level], born, name) => level === undefined
  ? [{ sheet: [across, -toward] }, {}]
  : [{ space: [across, -toward, name] }, { [name]: s => part(depth(born + s) * (1 - level)) }]
const withValues = values => Object.keys(values).length ? { values } : {}
// A line between two points of the sheet that stays on it as the camera moves
function onSheet (from, to, look, seconds) {
  const born = now()
  const [a, aValues] = placeOf(from, born, 'az')
  const [b, bValues] = placeOf(to, born, 'bz')
  sketch({ kind: 'line', points: [a, b], ...look, ...withValues({ ...aValues, ...bValues }) }, seconds)
}

// Matter on the sheet (Particles on Sheet): an equatorial disc that Viscosity winds in to the ISCO, a ring on the
// throat's wall, then down the wall into the shadow, as gas round a real hole. It reaches over the sheet. Short trails:
// a tilting camera moves every particle, and long trails draw that as rain. All equally wide and bright, and dim, so
// the sheet's lines show through
const WHIRL = {
  gridRideOrbit: 1, fieldViscosity: 0.04, gravityStrength: 4, gravityReach: 12, trailIntensity: 0.5,
  depthFade: 0, minOpacity: 0.1, particleSize: 2, particleSizeMin: 2, baseBrightness: 0.6
}
// Matter with nothing to swing it round: born at rest, it goes straight in along the spokes; a thick Viscosity takes
// the turn from what still circles
const INFALL = { gridRideOrbit: 0, fieldViscosity: 0.2, gravityStrength: 6, trailIntensity: 0.05, minOpacity: 0.2, baseBrightness: 0.5 }

shot('the textbook well', () => {
  const spoken = say('textbook', 7.7)
  // The textbook's picture has no lens; its matter moves onto the sheet particle by particle
  set({ orbitCount: 0 })
  meanwhile(() => { to({ lensingFormed: 0, cameraZoom: 1, gridRide: 1, ...WHIRL }, 1.5) })
  at(SHEET + 1.5, () => { set({ lensingEnabled: false }) })
  at(tipAt + 0.3, () => { to({ gridSheet: 0.85 }, 1.8) })
  wait(spoken + 1.3)
})

// The far end of the two axes that lie in the sheet, and the two ends of the third, down the middle of the well
const X_TIP = [3.6, 0, 0]
const Y_TIP = [-1.5, -3.6, 0]
const W_TOP = [0, 0, 0]
const W_TIP = [0, 0, 0.8]

shot('X, Y and W', () => {
  const spoken = say('axes', 8.8)
  const lettersEnd = tDown - 0.3
  const axesEnd = riseAt + RISE + 0.6
  // A word beside a point of the sheet, `shift` from it on the frame in hole radii
  const word = (text, point, shift, seconds, look) => {
    const [place, values] = placeOf(point, now(), 'z')
    cap(text, seconds, { at: { ...place, shift }, ...withValues(values), ...look })
  }
  const letter = (text, color, tip, shift) => word(text, tip, shift, lettersEnd - now(), { size: 0.034, font: 'unbounded', color, fade: 0.4 })
  at(tAxes + heard('axes', 'x', 1.4), () => {
    onSheet(W_TOP, X_TIP, { arrow: 'end', color: X, width: 0.006, draw: 0.5, fade: 0.5 }, axesEnd - now())
    letter('X', X, X_TIP, [0.6, 0])
  })
  at(tAxes + heard('axes', 'y', 2.6), () => {
    onSheet(W_TOP, Y_TIP, { arrow: 'end', color: Y, width: 0.006, draw: 0.5, fade: 0.5 }, axesEnd - now())
    letter('Y', Y, Y_TIP, [-0.6, 0.25])
  })
  at(tAxes + heard('axes', 'y', 2.6) + 1.1, () => {
    word('space', [1.6, -2.4, 0], [0, 0.5], 2.6, { size: 0.03, font: 'noto', color: '#c9d4f0' })
  })
  at(tAxes + heard('axes', 'w', 6.6), () => {
    onSheet(W_TOP, W_TIP, { arrow: 'end', color: W, width: 0.016, opacity: 0.22, draw: 0.9, fade: 0.5 }, axesEnd - now())
    onSheet(W_TOP, W_TIP, { arrow: 'end', color: W, width: 0.0065, draw: 0.9, fade: 0.5 }, axesEnd - now())
    word('*{W}  gravity', [0, 0, 0.45], [-2.5, 0], lettersEnd - now(), { size: 0.034, font: 'unbounded', accent: W, fade: 0.4, plate: 'auto' })
  })
  wait(spoken + 0.9)
})

shot('taken literally', () => {
  const spoken = say('literally', 5.1)
  // "Literally": the well is where things go, so more of the disc loses its turn and plunges
  meanwhile(() => { to({ fieldViscosity: 0.1, gridRideOrbit: 0.7, baseBrightness: 0.8 }, spoken) })
  cap('*{W}: not a picture, a direction', spoken + 0.3, { at: [0.5, 0.86], size: 0.036, font: 'unbounded', accent: W, plate: 0.6 })
  wait(spoken + 0.8)
})

shot('down into what?', () => {
  const spoken = say('down', 4.8)
  // Down the well the sheet leaves by the top of the frame, and under the hole is nothing
  at(tDown + heard('down', 'down', 1.9) + 1.2, () => {
    const rest = riseAt - now()
    sketch({ kind: 'line', points: [{ hole: [0, -1.25] }, { hole: [0, -2.9] }], arrow: 'end', color: W, width: 0.0065, dash: true, draw: 0.8, fade: 0.4 }, rest)
    cap('?', rest, { at: { hole: [0.8, -2.4] }, size: 0.07, font: 'unbounded', color: W, fade: 0.4 })
  })
  wait(spoken + 1)
})

// ---- the switch: from above ----

shot('rise above the sheet', () => {
  say('rise', 5.1)
  meanwhile(() => { to({ fieldViscosity: WHIRL.fieldViscosity, gridRideOrbit: WHIRL.gridRideOrbit, baseBrightness: WHIRL.baseBrightness }, 3) })
  wait(tVanished - now())
})

// W again: down the well's wall, from above the line between the outer and inner circle. Seen from straight above, the
// flat sheet is nearer the camera than the hole by the well's depth, so drawn larger: at depth 6 the outer circle at
// 2.5 radii is 4.4 hole radii across on the frame, inside the letterbox; at 4 it runs off top and bottom
const R_OUT = 2.5
const R_IN = 1.08
const WALL_PIECES = 14
function wall (seconds) {
  // Short pieces near the well, where the sheet turns down
  const radius = index => R_IN + (R_OUT - R_IN) * (1 - index / WALL_PIECES) ** 2
  for (let index = 0; index < WALL_PIECES; index++) {
    const late = index * 0.07
    at(now() + late, () => {
      onSheet([-radius(index), 0], [-radius(index + 1), 0], { color: W, width: 0.0075, fade: 0.25 }, seconds - late)
    })
  }
}

shot('its depth is not gone', () => {
  const spoken = say('vanished', 10.5)
  // "Each ring is one step down": the camera nods to the well and comes back
  at(nodAt + 0.2, () => {
    wall(tCreature - 0.4 - now())
    cap('one ring: one step down *{W}', nodBack - now(), { at: [0.5, 0.86], size: 0.036, font: 'unbounded', accent: W, plate: 0.6 })
  })
  at(nodBack + 1.6, () => {
    cap('from above, the steps crowd *{inward}', tCircle - 0.3 - now(), { at: [0.5, 0.86], size: 0.036, font: 'unbounded', accent: W, plate: 0.6 })
  })
  wait(spoken + 0.9)
})

// Clip 1's hypercube drawn small, for the rhyme: a cube inside a cube, the fourth edges red
const ASPECT = 9 / 16
const drawing = (centre, size) => ([x, y, z]) => {
  const across = x * Math.cos(0.52) + z * Math.sin(0.52)
  const away = z * Math.cos(0.52) - x * Math.sin(0.52)
  const up = y * Math.cos(0.34) + away * Math.sin(0.34)
  return [+(centre[0] + size * across * ASPECT).toFixed(5), +(centre[1] - size * up).toFixed(5)]
}
function hypercube (centre, size, seconds) {
  const place = drawing(centre, size)
  const inner = 0.42
  for (let index = 0; index < 8; index++) {
    const from = [index & 1, (index >> 1) & 1, (index >> 2) & 1].map(value => value - 0.5)
    for (let way = 0; way < 3; way++) {
      if (from[way] > 0) continue
      const to = from.map((value, each) => each === way ? 0.5 : value)
      for (const scale of [1, inner]) {
        sketch({ kind: 'line', points: [place(from.map(value => value * scale)), place(to.map(value => value * scale))], color: [X, Y, Z][way], width: 0.003, draw: 0.8, fade: 0.4 }, seconds)
      }
    }
    sketch({ kind: 'line', points: [place(from), place(from.map(value => value * inner))], color: W, width: 0.0045, draw: 0.8, fade: 0.4 }, seconds)
  }
}

// A ring of the sheet at a radius, as a closed line of its places, so it lies where the sheet does
const ring = radius => Array.from({ length: 72 }, (_, index) => {
  const turn = index * Math.PI / 36
  return { sheet: [part(radius * Math.cos(turn)), part(radius * Math.sin(turn))] }
})

shot('a circle inside a circle', () => {
  const spoken = say('circle', 12.3)
  const end = tCreature - 0.4
  at(tCircle + heard('circle', 'inward', 3.5) - 0.4, () => { to(INFALL, 2) })
  at(tCircle + heard('circle', 'circle', 5.1), () => {
    sketch({ kind: 'line', close: true, smooth: true, points: ring(R_OUT), color: INK, width: 0.004, draw: 0.9, fade: 0.4 }, end - now())
  })
  at(tCircle + heard('circle', 'circle', 5.1) + 0.8, () => {
    sketch({ kind: 'line', close: true, smooth: true, points: ring(R_IN), color: INK, width: 0.004, draw: 0.7, fade: 0.4 }, end - now())
  })
  at(tCircle + heard('circle', 'w', 7.2), () => {
    cap('W', end - now(), { at: { sheet: [part(-(R_OUT + R_IN) / 2), 0], shift: [0, 0.75] }, size: 0.04, font: 'unbounded', color: W, fade: 0.4, plate: 'auto' })
  })
  at(tCircle + heard('circle', 'cube', 10.6) - 0.8, () => { hypercube([0.87, 0.5], 0.19, end - now()) })
  wait(spoken + 0.8)
})

// ---- the flat creature ----

shot('a flat creature', () => {
  const spoken = say('creature', 14.6)
  const end = tWe + 0.4
  const creature = '#ffd27a'
  // The creature's angle round the well, radians: in front, to the right
  const way = 0.5
  // At 3 radii it is inside the frame from above; at 5 the nearer camera puts it on the letterbox
  const out = track([[tCreature, 3], [slideAt, 3], [slideAt + 3, 1.02, 'in']])
  meanwhile(() => { to({ ...WHIRL, baseBrightness: 0.5 }, 2) })
  at(tCreature + 1.2, () => {
    const born = now()
    // The creature's sheet place: x across, y away from the camera
    const values = { x: s => part(out(born + s) * Math.cos(way)), y: s => part(-out(born + s) * Math.sin(way)) }
    sketch({ kind: 'circle', center: { sheet: ['x', 'y'] }, radius: 0.2, fill: creature, color: creature, fade: 0.5, values }, end - born)
    cap('a flat creature', lookAt - 0.2 - born, { at: { sheet: ['x', 'y'], shift: [2, -0.7] }, values, size: 0.028, font: 'unbounded', color: creature })
  })
  // "It cannot look down into the well": we can, so the camera comes down beside it
  at(lookAt + 3.2, () => {
    // A voice that goes straight on to the next sentence leaves no time to read this caption
    if (slideAt - 0.2 - now() > 1.2) cap('what it cannot see', slideAt - 0.2 - now(), { at: [0.5, 0.86], size: 0.034, font: 'unbounded', color: INK, plate: 0.6 })
  })
  // Everything slides the same way, and the matter of the sheet hardest of all
  at(slideAt, () => { to({ gravityStrength: 7, fieldViscosity: 0.1, baseBrightness: 0.8 }, 2.6) })
  wait(spoken + 0.9)
})

// ---- the switch: one dimension up ----

// Falling in space: straight in from every side; a slow drift of the field brings new matter
const FALLING = { orbitalStrength: 0, gravityInertia: 0.5, gravityStrength: 7, gravityReach: 18, baseSpeed: 0.007, baseBrightness: 1.3, trailIntensity: 0.06 }

shot('we are that creature', () => {
  const spoken = say('we', 4.4)
  meanwhile(() => { to({ gridSheet: 0, gravityStrength: 6 }, FLAT) })
  // By now the hole has taken every particle, and each came back at the field's far end: one cloud, seen from the side.
  // So nearly all are let go and made anew, at every depth, while the picture is all but empty
  at(tWe + FLAT, () => { set({ gridRide: 0, numParticles: 500, baseBrightness: 0 }) })
  at(tWe + FLAT + 0.04, () => { set({ numParticles: 30000 }) })
  at(Math.max(tWe + heard('we', 'three', 3) - 1.3, tWe + FLAT + 0.05), () => {
    // The camera's swing is a cut for the trails: streaked, every particle near the hole would cross the frame
    set({ cameraCutTurn: 0, depthFade: 1, minOpacity: 0.02, particleSize: 3, particleSizeMin: 0.3 })
    // Matter falls toward the hole from every side, along the lines the lattice is about to be drawn in by
    to({ cameraYaw: 30, cameraPitch: 16, cameraFloat: 0.3, gridLattice: 1, ...FALLING }, 2.8)
    at(now() + 0.2, () => { set({ cameraCutTurn: 0.35 }) })
  })
  wait(Math.max(spoken + 0.9, FLAT + 3))
})

shot('falls into a fourth', () => {
  const start = now()
  const spoken = say('falls', 4.2)
  at(start + heard('falls', 'falls', 1.6) - 0.2, () => { to({ gridLatticeWarp: 10 }, 3.4) })
  meanwhile(() => { to({ cameraYaw: 52 }, spoken + 1.4) })
  at(start + heard('falls', 'falls', 1.6) + 0.9, () => {
    cap('*{W}  the fourth dimension', spoken + 1.2 - heard('falls', 'falls', 1.6) - 0.9, { at: [0.5, 0.84], size: 0.04, font: 'unbounded', accent: W })
  })
  wait(spoken + 1.4)
})

shot('inward, everywhere', () => {
  const start = now()
  const spoken = say('everywhere', 10.5)
  set({ lensingEnabled: true })
  meanwhile(() => { to({ lensingFormed: 1 }, 2) })
  meanwhile(() => { to({ cameraYaw: 128, cameraPitch: 26, cameraMoveIn: 3.5 }, spoken + 1) })
  at(start + heard('everywhere', 'inward', 4.4), () => {
    cap('it points *{inward}', 2.2, { at: [0.5, 0.84], size: 0.05, font: 'unbounded', accent: W })
  })
  at(start + heard('everywhere', 'star', 6.2), () => {
    cap('toward every star\ntoward every planet\ntoward the ground beneath your feet', start + spoken + 0.8 - now(), {
      at: [0.5, 0.8], size: 0.034, font: 'noto', color: INK, plate: 0.7, reveal: 'lines', revealOver: heard('everywhere', 'ground', 8.9) - heard('everywhere', 'star', 6.2) + 0.3
    })
  })
  wait(spoken + 1)
})

shot('weight', () => {
  const start = now()
  const spoken = say('weight', 4.6)
  // Nothing is fired: a hole at rest sends out no wave
  meanwhile(() => { to({ gravityStrength: 11, baseBrightness: 1.8 }, 2.2) })
  meanwhile(() => { to({ cameraMoveIn: 6.5, cameraYaw: 150 }, spoken + 2.4, 'in') })
  at(start + heard('weight', 'weight', 3.9) - 0.2, () => {
    cap('you call it *{weight}', spoken + 2.2 - heard('weight', 'weight', 3.9), { at: [0.5, 0.84], size: 0.055, font: 'unbounded', accent: W })
  })
  wait(spoken + 2.4)
})
