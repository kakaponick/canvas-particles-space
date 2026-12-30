// The flight is the camera's and the holes' frame moving through the matter (docs/scene.md, "A change of the flight
// pushes everything at once"): a change of it accelerates that frame, and every body that moves in it and is not held
// to it feels the same push at once, added as relativity adds speeds.
//
// Held here:
// - flightKick, the law (step_laws.ts, and base_speed.ts for the stars; the mirror flightKick holds the two): its twin
//   against the boost written with rapidities
// - the main thread hands the card the flight the field last flew at beside the step's own: the step pushes every
//   particle in the frame the flight changes in
// - flightPush (step_sheet.ts), on the card alone: matter on the sheet takes the push's part in the sheet's plane; it
//   pushes the field in space too. Cut out of the step's text by name (cut.mjs), run in Node (glsl_run.mjs), in doubles
//   and as a card rounds, on the numbers and equator the scene hands the step
//
// What the step then does with it needs the card: `node scripts/lab.mjs step --before <flight> --records ...`
// (docs/scene.md).
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf, sceneOf, steadStar } from './stand_in.mjs'
import { RECORD, stepModel } from './step_model.mjs'

export default function flight ({ law }, m) {
  const { SETTLE_SCALE, bornSpeed, fieldLight, settleFalls } = m.particle_simulation
  const { flightKick, hubbleDrag } = m.base_speed
  const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
  const { FIELD_FLOATS, FIELD_DRIFT_FLOAT, FIELD_SHARE_FLOAT } = m.step_record
  const { createOrbiters, kickOrbiters } = m.orbiters
  const { createRandom } = m.random
  const { useParticleStore } = m.particle_store
  const defaults = useParticleStore.getState()
  const PARTICLES = defaults.numParticles
  // c at the defaults, scene units a 60 Hz frame at the hole's depth (1080p, 16:9): turns Base Speed, in c, into the
  // step's numbers
  const LIGHT = 1.2 * 1080 / 60 * (defaults.farZ * defaults.blackHoleDepth / 100) / (1920 / 2)
  // FASTER in c; FLIGHT and FASTER_FLIGHT in scene units a frame
  const FASTER = 2 * defaults.baseSpeed
  const FLIGHT = defaults.baseSpeed * defaults.flightDirection * LIGHT
  const FASTER_FLIGHT = FASTER * defaults.flightDirection * LIGHT
  // A step's numbers are single floats
  const FLOAT = 1e-6
  // Least and most flight (scene units a frame) the newborn `first` up to `last` were made at, from their records
  // (`sent`) and their step's numbers. bornSpeed (particle_simulation.ts) sends each toward the hole at its fall's
  // speed and round it at the flight's: flight = angular momentum about the hole / (distance from the line of flight
  // through the hole x share). Only those 100 units or more aside
  const flightsMadeAt = (sent, first, last, step) => {
    let least = Infinity
    let most = -Infinity
    for (let i = first; i < last; i++) {
      const o = i * FIELD_FLOATS
      const ox = sent[o] - step.holeWorldX
      const oy = sent[o + 1] - step.holeWorldY
      const oz = sent[o + 2] - step.holeWorldZ
      const [vx, vy, vz] = sent.subarray(o + FIELD_DRIFT_FLOAT, o + FIELD_DRIFT_FLOAT + 3)
      const aside = Math.hypot(ox, oy)
      if (aside < 100) continue
      const flight = Math.hypot(oy * vz - oz * vy, oz * vx - ox * vz, ox * vy - oy * vx) / aside / sent[o + FIELD_SHARE_FLOAT]
      least = Math.min(least, flight)
      most = Math.max(most, flight)
    }
    return { least, most }
  }

  // The boost in rapidities, in doubles: u_z = c a sinh z along the flight, a the share the speed across it gives, goes
  // to c a sinh(z - d), d the change of the flight's rapidity
  const boosted = (ux, uy, uz, from, to, c) => {
    const across = Math.sqrt(1 + (ux * ux + uy * uy) / (c * c))
    const turn = Math.asinh(to / c) - Math.asinh(from / c)
    return c * across * Math.sinh(Math.asinh(uz / (c * across)) - turn)
  }
  const FLIGHTS = [[1.5, 3], [3, 1.5], [1.5, 0], [0, 1.5], [1.5, -1.5], [300, 0], [0, 300], [300, 299.95], [1.5, 1.55], [50, 300]]
  const SPEEDS = [[0, 0, -1.95], [0, 0, -24], [10, -5, -1.95], [0, 13, 0], [40, 0, 20], [-60, 30, -80]]

  law('A change of the flight boosts a body\'s speed along the line of flight by the change of the flight\'s rapidity, and leaves its speed across the line', t => {
    let widest = 0
    let at = ''
    for (const [from, to] of FLIGHTS) {
      for (const [ux, uy, uz] of SPEEDS) {
        const got = flightKick(ux, uy, uz, from, to, LIGHT)
        const law = boosted(ux, uy, uz, from, to, LIGHT)
        const gap = Math.abs(got - law) / Math.max(1, Math.abs(law))
        if (gap > widest) {
          widest = gap
          at = `${from} to ${to}, u (${ux}, ${uy}, ${uz})`
        }
      }
    }
    t.below(`the widest gap from the boost by rapidities over ${FLIGHTS.length * SPEEDS.length} speeds, at ${at}`, widest, 1e-9)
  })

  law('Matter at rest in the flight before is at rest in the flight after, and two changes are the change from the first flight to the last', t => {
    for (const [from, to] of FLIGHTS) {
      const share = 1 + defaults.speedVariance * 2
      t.near(`a share ${share} of no flight, flown ${from} and pushed to ${to}`, flightKick(0, 0, -from, from, to, LIGHT), -to, 1e-9 * Math.max(1, Math.abs(to)))
    }
    for (const [ux, uy, uz] of SPEEDS) {
      const twice = flightKick(ux, uy, flightKick(ux, uy, uz, 1.5, 30, LIGHT), 30, 3, LIGHT)
      t.near(`u (${ux}, ${uy}, ${uz}) from 1.5 to 30 and on to 3, against from 1.5 to 3`, twice, flightKick(ux, uy, uz, 1.5, 3, LIGHT), 1e-9 * Math.max(1, Math.abs(twice)))
    }
  })

  law('Far below light\'s speed the push is the change of the flight, as Newton adds speeds, and with no speed of light it is that exactly', t => {
    const slow = flightKick(0.3, 0, -1.95, 1.5, 3, LIGHT)
    // The boost's first terms past Newton's go as (speed / c)^2
    t.near('a particle of the default flight, a step of the flight from 1.5 to 3 scene units a frame', slow, -1.95 - 1.5, 4 * (3.5 / LIGHT) ** 2 * 1.5)
    t.is('the same with no speed of light', flightKick(0.3, 0, -1.95, 1.5, 3, 0), -1.95 - 1.5)
  })

  // The field's steps in `calls`: each draw with transform feedback (first particle, count), the u_step numbers and
  // u_equator sent last (null before any). keptCalls copies every array handed: the renderer refills one for every step
  function stepsIn (calls) {
    const steps = []
    let numbers = null
    let equator = null
    let feeding = false
    // (the step's second program, told which particles it sees first, draws the step's picture and is no step)
    let program = null
    const pictures = new Set()
    for (const [name, args] of calls) {
      if (name === 'uniform4fv' && args[1]?.length === STEP_VECTOR_COUNT * 4) numbers = args[1]
      if (name === 'uniform3fv' && args[0]?.name === 'u_equator') equator = args[1]
      if (name === 'useProgram') program = args[0]
      if (name === 'uniform1ui' && args[0]?.name === 'u_afresh') pictures.add(program)
      if (name === 'beginTransformFeedback') feeding = !pictures.has(program)
      if (name === 'endTransformFeedback') feeding = false
      if (name === 'drawArrays' && feeding) steps.push({ first: args[1], count: args[2], numbers, equator })
    }
    return steps
  }
  const keptCalls = () => {
    const calls = []
    calls.push = (...items) => Array.prototype.push.apply(calls, items.map(([name, args]) => [name, args.map(arg => (ArrayBuffer.isView(arg) ? arg.slice() : arg))]))
    return calls
  }
  const flownOf = step => ({
    speed: step.numbers[STEP_SLOTS.speed],
    before: step.numbers[STEP_SLOTS.flightBefore],
    newbornFrom: step.numbers[STEP_SLOTS.newbornFrom],
    newbornFlight: step.numbers[STEP_SLOTS.newbornFlight]
  })
  const at = (input, settings) => ({ ...input, settings: { ...input.settings, ...settings } })

  // Reference for hubbleDrag (the step's and its twin's, mirror hubbleDrag): what a body keeps beside its flight, by
  // its own clock, after space grew by a. On four-velocities: boost by the flight's rapidity into its rest frame,
  // momentum x 1 / a, energy from that, boost back
  const dragOut = new Float64Array(3)
  function dragByRapidity (ux, uy, uz, flight, a, light) {
    const eta = Math.asinh(flight / light)
    const energy = Math.sqrt(1 + (ux * ux + uy * uy + uz * uz) / (light * light))
    const restZ = Math.cosh(eta) * uz / light + Math.sinh(eta) * energy
    const [x, y, z] = [ux / light / a, uy / light / a, restZ / a]
    const restEnergy = Math.sqrt(1 + x * x + y * y + z * z)
    return [x * light, y * light, (Math.cosh(eta) * z - Math.sinh(eta) * restEnergy) * light]
  }
  // At each flight (default, 16 times it, the slider's end): a body at rest in it, a fast streak, one crossing the line
  // of flight, one going round the hole faster than c by its own clock
  const DRAGGED = [1.5, 24, 300].flatMap(flight => [[0, 0, -flight], [0, 0, -16 * flight], [10, -5, -flight], [-60, 30, -80]].map(u => ({ u, flight })))

  law('As space grows by a, what a body keeps beside its flight falls as 1 / a, its momentum against space (Hubble\'s drag), at any speed: as the drag written with rapidities on its four-velocity, growing and shrinking', t => {
    for (const { u: [ux, uy, uz], flight } of DRAGGED) {
      for (const a of [Math.exp(0.001), Math.exp(1), Math.exp(12.8), Math.exp(-0.001), Math.exp(-3)]) {
        hubbleDrag(ux, uy, uz, flight, 1 / a, LIGHT, dragOut)
        const want = dragByRapidity(ux, uy, uz, flight, a, LIGHT)
        const most = Math.max(...want.map(Math.abs), 1)
        t.below(`u (${ux}, ${uy}, ${uz}) flying ${flight}, space grown by e^${Math.log(a).toFixed(3)}: the widest gap over the speed`, Math.max(...want.map((w, k) => Math.abs(dragOut[k] - w))) / most, 1e-9)
      }
    }
  })

  law('Space grown in steps drags a body as space grown once by all of them; matter at rest in its flight stays at rest in it; and with no speed of light the drag is Newton\'s, the speed beside the flight times 1 / a', t => {
    for (const { u: [ux, uy, uz], flight } of DRAGGED) {
      let [x, y, z] = [ux, uy, uz]
      for (let k = 0; k < 100; k++) {
        hubbleDrag(x, y, z, flight, Math.exp(-0.05), LIGHT, dragOut)
        ;[x, y, z] = dragOut
      }
      hubbleDrag(ux, uy, uz, flight, Math.exp(-5), LIGHT, dragOut)
      const most = Math.max(Math.abs(dragOut[0]), Math.abs(dragOut[1]), Math.abs(dragOut[2]), 1)
      t.below(`u (${ux}, ${uy}, ${uz}) flying ${flight}: a hundred steps of e^-0.05 against one of e^-5, the widest gap over the speed`, Math.max(Math.abs(x - dragOut[0]), Math.abs(y - dragOut[1]), Math.abs(z - dragOut[2])) / most, 1e-9)
      hubbleDrag(ux, uy, uz, flight, Math.exp(-2), 0, dragOut)
      t.near('with no speed of light, along the flight', dragOut[2], -flight + (uz + flight) * Math.exp(-2), 1e-9 * Math.max(1, Math.abs(uz)))
      t.near('and across it', dragOut[0], ux * Math.exp(-2), 1e-12)
    }
    for (const flight of [1.5, 300]) {
      hubbleDrag(0, 0, -flight, flight, Math.exp(-7), LIGHT, dragOut)
      t.near(`matter at rest in a flight of ${flight}, space grown by e^7`, dragOut[2], -flight, 1e-9 * flight)
    }
  })

  law('A step of Base Speed hands the step of the frame it happens in the flight the field last flew at, so every particle is pushed in that frame', t => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(0, input, false)
    scene.advance(1 / 60, input)
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER }))
    const change = flownOf(stepsIn(calls).at(-1))
    t.within('the step\'s flight, scene units a frame', change.speed, FASTER_FLIGHT, FLOAT)
    t.within('the flight the field last flew at, which it pushes every particle from', change.before, FLIGHT, FLOAT)
    t.is('the first record that is not pushed from it: none, the whole field is', change.newbornFrom, PARTICLES)
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER }))
    t.within('the flight before at the next step, which pushes nothing more', flownOf(stepsIn(calls).at(-1)).before, FASTER_FLIGHT, FLOAT)
  })

  law('The newborn of a growth in the frame of a change are made at the new flight and carried through their past at it, and the rest are pushed', t => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(0, input, false)
    scene.advance(1 / 60, input)
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER, numParticles: PARTICLES + 500 }))
    const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === 500 * FIELD_FLOATS)[1][2]
    const made = flightsMadeAt(sent, 0, 500, scene.frame.step)
    // A record holds single floats
    t.near('the least flight the newborn were made at, by their angular momentum, scene units a frame', made.least, FASTER_FLIGHT, 1e-4)
    t.near('the most', made.most, FASTER_FLIGHT, 1e-4)
    const steps = stepsIn(calls)
    const past = steps.slice(0, -1).map(flownOf)
    t.above('the steps of their past', past.length, 0)
    t.is('their past pushes nothing: the flight before is the step\'s in each', past.every(step => step.before === step.speed && step.newbornFlight === step.speed), true)
    const own = flownOf(steps.at(-1))
    t.within('the frame\'s own step pushes the rest from the flight they flew', own.before, FLIGHT, FLOAT)
    t.is('from the first newborn on, records pushed from the flight they were made at', own.newbornFrom, PARTICLES)
    t.is('which is the step\'s own: they are not pushed', own.newbornFlight, own.speed)
  })

  law('A change in a frame that does not step waits for the next step, a copy of the scene keeps the flight its field flew, and a field made anew is pushed by nothing', t => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(0, input, false)
    scene.advance(1 / 60, input)
    const copy = scene.save()
    scene.advance(0, at(input, { baseSpeed: FASTER }))
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER }))
    t.within('the flight before at the step after a frame with no time', flownOf(stepsIn(calls).at(-1)).before, FLIGHT, FLOAT)
    scene.load(copy)
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER }))
    t.within('the flight before at the step after the copy is put back', flownOf(stepsIn(calls).at(-1)).before, FLIGHT, FLOAT)
    scene.restart(at(input, { baseSpeed: FASTER }))
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER }))
    const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === PARTICLES * FIELD_FLOATS)[1][2]
    const anew = flightsMadeAt(sent, 0, PARTICLES, scene.frame.step)
    // A record holds single floats
    t.near('the least flight the field made anew was made at, by its angular momentum, scene units a frame', anew.least, FASTER_FLIGHT, 1e-4)
    t.near('the most', anew.most, FASTER_FLIGHT, 1e-4)
    const made = flownOf(stepsIn(calls).at(-1))
    // Made anew, the records are newborn from 0, at the step's flight
    t.is('and its first step pushes it by nothing', made.before === made.speed && (made.newbornFrom >= PARTICLES || made.newbornFlight === made.speed), true)
  })

  // flightPush, cut from the step's text, on a record on the sheet, in doubles and as a card rounds: the step's numbers
  // with its flight `to`, the equator as the renderer sends it. Such a record keeps its speed (sx, sy) in the hole's
  // radii a 60 Hz frame, along the equator's two directions
  const kickText = cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'flightPush').text
  const kickers = { exact: readGlsl(kickText), card: readGlsl(kickText, CARD) }
  const kickOnSheet = (how, numbers, equator, [sx, sy], from, to) => {
    const handed = Float64Array.from(numbers)
    handed[STEP_SLOTS.speed] = to
    return kickers[how]({ sx, sy, from }, 'drift = vec4(sx, sy, 0.0, 0.0); flightPush(true, from);', ['drift.x', 'drift.y'], { u_step: handed, u_equator: equator })
  }
  // A hole's radius and c a frame, scene units, from the step's numbers: c the world's where the hole pulls (lightIn)
  const fieldOf = numbers => {
    const at = name => numbers[STEP_SLOTS[name]]
    const perPixel = at('holeDepth') / at('focal')
    return { radius: at('holeRadius') * perPixel, light: at('light') * perPixel }
  }
  // The law: the sheet's (sx, sy) after the boost's push on a body moving so, less its part across the plane of
  // `equator` (its two directions, then its normal)
  const inPlane = (numbers, equator, [sx, sy], from, to) => {
    const { radius, light } = fieldOf(numbers)
    const [ax, ay, az, bx, by, bz] = equator
    const [ux, uy, uz] = [(ax * sx + bx * sy) * radius, (ay * sx + by * sy) * radius, (az * sx + bz * sy) * radius]
    // The push stands along the line of flight, the scene's z
    const push = (light > 0 ? boosted(ux, uy, uz, from, to, light) : uz - (to - from)) - uz
    const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]
    const across = push * nz
    const kept = [-across * nx, -across * ny, push - across * nz]
    return [sx + (kept[0] * ax + kept[1] * ay + kept[2] * az) / radius, sy + (kept[0] * bx + kept[1] * by + kept[2] * bz) / radius]
  }
  // Shares of c: at rest, the circle at 4 r_s (0.45) either way, the one at 13 r_s (0.21, Disc Reach's default), a
  // plunge, a speed past c by its own clock
  const SHEET_SPEEDS = [[0, 0], [0.447, 0], [0, -0.447], [-0.2085, 0.05], [0.3, -0.6], [0.9, 1.2]]
  // The step of a change from the default Base Speed to twice it with Particles on Sheet on, its numbers and equator
  const sheetChange = settings => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, { gridRide: 0.5, ...settings }, { calls })
    scene.advance(0, input, false)
    scene.advance(1 / 60, input)
    calls.length = 0
    scene.advance(1 / 60, at(input, { baseSpeed: FASTER }))
    return stepsIn(calls).at(-1)
  }
  // flightPush's widest gap from the law over SHEET_SPEEDS x FLIGHTS, against the larger of the speed and c, and where
  const widestOnSheet = (how, numbers, equator, light) => {
    let widest = 0
    let where = ''
    for (const [from, to] of FLIGHTS) {
      for (const share of SHEET_SPEEDS) {
        const speed = share.map(part => part * light)
        const got = kickOnSheet(how, numbers, equator, speed, from, to)
        const law = inPlane(numbers, equator, speed, from, to)
        const gap = Math.max(...[0, 1].map(k => Math.abs(got[k] - law[k]) / Math.max(Math.abs(law[k]), light)))
        if (gap > widest) {
          widest = gap
          where = `${from} to ${to}, a speed (${share.join(', ')}) of light's`
        }
      }
    }
    return { widest, where }
  }

  law('Matter on the sheet takes the part of a change of the flight\'s push that lies in the sheet\'s plane, in the equator the scene hands the step of the change', t => {
    // Spin Tilt 80 (default), near side-on: the equator, which the swirl follows, lies nearly along the line of flight
    const change = sheetChange({ blackHoleSpin: 0.9 })
    t.is('the step of the change is handed the equator the sheet lies in', change.equator !== null, true)
    const { numbers, equator } = change
    const row = k => Array.from(equator.slice(3 * k, 3 * k + 3))
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    const swirl = [numbers[STEP_SLOTS.swirlX], numbers[STEP_SLOTS.swirlY], numbers[STEP_SLOTS.swirlZ]]
    const [alongX, alongY] = [row(0), row(1)]
    const square = Math.max(Math.abs(dot(alongX, alongX) - 1), Math.abs(dot(alongY, alongY) - 1), Math.abs(dot(alongX, alongY)))
    t.below('how far its two directions are from two square ones of length 1', square, 1e-6)
    t.below('how far either stands off the plane across the swirl\'s axis, where matter is born in orbit', Math.max(Math.abs(dot(alongX, swirl)), Math.abs(dot(alongY, swirl))), 1e-6)
    t.above('the share of the line of flight lying in that plane', Math.hypot(alongX[2], alongY[2]), 0.5)
    t.within('the step\'s flight before, scene units a frame', numbers[STEP_SLOTS.flightBefore], FLIGHT, FLOAT)
    // c in the sheet's unit, the hole's radii a frame
    const field = fieldOf(numbers)
    const light = field.light / field.radius
    const exact = widestOnSheet('exact', numbers, equator, light)
    t.below(`the widest gap from the law in doubles, at ${exact.where}`, exact.widest, 1e-9)
    // f32 keeps the speeds to a few millionths of themselves, as the flightKick mirror holds a card
    const card = widestOnSheet('card', numbers, equator, light)
    t.below(`the widest gap from the law as a card rounds it, at ${card.where}`, card.widest, 0.00002)
    // With no pull the field keeps the world's c: the same push
    const still = Float32Array.from(numbers)
    still[STEP_SLOTS.gravityStrength] = 0
    const pulled = kickOnSheet('exact', numbers, equator, [0.1, 0], FLIGHT, 3)
    const unpulled = kickOnSheet('exact', still, equator, [0.1, 0], FLIGHT, 3)
    t.near('with no pull, the first number after a step of the flight from the default to 3 scene units a frame, against the same with it, radii a frame', unpulled[0], pulled[0], 1e-12)
    t.near('and the second', unpulled[1], pulled[1], 1e-12)
  })

  law('A hole with no spin lays its equator across the line of flight, and the push leaves matter on the sheet as it was', t => {
    const { numbers, equator } = sheetChange({})
    t.is('the step of the change is handed the equator', equator !== null, true)
    const field = fieldOf(numbers)
    const light = field.light / field.radius
    let moved = 0
    for (const how of ['exact', 'card']) {
      for (const [from, to] of FLIGHTS) {
        for (const share of SHEET_SPEEDS) {
          const speed = share.map(part => Math.fround(part * light))
          const got = kickOnSheet(how, numbers, equator, speed, from, to)
          moved = Math.max(moved, Math.abs(got[0] - speed[0]), Math.abs(got[1] - speed[1]))
        }
      }
    }
    t.is('the most any speed moved, in doubles and as a card rounds it, radii a frame', moved, 0)
  })

  law('The orbiting stars are pushed by a change of the flight as the field is, in their own speed of light', t => {
    const orbiters = createOrbiters(createRandom(3))
    const speeds = [[0.3, -0.1, 0.2], [0, 0.6, -0.4], [-1.2, 0.4, 0.9]]
    speeds.forEach(([x, y, z], i) => {
      orbiters.vx[i] = x
      orbiters.vy[i] = y
      orbiters.vz[i] = z
    })
    orbiters.count = speeds.length
    kickOrbiters(orbiters, FLIGHT, LIGHT)
    t.is('the first flight pushes nothing', speeds.every(([, , z], i) => orbiters.vz[i] === z), true)
    kickOrbiters(orbiters, 30, LIGHT)
    speeds.forEach(([x, y, z], i) => {
      t.near(`star ${i}'s speed along the line of flight, c`, orbiters.vz[i], boosted(x, y, z, FLIGHT / LIGHT, 30 / LIGHT, 1), 1e-12)
      t.is('and across it', orbiters.vx[i] === x && orbiters.vy[i] === y, true)
    })
  })

  // The field's fastest at `settings` on the step's model, by its own clock in c, after 1, 2, 4 ... `spans` spans of
  // `span` steps from birth, of bodies `from` to `last` alone if given. Each steps by its own record, number, step and
  // seed, so the parts' fastest is the whole's
  function fastestOver (settings, span, spans, particles, from = 0, last = particles) {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: particles })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const records = new Float64Array(particles * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < particles; i++, o += RECORD) {
      bornSpeed(step, frame.field, i, speed, 0)
      records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
    }
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {})
    const light = fieldLight(step) * step.holeDepth / step.focal
    const fastest = []
    let done = 0
    for (let to = 1; to <= spans; to *= 2) {
      model.run(records, last, to * span - done, SETTLE_SCALE, done, { from })
      done = to * span
      let most = 0
      for (let o = from * RECORD; o < last * RECORD; o += RECORD) most = Math.max(most, Math.hypot(records[o + 4], records[o + 5], records[o + 6]))
      fastest.push(most / light)
    }
    return { fastest, settle: frame.fieldSettle, falls: settleFalls() }
  }

  // Each scene's field with and without its swirl, and each half of its MEDIUM_BODIES, is a case of its own, run in any
  // process of the run: a whole field takes 52 s at Orbital Force -1 000 with no flight
  const MEDIUM_BODIES = 100
  const MEDIUM_PARTS = 2
  const MEDIUM = [
    ...[5, 40, 200, 1000].flatMap(orbitalStrength => [0, 1].map(gravityRelativity => ({ orbitalStrength, gravityRelativity, baseSpeed: 1 }))),
    { orbitalStrength: 40, gravityRelativity: 1, baseSpeed: 0 }, { orbitalStrength: -1000, gravityRelativity: 0, baseSpeed: 0 }
  ]
  law('Orbital Force\'s medium gives no body an energy without end: the stream the flight\'s matter falls in, turning round the hole, draws a body toward its own speed and does work on it only while it is slower, so on the step\'s model over 128 spans of the newborn\'s past with no swirl (the crossings, or the falls with no flight; its past under Orbital Force is longer, E13h) the field\'s fastest, by its own clock, stays under twice what the same field reaches with no swirl, at Orbital Force 5 to 1 000, Relativity 0 and 1, with a flight and with none (E21: a push, it ran that speed to 2e16 c)',
    MEDIUM.flatMap(settings => [true, false].flatMap(swirls => Array.from({ length: MEDIUM_PARTS }, (_, k) => [settings, swirls, k]))),
    ([settings, swirls, k]) => {
      const { settle, falls } = fastestOver({ ...settings, orbitalStrength: 0 }, 1, 1, 1)
      const span = Math.max(settle || falls, 1)
      const to = (k + 1) * MEDIUM_BODIES / MEDIUM_PARTS
      return { span, fastest: fastestOver(swirls ? settings : { ...settings, orbitalStrength: 0 }, span, 128, MEDIUM_BODIES, k * MEDIUM_BODIES / MEDIUM_PARTS, to).fastest }
    },
    (t, parts) => MEDIUM.forEach((settings, at) => {
      const joined = mine => ({ span: mine[0].span, fastest: mine[0].fastest.map((_, s) => Math.max(...mine.map(part => part.fastest[s]))) })
      const of = side => joined(parts.slice((2 * at + side) * MEDIUM_PARTS, (2 * at + side + 1) * MEDIUM_PARTS))
      const [{ span, fastest: swirled }, { fastest: still }] = [of(0), of(1)]
      const most = Math.max(...still)
      t.below(`${JSON.stringify(settings)}: the fastest over 128 spans of ${span} steps, c (with no swirl ${most.toPrecision(3)} c), under`, Math.max(...swirled), 2 * most)
    }))

  // Matter that keeps no speed (Inertia 0) round a hole that pulls and stirs hard, by frames of 180, 60, 30 and 10 a second
  // over the same time. Moved a whole frame by the speed where it began it left a circle by half the square of its angle
  law('The flight\'s matter that keeps no speed goes the same way whatever the frame\'s length: at Inertia 0 under Gravity 50 and Orbital Force 330 five bodies from 1.2 to 4.5 of the hole\'s shadow out end 36 frames of a sixtieth where frames of a hundred and eightieth take them, by one frame, two and six at a time, within a two hundredth of the way they went round a still hole and three hundredths round one that spins at 0.9', t => {
    for (const blackHoleSpin of [0, 0.9]) {
      const { scene, input } = sceneOf(m, { gravityInertia: 0, gravityStrength: 50, orbitalStrength: 330, gravityReach: 6, blackHoleDepth: 83, farZ: 500, blackHoleSize: 5, baseSpeed: 0.047, blackHoleSpin, fieldOrbit: 0, cameraFloat: 0, blackHoleFollowing: false, horizonScale: 0, gravityRedshift: 0 })
      scene.advance(1 / 60, input)
      const { step, spawnRadius, speedVariance } = scene.frame
      const unit = step.holeRadius * step.holeDepth / step.focal
      const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
      const from = [[4.4, 0, 1], [3, 0, 0.4], [2.2, 1.3, 0.2], [0, 2.6, 0.8], [1.2, 0, 0]]
      const after = (scale, frames) => {
        const records = new Float64Array(from.length * RECORD)
        from.forEach((at, i) => records.set([...at.map((v, c) => hole[c] + v * unit), 1, 0, 0, 0, 1], i * RECORD))
        const model = stepModel(m, step, { spawnRadius, speedVariance }, {})
        const placeOf = i => hole.map((v, c) => records[i * RECORD + c] - v)
        const went = from.map(() => 0)
        for (let k = 0; k < Math.round(frames / scale); k++) {
          const was = from.map((_, i) => placeOf(i))
          model.run(records, from.length, 1, scale, k, {})
          was.forEach((at, i) => { went[i] += Math.hypot(...placeOf(i).map((v, c) => v - at[c])) })
        }
        return from.map((_, i) => ({ at: placeOf(i), went: went[i] }))
      }
      for (const frames of [12, 36]) {
        const fine = after(1 / 3, frames)
        for (const scale of [1, 2, 6]) {
          const apart = after(scale, frames).map(({ at }, i) => Math.hypot(...at.map((v, c) => v - fine[i].at[c])) / fine[i].went)
          t.below(`Spin ${blackHoleSpin}, ${frames} frames by ${scale} at a time: the farthest of the five, of the way it went`, Math.max(...apart), blackHoleSpin > 0 ? 0.03 : 0.005)
        }
      }
    }
  })

  // The same round a pair, whose holes go on meanwhile: each frame is the scene's own, with the pair where that frame has it
  law('The flight\'s matter that keeps no speed goes the same way whatever the frame\'s length round two holes: at Inertia 0 round a pair on its orbit, with no spin and with one of 0.9, at Gravity 1, where the pair\'s metric moves matter, under Orbital Force 0 and 330, and at Gravity 50, where each hole\'s own pull does, eight bodies between and about the holes end 24 frames of a sixtieth where frames of a hundred and eightieth take them, by one frame, two and four at a time, within a two hundredth of the way they went on the metric and a hundredth off it', t => {
    const from = [[6, 0, 1], [0, 5, -1], [-6, 1, 0.5], [1, -5, 0], [3, 3, 2], [-3, -2, -2], [0.5, 1, 3], [-1, 6, 0]]
    for (const [blackHoleSpin, gravityStrength, orbitalStrength] of [[0, 1, 0], [0.9, 1, 0], [0, 1, 330], [0.9, 1, 330], [0.9, 50, 330]]) {
      const after = scale => {
        const { scene, input } = sceneOf(m, { gravityInertia: 0, gravityStrength, orbitalStrength, gravityReach: 20, companionSize: 1, blackHoleSize: 5, baseSpeed: 0.047, blackHoleSpin, fieldOrbit: 0, cameraFloat: 0, blackHoleFollowing: false, horizonScale: 0, gravityRedshift: 0 })
        for (let k = 0; k < 2; k++) scene.advance(1 / 60, input)
        const { step, spawnRadius, speedVariance } = scene.frame
        const unit = step.holeRadius * step.holeDepth / step.focal
        const middle = [step.holeWorldX + step.companionWorldX, step.holeWorldY + step.companionWorldY, step.holeWorldZ + step.companionWorldZ].map(v => v / 2)
        const records = new Float64Array(from.length * RECORD)
        from.forEach((at, i) => records.set([...at.map((v, c) => middle[c] + v * unit), 1, 0, 0, 0, 1], i * RECORD))
        const went = from.map(() => 0)
        for (let k = 0; k < Math.round(24 / scale); k++) {
          scene.advance(scale / 60, input)
          const was = records.slice()
          stepModel(m, scene.frame.step, { spawnRadius, speedVariance }, {}).run(records, from.length, 1, scale, k, {})
          from.forEach((_, i) => { went[i] += Math.hypot(...[0, 1, 2].map(c => records[i * RECORD + c] - was[i * RECORD + c])) })
        }
        return from.map((_, i) => ({ at: [0, 1, 2].map(c => records[i * RECORD + c]), went: went[i] }))
      }
      const fine = after(1 / 3)
      for (const scale of [1, 2, 4]) {
        const apart = after(scale).map(({ at }, i) => Math.hypot(...at.map((v, c) => v - fine[i].at[c])) / fine[i].went)
        t.below(`Gravity ${gravityStrength}, Orbital Force ${orbitalStrength}, Spin ${blackHoleSpin}, by ${scale} at a time: the farthest of the eight, of the way it went (${apart.map(v => v.toPrecision(2)).join(' ')})`, Math.max(...apart), gravityStrength > 1 ? 0.01 : 0.005)
      }
    }
  })

  // Growing space stretches the light of the flight's matter by as much as space grew while it came, 1 + z = e^(H t)
  // (stretched of step_light.ts, cut from the step's text, run as a card rounds it, on the numbers advance hands the
  // step). In flat space, for a particle d from the camera, its light d / c on the way:
  // - small z: Hubble's z = H d / c
  // - light that took de Sitter's ln(1 + H d / c) / H from a place now d away: 1 + z = 1 + H d / c exactly, growing and
  //   shrinking
  // Far Redshift multiplies the doublings. Which time the step hands it (the image's light time, seenStroke's
  // lightLeft) needs the card: `node scripts/lab.mjs step`
  const stretchText = cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'stretched').text
  const stretchRun = readGlsl(stretchText, CARD)
  law('Growing space reddens the flight\'s matter by Hubble\'s law: at Far Redshift 1 a particle d from the camera, its light d / c on the way, is shifted -log2(1 + H d / c) doublings within 1% while |H d / c| is at most 0.01, a place d away now in de Sitter\'s space exactly that to 1e-5 at H d / c from -0.9 to 3, its light 2^(Beaming shift), and Far Redshift 2 twice the doublings, as a card rounds it, on the numbers advance hands the step at Expansion 0.15, 1.2 and -1 with no hole', t => {
    for (const expansion of [0.15, 1.2, -1]) {
      for (const redshift of [1, 2]) {
        const { step } = frameOf(m, { blackHoleSize: 0, baseSpeed: 0, expansion, expansionRedshift: redshift })
        t.within(`Expansion ${expansion}: the step's growth a 60 Hz frame, a sixtieth of it`, step.expansion, expansion / 60, FLOAT)
        t.within(`Far Redshift ${redshift}: the step's multiple`, step.expansionRedshift, redshift, FLOAT)
        const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
        for (const key of ['expansion', 'expansionRedshift', 'particleBeam']) numbers[STEP_SLOTS[key]] = step[key]
        const H = step.expansion
        const shifted = time => stretchRun({ time }, 'float shifted = 0.0; float kept = stretched(time, shifted);', ['shifted', 'kept'], { u_step: numbers })
        for (const x of [0.001, 0.005, 0.01]) {
          const z = Math.sign(H) * x
          const [shift] = shifted(z / H)
          t.within(`Expansion ${expansion}, Far Redshift ${redshift}: a particle at H d / c = ${z}, its shift against Hubble's -log2(1 + H d / c), doublings`, shift, -redshift * Math.log2(1 + z), 0.01)
        }
        for (const z of H > 0 ? [0.5, 1, 3] : [-0.5, -0.9]) {
          const [shift, kept] = shifted(Math.log(1 + z) / H)
          const law = -redshift * Math.log2(1 + z)
          t.within(`Expansion ${expansion}, Far Redshift ${redshift}: a place now at H d / c = ${z} in de Sitter's space, doublings`, shift, law, 1e-5)
          t.within('and its light, 2^(Beaming shift)', kept, 2 ** (step.particleBeam * law), 1e-4)
        }
      }
    }
  })

  // Near a shrinking space's cone light that took ever longer is blued without bound; the step holds it where a float
  // does (STRETCH_MOST of step_light.ts). Across Expansion's, Far Redshift's and Beaming's ranges, light that took from
  // a frame to 1e9 (a solve held at its line's reach left 50 000 frames at Expansion -0.3) gives numbers: at most 64
  // doublings and 2^64 of light, nature's below that (the law above)
  law('A shrinking space\'s blue keeps every stroke\'s light a number: stretched, at Expansion -215, -1 and -0.1 and 128, Far Redshift 1 and 10, Beaming 0, 4 and 48, for light that took 1 to 1e9 frames, gives a finite shift of at most 64 doublings and finite light of at most 2^64, and the shift of the law where it is under that, as a card rounds it, on the numbers advance hands the step with no hole', t => {
    for (const expansion of [-215, -1, -0.1, 128]) {
      for (const redshift of [1, 10]) {
        for (const beam of [0, 4, 48]) {
          const { step } = frameOf(m, { blackHoleSize: 0, baseSpeed: 0, expansion, expansionRedshift: redshift, particleBeam: beam })
          const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
          for (const key of ['expansion', 'expansionRedshift', 'particleBeam']) numbers[STEP_SLOTS[key]] = step[key]
          for (const time of [1, 50, 5e4, 1e9]) {
            const [shift, kept] = stretchRun({ time }, 'float shifted = 0.0; float kept = stretched(time, shifted);', ['shifted', 'kept'], { u_step: numbers })
            const what = `Expansion ${expansion}, Far Redshift ${redshift}, Beaming ${beam}, light ${time} frames on the way`
            t.is(`${what}: the shift and the light are numbers`, Number.isFinite(shift) && Number.isFinite(kept), true)
            t.below(`${what}: the shift, doublings, under 64 and a hair`, shift, 64.001)
            t.below(`${what}: the light, under 2^64 and a hair`, kept, 2 ** 64.001)
            const law = -step.expansionRedshift * step.expansion * time / Math.LN2
            if (law < 63) t.within(`${what}: the shift under 64 doublings is the law's`, shift, law, 1e-5)
          }
        }
      }
    }
  })

  // The flight's stretch on the rest:
  // - matter in orbit: the step's call stretches all the field's matter, flying or held in orbit
  // - the orbiting stars, flows drawn as strokes and the traced disc: over the straight line from where each is drawn
  //   to the camera, grownPerPixel's doublings a CSS pixel of the way (shift_light.ts), which the renderer hands the
  //   line programs per device pixel (u_away_growth) and the composite times the lens's Schwarzschild radius in CSS
  //   pixels (u_discOrbit_growth)
  // It must be stretched's shift for light that took the way over c, on the numbers advance hands the step. The
  // programs' text that reads them needs the card: `node scripts/lab.mjs shaders`
  law('Growing space reddens matter in orbit, the stars, the flows and the traced disc by the flight\'s law: the step\'s stretch takes matter in orbit, grownPerPixel times a way d CSS pixels long is stretched\'s shift for light d / c on the way within 1e-5 at Expansion 0.15, 1.2 and -1 and Far Redshift 1 and 2, nothing at Expansion 0, and the traced disc\'s growth a Schwarzschild radius is it times the camera\'s distance from the hole over that distance in the lens\'s radii', t => {
    const { grownPerPixel } = m.shift_light
    const stepText = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const call = /if \(s_expansion != 0\.0 && s_expansionRedshift > 0\.0([^)]*)\) \{\s*float came/.exec(stepText)
    t.is('the step\'s stretch is called', call !== null, true)
    t.is('and asks nothing of whether the matter is in orbit', call !== null && !call[1].includes('orbiting'), true)
    const stretchText = cutFunction(stepText, 'stretched').text
    const stretchRun = readGlsl(stretchText, CARD)
    for (const expansion of [0.15, 1.2, -1]) {
      for (const redshift of [1, 2]) {
        const { step } = frameOf(m, { blackHoleSize: 0, baseSpeed: 0, expansion, expansionRedshift: redshift })
        const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
        for (const key of ['expansion', 'expansionRedshift', 'particleBeam']) numbers[STEP_SLOTS[key]] = step[key]
        const perPixel = grownPerPixel(step.expansion, step.expansionRedshift, step.light)
        for (const frames of [1, 30, 300]) {
          const way = frames * step.light
          const [shift] = stretchRun({ time: frames }, 'float shifted = 0.0; float kept = stretched(time, shifted);', ['shifted', 'kept'], { u_step: numbers })
          t.within(`Expansion ${expansion}, Far Redshift ${redshift}: a way of ${frames} frames of light, grownPerPixel's doublings against stretched's`, perPixel * way, shift, 1e-5)
        }
      }
    }
    const { step } = frameOf(m, { blackHoleSize: 0, baseSpeed: 0, expansion: 0 })
    t.is('Expansion 0: no doublings a pixel', grownPerPixel(step.expansion, step.expansionRedshift, step.light), 0)
    for (const expansion of [0.15, -1]) {
      const frame = frameOf(m, { expansion, flowA: 1, flowTrace: 1, lensingEnabled: true })
      const { composite, step: own } = frame
      t.above(`Expansion ${expansion}: the traced disc drawn, its share`, composite.discShare, 0)
      const slantX = (frame.orbitX - frame.vanishX) / frame.orbitFocal
      const slantY = (frame.orbitY - frame.vanishY) / frame.orbitFocal
      const away = frame.orbitDepth * Math.sqrt(1 + slantX * slantX + slantY * slantY)
      const rs = away * composite.traceU
      t.within(`Expansion ${expansion}: the disc's doublings a Schwarzschild radius of the lens's hole, against grownPerPixel's times its ${rs.toPrecision(3)} CSS pixels`,
        composite.discGrowth, grownPerPixel(own.expansion, own.expansionRedshift, own.light) * rs, 1e-9)
    }
  })

  // What the composite draws at the holes (photon rings, Horizon Grids, a white hole), and a neutron star's face there, takes the same stretch over the straight line from its hole to the camera (u_holeStretch,
  // composite_bodies.ts): grownPerPixel x the hole's distance in CSS pixels; for the face of a star in the
  // hole's stead (neutron_shaders.ts) also its radius over that distance, by which each place of the face stands nearer or farther. The
  // shader's text adds it to every shift drawn there; the programs need the card
  law('Growing space reddens the photon rings, the Horizon Grid, a white hole, a neutron star\'s surface and a planet of the list by the flight\'s law: the composite\'s stretch from the main hole is grownPerPixel times the straight line from it to the camera within 1e-9 at Expansion 0.15 and -1, a neutron star\'s radius over that line is its radius times the camera\'s u its face is drawn from, all of it 0 at Expansion 0, and the bodies\' text adds the stretch to the shift of the rings, the grids, the white hole and the star\'s face', t => {
    const { grownPerPixel } = m.shift_light
    const { SHADOW_RADII } = m.units
    const planetOf = expansion => frameOf(m, { expansion, starSystem: m.star_system.starSystemText([{ name: 'Earth', face: 'planet', stead: 'main', radius: 3 }]) })
    for (const expansion of [0.15, -1]) {
      const frame = planetOf(expansion)
      const { composite, step: own } = frame
      const slantX = (frame.orbitX - frame.vanishX) / frame.orbitFocal
      const slantY = (frame.orbitY - frame.vanishY) / frame.orbitFocal
      const away = frame.orbitDepth * Math.sqrt(1 + slantX * slantX + slantY * slantY)
      t.above(`Expansion ${expansion}: the hole drawn, its distance in CSS pixels`, away, 0)
      t.within(`Expansion ${expansion}: the main hole's doublings against grownPerPixel's times its ${away.toPrecision(4)} CSS pixels`,
        composite.stretchMain, grownPerPixel(own.expansion, own.expansionRedshift, own.light) * away, 1e-9)
      // 1 / the camera's distance: a star's rim's impact parameter over it, by that parameter
      const star = frameOf(m, { expansion, ...steadStar(m, 1.4) })
      const face = star.system.images[0].neutron[0]
      const depth = m.ray_image.surfaceDepth(1.4)
      const cameraU = face.neutronReach * depth * Math.sqrt(1 - depth)
      t.within(`Expansion ${expansion}: the doublings of a star's middle there`, face.neutronStretch, composite.stretchMain, 1e-6)
      t.within(`Expansion ${expansion}: the star's radius over the camera's distance`, face.neutronNear, cameraU / depth, 1e-9)
      // (its motion's doublings hold the camera's climb beside)
      t.within(`Expansion ${expansion}: the doublings of a planet's light there`, frame.system.images[0].motion[0][3] - own.cameraClimb, composite.stretchMain, 1e-5)
    }
    const { composite } = planetOf(0)
    for (const key of ['stretchMain', 'stretchCompanion']) t.is(`Expansion 0: ${key}`, composite[key], 0)
    const text = m.composite_shader.compositeFragmentShaderSource
    // Each ring hands its shift to ringLight, which adds its Doppler's
    t.is('the main ring\'s shift takes the main hole\'s stretch', text.includes('u_ringSide, u_ringDoppler, u_cameraClimb + seenTone + u_holeStretch_main,'), true)
    t.is('ringLight adds the shift it is handed to the Doppler\'s', text.includes('float doppler, float shift, float lit) {') && text.includes('shift += log2((1.0 + 0.5 * doppler * facing)'), true)
    t.is('the main grid\'s', text.includes('float shift = u_cameraClimb + seenTone + u_holeStretch_main;'), true)
    t.is('the second hole\'s ring takes the second\'s', text.includes('u_companionRing_doppler,\n          u_cameraClimb + seenTone + u_holeStretch_companion,'), true)
    t.is('the second hole\'s grid takes it', text.includes('float shift = u_cameraClimb + seenTone + u_holeStretch_companion;'), true)
    t.is('the white hole\'s light', text.includes('shiftLight(u_cameraClimb + seenTone + u_holeStretch_main, u_particleBeam)'), true)
    t.is('the star\'s face, by its place', m.neutron_shaders.neutronFragmentShaderSource.includes('float k = u_neutronBend_near;'), true)
  })
}
