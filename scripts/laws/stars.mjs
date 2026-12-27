// The orbiting stars (src/lib/orbiters.ts): the field's law of gravity, at nature's knobs Schwarzschild's geodesic
// round either hole, in steps as long as the error each may make allows.
//
// Units are the module's own: r_s and c, so GM is 1/2 and a time is in r_s / c. Laws are by a star's own clock (Far
// Clock 0) but where one names the far camera's.
import { sceneOf } from './stand_in.mjs'
const GM = 0.5

export default function stars ({ law, waiting }, m) {
  const { stepOrbiters, createOrbiters, createOrbitTuning, createStarBodies } = m.orbiters
  const { LIGHT_SPEED, PAIR_FLOOR, REFERENCE_FPS, SHADOW_RADII, leastCapture, noReturn, turnaroundLift } = m.units
  // The nearest a horizon takes round a hole that does not spin, in its r_s
  const LEAST = leastCapture(0)
  const { createRandom, nextRandom } = m.random
  const { createPaletteSampler } = m.particle_simulation

  // The scene's plane of the equator, and the camera looking straight on: what a star is born near and seen through
  const EQUATOR = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const TURN = [1, 0, 0, 0, 1, 0]
  const palette = createPaletteSampler([])

  // One star to fly. A Schwarzschild radius is a pixel and light crosses it in a second: `seconds` is r_s / c, its sign
  // the way the star's time runs. It is never far enough to be replaced, so the star flown is the star read until a
  // surface takes it.
  //
  // - `size`, `eccentricity`: the orbit it is born on (shadow radii, no spread), in the scene's x and y
  // - `mass`: what stands at the hole, a share of the hole's (a planet's own); `capture`: the surface the main body
  //   takes it at
  // - `second`: what differs of the second hole (StarBody, its `capture` in its own r_s, as advance hands it); `knobs`:
  //   what differs of the field's knobs (OrbitTuning; `star.tuning` may change between frames)
  // - `spin`: the main hole's, chi along its axis; `growth`: H r_s / c of a growing space round the main hole
  function createStar ({ size = 4, eccentricity = 0.5, farClock = 0, mass = 1, capture = 0, second = {}, knobs = {}, spin = [0, 0, 0], growth = 0 } = {}) {
    const orbiters = createOrbiters(createRandom(1))
    const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity, ...knobs }
    // StarBody rows: the main hole at the origin, then the second
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass, radius: mass, taken: capture, spinX: spin[0], spinY: spin[1], spinZ: spin[2] })
    const { capture: secondCapture = 0, ...secondRow } = second
    const pair = Object.assign(bodies[1], secondRow, { taken: secondCapture * (second.radius ?? 0) })
    const star = {
      fly (seconds) {
        stepOrbiters(
          orbiters, 1, size, eccentricity, seconds < 0 ? -1 : 1, Math.abs(seconds), SHADOW_RADII, bodies, EQUATOR, 1,
          1, 1, palette, null, tuning, TURN, farClock, turnaroundLift(growth), growth * growth
        )
      },
      // Puts it at a place with a velocity, both in the orbit's plane
      put (x, y, vx, vy) {
        orbiters.x[0] = x
        orbiters.y[0] = y
        orbiters.z[0] = 0
        orbiters.vx[0] = vx
        orbiters.vy[0] = vy
        orbiters.vz[0] = 0
      },
      get x () { return orbiters.x[0] },
      get y () { return orbiters.y[0] },
      get r () { return Math.hypot(orbiters.x[0], orbiters.y[0], orbiters.z[0]) },
      // Seconds since it was made: 0 again on the frame a surface takes it and a new star takes its place
      get age () { return orbiters.age[0] },
      // The stars themselves, what a tear left among them, and the second hole, which a law may move between frames
      orbiters,
      second: pair,
      tuning,
      // Radial speed from (cx, 0) (main hole at 0), angular momentum per mass and the geodesic's energy u_r^2 / 2 - GM
      // / r + L^2 / (2 r^2) - GM L^2 / r^3 = u^2 / 2 - GM / r - GM L^2 / r^3
      alongFrom (cx) { return ((orbiters.x[0] - cx) * orbiters.vx[0] + orbiters.y[0] * orbiters.vy[0]) / Math.hypot(orbiters.x[0] - cx, orbiters.y[0]) },
      get along () { return star.alongFrom(0) },
      get momentum () { return orbiters.x[0] * orbiters.vy[0] - orbiters.y[0] * orbiters.vx[0] },
      get energy () {
        const r = star.r
        const L = star.momentum
        return 0.5 * (orbiters.vx[0] ** 2 + orbiters.vy[0] ** 2) - GM / r - GM * L * L / (r * r * r)
      }
    }
    // A step of no length makes the star
    star.fly(0)
    return star
  }

  // Pericentres round (cx, 0): angle and time where a star flown `frame` at a time turns from falling to rising (by the
  // straight line between two frames), until `count` of them; and the nearest and farthest it came
  function pericentres (star, cx, count, frame) {
    const angles = []
    const times = []
    let nearest = Infinity
    let farthest = 0
    let flown = 0
    let angle = Math.atan2(star.y, star.x - cx)
    let along = star.alongFrom(cx)
    for (let step = 0; angles.length < count && step < 2e6; step++) {
      star.fly(frame)
      flown += frame
      let next = Math.atan2(star.y, star.x - cx)
      next += 2 * Math.PI * Math.round((angle - next) / (2 * Math.PI))
      const nextAlong = star.alongFrom(cx)
      if (along < 0 && nextAlong >= 0) {
        const share = along / (along - nextAlong)
        angles.push(angle + (next - angle) * share)
        times.push(flown - frame + frame * share)
      }
      const r = Math.hypot(star.x - cx, star.y)
      nearest = Math.min(nearest, r)
      farthest = Math.max(farthest, r)
      angle = next
      along = nextAlong
    }
    return { angles, times, nearest, farthest }
  }

  // 60 Hz frames, r_s / c: the scene's at the defaults (Size 8), and round a hole of 1.8 and of 0.5
  const FRAME = 0.65
  const LONG_FRAME = 2.88
  const LONGEST_FRAME = 10.39

  law('A star\'s orbit of a = 500 r_s, e = 0.5 turns by 6 pi GM / (c^2 a (1 - e^2)) a pass', t => {
    const a = 500
    const e = 0.5
    const star = createStar({ size: a / SHADOW_RADII, eccentricity: e })
    const passes = []
    let nearest = Infinity
    let farthest = 0
    let angle = Math.atan2(star.y, star.x)
    let along = star.along
    for (let frame = 0; passes.length < 3 && frame < 2e6; frame++) {
      star.fly(LONG_FRAME)
      let next = Math.atan2(star.y, star.x)
      next += 2 * Math.PI * Math.round((angle - next) / (2 * Math.PI))
      const nextAlong = star.along
      if (along < 0 && nextAlong >= 0) passes.push(angle + (next - angle) * along / (along - nextAlong))
      nearest = Math.min(nearest, star.r)
      farthest = Math.max(farthest, star.r)
      angle = next
      along = nextAlong
    }
    t.is('pericentres found', passes.length, 3)
    const turned = Math.abs(passes[2] - passes[0]) / 2 - 2 * Math.PI
    const first = 6 * Math.PI * GM / (a * (1 - e * e))
    t.within('radians a pass', turned, first, 0.01)
    // The geodesic's own next order, (18 + e^2) GM / (4 c^2 a (1 - e^2)) of the first: 0.6% here
    t.within('radians a pass, against the law with its next order', turned, first * (1 + (18 + e * e) * GM / (4 * a * (1 - e * e))), 1e-3)
    t.within('its pericentre, r_s', nearest, a * (1 - e), 1e-3)
    t.within('its apocentre, r_s', farthest, a * (1 + e), 1e-3)
  })

  law('Along a star\'s orbit the geodesic\'s energy and its L stay within a millionth of themselves over 1000 turns', t => {
    // The default orbit (4 shadow radii, e 0.5): pericentre 5.2 r_s
    const star = createStar()
    const a = 4 * SHADOW_RADII
    const turn = 2 * Math.PI * Math.sqrt(a * a * a / GM)
    const energy = star.energy
    const momentum = star.momentum
    let energyOff = 0
    let momentumOff = 0
    for (let flown = 0; flown < 1000 * turn; flown += LONG_FRAME) {
      star.fly(LONG_FRAME)
      energyOff = Math.max(energyOff, Math.abs(star.energy / energy - 1))
      momentumOff = Math.max(momentumOff, Math.abs(star.momentum / momentum - 1))
    }
    t.below('the energy\'s farthest from its start, as a share of it', energyOff, 1e-6)
    t.below('L\'s farthest from its start, as a share of it', momentumOff, 1e-6)
  })

  law('Round a planet of a quarter of the mass of the hole a star keeps its orbit and takes twice as long over it', t => {
    // Far out the orbit is Kepler's, T = 2 pi sqrt(a^3 / GM)
    const a = 200
    const e = 0.5
    const share = 0.25
    const star = createStar({ size: a / SHADOW_RADII, eccentricity: e, mass: share })
    const passes = []
    let nearest = Infinity
    let farthest = 0
    let along = star.along
    let flown = 0
    for (let frame = 0; passes.length < 3 && frame < 2e6; frame++) {
      star.fly(LONG_FRAME)
      flown += LONG_FRAME
      const nextAlong = star.along
      if (along < 0 && nextAlong >= 0) passes.push(flown - LONG_FRAME * nextAlong / (nextAlong - along))
      nearest = Math.min(nearest, star.r)
      farthest = Math.max(farthest, star.r)
      along = nextAlong
    }
    t.is('pericentres found', passes.length, 3)
    const hole = 2 * Math.PI * Math.sqrt(a * a * a / GM)
    t.within('its period, in the period it has round the hole', (passes[2] - passes[0]) / 2 / hole, 1 / Math.sqrt(share), 0.01)
    t.within('its pericentre, r_s', nearest, a * (1 - e), 0.02)
    t.within('its apocentre, r_s', farthest, a * (1 + e), 0.02)
  })

  law('Round a planet of no mass a star flies straight on, at the speed it had', t => {
    const star = createStar({ mass: 0 })
    star.put(10, 0, 0.01, 0.2)
    for (let frame = 0; frame < 1000; frame++) star.fly(FRAME)
    const flown = 1000 * FRAME
    t.below('how far it is from the straight line, r_s', Math.hypot(star.x - (10 + 0.01 * flown), star.y - 0.2 * flown), 1e-9)
  })

  // A circle at r has L^2 = GM r^2 / (r - 1.5 r_s). Standing 1% nearer at the circle's velocity, the star has 1% less L
  // than the circle there. A radial push alone would not tell: a circle inside 3 r_s left outward is a bound whirl (2.9
  // swings out to 3.24 and back)
  const nudged = r => {
    const star = createStar()
    star.put(0.99 * r, 0, 0, Math.sqrt(GM / (r - 1.5)))
    return star
  }
  const turnAt = r => 2 * Math.PI * r * r / Math.sqrt(GM * r * r / (r - 1.5))

  law('The last stable orbit stands at 3 r_s: a circle at 2.5 moved 1% inward falls in within 5 turns, one at 4 holds outside 3.3 for 50', t => {
    const inner = nudged(2.5)
    let fell = Infinity
    for (let flown = 0; flown < 5 * turnAt(2.5) && fell === Infinity; flown += FRAME) {
      inner.fly(FRAME)
      if (inner.r < 1) fell = (flown + FRAME) / turnAt(2.5)
    }
    t.below('turns until the circle of 2.5 r_s is inside r = 1 r_s', fell, 5)
    const outer = nudged(4)
    let nearest = Infinity
    for (let flown = 0; flown < 50 * turnAt(4); flown += FRAME) {
      outer.fly(FRAME)
      nearest = Math.min(nearest, outer.r)
    }
    t.above('the nearest the circle of 4 r_s comes in 50 turns, r_s', nearest, 3.3)
  })

  // Round a still hole in a growing space a star moves in its static frame, Kottler's, where the growth pushes it out
  // by H^2 r: a circle's speed by the star's own clock is sqrt((GM - (H r_s / c)^2 r^3) / (r - 3/2)), and stable
  // circles stand only while Lambda M^2 < 16 / 15^4 (Stuchlik and Hledik), (H r_s / c)^2 < 4 (2 / 15)^4: H r_s / c
  // 0.0154 is Expansion 0.6 round the default hole
  law('In a growing space a star keeps Kottler\'s circle round a still hole: at H r_s / c 0.0154 one on the circle of 6 r_s at its speed stays within 0.1% of it for 20 turns, by its own clock and a far camera\'s, where one at the speed of the circle of no growth leaves it by over 5%; and one let go at rest 1.2 times the turnaround radius out is pushed away', t => {
    const growth = 0.0154
    const turnAtGrown = r => 2 * Math.PI * r / Math.sqrt((GM - growth * growth * r ** 3) / (r - 1.5))
    for (const [farClock, speed, holds] of [[0, Math.sqrt((GM - growth * growth * 216) / 4.5), true], [1, Math.sqrt((GM - growth * growth * 216) / 4.5), true], [0, Math.sqrt(GM / 4.5), false]]) {
      const star = createStar({ farClock, growth })
      star.put(6, 0, 0, speed)
      let farthest = 0
      for (let flown = 0; flown < 20 * turnAtGrown(6); flown += FRAME) {
        star.fly(FRAME)
        farthest = Math.max(farthest, Math.abs(star.r / 6 - 1))
      }
      if (holds) t.below(`Far Clock ${farClock}: the most the circle's star strays from 6 r_s, a share of it`, farthest, 0.001)
      else t.above('the most a star at the speed of the circle of no growth strays from 6 r_s, a share of it', farthest, 0.05)
    }
    const out = 1.2 * (m.units.PHOTON_SPHERE + turnaroundLift(growth))
    const star = createStar({ growth })
    star.put(out, 0, 0, 0)
    for (let flown = 0; flown < 100; flown += FRAME) star.fly(FRAME)
    t.above('where a star let go at rest 1.2 times the turnaround radius out stands after 100 r_s / c, over where it started', star.r / out, 1.05)
  })

  law('A thousand frames forward and a thousand back return a star to its place within a millionth of r_s, by its own clock and by the far camera\'s', t => {
    for (const farClock of [0, 1]) {
      const star = createStar({ farClock })
      const x = star.x
      const y = star.y
      for (let frame = 0; frame < 1000; frame++) star.fly(FRAME)
      t.above(`Far Clock ${farClock}: how far it went, r_s`, Math.hypot(star.x - x, star.y - y), 1)
      for (let frame = 0; frame < 1000; frame++) star.fly(-FRAME)
      t.below(`Far Clock ${farClock}: how far from its place it returns, r_s`, Math.hypot(star.x - x, star.y - y), 1e-6)
    }
  })

  law('A star round a second hole of a quarter of the main one\'s mass, a = 500 of its r_s, e = 0.5, turns by 6 pi G M2 / (c^2 a (1 - e^2)) a pass, Schwarzschild\'s rate for that hole\'s mass', t => {
    // At 1e6 r_s the main hole's tide is some 1e-7 of the second's pull. The star starts at its pericentre round the
    // second with Newton's speed, so the geodesic's apocentre comes out nearer than Newton's: the law is read with the
    // orbit's own a and e
    const share = 0.25
    const apart = 1e6
    const a = 500 * share
    const e = 0.5
    const star = createStar({ second: { mass: share, x: apart, radius: share } })
    const pericentre = a * (1 - e)
    star.put(apart + pericentre, 0, 0, Math.sqrt(GM * share * (1 + e) / pericentre))
    const { angles, nearest, farthest } = pericentres(star, apart, 3, LONG_FRAME)
    t.is('pericentres found', angles.length, 3)
    const turned = Math.abs(angles[2] - angles[0]) / 2 - 2 * Math.PI
    t.within('its pericentre round the second hole, r_s', nearest, pericentre, 1e-3)
    // Newton's apocentre is 187.5 r_s; the geodesic's for that pericentre and speed 184.28 (its effective
    // potential's other root)
    t.within('its apocentre round it, r_s', farthest, 184.284, 1e-3)
    const own = (nearest + farthest) / 2
    const ownE = (farthest - nearest) / (farthest + nearest)
    const first = 6 * Math.PI * GM * share / (own * (1 - ownE * ownE))
    t.within('radians a pass', turned, first, 0.01)
    // The geodesic's next order, (18 + e^2) G M2 / (4 c^2 a (1 - e^2)) of the first, 0.6% here; the geodesic's
    // own turn for these, from its integral, is 0.0253968
    t.within('radians a pass, against the law with its next order', turned, first * (1 + (18 + ownE * ownE) * GM * share / (4 * own * (1 - ownE * ownE))), 1e-3)
  })

  // A close pair: a second hole of half the main's mass 10 r_s apart (under 10 of the main one's sizes); a star 20 r_s
  // from their centre at 0.6 of the circle's speed passes 4.1 r_s from a hole. At nature's knobs it moves on the pair's
  // own metric (pairMotion); at Relativity a millionth of a millionth under 1 (SUMMED), by the two pulls added, each
  // hole's own term
  const CLOSE = { apart: 10, mass: 0.5 }
  const SUMMED = { gravityRelativity: 1 - 1e-12 }
  const closeStar = (knobs = {}, farClock = 0) => {
    const star = createStar({ capture: LEAST, farClock, knobs, second: { mass: CLOSE.mass, x: CLOSE.apart, radius: CLOSE.mass, capture: LEAST } })
    const centre = CLOSE.apart * CLOSE.mass / (1 + CLOSE.mass)
    star.put(centre + 20, 0, 0, 0.6 * Math.sqrt(GM * (1 + CLOSE.mass) / 20))
    return star
  }
  // The still pair's row (pair_metric.ts), sizes 2 G M / c^2 and the floors the stars' take
  const closeRow = () => m.pair_metric.pairRow({ first: [0, 0, 0], second: [CLOSE.apart, 0, 0], sizes: [1, CLOSE.mass], floors: [PAIR_FLOOR, PAIR_FLOOR * CLOSE.mass] }, 1)
  const stateOf = star => [0, 1, 2, 3, 4, 5].map(c => star.orbiters[['x', 'y', 'z', 'vx', 'vy', 'vz'][c]][0])

  law('A star round a still close pair keeps E^2 of the pair\'s own metric within a millionth over 120 r_s / c, round a hole of Size 0.5 as of 8, where the two pulls added move it a thousand times as far; and its clock\'s pace is the metric\'s, pairPace', t => {
    const row = closeRow()
    const moved = (knobs, frame) => {
      const star = closeStar(knobs)
      const first = m.pair_metric.pairEnergySq(row, stateOf(star))
      let most = 0
      for (let flown = 0; flown < 120; flown += frame) {
        star.fly(frame)
        most = Math.max(most, Math.abs(m.pair_metric.pairEnergySq(row, stateOf(star)) - first))
      }
      t.is(`the star flown in frames of ${frame} r_s / c is never taken`, star.age > 118, true)
      return most
    }
    const whole = moved({}, FRAME)
    const longest = moved({}, LONGEST_FRAME)
    const summed = moved(SUMMED, FRAME)
    t.below(`the most its E^2 moved in frames of ${FRAME} r_s / c`, whole, 1e-6)
    t.below(`in frames of ${LONGEST_FRAME}`, longest, 1e-6)
    t.above(`the most E^2 moved by the two pulls added, ${summed.toExponential(2)}, over that in frames of ${FRAME}`, summed / whole, 1000)
    // A frame of a millionth of r_s / c at Far Clock 1 moves the star by its speed times the pace of its own clock
    // against the far camera's: the metric's 1 / (dt / d tau), as the field's pairPace gives it
    const star = closeStar({}, 1)
    const before = stateOf(star)
    const out = [0, 0, 0, 0]
    m.pair_metric.pairMotion(row, before, out)
    star.fly(1e-6)
    const after = stateOf(star)
    const along = [0, 1, 2].reduce((sum, c) => sum + (after[c] - before[c]) * before[3 + c], 0) / [3, 4, 5].reduce((sum, c) => sum + before[c] * before[c], 0)
    t.within(`its own time over the far camera's, against pairPace (${out[3].toFixed(6)})`, along / 1e-6, out[3], 1e-5)
  })

  law('Round a close pair on its circle the main hole\'s frame takes its own motion away: by the far camera\'s clock a star in it moves where the pair\'s geodesic, followed directly about their centre, less the main hole\'s path, puts it, within 1e-7 r_s over 120 r_s / c, round a hole of Size 0.5 as of 8, where the two pulls added part from it by more than 1 r_s', t => {
    const masses = [1, CLOSE.mass]
    const total = masses[0] + masses[1]
    const rate = Math.sqrt(GM * total / CLOSE.apart ** 3)
    // The pair at a time by the far camera's clock, about its centre at the origin (pairAt's circle)
    const holesAt = time => {
      const cos = Math.cos(rate * time)
      const sin = Math.sin(rate * time)
      const radii = [-CLOSE.apart * masses[1] / total, CLOSE.apart * masses[0] / total]
      const of = (r, k) => [r * rate ** k * [cos, -sin, -cos, sin][k % 4], r * rate ** k * [sin, cos, -sin, -cos][k % 4], 0]
      return {
        first: of(radii[0], 0), second: of(radii[1], 0), sizes: masses, floors: [PAIR_FLOOR, PAIR_FLOOR * CLOSE.mass],
        speeds: [of(radii[0], 1), of(radii[1], 1)], falls: [of(radii[0], 2), of(radii[1], 2)], jerks: [of(radii[0], 3), of(radii[1], 3)]
      }
    }
    const out = [0, 0, 0, 0]
    // The geodesic by the far camera's clock, (X, U) with dX / dt = U / T and dU / dt = A / T, by RK4 in steps of
    // 0.01 r_s / c
    const rateOf = (time, Y) => {
      m.pair_metric.pairMotion(m.pair_metric.pairRow(holesAt(time), 1), Y, out)
      return [Y[3] * out[3], Y[4] * out[3], Y[5] * out[3], out[0] * out[3], out[1] * out[3], out[2] * out[3]]
    }
    const run = (knobs, frame, frames) => {
      const star = closeStar(knobs, 1)
      const hole = (time, c) => holesAt(time).second[c] - holesAt(time).first[c]
      const placeSecond = time => { star.second.x = hole(time, 0); star.second.y = hole(time, 1) }
      placeSecond(0)
      star.fly(0)
      // The star where closeStar puts it about the centre, moving at its velocity there; in the main hole's frame
      // its place less the hole's and its velocity less the hole's times its dt / d tau
      let Y = [CLOSE.apart * CLOSE.mass / total + 20, 0, 0, 0, 0.6 * Math.sqrt(GM * total / 20), 0]
      const start = holesAt(0)
      m.pair_metric.pairMotion(m.pair_metric.pairRow(start, 1), Y, out)
      star.put(Y[0] - start.first[0], Y[1] - start.first[1], Y[3] - start.speeds[0][0] / out[3], Y[4] - start.speeds[0][1] / out[3])
      let time = 0
      let most = 0
      for (let f = 1; f <= frames; f++) {
        while (time < f * frame - 1e-12) {
          const h = Math.min(0.01, f * frame - time)
          const k1 = rateOf(time, Y)
          const k2 = rateOf(time + h / 2, Y.map((y, i) => y + h / 2 * k1[i]))
          const k3 = rateOf(time + h / 2, Y.map((y, i) => y + h / 2 * k2[i]))
          const k4 = rateOf(time + h, Y.map((y, i) => y + h * k3[i]))
          Y = Y.map((y, i) => y + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
          time += h
        }
        placeSecond(f * frame)
        star.fly(frame)
        const first = holesAt(f * frame).first
        most = Math.max(most, Math.hypot(star.x - (Y[0] - first[0]), star.y - (Y[1] - first[1]), star.orbiters.z[0] - Y[2]))
      }
      return most
    }
    for (const frame of [FRAME, LONGEST_FRAME]) {
      t.below(`in frames of ${frame} r_s / c, the farthest the star lay from the geodesic, r_s`, run({}, frame, Math.round(120 / frame)), 1e-7)
    }
    t.above('the farthest the two pulls added put it from the geodesic, r_s', run(SUMMED, FRAME, 200), 1)
  })

  // Both holes spinning: the main 0.9 along the orbit's normal, the second 0.7 tilted 60 degrees toward the line
  // between them. At Frame Drag 1 and Drag Falloff 0 a star moves on the pair's metric, each hole's Kerr space laid
  // with the other's
  const SPINS = { main: [0, 0, 0.9], second: [0.7 * Math.sin(Math.PI / 3), 0, 0.7 * Math.cos(Math.PI / 3)] }
  const spunStar = (knobs = {}, farClock = 0) => {
    const star = createStar({
      capture: leastCapture(0.9), farClock, knobs, spin: SPINS.main,
      second: { mass: CLOSE.mass, x: CLOSE.apart, radius: CLOSE.mass, capture: leastCapture(0.7), spinX: SPINS.second[0], spinY: SPINS.second[1], spinZ: SPINS.second[2] }
    })
    const centre = CLOSE.apart * CLOSE.mass / (1 + CLOSE.mass)
    star.put(centre + 20, 0, 0, 0.6 * Math.sqrt(GM * (1 + CLOSE.mass) / 20))
    return star
  }
  const spunRow = () => m.pair_metric.pairRow({
    first: [0, 0, 0], second: [CLOSE.apart, 0, 0], sizes: [1, CLOSE.mass], spins: [SPINS.main, SPINS.second],
    floors: [PAIR_FLOOR * m.units.horizonRadius(0.9), PAIR_FLOOR * CLOSE.mass * m.units.horizonRadius(0.7)]
  }, 1)

  law('A star round a still close pair where both spin keeps E^2 of the pair\'s own stationary metric within a millionth over 120 r_s / c, round a hole of Size 0.5 as of 8, as the field does there (E18); and its clock\'s pace is the metric\'s, pairSpunPace', t => {
    const row = spunRow()
    for (const frame of [FRAME, LONGEST_FRAME]) {
      const star = spunStar()
      const first = m.pair_metric.pairEnergySq(row, stateOf(star))
      let most = 0
      for (let flown = 0; flown < 120; flown += frame) {
        star.fly(frame)
        most = Math.max(most, Math.abs(m.pair_metric.pairEnergySq(row, stateOf(star)) - first))
      }
      t.is(`the star flown in frames of ${frame} r_s / c is never taken`, star.age > 118, true)
      t.below(`the most its E^2 moved in frames of ${frame} r_s / c`, most, 1e-6)
    }
    const star = spunStar({}, 1)
    const before = stateOf(star)
    const out = [0, 0, 0, 0]
    m.pair_metric.pairMotion(row, before, out)
    star.fly(1e-6)
    const after = stateOf(star)
    const along = [0, 1, 2].reduce((sum, c) => sum + (after[c] - before[c]) * before[3 + c], 0) / [3, 4, 5].reduce((sum, c) => sum + before[c] * before[c], 0)
    t.within(`its own time over the far camera's, against pairMotion's (${out[3].toFixed(6)})`, along / 1e-6, out[3], 1e-5)
  })

  // Near a spinning hole of a close pair: a star in that hole's equator 1.6 of its r_s out, round with the spin at
  // Newton's circle's speed or 0.6 of it, or falling from rest; frames of the scene's default by its own clock and by a
  // far camera's.
  //
  // - each frame, as a share of its room (distance from the nearer horizon), against the pair's geodesic by RK4 from
  //   the frame's start (pairMotion, the frame in 1 000 parts), until the geodesic comes within a fiftieth of a
  //   horizon's radius of one
  // - E^2 (pairEnergySq) until it comes inside a floor, 400 frames at most
  // - the star flown back as many frames as forward before a floor or a surface (100 at most), from the start of the
  //   frame before the first within 3 horizon radii, as a share of its room there; inside a floor the hole's own law
  //   moves it to the frame's end, which no frame run back from there mirrors
  const WHIRLS = [
    { name: 'round the main hole at 0.9', spins: [[0, 0, 0.9], [0, 0, 0]], hole: 0 },
    { name: 'round the second at 0.998', spins: [[0, 0, 0], [0, 0, 0.998]], hole: 1 }
  ]
  const whirlNear = (pair, speed, farClock) => {
    const sizes = [1, CLOSE.mass]
    const horizons = pair.spins.map((spin, k) => sizes[k] * m.units.horizonRadius(Math.hypot(...spin)))
    const floors = horizons.map(horizon => PAIR_FLOOR * horizon)
    const centres = [[0, 0, 0], [CLOSE.apart, 0, 0]]
    const row = m.pair_metric.pairRow({ first: centres[0], second: centres[1], sizes, spins: pair.spins, floors }, 1)
    const made = state => {
      const star = createStar({
        capture: leastCapture(Math.hypot(...pair.spins[0])), farClock, spin: pair.spins[0],
        second: {
          mass: CLOSE.mass, x: CLOSE.apart, radius: CLOSE.mass, capture: leastCapture(Math.hypot(...pair.spins[1])),
          spinX: pair.spins[1][0], spinY: pair.spins[1][1], spinZ: pair.spins[1][2]
        }
      })
      ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => { star.orbiters[name][0] = state[c] })
      return star
    }
    const out = 1.6 * sizes[pair.hole]
    const star = made([centres[pair.hole][0] - out, 0, 0, 0, -speed * Math.sqrt(GM * sizes[pair.hole] / out), 0])
    const away = y => [0, 1].map(j => Math.hypot(y[0] - centres[j][0], y[1] - centres[j][1], y[2] - centres[j][2]) - horizons[j])
    const room = y => Math.min(...away(y))
    const motion = [0, 0, 0, 0]
    const rate = y => {
      m.pair_metric.pairMotion(row, y, motion)
      const pace = farClock > 0 ? motion[3] : 1
      return [y[3] * pace, y[4] * pace, y[5] * pace, motion[0] * pace, motion[1] * pace, motion[2] * pace]
    }
    const geodesic = y => {
      const h = FRAME / 1000
      for (let i = 0; i < 1000; i++) {
        const k1 = rate(y)
        const k2 = rate(y.map((v, j) => v + 0.5 * h * k1[j]))
        const k3 = rate(y.map((v, j) => v + 0.5 * h * k2[j]))
        const k4 = rate(y.map((v, j) => v + h * k3[j]))
        y = y.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
        if (room(y) < 0.02 * Math.min(...horizons)) return null
      }
      return y
    }
    const first = m.pair_metric.pairEnergySq(row, stateOf(star))
    let off = 0
    let moved = 0
    let near = null
    for (let f = 0; f < 400; f++) {
      const before = stateOf(star)
      star.fly(FRAME)
      if (star.age === 0) break
      const after = stateOf(star)
      if (Math.min(...away(after).map((a, j) => a / horizons[j] + 1)) < PAIR_FLOOR) break
      if (near === null && Math.min(...away(after).map((a, j) => a / horizons[j])) < 3) near = before
      moved = Math.max(moved, Math.abs(m.pair_metric.pairEnergySq(row, after) - first))
      const exact = geodesic(before)
      if (exact) off = Math.max(off, Math.hypot(after[0] - exact[0], after[1] - exact[1], after[2] - exact[2]) / room(exact))
    }
    let back = 0
    if (near) {
      const trial = made(near)
      let flown = 0
      for (; flown < 100; flown++) {
        trial.fly(FRAME)
        if (trial.age === 0 || Math.min(...away(stateOf(trial)).map((a, j) => a / horizons[j] + 1)) < PAIR_FLOOR) break
      }
      const again = made(near)
      for (let f = 0; f < flown; f++) again.fly(FRAME)
      for (let f = 0; f < flown; f++) again.fly(-FRAME)
      back = Math.hypot(again.x - near[0], again.y - near[1], again.orbiters.z[0] - near[2]) / room(near)
    }
    return { off, moved, back, near: near !== null }
  }

  law('Near a spinning hole of a close pair (the main hole at 0.9; the second, of half its mass, at 0.998) a star going round or falling from 1.6 of its r_s out, by its own clock and by the far camera\'s, comes within 3 horizon radii, each frame ends within 1e-7 of its room of the pair\'s geodesic followed by RK4, its E^2 moves under 1e-7, and flown back as far as it flew it is where it started within 1e-4 of its room', t => {
    for (const pair of WHIRLS) {
      for (const speed of [1, 0.6, 0]) {
        for (const farClock of [0, 1]) {
          const what = `${pair.name}, ${speed > 0 ? `going round at ${speed} of Newton's circle` : 'falling'}, Far Clock ${farClock}`
          const { off, moved, back, near } = whirlNear(pair, speed, farClock)
          t.is(`${what}: it comes within 3 horizon radii of the hole`, near, true)
          t.below(`${what}: the farthest a frame ended from the geodesic, a share of its room`, off, 1e-7)
          t.below(`${what}: the most its E^2 moved`, moved, 1e-7)
          t.below(`${what}: how far from where it started it is flown back, a share of its room there`, back, 1e-4)
        }
      }
    }
  })

  // A star is born round a spinning main hole with Kerr's w, the velocity each hole's own law moves it by: in the
  // time s its place moves at w and turns about the axis, and s runs at Sigma / r^2 of its own clock. On the pair's
  // metric it is carried to its own velocity, (w + the turn) / (Sigma / r^2) (carrySpeed of orbiters.ts)
  law('A star born on Kerr\'s circle round a spinning main hole moves on the pair\'s metric from its own velocity there: with the second hole a billion r_s off and a billionth of the mass, a circle 6 r_s out round spin 0.9 keeps its distance within 1e-4 over 10 turns, as it does by the hole\'s own law (Frame Drag a millionth of a millionth over 1); and a star carried off the pair\'s metric to its w (Frame Drag a hair over 1) and back keeps its velocity to 1e-9', t => {
    const far = { mass: 1e-9, x: 1e9, radius: 1e-9 }
    const circle = 6
    const turns = 10
    const drift = knobs => {
      const star = createStar({ size: circle / SHADOW_RADII, eccentricity: 0, spin: [0, 0, 0.9], second: far, knobs })
      const r0 = star.r
      let most = 0
      const turn = 2 * Math.PI / m.kerr_orbit.orbitRate(circle, 0.9)
      for (let flown = 0; flown < turns * turn; flown += 0.1) {
        star.fly(0.1)
        most = Math.max(most, Math.abs(star.r - r0))
      }
      t.within('where it was born, r_s', r0, circle, 1e-3)
      return most / r0
    }
    t.below('the most its distance moved on the pair\'s metric, a share of it', drift({}), 1e-4)
    t.below('the same by the hole\'s own law', drift({ frameDrag: 1 + 1e-12 }), 1e-4)
    const star = spunStar()
    const before = stateOf(star)
    star.tuning.frameDrag = 1 + 1e-12
    star.fly(0)
    const kerr = stateOf(star)
    star.tuning.frameDrag = 1
    star.fly(0)
    const after = stateOf(star)
    t.above('how far its velocity moved carried to Kerr\'s w, a share of it', Math.hypot(kerr[3] - before[3], kerr[4] - before[4], kerr[5] - before[5]) / Math.hypot(before[3], before[4], before[5]), 1e-4)
    t.below('how far it is from where it was carried back, a share of it', Math.hypot(after[3] - before[3], after[4] - before[4], after[5] - before[5]) / Math.hypot(before[3], before[4], before[5]), 1e-9)
  })

  // Stars aimed at the hole, from rest or faster, at Black Hole Size 1%, where a 60 Hz frame is 5.2 r_s / c: taken on
  // the way in, still falling in the last frame, never out on the other side
  const fallsIn = (t, farClock) => {
    const frame = LIGHT_SPEED / REFERENCE_FPS / (0.01 / SHADOW_RADII)
    const capture = noReturn(1, 0)
    let cases = 0
    let taken = 0
    let fallingWhenTaken = 0
    for (let away = 3; away <= 30; away += 0.9) {
      for (const fall of [0, 0.3, 0.6]) {
        for (const aside of [0, 0.05]) {
          cases++
          const star = createStar({ capture, farClock })
          star.put(away, 0, -fall, aside)
          let falling = true
          for (let step = 0; step < 400; step++) {
            star.fly(frame)
            if (star.age === 0) {
              taken++
              if (falling) fallingWhenTaken++
              break
            }
            falling = star.along < 0
          }
        }
      }
    }
    t.near('a 60 Hz frame at Size 1%, r_s / c', frame, 5.196, 0.001)
    t.is('stars taken', taken, cases)
    t.is('stars taken still falling', fallingWhenTaken, cases)
  }

  law('A star aimed at the hole is taken on its way in at Black Hole Size 1%, by its own clock and by a far camera\'s', t => {
    fallsIn(t, 0)
    fallsIn(t, 1)
  })

  law('The stars move by the field\'s knobs: at Relativity 0 an orbit of a = 500 r_s, e = 0.5 keeps its long axis, and at Gravity 4 (and Relativity 0, Kepler\'s) one of a = 200 r_s goes round in half the time', t => {
    const a = 500
    const e = 0.5
    const kepler = createStar({ size: a / SHADOW_RADII, eccentricity: e, knobs: { gravityRelativity: 0 } })
    const { angles } = pericentres(kepler, 0, 3, LONG_FRAME)
    t.is('pericentres found at Relativity 0', angles.length, 3)
    // A thousandth of what relativity turns it by
    t.below('radians a pass at Relativity 0', Math.abs(Math.abs(angles[2] - angles[0]) / 2 - 2 * Math.PI), 1e-3 * 6 * Math.PI * GM / (a * (1 - e * e)))
    const near = 200
    // Relativity's term, which does not grow with Gravity, would lengthen the period by some 2% here
    const strong = createStar({ size: near / SHADOW_RADII, eccentricity: e, knobs: { gravity: 4, gravityRelativity: 0 } })
    const { times, nearest, farthest } = pericentres(strong, 0, 3, LONG_FRAME)
    t.is('pericentres found at Gravity 4', times.length, 3)
    t.within('its period, in the period it has at Gravity 1', (times[2] - times[0]) / 2 / (2 * Math.PI * Math.sqrt(near * near * near / GM)), 0.5, 1e-3)
    t.within('its pericentre, r_s', nearest, near * (1 - e), 1e-3)
    t.within('its apocentre, r_s', farthest, near * (1 + e), 1e-3)
  })

  // ---- The tides (tidal_debris.ts) ----

  // A star aimed at a hole from `from` r_s out at `speed` c straight in, flown a frame of `frame` r_s / c at a
  // time until a surface or the tides take it; what it left (orbiters.tornAt) and where, null if none tore it
  function tornWhere ({ from = 60, speed = 0.05, frame = 1, mass = 1, capture = 0, second = {}, knobs = {}, at = [0, 0] } = {}) {
    const star = createStar({ mass, capture, second, knobs })
    star.put(at[0] + from, at[1], -speed, 0)
    for (let step = 0; step < 100000; step++) {
      star.fly(frame)
      if (star.orbiters.torn) return Array.from(star.orbiters.tornAt)
      if (star.age === 0) return null
    }
    return null
  }

  law('A star is torn at Tidal Radius times R (M_hole / M_star)^(1/3) round either hole, wherever along a move it meets it, and one whose r_t lies inside a horizon is swallowed whole', t => {
    // R 0.5 r_s and a thousandth of the hole's mass: r_t 5 r_s; moves of up to 5 r_s a frame
    const star = { starRadius: 0.5, starMass: 1e-3 }
    for (const frame of [0.3, 1, 100]) {
      const torn = tornWhere({ frame, knobs: star })
      t.within(`torn at r_t, frames of ${frame} r_s / c, r_s`, Math.hypot(torn[0], torn[1], torn[2]), 5, 1e-9)
    }
    t.within('at Tidal Radius 2, r_s', Math.hypot(...tornWhere({ knobs: { ...star, orbitTidal: 2 } }).slice(0, 3)), 10, 1e-9)
    t.within('round a planet of a quarter of the hole\'s mass, 0.5 (250)^(1/3) r_s', Math.hypot(...tornWhere({ mass: 0.25, knobs: star }).slice(0, 3)), 0.5 * Math.cbrt(250), 1e-9)
    const second = { mass: 0.25, x: 300, radius: 0.25 }
    const bySecond = tornWhere({ second, at: [300, 0], knobs: star })
    t.within('round a second hole of a quarter of the mass, 0.5 (250)^(1/3) of the main hole\'s r_s', Math.hypot(bySecond[0] - 300, bySecond[1], bySecond[2]), 0.5 * Math.cbrt(250), 1e-9)
    // R 0.05: r_t 0.5 r_s, inside the surface 1.05 r_s out that takes it, round either hole
    t.is('torn where r_t lies inside the horizon', tornWhere({ capture: 1.05, knobs: { starRadius: 0.05, starMass: 1e-3 } }), null)
    t.is('torn at Tidal Radius 0', tornWhere({ knobs: { ...star, orbitTidal: 0 } }), null)
  })

  const { STAR_TABLE, debrisOffset, debrisSpeed, massLost, massReach, remnantStar, starTable } = m.tidal_debris
  const { energyAt, debrisOf } = m.scene_measure

  law('A star\'s table of mass places a piece within 0.2% of its radius of where Lane and Emden\'s solution has its share of the mass, and gives its mean square radius', t => {
    const table = new Float64Array(STAR_TABLE)
    const place = new Float64Array(3)
    // The radius holding a mass share u, in R: u^(1/3) at index 0; at index 1 (density sin(pi r) / (pi r)), where
    // sin(pi r) - pi r cos(pi r) = pi u
    const exact = [
      [0, u => Math.cbrt(u), 3 / 5],
      [1, u => {
        let low = 0
        let high = 1
        for (let i = 0; i < 60; i++) {
          const middle = 0.5 * (low + high)
          if (Math.sin(Math.PI * middle) - Math.PI * middle * Math.cos(Math.PI * middle) < Math.PI * u) low = middle
          else high = middle
        }
        return low
      }, 1 - 6 / (Math.PI * Math.PI)]
    ]
    for (const [index, radiusAt, moment] of exact) {
      t.within(`index ${index}: <r^2> / R^2`, starTable(index, table), moment, 1e-5)
      let most = 0
      for (let i = 0; i <= 2000; i++) {
        const u = i / 2000 * (1 - 1e-9)
        debrisOffset(1, index, u, 0.3, 0.7, table, place)
        most = Math.max(most, Math.abs(Math.hypot(place[0], place[1], place[2]) - radiusAt(u)))
      }
      t.below(`index ${index}: the farthest a piece stands from its place, in the star's radii`, most, 0.002)
    }
  })

  // A star on a parabola whose pericentre (`pericentre` r_s) lies inside its r_t, torn on its way in, and `pieces`
  // of its debris drawn as the card draws them, their energy measured as measure() measures it
  function debrisFrom ({ knobs, pericentre, pieces = 20000 }) {
    const star = createStar({ knobs })
    const r = 400
    // The geodesic's energy 0: L of a Newtonian parabola, the speed whatever makes the energy 0
    const L = Math.sqrt(2 * GM * pericentre)
    const speedSq = 2 * (GM / r + GM * L * L / (r * r * r))
    star.put(r, 0, -Math.sqrt(speedSq - (L / r) ** 2), L / r)
    for (let step = 0; step < 100000; step++) {
      star.fly(1)
      if (star.orbiters.torn) break
    }
    const torn = star.orbiters.tornAt
    const table = new Float64Array(STAR_TABLE)
    starTable(knobs.index, table)
    const random = createRandom(7)
    const offset = new Float64Array(3)
    const velocity = new Float64Array(3)
    const held = new Float64Array(4)
    const energies = []
    for (let i = 0; i < pieces; i++) {
      debrisOffset(knobs.starRadius, knobs.index, nextRandom(random), nextRandom(random), nextRandom(random), table, offset)
      debrisSpeed(torn[3], torn[4], torn[5], torn[6], torn[7], torn[8], torn[9], torn[10], torn[11], offset[0], offset[1], offset[2], velocity)
      energies.push(energyAt(torn[0] + offset[0], torn[1] + offset[1], torn[2] + offset[2], velocity[0], velocity[1], velocity[2], 0, 0, 0, 0, held))
    }
    return { at: Math.hypot(torn[0], torn[1], torn[2]), debris: debrisOf(energies) }
  }

  law('A star torn on a parabola leaves debris whose energy spreads by G M R / r_t^2 each way, half of it bound; Debris Spread multiplies the spread', t => {
    // r_t 100 r_s: the spread is 5e-5 c^2, relativity's part of it some 1 / r_t
    const sun = { starRadius: 1, starMass: 1e-6, index: 0 }
    const spread = GM * 1 / (100 * 100)
    const even = debrisFrom({ knobs: sun, pericentre: 50 })
    t.within('torn at r_t, r_s', even.at, 100, 1e-9)
    t.within('a star of even density: half the width of its debris\'s energy, in G M R / r_t^2', even.debris.halfWidth / spread, 1, 0.1)
    t.near('its share bound', even.debris.bound, 0.5, 0.025)
    // Of a polytrope the spread's edges stay and its mass gathers toward the middle: its deviation is G M R /
    // r_t^2 times the root of a third of <r^2> / R^2
    for (const index of [1.5, 3]) {
      const moment = starTable(index, new Float64Array(STAR_TABLE))
      const gathered = debrisFrom({ knobs: { ...sun, index }, pericentre: 50 })
      t.within(`index ${index}: the deviation of its energy, in G M R / r_t^2 (<r^2> / 3 R^2)^(1/2)`, gathered.debris.deviation / (spread * Math.sqrt(moment / 3)), 1, 0.1)
      t.near(`index ${index}: its share bound`, gathered.debris.bound, 0.5, 0.025)
    }
    const doubled = debrisFrom({ knobs: { ...sun, orbitTidalSpread: 2 }, pericentre: 50 })
    t.within('at Debris Spread 2: half its width, in G M R / r_t^2', doubled.debris.halfWidth / spread, 2, 0.1)
    const none = debrisFrom({ knobs: { ...sun, orbitTidalSpread: 0 }, pericentre: 50 })
    t.below('at Debris Spread 0: half its width, in G M R / r_t^2', none.debris.halfWidth / spread, 0.05)
  })

  // ---- A pass that takes part of a star ----

  // Share of its mass a polytrope loses passing at beta = r_t / r_p, the fits of Guillochon and Ramirez-Ruiz (2013,
  // eqs. A9 and A10) as printed: SOFT gamma 5/3 (index 1.5), STIFF gamma 4/3 (index 3), each [a, b, c, d, e, begins,
  // whole]
  const fitLost = (beta, [a, b, c, d, e, begins, whole]) =>
    beta < begins ? 0 : beta >= whole ? 1 : Math.exp((a + b * beta + c * beta * beta) / (1 + d * beta + e * beta * beta))
  const SOFT = [3.1647, -6.3777, 3.1797, -3.4137, 2.4616, 0.5, 0.9]
  const STIFF = [12.996, -31.149, 12.865, -5.3232, 6.4262, 0.6, 1.85]

  // A star (r_t 100 r_s unless `knobs` say) on the geodesic's parabola with pericentre `pericentre` r_s, flown until as
  // far out again or gone. Returns every tearing, the share of mass and radius left, and whether it lived
  function passOf ({ index, pericentre, knobs = {}, spin, from = 400, frame = 1 }) {
    const table = new Float64Array(STAR_TABLE)
    starTable(index, table)
    const star = createStar({ spin, knobs: { starRadius: 1, starMass: 1e-6, orbitStarIndex: index, starTable: table, ...knobs } })
    const r = from
    // E 1 (the energy 0): L^2 = 2 GM r_p / (1 - 2 GM / r_p) turns it at r_p exactly
    const momentumSq = 2 * GM * pericentre / (1 - 2 * GM / pericentre)
    const speedSq = 2 * (GM / r + GM * momentumSq / (r * r * r))
    star.put(r, 0, -Math.sqrt(speedSq - momentumSq / (r * r)), Math.sqrt(momentumSq) / r)
    const tearings = []
    let nearest = Infinity
    for (let step = 0; step < 100000; step++) {
      star.fly(frame)
      if (star.orbiters.torn) tearings.push(Array.from(star.orbiters.tornAt))
      if (star.age === 0) return { tearings, lived: false, table }
      nearest = Math.min(nearest, star.r)
      if (star.r > r && star.along > 0) break
    }
    return { tearings, lived: true, share: star.orbiters.starShare[0], reach: star.orbiters.starReach[0], nearest, table }
  }

  law('A star passing near r_t loses the share of its mass the hydrodynamic fits give and flies on, and is torn whole only as deep as its index says', t => {
    const sun = passOf({ index: 3, pericentre: 100 / 1.5 })
    t.is('index 3 at r_t / 1.5: lives', sun.lived, true)
    t.within('index 3 at r_t / 1.5: its pericentre, r_s', sun.nearest, 100 / 1.5, 2e-3)
    t.within('index 3 at r_t / 1.5: the share of its mass lost', 1 - sun.share, fitLost(1.5, STIFF), 0.05)
    t.is('index 3 at r_t / 1.5: tearings on the pass', sun.tearings.length, 1)
    t.within('index 3 at r_t / 1.5: the share its debris is', sun.tearings[0][12], fitLost(1.5, STIFF), 0.05)
    t.within('index 3 at r_t / 1.5: debris laid at r_t, r_s', Math.hypot(...sun.tearings[0].slice(0, 3)), 100, 1e-9)
    // What is left settles to its own star (remnantStar), denser than the star, so its own r_t lies inside the pass's
    const settled = new Float64Array(2)
    remnantStar(3, sun.share, sun.table, new Float64Array(STAR_TABLE), settled)
    t.within('index 3 at r_t / 1.5: the radius left, the star it settles to', sun.reach, settled[0], 1e-12)
    t.below('index 3 at r_t / 1.5: the r_t of what is left, in the star\'s', sun.reach / Math.cbrt(sun.share), 1)
    const deep = passOf({ index: 3, pericentre: 50 })
    t.is('index 3 at r_t / 2: torn whole', deep.lived, false)
    t.is('index 3 at r_t / 2: the share its debris is', deep.tearings[0][12], 1)
    const convective = passOf({ index: 1.5, pericentre: 100 / 0.95 })
    t.is('index 1.5 at r_t / 0.95: torn whole', convective.lived, false)
    const grazing = passOf({ index: 1.5, pericentre: 100 / 0.45 })
    t.is('index 1.5 at r_t / 0.45: lives', grazing.lived, true)
    t.is('index 1.5 at r_t / 0.45: the share of its mass kept', grazing.share, 1)
    t.is('index 1.5 at r_t / 0.45: tearings', grazing.tearings.length, 0)
    const partial = passOf({ index: 1.5, pericentre: 100 / 0.7 })
    t.within('index 1.5 at r_t / 0.7: the share of its mass lost', 1 - partial.share, fitLost(0.7, SOFT), 0.05)
    // Between the two fits beta_d goes with the index, and the share lost stays between theirs at one beta / beta_d
    t.is('index 2.25 at r_t / 1.3: lives', passOf({ index: 2.25, pericentre: 100 / 1.3 }).lived, true)
    t.is('index 2.25 at r_t / 1.4: torn whole', passOf({ index: 2.25, pericentre: 100 / 1.4 }).lived, false)
    // Round a spinning hole the pericentre is Carter's R's: the share lost is the fit's at the nearest it flew
    const spun = passOf({ index: 3, pericentre: 5 / 1.5, spin: [0, 0, 0.9], knobs: { starRadius: 0.05 }, from: 20, frame: 0.02 })
    t.is('index 3 round spin 0.9 at r_t 5 r_s: lives', spun.lived, true)
    t.within('index 3 round spin 0.9: the share lost, the fit\'s at the nearest it flew', 1 - spun.share, fitLost(5 / spun.nearest, STIFF), 0.01)
  })

  // The debris of `pass` (passOf's) as the card draws it (burstBirth, step_birth.ts), the pieces' enclosed mass shares
  // taken from the outer share the pass took. Returns the energies as measure() reads them and the innermost piece, in
  // the star's radii
  function partialDebris ({ tearings, table }, index) {
    const torn = tearings[0]
    const lost = torn[12]
    const random = createRandom(7)
    const offset = new Float64Array(3)
    const velocity = new Float64Array(3)
    const held = new Float64Array(4)
    const energies = []
    let innermost = Infinity
    for (let i = 0; i < 20000; i++) {
      debrisOffset(torn[13], index, 1 - lost + lost * nextRandom(random), nextRandom(random), nextRandom(random), table, offset)
      innermost = Math.min(innermost, Math.hypot(offset[0], offset[1], offset[2]) / torn[13])
      debrisSpeed(torn[3], torn[4], torn[5], torn[6], torn[7], torn[8], torn[9], torn[10], torn[11], offset[0], offset[1], offset[2], velocity)
      energies.push(energyAt(torn[0] + offset[0], torn[1] + offset[1], torn[2] + offset[2], velocity[0], velocity[1], velocity[2], 0, 0, 0, 0, held))
    }
    return { torn, lost, innermost, debris: debrisOf(energies) }
  }

  law('The debris of a partial pass is the star\'s outer layers, its energy spread by G M R / d^2 each way where it came apart: at r_t past beta 1, at its pericentre short of it', t => {
    // Of a polytrope the spread's edges are few: its deviation is G M R / r_t^2 times the root of a third of the outer
    // layers' <r^2> / R^2, summed over the table
    const sun = passOf({ index: 3, pericentre: 100 / 1.5 })
    const deep = partialDebris(sun, 3)
    t.within('index 3 at r_t / 1.5: the radius torn, r_s', deep.torn[13], 1, 1e-12)
    t.within('index 3 at r_t / 1.5: torn at r_t, r_s', Math.hypot(...deep.torn.slice(0, 3)), 100, 1e-9)
    t.within('index 3 at r_t / 1.5: the innermost piece, where the mass kept ends, in the star\'s radii', deep.innermost, massReach(1 - deep.lost, 3, sun.table), 0.01)
    let squares = 0
    const shares = 100000
    for (let j = 0; j < shares; j++) squares += massReach(1 - deep.lost * (j + 0.5) / shares, 3, sun.table) ** 2 / shares
    t.within('index 3 at r_t / 1.5: the deviation of its energy, in G M R / r_t^2 (<r^2>_outer / 3 R^2)^(1/2)', deep.debris.deviation / (GM / (100 * 100) * Math.sqrt(squares / 3)), 1, 0.1)
    t.near('index 3 at r_t / 1.5: its share bound', deep.debris.bound, 0.5, 0.025)
    // Even density at r_t / 0.7 is torn at its pericentre: half-width G M R / r_p^2
    const even = passOf({ index: 0, pericentre: 100 / 0.7 })
    const grazed = partialDebris(even, 0)
    t.within('even density at r_t / 0.7: torn at its pericentre, r_s', Math.hypot(...grazed.torn.slice(0, 3)), 100 / 0.7, 2e-3)
    t.within('even density at r_t / 0.7: the share lost, the soft fit\'s', grazed.lost, fitLost(0.7, SOFT), 1e-6)
    t.within('even density at r_t / 0.7: half the width of its energy, in G M R / r_p^2', grazed.debris.halfWidth / (GM * 0.49 / (100 * 100)), 1, 0.1)
  })

  // ---- What a pass leaves of a star, settled ----

  // The star of index `n` as Lane and Emden's solution gives it, G = M = R = 1, stepped finer than the engine's
  // (2e-4 of 1 + xi): its mass, ln of its entropy in an ideal gas, ln(P / rho^(5/3)), at each step, and its
  // concentration rho_c / rho_mean
  function laneStar (n) {
    const mass = []
    const entropy = []
    let xi = 1e-4
    let theta = 1 - xi * xi / 6
    let slope = -xi / 3
    const f = (x, th, s) => -Math.pow(Math.max(th, 0), n) - 2 * s / x
    for (;;) {
      mass.push(-xi * xi * slope)
      entropy.push(Math.log(theta))
      const h = 2e-4 * (1 + xi)
      const k1t = slope
      const k1s = f(xi, theta, slope)
      const k2t = slope + 0.5 * h * k1s
      const k2s = f(xi + 0.5 * h, theta + 0.5 * h * k1t, slope + 0.5 * h * k1s)
      const k3t = slope + 0.5 * h * k2s
      const k3s = f(xi + 0.5 * h, theta + 0.5 * h * k2t, slope + 0.5 * h * k2s)
      const k4t = slope + h * k3s
      const k4s = f(xi + h, theta + h * k3t, slope + h * k3s)
      const next = theta + h * (k1t + 2 * k2t + 2 * k3t + k4t) / 6
      const nextSlope = slope + h * (k1s + 2 * k2s + 2 * k3s + k4s) / 6
      if (next <= 0) {
        const share = theta / (theta - next)
        const surface = xi + h * share
        const omega = -surface * surface * (slope + (nextSlope - slope) * share)
        const centre = surface ** 3 / (4 * Math.PI * omega)
        const pressure = 4 * Math.PI * centre * centre / (surface * surface * (n + 1))
        return {
          mass: mass.map(u => u / omega),
          entropy: entropy.map(u => Math.log(pressure) - 5 / 3 * Math.log(centre) + (n + 1 - 5 / 3 * n) * u),
          pressure,
          concentration: surface ** 3 / (3 * omega)
        }
      }
      xi += h
      theta = next
      slope = nextSlope
    }
  }

  // The hydrostatic star of mass `kept` whose shells keep the entropy they had in the star `star` (laneStar),
  // integrated out from its centre in steps of 0.004 of r and of the pressure's scale height to a millionth of a
  // millionth of its central pressure, that pressure bisected sixty times: its radius, its concentration, and
  // the radius inside which each share of its mass in `shares` lies
  function settledStar (star, kept, shares = []) {
    const entropyAt = u => {
      let low = 0
      let high = star.mass.length - 1
      if (u <= star.mass[0]) return star.entropy[0]
      if (u >= star.mass[high]) return star.entropy[high]
      while (high - low > 1) {
        const middle = (low + high) >> 1
        if (star.mass[middle] > u) high = middle
        else low = middle
      }
      return star.entropy[low] + (star.entropy[high] - star.entropy[low]) * (u - star.mass[low]) / (star.mass[high] - star.mass[low])
    }
    const density = (u, p) => Math.exp((Math.log(Math.max(p, 1e-300)) - entropyAt(u)) / (5 / 3))
    const shoot = (central, inner) => {
      const densest = density(0, central)
      let r = 1e-5 * Math.cbrt(kept / densest)
      let u = 4 / 3 * Math.PI * densest * r ** 3
      let p = central - 2 / 3 * Math.PI * densest * densest * r * r
      const dm = (rr, uu, pp) => 4 * Math.PI * rr * rr * density(uu, pp)
      const dp = (rr, uu, pp) => -uu * density(uu, pp) / (rr * rr)
      for (;;) {
        const fall = dp(r, u, p)
        const h = Math.min(0.004 * r, 0.004 * p / -fall)
        const k1m = dm(r, u, p)
        const k2m = dm(r + h / 2, u + h / 2 * k1m, p + h / 2 * fall)
        const k2p = dp(r + h / 2, u + h / 2 * k1m, p + h / 2 * fall)
        const k3m = dm(r + h / 2, u + h / 2 * k2m, p + h / 2 * k2p)
        const k3p = dp(r + h / 2, u + h / 2 * k2m, p + h / 2 * k2p)
        const k4m = dm(r + h, u + h * k3m, p + h * k3p)
        const k4p = dp(r + h, u + h * k3m, p + h * k3p)
        const next = u + h * (k1m + 2 * k2m + 2 * k3m + k4m) / 6
        for (const share of shares) if (u < share * kept && next >= share * kept) inner.push(r + h * (share * kept - u) / (next - u))
        u = next
        p += h * (fall + 2 * k2p + 2 * k3p + k4p) / 6
        r += h
        if (u > kept) return { over: true }
        if (p < 1e-12 * central) return { over: false, radius: r, densest }
      }
    }
    let low = Math.log(star.pressure) - 10
    let high = Math.log(star.pressure) + 5
    for (let i = 0; i < 60; i++) {
      const middle = (low + high) / 2
      if (shoot(Math.exp(middle), []).over) high = middle
      else low = middle
    }
    const inner = []
    const end = shoot(Math.exp(low), inner)
    return { radius: end.radius, concentration: end.densest * 4 * Math.PI * end.radius ** 3 / (3 * kept), inner }
  }

  law('What a pass leaves of a star settles to the hydrostatic star its shells\' entropy makes, and the fits read it as the polytrope as concentrated as it is', t => {
    const table = new Float64Array(STAR_TABLE)
    const into = new Float64Array(STAR_TABLE)
    const out = new Float64Array(2)
    // At index 1.5 and below its gas is its index's adiabat and the remnant the same polytrope at the same K:
    // R (M' / M)^((1 - n) / (3 - n)), its table the star's
    for (const [index, kept, radius] of [[1.5, 0.5, Math.cbrt(2)], [0, 0.6, Math.cbrt(0.6)], [1, 0.3, 1]]) {
      starTable(index, table)
      remnantStar(index, kept, table, into, out)
      t.within(`index ${index} that kept ${kept}: its radius, in the star's`, out[0], radius, 1e-12)
      t.is(`index ${index} that kept ${kept}: the index it reads as`, out[1], index)
      t.is(`index ${index} that kept ${kept}: its table, the star's`, into.every((v, i) => v === table[i]), true)
    }
    // Above it the gas is ideal, its entropy rising outward: the remnant against the hydrostatic star integrated
    // here, and the polytrope of its concentration
    const shares = [0.1, 0.5, 0.9]
    for (const [index, kept] of [[2.25, 0.6], [3, 0.6], [3, 0.9], [4.9, 0.3]]) {
      starTable(index, table)
      remnantStar(index, kept, table, into, out)
      const settled = settledStar(laneStar(index), kept, shares)
      t.within(`index ${index} that kept ${kept}: its radius, in the star's`, out[0], settled.radius, 5e-4)
      t.within(`index ${index} that kept ${kept}: rho_c / rho_mean of the polytrope it reads as`, laneStar(out[1]).concentration, settled.concentration, 2e-3)
      shares.forEach((share, j) => {
        t.within(`index ${index} that kept ${kept}: where its table has ${share} of its mass, in its radii`, massReach(share, out[1], into), settled.inner[j] / settled.radius, 2e-3)
      })
    }
  })

  // passOf's star, let go at the apocentre of the bound geodesic with these turning points and flown through two
  // pericentres: every tearing, and the star's share, radius and index after each
  function passesOf ({ index, pericentre, apocentre }) {
    const table = new Float64Array(STAR_TABLE)
    starTable(index, table)
    const star = createStar({ knobs: { starRadius: 1, starMass: 1e-6, orbitStarIndex: index, starTable: table } })
    // u_r = 0 at both: L^2 (1 / 2 r^2 - GM / r^3) - GM / r the same at each
    const turn = r => 1 / (2 * r * r) - GM / (r * r * r)
    const momentumSq = (GM / pericentre - GM / apocentre) / (turn(pericentre) - turn(apocentre))
    star.put(apocentre, 0, 0, Math.sqrt(momentumSq) / apocentre)
    const tearings = []
    const after = []
    let turns = 0
    let inward = true
    for (let step = 0; step < 200000 && turns < 2; step++) {
      star.fly(1)
      if (star.orbiters.torn) {
        tearings.push(Array.from(star.orbiters.tornAt))
        after.push({ share: star.orbiters.starShare[0], reach: star.orbiters.starReach[0], index: star.orbiters.starIndex[0] })
      }
      if (star.age === 0) break
      if (inward && star.along > 0) turns++
      inward = star.along < 0
    }
    return { tearings, after, lived: star.age > 0 }
  }

  law('What a pass leaves of a star takes its next pass at the same pericentre as the star it settled to: one of index 1.5 that lost the fit\'s share swells by (M\' / M)^(-1/3), and goes deeper', t => {
    // The apocentre, 1.5 pericentres, is outside the star's 2 r_t and inside what is left's: the next pass is decided
    // where it turns in again
    const soft = passesOf({ index: 1.5, pericentre: 100 / 0.7, apocentre: 150 / 0.7 })
    t.is('index 1.5 at r_t / 0.7: tearings over two pericentres', soft.tearings.length, 2)
    t.within('index 1.5 at r_t / 0.7: the share its first pass takes', soft.tearings[0][12], fitLost(0.7, SOFT), 0.01)
    const kept = 1 - soft.tearings[0][12]
    t.within('index 1.5 at r_t / 0.7: the radius it settles to, (M\' / M)^(-1/3)', soft.after[0].reach, Math.cbrt(1 / kept), 1e-12)
    t.within('index 1.5 at r_t / 0.7: its debris\'s radius on the next pass, the settled star\'s, r_s', soft.tearings[1][13], Math.cbrt(1 / kept), 1e-12)
    // r_t of what is left, R' (M_hole / M')^(1/3): (M' / M)^(-2/3) of the star's
    const deeper = 0.7 * Math.pow(kept, -2 / 3)
    t.within('index 1.5 at r_t / 0.7: the share of what is left its next pass takes, the fit\'s at beta 0.7 (M\' / M)^(-2/3)', soft.tearings[1][12], fitLost(deeper, SOFT), 0.01)
    // Index 3 at r_t / 1.39: some 40% is taken, what is left settles to 0.62 of the star and to the concentration of
    // an index near 2, whose fit its next pass at beta 1.02 is read by
    const stiff = passesOf({ index: 3, pericentre: 100 / 1.39, apocentre: 150 / 1.39 })
    t.is('index 3 at r_t / 1.39: tearings over two pericentres', stiff.tearings.length, 2)
    const table = new Float64Array(STAR_TABLE)
    starTable(3, table)
    const own = new Float64Array(STAR_TABLE)
    const out = new Float64Array(2)
    remnantStar(3, stiff.after[0].share, table, own, out)
    t.within('index 3 at r_t / 1.39: the radius it settles to, in the star\'s', stiff.after[0].reach, out[0], 1e-12)
    t.within('index 3 at r_t / 1.39: the index its next pass is read by', stiff.tearings[1][14], out[1], 1e-12)
    const stiffer = 1.39 * out[0] / Math.cbrt(stiff.after[0].share)
    t.within('index 3 at r_t / 1.39: the share of what is left its next pass takes, the fits\' at its own index', stiff.tearings[1][12], massLost(stiffer, out[1]), 0.01)
  })

  law('A star whose orbit reaches past where the hole\'s tides begin to take any of it, 2 r_t, is born outside it, so its pass is decided coming in', t => {
    // Orbits of a = 52 r_s, e = 0.9: from 5.2 to 99 r_s; r_t 20 r_s
    const orbiters = createOrbiters(createRandom(3))
    const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitClosest: 1.3, orbitEscape: Infinity, starRadius: 0.2, starMass: 1e-6 }
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass: 1, radius: 1 })
    stepOrbiters(
      orbiters, 128, 20, 0.9, 1, 0, SHADOW_RADII, bodies, EQUATOR, 1, 1, 1, palette, null, tuning, TURN, 0
    )
    let nearest = Infinity
    for (let i = 0; i < orbiters.count; i++) nearest = Math.min(nearest, Math.hypot(orbiters.x[i], orbiters.y[i], orbiters.z[i]))
    t.is('stars born', orbiters.count, 128)
    t.above('the nearest born, r_s', nearest, 40)
  })

  // The closest stars the knobs make (128, Orbit Size and Closest Pass lowest, Eccentricity highest), and the Sun round
  // Sagittarius A*, torn by the tides outside the horizon as it comes in (inside 2 r_t, 17.8 r_s, the closest are torn
  // at birth). Each at both ends of Orbit Speed, read off its slider. The fastest at 1: 0.26 c, 0.70 c (a star the
  // flight pushed, at 399 r_s) and 0.39 c, its debris 0.30 c
  const FASTEST_STARS = []
  for (const [name, knobs] of [
    ['the closest stars round a hole that does not spin', {}],
    ['the closest stars round spin 0.998, half going against it', { blackHoleSpin: 0.998, orbitRetrograde: 0.5 }],
    ['the Sun round Sagittarius A* on orbits of 26 r_s, torn by the tides', { orbitSize: 10, orbitStarRadius: -1.26, orbitStarMass: -6.63, orbitStarIndex: 3 }]
  ]) {
    for (const end of ['min', 'max']) FASTEST_STARS.push([name, knobs, end])
  }
  law('No star moves at or past light (E52): every star\'s speed `advance` hands over a minute of the closest stars, place to place by the world\'s light at the default Far Clock, and every tearing\'s debris speed by the far camera\'s clock, below light\'s at both ends of Orbit Speed', FASTEST_STARS, (t, [name, knobs, end]) => {
    const specs = m.simulation_specs.SIMULATION_SETTING_SPECS
    const speed = specs.orbitSpeed[end]
    const { STRETCH_FLOATS } = m.orbiters
    const height = 1080
    const { scene, input } = sceneOf(m, {
      fieldEnabled: false, orbitCount: 128, orbitSize: specs.orbitSize.min, orbitClosest: specs.orbitClosest.min,
      orbitEccentricity: specs.orbitEccentricity.max, orbitSpeed: speed, ...knobs
    }, { height })
    const places = new Float64Array(3 * 128)
    let known = false
    let fastest = 0
    let tearings = 0
    let debris = 0
    for (let frame = 0; frame < 60 * 60; frame++) {
      scene.advance(1 / 60, input)
      const { orbitRow: row, orbitCount: count, orbitUnit: unit, step } = scene.frame
      // The world's light in the stars' r_s a frame
      const light = LIGHT_SPEED * height / unit / 60
      for (let i = 0; i < count; i++) {
        const o = i * STRETCH_FLOATS
        // A star born this frame begins its stretch at itself, and has no speed from the last
        const born = row[o] === row[o + 4] && row[o + 1] === row[o + 5] && row[o + 2] === row[o + 6]
        if (known && !born) fastest = Math.max(fastest, Math.hypot(row[o + 4] - places[3 * i], row[o + 5] - places[3 * i + 1], row[o + 6] - places[3 * i + 2]) / light)
        places[3 * i] = row[o + 4]
        places[3 * i + 1] = row[o + 5]
        places[3 * i + 2] = row[o + 6]
      }
      known = true
      // The debris's velocity, the torn star's own, by the far camera's clock where it tore: d tau / dt =
      // (1 - r_s / r) / E of its speed along the radius and across it (the field's step's pace)
      if (step.burst > 0) {
        tearings++
        const r = Math.hypot(step.burstX, step.burstY, step.burstZ)
        const u = Math.hypot(step.burstVX, step.burstVY, step.burstVZ)
        const along = (step.burstX * step.burstVX + step.burstY * step.burstVY + step.burstZ * step.burstVZ) / r
        const well = 1 - 1 / r
        debris = Math.max(debris, u * well / Math.sqrt(well * (1 + u * u - along * along) + along * along))
      }
    }
    t.below(`${name}, Orbit Speed ${speed}: the fastest star, in light's speed`, fastest, 1)
    t.above(`${name}, Orbit Speed ${speed}: the fastest star, moving`, fastest, 0.1)
    if (knobs.orbitStarRadius === undefined) return
    t.above(`${name}, Orbit Speed ${speed}: tearings in the minute`, tearings, 0)
    t.below(`${name}, Orbit Speed ${speed}: the fastest debris, in light's speed`, debris, 1)
  })

  // Inside PAIR_FLOOR of a horizon of a pair on its metric a star moves by that hole's own law in its frame (ownStar,
  // orbiters.ts), as the field's bodies do, and is taken where its light is lost (leastCapture): taken at the floor it
  // goes frames early, and a floor held nearer keeps bodies circling in Kerr's field where Kerr has no circle that
  // holds. The axial fall is birth.mjs's sum ("A fall along the axis of a spinning hole of a still pair"), held within
  // a tenth and a frame: the main hole slows that clock some twentieth more
  const floorStar = (spin, place, speed) => {
    const star = createStar({
      capture: LEAST, farClock: 1,
      second: { mass: CLOSE.mass, x: CLOSE.apart, radius: CLOSE.mass, capture: leastCapture(spin), spinZ: spin }
    })
    ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => { star.orbiters[name][0] = c < 3 ? place[c] : speed[c - 3] })
    return star
  }
  law('Inside the floor of a spinning hole of a still pair a star moves by Kerr\'s law and is taken where its light is lost: round the close pair, the second hole spinning at 0.3 and 0.998, a star let go at rest 4 of its r_s out along its axis takes the far camera\'s time of Kerr\'s axial geodesic from PAIR_FLOOR of its horizon, within a tenth and a frame, and none sent past it stays inside the floor for 40 of its r_s / c', t => {
    const rs = CLOSE.mass
    const frame = 0.02
    for (const spin of [0.3, 0.998]) {
      const outer = m.units.horizonRadius(spin)
      const floor = PAIR_FLOOR * outer
      const inside = star => Math.hypot(star.x - CLOSE.apart, star.y, star.orbiters.z[0]) < floor * rs
      // The axial fall, by Kerr's geodesic along the axis summed over ln(r - r_+), in the hole's r_s
      const a = 0.5 * spin
      const inner = 1 - outer
      const energy = Math.sqrt((16 - 4 + a * a) / (16 + a * a))
      const from = Math.log(leastCapture(spin) - outer)
      const to = Math.log(floor - outer)
      let kerr = 0
      for (let cell = 0; cell < 4000; cell++) {
        const r = outer + Math.exp(from + (to - from) * (cell + 0.5) / 4000)
        const wide = r * r + a * a
        kerr += (to - from) / 4000 * wide ** 1.5 * energy / ((r - inner) * Math.sqrt(energy * energy * wide - (r - outer) * (r - inner)))
      }
      const fall = floorStar(spin, [CLOSE.apart, 0, 4 * rs], [0, 0, 0])
      let entered = -1
      let gone = -1
      for (let f = 0; f < 20000 && gone < 0; f++) {
        fall.fly(frame)
        if (fall.age === 0) gone = f
        else if (entered < 0 && inside(fall)) entered = f
      }
      t.above(`spin ${spin}: the frame the fall is taken in`, gone, 0)
      t.above(`spin ${spin}: the frames it stood inside the floor before it was taken`, gone - entered, 1)
      t.near(`spin ${spin}: the far camera's time from ${PAIR_FLOOR} of its horizon to where it is taken, ${(kerr * rs).toFixed(3)} r_s / c by Kerr's geodesic along its axis`,
        (gone - entered) * frame, kerr * rs, 0.1 * kerr * rs + frame)
      let longest = 0
      let came = 0
      for (const tilt of [0, 30]) {
        const way = [0, Math.cos(tilt * Math.PI / 180), Math.sin(tilt * Math.PI / 180)]
        for (const sense of [1, -1]) {
          for (const aside of [0, 0.5, 1, 1.5, 2, 2.5, 3]) {
            const place = [CLOSE.apart + sense * aside * rs - 8 * rs * way[0], -8 * rs * way[1], -8 * rs * way[2]]
            const star = floorStar(spin, place, way.map(c => 0.6 * c))
            let within = 0
            for (let f = 0; f < 4000; f++) {
              star.fly(frame)
              if (star.age === 0) break
              if (inside(star)) {
                if (within === 0) came++
                within++
                longest = Math.max(longest, within)
              } else within = 0
            }
          }
        }
      }
      t.above(`spin ${spin}: stars sent past that came inside the floor`, came, 0)
      t.below(`spin ${spin}: the longest one stood inside the floor on end, in its r_s / c`, longest * frame / rs, 40)
    }
  })

  // Near either hole of a moving pair the metric is its own boosted to its velocity: in the hole's frame the geodesic
  // is Schwarzschild's, slowed to nothing by the far camera's clock, t = gamma (t' + beta . x' / c) (birth.mjs, "A fall
  // into a hole of a moving pair"). The default pair (Size 1, Distance 8) turns on its circle between frames; the other
  // hole slows that clock some 3% more
  law('A star falling into a hole of a moving pair takes the far camera\'s time of the hole\'s own boosted geodesic from PAIR_FLOOR of its horizon to where it is taken: round two equal holes 21 r_s apart on their circle, each at some 0.11 c, a star let go at rest in either hole\'s own frame 4 r_s from it on the side away from the other, within a tenth and a frame', t => {
    const { pairBoostBy, ownPlace } = m.pair_metric
    const apart = 21
    // Their speed apart, sqrt(G (M1 + M2) / d), each hole at half of it about their centre, and the rate they turn at
    const beside = Math.sqrt(2 * GM / apart)
    const rate = beside / apart
    const frame = 0.02
    const holeAt = (k, time) => k === 0 ? [0, 0, 0] : [apart * Math.cos(rate * time), apart * Math.sin(rate * time), 0]
    const holeSpeed = (k, time) => [-Math.sin(rate * time), Math.cos(rate * time), 0].map(c => (k === 0 ? -0.5 : 0.5) * beside * c)
    for (const k of [0, 1]) {
      const star = createStar({ capture: LEAST, farClock: 1, second: { mass: 1, x: apart, radius: 1, capture: LEAST } })
      const boost = pairBoostBy(holeSpeed(k, 0), 1, [0, 0, 0, 1])
      // At rest in the hole's frame 4 r_s out, away from the other (across its motion, where its frame's place is the
      // stars'): u = gamma (V_k - V_main) dt' / dtau, dt' / dtau = 1 / sqrt(1 - 1 / 4)
      const out = k === 0 ? -1 : 1
      const own = boost[3] / Math.sqrt(0.75)
      const speeds = [holeSpeed(k, 0), holeSpeed(0, 0)]
      ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => {
        star.orbiters[name][0] = c < 3 ? holeAt(k, 0)[c] + (c === 0 ? 4 * out : 0) : own * (speeds[0][c - 3] - speeds[1][c - 3])
      })
      const energySq = 1 - 1 / 4
      const from = Math.log(LEAST - 1)
      const to = Math.log(PAIR_FLOOR - 1)
      let geodesic = 0
      for (let cell = 0; cell < 4000; cell++) {
        const room = Math.exp(from + (to - from) * (cell + 0.5) / 4000)
        geodesic += (to - from) / 4000 * Math.sqrt(energySq) * (1 + room) / Math.sqrt(energySq - room / (1 + room))
      }
      const far = boost[3] * geodesic
      let entered = -1
      let gone = -1
      for (let f = 0; f < 20000 && gone < 0; f++) {
        const time = (f + 1) * frame
        const second = holeAt(1, time)
        star.second.x = second[0]
        star.second.y = second[1]
        star.fly(frame)
        if (star.age === 0) gone = f
        else if (entered < 0) {
          const at = holeAt(k, time)
          const there = ownPlace([star.x - at[0], star.y - at[1], star.orbiters.z[0] - at[2]], pairBoostBy(holeSpeed(k, time), 1, [0, 0, 0, 1]), [0, 0, 0])
          if (Math.hypot(...there) < PAIR_FLOOR) entered = f
        }
      }
      const name = k === 0 ? 'main' : 'second'
      t.above(`the hole ${name}: the frame it is taken in`, gone, 0)
      t.above(`the hole ${name}: the frames it stood inside the floor before it was taken`, gone - entered, 1)
      t.near(`the hole ${name}: the far camera's time from ${PAIR_FLOOR} of its horizon to where it is taken, ${far.toFixed(3)} r_s / c by its own boosted geodesic`,
        (gone - entered) * frame, far, 0.1 * far + frame)
    }
  })

  // Beside a hole moving at 0.21 c (the closest pair's speed) -g_00 is below 0 along its motion out to 1.066 r_s: one
  // velocity by a star's own clock has two clocks there, which meet where U_0 = 0, and a star falling past is on the
  // other. So its path carries its dt / d tau (clockKept of Orbiters, starClock) and pairMotion takes the root nearest
  // it, as for a field body (birth.mjs, "Near a hole of a pair that moves a body keeps its clock's root"). The other
  // root lies 0.66 off it at the most
  waiting('E31', 'Near a hole of the closest pair a falling star keeps its clock\'s root from one frame to the next: round two equal holes 5.7 r_s apart on their circle, each at some 0.21 c, a star let go at rest in the second hole\'s own frame 3, 2 and 1.5 r_s ahead of it along its motion, read each 200th of r_s / c to where the hole takes it, its dt / d tau where a frame ends lies within a tenth of the one the frame before ended with, and it stands outside the floor within 1.066 r_s ahead of the hole for some of those frames', t => {
    const { pairBoostBy, ownPlace, labPlace } = m.pair_metric
    const apart = 5.7
    const beside = Math.sqrt(2 * GM / apart)
    const rate = beside / apart
    const frame = 0.005
    const holeAt = (k, time) => k === 0 ? [0, 0, 0] : [apart * Math.cos(rate * time), apart * Math.sin(rate * time), 0]
    const holeSpeed = (k, time) => [-Math.sin(rate * time), Math.cos(rate * time), 0].map(c => (k === 0 ? -0.5 : 0.5) * beside * c)
    let band = 0
    for (const ahead of [3, 2, 1.5]) {
      const star = createStar({ capture: LEAST, farClock: 1, second: { mass: 1, x: apart, radius: 1, capture: LEAST } })
      const boost = pairBoostBy(holeSpeed(1, 0), 1, [0, 0, 0, 1])
      const motion = holeSpeed(1, 0).map(c => c / Math.hypot(...holeSpeed(1, 0)))
      const start = labPlace(motion.map(c => ahead * c), boost, [0, 0, 0])
      // At rest in the hole's frame: u = gamma (V_2 - V_main) dt' / dtau, dt' / dtau = 1 / sqrt(1 - 1 / r)
      const own = boost[3] / Math.sqrt(1 - 1 / ahead)
      const speeds = [holeSpeed(1, 0), holeSpeed(0, 0)]
      ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => {
        star.orbiters[name][0] = c < 3 ? holeAt(1, 0)[c] + start[c] : own * (speeds[0][c - 3] - speeds[1][c - 3])
      })
      let before = 0
      let most = 0
      let frames = 0
      for (let f = 0; f < 40000; f++) {
        const time = (f + 1) * frame
        const second = holeAt(1, time)
        star.second.x = second[0]
        star.second.y = second[1]
        star.fly(frame)
        if (star.age === 0) break
        const clock = star.orbiters.clockKept[0]
        if (before > 0) most = Math.max(most, Math.abs(clock / before - 1))
        before = clock
        frames++
        const towards = pairBoostBy(holeSpeed(1, time), 1, [0, 0, 0, 1])
        const there = ownPlace([star.x - second[0], star.y - second[1], star.orbiters.z[0] - second[2]], towards, [0, 0, 0])
        const away = Math.hypot(...there)
        if (away > PAIR_FLOOR && away < 1.066 && there[0] * towards[0] + there[1] * towards[1] + there[2] * towards[2] > 0) band++
      }
      t.above(`${ahead} r_s ahead: the frames read before the hole took it`, frames, 10)
      t.below(`${ahead} r_s ahead: the most its dt / d tau moved from one frame's end to the next, as a share`, most, 0.1)
    }
    t.above('the frames a star stood outside the floor within 1.066 r_s ahead of the hole', band, 0)
  })

  // Round a pair on its metric that moves or spins a star's light reads its motion in the holes' own frames, as a field
  // body's does (pairSeen of pair_metric.ts; birth.mjs, "Outside the floor of a hole of a moving pair a falling body is
  // seen shifted as its speed in the hole's own frame says"). The default pair, 21 r_s apart. A star let go at rest in
  // a hole's frame 4 r_s from it (the main's away from the other, a spinning second's along its axis) falls there as
  // Schwarzschild's or Kerr's axial geodesic, at gamma v = sqrt(E^2 / alpha^2 - 1) by the observer beside the hole,
  // alpha^2 = Delta / (r^2 + a^2) in r_s, E^2 that at 4 r_s; that is boosted with the hole into the camera's frame and
  // counted by the other hole's observer along its radius (where it spins, round its axis too, its turn added). With
  // time run backwards the picture is time reversed: the history rising to rest, the holes' motion and the whole count
  // turned round. Read each frame, outside the floor and in, until the hole takes it, along five ways to the eye, lit
  // at half of white at the brightest the law sees it, at a gamma of 2.2; at Beaming 0 the shift turns its colour
  // alone, a channel a level for each 255th of a doubling. The climb is out of the pair's metric, both wells at its
  // distances in their frames
  waiting('E31', 'Round a pair on its metric that moves or spins an orbiting star is seen shifted as its speed in the nearer hole\'s own frame says, within a step of an 8-bit channel at Beaming 0 and 4: round two equal holes 21 r_s apart on their circle, each at some 0.11 c, a star let go at rest in either hole\'s own frame 4 r_s from it, the main hole\'s away from the other, read each frame to where the hole takes it; with its time run backwards; and with the second spinning at 0.9 about the pair\'s axis, the second\'s star let go along that axis', t => {
    const { pairBoostBy, ownPlace, labSpeedOf } = m.pair_metric
    const { SCREEN_GAMMA, heldStill, kerrSeen } = m.shift_light
    const { LEAST_CLIMB } = m.units
    const levels = kept => 255 * Math.min(kept, 1) ** (1 / SCREEN_GAMMA)
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    // motionShift and framed of step_light.ts, as the orbit program reads them: the doublings of a motion (u in
    // light's speed) and of the turn of the observer who counts it toward the eye
    const shiftOf = (motion, frame, toEye) => {
      const uu = dot(motion, motion)
      const gamma = Math.sqrt(1 + uu)
      const along = dot(motion, toEye)
      const turn = frame.every(c => c === 0) ? 0 : Math.log2(Math.max(1 + dot(frame, toEye), LEAST_CLIMB))
      if (along <= 0) return turn - Math.log2(gamma - along)
      return turn + Math.log2((gamma + along) / (1 + Math.max(uu - along * along, 0)))
    }
    const eyes = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1]]
    const apart = 21
    const beside = Math.sqrt(2 * GM / apart)
    const rate = beside / apart
    const frame = 0.05
    const holeAt = (k, time) => k === 0 ? [0, 0, 0] : [apart * Math.cos(rate * time), apart * Math.sin(rate * time), 0]
    const holeSpeed = (k, time) => [-Math.sin(rate * time), Math.cos(rate * time), 0].map(c => (k === 0 ? -0.5 : 0.5) * beside * c)
    for (const { what, way, spin } of [
      { what: 'no spin', way: 1, spin: 0 },
      { what: 'its time run backwards', way: -1, spin: 0 },
      { what: 'the second spinning at 0.9', way: 1, spin: 0.9 }
    ]) {
      const spins = [0, spin]
      const axis = [0, 0, 1]
      for (const k of [0, 1]) {
        const o = 1 - k
        const star = createStar({
          capture: LEAST, farClock: 1, spin: [0, 0, 0],
          second: { mass: 1, x: apart, radius: 1, capture: leastCapture(spin), spinZ: spin }
        })
        // At rest in the hole's frame 4 r_s out: u = gamma (V_k - V_main) dt' / dtau, dt' / dtau = 1 / alpha there
        const a = 0.5 * spins[k]
        const energySq = (16 - 4 + a * a) / (16 + a * a)
        const own = pairBoostBy(holeSpeed(k, 0), 1, [0, 0, 0, 1])[3] / Math.sqrt(energySq)
        const out = k === 1 && spin > 0 ? [0, 0, 4] : [4 * (k === 0 ? -1 : 1), 0, 0]
        ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => {
          star.orbiters[name][0] = c < 3 ? holeAt(k, 0)[c] + out[c] : own * (holeSpeed(k, 0)[c - 3] - holeSpeed(0, 0)[c - 3])
        })
        const read = []
        let climbOff = 0
        for (let f = 0; f < 20000; f++) {
          // The time of the physics: the pair turns back where the stars' runs backwards
          const time = way * (f + 1) * frame
          const second = holeAt(1, time)
          star.second.x = second[0]
          star.second.y = second[1]
          star.fly(way * frame)
          if (star.age === 0) break
          const place = [star.orbiters.x[0], star.orbiters.y[0], star.orbiters.z[0]]
          const boosts = [0, 1].map(h => pairBoostBy(holeSpeed(h, time), 1, [0, 0, 0, 1]))
          const froms = [0, 1].map(h => ownPlace(place.map((c, i) => c - holeAt(h, time)[i]), boosts[h], [0, 0, 0]))
          const r = Math.hypot(...froms[k])
          const well = (r * r - r + a * a) / (r * r + a * a)
          if (!(well > LEAST_CLIMB)) break
          const gammaV = Math.sqrt(Math.max(energySq - well, 0) / well)
          const toward = froms[k].map(c => -way * c / r)
          const law = Float64Array.from(labSpeedOf(toward.map(c => c * gammaV), Math.sqrt(energySq / well), boosts[k], 1, [0, 0, 0]))
          const lawFrame = new Float64Array(3)
          const otherAway = Math.hypot(...froms[o])
          if (spins[o] > 0) kerrSeen(law, froms[o][0], froms[o][1], froms[o][2], 1, ...axis, spins[o], boosts[o][0], boosts[o][1], boosts[o][2], lawFrame)
          else heldStill(law, froms[o][0], froms[o][1], froms[o][2], 1 - 1 / otherAway, boosts[o][0], boosts[o][1], boosts[o][2])
          const seen = [...star.orbiters.drawnLight.subarray(0, 3)]
          const seenFrame = [...star.orbiters.drawnLight.subarray(4, 7)]
          const lawSeen = [...law].map(c => way * c)
          const lawTurn = [...lawFrame].map(c => way * c)
          // Climb out of the pair's metric: each well at its distance in that hole's frame (Kerr's on the axis round
          // the spinning hole), with the terms the two share, Einstein, Infeld and Hoffmann's interaction and the
          // gauge's (e the unit line from the main hole to the second), and each hole's acceleration's -(r_s / 2)(n .
          // w) / c^2, either hole at half of the circle's: rate^2 times the line toward the other
          const wellOf = h => {
            const d = Math.hypot(...froms[h])
            if (!(spins[h] > 0)) return 1 - 1 / d
            const s = 0.5 * spins[h]
            const up = dot(froms[h], axis) / d
            return 1 - d / (d * d + s * s * up * up)
          }
          const line = holeAt(1, time)
          const e = line.map(c => c / apart)
          const r1 = Math.hypot(...froms[0])
          const r2 = Math.hypot(...froms[1])
          const falls = [line.map(c => 0.5 * rate * rate * c), line.map(c => -0.5 * rate * rate * c)]
          const lapse = wellOf(0) * wellOf(1) + 0.5 / apart * (1 / r1 + 1 / r2) -
            0.5 * (dot(froms[0], froms[1]) / (r1 * r2) * (1 / (r1 * r1) + 1 / (r2 * r2)) + dot(e, froms[0]) / r1 ** 3 - dot(e, froms[1]) / r2 ** 3) -
            0.5 * (dot(froms[0], falls[0]) / r1 + dot(froms[1], falls[1]) / r2)
          climbOff = Math.max(climbOff, Math.abs(star.orbiters.drawnLight[3] - 0.5 * Math.log2(lapse)))
          for (const toEye of eyes) read.push({ r, toEye, got: shiftOf(seen, seenFrame, toEye), law: shiftOf(lawSeen, lawTurn, toEye) })
        }
        const name = `${what}, the hole ${k === 0 ? 'main' : 'second'}`
        t.above(`${name}: the frames read`, read.length / eyes.length, 8)
        t.below(`${name}: its climb's doublings off the pair's metric's, the wells at its distances in the holes' frames`, climbOff, 1e-9)
        let worstLevels = 0
        let worstTurn = 0
        let worst = read[0]
        for (const toEye of eyes) {
          const seenAlong = read.filter(one => one.toEye === toEye)
          const lit = 0.5 / Math.max(...seenAlong.map(({ law }) => 2 ** (4 * law)))
          for (const one of seenAlong) {
            const off = Math.abs(levels(lit * 2 ** (4 * one.got)) - levels(lit * 2 ** (4 * one.law)))
            if (off > worstLevels) {
              worstLevels = off
              worst = one
            }
            worstTurn = Math.max(worstTurn, 255 * Math.abs(one.got - one.law))
          }
        }
        t.below(`${name}, at Beaming 4: the levels its light stands off at most, at ${worst.r.toFixed(3)} r_s`, worstLevels, 1)
        t.below(`${name}, at Beaming 0: the levels its colour's turn stands off at most`, worstTurn, 1)
      }
    }
  })

  // An orbiting star climbs out of the pair's metric as the field's particles do (pairLapse of step_light.ts, its twin
  // in pair_metric.ts): sqrt(-g_00) (pairMetric), the product of the wells with the terms the two share; the bare
  // product is some 0.005 of a doubling off where it starts
  law('Round a still pair an orbiting star climbs out of the pair\'s metric, as the field does: two equal still holes 10 r_s apart, a star let go at rest 4 r_s behind the main one and 4 to its side, its climb\'s doublings those of -g_00 of pairMetric where it stands within 1e-9 each frame of 100 of its fall, where the product of the two wells stands off them by over 1e-3', t => {
    const { pairRow, pairMetric } = m.pair_metric
    const apart = 10
    const star = createStar({ capture: LEAST, second: { mass: 1, x: apart, radius: 1, capture: LEAST } })
    ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => { star.orbiters[name][0] = [-4, 4, 0, 0, 0, 0][c] })
    const row = pairRow({ first: [0, 0, 0], second: [apart, 0, 0], sizes: [1, 1], floors: [PAIR_FLOOR, PAIR_FLOOR] }, 1)
    const metric = new Array(10).fill(0)
    let off = 0
    let productOff = 0
    let read = 0
    for (let f = 0; f < 100; f++) {
      star.fly(0.1)
      if (star.age === 0) break
      const place = [star.orbiters.x[0], star.orbiters.y[0], star.orbiters.z[0]]
      pairMetric(row, place, metric)
      const climbed = star.orbiters.drawnLight[3]
      off = Math.max(off, Math.abs(climbed - 0.5 * Math.log2(-metric[0])))
      const wells = (1 - 1 / Math.hypot(...place)) * (1 - 1 / Math.hypot(place[0] - apart, place[1], place[2]))
      productOff = Math.max(productOff, Math.abs(climbed - 0.5 * Math.log2(wells)))
      read++
    }
    t.is('the frames read before any surface took it', read, 100)
    t.below('its climb\'s doublings off -log2(-g_00) / 2 of the pair\'s metric where it stands', off, 1e-9)
    t.above('and the product of the two wells\' off them', productOff, 1e-3)
  })

  // Round a lone still hole in a growing space the scene takes the comoving camera, whose hole is "lighter" than the
  // one Size draws; the step pulls with that mass (holeMass) and the stars circle it: their well, its lift and the
  // growth's push are that hole's. From advance's row: each star's place at the stretch's end, in Size's r_s, and the
  // climb its light ends with, the high half of the row's fourth light slot, a half float of its doublings at Redshift
  // 1
  const halfValue = bits => {
    const exponent = (bits >>> 10) & 0x1f
    const fraction = bits & 0x3ff
    const value = exponent === 0 ? fraction * 2 ** -24 : (1 + fraction / 1024) * 2 ** (exponent - 15)
    return bits & 0x8000 ? -value : value
  }
  law('In a growing space the orbiting stars circle the comoving camera\'s lighter hole: at Expansion 0.15 and 0.5 round the default hole each star\'s climb is the well of the mass the step pulls with, -log2 of holeWell(r / mass) / 2 at its lift, to a half float\'s 2^-10 of itself', t => {
    const { STRETCH_FLOATS, STRETCH_LIGHT } = m.orbiters
    const { holeWell } = m.units
    for (const expansion of [0.15, 0.5]) {
      const { scene, input } = sceneOf(m, { fieldEnabled: false, orbitCount: 16, orbitEccentricity: 0, gravityRedshift: 1, expansion })
      for (let frame = 0; frame < 30; frame++) scene.advance(1 / 60, input)
      const { orbitRow: row, orbitCount: count, step } = scene.frame
      t.above(`Expansion ${expansion}: the hole the step pulls with is lighter than Size's, its mass`, 1, step.holeMass)
      t.above(`Expansion ${expansion}: its turnaround radius stands past the photon sphere, r_s`, step.holeLift, 0)
      const bits = new Uint32Array(row.buffer, row.byteOffset, row.length)
      let read = 0
      let worst = 0
      for (let i = 0; i < count; i++) {
        const o = i * STRETCH_FLOATS
        const r = Math.hypot(row[o + 4], row[o + 5], row[o + 6])
        if (!(r > 2 * step.holeMass) || r / step.holeMass >= 1.5 + step.holeLift) continue
        const climbed = halfValue(bits[o + STRETCH_LIGHT + 3] >>> 16)
        const want = 0.5 * Math.log2(holeWell(r / step.holeMass, step.holeLift))
        worst = Math.max(worst, Math.abs(climbed - want) / Math.max(Math.abs(want), 1e-6))
        read++
      }
      t.above(`Expansion ${expansion}: stars read within the turnaround radius`, read, 0)
      t.below(`Expansion ${expansion}, the lighter hole ${step.holeMass.toFixed(3)} of Size's: a star's climb off its well's, a share`, worst, 2 ** -10)
    }
  })

  // Two stars let go at mirrored places of one parabola, alike in r_t, cross it in one frame; the second is what an earlier
  // pass left of a star, so its debris has a radius and a table of mass of its own. The step takes one star's debris a frame
  law('Two stars torn in one frame leave the debris of both, the second\'s a frame later: from the place and with the speed it was torn at, by its own mass and table; and a copy of the stars taken between the two keeps the one that waits', t => {
    const orbiters = createOrbiters(createRandom(1))
    const table = new Float64Array(STAR_TABLE)
    starTable(3, table)
    const tuning = {
      ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0,
      orbitEscape: Infinity, starRadius: 1, starMass: 1e-6, orbitStarIndex: 3, starTable: table
    }
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass: 1, radius: 1 })
    const fly = seconds => stepOrbiters(orbiters, 2, 200, 0.5, 1, seconds, SHADOW_RADII, bodies, EQUATOR, 1, 1, 1, palette, null, tuning, TURN, 0)
    fly(0)
    // r_t 100 r_s, the parabola's pericentre 50
    const L = Math.sqrt(2 * GM * 50)
    const speedSq = 2 * (GM / 150 + GM * L * L / 150 ** 3)
    for (const [i, side] of [[0, 1], [1, -1]]) {
      orbiters.x[i] = side * 150
      orbiters.y[i] = 0
      orbiters.z[i] = 0
      orbiters.vx[i] = -side * Math.sqrt(speedSq - (L / 150) ** 2)
      orbiters.vy[i] = side * L / 150
      orbiters.vz[i] = 0
    }
    const settled = new Float64Array(2)
    remnantStar(3, 0.9, table, orbiters.starTables.subarray(STAR_TABLE, 2 * STAR_TABLE), settled)
    orbiters.starShare[1] = 0.9
    orbiters.starReach[1] = Math.cbrt(0.9)
    orbiters.starIndex[1] = settled[1]
    const debris = () => orbiters.torn ? [...orbiters.tornAt.subarray(0, 15), ...orbiters.tornTable.subarray(0, STAR_TABLE)] : []
    let first = []
    for (let step = 0; step < 4000 && first.length === 0; step++) {
      fly(1)
      first = debris()
    }
    const copy = m.state_copy.copyState([orbiters])
    fly(1)
    const second = debris()
    fly(1)
    const third = debris()
    m.state_copy.putState(copy)
    fly(1)
    t.is('numbers of the debris the frame after the two were torn leaves', second.length, 15 + STAR_TABLE)
    t.is('and the frame after that one', third.length, 0)
    if (second.length === 0) return
    for (const [name, torn] of [['the first\'s', first], ['the second\'s', second]]) t.within(`${name} debris laid at r_t, r_s`, Math.hypot(torn[0], torn[1], torn[2]), 100, 1e-9)
    t.below('the second\'s place and speed off the first\'s turned half round', Math.max(...[0, 1, 2, 3, 4, 5].map(k => Math.abs(first[k] + second[k]))), 1e-9)
    t.within('the radius the first is laid by, r_s', first[13], 1, 1e-12)
    t.within('the second\'s, what an earlier pass had left', second[13], Math.cbrt(0.9), 1e-12)
    t.is('the second\'s table of mass, its own', second.slice(15).every((value, k) => value === orbiters.tornTable[k]) && Math.abs(second[15] / first[15] - 1) > 1e-3, true)
    t.is('the debris left once the copy taken between the two is put back, the same numbers', debris().join() === second.join(), true)
  })

  // A hole goes on while the debris of the star it tore waits: a second hole at 0.01 c across the line from the main one,
  // 1e5 r_s off, whose tide there is some 1e-9 of the second's. Set off at speeds mirrored beside the hole as Galileo adds
  // them, the stars' own are mirrored to the order relativity's sum parts from it by: 0.1^2 of the 0.01 c, 1e-4 c
  law('Debris that waits a frame stands beside the hole that tore its star where that hole has come to, and leaves it as it was torn: of two stars a second hole on its way tears in one frame, both lie at r_t of it and part from it at mirrored speeds', t => {
    const orbiters = createOrbiters(createRandom(1))
    const table = new Float64Array(STAR_TABLE)
    starTable(3, table)
    const tuning = {
      ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0,
      orbitEscape: Infinity, starRadius: 1, starMass: 1e-6, orbitStarIndex: 3, starTable: table
    }
    const [away, speed, frame] = [1e5, 0.01, 1]
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass: 1, radius: 1 })
    Object.assign(bodies[1], { mass: 1, radius: 1, x: away })
    let frames = 0
    const fly = seconds => {
      if (seconds > 0) bodies[1].y = speed * frame * ++frames
      stepOrbiters(orbiters, 2, 200, 0.5, 1, seconds, SHADOW_RADII, bodies, EQUATOR, 1, 1, 1, palette, null, tuning, TURN, 0)
    }
    fly(0)
    for (const [i, side] of [[0, 1], [1, -1]]) {
      const place = [away + side * 150, 0, 0, -side * 0.06, side * 0.02 + speed, 0]
      ;['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((name, c) => { orbiters[name][i] = place[c] })
    }
    // Each star's debris, with where the hole stood as the frame that leaves it began
    const left = []
    for (let step = 0; step < 4000 && left.length < 2; step++) {
      const stood = [away, speed * frame * frames, 0]
      fly(frame)
      if (orbiters.torn) left.push({ frame: step, stood, at: Array.from(orbiters.tornAt) })
    }
    t.is('stars that left debris', left.length, 2)
    const [first, second] = left
    t.is('frames between the two', second.frame - first.frame, 1)
    t.within('the second\'s debris from the hole as its frame begins, r_s', Math.hypot(...[0, 1, 2].map(c => second.at[c] - second.stood[c])), 100, 1e-9)
    t.near('the speed the hole is told to have, c', second.at[7], speed, 1e-9)
    t.below('the second\'s speed beside the hole off the first\'s turned half round, c', Math.max(...[0, 1, 2].map(c => Math.abs(first.at[3 + c] - first.at[6 + c] + second.at[3 + c] - second.at[6 + c]))), 1e-4)
  })

  law('A surface takes a star where its path meets it, not where the chord of a step does: with the surface a ten-thousandth inside its pericentre the default orbit passes three times, with it a ten-thousandth outside the first pass ends it, round a hole of Size 0.5 as of 8', t => {
    const a = 4 * SHADOW_RADII
    const turn = 2 * Math.PI * Math.sqrt(a * a * a / GM)
    for (const frame of [FRAME, LONGEST_FRAME]) {
      for (const [side, share, passes] of [['inside', 1 - 1e-4, true], ['outside', 1 + 1e-4, false]]) {
        const star = createStar({ capture: share * a * 0.5 })
        let flown = 0
        do {
          star.fly(frame)
          flown += frame
        } while (flown < 3.5 * turn && star.age > 0)
        t.is(`in frames of ${frame} r_s / c, the surface a ten-thousandth ${side} the pericentre: the star flies on`, star.age > 0, passes)
      }
    }
  })

  // A frame at a small Size is a long time for a star: 10.4 r_s / c at Size 0.5% and 60 Hz, 0.65 at 8%. A star's place after a
  // thousand of them, by the far camera's clock, is read against the geodesic followed by Runge and Kutta's fourth order in
  // steps of 0.02 r_s / c, whose own error is a thousandth of the bar. The bar is what the default orbit at Size 8 misses its
  // place by in even pieces of 0.12 r_s / c, the step a frame of it takes at the field's pace: the steps at Size 0.5 keep it
  const frameAt = size => LIGHT_SPEED / REFERENCE_FPS * SHADOW_RADII / (size / 100)
  const geodesicAfter = (state, time) => {
    const rate = ([x, y, u, v]) => {
      const r = Math.hypot(x, y)
      const L = x * v - y * u
      const along = (x * u + y * v) / r
      const well = 1 - 1 / r
      const energy = Math.sqrt(along * along + well * (1 + L * L / (r * r)))
      const pace = well / energy
      const pull = -GM * (1 + 3 * L * L / (r * r)) / (r * r * r)
      return [u * pace, v * pace, pull * x * pace, pull * y * pace]
    }
    const steps = Math.ceil(time / 0.02)
    const h = time / steps
    let s = state
    const on = (k, by) => s.map((value, i) => value + k[i] * by)
    for (let i = 0; i < steps; i++) {
      const a = rate(s)
      const b = rate(on(a, h / 2))
      const c = rate(on(b, h / 2))
      const d = rate(on(c, h))
      s = s.map((value, k) => value + h / 6 * (a[k] + 2 * b[k] + 2 * c[k] + d[k]))
    }
    return s
  }
  law('A star stands within 2.4e-4 r_s of its place after a thousand 60 Hz frames, round a hole of Size 0.5% as of 8%: its steps are as long as the error they may make, no share of the frame', t => {
    for (const [name, orbit] of [['the default orbit', { size: 4, eccentricity: 0.5 }], ['an orbit from 3.6 to 6.8 r_s', { size: 2, eccentricity: 0.3 }]]) {
      for (const size of [8, 1.8, 0.5]) {
        const star = createStar({ ...orbit, farClock: 1 })
        const from = stateOf(star)
        const frame = frameAt(size)
        for (let count = 0; count < 1000; count++) star.fly(frame)
        const [x, y] = geodesicAfter([from[0], from[1], from[3], from[4]], 1000 * frame)
        t.below(`${name}, Size ${size}%: how far it stands from its place after a thousand frames, r_s`, Math.hypot(star.x - x, star.y - y), 2.4e-4)
      }
    }
  })
}
