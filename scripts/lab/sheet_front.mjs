// The blast's light front over the sheet, the sheet table's reference: a place is lit at the least of its images' times
// wherever light reaches it. The front is the blast's light cone, its null geodesics through the pair's metric
// (blast_echo_moving.ts: flowAt, the march's own flow of place and momentum, the holes heard at the light's time),
// launched over the whole sky and followed in time past every sphere a row of the sheet's table stands on, each
// crossing kept, outward and inward, however often the light has gone round a hole.
//
// - The launches are a triangulated sky (an icosahedron's faces halved `base` times). A triangle is halved again where
//   its three rays do not cross a row's sphere alike (`same`; a hole took one, or one came back in past it): by the
//   holes (rows within twice the holes' reach and 12 r_s of the blast) down to `deep` halvings more, finest where
//   launches skim a hole's photon sphere and the landings fan out, elsewhere `far` (`refine`).
// - A triangle whose rays cross a row alike is that row's landing triangle, unless too wide (`rough`): it lights the
//   texels inside its landings (`invert`).
// - Where a row's halvings are spent and its rays still part, the triangle lights as far as they go together, and is
//   then closed, halved on, or its texels are left open (`refine`).
// - A light is then found again by Newton's steps (`polish`), so a texel's light is the light's own, not the table's.
// - A ray is the march's equation stepped by Runge and Kutta's four stages in its affine parameter, the light-time a
//   coordinate of its state (`stepAt`, `march`).

const ICOSA = (() => {
  const g = (1 + Math.sqrt(5)) / 2
  const raw = [[-1, g, 0], [1, g, 0], [-1, -g, 0], [1, -g, 0], [0, -1, g], [0, 1, g], [0, -1, -g], [0, 1, -g], [g, 0, -1], [g, 0, 1], [-g, 0, -1], [-g, 0, 1]]
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  return { points: raw.map(p => p.map(c => c / Math.hypot(...p))), faces }
})()

// A texel's seed: the weighted launch, the three corners of its triangle, and the crossing its light came by
export const SEED = 13

const unit = v => {
  const l = Math.hypot(v[0], v[1], v[2])
  return [v[0] / l, v[1] / l, v[2] / l]
}

// The sky's triangles after `base` halvings: their corners as unit launches, each a list of three
const baseSky = base => {
  let points = ICOSA.points.map(p => [...p])
  let faces = ICOSA.faces.map(f => [...f])
  for (let level = 0; level < base; level++) {
    const middles = new Map()
    const middle = (a, b) => {
      const key = a < b ? `${a},${b}` : `${b},${a}`
      if (!middles.has(key)) {
        middles.set(key, points.length)
        points.push(unit([points[a][0] + points[b][0], points[a][1] + points[b][1], points[a][2] + points[b][2]]))
      }
      return middles.get(key)
    }
    faces = faces.flatMap(([a, b, c]) => {
      const ab = middle(a, b)
      const bc = middle(b, c)
      const ca = middle(c, a)
      return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]
    })
  }
  return { points, faces }
}

/**
 * The front's tools for one pair `pair` (LIGHT_PAIR, the blast at its centre, the origin) and the sheet's table
 * `shape` (ECHO_SHEET), the modules `m` the survey bundles: the spheres of the rows `rows`, a ray's march to every
 * crossing of them, the front over them, and Newton's steps that find a texel's image again.
 */
export function frontOf (m, pair, shape, { rows = null, share = 0.3, fine = null, late = 64, base = 3, deep = 4, far = 5, beyond = 0, bar = 0.02, spread = 0.03, stretch = 1.25, widest = 0.25, rough = 0.5, slack = 0.02, most = 40000, hover = 16 } = {}) {
  const E = m.blast_echo_moving
  const B = m.blast_echo
  const M = m.pair_metric
  const { clockMerger } = m.pair_clock
  const P = E.LIGHT_PAIR
  const ANGLES = E.ECHO_SHEET_ANGLES
  const RADII = B.ECHO_TABLE_RADII
  const fineShare = fine ?? E.MOVING_FINE.step
  const slow = pair[P.slow]
  // The rows followed and their spheres' radii, the texels' directions on them
  const chosen = (rows ?? Array.from({ length: RADII }, (_, k) => k)).filter(row => {
    const at = [0, 0, 0]
    E.sheetPlace(at, shape, 0, row)
    return Math.hypot(...at) > 1e-9
  })
  const radius = new Float64Array(chosen.length)
  const texel = new Float64Array(chosen.length * ANGLES * 3)
  const at = [0, 0, 0]
  chosen.forEach((row, j) => {
    for (let column = 0; column < ANGLES; column++) {
      E.sheetPlace(at, shape, column, row)
      const r = Math.hypot(...at)
      radius[j] = r
      for (let c = 0; c < 3; c++) texel[3 * (j * ANGLES + column) + c] = at[c] / r
    }
  })
  // The spheres in order of their radii (rows' radii grow with the row)
  const outer = radius[radius.length - 1]
  let reach = 0
  for (const from of [P.first, P.second]) reach = Math.max(reach, Math.hypot(pair[from], pair[from + 1], pair[from + 2]))
  // Rows within `nearby` of the blast, by the holes, are refined `deep` halvings, the rest `far`
  const nearby = 2 * reach + 12
  const merger = clockMerger(pair, P.clock)

  const rowBuf = new Float64Array(M.PAIR_ROW)
  const L = m.pair_light_field
  const flow = new Float64Array(L.LIGHT_FLOW.length)
  const launched = new Float64Array(3)
  const floors = [0, 0]
  // The holes' distances where the step began
  const from = [0, 0]
  const k1 = new Float64Array(7)
  const k2 = new Float64Array(7)
  const k3 = new Float64Array(7)
  const k4 = new Float64Array(7)
  const y = new Float64Array(7)
  const s = new Float64Array(7)
  const xs = [0, 0, 0]
  const ps = [0, 0, 0]
  const kEnd = new Float64Array(7)
  // The state is the place, the momentum back in time (the flow's own sense, which light followed forward runs against) and
  // the light-time; its rate the light's velocity, the momentum's and its clock, false at a horizon. The hearing's lags run
  // on from the call before: a ray's first asks hearLight
  const rate = (state, out) => {
    for (let c = 0; c < 3; c++) {
      xs[c] = state[c]
      ps[c] = state[3 + c]
    }
    const heard = E.flowAt(pair, xs, ps, slow * state[6], flow)
    floors[0] = heard[L.LIGHT_HEARD.floors]
    floors[1] = heard[L.LIGHT_HEARD.floors + 1]
    if (flow[7] <= floors[0] || flow[8] <= floors[1]) return false
    // As the march's: a stage within a tenth of a horizon, nearer than the step began, is the hole's
    if ((flow[7] < from[0] && flow[7] < 1.1 * floors[0]) || (flow[8] < from[1] && flow[8] < 1.1 * floors[1])) return false
    for (let c = 0; c < 3; c++) {
      out[c] = -flow[c]
      out[3 + c] = -flow[4 + c]
    }
    out[6] = -flow[3]
    return true
  }
  // Light's clock at x moving at v by its parameter, `time` after the pair's moment; -1 within a hole
  const clockAt = (x, v, time) => {
    const heard = E.hearLight(pair, x, time)
    L.lightMomentum(heard, -v[0], -v[1], -v[2], launched)
    L.lightFlow(heard, launched, flow)
    return flow[7] <= heard[L.LIGHT_HEARD.floors] || flow[8] <= heard[L.LIGHT_HEARD.floors + 1] ? -1 : -flow[3]
  }
  // Whether the merger's news has come from the centre to the state's place, and the time's momentum there
  const passed = state => slow * state[6] - Math.hypot(state[0], state[1], state[2]) >= merger
  const timed = (state, k) => -(state[3] * k[0] + state[4] * k[1] + state[5] * k[2]) / k[6]
  // A step's length at the state y, the march's own bounds (movingMarch) at share `part`: the still pair's stride from
  // the nearer hole over light's speed, held to the hole's own run within 8 radii of its circle, to a radian's turn of
  // each hole at the card's share, and short of the merger. `hovering` is set within 1.5 horizons of a hole. The
  // triangles' `share` is 0.3, the card's (against the fine steps a ray's landings stand within 0.008 rad and 0.05 r_s
  // / c, 40 rays to 512 r_s round the pair held still with spins 0.9 and 0.7); `polish` takes MOVING_FINE's
  let hovering = false
  const stepAt = (state, k, part) => {
    const clock = k[6]
    hovering = false
    const time = slow * state[6]
    E.layLightPair(pair, time, rowBuf)
    const speed = Math.hypot(k[0], k[1], k[2])
    let h = Infinity
    let turning = Infinity
    for (let a = 0; a < 2; a++) {
      if (!(rowBuf[M.PAIR_SIZES + a] > 0)) continue
      const near = Math.hypot(state[0] - rowBuf[M.PAIR_PLACES + 3 * a], state[1] - rowBuf[M.PAIR_PLACES + 3 * a + 1], state[2] - rowBuf[M.PAIR_PLACES + 3 * a + 2])
      const run = Math.hypot(rowBuf[M.PAIR_SPEEDS + 3 * a], rowBuf[M.PAIR_SPEEDS + 3 * a + 1], rowBuf[M.PAIR_SPEEDS + 3 * a + 2])
      const fall = Math.hypot(rowBuf[M.PAIR_FALLS + 3 * a], rowBuf[M.PAIR_FALLS + 3 * a + 1], rowBuf[M.PAIR_FALLS + 3 * a + 2])
      const circle = Math.hypot(rowBuf[M.PAIR_PLACES + 3 * a] - pair[P.centre], rowBuf[M.PAIR_PLACES + 3 * a + 1] - pair[P.centre + 1], rowBuf[M.PAIR_PLACES + 3 * a + 2] - pair[P.centre + 2])
      const swift = Math.max(speed, slow * clock * run)
      if (near < 1.5 * rowBuf[M.PAIR_FLOORS + a]) hovering = true
      h = Math.min(h, B.pairStride(near, rowBuf[M.PAIR_FLOORS + a] / 1.0001) / (near < 8 * circle ? swift : speed))
      if (run > 0 && fall > 0) turning = Math.min(turning, run / fall)
    }
    h *= part
    const paced = Math.max(slow * clock, 1e-6)
    h = Math.min(h, 0.5 * part / 0.3 * turning / paced)
    if (merger < Infinity) {
      const off = Math.hypot(state[0], state[1], state[2])
      const toCentre = state[0] * k[0] + state[1] * k[1] + state[2] * k[2]
      const ahead = merger - (time - off)
      const meets = paced - toCentre / Math.max(off, 1e-6)
      if (Math.abs(ahead) > 0.001) h = Math.min(h, 0.9 * E.mergerMeets(merger - time, off, toCentre, speed, paced))
      else if (ahead * meets > 0) h = Math.min(h, 0.002 / Math.abs(meets))
    }
    return h
  }
  // One RK4 step of length h from y, its rate in k1, into s; false where a stage met a horizon
  const rk4 = h => {
    for (let c = 0; c < 7; c++) s[c] = y[c] + 0.5 * h * k1[c]
    if (!rate(s, k2)) return false
    for (let c = 0; c < 7; c++) s[c] = y[c] + 0.5 * h * k2[c]
    if (!rate(s, k3)) return false
    for (let c = 0; c < 7; c++) s[c] = y[c] + h * k3[c]
    if (!rate(s, k4)) return false
    for (let c = 0; c < 7; c++) s[c] = y[c] + h / 6 * (k1[c] + 2 * k2[c] + 2 * k3[c] + k4[c])
    return true
  }

  const H = [0, 0, 0]
  // Where the step's cubic (Hermite's, from y and s with their rates k1 and the end's, `endV`) stands at u, into H
  const cubic = (u, h, endV) => {
    const u2 = u * u
    const u3 = u2 * u
    for (let c = 0; c < 3; c++) H[c] = (2 * u3 - 3 * u2 + 1) * y[c] + (u3 - 2 * u2 + u) * h * k1[c] + (3 * u2 - 2 * u3) * s[c] + (u3 - u2) * h * endV[c]
    return Math.hypot(H[0], H[1], H[2])
  }
  const endV = [0, 0, 0]

  /**
   * A ray launched along the unit `d` at share `part`: each crossing of a followed sphere, in order of time, as
   * [sphere's index, landing's unit direction (3), light-time, 1 outward or -1 inward] in `crossings`, stopped once
   * `stop(j, count)` says so after a crossing. Its end: 1 left outward past 8 times the holes' reach from the centre
   * (1.05 `cap` where that is more), -1 a hole took it, 0 `late` r_s / c past `cap`'s light-time or out of steps, 2
   * stopped.
   */
  const march = (d, part = share, stop = null, cap = outer) => {
    const ends = Math.max(1.05 * cap, 8 * reach)
    const crossings = []
    y[0] = 0; y[1] = 0; y[2] = 0
    y[6] = 0
    from.fill(0)
    xs.fill(0)
    L.lightMomentum(E.hearLight(pair, xs, 0), -d[0], -d[1], -d[2], launched)
    for (let c = 0; c < 3; c++) y[3 + c] = launched[c]
    if (!rate(y, k1)) return { crossings: [], end: -1 }
    let r = 0
    let counts = null
    if (stop) counts = new Int32Array(chosen.length)
    // Light by a horizon winds round it ever faster in Boyer and Lindquist's angle, in ever shorter steps that never
    // meet the floor: past `hover` r_s / c of light-time within 1.5 horizons of a hole (some two turns of a still
    // hole's photon sphere: light that then gets out is so much later than its distance at c) it is the hole's, as the
    // card's march counts light within 1.5 r_s that its steps leave there
    let near = 0
    for (let i = 0; i < most; i++) {
      const h = stepAt(y, k1, part)
      if (hovering && (near += h * k1[6]) > hover) return { crossings, end: -1 }
      // Where the horizon's angle winds the light's speed past a million it is the hole's too
      if (!(h > 0) || !(Math.abs(k1[0]) + Math.abs(k1[1]) + Math.abs(k1[2]) < 1e6)) return { crossings, end: -1 }
      if (!rk4(h) || !rate(s, kEnd)) return { crossings, end: -1 }
      from[0] = flow[7]
      from[1] = flow[8]
      // The merger's news passing gives the light its kick (mergerKick of blast_echo_moving.ts)
      if (merger < Infinity && passed(s) !== passed(y)) {
        const off = Math.hypot(s[0], s[1], s[2])
        const before = timed(y, k1)
        let kicked = 0
        for (let round = 0; round < 4; round++) {
          const slope = (s[0] * kEnd[0] + s[1] * kEnd[1] + s[2] * kEnd[2]) / (off * kEnd[6]) - slow
          if (Math.abs(slope) < 1e-6) break
          const kick = -(timed(s, kEnd) - before - kicked * slow) / slope
          kicked += kick
          for (let c = 0; c < 3; c++) s[3 + c] -= kick * s[c] / off
          if (!rate(s, kEnd)) return { crossings, end: -1 }
        }
      }
      const r1 = Math.hypot(s[0], s[1], s[2])
      endV[0] = kEnd[0]; endV[1] = kEnd[1]; endV[2] = kEnd[2]
      // The spheres between r and r1, in the order the light meets them
      const lo = Math.min(r, r1)
      const hi = Math.max(r, r1)
      if (hi > radius[0] && lo < outer) {
        let first = 0
        let last = radius.length - 1
        while (first < radius.length && radius[first] < lo) first++
        while (last >= 0 && radius[last] > hi) last--
        const out = r1 > r
        for (let n = 0; n <= last - first; n++) {
          const j = out ? first + n : last - n
          const R = radius[j]
          // The cut by the false position's secants (Illinois)
          let a = 0
          let b = 1
          let ga = r - R
          let gb = r1 - R
          let side = 0
          let u = 0
          for (let it = 0; it < 30; it++) {
            u = (a * gb - b * ga) / (gb - ga)
            const g = cubic(u, h, endV) - R
            if (Math.abs(g) < 1e-12 * R) break
            if ((g < 0) === (ga < 0)) {
              a = u; ga = g
              if (side === -1) gb *= 0.5
              side = -1
            } else {
              b = u; gb = g
              if (side === 1) ga *= 0.5
              side = 1
            }
          }
          const l = cubic(u, h, endV)
          crossings.push(j, H[0] / l, H[1] / l, H[2] / l, y[6] + u * (s[6] - y[6]), out ? 1 : -1)
          if (stop) {
            counts[j]++
            if (stop(j, counts[j])) return { crossings, end: 2 }
          }
        }
      }
      for (let c = 0; c < 7; c++) {
        y[c] = s[c]
        k1[c] = kEnd[c]
      }
      r = r1
      if (r > ends && y[0] * k1[0] + y[1] * k1[1] + y[2] * k1[2] > 0) return { crossings, end: 1 }
      if (y[6] > cap + late) return { crossings, end: 0 }
    }
    return { crossings, end: 0 }
  }

  // A ray's crossings by sphere: for each followed row, its count and where they start in the list ordered by row
  const rayOf = (d, cap = outer) => {
    const { crossings, end } = march(d, share, null, cap)
    const n = crossings.length / 6
    const count = new Uint16Array(chosen.length)
    for (let i = 0; i < n; i++) count[crossings[6 * i]]++
    const start = new Uint32Array(chosen.length + 1)
    for (let j = 0; j < chosen.length; j++) start[j + 1] = start[j] + count[j]
    const fill = start.slice(0, chosen.length)
    const sorted = new Float32Array(5 * n)
    const times = new Float64Array(n)
    // The crossings in the order of time: each one's place in the list by row, and its row
    const order = new Uint32Array(n)
    const rowAt = new Uint16Array(n)
    for (let i = 0; i < n; i++) {
      const j = crossings[6 * i]
      const k = fill[j]++
      sorted[5 * k] = crossings[6 * i + 1]
      sorted[5 * k + 1] = crossings[6 * i + 2]
      sorted[5 * k + 2] = crossings[6 * i + 3]
      sorted[5 * k + 3] = crossings[6 * i + 5]
      times[k] = crossings[6 * i + 4]
      order[i] = k
      rowAt[i] = j
    }
    return { d, count, start, sorted, times, order, rowAt, end, cap }
  }

  // The fastest light anywhere by the holes, as a coordinate speed |v| / clock (some 0.89 to 1.06 over the survey's
  // pairs, the most by the closing pair's holes as they run), read over places from each floor out to 10 r_s, the
  // light's times the march runs and every heading, and 5% over it: a texel's light from a place D off gets there no
  // sooner than D over it
  const fastest = (() => {
    let most = 1
    const v = [0, 0, 0]
    const x = [0, 0, 0]
    let s = 12345
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let k = 0; k < 20000; k++) {
      const time = random() * (outer + late)
      E.layLightPair(pair, slow * time, rowBuf)
      const a = k % 2
      const size = rowBuf[M.PAIR_FLOORS + a]
      if (!(rowBuf[M.PAIR_SIZES + a] > 0)) continue
      const u = unit([random() - 0.5, random() - 0.5, random() - 0.5])
      const r = size * (1.0001 + random() * random() * 10)
      for (let c = 0; c < 3; c++) {
        x[c] = rowBuf[M.PAIR_PLACES + 3 * a + c] + r * u[c]
        v[c] = random() - 0.5
      }
      const clock = clockAt(x, v, slow * time)
      if (clock > 0) most = Math.max(most, Math.hypot(v[0], v[1], v[2]) / clock)
    }
    return 1.05 * most
  })()

  // The slowest light on each row's sphere (|v| / clock over 400 places of it, the march's times and every heading),
  // and 5% under it: one wavefront's time along the sphere changes no faster than over the chord at that speed
  const slowest = new Float64Array(chosen.length)
  {
    const v = [0, 0, 0]
    const x = [0, 0, 0]
    let s = 54321
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647
    for (let j = 0; j < chosen.length; j++) {
      let least = Infinity
      for (let k = 0; k < 400; k++) {
        const u = unit([random() - 0.5, random() - 0.5, random() - 0.5])
        for (let c = 0; c < 3; c++) {
          x[c] = radius[j] * u[c]
          v[c] = random() - 0.5
        }
        const time = radius[j] / fastest + random() * late
        const clock = clockAt(x, v, slow * time)
        if (clock > 0) least = Math.min(least, Math.hypot(v[0], v[1], v[2]) / clock)
      }
      slowest[j] = least < Infinity ? 0.95 * least : 0
    }
  }

  // The texels inside a hole the whole time a light of the march could get there, from their distance at the fastest
  // light to `late` past it (read each quarter of r_s / c): dark in nature, no light asked of them
  const forGood = new Uint8Array(chosen.length * ANGLES)
  {
    const x = [0, 0, 0]
    const inside = time => {
      E.layLightPair(pair, slow * time, rowBuf)
      for (let a = 0; a < 2; a++) {
        if (!(rowBuf[M.PAIR_SIZES + a] > 0)) continue
        if (Math.hypot(x[0] - rowBuf[M.PAIR_PLACES + 3 * a], x[1] - rowBuf[M.PAIR_PLACES + 3 * a + 1], x[2] - rowBuf[M.PAIR_PLACES + 3 * a + 2]) <= rowBuf[M.PAIR_FLOORS + a]) return true
      }
      return false
    }
    for (let j = 0; j < chosen.length; j++) {
      for (let column = 0; column < ANGLES; column++) {
        const t = 3 * (j * ANGLES + column)
        for (let c = 0; c < 3; c++) x[c] = radius[j] * texel[t + c]
        let held = true
        for (let time = radius[j] / fastest; held && time <= radius[j] + late; time += 0.25) held = inside(time)
        forGood[j * ANGLES + column] = held ? 1 : 0
      }
    }
  }

  /**
   * The front over the followed rows from the base sky's triangles `faces` (all by default): each texel's first
   * light, how much later than its distance at c (-1 none), the launch and the crossing it came by; and the rays
   * marched.
   */
  const front = (faces = null, hint = null) => {
    const sky = baseSky(base)
    const firstLight = new Float64Array(chosen.length * ANGLES).fill(-1)
    const openLate = new Float64Array(chosen.length * ANGLES).fill(Infinity)
    let closed = 0
    const seed = new Float64Array(chosen.length * ANGLES * SEED)
    let rays = 0
    let levelNow = 0
    const byLevel = []
    let leaves = 0
    let deepest = 0
    const known = new Map()
    const rayAt = index => {
      if (!known.has(index)) {
        known.set(index, rayOf(sky.points[index]))
        rays++
      }
      return known.get(index)
    }
    const middles = new Map()
    let ids = sky.points.length
    const middle = (a, b, cap) => {
      const key = a.id < b.id ? `${a.id},${b.id}` : `${b.id},${a.id}`
      const kept = middles.get(key)
      if (kept) {
        middles.delete(key)
        if (kept.cap >= cap) return kept
      }
      const ray = rayOf(unit([a.d[0] + b.d[0], a.d[1] + b.d[1], a.d[2] + b.d[2]]), cap)
      ray.id = ids++
      rays++
      byLevel[ray.level = levelNow] = (byLevel[levelNow] ?? 0) + 1
      middles.set(key, ray)
      return ray
    }
    const angleOf = (p, q, r) => {
      const dot = (u, v) => Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1] + u[2] * v[2]))
      return Math.max(Math.acos(dot(p, q)), Math.acos(dot(q, r)), Math.acos(dot(r, p)))
    }
    const L = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
    const landing = (ray, k, into) => {
      into[0] = ray.sorted[5 * k]
      into[1] = ray.sorted[5 * k + 1]
      into[2] = ray.sorted[5 * k + 2]
      return into
    }
    // Whether the ka-th, kb-th and kc-th crossings by row of rays a, b and c, of row j's sphere, are one wavefront's:
    // - the same way, out or in;
    // - landings no farther apart than `spread` radians, or than `stretch` times their launches where no wider than
    //   `widest`;
    // - on a row past the holes' (`nearby`), times no farther apart than the slowest light on the sphere crosses the
    //   landings' chord, and 0.05 r_s / c: a front's time along the sphere changes no faster than light runs. Two rays
    //   past either side of a hole land side by side at times apart, and a time weighted between them stands before
    //   light at c could get there (0.00 r_s / c late where light takes 6.9).
    // By the holes the times are not tested: the slowest light there is the floor's, which says nothing, and on row 20
    // round the close spinning pair face on the test dropped 20 lights of 256 the fine steps find.
    const same = (a, b, c, ka, kb, kc, j, launched) => {
      if (a.sorted[5 * ka + 3] !== b.sorted[5 * kb + 3] || a.sorted[5 * ka + 3] !== c.sorted[5 * kc + 3]) return false
      const landed = angleOf(landing(a, ka, L[0]), landing(b, kb, L[1]), landing(c, kc, L[2]))
      if (landed > spread && (landed > stretch * launched || landed > widest)) return false
      return oneTime(a, b, c, ka, kb, kc, j, landed)
    }
    const oneTime = (a, b, c, ka, kb, kc, j, landed) => {
      const apart = Math.max(a.times[ka], b.times[kb], c.times[kc]) - Math.min(a.times[ka], b.times[kb], c.times[kc])
      return radius[j] <= nearby || !(slowest[j] > 0) || apart <= 2 * radius[j] * Math.sin(0.5 * landed) / slowest[j] + 0.05
    }
    // Whether the triangle's rays cross row j's sphere alike, each crossing one wavefront's
    const alike = (a, b, c, j, launched) => {
      const n = a.count[j]
      if (b.count[j] !== n || c.count[j] !== n) return false
      for (let i = 0; i < n; i++) if (!same(a, b, c, a.start[j] + i, b.start[j] + i, c.start[j] + i, j, launched)) return false
      return true
    }
    // How far the triangle's rays go together: the crossings, in the order of time, its three rays make alike (the
    // same row's sphere, one wavefront's), and of each row how many of them; past the last, `anchor`, the rays part.
    // From there a texel's light gets no sooner than the least time there (less the three's spread in time) and the
    // distance on from the landings (less their spread) at the fastest light
    const together = new Uint16Array(RADII)
    const anchor = { n: 0, place: [0, 0, 0], reach: 0, time: 0 }
    const goTogether = (a, b, c, launched) => {
      together.fill(0, 0, chosen.length)
      const most = Math.min(a.order.length, b.order.length, c.order.length)
      let n = 0
      for (; n < most; n++) {
        const j = a.rowAt[n]
        if (b.rowAt[n] !== j || c.rowAt[n] !== j) break
        if (!same(a, b, c, a.order[n], b.order[n], c.order[n], j, launched)) break
        together[j]++
      }
      anchor.n = n
      if (n === 0) {
        anchor.place[0] = anchor.place[1] = anchor.place[2] = 0
        anchor.reach = 0
        anchor.time = 0
        return
      }
      const j = a.rowAt[n - 1]
      const ka = a.order[n - 1]
      const kb = b.order[n - 1]
      const kc = c.order[n - 1]
      const p = landing(a, ka, L[0])
      for (let k = 0; k < 3; k++) anchor.place[k] = radius[j] * p[k]
      anchor.reach = radius[j] * angleOf(p, landing(b, kb, L[1]), landing(c, kc, L[2]))
      const lo = Math.min(a.times[ka], b.times[kb], c.times[kc])
      anchor.time = lo - (Math.max(a.times[ka], b.times[kb], c.times[kc]) - lo)
    }
    // The least a texel of row j can be late by light of the triangle that crosses its sphere past the anchor
    const leastLate = (j, column) => {
      const t = 3 * (j * ANGLES + column)
      const R = radius[j]
      const gap = Math.hypot(R * texel[t] - anchor.place[0], R * texel[t + 1] - anchor.place[1], R * texel[t + 2] - anchor.place[2])
      return anchor.time + Math.max(gap - anchor.reach, 0) / fastest - R
    }
    // Whether the triangle may still bring some texel of row j light earlier than the one known (the front's own, or
    // the hint's) by more than the echo's bar; a texel inside a hole for the whole run asks none. Where `open`, each
    // texel it may light so is marked with the least it can be late by
    const mayLight = (j, open) => {
      let may = false
      for (let column = 0; column < ANGLES; column++) {
        const o = j * ANGLES + column
        if (forGood[o]) continue
        let known = firstLight[o]
        if (hint && hint[o] >= 0 && (known < 0 || hint[o] < known)) known = hint[o]
        const least = leastLate(j, column)
        if (known >= 0 && least >= known - bar * (radius[j] + known)) continue
        may = true
        if (!open) return true
        if (least < openLate[o]) openLate[o] = least
      }
      return may
    }
    const inverse = new Float64Array(9)
    const step = 2 * Math.PI / ANGLES
    // The texels inside the triangle's landings on each sphere its rays cross alike (only the first `upto`: those the
    // rays make together), lit at the weighted time, the least of all its crossings a texel's first light. Inside: the
    // texel's direction is a sum of the three landings' with weights of one sign, `slack` of the sum below 0 to close
    // the seams halved and unhalved neighbours leave
    const invert = (a, b, c, j, upto = Infinity) => {
      {
        const n = a.count[j]
        if ((b.count[j] !== n || c.count[j] !== n) && upto > n) return
        for (let i = 0; i < Math.min(n, upto); i++) {
          const ka = a.start[j] + i
          const kb = b.start[j] + i
          const kc = c.start[j] + i
          if (a.sorted[5 * ka + 3] !== b.sorted[5 * kb + 3] || a.sorted[5 * ka + 3] !== c.sorted[5 * kc + 3]) continue
          const p = landing(a, ka, L[0])
          const q = landing(b, kb, L[1])
          const r = landing(c, kc, L[2])
          // No landing triangle where spread wider than `rough`: straddling a hole's photon sphere, its flat landings
          // stand over texels its launches do not reach, at times they do not take. Nor are the times of two wavefronts
          // (rays past either side of a hole) weighted together
          const spreadNow = angleOf(p, q, r)
          if (spreadNow > rough || !oneTime(a, b, c, ka, kb, kc, j, spreadNow)) continue
          // The inverse of the matrix whose columns are the three landings
          const c0 = q[1] * r[2] - q[2] * r[1]
          const c1 = q[2] * r[0] - q[0] * r[2]
          const c2 = q[0] * r[1] - q[1] * r[0]
          const det = p[0] * c0 + p[1] * c1 + p[2] * c2
          if (!(Math.abs(det) > 1e-18)) continue
          inverse[0] = c0 / det; inverse[1] = c1 / det; inverse[2] = c2 / det
          inverse[3] = (r[1] * p[2] - r[2] * p[1]) / det; inverse[4] = (r[2] * p[0] - r[0] * p[2]) / det; inverse[5] = (r[0] * p[1] - r[1] * p[0]) / det
          inverse[6] = (p[1] * q[2] - p[2] * q[1]) / det; inverse[7] = (p[2] * q[0] - p[0] * q[2]) / det; inverse[8] = (p[0] * q[1] - p[1] * q[0]) / det
          // The columns the landings' angles round the sheet's normal span
          const fa = Math.atan2(p[1], p[0])
          let fb = Math.atan2(q[1], q[0])
          let fc = Math.atan2(r[1], r[0])
          fb += Math.round((fa - fb) / (2 * Math.PI)) * 2 * Math.PI
          fc += Math.round((fa - fc) / (2 * Math.PI)) * 2 * Math.PI
          const lo = Math.min(fa, fb, fc)
          const hi = Math.max(fa, fb, fc)
          const all = hi - lo > Math.PI
          const from = all ? 0 : Math.floor(lo / step) - 1
          const to = all ? ANGLES - 1 : Math.ceil(hi / step) + 1
          for (let cc = from; cc <= to; cc++) {
            const column = ((cc % ANGLES) + ANGLES) % ANGLES
            const t = 3 * (j * ANGLES + column)
            const tx = texel[t]
            const ty = texel[t + 1]
            const tz = texel[t + 2]
            const wa = c0 / det * tx + c1 / det * ty + c2 / det * tz
            const wb = inverse[3] * tx + inverse[4] * ty + inverse[5] * tz
            const wc = inverse[6] * tx + inverse[7] * ty + inverse[8] * tz
            const sum = wa + wb + wc
            if (!(sum > 0) || wa < -slack * sum || wb < -slack * sum || wc < -slack * sum) continue
            const time = (wa * a.times[ka] + wb * b.times[kb] + wc * c.times[kc]) / sum
            const lateBy = Math.max(time - radius[j], 0)
            const o = j * ANGLES + column
            if (firstLight[o] < 0 || lateBy < firstLight[o]) {
              firstLight[o] = lateBy
              const launch = unit([wa * a.d[0] + wb * b.d[0] + wc * c.d[0], wa * a.d[1] + wb * b.d[1] + wc * c.d[1], wa * a.d[2] + wb * b.d[2] + wc * c.d[2]])
              seed.set([...launch, ...a.d, ...b.d, ...c.d, i], SEED * o)
            }
          }
        }
      }
    }
    // A triangle's rows still to be refined, as far as each row's depth; the rest inverted. Past its depth a row the
    // rays do not cross alike is inverted as far as they go together: a ray that crosses the place's sphere and then
    // meets a hole parts from its neighbours only after the crossing that lights the place (the triangle dropped
    // instead, 12 of the 13 texels of row 20 that the search lights first round the close spinning pair face on stay
    // unlit). It is then halved on while some texel's light could still come from it earlier than the one known, by the
    // holes up to `beyond` halvings more: where they are spent, the texels it could still light so are left open,
    // marked with the least they could be late by
    const refine = (a, b, c, level, pending) => {
      deepest = Math.max(deepest, level)
      const launched = angleOf(a.d, b.d, c.d)
      const rest = []
      let parted = false
      for (const j of pending) {
        const depth = radius[j] <= nearby ? deep : far
        if (alike(a, b, c, j, launched)) {
          leaves++
          invert(a, b, c, j)
        } else if (level < depth) rest.push(j)
        else {
          if (!parted) {
            goTogether(a, b, c, launched)
            parted = true
          }
          if (together[j] > 0) invert(a, b, c, j, together[j])
          if (level < depth + (radius[j] <= nearby ? beyond : 0)) {
            if (mayLight(j, false)) rest.push(j)
            else closed++
          } else if (mayLight(j, true)) {
            leaves++
            invert(a, b, c, j)
          } else closed++
        }
      }
      if (!rest.length) return
      const cap = radius[rest[rest.length - 1]]
      levelNow = level + 1
      const ab = middle(a, b, cap)
      const bc = middle(b, c, cap)
      const ca = middle(c, a, cap)
      refine(a, ab, ca, level + 1, rest)
      refine(b, bc, ab, level + 1, rest)
      refine(c, ca, bc, level + 1, rest)
      refine(ab, bc, ca, level + 1, rest)
    }
    const every = chosen.map((_, j) => j)
    for (const f of faces ?? sky.faces.map((_, k) => k)) {
      const [a, b, c] = sky.faces[f].map(index => {
        const ray = rayAt(index)
        ray.id = index
        return ray
      })
      refine(a, b, c, 0, every)
    }
    return { firstLight, seed, rays, leaves, deepest, byLevel, openLate, closed }
  }

  // Newton's steps from the launch `d` on the `k`-th crossing (from 0) of the sphere of followed row j, to the texel
  // at `column`, at the share `part` of the stride: the launch and how late its light, or null where it lands no
  // nearer than `landed` of the radius in `rounds`
  const newton = (j, column, d, k, part, landed, rounds) => {
    const t = 3 * (j * ANGLES + column)
    const to = [texel[t], texel[t + 1], texel[t + 2]]
    const wide = Math.abs(to[0]) < 0.9
    const e1 = unit(wide ? [0, to[2], -to[1]] : [-to[2], 0, to[0]])
    const e2 = [to[1] * e1[2] - to[2] * e1[1], to[2] * e1[0] - to[0] * e1[2], to[0] * e1[1] - to[1] * e1[0]]
    const shot = launch => {
      const { crossings } = march(launch, part, (row, count) => row === j && count > k)
      for (let i = 0, seen = 0; i < crossings.length / 6; i++) {
        if (crossings[6 * i] !== j) continue
        if (seen++ < k) continue
        const u = [crossings[6 * i + 1], crossings[6 * i + 2], crossings[6 * i + 3]]
        return { off: u[0] * e1[0] + u[1] * e1[1] + u[2] * e1[2], out: u[0] * e2[0] + u[1] * e2[1] + u[2] * e2[2], ahead: u[0] * to[0] + u[1] * to[1] + u[2] * to[2], time: crossings[6 * i + 4] }
      }
      return null
    }
    let launch = unit(d)
    const NUDGE = 1e-7
    for (let round = 0; round < rounds; round++) {
      const here = shot(launch)
      if (!here || here.ahead < 0) return null
      const miss = Math.hypot(here.off, here.out)
      if (miss < landed) return { launch, late: Math.max(here.time - radius[j], 0) }
      const w = Math.abs(launch[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]
      const u = unit([launch[1] * w[2] - launch[2] * w[1], launch[2] * w[0] - launch[0] * w[2], launch[0] * w[1] - launch[1] * w[0]])
      const v = [launch[1] * u[2] - launch[2] * u[1], launch[2] * u[0] - launch[0] * u[2], launch[0] * u[1] - launch[1] * u[0]]
      const byU = shot(unit(launch.map((c, i) => c + NUDGE * u[i])))
      const byV = shot(unit(launch.map((c, i) => c + NUDGE * v[i])))
      if (!byU || !byV) return null
      const offA = (byU.off - here.off) / NUDGE
      const outA = (byU.out - here.out) / NUDGE
      const offB = (byV.off - here.off) / NUDGE
      const outB = (byV.out - here.out) / NUDGE
      const whole = offA * outB - offB * outA
      if (!(Math.abs(whole) > 1e-14)) return null
      let da = -(outB * here.off - offB * here.out) / whole
      let db = -(offA * here.out - outA * here.off) / whole
      const reach = Math.hypot(da, db)
      if (reach > 0.05) {
        da *= 0.05 / reach
        db *= 0.05 / reach
      }
      let part = 1
      let next = null
      for (; part > 1e-3; part *= 0.5) {
        const tried = unit(launch.map((c, i) => c + part * (da * u[i] + db * v[i])))
        const there = shot(tried)
        if (there && there.ahead > 0 && Math.hypot(there.off, there.out) < miss) {
          next = tried
          break
        }
      }
      if (!next) return null
      launch = next
    }
    return null
  }

  /**
   * A texel's light found again in the fine steps, on the `k`-th crossing of row j's sphere, from the launches
   * `seeds` (the front's weighted launch, then its triangle's corners: where the map folds inside the triangle the
   * weighted launch lands off the image and a corner stands on its side of the fold): Newton's steps from each in the
   * front's own steps first, to `coarse` of the radius, each launch they land on then in the fine steps to `landed`;
   * the least light found, -1 none (and the weighted launch in the fine steps alone, where no seed landed in the
   * front's steps: light the coarse steps bend off).
   */
  const polish = (j, column, seeds, k, landed = 1e-9, coarse = 1e-7) => {
    const found = []
    let best = -1
    for (const d of seeds) {
      const near = newton(j, column, d, k, share, coarse, 25)
      if (!near) continue
      const l = near.launch
      if (found.some(f => f[0] * l[0] + f[1] * l[1] + f[2] * l[2] > 1 - 1e-10)) continue
      found.push(l)
      const got = newton(j, column, l, k, fineShare, landed, 12)
      if (got && (best < 0 || got.late < best)) best = got.late
    }
    if (best < 0) {
      const got = newton(j, column, seeds[0], k, fineShare, landed, 25)
      if (got) best = got.late
    }
    return best
  }

  return { rows: chosen, radius, march, front, polish, forGood, fastest, faces: baseSky(base).faces.length }
}
