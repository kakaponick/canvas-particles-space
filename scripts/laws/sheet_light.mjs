// Light on the sheet round a spinning hole (src/lib/sheet_light.ts): Kerr's light in the equator, which the
// photons, Light Path and Light Front's field run along while the main hole spins along the sheet's normal.
// Lengths are in throat radii (the round throat's, SHADOW_RADII r_s), and a time is the way light runs in it far
// from the hole.
//
// The reference shares no line with the scene's: Kerr's metric in the equator in Boyer-Lindquist coordinates
// (M = 1), its inverse found by inverting the t-phi block as numbers, Hamilton's equations H = g^(mu nu) p_mu
// p_nu / 2 with dp_r / d lambda by central differences, stepped by RK4 in the affine parameter at a thousandth
// of the height above the horizon and of a radian; the photon set out in the frame of a clock that does not
// turn against space (a ZAMO's tetrad, built here from the metric) at an angle from straight out, its energy
// at infinity then scaled to 1. The circles light runs round are Bardeen, Press and Teukolsky's (1972):
// r = 2 (1 + cos(2 acos(-+a) / 3)), b = -(r^3 - 3 r^2 + a^2 r + a^2) / (a (r - 1)).

export default function sheetLight ({ law }, m) {
  const { SHADOW_RADII } = m.units
  const { traceKerrPhoton, PHOTON_SAMPLES, PHOTON_COLUMNS, createPhotonClock, setClock, layTicks } = m.photons
  const { createFrontField, createLightMedium } = m.light_front
  // The medium of the hole's own field round spin a (LightMedium)
  const realAt = a => ({ ...createLightMedium(), spin: a })
  const { traceLightPath, MARK_POINTS } = m.sheet_marks
  const { kerrSheetSeen, kerrSheetThroat, kerrSheetNearest } = m.sheet_kerr
  const THROAT_M = 2 * SHADOW_RADII

  // The equator's metric at r round spin a: g_tt, g_tphi, g_phiphi, g_rr
  const metric = (r, a) => [-(1 - 2 / r), -2 * a / r, r * r + a * a + 2 * a * a / r, r * r / (r * r - 2 * r + a * a)]
  // Its inverse: the t-phi block by the 2 x 2 inverse, and g^rr
  const inverse = (r, a) => {
    const [tt, tp, pp, rr] = metric(r, a)
    const det = tt * pp - tp * tp
    return [pp / det, -tp / det, tt / det, 1 / rr]
  }
  // H at (r, p_r) for p_t = -1, p_phi = L
  const hamilton = (r, pr, L, a) => {
    const [itt, itp, ipp, irr] = inverse(r, a)
    return 0.5 * (itt - 2 * itp * L + ipp * L * L + irr * pr * pr)
  }
  // The photon set out r from the hole at psi from straight out in a ZAMO's frame (above 0 with the spin): its
  // p_r and L for an energy at infinity of 1
  const launch = (r, a, psi) => {
    const [tt, tp, pp, rr] = metric(r, a)
    const omega = -tp / pp
    const lapse = Math.sqrt(tp * tp / pp - tt)
    // p^mu = e_t + cos(psi) e_r + sin(psi) e_phi, e_t = (d_t + omega d_phi) / lapse
    const ut = 1 / lapse
    const ur = Math.cos(psi) / Math.sqrt(rr)
    const uphi = omega / lapse + Math.sin(psi) / Math.sqrt(pp)
    const pt = tt * ut + tp * uphi
    const pphi = tp * ut + pp * uphi
    const prr = rr * ur
    return { pr: prr / -pt, L: pphi / -pt }
  }
  // Follows the photon from r0, phi 0, t 0; calls visit(r, phi, t) at each step and stops where it returns
  // true, the hole takes it (within `taken`) or it has run `most` M of time
  const follow = (r0, a, psi, taken, most, visit) => {
    const { pr, L } = launch(r0, a, psi)
    const horizon = 1 + Math.sqrt(1 - a * a)
    const rate = y => {
      const [r, , , p] = y
      const [itt, itp, ipp, irr] = inverse(r, a)
      const d = 1e-6 * r
      return [irr * p, -itp + ipp * L, -itt + itp * L, -(hamilton(r + d, p, L, a) - hamilton(r - d, p, L, a)) / (2 * d)]
    }
    let y = [r0, 0, 0, pr]
    for (let i = 0; i < 20000000; i++) {
      const now = rate(y)
      const h = 0.001 * Math.min(y[0] - horizon, 1 / Math.abs(now[1]), y[0] / Math.abs(now[0]))
      const k1 = now
      const k2 = rate(y.map((c, j) => c + 0.5 * h * k1[j]))
      const k3 = rate(y.map((c, j) => c + 0.5 * h * k2[j]))
      const k4 = rate(y.map((c, j) => c + h * k3[j]))
      y = y.map((c, j) => c + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
      if (!(y[0] > taken) || y[2] > most) return
      if (visit(y[0], y[1], y[2])) return
    }
  }
  // Bardeen's circles: with the spin (sign 1) and against it (-1), r and b in M
  const circleOf = (a, sign) => {
    const r = 2 * (1 + Math.cos(2 * Math.acos(-sign * a) / 3))
    return { r, b: -(r * r * r - 3 * r * r + a * a * r + a * a) / (a * (r - 1)) }
  }

  law('Round a spinning hole the photons are Kerr\'s light: one sent at each critical impact parameter, with the spin and against it, circles on that circle laid on the sheet, with the spin on the throat\'s rim, and turns the way it was sent', t => {
    const clock = createPhotonClock()
    const ticks = new Float64Array(PHOTON_SAMPLES)
    setClock(clock, 0, 400)
    layTicks(clock, ticks)
    const table = new Float32Array(PHOTON_COLUMNS * 2)
    const r0 = 20 * THROAT_M
    for (const a of [0.9, 0.998]) {
      for (const sign of [1, -1]) {
        const circle = circleOf(a, sign)
        // The angle at the flash a ZAMO sends light of that b at, inward: by halving on the launch written here
        let low = 0
        let high = Math.PI
        const target = circle.b
        const bAt = psi => launch(r0, a, psi).L
        for (let i = 0; i < 100; i++) {
          const middle = 0.5 * (low + high)
          if ((bAt(sign * (Math.PI - middle)) - target) * sign > 0) high = middle
          else low = middle
        }
        const psi = sign * (Math.PI - 0.5 * (low + high))
        const seenCircle = kerrSheetSeen(circle.r / 2, a)
        if (sign > 0) t.within(`round ${a}: the circle going with the spin, on the sheet, against the throat's rim`, seenCircle, kerrSheetThroat(a), 1e-9)
        // Both ways the spin may turn on the sheet: the photon is sent the way it turns, or back
        for (const turning of [1, -1]) {
          const seen0 = kerrSheetSeen(r0 / 2, a)
          traceKerrPhoton(table, 0, seen0, 0, turning * psi, ticks, turning * a)
          let on = 0
          let swept = 0
          let last = null
          let farthest = 0
          for (let s = 0; s < PHOTON_SAMPLES; s++) {
            const x = table[2 * s]
            const y = table[2 * s + 1]
            const off = Math.abs(Math.hypot(x, y) - seenCircle) / seenCircle
            if (off < 2e-3) {
              const angle = Math.atan2(y, x)
              if (last !== null) {
                let d = angle - last
                if (d > Math.PI) d -= 2 * Math.PI
                if (d < -Math.PI) d += 2 * Math.PI
                swept += d
                farthest = Math.max(farthest, off)
              }
              last = angle
              on++
            }
          }
          const name = `round ${a} turning ${turning > 0 ? 'the first direction toward the second' : 'back'}, the photon ${sign > 0 ? 'with' : 'against'} the spin`
          t.above(`${name}: turns on its circle, ${(circle.r / 2).toFixed(3)} r_s, ${seenCircle.toFixed(4)} radii on the sheet`, Math.abs(swept) / (2 * Math.PI), 2)
          t.is(`${name}: the way it turns there, as the spin (1) or back (-1)`, Math.sign(swept) * turning, sign)
        }
      }
    }
  })

  // A ray is first light until it turns back round the hole (one sent against the spin is dragged round with it
  // near the hole, and light from the other side came sooner) or has gone three quarters of a turn; no ray
  // comes anywhere sooner than the first light. Within a radius of run from the flash the field is held in
  // radii, as the medium's is (light_front.mjs): there its nodes, a third of a radius apart 10 radii out, read
  // the kink the delay has at the flash, and 2% of a fifth of a radius is no length they resolve
  law('Round a spinning hole Light Front\'s first light reaches places of the sheet within 2% of the time a ray followed directly in Kerr\'s equator does once the light has run a radius, and within 0.01 radii before, rays going round with the spin and against it, in and out, from flashes 3, 10 and 100 radii out round spins of 0.9 and 0.998, and no ray comes sooner', t => {
    const field = createFrontField()
    for (const a of [0.9, 0.998]) {
      for (const flash of [3, 10, 100]) {
        const reach = 4 * flash
        const solved = field.solveSheet(flash, reach, realAt(a))
        t.is(`round ${a}, a flash ${flash} radii out: the field is Kerr's on the sheet (turn 1)`, solved && field.turn, 1)
        const r0 = 2 * kerrSheetNearest(flash, a)
        let worst = 0
        let worstAbs = 0
        let worstNear = 0
        let samples = 0
        let near = 0
        let later = 0
        for (let n = 0; n < 24; n++) {
          const psi = -Math.PI + (n + 0.5) * 2 * Math.PI / 24
          let last = 0
          let way = 0
          let turned = false
          follow(r0, a, psi, 2 * kerrSheetNearest(kerrSheetThroat(a) * 1.02, a), reach * 1.5 * THROAT_M, (r, phi, time) => {
            const seen = kerrSheetSeen(r / 2, a)
            if (seen > reach * 0.9) return true
            if (way === 0 && Math.abs(phi) > 1e-6) way = Math.sign(phi)
            if (way !== 0 && (phi - last) * way < 0) turned = true
            last = phi
            const read = field.arrival(seen * Math.cos(phi), seen * Math.sin(phi))
            const own = time / THROAT_M
            if (own < 0.05) return false
            later = Math.max(later, own < 1 ? 0 : (read - own) / own)
            if (turned || Math.abs(phi) > 0.75 * Math.PI) return false
            if (own < 1) {
              near++
              worstNear = Math.max(worstNear, Math.abs(read - own))
              return false
            }
            samples++
            const off = Math.abs(read - own) / own
            if (off > worst) worst = off
            worstAbs = Math.max(worstAbs, Math.abs(read - own))
            return false
          })
        }
        t.below(`round ${a}, a flash ${flash} radii out: the field's first light against the ray's time, the worst share off of ${samples} places along 24 rays past a radius of run (worst ${worstAbs.toFixed(4)} radii)`, worst, 0.02)
        t.below(`  within a radius of run, the worst of ${near} places, radii`, worstNear, 0.01)
        t.below(`  the most the field's first light comes after a ray's anywhere past a radius of run, as a share of the ray's time`, later, 0.02)
      }
    }
  })

  law('Round a spinning hole the light\'s path is Kerr\'s ray: it reaches the observer when a ray followed directly from the source does, and light passing the hole the way the spin turns comes sooner than light passing it the other way', t => {
    const table = new Float32Array(MARK_POINTS * 4)
    const clock = new Float64Array(4)
    for (const a of [0.9, 0.998]) {
      // Source and observer on either side of the hole, as far from it and in line with it, so the two ways
      // round are as long
      const sx = -12
      const sy = 0
      const ox = 12
      const oy = 0
      const times = {}
      for (const side of [1, -1]) {
        const time = traceLightPath(table, 0, sx, sy, ox, oy, side, realAt(a), clock)
        const way = side > 0 ? 'against the spin' : 'with the spin'
        t.above(`round ${a}: a path round the hole ${way}`, time, 0)
        times[side] = time
        // The ray followed directly, aimed by halving so it reaches the observer's radius at the observer's angle
        const r0 = 2 * kerrSheetNearest(Math.hypot(sx, sy), a)
        const rO = 2 * kerrSheetNearest(Math.hypot(ox, oy), a)
        const from = Math.atan2(sy, sx)
        let need = side > 0 ? from - Math.atan2(oy, ox) : Math.atan2(oy, ox) - from
        need = ((need % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)
        // Side 1 goes clockwise, from the second direction toward the first: against the spin, which turns the
        // first toward the second
        const sense = side > 0 ? -1 : 1
        const miss = psi => {
          let result = -Infinity
          let at = 0
          follow(r0, a, psi, 2 * kerrSheetNearest(kerrSheetThroat(a), a), 1e6, (r, phi, time) => {
            if (sense * phi >= need) {
              result = r - rO
              at = time
              return true
            }
            if (r > 4 * rO) {
              result = Infinity
              return true
            }
            return false
          })
          // Taken by the hole: aimed too near it
          return { result, at }
        }
        // From straight in (taken) to straight across (flies off)
        let low = sense * 0.5 * Math.PI
        let high = sense * Math.PI
        for (let i = 0; i < 40; i++) {
          const middle = 0.5 * (low + high)
          if (miss(middle).result > 0) low = middle
          else high = middle
        }
        const reached = miss(0.5 * (low + high)).at / THROAT_M
        t.within(`round ${a}, ${way}: the path's time against the ray's`, time, reached, 2e-3)
      }
      t.below(`round ${a}: the way round with the spin takes less time than the way against it`, times[-1], times[1])
    }
  })
}
