// A blast's light echo round a pair that moves or spins (src/lib/blast_echo_moving.ts, F16): light on the null
// geodesic of the pair's whole metric (pair_metric.ts), the holes where they stand at the light's own time.
//
// The march's pull is the step's own law in light's limit, held here against the metric's symbols worked out
// in differences (christoffel of pair.mjs); the camera's ray, followed back against light, against the same
// light followed forward; a still pair without spin against F13's own light (blast_echo.ts), which shares no
// line with it; the holes' places along the light's time against the step's (pairHoleAt); the light the search
// takes for a place against every image of the blast there; and the turn `advance` hands the composite pass
// against the pair as the picture shows it turn (stand_in.mjs). The card's text is held to these in the
// mirrors (mirrors/rows.mjs: echoMovingLeg, echoMovingGrain), against the same light followed finely.
import { christoffel, FOUR } from './pair.mjs'
import { sceneOf } from './stand_in.mjs'
import { CARD, readGlsl, table as glslTable } from '../mirrors/glsl_run.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { layTable, SHEET_TABLES } from '../lab/sheet.mjs'
import { SEED, frontOf } from '../lab/sheet_front.mjs'

export default function echo ({ law, waiting }, m) {
  const E = m.blast_echo_moving
  const P = E.LIGHT_PAIR
  const H = E.MOVING_HIT
  const { PAIR_FINE } = m.blast_echo

  // A pair as light meets it: the main hole of r_s 1 and a second of `size`, `gap` r_s apart along x about their
  // centre of mass, turning about z at `turn` times Kepler's rate, their spins `spins`, the light `slow` times
  // slower than the world's
  const pairOf = ({ size = 1, gap = 5.7, turn = 1, spins = [[0, 0, 0], [0, 0, 0]], slow = 1 } = {}) => {
    const pair = new Float64Array(P.length)
    pair[P.first] = -gap * size / (1 + size)
    pair[P.second] = gap / (1 + size)
    pair[P.sizes] = 1
    pair[P.sizes + 1] = size
    pair[P.turn + 2] = turn * Math.sqrt((1 + size) / 2) / gap ** 1.5
    pair[P.slow] = slow
    pair.set(spins[0], P.spins)
    pair.set(spins[1], P.spins + 3)
    return pair
  }
  // The closest pair the scene turns (two holes of Size 1 touching at Orbit Floor: 5.7 r_s apart, a fifth of
  // light's speed each), one of unequal holes, and the closest with both holes spinning off the orbit's axis
  const PAIRS = [
    ['two equal holes 5.7 r_s apart', {}],
    ['a second hole of half the size, 6 r_s off', { size: 0.5, gap: 6 }],
    ['two equal holes 5.7 r_s apart, their spins tilted', { spins: [[0.3, 0.2, 0.8], [0, -0.6, 0.5]] }]
  ]

  // The row light at a place is pulled by (lightRow: each hole as the light hears it, F25) carried `dt` on along its
  // own motion, each hole's place at its velocity, that at its acceleration, that at its rate, and the line between
  // the holes at its rate: the field whose time's slope the march's symbols take
  const carried = (row, dt) => {
    const R = m.pair_metric
    const out = Float64Array.from(row)
    for (let c = 0; c < 6; c++) {
      out[R.PAIR_PLACES + c] += dt * row[R.PAIR_SPEEDS + c]
      out[R.PAIR_SPEEDS + c] += dt * row[R.PAIR_FALLS + c]
      out[R.PAIR_FALLS + c] += dt * row[R.PAIR_JERKS + c]
    }
    if (row[R.PAIR_APART] || row[R.PAIR_APART + 1] || row[R.PAIR_APART + 2]) {
      for (let c = 0; c < 3; c++) out[R.PAIR_APART + c] += dt * row[R.PAIR_APART_RATE + c]
    }
    return out
  }

  law('Light round a pair that moves or spins runs on the null geodesic of the pair\'s metric at Light Crossing 1: the march\'s pull against -Gamma^i_(alpha beta) U^alpha U^beta of pairMetric worked out in differences, each hole as the light at the place hears it (F25: where it stands near the pair, from its retarded moment far off) and carried on along its motion, with light and followed back against it, and its U null', t => {
    const out = new Float64Array(10)
    const pull = [0, 0, 0]
    for (const [name, what] of PAIRS) {
      const pair = pairOf(what)
      let off = 0
      let lit = 0
      let asked = 0
      for (const x of [[3, 3, 0.4], [-6, 2, 1], [8, -1, -2], [0.5, 4, 0.2], [-6.4, 0.3, 0.4], [3.6, -0.1, 0.5], [40, 25, -10]]) {
        const time = 7.1
        const heard = E.lightRow(pair, x, time, new Float64Array(m.pair_metric.PAIR_ROW))
        const metric = X => {
          m.pair_metric.pairMetric(carried(heard, X[0] - time), [X[1], X[2], X[3]], out)
          return [[out[0], out[1], out[2], out[3]], [out[1], out[4], out[5], out[6]], [out[2], out[5], out[7], out[8]], [out[3], out[6], out[8], out[9]]]
        }
        for (const v of [[1, 0, 0], [0.3, -0.9, 0.2], [-0.5, 0.4, 0.7]]) {
          for (const sense of [1, -1]) {
            const clock = E.lightPull(pair, x, v, time, sense, pull)
            // Within a horizon there is no light to ask of
            if (clock < 0) continue
            asked++
            // The light's own four-velocity: forward in time, along v with light and along -v followed back
            const U = [clock, sense * v[0], sense * v[1], sense * v[2]]
            const X = [time, ...x]
            const g = metric(X)
            const G = christoffel(metric, X, 1e-3)
            const geodesic = [1, 2, 3].map(i => -FOUR.reduce((sum, a) => sum + FOUR.reduce((inner, b) => inner + G[i][a][b] * U[a] * U[b], 0), 0))
            off = Math.max(off, Math.hypot(pull[0] - geodesic[0], pull[1] - geodesic[1], pull[2] - geodesic[2]) / Math.hypot(...geodesic))
            lit = Math.max(lit, Math.abs(FOUR.reduce((sum, a) => sum + FOUR.reduce((inner, b) => inner + g[a][b] * U[a] * U[b], 0), 0)) / (clock * clock))
          }
        }
      }
      t.above(`${name}: the places, the headings and the ways asked`, asked, 30)
      t.below(`${name}: the farthest the march's pull lay from the null geodesic's, as a share of it`, off, 1e-6)
      t.below(`${name}: the most g(U, U) of its light, as a share of its clock squared`, lit, 1e-12)
    }
  })

  law('The camera\'s ray is the light\'s own path followed back: light sent from the blast through a turning pair to a sphere, then followed back from there against it, comes back to the blast, having run as long, and finds the pair as it stood', t => {
    const hit = new Float64Array(H.length)
    const back = new Float64Array(H.length)
    for (const [name, what] of PAIRS) {
      // The ray followed back is met at the plane through the blast square to its launch, which is at the
      // blast for light no hole bends far: a launch bent past a radian is left out. At Light Crossing 3, where
      // the holes sweep three times as far round while the light crosses their circle, the launches lie near
      // the orbit's axis, which they leave be
      for (const [slow, launches] of [[1, [[0.2, 0.9, 0.3], [0.3, -0.4, 0.85], [-0.3, 0.8, 0.5], [0.1, -0.3, 0.95]]], [3, [[0.1, -0.3, 0.95], [-0.2, 0.15, 0.97], [0.15, 0.2, 0.96]]]]) {
        const pair = pairOf({ ...what, slow })
        let apart = 0
        let late = 0
        let followed = 0
        for (const v of launches) {
          const state = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], 30, E.MOVING_FINE, hit)
          const length = Math.hypot(...v)
          const heading = Math.hypot(hit[H.heading], hit[H.heading + 1], hit[H.heading + 2])
          if (state <= 0 || (v[0] * hit[H.heading] + v[1] * hit[H.heading + 1] + v[2] * hit[H.heading + 2]) / (length * heading) < Math.cos(1)) continue
          followed++
          const reached = E.movingMarch(pair, hit.subarray(H.place, H.place + 3), hit.subarray(H.heading, H.heading + 3).map(c => -c), slow * hit[H.time], -1,
            v.map(c => -c / length), 0, E.MOVING_FINE, back)
          t.is(`${name}, Light Crossing ${slow}, launched along ${v}: the ray followed back reaches the blast's plane`, reached, 1)
          apart = Math.max(apart, Math.hypot(back[H.place], back[H.place + 1], back[H.place + 2]))
          late = Math.max(late, Math.abs(back[H.time] - hit[H.time]))
        }
        t.above(`${name}, Light Crossing ${slow}: the launches followed out and back`, followed, 1)
        t.below(`${name}, Light Crossing ${slow}: the farthest from the blast the ray followed back ends, r_s`, apart, 1e-4)
        t.below(`${name}, Light Crossing ${slow}: the most its light-time back parts from its light-time out, r_s / c`, late, 1e-4)
      }
    }
  })

  law('Round a pair that stands still and does not spin the moving pair\'s light is the still pair\'s (F13): a grain\'s place, its distance from the blast and how late it is seen lit, and the blast\'s light-time to a place, the two references against each other', t => {
    const { ECHO_PAIR_FRAME, echoPairFrame, echoPairTraced, pairLeg } = m.blast_echo
    const { SHADOW_RADII } = m.units
    const F = ECHO_PAIR_FRAME
    let grains = 0
    let widest = 0
    for (const { size, gap, far } of [{ size: 0.7, gap: 8, far: 28.87 }, { size: 0.8, gap: 4, far: 28.87 }, { size: 1, gap: 2.2, far: 60 }]) {
      const apart = gap * SHADOW_RADII
      const first = [-apart * size / (1 + size), 0, far]
      const second = [apart / (1 + size), 0, far]
      for (const depth of [-5, 0, 5]) {
        const frame = new Float64Array(F.length)
        echoPairFrame(frame, ...first.map(c => c / Math.hypot(...first)), Math.hypot(...first), 1, ...second.map(c => c / Math.hypot(...second)), Math.hypot(...second), size,
          depth * SHADOW_RADII)
        const still = new Float64Array(frame)
        E.echoMovingFrame(frame, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0)
        for (let k = 0; k < 9; k++) widest = Math.max(widest, Math.abs(frame[F.look + k] - still[F.look + k]))
        for (const [ex, ey] of [[-0.9, 0.1], [0.4, 0.05], [0.7, 0.4], [0, 0.6]]) {
          const look = [ex * apart, ey * apart, far]
          const plain = echoPairTraced(still, look)
          const moving = E.echoMovingTraced(frame, look, depth * SHADOW_RADII, 12)
          if (!plain || !moving) {
            t.is(`Size ${size} at ${gap} radii, the sheet ${depth} radii toward the camera, the pixel ${ex}, ${ey} gaps off: both see a grain or neither`, Boolean(moving), Boolean(plain))
            continue
          }
          grains++
          for (let c = 0; c < 5; c++) widest = Math.max(widest, Math.abs(moving[c] - plain[c]))
        }
      }
      // The blast's light-time to places of the holes' plane, behind a hole, beside one and far off
      const d1 = apart * size / (1 + size)
      const d2 = apart / (1 + size)
      const pair = pairOf({ size, gap: apart, turn: 0 })
      for (const [px, py] of [[1.6 * d2, 0.3 * d2], [-2.5 * d1, 0.4 * d1], [0.3 * d2, 2 * d2], [40, 25]]) {
        const plain = pairLeg(d1, d2, 1, size, size / (2 * apart), px, py, PAIR_FINE, { shots: 60, aimed: 1e-6 })
        const moving = E.movingLegFine(pair, px, py * 0.6, py * 0.8)
        widest = Math.max(widest, Math.abs(moving - plain))
      }
    }
    t.above('the grains both references see', grains, 20)
    t.below('the widest gap between the two, in the camera\'s frame, a grain\'s place, its distance, how late it is seen and a place\'s light-time, r_s', widest, 1e-4)
  })

  law('The holes stand along the light\'s time where the step stands them: layLightPair against pairHoleAt, a circle\'s motion about the centre, with its speed, its acceleration and that one\'s rate', t => {
    const { PAIR_PLACES, PAIR_SPEEDS, PAIR_FALLS, PAIR_JERKS, pairHoleAt } = m.pair_metric
    const pair = pairOf({ size: 0.5, gap: 6 })
    // The pair laid off the axes, its centre off the origin
    const turn = [0.3, -0.5, 0.8].map(c => c * 0.07)
    const rate = Math.hypot(...turn)
    const axis = turn.map(c => c / rate)
    const across = [axis[1], -axis[0], 0].map(c => c / Math.hypot(axis[0], axis[1]))
    const centre = [3, -2, 40]
    for (let c = 0; c < 3; c++) {
      pair[P.first + c] = centre[c] - 2 * across[c]
      pair[P.second + c] = centre[c] + 4 * across[c]
      pair[P.centre + c] = centre[c]
      pair[P.turn + c] = turn[c]
    }
    const apart = [0, 1, 2].map(c => pair[P.second + c] - pair[P.first + c])
    const out = new Float64Array(12)
    let widest = 0
    for (const after of [0, 3.3, -8, 40]) {
      const row = E.layLightPair(pair, after, new Float64Array(m.pair_metric.PAIR_ROW))
      for (const [hole, share] of [[0, -1 / 3], [1, 2 / 3]]) {
        pairHoleAt(hole === 0 ? pair.subarray(P.first, P.first + 3) : pair.subarray(P.second, P.second + 3), [0, 0, 0], apart, [...axis, rate], share, -after, out)
        for (let c = 0; c < 3; c++) {
          widest = Math.max(widest, Math.abs(row[PAIR_PLACES + 3 * hole + c] - out[c]), Math.abs(row[PAIR_SPEEDS + 3 * hole + c] - out[3 + c]),
            Math.abs(row[PAIR_FALLS + 3 * hole + c] - out[6 + c]), Math.abs(row[PAIR_JERKS + 3 * hole + c] - out[9 + c]))
        }
      }
    }
    t.below('the widest gap between the two, a hole\'s place, speed, acceleration and its rate', widest, 1e-12)
  })

  // The first of every image of the blast at the place `to`, in the card's steps or `steps`, which shares no line
  // with the search: Newton's method from launches all round the sky, `side` rings of them, the slopes by
  // differences, light left once its heading has turned past `turns`; how much later than its distance at c it gets
  // there, or Infinity where none does
  function skyFirst (pair, to, side = 10, steps = E.MOVING_LEG_CARD, turns = Math.PI) {
    const hit = new Float64Array(H.length)
    const dist = Math.hypot(...to)
    const unit = to.map(c => c / dist)
    // Two directions across the place's, and a launch's miss there with its light's time
    const e1 = cross(unit, Math.abs(unit[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])
    const n1 = Math.hypot(...e1)
    for (let c = 0; c < 3; c++) e1[c] /= n1
    const e2 = cross(unit, e1)
    const shoot = d => {
      if (E.movingMarch(pair, [0, 0, 0], d, 0, 1, [0, 0, 0], dist, steps, hit, turns) <= 0) return null
      const q = [hit[H.place] / dist, hit[H.place + 1] / dist, hit[H.place + 2] / dist]
      if (dot(q, unit) < 0) return null
      const h = [hit[H.heading], hit[H.heading + 1], hit[H.heading + 2]]
      const on = dot(h, [0, 1, 2].map(c => to[c] - hit[H.place + c])) / dot(h, h)
      return { off: dot(q, e1), out: dot(q, e2), late: hit[H.time] + hit[H.clock] * on - dist }
    }
    let first = Infinity
    for (let i = 0; i < side; i++) {
      const polar = Math.PI * (i + 0.5) / side
      const round = Math.max(1, Math.round(2 * side * Math.sin(polar)))
      for (let k = 0; k < round; k++) {
        const turn = 2 * Math.PI * (k + 0.5) / round
        let d = [Math.cos(polar), Math.sin(polar) * Math.cos(turn), Math.sin(polar) * Math.sin(turn)]
        for (let tries = 0; tries < 25; tries++) {
          const here = shoot(d)
          if (!here) break
          const miss = Math.hypot(here.off, here.out)
          if (miss < 1e-7) {
            first = Math.min(first, here.late)
            break
          }
          const u = cross(d, Math.abs(d[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0])
          const nu = Math.hypot(...u)
          for (let c = 0; c < 3; c++) u[c] /= nu
          const w = cross(d, u)
          const NUDGE = 1e-5
          const a = shoot(d.map((c, j) => c + NUDGE * u[j]))
          const b = shoot(d.map((c, j) => c + NUDGE * w[j]))
          if (!a || !b) break
          const offA = (a.off - here.off) / NUDGE
          const outA = (a.out - here.out) / NUDGE
          const offB = (b.off - here.off) / NUDGE
          const outB = (b.out - here.out) / NUDGE
          const whole = offA * outB - offB * outA
          if (Math.abs(whole) < 1e-9) break
          let da = -(outB * here.off - offB * here.out) / whole
          let db = -(offA * here.out - outA * here.off) / whole
          const reach = Math.hypot(da, db)
          if (reach > 0.2) {
            da *= 0.2 / reach
            db *= 0.2 / reach
          }
          // A step into a hole, or one that misses by half as much again, is halved
          let next = null
          for (let share = 1; share > 0.005 && !next; share *= 0.5) {
            const tried = d.map((c, j) => c + share * (da * u[j] + db * w[j]))
            const length = Math.hypot(...tried)
            const there = shoot(tried.map(c => c / length))
            if (there && Math.hypot(there.off, there.out) < 1.5 * miss) next = tried.map(c => c / length)
          }
          if (!next) break
          d = next
        }
      }
    }
    return first
  }

  // Round the pair that closes the hole the blast's light meets has come in from where it stood at the blast: the
  // frame a search aims in, laid along a pole shorter than 1, was skewed, and its light stood up to 0.16 r_s / c off
  // the first image at (30, -4, 2) (F37, 12.12.2026); the frame's pole is a unit direction since. Round the close
  // spinning pair the light at (5, 3, 1) round the far side of the second hole comes 0.87 r_s / c before the light
  // round the place's side, which the search took before F31 (12.12.2026)
  law('The blast\'s light a place is given is the first of the blast to get there: the search\'s light against every image of the blast at the place, found by Newton\'s method from launches all round the sky, behind a moving hole and beside it, round a pair on its circle, one whose holes spin and one that closes and precesses', [
    ['two equal holes 5.7 r_s apart on their circle', () => pairOf(), [[30, -4, 2], [72.9, 24.1, 18.1], [-20.9, 3.3, 2.5]]],
    ['two equal holes 5.7 r_s apart, their spins tilted', () => pairOf({ spins: [[0.3, 0.2, 0.8], [0, -0.6, 0.5]] }), [[5, 3, 1], [30, -4, 2], [10, 10, 10]]],
    ['the closest equal pair at its Orbit Floor, Inspiral 1, the main hole of Spin 0.9 at 100 degrees to the orbit\'s axis', () => closingPair(), [[5, 3, 1], [30, -4, 2], [10, 10, 10]]]
  ], (t, [name, pairNow, places]) => {
    const pair = pairNow()
    for (const to of places) {
      t.near(`${name}, a place ${to} r_s from the blast: how much later than its distance at c the search's light gets there, against the first of every image's`,
        E.movingLeg(pair, to[0], to[1], to[2]), skyFirst(pair, to), 0.01)
    }
  })

  // The sheet's tables of the close spinning pair (F31): its blast 75 r_s from the camera, 25 r_s / c old, the pair
  // edge on with the sheet 13 r_s behind the blast, where places stand within a twentieth of a radian of a hole's
  // direction, and face on with the sheet through the blast, where places stand beside the holes; every sixteenth
  // column and eighth row, offset into the table, the first light from the sky in its rings of 8 (every eighth texel
  // each way held the same: 1 024 texels, the farthest 6.5e-4 off, 325 s of the processor)
  const SPUN = { size: 1, gap: 5.7, slow: 1, spins: [[0.3, 0.2, 0.8], [0, -0.6, 0.5]] }
  const SPUN_TABLES = [['edge on, the sheet 13 r_s behind the blast', 1, -13], ['face on, the sheet through the blast', 0, 0]]
    .flatMap(([name, edge, depth]) => [0, 1, 2, 3].map(part => [`${name}, columns ${part * 64 + 4} to ${part * 64 + 52}`, { edge, depth, columns: [part * 64 + 4, part * 64 + 64] }]))
  law('Round a close pair of spinning holes every texel of the sheet\'s table the blast\'s light reaches is lit at its first light: the search against the first of every image from launches over the whole sky, within the echo\'s bar of 0.02 of the light-time from the blast (F31)', SPUN_TABLES, (t, [name, { edge, depth, columns }]) => {
    const { ECHO_PAIR_FRAME: F, echoPairFrame } = m.blast_echo
    const far = 75
    const first = [-SPUN.gap * SPUN.size / (1 + SPUN.size), 0, far]
    const second = [SPUN.gap / (1 + SPUN.size), 0, far]
    const frame = new Float64Array(F.length)
    echoPairFrame(frame, ...first.map(c => c / Math.hypot(...first)), Math.hypot(...first), 1, ...second.map(c => c / Math.hypot(...second)), Math.hypot(...second), SPUN.size, depth)
    const rate = Math.sqrt((1 + SPUN.size) / 2) / SPUN.gap ** 1.5
    E.echoMovingFrame(frame, 0, edge > 0 ? rate : 0, edge > 0 ? 0 : rate, SPUN.slow, ...SPUN.spins[0], ...SPUN.spins[1], 0)
    const shape = E.echoSheetShape(new Float64Array(E.ECHO_SHEET.length), frame, depth, 25)
    const pair = E.sheetPair(new Float64Array(P.length), shape)
    const at = [0, 0, 0]
    let reached = 0
    let dark = 0
    let widest = 0
    for (let column = columns[0]; column < columns[1]; column += 16) {
      for (let row = 1; row < m.blast_echo.ECHO_TABLE_RADII; row += 8) {
        E.sheetPlace(at, shape, column, row)
        const own = skyFirst(pair, at, 8)
        if (own === Infinity) continue
        reached++
        const got = E.movingLeg(pair, at[0], at[1], at[2])
        if (got < 0) {
          dark++
          continue
        }
        widest = Math.max(widest, Math.abs(got - own) / Math.max(1, Math.hypot(...at) + own))
      }
    }
    t.above(`${name}: texels the blast's light reaches, of 64`, reached, 50)
    t.is(`${name}: of them dark`, dark, 0)
    t.below(`${name}: the farthest one's light-time off the first image's, as a share of the light-time from the blast`, widest, 0.02)
  })

  law('A place of the sheet\'s table is where its texel says: sheetCell reads back the column and the row sheetPlace laid a place at', t => {
    const S = E.ECHO_SHEET
    const shape = new Float64Array(S.length)
    const normal = [0.2, -0.1, 0.97].map(c => c / Math.hypot(0.2, 0.1, 0.97))
    const lean = Math.sqrt(1 - normal[0] * normal[0])
    shape.set(normal, S.normal)
    shape.set([(1 - normal[0] * normal[0]) / lean, -normal[0] * normal[1] / lean, -normal[0] * normal[2] / lean], S.axis)
    shape[S.depth] = 7
    shape[S.r0] = 1.4
    shape[S.span] = Math.log(1 + 512 / 1.4)
    let widest = 0
    const at = [0, 0, 0]
    const cell = [0, 0]
    for (const [column, row] of [[0, 5], [3.3, 60.2], [100, 127], [200.7, 31], [255, 90.5], [128, 1]]) {
      E.sheetPlace(at, shape, column, row)
      // From the blast's foot on the sheet as from the blast: the sheet lies depth toward the camera
      E.sheetCell(cell, shape, at[0], at[1], at[2])
      const turned = ((cell[0] - column) % E.ECHO_SHEET_ANGLES + 1.5 * E.ECHO_SHEET_ANGLES) % E.ECHO_SHEET_ANGLES - 0.5 * E.ECHO_SHEET_ANGLES
      widest = Math.max(widest, Math.abs(turned), Math.abs(cell[1] - row))
    }
    t.below('the widest gap, texels', widest, 1e-9)
  })

  law('The turn advance hands the echo is the pair\'s as the picture shows it turn: about the axis handed, by the angle the rate handed gives over the frames between, in r_s / c of the world\'s light; and a hole\'s spin handed is the lens\'s own', t => {
    // Two holes seen straight on with 3D off, a blast out, the pair turning at Kepler's rate with no inspiral;
    // the line from the main hole to the second on the picture, x right and y down, a frame apart
    const settings = { fieldEnabled: false, threeD: false, cameraFloat: 0, companionSize: 0.7, companionDistance: 8, companionInspiral: 0, blast: 0.4, dustDepth: 2 }
    const { scene, input } = sceneOf(m, settings)
    const lineOf = () => {
      const seen = scene.frame.composite
      return [seen.companionX - seen.holeX, seen.companionY - seen.holeY]
    }
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    const before = lineOf()
    const FRAMES = 12
    for (let frame = 0; frame < FRAMES; frame++) scene.advance(1 / 60, input)
    const after = lineOf()
    const seen = scene.frame.composite
    t.is('the echo is the moving pair\'s', seen.echoMoving, 1)
    // About +z, away from the camera, a turn runs from x toward y, clockwise on a picture whose y runs down
    const turned = Math.atan2(before[0] * after[1] - before[1] * after[0], before[0] * after[0] + before[1] * after[1])
    const rate = Math.hypot(seen.echoTurnX, seen.echoTurnY, seen.echoTurnZ)
    t.above('the pair turns on the picture, radians over the frames', Math.abs(turned), 1e-4)
    t.near('the turn\'s axis handed, along the camera\'s line of sight: its part away from the camera, as a share, by the sign the picture turns with', seen.echoTurnZ / rate, Math.sign(turned), 1e-9)
    // The frames' time in r_s / c of the world's light: the blast's age handed, over the blast's clock
    const elapsed = FRAMES / 60 * seen.echoSince / settings.blast
    t.within('the angle the rate handed turns the pair by over the frames, against the picture\'s', rate * elapsed, Math.abs(turned), 0.002)
    t.near('Light Crossing handed', seen.lightCrossTime, m.particle_store.useParticleStore.getState().lightCrossTime, 0)
    // A spinning main hole, its axis tilted toward the camera's right: the spin handed is the lens's
    const spun = sceneOf(m, { ...settings, blackHoleSpin: 0.6, spinTilt: 90, spinAxis: 90, companionOwnSpin: 0.3, companionSpinTilt: 0 })
    for (let frame = 0; frame < 3; frame++) spun.scene.advance(1 / 60, spun.input)
    const lens = spun.scene.frame.composite
    t.near('the main hole\'s spin handed, chi', Math.hypot(lens.echoFirstSpinX, lens.echoFirstSpinY, lens.echoFirstSpinZ), 0.6, 1e-9)
    t.near('the second hole\'s spin handed, chi', Math.hypot(lens.echoSecondSpinX, lens.echoSecondSpinY, lens.echoSecondSpinZ), 0.3, 1e-9)
    t.near('the second hole\'s spin handed, along the camera\'s line of sight toward the camera (Spin Tilt 0), as a share', -lens.echoSecondSpinZ / 0.3, 1, 1e-6)
  })

  law('The sheet table\'s pass is sent each uniform its text names, by that name, with the pair as it stood at the blast: a uniform sent by another name stays 0 on the card, and the table is traced for no pair and reads 0 everywhere', t => {
    const settings = { fieldEnabled: false, threeD: false, cameraFloat: 0, companionSize: 0.7, companionDistance: 8, companionInspiral: 0, blast: 0.4, dustDepth: 2 }
    const calls = []
    const { scene, input } = sceneOf(m, settings, { calls })
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    const seen = scene.frame.composite
    t.is('the echo is the moving pair\'s', seen.echoMoving, 1)
    // What the stand-in was sent, by the name each uniform's place was asked with (stand_in.mjs)
    const sent = new Map()
    for (const [name, args] of calls) if (name === 'uniform4f' && args[0]?.name) sent.set(args[0].name, args.slice(1))
    const named = [...E.echoSheetFragmentShaderSource.matchAll(/uniform vec4 (u_sheet\w+);/g)].map(found => found[1])
    // Eight of the pair as it stood, and the rows of its clock (F27)
    const owed = 8 + E.SHEET_CLOCK_UNIFORMS.length
    t.is('the uniforms the pass\'s text names', named.length, owed)
    t.is('of them, those sent by their names', named.filter(name => sent.has(name)).length, owed)
    // A pair that neither closes nor turns its plane is laid by its turn alone, its clock sent off: no moments in
    // its table and no merger
    const A = sent.get('u_sheetClockA') ?? [1, 1, 1, 1]
    const B = sent.get('u_sheetClockB') ?? [1, 1, 1, 1]
    t.is('the moments of the clock\'s table sent', A[2] + B[2], 0)
    t.near('the merger sent', (sent.get('u_sheetClockY') ?? [0, 0, 0, 0])[3], 1e30, 1e-6)
    const rate = Math.hypot(seen.echoTurnX, seen.echoTurnY, seen.echoTurnZ)
    const first = sent.get('u_sheetFirst') ?? [0, 0, 0, 0]
    const second = sent.get('u_sheetSecond') ?? [0, 0, 0, 0]
    t.within('the turn\'s rate sent, against the one advance hands', (sent.get('u_sheetTurn') ?? [0, 0, 0, 0])[3], rate, 1e-3)
    t.within('the second hole\'s size sent', (sent.get('u_sheetSizes') ?? [0, 0, 0, 0])[1], seen.echoSecondSize, 1e-3)
    t.within('Light Crossing sent', (sent.get('u_sheetFirstSpin') ?? [0, 0, 0, 0])[3], seen.lightCrossTime, 1e-3)
    t.above('the gap between the holes sent, r_s', Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]), 1)
    t.within('r0 sent, a quarter of the holes\' distances from the blast', (sent.get('u_sheetAxis') ?? [0, 0, 0, 0])[3], 0.25 * (Math.hypot(first[0], first[1], first[2]) + Math.hypot(second[0], second[1], second[2])), 1e-6)
  })

  // Each pair and line of sight a case of its own, run in any process of the run: the grains lit added, the widest
  // gaps the widest of the cases'
  const ROUNDED = [{ size: 1, gap: 5.7, far: 28.9, depth: 0 }, { size: 0.7, gap: 20.8, far: 31, depth: 13 }]
    .flatMap(shape => [[0.0123, -0.0071], [-0.0317, 0.0229], [0.0541, 0.0387]].map(lean => [shape, lean]))
  law('The sheet\'s table is traced for a shape rounded to a ten-thousandth and read at a grain of the frame\'s own sheet: the rounding moves the blast\'s light-time read at the grain, and the blast\'s own to the camera, by under a tenth of the table\'s bar of 0.02 r_s', ROUNDED, ([{ size, gap, far, depth }, [leanX, leanY]]) => {
    const { ECHO_PAIR_FRAME: F, echoPairFrame } = m.blast_echo
    const S = E.ECHO_SHEET
    const exact = new Float64Array(S.length)
    const held = new Float64Array(S.length)
    const pairExact = new Float64Array(P.length)
    const pairHeld = new Float64Array(P.length)
    const grain = [0, 0, 0]
    const read = [0, 0, 0]
    const cell = [0, 0]
    let widest = 0
    let widestHere = 0
    let lit = 0
    // The closest equal pair seen from the default hole's camera with the sheet at the blast, and the default
    // pair's gap with the sheet 13 r_s in front, each 25 r_s / c after its blast, seen along three lines of sight
    // leaned off the frame's own so the rounding falls where it falls; grains from 3 to 70 r_s round the blast
    const seen = ([x, y, z]) => {
      const length = Math.hypot(x + leanX * z, y + leanY * z, z)
      return [(x + leanX * z) / length, (y + leanY * z) / length, z / length, length]
    }
    const first = seen([-gap * size / (1 + size), 0, far])
    const second = seen([gap / (1 + size), 0, far])
    const frame = new Float64Array(F.length)
    echoPairFrame(frame, first[0], first[1], first[2], first[3], 1, second[0], second[1], second[2], second[3], size, depth)
    E.echoMovingFrame(frame, 0, 0, Math.sqrt((1 + size) / 2) / gap ** 1.5, 1, 0, 0, 0, 0, 0, 0, 0)
    E.echoSheetShape(exact, frame, depth, 25, true)
    E.echoSheetShape(held, frame, depth, 25)
    E.sheetPair(pairExact, exact)
    E.sheetPair(pairHeld, held)
    widestHere = Math.max(widestHere, Math.abs(E.sheetHere(held) - E.sheetHere(exact)))
    for (const column of [10.3, 77.7, 150.2, 230.9]) {
      for (const row of [28, 45, 62, 80, 95]) {
        E.sheetPlace(grain, exact, column, row)
        const own = E.movingLegFine(pairExact, grain[0], grain[1], grain[2])
        E.sheetCell(cell, held, grain[0], grain[1], grain[2])
        E.sheetPlace(read, held, cell[0], cell[1])
        const got = E.movingLegFine(pairHeld, read[0], read[1], read[2])
        if (own < 0 || got < 0) continue
        lit++
        widest = Math.max(widest, Math.abs(got - own))
      }
    }
    return { lit, widest, widestHere }
  }, (t, cases) => {
    t.above('grains lit both ways, of 120', cases.reduce((sum, one) => sum + one.lit, 0), 100)
    t.below('the blast\'s light-time read for a grain, off the grain\'s own, r_s / c', Math.max(0, ...cases.map(one => one.widest)), 0.002)
    t.below('the blast\'s own light-time to the camera, off its own, r_s / c', Math.max(0, ...cases.map(one => one.widestHere)), 0.002)
  })

  // The sheet table's passes in 60 frames of a pair with a blast out, the Blast Clock held, or run with the scene
  // where `runs`: each trace clears the table's colour once, four numbers (its depth after, one). The viewport at
  // the table's size counted traces until the blast's light front (F42, 14.12.2026) set it twice a trace
  function sheetTraces (settings, runs = false) {
    const calls = []
    const { scene, input } = sceneOf(m, { companionSize: 0.7, blast: 3, ...settings }, { calls })
    for (let frame = 0; frame < 60; frame++) {
      scene.advance(1 / 60, input)
      if (runs) input.settings.blast += 1 / 60
    }
    if (scene.frame.composite.echoMoving !== 1) return -1
    return calls.filter(([name, args]) => name === 'clearBufferfv' && args[2]?.length === 4).length
  }

  law('The sheet\'s table is traced when its shape moves in the sheet\'s own frame, which a camera turning about itself leaves alone: a pair that stood one way at the blast is traced once under the camera\'s sway, and one whose Blast Clock is held, a blast at another moment each frame, on every frame', t => {
    t.is('traces in 60 frames, a spinning hole\'s pair still (Orbit Speed 0) and the camera still (Hand Float 0)', sheetTraces({ blackHoleSpin: 0.9, companionSpeed: 0, cameraFloat: 0 }), 1)
    t.is('traces in 60 frames, that pair still under the default Hand Float', sheetTraces({ blackHoleSpin: 0.9, companionSpeed: 0 }), 1)
    t.is('traces in 60 frames, a pair turning and the Blast Clock running with the scene, under the default Hand Float', sheetTraces({}, true), 1)
    t.is('traces in 60 frames, that pair turning and the Blast Clock held', sheetTraces({}), 60)
  })

  // The pair at the blast is the clock's (F27): where the main hole's spin turns the orbit's plane (Precession 1,
  // nature's: 5e-5 rad a frame at Spin 0.9), or the waves close the gap (Inspiral 1), every frame's clock takes the
  // pair back to one pair at the blast, which the frame's own axis took to another each frame (11.12.2026)
  law('A pair whose plane its hole\'s spin turns, or whose gap the waves close, stood one way at the blast: with the Blast Clock running with the scene its sheet\'s table is traced once', t => {
    t.is('traces in 60 frames, a pair turning round a main hole of Spin 0.9, the Blast Clock running', sheetTraces({ blackHoleSpin: 0.9 }, true), 1)
    t.is('traces in 60 frames, that pair with the second hole at Spin 0.7 too, the Blast Clock running', sheetTraces({ blackHoleSpin: 0.9, companionOwnSpin: 0.7 }, true), 1)
    t.is('traces in 60 frames, the pair round a main hole of Spin 0.9 at Inspiral 1, the Blast Clock running', sheetTraces({ blackHoleSpin: 0.9, companionInspiral: 1 }, true), 1)
    t.is('traces in 60 frames, a pair without spin at Inspiral 1, the Blast Clock running', sheetTraces({ companionInspiral: 1 }, true), 1)
  })

  // The pair stepped as the scene steps it (stepPair, precessPair, and the plane and each spin carried by its own
  // turn: scene.ts), `perSecond` r_s / c of the world's light a second, the plane as its tilt sets it the scene's
  // own x and y; and the clock (pair_clock.ts) laid from its state after the first step, as advance lays it, in the
  // main hole's r_s and r_s / c
  const C = m.pair_clock.PAIR_CLOCK
  const { SHADOW_RADII } = m.units
  function steppedPair ({ size, distance, closest, inspiral, share, spin1, spin2, speed = 1, perSecond = 39, frames, dt = 1 / 60 }) {
    const { CARRIED, closingSpan, createPair, stepPair, precessPair, carry } = m.companion
    const pair = createPair()
    const plane = new Float64Array(9)
    const spins = new Float64Array(6)
    const states = []
    for (let frame = 0; frame <= frames; frame++) {
      stepPair(pair, size, distance, speed, 0, perSecond, dt, (frame + 1) * dt, closest, inspiral, 0, 0, Math.hypot(...spin1), Math.hypot(...spin2))
      if (share > 0) precessPair(pair, size, speed, perSecond, dt, share, 0, 0, 1, ...spin1, ...spin2)
      carry(pair.carried, CARRIED.plane, 1, 0, 0, plane, 0)
      carry(pair.carried, CARRIED.plane, 0, 1, 0, plane, 3)
      carry(pair.carried, CARRIED.plane, 0, 0, 1, plane, 6)
      carry(pair.carried, CARRIED.first, spin1[0], spin1[1], spin1[2], spins, 0)
      carry(pair.carried, CARRIED.second, spin2[0], spin2[1], spin2[2], spins, 3)
      const at = (x, y) => [0, 1, 2].map(c => (x * plane[c] + y * plane[3 + c]) * SHADOW_RADII)
      states.push({ first: at(pair.mainX, pair.mainY), second: at(pair.companionX, pair.companionY), spins: Array.from(spins), since: pair.since })
      if (frame === 0) {
        const clock = new Float64Array(C.length)
        const gap = pair.gap * SHADOW_RADII
        const closing = pair.closing / perSecond
        clock[C.kepler] = speed * Math.sqrt((1 + size) / 2)
        clock[C.closing] = closing
        clock[C.floor] = pair.floor
        clock[C.top] = pair.top / perSecond
        clock[C.meet] = pair.meet
        clock[C.merger] = closing > 0 ? closingSpan(gap, pair.meet, closing, clock[C.top]) : Infinity
        clock[C.gap] = gap
        const turn = pair.omega < 0 ? -1 : 1
        clock[C.precess] = share > 0 ? 2 * speed * share / 8 : 0
        clock[C.lean] = turn * size * Math.sqrt(2 / (1 + size))
        clock[C.ratio] = size
        clock[C.share] = 1
        for (let c = 0; c < 3; c++) {
          clock[C.own + c] = spins[c]
          clock[C.own + 3 + c] = size * size * spins[3 + c]
          clock[C.base + c] = plane[6 + c]
          clock[C.line + c] = Math.cos(pair.phase) * plane[c] + Math.sin(pair.phase) * plane[3 + c]
        }
        clock.set(spins, C.spins)
        clock[C.mergedSize] = 1 + size
        states.clock = clock
      }
    }
    return states
  }
  // The Orbit Floor that holds two equal holes, their spins none along the orbit, 5.7 r_s apart (orbitFloor)
  const CLOSEST_PAIR = 5.7 / m.companion.orbitFloor(1, 1, 0, 0)
  const CLOCK_PAIRS = [
    ['the closest equal pair at its Orbit Floor, Inspiral 1, the main hole of Spin 0.9 at 100 degrees to the orbit\'s axis', { size: 1, distance: 5.7 / SHADOW_RADII, closest: CLOSEST_PAIR, inspiral: 1, share: 1, spin1: [0.9 * Math.sin(1.745), 0, 0.9 * Math.cos(1.745)], spin2: [0, 0, 0], frames: 150 }],
    ['Size 0.7 at Distance 8 above its floor, Inspiral 300, both holes spinning off the axis', { size: 0.7, distance: 8, closest: 1.1, inspiral: 300, share: 1, spin1: [0.5, -0.6, 0.3], spin2: [0, 0.7, 0], frames: 120 }],
    ['the same pair at Inspiral 0 and Precession 40', { size: 0.7, distance: 8, closest: 1.1, inspiral: 0, share: 40, spin1: [0.5, -0.6, 0.3], spin2: [0, 0.7, 0], frames: 120 }],
    ['the closest equal pair at Inspiral 1 without spin, through its merger', { size: 1, distance: 5.7 / SHADOW_RADII, closest: CLOSEST_PAIR, inspiral: 1, share: 0, spin1: [0, 0, 0], spin2: [0, 0, 0], frames: 240 }]
  ]

  // The first of CLOCK_PAIRS as light meets it: its holes as the scene's first step lays them and its clock
  function closingPair () {
    const states = steppedPair({ ...CLOCK_PAIRS[0][1], frames: 0 })
    const pair = pairOf({ spins: [states[0].spins.slice(0, 3), states[0].spins.slice(3)] })
    pair.set(states[0].first, P.first)
    pair.set(states[0].second, P.second)
    pair.set(states.clock, P.clock)
    return pair
  }

  law('The pair\'s clock that light keeps lays the holes where the scene\'s own steps lay them: Peters\' closing with the phase it turns and the Orbit Floor, the plane carried by the spins\' precession and the spins with it, one hole once the two have merged', CLOCK_PAIRS, (t, [name, pair]) => {
    const states = steppedPair(pair)
    const out = new Float64Array(m.pair_clock.CLOCK_HOLES.length)
    const H = m.pair_clock.CLOCK_HOLES
    let place = 0
    let spin = 0
    let merged = 0
    let one = 0
    for (let frame = 1; frame < states.length; frame++) {
      m.pair_clock.clockHoles(states.clock, 0, 0, 0, 0, 1, pair.size, frame / 60 * 39, out)
      const state = states[frame]
      if (state.since >= 0) {
        merged++
        if (out[H.sizes + 1] === 0) one++
        continue
      }
      for (let h = 0; h < 2; h++) {
        const want = h === 0 ? state.first : state.second
        place = Math.max(place, Math.hypot(out[H.places + 3 * h] - want[0], out[H.places + 3 * h + 1] - want[1], out[H.places + 3 * h + 2] - want[2]))
        spin = Math.max(spin, Math.hypot(...[0, 1, 2].map(c => out[H.spins + 3 * h + c] - state.spins[3 * h + c])))
      }
    }
    t.below(`${name}: a hole's place off the scene's, r_s`, place, 1e-6)
    t.below(`${name}: a hole's spin off the scene's`, spin, 1e-7)
    if (merged > 0) t.is(`${name}: frames past the merger with one hole, of ${merged}`, one, merged)
  })

  law('The holes\' velocity, acceleration and its rate the clock hands light are the rates of the places it lays: against differences of them', CLOCK_PAIRS, (t, [name, pair]) => {
    const states = steppedPair({ ...pair, frames: 0 })
    const { clockHoles, CLOCK_HOLES: H } = m.pair_clock
    const at = tau => Array.from(clockHoles(states.clock, 0, 0, 0, 0, 1, pair.size, tau, new Float64Array(H.length)))
    // Each rate by central differences over a step that leaves the doubles' rounding under a millionth of it
    const steps = [1e-3, 1e-2, 5e-2]
    const worst = [0, 0, 0]
    const scale = [0, 0, 0]
    for (const tau of [0, 7.3, 31]) {
      if (at(tau + 0.2)[H.sizes + 1] === 0) continue
      const near = r => [-2, -1, 0, 1, 2].map(k => at(tau + k * steps[r]))
      const p = [near(0), near(1), near(2)]
      for (let c = 0; c < 6; c++) {
        const rates = [
          (p[0][3][c] - p[0][1][c]) / (2 * steps[0]),
          (p[1][3][c] - 2 * p[1][2][c] + p[1][1][c]) / steps[1] ** 2,
          (p[2][4][c] - 2 * p[2][3][c] + 2 * p[2][1][c] - p[2][0][c]) / (2 * steps[2] ** 3)
        ]
        for (let r = 0; r < 3; r++) {
          const given = p[0][2][[H.speeds, H.falls, H.jerks][r] + c]
          worst[r] = Math.max(worst[r], Math.abs(given - rates[r]))
          scale[r] = Math.max(scale[r], Math.abs(given))
        }
      }
    }
    t.below(`${name}: the velocity off its places' rate, of its largest`, worst[0] / scale[0], 1e-6)
    t.below(`${name}: the acceleration off the velocity's rate, of its largest`, worst[1] / scale[1], 1e-5)
    t.below(`${name}: the acceleration's rate off its rate, of its largest`, worst[2] / scale[2], 1e-4)
  })

  // The closest pair (two holes of Size 1 at their Orbit Floor, 5.7 r_s apart) at Inspiral 1 and 300, the main hole
  // of Spin 0.9 100 degrees off the orbit's axis and precessing, and the same pair at Inspiral 300 with both holes
  // at Spin 0.998 along it, whose horizons meet nearest: at Inspiral 300 Peters' law alone closes such a gap at 5.2 c
  // and 800 c where the horizons meet; each at both ends of Orbit Speed (E50), read off its slider, whose time runs
  // the pair against the world's light
  const { min: speedLeast, max: speedMost } = m.simulation_specs.SIMULATION_SETTING_SPECS.companionSpeed
  const LAST_SECONDS = [speedLeast, speedMost].flatMap(speed => [
    [`the closest pair at Inspiral 1, Spin 0.9 100 degrees off the axis, Orbit Speed ${speed}`, { ...CLOCK_PAIRS[0][1], speed }],
    [`the closest pair at Inspiral 300, Spin 0.9 100 degrees off the axis, Orbit Speed ${speed}`, { ...CLOCK_PAIRS[0][1], inspiral: 300, speed }],
    [`the closest pair at Inspiral 300, both holes at Spin 0.998 along the axis, Orbit Speed ${speed}`, { ...CLOCK_PAIRS[3][1], inspiral: 300, share: 1, spin1: [0, 0, 0.998], spin2: [0, 0, 0.998], speed }]
  ])

  law('No hole of a pair moves at or past light (E42, E50): every hole speed the clock hands light over the last second before the closest pair merges, at Inspiral 1 and 300 and at both ends of Orbit Speed, a hundred thousand moments of it, below light\'s', LAST_SECONDS, (t, [name, pair]) => {
    const states = steppedPair({ ...pair, frames: 0 })
    const { clockHoles, clockMerger, CLOCK_HOLES: H } = m.pair_clock
    const out = new Float64Array(H.length)
    const merger = clockMerger(states.clock, 0)
    // A second of the scene is 39 r_s / c of the world's light
    const from = Math.max(merger - 39, 0)
    let fastest = 0
    for (let k = 0; k < 1e5; k++) {
      clockHoles(states.clock, 0, 0, 0, 0, 1, pair.size, from + (merger - from) * k / 1e5, out)
      fastest = Math.max(fastest, Math.hypot(out[H.speeds], out[H.speeds + 1], out[H.speeds + 2]), Math.hypot(out[H.speeds + 3], out[H.speeds + 4], out[H.speeds + 5]))
    }
    t.above(`${name}: r_s / c to the merger`, merger, 0)
    t.below(`${name}: the fastest hole, in light's speed`, fastest, 1)
  })

  // The clock's table (clockTable of pair_clock.ts), which the card reads where it would work the clock out: its
  // text read by the GLSL model in doubles, the table's own error, and as a card under Direct3D, with a card's
  // floats, against the clock in doubles. The clocks: the scenes the composite is timed in (docs/composite_cost.md;
  // the turning pair's clock is off, its holes on their circle), each over the light its composite's rays follow
  // back, and the stepped pairs above over a run to half an r_s / c before their merger, closer than which a
  // card's float of t_c - t holds the gap's rates to no better than the clock worked out on the card did. Each
  // number of a hole against its largest over the run. Read in doubles the table held the place, the velocity and
  // the acceleration within one of a float's roundings, 2^-24 of themselves, the acceleration's rate within two
  // and the spins within 1.6 (bars of two and four); a card's floats make 1.6 to 144 times that of it (F27,
  // 11.12.2026)
  const CLOCK_SCENES = [
    ['the pair round a main hole of Spin 0.9', { blackHoleSpin: 0.9 }],
    ['that pair with the second hole at Spin 0.7 too', { blackHoleSpin: 0.9, companionOwnSpin: 0.7 }],
    ['the pair at Inspiral 1', { companionInspiral: 1 }]
  ]
  const tableCases = () => [
    ...CLOCK_SCENES.map(([name, settings]) => {
      const { scene, input } = sceneOf(m, { companionSize: 0.7, blast: 3, ...settings })
      for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
      const c = scene.frame.composite
      return [name, { clock: Float64Array.from(c.echoClock), size: 0.7, from: -c.echoSince, to: c.lightCrossTime * c.echoSince + 100 }]
    }),
    ...CLOCK_PAIRS.map(([name, pair]) => [name, { clock: steppedPair({ ...pair, frames: 0 }).clock, size: pair.size, from: -30, to: 400 }])
  ]
  law('The clock\'s table lays the holes where the pair\'s clock does: read between its moments by Hermite\'s quintic, a hole\'s place, velocity and acceleration within two of a float\'s roundings of their own, that one\'s rate and the spins within four, each under what a card\'s floats make of the table', t => {
    const { CLOCK_HOLES: H, CLOCK_SPAN, CLOCK_TABLE, CLOCK_TEXTURE_ROWS, PAIR_CLOCK_GLSL, clockHoles, clockTable, clockTableRows } = m.pair_clock
    const text = ['X', 'Y', 'Z', 'A', 'B'].map(name => `uniform vec4 u_clock${name};`).join('\n') + '\n' + cutFunction(PAIR_CLOCK_GLSL, 'clockHoles').text
    const readers = [['read in doubles', readGlsl(text)], ['in a card\'s floats', readGlsl(text, CARD)]]
    const run = 'vec3 p1; vec3 p2; vec3 v1; vec3 v2; vec3 w1; vec3 w2; vec3 j1; vec3 j2; vec3 s1; vec3 s2; vec2 sizes; ' +
      'clockHoles(u_clockX, u_clockY, u_clockZ, u_clockA, u_clockB, vec3(0.0), vec2(1.0, size), tau, p1, p2, v1, v2, w1, w2, j1, j2, s1, s2, sizes);'
    const gives = ['p1', 'p2', 'v1', 'v2', 'w1', 'w2', 'j1', 'j2', 's1', 's2'].flatMap(name => ['x', 'y', 'z'].map(c => `${name}.${c}`))
    const groups = [['place', H.places], ['velocity', H.speeds], ['acceleration', H.falls], ['acceleration\'s rate', H.jerks], ['spin', H.spins]]
    const block = new Float32Array(CLOCK_TABLE.rows * CLOCK_TABLE.columns * 4)
    const span = new Float64Array(CLOCK_SPAN.length)
    const worst = readers.map(() => groups.map(() => 0))
    let columns = 0
    for (const [name, { clock, size, from, to }] of tableCases()) {
      const used = clockTable(clock, 0, from, to, 0, block, span)
      columns = Math.max(columns, used)
      const whole = new Float32Array(CLOCK_TEXTURE_ROWS * CLOCK_TABLE.columns * 4)
      whole.set(block)
      const sent = clockTableRows(span, new Float64Array(20))
      const uniforms = Object.fromEntries(['X', 'Y', 'Z', 'A', 'B'].map((part, k) => [`u_clock${part}`, Array.from(sent.subarray(4 * k, 4 * k + 4))]))
      uniforms.u_clockTable = glslTable(CLOCK_TABLE.columns, CLOCK_TEXTURE_ROWS, whole, { channels: 4 })
      const merger = span[CLOCK_SPAN.merger]
      const end = Math.min(to, merger - 0.5)
      const taus = Array.from({ length: 160 }, (_, i) => from + (end - from) * (i + 0.37) / 160)
      const want = taus.map(tau => Array.from(clockHoles(clock, 0, 0, 0, 0, 1, size, tau, new Float64Array(H.length))))
      const largest = groups.map(([, at]) => Math.max(...want.flatMap(one => one.slice(at, at + 6).map(Math.abs))))
      readers.forEach(([, read], r) => {
        taus.forEach((tau, i) => {
          const got = read({ size, tau }, run, gives, uniforms)
          groups.forEach(([, at], g) => {
            for (let c = 0; c < 6; c++) {
              const off = Math.abs(got[at + c] - want[i][at + c])
              worst[r][g] = Math.max(worst[r][g], largest[g] > 0 ? off / largest[g] : 0)
            }
          })
        })
      })
      t.above(`${name}: the table's columns`, used, 1)
    }
    // A float's rounding of a number, 2^-24 of it
    const rounding = 2 ** -24
    groups.forEach(([group], g) => {
      t.below(`read in doubles: a hole's ${group} off the clock's, of its largest over the run`, worst[0][g], (g < 3 ? 2 : 4) * rounding)
      t.below(`in a card's floats: a hole's ${group} off the clock's, of its largest over the run`, worst[1][g], [1e-6, 6e-6, 1.3e-5, 2e-5, 7e-7][g])
      t.above(`in a card's floats against read in doubles: the ${group}'s error, how many times over`, worst[1][g] / worst[0][g], 1)
    })
    t.below('the columns the longest table took', columns, CLOCK_TABLE.columns)
  })

  function cross (a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  }
  // The coarse grid of the camera's rays (F30, echoMovingSeen): the bench's two frames round a pair that moves or
  // spins, laid as the renderer lays them from what `advance` hands it, each pixel of windows over the picture read
  // as the composite reads it, the card's text of the read (echoGridBlend) run here on the grid's rays and its own
  // ray followed by the march's twin at the card's share
  const GRID_SCENES = [
    ['round the pair of Size 0.7 at Distance 8 that turns', { blast: 3, companionSize: 0.7 }],
    ['round it with the main hole at Spin 0.9 and the second at 0.7', { blast: 3, companionSize: 0.7, blackHoleSpin: 0.9, companionOwnSpin: 0.7 }]
  ]
  law('The coarse grid of the camera\'s rays round a pair that moves or spins reads a pixel between its rays within the bar of the pixel\'s own ray (0.02 r_s of its place on the sheet and r_s / c of its light-time, echoMovingGrain\'s), and reads dark under a thousandth of the pixels whose own ray meets the sheet', GRID_SCENES, (t, [name, settings]) => {
    const B = m.blast_echo
    const F = B.ECHO_PAIR_FRAME
    const width = 1920
    const height = 1080
    const { scene, input } = sceneOf(m, settings, { width, height })
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    const c = scene.frame.composite
    t.is(`${name}: the echo is the moving pair's`, c.echoMoving, 1)
    // The renderer's frame of the echo (prepareEcho and prepareMovingEcho of particle_renderer.ts): the sky's camera
    // at the picture's middle moved toward its vanishing point, the holes along their directions through it
    const sky = [width / 2 + (c.skyVanishX - width / 2) * c.skyCenter, height / 2 + (c.skyVanishY - height / 2) * c.skyCenter, Math.max(width, height) / 2]
    const toward = (x, y) => {
      const length = Math.hypot(x - sky[0], y - sky[1], sky[2])
      return [(x - sky[0]) / length, (y - sky[1]) / length, sky[2] / length]
    }
    const frame = new Float64Array(F.length)
    B.echoPairFrame(frame, ...toward(c.holeX, c.holeY), c.echoMainFar, c.echoMainSize, ...toward(c.companionX, c.companionY), c.echoSecondFar, c.echoSecondSize, c.echoDepth)
    const lay = here => E.echoMovingFrame(frame, c.echoTurnX, c.echoTurnY, c.echoTurnZ, c.lightCrossTime, c.echoFirstSpinX, c.echoFirstSpinY, c.echoFirstSpinZ,
      c.echoSecondSpinX, c.echoSecondSpinY, c.echoSecondSpinZ, here, c.echoClock)
    lay(0)
    const here = E.sheetHere(E.echoSheetShape(new Float64Array(E.ECHO_SHEET.length), frame, c.echoDepth, c.echoSince))
    lay(here)
    const pair = new Float64Array(P.length)
    E.frameLightPair(pair, frame)
    const hit = new Float64Array(H.length)
    const way = new Float64Array(3)
    // A pixel's ray (echoMovingRay): its place on the sheet and light-time, the time -1 where it meets none, or
    // null where it does not face the sheet
    const ray = (x, y) => {
      const look = [x + 0.5 - sky[0], height - y - 0.5 - sky[1], sky[2]]
      const length = Math.hypot(...look)
      const facing = (look[0] * frame[F.sheet] + look[1] * frame[F.sheet + 1] + look[2] * frame[F.sheet + 2]) / length
      if (facing <= 0) return null
      for (let r = 0; r < 3; r++) way[r] = (look[0] * frame[F.look + r] + look[1] * frame[F.look + 3 + r] + look[2] * frame[F.look + 6 + r]) / length
      const state = E.movingMarch(pair, [0, 0, 0], way, frame[F.slow] * (frame[F.blast + 3] + here), -1, frame.subarray(F.sheet, F.sheet + 3), frame[F.sheet + 3],
        E.MOVING_CAMERA_CARD, hit)
      return state > 0 ? [hit[H.place], hit[H.place + 1], hit[H.place + 2], hit[H.time]] : [0, 0, 0, -1]
    }
    const read = readGlsl(cutFunction(E.ECHO_MOVING_READ_GLSL, 'echoGridBlend', ['echoGridBend']).text)
    const names = Array.from({ length: 12 }, (_, k) => `vec4(r${4 * k}, r${4 * k + 1}, r${4 * k + 2}, r${4 * k + 3})`)
    const run = `vec4 got = echoGridBlend(${names.join(', ')}, vec2(sx, sy));`
    const gives = ['got.x', 'got.y', 'got.z', 'got.w']
    // 80 windows of 16 by 16 pixels over the picture, placed by a fixed sequence, the grid's rays round each
    let seed = 7
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let facing = 0
    let between = 0
    let darkLit = 0
    let place = 0
    let time = 0
    for (let w = 0; w < 80; w++) {
      const x0 = 2 * Math.floor(next() * (width / 2 - 8))
      const y0 = 2 * Math.floor(next() * (height / 2 - 8))
      const grid = new Map()
      // Texel k of the grid, the ray of the pixel 2 (k - 1) each way
      const texel = (kx, ky) => {
        const key = `${kx},${ky}`
        if (!grid.has(key)) grid.set(key, ray(2 * (kx - 1), 2 * (ky - 1)) ?? [0, 0, 0, -1])
        return grid.get(key)
      }
      for (let y = y0; y < y0 + 16; y++) {
        for (let x = x0; x < x0 + 16; x++) {
          const own = ray(x, y)
          if (!own) continue
          facing++
          const kx = Math.floor(x / 2) + 1
          const ky = Math.floor(y / 2) + 1
          const sx = 0.5 * (x - 2 * (kx - 1))
          const sy = 0.5 * (y - 2 * (ky - 1))
          if (sx + sy === 0) continue
          const stencil = [[-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [0, -1], [0, 2], [1, -1], [1, 2]].map(([dx, dy]) => texel(kx + dx, ky + dy))
          const inputs = { sx, sy }
          stencil.forEach((one, k) => one.forEach((value, i) => { inputs[`r${4 * k + i}`] = value }))
          const got = read(inputs, run, gives)
          if (got[3] < -1.5) continue
          if (got[3] < 0) {
            if (own[3] >= 0) darkLit++
            continue
          }
          between++
          if (own[3] < 0) {
            place = Infinity
            continue
          }
          place = Math.max(place, Math.hypot(got[0] - own[0], got[1] - own[1], got[2] - own[2]))
          time = Math.max(time, Math.abs(got[3] - own[3]))
        }
      }
    }
    t.above(`${name}: of the pixels facing the sheet, the share read between the grid's rays`, between / facing, 0.6)
    t.below(`${name}: the farthest a pixel read between the grid's rays stands from its own ray's place, r_s`, place, 0.02)
    t.below(`${name}: and from its own ray's light-time, r_s / c`, time, 0.02)
    t.below(`${name}: the share read dark whose own ray meets the sheet`, darkLit / facing, 0.001)
  })

  // The blast's light front over the sheet (scripts/lab/sheet_front.mjs, F42's reference): round the close spinning
  // pair turning face on with the sheet through the blast (the survey's p2-face), its row 22, 2.5 r_s from the blast
  // by the main hole's circle; its texel 80 a place 1.1 r_s from the main hole's
  // centre as the star exploded, inside a still hole's photon sphere, which the hole leaves as the pair turns, and
  // whose light goes round the hole as it leaves: out past the place's sphere, back in and out again
  const FRONT_TABLE = 'p2-face'
  const FRONT_ROW = 22
  const FRONT_COLUMN = 80
  // Its light as that front found it (13.12.2026: 7.638 r_s / c after its distance at c, in the fine steps from the
  // front's launch at three halvings by the holes; four leave the fine light where it was, and the card's search dark)
  const FRONT_LIGHT = 7.638
  law('Light that goes round a hole lights a place the hole has left: round the close spinning pair turning face on, the blast\'s light front over the sheet lights a texel inside the main hole\'s photon sphere as the star exploded, which the search leaves dark, by light that crosses the place\'s sphere a third time, found again in the fine steps (F42)', t => {
    const { shape, pair } = layTable(m, SHEET_TABLES.find(table => table.name === FRONT_TABLE))
    const front = frontOf(m, pair, shape, { rows: [FRONT_ROW], deep: 3 })
    const { firstLight, seed } = front.front()
    const at = [0, 0, 0]
    E.sheetPlace(at, shape, FRONT_COLUMN, FRONT_ROW)
    const fromHole = Math.hypot(at[0] - pair[P.first], at[1] - pair[P.first + 1], at[2] - pair[P.first + 2])
    const s = seed.subarray(SEED * FRONT_COLUMN, SEED * FRONT_COLUMN + SEED)
    const fine = firstLight[FRONT_COLUMN] >= 0 ? front.polish(0, FRONT_COLUMN, [0, 3, 6, 9].map(k => s.subarray(k, k + 3)), s[12]) : -1
    let lit = 0
    for (let column = 0; column < E.ECHO_SHEET_ANGLES; column++) if (firstLight[column] >= 0) lit++
    t.below('the place\'s distance from the main hole as the star exploded, r_s (a still hole\'s photon sphere 1.5 r_s)', fromHole, 1.5)
    t.is('the crossing of the place\'s sphere its light comes by, from the first', s[12], 2)
    t.within('its light found again in the fine steps, r_s / c after its distance at c', fine, FRONT_LIGHT, 0.01)
    t.above('the row\'s texels the front lights, of 256', lit, 220)
  })
  // The card's table is laid from the front itself (F42 by way B, 14.12.2026: ECHO_FRONT of blast_echo_moving.ts), a
  // fixed sky of launches with no halvings, laid at the lab's thresholds, the search only where it lays no light. Its
  // stand-in here is the reference front with no halving past its base sky (base 7: launches some 0.009 rad apart,
  // the card's 0.012 round the equator), each texel at the weighted time of the triangle that lights it first. Its
  // 327 680 triangles are 32 cases of neighbours, the least light of them the texel's: the sky as one case took
  // 364 s (14.12.2026)
  const FIXED_SKY = { rows: [FRONT_ROW], base: 7, deep: 0, far: 0 }
  const FIXED_PARTS = 32
  waiting('F42', 'The sheet table lights a place the hole has left by the light that goes round the hole: round the close spinning pair turning face on, the blast\'s light front laid on a fixed sky with no halvings, as the card lays the table, lights the texel by the main hole within the echo\'s bar of 0.02 of the light-time from the blast of the 7.638 r_s / c after its distance at c the reference front finds', Array.from({ length: FIXED_PARTS }, (_, k) => k), part => {
    const { shape, pair } = layTable(m, SHEET_TABLES.find(table => table.name === FRONT_TABLE))
    const front = frontOf(m, pair, shape, FIXED_SKY)
    const from = Math.floor(front.faces * part / FIXED_PARTS)
    const to = Math.floor(front.faces * (part + 1) / FIXED_PARTS)
    return front.front(Array.from({ length: to - from }, (_, k) => from + k)).firstLight[FRONT_COLUMN]
  }, (t, parts) => {
    const { shape } = layTable(m, SHEET_TABLES.find(table => table.name === FRONT_TABLE))
    const at = [0, 0, 0]
    E.sheetPlace(at, shape, FRONT_COLUMN, FRONT_ROW)
    const lit = parts.filter(light => light >= 0)
    const got = lit.length > 0 ? Math.min(...lit) : -1
    t.above('the fixed sky\'s light, r_s / c after its distance at c (-1: dark)', got, 0)
    t.below('off the reference front\'s, as a share of the light-time from the blast', Math.abs(got - FRONT_LIGHT) / (Math.hypot(...at) + FRONT_LIGHT), 0.02)
  })

  // Where a hole outruns the blast's light (F26): the closest pair, two equal holes 5.7 r_s apart turning at 0.21 c
  // each, its light slowed so Light Crossing times Orbit Speed times a hole's speed is 10 and 20. A hole passes the
  // light more than once, and a place's first light may come by any crossing of its sphere: the reference's launches
  // over the whole sky in rings of 8, Newton's from each, in steps half the card's share and twice as many as the
  // search's at that outrun, their light followed past half a turn (two whole turns: light that goes round a hole as
  // it passes). Places in the orbit's plane 4 and 12 r_s from the blast every eighth of a turn, and 3 r_s off it
  const OUTRUN_PLACES = [4, 12].flatMap(far => [0, 3].flatMap(lift => Array.from({ length: 8 }, (_, k) => [
    far * Math.cos(Math.PI * (k + 0.5) / 4), far * Math.sin(Math.PI * (k + 0.5) / 4), lift
  ])))
  // A case each outrun and place, their counts added and their widest the widest: the places of
  // an outrun as one case took 348 s (14.12.2026)
  const OUTRUNS = [10, 20]
  const OUTRUN_CASES = OUTRUNS.flatMap(outrun => OUTRUN_PLACES.map((_, part) => [outrun, part]))
  waiting('F26', 'Where a hole outruns the blast\'s light every place the blast\'s light reaches is lit at its first light: round the closest pair, Light Crossing times Orbit Speed times a hole\'s speed 10 and 20, the search against the first of every image from launches over the whole sky followed past half a turn, within the echo\'s bar of 0.02 of the light-time from the blast', OUTRUN_CASES, ([outrun, part]) => {
    const swift = 0.5 * 5.7 / 5.7 ** 1.5
    const pair = pairOf({ slow: outrun / swift })
    const fine = { step: E.MOVING_LEG_CARD.step / 2, steps: 4 * E.MOVING_LEG_CARD.steps * outrun }
    let reached = 0
    let dark = 0
    let widest = 0
    for (const to of [OUTRUN_PLACES[part]]) {
      const own = skyFirst(pair, to, 8, fine, 4 * Math.PI)
      if (own === Infinity) continue
      reached++
      const got = E.movingLeg(pair, to[0], to[1], to[2])
      if (got < 0) {
        dark++
        continue
      }
      widest = Math.max(widest, Math.abs(got - own) / Math.max(1, Math.hypot(...to) + own))
    }
    return { outrun, reached, dark, widest }
  }, (t, parts) => {
    for (const outrun of OUTRUNS) {
      const mine = parts.filter(one => one.outrun === outrun)
      const sum = key => mine.reduce((total, one) => total + one[key], 0)
      t.above(`an outrun of ${outrun}: places the blast's light reaches, of ${OUTRUN_PLACES.length}`, sum('reached'), OUTRUN_PLACES.length / 2)
      t.is(`an outrun of ${outrun}: of them dark`, sum('dark'), 0)
      t.below(`an outrun of ${outrun}: the farthest one's light-time off the first image's, as a share of the light-time from the blast`, Math.max(0, ...mine.map(one => one.widest)), 0.02)
    }
  })

  // The far field of a turning pair (F25): the closest pair, two equal holes 5.7 r_s apart turning at 0.21 c each,
  // its c / Omega 13.6 r_s, light heard from each hole's retarded moment past half of it
  law('Light hears each hole of a turning pair from where it stood at the light\'s retarded moment, |x - X(t - delay)| = delay, past c / Omega of it, as it stands within half of it, and the moment between joins the two without a step (F25): lightRow\'s rounds against the moment solved to the last digit', t => {
    const R = m.pair_metric
    const pair = pairOf()
    const time = 7.1
    const now = E.layLightPair(pair, time, new Float64Array(R.PAIR_ROW))
    let solved = 0
    let rounds = 0
    let heard = 0
    for (const x of [[40, 25, -10], [-300, 120, 60], [5, 900, -200], [14, -9, 3]]) {
      const fine = E.lightRow(pair, x, time, new Float64Array(R.PAIR_ROW), 30)
      const delays = [E.LIGHT_ROW_DELAYS[0], E.LIGHT_ROW_DELAYS[1]]
      E.lightRow(pair, x, time, new Float64Array(R.PAIR_ROW))
      const cardDelays = [E.LIGHT_ROW_DELAYS[0], E.LIGHT_ROW_DELAYS[1]]
      for (let a = 0; a < 2; a++) {
        if (Math.hypot(...[0, 1, 2].map(c => x[c] - now[R.PAIR_PLACES + 3 * a + c])) < 1 / pair[P.turn + 2]) continue
        heard++
        // Past c / Omega the whole retarded moment: the hole there, |x - X(t - delay)| against the delay, and heard
        // at that place carried on at its velocity then for the delay
        const then = E.layLightPair(pair, time - delays[a], new Float64Array(R.PAIR_ROW))
        const place = [0, 1, 2].map(c => then[R.PAIR_PLACES + 3 * a + c])
        solved = Math.max(solved, Math.abs(Math.hypot(x[0] - place[0], x[1] - place[1], x[2] - place[2]) - delays[a]))
        solved = Math.max(solved, ...[0, 1, 2].map(c => Math.abs(fine[R.PAIR_PLACES + 3 * a + c] - place[c] - delays[a] * then[R.PAIR_SPEEDS + 3 * a + c])))
        rounds = Math.max(rounds, Math.abs(cardDelays[a] - delays[a]))
      }
    }
    t.above('places a hole is heard from past c / Omega', heard, 5)
    t.below('the farthest the moment solved stands off its equation, r_s', solved, 1e-9)
    t.below('the farthest the card\'s rounds leave the retarded moment off the one solved, r_s / c: within the ten-thousandth the sheet table\'s shape is rounded to', rounds, 1e-4)
    // Within half c / Omega of both holes the light hears the pair as it stands
    let near = 0
    for (const x of [[2, 1, 0.4], [-3, 2, 1], [1, -2, -2]]) {
      const card = E.lightRow(pair, x, time, new Float64Array(R.PAIR_ROW))
      for (let k = 0; k < R.PAIR_ROW; k++) near = Math.max(near, Math.abs(card[k] - now[k]))
    }
    t.is('the most a row heard within half c / Omega differs from the pair as it stands', near, 0)
    // Along a line out of the pair, 3 to 30 r_s from its centre, a hole heard moves with the place by no more than a
    // few times the place's own step: no step where the moment heard leaves the light's own
    let widest = 0
    let before = null
    for (let k = 0; k <= 3000; k++) {
      const s = 3 + 27 * k / 3000
      const row = E.lightRow(pair, [0.6 * s, 0.7 * s, 0.39 * s], time, new Float64Array(R.PAIR_ROW))
      if (before) {
        for (let c = 0; c < 6; c++) widest = Math.max(widest, Math.abs(row[R.PAIR_PLACES + c] - before[R.PAIR_PLACES + c]) / (27 / 3000))
      }
      before = row
    }
    t.below('the fastest a hole heard moves along the line, per r_s of it', widest, 5)
  })

  // F25's Done when: light from the blast to spheres 50 to 1 000 r_s round the closest pair, at Light Crossing 1 and
  // 3, in the card's steps with the card's rounds of the retarded moment, against the same launches followed in steps
  // forty times finer with the moment solved to the last digit; launches clear of the holes, in and off the orbit's
  // plane and along its axis. A launch's reference is held at twice its fineness (14.12.2026): light both take to the
  // sphere within the bars, or both see the same hole take, settles it, and the card's light does the same. At Light
  // Crossing 3 the holes run at 0.63 of the light: the second takes the launch along 0.3,1,0.1 and the first the launch
  // along -0.4,-0.9,0.3, in both references and the card's steps, light carrying its clock where no root runs forward (lightAt of
  // blast_echo_moving.ts); held at the root's floor, a stage past g_tt's 0 by the second hole stepped the card's light
  // onto the sphere and the references forty and eighty times finer 47 r_s apart
  law('Far from a turning pair the card\'s steps hold the blast\'s light through the field each hole sent at its retarded moment (F25): light from the blast to spheres 50 to 1 000 r_s round the closest pair, at Light Crossing 1 and 3, against the same launch followed in steps forty times finer with the retarded moment solved to the last digit, its light-time within the row\'s bar of 0.01 and its landing within the aim\'s miss of 0.002 of the distance', t => {
    const card = new Float64Array(H.length)
    const fine = new Float64Array(H.length)
    const finer = new Float64Array(H.length)
    const FINER = { step: E.MOVING_FINE.step / 2, steps: 2 * E.MOVING_FINE.steps }
    const launches = [[0.3, 1, 0.1], [-0.4, -0.9, 0.3], [0.2, -0.3, 0.9], [0.05, 0.1, 1], [-0.6, 0.7, -0.4]]
    try {
      for (const slow of [1, 3]) {
        const pair = pairOf({ slow })
        let reached = 0
        let settled = 0
        let late = 0
        let missed = 0
        for (const far of [50, 100, 200, 500, 1000]) {
          for (const v of launches) {
            E.RETARDED.rounds = 30
            const own = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], far, E.MOVING_FINE, fine)
            const twice = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], far, FINER, finer)
            E.RETARDED.rounds = 3
            const got = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], far, E.MOVING_LEG_CARD, card)
            if (own < 0 && twice === own) {
              settled++
              t.is(`Light Crossing ${slow}, ${far} r_s, launched along ${v}: the card's light is taken by the hole that takes the fine light`, got, own)
              continue
            }
            if (own !== 1 || twice !== 1 || Math.abs(finer[H.time] - fine[H.time]) > 0.01 * fine[H.time] ||
              Math.hypot(finer[H.place] - fine[H.place], finer[H.place + 1] - fine[H.place + 1], finer[H.place + 2] - fine[H.place + 2]) > m.blast_echo.ECHO_LEG_AIM * far) continue
            settled++
            reached++
            t.is(`Light Crossing ${slow}, ${far} r_s, launched along ${v}: the card's light gets there`, got, 1)
            late = Math.max(late, Math.abs(card[H.time] - fine[H.time]) / fine[H.time])
            missed = Math.max(missed, Math.hypot(card[H.place] - fine[H.place], card[H.place + 1] - fine[H.place + 1], card[H.place + 2] - fine[H.place + 2]) / far)
          }
        }
        t.above(`Light Crossing ${slow}: launches the fine light settles alike at twice its fineness, of 25`, settled, 20)
        t.above(`Light Crossing ${slow}: of them, those it takes to their sphere`, reached, 10)
        t.below(`Light Crossing ${slow}: the farthest the card's light-time stands off the fine light's, as a share of it`, late, 0.01)
        t.below(`Light Crossing ${slow}: the farthest the card's landing stands off the fine light's, as a share of the distance`, missed, m.blast_echo.ECHO_LEG_AIM)
      }
    } finally {
      E.RETARDED.rounds = 3
    }
  })

  function dot (a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  }
}
