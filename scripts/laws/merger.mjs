// A merger's ringing: SEOBNRv5HM's numbers at the peak (src/lib/merger_fits.ts, its phases from the table of the
// model's own run, merger_attach.ts and merger_phases.ts, which the page hands the scene) and the ringing built from them about the remnant's spin
// (src/lib/merger_ring.ts), held against pyseobnr 0.3.7: its fits evaluated at points of the plane
// (scripts/ringdown/v5_fits.json, v5_fits.py) and its whole waveform at points between the table's
// (scripts/ringdown/v5_checks.json, from v5_attach.py's run through v5_table.mjs); and the table of its wave as
// the card holds it every frame of a merger (src/lib/scene.ts, read through stand_in.mjs).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ACROSS, ALONG, SPINS, leftRing, mergedUnit } from './pair.mjs'
import { sceneOf } from './stand_in.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const read = name => JSON.parse(fs.readFileSync(path.resolve(here, '../ringdown', name), 'utf8'))

export default function merger ({ law, waiting }, m) {
  const { MERGER_MODES, MERGER_L, MERGER_M, createMergerFits, fitMerger, attachDelay } = m.merger_fits
  // The model's tables, as the page and a film's render hand them to the scene (merger_load.ts)
  const phases = m.merger_attach
  const { createMergerRing, buildMergerRing, mergerModes, mergerEnd, mergerShapeAlong, planeRows, mergerSum, spin2Harmonic, MERGER_ROWS, MERGER_SAMPLES, SPHERE_MODES } = m.merger_ring
  const FITS = read('v5_fits.json')
  const CHECKS = read('v5_checks.json')
  const wrap = x => x - 2 * Math.PI * Math.round(x / (2 * Math.PI))
  const sphere = (l, mode) => 2 * (l * l - 4 + l + mode)
  const UNIT_OVAL = 2 * Math.sqrt(Math.PI / 5)

  // Vectors
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = a => { const n = Math.hypot(...a); return a.map(x => x / n) }
  let seed = 11
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  // One stream once ran through the laws in their order. Each law that draws begins its own where that one stood
  // as the law began, so its draws are the same alone, after any other law and in any process of the run
  const drawsFrom = state => { seed = state }
  const randomUnit = () => unit([random() - 0.5, random() - 0.5, random() - 0.5])
  const frameOf = ring => [[...ring.frame.slice(0, 3)], [...ring.frame.slice(3, 6)], [...ring.frame.slice(6, 9)]]

  // -2 times the stretch along the tangent t at the direction n of the strain held as spherical modes in the
  // frame (x, y, z), from the modes of l in `ls`: -2 Re(h e^{2 i alpha}), alpha the angle of t from e_theta
  function stretch (modes, frame, n, t, ls = [2, 3, 4, 5]) {
    const nf = frame.map(axis => dot(axis, n))
    const tf = frame.map(axis => dot(axis, t))
    const theta = Math.acos(Math.max(-1, Math.min(1, nf[2])))
    const phi = Math.atan2(nf[1], nf[0])
    const eTheta = [Math.cos(theta) * Math.cos(phi), Math.cos(theta) * Math.sin(phi), -Math.sin(theta)]
    const ePhi = [-Math.sin(phi), Math.cos(phi), 0]
    const alpha = Math.atan2(dot(tf, ePhi), dot(tf, eTheta))
    let re = 0
    let im = 0
    for (const l of ls) {
      for (let mode = -l; mode <= l; mode++) {
        const y = spin2Harmonic(l, mode, theta)
        const at = sphere(l, mode)
        const c = Math.cos(mode * phi)
        const s = Math.sin(mode * phi)
        re += y * (modes[at] * c - modes[at + 1] * s)
        im += y * (modes[at] * s + modes[at + 1] * c)
      }
    }
    return -2 * (re * Math.cos(2 * alpha) - im * Math.sin(2 * alpha))
  }

  // The orbit's axis and the line they met on, at random; the spin along the axis, or leaning from it
  const L = randomUnit()
  const u = unit(cross(L, randomUnit()))
  const lean = (angle, toward = 0.6) => {
    const side = unit(cross(L, u))
    return unit(L.map((x, i) => Math.cos(angle) * x + Math.sin(angle) * (toward * u[i] + Math.sqrt(1 - toward * toward) * side[i])))
  }

  law('A merger\'s numbers at its peak are SEOBNRv5HM\'s fits as pyseobnr 0.3.7 evaluates them: each of its seven modes\' amplitude, rate and frequency at t_match, its ringing\'s four free coefficients, the remnant\'s mass, and the delay of its attachment from the remnant\'s ISCO, at twelve points from equal holes to q = 1100 and spins of 0.998', t => {
    // Transcribed by the Python syntax tree, each expression grouped as Python groups it: they part by the last
    // bits of a double alone
    const fits = createMergerFits()
    const worst = {}
    for (const point of FITS.points) {
      fitMerger(point.q, point.chi1, point.chi2, fits, phases)
      for (const key of ['amplitude', 'slope', 'frequency', 'c1f', 'c2f', 'd1f', 'd2f']) {
        for (let mode = 0; mode < MERGER_MODES; mode++) {
          const want = point[key][mode]
          const off = Math.abs(fits[key][mode] - want) / Math.max(Math.abs(want), 1e-3)
          worst[key] = Math.max(worst[key] ?? 0, off)
        }
      }
      worst.finalMass = Math.max(worst.finalMass ?? 0, Math.abs(fits.finalMass - point.finalMass))
      worst.attachDelay = Math.max(worst.attachDelay ?? 0, Math.abs(attachDelay(point.q, point.chi1, point.chi2) - point.attachDelay) / Math.max(Math.abs(point.attachDelay), 1e-3))
    }
    for (const [key, off] of Object.entries(worst)) t.below(`${key}: the most any part of it misses pyseobnr's, a share of it (of 0.001 where it is less)`, off, 1e-13)
  })

  // Each mode's phase at its t_match read from the model's tables (merger_fits.ts, attachModel) against the
  // model's at the check points of both runs: the most it misses by where the mode holds a tenth of its
  // largest, and the most strain it leaves, 2 |h_lm| sin(miss / 2) against |h22|
  const phaseMisses = (() => {
    let held
    return () => {
      if (held) return held
      const fits = createMergerFits()
      const strain = new Float64Array(MERGER_MODES)
      const miss = new Float64Array(MERGER_MODES)
      const largest = new Float64Array(MERGER_MODES)
      for (const point of CHECKS.checks) for (let mode = 1; mode < MERGER_MODES; mode++) largest[mode] = Math.max(largest[mode], point.amp[mode] / point.amp[0])
      let pinned = 0
      for (const point of CHECKS.checks) {
        fitMerger(point.q, point.chi1, point.chi2, fits, phases)
        pinned = Math.max(pinned, Math.abs(wrap(fits.phase[0] - Math.PI)))
        for (let mode = 1; mode < MERGER_MODES; mode++) {
          const off = Math.abs(wrap(fits.phase[mode] - point.rel[mode]))
          const share = point.amp[mode] / point.amp[0]
          strain[mode] = Math.max(strain[mode], 2 * share * Math.sin(off / 2))
          if (share >= 0.1 * largest[mode]) miss[mode] = Math.max(miss[mode], off)
        }
      }
      held = { strain, miss, pinned }
      return held
    }
  })()
  const MODE_55 = 6
  const bound = mode => mode === MODE_55 ? 0.45 : 0.08

  law('The pair\'s chirp runs on into the ringing (E8): at Orbit Floor 1 the pair turns no faster inside the gap where its 2 Omega is |omega_22| at the peak, the frequency the merger\'s (2,2) starts its ringing at (fitMerger), within 1e-9 of it, for two equal holes without spin, both at Spin 0.8 along the orbit and against it, and q = 4, 10 and 100; through the scene, the knobs laying the spins and the Distance', t => {
    const { SHADOW_RADII } = m.units
    const { horizonGap } = m.companion
    const fits = createMergerFits()
    // The pair, the spins' tilt (180 lays a spin along a pair turning at Orbit Speed above 0) and the floor's share of
    // the gap the shadows touch at, (1 + Size) radii, as docs/scene/companion.md quotes it
    for (const [name, size, spin, along, share] of [
      ['two equal holes without spin', 1, 0, 1, 0.604], ['two equal holes, both at Spin 0.8 along the orbit', 1, 0.8, 1, 0.527],
      ['two equal holes, both at Spin 0.8 against the orbit', 1, 0.8, -1, 0.662], ['q = 4', 0.25, 0, 1, 0.651],
      ['q = 10', 0.1, 0, 1, 0.690], ['q = 100', 0.01, 0, 1, 0.728]
    ]) {
      const tilt = along > 0 ? 180 : 0
      const far = 20
      const { scene, input } = sceneOf(m, {
        fieldEnabled: false, companionClosest: 1, companionSize: size, companionDistance: far, companionInspiral: 0, companionPrecession: 0,
        blackHoleSpin: spin, spinTilt: tilt, companionOwnSpin: spin, companionSpinTilt: tilt
      })
      scene.advance(1 / 60, input)
      const { floor, omega: farRate } = scene.measure().pair
      // Inside the floor, outside where the horizons meet: the turn held at the floor's rate
      const meet = horizonGap(size, spin, spin) / SHADOW_RADII
      input.settings.companionDistance = (floor + meet) / 2
      scene.advance(1 / 60, input)
      const inside = scene.measure().pair
      t.within(`${name}: the pair's rate inside the floor against Kepler's at the floor`, inside.omega, farRate * (far / floor) ** 1.5, 1e-9)
      // 2 Omega at the floor in the pair's whole mass M, (1 + Size) / 2 r_s: 2 (M / a)^(3/2)
      const M = (1 + size) / 2
      const q = size <= 1 ? 1 / size : size
      fitMerger(q, along * spin, along * spin, fits, null)
      t.within(`${name}: 2 Omega at the floor, a unit of M, against |omega_22| at the peak`, 2 * (M / (floor * SHADOW_RADII)) ** 1.5, Math.abs(fits.frequency[0]), 1e-9)
      t.near(`${name}: the floor's share of the gap the shadows touch at`, floor / (1 + size), share, 5e-4)
    }
  })

  law(`Each mode of a merger starts its ringing at the phase SEOBNRv5HM's inspiral gives it against (2,2)'s, read between the points of the model's tables by the model's rule of attachment: at the ${CHECKS.checks.length} check points of its run, q 1 to 1100, every mode's phase holds the model's, and every mode leaves at most 0.022 of (2,2)'s strain at the peak`, t => {
    // merger_fits.ts, attachModel: 0.08 rad at most where a mode holds a tenth of its largest, 0.45 for (5,5),
    // whose phase 10 M before the peak against (2,2)'s at it turns fastest over the plane; through the kinks of
    // the attachment too (past q 100 with the heavier spinning against the orbit, and corners at small q), where
    // the cubic alone rounded (4,3)'s by 0.155 rad and (5,5)'s by 0.851 and 0.037 of the strain (E12's tables).
    // The model's dynamics solved to convergence (v5_attach.py, densify): as the model solves them its steps put
    // up to 0.39 rad into (5,5) between spins 0.001 apart, 0.026 of the strain at q 15.65 (E19's tables). Through
    // the stop that ends the model's dynamics where it changes (merger_fits.ts, the near table's switch): read across
    // the change, (4,3) missed by 0.102 rad at q 50.3, 0.9956, -0.227, where the radial momentum's least first comes
    // before the frequency's peak (E20)
    const { strain, miss, pinned } = phaseMisses()
    t.near('(2,2) at the peak, its phase', pinned, 0, 1e-12)
    for (let mode = 1; mode < MERGER_MODES; mode++) {
      const name = `(${MERGER_L[mode]},${MERGER_M[mode]})`
      t.below(`${name}: the most it misses the model's phase by where it holds a tenth of its largest, in rad`, miss[mode], bound(mode))
      t.below(`${name}: the most strain its phase leaves, a share of (2,2)'s at the peak`, strain[mode], 0.022)
    }
  })

  // The attachment's place by the rule against the model's own, at the check points from `from` to `to` whose
  // dynamics run whole and where the rule is read: merger_fits.ts, attachPlace, min(D, 249.9) + NR_deltaT, which
  // the model clips at 0 (and (5,5)'s corrections 10 M before), read where every point the cubic reads keeps its
  // plunge (NaN elsewhere). A tenth of an M moves (4,3)'s phase some 0.01 rad, at its fastest rate in u
  const placeMisses = (t, from, to) => {
    const { attachPlace } = m.merger_attach
    let worst = 0
    let where = null
    let counted = 0
    for (const point of CHECKS.checks) {
      if (point.before === undefined || point.q < from || point.q >= to) continue
      const place = attachPlace(point.q, point.chi1, point.chi2)
      if (Number.isNaN(place)) continue
      counted++
      const off = Math.abs(place - point.before)
      if (off > worst) {
        worst = off
        where = point
      }
    }
    t.above('check points whose dynamics run whole where the rule is read', counted, 100)
    t.below(`the most the place misses the model's, in M (at q ${where?.q}, ${where?.chi1}, ${where?.chi2})`, worst, 0.1)
  }
  // From q 150 the near table's points move to the query's own u, so the place decides every mode's phase; from
  // q 30 the model's dynamics end by the frequency's peak or the radial momentum's least, and the plunge to the end
  // bends where that changes, which the near table's switch reads (read across, 0.303 M at q 44.5, 0.471, 0.379,
  // E20); below q 30 the end of the dynamics jumps between their stop conditions and the plunge with it, which the
  // cubic rounds by up to 4.1 M (q 3.1, the run of 10.12.2026), and there the rule reads (5,5)'s strip alone, which
  // the law over the phases holds
  const { NEAR_FROM } = m.merger_phases

  law('The merger-ringdown attaches where SEOBNRv5HM attaches it: from q 30, its distance before the end of the dynamics, by the model\'s rule from the plunge the table holds and the delay of its fit, is the model\'s own at every check point whose dynamics run whole and where the rule is read, within a tenth of an M', t => placeMisses(t, NEAR_FROM, Infinity))

  law('The phases each mode starts at are the model\'s own over the whole range the scene reaches: its tables reach q = 1100 and spins of -0.998 and 0.998 along the orbit\'s axis, the main one from equal holes past NEAR_FROM and the near one from it, and every step of their grids where each is read holds some of its check points', t => {
    // The scene's reach: q is the heavier's mass over the lighter's, a second hole's Size where it is the
    // heavier and 1 / Size where the main one is, Size at its least step above 0 at most; each hole's spin
    // reaches Thorne's 0.998, along the orbit's axis either way; past the ends the cubic holds the last point
    const { NEAR_FROM, MAIN_Q, MAIN_CHI1, MAIN_CHI2, NEAR_Q, NEAR_CHI1, NEAR_CHI2 } = m.merger_phases
    const specs = m.simulation_specs.SIMULATION_SETTING_SPECS
    const reachQ = Math.max(specs.companionSize.max, 1 / specs.companionSize.step)
    const reachSpin = Math.max(specs.blackHoleSpin.max, specs.companionOwnSpin.max)
    t.below('the main table\'s least q, against equal holes', MAIN_Q[0], 1 + 1e-12)
    // The cubic reads two points either side of a query's step: the main table reaches a step past NEAR_FROM
    t.above('the main table\'s points past NEAR_FROM', MAIN_Q.filter(q => q > NEAR_FROM).length, 0)
    t.below('the near table\'s least q, against NEAR_FROM', NEAR_Q[0], NEAR_FROM * (1 + 1e-12))
    t.above(`the near table's largest q, against the scene's ${reachQ}`, NEAR_Q[NEAR_Q.length - 1], reachQ * (1 - 1e-12))
    for (const [name, nodes] of [['main table\'s heavier', MAIN_CHI1], ['main table\'s lighter', MAIN_CHI2], ['near table\'s heavier', NEAR_CHI1], ['near table\'s lighter', NEAR_CHI2]]) {
      t.above(`the largest spin of the ${name}, against the scene's ${reachSpin}`, nodes[nodes.length - 1], reachSpin * (1 - 1e-12))
      t.below(`the least spin of the ${name}, against the scene's -${reachSpin}`, nodes[0], -reachSpin * (1 - 1e-12))
    }
    // A step of a grid with no check point in it, among the queries its table reads, is a step whose cubic nothing
    // holds; the main table's steps of q past NEAR_FROM are read by no query
    const unchecked = (nodes, values) => nodes.slice(1).filter((top, at) => !values.some(value => value > nodes[at] && value < top)).length
    const main = CHECKS.checks.filter(point => point.q < NEAR_FROM)
    const near = CHECKS.checks.filter(point => point.q >= NEAR_FROM)
    t.is('steps of the main table\'s q below NEAR_FROM with no check point between their ends', unchecked(MAIN_Q.filter(q => q <= NEAR_FROM), main.map(point => point.q)), 0)
    t.is('steps of the near table\'s q with no check point between their ends', unchecked(NEAR_Q, near.map(point => point.q)), 0)
    for (const [name, nodes, points] of [['main', MAIN_CHI1, main], ['near', NEAR_CHI1, near]]) t.is(`steps of the ${name} table's heavier spin with no check point in it`, unchecked(nodes, points.map(point => point.chi1)), 0)
    for (const [name, nodes, points] of [['main', MAIN_CHI2, main], ['near', NEAR_CHI2, near]]) t.is(`steps of the ${name} table's lighter spin with no check point in it`, unchecked(nodes, points.map(point => point.chi2)), 0)
  })

  law('The hole two leave rings as SEOBNRv5HM rings: its wave from the peak to 50 M after is the model\'s own at 40 points of the plane, about a spin along their orbit\'s axis mode by mode, (5,5) from its start 10 M before the peak, and about a spin against it as the stretch along any direction', t => {
    drawsFrom(877356698)
    // The model's whole modes, turned to the frame where (2,2) stands at pi and to the scene's sign and scale,
    // against the ringing built from the fits, the model's own phases at each point and the remnant's spin it
    // takes. They part by what the model's inspiral holds at t_match against its fits, which its
    // non-quasicircular corrections hold it to (least for (5,5) at large q), and by the spline it reads them with
    const fits = createMergerFits()
    const ring = createMergerRing()
    const modes = new Float64Array(SPHERE_MODES * 2)
    const model = new Float64Array(SPHERE_MODES * 2)
    const orbit = [u, cross(L, u), L]
    const worst = new Float64Array(MERGER_MODES)
    const late = []
    let worstStretch = 0
    let against = 0
    for (const point of CHECKS.checks.filter(check => check.ringdown)) {
      fitMerger(point.q, point.chi1, point.chi2, fits, phases)
      fits.phase.set(point.rel)
      buildMergerRing(ring, fits, fits.finalMass, point.finalSpin, ...L, ...L, ...u)
      const scale = -UNIT_OVAL / (fits.nu * fits.amplitude[0])
      const turned = (mode, re, im) => {
        const angle = MERGER_M[mode] * point.turn
        return [scale * (re * Math.cos(angle) - im * Math.sin(angle)), scale * (re * Math.sin(angle) + im * Math.cos(angle))]
      }
      if (point.finalSpin > 0) {
        for (let mode = 0; mode < MERGER_MODES; mode++) {
          const at = sphere(MERGER_L[mode], MERGER_M[mode])
          for (const [time, re, im] of point.ringdown[mode]) {
            if (time < (mode === 6 ? -10.5 : -0.5)) continue
            mergerModes(ring, time, false, modes)
            const [wantRe, wantIm] = turned(mode, re, im)
            worst[mode] = Math.max(worst[mode], Math.hypot(modes[at] - wantRe, modes[at + 1] - wantIm) / UNIT_OVAL)
            if (mode === 0 && time > 19.5 && time < 20.5) late.push(Math.hypot(modes[at], modes[at + 1]) / Math.hypot(wantRe, wantIm))
          }
        }
      } else {
        against++
      }
      // The stretch: the model's seven modes and their mirrors about L, h_{l,-m} = (-1)^l conj(h_lm)
      point.ringdown[0].forEach(([time], sample) => {
        if (time < -0.5) return
        mergerModes(ring, time, false, modes)
        model.fill(0)
        for (let mode = 0; mode < MERGER_MODES; mode++) {
          const l = MERGER_L[mode]
          const sign = l % 2 === 0 ? 1 : -1
          const [wantRe, wantIm] = turned(mode, point.ringdown[mode][sample][1], point.ringdown[mode][sample][2])
          const at = sphere(l, MERGER_M[mode])
          const mirror = sphere(l, -MERGER_M[mode])
          model[at] = wantRe
          model[at + 1] = wantIm
          model[mirror] = sign * wantRe
          model[mirror + 1] = -sign * wantIm
        }
        for (let trial = 0; trial < 20; trial++) {
          const n = randomUnit()
          const along = unit(cross(n, randomUnit()))
          worstStretch = Math.max(worstStretch, Math.abs(stretch(modes, frameOf(ring), n, along) - stretch(model, orbit, n, along)) / (2 * UNIT_OVAL))
        }
      })
    }
    for (let mode = 0; mode < MERGER_MODES; mode++) t.below(`(${MERGER_L[mode]},${MERGER_M[mode]}) about a spin along L: the most it parts from the model's, a share of (2,2) at the peak`, worst[mode], 0.006)
    t.near('(2,2) 20 M after the peak, against the model\'s: the least ratio', Math.min(...late), 1, 0.001)
    t.near('(2,2) 20 M after the peak, against the model\'s: the most ratio', Math.max(...late), 1, 0.001)
    t.below(`the most the stretch along any direction parts from the model's, from the peak on, a share of the unit oval's (2 |H22|), ${against} of the points spinning against L`, worstStretch, 0.003)
  })

  law('Where the remnant\'s spin leans from their orbit\'s axis, the strain about the spin is Wigner\'s rotation of the strain about the orbit at each mode\'s start: the stretch along any direction reads the same in either frame', t => {
    drawsFrom(1689737823)
    const fits = createMergerFits()
    const tilted = createMergerRing()
    const aligned = createMergerRing()
    const spinModes = new Float64Array(SPHERE_MODES * 2)
    const orbitModes = new Float64Array(SPHERE_MODES * 2)
    for (const [q, chi1, chi2, spin, angle] of [[3, 0.6, -0.4, 0.75, 0.7], [1.5, 0.9, 0.9, 0.9, 2.4], [8, -0.5, 0.3, 0.4, Math.PI / 2]]) {
      fitMerger(q, chi1, chi2, fits, phases)
      buildMergerRing(tilted, fits, fits.finalMass, spin, ...lean(angle), ...L, ...u)
      buildMergerRing(aligned, fits, fits.finalMass, spin, ...L, ...L, ...u)
      // l to 4 at the peak, where every mode but (5,5) starts; l = 5 at (5,5)'s start, 10 M before
      for (const [time, ls] of [[0, [2, 3, 4]], [-10, [5]]]) {
        mergerModes(tilted, time, false, spinModes)
        mergerModes(aligned, time, false, orbitModes)
        let off = 0
        let size = 0
        for (let trial = 0; trial < 200; trial++) {
          const n = randomUnit()
          const along = unit(cross(n, randomUnit()))
          const a = stretch(spinModes, frameOf(tilted), n, along, ls)
          const b = stretch(orbitModes, frameOf(aligned), n, along, ls)
          off = Math.max(off, Math.abs(a - b))
          size = Math.max(size, Math.abs(b))
        }
        t.below(`q ${q}, spins ${chi1} and ${chi2}, the spin ${spin} leaning ${angle.toFixed(2)} rad: l ${ls.join(', ')} at ${time} M, the most the stretch parts, a share of its largest (${size.toFixed(3)})`, off / size, 1e-12)
      }
    }
  })

  law('Two equal holes of equal spins along their orbit\'s axis ring in no mode of odd m: (2,1), (3,3), (4,3) and (5,5) stand at 0 from 12 M before the peak until the ringing has faded', t => {
    const fits = createMergerFits()
    const ring = createMergerRing()
    for (const spin of [0, 0.6, -0.9]) {
      fitMerger(1, spin, spin, fits, phases)
      buildMergerRing(ring, fits, fits.finalMass, 0.7, ...L, ...L, ...u)
      let odd = 0
      let even = 0
      for (let sample = 0; sample < MERGER_SAMPLES; sample++) {
        for (let l = 2; l <= 5; l++) {
          for (let mode = -l; mode <= l; mode++) {
            const at = sample * SPHERE_MODES * 2 + sphere(l, mode)
            const size = Math.hypot(ring.modes[at], ring.modes[at + 1])
            if (Math.abs(mode) % 2 === 1) odd = Math.max(odd, size)
            else even = Math.max(even, size)
          }
        }
      }
      t.below(`spins ${spin}: the largest mode of odd m about the spin, a share of the unit oval's`, odd / UNIT_OVAL, 1e-12)
      t.above(`spins ${spin}: the largest of even m`, even, 1)
    }
  })

  law('At the peak the hole two leave is drawn out along the line they met on and drawn in across it, and its modes, none of m = 0, leave it as tall as it was along its orbit\'s axis', t => {
    // Its (2,2) part alone is the unit oval, 1 of its radius along the line and -1 across; the higher modes,
    // a third of it at most, move each end apart from the other where the heavier and the lighter stood
    const fits = createMergerFits()
    const ring = createMergerRing()
    for (const [q, chi1, chi2] of [[1, 0, 0], [3, 0, 0], [10, 0.5, -0.3]]) {
      fitMerger(q, chi1, chi2, fits, phases)
      buildMergerRing(ring, fits, fits.finalMass, 0.6, ...L, ...L, ...u)
      t.above(`q ${q}: along the line, a share of its radius`, mergerShapeAlong(ring, 0, ...u), 2 / 3)
      t.below(`q ${q}: across it in the orbit's plane`, mergerShapeAlong(ring, 0, ...cross(L, u)), -2 / 3)
      t.near(`q ${q}: along the orbit's axis`, mergerShapeAlong(ring, 0, ...L), 0, 1e-12)
    }
  })

  law('What a frame keeps of the hole two leave, a plane\'s weights and its shape\'s modes at a moment, is what is worked out afresh: after another hole, another plane or moment, and the same hole built again', t => {
    drawsFrom(1884141634)
    const { mergerShape } = m.merger_ring
    const fits = createMergerFits()
    const buildInto = (ring, q, chi1, chi2, spin, leaning) => {
      fitMerger(q, chi1, chi2, fits, phases)
      buildMergerRing(ring, fits, fits.finalMass, spin, ...lean(leaning), ...L, ...u)
      return ring
    }
    // A hole made anew for each read, so nothing of it is kept from a read before
    const afresh = (...built) => buildInto(createMergerRing(), ...built)
    const first = [3, 0.6, -0.4, 0.75, 0.7]
    const second = [1, 0.2, 0.2, 0.69, 0.1]
    const ring = buildInto(createMergerRing(), ...first)
    const other = buildInto(createMergerRing(), ...second)
    const a = randomUnit()
    const b = unit(cross(cross(a, randomUnit()), a))
    const c = randomUnit()
    const d = unit(cross(cross(c, randomUnit()), c))
    const off = (x, y) => Math.max(...Array.from(x, (value, at) => Math.abs(value - y[at])))
    const shapeOf = (hole, time, p, q) => mergerShape(hole, time, ...p, ...q, 1, new Float64Array(11), 0)
    const rowsOf = (hole, p, q) => {
      const table = new Float32Array(MERGER_ROWS * MERGER_SAMPLES * 4)
      planeRows(hole, ...p, ...q, table, 0)
      return table
    }
    // Each read first leaves something kept, of the first hole at 5 M round the plane (a, b), then asks for what
    // differs from it in one thing, against the same worked out on a hole made anew
    const keep = () => {
      buildInto(ring, ...first)
      shapeOf(ring, 5, a, b)
      mergerShapeAlong(ring, 5, ...a)
      rowsOf(ring, a, b)
    }
    const reads = [
      ['the shape asked again', () => shapeOf(ring, 5, a, b), () => shapeOf(afresh(...first), 5, a, b)],
      ['another hole\'s, the same plane and moment', () => shapeOf(other, 5, a, b), () => shapeOf(afresh(...second), 5, a, b)],
      ['at 9 M', () => shapeOf(ring, 9, a, b), () => shapeOf(afresh(...first), 9, a, b)],
      ['round another plane', () => shapeOf(ring, 5, c, d), () => shapeOf(afresh(...first), 5, c, d)],
      ['along another direction', () => [mergerShapeAlong(ring, 5, ...c)], () => [mergerShapeAlong(afresh(...first), 5, ...c)]],
      ['the wave\'s table across the plane asked again', () => rowsOf(ring, a, b), () => rowsOf(afresh(...first), a, b)],
      ['another hole\'s across it', () => rowsOf(other, a, b), () => rowsOf(afresh(...second), a, b)],
      ['across another plane', () => rowsOf(ring, c, d), () => rowsOf(afresh(...first), c, d)],
      ['the same hole built again as the second, its shape', () => shapeOf(buildInto(ring, ...second), 5, a, b), () => shapeOf(afresh(...second), 5, a, b)],
      ['along a direction', () => [mergerShapeAlong(buildInto(ring, ...second), 5, ...a)], () => [mergerShapeAlong(afresh(...second), 5, ...a)]],
      ['and its table', () => rowsOf(buildInto(ring, ...second), a, b), () => rowsOf(afresh(...second), a, b)]
    ]
    for (const [what, kept, fresh] of reads) {
      keep()
      const got = Float64Array.from(kept())
      t.is(`${what}: the most it parts from the same worked out afresh`, off(got, fresh()), 0)
    }
  })

  law('The table the shaders read holds the merger\'s wave: the eleven harmonics of its samples joined by the cubic give the slide worked out at the time, along any direction of a plane, to 1e-4 of the unit oval\'s', t => {
    drawsFrom(2135603493)
    // Catmull-Rom's cubic holds a tone whose radians a sample stay below 0.5 to 0.1% of its amplitude
    // (merger_ring.ts, MERGER_SAMPLES)
    const fits = createMergerFits()
    const ring = createMergerRing()
    fitMerger(3, 0.6, -0.4, fits, phases)
    buildMergerRing(ring, fits, fits.finalMass, 0.75, ...lean(0.7), ...L, ...u)
    const a = randomUnit()
    const b = unit(cross(cross(a, randomUnit()), a))
    const table = new Float32Array(MERGER_ROWS * MERGER_SAMPLES * 4)
    planeRows(ring, ...a, ...b, table, 0)
    const harmonicsOf = sample => Array.from({ length: 11 }, (_, part) => table[(part >> 2) * MERGER_SAMPLES * 4 + sample * 4 + (part & 3)])
    const modes = new Float64Array(SPHERE_MODES * 2)
    let off = 0
    for (let trial = 0; trial < 400; trial++) {
      const x = 1 + random() * (MERGER_SAMPLES - 4)
      const s = Math.floor(x)
      const time = ring.start + x * ring.step
      const psi = random() * 2 * Math.PI
      const n = a.map((v, i) => Math.cos(psi) * v + Math.sin(psi) * b[i])
      const along = a.map((v, i) => -Math.sin(psi) * v + Math.cos(psi) * b[i])
      const samples = [...harmonicsOf(s - 1), ...harmonicsOf(s), ...harmonicsOf(s + 1), ...harmonicsOf(s + 2)]
      const got = mergerSum(samples, x - s, Math.cos(psi), Math.sin(psi))
      off = Math.max(off, Math.abs(got - stretch(mergerModes(ring, time, false, modes), frameOf(ring), n, along)))
    }
    t.below('the most the table\'s slide parts from the one worked out at the time, a share of the unit oval\'s (2 |H22|)', off / (2 * UNIT_OVAL), 1e-4)
    t.near('the table ends where the last tone has faded to a thousandth, at most 600 M after the peak', Math.min(mergerEnd(ring), 600), mergerEnd(ring), 0)
  })

  law('Every frame of a whole merger the card holds the wave\'s table, its samples timed in the pair\'s M from 12 M before the peak: the sheet\'s rows along its equator, whole, laid once a merger and again only when the equator moves. With the camera still, and as it sways by default at Orbit Speeds 0.05, 0.15, 1 and 4. The sky has no rows: a wave moves no picture across its path', t => {
    const { MERGER_SHEET_ROW } = m.merger_ring
    const defaults = m.particle_store.useParticleStore.getState()
    const FLOATS = MERGER_ROWS * MERGER_SAMPLES * 4
    const UNIT = mergedUnit(m)
    // The most a sample of the three rows from `row` parts from the law's over the samples first to last, a
    // share of the largest of its twelve texels: a sample never laid, or laid for directions the sheet has
    // left, parts by a share of its own size wherever on the table it stands
    function parted (card, want, row, first, last) {
      let most = 0
      for (let at = first; at <= last; at++) {
        let size = 0
        let off = 0
        for (let texel = 0; texel < 12; texel++) {
          const index = ((row + (texel >> 2)) * MERGER_SAMPLES + at) * 4 + (texel & 3)
          size = Math.max(size, Math.abs(want[index]))
          off = Math.max(off, Math.abs(card[index] - want[index]))
        }
        if (off > 0) most = Math.max(most, off / size)
      }
      return most
    }

    const { cameraYaw, cameraPitch, cameraFloat } = defaults
    const SWAYING = { ...ALONG, cameraYaw, cameraPitch, cameraFloat }
    for (const [name, way, settings] of [
      ['spins in the plane they circled, the camera straight on and still, Orbit Speed 1', 'across', ACROSS],
      ...[0.05, 0.15, 1, 4].map(speed => [`spins along their axis, as the camera sways, Orbit Speed ${speed}`, 'along', { ...SWAYING, companionSpeed: speed }])
    ]) {
      const still = settings.cameraFloat === 0
      const calls = []
      const { scene, input } = sceneOf(m, settings, { calls })
      const seen = scene.frame.composite
      // The table as the card holds it, what the renderer last sent, and the law's rows
      const card = new Float32Array(FLOATS)
      const want = new Float32Array(FLOATS)
      const sheet = new Float64Array(6).fill(NaN)
      let ring = null
      let limit = Infinity
      let shown = 0
      let laid = 0
      let sent = 0
      let ended = false
      for (let frame = 1; frame <= limit && !ended; frame++) {
        scene.advance(1 / 60, input)
        for (const [key, args] of calls) {
          if (key === 'texSubImage2D' && args[8] === seen.mergerTable) {
            card.set(seen.mergerTable)
            sent++
          }
        }
        calls.length = 0
        if (frame === 1) {
          t.is(`${name}: the sheet reads the table from the frame they met`, seen.mergerOn, 1)
          ring = leftRing(m, SPINS[way], scene.measure().pair.phase).ring
          if (still) {
            t.within('the second of its first sample, from the moment they met', seen.mergerStart, ring.start * UNIT, 1e-12)
            t.within('the seconds from one sample to the next', seen.mergerStep, ring.step * UNIT, 1e-12)
          }
          // Frames enough for the table's last sample to cross a 1080p frame's diagonal twice over
          limit = 120 * (seen.mergerStart + MERGER_SAMPLES * seen.mergerStep + Math.hypot(1920, 1080) / Math.max(seen.gravityWaveSpeed, 1))
        }
        if (!seen.mergerOn) {
          ended = shown > 0
          continue
        }
        // The sheet's rows, whole, worked out again whenever its equator moves
        const equator = scene.frame.grid.equator
        if (sheet.some((value, at) => value !== equator[at])) {
          for (let at = 0; at < 6; at++) sheet[at] = equator[at]
          planeRows(ring, sheet[0], sheet[1], sheet[2], sheet[3], sheet[4], sheet[5], want, MERGER_SHEET_ROW)
        }
        laid = Math.max(laid, parted(card, want, MERGER_SHEET_ROW, 0, MERGER_SAMPLES - 1))
        shown++
      }
      t.is(`${name}: the wave has run its course within ${Math.ceil(limit)} frames`, ended, true)
      t.below(`the most a sample of the sheet's rows parts from the whole table's, over ${shown} frames, a share of its largest texel`, laid, 1e-6)
      if (still) t.is('the table sent once, the camera still', sent, 1)
    }
  })

  law('A merger before the model\'s tables come (the page fetches them as a chunk of their own, merger_load.ts) rings with the phases of none, every mode but (2,2) at 0 at its t_match (fitMerger); from the frame they come it rings as a scene handed them from its start: every number of the composite\'s frame the same', t => {
    const { MERGER_SHEET_ROW } = m.merger_ring
    const FLOATS = MERGER_ROWS * MERGER_SAMPLES * 4
    // The most the sheet's rows of a scene's table part from those of `ring` at the scene's equator, a share of
    // their largest
    const sheetOff = (scene, ring) => {
      const want = new Float32Array(FLOATS)
      planeRows(ring, ...scene.frame.grid.equator.slice(0, 6), want, MERGER_SHEET_ROW)
      const card = scene.frame.composite.mergerTable
      let size = 0
      let off = 0
      for (let at = MERGER_SHEET_ROW * MERGER_SAMPLES * 4; at < (MERGER_SHEET_ROW + 3) * MERGER_SAMPLES * 4; at++) {
        size = Math.max(size, Math.abs(want[at]))
        off = Math.max(off, Math.abs(card[at] - want[at]))
      }
      return off / size
    }
    // The numbers of two frames that are not the same, through their objects and arrays
    const differing = (a, b) => {
      if (typeof a === 'number') return Object.is(a, b) ? 0 : 1
      if (ArrayBuffer.isView(a)) {
        let count = 0
        for (let at = 0; at < a.length; at++) if (!Object.is(a[at], b[at])) count++
        return count
      }
      if (a && typeof a === 'object') return Object.keys(a).reduce((count, key) => count + differing(a[key], b[key]), 0)
      return 0
    }
    const handed = sceneOf(m, ALONG)
    const late = sceneOf(m, ALONG, { phases: false })
    for (let frame = 0; frame < 30; frame++) {
      handed.scene.advance(1 / 60, handed.input)
      late.scene.advance(1 / 60, late.input)
    }
    const met = late.scene.measure().pair.phase
    t.below('before they come, the most the sheet\'s rows part from those of the ring with the phases of none, a share of their largest', sheetOff(late.scene, leftRing(m, SPINS.along, met, null).ring), 1e-6)
    t.above('and from the model\'s, the phases of none leaving out its (3,2) and (4,4)', sheetOff(late.scene, leftRing(m, SPINS.along, met).ring), 1e-3)
    late.scene.setMergerPhases(m.merger_attach)
    handed.scene.advance(1 / 60, handed.input)
    late.scene.advance(1 / 60, late.input)
    // The table's version counts its layings, which tell the renderer to send it: the late scene's has one more
    const { mergerVersion, ...seen } = late.scene.frame.composite
    const { mergerVersion: handedVersion, ...handedSeen } = handed.scene.frame.composite
    t.is('the frame they come, the table laid again', mergerVersion, handedVersion + 1)
    t.is('and the numbers of the composite\'s frame that part from those of the scene handed them from its start', differing(handedSeen, seen), 0)
  })
}
