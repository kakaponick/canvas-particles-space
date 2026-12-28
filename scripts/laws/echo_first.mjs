// The first light of a blast on the sheet round a pair that moves or spins (src/lib/blast_echo_moving.ts): the light
// the search takes for a texel of the sheet's table against the first of every image of the blast there, found by
// launches over the whole sky, and against the front of its light laid over the sheet (../lab/sheet_front.mjs).
//
// These take minutes and read the light's own laws alone: nothing here makes the scene or imports a script that does
// (stand_in.mjs), so a change of the scene leaves them kept (laws_kept.mjs). A law of the echo that makes the scene, or
// takes seconds, is echo.mjs's.
import { PAIR_TABLES, layPairTable } from '../lab/sheet_tables.mjs'
import { SEED, frontOf } from '../lab/sheet_front.mjs'

export default function echoFirst ({ law, waiting }, m) {
  const E = m.blast_echo_moving
  const P = E.LIGHT_PAIR
  const H = E.MOVING_HIT

  // The close spinning pair's tables, its blast 75 r_s from the camera and 25 r_s / c old:
  // - edge on, the sheet 13 r_s behind the blast, where places stand within a twentieth of a radian of a hole's
  //   direction;
  // - face on, the sheet through the blast, where places stand beside the holes.
  // Every sixteenth column and eighth row, offset into the table, the first light from the sky in its rings of 8 (every
  // eighth texel each way held the same: 1 024 texels, the farthest 6.5e-4 off, 325 s of the processor)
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
        const own = skyFirst(E, pair, at, 8)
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

  // The blast's light front over the sheet (scripts/lab/sheet_front.mjs): round the close spinning pair turning face on
  // with the sheet through the blast (the survey's p2-face), its row 23, 2.7 r_s from the blast by the main hole's
  // circle. Its texel 82 is a place 1.2 r_s from the main hole's centre as the star exploded, inside a still hole's
  // photon sphere, which the hole leaves as the pair turns, and whose light goes round the hole as it leaves: out past
  // the place's sphere, back in and out again
  const FRONT_TABLE = 'p2-face'
  const FRONT_ROW = 23
  const FRONT_COLUMN = 82
  const FRONT_DEEP = 5
  // r_s / c after the distance at c, as that front finds it again in the fine steps
  const FRONT_LIGHT = 15.564
  // The sky as one case takes 450 s: its triangles in cases of neighbours, the least light of them each texel's
  const SKY_PARTS = 96
  law('Light that goes round a hole lights a place the hole has left: round the close spinning pair turning face on, the blast\'s light front over the sheet lights a texel inside the main hole\'s photon sphere as the star exploded, which the search leaves dark, by light that crosses the place\'s sphere a third time, found again in the fine steps (F42)', Array.from({ length: SKY_PARTS }, (_, k) => k), part => {
    const { shape, pair } = layPairTable(m, PAIR_TABLES.find(table => table.name === FRONT_TABLE))
    const front = frontOf(m, pair, shape, { rows: [FRONT_ROW], deep: FRONT_DEEP })
    const from = Math.floor(front.faces * part / SKY_PARTS)
    const to = Math.floor(front.faces * (part + 1) / SKY_PARTS)
    const { firstLight, seed } = front.front(Array.from({ length: to - from }, (_, k) => from + k))
    return { light: Array.from(firstLight), seed: Array.from(seed) }
  }, (t, parts) => {
    const { shape, pair } = layPairTable(m, PAIR_TABLES.find(table => table.name === FRONT_TABLE))
    const front = frontOf(m, pair, shape, { rows: [FRONT_ROW], deep: FRONT_DEEP })
    const at = [0, 0, 0]
    E.sheetPlace(at, shape, FRONT_COLUMN, FRONT_ROW)
    const fromHole = Math.hypot(at[0] - pair[P.first], at[1] - pair[P.first + 1], at[2] - pair[P.first + 2])
    // A texel's first light of all the triangles', its seed, and the same light found again in the fine steps
    const lightOf = column => {
      const own = parts.filter(one => one.light[column] >= 0).reduce((best, one) => (best && best.light[column] <= one.light[column] ? best : one), null)
      if (!own) return null
      const seed = own.seed.slice(SEED * column, SEED * column + SEED)
      return { light: own.light[column], crossing: seed[12], fine: front.polish(0, column, [0, 3, 6, 9].map(k => seed.slice(k, k + 3)), seed[12]) }
    }
    const kept = lightOf(FRONT_COLUMN)
    // Of the row's texels the search finds light for, those the front leaves dark, and how far the front's light and
    // the search's stand from the front's found again in the fine steps
    let sought = 0
    let missed = 0
    let frontOff = 0
    let searchOff = 0
    for (let column = 0; column < E.ECHO_SHEET_ANGLES; column++) {
      E.sheetPlace(at, shape, column, FRONT_ROW)
      const search = E.movingLeg(pair, ...at)
      if (search < 0) continue
      sought++
      const own = lightOf(column)
      if (!own || own.fine < 0) {
        missed++
        continue
      }
      const whole = Math.hypot(...at) + own.fine
      frontOff = Math.max(frontOff, Math.abs(own.light - own.fine) / whole)
      searchOff = Math.max(searchOff, Math.abs(search - own.fine) / whole)
    }
    E.sheetPlace(at, shape, FRONT_COLUMN, FRONT_ROW)
    t.below('the place\'s distance from the main hole as the star exploded, r_s (a still hole\'s photon sphere 1.5 r_s)', fromHole, 1.5)
    t.is('the crossing of the place\'s sphere its light comes by, from the first', kept?.crossing, 2)
    t.below('the search\'s light there (below 0: dark)', E.movingLeg(pair, ...at), 0)
    t.within('its light found again in the fine steps, r_s / c after its distance at c', kept ? kept.fine : -1, FRONT_LIGHT, 0.01)
    t.above('the row\'s texels the search finds light for, of 256', sought, 150)
    t.is('of them, those the front leaves dark or the fine steps do not find again', missed, 0)
    t.below('the farthest the front\'s light stands from the fine steps\', as a share of the light-time from the blast', frontOff, 0.02)
    t.below('and the search\'s', searchOff, 0.02)
  })
  // The card lays the table from the front itself (ECHO_FRONT of blast_echo_moving.ts): a fixed sky of launches with no
  // halvings, at the lab's thresholds, the search only where it lays no light. Its stand-in here is the reference front
  // with no halving past its base sky (base 7: launches some 0.009 rad apart, the card's 0.012 round the equator), each
  // texel at the weighted time of the triangle that lights it first. Its 327 680 triangles are 32 cases of neighbours,
  // the least light of them the texel's: the sky as one case takes 364 s
  const FIXED_SKY = { rows: [FRONT_ROW], base: 7, deep: 0, far: 0 }
  const FIXED_PARTS = 32
  waiting('F42', 'The sheet table lights a place the hole has left by the light that goes round the hole: round the close spinning pair turning face on, the blast\'s light front laid on a fixed sky with no halvings, as the card lays the table, lights the texel by the main hole within the echo\'s bar of 0.02 of the light-time from the blast of the 15.56 r_s / c after its distance at c the reference front finds', Array.from({ length: FIXED_PARTS }, (_, k) => k), part => {
    const { shape, pair } = layPairTable(m, PAIR_TABLES.find(table => table.name === FRONT_TABLE))
    const front = frontOf(m, pair, shape, FIXED_SKY)
    const from = Math.floor(front.faces * part / FIXED_PARTS)
    const to = Math.floor(front.faces * (part + 1) / FIXED_PARTS)
    return front.front(Array.from({ length: to - from }, (_, k) => from + k)).firstLight[FRONT_COLUMN]
  }, (t, parts) => {
    const { shape } = layPairTable(m, PAIR_TABLES.find(table => table.name === FRONT_TABLE))
    const at = [0, 0, 0]
    E.sheetPlace(at, shape, FRONT_COLUMN, FRONT_ROW)
    const lit = parts.filter(light => light >= 0)
    const got = lit.length > 0 ? Math.min(...lit) : -1
    t.above('the fixed sky\'s light, r_s / c after its distance at c (-1: dark)', got, 0)
    t.below('off the reference front\'s, as a share of the light-time from the blast', Math.abs(got - FRONT_LIGHT) / (Math.hypot(...at) + FRONT_LIGHT), 0.02)
  })

  // Where a hole outruns the blast's light: the closest pair, two equal holes 5.7 r_s apart turning at 0.21 c each, its
  // light slowed so Light Crossing times Orbit Speed times a hole's speed is 10 and 20. A hole passes the light more
  // than once, and a place's first light may come by any crossing of its sphere: the reference's launches over the
  // whole sky in rings of 8, Newton's from each, in steps half the card's share and twice as many as the search's at
  // that outrun, their light followed for two whole turns of its heading, which passing holes swing to and fro. The
  // holes sweep up the light near their plane, so at 20 it reaches a quarter of the places: the count over an eighth
  // says the law judges some
  const OUTRUN_PLACES = [4, 12].flatMap(far => [0, 3].flatMap(lift => Array.from({ length: 8 }, (_, k) => [
    far * Math.cos(Math.PI * (k + 0.5) / 4), far * Math.sin(Math.PI * (k + 0.5) / 4), lift
  ])))
  // A case each outrun and place, their counts added and their widest the widest: an outrun's places as one case take
  // 348 s
  const OUTRUNS = [10, 20]
  const OUTRUN_CASES = OUTRUNS.flatMap(outrun => OUTRUN_PLACES.map((_, part) => [outrun, part]))
  waiting('F26', 'Where a hole outruns the blast\'s light every place the blast\'s light reaches is lit at its first light: round the closest pair, Light Crossing times Orbit Speed times a hole\'s speed 10 and 20, the search against the first of every image from launches over the whole sky followed past half a turn, within the echo\'s bar of 0.02 of the light-time from the blast', OUTRUN_CASES, ([outrun, part]) => {
    const swift = 0.5 * 5.7 / 5.7 ** 1.5
    const pair = lightPair(E, { slow: outrun / swift })
    const fine = { step: E.MOVING_LEG_CARD.step / 2, steps: 4 * E.MOVING_LEG_CARD.steps * outrun }
    let reached = 0
    let dark = 0
    let widest = 0
    for (const to of [OUTRUN_PLACES[part]]) {
      const own = skyFirst(E, pair, to, 8, fine, 4 * Math.PI)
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
      t.above(`an outrun of ${outrun}: places the blast's light reaches, of ${OUTRUN_PLACES.length}`, sum('reached'), OUTRUN_PLACES.length / 8)
      t.is(`an outrun of ${outrun}: of them dark`, sum('dark'), 0)
      t.below(`an outrun of ${outrun}: the farthest one's light-time off the first image's, as a share of the light-time from the blast`, Math.max(0, ...mine.map(one => one.widest)), 0.02)
    }
  })

  // Launches clear of the holes, in and off the orbit's plane and along its axis, in the card's steps. A launch's reference is held at twice its fineness: light both take to the sphere
  // within the bars, or both see the same hole take, settles it, and the card's light does the same. At Light Crossing
  // 3 the holes run at 0.63 of the light: the second takes the launch along 0.3,1,0.1 and the first the launch along
  // -0.4,-0.9,0.3, in both references and the card's steps: light is followed by its momentum, whose clock's root back in
  // time stands outside every horizon, beside a hole where g_tt is above 0 too
  law('Far from a turning pair the card\'s steps hold the blast\'s light through the field each hole sent at its retarded moment (F25): light from the blast to spheres 50 to 1 000 r_s round the closest pair, at Light Crossing 1 and 3, against the same launch followed in steps forty times finer, its light-time within the row\'s bar of 0.01 and its landing within the aim\'s miss of 0.002 of the distance', t => {
    const card = new Float64Array(H.length)
    const fine = new Float64Array(H.length)
    const finer = new Float64Array(H.length)
    const FINER = { step: E.MOVING_FINE.step / 2, steps: 2 * E.MOVING_FINE.steps }
    const launches = [[0.3, 1, 0.1], [-0.4, -0.9, 0.3], [0.2, -0.3, 0.9], [0.05, 0.1, 1], [-0.6, 0.7, -0.4]]
    for (const slow of [1, 3]) {
      const pair = lightPair(E, { slow })
      let reached = 0
      let settled = 0
      let late = 0
      let missed = 0
      for (const far of [50, 100, 200, 500, 1000]) {
        for (const v of launches) {
          const own = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], far, E.MOVING_FINE, fine)
          const twice = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], far, FINER, finer)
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
  })
}

// A pair as light meets it: the main hole of r_s 1 and a second of `size`, `gap` r_s apart along x about their
// centre of mass, turning about z at `turn` times Kepler's rate, their spins `spins`, the light `slow` times
// slower than the world's
export const lightPair = (E, { size = 1, gap = 5.7, turn = 1, spins = [[0, 0, 0], [0, 0, 0]], slow = 1 } = {}) => {
  const P = E.LIGHT_PAIR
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
// The first of every image of the blast at the place `to`, in the card's steps or `steps`, which shares no line
// with the search: Newton's method from launches all round the sky, `side` rings of them, the slopes by
// differences, light left once its heading has turned past `turns`; how much later than its distance at c it gets
// there, or Infinity where none does
export function skyFirst (E, pair, to, side = 10, steps = E.MOVING_LEG_CARD, turns = Math.PI) {
  const H = E.MOVING_HIT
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

function cross (a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}

function dot (a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}
