// The field's birth (src/lib/particle_simulation.ts, settleSteps; src/lib/field_feedback.ts, settle): a
// particle the scene makes stands where a flight with no hole would have put it, and before it is first
// stepped or shown the field's step carries it through its past, so the field the camera finds is the stream
// that has flowed past the hole all along.
//
// What the step does in those steps needs the card and is not held here: on the page, the field at the
// defaults read 141 to 195 particles within 2 r_s from its first second to its 34th, where it read none for
// 2.6 s and then 1 500 at 14.6 s before (`node scripts/measure.mjs`, docs/scene.md). These laws hold what the
// main thread hands the card for it: the span, and that the newborn get there and are carried on.
import { sceneOf } from './stand_in.mjs'

export default function birth ({ law }, m) {
  const { SETTLE_FALLS, SETTLE_SCALE } = m.particle_simulation
  const { FIELD_FLOATS } = m.step_record
  const { SHADOW_RADII, LIGHT_SPEED, REFERENCE_FPS } = m.units
  const { useParticleStore } = m.particle_store
  const defaults = useParticleStore.getState()
  const PARTICLES = defaults.numParticles

  // The steps of the field a run of calls holds: each a draw with transform feedback, its first particle, how
  // many it moves and the field's step number it was told (u_tick)
  function stepsIn (calls) {
    const steps = []
    let tick = null
    let feeding = false
    for (const [name, args] of calls) {
      if (name === 'uniform1ui') tick = args[1]
      if (name === 'beginTransformFeedback') feeding = true
      if (name === 'endTransformFeedback') feeding = false
      if (name === 'drawArrays' && feeding) steps.push({ first: args[1], count: args[2], tick })
    }
    return steps
  }
  const sendsOf = (calls, particles) => calls.filter(([name, args]) => name === 'bufferSubData' && args[4] === particles * FIELD_FLOATS).length

  law('The field\'s first births reach the card through a frame of no particles, and the step carries them through their past before any frame steps them', t => {
    const calls = []
    const { scene, input } = sceneOf(m, {}, { calls })
    // The page shows a frame of no particles once its programs are built (drawIdle), then hands the field the
    // page's own scene in a step with no time in it (particle_canvas.tsx)
    scene.drawIdle()
    t.is('the newborn sent up by a frame of no particles', sendsOf(calls, PARTICLES), 0)
    scene.advance(0, 0, input, false)
    const settled = scene.frame.fieldSettle
    t.is('the first births sent up by the step with no time in it, all of them at once', sendsOf(calls, PARTICLES), 1)
    const past = stepsIn(calls)
    t.above('the steps of their past at the defaults', settled, 0)
    t.is('the steps drawn, one for each step of their past', past.length, settled)
    t.is('the particles each of them moves, the whole field', past.every(step => step.first === 0 && step.count === PARTICLES), true)
    t.is('the step numbers they are told, each its own', new Set(past.map(step => step.tick)).size, settled)
    // A film with no warm-up keeps a copy of its first frame, which steps nothing, for a seek to go back to
    calls.length = 0
    scene.save()
    t.is('the records a copy taken then holds, the whole field\'s',
      calls.filter(([name, args]) => name === 'copyBufferSubData' && args[4] === PARTICLES * FIELD_FLOATS * 4).length, 1)
    calls.length = 0
    scene.advance(1, 1 / 60, input)
    const first = stepsIn(calls)
    t.is('the steps the first frame that moves draws: its own alone, the newborn being settled', first.length, 1)
    t.is('its step number, none of their past\'s', past.some(step => step.tick === first[0].tick), false)
  })

  law('A field that grows carries only its newborn through their past, the rest standing as they stood', t => {
    const calls = []
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(1, 1 / 60, input)
    calls.length = 0
    const grown = { ...input, settings: { ...input.settings, numParticles: PARTICLES + 500 } }
    scene.advance(1, 1 / 60, grown)
    const steps = stepsIn(calls)
    const past = steps.slice(0, -1)
    t.is('the newborn sent up, and none of the rest', sendsOf(calls, 500), 1)
    t.is('the steps of their past', past.length, scene.frame.fieldSettle)
    t.is('each of them moves the newborn alone', past.every(step => step.first === PARTICLES && step.count === 500), true)
    t.is('the frame\'s own step moves the whole field', steps.at(-1).count === PARTICLES + 500 && steps.at(-1).first === 0, true)
  })

  law('The newborn\'s past is SETTLE_FALLS falls into the hole from rest from the field\'s farthest place, (pi / 2) sqrt(r^3 / r_s) r_s / c each, and none with no pull', t => {
    // The defaults: a shadow 8% of 1080 CSS pixels, the hole 1500 scene units in on the line of flight, 960 CSS
    // pixels to the focal length, a birth disc 700 units across and the far end 5000 in
    const perPixel = defaults.farZ * defaults.blackHoleDepth / 100 / (1920 / 2)
    const rs = defaults.blackHoleSize / 100 * 1080 / SHADOW_RADII * perPixel
    const light = LIGHT_SPEED * 1080 / REFERENCE_FPS * perPixel
    const hole = defaults.farZ * defaults.blackHoleDepth / 100
    const farthest = Math.hypot(defaults.spawnRadius, Math.max(hole, defaults.farZ - hole)) / rs
    for (const gravity of [1, 4]) {
      const { scene, input } = sceneOf(m, { gravityStrength: gravity })
      scene.advance(0, 0, input, false)
      // At Gravity g the field's speed of light is sqrt(g) times the stars' (lightIn in step_laws.ts)
      const fall = Math.PI / 2 * Math.sqrt(farthest ** 3) * rs / (light * Math.sqrt(gravity))
      t.near(`the steps of SETTLE_SCALE frames at Gravity ${gravity}, ${(fall / REFERENCE_FPS).toFixed(1)} s a fall from ${farthest.toFixed(1)} r_s`,
        scene.frame.fieldSettle, SETTLE_FALLS * fall / SETTLE_SCALE, 1)
    }
    for (const settings of [{ gravityStrength: 0 }, { blackHoleSize: 0 }]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, 0, input, false)
      t.is(`the steps with ${JSON.stringify(settings)}, the flight alone moving them`, scene.frame.fieldSettle, 0)
    }
  })
}
