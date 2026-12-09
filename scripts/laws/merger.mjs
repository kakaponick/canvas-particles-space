// A merger's ringing: SEOBNRv5HM's numbers at the peak (src/lib/merger_fits.ts, its phases from the table of the
// model's own run, merger_phases.ts) and the ringing built from them about the remnant's spin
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
  const { MERGER_MODES, MERGER_L, MERGER_M, createMergerFits, fitMerger } = m.merger_fits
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

  law('A merger\'s numbers at its peak are SEOBNRv5HM\'s fits as pyseobnr 0.3.7 evaluates them: each of its seven modes\' amplitude, rate and frequency at t_match, its ringing\'s four free coefficients, and the remnant\'s mass, at ten points from equal holes to q = 99 and spins of 0.95', t => {
    // Transcribed by the Python syntax tree, each expression grouped as Python groups it: they part by the last
    // bits of a double alone
    const fits = createMergerFits()
    const worst = {}
    for (const point of FITS.points) {
      fitMerger(point.q, point.chi1, point.chi2, fits)
      for (const key of ['amplitude', 'slope', 'frequency', 'c1f', 'c2f', 'd1f', 'd2f']) {
        for (let mode = 0; mode < MERGER_MODES; mode++) {
          const want = point[key][mode]
          const off = Math.abs(fits[key][mode] - want) / Math.max(Math.abs(want), 1e-3)
          worst[key] = Math.max(worst[key] ?? 0, off)
        }
      }
      worst.finalMass = Math.max(worst.finalMass ?? 0, Math.abs(fits.finalMass - point.finalMass))
    }
    for (const [key, off] of Object.entries(worst)) t.below(`${key}: the most any part of it misses pyseobnr's, a share of it (of 0.001 where it is less)`, off, 1e-13)
  })

  law('Each mode of a merger starts its ringing at the phase SEOBNRv5HM\'s inspiral gives it against (2,2)\'s, read between the points of the model\'s table by the cubic: at 300 points between them it leaves at most 0.022 of (2,2)\'s strain at the peak', t => {
    // merger_fits.ts, attachPhases: 0.08 rad at most where a mode holds a tenth of its largest, 0.45 for (5,5),
    // whose phase 10 M before the peak against (2,2)'s at it turns fastest over the plane; the strain a phase
    // leaves is 2 |h_lm| sin(miss / 2) against |h22|
    const fits = createMergerFits()
    const strain = new Float64Array(MERGER_MODES)
    const miss = new Float64Array(MERGER_MODES)
    const largest = new Float64Array(MERGER_MODES)
    for (const point of CHECKS.checks) for (let mode = 1; mode < MERGER_MODES; mode++) largest[mode] = Math.max(largest[mode], point.amp[mode] / point.amp[0])
    let pinned = 0
    for (const point of CHECKS.checks) {
      fitMerger(point.q, point.chi1, point.chi2, fits)
      pinned = Math.max(pinned, Math.abs(wrap(fits.phase[0] - Math.PI)))
      for (let mode = 1; mode < MERGER_MODES; mode++) {
        const off = Math.abs(wrap(fits.phase[mode] - point.rel[mode]))
        const share = point.amp[mode] / point.amp[0]
        strain[mode] = Math.max(strain[mode], 2 * share * Math.sin(off / 2))
        if (share >= 0.1 * largest[mode]) miss[mode] = Math.max(miss[mode], off)
      }
    }
    t.near('(2,2) at the peak, its phase', pinned, 0, 1e-12)
    for (let mode = 1; mode < MERGER_MODES; mode++) {
      const name = `(${MERGER_L[mode]},${MERGER_M[mode]})`
      t.below(`${name}: the most it misses the model's phase by where it holds a tenth of its largest, in rad`, miss[mode], mode === 6 ? 0.45 : 0.08)
      t.below(`${name}: the most strain its phase leaves, a share of (2,2)'s at the peak`, strain[mode], 0.022)
    }
  })

  waiting('E12', 'The phases each mode starts at are the model\'s own over the whole range the scene reaches: the table of its runs reaches q = 1100 and spins of -0.998 and 0.998 along the orbit\'s axis, and every step of its grid holds some of its check points', t => {
    // The scene's reach: q is the heavier's mass over the lighter's, a second hole's Size where it is the
    // heavier and 1 / Size where the main one is, Size at its least step above 0 at most; each hole's spin
    // reaches Thorne's 0.998, along the orbit's axis either way. Past the table's ends attachPhases holds its
    // last point, where at spins near 1 the phases still turn by up to 1.7 rad from q 50 to 99
    const { PHASE_Q, PHASE_SPIN } = m.merger_phases
    const specs = m.simulation_specs.SIMULATION_SETTING_SPECS
    const reachQ = Math.max(specs.companionSize.max, 1 / specs.companionSize.step)
    const reachSpin = Math.max(specs.blackHoleSpin.max, specs.companionOwnSpin.max)
    t.above(`the table's largest q, against the scene's ${reachQ}`, PHASE_Q[PHASE_Q.length - 1], reachQ * (1 - 1e-12))
    t.above(`its largest spin, against the scene's ${reachSpin}`, PHASE_SPIN[PHASE_SPIN.length - 1], reachSpin * (1 - 1e-12))
    t.below(`its least spin, against the scene's -${reachSpin}`, PHASE_SPIN[0], -reachSpin * (1 - 1e-12))
    // A step of the grid with no check point in it is a step whose cubic nothing holds
    const unchecked = (nodes, values) => nodes.slice(1).filter((top, at) => !values.some(value => value > nodes[at] && value < top)).length
    t.is('steps of its q with no check point between their ends', unchecked(PHASE_Q, CHECKS.checks.map(point => point.q)), 0)
    t.is('steps of its spins with no check point between their ends', unchecked(PHASE_SPIN, CHECKS.checks.flatMap(point => [point.chi1, point.chi2])), 0)
  })

  law('The hole two leave rings as SEOBNRv5HM rings: its wave from the peak to 50 M after is the model\'s own at 40 points of the plane, about a spin along their orbit\'s axis mode by mode, (5,5) from its start 10 M before the peak, and about a spin against it as the stretch along any direction', t => {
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
      fitMerger(point.q, point.chi1, point.chi2, fits)
      fits.phase.set(point.rel)
      buildMergerRing(ring, fits, point.finalSpin, ...L, ...L, ...u)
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
    const fits = createMergerFits()
    const tilted = createMergerRing()
    const aligned = createMergerRing()
    const spinModes = new Float64Array(SPHERE_MODES * 2)
    const orbitModes = new Float64Array(SPHERE_MODES * 2)
    for (const [q, chi1, chi2, spin, angle] of [[3, 0.6, -0.4, 0.75, 0.7], [1.5, 0.9, 0.9, 0.9, 2.4], [8, -0.5, 0.3, 0.4, Math.PI / 2]]) {
      fitMerger(q, chi1, chi2, fits)
      buildMergerRing(tilted, fits, spin, ...lean(angle), ...L, ...u)
      buildMergerRing(aligned, fits, spin, ...L, ...L, ...u)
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
      fitMerger(1, spin, spin, fits)
      buildMergerRing(ring, fits, 0.7, ...L, ...L, ...u)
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
      fitMerger(q, chi1, chi2, fits)
      buildMergerRing(ring, fits, 0.6, ...L, ...L, ...u)
      t.above(`q ${q}: along the line, a share of its radius`, mergerShapeAlong(ring, 0, ...u), 2 / 3)
      t.below(`q ${q}: across it in the orbit's plane`, mergerShapeAlong(ring, 0, ...cross(L, u)), -2 / 3)
      t.near(`q ${q}: along the orbit's axis`, mergerShapeAlong(ring, 0, ...L), 0, 1e-12)
    }
  })

  law('What a frame keeps of the hole two leave, a plane\'s weights and its shape\'s modes at a moment, is what is worked out afresh: after another hole, another plane or moment, and the same hole built again', t => {
    const { mergerShape } = m.merger_ring
    const fits = createMergerFits()
    const buildInto = (ring, q, chi1, chi2, spin, leaning) => {
      fitMerger(q, chi1, chi2, fits)
      buildMergerRing(ring, fits, spin, ...lean(leaning), ...L, ...u)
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
    // Catmull-Rom's cubic holds a tone whose radians a sample stay below 0.5 to 0.1% of its amplitude
    // (merger_ring.ts, MERGER_SAMPLES)
    const fits = createMergerFits()
    const ring = createMergerRing()
    fitMerger(3, 0.6, -0.4, fits)
    buildMergerRing(ring, fits, 0.75, ...lean(0.7), ...L, ...u)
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

  law('Every frame of a whole merger the card holds the wave\'s table wherever the frame can show it, its samples timed in the pair\'s M from 12 M before the peak: the sky\'s rows, read along the picture\'s right and down turned back an eighth of a turn about the plane they circled, over every sample the frame\'s sky can read, and the sheet\'s along its equator, whole. With the camera still, and as it sways in 3D by default at Orbit Speeds 0.05, 0.15, 1 and 4, where the sky\'s rows are laid again every frame over the samples the frame can read alone', t => {
    const { MERGER_SKY_ROW, MERGER_SHEET_ROW } = m.merger_ring
    const defaults = m.particle_store.useParticleStore.getState()
    // The stand-in's view, its device pixels its CSS pixels
    const WIDTH = 1920
    const HEIGHT = 1080
    const FLOATS = MERGER_ROWS * MERGER_SAMPLES * 4
    const UNIT = mergedUnit(m)
    // The picture's right and down turned by -45 degrees about the facing of the plane they circled, the
    // scene's z at Orbit Tilt 0: the shape so turned an eighth of a turn from its first direction to its second
    const back = ([x, y, z]) => [x * Math.SQRT1_2 + y * Math.SQRT1_2, y * Math.SQRT1_2 - x * Math.SQRT1_2, z]
    // The most a sample of the three rows from `row` parts from the law's over the samples first to last, a
    // share of the largest of its twelve texels: a sample never laid, or laid for directions the camera has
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

    // A sample's rows are worked out on their own: over part of the table planeRows lays what it lays there
    // over the whole, so the law works out the whole table's rows over the samples a frame can read alone
    const { ring: sampled } = leftRing(m, SPINS.across, 0.3)
    const whole = new Float32Array(FLOATS)
    const part = new Float32Array(FLOATS)
    planeRows(sampled, 1, 0, 0, 0, 1, 0, whole, MERGER_SKY_ROW)
    planeRows(sampled, 1, 0, 0, 0, 1, 0, part, MERGER_SKY_ROW, 200, 260)
    t.is('samples 200 to 260 laid alone against the whole table\'s, the most they part', parted(part, whole, MERGER_SKY_ROW, 200, 260), 0)
    t.is('the samples before and after them, laid nothing', parted(part, whole.fill(0), MERGER_SKY_ROW, 0, 199) + parted(part, whole, MERGER_SKY_ROW, 261, MERGER_SAMPLES - 1), 0)

    const SWAYING = { ...ALONG, threeD: true, cameraFloat: defaults.cameraFloat }
    for (const [name, way, settings] of [
      ['spins in the plane they circled, 3D off, the camera still, Orbit Speed 1', 'across', ACROSS],
      ...[0.05, 0.15, 1, 4].map(speed => [`spins along their axis, in 3D as the camera sways, Orbit Speed ${speed}`, 'along', { ...SWAYING, companionSpeed: speed }])
    ]) {
      const calls = []
      const { scene, input } = sceneOf(m, settings, { calls })
      const seen = scene.frame.composite
      // The table as the card holds it, what the renderer last sent of the composite's, and the law's rows
      const card = new Float32Array(FLOATS)
      const want = new Float32Array(FLOATS)
      const sheet = new Float64Array(6).fill(NaN)
      let ring = null
      let limit = Infinity
      let shown = 0
      let from = MERGER_SAMPLES
      let to = -1
      let sky = 0
      let laid = 0
      let lensed = 0
      let ended = false
      for (let frame = 1; frame <= limit && !ended; frame++) {
        scene.advance(1, 1 / 60, input)
        for (const [key, args] of calls) if (key === 'texSubImage2D' && args[8] === seen.mergerTable) card.set(seen.mergerTable)
        calls.length = 0
        if (frame === 1) {
          t.is(`${name}: the pass reads the table from the frame they met`, seen.mergerOn, 1)
          ring = leftRing(m, SPINS[way], seen.pairPhase).ring
          if (!settings.threeD) {
            t.within('the second of its first sample, from the moment they met', seen.mergerStart, ring.start * UNIT, 1e-12)
            t.within('the seconds from one sample to the next', seen.mergerStep, ring.step * UNIT, 1e-12)
          }
          // Frames enough for the table's last sample to cross the frame twice over
          limit = 120 * (seen.mergerStart + MERGER_SAMPLES * seen.mergerStep + Math.hypot(WIDTH, HEIGHT) / Math.max(seen.gravityWaveSpeed * seen.waveScale, 1))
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
        // The samples the frame's sky can read. A pixel shows the wave as it left the hole's place its distance
        // over the wave's speed before u_gravityWaveTime, the speed the renderer sends in pixels a second, and
        // no pixel lies farther than the far corner (no lens reading it from farther: held below) or nearer
        // than the hole's place; the cubic joins the sample before and the two after, from the table's second
        // sample to its last but one (MERGER_GLSL)
        lensed = Math.max(lensed, seen.waveLensMain + seen.waveLensCompanion)
        const speed = Math.max(seen.gravityWaveSpeed * seen.waveScale, 1)
        const far = Math.hypot(Math.max(seen.gravityWaveX, WIDTH - seen.gravityWaveX), Math.max(seen.gravityWaveY, HEIGHT - seen.gravityWaveY))
        const sampleAt = time => (time - seen.mergerStart) / seen.mergerStep
        const earliest = Math.max(sampleAt(seen.gravityWaveTime - far / speed), 1)
        const latest = Math.min(sampleAt(seen.gravityWaveTime), MERGER_SAMPLES - 2)
        if (earliest > latest) continue
        const first = Math.floor(earliest) - 1
        const last = Math.min(Math.floor(latest) + 2, MERGER_SAMPLES - 1)
        const turn = seen.turn
        planeRows(ring, ...back([turn[0], turn[1], turn[2]]), ...back([turn[3], turn[4], turn[5]]), want, MERGER_SKY_ROW, first, last)
        sky = Math.max(sky, parted(card, want, MERGER_SKY_ROW, first, last))
        shown++
        from = Math.min(from, first)
        to = Math.max(to, last)
      }
      t.is(`${name}: the wave has run its course within ${Math.ceil(limit)} frames`, ended, true)
      // The far corner reads back as far as the light crossing to it takes, from the frame they met
      t.is(`the samples its ${shown} frames read, from ${from}, reach the table's last`, to, MERGER_SAMPLES - 1)
      t.is('no lens reads the wave from farther than the far corner, the most of its share', lensed, 0)
      t.below('the most a sample of the sky\'s rows the card holds parts from the whole table\'s over the samples the frame can read, a share of its largest texel', sky, 1e-6)
      t.below('the most a sample of the sheet\'s rows parts from the whole table\'s, every frame, a share of its largest texel', laid, 1e-6)
    }
  })
}
