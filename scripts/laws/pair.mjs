// The pair of black holes (src/lib/companion.ts): its orbit, the spin and tone of the hole it leaves, and the second
// hole's lens as `advance` hands it to the composite pass (src/lib/scene.ts, through stand_in.mjs). A horizon's ringing
// is ringing.mjs's.
//
// Units: the main hole's r_s and c, G m1 = 1/2. The gap in them is `pair.gap` x SHADOW_RADII; a second of the scene is
// `clock` of r_s / c, the world's light over the main hole's r_s, which the scene hands stepPair (holeTime in units.ts,
// halved).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AT_REST, frameOf, sceneOf } from './stand_in.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { ringThrough, shadowThrough } from './direct.mjs'

// The remnant's checks (scripts/remnant): surfinBH's evaluation of NRSur7dq4Remnant and SEOBNRv5HM's turn (checks.json,
// by build.py and turn.py), and pairs followed over their last 100 M by NRSur7dq4's dynamics (last_stretch.json, by
// last_stretch.py)
const remnantChecks = name => JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../remnant', name), 'utf8'))

// The scene's default shadow, a share of the short side
const SHADOW_SHARE = 0.08

// Two equal holes one from the first step (Distance 0), straight on with nothing else: their orbit's plane faces the
// camera, its two directions the picture's right and down, and the sheet is on so its equator can be read. Spins of
// 0.8, both one way: ALONG the turn (Spin Tilt 180: the scene's z runs away from the camera, the axis of a pair turning
// clockwise to the eye) or ACROSS, in the plane
export const MERGED = { ...AT_REST, fieldEnabled: false, companionSize: 1, companionDistance: 0, gridSheet: 1 }
export const ALONG = { ...MERGED, blackHoleSpin: 0.8, spinTilt: 180, companionOwnSpin: 0.8, companionSpinTilt: 180 }
export const ACROSS = { ...MERGED, blackHoleSpin: 0.8, spinTilt: 90, spinAxis: 0, companionOwnSpin: 0.8, companionSpinTilt: 90, companionSpinAxis: 0 }
// The spins as the scene lays them (y down, z away from the camera); `along` is the way the pair turned
export const SPINS = { along: [0, 0, 0.8], across: [0, -0.8, 0] }

/**
 * The hole two equal holes of the same `spins` leave, built from what the scene was given: SEOBNRv5HM's fits for their
 * spins along the orbit's axis (the scene's z), carried about the spin they leave. `met`: the angle on the picture of
 * the line they met on, from the lighter hole to the heavier (the main one, no lighter: the line runs back from the
 * second). `m`: the laws' bundle. `phases`: what reads the modes' phases, the model's tables (merger_attach.ts) by
 * default, null for none
 */
export function leftRing (m, spins, met, phases = m.merger_attach) {
  const left = m.companion.createPair()
  m.companion.mergeSpins(left, 1, 1, ...spins, ...spins, 0, 0, 1)
  const chi = spins[2]
  const fits = m.merger_fits.createMergerFits()
  m.merger_fits.fitMerger(1, chi, chi, fits, phases)
  const ring = m.merger_ring.createMergerRing()
  m.merger_ring.buildMergerRing(ring, fits, fits.finalMass, left.spin, left.spinX, left.spinY, left.spinZ, 0, 0, 1, -Math.cos(met), -Math.sin(met), 0)
  return { left, ring, chi }
}

// One M (the two equal holes' whole mass, the unit of the model's fits) in seconds of the scene: a hole of M has a
// shadow of twice SHADOW_SHARE of a 1080p frame's short side, 2 SHADOW_RADII M across (the one drawn once they are one
// is less by what the waves carried), and light crosses LIGHT_SPEED short sides a second at Orbit Speed 1
export const mergedUnit = m => 2 * SHADOW_SHARE * 1080 / (2 * m.units.SHADOW_RADII * m.units.LIGHT_SPEED * 1080)

// A metric's slopes and symbols in differences, for the laws of a field (of two holes below, and of the light in it,
// echo.mjs). slope: d f / dX^mu at X (f a number or nested arrays), fourth-order differences of step h
const slope = (f, X, mu, h) => {
  const at = k => f(X.map((x, i) => (i === mu ? x + k * h : x)))
  const [a, b, c, d] = [at(-2), at(-1), at(1), at(2)]
  const comb = (p, q, r, s) => typeof p === 'number' ? (p - 8 * q + 8 * r - s) / (12 * h) : p.map((_, i) => comb(p[i], q[i], r[i], s[i]))
  return comb(a, b, c, d)
}
const inverse4 = g => {
  const rows = g.map((row, i) => [...row, ...[0, 1, 2, 3].map(j => (i === j ? 1 : 0))])
  for (let i = 0; i < 4; i++) {
    let pivot = i
    for (let r = i + 1; r < 4; r++) if (Math.abs(rows[r][i]) > Math.abs(rows[pivot][i])) pivot = r
    ;[rows[i], rows[pivot]] = [rows[pivot], rows[i]]
    const lead = rows[i][i]
    for (let c = 0; c < 8; c++) rows[i][c] /= lead
    for (let r = 0; r < 4; r++) {
      if (r === i) continue
      const by = rows[r][i]
      for (let c = 0; c < 8; c++) rows[r][c] -= by * rows[i][c]
    }
  }
  return rows.map(row => row.slice(4))
}
export const FOUR = [0, 1, 2, 3]
export const christoffel = (metric, X, h) => {
  const up = inverse4(metric(X))
  const d = FOUR.map(mu => slope(metric, X, mu, h))
  return FOUR.map(l => FOUR.map(mu => FOUR.map(nu => FOUR.reduce((sum, s) => sum + 0.5 * up[l][s] * (d[mu][s][nu] + d[nu][s][mu] - d[s][mu][nu]), 0))))
}

export default function pair ({ law, waiting }, m) {
  const { createPair, mergeSpins, precessPair, stepPair } = m.companion
  const { SHADOW_RADII, LIGHT_SPEED } = m.units

  // The scene's defaults with a second hole of half the mass (none by default), 8 radii off a hole 8% of the short
  // side. Inspiral 1 is nature's
  const SIZE = 0.5
  const DISTANCE = 8
  const CLOSEST = 1
  const clock = LIGHT_SPEED * SHADOW_RADII / SHADOW_SHARE
  // Peters' law in these units: d(a^4) / dt = -(256 / 5) G^3 m1 m2 (m1 + m2) / c^5 = -6.4 size (1 + size). Held below
  // light: the gap closes no faster than w, at which the lighter hole (M / m1 of the gap's speed from its centre) meets
  // c with the turn at its fastest, Kepler's at the larger of the Orbit Floor and the gap where the horizons meet (r_s
  // + size r_s without spin)
  const closing = 6.4 * SIZE * (1 + SIZE)
  const MEET = 1 + SIZE
  const TOP = Math.sqrt(((1 + SIZE) / Math.max(1, SIZE)) ** 2 - (1 + SIZE) / 2 / Math.max(m.companion.orbitFloor(SIZE, CLOSEST, 0, 0), MEET))
  const span = (a0, a1) => (a0 ** 4 - a1 ** 4) / closing + (a0 - a1) / TOP

  // The pair after `seconds` of the scene in frames of `dt`; the dt 0 step before them sets the gap
  function flown (seconds, dt) {
    const pair = createPair()
    stepPair(pair, SIZE, DISTANCE, 1, 0, clock, 0, 0, CLOSEST, 1)
    const from = pair.gap * SHADOW_RADII
    const frames = Math.round(seconds / dt)
    for (let frame = 1; frame <= frames; frame++) stepPair(pair, SIZE, DISTANCE, 1, 0, clock, dt, frame * dt, CLOSEST, 1)
    return { pair, from, to: pair.gap * SHADOW_RADII, time: frames * dt * clock }
  }

  law('The pair\'s waves close its gap from a0 to a1 in (a0^4 - a1^4) / (6.4 size (1 + size)) + (a0 - a1) / w r_s / c at Inspiral 1, w the top speed that keeps either hole below light, the same at any frame rate, and the two are one where their horizons meet', t => {
    const slow = flown(600, 1 / 30)
    const fast = flown(600, 1 / 240)
    t.above('r_s the gap closed in 600 s', slow.from - slow.to, 1)
    t.within('r_s / c it took, in frames of 1/30 s', slow.time, span(slow.from, slow.to), 1e-3)
    t.within('r_s / c it took, in frames of 1/240 s', fast.time, span(fast.from, fast.to), 1e-3)
    t.within('the gap after 600 s in frames of 1/240 s against 1/30 s, r_s', fast.to, slow.to, 1e-9)
    // The two are one hole when the gap reaches the horizons' radii
    const merger = span(DISTANCE * SHADOW_RADII, MEET) / clock
    const before = flown(merger - 0.5, 1 / 30)
    const after = flown(merger + 0.5, 1 / 30)
    t.above('the gap half a second before the horizons meet, r_s past where they meet', before.to - MEET, 0)
    t.below('how far the two have merged half a second before', before.pair.merged, 1)
    t.is('the gap half a second after, r_s', after.to, 0)
    t.is('how far the two have merged half a second after', after.pair.merged, 1)
  })

  law('No hole of a pair moves at or past light (E42, E50): every hole speed the scene hands the step over the last second before the closest pair merges and the frame it merges in, at Inspiral 1 and 300 and at both ends of Orbit Speed, below light\'s; the frame the two holes\' places become their centre\'s is a cut, both at no speed (E57)', t => {
    // Size 1 at the Orbit Floor, 5.7 r_s apart, the main one of Spin 0.9 100 degrees off the orbit's axis, precessing,
    // at Orbit Speed's two ends, whose time runs the pair against the world's light. The floor comes from the spin
    // along the orbit, -0.9 cos 100 degrees the way the pair turns (Spin Tilt 180 lays it along a pair turning at Orbit
    // Speed above 0), which precession keeps for one spin
    const { min, max } = m.simulation_specs.SIMULATION_SETTING_SPECS.companionSpeed
    for (const [inspiral, speed] of [[1, min], [1, max], [300, min], [300, max]]) {
      const along = (speed > 0 ? 1 : -1) * -0.9 * Math.cos(100 * Math.PI / 180)
      const { scene, input } = sceneOf(m, {
        fieldEnabled: false, companionSize: 1, companionDistance: 5.7 / SHADOW_RADII, companionClosest: 5.7 / m.companion.orbitFloor(1, 1, along, 0),
        companionInspiral: inspiral, companionSpeed: speed, companionPrecession: 1, blackHoleSpin: 0.9, spinTilt: 100
      })
      const frames = []
      for (let frame = 0; frame < 60 * 10 && !(frames.length > 0 && frames[frames.length - 1].since > 0.1); frame++) {
        scene.advance(1 / 60, input)
        const step = scene.frame.step
        const light = step.light * step.holeDepth / step.focal
        frames.push({
          time: (frame + 1) / 60, since: scene.measure().pair.since,
          first: Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ) / light,
          second: Math.hypot(step.companionVelX, step.companionVelY, step.companionVelZ) / light
        })
      }
      const met = frames.findIndex(f => f.since >= 0)
      t.above(`Inspiral ${inspiral}, Orbit Speed ${speed}: the frame they merge in`, met, 0)
      const last = frames.slice(Math.max(0, met - 60), met + 1)
      t.below(`Inspiral ${inspiral}, Orbit Speed ${speed}: the main hole's fastest over the last second and the merger's frame, in light's speed`, Math.max(...last.map(f => f.first)), 1)
      t.below(`Inspiral ${inspiral}, Orbit Speed ${speed}: the second hole's fastest, in light's speed`, Math.max(...last.map(f => f.second)), 1)
      t.above(`Inspiral ${inspiral}, Orbit Speed ${speed}: the second hole's fastest, moving`, Math.max(...last.map(f => f.second)), 0.01)
      t.is(`Inspiral ${inspiral}, Orbit Speed ${speed}: the holes' speeds in the frame they merge in`, frames[met].first + frames[met].second, 0)
    }
  })

  law('No hole of a pair moves at or past light at Orbit Speed\'s ends (E50): two holes from Size 0.01 to the slider\'s top, at the lowest Orbit Floor and the highest Inspiral, spinning or not, each below light\'s speed at every gap from where their horizons meet out to ten times it', t => {
    const specs = m.simulation_specs.SIMULATION_SETTING_SPECS
    const { horizonGap } = m.companion
    // `perSecond`: r_s the world's light runs a second. Each gap is a pair's first step (dt 0), whose velocities are
    // the turn and the closing there
    const perSecond = 39
    for (const speed of [specs.companionSpeed.min, specs.companionSpeed.max]) {
      let fastest = 0
      let where = ''
      for (const size of [0.01, 0.1, 1, 10, specs.companionSize.max]) {
        for (const spin of [0, 0.998]) {
          const meet = horizonGap(size, spin, spin)
          for (let k = 0; k <= 400; k++) {
            const pair = createPair()
            const gap = meet * (1 + 1e-6 + 9 * (k / 400) ** 3)
            stepPair(pair, size, gap / SHADOW_RADII, speed, 0, perSecond, 0, 0, specs.companionClosest.min, specs.companionInspiral.max, 0, 0, spin, spin)
            const beta = Math.max(Math.hypot(pair.mainVX, pair.mainVY), Math.hypot(pair.companionVX, pair.companionVY)) * SHADOW_RADII / perSecond
            if (beta > fastest) {
              fastest = beta
              where = `Size ${size}, both at Spin ${spin}, ${(gap / meet).toFixed(4)} of the gap the horizons meet at`
            }
          }
        }
      }
      t.below(`Orbit Speed ${speed}: the fastest hole, in light's speed (${where})`, fastest, 1)
      t.above(`Orbit Speed ${speed}: the fastest hole, near light at the merger`, fastest, 0.9)
    }
  })

  law('The pair turns at Kepler\'s rate for its two masses, omega^2 a^3 = G (m1 + m2) = (1 + size) / 2', t => {
    for (const seconds of [0, 300, 900]) {
      const { pair, to } = flown(seconds, 1 / 60)
      const omega = pair.omega / clock
      t.within(`omega^2 a^3 at a gap of ${to.toFixed(2)} r_s`, omega * omega * to * to * to, (1 + SIZE) / 2, 1e-9)
    }
  })

  // mergeSpins' remnant spin, signed along the orbit's axis: `size` the second hole's mass over the main's, `main` and
  // `second` their spins along that axis
  const left = (size, main, second, share = 1) => {
    const pair = createPair()
    mergeSpins(pair, size, share, 0, 0, main, 0, 0, second, 0, 0, 1)
    return { pair, signed: pair.spin * Math.sign(pair.spinZ) }
  }

  // Healy, Lousto and Zlochower (2014, PRD 90 104004), "The final remnant mass and spin", the remnant's spin by its
  // isolated horizon: their runs Q<q>_<a small>_<a large>, q = m small / m large, spins along the orbit (the large
  // hole's -2/3 and 5/6 at q = 1/3 and 1/6 as their initial data give them), and the q = 0.1 run (0.261 +- 0.002).
  // Hofmann, Barausse and Rezzolla fitted their law to these among 246 such runs; their fit (n_M = 1, n_J = 2) leaves
  // residuals of mean -0.000215 and rms 0.00198, the runs' own scatter (0.002, the mean difference between twin runs of
  // two groups)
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
    // k_00 is set so two equal spinless holes leave what Scheel et al. (2009) measured
    t.near('two equal holes without spin: 0.68646 +- 0.00004 (Scheel et al. 2009)', left(1, 0, 0).signed, 0.68646, 0.00004)
    t.near('the same pair with the second hole the larger, at q = 1/2', left(2, 0.8, -0.4).signed, left(0.5, -0.4, 0.8).signed, 1e-12)
  })

  // ISCO energy and angular momentum per unit mass at spin a (Bardeen, Press and Teukolsky 1972)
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
      // The paper's own form: l from a_tot and a_eff at the effective angles, |a_fin| from the five terms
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
      const add = [0, 1, 2].map(axis => (main[axis] + second[axis] * q * q) / (1 + q) ** 2 + (axis === 2 ? l * nu : 0))
      const length = Math.hypot(...add)
      t.near('its axis, along the orbit\'s', pair.spinZ, add[2] / length, 1e-12)
      t.near('its axis, across', pair.spinX, add[0] / length, 1e-12)
    }
    // Clamped to Thorne's 0.998 whatever Merger Spin asks of the orbit
    t.is('the spin of two holes of 0.998 with Merger Spin 28', left(1, 0.998, 0.998, 28).pair.spin, 0.998)
  })

  law('The mode that carries the most of the ringing of the hole two leave rings in its own spin\'s tone, m = 2 where it spins the way the pair turned and m = -2 against it', t => {
    const tone = { pitch: 0, fade: 0 }
    const still = m.ringdown.kerrTone(0, 2, 2, { pitch: 0, fade: 0 })
    for (const [q, small, large, way] of [[1, 0, 0, 2], [1 / 2, 0.8, 0.8, 2], [1 / 5, 0, -0.8, -2], [1 / 6, 0, -5 / 6, -2]]) {
      const { pair, signed } = left(q, large, small)
      t.is(`it spins ${way > 0 ? 'with' : 'against'} the orbit at q = ${q.toFixed(3)}, spins ${small} and ${large}`, Math.sign(signed), Math.sign(way))
      m.ringdown.kerrTone(pair.spin, 2, way, tone)
      t.within(`how many times higher it rings than a hole without spin, at spin ${pair.spin.toFixed(4)}`, pair.ringPitch, tone.pitch / still.pitch, 1e-12)
      t.within('how many times longer it rings', pair.ringLength, still.fade / tone.fade, 1e-12)
    }
  })

  // AFTER is in frames of 1/60 s past the merger
  const AFTER = 30
  const MERGED_UNIT = mergedUnit(m)

  law('The hole two leave reaches the composite pass as SEOBNRv5HM rings about its own spin, Merger Oval of Wobble Size times its peak against two equal holes\' without spin. Equal holes leave no shape of odd l, so its outline on the picture of their plane has no harmonic of odd order however its spin leans; with their spins along the way they turned it has no mean either, and with them in the plane they circled its spin leans 30 degrees from their axis and the mean it starts without grows as its modes about that spin part', t => {
    const { mergerShape } = m.merger_ring
    const { peakStrain } = m.merger_fits
    const defaults = m.particle_store.useParticleStore.getState()
    const time = AFTER / 60
    // A horizon's shape on the picture: mean, then h_1 to h_5 (re, im); odd: h_1, h_3, h_5
    const odd = shape => Math.max(...[1, 2, 5, 6, 9, 10].map(at => Math.abs(shape[at])))
    for (const [way, settings] of [['along', ALONG], ['across', ACROSS]]) {
      const meeting = sceneOf(m, settings)
      meeting.scene.advance(1 / 60, meeting.input)
      const met = meeting.scene.frame.composite
      const after = frameOf(m, settings, { frames: 1 + AFTER }).composite
      const { left, ring, chi } = leftRing(m, SPINS[way], meeting.scene.measure().pair.phase)
      const lean = Math.acos(left.spinZ) * 180 / Math.PI
      const most = defaults.ringdownAmplitude * defaults.companionOval * peakStrain(1, chi, chi) / peakStrain(1, 0, 0)
      t.within(`spins ${way}: an M of the pair in seconds, as the composite steps through the table`, after.mergerStep / ring.step, MERGED_UNIT, 1e-12)
      // The plane seen straight on: the horizon read along the picture's right and down. The pass gets 32-bit floats
      const shapes = []
      for (const [when, seen, since] of [['as they meet', met, 0], [`${time} s on`, after, time]]) {
        const want = mergerShape(ring, since / MERGED_UNIT, 1, 0, 0, 0, 1, 0, most, new Float64Array(11), 0)
        const off = Math.max(...want.map((part, at) => Math.abs(seen.holeOval[at] - part)))
        t.below(`spins ${way} (the hole they leave spins ${left.spin.toFixed(4)}, ${lean.toFixed(2)} degrees from their axis), ${when}: the eleven harmonics of its shape against the model's, a share of Merger Oval's`, off / most, 1e-6)
        // Equal holes have no (3,3) or (5,5), the odd-l modes that are shapes; (3,2), (2,1) and (4,3) twist the horizon
        // without changing its shape; of l = 2 and 4 only m of even order reach the plane round the axis they turned
        // about
        t.below(`spins ${way}, ${when}: its harmonics of odd order, a share of Merger Oval's`, odd(seen.holeOval) / most, 1e-9)
        shapes.push(seen.holeOval)
      }
      if (way === 'along') {
        for (const [at, shape] of shapes.entries()) t.below(`spins along, ${at ? `${time} s on` : 'as they meet'}: its mean, a share of Merger Oval's`, Math.abs(shape[0]) / most, 1e-9)
      } else {
        // The lean is Hofmann, Barausse and Rezzolla's sum of the spins and the orbit (held above), some 30 degrees. As
        // they meet Wigner's rotation leaves the shape the orbit's, where the model has no m = 0 mode; its modes about
        // the leaning spin then ring at tones of their own, and what of them turns as m = 0 about the axis they turned
        // about no longer cancels: the outline breathes
        t.near('spins across: its lean from their axis, degrees', lean, 30, 0.5)
        t.below('spins across, as they meet: its mean, a share of Merger Oval\'s', Math.abs(shapes[0][0]) / most, 1e-9)
        t.above(`spins across, ${time} s on: its mean, a share of Merger Oval's`, Math.abs(shapes[1][0]) / most, 1e-3)
      }
    }
  })

  law('The pair\'s spiral wave trails the pair on the sheet: a crest farther out stands where the line between the two stood when it left, behind it as the pair turns', t => {
    for (const [name, settings] of [
      ['its orbit in the sheet', { companionSize: 0.5, companionDistance: 8 }],
      ['turning the other way', { companionSize: 0.5, companionDistance: 8, companionSpeed: -1 }],
      ['its orbit tilted 30 degrees', { cameraYaw: 30, cameraPitch: 40, companionSize: 0.5, companionDistance: 8, companionTilt: 30 }],
      ['its orbit tilted past the sheet, 150 degrees', { cameraYaw: 30, cameraPitch: 40, companionSize: 0.5, companionDistance: 8, companionTilt: 150 }]
    ]) {
      const on = { fieldEnabled: false, cameraFloat: 0, gridSheet: 1, ...settings }
      const before = frameOf(m, on, { frames: 20 })
      const now = frameOf(m, on, { frames: 21 })
      // The angle the sheet draws the pair at, and the way it runs frame to frame; a crest d from the middle stands at
      // that angle less pitch x d (sheetWave in sheet_glsl.ts)
      const runs = (a, b) => Math.sign(Math.atan2(Math.sin(b - a), Math.cos(b - a)))
      const sheetRuns = runs(before.grid.wave[9], now.grid.wave[9])
      t.is(`${name}: on the sheet the crest farther out stands back against the way the pair runs`, Math.sign(now.grid.wave[10]), sheetRuns)
    }
  })

  // E radiated over the whole mass by holes without spin: Barausse, Morozova and Rezzolla's fit (2012, ApJ 758 63, eq.
  // 18 at a spin of 0, where E_isco = sqrt(8) / 3 and p0 = 0.04827), nu = m1 m2 / M^2
  const radiated = size => {
    const nu = size / (1 + size) ** 2
    return (1 - Math.sqrt(8) / 3) * nu + 4 * nu * nu * (4 * 0.04827 + Math.sqrt(8) / 3 - 1)
  }

  law('The hole two leave weighs what they weighed less what their waves carried away, (1 + q) (1 - E / M) of the main hole: one mass for its shadow, its lens, the field\'s pull and its ringing', t => {
    const { finalMass } = m.merger_fits
    // What advance hands of each hole, each going as its mass: to the composite its shadow as the frame projects it
    // (SHADOW_RADII r_s at its distance); to the field's step its radius, whose pull goes as it (G M = c^2 r_s / 2); to
    // the lens r_s over its camera's distance, which the hole's rays are traced from
    const seen = settings => {
      const frame = frameOf(m, settings)
      return { shadow: frame.composite.holeProjected, step: frame.step.holeRadius, lens: frame.composite.traceU }
    }
    for (const [name, settings, size, chi] of [
      ['two equal holes without spin', MERGED, 1, 0],
      ['a second hole of a quarter the mass, without spin', { ...MERGED, companionSize: 0.25 }, 0.25, 0],
      ['two equal holes of spin 0.8 along the way they turned', ALONG, 1, 0.8]
    ]) {
      const alone = seen({ ...settings, companionSize: 0 })
      const left = seen(settings)
      const mass = left.shadow / alone.shadow
      const q = size <= 1 ? 1 / size : size
      // The ringing's mass: the fit SEOBNRv5HM's merger-ringdown takes, the scene's own without the surrogate's table
      // (pair.remnant, which buildMergerRing is handed)
      const ringing = (1 + size) * finalMass(q, chi, chi)
      if (chi === 0) t.within(`${name}: its mass in the main hole's, against (1 + q) (1 - E / M) by Barausse, Morozova and Rezzolla`, mass, (1 + size) * (1 - radiated(size)), 1e-3)
      t.within(`${name}: its shadow's mass, against the mass its ringing is worked out for`, mass, ringing, 1e-9)
      t.within(`${name}: the mass the field's step pulls by`, left.step / alone.step, ringing, 1e-9)
      t.within(`${name}: the r_s its lens is traced in, over its distance, against the lone main hole's`, left.lens / alone.lens, ringing, 1e-9)
      t.below(`${name}: its mass against the two holes' whole`, mass, 1 + size)
    }
  })

  // The remnant against a lone hole of its mass, spin and axis (the fits', off measure()), number by number over what a
  // frame hands the card. A second hole still handed beside the grown one would pull and bend light with its mass
  // twice, and the camera's climb out of two holes at one place, whose shared term goes as one over the gap
  // (pairMetric), would draw every light black. MERGER_OWN is what a merger has of its own: the wave of its ringing and
  // of the pair, and the variants of the step and of the composite, a pair's texts while the knob asks for one
  const MERGER_OWN = ['composite.mergerStart', 'composite.mergerStep', 'composite.pairFrontSoft', 'composite.pairPitch', 'step.gates', 'composite.kerrRays']
  const numbersOf = (value, at, out, depth = 0) => {
    if (typeof value === 'number' || typeof value === 'boolean') out.set(at, [Number(value), 1e-9])
    else if (ArrayBuffer.isView(value)) for (let i = 0; i < value.length; i++) out.set(`${at}[${i}]`, [value[i], value instanceof Float32Array ? 1e-5 : 1e-9])
    else if (value && typeof value === 'object' && depth < 5) for (const key of Object.keys(value)) numbersOf(value[key], `${at}.${key}`, out, depth + 1)
    return out
  }
  const FLOW = m.flows.FLOW_KEYS[0]
  const LEFT_SCENES = [
    ['two equal holes, over the sheet, the lattice and the sky\'s grid', {}],
    ['the camera nearer, turned and raised', { cameraYaw: 35, cameraPitch: -30, cameraMoveIn: 5 }],
    ['the holes of spin 0.8 along the way they turned', { blackHoleSpin: 0.8, spinTilt: 180, companionOwnSpin: 0.8, companionSpinTilt: 180 }],
    ['the holes of spin 0.8 in the plane they circled', { blackHoleSpin: 0.8, spinTilt: 90, spinAxis: 0, companionOwnSpin: 0.8, companionSpinTilt: 90, companionSpinAxis: 0 }],
    ['held one by the Merger Clock', { companionDistance: 8, merger: 3 }],
    ['space growing at Expansion 0.5', { expansion: 0.5 }],
    ['space growing round a hole left with no spin', { expansion: 0.5, companionSpin: 0 }],
    ['a flow that turned round the second hole, at Gravity Pace', { [FLOW.brightness]: 1, [FLOW.pair]: 1, flowGravity: 1 }],
    ['a star that explodes after they met, its echo on the dust', { merger: 5, blast: 1, dustDepth: 3 }]
  ]
  law('The hole two leave is one hole to all a frame draws and pulls: every number handed the field\'s step, the composite, the flows, the sheet and the lattice is the one a lone hole of its mass and spin hands, the camera\'s climb, the lens and the pull among them, but for the merger\'s own wave', LEFT_SCENES, (t, [name, settings]) => {
    const size = m.particle_store.useParticleStore.getState().blackHoleSize
    const common = { cameraFloat: 0, ringdownAmplitude: 0, companionWaves: 0, gridSheet: 1, gridLattice: 1, gridSky: 0.5 }
    const played = asked => {
      const { scene, input } = sceneOf(m, { ...common, ...asked })
      for (let frame = 0; frame < 4; frame++) scene.advance(1 / 60, input)
      return scene
    }
    const left = played({ companionSize: 1, companionDistance: 0, ...settings })
    const { growth, spin, since } = left.measure().pair
    t.above(`${name}: the seconds since they met`, since, 0)
    // Spin Tilt and Spin Axis of the spin they leave, off the step's (spinRight, spinUp, spinToward): y up, z toward
    // the camera
    const { spinRight, spinUp, spinToward } = left.frame.step
    const tilt = spin > 0 ? Math.acos(Math.max(-1, Math.min(1, spinToward / Math.hypot(spinRight, spinUp, spinToward)))) / DEG : 0
    const around = spin > 0 ? Math.atan2(-spinRight, spinUp) / DEG : 0
    const lone = played({ ...settings, companionSize: 0, merger: 0, blackHoleSize: size * growth, blackHoleSpin: spin, spinTilt: tilt, spinAxis: around })
    const got = new Map()
    const want = new Map()
    for (const part of ['step', 'composite', 'flows', 'grid', 'lattice']) {
      numbersOf(left.frame[part], part, got)
      numbersOf(lone.frame[part], part, want)
    }
    const apart = []
    for (const [key, [value, share]] of want) {
      const other = got.get(key)[0]
      if (!(Object.is(value, other) || Math.abs(value - other) <= share * Math.max(1, Math.abs(value))) && !MERGER_OWN.includes(key)) apart.push(`${key} ${other} for ${value}`)
    }
    t.within(`${name}: the camera's climb, doublings`, left.frame.composite.cameraClimb, lone.frame.composite.cameraClimb, 1e-9)
    t.is(`${name}: of the ${want.size} numbers a frame hands, those that are not the lone hole's`, apart.slice(0, 20).join(', ') || 'none', 'none')
  })

  // Radii handed the step and lens go as mass (r_s = 2 G M / c^2): in the main hole's before it grew, their sum is what
  // the frame pulls and bends light by
  law('As two close into one, what the frame pulls and bends light by goes from the two\'s whole mass to the mass of the hole they leave and is never more: the main hole grows by no more than the second one loses, from their shadows touching to their horizons meeting, and the second is gone as they meet', [0.25, 0.9, 1, 3], (t, size) => {
    const { SHADOW_RADII } = m.units
    const touching = 1 + size
    const meeting = m.companion.horizonGap(size, 0, 0) / SHADOW_RADII
    const remnant = (1 + size) * m.merger_fits.finalMass(Math.max(size, 1 / size), 0, 0)
    let most = 0
    let least = Infinity
    let rises = 0
    let before = Infinity
    for (let place = 0; place <= 20; place++) {
      const gap = touching - (touching - meeting) * place / 20 * 1.01
      const { scene, input } = sceneOf(m, { cameraFloat: 0, blackHoleSize: 4, companionSize: size, companionDistance: gap, companionSpeed: 0, ringdownAmplitude: 0, companionWaves: 0 })
      for (let frame = 0; frame < 2; frame++) scene.advance(1 / 60, input)
      const { step } = scene.frame
      const { growth } = scene.measure().pair
      const mass = (step.holeRadius + step.companionRadius) * growth / step.holeRadius
      most = Math.max(most, mass)
      least = Math.min(least, mass)
      rises = Math.max(rises, mass - before)
      before = mass
      if (gap <= meeting) t.is(`Size ${size}, past the meeting: the second hole's radius, CSS pixels`, step.companionRadius, 0)
    }
    t.within(`Size ${size}: the most the two weigh, main holes, against their whole`, most, 1 + size, 1e-9)
    t.within(`Size ${size}: the least, against the hole they leave`, least, remnant, 1e-9)
    t.below(`Size ${size}: the most their mass rises over a twentieth of the overlap, main holes`, rises, 1e-9)
  })

  // Lousto, Zlochower, Dotti and Volonteri's kick (2012, PRD 85 084015, eq. 12), transcribed from the paper on its own,
  // km/s. q: the lighter's mass over the heavier's; heavy, light: spins (a/M) as vectors; axis: the orbit's; line: from
  // the lighter to the heavier at the peak. phi_Delta is measured from line; e1 stands 120 degrees behind it (toward
  // line x axis), where the momentum of its wave kicks a pair without spin
  function lzdvKick (q, heavy, light, axis, line) {
    const eta = q / (1 + q) ** 2
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    const vm = 1.2e4 * eta ** 2 * (1 - q) / (1 + q) * (1 - 0.93 * eta)
    const vPerp = 6.9e3 * eta ** 2 / (1 + q) * (dot(heavy, axis) - q * dot(light, axis))
    const s = 2 * (dot(heavy, axis) + q * q * dot(light, axis)) / (1 + q) ** 2
    const delta = heavy.map((h, i) => h - q * light[i])
    const deltaPerp = delta.map((d, i) => d - dot(delta, axis) * axis[i])
    const vPar = 16 * eta ** 2 / (1 + q) * (3677.76 + 2481.21 * s + 1792.45 * s * s + 1506.52 * s ** 3) * dot(deltaPerp, line)
    const across = [axis[1] * line[2] - axis[2] * line[1], axis[2] * line[0] - axis[0] * line[2], axis[0] * line[1] - axis[1] * line[0]]
    const xi = 145 * Math.PI / 180
    const way = -120 * Math.PI / 180
    const e1 = line.map((v, i) => Math.cos(way) * v + Math.sin(way) * across[i])
    const e2 = across.map((v, i) => Math.cos(way) * v - Math.sin(way) * line[i])
    return [0, 1, 2].map(i => (vm + vPerp * Math.cos(xi)) * e1[i] + vPerp * Math.sin(xi) * e2[i] + vPar * axis[i])
  }
  // The scene's kickPair in km/s; `size` the second hole's mass over the main's
  const C_KM_S = m.units.LIGHT_KM_S
  const sceneKick = (size, main, second, axis, line) => {
    const pair = createPair()
    m.companion.kickPair(pair, size, ...main, ...second, ...axis, ...line)
    return [pair.kickX, pair.kickY, pair.kickZ].map(v => v * C_KM_S)
  }
  const spinAt = (a, theta, phi) => [a * Math.sin(theta) * Math.cos(phi), a * Math.sin(theta) * Math.sin(phi), a * Math.cos(theta)]
  const DEG = Math.PI / 180
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = a => { const n = Math.hypot(...a); return a.map(x => x / n) }

  law('The kick\'s fit, which stands until the surrogate\'s table comes and whose superkick stands past the surrogate\'s reach, is Lousto, Zlochower, Dotti and Volonteri\'s (2012): two equal holes of spin a at theta to the orbit, their spins in its plane opposed along the line they fell along, reach the most of their Table VII at the angle it gives; holes without spin reach 175 km/s near q = 1:3 (Gonzalez et al. 2007); a light hole falling in kicks by nothing', t => {
    const axis = [0, 0, 1]
    const line = [1, 0, 0]
    // Their Table VII, eq. 7's columns: a, theta at the most, the most in km/s, as printed: theta in whole degrees, the
    // speed to the km/s (a = 0.5 reads 1955.5 at 70 degrees, printed 1955)
    for (const [a, angle, most] of [[0.1, 86, 369], [0.5, 70, 1955], [0.707, 61, 2968], [0.91, 54, 4232], [1, 51, 4915]]) {
      let best = [0, 0]
      for (let degrees = 0; degrees <= 90; degrees++) {
        const speed = Math.hypot(...sceneKick(1, spinAt(a, degrees * DEG, Math.PI), spinAt(a, degrees * DEG, 0), axis, line))
        if (speed > best[1]) best = [degrees, speed]
      }
      t.near(`a = ${a}: the most it kicks, km/s, to the digit printed`, best[1], most, 1)
      t.is(`a = ${a}: the angle to the orbit it kicks the most at, whole degrees`, best[0], angle)
    }
    let best = [0, 0]
    for (let size = 0.01; size <= 1; size += 0.0001) {
      const speed = Math.hypot(...sceneKick(size, [0, 0, 0], [0, 0, 0], axis, line))
      if (speed > best[1]) best = [size, speed]
    }
    t.near('holes without spin: the most it kicks, km/s', best[1], 175, 0.5)
    t.near('at the mass ratio', best[0], 1 / 3, 0.04)
    // The kick goes as eta^2: at Size's least, under 1 km/s, a pixel of a 1080p frame in four minutes
    t.below('a hole of 1/1100 of the main one\'s mass, spins of 1 opposed in the plane: km/s', Math.hypot(...sceneKick(1 / 1100, spinAt(1, 51 * DEG, Math.PI), spinAt(1, 51 * DEG, 0), axis, line)), 1)
  })

  law('The fit\'s frame is turned with the line they met on, its first part 120 degrees behind that line, where its wave\'s momentum kicks a pair without spin: it is the fit\'s, worked out from the paper, for any masses and spins, and turning the line and the spins together about the orbit\'s axis turns the kick by as much', t => {
    for (const [size, main, second] of [
      [0.4, spinAt(0.7, 40 * DEG, 1), spinAt(0.3, 120 * DEG, 4)], [2.5, spinAt(0.9, 80 * DEG, 2), spinAt(0.6, 20 * DEG, 0.5)],
      [1, spinAt(0.95, 51 * DEG, 0.3), spinAt(0.95, 51 * DEG, 0.3 + Math.PI)], [0.1, [0, 0, 0.5], [0, 0, -0.9]]
    ]) {
      const axis = unit([0.2, -0.3, 1])
      const line = unit(cross(axis, [1, 0.4, -0.2]))
      const [heavy, light] = size <= 1 ? [main, second] : [second, main]
      const got = sceneKick(size, main, second, axis, line)
      const law = lzdvKick(Math.min(size, 1 / size), heavy, light, axis, line)
      t.near(`Size ${size}: the kick against the fit's, km/s`, Math.hypot(...got.map((v, i) => v - law[i])), 0, 1e-9 * Math.max(Math.hypot(...law), 1))
      const turn = (v, angle) => {
        const along = (v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2]) * (1 - Math.cos(angle))
        const across = cross(axis, v)
        return v.map((x, i) => x * Math.cos(angle) + across[i] * Math.sin(angle) + axis[i] * along)
      }
      for (const angle of [0.7, 2.9]) {
        const turned = sceneKick(size, turn(main, angle), turn(second, angle), axis, turn(line, angle))
        const want = turn(got, angle)
        t.near(`Size ${size}: turned ${angle} rad with the line, against the kick turned`, Math.hypot(...turned.map((v, i) => v - want[i])), 0, 1e-9 * Math.max(Math.hypot(...want), 1))
      }
    }
  })

  // NRSur7dq4Remnant as the page hands it to the scene (src/lib/remnant_fit.ts), and its checks
  const R = m.remnant_fit
  const S = m.last_stretch
  const remnant = R.decodeRemnant(m.remnant_table.REMNANT_TABLE)
  const CHECKS = remnantChecks('checks.json')
  const STRETCH = remnantChecks('last_stretch.json')
  // The M before the peak of the whole amplitude at which a pair meets, spins in its meeting frame: where its orbital
  // frequency reaches the one the scene's pair meets at (past spins of 0.8 by meetMoment's rule)
  const metOf = (q, heavy, light) => R.meetMoment(remnant, q, ...heavy, ...light)
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
  // The scene's kick with the surrogate's table, km/s
  const tableKick = (size, main, second, axis, line) => {
    const pair = createPair()
    m.companion.kickPair(pair, size, ...main, ...second, ...axis, ...line, remnant)
    return [pair.kickX, pair.kickY, pair.kickZ].map(v => v * C_KM_S)
  }
  // The surrogate's kick alone, km/s, on the scene's axes; q the heavier over the lighter. leftAsMet carries the pair
  // as it meets back over its last 100 M, reads the model's vector there and brings it back
  const surrogateKick = (q, heavy, light, axis, line) => {
    const across = cross(axis, line)
    const out = new Float64Array(R.REMNANT_FITS)
    R.leftAsMet(remnant, q, dot(heavy, line), dot(heavy, across), dot(heavy, axis), dot(light, line), dot(light, across), dot(light, axis), out, 0)
    const kick = out.subarray(R.REMNANT_KICK)
    return [0, 1, 2].map(i => (kick[0] * line[i] + kick[1] * across[i] + kick[2] * axis[i]) * C_KM_S)
  }
  const told = p => `q ${p.q.toFixed(3)}, spins of ${Math.hypot(...(p.chiA ?? p.heavy)).toFixed(2)} and ${Math.hypot(...(p.chiB ?? p.light)).toFixed(2)}`
  // The hole the scene leaves, as advance reads it (kickPair, then mergeSpins and leaveMass), by the surrogate's
  // `table` or, with none, the closed forms: its mass in the pair's whole, spin (a/M) on the scene's axes at Merger
  // Spin `orbit`, kick in km/s, and what the surrogate adds to the closed forms' mass and spin
  const leftBy = (table, size, main, second, axis, line, orbit = 1) => {
    const pair = createPair()
    m.companion.kickPair(pair, size, ...main, ...second, ...axis, ...line, table)
    m.companion.mergeSpins(pair, size, orbit, ...main, ...second, ...axis)
    const mainHeavier = size <= 1
    m.companion.leaveMass(pair, mainHeavier ? 1 / size : size, dot(mainHeavier ? main : second, axis), dot(mainHeavier ? second : main, axis))
    return {
      mass: pair.remnant, spin: [pair.spinX, pair.spinY, pair.spinZ].map(v => v * pair.spin), kick: [pair.kickX, pair.kickY, pair.kickZ].map(v => v * C_KM_S),
      massOff: pair.massOff, spinOff: [pair.spinOffX, pair.spinOffY, pair.spinOffZ]
    }
  }
  const leanBetween = (a, b) => Math.acos(Math.min(1, dot(a, b) / Math.hypot(...a) / Math.hypot(...b))) / DEG
  // The kick of the wave of a pair with spins along the orbit, by the scene's table, km/s along the meeting line and
  // across it; q the heavier over the lighter
  const wavePlane = (q, heavy, light) => {
    const out = new Float64Array(2)
    R.waveKick(remnant, q, heavy, light, out)
    return [out[0] * C_KM_S, out[1] * C_KM_S]
  }
  // The fit's mass term (Gonzalez et al. 2007), km/s; q the lighter over the heavier
  const massesPart = q => 1.2e4 * (q / (1 + q) ** 2) ** 2 * (1 - q) / (1 + q) * (1 - 0.93 * q / (1 + q) ** 2)
  // The kick past the surrogate's reach, written out, km/s: in the orbit's plane the wave's kick for the spins' parts
  // along the orbit, falling past the wave's own reach as the masses' part does; along the axis the fit's superkick
  const beyondKick = (q, heavy, light, axis, line) => {
    const across = cross(axis, line)
    const plane = wavePlane(Math.min(q, R.WAVE_REACH), dot(heavy, axis), dot(light, axis))
    const past = q > R.WAVE_REACH ? massesPart(1 / q) / massesPart(1 / R.WAVE_REACH) : 1
    const superkick = dot(lzdvKick(1 / q, heavy, light, axis, line), axis)
    return [0, 1, 2].map(i => past * (plane[0] * line[i] + plane[1] * across[i]) + superkick * axis[i])
  }

  law('Where numerical relativity holds it the hole two leave is NRSur7dq4Remnant\'s (Varma et al. 2019): its mass, its spin and its kick read from the scene\'s table against surfinBH\'s own evaluation, at twelve pairs of the range the model is trained in and six of the range it extrapolates to, within a millionth of each fit\'s own error estimate', t => {
    t.is('pairs of the trained range, q to 4 and spins to 0.8', CHECKS.points.filter(p => p.trained).length, 12)
    t.is('pairs of the range it extrapolates to, q to 6 and spins to 1', CHECKS.points.filter(p => !p.trained).length, 6)
    for (const p of CHECKS.points) {
      const spins = [...p.chiA, ...p.chiB]
      const got = Array.from({ length: R.REMNANT_FITS }, (_, fit) => R.remnantFit(remnant, fit, p.q, ...spins))
      const want = [p.mass, ...p.spin, ...p.kick]
      const error = [p.mass_error, ...p.spin_error, ...p.kick_error]
      const name = `${told(p)}${p.trained ? '' : ', extrapolated'} (a kick of ${(Math.hypot(...p.kick) * C_KM_S).toFixed(0)} km/s, the fit's error ${(Math.hypot(...p.kick_error) * C_KM_S).toFixed(0)})`
      t.below(`${name}: the most one of the seven fits parts from surfinBH's, in its own error estimate`, Math.max(...got.map((v, i) => Math.abs(v - want[i]) / error[i])), 1e-6)
    }
  })

  law('The scene\'s kick is the surrogate\'s for the pair carried back, whichever hole is the heavier: a pair laid in the scene along any axis and line is kicked by the model\'s vector at the spins the last 100 M run back leave it, laid along the model\'s frame as it then stands in the frame they meet in; two equal holes by the mean of their two names', t => {
    const axis = unit([0.3, -0.5, 0.8])
    const line = unit(cross(axis, [0.2, 1, 0.4]))
    const across = cross(axis, line)
    const laid = v => [0, 1, 2].map(i => v[0] * line[i] + v[1] * across[i] + v[2] * axis[i])
    const carried = new Float64Array(15)
    // The kick from its parts, in c, along the line, across it and the axis: the moment they meet, the state carried
    // back from it, the model's three fits there, each along its axis of the model's frame
    const byParts = (q, heavy, light) => {
      S.carryBack(remnant.stretch, q, metOf(q, heavy, light), ...heavy, ...light, carried)
      const kick = [0, 1, 2].map(part => R.remnantFit(remnant, R.REMNANT_KICK + part, q, ...carried.subarray(0, 6)))
      return [0, 1, 2].map(i => kick[0] * carried[6 + i] + kick[1] * carried[9 + i] + kick[2] * carried[12 + i])
    }
    const pairs = [...CHECKS.carry.points.filter(p => p.trained), { q: 1, heavy: [0.3, -0.5, 0.2], light: [-0.6, 0.1, 0.4] }]
    pairs.forEach((p, index) => {
      // Every other pair the second hole is the heavier: Size 1 names the main hole the heavier, a hair over it the
      // second
      const secondHeavier = index % 2 === 1
      const [main, second] = secondHeavier ? [laid(p.light), laid(p.heavy)] : [laid(p.heavy), laid(p.light)]
      const got = tableKick(secondHeavier ? Math.max(p.q, 1 + 1e-12) : 1 / p.q, main, second, axis, line)
      let want = byParts(p.q, p.heavy, p.light)
      const equal = p.q === 1
      if (equal) {
        // Swapped names turn the line round: the frame half a turn about the axis
        const other = byParts(1, [-p.light[0], -p.light[1], p.light[2]], [-p.heavy[0], -p.heavy[1], p.heavy[2]])
        want = [(want[0] - other[0]) / 2, (want[1] - other[1]) / 2, (want[2] + other[2]) / 2]
      }
      const names = equal ? ', the mean of its two names' : ''
      t.near(`${told(p)}, the ${secondHeavier ? 'second' : 'main'} hole the heavier: the kick against its parts${names}, km/s (of ${(Math.hypot(...want) * C_KM_S).toFixed(0)})`, apart(got, laid(want).map(v => v * C_KM_S)), 0, 1e-6)
    })
    t.is('pairs', pairs.length, 9)
  })

  law('The last 100 M a pair is carried back over are NRSur7dq4\'s own dynamics: the scene\'s steps against the same steps in numpy from the model\'s data, the moment a pair comes up to a given orbital frequency, the moment the scene has it meet, the spins, the frame and the line\'s turn, at twelve pairs within 1e-9, that moment at eight more with a spin over 0.8; the orbital frequency two meet at, read between its grid\'s nodes, against the model\'s at eighty pairs off the grid within 3e-4 rad a M, the moment that names within 0.03 M; and with the spins along the orbit the line\'s turn, 6.4 to 12.9 rad, against the model run forwards within 0.02 rad', t => {
    const carried = new Float64Array(15)
    t.is('pairs carried back in numpy, eight of the trained range and four past it', CHECKS.carry.points.length, 12)
    for (const p of CHECKS.carry.points) {
      t.near(`${told(p)}${p.trained ? '' : ', extrapolated'}: the M before the peak it comes up to the orbital frequency ${p.rate.toFixed(3)} rad a M`, S.meetsBefore(remnant.stretch, p.q, p.rate, ...p.heavy, ...p.light), p.met, 1e-9)
      t.near(`${told(p)}: the M before the peak the scene has it meet`, R.meetMoment(remnant, p.q, ...p.heavy, ...p.light), p.moment, 1e-9)
      const turn = S.carryBack(remnant.stretch, p.q, p.met, ...p.heavy, ...p.light, carried)
      const want = [...p.chiA, ...p.chiB, ...p.frame]
      t.near(`${told(p)}, met ${p.met.toFixed(2)} M before the peak: both spins and the frame's axes, the most one part is off`, Math.max(...want.map((v, i) => Math.abs(v - carried[i]))), 0, 1e-9)
      t.near(`${told(p)}: the line's turn, rad (${p.turn.toFixed(3)})`, turn, p.turn, 1e-9)
    }
    t.is('pairs with a spin over 0.8, whose moment is read past the trained spins', CHECKS.carry.past.filter(p => Math.max(Math.hypot(...p.heavy), Math.hypot(...p.light)) > 0.8).length, 8)
    for (const p of CHECKS.carry.past) {
      t.near(`q ${p.q.toFixed(3)}, spins of ${Math.hypot(...p.heavy).toFixed(2)} and ${Math.hypot(...p.light).toFixed(2)}: the M before the peak the scene has it meet`, R.meetMoment(remnant, p.q, ...p.heavy, ...p.light), p.moment, 1e-9)
    }
    const points = CHECKS.turn.points
    t.is('pairs off the grid', points.length, 80)
    let rateWorst = 0
    let metWorst = 0
    let worst = 0
    let squares = 0
    let least = Infinity
    let most = 0
    for (const p of points) {
      const rate = R.meetRate(remnant, p.q, p.chi1, p.chi2)
      rateWorst = Math.max(rateWorst, Math.abs(rate - p.rate))
      const met = R.meetMoment(remnant, p.q, 0, 0, p.chi1, 0, 0, p.chi2)
      metWorst = Math.max(metWorst, Math.abs(met - p.met))
      const got = S.carryBack(remnant.stretch, p.q, met, 0, 0, p.chi1, 0, 0, p.chi2, carried)
      worst = Math.max(worst, Math.abs(got - p.turn))
      squares += (got - p.turn) ** 2
      least = Math.min(least, got)
      most = Math.max(most, got)
    }
    t.below('the most the orbital frequency they meet at parts from the model\'s, rad a M', rateWorst, 3e-4)
    t.below('the most the moment that names parts from the peak of the model\'s (2,2), M', metWorst, 0.03)
    t.below('the most the turn parts from the model run forwards, rad', worst, 0.02)
    t.below('the rms of it, rad', Math.sqrt(squares / points.length), 0.005)
    t.above('the least turn among them, rad', least, 6.4)
    t.below('the most turn among them, rad', most, 12.9)
    t.above('pairs past q = 4', points.filter(p => p.q > 4).length, 10)
    t.above('pairs with a spin past 0.9 along the orbit either way', points.filter(p => Math.max(Math.abs(p.chi1), Math.abs(p.chi2)) > 0.9).length, 8)
  })

  const BLEND_AXIS = [0, 0, 1]
  const BLEND_LINE = [1, 0, 0]
  const BLEND_SETS = [
    ['no spin', [0, 0, 0], [0, 0, 0]], ['spins along the orbit, 0.7 and -0.5', [0, 0, 0.7], [0, 0, -0.5]],
    ['spins of 0.8 in the plane, opposed along the line', [0.8, 0, 0], [-0.8, 0, 0]], ['spins of 0.99 any way', [0.6, -0.5, 0.6], [-0.55, 0.6, 0.55]]
  ]
  // A case per spin set, 2 200 surrogate kicks each (some 30 s), and one for two equal holes
  law('Past q = 4 the surrogate\'s share of the kick, and of the mass and the spin of the hole two leave, falls smoothly to none at q = 6, where the wave\'s kick with the fit\'s superkick and the closed forms stand alone, past q = 4 its reading of the kick what the spins in the plane add, laid on the wave\'s: a step of a thousandth in q moves the kick by no more than the two\'s own steps and a five-hundredth of the most they disagree by from q = 4 to 6, the blend never carries the kick farther from the surrogate\'s reading than the other stands, and without spin the kick\'s size never leaves the span between the two\'s by a km/s; what the surrogate adds to the mass and to the spin steps by under a five-hundredth of the most the two disagree by from q = 4 to 5.5; at equal masses the kick, the mass and the spin are the same whichever hole Size calls the heavier', [0, 1, 2, 3, 'equal'], (t, index) => {
    const [axis, line] = [BLEND_AXIS, BLEND_LINE]
    if (index !== 'equal') {
      const [name, heavy, light] = BLEND_SETS[index]
      const blend = q => leftBy(remnant, 1 / q, heavy, light, axis, line)
      const beyond = q => beyondKick(q, heavy, light, axis, line)
      // The surrogate alone: its kick to q = 4; past it the wave's, plus what in-plane spins add by its reading (its
      // kick less the aligned pair's), plus how far the aligned pair stood off the wave at q = 4
      const across = cross(axis, line)
      const heavyAlong = axis.map(v => v * dot(heavy, axis))
      const lightAlong = axis.map(v => v * dot(light, axis))
      const waveLaid = q => { const w = wavePlane(q, dot(heavy, axis), dot(light, axis)); return line.map((v, i) => w[0] * v + w[1] * across[i]) }
      const alone = q => {
        const kick = surrogateKick(q, heavy, light, axis, line)
        if (q <= R.REMNANT_TRAINED) return kick
        const off = surrogateKick(q, heavyAlong, lightAlong, axis, line)
        const offTrained = surrogateKick(R.REMNANT_TRAINED, heavyAlong, lightAlong, axis, line)
        const wave = waveLaid(q)
        const waveTrained = waveLaid(R.REMNANT_TRAINED)
        return kick.map((v, i) => v + wave[i] - off[i] + offTrained[i] - waveTrained[i])
      }
      const atFour = apart(beyond(4), alone(4))
      const whole = blend(4)
      const none = blend(6)
      t.near(`${name}: at q = 4 the kick against the surrogate's alone, km/s`, apart(whole.kick, alone(4)), 0, 1e-6)
      t.near(`${name}: at q = 6 the kick against the wave's with the fit's superkick, km/s`, apart(none.kick, beyond(6)), 0, 1e-6)
      t.near(`${name}: at q = 6 what the surrogate adds to the closed forms' mass and spin`, Math.hypot(none.massOff, ...none.spinOff), 0, 1e-15)
      // `step`: the blend's step past both's own; `disagree`: the most they differ; `carried`: its distance from the
      // surrogate's over theirs apart; `left`: how far its size leaves their span
      let step = 0
      let disagree = atFour
      let carried = 0
      let left = 0
      let massStep = 0
      let spinStep = 0
      // The surrogate's mass and spin off the closed forms' (what it adds over its share), the most while the share is
      // worth dividing by
      let massApart = Math.abs(whole.massOff)
      let spinApart = Math.hypot(...whole.spinOff)
      let last = blend(3.9)
      let lastAlone = alone(3.9)
      let lastBeyond = beyond(3.9)
      for (let n = 1; n <= 2200; n++) {
        const q = 3.9 + n * 0.001
        const now = blend(q)
        const model = alone(q)
        const other = beyond(q)
        step = Math.max(step, apart(now.kick, last.kick) - Math.max(apart(model, lastAlone), apart(other, lastBeyond)))
        massStep = Math.max(massStep, Math.abs(now.massOff - last.massOff))
        spinStep = Math.max(spinStep, apart(now.spinOff, last.spinOff))
        if (q > 4 && q < 6) {
          disagree = Math.max(disagree, apart(model, other))
          carried = Math.max(carried, apart(now.kick, model) / apart(model, other))
          const sizes = [Math.hypot(...model), Math.hypot(...other)]
          left = Math.max(left, Math.min(...sizes) - Math.hypot(...now.kick), Math.hypot(...now.kick) - Math.max(...sizes))
        }
        if (q > 4 && q < 5.5) {
          massApart = Math.max(massApart, Math.abs(now.massOff) / R.remnantShare(q))
          spinApart = Math.max(spinApart, Math.hypot(...now.spinOff) / R.remnantShare(q))
        }
        last = now
        lastAlone = model
        lastBeyond = other
      }
      t.below(`${name}: the most a step of 0.001 in q from 3.9 to 6.1 moves the kick past the two's own steps, a share of the ${disagree.toFixed(1)} km/s they disagree by at most from q = 4 to 6 (${atFour.toFixed(1)} at 4)`, step / disagree, 0.002)
      t.below(`${name}: the farthest the blend carries the kick from the surrogate's reading, a share of what the two stand apart there`, carried, 1 + 1e-9)
      if (index === 0) t.below(`${name}: the most the kick's size leaves the span between the two's from q = 4 to 6, km/s`, left, 1)
      t.below(`${name}: the largest step of what the surrogate adds to the mass, a share of the ${massApart.toExponential(1)} of the pair's mass the two disagree by at most from q = 4 to 5.5 (${Math.abs(whole.massOff).toExponential(1)} at 4)`, massStep / massApart, 0.002)
      t.below(`${name}: the largest step of what it adds to the spin, a share of the ${spinApart.toExponential(1)} they disagree by at most (${Math.hypot(...whole.spinOff).toExponential(1)} at 4)`, spinStep / spinApart, 0.002)
      return
    }
    // A hair either side of Size 1 the heavier's name passes to the second hole, and the line from lighter to heavier
    // turns round
    for (const [name, main, second] of BLEND_SETS.slice(1)) {
      const mainHeavier = leftBy(remnant, 1 - 1e-9, main, second, axis, line)
      const secondHeavier = leftBy(remnant, 1 + 1e-9, main, second, axis, line.map(v => -v))
      // The surrogate under either naming; the scene's kick is their mean
      const one = surrogateKick(1, main, second, axis, line)
      const other = surrogateKick(1, second, main, axis, line.map(v => -v))
      t.near(`${name}: the kick a hair either side of Size 1, km/s (the model's two names ${apart(one, other).toFixed(1)} km/s apart, of ${Math.hypot(...one).toFixed(0)})`, apart(mainHeavier.kick, secondHeavier.kick), 0, 1e-5)
      t.near(`${name}: the mass a hair either side of Size 1, of the pair's`, mainHeavier.mass, secondHeavier.mass, 1e-9)
      t.near(`${name}: the spin a hair either side of Size 1`, apart(mainHeavier.spin, secondHeavier.spin), 0, 1e-8)
    }
    // Without spin no kick: in the plane the two names cancel; along the axis the model's residue is left, within its
    // error estimate there
    const quiet = tableKick(1, [0, 0, 0], [0, 0, 0], axis, line)
    t.near('two equal holes without spin: the kick in the plane, km/s', Math.hypot(quiet[0], quiet[1]), 0, 1e-9)
    t.below('two equal holes without spin: the kick, km/s, under the fit\'s error estimate there', Math.hypot(...quiet), Math.hypot(...CHECKS.points[0].kick_error) * C_KM_S)
  })

  law('Past NRSur7dq4Remnant\'s reach the kick in the orbit\'s plane is the momentum the pair\'s wave carries off, NRHybSur3dq8\'s for the spins along the orbit (Ruiz et al. 2008): the scene\'s table read between its nodes against the wave itself at sixteen pairs off them within 0.3 km/s, and at eight past the spins the model is trained on within 0.4; at q = 4 it stands by the surrogate\'s kick, without spin within 8 km/s and 3 degrees, with spins to 0.8 along the orbit within 25 km/s, 14 rms, and within 7 degrees where they kick at over 50 km/s, the line\'s turn over the 0.9 M the two wave models put the flat top of |h_22| apart; from q = 6 the scene\'s kick is that with the fit\'s superkick along the axis, for any axis, line and spins and whichever hole is the heavier, and past q = 8 the wave\'s at 8 falling as the masses\' part of the fit, so a light hole falling in kicks by nothing', t => {
    const points = CHECKS.kick_way.points
    t.is('pairs off the grid within the spins the wave\'s model is trained on', points.filter(p => p.trained).length, 16)
    t.is('pairs past them', points.filter(p => !p.trained).length, 8)
    for (const p of points) {
      const got = wavePlane(p.q, p.chi1, p.chi2)
      const off = Math.hypot(got[0] - p.kick[0] * C_KM_S, got[1] - p.kick[1] * C_KM_S)
      t.below(`q ${p.q.toFixed(3)}, spins ${p.chi1.toFixed(2)} and ${p.chi2.toFixed(2)} along the orbit${p.trained ? '' : ', extrapolated'}: the table off the wave's ${(Math.hypot(...p.kick) * C_KM_S).toFixed(1)} km/s, km/s`, off, p.trained ? 0.3 : 0.4)
    }
    const up = [0, 0, 1]
    const out = [1, 0, 0]
    let squares = 0
    let count = 0
    for (const heavy of [-0.8, -0.4, 0, 0.4, 0.8]) {
      for (const light of [-0.8, 0, 0.8]) {
        const model = surrogateKick(4, [0, 0, heavy], [0, 0, light], up, out)
        const wave = [...wavePlane(4, heavy, light), 0]
        squares += apart(model, wave) ** 2
        count++
        const still = heavy === 0 && light === 0
        t.below(`q = 4, spins ${heavy} and ${light} along the orbit: the wave's kick off the surrogate's ${Math.hypot(...model).toFixed(1)} km/s, km/s`, apart(model, wave), still ? 8 : 25)
        if (Math.hypot(...model) > 50) t.below(`q = 4, spins ${heavy} and ${light}: the degrees between the two`, leanBetween(model, wave), still ? 3 : 7)
      }
    }
    t.below(`the rms of it over the ${count} pairs, km/s`, Math.sqrt(squares / count), 14)
    const axis = unit([0.3, -0.5, 0.8])
    const line = unit(cross(axis, [0.2, 1, 0.4]))
    const SETS = [
      ['no spin', [0, 0, 0], [0, 0, 0]], ['spins along the axis, -0.6 and 0.9', axis.map(v => -0.6 * v), axis.map(v => 0.9 * v)],
      ['spins of 0.9 and 0.7 any way', [0.5, -0.6, 0.45], [-0.3, 0.2, 0.6]]
    ]
    for (const [name, heavy, light] of SETS) {
      for (const q of [6, 7.3, 8, 12, 100]) {
        const want = beyondKick(q, heavy, light, axis, line)
        t.near(`${name}, q = ${q}, the main hole the heavier: the scene's kick against the wave's with the fit's superkick, km/s (of ${Math.hypot(...want).toFixed(1)})`, apart(tableKick(1 / q, heavy, light, axis, line), want), 0, 1e-6)
        t.near(`${name}, q = ${q}, the second hole the heavier: the same`, apart(tableKick(q, light, heavy, axis, line), want), 0, 1e-6)
      }
      t.near(`${name}: the kick a hair either side of q = 8, km/s`, apart(tableKick(1 / (8 - 1e-9), heavy, light, axis, line), tableKick(1 / (8 + 1e-9), heavy, light, axis, line)), 0, 1e-5)
    }
    // Past q = 8 the kick in the plane keeps its way and falls as the masses' part: at q = 16 a quarter and less
    const [at8, at16] = [8, 16].map(q => tableKick(1 / q, [0, 0, 0], [0, 0, 0], up, out))
    t.near('no spin: the kick at q = 16 over the kick at q = 8, against the masses\' part\'s', Math.hypot(...at16) / Math.hypot(...at8), massesPart(1 / 16) / massesPart(1 / 8), 1e-9)
    t.near('no spin: the degrees between the two', leanBetween(at8, at16), 0, 1e-6)
    t.below('a hole of 1/1100 of the main one\'s mass, spins of 1 opposed in the plane: km/s', Math.hypot(...tableKick(1 / 1100, spinAt(1, 51 * DEG, Math.PI), spinAt(1, 51 * DEG, 0), up, out)), 1)
  })

  law('From q = 4 to 6 a pair with its spins along the orbit is kicked as its wave kicks it, the surrogate\'s share standing for what the spins in the plane add alone: the scene\'s kick never stands farther from the wave\'s than the two models stand apart at q = 4, where the surrogate is trained', t => {
    const axis = [0, 0, 1]
    const line = [1, 0, 0]
    for (const [heavy, light] of [[0, 0], [-0.8, -0.8], [0.7, -0.5], [0.8, 0.8]]) {
      const spins = [[0, 0, heavy], [0, 0, light]]
      const trained = apart(surrogateKick(4, ...spins, axis, line), beyondKick(4, ...spins, axis, line))
      let worst = [0, 0, 0]
      for (let q = 4.05; q < 6; q += 0.05) {
        const scene = tableKick(1 / q, ...spins, axis, line)
        const off = apart(scene, beyondKick(q, ...spins, axis, line))
        if (off > worst[0]) worst = [off, q, Math.hypot(...scene)]
      }
      t.below(`spins ${heavy} and ${light} along the orbit: the farthest the scene's kick stands from the wave's, km/s (at q = ${worst[1].toFixed(2)}, the scene's ${worst[2].toFixed(1)}), under the two models' gap at q = 4`, worst[0], trained)
    }
  })

  // metOff: a pair's state as it meets (by NRSur7dq4's dynamics), kicked by the scene, against the kick the surrogate
  // owes the state it started from, km/s; metAllowed: what the law allows between them
  const metOff = p => apart(tableKick(1 / p.q, p.heavy, p.light, p.axis, p.line), p.kick.map(v => v * C_KM_S))
  const metAllowed = p => 0.05 * Math.hypot(...p.kick) * C_KM_S + Math.hypot(...p.kick_error) * C_KM_S

  law('With the spins along the orbit the scene\'s kick is nature\'s for the state the pair meets in: pairs laid 100 M before the peak and followed to the moment they meet by NRSur7dq4\'s own dynamics are kicked, from the axis, the line and the spins they reach, as the surrogate kicks the state they started from, within a twentieth of the kick and the fit\'s error estimate', t => {
    const pairs = STRETCH.pairs.filter(p => p.along)
    t.is('pairs', pairs.length, 24)
    for (const p of pairs) t.below(`${told(p)}: the kick off, km/s, of ${(Math.hypot(...p.kick) * C_KM_S).toFixed(0)}`, metOff(p), metAllowed(p))
  })

  law('With spins in the orbit\'s plane too, the scene\'s kick for the state a pair meets in is the surrogate\'s for the state it had 100 M before: two meet where their own orbital frequency comes up to the one the scene\'s pair meets at, which the scene finds from the state they reach within a tenth of an M; the spins and the orbit\'s axis are carried back from there over the last 100 M, where each spin turns in the plane by a radian and more, and each spin comes back within 0.02 of the one the pair was laid with', t => {
    const pairs = STRETCH.pairs.filter(p => !p.along)
    t.is('pairs', pairs.length, 24)
    const carried = new Float64Array(15)
    let apart = 0
    for (const p of pairs) {
      t.below(`${told(p)}: the kick off, km/s, of ${(Math.hypot(...p.kick) * C_KM_S).toFixed(0)}`, metOff(p), metAllowed(p))
      const across = cross(p.axis, p.line)
      const parts = v => [dot(v, p.line), dot(v, across), dot(v, p.axis)]
      const heavy = parts(p.heavy)
      const light = parts(p.light)
      const met = metOf(p.q, heavy, light)
      t.near(`${told(p)}: the M before the peak they meet, against the pair's own along its path (${p.met.toFixed(3)})`, met, p.met, 0.1)
      // Spins in the plane move the meeting from that of the aligned pair (same spins along the orbit, none in the
      // plane)
      if (Math.abs(S.meetsBefore(remnant.stretch, p.q, R.meetRate(remnant, p.q, heavy[2], light[2]), 0, 0, heavy[2], 0, 0, light[2]) - p.met) > 0.1) apart++
      S.carryBack(remnant.stretch, p.q, met, ...heavy, ...light, carried)
      t.below(`${told(p)}: the most a part of either spin is off the one it was laid with`, Math.max(...[...p.started.chiA, ...p.started.chiB].map((v, i) => Math.abs(v - carried[i]))), 0.02)
    }
    t.above('pairs that meet over a tenth of an M from where their pair with the spins along the orbit alone does', apart, 12)
  })

  law('Past the spins the model is trained on, 0.8, what spins in the plane do to the moment a pair meets is read with each spin held to 0.8 and grown as each spin\'s size over it: the moment moves by nothing as the spins pass 0.8, and the same rule a fifth inside the trained range, each spin read at four fifths of its size and grown back, foretells the moment of 24 pairs the model followed over their last 100 M within half an M each, 0.15 M rms, where the spins in the plane move it by 0.7 M rms', t => {
    const sized = (v, size) => v.map(part => part * size / Math.hypot(...v))
    for (const [q, heavy, light] of [[2.3, [0.5, -0.3, 0.4], [-0.2, 0.6, 0.3]], [1, [0.6, 0, 0.1], [0, -0.7, -0.2]], [5.5, [0.1, 0.7, -0.3], [0.4, 0.4, 0.5]]]) {
      const under = metOf(q, sized(heavy, 0.8 - 1e-9), sized(light, 0.8 - 1e-9))
      t.near(`q ${q}: the M before the peak they meet, both spins a hair over 0.8 against a hair under`, metOf(q, sized(heavy, 0.8 + 1e-9), sized(light, 0.8 + 1e-9)), under, 1e-6)
      t.near(`q ${q}: the heavier's alone a hair over`, metOf(q, sized(heavy, 0.8 + 1e-9), sized(light, 0.8 - 1e-9)), under, 1e-6)
      const far = metOf(q, sized(heavy, 0.99), sized(light, 0.95))
      t.above(`q ${q}: with spins of 0.99 and 0.95 the same way they meet elsewhere, M (${far.toFixed(3)} against ${under.toFixed(3)})`, Math.abs(far - under), 0.01)
    }
    const INSIDE = 0.8
    const pairs = STRETCH.pairs.filter(p => !p.along)
    t.is('pairs', pairs.length, 24)
    let squares = 0
    let moved = 0
    for (const p of pairs) {
      const across = cross(p.axis, p.line)
      const parts = v => [dot(v, p.line), dot(v, across), dot(v, p.axis)]
      const heavy = parts(p.heavy)
      const light = parts(p.light)
      // meetMoment's rule on trained spins: the aligned pair's moment at the full spins, plus the shift read at INSIDE
      // of each spin, grown by both sizes' ratios
      const a = heavy.map(v => v * INSIDE)
      const b = light.map(v => v * INSIDE)
      const rate = R.meetRate(remnant, p.q, a[2], b[2])
      const shift = S.meetsBefore(remnant.stretch, p.q, rate, ...a, ...b) - S.meetsBefore(remnant.stretch, p.q, rate, 0, 0, a[2], 0, 0, b[2])
      const aligned = S.meetsBefore(remnant.stretch, p.q, R.meetRate(remnant, p.q, heavy[2], light[2]), 0, 0, heavy[2], 0, 0, light[2])
      const foretold = aligned + shift / (INSIDE * INSIDE)
      t.near(`${told(p)}: the M before the peak they meet, foretold, against the pair's own (${(p.met - aligned).toFixed(3)} from its aligned pair's)`, foretold, p.met, 0.5)
      squares += (foretold - p.met) ** 2
      moved += (p.met - aligned) ** 2
    }
    t.below('the rms of it over the 24 pairs, M', Math.sqrt(squares / pairs.length), 0.15)
    t.above('the rms the spins in the plane move the moment by, M', Math.sqrt(moved / pairs.length), 0.6)
  })

  law('Where numerical relativity holds it the hole two leave has the surrogate\'s mass and spin for the state the pair meets in: pairs laid 100 M before the peak and followed to the moment they meet by NRSur7dq4\'s own dynamics leave, from the axis, the line and the spins they reach, the mass and the spin the surrogate gives the state they started from, the mass within the fit\'s own error estimate and the spin within 0.004, four of the fit\'s, which is what the run back leaves it; the closed forms, which the scene reads until the two are one, stand ten times farther with spins in the plane', t => {
    const pairs = STRETCH.pairs
    t.is('pairs, 24 with their spins along the orbit and 24 with spins any way', pairs.length, 48)
    let massMost = 0
    let spinMost = 0
    let closedMass = 0
    let closedSpin = 0
    let closedLean = 0
    for (const p of pairs) {
      const got = leftBy(remnant, 1 / p.q, p.heavy, p.light, p.axis, p.line)
      const closed = leftBy(null, 1 / p.q, p.heavy, p.light, p.axis, p.line)
      const spinError = Math.hypot(...p.spin_error)
      t.below(`${told(p)}: the mass it leaves off the surrogate's, of ${p.mass.toFixed(4)} of the pair's (the fit's error ${p.mass_error.toExponential(1)})`, Math.abs(got.mass - p.mass), p.mass_error)
      t.below(`${told(p)}: its spin off the surrogate's, of ${Math.hypot(...p.spin).toFixed(3)} (the fit's error ${spinError.toExponential(1)})`, apart(got.spin, p.spin), 0.004)
      massMost = Math.max(massMost, Math.abs(got.mass - p.mass) / p.mass_error)
      spinMost = Math.max(spinMost, apart(got.spin, p.spin) / spinError)
      if (!p.along) {
        closedMass = Math.max(closedMass, Math.abs(closed.mass - p.mass))
        closedSpin = Math.max(closedSpin, apart(closed.spin, p.spin))
        closedLean = Math.max(closedLean, leanBetween(closed.spin, p.spin))
      }
    }
    t.below('the most the mass is off, in the fit\'s own error estimate', massMost, 1)
    t.below('the most the spin is off, in the fit\'s own error estimate', spinMost, 4)
    t.above('with spins any way, the most the closed forms\' mass stands off the surrogate\'s', closedMass, 0.001)
    t.above('the most the closed forms\' spin stands off it', closedSpin, 0.03)
    t.above('the most the closed forms\' spin leans from it, degrees', closedLean, 3)
  })

  law('Merger Spin multiplies what the orbit leaves the hole, the surrogate\'s reading of it where numerical relativity holds one: at 0 the hole keeps the two\'s own spins as they add, each by the square of its share of the mass, the table there or not; at 1 its spin is the surrogate\'s; between and past, what the surrogate adds to the closed form goes as Merger Spin; and no spin passes Thorne\'s 0.998', t => {
    const axis = unit([0.3, -0.5, 0.8])
    const line = unit(cross(axis, [0.2, 1, 0.4]))
    for (const [name, size, main, second] of [
      ['two equal holes, spins of 0.5 and 0.6 any way', 1, [0.3, -0.2, 0.35], [-0.4, 0.3, 0.33]], ['a second hole of 0.4, spins of 0.7 and 0.3', 0.4, [0.5, 0.4, -0.3], [0.1, -0.2, 0.2]],
      ['a second hole 3 times the main one, spins of 0.6 and 0.75', 3, [-0.3, 0.5, 0.1], [0.6, 0.1, 0.44]]
    ]) {
      const kept = main.map((v, i) => (v + second[i] * size * size) / (1 + size) ** 2)
      const by = orbit => ({ table: leftBy(remnant, size, main, second, axis, line, orbit).spin, closed: leftBy(null, size, main, second, axis, line, orbit).spin })
      const none = by(0)
      const real = by(1)
      const added = real.table.map((v, i) => v - real.closed[i])
      t.near(`${name}: at Merger Spin 0, with the table, the spin against the two's own as they add (${Math.hypot(...kept).toFixed(3)})`, apart(none.table, kept), 0, 1e-12)
      t.near(`${name}: the same without the table`, apart(none.closed, kept), 0, 1e-12)
      t.above(`${name}: at Merger Spin 1 the surrogate's spin stands off the closed form's (${Math.hypot(...real.table).toFixed(3)} against ${Math.hypot(...real.closed).toFixed(3)})`, Math.hypot(...added), 1e-4)
      for (const orbit of [0.5, 1.3]) {
        const got = by(orbit)
        t.near(`${name}: at Merger Spin ${orbit}, what the surrogate adds to the closed form against ${orbit} times what it adds at 1`, apart(got.table.map((v, i) => v - got.closed[i]), added.map(v => v * orbit)), 0, 1e-12)
      }
      t.near(`${name}: at Merger Spin 29.7, the top, the spin`, Math.hypot(...by(29.7).table), m.units.THORNE_SPIN, 1e-12)
    }
  })

  law('Through advance the hole two leave flies at the kick by the pair\'s clock from the merger on, its velocity in the world\'s light, and the second hole it took in, the pair\'s centre and the hole on the screen with it: the surrogate\'s kick where the scene held its table as the two became one, the fit\'s where it did not, past the surrogate\'s reach the wave\'s in the orbit\'s plane with the fit\'s superkick, and a table handed in mid flight moves no hole; a spin moved after the merger moves the kick; the hole\'s mass and spin are the surrogate\'s with its kick and the closed forms\' without, and the closed forms\' until the two are one', t => {
    const speed = m.particle_store.useParticleStore.getState().companionSpeed
    const mergerSpin = m.particle_store.useParticleStore.getState().companionSpin
    // Each pair one from the start, straight on: the orbit's plane is the picture's, its axis the scene's z. SUPER:
    // spins of 0.9 at 51 degrees to it, parts in the plane opposed along the picture's right: a superkick along the
    // axis. UNEQUAL: a second hole of 0.4 without spin, kicked in the plane, on the picture. TENTH: past the
    // surrogate's reach
    const SUPER = { ...AT_REST, fieldEnabled: false, companionSize: 1, companionDistance: 0, companionPrecession: 0, blackHoleSpin: 0.9, spinTilt: 129, spinAxis: 90, companionOwnSpin: 0.9, companionSpinTilt: 129, companionSpinAxis: 270 }
    const UNEQUAL = { ...AT_REST, fieldEnabled: false, companionSize: 0.4, companionDistance: 0, companionPrecession: 0, blackHoleSpin: 0, companionOwnSpin: 0 }
    const TENTH = { ...SUPER, companionSize: 0.1 }
    // Spin Tilt and Spin Axis as the scene lays them: y down, z away from the camera
    const laid = (a, tilt, around) => [-a * Math.sin(tilt * DEG) * Math.sin(around * DEG), -a * Math.sin(tilt * DEG) * Math.cos(around * DEG), -a * Math.cos(tilt * DEG)]
    // The kick a scene of these settings owes, km/s, for the angle `met` its pair met at: the paper's fit, or with
    // `handed` the scene's table kick (held to surfinBH's above)
    const owed = (settings, met, handed) => {
      const main = laid(settings.blackHoleSpin, settings.spinTilt ?? 0, settings.spinAxis ?? 0)
      const second = laid(settings.companionOwnSpin, settings.companionSpinTilt ?? 0, settings.companionSpinAxis ?? 0)
      const heavier = settings.companionSize <= 1
      const line = [-Math.cos(met), -Math.sin(met), 0].map(v => heavier ? v : -v)
      if (handed) return tableKick(settings.companionSize, main, second, [0, 0, 1], line)
      return lzdvKick(Math.min(settings.companionSize, 1 / settings.companionSize), heavier ? main : second, heavier ? second : main, [0, 0, 1], line)
    }
    for (const [name, settings, handed, which] of [
      ['the superkick, before the table comes', SUPER, false, 'the fit\'s'], ['a second hole of 0.4 without spin, before the table comes', UNEQUAL, false, 'the fit\'s'],
      ['the superkick', SUPER, true, 'the surrogate\'s'], ['a second hole of 0.4 without spin', UNEQUAL, true, 'the surrogate\'s'],
      ['a second hole of a tenth, the table handed', TENTH, true, 'the wave\'s with the fit\'s superkick']
    ]) {
      const { scene, input } = sceneOf(m, settings)
      if (handed) scene.setRemnant(remnant)
      scene.advance(1 / 60, input)
      const met = scene.measure().pair.phase
      const read = () => {
        const { step, composite } = scene.frame
        return {
          hole: [step.holeWorldX, step.holeWorldY, step.holeWorldZ], second: [step.companionWorldX, step.companionWorldY, step.companionWorldZ],
          screen: [composite.holeX, composite.holeY], centre: [composite.centerX, composite.centerY],
          light: step.light, perPixel: step.holeDepth / step.focal
        }
      }
      const before = read()
      for (let frame = 0; frame < 120; frame++) scene.advance(1 / 60, input)
      const after = read()
      const kick = owed(settings, met, handed)
      if (settings === TENTH) {
        const heavier = settings.companionSize <= 1
        const line = [-Math.cos(met), -Math.sin(met), 0].map(v => heavier ? v : -v)
        const main = laid(settings.blackHoleSpin, settings.spinTilt ?? 0, settings.spinAxis ?? 0)
        const second = laid(settings.companionOwnSpin, settings.companionSpinTilt ?? 0, settings.companionSpinAxis ?? 0)
        const want = beyondKick(Math.max(settings.companionSize, 1 / settings.companionSize), heavier ? main : second, heavier ? second : main, [0, 0, 1], line)
        t.near(`${name}: the kick against the wave's with the fit's superkick, written out, km/s`, apart(kick, want), 0, 1e-9)
      }
      // Two seconds of the pair's clock at the world's light, scene units
      const flown = v => v / C_KM_S * after.light * 60 * 2 * Math.abs(speed) * after.perPixel
      const want = kick.map(flown)
      const moved = after.hole.map((v, i) => v - before.hole[i])
      t.within(`${name}: how far the hole flew in 2 s, scene units (${which} ${Math.hypot(...kick).toFixed(1)} km/s)`, Math.hypot(...moved), Math.hypot(...want), 1e-9)
      t.near(`${name}: its way, against ${which}`, Math.hypot(...moved.map((v, i) => v - want[i])) / Math.hypot(...want), 0, 1e-9)
      t.near(`${name}: the second hole it took in moved with it, scene units`, Math.hypot(...after.second.map((v, i) => v - before.second[i] - moved[i])), 0, 1e-9 * Math.hypot(...want))
      const onScreen = after.screen.map((v, i) => v - before.screen[i])
      t.near(`${name}: the pair's centre moved on the screen with the hole, px`, Math.hypot(...after.centre.map((v, i) => v - before.centre[i] - onScreen[i])), 0, 1e-9)
      // Mass and spin through the frame: the surrogate's where the table had come and reaches, else the closed forms'
      const size = settings.companionSize
      const main = laid(settings.blackHoleSpin, settings.spinTilt ?? 0, settings.spinAxis ?? 0)
      const second = laid(settings.companionOwnSpin, settings.companionSpinTilt ?? 0, settings.companionSpinAxis ?? 0)
      const line = [-Math.cos(met), -Math.sin(met), 0].map(v => size <= 1 ? v : -v)
      const leaves = leftBy(handed ? remnant : null, size, main, second, [0, 0, 1], line, mergerSpin)
      const shown = scene.measure().pair
      t.near(`${name}: the hole's mass in the pair's whole, against ${settings === TENTH ? 'the closed form\'s' : handed ? 'the surrogate\'s' : 'the closed form\'s'}`, shown.growth / (1 + size), leaves.mass, 1e-12)
      t.near(`${name}: its spin, the same`, shown.spin, Math.hypot(...leaves.spin), 1e-12)
      if (settings !== SUPER || !handed) continue
      // A table handed in mid flight moves no hole: the two were kicked by the fit and fly on at it. Parted and met
      // again they get the surrogate's kick; a copy of the scene from before the table is put back with the fit's
      const late = sceneOf(m, settings)
      for (let frame = 0; frame < 30; frame++) late.scene.advance(1 / 60, late.input)
      const kept = late.scene.save()
      late.scene.setRemnant(remnant)
      const flight = (made, frames) => {
        made.scene.advance(1 / 60, made.input)
        const from = [made.scene.frame.step.holeWorldX, made.scene.frame.step.holeWorldY, made.scene.frame.step.holeWorldZ]
        for (let frame = 0; frame < frames; frame++) made.scene.advance(1 / 60, made.input)
        return [made.scene.frame.step.holeWorldX, made.scene.frame.step.holeWorldY, made.scene.frame.step.holeWorldZ].map((v, i) => v - from[i])
      }
      const fitWant = owed(settings, met, false).map(flown)
      const lateMoved = flight(late, 120)
      t.above('the fit\'s kick and the surrogate\'s for this pair part, a share of the surrogate\'s', apart(fitWant, want) / Math.hypot(...want), 0.1)
      t.near('the table handed half a second after the merger: the hole\'s way over the next 2 s, against the fit\'s it was kicked by', Math.hypot(...lateMoved.map((v, i) => v - fitWant[i])) / Math.hypot(...fitWant), 0, 1e-9)
      // Mass and spin too stay the closed forms', which the surrogate's stand off
      const closedLeft = leftBy(null, size, main, second, [0, 0, 1], line, mergerSpin)
      const lateShown = late.scene.measure().pair
      t.above('the surrogate\'s mass and the closed form\'s for this pair part, of the pair\'s mass', Math.abs(leaves.mass - closedLeft.mass), 1e-4)
      t.above('the surrogate\'s spin and the closed form\'s part', apart(leaves.spin, closedLeft.spin), 1e-3)
      t.near('the table handed half a second after the merger: the hole\'s mass, against the closed form\'s it was left with', lateShown.growth / (1 + size), closedLeft.mass, 1e-12)
      t.near('its spin, the same', lateShown.spin, Math.hypot(...closedLeft.spin), 1e-12)
      t.is('a copy of the scene made before the table came is put back', kept !== null && late.scene.load(kept), true)
      const keptMoved = flight(late, 120)
      t.near('the copy put back with the table there: the hole\'s way over the next 2 s, against the fit\'s', Math.hypot(...keptMoved.map((v, i) => v - fitWant[i])) / Math.hypot(...fitWant), 0, 1e-9)
      late.input.settings = { ...late.input.settings, companionDistance: 6 }
      for (let frame = 0; frame < 3; frame++) late.scene.advance(1 / 60, late.input)
      t.below('parted, the two are two again: the seconds since they met', late.scene.measure().pair.since, 0)
      late.input.settings = { ...late.input.settings, companionDistance: 0 }
      late.scene.advance(1 / 60, late.input)
      const metAgain = late.scene.measure().pair.phase
      const againMoved = flight(late, 120)
      const againWant = owed(settings, metAgain, true).map(flown)
      t.near('met again with the table there: the hole\'s way over the next 2 s, against the surrogate\'s', Math.hypot(...againMoved.map((v, i) => v - againWant[i])) / Math.hypot(...againWant), 0, 1e-9)
      const turned = { ...settings, spinAxis: 180 }
      input.settings = { ...input.settings, spinAxis: 180 }
      const turnedMoved = flight({ scene, input }, 120)
      const turnedWant = owed(turned, met, true).map(flown)
      t.above('the main hole\'s spin turned a quarter round after the merger: the kick it owes moved, a share of it', apart(turnedWant, want) / Math.hypot(...want), 0.1)
      t.near('its way over the next 2 s, against the surrogate\'s for the spins as they now lie', Math.hypot(...turnedMoved.map((v, i) => v - turnedWant[i])) / Math.hypot(...turnedWant), 0, 1e-9)
      // Before the two are one the hole they would leave is the closed forms', table or not: overlapping shadows, half
      // a second on
      const apartStill = { ...settings, companionDistance: 1 }
      const without = sceneOf(m, apartStill)
      const withTable = sceneOf(m, apartStill)
      withTable.scene.setRemnant(remnant)
      for (let frame = 0; frame < 30; frame++) {
        without.scene.advance(1 / 60, without.input)
        withTable.scene.advance(1 / 60, withTable.input)
      }
      const overlapping = withTable.scene.measure().pair
      t.above('two a radius apart: how far they have become one', overlapping.merged, 0.1)
      t.below('the seconds since they met', overlapping.since, 0)
      t.near('the main hole\'s growth with the table, against without it', overlapping.growth, without.scene.measure().pair.growth, 1e-15)
      t.near('the spin they would leave, the same', overlapping.spin, without.scene.measure().pair.spin, 1e-15)
    }
  })

  law('A merger the Merger Clock holds at a second is the merger played to that second: the pair met at Orbit Phase rings, sends its wave and flies as the one whose waves spent its gap, the clock carries on from there when it stops, and a pair once one turns no more', t => {
    // Unequal holes closing by their own waves, spins along and across the orbit: odd m in the ringing, a leaning spin,
    // a kick out of the plane. Precession off, so both scenes' spins stand as the knobs lay them
    const PLAYED = {
      ...AT_REST, fieldEnabled: false, gridSheet: 1, companionSize: 0.6, companionDistance: 3,
      companionInspiral: 200, companionPrecession: 0, blackHoleSpin: 0.7, spinTilt: 180, companionOwnSpin: 0.5,
      companionSpinTilt: 120, companionSpinAxis: 40
    }
    const played = sceneOf(m, PLAYED)
    played.scene.setRemnant(remnant)
    let frames = 0
    while (played.scene.measure().pair.since < 0.5 && frames < 60 * 60) {
      played.scene.advance(1 / 60, played.input)
      frames++
    }
    const at = played.scene.measure().pair
    t.above('seconds since the merger played to', at.since, 0.5)
    // The angle they met at, wrapped to Orbit Phase's range
    const turn = 2 * Math.PI
    const met = ((at.phase % turn) + turn + Math.PI) % turn - Math.PI
    const seek = sceneOf(m, { ...PLAYED, companionPhase: met * 180 / Math.PI, merger: at.since })
    seek.scene.setRemnant(remnant)
    seek.scene.advance(1 / 60, seek.input)
    const read = ({ scene }) => {
      const { step, composite } = scene.frame
      return {
        pair: scene.measure().pair, oval: [...composite.holeOval], hole: [step.holeWorldX, step.holeWorldY, step.holeWorldZ],
        screen: [composite.holeX, composite.holeY], front: composite.pairFront, wave: composite.gravityWaveTime
      }
    }
    // The composite is handed 32-bit floats: held to their rounding
    const same = (when, a, b) => {
      t.near(`${when}: seconds since they met`, b.pair.since, a.pair.since, 1e-12)
      t.near(`${when}: the angle they met at, radians round`, Math.cos(b.pair.phase - a.pair.phase), 1, 1e-15)
      for (const key of ['gap', 'merged', 'growth', 'spin']) t.near(`${when}: the pair's ${key}`, b.pair[key], a.pair[key], 1e-12)
      const most = Math.max(...a.oval.map(Math.abs))
      t.below(`${when}: the horizon's eleven harmonics, a share of their largest`, Math.max(...a.oval.map((v, i) => Math.abs(v - b.oval[i]))) / most, 1e-6)
      t.near(`${when}: where the kick has carried the hole, scene units`, Math.hypot(...a.hole.map((v, i) => v - b.hole[i])), 0, 1e-6 * Math.hypot(...a.hole))
      t.near(`${when}: the hole on the screen, px`, Math.hypot(...a.screen.map((v, i) => v - b.screen[i])), 0, 1e-6)
      t.near(`${when}: the merger's wave front, seconds`, b.front, a.front, 1e-6)
      t.near(`${when}: the wave's time, seconds`, b.wave, a.wave, 1e-6)
    }
    const playedNow = read(played)
    t.above(`the merger played to ${at.since.toFixed(3)} s on: the horizon drawn out, a share of the radius`, Math.max(...playedNow.oval.map(Math.abs)), 1e-4)
    same(`the Merger Clock at ${at.since.toFixed(3)} s against the merger played to it`, playedNow, read(seek))
    // Stopped, the clock runs on from the second it stood at, as the played one does
    seek.input.settings = { ...seek.input.settings, merger: 0 }
    for (let frame = 0; frame < 30; frame++) {
      played.scene.advance(1 / 60, played.input)
      seek.scene.advance(1 / 60, seek.input)
    }
    const playedOn = read(played)
    same('half a second after the Merger Clock stopped', playedOn, read(seek))
    t.is('the angle they met at, half a second on', playedOn.pair.phase, at.phase)
  })

  law('Once the two are one, nothing is left to precess: the plane and the spins stand where the merger left them', t => {
    const pair = createPair()
    stepPair(pair, 1, 0, 1, 0, clock, 1 / 60, 0, CLOSEST, 0)
    t.is('how far the two have merged', pair.merged, 1)
    precessPair(pair, 1, 1, clock, 1 / 60, 1, 0, 0, 1, 0.9, 0, 0, 0, 0.5, 0)
    t.is('the carried turns of the plane and the spins after a step past the merger, against none', Array.from(pair.carried).join(' '), '1 0 0 0 1 0 0 0 1 0 0 0')
  })

  // A still pair, nothing else on, the main hole 5% of the short side: straight on, both stand at one depth, the
  // pivot's
  const STILL = { cameraFloat: 0, companionSpeed: 0, companionWaves: 0, fieldEnabled: false, companionDistance: 24, blackHoleSize: 5 }
  const STRAIGHT = { ...STILL, cameraYaw: 0, cameraPitch: 0 }

  law('The second hole\'s Einstein ring and shadow are the ones the ray followed directly draws from where it stands, as the main one\'s are from where that stands, each on the plane square to its hole\'s direction, as advance hands them to the composite pass', t => {
    const { CRITICAL_IMPACT } = m.units
    // `first`, `second`: each hole's r_s over the camera's distance, from the r_s the frame draws (projected shadow
    // over CRITICAL_IMPACT), farther than its depth by the slant of its direction off the camera's axis, the middle of
    // 1920 x 1080. Each ring and shadow is handed on the plane square to its hole's direction, where the composite
    // measures it
    const slantOf = (x, y, focal) => Math.hypot(1, (x - 960) / focal, (y - 540) / focal)
    const rings = (name, settings) => {
      const seen = frameOf(m, settings).composite
      const focal = seen.traceScale
      const first = seen.holeProjected / (CRITICAL_IMPACT * focal * slantOf(seen.holeX, seen.holeY, focal))
      const slant = slantOf(seen.companionX, seen.companionY, focal)
      const second = seen.companionProjected / (CRITICAL_IMPACT * focal * slant)
      const share = settings.lensingFormed ?? 1
      t.within(`${name}: the first ring, pixels, against the ray's from ${(1 / first).toFixed(1)} r_s`, seen.einstein, share * focal * ringThrough(first), 1e-5)
      t.within(`${name}: the second ring, pixels, against the ray's from ${(1 / second).toFixed(1)} of its r_s, ${slant.toFixed(3)} times off the axis`, seen.companionEinstein, share * focal * ringThrough(second), 1e-5)
      t.near(`${name}: the second shadow, pixels, against the edge the ray followed directly draws from there`, seen.companionRadius, focal * shadowThrough(second), 0.01)
      return seen
    }
    // Straight on, at one depth, the camera 18 r_s from the main hole (Size 5%), the second off to the side and farther
    // for it; two equal holes stand alike either side of the axis
    for (const size of [0.25, 0.5, 1, 2]) {
      const seen = rings(`Size ${size} at one depth`, { ...STRAIGHT, companionSize: size })
      if (size === 1) {
        t.near('two equal holes at one depth: the second ring over the first, each on its own plane', seen.companionEinstein / seen.einstein, 1, 1e-9)
        t.near('two equal holes at one depth: the second shadow over the first, each on its own plane', seen.companionRadius / seen.horizon, 1, 1e-9)
      }
    }
    const ways = [
      ['with the camera 10 radii nearer', { cameraMoveIn: 10 }],
      ['with the lens half formed', { lensingFormed: 0.5 }], ['round a hole of Size 2, its camera farther off', { blackHoleSize: 2 }]
    ]
    for (const [way, over] of ways) rings(`Size 0.25 ${way}`, { ...STRAIGHT, companionSize: 0.25, ...over })
    // From either side of an orbit 8 radii wide, one hole stands well before the other
    for (const yaw of [90, -90]) rings(`Size 0.25 seen from ${yaw} degrees round`, { ...STILL, cameraYaw: yaw, cameraPitch: 0, companionSize: 0.25, companionDistance: 8 })
  })

  law('Front Reach counts the nearer hole\'s own Einstein rings, in its shadow\'s radii', t => {
    // Front Reach 2 is twice the ring: the one the hole's camera sees, in the radii of the shadow it sees
    for (const [yaw, secondNearer] of [[90, false], [-90, true]]) {
      const frame = frameOf(m, { ...STILL, cameraYaw: yaw, cameraPitch: 0, companionSize: 0.25, companionDistance: 8, threeDFrontReach: 2 })
      const seen = frame.composite
      t.is(`the second hole is the nearer from ${yaw} degrees round`, frame.step.companionFront < frame.step.holeFront, secondNearer)
      const ring = secondNearer ? seen.companionEinstein / seen.companionRadius : seen.einstein / seen.horizon
      t.near('the reach the step is handed there, against twice the nearer ring in its shadow\'s radii', frame.step.frontReach, 2 * ring, 1e-9)
    }
  })

  // fieldOf: the field of two holes (pair_metric.ts, the step's pairPull and pairWhirled), its 4 x 4 metric at a time
  // and place in (c t, x, y, z): masses 1 and 0.5 (G = 1) 10 apart about the origin, on Kepler's circle at `turn` times
  // its rate (0 stands still), spinning at `spins` (chi along the axis). At light 10, Kepler's circle has (G M / c^2) /
  // gap = 0.0015, holes at 2.6% and 5.2% of c: first post-Newtonian is its order, what it leaves out is of the next
  const fieldOf = (light, turn, spins = [[0, 0, 0], [0, 0, 0]]) => {
    const masses = [1, 0.5]
    const total = masses[0] + masses[1]
    const gap = 10
    const rate = turn * Math.sqrt(total / gap ** 3)
    const sizes = masses.map(mass => 2 * mass / (light * light))
    const holesAt = t => {
      const cos = Math.cos(rate * t)
      const sin = Math.sin(rate * t)
      const [r1, r2] = [-gap * masses[1] / total, gap * masses[0] / total]
      const v = r => [-r * rate * sin, r * rate * cos, 0]
      const w = r => [-r * rate * rate * cos, -r * rate * rate * sin, 0]
      const j = r => [r * rate ** 3 * sin, -r * rate ** 3 * cos, 0]
      return { first: [r1 * cos, r1 * sin, 0], second: [r2 * cos, r2 * sin, 0], sizes, floors: [0, 0], spins, speeds: [v(r1), v(r2)], falls: [w(r1), w(r2)], jerks: [j(r1), j(r2)] }
    }
    const out = new Float64Array(10)
    const metric = X => {
      m.pair_metric.pairMetric(m.pair_metric.pairRow(holesAt(X[0] / light), light), [X[1], X[2], X[3]], out)
      return [[out[0], out[1], out[2], out[3]], [out[1], out[4], out[5], out[6]], [out[2], out[5], out[7], out[8]], [out[3], out[6], out[8], out[9]]]
    }
    return { holesAt, metric }
  }
  const ricci = (metric, X, h) => {
    const G = christoffel(metric, X, h)
    const dG = FOUR.map(mu => slope(Y => christoffel(metric, Y, h), X, mu, h))
    return FOUR.map(mu => FOUR.map(nu => FOUR.reduce((sum, l) => sum + dG[l][l][mu][nu] - dG[nu][l][mu][l] +
      FOUR.reduce((inner, s) => inner + G[l][l][s] * G[s][mu][nu] - G[l][nu][s] * G[s][mu][l], 0), 0)))
  }
  const FIELD_POINTS = [[0, 6, 1], [4, -3, 2], [-8, 1, -1], [2, 2, 4]]
  const SPUN = [
    ['no spin', [[0, 0, 0], [0, 0, 0]]], ['spins along the orbit\'s axis', [[0, 0, 0.9], [0, 0, 0.7]]],
    ['spins tilted', [[0.27, -0.45, 0.731], [0, 0.56, 0.42]]]
  ]

  law('The field of two holes solves Einstein\'s equations at first post-Newtonian order away from them, still or moving, spinning or not: when light\'s speed doubles from 10, R_00 falls as c^-6 and R_0i as c^-5, more than 32 and within 5% of 32 times, where a term of first post-Newtonian order left out leaves 16 and 8 (a pair on Kepler\'s circle, at twice its rate, and standing still, whose R_0i a spin leaves falling as c^-6, more than 32 times)', t => {
    for (const [spun, spins] of SPUN) {
      for (const [name, turn] of [['on Kepler\'s circle', 1], ['at twice its rate', 2], ['standing still', 0]]) {
        for (const place of FIELD_POINTS) {
          const [slow, fast] = [10, 20].map(light => ricci(fieldOf(light, turn, spins).metric, [0.3 * light, ...place], 0.04))
          const across = Math.hypot(slow[0][1], slow[0][2], slow[0][3]) / Math.hypot(fast[0][1], fast[0][2], fast[0][3])
          t.above(`${spun}, ${name}, at ${place}: R_00 at light 10 over R_00 at light 20`, slow[0][0] / fast[0][0], 32)
          if (turn > 0) t.within(`${spun}, ${name}, at ${place}: |R_0i| at light 10 over |R_0i| at light 20`, across, 32, 0.05)
          else if (spun !== 'no spin') t.above(`${spun}, ${name}, at ${place}: |R_0i| at light 10 over |R_0i| at light 20`, across, 32)
        }
      }
    }
  })

  law('A body in the field of two holes moves on the metric\'s exact geodesic, spinning or not: pairMotion against -Gamma^i_(alpha beta) u^alpha u^beta of pairMetric worked out in differences, near holes at a tenth of light\'s speed and faster than Kepler\'s, for bodies at rest, slow and fast, within a ten millionth, and its clock\'s rate the four-velocity\'s', t => {
    for (const [spun, spins] of SPUN) {
      const { off, clockOff } = geodesicOff(spins)
      t.below(`${spun}: the farthest pairMotion lay from the geodesic, as a share of it`, off, 1e-7)
      t.below(`${spun}: the farthest its clock's rate lay from c / u^0, as a share`, clockOff, 1e-12)
    }
  })

  // How far pairMotion lies from the geodesic of pairMetric in differences, and its clock from c / u^0: a pair at 1.3
  // times Kepler's rate at light 4, holes spinning at `spins`
  function geodesicOff (spins) {
    const light = 4
    const { holesAt, metric } = fieldOf(light, 1.3, spins)
    const out = [0, 0, 0, 0]
    let off = 0
    let clockOff = 0
    for (const [x, y, z] of [[3, 1, 0], [-6, 2, 1], [8, -1, -2], [0.5, 4, 0.2], [-6.4, 0.3, 0.4], [3.6, -0.1, 0.5]]) {
      for (const u of [[0, 0, 0], [1, 0.5, 0], [-2, 1, 1.5], [0.3, -3, 0.2]]) {
        const time = 7.1
        const X = [time * light, x, y, z]
        const g = metric(X)
        const G = christoffel(metric, X, 1e-3)
        const shift = [g[0][1], g[0][2], g[0][3]]
        const stretched = [0, 1, 2].reduce((sum, i) => sum + [0, 1, 2].reduce((inner, j) => inner + g[i + 1][j + 1] * u[i] * u[j], 0), 0)
        const along = shift[0] * u[0] + shift[1] * u[1] + shift[2] * u[2]
        const u0 = (along + Math.sqrt(along * along - g[0][0] * (light * light + stretched))) / -g[0][0]
        const U = [u0, ...u]
        const geodesic = [1, 2, 3].map(i => -FOUR.reduce((sum, a) => sum + FOUR.reduce((inner, b) => inner + G[i][a][b] * U[a] * U[b], 0), 0))
        m.pair_metric.pairMotion(m.pair_metric.pairRow(holesAt(time), light), [x, y, z, u[0], u[1], u[2]], out)
        off = Math.max(off, Math.hypot(out[0] - geodesic[0], out[1] - geodesic[1], out[2] - geodesic[2]) / Math.hypot(...geodesic))
        clockOff = Math.max(clockOff, Math.abs(out[3] * u0 / light - 1))
      }
    }
    return { off, clockOff }
  }

  // Kerr's metric in Boyer-Lindquist coordinates on (c t, x, y, z), r = |x|, theta from the unit `axis`, r_s `size`,
  // Kerr's a `a`: g_tt, g_t phi, g_rr, g_theta theta, g_phi phi carried by d r = n . dx, r d theta = theta-hat . dx, r
  // sin(theta) d phi = phi-hat . dx. `beta`: the hole moving at that share of c, the metric Lorentz-boosted, at the
  // moment it stands at the origin
  function kerrMetric (x, size, a, axis, beta = [0, 0, 0]) {
    const speed = Math.hypot(...beta)
    const gamma = 1 / Math.sqrt(1 - speed * speed)
    const along = beta.map(c => (speed > 0 ? c / speed : 0))
    // X' = Lambda X, the hole's own coordinates
    const boost = [[gamma, ...beta.map(c => -gamma * c)], ...[0, 1, 2].map(i => [-gamma * beta[i], ...[0, 1, 2].map(j => (i === j ? 1 : 0) + (gamma - 1) * along[i] * along[j])])]
    const own = [0, 1, 2].map(i => boost[i + 1][1] * x[0] + boost[i + 1][2] * x[1] + boost[i + 1][3] * x[2])
    const r = Math.hypot(...own)
    const n = own.map(c => c / r)
    const cos = n[0] * axis[0] + n[1] * axis[1] + n[2] * axis[2]
    const sin = Math.sqrt(1 - cos * cos)
    const phiHat = [axis[1] * n[2] - axis[2] * n[1], axis[2] * n[0] - axis[0] * n[2], axis[0] * n[1] - axis[1] * n[0]].map(c => c / sin)
    const thetaHat = [0, 1, 2].map(c => (cos * n[c] - axis[c]) / sin)
    const mass = size / 2
    const sigma = r * r + a * a * cos * cos
    const delta = r * r - 2 * mass * r + a * a
    const big = (r * r + a * a) ** 2 - a * a * delta * sin * sin
    const rest = [[-(1 - 2 * mass * r / sigma), 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]
    for (let c = 0; c < 3; c++) rest[0][c + 1] = rest[c + 1][0] = -2 * mass * a * r * sin * sin / sigma * phiHat[c] / (r * sin)
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        rest[i + 1][j + 1] = sigma / delta * n[i] * n[j] + sigma / (r * r) * thetaHat[i] * thetaHat[j] + big / (sigma * r * r) * phiHat[i] * phiHat[j]
      }
    }
    return FOUR.map(mu => FOUR.map(nu => FOUR.reduce((sum, a) => sum + FOUR.reduce((inner, b) => inner + boost[a][mu] * boost[b][nu] * rest[a][b], 0), 0)))
  }

  law('Near a spinning hole alone the field of two holes is Kerr\'s metric in Boyer and Lindquist\'s coordinates, r the distance and theta the angle from the hole\'s axis, as the step\'s Kerr law has it: every term within a billionth, at spins 0.5 and 0.998, near the horizon and off the equator', t => {
    const light = 3
    const size = 2
    const out = new Float64Array(10)
    let off = 0
    for (const chi of [0.5, 0.998]) {
      for (const axis of [[0, 0, 1], [0.48, -0.6, 0.64]]) {
        // A second hole far off and tiny: the first one alone
        const holes = { first: [0, 0, 0], second: [1e9, 0, 0], sizes: [size, 1e-12], floors: [0, 0], spins: [axis.map(c => c * chi), [0, 0, 0]] }
        for (const x of [[3, 0.2, 0.1], [0.1, 2.5, 1.5], [-2, -1.5, 2.7], [1, 1, 4], [0.05, -0.03, 2.4]]) {
          m.pair_metric.pairMetric(m.pair_metric.pairRow(holes, light), x, out)
          const want = kerrMetric(x, size, chi * size / 2, axis)
          const terms = [want[0][0], want[0][1], want[0][2], want[0][3], want[1][1], want[1][2], want[1][3], want[2][2], want[2][3], want[3][3]]
          for (let k = 0; k < 10; k++) off = Math.max(off, Math.abs(out[k] - terms[k]))
        }
      }
    }
    t.below('the most any term of the metric lay from Kerr\'s', off, 1e-9)
  })

  law('Inside a spinning hole\'s ergosphere, where -g_00 falls below 0 and only what the turn of space carries round moves, a body\'s clock is the root of g u u = -c^2 that runs on from outside it, and its acceleration the metric\'s geodesic: pairMotion against the four-velocity and -Gamma^i_(alpha beta) u^alpha u^beta of pairMetric worked out in differences round a hole of spin 0.998, within a ten millionth', t => {
    const light = 3
    const row = m.pair_metric.pairRow({ first: [0, 0, 0], second: [1e9, 0, 0], sizes: [2, 1e-12], floors: [0, 0], spins: [[0, 0, 0.998], [0, 0, 0]] }, light)
    const terms = new Float64Array(10)
    const metric = X => {
      m.pair_metric.pairMetric(row, [X[1], X[2], X[3]], terms)
      const g = terms
      return [[g[0], g[1], g[2], g[3]], [g[1], g[4], g[5], g[6]], [g[2], g[5], g[7], g[8]], [g[3], g[6], g[8], g[9]]]
    }
    const out = [0, 0, 0, 0]
    let inside = 0
    let off = 0
    let clockOff = 0
    // Between the horizon (1.06) and the ergosphere (2 in the equator), moving round with space's turn at c and more by
    // their own clocks
    for (const [x, y, z] of [[1.5, 0, 0], [0, 1.3, 0.2], [-1.2, 0.6, -0.3], [0.9, -1.4, 0.1]]) {
      for (const [round, outward] of [[3, 0], [6, 0.5], [9, -1], [15, 0], [25, 2], [40, -3]]) {
        const across = Math.hypot(x, y)
        const u = [-y * round / across + x * outward / across, x * round / across + y * outward / across, 0]
        const X = [0, x, y, z]
        const g = metric(X)
        const along = g[0][1] * u[0] + g[0][2] * u[1] + g[0][3] * u[2]
        const stretched = [0, 1, 2].reduce((sum, i) => sum + [0, 1, 2].reduce((inner, j) => inner + g[i + 1][j + 1] * u[i] * u[j], 0), 0)
        const room = along * along - g[0][0] * (light * light + stretched)
        if (!(g[0][0] > 0) || !(room > 0)) continue
        inside++
        // The root that continues from outside the ergosphere (-g_00 > 0)
        const u0 = (along + Math.sqrt(room)) / -g[0][0]
        const G = christoffel(metric, X, 1e-4)
        const U = [u0, ...u]
        const geodesic = [1, 2, 3].map(i => -FOUR.reduce((sum, a) => sum + FOUR.reduce((inner, b) => inner + G[i][a][b] * U[a] * U[b], 0), 0))
        m.pair_metric.pairMotion(row, [x, y, z, u[0], u[1], u[2]], out)
        off = Math.max(off, Math.hypot(out[0] - geodesic[0], out[1] - geodesic[1], out[2] - geodesic[2]) / Math.hypot(...geodesic))
        clockOff = Math.max(clockOff, Math.abs(out[3] * u0 / light - 1))
      }
    }
    t.above('the bodies read inside the ergosphere, moving as one can there', inside, 12)
    t.below('the farthest pairMotion lay from the geodesic there, as a share of it', off, 1e-7)
    t.below('the farthest its clock\'s rate lay from c / u^0 there, as a share', clockOff, 1e-12)
  })

  // The step's whirled pieces keep a body's speed beside space's own, w = u + b T = h^-1 p, of the order of c where u,
  // by the body's own clock, grows without bound toward a horizon, and take w's rate from pairWhirled. Along the
  // geodesic pairMotion follows, w changes at that rate: read by differences of the body's time, the pair carried on by
  // the far camera's time meanwhile
  law('Where a hole of a pair spins, the rate of the speed a body keeps beside space\'s own, w = u + b T, is the geodesic\'s: pairWhirled with no turn taken out against the change of w along the path pairMotion gives, by differences of the body\'s own time, round a pair turning at 1.3 times Kepler\'s rate and a still one, their spins along the orbit\'s axis and tilted, and inside the ergosphere of a spin of 0.998 for a body of energy above 0, within a millionth; and w is the momentum over the space, h w = p, its dt / dtau the four-velocity\'s', t => {
    const { pairWhirled, pairField, pairFieldTime, pairOwnTime, pairMotion, pairMomenta, pairRow, fieldStretch, PAIR_FIELD, PAIR_FIELD_CARRY } = m.pair_metric
    const field = new Float64Array(PAIR_FIELD)
    const out = [0, 0, 0, 0]
    const momenta = [0, 0, 0, 0]
    // For a body at `place` keeping `w` at the moment `time` (`rowAt`: the pair's row at a moment): how far w's rate
    // lies from its change along the geodesic, how far h w from p, and -g_00 there
    const offOf = (rowAt, time, light, place, w) => {
      const row = rowAt(time)
      pairField(row, place, field)
      const lapseSq = field[0]
      const T = pairOwnTime(field, light, w, 0)
      const u = w.map((c, i) => c - field[PAIR_FIELD_CARRY + i] * T)
      const hw = [0, 0, 0]
      fieldStretch(field, w, 0, hw, 0)
      pairMomenta(row, [...place, ...u], momenta)
      const momentumOff = Math.hypot(hw[0] - momenta[1], hw[1] - momenta[2], hw[2] - momenta[3]) / Math.max(Math.hypot(momenta[1], momenta[2], momenta[3]), light)
      pairMotion(row, [...place, ...u], out)
      const clockOff = Math.abs(out[3] * T - 1)
      const a = [out[0], out[1], out[2]]
      const d = 1e-5 * Math.hypot(...place.map((c, i) => c - row[i])) / Math.max(Math.hypot(...u), light)
      const besideAt = sign => {
        const rowThen = rowAt(time + sign * d * T)
        const at = place.map((c, i) => c + sign * d * u[i] + 0.5 * d * d * a[i])
        const moving = u.map((c, i) => c + sign * d * a[i])
        pairField(rowThen, at, field)
        const then = pairFieldTime(field, light, moving, 0)
        return moving.map((c, i) => c + field[PAIR_FIELD_CARRY + i] * then)
      }
      const [plus, minus] = [besideAt(1), besideAt(-1)]
      const rate = plus.map((c, i) => (c - minus[i]) / (2 * d))
      const pull = [0, 0, 0]
      pairWhirled(row, place, [...w], false, [1, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 1, field, pull)
      return { off: Math.hypot(pull[0] - rate[0], pull[1] - rate[1], pull[2] - rate[2]) / Math.hypot(...rate), momentumOff, clockOff, lapseSq }
    }
    const SPEEDS = [[0, 0, 0], [1, 0.5, 0], [-2, 1, 1.5], [0.3, -3, 0.2]]
    for (const [spun, spins] of SPUN.slice(1)) {
      for (const [name, turn] of [['turning at 1.3 times Kepler\'s rate', 1.3], ['standing still', 0]]) {
        const light = 4
        const { holesAt } = fieldOf(light, turn, spins)
        let [off, momentumOff, clockOff] = [0, 0, 0]
        for (const place of [[3, 1, 0], [-6, 2, 1], [8, -1, -2], [0.5, 4, 0.2], [-6.4, 0.3, 0.4], [3.6, -0.1, 0.5]]) {
          for (const w of SPEEDS) {
            const got = offOf(time => pairRow(holesAt(time), light), 7.1, light, place, w)
            off = Math.max(off, got.off)
            momentumOff = Math.max(momentumOff, got.momentumOff)
            clockOff = Math.max(clockOff, got.clockOff)
          }
        }
        t.below(`${spun}, ${name}: the farthest the rate of w lay from its change along the geodesic, as a share of it`, off, 1e-6)
        t.below(`${spun}, ${name}: the farthest h w lay from the momentum, as a share of it (of light's speed at least)`, momentumOff, 1e-12)
        t.below(`${spun}, ${name}: the farthest dt / dtau of w lay from pairMotion's, as a share`, clockOff, 1e-12)
      }
    }
    // Inside the ergosphere of a spin of 0.998 (horizon 1.06, surface 2 in the equator), g u u = -c^2 has two forward
    // roots for one u, of energy above 0 and below: w tells them apart, u does not. pairMotion and pairTime (the step's
    // u made w) take the one a body from outside is on, energy above 0, so a w of energy below 0 is left out: its u
    // would be read as the other body's
    const light = 3
    const lone = pairRow({ first: [0, 0, 0], second: [1e9, 0, 0], sizes: [2, 1e-12], floors: [0, 0], spins: [[0, 0, 0.998], [0, 0, 0]] }, light)
    let [inside, off, momentumOff, clockOff] = [0, 0, 0, 0]
    for (const place of [[1.5, 0, 0], [0, 1.3, 0.2], [-1.2, 0.6, -0.3], [0.9, -1.4, 0.1], [1.17, 0, 0.05]]) {
      for (const w of SPEEDS) {
        const got = offOf(() => lone, 0, light, place, w)
        if (!(got.lapseSq < 0) || got.clockOff > 1e-6) continue
        inside++
        off = Math.max(off, got.off)
        momentumOff = Math.max(momentumOff, got.momentumOff)
        clockOff = Math.max(clockOff, got.clockOff)
      }
    }
    t.above('the bodies read inside the ergosphere of a spin of 0.998', inside, 12)
    t.below('the farthest the rate of w lay from its change along the geodesic there, as a share of it', off, 1e-6)
    t.below('the farthest h w lay from the momentum there, as a share of it (of light\'s speed at least)', momentumOff, 1e-10)
    t.below('the farthest dt / dtau of w lay from pairMotion\'s there, as a share', clockOff, 1e-10)
  })

  // Out to 1.066 r_s along its motion, as in a spin's ergosphere, two bodies at one place have one u by their own
  // clocks but two clocks and two w. pairMotion takes the root of a body come from outside; one fallen past where the
  // two meet is on the other, so pairMotionTimed carries dt / dtau along the path (a root taken anew from u at each
  // part leaves the geodesic, however fine the parts). r from 1.01 horizons: nearer, the differences' own error reaches
  // the bar at no spin (6e-7 at 1.002, worse by rounding at a step 3 times shorter and as its square at one 3 times
  // longer); from 1.01 it is a fifth of the bar
  law('Beside a hole of a pair moving at 0.21 c, where -g_00 is below 0 along its motion, the rate of the speed a body keeps beside space\'s own, w = u + b T, is the geodesic\'s on either root of g U U = -c^2 for its velocity by its own clock: pairWhirled with no turn taken out against the change of w along the path pairMotionTimed gives, dt / dtau carried by its own rate, within a millionth, at no spin and at Spin 0.9; and more than 12 of the bodies read there are on the root pairMotion does not take', t => {
    const { pairWhirled, pairField, pairOwnTime, pairFieldTime, pairMotionTimed, pairRow, PAIR_FIELD, PAIR_FIELD_CARRY } = m.pair_metric
    const field = new Float64Array(PAIR_FIELD)
    const out = new Float64Array(5)
    const light = 1
    const speed = 0.21
    for (const chi of [0, 0.9]) {
      const horizon = m.units.horizonRadius(chi)
      const rowAt = time => pairRow({ first: [0, speed * light * time, 0], second: [1e9, 0, 0], sizes: [1, 1e-12], floors: [0, 0], spins: [[0, 0, chi], [0, 0, 0]], speeds: [[0, speed * light, 0], [0, 0, 0]] }, light)
      const row = rowAt(0)
      let [read, other, off] = [0, 0, 0]
      for (let r = 1.01 * horizon; r < 1.08 * horizon; r += 0.004 * horizon) {
        for (const lean of [0, 0.15, 0.3]) {
          for (const side of [1, -1]) {
            const place = [r * Math.sin(lean), side * r * Math.cos(lean), 0.3 * r * Math.sin(lean)]
            pairField(row, place, field)
            if (!(field[0] < 0)) continue
            for (const w of [[0, 0, 0], [0.4, -0.3, 0.1], [-1.5, 0.8, 0.6], [0.2, 2.5, -0.4], [3, 0.5, 1.2], [-0.6, -4, 0.3]]) {
              const T = pairOwnTime(field, light, w, 0)
              const u = w.map((c, i) => c - field[PAIR_FIELD_CARRY + i] * T)
              read++
              if (Math.abs(pairFieldTime(field, light, u, 0) / T - 1) > 1e-6) other++
              pairMotionTimed(row, [...place, ...u], T, out)
              const a = [out[0], out[1], out[2]]
              const timeRate = out[4]
              const d = 1e-5 * r / Math.max(Math.hypot(...u), light)
              const besideAt = sign => {
                const at = place.map((c, i) => c + sign * d * u[i] + 0.5 * d * d * a[i])
                pairField(rowAt(sign * d * T), at, field)
                const then = T + sign * d * timeRate
                return u.map((c, i) => c + sign * d * a[i] + field[PAIR_FIELD_CARRY + i] * then)
              }
              const [plus, minus] = [besideAt(1), besideAt(-1)]
              const rate = plus.map((c, i) => (c - minus[i]) / (2 * d))
              const pull = [0, 0, 0]
              pairWhirled(row, place, [...w], false, [1, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], 1, field, pull)
              off = Math.max(off, Math.hypot(pull[0] - rate[0], pull[1] - rate[1], pull[2] - rate[2]) / Math.hypot(...rate))
            }
          }
        }
      }
      t.above(`Spin ${chi}: the bodies read where -g_00 is below 0`, read, 50)
      t.above(`Spin ${chi}: those on the root pairMotion does not take`, other, 12)
      t.below(`Spin ${chi}: the farthest the rate of w lay from its change along the geodesic, as a share of it`, off, 1e-6)
    }
  })

  law('A spinning hole that moves carries its turn of space boosted: the spin\'s part of g_00 (the field with the spin less without) is the Lorentz-boosted Kerr metric\'s, to a thousand millionth of it at 1%, 2% and 21% of light\'s speed, where the spin\'s part of a still hole\'s parts from it at first order in the speed, 2 times less at half the speed', t => {
    const size = 1
    const chi = 0.9
    const axis = [0.48, -0.6, 0.64]
    const out = new Float64Array(10)
    const ours = (x, beta, spin) => {
      m.pair_metric.pairMetric(m.pair_metric.pairRow({ first: [0, 0, 0], second: [1e9, 0, 0], sizes: [size, 1e-12], floors: [0, 0], spins: [axis.map(c => c * chi * spin), [0, 0, 0]], speeds: [beta, [0, 0, 0]] }, 1), x, out)
      return out[0]
    }
    for (const x of [[2.5, 0.4, 0.3], [-1, 2, 1.5]]) {
      const gaps = [0.02, 0.01, 0.21].map(speed => {
        const beta = [0.6, 0.3, -0.2].map(c => c * speed / 0.7)
        const boosted = kerrMetric(x, size, chi * size / 2, axis, beta)[0][0] - kerrMetric(x, size, 0, axis, beta)[0][0]
        return [Math.abs(ours(x, beta, 1) - ours(x, beta, 0) - boosted) / Math.abs(boosted), ours(x, [0, 0, 0], 1) - ours(x, [0, 0, 0], 0) - boosted]
      })
      t.below(`at ${x}: the moving hole's gap at 1%, 2% and 21% of light's speed, as a share`, Math.max(...gaps.map(gap => gap[0])), 1e-9)
      t.within(`at ${x}: the still hole's gap at 2% over its gap at 1%`, gaps[0][1] / gaps[1][1], 2, 0.05)
    }
  })

  // Nature's hole carries its field: (1, v / c), the vector it moves along, is null only where its own g_00 is, at the
  // horizon (round a spin, the ergosphere), contracted along v. A hole's field laid unboosted beside motion terms of
  // first order in v breaks this where r_s v / c nears r - r_s: a body moving with the hole must outrun light there,
  // clings for good, and its speed grows past a float's range
  law('A body can move with a moving hole of a pair wherever it can round that hole boosted: g(k, k) < 0 for the hole\'s k = (1, v / c) at every place from PAIR_FLOOR of its horizon out to 3 r_s where the Lorentz-boosted Schwarzschild or Kerr metric has it below 0, a hole alone at the speeds of the default pair\'s second hole (0.119 c) and of the closest pair\'s (0.21 c), at no spin and at Spin 0.9', t => {
    const size = 1
    const out = new Float64Array(10)
    const ways = []
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) for (const c of [-1, 0, 1]) if (a || b || c) ways.push(unit([a, b, c]))
    for (const chi of [0, 0.9]) {
      const axis = [0, 0, 1]
      const floor = m.units.PAIR_FLOOR * m.units.horizonRadius(chi) * size
      for (const speed of [0.119, 0.21]) {
        const beta = [0, speed, 0]
        const row = m.pair_metric.pairRow({ first: [0, 0, 0], second: [1e9, 0, 0], sizes: [size, 1e-12], floors: [0, 0], spins: [axis.map(c => c * chi), [0, 0, 0]], speeds: [beta, [0, 0, 0]] }, 1)
        let wrong = 0
        let farthest = 0
        for (const way of ways) {
          for (let r = floor; r <= 3 * size; r += 0.002 * size) {
            const x = way.map(c => c * r)
            m.pair_metric.pairMetric(row, x, out)
            const ours = out[0] + 2 * (out[1] * beta[0] + out[2] * beta[1] + out[3] * beta[2]) + out[4] * beta[0] ** 2 + out[7] * beta[1] ** 2 + out[9] * beta[2] ** 2 +
              2 * (out[5] * beta[0] * beta[1] + out[6] * beta[0] * beta[2] + out[8] * beta[1] * beta[2])
            const g = kerrMetric(x, size, chi * size / 2, axis, beta)
            const k = [1, ...beta]
            const nature = FOUR.reduce((sum, i) => sum + FOUR.reduce((inner, j) => inner + g[i][j] * k[i] * k[j], 0), 0)
            if (ours >= 0 && nature < 0) {
              wrong++
              farthest = Math.max(farthest, r / size)
            }
          }
        }
        t.is(`Spin ${chi}, ${speed} c: the places a body cannot move with the hole where it can round the boosted hole (the farthest ${farthest.toFixed(3)} r_s)`, wrong, 0)
      }
    }
  })

  // The two holes' parts of -g_00 multiply, as their still lapses do, so a moving hole keeps its horizon where it
  // stands alone. Still lapses multiplied with each boost's excess added beside them let the slices' lapse fall to 0
  // outside that horizon, where the step throws a body far past c
  law('Beside the other hole a moving hole keeps its own lapse: N^2 = L + B h^-1 B / c^2 of the coordinates\' slices, at every place from PAIR_FLOOR of its horizon to 3 horizons in its own frame, is at least half the lone hole\'s there, the two holes at gaps of 5.8 and 12 r_s moving apart at 0.21 and 0.119 c, at no spin and at Spin 0.9', t => {
    const out = new Float64Array(10)
    const lapseOf = (row, x) => {
      m.pair_metric.pairMetric(row, x, out)
      const h = [[out[4], out[5], out[6]], [out[5], out[7], out[8]], [out[6], out[8], out[9]]]
      const det = h[0][0] * (h[1][1] * h[2][2] - h[1][2] * h[2][1]) - h[0][1] * (h[1][0] * h[2][2] - h[1][2] * h[2][0]) + h[0][2] * (h[1][0] * h[2][1] - h[1][1] * h[2][0])
      const inverse = [[h[1][1] * h[2][2] - h[1][2] * h[2][1], h[0][2] * h[2][1] - h[0][1] * h[2][2], h[0][1] * h[1][2] - h[0][2] * h[1][1]],
        [h[1][2] * h[2][0] - h[1][0] * h[2][2], h[0][0] * h[2][2] - h[0][2] * h[2][0], h[0][2] * h[1][0] - h[0][0] * h[1][2]],
        [h[1][0] * h[2][1] - h[1][1] * h[2][0], h[0][1] * h[2][0] - h[0][0] * h[2][1], h[0][0] * h[1][1] - h[0][1] * h[1][0]]]
      let bb = 0
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) bb += out[1 + i] * inverse[i][j] * out[1 + j] / det
      return -out[0] + bb
    }
    for (const [gap, speed] of [[5.8, 0.21], [12, 0.119]]) {
      for (const chi of [0, 0.9]) {
        const horizon = m.units.horizonRadius(chi)
        const gamma = 1 / Math.sqrt(1 - speed * speed)
        const rowOf = other => m.pair_metric.pairRow({ first: [-gap, 0, 0], second: [0, 0, 0], sizes: [other ? 1 : 1e-12, 1], floors: [0, 0], spins: [[0, 0, chi], [0, 0, chi]], speeds: [[0, -speed, 0], [0, speed, 0]] }, 1)
        const [beside, alone] = [rowOf(true), rowOf(false)]
        let least = Infinity
        for (let r = m.units.PAIR_FLOOR; r <= 3; r += 0.01) {
          for (let i = 0; i < 200; i++) {
            const u = 2 * (i + 0.5) / 200 - 1
            const s = Math.sqrt(1 - u * u)
            const phi = i * 2.399963
            // A place r horizons from the hole in its own frame, contracted along its motion in the coordinates
            const x = [r * horizon * s * Math.cos(phi), r * horizon * s * Math.sin(phi) / gamma, r * horizon * u]
            least = Math.min(least, lapseOf(beside, x) / lapseOf(alone, x))
          }
        }
        t.above(`gap ${gap} r_s, ${speed} c, Spin ${chi}: the least of N^2 beside the other hole over the lone hole's`, least, 0.5)
      }
    }
  })

  law('A still pair stands exactly where it stands through the frame, and its field is the still metric\'s: pairAt with neither hole moving puts each where it is, with no speed, acceleration or shift', t => {
    const first = [1.25, -3.5, 1500.75]
    const second = [-40.125, 17, 1499.5]
    const placed = m.pair_metric.pairAt(first, second, [0, 0, 0], [0, 0, 0], [135, 67.5], 1, 0.75)
    t.is('the main hole where it stands', placed.first.every((c, i) => c === first[i]), true)
    t.is('the second hole where it stands', placed.second.every((c, i) => c === second[i]), true)
    t.is('no speed, acceleration or rate of it', [...placed.speeds, ...placed.falls, ...placed.jerks].every(v => v.every(c => c === 0)), true)
    const out = new Float64Array(10)
    m.pair_metric.pairMetric(m.pair_metric.pairRow({ ...placed, sizes: [2, 1], floors: [2.1, 1.05] }, 20), [20, 30, 1490], out)
    t.is('the shift there', out[1] === 0 && out[2] === 0 && out[3] === 0, true)
  })
  // Within a pair's static frame in a growing space the lapse squared loses (H R / c)^2, R from the frame's centre
  // (pairGrowth of step_pair_growth.ts). Laid whole beside a hole that stands far from that centre, it put the lapse's
  // end past the floor the metric is read to, and a body there left at gammas of 1e9 to 1e13 (step_pair.mjs, Companion
  // Size 1 at Expansion 1). In r_s of either hole and c
  law('In a growing space the clocks beside each hole of a pair run on to the floor its metric is read to, however far the hole stands from the pair\'s centre: at 1.05 r_s of the default pair at Expansion 1 a body at rest keeps nine tenths of the clock it has there with no growth, holes still and moving. Beside one hole alone the lapse squared is Kottler\'s, 1 - r_s / R - (H R / c)^2, and the term\'s slope and rate are its own', t => {
    const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const { PAIR_FLOOR, SHADOW_RADII } = m.units
    const { fieldLight } = m.particle_simulation
    const step = frameOf(m, { companionSize: 1, expansion: 1 }).step
    const h = step.expansion * step.holeRadius / SHADOW_RADII / fieldLight(step)
    t.within('Expansion 1 round the default hole: H r_s / c', h, 0.0257, 0.02)
    const half = 4 * SHADOW_RADII
    const pace = readGlsl(cutFunction(text, 'pairPace').text)
    const clockSq = (x, y, speed, growth, second = 1, shares = [0.5, 0.5]) => pace({ x, y, speed, hh: growth * growth, second, s1: shares[0], s2: shares[1], half, floor: PAIR_FLOOR },
      'pairGrown = vec3(hh, s1, s2); vec3 v1 = vec3(0.0, speed, 0.0); float p = pairPace(vec3(x, y, 0.0), vec3(0.0), vec3(-half, 0.0, 0.0), vec3(half, 0.0, 0.0), ' +
      'v1, -v1, vec3(0.0), vec3(0.0), vec4(1.0, second, floor, floor * second), 1.0, 2);', ['p'])[0] ** 2
    for (const speed of [0, 0.11]) {
      for (const [side, dx, dy] of [['out of the pair', -1, 0], ['between the two', 1, 0], ['beside', 0, 1]]) {
        const [x, y] = [-half + PAIR_FLOOR * dx, PAIR_FLOOR * dy]
        const share = Math.sqrt(clockSq(x, y, speed, h) / clockSq(x, y, speed, 0))
        t.above(`holes at ${speed} c, ${side}, ${PAIR_FLOOR} r_s from one: the clock of a body at rest over the one with no growth`, share, 0.9)
      }
    }
    for (const r of [1.05, 1.5, 4, 9]) {
      t.within(`one hole alone, ${r} r_s out: the lapse squared against Kottler's`, clockSq(-half + r, 0, 0, h, 0, [1, 0]), 1 - 1 / r - h * h * r * r, 1e-9)
    }
    const growth = readGlsl(cutFunction(text, 'pairGrowth').text)
    const term = (x, y, z, now, gives) => growth({ x, y, z, now, hh: h * h, half }, 'pairGrown = vec3(hh, 0.6, 0.4); vec3 at = vec3(x, y, z); vec3 v1 = vec3(0.02, 0.1, -0.03); vec3 v2 = vec3(-0.05, -0.07, 0.04); ' +
      'vec3 p1 = vec3(-half, 0.0, 0.0) + v1 * now; vec3 p2 = vec3(half, 1.0, 0.0) + v2 * now; float r1 = length(at - p1); float r2 = length(at - p2); vec3 n1 = (at - p1) / r1; vec3 n2 = (at - p2) / r2; ' +
      'vec4 sizes = vec4(1.0, 0.7, 1.0, 0.7); vec3 slope; float rate; float g = pairGrowth(at, p1, p2, v1, v2, n1, n2, r1, r2, sizes, vec2(1.0 - 1.0 / r1, 1.0 - 0.7 / r2), -n1 / (r1 * r1), ' +
      '-0.7 * n2 / (r2 * r2), vec2(dot(n1, v1) / (r1 * r1), 0.7 * dot(n2, v2) / (r2 * r2)), slope, rate);', gives)
    const d = 1e-4
    for (const at of [[-half + 1.2, 0.3, 0.1], [2, -5, 3], [half - 0.9, 0.8, 0.2]]) {
      const [sx, sy, sz, rate] = term(...at, 0, ['slope.x', 'slope.y', 'slope.z', 'rate'])
      const value = (k, by) => term(...at.map((c, i) => (i === k ? c + by : c)), k === 3 ? by : 0, ['g'])[0]
      ;[sx, sy, sz, rate].forEach((told, k) => {
        t.near(`at ${at.map(c => c.toFixed(1))}: ${['the slope right', 'the slope down', 'the slope away', 'the rate'][k]} against differences, of (H r_s / c)^2`, told / (h * h), (value(k, d) - value(k, -d)) / (2 * d * h * h), 1e-4)
      })
    }
  })
}
