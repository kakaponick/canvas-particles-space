// The pair of black holes (src/lib/companion.ts): its orbit, the spin and the tone of the hole it leaves, and
// the second hole's lens as `advance` hands it to the composite pass (src/lib/scene.ts, read through
// stand_in.mjs). A horizon's ringing itself is ringing.mjs's.
//
// The pair's unit is the main hole's Schwarzschild radius and the speed of light, G m1 = 1/2: its gap in
// them is `pair.gap` times SHADOW_RADII, and a second of the scene is `clock` of r_s / c.
import { frameOf } from './stand_in.mjs'

export default function pair ({ law }, m) {
  const { createPair, mergeSpins, precessPair, stepPair } = m.companion
  const { SHADOW_RADII, LIGHT_SPEED } = m.units

  // A second hole of half the main one's mass, 8 radii away, round a hole 8% of the screen's short side: the
  // scene's defaults but for the mass, which is none there. Inspiral 1 is nature's
  const SIZE = 0.5
  const DISTANCE = 8
  const SHADOW_SHARE = 0.08
  const CLOSEST = 0.6
  const clock = LIGHT_SPEED * SHADOW_RADII / SHADOW_SHARE
  // Peters' law in these units: d(a^4) / dt = -(256 / 5) G^3 m1 m2 (m1 + m2) / c^5 = -6.4 size (1 + size)
  const closing = 6.4 * SIZE * (1 + SIZE)

  // The pair after `seconds` of the scene in frames of `dt`; the step of no length before them sets the gap
  function flown (seconds, dt) {
    const pair = createPair()
    stepPair(pair, SIZE, DISTANCE, 1, 0, SHADOW_SHARE, 0, 0, CLOSEST, 1)
    const from = pair.gap * SHADOW_RADII
    const frames = Math.round(seconds / dt)
    for (let frame = 1; frame <= frames; frame++) stepPair(pair, SIZE, DISTANCE, 1, 0, SHADOW_SHARE, dt, frame * dt, CLOSEST, 1)
    return { pair, from, to: pair.gap * SHADOW_RADII, time: frames * dt * clock }
  }

  law('The pair\'s waves close its gap from a0 to a1 in (a0^4 - a1^4) / (6.4 size (1 + size)) r_s / c at Inspiral 1, the same at any frame rate', t => {
    const slow = flown(600, 1 / 30)
    const fast = flown(600, 1 / 240)
    t.above('r_s the gap closed in 600 s', slow.from - slow.to, 1)
    t.within('r_s / c it took, in frames of 1/30 s', slow.time, (slow.from ** 4 - slow.to ** 4) / closing, 1e-3)
    t.within('r_s / c it took, in frames of 1/240 s', fast.time, (fast.from ** 4 - fast.to ** 4) / closing, 1e-3)
    t.within('the gap after 600 s in frames of 1/240 s against 1/30 s, r_s', fast.to, slow.to, 1e-9)
    // The two are one hole when the fourth power is spent
    const merger = DISTANCE ** 4 * SHADOW_RADII ** 4 / closing / clock
    const before = flown(merger - 0.5, 1 / 30)
    const after = flown(merger + 0.5, 1 / 30)
    t.above('the gap half a second before a0^4 / (6.4 size (1 + size)), r_s', before.to, 0)
    t.is('the gap half a second after it, r_s', after.to, 0)
  })

  law('The pair turns at Kepler\'s rate for its two masses, omega^2 a^3 = G (m1 + m2) = (1 + size) / 2', t => {
    for (const seconds of [0, 300, 900]) {
      const { pair, to } = flown(seconds, 1 / 60)
      const omega = pair.omega / clock
      t.within(`omega^2 a^3 at a gap of ${to.toFixed(2)} r_s`, omega * omega * to * to * to, (1 + SIZE) / 2, 1e-9)
    }
  })

  // The spin of the hole two leave, signed along the orbit's axis, for a second hole of `size` times the main
  // one's mass and their own spins `main` and `second` along that axis: the scene's mergeSpins
  const left = (size, main, second, share = 1) => {
    const pair = createPair()
    mergeSpins(pair, size, share, 0, 0, main, 0, 0, second, 0, 0, 1)
    return { pair, signed: pair.spin * Math.sign(pair.spinZ) }
  }

  // Healy, Lousto and Zlochower (2014, PRD 90 104004), "The final remnant mass and spin", the remnant's spin
  // by its isolated horizon: their runs Q<q>_<a small>_<a large> of mass ratio q = m small / m large and the
  // two spins along the orbit, the large hole's -2/3 and 5/6 at q = 1/3 and 1/6 as their initial data give
  // them, and the q = 0.1 run (0.261 +- 0.002). Hofmann, Barausse and Rezzolla fitted their law to these among
  // 246 runs with spins along the orbit, and their fit (n_M = 1, n_J = 2) leaves residuals of mean -0.000215
  // and rms 0.00198, the runs' own scatter (0.002, the mean difference between twin runs of two groups)
  const HLZ = [
    [1, 0, 0, 0.686419], [1, 0, 0.4, 0.745985], [1, 0, 0.6, 0.774671], [1, 0, 0.8, 0.802619], [1, 0.2, 0.8, 0.830671],
    [1, 0.4, -0.4, 0.685844], [1, 0.4, 0.8, 0.857465], [1, -0.6, 0.6, 0.685258], [1, -0.8, 0.8, 0.684235],
    [3 / 4, 0, -0.25, 0.621171], [3 / 4, -0.8, 0.45, 0.685173], [3 / 4, 0.8, -0.45, 0.662124], [3 / 4, -0.8, -0.6, 0.451036],
    [3 / 4, 0.8, 0.6, 0.871698], [3 / 4, 0.8, -0.8, 0.586122],
    [1 / 2, 0, -0.5, 0.460169], [1 / 2, 0, 0.5, 0.778577], [1 / 2, -0.8, 0.2, 0.638918], [1 / 2, 0.8, -0.2, 0.606313],
    [1 / 2, -0.8, -0.4, 0.441854], [1 / 2, 0.8, 0.4, 0.790499], [1 / 2, -0.8, -0.8, 0.305299], [1 / 2, -0.8, 0.8, 0.823813],
    [1 / 2, 0.8, -0.8, 0.410368], [1 / 2, 0.8, 0.8, 0.902719],
    [1 / 3, 0, -2 / 3, 0.240088], [1 / 3, 0, 2 / 3, 0.823471], [1 / 3, -0.8, 0.8, 0.855825], [1 / 3, 0.8, -0.8, 0.206316],
    [1 / 4, 0, -0.75, 0.067207], [1 / 4, 0, 0.75, 0.852368], [1 / 4, 0.8, -0.8, 0.057516],
    [1 / 5, 0, -0.8, -0.067330], [1 / 5, 0, 0.8, 0.872432], [1 / 6, 0, -5 / 6, -0.172301], [1 / 6, 0, 5 / 6, 0.888377],
    [0.1, 0, 0, 0.261]
  ]
  const SCATTER = 0.00198

  law('Two holes leave the spin Hofmann, Barausse and Rezzolla give, within their fit\'s scatter of the runs it was fitted to, against or along the orbit', t => {
    let sum = 0
    let squares = 0
    for (const [q, small, large, spin] of HLZ) {
      // The main hole is the larger, the second the smaller: the law is the same either way round
      const { signed } = left(q, large, small)
      const run = `Q${q.toFixed(3)}_${small.toFixed(2)}_${large.toFixed(2)}`
      t.below(`|the scene's spin - the run's| for ${run} (the run's ${spin})`, Math.abs(signed - spin), 3 * SCATTER)
      sum += signed - spin
      squares += (signed - spin) ** 2
    }
    t.below('the mean of the scene\'s spin - the runs\', against the fit\'s scatter', Math.abs(sum / HLZ.length), SCATTER)
    t.below('the rms of the scene\'s spin - the runs\', against the fit\'s own over its 246 runs', Math.sqrt(squares / HLZ.length), SCATTER)
    // Its k_00 is held so that two equal holes without spin leave what Scheel et al. (2009) measured
    t.near('two equal holes without spin: 0.68646 +- 0.00004 (Scheel et al. 2009)', left(1, 0, 0).signed, 0.68646, 0.00004)
    // Either hole may be the larger
    t.near('the same pair with the second hole the larger, at q = 1/2', left(2, 0.8, -0.4).signed, left(0.5, -0.4, 0.8).signed, 1e-12)
  })

  // A test body's last stable orbit round a hole of spin a (Bardeen, Press and Teukolsky 1972): its energy and
  // angular momentum there, per unit of its mass
  function isco (a) {
    const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
    const z2 = Math.sqrt(3 * a * a + z1 * z1)
    const r = 3 + z2 - Math.sign(a) * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2))
    return { energy: Math.sqrt(1 - 2 / (3 * r)), momentum: 2 / (3 * Math.sqrt(3)) * (1 + 2 * Math.sqrt(3 * r - 2)) }
  }

  law('A light second hole falling into a spinning one leaves the test body\'s spin at the last stable orbit: a + nu (L_isco(a) - 2 a E_isco(a)) + O(nu^2)', t => {
    const size = 1e-4
    const nu = size / (1 + size) ** 2
    for (const a of [0, 0.5, 0.9, -0.5, -0.9]) {
      const { energy, momentum } = isco(a)
      const { signed } = left(size, a, 0.7)
      // O(nu^2) over nu leaves a share of some k_00 nu, 4e-4 of it
      t.within(`what the orbit adds, over nu, round a hole of spin ${a}`, (signed - a) / nu, momentum - 2 * a * energy, 1e-3)
    }
  })

  law('Spins at a slant to the orbit add as Hofmann, Barausse and Rezzolla\'s magnitude has them, each at its effective angle, and the hole points the way they add', t => {
    const slanted = angle => Math.cos(angle + 0.024 * Math.sin(angle))
    const cases = [
      // q, the main spin and its angle to the orbit, the second's, and the angle between the two about the orbit
      [1, 0.8, Math.PI / 2, 0.8, Math.PI / 2, 0], [1, 0.8, Math.PI / 2, 0.8, Math.PI / 2, Math.PI],
      [0.5, 0.9, Math.PI / 3, 0.6, 2 * Math.PI / 3, Math.PI / 2], [0.25, 0.7, 2.5, 0.3, 0.4, 1]
    ]
    for (const [q, a1, beta, a2, gamma, turn] of cases) {
      const main = [a1 * Math.sin(beta), 0, a1 * Math.cos(beta)]
      const second = [a2 * Math.sin(gamma) * Math.cos(turn), a2 * Math.sin(gamma) * Math.sin(turn), a2 * Math.cos(gamma)]
      const pair = createPair()
      mergeSpins(pair, q, 1, ...main, ...second, 0, 0, 1)
      // Their law by its own words: l from a_tot and a_eff at the effective angles, |a_fin| from the five terms
      const nu = q / (1 + q) ** 2
      const along1 = a1 * slanted(beta)
      const along2 = a2 * slanted(gamma)
      const total = (along1 + along2 * q * q) / (1 + q) ** 2
      const effective = total + 0.41616 * nu * (along1 + along2)
      const { energy, momentum } = isco(effective)
      const k00 = 16 * (0.68646 - Math.sqrt(3) / 2 - 3.79245 / 64)
      const l = Math.abs(momentum - 2 * total * (energy - 1) + nu * (k00 - 1.2019 * effective - 1.20764 * effective ** 2) +
        nu * nu * (3.79245 + 1.18385 * effective + 4.90494 * effective ** 2))
      const cosAlpha = (main[0] * second[0] + main[1] * second[1] + main[2] * second[2]) / (a1 * a2)
      const size = Math.sqrt(a1 ** 2 + a2 ** 2 * q ** 4 + 2 * a1 * a2 * q * q * cosAlpha + 2 * (along1 + along2 * q * q) * l * q + l * l * q * q) / (1 + q) ** 2
      t.near(`|a_fin| at q = ${q}, spins ${a1} and ${a2} at ${beta.toFixed(2)} and ${gamma.toFixed(2)} rad`, pair.spin, size, 1e-12)
      // It points the way the spins, each by the square of its share of the mass, and the orbit's l nu add
      const add = [0, 1, 2].map(axis => (main[axis] + second[axis] * q * q) / (1 + q) ** 2 + (axis === 2 ? l * nu : 0))
      const length = Math.hypot(...add)
      t.near('its axis, along the orbit\'s', pair.spinZ, add[2] / length, 1e-12)
      t.near('its axis, across', pair.spinX, add[0] / length, 1e-12)
    }
    // Held to Thorne's 0.998 however much Merger Spin asks of the orbit
    t.is('the spin of two holes of 0.998 with Merger Spin 28', left(1, 0.998, 0.998, 28).pair.spin, 0.998)
  })

  law('The mode that carries the most of the ringing of the hole two leave rings in its own spin\'s tone, m = 2 where it spins the way the pair turned and m = -2 against it', t => {
    const tone = { pitch: 0, fade: 0 }
    const still = m.ringdown.kerrTone(0, 2, { pitch: 0, fade: 0 })
    for (const [q, small, large, way] of [[1, 0, 0, 2], [1 / 2, 0.8, 0.8, 2], [1 / 5, 0, -0.8, -2], [1 / 6, 0, -5 / 6, -2]]) {
      const { pair, signed } = left(q, large, small)
      t.is(`it spins ${way > 0 ? 'with' : 'against'} the orbit at q = ${q.toFixed(3)}, spins ${small} and ${large}`, Math.sign(signed), Math.sign(way))
      m.ringdown.kerrTone(pair.spin, way, tone)
      t.within(`how many times higher it rings than a hole without spin, at spin ${pair.spin.toFixed(4)}`, pair.ringPitch, tone.pitch / still.pitch, 1e-12)
      t.within('how many times longer it rings', pair.ringLength, still.fade / tone.fade, 1e-12)
    }
  })

  // Two equal holes that are one from the first step (Distance 0), seen straight on with 3D off and nothing else
  // on: the plane they circled faces the camera, its two directions the picture's right and down, and the
  // sheet is laid so its equator can be read. Their spins of 0.8 lie along the way they turned (Spin Tilt 180:
  // the scene's z runs away from the camera, the way a pair turning clockwise to the eye turns about) or in
  // the plane they circled, both the same way
  const MERGED = { fieldEnabled: false, threeD: false, cameraFloat: 0, companionSize: 1, companionDistance: 0, gridSheet: 1 }
  const ALONG = { ...MERGED, blackHoleSpin: 0.8, spinTilt: 180, companionOwnSpin: 0.8, companionSpinTilt: 180 }
  const ACROSS = { ...MERGED, blackHoleSpin: 0.8, spinTilt: 90, spinAxis: 0, companionOwnSpin: 0.8, companionSpinTilt: 90, companionSpinAxis: 0 }
  // The spins as the scene lays them (its y runs down, its z away from the camera) and the way the pair turned
  const SPINS = { along: [0, 0, 0.8], across: [0, -0.8, 0] }
  // Frames of a sixtieth after the merger at which the hole is read, and what it is read against
  const AFTER = 30
  const leftBy = spins => {
    const left = createPair()
    mergeSpins(left, 1, 1, ...spins, ...spins, 0, 0, 1)
    return left
  }
  // The oval of a hole drawn out `size` of its radius along the angle `along` of the plane facing the camera, as
  // the composite reads it on the picture: xx, xy, yy
  const ovalSeen = (size, along) => [size * Math.cos(2 * along), 2 * size * Math.sin(2 * along), -size * Math.cos(2 * along)]

  law('The hole two leave reaches the composite pass ringing in the tones of its own spin: with their spins along the way they turned the oval they drew out turns on at its m = 2 tone, fading at its rate; with equal holes spinning 0.8 in the plane they circled its spin leans 30 degrees from their axis and the oval is the sum of the five about it', t => {
    const { kerrTone } = m.ringdown
    const { RING_TONES, RING_TERM_FLOATS, createRing, turnRing, ringShape, shapeForm } = m.ring_modes
    const defaults = m.particle_store.useParticleStore.getState()
    const most = defaults.ringdownAmplitude * defaults.companionOval
    const still = kerrTone(0, 2, { pitch: 0, fade: 0 })
    const tone = { pitch: 0, fade: 0 }
    const time = AFTER / 60
    for (const [way, settings] of [['along', ALONG], ['across', ACROSS]]) {
      const left = leftBy(SPINS[way])
      const lean = Math.acos(left.spinZ) * 180 / Math.PI
      const met = frameOf(m, settings, { frames: 1 }).composite
      const after = frameOf(m, settings, { frames: 1 + AFTER }).composite
      // As they meet the oval is drawn out along the line they met on, Merger Oval of Wobble Size long
      const drawn = ovalSeen(most, met.pairPhase)
      t.near(`spins ${way} their plane's axis (the hole they leave spins ${left.spin.toFixed(4)}, ${lean.toFixed(2)} degrees from it): the oval as they meet, xx`, met.holeOvalXX, drawn[0], 1e-12)
      t.near('its xy', met.holeOvalXY, drawn[1], 1e-12)
      t.near('its yy', met.holeOvalYY, drawn[2], 1e-12)
      // Its five tones, as the composite is handed them: the table's at its spin, in one measure. The rows are
      // 32-bit floats
      kerrTone(left.spin, 2, tone)
      const pitch = after.ringWave[0]
      const fade = after.ringWave[1]
      const stillPitch = pitch * still.pitch / tone.pitch
      const stillFade = fade * still.fade / tone.fade
      for (let term = 1; term < RING_TONES; term++) {
        kerrTone(left.spin, 2 - term, tone)
        t.within(`the pitch of m = ${2 - term} against m = 2's, as the table's`, after.ringWave[term * RING_TERM_FLOATS] / pitch, tone.pitch / kerrTone(left.spin, 2, { pitch: 0, fade: 0 }).pitch, 1e-6)
      }
      // The hole as the law splits it: the oval drawn out along the line they met on, turning about the way
      // they turned (the scene's z), about the spin they left
      const ring = createRing()
      turnRing(ring, left.spin, left.spinX, left.spinY, left.spinZ, 0, 0, 1, Math.cos(met.pairPhase), Math.sin(met.pairPhase), 0, stillPitch, stillFade)
      const shape = ringShape(ring, time, new Float64Array(6))
      const seen = [0, 0, 0]
      shapeForm(shape, 1, 0, 0, 0, 1, 0, seen, 0)
      t.near(`${time} s on, the oval along the picture's right, against the five tones of its spin`, after.holeOvalXX, most * seen[0], 1e-6 * most)
      t.near('across the two', after.holeOvalXY, most * seen[1], 1e-6 * most)
      t.near('along its down', after.holeOvalYY, most * seen[2], 1e-6 * most)
      if (way === 'along') {
        // One oval turning on: as long as it was, faded at the m = 2 rate, turned by its pitch, as one tone rang
        const turning = ovalSeen(most * Math.exp(-fade * time), met.pairPhase + pitch * time / 2)
        t.near(`spins along: ${time} s on, against one oval turning at m = 2's tone, xx`, after.holeOvalXX, turning[0], 1e-6 * most)
        t.near('its xy', after.holeOvalXY, turning[1], 1e-6 * most)
        t.near('its yy', after.holeOvalYY, turning[2], 1e-6 * most)
        for (let term = 1; term < RING_TONES; term++) {
          const at = term * RING_TERM_FLOATS
          t.below(`spins along: the size of m = ${2 - term} on the sky`, Math.max(...Array.from(after.ringWave.slice(at + 2, at + 8), Math.abs)), 1e-9)
        }
      } else {
        // The lean is Hofmann, Barausse and Rezzolla's sum of the spins and the orbit (held above), some 30
        // degrees; m = 2 carries cos^4 of half of it, the rest rings in the other four
        t.near('spins across: its lean from their axis, degrees', lean, 30, 0.5)
        const part = term => {
          const parts = ring.shape.slice(term * 12, term * 12 + 12)
          const squares = [0, 3, 5, 6, 9, 11].reduce((sum, at) => sum + parts[at] ** 2, 0) + 2 * [1, 2, 4, 7, 8, 10].reduce((sum, at) => sum + parts[at] ** 2, 0)
          return Math.sqrt(squares) / 2
        }
        t.near('spins across: the part of the oval m = 2 carries, against cos^4 of half the lean', part(0), Math.cos(lean * Math.PI / 360) ** 4, 1e-12)
        for (let term = 1; term < RING_TONES; term++) {
          const at = term * RING_TERM_FLOATS
          t.above(`spins across: the size of m = ${2 - term} on the sky`, Math.max(...Array.from(after.ringWave.slice(at + 2, at + 8), Math.abs)), 1e-3)
        }
      }
    }
  })

  law('With their spins along the way they turned, the merger\'s wave is the one turning oval it was, on the sky and through the quarter wobble it takes over from the pair\'s; on the sheet it rises along the oval\'s long axis as it stands in the scene', t => {
    const { RING_TONES, RING_TERM_FLOATS, ringTone } = m.ring_modes
    const smooth = (from, to, x) => {
      const s = Math.min(Math.max((x - from) / (to - from), 0), 1)
      return s * s * (3 - 2 * s)
    }
    const sum = (terms, n, emitted) => {
      let total = 0
      for (let term = 0; term < RING_TONES; term++) {
        const at = term * RING_TERM_FLOATS
        total += ringTone(terms[at], terms[at + 1], terms[at + 2], terms[at + 3], terms[at + 4], terms[at + 5], terms[at + 6], terms[at + 7], n[0], n[1], emitted)
      }
      return total
    }
    const met = frameOf(m, ALONG, { frames: 1 }).composite.pairPhase
    const frame = frameOf(m, ALONG, { frames: 4 })
    const seen = frame.composite
    const pitch = seen.ringWave[0]
    const fade = seen.ringWave[1]
    const handover = seen.gravityWaveHandover
    t.within('the seconds the wave takes over in: a quarter of its wobble', handover, Math.PI / (2 * pitch), 1e-6)
    // The slide as the composite drew the merger before its tones (composite_waves.ts): the oval turned an eighth
    // c = (-sin, cos) of twice its angle as the wave left, the pair's plane facing the camera
    const planeQuad = (v, c) => c[0] * (v[0] * v[0] - v[1] * v[1]) + c[1] * 2 * v[0] * v[1]
    const equator = frame.grid.equator
    for (const angle of [0, 0.7, 1.9, 3.5, 5.6]) {
      const n = [Math.cos(angle), Math.sin(angle)]
      const across = [-n[1], n[0]]
      for (const share of [-0.8, -0.3, 0.2, 1, 3]) {
        const emitted = share * handover
        const turn = 2 * met + pitch * emitted
        const weight = smooth(-handover, handover, emitted)
        const c = [-Math.sin(turn) * weight, Math.cos(turn) * weight]
        const was = -(2 * planeQuad(across, c) + planeQuad(n, c)) * Math.exp(-Math.max(emitted, 0) * fade)
        t.near(`the sky's slide at ${angle} rad, ${share} of the handover after the wave left`, sum(seen.ringWave, n, emitted) * weight, was, 1e-6)
        // The sheet: n there is the scene's direction along its two directions; the oval stands at the line they
        // met on turned by half the pitch as it left
        const scene = [0, 1, 2].map(axis => n[0] * equator[axis] + n[1] * equator[3 + axis])
        const long = met + pitch * emitted / 2
        const rise = (Math.cos(2 * long) * (scene[0] ** 2 - scene[1] ** 2) + Math.sin(2 * long) * 2 * scene[0] * scene[1]) * Math.exp(-Math.max(emitted, 0) * fade)
        t.near('the sheet\'s rise there, against the oval in the scene', sum(seen.ringSheet, n, emitted) * weight, rise * weight, 1e-6)
      }
    }
  })

  law('The pair\'s spiral wave trails the pair on the sheet as on the sky: a crest farther out stands where the line between the two stood when it left, behind it as the pair turns', t => {
    for (const [name, settings] of [
      ['straight on', { companionSize: 0.5, companionDistance: 8 }],
      ['turning the other way', { companionSize: 0.5, companionDistance: 8, companionSpeed: -1 }],
      ['in 3D, its orbit tilted 30 degrees', { threeD: true, cameraYaw: 30, cameraPitch: 40, companionSize: 0.5, companionDistance: 8, companionTilt: 30 }],
      ['in 3D, its orbit tilted past the sheet, 150 degrees', { threeD: true, cameraYaw: 30, cameraPitch: 40, companionSize: 0.5, companionDistance: 8, companionTilt: 150 }]
    ]) {
      const on = { fieldEnabled: false, cameraFloat: 0, gridSheet: 1, ...settings }
      const before = frameOf(m, on, { frames: 20 })
      const now = frameOf(m, on, { frames: 21 })
      // The angle each draws the pair at, and the way it runs from one frame to the next; a crest at the distance
      // d from the middle stands at that angle less the pitch times d (sheetWave, composite_waves.ts)
      const runs = (a, b) => Math.sign(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
      const sheetRuns = runs(before.grid.wave[9], now.grid.wave[9])
      const skyRuns = runs(before.composite.pairPhase, now.composite.pairPhase)
      t.is(`${name}: on the sheet the crest farther out stands back against the way the pair runs`, Math.sign(now.grid.wave[10]), sheetRuns)
      t.is('on the sky', Math.sign(now.composite.pairPitch), skyRuns)
    }
  })

  law('Once the two are one, nothing is left to precess: the plane and the spins stand where the merger left them', t => {
    const pair = createPair()
    stepPair(pair, 1, 0, 1, 0, SHADOW_SHARE, 1 / 60, 0, CLOSEST, 0)
    t.is('how far the two have merged', pair.merged, 1)
    precessPair(pair, 1, 0, 1, SHADOW_SHARE, 1 / 60, CLOSEST, 1, 0, 0, 1, 0.9, 0, 0, 0, 0.5, 0)
    t.is('radians turned in a step after the merger', pair.precessed, 0)
  })

  // A pair that stands still, a second hole 24 radii from a main one 5% of the short side, with nothing else
  // on; seen straight on the two stand at one depth, the pivot's
  const STILL = { cameraFloat: 0, companionSpeed: 0, companionWaves: 0, fieldEnabled: false, companionDistance: 24, blackHoleSize: 5 }
  const STRAIGHT = { ...STILL, cameraYaw: 0, cameraPitch: 0 }

  law('The second hole\'s lens is as strong as its mass: at one depth its Einstein ring is the main one\'s times the root of its Size, as advance hands the two to the composite pass', t => {
    const rings = settings => frameOf(m, settings).composite
    for (const [size, root] of [[0.25, 0.5], [0.5, Math.SQRT1_2], [1, 1], [2, Math.SQRT2]]) {
      const seen = rings({ ...STRAIGHT, companionSize: size })
      t.near(`the second ring over the first at Size ${size}`, seen.companionEinstein / seen.einstein, root, 1e-9)
    }
    const quarter = rings({ ...STRAIGHT, companionSize: 0.25 })
    t.near('the first ring at Size 0.25, in its shadow\'s radii: Einstein Radius, 1.7', quarter.einstein / quarter.horizon, 1.7, 1e-9)
    t.near('the second ring there, in its own shadow\'s radii: 1.7 over the root of 0.25', quarter.companionEinstein / quarter.companionRadius, 3.4, 1e-9)
    const ways = [
      ['with 3D off', { threeD: false }], ['with the camera 10 radii nearer', { cameraMoveIn: 10 }],
      ['with the lens half formed', { lensingFormed: 0.5 }], ['at Einstein Radius 6', { lensingRadius: 6 }]
    ]
    for (const [way, over] of ways) {
      const seen = rings({ ...STRAIGHT, companionSize: 0.25, ...over })
      t.near(`the second ring over the first at Size 0.25 ${way}`, seen.companionEinstein / seen.einstein, 0.5, 1e-9)
    }
    // At two depths each ring squared goes as its own shadow's radius on the screen, the mass over the
    // distance: from either side of an orbit 8 radii wide one hole stands well before the other
    for (const yaw of [90, -90]) {
      const seen = rings({ ...STILL, cameraYaw: yaw, cameraPitch: 0, companionSize: 0.25, companionDistance: 8 })
      t.near(`the square of the second ring over the first, against the second shadow over the first (${(seen.companionRadius / seen.horizon).toFixed(3)}), from ${yaw} degrees round`, (seen.companionEinstein / seen.einstein) ** 2, seen.companionRadius / seen.horizon, 1e-9)
    }
  })

  law('Front Reach counts the nearer hole\'s own Einstein rings, in its shadow\'s radii', t => {
    // Front Reach 2: twice the ring. The main hole's is Einstein Radius of its shadow's radii; the second
    // hole's, the wider for its shadow by the law above
    for (const [yaw, secondNearer] of [[90, false], [-90, true]]) {
      const frame = frameOf(m, { ...STILL, cameraYaw: yaw, cameraPitch: 0, companionSize: 0.25, companionDistance: 8, threeDFrontReach: 2 })
      const seen = frame.composite
      t.is(`the second hole is the nearer from ${yaw} degrees round`, frame.step.companionFront < frame.step.holeFront, secondNearer)
      const ring = secondNearer ? seen.companionEinstein / seen.companionRadius : seen.einstein / seen.horizon
      t.near('the reach the step is handed there, against twice the nearer ring in its shadow\'s radii', frame.step.frontReach, 2 * ring, 1e-9)
    }
  })
}
