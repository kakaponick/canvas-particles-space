// Matter round a spinning hole (src/lib/kerr_orbit.ts, and the orbiting stars of src/lib/orbiters.ts that move by it):
// Kerr's law against what its metric gives by other roads.
//
// Units are the modules' own, r_s and c: G M = 1/2, a = spin / 2, time in r_s / c; a law in units of M (G M = 1) says
// so. The step's GLSL twin of each function is held to these by the mirrors (scripts/mirrors/rows.mjs).
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf } from './stand_in.mjs'

const GM = 0.5

export default function kerrMatter ({ law }, m) {
  const { horizonRadius, leastCapture, noReturn, LEAST_CLIMB, SHADOW_RADII } = m.units
  const { lastOrbit, spaceTurn, orbitRate, circleSpeed, kerrHeld, kerrClock } = m.kerr_orbit
  const { stepOrbiters, createOrbiters, createOrbitTuning, createStarBodies } = m.orbiters
  const { createRandom } = m.random
  const { createPaletteSampler } = m.particle_simulation

  // ---- Kerr's metric alone, units of M: the laws' reference ----
  // Carter's R(r) and dR/dr for energy E, angular momentum L about the axis, Carter's Q
  const carter = (r, a, E, L, Q) => {
    const delta = r * r - 2 * r + a * a
    const P = E * (r * r + a * a) - a * L
    const W = r * r + (L - a * E) ** 2 + Q
    return [P * P - delta * W, 4 * r * E * P - (2 * r - 2) * W - 2 * r * delta]
  }
  const least = (f, low, high) => {
    const g = (Math.sqrt(5) - 1) / 2
    let x1 = high - g * (high - low)
    let x2 = low + g * (high - low)
    let f1 = f(x1)
    let f2 = f(x2)
    for (let k = 0; k < 120; k++) {
      if (f1 < f2) { high = x2; x2 = x1; f2 = f1; x1 = high - g * (high - low); f1 = f(x1) } else { low = x1; x1 = x2; f1 = f2; x2 = low + g * (high - low); f2 = f(x2) }
    }
    return 0.5 * (low + high)
  }
  // The energy of the spherical orbit at r whose angular momentum leans `cos` from the axis: R = R' = 0 in E and J =
  // sqrt(L^2 + Q) by Newton's method from the prograde equatorial orbit, carried in the tilt; Infinity where none is
  // bound
  const sphereEnergy = (r, a, cos) => {
    const root = Math.sqrt(r)
    const free = r * root - 3 * root + 2 * a
    if (!(free > 0)) return Infinity
    let E = (r * root - 2 * root + a) / (Math.pow(r, 0.75) * Math.sqrt(free))
    let J = (r * r - 2 * a * root + a * a) / (Math.pow(r, 0.75) * Math.sqrt(free))
    const goal = Math.acos(cos)
    const steps = Math.max(Math.ceil(goal / 0.02), 1)
    for (let step = 1; step <= steps; step++) {
      const c = Math.cos(goal * step / steps)
      const R = (e, j) => carter(r, a, e, j * c, j * j * (1 - c * c))
      for (let round = 0; round < 50; round++) {
        const [f0, f1] = R(E, J)
        const [e0, e1] = R(E + 1e-8, J).map((v, i) => (v - [f0, f1][i]) / 1e-8)
        const [j0, j1] = R(E, J + 1e-8).map((v, i) => (v - [f0, f1][i]) / 1e-8)
        const det = e0 * j1 - j0 * e1
        const dE = (f0 * j1 - j0 * f1) / det
        const dJ = (e0 * f1 - f0 * e1) / det
        E -= dE
        J -= dJ
        if (!(E > 0 && J > 0)) return Infinity
        if (Math.abs(dE) < 1e-15 && Math.abs(dJ) < 1e-14) break
      }
    }
    return E < 1 ? E : Infinity
  }
  // A circular equatorial orbit's energy (Bardeen, Press and Teukolsky), prograde (sign 1) or retrograde
  const circleEnergy = (r, a, sign) => {
    const root = Math.sqrt(r)
    const free = r * root - 3 * root + sign * 2 * a
    return free > 0 ? (r * root - 2 * root + sign * a) / (Math.pow(r, 0.75) * Math.sqrt(free)) : Infinity
  }

  law('The horizon of a spinning hole is M (1 + sqrt(1 - a^2)), where Delta is 0, and a hole takes what reaches Event Horizon of it', t => {
    for (const spin of [0, 0.5, 0.9, 0.998]) {
      const r = horizonRadius(spin)
      const a = 0.5 * spin
      t.near(`Delta at the horizon of spin ${spin}, r_s^2`, r * r - r + a * a, 0, 1e-15)
      t.near(`its radius against the larger root, r_s`, r, 0.5 + Math.sqrt(0.25 - a * a), 1e-15)
      t.near(`taken at Event Horizon 1, the nearest a horizon takes, r_s`, noReturn(1, spin), leastCapture(spin), 1e-15)
      t.above(`that sphere against the horizon, r_s`, leastCapture(spin), r)
      t.near(`taken at Event Horizon 0.05, the same, r_s`, noReturn(0.05, spin), leastCapture(spin), 1e-15)
      t.near(`taken at Event Horizon 2, r_s`, noReturn(2, spin), 2 * r, 1e-15)
    }
    t.near('at 0.998 the horizon is under two thirds of a Schwarzschild radius, r_s', horizonRadius(0.998), 0.5316, 1e-4)
    t.is('a surface farther out than the horizon takes there, r_s', noReturn(1, 0.9, 3), 3)
    t.is('no horizon and no surface take nothing', noReturn(0, 0.9), 0)
  })

  // By a far camera's clock a body never crosses a horizon, it dims as its light climbs out of the well: it is lost
  // where a body lit white is under half a level of the screen's 255, at the screen's gamma. The climb is the step's
  // own text (climbed, kerrLapse and climbedBy), at the default knobs, nature's
  law('A horizon takes a body where its climb out of the well has left its light under half a level of the screen: at spins 0, 0.9 and 0.998 the surface of no return at the real Event Horizon is the sphere on which the climb leaves LEAST_CLIMB on the spin\'s axis, in closed form, where by the step\'s own text a body lit white shows at under half a level at every latitude, and at a tenth more climb at over half', t => {
    const frame = frameOf(m, {})
    const { SCREEN_GAMMA } = m.shift_light
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    t.is('Event Horizon at the defaults, the real one', m.particle_store.useParticleStore.getState().horizonScale, 1)
    t.is('Redshift the step is handed, nature\'s', frame.step.gravityRedshift, 1)
    t.is('Beaming the step is handed, nature\'s', frame.step.particleBeam, 4)
    t.is('the screen\'s gamma', SCREEN_GAMMA, 2.2)
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    numbers[STEP_SLOTS.gravityRedshift] = frame.step.gravityRedshift
    numbers[STEP_SLOTS.particleBeam] = frame.step.particleBeam
    const step = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const still = readGlsl(cutFunction(step, 'climbed').text)
    const spun = readGlsl(`${cutFunction(step, 'kerrLapse').text}\n${cutFunction(step, 'climbedBy').text}`)
    const levels = kept => 255 * kept ** (1 / SCREEN_GAMMA)
    const keptStill = r => still({ dist: r, shadow: SHADOW_RADII, lift: 0 }, 'float shifted = 0.0; float kept = climbed(dist, shadow, lift, shifted);', ['kept'], { u_step: numbers })[0]
    const keptSpun = (r, cosTheta, spin) => spun({ r, cosTheta, spin }, 'float shifted = 0.0; float kept = climbedBy(kerrLapse(r, cosTheta, spin), shifted);', ['kept'], { u_step: numbers })[0]
    for (const spin of [0, 0.9, 0.998]) {
      const handed = frameOf(m, { blackHoleSpin: spin }).step
      const taken = handed.captureRadius / handed.holeRadius * SHADOW_RADII
      t.near(`spin ${spin}: the sphere the step is handed against noReturn at Event Horizon 1, r_s`, taken, noReturn(1, spin), 1e-12)
      // Delta / (r^2 + a^2) = LEAST_CLIMB on the axis: (1 - c) r^2 - r + (1 - c) a^2 = 0, its larger root
      const a = 0.5 * spin
      const closed = (1 + Math.sqrt(1 - 4 * (1 - LEAST_CLIMB) ** 2 * a * a)) / (2 * (1 - LEAST_CLIMB))
      t.near(`spin ${spin}: the sphere against the closed form, r_s`, taken, closed, 1e-12)
      t.within(`spin ${spin}: the climb there on the axis, Delta / (r^2 + a^2), over LEAST_CLIMB`, (taken * taken - taken + a * a) / (taken * taken + a * a) / LEAST_CLIMB, 1, 1e-10)
      const keptAt = spin > 0 ? cosTheta => keptSpun(taken, cosTheta, spin) : () => keptStill(taken)
      t.within(`spin ${spin}: the light the step leaves a body there on the axis, over LEAST_CLIMB squared`, keptAt(1) / LEAST_CLIMB ** 2, 1, 1e-9)
      for (const cosTheta of [1, 0.7, 0.3, 0]) {
        t.below(`spin ${spin}: levels a body lit white shows at there, the cosine of its angle from the axis ${cosTheta}`, levels(keptAt(cosTheta)), 0.5)
        if (spin > 0 && cosTheta < 1) t.below(`spin ${spin}: its light at ${cosTheta} over its light on the axis, where the climb leaves most`, keptAt(cosTheta) / keptAt(1), 1)
      }
    }
    // The frame's precision sets LEAST_CLIMB: a tenth more climb and a body lit white is a level of the screen
    const numbersAt = climb => readGlsl(cutFunction(step, 'climbedBy').text)({ climb }, 'float shifted = 0.0; float kept = climbedBy(climb, shifted);', ['kept'], { u_step: numbers })[0]
    t.below('levels a body lit white shows at where the climb leaves LEAST_CLIMB', levels(numbersAt(LEAST_CLIMB)), 0.5)
    t.above('levels at a tenth more climb', levels(numbersAt(1.1 * LEAST_CLIMB)), 0.5)
    // At 1.05 r_s a body lit white round a still hole shows at 16 levels: a horizon taking it there drops it from those
    t.within('levels at 1.05 of a horizon that does not spin, where a body went out before', levels(keptStill(1.05)), 16.015, 1e-3)
  })

  // A lone spinning hole in a growing space has Kerr and de Sitter's well (Carter 1968): on the axis Delta_r / (r^2 +
  // a^2), Delta_r = (r^2 + a^2)(1 - (H r / c)^2) - r_s r, over its greatest, at the turnaround radius there, as a still
  // hole's Kottler well is counted (laws/birth.mjs, "In a growing space a still hole takes a body")
  law('In a growing space a spinning hole takes a body where its climb out of Kerr and de Sitter\'s well has left its light under half a level of the screen: round Spin 0.9 at Expansion 10 the sphere the step is handed stands where Delta_r / (r^2 + a^2) on the axis, over its greatest, leaves LEAST_CLIMB, farther out than Kerr\'s, and by the step\'s own text a body lit white shows there at under half a level at every latitude and at a tenth more climb on the axis at over half; at Expansion 0 the sphere is Kerr\'s', t => {
    const { SCREEN_GAMMA } = m.shift_light
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const spin = 0.9
    const a2 = 0.25 * spin * spin
    const step = frameOf(m, { blackHoleSpin: spin, expansion: 10 }).step
    const push = step.spinGrowth
    t.above('Expansion 10: the growth\'s push the step is handed, (H r_s / c)^2', push, 0)
    const axis = r => 1 - push * r * r - r / (r * r + a2)
    // The turnaround radius, where `axis` is greatest: golden sections from the horizon to the still hole's turnaround
    // radius, where it already falls
    const g = (Math.sqrt(5) - 1) / 2
    let low = horizonRadius(spin)
    let high = Math.cbrt(0.5 / push)
    for (let i = 0; i < 200; i++) {
      const left = high - g * (high - low)
      const right = low + g * (high - low)
      if (axis(left) < axis(right)) low = left
      else high = right
    }
    const reach = 0.5 * (low + high)
    const top = axis(reach)
    t.near('the turnaround radius on the axis the step is handed, r_s', step.spinReach, reach, 1e-6)
    t.within('the top the step is handed, Delta_r / (r^2 + a^2) there', step.spinTop / top, 1, 1e-9)
    const taken = step.captureRadius / step.holeRadius * SHADOW_RADII
    t.within('the climb on the axis where the step takes, over its top, over LEAST_CLIMB', axis(taken) / top / LEAST_CLIMB, 1, 1e-9)
    t.above('where the step takes, over the sphere Kerr\'s horizon takes at, less 1', taken / leastCapture(spin) - 1, 0.001)
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    numbers[STEP_SLOTS.gravityRedshift] = step.gravityRedshift
    numbers[STEP_SLOTS.particleBeam] = step.particleBeam
    numbers[STEP_SLOTS.spinGrowth] = step.spinGrowth
    numbers[STEP_SLOTS.spinReach] = step.spinReach
    numbers[STEP_SLOTS.spinTop] = step.spinTop
    const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const spun = readGlsl(`${cutFunction(text, 'kerrLapse').text}\n${cutFunction(text, 'climbedBy').text}`)
    const kept = (r, cosTheta) => spun({ r, cosTheta, spin }, 'float shifted = 0.0; float kept = climbedBy(kerrLapse(r, cosTheta, spin), shifted);', ['kept'], { u_step: numbers })[0]
    const levels = light => 255 * light ** (1 / SCREEN_GAMMA)
    for (const cosTheta of [1, 0.7, 0.3, 0]) {
      t.below(`levels a body lit white shows at where the step takes, the cosine of its angle from the axis ${cosTheta}`, levels(kept(taken, cosTheta)), 0.5)
    }
    const slope = (axis(taken * 1.000001) - axis(taken)) / (taken * 1e-6) / top
    t.above('levels at a tenth more climb on the axis', levels(kept(taken + 0.1 * LEAST_CLIMB / slope, 1)), 0.5)
    t.is('the light at Kerr\'s own sphere, inside the grown horizon', kept(leastCapture(spin), 1), 0)
    const still = frameOf(m, { blackHoleSpin: spin }).step
    t.near('Expansion 0: the sphere the step is handed against Kerr\'s, r_s', still.captureRadius / still.holeRadius * SHADOW_RADII, noReturn(1, spin), 1e-12)
    t.is('Expansion 0: the growth\'s push', still.spinGrowth, 0)
  })

  // On the axis inside its turnaround radius, a lone spinning hole in a growing space: a body keeps its speed in the
  // hole's static frame, Kerr and de Sitter's (GROWN of kerr_orbit.ts, its twin function for function in
  // step_kerr_grown.ts). Let go at rest it falls by Carter's R = Xi^2 (r^2 + a^2)^2 E^2 - Delta_r (r^2 + a^2), K = a^2
  // there; the far camera, a clock at rest at the turnaround radius on the axis, counts dT / dr = root(top) Xi E (r^2 +
  // a^2)^2 / (Delta_r root(R)), Xi E = root(Delta_r (r^2 + a^2)) / (r^2 + a^2) at the start, summed here in r = start -
  // u^2, which removes the root's zero at the start. The step's way: a leapfrog in s (ds = r^2 dlambda) by kerrPull's
  // shares with the growth's terms and the push H^2 r, each piece's far time ds (dtau / ds) / (dtau / dT) by grownClock
  law('In a growing space a spinning hole\'s static frame is Kerr and de Sitter\'s: round Spin 0.9 at Expansion 10 a body let go at rest on the axis inside the turnaround radius falls by the step\'s pieces in the far camera\'s time of Kerr and de Sitter\'s geodesic, to a thousandth, down to the sphere the step takes at; and at rest there its clock is the root of the well', t => {
    const { kerrPull, grownHeld, grownClock, GROWN } = m.kerr_orbit
    const spin = 0.9
    const a = 0.5 * spin
    const a2 = a * a
    const step = frameOf(m, { blackHoleSpin: spin, expansion: 10 }).step
    const grown = new Float64Array(GROWN)
    grown[0] = step.spinGrowth
    grown[1] = step.spinReach
    grown[2] = step.spinTop
    grown[3] = step.spinCapture
    t.above('Expansion 10: the push the step is handed', grown[0], 0)
    const push = grown[0]
    const deltaR = r => (r * r + a2) * (1 - push * r * r) - r
    const start = 0.8 * grown[1]
    const end = 1.02 * grown[3]
    t.above('the fall starts past where it ends, r_s', start, end)
    // Kerr and de Sitter's far time from rest at `start` to `end`
    const energy = Math.sqrt(deltaR(start) * (start * start + a2)) / (start * start + a2)
    const span = Math.sqrt(start - end)
    const n = 200000
    let geodesic = 0
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n * span
      const r = start - u * u
      const sum = r * r + a2
      const R = sum * (energy * energy * sum - deltaR(r))
      geodesic += 2 * u * (span / n) * Math.sqrt(grown[2]) * energy * sum * sum / (deltaR(r) * Math.sqrt(Math.max(R, 1e-300)))
    }
    // The step's pieces: body at (0, 0, r), spin axis (0, 0, 1)
    const held = new Float64Array(4)
    const shares = new Float64Array(3)
    const clock = new Float64Array(2)
    const pullAt = (r, w) => {
      grownHeld(0, 0, r, 0, 0, w, 0, 0, 1, spin, grown, held)
      kerrPull(0, 0, r, 0, 0, 1, spin, held, shares, grown)
      return -(GM / (r * r)) * (1 + shares[0] + shares[1] + shares[2]) + push * r
    }
    let r = start
    let w = 0
    let far = 0
    const ds = 2e-4
    let pull = pullAt(r, w)
    for (let k = 0; k < 10000000 && r > end; k++) {
      grownHeld(0, 0, r, 0, 0, w, 0, 0, 1, spin, grown, held)
      grownClock(0, 0, r, 0, 0, 1, spin, held, grown, clock)
      const before = clock[1] / clock[0]
      w += 0.5 * ds * pull
      r += ds * w
      pull = pullAt(r, w)
      w += 0.5 * ds * pull
      grownHeld(0, 0, r, 0, 0, w, 0, 0, 1, spin, grown, held)
      grownClock(0, 0, r, 0, 0, 1, spin, held, grown, clock)
      far += 0.5 * ds * (before + clock[1] / clock[0])
    }
    t.within('the step\'s far time of the fall over the geodesic\'s', far / geodesic, 1, 1e-3)
    grownHeld(0, 0, start, 0, 0, 0, 0, 0, 1, spin, grown, held)
    grownClock(0, 0, start, 0, 0, 1, spin, held, grown, clock)
    t.within('the clock at rest where the fall starts over the root of the well there', clock[0] / Math.sqrt(m.kerr_orbit.grownLapse(start, 1, spin, grown[0], grown[1], grown[2])), 1, 1e-9)
  })

  // The step's Kerr terms (kerrHeld, kerrPull, kerrTurn, kerrClock) hold r at leastCapture: a surface inside it takes
  // matter those terms no longer move by its own place (a sheet bottom at 0.998's circle of light, 0.537 r_s, lies
  // inside, and a plunge gains 1.6% of its energy a frame there)
  law('Every surface that takes matter stands at or outside the sphere Kerr\'s terms are held at, the nearest a horizon takes: the surface of no return at every Event Horizon above 0 and the sheet\'s bottom, at spins from 0 to 0.998', t => {
    const { kerrSheetBottom, kerrSheetTaken } = m.sheet_kerr
    for (const spin of [0, 0.5, 0.9, 0.99, 0.997, 0.9975, 0.998]) {
      const held = leastCapture(spin)
      for (const eventHorizon of [0.05, 0.5, 1, 1.05, 2]) {
        t.above(`spin ${spin}, Event Horizon ${eventHorizon}: the surface of no return over that sphere, less 1`, noReturn(eventHorizon, spin) / held - 1, -1e-15)
      }
      t.above(`spin ${spin}: where the sheet's bottom takes matter over that sphere, less 1`, kerrSheetTaken(spin) / held - 1, -1e-15)
      t.near(`spin ${spin}: the sheet's bottom takes at the farther of the circle light runs and that sphere, r_s`, kerrSheetTaken(spin), Math.max(kerrSheetBottom(spin), held), 1e-15)
    }
    t.above('at 0.998 the circle light runs lies inside the sphere, r_s', leastCapture(0.998) - kerrSheetBottom(0.998), 0.002)
  })

  law('The last stable orbit is Bardeen\'s: 1.16 r_s going with a spin of 0.9 and 4.36 against it, and off the equator the least energy of the spherical orbits of its tilt', t => {
    for (const spin of [0.1, 0.5, 0.9, 0.998]) {
      for (const sign of [1, -1]) {
        // The ISCO, units of M: r^2 - 6 r +/- 8 a sqrt(r) - 3 a^2 = 0 (Bardeen, Press and Teukolsky's condition, which
        // their closed form solves), bisected from 1 to 6 prograde, from 6 to 9.5 retrograde
        const f = r => r * r - 6 * r + sign * 8 * spin * Math.sqrt(r) - 3 * spin * spin
        let low = sign > 0 ? 1 : 6
        let high = sign > 0 ? 6 : 9.5
        for (let k = 0; k < 100; k++) {
          const middle = 0.5 * (low + high)
          if (f(middle) < 0) low = middle
          else high = middle
        }
        const marginal = 0.25 * (low + high)
        t.near(`spin ${spin} ${sign > 0 ? 'with' : 'against'} it, against where a circle stops being stable, r_s`, lastOrbit(spin, sign), marginal, 1e-12)
        // and the circles' energy is least there, to what golden sections find of a minimum
        t.near('  where the circles\' energy is least outside the horizon, r_s', least(r => circleEnergy(r, spin, sign), 2 * horizonRadius(spin) + 0.01, 12) / 2, marginal, 1e-6)
      }
    }
    t.near('with a spin of 0.9, r_s', lastOrbit(0.9, 1), 1.1604, 1e-4)
    t.near('against a spin of 0.9, r_s', lastOrbit(0.9, -1), 4.3587, 1e-4)
    t.near('with a spin of 0.998, r_s', lastOrbit(0.998, 1), 0.6185, 1e-4)
    t.is('at no spin, three Schwarzschild radii', lastOrbit(0, 1), 3)
    // A polar orbit round a hole spinning at 1: M (1 + sqrt 3 + sqrt(3 + 2 sqrt 3)), Stone, Loeb and Berger 2013
    t.near('a polar orbit round a hole of spin 1, r_s', lastOrbit(1, 0), 0.5 * (1 + Math.sqrt(3) + Math.sqrt(3 + 2 * Math.sqrt(3))), 1e-9)
    for (const [spin, tilt] of [[0.9, 0.5], [0.998, 0.2], [0.5, -0.6]]) {
      const found = least(r => sphereEnergy(r, spin, tilt), 2, 10)
      t.near(`spin ${spin} at a tilt of cosine ${tilt}, against the spherical orbits' least energy, r_s`, lastOrbit(spin, tilt), found / 2, 2e-6)
    }
  })

  law('Space turns at Kerr\'s omega = -g_t_phi / g_phi_phi: Lense-Thirring\'s far out, and at spin 0.998 slower near the hole than the first order by 18% at the photon sphere and a third at r_s', t => {
    // The metric's own two components, units of M
    const omega = (r, cos, a) => {
      const sinSq = 1 - cos * cos
      const sigma = r * r + a * a * cos * cos
      const delta = r * r - 2 * r + a * a
      const gtp = -2 * r * a * sinSq / sigma
      const gpp = ((r * r + a * a) ** 2 - a * a * delta * sinSq) * sinSq / sigma
      return -gtp / gpp
    }
    for (const spin of [0.3, 0.9, 0.998]) {
      for (const [r, cos] of [[1.5, 0], [3, 0.5], [10, 0.9], [100, 0]]) {
        // In units of M the rate is per M / c: per r_s / c it is twice that
        t.near(`spin ${spin} at ${r} r_s, cos ${cos}, against the metric, per r_s / c`, spaceTurn(r, cos, spin), 2 * omega(2 * r, cos, spin), 1e-12)
      }
    }
    const firstOrder = (r, spin) => spin / (2 * r * r * r)
    t.near('far out (1000 r_s) against 2 G J / (c^2 r^3)', spaceTurn(1000, 0, 0.9) / firstOrder(1000, 0.9), 1, 1e-3)
    t.near('the first order over Kerr\'s at the photon sphere, spin 0.998', firstOrder(1.5, 0.998) / spaceTurn(1.5, 0, 0.998), 1.18, 0.01)
    t.near('the same at r_s', firstOrder(1, 0.998) / spaceTurn(1, 0, 0.998), 1.5, 0.02)
  })

  // ---- The stars, flown by orbiters.ts round a hole of a given spin ----
  const EQUATOR = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const TURN = [1, 0, 0, 0, 1, 0]
  const palette = createPaletteSampler([])
  // One star round a hole spinning at `spin` about the scene's z, flown so that a Schwarzschild radius is a
  // pixel and light crosses one in a second: `seconds` is r_s / c. No horizon takes it, so the star flown is the
  // star read; Frame Drag `drag`, Far Clock `farClock`
  function createStar ({ spin = 0, farClock = 0, drag = 1 } = {}) {
    const orbiters = createOrbiters(createRandom(1))
    const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity, frameDrag: drag }
    // The bodies the stars read: the main hole alone, of its full mass, spinning along z, taking none
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass: 1, radius: 1, spinZ: spin })
    const fly = seconds => stepOrbiters(
      orbiters, 1, 4, 0, seconds < 0 ? -1 : 1, Math.abs(seconds), SHADOW_RADII, bodies, EQUATOR, 1,
      1, 1, palette, null, tuning, TURN, farClock
    )
    fly(0)
    return {
      fly,
      put (x, y, z, vx, vy, vz) {
        orbiters.x[0] = x
        orbiters.y[0] = y
        orbiters.z[0] = z
        orbiters.vx[0] = vx
        orbiters.vy[0] = vy
        orbiters.vz[0] = vz
      },
      get at () { return [orbiters.x[0], orbiters.y[0], orbiters.z[0]] },
      get speed () { return [orbiters.vx[0], orbiters.vy[0], orbiters.vz[0]] },
      get r () { return Math.hypot(orbiters.x[0], orbiters.y[0], orbiters.z[0]) }
    }
  }
  // The longest frame that keeps the stars' finest substep, 24 of 0.12 r_s / c
  const LONGEST_FRAME = 2.88

  law('A circular orbit in the equator goes round in 2 pi / Omega by a far camera\'s clock, Omega = sqrt(G M) / (r^1.5 + a sqrt(G M)), going with the spin and against it, and keeps its radius', t => {
    for (const [spin, r] of [[0.9, 3], [-0.9, 5], [0.998, 1.5]]) {
      // A spin below 0 here is the star going against the hole's turn: the hole turns about +z, the star about -z
      const star = createStar({ spin: Math.abs(spin), farClock: 1 })
      const way = spin < 0 ? -1 : 1
      star.put(r, 0, 0, 0, way * circleSpeed(r, spin), 0)
      const period = 2 * Math.PI / orbitRate(r, spin)
      // Fly 20 turns in substeps of 0.03 r_s / c, a fourth of the stars' finest, so the leapfrog's own error
      // (second order: 3e-4 of a turn's angle in the finest at 3 r_s) is a sixteenth of that, and read the angle
      // swept and the radius kept
      const step = 0.03
      let swept = 0
      let before = 0
      let farthest = 0
      const frames = Math.round(20 * period / step)
      for (let frame = 0; frame < frames; frame++) {
        star.fly(step)
        const [x, y] = star.at
        let angle = Math.atan2(y, x) * way
        angle += 2 * Math.PI * Math.round((before - angle) / (2 * Math.PI))
        swept += angle - before
        before = angle
        farthest = Math.max(farthest, Math.abs(star.r / r - 1))
      }
      t.within(`spin ${spin} at ${r} r_s: turns flown in ${frames} substeps against Kerr's`, swept / (2 * Math.PI), frames * step / period, 1e-4)
      t.below(`the most its radius strayed, share`, farthest, 1e-4)
    }
  })

  law('A star 1.2 r_s out, just outside the last stable orbit of a hole spinning at 0.9 (1.16 r_s), goes round it for 50 turns; round a hole that does not spin the same star falls in within one', t => {
    const r = 1.2
    const speed = circleSpeed(r, 0.9)
    const turn = 2 * Math.PI / orbitRate(r, 0.9)
    // This near the ISCO the pull back to the circle is weak, and the leapfrog's error, a circle's speed off by (h
    // omega)^2, swings the star many times that: 6.5% in substeps of 0.12 r_s / c, a sixteenth of it in substeps a
    // fourth as long
    for (const [step, most] of [[0.03, 0.01], [0.12, 0.08]]) {
      const spun = createStar({ spin: 0.9 })
      spun.put(r, 0, 0, 0, speed, 0)
      let farthest = 0
      for (let frame = 0; frame < Math.round(50 * turn / step); frame++) {
        spun.fly(step)
        farthest = Math.max(farthest, Math.abs(spun.r / r - 1))
      }
      t.below(`round the spinning hole, in substeps of ${step} r_s / c, the most its radius strayed, share`, farthest, most)
    }
    const still = createStar({ spin: 0 })
    still.put(r, 0, 0, 0, speed, 0)
    let nearest = Infinity
    for (let frame = 0; frame < Math.round(turn / 0.12); frame++) {
      still.fly(0.12)
      nearest = Math.min(nearest, still.r)
    }
    t.below('round the hole that does not spin, the nearest it came, r_s', nearest, 1)
  })

  law('The node of a tilted orbit turns about the spin\'s axis at Lense-Thirring\'s 2 G J / (c^2 a^3 (1 - e^2)^(3/2)), less the quadrupole\'s turn', t => {
    // a = 100 r_s: starts at its pericentre on the x axis, the plane tipped 30 degrees about x
    const a = 100
    const e = 0.3
    const spin = 0.9
    const tip = Math.PI / 6
    const near = a * (1 - e)
    const star = createStar({ spin })
    // Newton's speed at the pericentre is enough: the node turns at the rate of the orbit it is on
    const v = Math.sqrt(GM * (1 + e) / near)
    star.put(near, 0, 0, 0, v * Math.cos(tip), v * Math.sin(tip))
    const node = () => {
      const [x, y, z] = star.at
      const [vx, vy, vz] = star.speed
      return Math.atan2(z * vx - x * vz, y * vz - z * vy)
    }
    const period = 2 * Math.PI * Math.sqrt(a * a * a / GM)
    const turns = 12
    let nearest = Infinity
    let farthest = 0
    let flown = 0
    const nodes = []
    let along = 0
    for (let frame = 0; nodes.length <= turns && frame < 1e7; frame++) {
      star.fly(LONGEST_FRAME)
      const [x, y, z] = star.at
      const [vx, vy, vz] = star.speed
      const next = x * vx + y * vy + z * vz
      if (along < 0 && next >= 0) nodes.push(node())
      if (nodes.length > 0) {
        nearest = Math.min(nearest, star.r)
        farthest = Math.max(farthest, star.r)
        if (nodes.length <= turns) flown += LONGEST_FRAME
      }
      along = next
    }
    t.is('pericentres found', nodes.length, turns + 1)
    let turned = nodes[turns] - nodes[0]
    turned -= 2 * Math.PI * Math.round(turned / (2 * Math.PI))
    // The orbit flown, from its turning points and the time between pericentres, in units of M: J = a M^2, and the
    // quadrupole -a^2 M turns the node back by (3 / 2) n a^2 cos i / (A^2 (1 - e^2)^2), n the mean motion
    const A = nearest + farthest
    const E = (farthest - nearest) / (farthest + nearest)
    const pass = 2 * flown / turns
    const lense = 2 * spin / (A * A * A * Math.pow(1 - E * E, 1.5))
    const quadrupole = 1.5 * (2 * Math.PI / pass) * spin * spin * Math.cos(tip) / (A * A * (1 - E * E) ** 2)
    // to the law's next order, 3 G M / (c^2 a), 1.5% here
    t.within('radians the node turned a pass, against the law', turned / turns, (lense - quadrupole) * pass, 0.015)
    t.within('Lense-Thirring\'s alone a pass, which it is near', turned / turns, lense * pass, 0.06)
  })

  law('A tilted, eccentric orbit round a hole spinning at 0.998 follows the geodesic followed directly, as a leapfrog of the second order', t => {
    // The reference: the geodesic in Boyer-Lindquist coordinates by Mino's time, units of M: r'' = R' / 2, z'' =
    // Theta_z' / 2 (z = cos theta), proper time tau' = Sigma; RK4 far finer than the stars', its error under 1e-9 here
    const spin = 0.998
    const a = spin
    // Swings in to about 3 r_s and out, its plane turning about the axis
    const start = [6, 0, 0]
    const tip = 40 * Math.PI / 180
    const s0 = 0.9 * circleSpeed(6, spin)
    const w0 = [0, s0 * Math.cos(tip), s0 * Math.sin(tip)]
    const held = new Float64Array(4)
    kerrHeld(...start, ...w0, 0, 0, 1, spin, held)
    // To units of M
    const E = held[0]
    const L = 2 * held[1]
    const Q = 4 * held[3]
    const K = Q + (L - a * E) ** 2
    const derivative = ([r, z, , , vr, vz]) => {
      const delta = r * r - 2 * r + a * a
      const P = (r * r + a * a) * E - a * L
      const sinSq = 1 - z * z
      return [vr, vz, L / sinSq - a * E + a * P / delta, r * r + a * a * z * z,
        (4 * r * E * P - (2 * r - 2) * (r * r + K) - 2 * r * delta) / 2, -z * (Q + L * L + a * a * (1 - E * E)) + 2 * a * a * (1 - E * E) * z * z * z]
    }
    // State: r, z, phi, tau, dr / dlambda, dz / dlambda. Starts at r = 12 M on the x axis in the equator, moving along
    // r by w_r r^2 and across by -sin theta r w_theta (z falls as theta grows)
    const directAt = tauEnd => {
      let y = [12, 0, 0, 0, 0, 12 * w0[2]]
      const h = 2e-3
      for (let i = 0; i < 1e8; i++) {
        const k1 = derivative(y)
        const k2 = derivative(y.map((v, j) => v + k1[j] * h / 2))
        const k3 = derivative(y.map((v, j) => v + k2[j] * h / 2))
        const k4 = derivative(y.map((v, j) => v + k3[j] * h))
        const next = y.map((v, j) => v + (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) * h / 6)
        if (next[3] >= tauEnd) {
          // The last step cut where tau reaches the end, linearly: well within the law's tolerance
          const share = (tauEnd - y[3]) / (next[3] - y[3])
          y = y.map((v, j) => v + (next[j] - v) * share)
          break
        }
        y = next
      }
      const [r, z, phi] = y
      const sin = Math.sqrt(1 - z * z)
      return [0.5 * r * sin * Math.cos(phi), 0.5 * r * sin * Math.sin(phi), 0.5 * r * z]
    }
    // The star by its own clock (Far Clock 0) in substeps of `step` r_s / c, for three turns of a 6 r_s circle, against
    // the geodesic at the same proper time (twice it in units of M)
    const tauEnd = 3 * 2 * Math.PI * Math.pow(6, 1.5) / Math.sqrt(GM)
    const apart = step => {
      const star = createStar({ spin })
      star.put(...start, ...w0)
      const frames = Math.round(tauEnd / step)
      for (let frame = 0; frame < frames; frame++) star.fly(step)
      const there = directAt(2 * frames * step)
      const at = star.at
      return Math.hypot(at[0] - there[0], at[1] - there[1], at[2] - there[2]) / Math.hypot(...there)
    }
    const coarse = apart(0.12)
    const fine = apart(0.06)
    t.below('where the star stands after three turns in the stars\' finest substeps, 0.12 r_s / c, off the geodesic, share of its distance', coarse, 3e-3)
    t.within('the same halved in its substeps, a fourth as far: the second order', coarse / fine, 4, 0.1)
    // Sigma / r^2 = 1 in the equator, where it starts
    const clocks = new Float64Array(2)
    kerrClock(...start, 0, 0, 1, spin, held, clocks)
    t.near('d tau / d s where it starts', clocks[1], 1, 1e-15)
  })

  law('A planet\'s surface is the main body\'s alone: with Planet Surface 1.5 and a second hole, a star passing 2 of the second hole\'s Schwarzschild radii from it flies on, and one passing 1 is taken', t => {
    // The surfaces as advance hands them: the main body's (a planet, 1.5 shadow radii) and the second hole's horizon,
    // in its own Schwarzschild radii (noReturn)
    const main = noReturn(1, 0, 1.5 * SHADOW_RADII)
    const second = noReturn(1, 0)
    t.near('the main body takes at its surface, r_s', main, 1.5 * SHADOW_RADII, 1e-12)
    // A star beside a second hole (a quarter the mass and r_s), crossing fast, flown a moment
    const passed = gap => {
      const orbiters = createOrbiters(createRandom(1))
      const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity }
      // The second's horizon is counted in its own r_s, so times its radius
      const bodies = createStarBodies()
      Object.assign(bodies[0], { mass: 1, radius: 1, taken: main })
      Object.assign(bodies[1], { mass: 0.25, x: 50, radius: 0.25, taken: second * 0.25 })
      const fly = seconds => stepOrbiters(
        orbiters, 1, 4, 0, 1, seconds, SHADOW_RADII, bodies, EQUATOR, 1,
        1, 1, palette, null, tuning, TURN, 0
      )
      fly(0)
      orbiters.x[0] = 50 + gap * 0.25
      orbiters.y[0] = 0
      orbiters.z[0] = 0
      orbiters.vx[0] = 0
      orbiters.vy[0] = 0.5
      orbiters.vz[0] = 0
      fly(0.001)
      return Math.hypot(orbiters.x[0] - 50, orbiters.y[0], orbiters.z[0]) / 0.25
    }
    t.near('the star 2 of the second hole\'s r_s from it, after a moment, its r_s', passed(2), 2, 0.01)
    t.above('the star 1 of them from it is taken and made anew far off, its r_s', passed(1), 4)
  })

  law('A disc\'s gas is what its hole holds: energy per mass under 1, as on every circular orbit and below the escape speed, and not what flies off for good; the disc\'s heat, its census and its push read only that', t => {
    // boundTo and energySq as the step's text has them, round a hole of r_s 1, c 1, its spin (axis x chi) `spin` along
    // z, at Gravity `gravity`
    const step = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const read = readGlsl(cutFunction(step, 'boundTo', ['energySq']).text)
    const shadow = m.units.SHADOW_RADII
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const at = (r, radial, around, light = 1, spin = 0, gravity = 1) => {
      const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
      numbers[STEP_SLOTS.gravityStrength] = gravity
      const [held, energy] = read({ r, radial, around, shadow, light, spin }, 'vec3 from = vec3(r, 0.0, 0.0); vec3 velocity = vec3(radial, around, 0.0); float held = float(boundTo(from, velocity, shadow, light, vec3(0.0, 0.0, spin), 0.0)); float energy = energySq(from, r, shadow, velocity, light, 0.0);', ['held', 'energy'], { u_step: numbers })
      return { held: held > 0.5, energy }
    }
    // Kerr's energy (kerrHeld) is alpha gamma + omega L: at 2 r_s, spin 0.9, 0.85 c by its own clock (w), alpha gamma =
    // 0.925 and omega L = 0.089, so bound against the spin and not with it
    t.is('at 2 r_s, 0.85 c round a hole of no spin, bound', at(2, 0, 0.85).held, true)
    t.is('the same against a spin of 0.9, bound (0.836)', at(2, 0, -0.85, 1, 0.9).held, true)
    t.is('the same with it, not (1.014)', at(2, 0, 0.85, 1, 0.9).held, false)
    // Gravity 0 holds everything: Frame Drag's turn of space is gated on Gravity above 0
    t.is('the same at Gravity 0, held: no pull throws nothing out', at(2, 0, 0.85, 1, 0.9, 0).held, true)
    // A circle's proper velocity, in c
    const circular = r => Math.sqrt(1 / (2 * r - 3))
    const last = at(3, 0, circular(3))
    t.near('the last stable orbit\'s energy squared, 8/9', last.energy, 8 / 9, 1e-12)
    t.is('the last stable orbit, bound', last.held, true)
    for (const r of [5, 20, 300]) t.is(`a circular orbit at ${r} r_s, bound`, at(r, 0, circular(r)).held, true)
    for (const r of [2, 20, 300]) {
      const escape = Math.sqrt(1 / r)
      t.near(`at ${r} r_s at the escape speed, energy squared 1`, at(r, escape, 0).energy, 1, 1e-12)
      t.is(`at ${r} r_s at 0.99 of it, bound`, at(r, 0.99 * escape, 0).held, true)
      t.is(`at ${r} r_s at 1.01 of it, not`, at(r, 1.01 * escape, 0).held, false)
    }
    t.is('matter flung straight out at 50 r_s at half light\'s speed, not bound', at(50, 0.5 / Math.sqrt(0.75), 0).held, false)
    t.is('with no pull (no light) everything is', at(50, 5, 0, 0).held, true)
    t.is('the step\'s disc heat warms only what boundTo holds', (step.match(/if \(boundTo\([^;]*\)\) \{\s*shown \*= heated\(/g) ?? []).length, 1)
    t.is('the step meets the gas only where gasBound holds', (step.match(/!gasBound\(from, velocity, shadow\)\) return gas;/g) ?? []).length, 1)
    t.is('the census counts only what gasBound holds', (m.field_step.gasCensusVertexShaderSource.match(/!gasBound\(from, velocity, shadow\)\) return;/g) ?? []).length, 1)
  })
}
