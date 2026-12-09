// Matter on the sheet (src/lib/step_sheet.ts; docs/scene.md, "Particles on the sheet"): what lives in the main
// hole's equator falls by the law matter in orbit falls by in space, Newton's pull with relativity's term in
// its own time, which is the Schwarzschild geodesic's. Along it the energy per mass E and the angular momentum
// L hold, and the speed by its own clock at r is sqrt(E^2 - 1 + r_s / r + L^2 r_s / r^3) c, with no bound:
// past light's inside the last stable orbit. A bound orbit turns where that speed is all round the hole,
// (1 - r_s / r)(1 + L^2 / r^2) = E^2, and none turns inside 2 r_s.
//
// A frame of its fall, sheetFall, lives on the card alone: it is cut out of the step's text by name (cut.mjs)
// and worked out in Node (glsl_run.mjs), as a card rounds it and in doubles, frame after frame, on the numbers
// the scene hands the step with Particles on Sheet on. What the rest of the step does with it (Viscosity, the
// stroke, a birth) needs the card: `node scripts/lab.mjs step --sheet --records ...` reads it back, and
// `--aim 3 --sheet` shoots matter across the well's bottom (docs/scene.md).
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf } from './stand_in.mjs'

export default function sheetMatter ({ law }, m) {
  const { SHADOW_RADII, LAST_ORBIT, PHOTON_SPHERE } = m.units
  const { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers } = m.field_step
  const text = cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'sheetFall').text
  const falls = { exact: readGlsl(text), card: readGlsl(text, CARD) }
  const FALL = 'vec2 at = vec2(x, y); vec2 speed = vec2(vx, vy); int taken = sheetFall(at, speed, bottom, vec2(0.0), 0.0);'
  const GIVES = ['at.x', 'at.y', 'speed.x', 'speed.y', 'float(taken)']
  // Lengths on the sheet are in the hole's radii, a Schwarzschild radius 1 / SHADOW_RADII of one; its well's
  // bottom at Well Width 1 is the photon sphere
  const RS = 1 / SHADOW_RADII
  const BOTTOM = PHOTON_SPHERE * RS

  // The step's numbers at the scene's defaults with Particles on Sheet on, Well Width 1, and `settings` over
  // them; light's speed in the hole's radii a 60 Hz frame (lightIn)
  const fieldOf = settings => {
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    fillStepNumbers(numbers, frameOf(m, { gridRide: 1, gridWellWidth: 1, ...settings }).step, 0, 0)
    const at = name => numbers[STEP_SLOTS[name]]
    return { numbers, light: Math.sqrt(2 * SHADOW_RADII * at('gravityStrength') * at('holeRadius')) / at('holeRadius') }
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
  // speed, until the bottom takes it
  const fall = (how, field, state, scale, most) => {
    const numbers = Float32Array.from(field.numbers)
    numbers[STEP_SLOTS.frameScale] = scale
    let { x, y, vx, vy } = state
    const frames = []
    for (let frame = 0; frame < most; frame++) {
      const [ax, ay, sx, sy, taken] = falls[how]({ x, y, vx, vy, bottom: BOTTOM }, FALL, GIVES, { u_step: numbers })
      if (taken > 0) return { frames, taken: true, last: { x, y, vx, vy }, takenAt: Math.hypot(ax, ay) / RS, takenSpeed: Math.hypot(sx, sy) / field.light }
      ;[x, y, vx, vy] = [ax, ay, sx, sy]
      frames.push({ rs: Math.hypot(x, y) / RS, speed: Math.hypot(vx, vy) / field.light, state: { x, y, vx, vy } })
    }
    return { frames, taken: false }
  }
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
}
