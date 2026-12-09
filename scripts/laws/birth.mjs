// The field's birth (src/lib/particle_simulation.ts, settleSteps; src/lib/field_feedback.ts, settle): a
// particle the scene makes stands where a flight with no hole would have put it, and before it is first
// stepped or shown the field's step carries it through its past, so the field the camera finds is the stream
// that has flowed past the hole all along.
//
// What the step does in those steps needs the card and is not held here: on the page, the field at the
// defaults read 141 to 195 particles within 2 r_s from its first second to its 34th, where it read none for
// 2.6 s and then 1 500 at 14.6 s before (`node scripts/measure.mjs`, docs/scene.md). These laws hold what the
// main thread hands the card for it: the span, whole however long, and that the newborn get there and are
// carried on, in one call or a slice a frame (scene.settle) alike, in draws of many steps each. That a draw of
// many steps writes the bytes as many draws of one do is the card's: `node scripts/lab.mjs step --steps <n>`
// reads it (docs/scene.md, "The field is born as the stream").
import { sceneOf } from './stand_in.mjs'

export default function birth ({ law }, m) {
  const { SETTLE_FALLS, SETTLE_SCALE } = m.particle_simulation
  const { FIELD_FLOATS } = m.step_record
  const { SHADOW_RADII, LIGHT_SPEED, REFERENCE_FPS } = m.units
  const { useParticleStore } = m.particle_store
  const defaults = useParticleStore.getState()
  const PARTICLES = defaults.numParticles
  // Where the past runs longest that the page meets: a big hole near the camera at the foot of a deep field
  const CORNER = { blackHoleSize: 44, blackHoleDepth: 0 }

  // The span the falls give at `settings` over the defaults, on a view of 1920 x 1080, worked out here from the
  // law: GM is the pull at the field's farthest place r (in r_s, the hole at the middle of the view) times r
  // squared, the pull falling off by Pull Falloff n from Gravity g times the stars' c^2 / (2 S R) at the
  // shadow's edge R = S r_s (S = SHADOW_RADII; pullAt in step_laws.ts), so a fall from rest there is
  // (pi / 2) (r_s / c) S sqrt(r (r / S)^n / g), which at n = 2 is (pi / 2) sqrt(r^3 / r_s) r_s / sqrt(g) c
  function span (settings) {
    const s = { ...defaults, ...settings }
    // The hole stands Depth into the field, and no nearer than 3D's nearest share of it (pivot in scene.ts)
    const hole = s.farZ * Math.max(s.blackHoleDepth / 100, s.threeDNearest)
    const perPixel = hole / (1920 / 2)
    const shadow = s.blackHoleSize / 100 * 1080
    const rs = shadow / SHADOW_RADII * perPixel
    const light = LIGHT_SPEED * 1080 / REFERENCE_FPS * perPixel
    const r = Math.min(Math.hypot(s.spawnRadius, Math.max(hole, s.farZ - hole)), s.gravityReach * shadow * perPixel) / rs
    const fall = Math.PI / 2 * rs / light * SHADOW_RADII * Math.sqrt(r * (r / SHADOW_RADII) ** s.gravityFalloff / s.gravityStrength)
    return { steps: SETTLE_FALLS * fall / SETTLE_SCALE, fall, r }
  }

  // The field's steps in the stand-in's calls (sceneOf): a draw with transform feedback takes the steps its
  // program was told (u_steps, which only the past's program reads; one until told otherwise) one after
  // another, numbered from the step number it was told on (u_tick, which the shader counts on as a word of 32
  // bits). Each step is kept with its first particle, how many it moves and its number, and each draw with its
  // first step's number and how many it takes; `push` makes it a sink for the stand-in, for a past too long to
  // keep every call of
  function stepSink () {
    const steps = []
    const draws = []
    // The program in use, the steps each was told and the step number it was told last
    let program = null
    const taken = new Map()
    const ticks = new Map()
    let feeding = false
    return {
      steps,
      draws,
      set length (_) {
        steps.length = 0
        draws.length = 0
      },
      push ([name, args]) {
        if (name === 'useProgram') program = args[0]
        else if (name === 'uniform1ui' && args[0]?.name === 'u_steps') taken.set(program, Math.max(args[1], 1))
        else if (name === 'uniform1ui' && args[0]?.name === 'u_tick') ticks.set(program, args[1])
        else if (name === 'beginTransformFeedback') feeding = true
        else if (name === 'endTransformFeedback') feeding = false
        else if (name === 'drawArrays' && feeding) {
          const tick = ticks.get(program) ?? null
          const many = taken.get(program) ?? 1
          draws.push({ first: args[1], count: args[2], tick, steps: many })
          for (let step = 0; step < many; step++) steps.push({ first: args[1], count: args[2], tick: (tick + step) >>> 0 })
        }
      }
    }
  }

  // The steps of the field a run of calls holds, as stepSink reads them
  function stepsIn (calls) {
    const sink = stepSink()
    for (const call of calls) sink.push(call)
    return sink.steps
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
    t.is('the steps the card is handed, one for each step of their past', past.length, settled)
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

  law('No past is cut: a big hole near the camera at the foot of a deep field carries its newborn through the whole span the falls give, at Pull Falloff 2, 3 and 4', t => {
    for (const gravityFalloff of [2, 3, 4]) {
      const settings = { ...CORNER, gravityFalloff }
      const want = span(settings)
      const sink = stepSink()
      const { scene, input } = sceneOf(m, settings, { calls: sink })
      scene.advance(0, 0, input, false)
      const asked = scene.frame.fieldSettle
      t.near(`the steps of their past at Pull Falloff ${gravityFalloff}, ${(want.fall / REFERENCE_FPS / 60).toFixed(1)} min a fall from ${want.r.toFixed(1)} r_s`,
        asked, want.steps, 1)
      t.is('the steps the card is handed before the field\'s first frame, every one', sink.steps.length, asked)
      t.is('each moves the whole field', sink.steps.every(step => step.first === 0 && step.count === PARTICLES), true)
      t.is('the step numbers they are told, each its own', new Set(sink.steps.map(step => step.tick)).size, asked)
      t.is('a past still to run after them', scene.past(), 0)
    }
  })

  law('A past goes to the card in draws of many steps, PAST_DRAW_MOST particle-steps at most, so a record is read and written once a draw; a step that counts the field before it moves it takes a draw of its own', t => {
    const { PAST_DRAW_MOST } = m.field_feedback
    for (const particles of [PARTICLES, 200000]) {
      const sink = stepSink()
      const { scene, input } = sceneOf(m, { ...CORNER, numParticles: particles }, { calls: sink })
      scene.advance(0, 0, input, false)
      const asked = scene.frame.fieldSettle
      const most = Math.floor(PAST_DRAW_MOST / particles)
      t.is(`the steps the card is handed at ${particles} particles, every one`, sink.steps.length, asked)
      t.is(`the draws they come in, ${most} steps each and the rest in the last`, sink.draws.length, Math.ceil(asked / most))
      t.is('each draw\'s particle-steps, PAST_DRAW_MOST at most', sink.draws.every(draw => draw.steps * draw.count <= PAST_DRAW_MOST), true)
      t.is('each draw\'s first step number, the one after the last of the draw before', sink.draws.every((draw, at) =>
        at === 0 || draw.tick === ((sink.draws[at - 1].tick + sink.draws[at - 1].steps) >>> 0)), true)
    }
    // Matter in orbit is a gas whose map is made from the records before every step (takeGas)
    const sink = stepSink()
    const { scene, input } = sceneOf(m, { ...CORNER, fieldOrbit: 0.2, fieldCollisions: 1 }, { calls: sink })
    scene.advance(0, 0, input, false)
    t.above('the steps of a past whose gas is mapped before every step', scene.frame.fieldSettle, 1)
    t.is('the draws it comes in, one a step', sink.draws.length, scene.frame.fieldSettle)
  })

  law('Carried a slice a frame (scene.settle), the newborn\'s past is the steps one call takes, in their order, and no frame moves the field before its last', t => {
    const whole = stepSink()
    const one = sceneOf(m, CORNER, { calls: whole })
    one.scene.advance(0, 0, one.input, false)
    const sliced = stepSink()
    const { scene, input } = sceneOf(m, CORNER, { calls: sliced })
    let slices = 0
    let left = scene.past(input.settings)
    t.above('the past the field is born with, before its first frame', left, 0)
    let shrinking = true
    while (left > 0 && slices < 100000) {
      const next = scene.settle(input)
      slices++
      // The page shows a frame of no particles between them when the loop is idle (drawIdle)
      if (slices === 3) scene.drawIdle()
      if (slices > 1 && next >= left) shrinking = false
      left = next
    }
    t.above('the slices it came in', slices, 1)
    t.is('each slice leaving less of it', shrinking, true)
    t.is('the steps, every one', sliced.steps.length, whole.steps.length)
    t.is('the particles and step numbers of each, those of one call in its order', sliced.steps.every((step, index) =>
      step.first === whole.steps[index].first && step.count === whole.steps[index].count && step.tick === whole.steps[index].tick), true)
    sliced.length = 0
    scene.advance(1, 1 / 60, input)
    t.is('the steps the first frame that moves draws: its own alone', sliced.steps.length, 1)
    t.is('its step number, none of the past\'s', whole.steps.some(step => step.tick === sliced.steps[0].tick), false)
    // A field that grows: its newborn alone, a slice a frame, the rest standing
    sliced.length = 0
    const grown = { ...input, settings: { ...input.settings, numParticles: PARTICLES + 500 } }
    t.above('the past of 500 newborn, before they are made', scene.past(grown.settings), 0)
    while (scene.settle(grown) > 0 && sliced.steps.length < 1e6);
    t.is('the steps of their past', sliced.steps.length, scene.frame.fieldSettle)
    t.is('each moves the newborn alone', sliced.steps.every(step => step.first === PARTICLES && step.count === 500), true)
  })

  law('A field made anew under a past (the opening replayed) begins its own in the first slice after, in the settings that slice is handed', t => {
    const sink = stepSink()
    const { scene, input } = sceneOf(m, CORNER, { calls: sink })
    scene.settle(input)
    scene.settle(input)
    // The opening's first second has no hole: a past begun there would be none
    const opening = { ...input, settings: { ...input.settings, blackHoleFormed: 0 } }
    scene.restart(opening)
    sink.length = 0
    scene.settle(input)
    t.above('the steps the first slice after it draws', sink.steps.length, 0)
    t.is('each of the whole field', sink.steps.every(step => step.first === 0 && step.count === PARTICLES), true)
    let slices = 0
    while (scene.settle(input) > 0 && slices++ < 100000);
    t.near('the steps of its past in all, the span of the settings handed', sink.steps.length, span(CORNER).steps, 1)
  })

  law('A field turned off under a past ends it, and turned on again is born anew through the whole of its own', t => {
    const sink = stepSink()
    const { scene, input } = sceneOf(m, CORNER, { calls: sink })
    scene.settle(input)
    scene.settle(input)
    t.above('the past left after two slices', scene.past(input.settings), 0)
    const off = { ...input, settings: { ...input.settings, fieldEnabled: false } }
    t.is('the past the page waits for with the field off', scene.past(off.settings), 0)
    scene.advance(1, 1 / 60, off)
    sink.length = 0
    let slices = 0
    while (scene.settle(input) > 0 && slices++ < 100000);
    t.is('the steps when it is on again, its whole past', sink.steps.length, scene.frame.fieldSettle)
    t.is('each moves the whole field', sink.steps.every(step => step.first === 0 && step.count === PARTICLES), true)
  })
}
