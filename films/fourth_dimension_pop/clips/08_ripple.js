// The fourth dimension as popular science, clip 8 of films/fourth_dimension_pop/fourth_dimension_pop.json: space that
// stretches can ripple, and in 2015 the ripple of two merging black holes was caught.
// - The narration sets the pace: LINES is what is said, say() marks a line's start; input.lines and input.cues bring a
//   voice's seconds, until then a line takes what its words would.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/fourth_dimension_pop/clips/08_ripple.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, hide, show */
const LINES = {
  stretch: 'If this is right, mass curves space, as Einstein said, by stretching it along W.',
  small: "In Einstein's theory, curved space can also ripple. He predicted those ripples in nineteen sixteen.",
  shake: 'In twenty fifteen, two detectors in the United States felt space itself shake.',
  source: 'The source: two black holes, each about thirty times heavier than the Sun, colliding one point three billion light years away.',
  proton: 'By the time the wave reached us, it stretched a four kilometre detector by about a thousandth of the width of a proton. And we still caught it.'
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

// The whirl draining down the well's wall, a flow on the sheet from the first frame: the particle field laid there
// draws only still dots on the flat and leaves the wall bare. Swept at this framing (pitch -66, depth 3 to 8): from 9
// radii wide 6, a carpet over the flat at 5000 and more; from 5.5 wide 3, 2500 lines the wall thinly, 5000 with the
// grid's lines still seen through
const WHIRL = {
  fieldEnabled: false, flowA: 1.3, flowACount: 5000, flowAFrom: 5.5, flowATo: 0.8, flowASpread: 3, flowASwirl: 0.7, flowALife: 8, flowATrail: 0.6, flowASize: 1.2,
  flowAColor: '#cfe6ff'
}
const GRID = '#4de3ff'

film({
  fps: 60,
  seed: 8,
  settings: {
    // Beside the sheet, moved up (in hole radii) so that the hole stands below the frame's middle
    cameraYaw: 0,
    cameraPitch: -66,
    cameraMoveUp: 1.8,
    cameraFloat: 0,
    lensingEnabled: false,
    // No nebula: its violet and pink read as stock space, its dust muddies the frame
    starsBrightness: 1.4,
    starDensity: 0.22,
    ringDoppler: 0.6,
    ringGlow: 0.6,
    gridColor: GRID,
    gridSheet: 0.85,
    gridSpokes: 24,
    // The sheet reaches past the frame's foot, so no bare sky shows under the well
    gridSpan: 1.1,
    gridFade: 0.3,
    gridDepth: 3,
    gridRings: 40,
    gridCell: 4,
    gridRide: 1,
    blackHoleSize: 8,
    companionSize: 0,
    companionWaves: 0,
    companionSpeed: 2,
    ...WHIRL
  }
})
// The stretched well: deeper, still a bowl the ball lies in (the mass is the black hole with its ring, as in chapters
// 05 to 07). Swept at the end of "stretch" from depth 3: 4 and 4.3 keep the walls round the ball's upper half; at 4.6
// the throat's neck shows above it; at 5, 5.5 and 8 it stands over the ball like a stalk
const STRETCHED = { gridDepth: 4.3, cameraMoveUp: 2.2 }
chapter('08', 'SPACE CAN RIPPLE')
// The cut to the pair: black from this second
const CUT = now() + long('stretch') + 1.4 + heard('small', 'curved', 0.18) - 0.6 + 0.35
const part = value => +value.toFixed(4)

// W down the left wall, on its spoke from the flat sheet to the ball, sinking as the well deepens. The camera sees the
// throat as a tube standing over the ball, the spoke running down its wall within a hundredth of a radius of the
// shadow's edge: the line is cut finer there, its head ending at 1.004 radii, just above the ball's outline. Its name
// stands above the line's middle, clear of its tail
const W_LINE = [4.6, 3.6, 2.8, 2.3, 2.0, 1.75, 1.6, 1.45, 1.3, 1.18, 1.1, 1.05, 1.02, 1.01, 1.004].map(away => ({ sheet: [-away, 0] }))
const W_LABEL = { sheet: [-3.2, 0], shift: [0, 1.1] }

shot('stretch', () => {
  const start = now()
  const spoken = say('stretch')
  // The hypothesis does not deny curvature, which the clip then shows confirmed: it says how mass curves space. "Mass
  // does not curve space" would set it against general relativity
  const curves = start + heard('stretch', 'curves', 0.37)
  const stretching = start + heard('stretch', 'stretching', 0.75)
  // The line holds a beat after it is said, so that W down the deepened well is read
  const end = start + spoken + 1.4
  status('idea', end - start - 0.2)
  // The first caption fades out before the second comes in, and is up 1.5 s whole between its fades (0.7 s is too
  // short); both are wide enough that a word does not wrap alone
  const einstein = curves - 0.3
  const hypothesis = Math.max(stretching - 0.4, einstein + 2.3)
  at(einstein, () => {
    caption('Einstein: mass *{curves} space', hypothesis - now(), { at: [0.76, 0.3], width: 0.46, size: 0.04, font: 'noto', accent: GRID, plate: 0.5, fade: 0.4 })
  })
  at(hypothesis, () => {
    caption('hypothesis: by *{stretching} it along W', end - now(), { at: [0.76, 0.3], width: 0.46, size: 0.04, font: 'noto', accent: W, plate: 0.5, fade: 0.4 })
    meanwhile(() => { to(STRETCHED, 3, 'out') })
    draw({ kind: 'line', points: W_LINE, smooth: true, arrow: 'end', color: W, width: 0.0065, draw: 0.8, fade: 0.4 }, end - now())
  })
  // W's name, once the well has nearly settled
  at(hypothesis + 1.5, () => { caption('W', end - now(), { at: W_LABEL, size: 0.05, font: 'unbounded', color: W, fade: 0.4, plate: 'auto' }) })
  wait(end - start)
})

// A wide bare sheet of square cells, seen low so the crests stand up: the ripple is the whole picture. 6 radii apart
// the pair sends long, low crests, and on wells 3 deep any lift that raises them folds the throats. Swept: 4 radii
// apart on wells 1.5 deep, waves 10 lifted 9 or 10 run spiral crests across the sheet; lifted 13 or 14 they fold
// needles at the pair's middle at any clearing
const PAIR = {
  blackHoleSize: 3.5, cameraMoveUp: 0, gridRings: 0, gridCell: 3, gridDepth: 1.5, gridSpan: 1.8, gridFade: 0.5, gridRide: 0, gridSheet: 1, gridLine: 1.5,
  flowA: 0, companionSize: 0.8, companionDistance: 4, companionWaves: 0, gridWaveLift: 0,
  // The wave is strongest at the wells and folds the sheet into needles, so the lines fade in from each shadow; the
  // throats glow a little more, so the middle reads as two wells. Swept (clearing from to, lift, waves):
  // - 3.6 to 8: a large soft black void, creases at its sides, a needle under it
  // - 1.6 to 3.5 and 2 to 4.5, 6, 7: a smaller void, a needle, side creases
  // - 1.3 to 2.5, 5, 6: no void, white folds between the holes
  // - 1.5 to 3.2, 4, 6: a crease beside the pair
  // - 1.6 to 3.6, 3, 5: no void, no needle, a faint pinch beside the middle
  gridClearing: 1.6, gridClearingEdge: 3.6, gridThroatGlow: 2,
  // A fast orbit packs the crests, so a low lift bends each cell line visibly and the spiral reads across the sheet
  // (sweep below)
  companionSpeed: 3
}
// "A ripple of space" and "space itself shook" need a crest the eye sees: at lift 3, cells of 2 and orbit 2 the spiral
// is faint and nothing ripples. Swept:
// - 5.5 or 6 apart, lift 5, waves 6, clearing 1.3 to 2.5 (camera at 74 too): white creases between the holes
// - waves 3, lift 4 or 5, camera 74 or 76, cells of 3: clean wells, no crest away from the pair
// - orbit 4 on cells of 2: no crest either
// - orbit 3 on cells of 3 ripples the whole sheet. Lift 4: a crease of pinched lines beside the pair (clearing 1.6 to
//   3.6 or 4.2; 2 to 4.5 also merges the wells into one dark patch). Lift 3: the far crests go faint. Lift 3.5 with the
//   clearing's edge at 4.2 keeps the crests and softens the crease to a few converging lines
const LOUD = { companionDistance: 4, companionWaves: 6, gridWaveLift: 3.5, gridClearing: 1.6, gridClearingEdge: 4.2 }
const WAVES = { companionWaves: LOUD.companionWaves, gridWaveLift: LOUD.gridWaveLift }

shot('small', () => {
  const start = now()
  const spoken = say('small')
  const ripple = start + heard('small', 'ripple', 0.45)
  // A cut through black to the pair at "curved", its waves coming up rather than at once. The ripples are general
  // relativity's own, so KNOWN PHYSICS from the cut on: over the hypothesis's well the label would claim it
  const cut = start + heard('small', 'curved', 0.18) - 0.6
  at(cut, () => {
    to({ fade: 1 }, 0.35)
    status('known', start + spoken + 0.4 - now())
    set({ ...PAIR, ...LOUD, companionWaves: 0, gridWaveLift: 0, ringFormed: 1 })
    meanwhile(() => { to(WAVES, 1.5) })
    to({ fade: 0 }, 0.5)
  })
  at(ripple - 0.2, () => {
    caption('a *{ripple} of space', start + spoken + 0.6 - now(), { at: [0.5, 0.16], size: 0.045, font: 'unbounded', accent: GRID, fade: 0.4, plate: 0.55 })
  })
  // Comes after the ripple's caption whatever the voice's seconds
  at(Math.max(start + heard('small', 'predicted', 0.55), ripple + 0.6), () => {
    caption('predicted by Einstein · 1916', start + spoken + 0.6 - now(), { at: [0.5, 0.245], size: 0.032, font: 'noto', color: INK, fade: 0.4, plate: 0.5 })
    // So that the hypothesis is not taken to be what was confirmed. It stays into "shake", whose captions leave its row
    // free
    caption("a test of Einstein's theory, not of W", start + spoken + 1.8 - now(), { at: [0.5, 0.3], size: 0.024, font: 'noto', color: SOFT, fade: 0.4, plate: 0.45 })
  })
  wait(spoken + 0.6)
})

shot('shake', () => {
  const start = now()
  const spoken = say('shake')
  status('known', spoken + 0.4)
  at(start + heard('shake', 'fifteen', 0.2), () => {
    caption('14 September 2015', start + spoken + 0.6 - now(), { at: [0.5, 0.16], size: 0.05, font: 'unbounded', color: GOLD, fade: 0.4, plate: 0.5 })
  })
  at(start + heard('shake', 'detectors', 0.4), () => {
    caption('LIGO · two detectors', start + spoken + 0.6 - now(), { at: [0.5, 0.245], size: 0.032, font: 'noto', color: INK, fade: 0.4, plate: 0.5 })
  })
  at(start + heard('shake', 'shake', 0.95) - 0.2, () => { keep('space itself *{shook}', spoken * 0.3 + 0.6, { accent: GOLD }) })
  wait(spoken + 0.6)
})

shot('source', () => {
  const start = now()
  const spoken = say('source')
  const end = start + spoken + 0.6
  status('known', spoken + 0.4)
  const merger = start + spoken - 0.8
  meanwhile(() => { to({ companionDistance: 0 }, spoken - 0.8, 'in') })
  // The wave grows by itself as they close: its strengths come down, or the merger tears the sheet
  meanwhile(() => { to({ gridWaveLift: 2, companionWaves: 3 }, spoken - 0.8, 'in') })
  // The clearing closes as the pair does, so the merged hole's throat is drawn to the shadow: closed after, a soft
  // black pit three ring-widths wide stands round it
  at(merger - 2.5, () => { to({ gridClearing: 1.04, gridClearingEdge: 1.6 }, 2.5) })
  at(start + heard('source', 'thirty', 0.3), () => {
    caption('36 + 29 M_{☉}', end - now(), { at: [0.18, 0.2], size: 0.05, font: 'unbounded', color: GOLD, fade: 0.4, plate: 0.5 })
    caption('two black holes', end - now(), { at: [0.18, 0.275], size: 0.028, font: 'noto', color: INK, fade: 0.4, plate: 0.5 })
  })
  at(start + heard('source', 'billion', 0.8), () => {
    caption('1.3 billion light years', end - now(), { at: [0.8, 0.2], size: 0.04, font: 'unbounded', color: GOLD, fade: 0.4, plate: 0.5 })
  })
  wait(spoken + 0.6)
})

shot('proton', () => {
  const start = now()
  const spoken = say('proton')
  const end = start + spoken + 0.6
  status('known', spoken + 0.4)
  // Ringing over: the wave goes first, since on the steep throats it folds white needles, then the sheet closes round
  // the one hole
  meanwhile(() => {
    to({ gridWaveLift: 0, companionWaves: 0 }, 1)
    to({ gridClearing: 1.04, gridClearingEdge: 1.2 }, 1)
  })
  // LIGO on its own dark card: over the merged hole, a bar and its numbers read as the hole stretching it, not as a
  // detector 1.3 billion light years away. An L of two equal arms from a beam splitter; the passing wave stretches one
  // as it squeezes the other (drawn some 10^20 times larger)
  at(start + heard('proton', 'kilometre', 0.4) - 0.2, () => {
    const seconds = end - now()
    const look = { color: INK, width: 0.005, fade: 0.4 }
    draw({ kind: 'rect', center: [0.79, 0.47], size: [0.62, 0.66], round: 0.012, color: '#46525a', width: 0.0012, fill: '#05070a', fillOpacity: 0.96, fade: 0.4 }, seconds)
    caption('4 km detector arms', seconds, { at: [0.79, 0.19], size: 0.026, font: 'unbounded', color: INK, fade: 0.4 })
    // 0.17 of the width and 0.30 of the height are the same length on a 16:9 frame: the arms are equal
    const corner = [0.665, 0.62]
    const tick = s => Math.sin(2 * Math.PI * 1.4 * s)
    const values = { mx: s => part(0.835 + 0.008 * tick(s)), my: s => part(0.32 + 0.014 * tick(s)) }
    draw({ kind: 'line', points: [corner, ['mx', 0.62]], ...look, values }, seconds)
    draw({ kind: 'line', points: [corner, [0.665, 'my']], ...look, values }, seconds)
    draw({ kind: 'line', points: [['mx', 0.595], ['mx', 0.645]], ...look, width: 0.008, color: GOLD, values }, seconds)
    draw({ kind: 'line', points: [[0.65, 'my'], [0.68, 'my']], ...look, width: 0.008, color: GOLD, values }, seconds)
    // The beam splitter at the corner
    draw({ kind: 'line', points: [[0.655, 0.637], [0.675, 0.603]], ...look, width: 0.004, color: SOFT }, seconds)
    caption('4 km', seconds, { at: [0.75, 0.665], size: 0.024, font: 'noto', color: SOFT, fade: 0.4 })
  })
  at(start + heard('proton', 'thousandth', 0.55) - 0.2, () => {
    const seconds = end - now()
    // The stretch's bracket at the moving mirror's reach
    const bracket = { color: GOLD, width: 0.003, fade: 0.4, draw: 0.3 }
    draw({ kind: 'line', points: [[0.827, 0.7], [0.843, 0.7]], ...bracket }, seconds)
    draw({ kind: 'line', points: [[0.827, 0.688], [0.827, 0.712]], ...bracket }, seconds)
    draw({ kind: 'line', points: [[0.843, 0.688], [0.843, 0.712]], ...bracket }, seconds)
    caption('ΔL', seconds, { at: [0.87, 0.7], size: 0.024, font: 'unbounded', color: GOLD, fade: 0.4 })
    caption('ΔL ≈ 10^{-18} m', seconds, { at: [0.82, 0.4], size: 0.042, font: 'unbounded', color: GOLD, fade: 0.4 })
    caption('a thousandth of a proton', seconds, { at: [0.82, 0.46], size: 0.026, font: 'noto', color: GOLD, fade: 0.4 })
    caption('stretch drawn 10^{20}× larger', seconds, { at: [0.79, 0.765], size: 0.02, font: 'noto', color: SOFT, fade: 0.4 })
  })
  // Said from "And we still...", so that it is up long enough to be read before the clip leaves
  at(start + heard('proton', 'caught', 0.95) - 0.9, () => { keep('and we *{caught} it', end - now(), { accent: GOLD }) })
  wait(spoken + 0.6)
})

leave()
