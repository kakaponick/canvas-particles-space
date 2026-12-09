// The flight as the motion of the camera's and the holes' frame through the matter (docs/scene.md, "A change
// of the flight pushes everything at once"): a change of it is that frame's acceleration, which every body
// that moves in it and is not held to it feels at once as the same push, added as relativity adds speeds.
//
// The law itself is flightKick, written for the step (step_laws.ts) and for the stars (base_speed.ts), which
// the mirror flightKick holds together; here its twin is held against the boost written with rapidities,
// and the main thread against what it hands the card: the flight the field last flew at, beside the step's
// own, so the step pushes every particle in the frame the flight changes in. What the step then does with
// it needs the card: `node scripts/lab.mjs step --before <flight> --records ...` reads it back (docs/scene.md).
import { sceneOf } from './stand_in.mjs'

export default function flight ({ law }, m) {
  const { flightKick } = m.base_speed
  const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
  const { FIELD_FLOATS, FIELD_DRIFT_FLOAT, FIELD_SHARE_FLOAT } = m.step_record
  const { createOrbiters, kickOrbiters } = m.orbiters
  const { createRandom } = m.random
  const { useParticleStore } = m.particle_store
  const defaults = useParticleStore.getState()
  const PARTICLES = defaults.numParticles
  const FLIGHT = defaults.baseSpeed * defaults.flightDirection
  // The speed of light at the defaults, scene units a 60 Hz frame at the hole's depth (1080p, Gravity 1)
  const LIGHT = 1.2 * 1080 / 60 * (defaults.farZ * defaults.blackHoleDepth / 100) / (1920 / 2)

  // The boost written with rapidities, in doubles: a speed along the line of flight u_z = c a sinh z, a the
  // share its speed across the line gives, goes to c a sinh(z - d), d the change of the flight's rapidity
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
    // The boost's first terms past Newton's go as the squares of the speeds over light's
    t.near('a particle of the default flight, a step of Base Speed from 1.5 to 3, scene units a frame', slow, -1.95 - 1.5, 4 * (3.5 / LIGHT) ** 2 * 1.5)
    t.is('the same with no speed of light', flightKick(0.3, 0, -1.95, 1.5, 3, 0), -1.95 - 1.5)
  })

  // The steps of the field a run of calls holds, each with the numbers its u_step was sent last: a draw with
  // transform feedback, its first particle and how many it moves. The stand-in keeps a copy of every array it
  // is handed (keptCalls), since the renderer fills one array of numbers anew for every step
  function stepsIn (calls) {
    const steps = []
    let numbers = null
    let feeding = false
    for (const [name, args] of calls) {
      if (name === 'uniform4fv' && args[1]?.length === STEP_VECTOR_COUNT * 4) numbers = args[1]
      if (name === 'beginTransformFeedback') feeding = true
      if (name === 'endTransformFeedback') feeding = false
      if (name === 'drawArrays' && feeding) steps.push({ first: args[1], count: args[2], numbers })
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

  law('A step of Base Speed hands the step of the frame it happens in the flight the field last flew at, so every particle is pushed in that frame', t => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(0, 0, input, false)
    scene.advance(1, 1 / 60, input)
    calls.length = 0
    scene.advance(1, 1 / 60, at(input, { baseSpeed: 3 }))
    const change = flownOf(stepsIn(calls).at(-1))
    t.is('the step\'s flight, scene units a frame', change.speed, 3 * defaults.flightDirection)
    t.is('the flight the field last flew at, which it pushes every particle from', change.before, FLIGHT)
    t.is('the first record that is not pushed from it: none, the whole field is', change.newbornFrom, PARTICLES)
    calls.length = 0
    scene.advance(1, 1 / 60, at(input, { baseSpeed: 3 }))
    t.is('the flight before at the next step, which pushes nothing more', flownOf(stepsIn(calls).at(-1)).before, 3 * defaults.flightDirection)
  })

  law('The newborn of a growth in the frame of a change are made at the new flight and carried through their past at it, and the rest are pushed', t => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(0, 0, input, false)
    scene.advance(1, 1 / 60, input)
    calls.length = 0
    scene.advance(1, 1 / 60, at(input, { baseSpeed: 3, numParticles: PARTICLES + 500 }))
    const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === 500 * FIELD_FLOATS)[1][2]
    let off = 0
    for (let i = 0; i < 500; i++) off = Math.max(off, Math.abs(sent[i * FIELD_FLOATS + FIELD_DRIFT_FLOAT + 2] / sent[i * FIELD_FLOATS + FIELD_SHARE_FLOAT] + 3))
    t.below('the newborn\'s speed toward the camera over their share, from the new flight, scene units a frame', off, 1e-5)
    const steps = stepsIn(calls)
    const past = steps.slice(0, -1).map(flownOf)
    t.above('the steps of their past', past.length, 0)
    t.is('their past pushes nothing: the flight before is the step\'s in each', past.every(step => step.before === step.speed && step.newbornFlight === step.speed), true)
    const own = flownOf(steps.at(-1))
    t.is('the frame\'s own step pushes the rest from the flight they flew', own.before, FLIGHT)
    t.is('from the first newborn on, records pushed from the flight they were made at', own.newbornFrom, PARTICLES)
    t.is('which is the step\'s own: they are not pushed', own.newbornFlight, own.speed)
  })

  law('A change in a frame that does not step waits for the next step, a copy of the scene keeps the flight its field flew, and a field made anew is pushed by nothing', t => {
    const calls = keptCalls()
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(0, 0, input, false)
    scene.advance(1, 1 / 60, input)
    const copy = scene.save()
    scene.advance(0, 0, at(input, { baseSpeed: 3 }))
    calls.length = 0
    scene.advance(1, 1 / 60, at(input, { baseSpeed: 3 }))
    t.is('the flight before at the step after a frame with no time', flownOf(stepsIn(calls).at(-1)).before, FLIGHT)
    scene.load(copy)
    calls.length = 0
    scene.advance(1, 1 / 60, at(input, { baseSpeed: 3 }))
    t.is('the flight before at the step after the copy is put back', flownOf(stepsIn(calls).at(-1)).before, FLIGHT)
    scene.restart(at(input, { baseSpeed: 3 }))
    calls.length = 0
    scene.advance(1, 1 / 60, at(input, { baseSpeed: 3 }))
    const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === PARTICLES * FIELD_FLOATS)[1][2]
    // A record holds single floats
    t.near('the field made anew, its first record\'s speed toward the camera over its share', sent[FIELD_DRIFT_FLOAT + 2] / sent[FIELD_SHARE_FLOAT], -3, 1e-5)
    const made = flownOf(stepsIn(calls).at(-1))
    t.is('and its first step pushes it by nothing', made.before === made.speed && made.newbornFrom >= PARTICLES, true)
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
      t.is(`and across it`, orbiters.vx[i] === x && orbiters.vy[i] === y, true)
    })
  })
}
