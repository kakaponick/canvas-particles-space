// Light round a pair of holes followed one ray at a time, back from the camera to the sky or into a hole, and the
// composite's own reading of the same pixel beside it, the texts of its pass (pair_rays_pass.ts) and its lens run in Node.
// scripts/pair_light.mjs makes the table of docs/scene/pair_light.md by it, scripts/laws/pair_sight.mjs a law.
//
// - The ray is the null geodesic of the pair's metric (pairMetric of src/lib/pair_metric.ts) by Hamilton's equations,
//   dX / dl = g^-1 p and dp / dl = d(g U U / 2) / dX, the metric's slopes taken in differences: nothing here reads the
//   engine's own pull of light, nor its Christoffel symbols.
// - A step is Dormand and Prince's of fifth order, as long as its own error allows; the ray is followed again with that
//   error 32 times smaller, its steps half as long, until the place it ends at stands (settled).
// - The camera is one at rest: a pixel's direction is laid on the symmetric root of space's metric there, as the composite
//   takes a lone hole's, so with one hole the two are one law.
// - A pair is followed still, each hole where the picture draws it, or as it turns: every hole at each moment of the
//   ray where the light that shows it left it, its field heard from its retarded moment (turningField).
// Lengths in the main hole's r_s, time in r_s / c.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl, table as glslTable } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

// A ray nearer than this to a hole of 1 r_s never leaves it, the photon sphere being at 1.5
const TAKEN = 1.1
// Where the sky is: what is left of the bend there is under 1e-5 radians for a ray that passes within 60 r_s
const SKY = 3000
const MOST_STEPS = 4000
// Past this a turning pair pulls as one still hole of their mass at their centre: its field there swings by some r_s (v /
// c)^2 / r, a tenth of a pixel, about that, and a ray would take a step for every tenth of each swing
const ONE = 400

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const less = (a, b) => a.map((x, i) => x - b[i])
const unit = v => v.map(x => x / Math.hypot(...v))

// The nearest a distance from each hole is taken: a hair outside its horizon
const horizons = (sizes, spins) => sizes.map((size, a) => 1.0001 * size * (spins ? 0.5 + 0.5 * Math.sqrt(1 - Math.hypot(...spins[a]) ** 2) : 1))
// The least of a hole's radii, in its r_s, a ray may come out from: a hair within the light's circle along its turn, where
// that stands clear of the horizon
function nearestPassing (spin) {
  const a = Math.hypot(...spin)
  return a === 0 ? TAKEN : Math.max(0.98 * (1 + Math.cos(2 / 3 * Math.acos(-a))), 1.03 * (0.5 + 0.5 * Math.sqrt(1 - a * a)))
}

/** A field of two holes that stand still: `first`, `second` their places, `sizes` their r_s */
export function stillField (m, { first, second, sizes }) {
  const { pairRow, pairMetric } = m.pair_metric
  const row = pairRow({ first, second, sizes, floors: sizes.map(size => 1.0001 * size) }, 1)
  const place = new Float64Array(3)
  return {
    still: true,
    sizes,
    metric (X, g) {
      for (let c = 0; c < 3; c++) place[c] = X[1 + c]
      pairMetric(row, place, g)
    },
    holes: (_, out) => { for (let c = 0; c < 6; c++) out[c] = row[c] }
  }
}

/**
 * The field of two holes that circle `centre` at `turn` (a vector, radians in r_s / c), at `first` and `second` at the
 * moment 0. Each hole is heard everywhere from its retarded moment, as the hole moving on evenly from where it stood then
 * (the Lienard-Wiechert potentials of the linear field, whose slopes hold its acceleration's own field); the terms the two
 * share take the line between them as it stood at those moments, by each hole's nearness. The near zone's row joined to
 * that one over half c / turn to c / turn is no field to take slopes of: the join itself bends light by 10 to 50 pixels
 * where it lies across the rays, round equal holes at Distances 2 to 4.
 * `spins`: each hole's, chi along its axis, Kerr's field then its own.
 */
export function turningField (m, { first, second, centre, sizes, turn, spins }) {
  const R = m.pair_metric
  const row = R.pairRow({ first, second, sizes, spins, floors: horizons(sizes, spins) }, 1)
  const speed = Math.hypot(...turn)
  const axis = turn.map(c => c / speed)
  // Each hole from the centre at the moment 0, and a quarter of a turn on
  const from = [first, second].map(place => less(place, centre))
  const on = from.map(place => cross(axis, place))
  const place = new Float64Array(3)
  const away = [0, 0]
  const line = (when, by) => {
    const cos = Math.cos(speed * when)
    const sin = Math.sin(speed * when)
    for (let c = 0; c < 3; c++) {
      const [round, ahead] = [from[1][c] - from[0][c], on[1][c] - on[0][c]]
      row[R.PAIR_APART + c] += by * (round * cos + ahead * sin)
      row[R.PAIR_APART_RATE + c] += by * speed * (ahead * cos - round * sin)
    }
  }
  return {
    still: false,
    far: stillField(m, { first: centre, second: [0, 0, 1e9], sizes: [sizes[0] + sizes[1], 1e-12] }),
    // The whole field turns as one piece, so light keeps p_t + p . (turn x (x - centre)): its energy is read off that
    turn,
    centre,
    sizes,
    taken: spins && spins.map(nearestPassing),
    metric (X, g) {
      for (let c = 0; c < 3; c++) place[c] = X[1 + c]
      for (const a of [0, 1]) {
        let delay = 0
        // Newton's steps on the delay, from none: it grows by less than light's own speed however the hole turns
        for (let round = 0; round < 30; round++) {
          const cos = Math.cos(speed * (X[0] - delay))
          const sin = Math.sin(speed * (X[0] - delay))
          let square = 0
          let along = 0
          for (let c = 0; c < 3; c++) {
            const at = from[a][c] * cos + on[a][c] * sin
            const v = speed * (on[a][c] * cos - from[a][c] * sin)
            const e = place[c] - centre[c] - at
            square += e * e
            along += e * v
            row[R.PAIR_PLACES + 3 * a + c] = centre[c] + at + delay * v
            row[R.PAIR_SPEEDS + 3 * a + c] = v
          }
          const there = Math.sqrt(square)
          const miss = (delay - there) / (1 - along / there)
          if (Math.abs(miss) < 1e-13 * (1 + there)) break
          delay -= miss
        }
        away[a] = delay
      }
      row.fill(0, R.PAIR_APART, R.PAIR_APART_RATE + 3)
      const nearer = away[1] ** 2 / (away[0] ** 2 + away[1] ** 2)
      line(X[0] - away[0], nearer)
      line(X[0] - away[1], 1 - nearer)
      R.pairMetric(row, place, g)
    },
    holes (time, out) {
      const cos = Math.cos(speed * time)
      const sin = Math.sin(speed * time)
      for (let c = 0; c < 6; c++) {
        const a = c < 3 ? 0 : 1
        out[c] = centre[c % 3] + from[a][c % 3] * cos + on[a][c % 3] * sin
      }
    }
  }
}

/**
 * The field of a pair as a blast's echo is lit through it (LIGHT_PAIR of blast_echo_moving.ts): on its circle or by its
 * clock, through closing, precession and merger. Each hole is heard from its retarded moment, solved to the last digit,
 * the two until the merger's news has come from their centre, moving on evenly past the last moment they are kept at, the
 * one they leave from then on. The time of its metric is
 * the light's own, the pair standing Light Crossing times it on. `news` false: the merger's never comes, and the two move
 * on evenly past it.
 */
export function heardField (m, pair, { news = true } = {}) {
  const R = m.pair_metric
  const E = m.blast_echo_moving
  const P = E.LIGHT_PAIR
  const slow = pair[P.slow]
  const merger = m.pair_clock.clockMerger(pair, P.clock)
  const last = merger < Infinity ? merger - Math.max(1e-3, 1e-6 * Math.abs(merger)) : Infinity
  const centre = Array.from(pair.subarray(P.centre, P.centre + 3))
  const row = new Float64Array(R.PAIR_ROW)
  const then = [new Float64Array(R.PAIR_ROW), new Float64Array(R.PAIR_ROW)]
  const place = new Float64Array(3)
  const away = [0, 0]
  return {
    still: false,
    centre,
    sizes: [pair[P.sizes], pair[P.sizes + 1]],
    taken: [0, 3].map(a => nearestPassing(Array.from(pair.subarray(P.spins + a, P.spins + a + 3)))),
    metric (X, g) {
      for (let c = 0; c < 3; c++) place[c] = X[1 + c]
      const time = slow * X[0]
      const off = Math.hypot(...less(place, centre))
      const one = news && time - off >= merger
      for (const a of [0, 1]) {
        let delay = off
        for (let round = 0; round < 40; round++) {
          const asked = time - delay
          const moment = one ? Math.max(asked, merger) : Math.min(asked, last)
          E.layLightPair(pair, moment, then[a])
          if (moment !== asked) for (let c = 0; c < 6; c++) then[a][R.PAIR_PLACES + c] += (asked - moment) * then[a][R.PAIR_SPEEDS + c]
          const e = [0, 1, 2].map(c => place[c] - then[a][R.PAIR_PLACES + 3 * a + c])
          const there = Math.hypot(...e)
          const miss = (delay - there) / (1 - dot(e, then[a].subarray(R.PAIR_SPEEDS + 3 * a, R.PAIR_SPEEDS + 3 * a + 3)) / there)
          delay -= miss
          if (Math.abs(miss) < 1e-13 * (1 + there)) break
        }
        away[a] = delay
        for (let c = 0; c < 3; c++) {
          const v = then[a][R.PAIR_SPEEDS + 3 * a + c]
          row[R.PAIR_PLACES + 3 * a + c] = then[a][R.PAIR_PLACES + 3 * a + c] + delay * v
          row[R.PAIR_SPEEDS + 3 * a + c] = v
          row[R.PAIR_SPIN + 3 * a + c] = then[a][R.PAIR_SPIN + 3 * a + c]
        }
        row[R.PAIR_SIZES + a] = then[a][R.PAIR_SIZES + a]
        row[R.PAIR_FLOORS + a] = then[a][R.PAIR_FLOORS + a]
      }
      row[R.PAIR_LIGHT] = 1
      const nearer = away[1] ** 2 / (away[0] ** 2 + away[1] ** 2)
      for (let c = 0; c < 3; c++) {
        const [one1, one2] = then.map(at => at[R.PAIR_PLACES + 3 + c] - at[R.PAIR_PLACES + c])
        const [run1, run2] = then.map(at => at[R.PAIR_SPEEDS + 3 + c] - at[R.PAIR_SPEEDS + c])
        row[R.PAIR_APART + c] = one ? (c === 0 ? 1 : 0) : nearer * one1 + (1 - nearer) * one2
        row[R.PAIR_APART_RATE + c] = nearer * run1 + (1 - nearer) * run2
      }
      R.pairMetric(row, place, g)
    },
    holes (time, out) {
      const now = E.layLightPair(pair, slow * time, then[0])
      for (let c = 0; c < 6; c++) out[c] = now[c]
    }
  }
}

/**
 * The same two still holes by a metric that shares no term with pairMetric: Brill and Lindquist's space of two holes let
 * go at rest, psi^4 of flat space with psi = 1 + sum of a / r, which solves Einstein's constraint exactly, right up to
 * either horizon, and the lapse of its maximal slice, N psi = 1 - sum of k / r (Laplace's equation), 0 on each throat. By
 * its a and k each hole has its own r_s at its horizon, and far off the lapse is Einstein, Infeld and Hoffmann's.
 * Its coordinates are isotropic: a place of the pair's (Schwarzschild's round each) lies s / 2 nearer each hole, and what
 * the two sets leave between them, r_s^2 over the distance, is a pixel or so at the camera's.
 */
export function punctureField ({ first, second, sizes }) {
  const places = [first, second]
  // The camera, the origin, and each hole laid in the isotropic places, then all counted from the camera
  const moved = (at, but) => places.reduce((sum, hole, a) => {
    if (a === but) return sum
    const from = less(at, hole)
    const long = Math.hypot(...from)
    const nearer = long - 0.5 * (long - 0.5 * sizes[a] + Math.sqrt(long * (long - sizes[a])))
    return less(sum, from.map(c => c * nearer / long))
  }, at)
  const eye = moved([0, 0, 0], -1)
  const at = places.map((hole, a) => less(moved(hole, a), eye))
  const gap = Math.hypot(...less(at[1], at[0]))
  const half = sizes.map(size => 0.25 * size)
  // a (1 + a' / d) = s / 4, and k that puts the lapse's 0 on the throat, a / (1 + a' / d)
  let a = half
  for (let round = 0; round < 50; round++) a = [half[0] / (1 + a[1] / gap), half[1] / (1 + a[0] / gap)]
  const throat = [a[0] / (1 + a[1] / gap), a[1] / (1 + a[0] / gap)]
  let k = throat
  for (let round = 0; round < 50; round++) k = [throat[0] * (1 - k[1] / gap), throat[1] * (1 - k[0] / gap)]
  return {
    still: true,
    // A horizon here is s / 4 wide, the sphere of light 0.933 s
    sizes: sizes.map(size => 0.4 * size),
    metric (X, g) {
      const r = at.map(p => Math.max(Math.hypot(X[1] - p[0], X[2] - p[1], X[3] - p[2]), 1e-3))
      const psi = 1 + a[0] / r[0] + a[1] / r[1]
      const lapse = (1 - k[0] / r[0] - k[1] / r[1]) / psi
      g.fill(0)
      g[0] = -lapse * lapse
      g[4] = g[7] = g[9] = psi ** 4
    },
    holes: (_, out) => { for (let c = 0; c < 6; c++) out[c] = at[c < 3 ? 0 : 1][c % 3] }
  }
}

/** The field of `row(time)`, a row of pair_metric.ts at each moment: a hole that moves evenly, say */
export function rowField (m, sizes, row) {
  const place = new Float64Array(3)
  return {
    still: false,
    sizes,
    metric (X, g) {
      for (let c = 0; c < 3; c++) place[c] = X[1 + c]
      m.pair_metric.pairMetric(row(X[0]), place, g)
    },
    holes (time, out) {
      const now = row(time)
      for (let c = 0; c < 6; c++) out[c] = now[c]
    }
  }
}

// Dormand and Prince's tableau
const A = [[], [1 / 5], [3 / 40, 9 / 40], [44 / 45, -56 / 15, 32 / 9], [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656], [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]]
const OFF = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40]

// The root of a symmetric 3 x 3 near 1, inverted: Denman and Beavers' rounds
function inverseRoot (space) {
  const inverse = a => {
    const c = [cross(a[1], a[2]), cross(a[2], a[0]), cross(a[0], a[1])]
    const whole = dot(a[0], c[0])
    return [0, 1, 2].map(i => [0, 1, 2].map(j => c[j][i] / whole))
  }
  let y = space
  let z = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
  for (let round = 0; round < 12; round++) {
    const [iy, iz] = [inverse(y), inverse(z)]
    const next = y.map((r, i) => r.map((v, j) => 0.5 * (v + iz[i][j])))
    z = z.map((r, i) => r.map((v, j) => 0.5 * (v + iy[i][j])))
    y = next
  }
  return z
}

/** A follower of light in `field` from a camera at rest at the origin at the moment `now` */
export function lightFrom (field, now) {
  const g = new Float64Array(10)
  const near = new Float64Array(6)
  const moved = new Float64Array(4)
  const slopes = field.still || field.turn ? [1, 2, 3] : [0, 1, 2, 3]
  // p . (turn x (x - centre)) of the state `s`
  const swept = s => {
    const { turn, centre } = field
    const [x, y, z] = [s[1] - centre[0], s[2] - centre[1], s[3] - centre[2]]
    return s[5] * (turn[1] * z - turn[2] * y) + s[6] * (turn[2] * x - turn[0] * z) + s[7] * (turn[0] * y - turn[1] * x)
  }
  let kept = 0
  // g U U for U held in `flow`
  const flow = new Float64Array(4)
  const square = X => {
    field.metric(X, g)
    const [t, x, y, z] = flow
    return g[0] * t * t + 2 * t * (g[1] * x + g[2] * y + g[3] * z) + g[4] * x * x + g[7] * y * y + g[9] * z * z + 2 * (g[5] * x * y + g[6] * x * z + g[8] * y * z)
  }
  // How far the state's place is from the nearer hole, in that hole's r_s
  let closest = 0
  const reach = s => {
    field.holes(s[0], near)
    const [one, two] = [0, 1].map(a => Math.hypot(s[1] - near[3 * a], s[2] - near[3 * a + 1], s[3] - near[3 * a + 2]))
    closest = one / field.sizes[0] <= two / field.sizes[1] ? 0 : 1
    return Math.min(one, two)
  }
  const inRadii = s => {
    const far = reach(s)
    const other = Math.hypot(s[1] - near[3 * closest], s[2] - near[3 * closest + 1], s[3] - near[3 * closest + 2])
    return { far, radii: other / field.sizes[closest] }
  }
  // The state is X, then p with its index down
  function rate (s, out, step) {
    if (field.turn) s[4] = kept - swept(s)
    field.metric(s, g)
    const [bx, by, bz] = [g[1], g[2], g[3]]
    const [hxx, hxy, hxz, hyy, hyz, hzz] = [g[4], g[5], g[6], g[7], g[8], g[9]]
    const cxx = hyy * hzz - hyz * hyz
    const cxy = hxz * hyz - hxy * hzz
    const cxz = hxy * hyz - hxz * hyy
    const whole = 1 / (hxx * cxx + hxy * cxy + hxz * cxz)
    const cyy = hxx * hzz - hxz * hxz
    const cyz = hxy * hxz - hxx * hyz
    const czz = hxx * hyy - hxy * hxy
    const solve = (x, y, z) => [(cxx * x + cxy * y + cxz * z) * whole, (cxy * x + cyy * y + cyz * z) * whole, (cxz * x + cyz * y + czz * z) * whole]
    const b = solve(bx, by, bz)
    const lapse = -g[0] + b[0] * bx + b[1] * by + b[2] * bz
    // U^0 = -(p_0 - b . p) / N^2, U^i = h^-1 p - b U^0
    flow[0] = -(s[4] - b[0] * s[5] - b[1] * s[6] - b[2] * s[7]) / lapse
    const q = solve(s[5], s[6], s[7])
    for (let c = 0; c < 3; c++) flow[1 + c] = q[c] - b[c] * flow[0]
    for (let c = 0; c < 4; c++) out[c] = flow[c]
    out[4] = 0
    for (const c of slopes) {
      moved.set(s.subarray(0, 4))
      moved[c] = s[c] + step
      const ahead = square(moved)
      moved[c] = s[c] - step
      out[4 + c] = 0.25 * (ahead - square(moved)) / step
    }
  }
  const start = new Float64Array([now, 0, 0, 0])
  field.metric(start, g)
  const here = Float64Array.from(g)
  const shift = [here[1], here[2], here[3]]
  const space = [[4, 5, 6], [5, 7, 8], [6, 8, 9]].map((r, i) => r.map((at, j) => here[at] - shift[i] * shift[j] / here[0]))
  const root = inverseRoot(space)

  const k = Array.from({ length: 7 }, () => new Float64Array(8))
  const stage = new Float64Array(8)
  const next = new Float64Array(8)
  const counted = { rays: 0, steps: 0, lost: 0 }
  const beyond = field.far ? lightFrom(field.far, 0) : null
  /**
   * The ray seen toward `look` (the camera's right, down and ahead), its steps held to the error `fine`: `dark` 0 for one
   * from the sky, whose direction there is `from`, 1 or 2 for the hole it falls in
   */
  const follow = (look, fine) => sent(launch(look), fine)
  // The four-velocity of the light seen toward `look`, followed back: the camera's own time taken off, and space along
  // the way it is seen
  function launch (look) {
    const way = unit(look)
    const go = root.map(r => dot(r, way))
    return [-1 / Math.sqrt(-here[0]) - dot(shift, go) / here[0], ...go]
  }
  // The same of light that passes the camera at `U`
  const sent = (U, fine = 1e-9) => onward(stateOf(U), fine)
  function stateOf (U) {
    const go = U.slice(1)
    const s = new Float64Array(8)
    s[0] = now
    s[4] = here[0] * U[0] + dot(shift, go)
    for (let i = 0; i < 3; i++) s[5 + i] = shift[i] * U[0] + dot([here[[4, 5, 6][i]], here[[5, 7, 8][i]], here[[6, 8, 9][i]]], go)
    if (field.turn) kept = s[4] + swept(s)
    return s
  }
  /**
   * The light seen toward `look` back to the plane `way` . x = `level` it comes to from below: its `place` there and the
   * `time` it ran, or null where a hole takes it or it never does
   */
  function toPlane (look, way, level, fine = 1e-9) {
    const plane = { way, level, met: null }
    onward(stateOf(launch(look)), fine, plane)
    return plane.met
  }
  // The rest of the way of the light whose state is `s`, or to a `plane` (toPlane)
  function onward (s, fine, plane = null) {
    const above = y => y[1] * plane.way[0] + y[2] * plane.way[1] + y[3] * plane.way[2] - plane.level
    // The step's length that ends on the plane, between two that end below it and past it
    let [low, lowGap, high, highGap] = [0, 0, 0, 0]
    let far = reach(s)
    let h = 0.05 * far
    rate(s, k[0], 1e-4 * far)
    counted.rays++
    for (let step = 0; step < MOST_STEPS; step++) {
      for (let i = 1; i < 7; i++) {
        for (let c = 0; c < 8; c++) {
          let sum = 0
          for (let j = 0; j < i; j++) sum += A[i][j] * k[j][c]
          stage[c] = s[c] + h * sum
        }
        if (i === 6) next.set(stage)
        rate(stage, k[i], 1e-4 * far)
      }
      let placeOff = 0
      let wayOff = 0
      for (let c = 0; c < 8; c++) {
        let sum = 0
        for (let j = 0; j < 7; j++) sum += OFF[j] * k[j][c]
        if (c < 4) placeOff += (h * sum) ** 2
        else wayOff += (h * sum) ** 2
      }
      const off = Math.max(Math.sqrt(placeOff) / far, Math.sqrt(wayOff) / Math.hypot(s[5], s[6], s[7])) / fine
      counted.steps++
      const longer = Math.min(Math.max(0.9 * (off > 0 ? off : 1e-9) ** -0.2, 0.2), 4)
      if (!(off <= 1)) {
        h *= Number.isFinite(off) ? longer : 0.2
        continue
      }
      if (plane) {
        const gap = above(next)
        if (gap >= 0 || high > 0) {
          if (Math.abs(gap) < 1e-9) {
            plane.met = { place: [next[1], next[2], next[3]], time: now - next[0] }
            return null
          }
          if (gap >= 0) [high, highGap] = [h, gap]
          else [low, lowGap] = [h, gap]
          if (low === 0) lowGap = above(s)
          // The secant, held off the bracket's ends, which it nears from one side alone
          h = low + (high - low) * Math.min(Math.max(-lowGap / (highGap - lowGap), 0.02), 0.98)
          continue
        }
      }
      s.set(next)
      k[0].set(k[6])
      const { far: left, radii } = inRadii(s)
      far = left
      if (radii < (field.taken ? field.taken[closest] : TAKEN)) return { dark: closest + 1, from: null, end: s }
      if (beyond && Math.hypot(s[1], s[2], s[3]) > ONE + field.centre[2]) return beyond.taken(s, fine)
      if (plane && Math.hypot(s[1], s[2], s[3]) > SKY) return null
      if (Math.hypot(s[1], s[2], s[3]) > SKY) return { dark: 0, from: unit([k[0][1], k[0][2], k[0][3]]), end: s }
      // No step past half the way to the hole it nears: a stage may not stand inside it
      h = Math.min(h * longer, 0.5 * far)
    }
    counted.lost++
    return { dark: closest + 1, from: null, end: s }
  }
  // Light handed on by another field with its place and momentum: its energy is this field's own for them, still
  function taken (s, fine) {
    field.metric(s, g)
    const [hxx, hxy, hxz, hyy, hyz, hzz] = [g[4], g[5], g[6], g[7], g[8], g[9]]
    const p = [s[5], s[6], s[7]]
    const rows = [[hyy * hzz - hyz * hyz, hxz * hyz - hxy * hzz, hxy * hyz - hxz * hyy], [0, hxx * hzz - hxz * hxz, hxy * hxz - hxx * hyz], [0, 0, hxx * hyy - hxy * hxy]]
    const whole = hxx * rows[0][0] + hxy * rows[0][1] + hxz * rows[0][2]
    let square = 0
    for (let i = 0; i < 3; i++) for (let j = i; j < 3; j++) square += (i === j ? 1 : 2) * rows[i][j] * p[i] * p[j]
    s[4] = Math.sqrt(-g[0] * square / whole)
    return onward(s, fine)
  }
  /**
   * The same, followed with its steps halved (their error a 32nd) until it ends within `still` radians of the ray before:
   * that end, and `off`, how far the last two stood apart. `fine` the first ray's error
   */
  function settled (look, still = 3e-5, fine = 1e-5) {
    let before = follow(look, fine)
    for (let round = 1; ; round++) {
      const ray = follow(look, fine / 32 ** round)
      const same = ray.dark === before.dark
      const off = !same ? Infinity : ray.dark ? 0 : 2 * Math.asin(Math.min(0.5 * Math.hypot(...less(ray.from, before.from)), 1))
      if (off <= still || round === 4) return { ...ray, off, rounds: round }
      before = ray
    }
  }
  return { follow, launch, sent, taken, settled, toPlane, counted }
}

// The composite's main up to where its ray is bent: what it reads the sky along, and which shadow the pixel lies in
const READ = `
    vec3 bentBack = lensBehind > 0.0 ? lensLook : cameraRay(samplePx);
    bentLook = vec4(bentBack, 0.0);
    bentDark = vec4((dist < shadowEdge && pairFreed.x == 0.0) || fallen > 0.0 ? 1.0 : 0.0, u_companion_radius > 0.0 && ((companionDist < companionEdge && pairFreed.y == 0.0) || secondFell > 0.0) ? 1.0 : 0.0, frag);
    bentPlaces = vec4(offset, fromCompanion);
  }`
const reads = new Map()
function bentText (m) {
  const whole = m.composite_shader.compositeVariantSource(m.composite_shader.PAIR_VARIANT)
  const end = whole.lastIndexOf('    vec2 layerPx = layerPoint(samplePx);')
  if (end < 0) throw new Error('the composite\'s main no longer reads its layers after the lens')
  const [version, ...rest] = whole.split('\n')
  const text = `${version}\nuniform vec4 u_fragCoord;\nvec4 bentLook;\nvec4 bentDark;\nvec4 bentPlaces;\n${rest.join('\n').slice(0, end - version.length - 1)}#endif${READ}`
  // (the outlines' texture runs on round, which a table handed here does not)
  const wrapped = text.replace('vec2(around + 0.5 / SHADOW_SAMPLES, row)', 'vec2(fract(around + 0.5 / SHADOW_SAMPLES), row)')
  if (wrapped === text) throw new Error('the composite no longer reads a shadow\'s outline as it did')
  return cutFunction(wrapped.replaceAll('gl_FragCoord', 'u_fragCoord'), 'main', ['bentLook', 'bentDark', 'bentPlaces', 'u_fragCoord']).text
}
const passText = (m, spun, closing, steps) => cutFunction(m.pair_rays_pass.pairRaysFragment(spun, closing, steps).replaceAll('gl_FragCoord', 'u_fragCoord').replace('precision highp int;', 'precision highp int;\nuniform vec4 u_fragCoord;'),
  'main', ['texel', 'u_fragCoord']).text

// The uniforms of the one program of `calls` that was sent `named`, null where none was
function sentTo (calls, named) {
  let program = null
  const sent = new Map()
  for (const [name, args] of calls) {
    if (name === 'useProgram') program = args[0]
    if (!/^uniform\d[fi]v?$/.test(name) || !args[0]?.name) continue
    if (!sent.has(program)) sent.set(program, {})
    const numbers = args.slice(1)
    sent.get(program)[args[0].name.replace(/\[0\]$/, '')] = typeof numbers[0] !== 'number' ? Array.from(numbers[0]) : numbers.length === 1 ? numbers[0] : numbers
  }
  const own = [...sent.values()].filter(one => named in one)
  if (own.length > 1) throw new Error(`${own.length} programs of the frame read ${named}`)
  return own[0] ?? null
}
const uniformsOf = (text, sent) => Object.fromEntries([...text.matchAll(/uniform\s+(?:highp\s+)?(\w+)\s+(\w+)\s*(?:\[[^\]]*\])?\s*;/g)]
  .filter(([, type, name]) => !/sampler/.test(type) && sent[name] !== undefined).map(([, , name]) => [name, sent[name]]))

const WORDS = ['uintBitsToFloat(texel.x)', 'uintBitsToFloat(texel.y)', 'float(texel.z >> 16u)', 'float(texel.z & 65535u)', 'float(texel.w >> 16u)', 'float(texel.w & 65535u)']
const bits = new DataView(new ArrayBuffer(4))
const wordOf = number => {
  bits.setFloat32(0, number)
  return bits.getUint32(0)
}

/**
 * The table of a pair's rays (pair_rays_pass.ts) for the frame that sent `calls`, its own text run: `at(x, y)` the four
 * words of the pixel whose place on the screen is (x, y), counted up, between pixels too; each coarse ray is followed once,
 * when a pixel first asks for it. `counted`: how many pixels were read and how many of them followed a ray of their own
 */
export function raysTable (m, calls, steps) {
  const sent = sentTo(calls, 'u_pairGrid')
  if (!sent) return null
  const spun = calls.some(([name, args]) => name === 'shaderSource' && /pairRayStill/.test(args[1]) && /lightKerr/.test(args[1])) || sent.u_pairRays.slice(32, 35).concat(sent.u_pairRays.slice(36, 39)).some(c => c !== 0)
  // (how fast the pair closes: 0 on a circle, whose program knows no closing)
  const closing = sent.u_pairRays[4 * m.pair_rays_glsl.PAIR_RAYS.ahead + 3] > 0
  const key = `${spun} ${closing} ${JSON.stringify(steps ?? null)}`
  if (!reads.has(key)) reads.set(key, passText(m, spun, closing, steps))
  const text = reads.get(key)
  const uniforms = uniformsOf(text, sent)
  const words = numbers => [wordOf(numbers[0]), wordOf(numbers[1]), numbers[2] * 65536 + numbers[3], numbers[4] * 65536 + numbers[5]]
  const [pixel, eyeX, eyeY] = sent.u_pairGrid.slice(1)
  const coarseRun = readGlsl(text, { uniforms: { ...uniforms, u_pairGrid: [1, pixel, eyeX, eyeY] } })
  const held = new Map()
  const width = 1 << 20
  const data = new Proxy({}, {
    get (_, at) {
      const index = Math.floor(at / 4)
      if (!held.has(index)) held.set(index, words(coarseRun({}, 'main();', WORDS, { u_fragCoord: [index % width + 0.5, Math.floor(index / width) + 0.5, 0, 1] })))
      return held.get(index)[at % 4]
    }
  })
  const run = readGlsl(text, { uniforms: { ...uniforms, u_pairGrid: [0, pixel, eyeX, eyeY], u_pairCoarse: { table: true, width, height: width, depth: 0, data, channels: 4, half: false, words: true } } })
  const counted = { pixels: 0, own: 0 }
  return {
    counted,
    at (x, y) {
      const [ownRay, ...numbers] = run({}, 'main();', ['steps', ...WORDS], { u_fragCoord: [x, y, 0, 1] })
      counted.pixels++
      if (ownRay > 0) counted.own++
      return words(numbers)
    }
  }
}

/**
 * What the composite's own text makes of a pixel of the frame that sent `calls` (stand_in.mjs), its light read off the
 * pass before it (raysTable): the direction it looks along (`look`), the one it reads the sky in (`from`) and whether
 * either hole's shadow covers it (`dark`, by hole). `outlines`: of two holes that spin, their shadows' (kerr_shadow.ts)
 */
export function compositeReads (m, calls, width, height, steps, outlines = null) {
  if (!reads.has('composite')) reads.set('composite', bentText(m))
  const read = reads.get('composite')
  const sent = sentTo(calls, 'u_pairDepth')
  const rays = raysTable(m, calls, steps)
  if (!sent || !rays) throw new Error('the frame draws no pair by its rays')
  let texel = [0, 0, 0, 0]
  const table = { table: true, width: 1 << 20, height: 1 << 20, depth: 0, data: new Proxy({}, { get: (_, at) => texel[at % 4] }), channels: 4, half: false, words: true }
  const shapes = outlines ? { u_shadowShape: glslTable(outlines[0].length, 2, [...outlines[0], ...outlines[1]]) } : {}
  const run = readGlsl(read, { uniforms: { ...uniformsOf(read, sent), ...shapes, u_pairRaysTable: table } })
  const gives = ['bentLook.x', 'bentLook.y', 'bentLook.z', 'bentDark.x', 'bentDark.y', 'bentDark.z', 'bentDark.w']
  const [cx, cy, focal] = sent.u_skyLens
  const reading = (x, y) => {
    texel = rays.at(x, height - y)
    const [lx, ly, lz, one, two, fx, fy] = run({}, 'main();', gives, { u_fragCoord: [x, height - y, 0, 1] })
    return { look: unit([fx - cx, fy - cy, focal]), from: unit([lx, ly, lz]), dark: [one > 0, two > 0] }
  }
  reading.counted = rays.counted
  // Where on the plane square to each hole's direction, pixels from its middle, down counted up, the pixel lies
  reading.placed = (x, y) => {
    texel = rays.at(x, height - y)
    return run({}, 'main();', ['bentPlaces.x', 'bentPlaces.y', 'bentPlaces.z', 'bentPlaces.w'], { u_fragCoord: [x, height - y, 0, 1] })
  }
  reading.holds = (x, y) => x > 0 && y > 0 && x < width && y < height
  return reading
}

// Where on the picture's plane, `focal` 1, the shadow of hole `hole` has its middle in `light`: midway between its edges
// along two lines through `about`
function middleOf (light, hole, about, radius) {
  return [0, 1].map(axis => {
    const [low, high] = [-1, 1].map(way => {
      let [inside, outside] = [0.5 * radius, 1.7 * radius]
      while (outside - inside > 1e-3 * radius) {
        const middle = 0.5 * (inside + outside)
        const look = [...about, 1]
        look[axis] += way * middle
        if (light.follow(look, 1e-5).dark === hole + 1) inside = middle
        else outside = middle
      }
      return way * inside
    })
    return about[axis] + 0.5 * (low + high)
  })
}

/**
 * How much later than along straight lines the light of a pair turning at `rate`, `gap` apart, comes from `depth` off, r_s
 * / c: the moment at which its shadows, face on, lie on those of the same pair standing where straight light would show
 * it. All the light by the holes comes as late, so a frame of the pair as it turns is one of a moment later, which nobody
 * sees; it is no error of the picture
 */
export function latenessOf (m, sizes, gap, rate, depth, laid = turningField) {
  const whole = sizes[0] + sizes[1]
  const centre = [0, 0, depth]
  const places = [[-gap * sizes[1] / whole, 0, depth], [gap * sizes[0] / whole, 0, depth]]
  const field = laid(m, { first: places[0], second: places[1], centre, sizes, turn: [0, 0, rate] })
  const [first, second] = [0, 1].map(hole => straightAt(field, hole, depth))
  const still = lightFrom(stillField(m, { first, second, sizes }), 0)
  const drawn = [first, second]
  const radius = sizes.map(size => 2.6 * size / depth)
  // The shadows stand a little farther from the middle than the holes, by the other's rays
  const about = drawn.map((p, a) => p.slice(0, 2).map(c => c / p[2] * (1 + 0.5 * sizes[1 - a] / Math.max(Math.hypot(p[0], p[1]), 1))))
  const stands = drawn.map((_, hole) => middleOf(still, hole, about[hole], radius[hole]))
  // How far along their circles the shadows are behind, a share of what they go in r_s / c
  const behind = late => {
    const light = lightFrom(field, depth + late)
    let miss = 0
    let square = 0
    for (const hole of [0, 1]) {
      const at = middleOf(light, hole, about[hole], radius[hole])
      const way = [-rate * drawn[hole][1] / depth, rate * drawn[hole][0] / depth]
      miss += (stands[hole][0] - at[0]) * way[0] + (stands[hole][1] - at[1]) * way[1]
      square += way[0] ** 2 + way[1] ** 2
    }
    return miss / square
  }
  // Shapiro's delay by the pair as a whole, near enough for two rounds to end within two hundredths of r_s / c
  let late = 1.1 * whole * Math.log(50 / gap)
  for (let round = 0; round < 2; round++) late += behind(late)
  return late
}

// Where hole `hole` of `field` stood when straight light left it that reaches the camera at `now`, and how fast it moved
function straightAt (field, hole, now, speed = null) {
  const holes = new Float64Array(6)
  let when = 0
  for (let round = 0; round < 60; round++) {
    field.holes(when, holes)
    when = now - Math.hypot(...holes.subarray(3 * hole, 3 * hole + 3))
  }
  const place = Array.from(holes.subarray(3 * hole, 3 * hole + 3))
  if (speed) {
    field.holes(when + 1e-3, holes)
    for (let c = 0; c < 3; c++) speed[c] = (holes[3 * hole + c] - place[c]) / 1e-3
  }
  return place
}

/**
 * The pair of the scene `settings` give, `frames` steps in: the composite's reading of a pixel (`bent`), and light
 * followed round the two as they are drawn, standing still (`still`), and as they turn (`turning`, null for a pair that
 * does not)
 */
export function pairSeen (m, settings, { frames = 3, width = 1920, height = 1080, steps } = {}) {
  const calls = []
  const { scene, input } = sceneOf(m, settings, { width, height, calls, phases: false })
  const stood = []
  // The camera's turn round the point it circles, which the places the step holds know nothing of
  const pose = new Float64Array(m.camera_pose.POSE_SLOTS)
  m.camera_pose.cameraPose((settings.cameraYaw ?? 0) * Math.PI / 180, (settings.cameraPitch ?? 0) * Math.PI / 180, 0, 0, 0, 0, 0, 0, 0, pose)
  const seenFrom = (p, pivot) => [0, 1, 2].map(i => pose[3 * i] * p[0] + pose[3 * i + 1] * p[1] + pose[3 * i + 2] * (p[2] - pivot) + (i === 2 ? pivot : 0))
  for (let frame = 0; frame < frames; frame++) {
    scene.advance(1 / 60, input)
    const { step } = scene.frame
    const perPixel = step.holeDepth / step.focal
    stood.push([[step.holeWorldX, step.holeWorldY, step.holeWorldZ], [step.companionWorldX, step.companionWorldY, step.companionWorldZ]].map(p => seenFrom(p.map(c => c / perPixel), step.focal)))
  }
  const { step, composite } = scene.frame
  const { vanishX, vanishY, focal } = step
  const drawn = [[step.holeX, step.holeY, step.holeFront], [step.companionX, step.companionY, step.companionFront]]
    .map(([x, y, away]) => [(x - vanishX) * away / focal, (y - vanishY) * away / focal, away])
  // The main hole's r_s in the frame's pixels at the depth the camera circles
  const rs = Math.hypot(...drawn[0]) * composite.traceU
  const sizes = [1, Math.hypot(...drawn[1]) * composite.companionTraceU / rs]
  const [first, second] = drawn.map(p => p.map(c => c / rs))
  const still = lightFrom(stillField(m, { first, second, sizes }), 0)
  // The circle: what the frame before leaves of the line between them
  const [before, now] = stood.slice(-2).map(([a, b]) => less(b, a))
  const axis = cross(before, now)
  const angle = Math.atan2(Math.hypot(...axis), dot(before, now))
  // The camera's moment, light having left the depth it circles at 0
  const pivot = focal / rs
  let turning = null
  let missed = 0
  let late = 0
  let laid = null
  const speeds = [[0, 0, 0], [0, 0, 0]]
  if (angle > 1e-9) {
    const at = stood.at(-1).map(p => p.map(c => c / rs))
    const centre = at[0].map((c, i) => (c * sizes[0] + at[1][i] * sizes[1]) / (sizes[0] + sizes[1]))
    const spun = [8, 9].map(line => Array.from(composite.pairRays.slice(4 * line, 4 * line + 3)))
    const spins = spun.flat().some(chi => chi !== 0) ? spun : undefined
    const field = turningField(m, { first: at[0], second: at[1], centre, sizes, spins, turn: unit(axis).map(c => c * angle * rs / step.light) })
    // Each hole where its straight light left it, moved as the other's well and motion move it (pair_late.ts), must be the
    // place the frame draws it at
    const straight = [0, 1].map(hole => straightAt(field, hole, pivot, speeds[hole]))
    const moved = [new Float64Array(3), new Float64Array(3)]
    m.pair_late.layPairLate(moved[0], moved[1], straight, speeds, 1, sizes[1], Math.hypot(...less(at[1], at[0])))
    missed = Math.max(...[first, second].map((place, hole) => Math.hypot(...place.map((c, i) => c - straight[hole][i] - moved[hole][i]))))
    late = latenessOf(m, sizes, Math.hypot(...less(at[1], at[0])), angle * rs / step.light, pivot)
    turning = lightFrom(field, pivot + late)
    laid = { first: at[0], second: at[1], centre, spins, axis: unit(axis), rate: angle * rs / step.light, clock: pivot + late }
  }
  // Where the picture has each shadow, through the camera's zoom
  const { cameraZoom: zoom, zoomX, zoomY } = composite
  const shown = [[composite.holeShownX, composite.holeShownY, composite.horizon], [composite.companionShownX, composite.companionShownY, composite.companionRadius]]
    .map(([x, y, radius]) => [zoomX + (x - zoomX) * zoom, zoomY + (y - zoomY) * zoom, radius * zoom])
  return {
    bent: compositeReads(m, calls, width, height, steps, [composite.shadowShape.table, composite.companionShape.table]), still, turning, puncture: lightFrom(punctureField({ first, second, sizes }), 0), missed, focal, zoom, camera: [1 / composite.traceU, 1 / composite.companionTraceU],
    sizes, first, second, laid, late, speeds, speed: angle * rs / step.light * Math.hypot(...less(first, second)), shown, width, height
  }
}

/**
 * The scene of `settings` moved on to `before` r_s / c short of its pair's merger by the pair's own clock, in steps no
 * longer than a frame. A blast is on, whose echo is what `advance` hands that clock for
 */
export function sceneBefore (m, settings, before, { width = 1920, height = 1080, calls = null } = {}) {
  const { scene, input } = sceneOf(m, { blast: 3, ...settings }, { width, height, calls, phases: false })
  const left = () => m.pair_clock.clockMerger(scene.frame.composite.echoClock, 0)
  for (let frame = 0; frame < 2; frame++) scene.advance(1 / 60, input)
  let had = left()
  scene.advance(1e-4, input)
  let pace = (had - left()) / 1e-4
  // By secants short of it: the main hole grows as the shadows meet, and its r_s / c with it
  for (let step = 0; step < 4000 && left() - before > 1e-4; step++) {
    had = left()
    const dt = Math.min((had - before) / pace * (had - before > 0.05 ? 0.5 : 1), 1 / 60)
    scene.advance(dt, input)
    pace = Math.max((had - left()) / dt, 1e-6)
  }
  return { scene, input }
}

/**
 * A pair that closes, `before` r_s / c short of its merger: the composite's reading of a pixel (`bent`), light followed
 * through the pair by its own clock (`clocked`), and the same with the merger's news left out, the two going on evenly
 * past it (`fallen`), as the picture's rays leave it. The holes' sizes are the frame's, which hands the second's to the
 * main one as their shadows meet. `pair` LIGHT_PAIR's, `now` the camera's moment
 */
export function closingSeen (m, settings, before, { width = 1920, height = 1080, steps } = {}) {
  const E = m.blast_echo_moving
  const F = m.blast_echo.ECHO_PAIR_FRAME
  const P = E.LIGHT_PAIR
  const C = m.pair_clock.PAIR_CLOCK
  const R = m.pair_rays_glsl.PAIR_RAYS
  const calls = []
  const { scene } = sceneBefore(m, settings, before, { width, height, calls })
  const c = scene.frame.composite
  const own = (row, at) => c.pairRays[4 * row + at]
  const now = own(R.centre, 3)
  // The clock laid in the camera's frame, as the echo's frame has it
  const sky = [width / 2 + (c.skyVanishX - width / 2) * c.skyCenter, height / 2 + (c.skyVanishY - height / 2) * c.skyCenter, Math.max(width, height) / 2]
  const toward = (x, y) => unit([x - sky[0], y - sky[1], sky[2]])
  const frame = new Float64Array(F.length)
  m.blast_echo.echoPairFrame(frame, ...toward(c.echoMainX, c.echoMainY), c.echoMainFar, c.echoMainSize, ...toward(c.echoSecondX, c.echoSecondY), c.echoSecondFar, c.echoSecondSize, c.echoDepth)
  E.echoMovingFrame(frame, c.echoTurnX, c.echoTurnY, c.echoTurnZ, 1, c.echoFirstSpinX, c.echoFirstSpinY, c.echoFirstSpinZ, c.echoSecondSpinX, c.echoSecondSpinY, c.echoSecondSpinZ, 0, c.echoClock, now)
  const pair = E.frameLightPair(new Float64Array(P.length), frame)
  // and its lengths in the pass's r_s, its holes the pass's
  const by = (own(R.holes, 1) - own(R.holes, 0)) / Math.hypot(...[0, 1, 2].map(k => pair[P.second + k] - pair[P.first + k]))
  const at = P.clock
  pair[at + C.closing] *= by ** 3
  pair[at + C.kepler] *= Math.sqrt(by)
  for (const key of ['merger', 'gap', 'floor', 'meet', 'mergedSize']) pair[at + C[key]] *= by
  pair[at + C.precess] = 0
  pair[P.sizes] = 1
  pair[P.sizes + 1] = own(R.holes, 3)
  for (let k = 0; k < 3; k++) {
    pair[at + C.mergedAt + k] *= by
    pair[P.centre + k] = own(R.centre, k)
    pair[P.first + k] = own(R.centre, k) + own(R.holes, 0) * own(R.across, k)
    pair[P.second + k] = own(R.centre, k) + own(R.holes, 1) * own(R.across, k)
    for (const a of [0, 1]) pair[at + C.spins + 3 * a + k] = pair[P.spins + 3 * a + k] = own(R.spins + a, k)
  }
  const outlines = [c.shadowShape?.table, c.companionShape?.table]
  return {
    composite: c, pair, now, left: m.pair_clock.clockMerger(pair, at), width, height, focal: scene.frame.step.focal, zoom: c.cameraZoom,
    bent: compositeReads(m, lastRays(calls), width, height, steps, outlines.every(Boolean) ? outlines : null),
    clocked: lightFrom(heardField(m, pair), now), fallen: lightFrom(heardField(m, pair, { news: false }), now)
  }
}

// `calls` less the uniforms of every program of the pair's rays but the last one drawn: the pass takes another where the
// pair, as it merges, spins
export function lastRays (calls) {
  const programs = []
  let program = null
  for (const [name, args] of calls) {
    if (name === 'useProgram') program = args[0]
    programs.push(program)
  }
  const reads = calls.flatMap(([name, args], i) => (name.startsWith('uniform') && args[0]?.name === 'u_pairGrid' ? [programs[i]] : []))
  const spare = new Set(reads.filter(one => one !== reads.at(-1)))
  return calls.filter(([name], i) => !(name.startsWith('uniform') && spare.has(programs[i])))
}

const apart = (a, b) => 2 * Math.asin(Math.min(0.5 * Math.hypot(...less(a, b)), 1))

// The steps the light of a pixel is moved in from the place the composite reads to the light's own
const FOLLOWED = 8
// and the angle under which one step is enough
const CLOSE = 0.01
/**
 * How far on the picture, pixels, the composite shows what the light seen at (x, y) comes `from`: that image followed as
 * its place in the sky goes from what the composite reads there to `from`, by Newton's steps. null where the image is lost
 * on the way, under a shadow or where two of them meet
 */
export function movedOnPicture (bent, x, y, from) {
  const start = bent(x, y).from
  let at = [x, y]
  let turned = 0
  const parts = apart(start, from) < CLOSE ? 1 : FOLLOWED
  for (let part = 1; part <= parts; part++) {
    const aim = unit(start.map((c, i) => c + (from[i] - c) * part / parts))
    const side = unit(cross(aim, Math.abs(aim[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]))
    const up = cross(aim, side)
    const miss = place => {
      if (!bent.holds(...place)) return null
      const seen = bent(...place)
      return seen.dark[0] || seen.dark[1] || dot(seen.from, aim) < 0 ? null : [dot(seen.from, side), dot(seen.from, up)]
    }
    for (let round = 0; ; round++) {
      const here = miss(at)
      const right = here && miss([at[0] + 0.05, at[1]])
      const down = here && miss([at[0], at[1] + 0.05])
      if (!right || !down || round === 12) return null
      const [a, c] = [(right[0] - here[0]) / 0.05, (right[1] - here[1]) / 0.05]
      const [b, d] = [(down[0] - here[0]) / 0.05, (down[1] - here[1]) / 0.05]
      const whole = a * d - b * c
      // The image turned over: it is another one
      if (!(turned * whole >= 0) || whole === 0) return null
      turned = Math.sign(whole)
      const step = [-(d * here[0] - b * here[1]) / whole, -(a * here[1] - c * here[0]) / whole]
      at = [at[0] + step[0], at[1] + step[1]]
      if (Math.hypot(...step) < 0.02) break
    }
  }
  return Math.hypot(at[0] - x, at[1] - y)
}

/**
 * The sky's error over a grid of the frame, `every` pixels: for each point light of the sky reaches in `light`, how many
 * pixels off the composite shows it (`moved`, movedOnPicture), Infinity where its image is lost; `one` the points dark in
 * one of the two alone; and with `beside`, another follower of the same light, how far apart the two read the sky there,
 * pixels of it (`doubt`)
 */
export function skyOff (seen, light, every, beside = null) {
  const { bent, width, height, focal, zoom } = seen
  const moved = []
  const doubt = []
  let points = 0
  let one = 0
  let settledOff = 0
  for (let y = every / 2; y < height; y += every) {
    for (let x = every / 2; x < width; x += every) {
      points++
      const pixel = bent(x, y)
      const ray = light.settled(pixel.look)
      if (Number.isFinite(ray.off)) settledOff = Math.max(settledOff, ray.off)
      const other = beside && !ray.dark ? beside.follow(pixel.look, 1e-6) : null
      if (other && !other.dark) doubt.push(apart(other.from, ray.from) * focal * zoom)
      const covered = pixel.dark[0] || pixel.dark[1]
      if (ray.dark && covered) continue
      if (ray.dark || covered) one++
      else moved.push(movedOnPicture(bent, x, y, ray.from) ?? Infinity)
    }
  }
  return { points, one, moved, doubt, settledOff }
}

// Pixels past an edge that the other shadow must still cover for the edge to be its own
const HAIR = 3
/**
 * How far each shadow's edge stands off the light's own, pixels along lines from the middle the composite draws it at:
 * `ways` of them round hole `hole`, but those on which the other's shadow meets the edge or the edge is off the frame
 */
export function edgeOff (seen, light, hole, ways) {
  const { bent, shown, width, height } = seen
  const [x0, y0, radius] = shown[hole]
  const own = hole + 1
  const off = []
  for (let way = 0; way < ways; way++) {
    const turn = (way + 0.5) * 2 * Math.PI / ways
    const place = r => [x0 + r * Math.cos(turn), y0 + r * Math.sin(turn)]
    const drawn = r => bent(...place(r)).dark
    const lit = r => light.follow(bent(...place(r)).look, 1e-7).dark
    // Along the line outward from the middle, where the dark of this hole ends
    const ends = (inside, from, to) => {
      let [low, high] = [from, to]
      while (high - low > 0.05) {
        const middle = 0.5 * (low + high)
        if (inside(middle)) low = middle
        else high = middle
      }
      return 0.5 * (low + high)
    }
    if (!drawn(0)[hole]) continue
    let out = 0
    while (drawn(out)[hole] && out < 6 * radius) out += 0.05 * radius
    const edge = ends(r => drawn(r)[hole], out - 0.05 * radius, out)
    const [x, y] = place(edge)
    if (x < 0 || y < 0 || x > width || y > height || drawn(edge + HAIR)[1 - hole]) continue
    // The light's edge, sought from the drawn one outward or inward, no farther than the middle
    let [low, high] = [edge, edge]
    const outward = lit(edge) === own
    for (let reach = 0.25; outward ? lit(high) === own && high < 6 * radius : lit(low) !== own && low > 0; reach = Math.min(2 * reach, 8)) {
      if (outward) [low, high] = [high, high + reach]
      else [low, high] = [Math.max(low - reach, 0), low]
    }
    if (outward ? high >= 6 * radius : lit(low) !== own) {
      off.push(Infinity)
      continue
    }
    const found = ends(r => lit(r) === own, low, high)
    // Along either edge lies a hair of the other shadow's second image; more of it is that shadow's own edge
    if (lit(found + HAIR) === 2 - hole) continue
    off.push(Math.abs(found - edge))
  }
  return off
}
