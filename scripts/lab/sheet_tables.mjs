// The tables of a blast's light on the sheet round a pair laid by hand: the pairs the sheet's lab (sheet.mjs) and the
// laws of the first light (../laws/echo_first.mjs) read, each edge on and face on, and how one is laid. Nothing here
// makes the scene, so a change of the scene leaves those laws, minutes of a run, printed from their kept runs.

const PAIRS = [
  ['two equal holes 5.7 r_s apart', { size: 1, gap: 5.7, slow: 1 }],
  ['Size 0.5 at 6', { size: 0.5, gap: 6, slow: 1 }],
  ['two equal holes 5.7 r_s apart, spins (0.3, 0.2, 0.8) and (0, -0.6, 0.5)', { size: 1, gap: 5.7, slow: 1, c1: [0.3, 0.2, 0.8], c2: [0, -0.6, 0.5] }],
  ['Size 0.7 at 20.8, Light Crossing 3', { size: 0.7, gap: 20.8, slow: 3 }],
  ['two equal holes 5.7 r_s apart closing at Inspiral 1, Precession 1, the main hole of Spin 0.9', { size: 1, gap: 5.7, slow: 1, c1: [0.886, 0, -0.156], inspiral: 1, precession: 1 }],
  ['the third held still', { size: 1, gap: 5.7, slow: 1, c1: [0.3, 0.2, 0.8], c2: [0, -0.6, 0.5], still: true }],
  ['two equal holes 5.7 r_s apart held still, spins 0.9 and 0.7 across the line', { size: 1, gap: 5.7, slow: 1, c1: [0, 0.9, 0], c2: [0.7, 0, 0], still: true }],
  ['Size 0.7 at 10, spins 0.9 and 0.7 along the turn', { size: 0.7, gap: 10, slow: 1, c1: [0, 0, 0.9], c2: [0, 0, 0.7] }],
  ['two equal holes 14 r_s apart, spins as the third\'s', { size: 1, gap: 14, slow: 1, c1: [0.3, 0.2, 0.8], c2: [0, -0.6, 0.5] }],
  ['two equal holes 8 r_s apart', { size: 1, gap: 8, slow: 1 }]
]
export const PAIR_TABLES = PAIRS.flatMap(([said, pair], k) => [['edge', 1, -13], ['face', 0, 0]].map(([on, edge, depth]) => ({
  name: `p${k}-${on}`, said: `${said}, ${on} on`, pair, edge, depth, far: 75, since: 25
})))

// The pair's clock of a pair that closes or precesses, as the mirror rows lay it (movingPairOf, rows.mjs)
function clockOf (m, input, normal) {
  const { PAIR_CLOCK } = m.pair_clock
  const { closingSpan, closingTop, horizonGap } = m.companion
  const clock = new Float64Array(PAIR_CLOCK.length)
  if (!(input.inspiral > 0 || input.precession > 0)) return clock
  const { size, gap } = input
  const c1 = input.c1 ?? [0, 0, 0]
  const c2 = input.c2 ?? [0, 0, 0]
  const closing = 6.4 * input.inspiral * size * (1 + size)
  clock[PAIR_CLOCK.kepler] = Math.sqrt((1 + size) / 2)
  clock[PAIR_CLOCK.closing] = closing
  clock[PAIR_CLOCK.floor] = gap
  clock[PAIR_CLOCK.gap] = gap
  clock[PAIR_CLOCK.meet] = horizonGap(size, Math.hypot(...c1), Math.hypot(...c2))
  clock[PAIR_CLOCK.top] = closingTop(clock[PAIR_CLOCK.kepler], 1, size, clock[PAIR_CLOCK.floor], clock[PAIR_CLOCK.meet])
  clock[PAIR_CLOCK.merger] = closing > 0 ? closingSpan(gap, clock[PAIR_CLOCK.meet], closing, clock[PAIR_CLOCK.top]) : Infinity
  clock[PAIR_CLOCK.precess] = 2 * input.precession / 8
  clock[PAIR_CLOCK.lean] = size * Math.sqrt(2 / (1 + size))
  clock[PAIR_CLOCK.ratio] = size
  clock[PAIR_CLOCK.share] = 1
  clock.set([...c1, ...c2.map(c => size * size * c)], PAIR_CLOCK.own)
  clock.set(normal, PAIR_CLOCK.base)
  clock.set([1, 0, 0], PAIR_CLOCK.line)
  clock.set([...c1, ...c2], PAIR_CLOCK.spins)
  clock[PAIR_CLOCK.mergedSize] = closing > 0 ? 0.95 * (1 + size) : 0
  clock.set(normal.map(c => 0.69 * c), PAIR_CLOCK.mergedSpin)
  return clock
}

// A table of a pair laid by hand: its shape and the pair its shots march through
export function layPairTable (m, table) {
  const E = m.blast_echo_moving
  const { ECHO_PAIR_FRAME: F, echoPairFrame } = m.blast_echo
  const frame = new Float64Array(F.length)
  const input = table.pair
  const first = [-input.gap * input.size / (1 + input.size), 0, table.far]
  const second = [input.gap / (1 + input.size), 0, table.far]
  const l1 = Math.hypot(...first)
  const l2 = Math.hypot(...second)
  echoPairFrame(frame, ...first.map(c => c / l1), l1, 1, ...second.map(c => c / l2), l2, input.size, table.depth)
  const rate = input.still ? 0 : Math.sqrt((1 + input.size) / 2) / input.gap ** 1.5
  const clock = clockOf(m, input, table.edge > 0 ? [0, 1, 0] : [0, 0, 1])
  const c1 = input.c1 ?? [0, 0, 0]
  const c2 = input.c2 ?? [0, 0, 0]
  const lay = here => E.echoMovingFrame(frame, 0, table.edge > 0 ? rate : 0, table.edge > 0 ? 0 : rate, input.slow, ...c1, ...c2, here, clock)
  return laidTable(E, frame, lay, table.depth, table.since)
}

// The table of a `frame` that `lay` lays for the light heard at a moment, the sheet `depth` behind the blast, `since` old
export function laidTable (E, frame, lay, depth, since) {
  lay(0)
  const here = E.sheetHere(E.echoSheetShape(new Float64Array(E.ECHO_SHEET.length), frame, depth, since))
  lay(here)
  const shape = E.echoSheetShape(new Float64Array(E.ECHO_SHEET.length), frame, depth, since)
  return { shape, pair: E.sheetPair(new Float64Array(E.LIGHT_PAIR.length), shape) }
}
