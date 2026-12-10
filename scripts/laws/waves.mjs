// The gravitational waves on the sheet (sheetWave in src/lib/sheet_glsl.ts, read through its twin sheetWaveAt
// in src/lib/space_grid.ts, which the mirror row sheetWave holds to it) and what `advance` hands it of them
// (src/lib/scene.ts, read through stand_in.mjs). The sky has no wave: light that crosses one on its way past the
// source is not bent by it at the order of its strain (docs/scene.md, "Every gravitational wave").
import { sceneOf } from './stand_in.mjs'

export default function waves ({ law }, m) {
  const { createGridSettings, waveSheet, sheetWaveAt } = m.space_grid
  const { MERGER_ROWS, MERGER_SAMPLES } = m.merger_ring
  const { RING_TONES, RING_TERM_FLOATS, createRing, strikeRing } = m.ring_modes
  const { SHADOW_RADII } = m.units

  // A sheet with one wave on it as waveSheet lays it: its source SOURCE pixels across, the pair's middle at PAIR
  const SOURCE = 40
  const PAIR = [5, -3]
  // A speed at which the times a wave is met at below are whole binary fractions, which a 32-bit float, as the
  // card is sent the time, holds exactly
  const SPEED = 320
  const table = Float32Array.from({ length: MERGER_ROWS * MERGER_SAMPLES * 4 }, (_, at) => Math.sin(0.37 * at + 0.5) * (0.2 + (at % 7) / 5))
  function sheetOf (kind, since) {
    const grid = createGridSettings()
    grid.waveLift = 2
    grid.throat2 = 10
    grid.pairX = PAIR[0]
    grid.pairY = PAIR[1]
    grid.pairPhase = 0.4
    grid.pairTurn = -1
    const ringSheet = new Float32Array(RING_TONES * RING_TERM_FLOATS)
    for (let at = 0; at < ringSheet.length; at++) {
      const part = at % RING_TERM_FLOATS
      ringSheet[at] = part === 0 ? 3 + at / RING_TERM_FLOATS : part === 1 ? 0.5 + at / 40 : Math.sin(1.3 * at + 0.2)
    }
    waveSheet(grid, {
      gravityWaveAmplitude: kind === 'pair' ? 0 : 60,
      gravityWaveTime: since,
      gravityWaveRadius: SOURCE,
      gravityWaveSpeed: SPEED,
      gravityWaveHandover: 0,
      pairWave: kind === 'pair' ? 60 : 0,
      pairSource: SOURCE,
      pairPitch: 0.02,
      pairFront: -1,
      pairFrontSoft: 0.05,
      ringSheet,
      mergerOn: kind === 'merger' ? 1 : 0,
      mergerStart: -0.3,
      mergerStep: 0.0057
    })
    return grid
  }
  // The lift at the distance r from the source's middle in the direction angle
  const lift = (kind, since, r, angle) => {
    const from = kind === 'pair' ? PAIR : [0, 0]
    return sheetWaveAt(sheetOf(kind, since), from[0] + r * Math.cos(angle), from[1] + r * Math.sin(angle), table)
  }
  const KINDS = ['pair', 'tones', 'merger']
  const ANGLES = [0.3, 1.9, 4.4]

  law('A wave\'s lift on the sheet falls as 1 over the distance from its source: the same wave as it left, met farther out, times the distance', t => {
    for (const kind of KINDS) {
      for (const angle of ANGLES) {
        // The same wave as it left: met at r once it has run r at the wave's speed, and the pair's spiral, whose
        // arms turn with the distance, met where its crest has turned to
        const pitch = sheetOf('pair', 1).wave[10]
        const at = r => kind === 'pair' ? lift(kind, 1, r, angle - pitch * r) : lift(kind, 0.75 + r / SPEED, r, angle)
        const near = at(2 * SOURCE) * 2 * SOURCE
        for (const far of [5, 20]) {
          t.near(`${kind}, ${angle} rad: the lift times the distance at ${far} sources against 2, a share of it`, (at(far * SOURCE) * far * SOURCE - near) / Math.abs(near), 0, 1e-9)
        }
      }
    }
  })

  law('Within its source a wave is the one at the source\'s edge, in size and in the time it left, and the sheet is whole across the edge: the field of a slow source whose stress lies on its orbit or its horizon, the same everywhere inside a shell', t => {
    for (const kind of KINDS) {
      for (const angle of ANGLES) {
        const since = 0.9
        const edge = lift(kind, since, SOURCE, angle)
        for (const inside of [0.1, 0.5, 0.9, 0.999]) {
          t.near(`${kind}, ${angle} rad: the lift ${inside} of the way out against the edge's, a share of it`, (lift(kind, since, inside * SOURCE, angle) - edge) / Math.max(Math.abs(edge), 1e-9), 0, 1e-12)
        }
        // A cliff stands at any gap; a surface that is whole steps by as little as the gap is narrow
        const step = lift(kind, since, SOURCE * (1 + 1e-9), angle) - lift(kind, since, SOURCE * (1 - 1e-9), angle)
        t.below(`${kind}, ${angle} rad: the step across the edge, a billionth of the source either side, a share of the lift there`, Math.abs(step) / Math.max(Math.abs(edge), 1e-9), 1e-6)
      }
    }
  })

  law('The pair\'s lift is the transverse strain of its quadrupole: -2 h_tt for t across the way the wave goes, the quadrupole long along the line the two stood on when it left, its angle less the turn the pair made while the wave ran', t => {
    const grid = sheetOf('pair', 1)
    const reach = grid.wave[8]
    const pitch = grid.wave[10]
    for (const r of [2 * SOURCE, 7 * SOURCE, 30 * SOURCE]) {
      for (const angle of [0, 0.7, 1.9, 3.5, 5.6]) {
        // The quadrupole l l - m m in the sheet's plane, l the line at psi, and the wave going out along n: its
        // transverse traceless part h = P M P - P tr(P M) / 2, P = 1 - n n, read along t = (-n.y, n.x, 0)
        // The pair's angle and the turn of its arms as the card is sent them, in 32-bit floats
        const psi = grid.wave[9] - pitch * r
        const l = [Math.cos(psi), Math.sin(psi), 0]
        const across = [-Math.sin(psi), Math.cos(psi), 0]
        const n = [Math.cos(angle), Math.sin(angle), 0]
        const tAcross = [-n[1], n[0], 0]
        const M = (a, b) => l[a] * l[b] - across[a] * across[b]
        const P = (a, b) => (a === b ? 1 : 0) - n[a] * n[b]
        let trace = 0
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) trace += P(a, b) * M(b, a)
        let htt = 0
        for (let a = 0; a < 3; a++) {
          for (let b = 0; b < 3; b++) {
            let pmp = 0
            for (let c = 0; c < 3; c++) for (let d = 0; d < 3; d++) pmp += P(a, c) * M(c, d) * P(d, b)
            htt += tAcross[a] * (pmp - P(a, b) * trace / 2) * tAcross[b]
          }
        }
        t.near(`at ${r / SOURCE} sources, ${angle} rad: the lift against Wave Lift x the reach x -2 h_tt / r`, lift('pair', 1, r, angle), reach * -2 * htt / r, 1e-9 * reach / r)
      }
    }
  })

  law('A struck hole sends the strain its tones make: h D / 2 = Q S r_s / 4 for Wobble Size S, Q each tone\'s own ratio of strain to shape in the forms the sheet reads, from a source the size of its horizon; a pair sends the quadrupole formula\'s from the orbit of the farther of the two', t => {
    for (const [amplitude, spin] of [[0.035, 0], [0.1, 0.9]]) {
      const { scene, input } = sceneOf(m, { ringing: 1, ringdownAmplitude: amplitude, blackHoleSpin: spin, fieldEnabled: false, threeD: false, cameraFloat: 0 })
      scene.advance(1, 1 / 60, input)
      const { composite } = scene.frame
      const { shadow, rs } = scene.measure().world
      t.within(`Wobble Size ${amplitude}: the source's size, r_s in CSS pixels`, composite.gravityWaveRadius, rs, 1e-12)
      t.within(`Wobble Size ${amplitude}: h D / 2 times a shadow radius over Q, against S r_s / 4 times it`, composite.gravityWaveAmplitude, amplitude * rs / 4 * shadow, 1e-12)
      t.within('r_s, the shadow over SHADOW_RADII', rs, shadow / SHADOW_RADII, 1e-12)
      // The sheet reads the hole's own tones at its spin, each term's wave its shape times its Q (ringing.mjs holds
      // the product and the Q)
      const ring = createRing()
      strikeRing(ring, spin, 0.2, 0.3, Math.sqrt(1 - 0.13), 1, 0, 0, 0, 1, 0, 3, 0.5)
      for (let term = 0; term < RING_TONES; term++) {
        const at = term * RING_TERM_FLOATS
        t.within(`Spin ${spin}, tone ${term}: its pitch on the sheet against the scene's own`, composite.ringSheet[at] / composite.ringSheet[0], ring.pitch[term] / ring.pitch[0], 1e-6)
      }
    }
    for (const [size, gap] of [[0.5, 8], [1, 6], [2, 9]]) {
      const { scene, input } = sceneOf(m, { companionSize: size, companionDistance: gap, companionSpeed: 0, fieldEnabled: false, threeD: false, cameraFloat: 0 })
      scene.advance(1, 1 / 60, input)
      const { composite } = scene.frame
      const { shadow } = scene.measure().world
      const pair = scene.measure().pair
      const farther = pair.gap * Math.max(size, 1) / (1 + size)
      t.within(`Size ${size}, ${gap} radii apart: the source, the farther body's orbit, CSS pixels`, composite.pairSource, farther * shadow, 1e-9)
      t.within(`Size ${size}, ${gap} radii apart: h D / 2 times a shadow radius, against Waves x (2 / 27) Size over the gap, radii`, composite.pairWave / (shadow * shadow), input.settings.companionWaves * 2 / (4 * SHADOW_RADII * SHADOW_RADII) * size / Math.max(pair.gap, 1 + size), 1e-9)
    }
  })
}
