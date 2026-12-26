// The fourth dimension as popular science, clip 7 of films/fourth_dimension_pop/fourth_dimension_pop.json: a flat
// creature in the sheet calls what it cannot see gravity, and we may be that creature.
// - The narration sets the pace: LINES is what is said, say() marks a line's start; input.lines and input.cues bring a
//   voice's seconds, until then a line takes what its words would.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/fourth_dimension_pop/clips/07_creature.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, hide */
const LINES = {
  lives: 'Imagine a creature that lives in this sheet. It is completely flat. It can move along X, and along Y, and that is all.',
  blind: 'It cannot see the well. It cannot even imagine down. It just notices something odd: everything it drops slides toward the same spot.',
  word: 'So it invents a word for that. It calls it gravity.',
  us: 'Now the same story, one step up. We might be that creature. Our sheet just has three dimensions instead of two.',
  chair: 'And the well we cannot see would drop into a fourth. You cannot point at it. But if it is there, that is what you feel right now, pressing you into your chair.'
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

// The matter is flows from the first frame, the particle field off. Seen from straight above, a flow on the sheet
// slides along the spokes toward the hole, nothing swinging it round, lit brighter once the creature drops something.
// It is born near the hole only: born 9 to 15 radii out it is a grey speckle over the frame, video noise with nothing
// sliding in. Count swept at this framing (from above, depth 4, lit 1.4): 3000 is sparse specks, 6000 streaks along the
// spokes with the rings clear, 12000 a veil over the rings
const SLIDE = { flowACount: 6000, flowAFrom: 5, flowATo: 0.9, flowASpread: 3, flowASwirl: 0, flowALife: 5, flowATrail: 0.6, flowASize: 1.2, flowAThick: 0, flowAColor: '#cfe6ff' }
// Falling in space: three flows tipped 60 degrees apart, thick slabs filling a ball round the hole with strokes all
// pointing at it; being lines in the scene, a turning camera shows their depth without rain. Band and count swept:
// - From 10, Spread 7: the near matter streaks the frame as a starburst
// - 5.5, 3: inside the lattice's ball, but the outer strokes rake the frame's sides grey once the camera turns
// - 4.5, 1.5: round the ball, which hides what falls inside 1.9 radii
// - 2500 a flow reads as matter falling in, 5000 crowds the lattice out
const FALL = { From: 4.5, To: 0.9, Spread: 1.5, Swirl: 0, Life: 6, Trail: 0.4, Size: 1.2, Thick: 0.5, Bell: 1, Color: '#d8e4ff' }
const FALLING_LIGHT = 0.8
// The falling matter at the end of "chair": fine strokes falling in round the ball, no rain
const CHAIR_LIGHT = 0.6
const CHAIR_TRAIL = 0.3
// Sparse and big-celled, to read as cells, not a scribble: at 0.6, with cells of 1 radius pulled in at 8, a tangle with
// knots at the hole
const LATTICE = 0.38
// Seconds into the 2.8 s ease off the sheet's axis when the lattice starts up, the sheet still fading: no blurred cross
// and no stretch of the ball alone on black
const LATTICE_IN = 0.7
// The mass is the black hole with its ring, as in chapters 05 and 06 (the operator's choice over a drawn yellow ball).
// What slides in stops EDGE radii out, past the ring
const EDGE = 1.1
const falling = (flow, count, tilt, node) => ({
  ...Object.fromEntries(Object.entries(FALL).map(([key, value]) => ['flow' + flow + key, value])),
  ['flow' + flow + 'Count']: count,
  ['flow' + flow + 'Tilt']: tilt,
  ['flow' + flow + 'Node']: node
})
const FALLING_COUNT = 2500

film({
  fps: 60,
  seed: 7,
  settings: {
    blackHoleSize: 8,
    fieldEnabled: false,
    lensingEnabled: false,
    lensingFormed: 0,
    starsBrightness: 1.2,
    starDensity: 0.2,
    gridColor: '#4de3ff',
    gridSheet: 0.85,
    gridDepth: 4,
    gridRings: 40,
    gridSpokes: 24,
    gridSpan: 0.6,
    gridFade: 0.3,
    gridRide: 1,
    // A ball of cells seen from outside: the near half drawn too, fading toward the camera, the far half dimmed, so the
    // turn shows cells at their depths sliding past one another
    gridLatticeCell: 2.2,
    gridLatticeWarp: 0,
    gridLatticeLine: 2.4,
    // Swept at the frame of "chair" (yaw 20, pitch 32, 2 radii in): cells of 1.6 four out cross in a tangle, 2.2 three
    // out reads as cubes, 2.8 is too few lines to make a space
    gridLatticeReach: 3,
    gridLatticeNear: 0.85,
    gridLatticeNearEdge: 0.4,
    gridLatticeFar: 0.25,
    threeDFrontDepth: 2,
    cameraYaw: 0,
    cameraPitch: 0,
    cameraFloat: 0,
    ...SLIDE,
    flowA: 0.8,
    ...falling('B', FALLING_COUNT, 60, 0),
    ...falling('C', FALLING_COUNT, 120, 0)
  }
})
chapter('07', 'THE FLAT CREATURE')


// The creature's place, hole radii: out on the sheet right of the well
const HOME = [5, 2]
// Pale silver: apart from the axes' orange and green and the cyan sheet, and no lilac, the stock colour of generated
// pictures
const CREATURE = '#e3e8ef'
const near = (dx, dy) => ({ hole: [HOME[0] + dx, HOME[1] + dy] })
const creature = seconds => {
  draw({ kind: 'circle', center: near(0, 0), radius: 0.55, fill: CREATURE, color: CREATURE, fade: 0.5 }, seconds)
  draw({ kind: 'circle', center: near(-0.18, 0.15), radius: 0.09, fill: '#101830', color: '#101830', fade: 0.5 }, seconds)
  draw({ kind: 'circle', center: near(0.18, 0.15), radius: 0.09, fill: '#101830', color: '#101830', fade: 0.5 }, seconds)
}
const part = value => +value.toFixed(3)
// Where a thing let go at [x, y] ends its slide: the hole's edge, on its spoke
const spoke = (x, y) => { const k = (EDGE + 0.2) / Math.hypot(x, y); return [part(x * k), part(y * k)] }
const SLIDE_SECONDS = 1.4
// The flat picture lasts until just before the line that leaves it says three
let flatEnd = 0

shot('lives', () => {
  const start = now()
  const spoken = say('lives')
  flatEnd = start + spoken + 0.6 + long('blind') + 0.6 + long('word') + 0.6 + heard('us', 'three', 0.8) - 1
  const axesEnd = start + spoken + 0.6 + long('blind')
  at(start + heard('lives', 'creature', 0.12), () => {
    creature(flatEnd - now())
    caption('a flat creature', heard('lives', 'X', 0.6) - heard('lives', 'creature', 0.12), { at: near(0, -1.3), size: 0.028, font: 'unbounded', color: CREATURE, fade: 0.4 })
  })
  at(start + heard('lives', 'X', 0.62), () => {
    draw({ kind: 'line', points: [near(0.8, 0), near(2.4, 0)], arrow: 'end', color: X, width: 0.006, draw: 0.5, fade: 0.5 }, axesEnd - now())
    caption('X', axesEnd - now(), { at: near(2.8, 0), size: 0.034, font: 'unbounded', color: X, fade: 0.4 })
  })
  at(start + heard('lives', 'Y', 0.78), () => {
    draw({ kind: 'line', points: [near(0, 0.8), near(0, 3)], arrow: 'end', color: Y, width: 0.006, draw: 0.5, fade: 0.5 }, axesEnd - now())
    caption('Y', axesEnd - now(), { at: near(0, 3.5), size: 0.034, font: 'unbounded', color: Y, fade: 0.4 })
  })
  at(start + heard('lives', 'all', 0.95), () => {
    // Held into the next line: to this line's end alone it is up 1.2 s, too short to read
    caption('2 directions, no more', start + spoken + 0.6 - now() + 2, { at: [0.5, 0.12], size: 0.03, font: 'unbounded', color: INK, fade: 0.4 })
  })
  wait(spoken + 0.6)
})

shot('blind', () => {
  const start = now()
  const spoken = say('blind')
  const end = start + spoken + 0.6
  // It cannot look down: under it the well is only the rings crowding inward
  at(start + heard('blind', 'see', 0.12), () => {
    caption('?', end - now() + long('word') * 0.4, { at: near(-1.1, 1.0), size: 0.07, font: 'unbounded', color: INK, fade: 0.4 })
  })
  // Two pebbles slide down their spokes into the shadow, and the matter on the sheet, faint till now, is lit sliding in
  at(start + heard('blind', 'drops', 0.72), () => {
    const dropped = now()
    const pebble = (from, into, late) => {
      const t = part(dropped + late)
      const keys = (a, b) => [[t, a], [part(t + SLIDE_SECONDS), b, 'in']]
      const seen = [[t, 0], [part(t + 0.15), 1], [part(t + SLIDE_SECONDS - 0.15), 1], [part(t + SLIDE_SECONDS), 0]]
      draw({ kind: 'circle', center: { hole: ['px', 'py'] }, radius: 0.22, fill: INK, color: INK, width: 0.002, glow: 0.008, opacity: 'seen', fade: 0, values: { px: keys(from[0], into[0]), py: keys(from[1], into[1]), seen } }, late + SLIDE_SECONDS + 0.1)
      draw({ kind: 'line', points: [{ hole: from }, { hole: into }], arrow: 'end', color: INK, width: 0.003, dash: true, opacity: 0.6, draw: SLIDE_SECONDS, fade: 0.4 }, end - now())
    }
    pebble([HOME[0] - 0.8, HOME[1]], spoke(HOME[0] - 0.8, HOME[1]), 0)
    pebble([HOME[0] + 0.4, HOME[1] - 1], spoke(HOME[0] + 0.4, HOME[1] - 1), 0.7)
    to({ flowA: 1.4 }, 1.5)
  })
  at(start + heard('blind', 'spot', 0.95), () => {
    caption('everything slides here', end - now() + 0.2, { at: { hole: [0, -2.75] }, size: 0.028, font: 'unbounded', color: INK, plate: 0.5, fade: 0.3 })
  })
  wait(spoken + 0.6)
})

shot('word', () => {
  const start = now()
  const spoken = say('word')
  at(start + heard('word', 'gravity', 0.88), () => {
    caption('"*{gravity}"', flatEnd - now(), { at: near(2.6, -1), size: 0.05, font: 'unbounded', color: INK, accent: GOLD, fade: 0.4 })
  })
  wait(spoken + 0.6)
})

shot('us', () => {
  const start = now()
  const spoken = say('us')
  status('idea', spoken + 0.6)
  // The question holds past the camera's turn until the new space is named in its place: a gap leaves the frame without
  // words
  const asked = start + heard('us', 'creature', 0.5) - 0.3
  const named = Math.max(asked + 2.6, flatEnd + 0.8)
  at(asked, () => {
    caption('we = the creature?', named - now(), { at: [0.5, 0.12], size: 0.034, font: 'unbounded', color: INK, fade: 0.4 })
  })
  at(named, () => {
    caption('2D sheet  →  3D space', start + spoken + 0.6 - now() + 1.5, { at: [0.5, 0.12], size: 0.036, font: 'unbounded', color: INK, fade: 0.4 })
  })
  // The sheet cross-fades into a lattice with matter falling in from every side: its matter goes before the turn, the
  // sheet fades as it tips away and the lattice comes up as it goes, or the ball stands alone on black.
  // - The lattice's pull is whole at once, gentle enough that cells round the mass stay square (at 8 they curl into
  //   knots at the hole).
  // - The lattice comes up only once the camera has left the line of flight: seen down it, the rows pile into a blurred
  //   cross through the hole.
  // - The lens stays off: the mass is the textbook's ball, as in chapters 05 and 06.
  at(flatEnd - 0.9, () => { to({ flowA: 0 }, 0.9) })
  at(flatEnd - 0.3, () => { to({ gridSheet: 0 }, 1.5) })
  at(flatEnd, () => { set({ gridRide: 0, ...falling('A', FALLING_COUNT, 0, 0) }) })
  at(flatEnd + 0.06, () => {
    set({ gridLatticeWarp: 3 })
    // The matter comes up quickly, so the frame is not left empty while the camera turns
    meanwhile(() => { to({ flowA: FALLING_LIGHT, flowB: FALLING_LIGHT, flowC: FALLING_LIGHT }, 1) })
    to({ cameraYaw: 34, cameraPitch: 18, cameraFloat: 0.3 }, 2.8)
  })
  at(flatEnd + 0.06 + LATTICE_IN, () => { to({ gridLattice: LATTICE }, 0.8) })
  wait(spoken + 0.6)
})

shot('chair', () => {
  const start = now()
  const spoken = say('chair')
  const end = start + spoken + 0.6
  status('idea', spoken + 0.6)
  // The camera rises and comes nearer as it turns back, so near layers slide past far ones and the space reads deep.
  // - Yaw stays on one side of 45 degrees: across it a cube of cells is its own mirror image and the turn reads as no
  //   change.
  // - At pitch 40 and 3 radii in, the falling matter rains and the lattice tangles.
  // - Swept at this end framing: yaw 14, pitch 32, 2 in, light 0.8 rains; 1 in, light 0.45 leaves a few streaks above
  //   the ball; yaw 20, pitch 26, 1 in, light 0.45, trail 0.25 reads as cubes but the falling matter is all but gone.
  //   Hence CHAIR_LIGHT and CHAIR_TRAIL.
  meanwhile(() => { to({ cameraYaw: 20, cameraPitch: 26, cameraMoveIn: 1 }, spoken + 0.6) })
  meanwhile(() => { to({ flowA: CHAIR_LIGHT, flowB: CHAIR_LIGHT, flowC: CHAIR_LIGHT, flowATrail: CHAIR_TRAIL, flowBTrail: CHAIR_TRAIL, flowCTrail: CHAIR_TRAIL }, 1.5) })
  // W is no one way of our space: it points inward from every side at once. The arrows ride the hole as the camera
  // turns, ending at the mass's edge; started at 3.2 radii or more, the lowest runs through the foot caption
  at(start + heard('chair', 'fourth', 0.18), () => {
    for (let index = 0; index < 8; index++) {
      const angle = index * Math.PI / 4
      const from = { hole: [+(2.9 * Math.cos(angle)).toFixed(3), +(2.9 * Math.sin(angle)).toFixed(3)] }
      const into = { hole: [+((EDGE + 0.25) * Math.cos(angle)).toFixed(3), +((EDGE + 0.25) * Math.sin(angle)).toFixed(3)] }
      draw({ kind: 'line', points: [from, into], arrow: 'end', color: W, width: 0.006, draw: 0.6, fade: 0.4 }, end - now())
    }
    caption('W', end - now(), { at: { hole: [-3.5, 3.5] }, size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 0.5 })
  })
  at(start + heard('chair', 'point', 0.45), () => {
    // The hypothesis only says what weight would be if W is real
    keep('If W is real, you feel it as *{weight}.', end - now())
  })
  at(start + heard('chair', 'feel', 0.72), () => {
    const seconds = end - now()
    const look = { color: INK, width: 0.004, draw: 0.5, fade: 0.4 }
    // The figure's dark card, so it reads over the lattice, clear of the frame's edge (at 0.86 it stands 1.6% in)
    const x = value => part(value - 0.03)
    draw({ kind: 'rect', center: [x(0.86), 0.52], size: [0.44, 0.6], round: 0.012, color: '#46525a', width: 0.0012, fill: '#05070a', fillOpacity: 0.96, fade: 0.4 }, seconds)
    draw({ kind: 'line', points: [[x(0.805), 0.62], [x(0.875), 0.62]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.805), 0.62], [x(0.805), 0.72]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.875), 0.62], [x(0.875), 0.72]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.875), 0.62], [x(0.875), 0.48]], ...look }, seconds)
    // The figure sits on the seat, the seat's line serving as its thigh, drawn on only from the front edge to the knee.
    // A thigh 0.02 above the seat floats; one along the whole seat, 4 px above, doubles the seat's line
    const hip = 0.62
    draw({ kind: 'circle', center: [x(0.835), 0.435], radius: 0.022, color: INK, width: 0.004, fade: 0.4 }, seconds)
    draw({ kind: 'line', points: [[x(0.835), 0.47], [x(0.835), hip]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.805), hip], [x(0.765), hip]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.765), hip], [x(0.765), 0.72]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.765), 0.72], [x(0.745), 0.72]], ...look }, seconds)
    draw({ kind: 'line', points: [[x(0.835), 0.51], [x(0.8), 0.57]], ...look }, seconds)
    // The arrow runs from the hip down through the seat, between the legs: above the head it points at the head,
    // started under the seat it touches nobody
    draw({ kind: 'line', points: [[x(0.845), hip], [x(0.845), 0.75]], arrow: 'end', color: W, width: 0.007, draw: 0.5, fade: 0.4 }, seconds)
    caption('weight', seconds, { at: [x(0.845), 0.78], size: 0.03, font: 'unbounded', color: W, fade: 0.4 })
  })
  wait(spoken + 0.6)
})

leave()
