// Matter on the sheet (src/lib/step_sheet.ts; docs/scene.md, "Particles on the sheet"): what lives in the main
// hole's equator falls by the law matter in orbit falls by in space, Newton's pull with relativity's term in
// its own time, which is the Schwarzschild geodesic's. Along it the energy per mass E and the angular momentum
// L hold, and the speed by its own clock at r is sqrt(E^2 - 1 + r_s / r + L^2 r_s / r^3) c, with no bound:
// past light's inside the last stable orbit. A bound orbit turns where that speed is all round the hole,
// (1 - r_s / r)(1 + L^2 / r^2) = E^2, and none turns inside 2 r_s.
// Round a hole that spins it moves by Kerr's geodesic in the equator of the spin's part along the sheet's
// normal, the law matter in space moves by (kerr_orbit.ts): E and L hold, circles go round at Kerr's rate
// with the speed Kerr's law gives them, and an orbit turns where Carter's R(r) is 0, the last stable one
// 1.16 r_s out going with a spin of 0.9 and 0.62 with 0.998. The sheet there is Kerr's equator (sheet_kerr.ts),
// and its bottom the circle light runs round with the spin, 0.779 and 0.537 r_s: inside every circle Kerr
// keeps matter on.
//
// A frame of its fall, sheetFall, lives on the card alone: it is cut out of the step's text by name (cut.mjs)
// and worked out in Node (glsl_run.mjs), as a card rounds it and in doubles, frame after frame, on the numbers
// the scene hands the step with Particles on Sheet on. What the rest of the step does with it (Orbit Drag, the
// stroke, a birth) needs the card: `node scripts/lab.mjs step --sheet --records ...` reads it back, and
// `--aim 3 --sheet` shoots matter across the well's bottom (docs/scene.md).
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf } from './stand_in.mjs'

export default function sheetMatter ({ law }, m) {
  const { SHADOW_RADII, LAST_ORBIT, PHOTON_SPHERE } = m.units
  const { lastOrbit, orbitRate, kerrHeld, kerrClock } = m.kerr_orbit
  const { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers } = m.field_step
  const text = cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'sheetFall').text
  const falls = { exact: readGlsl(text), card: readGlsl(text, CARD) }
  // The main hole alone, spinning at `spin` along the sheet's normal; "rushed" is the step's, which main clears
  // before each step
  const FALL = 'rushed = 0.0; vec2 at = vec2(x, y); vec2 speed = vec2(vx, vy); int taken = sheetFall(at, speed, bottom, vec2(0.0), 0.0, spin, 0.0);'
  const GIVES = ['at.x', 'at.y', 'speed.x', 'speed.y', 'float(taken)', 'rushed']
  // Lengths on the sheet are in the hole's radii, a Schwarzschild radius 1 / SHADOW_RADII of one; its well's
  // bottom at Well Width 1 is the photon sphere
  const RS = 1 / SHADOW_RADII
  const BOTTOM = PHOTON_SPHERE * RS
  // Round a hole spinning at `spin` along the sheet's normal the bottom is the circle light runs round with the
  // spin, or the sphere of no return where that lies farther out (kerrSheetTaken, as sheetWell hands it), in the
  // hole's radii
  const bottomOf = spin => (spin === 0 ? BOTTOM : m.sheet_kerr.kerrSheetTaken(spin) * RS)

  // The step's numbers at the scene's defaults with Particles on Sheet on, Well Width 1, and `settings` over
  // them; light's speed in the hole's radii a 60 Hz frame, the world's where the hole pulls (lightIn)
  const fieldOf = settings => {
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    fillStepNumbers(numbers, frameOf(m, { gridRide: 1, gridWellWidth: 1, ...settings }).step, 0, 0)
    const at = name => numbers[STEP_SLOTS[name]]
    return { numbers, light: at('light') / at('holeRadius') }
  }
  const CLOCKS = [['Far Clock 1', {}], ['Far Clock 0', { gravityFarClock: 0 }]]
  const SCALES = [1, 6]

  // A particle on the sheet let go at `r` Schwarzschild radii moving round the hole at `u` of light's speed, all
  // of it across the radius: its energy squared and angular momentum as the geodesic keeps them, in r_s and c,
  // and nature's speed at a distance for those
  const orbitOf = (r, u) => {
    const energySq = (1 - 1 / r) * (1 + u * u)
    const momentum = r * u
    return { r, u, energySq, momentum, speedAt: at => Math.sqrt(energySq - 1 + 1 / at + momentum * momentum / at ** 3) }
  }
  // A circular orbit's speed by relativity's term, in light's: u^2 = r g / (1 - 3 r g / c^2), r g = c^2 r_s / 2r
  const circular = r => Math.sqrt(1 / (2 * r) / (1 - 3 / (2 * r)))
  // The speed at the apocentre `r` of the orbit that turns again at `turn`, in light's
  const passing = (r, turn) => Math.sqrt((1 / r - 1 / turn) / ((1 - 1 / r) / (r * r) - (1 - 1 / turn) / (turn * turn))) / r

  // Steps the particle frame after frame by sheetFall, each `scale` 60 Hz frames long, at most `most` of them,
  // from `state` ({ x, y, vx, vy } in the hole's radii, radii a frame): each frame's end in r_s and light's
  // speed, until the bottom takes it. Round a hole spinning at `spin` along the sheet's normal, whose bottom
  // stands `bottom` out, in the hole's radii; `fallBy` steps it by a reader of the fall of its own
  const fallBy = reader => (field, state, scale, most, { spin = 0, bottom = bottomOf(spin) } = {}) => {
    const numbers = Float32Array.from(field.numbers)
    numbers[STEP_SLOTS.frameScale] = scale
    let { x, y, vx, vy } = state
    const frames = []
    let rushed = 0
    for (let frame = 0; frame < most; frame++) {
      const [ax, ay, sx, sy, taken, rush] = reader({ x, y, vx, vy, bottom, spin }, FALL, GIVES, { u_step: numbers })
      if (rush > 0) rushed++
      if (taken > 0) return { frames, rushed, taken: true, last: { x, y, vx, vy }, takenAt: Math.hypot(ax, ay) / RS, takenSpeed: Math.hypot(sx, sy) / field.light }
      ;[x, y, vx, vy] = [ax, ay, sx, sy]
      frames.push({ rs: Math.hypot(x, y) / RS, speed: Math.hypot(vx, vy) / field.light, state: { x, y, vx, vy } })
    }
    return { frames, rushed, taken: false }
  }
  const fall = (how, ...rest) => fallBy(falls[how])(...rest)
  const startOf = (orbit, field) => ({ x: orbit.r * RS, y: 0, vx: 0, vy: orbit.u * field.light })

  law('Matter on the sheet let go at the last stable orbit falls down the well as the geodesic falls, and the bottom takes it at nature\'s speed there, 1.2 c', t => {
    // Nature's speed at the photon sphere for the last stable orbit's E^2 = 8/9 and L = sqrt(3) r_s c
    t.near('nature\'s speed at the photon sphere of matter that leaves the last stable orbit, in light\'s', orbitOf(LAST_ORBIT, circular(LAST_ORBIT)).speedAt(PHOTON_SPHERE), Math.sqrt(13 / 9), 1e-12)
    // It is let go at 0.999 of the circular orbit's speed, so it leaves the orbit within a few turns
    const orbit = orbitOf(LAST_ORBIT, 0.999 * circular(LAST_ORBIT))
    for (const [clock, settings] of CLOCKS) {
      const field = fieldOf(settings)
      for (const scale of SCALES) {
        for (const how of ['card', 'exact']) {
          const run = fall(how, field, startOf(orbit, field), scale, 2000)
          const at = `${clock}, frameScale ${scale}, ${how === 'card' ? 'as a card rounds it' : 'in doubles'}`
          t.is(`${at}: the bottom takes it`, run.taken, true)
          const widest = Math.max(...run.frames.map(f => Math.abs(f.speed - orbit.speedAt(f.rs)) / orbit.speedAt(f.rs)))
          t.below(`${at}: the widest gap of its speed by its own clock from nature's, over the ${run.frames.length} frames' ends of its fall, a share`, widest, 0.001)
          // The last frame before the bottom again, in 64ths of a 60 Hz frame: the last end before it took
          // the particle stands at the bottom's edge
          const near = fall(how, field, run.last, 1 / 64, 64 * scale + 1).frames.at(-1)
          t.below(`${at}: where it stood a 64th of a frame before the bottom took it, r_s`, near.rs, PHOTON_SPHERE * 1.01)
          t.within(`${at}: its speed there, in light's, against nature's`, near.speed, orbit.speedAt(near.rs), 0.001)
        }
      }
    }
  })

  law('A bound orbit on the sheet that passes inside the last stable orbit comes back out with its energy, and the bottom takes each orbit nature sends below it', t => {
    // Orbits let go at their farthest, 3 to 13 r_s out, at shares of a circular orbit's speed there, and six
    // tuned to turn again 2.1 to 2.8 r_s from the hole, inside the last stable orbit; the circle at the last
    // stable orbit itself is left out, nature's knife edge
    const orbits = []
    for (const r of [3, 4, 6, 9, 13]) for (const share of [0.3, 0.5, 0.7, 0.85, 1]) if (r !== LAST_ORBIT || share !== 1) orbits.push(orbitOf(r, share * circular(r)))
    for (const r of [9, 13]) for (const turn of [2.1, 2.4, 2.8]) orbits.push({ ...orbitOf(r, passing(r, turn)), turn })
    // Where nature turns each: the nearest r below its start where its speed is all round the hole, or none
    // above the bottom
    for (const orbit of orbits) {
      orbit.turnsAt = orbit.turn ?? null
      for (let x = orbit.r - 1e-6; orbit.turnsAt === null && x > PHOTON_SPHERE; x -= 1e-4) {
        if (orbit.energySq < (1 - 1 / x) * (1 + orbit.momentum ** 2 / (x * x))) orbit.turnsAt = x
      }
    }
    for (const [clock, settings] of CLOCKS) {
      const field = fieldOf(settings)
      for (const scale of SCALES) {
        const at = `${clock}, frameScale ${scale}`
        let wrong = 0
        let left = 0
        let widest = 0
        let nearest = Infinity
        for (const orbit of orbits) {
          // Five seconds: a turn of the widest orbit
          const run = fall('card', field, startOf(orbit, field), scale, Math.ceil(300 / scale))
          if (run.taken !== (orbit.turnsAt === null)) wrong++
          if (run.taken) continue
          if (run.frames.some(f => f.rs > orbit.r * 1.01)) left++
          for (const f of run.frames) {
            const { x, y, vx, vy } = f.state
            const ur = (x * vx + y * vy) / Math.hypot(x, y) / field.light
            const aroundSq = (vx * vx + vy * vy) / field.light ** 2 - ur * ur
            const energy = Math.sqrt((1 - 1 / f.rs) * (1 + aroundSq) + ur * ur)
            widest = Math.max(widest, Math.abs(energy / Math.sqrt(orbit.energySq) - 1))
          }
          // Where an orbit turns follows from its energy and angular momentum, which the step keeps (the line
          // below, and the pull is along the radius); a frame's end only shows that it passed inside
          if (orbit.turn) nearest = Math.min(nearest, ...run.frames.map(f => f.rs))
        }
        t.is(`${at}: of ${orbits.length} orbits, those the bottom took and nature does not send below it, or nature does and it did not`, wrong, 0)
        t.is(`${at}: those that came back out farther than they were let go from`, left, 0)
        t.below(`${at}: the widest change of a bound orbit's energy per mass over five seconds, a share of it`, widest, 0.001)
        t.below(`${at}: the nearest the six that turn 2.1 to 2.8 r_s out stood at a frame's end, inside the last stable orbit, r_s`, nearest, LAST_ORBIT)
      }
    }
  })

  // ---- Round a hole that spins: Kerr's law in the equator of the spin's part along the sheet's normal ----
  // The spins the laws are held at, the spin along the sheet's normal; a turn the first direction of the sheet
  // takes toward its second is with it
  const SPINS = [0.9, 0.998]
  // The well's bottom round each spin, as the scene hands it to the fall (sheetWell), in r_s
  const bottomRs = spin => bottomOf(spin) / RS
  // The share of its distance a piece of the fall may carry matter (SHEET_PIECE of the step's text): the angle
  // a piece of a circle turns through
  const PIECE = Number(text.match(/const float SHEET_PIECE = ([0-9.]+);/)[1])
  // The fall with its pieces half as long and twice as many a frame, for the leapfrog's order
  const finerText = text.replace(/const float SHEET_PIECE = [0-9.]+;/, `const float SHEET_PIECE = ${PIECE / 2};`).replace(/const int SHEET_STEPS = ([0-9]+);/, (_, steps) => `const int SHEET_STEPS = ${2 * Number(steps)};`)
  const finer = { card: readGlsl(finerText, CARD), exact: readGlsl(finerText) }
  // A frame's end's Kerr constants (kerrHeld): E, L in r_s c, K and Q
  const heldOf = (state, field, spin) => {
    const out = new Float64Array(4)
    kerrHeld(state.x / RS, state.y / RS, 0, state.vx / field.light, state.vy / field.light, 0, 0, 0, 1, spin, out)
    return out
  }
  // Nature's circle in a spinning hole's equator (Bardeen, Press and Teukolsky 1972), going with the spin or
  // against it (below 0): its speed round the hole, L / r in light's, and how much slower the pull brings back
  // what leaves it than it goes round, (kappa / Omega)^2 = 1 - 6 M / r + 8 a sqrt(M) / r^1.5 - 3 a^2 / r^2,
  // in r_s and c (M is r_s / 2)
  const circleOf = (r, spin) => {
    const a = 0.5 * spin
    const g = Math.sqrt(0.5)
    const q = Math.sqrt(r)
    const speed = g * (r * r - 2 * a * g * q + a * a) / (r ** 1.75 * Math.sqrt(r * q - 1.5 * q + 2 * a * g))
    const m = 2 * r
    return { speed, back: 1 - 6 / m + 8 * spin / m ** 1.5 - 3 * spin * spin / (m * m) }
  }
  // Carter's R(r) of a body in the equator, E and L in r_s units, at r r_s from a hole of spin `spin`, in
  // units of M: [E (r^2 + a^2) - a L]^2 - Delta (r^2 + (L - a E)^2), the square of its speed along the radius
  // in Mino's time. A bound orbit turns where it is 0
  const carterR = (r, spin, energy, momentum) => {
    const x = 2 * r
    const ell = 2 * momentum
    const delta = x * x - 2 * x + spin * spin
    return (energy * (x * x + spin * spin) - spin * ell) ** 2 - delta * (x * x + (ell - spin * energy) ** 2)
  }
  // How far a circle set going at `r` r_s strayed from its distance, a share, and how far it went round
  // against Kerr's rate, a share, over a second of `scale` frames, stepped by `how`
  const circleRun = (how, field, spin, sense, r, scale, clock) => {
    const start = { x: r * RS, y: 0, vx: 0, vy: sense * circleOf(r, sense * spin).speed * field.light }
    // Kerr's rate, radians a 60 Hz frame: by a far camera's clock at Far Clock 1, by the body's own at 0
    const pace = new Float64Array(2)
    kerrClock(r, 0, 0, 0, 0, 1, spin, heldOf(start, field, spin), pace)
    const rate = sense * orbitRate(r, sense * spin) * field.light / RS / (clock === 0 ? pace[0] : 1) * scale
    const run = (how === 'finer' ? fallBy(finer.exact) : fall.bind(null, how))(field, start, scale, Math.ceil(60 / scale), { spin })
    // The angle it went round, each frame's turn read beside Kerr's, so a frame that turns past half a turn is
    // counted whole
    let before = 0
    let turned = 0
    for (const f of run.frames) {
      const angle = Math.atan2(f.state.y, f.state.x)
      const off = angle - before - rate
      turned += rate + off - 2 * Math.PI * Math.round(off / (2 * Math.PI))
      before = angle
    }
    return { taken: run.taken, strayed: Math.max(...run.frames.map(f => Math.abs(f.rs / r - 1))), slipped: Math.abs(turned / (rate * run.frames.length) - 1) }
  }

  law('Round a spinning hole matter on the sheet keeps Kerr\'s circles in the equator: set going at the speed of nature\'s circle, with the spin or against it, it holds its distance, goes round at Kerr\'s rate within the leapfrog\'s own swing and the bottom never takes it, and the second order brings it to them', t => {
    for (const spin of SPINS) {
      t.below(`Spin ${spin}: the well's bottom, r_s, against the last stable orbit going with it`, bottomRs(spin), lastOrbit(spin, 1))
      for (const sense of [1, -1]) {
        // Circles outside the last stable orbit, at 1.1, 2.2 and 4.4 times it: with a spin of 0.998 from 0.68 r_s.
        // At Far Clock 0 the step runs in the body's own time, and near a fast spin a frame needs more pieces than
        // SHEET_STEPS, a bound of frame time (step_sheet.ts): there the circles start outside 1.5 r_s too
        for (const [clock, settings] of CLOCKS) {
          const inner = 1.1 * Math.max(lastOrbit(sense * spin, 1), settings.gravityFarClock === 0 ? PHOTON_SPHERE : bottomRs(spin))
          const field = fieldOf(settings)
          for (const r of [inner, 2 * inner, 4 * inner]) {
            // The leapfrog's own swing: a piece of a circle turns through PIECE, and the circle it keeps differs
            // from nature's by its square, which the pull brings back (kappa / Omega)^2 as hard as it goes round
            const swing = PIECE * PIECE / circleOf(r, sense * spin).back
            for (const scale of SCALES) {
              const at = `Spin ${spin} ${sense > 0 ? 'with' : 'against'} it, ${r.toFixed(3)} r_s, ${clock}, frameScale ${scale}`
              const run = circleRun('card', field, spin, sense, r, scale, settings.gravityFarClock ?? 1)
              t.is(`${at}: the bottom left it`, run.taken, false)
              t.below(`${at}: the widest gap of its distance from where it was set going over a second, a share, against the leapfrog's swing`, run.strayed, swing)
              t.below(`${at}: how far it went round in a second against Kerr's rate, a share off`, run.slipped, swing)
            }
          }
        }
      }
    }
    // Pieces half as long: the gaps fall by four, the leapfrog's second order, so they go to Kerr's circle. In
    // doubles: near a spinning hole a piece's room is its distance from the horizon (step_sheet.ts), and the
    // gaps of pieces half as long stand at the card's rounding, 1e-4 of the distance
    const field = fieldOf({})
    for (const spin of SPINS) {
      // 1.65 r_s out, clear of the marginal circles near the last stable orbit, where the gap falls faster
      const r = 1.1 * PHOTON_SPHERE
      const coarse = circleRun('exact', field, spin, 1, r, 1, 1)
      const fine = circleRun('finer', field, spin, 1, r, 1, 1)
      t.within(`Spin ${spin} with it, ${r.toFixed(3)} r_s: its distance's widest gap over its gap in pieces half as long`, coarse.strayed / fine.strayed, 4, 0.15)
      t.within('  its gap from Kerr\'s rate over the same in pieces half as long', coarse.slipped / fine.slipped, 4, 0.15)
    }
  })

  law('Round a spinning hole a bound orbit on the sheet keeps Kerr\'s energy and angular momentum, and the bottom takes each orbit nature sends below it and no other', t => {
    for (const spin of SPINS) {
      // Orbits let go at their farthest, 2 to 13 r_s out and outside the last stable orbit, with the spin and
      // against it, at shares of nature's circle's speed there (against a spin of 0.998 the photon orbit stands
      // at 2 r_s, where no circle goes round)
      const orbits = []
      for (const sense of [1, -1]) {
        for (const r of [2, 3, 4, 6, 9, 13]) {
          if (r > lastOrbit(sense * spin, 1)) for (const share of [0.5, 0.7, 0.85, 1]) orbits.push({ sense, r, share })
        }
      }
      for (const [clock, settings] of CLOCKS) {
        const field = fieldOf(settings)
        for (const scale of SCALES) {
          const at = `Spin ${spin}, ${clock}, frameScale ${scale}`
          let wrong = 0
          let left = 0
          let widest = 0
          let counted = 0
          for (const orbit of orbits) {
            const start = { x: orbit.r * RS, y: 0, vx: 0, vy: orbit.sense * orbit.share * circleOf(orbit.r, orbit.sense * spin).speed * field.light }
            const [energy, momentum] = heldOf(start, field, spin)
            // Where nature turns it: the nearest r below its start where Carter's R is 0, or none above the bottom
            let turnsAt = null
            for (let x = orbit.r - 1e-6; turnsAt === null && x > bottomRs(spin); x -= 1e-4) if (carterR(x, spin, energy, momentum) < 0) turnsAt = x
            // At Far Clock 0, in the body's own time, a frame near a fast spin needs more pieces than SHEET_STEPS
            // (step_sheet.ts): there only the orbits that turn outside 1.5 r_s are held
            if (settings.gravityFarClock === 0 && !(turnsAt > PHOTON_SPHERE)) continue
            counted++
            // Five seconds
            const run = fall('card', field, start, scale, Math.ceil(300 / scale), { spin })
            if (run.taken !== (turnsAt === null)) wrong++
            if (run.taken) continue
            for (const f of run.frames) {
              const [e, l] = heldOf(f.state, field, spin)
              widest = Math.max(widest, Math.abs(e / energy - 1), Math.abs(l / momentum - 1))
            }
            if (run.frames.some(f => f.rs > orbit.r * 1.01)) left++
          }
          t.is(`${at}: of ${counted} orbits, those the bottom took and nature does not send below it, or nature does and it did not`, wrong, 0)
          t.is(`${at}: those that came back out farther than they were let go from`, left, 0)
          t.below(`${at}: the widest change of a bound orbit's energy or angular momentum over five seconds, a share of it`, widest, 0.001)
        }
      }
    }
  })

  law('Round a spinning hole matter on the sheet let go at Kerr\'s last stable orbit falls down the well keeping its energy and angular momentum, and the bottom takes it, by the far camera\'s clock with no frame of it rushed', t => {
    // The last stable orbits with spins of 0.5, 0.9 and 0.998 and against 0.9 and 0.998, all outside the well's
    // bottom, the circle light runs round with the spin. At Far Clock 0, in the body's own time, a frame near a
    // fast spin needs more pieces than SHEET_STEPS, a cut for frame time (step_sheet.ts): there only those outside
    // 1.5 r_s, which may be rushed
    for (const [spin, sense] of [[0.9, -1], [0.998, -1], [0.5, 1], [0.9, 1], [0.998, 1]]) {
      const r = lastOrbit(sense * spin, 1)
      for (const [clock, settings] of CLOCKS) {
        if (settings.gravityFarClock === 0 && r < PHOTON_SPHERE) continue
        const field = fieldOf(settings)
        // It is let go at 0.999 of the circle's speed, so it leaves the orbit within a few turns
        const start = { x: r * RS, y: 0, vx: 0, vy: sense * 0.999 * circleOf(r, sense * spin).speed * field.light }
        const [energy, momentum] = heldOf(start, field, spin)
        for (const scale of SCALES) {
          const at = `Spin ${spin} ${sense > 0 ? 'with' : 'against'} it, from ${r.toFixed(4)} r_s, ${clock}, frameScale ${scale}`
          const run = fall('card', field, start, scale, 2000, { spin })
          t.is(`${at}: the bottom takes it`, run.taken, true)
          if (settings.gravityFarClock !== 0) t.is(`${at}: the frames of its fall rushed`, run.rushed, 0)
          let widest = 0
          for (const f of run.frames) {
            const [e, l] = heldOf(f.state, field, spin)
            widest = Math.max(widest, Math.abs(e / energy - 1), Math.abs(l / momentum - 1))
          }
          t.below(`${at}: the widest change of its energy or angular momentum over the ${run.frames.length} frames' ends of its fall, a share`, widest, 0.001)
        }
      }
    }
  })

  law('Matter on the sheet moves round the spin\'s part along the sheet\'s normal, and the step is handed the last stable orbit of that spin\'s equator', t => {
    const scenes = [
      ['Spin 0.9 along the line of flight (Spin Tilt 0)', { blackHoleSpin: 0.9, spinTilt: 0 }],
      ['Spin 0.9, Spin Tilt 80, the swirl following the spin', { blackHoleSpin: 0.9, spinTilt: 80 }],
      ['Spin 0.9, Spin Tilt 80, Swirl Follows Spin 0', { blackHoleSpin: 0.9, spinTilt: 80, orbitalSpinFollow: 0 }],
      ['Spin 0.998, Spin Tilt 0, Orbital Force turning against it', { blackHoleSpin: 0.998, spinTilt: 0, orbitalStrength: -50 }]
    ]
    // Where the sheet is the spin's equator, Bardeen's last stable orbits of the whole spin
    t.near('Spin 0.9 along the line of flight: the last stable orbit the step is handed, r_s, against Bardeen\'s going with it', frameOf(m, { gridRide: 1, ...scenes[0][1] }).step.sheetLastOrbit, 1.1604, 1e-4)
    t.near('Spin 0.998 against Orbital Force: the same against Bardeen\'s going against it', frameOf(m, { gridRide: 1, ...scenes[3][1] }).step.sheetLastOrbit, 4.4972, 1e-4)
    for (const [what, settings] of scenes) {
      const step = frameOf(m, { gridRide: 1, ...settings }).step
      // The sheet faces against the swirl's axis (placeSheet), and matter on it goes round that axis the way
      // Orbital Force turns (sheetBorn): with the spin's part along the normal where that part times the
      // swirl's sense is below 0
      const along = -(step.spinRight * step.swirlX - step.spinUp * step.swirlY - step.spinToward * step.swirlZ)
      t.near(`${what}: the last stable orbit the step is handed, r_s, against Kerr's in that equator`, step.sheetLastOrbit, lastOrbit(-along * step.orbitSense, 1), 1e-12)
    }
  })

  // What the lens and the holes take of a stroke laid on the sheet: the field's (stroke of step_stroke.ts) and the
  // flows' pieces (line_shaders.ts) read one text
  const laidText = cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'hiddenWithin', ['ridersThrough', 'u_ride_lensed', 'u_ride']).text
  law('What rides the sheet is drawn where the sheet lays it, as the sheet\'s own lines are: none of it is seen through the lens but Sheet Through Lens\'s share of what lies behind the nearer hole, with the sheet drawn or not, and a hole, a planet or a star hides the stretch of a stroke that passes behind it within its shadow or its surface, to a thousandth of the stroke, and no other', t => {
    for (const [what, settings, lensed, body] of [
      ['Particles on Sheet alone', {}, 0, 1], ['Sheet Through Lens 0.3, no lines drawn', { gridLensed: 0.3, gridSheet: 0 }, 0.3, 1],
      ['Sheet Through Lens 1 with its lines', { gridLensed: 1, gridSheet: 1 }, 1, 1], ['a star seen 1.6 radii out', { neutronSurface: 1.6 }, 0, 1.6],
      ['a planet seen 2.5 radii out', { planet: 1, planetSurface: 2.5 }, 0, 2.5]
    ]) {
      const frame = frameOf(m, { gridRide: 1, ...settings })
      t.near(`${what}: the share of the riders behind the hole the step gives the lens`, frame.step.rideLensed, lensed, 1e-6)
      if (settings.gridSheet > 0) t.near(`${what}: the share of the lines it gives it`, frame.grid.lensed, lensed, 1e-6)
      t.near(`${what}: how far out what stands at the hole hides them, in its shadow's radii`, frame.step.rideBody, body, 1e-6)
    }
    const numbers = new Float32Array(m.field_step.RIDE_FLOATS)
    m.field_step.fillRide(numbers, 1, 40, 0.3, 1.6)
    const laid = readGlsl(laidText, { ...CARD, uniforms: { u_ride: [...numbers] } })
    const [before, beside, past] = laid({}, '', ['ridersThrough(99.9, 100.0)', 'ridersThrough(100.0, 100.0)', 'ridersThrough(5000.0, 100.0)'])
    t.near('the share given the lens of what is nearer than the hole', before, 0, 0)
    t.near('of what is as far as it', beside, 0, 0)
    t.near('of what is farther, however far', past, 0.3, 1e-6)
    // Strokes round a hole at (30, -20) of a shadow 54 px in radius, 1 000 px from the camera, against the same
    // strokes read point by point: hidden where the point is behind the hole and within what stands there
    const hole = { x: 30, y: -20, radius: 54, away: 1000 }
    let seed = 11
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const POINTS = 4000
    let worst = 0
    let hides = 0
    let two = 0
    for (let i = 0; i < 400; i++) {
      const surface = i % 2 ? 1 : 1.6
      const long = [3, 30, 200][i % 3]
      const turn = 2 * Math.PI * random()
      const from = { x: hole.x + 260 * (random() - 0.5), y: hole.y + 260 * (random() - 0.5), away: 1000 + 200 * (random() - 0.3) }
      const to = { x: from.x + long * Math.cos(turn), y: from.y + long * Math.sin(turn), away: from.away + long * (random() - 0.5) }
      const [first, last] = laid({ ax: from.x, ay: from.y, az: from.away, bx: to.x, by: to.y, bz: to.away, hx: hole.x, hy: hole.y, hz: hole.radius, hw: hole.away, surface },
        'vec2 hidden = hiddenWithin(vec2(ax, ay), vec2(bx, by), vec2(az, bz), vec4(hx, hy, hz, hw), vec2(0.0), surface);', ['hidden.x', 'hidden.y'])
      let count = 0
      let enters = 1
      let leaves = 0
      for (let k = 0; k <= POINTS; k++) {
        const share = k / POINTS
        const at = name => from[name] + share * (to[name] - from[name])
        if (at('away') <= hole.away || Math.hypot(at('x') - hole.x, at('y') - hole.y) >= hole.radius * surface) continue
        count++
        enters = Math.min(enters, share)
        leaves = Math.max(leaves, share)
      }
      if (count > 0) hides++
      if (count > 0 && enters > 0 && leaves < 1) two++
      // The stretch hidden begins and ends where the points say, a stroke that is not hidden hides none
      worst = Math.max(worst, Math.abs(Math.max(last - first, 0) - count / POINTS))
      if (count > 2) worst = Math.max(worst, Math.abs(first - enters), Math.abs(last - leaves))
    }
    t.above('strokes of the 400 a hole hides some of', hides, 60)
    t.above('of them, strokes that run in on one side and out on the other', two, 10)
    t.below('the widest gap between the stretch hidden and the points that are, a share of the stroke', worst, 0.001)
  })
}
