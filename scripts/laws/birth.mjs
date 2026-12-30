// The field's birth (src/lib/particle_simulation.ts, settleSteps and bornSpeed; src/lib/field_feedback.ts, settle;
// src/lib/newborn_fall.ts).
//
// - A particle the scene makes stands where a flight with no hole would have put it, moving as its fall from there
//   would move it. It is carried through its past before it is first stepped or shown, so the camera finds a stream
//   that has flowed past the hole all along: by the field's step on the card, or, where every newborn falls from rest
//   toward one hole, by its fall on the main thread as it goes up.
// - The field the fall places is held against a direct quadrature of each fall, and against the whole past on a model
//   of the step (step_model.mjs).
// - These laws hold what the main thread hands the card: the span (whole however long where the flight leaves a birth
//   bound, the crossings of the field where it carries every birth away), the speed each newborn goes up with, and that
//   the newborn get there and are carried on, in one call or a slice a frame (scene.settle) alike, in draws of many
//   steps each.
// - What the step does in those steps needs the card and is not held here: `node scripts/measure.mjs` reads the page
//   (at the defaults 141 to 195 particles within 2 r_s from the first second to the 34th, docs/scene.md); `node
//   scripts/lab.mjs step --steps <n>` reads that a draw of many steps writes the bytes as many draws of one do
//   (docs/scene.md, "The field is born as the stream").
import process from 'node:process'
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { NONE, chanceFaster, chancePast, countsOf, joinBins } from './chance.mjs'
import { frameOf, sceneOf, realEarth } from './stand_in.mjs'
import { RECORD, ROOT_WORD, stepModel } from './step_model.mjs'

export default function birth ({ law, waiting }, m) {
  const { SETTLE_FALLS, SETTLE_SCALE, SETTLE_CROSSINGS, bornSpeed, edgePull, fieldLight } = m.particle_simulation
  const { FIELD_FLOATS } = m.step_record
  const { SHADOW_RADII, LIGHT_SPEED, REFERENCE_FPS } = m.units
  const { useParticleStore } = m.particle_store
  const defaults = useParticleStore.getState()
  const PARTICLES = defaults.numParticles
  // The longest falls the page meets: a big hole near the camera at the foot of a deep field
  const CORNER = { blackHoleSize: 44, blackHoleDepth: 0 }
  // With no flight to carry the field away the past is the falls, however long, and each newborn, falling from rest
  // toward the hole, is carried through them by its fall
  const STILL_CORNER = { ...CORNER, baseSpeed: 0 }
  // Each newborn falls dragged, placed by its damped fall
  const DRAGGED_CORNER = { ...STILL_CORNER, gravityInertia: 0.99 }
  // The card carries this slow flight's crossings, at the speed Inertia leaves: a past of thousands of steps, by its
  // own program
  const DRAGGED_FLIGHT = { ...CORNER, gravityInertia: 0.99, baseSpeed: 0.148 }

  // The bodies whose making anew a law waits for (firstGone), and the parts they are run in
  const GONE_BODIES = 1500
  const GONE_PARTS = 4

  // The falls' span at `settings` over the defaults on a view of 1920 x 1080, from the law: GM is the pull at the
  // field's farthest place r (in r_s, the hole at the middle of the view) times r^2; the pull is Gravity g times the
  // stars' c^2 / (2 S R) at the shadow's edge R = S r_s (S = SHADOW_RADII; pullAt in step_laws.ts), falling off by Pull
  // Falloff n. A fall from rest there is (pi / 2) (r_s / c) S sqrt(r (r / S)^n / g), at n = 2 (pi / 2) sqrt(r^3 / r_s)
  // r_s / sqrt(g) c
  function span (settings) {
    const s = { ...defaults, ...settings }
    // The hole's depth, as pivot in scene.ts has it
    const hole = s.farZ * Math.max(s.blackHoleDepth / 100, s.threeDNearest)
    const perPixel = hole / (1920 / 2)
    const shadow = s.blackHoleSize / 100 * 1080
    const rs = shadow / SHADOW_RADII * perPixel
    const light = LIGHT_SPEED * 1080 / REFERENCE_FPS * perPixel
    const r = Math.min(Math.hypot(s.spawnRadius, Math.max(hole, s.farZ - hole)), s.gravityReach * shadow * perPixel) / rs
    const fall = Math.PI / 2 * rs / light * SHADOW_RADII * Math.sqrt(r * (r / SHADOW_RADII) ** s.gravityFalloff / s.gravityStrength)
    return { steps: SETTLE_FALLS * fall / SETTLE_SCALE, fall, r }
  }

  // The potential of the hole's pull at `r`, 0 at Gravity Reach and beyond, for a body whose angular momentum per mass
  // has the square `momentumSq`, from the laws the step pushes by (pullAt and wellPull in step_laws.ts): the pull falls
  // from `edgePull` at `shadow` by Pull Falloff n, and relativity multiplies it by 1 + 3 L^2 / (c^2 r^2), so with k =
  // edgePull shadow^n the two terms are -k (r^(1 - n) - reach^(1 - n)) / (n - 1) and -3 L^2 k (r^-(n + 1) - reach^-(n +
  // 1)) / (c^2 (n + 1))
  function potential (r, momentumSq, { edgePull, shadow, n, reach, light, relativity }) {
    const at = Math.min(r, reach)
    const k = edgePull * shadow ** n
    const newton = n === 1 ? k * Math.log(at / reach) : -k * (at ** (1 - n) - reach ** (1 - n)) / (n - 1)
    return newton - 3 * relativity * momentumSq * k * (at ** -(n + 1) - reach ** -(n + 1)) / (light * light * (n + 1))
  }

  // The crossings' span at `settings` over the defaults on a view of 1920 x 1080, worked out in scene units, where the
  // flight carries every birth away; Infinity while E < 0.
  // - The pull at the shadow's edge R is Gravity g times the stars' c^2 / (2 S R), and the field's speed of light is
  //   the stars' (edgePull and lightIn in step_laws.ts).
  // - The slowest share, 1 + 2 Speed Variance of Base Speed, born where the far end comes nearest the hole and with the
  //   angular momentum of the birth disc's edge, has the least energy E (v^2 / 2 plus the potential) of any birth: none
  //   is bound while E >= 0.
  // - Inside the field's sphere, out to the column's farthest place F, none moves slower than v = sqrt(2 (E -
  //   potential(F))), which a far camera sees slowed by sqrt(1 + v^2 / c^2) at Far Clock 1.
  function crossings (settings) {
    const s = { ...defaults, ...settings }
    const hole = s.farZ * Math.max(s.blackHoleDepth / 100, s.threeDNearest)
    const perPixel = hole / (1920 / 2)
    const shadow = s.blackHoleSize / 100 * 1080 * perPixel
    const stars = LIGHT_SPEED * 1080 / REFERENCE_FPS * perPixel
    const pull = {
      edgePull: s.gravityStrength * stars * stars / (2 * SHADOW_RADII * shadow), shadow, n: s.gravityFalloff,
      reach: s.gravityReach * shadow, light: stars, relativity: s.gravityRelativity
    }
    // Base Speed is in c; the step keeps it in scene units a frame
    const slowest = s.baseSpeed * stars * (1 + 2 * s.speedVariance)
    const edge = Math.hypot(s.spawnRadius, Math.max(hole, s.farZ - hole))
    const energy = slowest * slowest / 2 + potential(s.farZ - hole, (s.spawnRadius * slowest) ** 2, pull)
    if (!(energy >= 0)) return Infinity
    const inside = Math.sqrt(2 * (energy - potential(edge, 0, pull)))
    const seen = inside * (1 + (1 / Math.sqrt(1 + inside * inside / (pull.light * pull.light)) - 1) * s.gravityFarClock)
    return SETTLE_CROSSINGS * edge / seen / SETTLE_SCALE
  }

  // The newborn's past, steps: the crossings, at most the falls
  const pastOf = settings => Math.min(span(settings).steps, crossings(settings))

  // The falls, steps, from the numbers a step was handed (StepSettings), for a scene whose hole the camera at rest does
  // not see straight ahead (a pair's): the field's farthest place from the main hole within Gravity Reach, the pull
  // there as pullAt gives it from what stands at the hole, and a fall from rest under the mass that pulls so there
  function fallsOf (step, spawnRadius) {
    const unit = step.holeDepth / step.focal
    const heavy = step.holeRadius * unit * step.holeMass
    const farthest = Math.min(Math.hypot(Math.hypot(step.holeWorldX, step.holeWorldY) + spawnRadius, Math.max(step.holeWorldZ, step.farZ - step.holeWorldZ)), step.gravityReach * unit)
    const pull = Math.abs(edgePull(step)) * unit / step.holeMass * (heavy / farthest) ** step.gravityFalloff
    return SETTLE_FALLS * Math.PI / 2 * Math.sqrt(farthest / (2 * pull)) / SETTLE_SCALE
  }

  // The falls below Inertia 1, steps, from the numbers a step was handed: SETTLE_FALLS falls from rest at the field's
  // farthest place within Gravity Reach into the capture's sphere, each the fade of what a body was born with (24 ln 2
  // e-folds of Inertia^t; none at Inertia 0) and the fall at the pull's pace F / (1 - I), the time of (1 - I) dr / F, F
  // = k r^-n as pullAt gives it
  function dampedFallsOf (step, spawnRadius) {
    const unit = step.holeDepth / step.focal
    const heavy = step.holeRadius * unit * step.holeMass
    const n = step.gravityFalloff
    const k = Math.abs(edgePull(step)) * unit / step.holeMass * heavy ** n
    const farthest = Math.min(Math.hypot(Math.hypot(step.holeWorldX, step.holeWorldY) + spawnRadius, Math.max(step.holeWorldZ, step.farZ - step.holeWorldZ)), step.gravityReach * unit)
    const capture = Math.min(step.captureRadius * unit, farthest)
    const fade = step.gravityInertia > 0 ? 24 * Math.LN2 / -Math.log(step.gravityInertia) : 0
    return SETTLE_FALLS * (fade + (1 - step.gravityInertia) * (farthest ** (n + 1) - capture ** (n + 1)) / ((n + 1) * k)) / SETTLE_SCALE
  }

  // The crossings below Inertia 1, steps, from the numbers a step was handed, the sum of:
  // - the fade;
  // - SETTLE_CROSSINGS crossings of the field's sphere at the slowest share s as the far camera sees it (slowed by
  //   sqrt(1 + v^2 / c^2) at Far Clock 1);
  // - the way along the line through the hole from the capture's sphere to the camera at |s - P(r)| as the far camera
  //   sees that, P = F / (1 - I) within Gravity Reach and 0 past it: by the midpoint rule on 20 000 panels over the log
  //   of the distance from d*, where P is s, on either side of it (a float's rounding of d* left out), or over the log
  //   of the radius where P is s nowhere on the way.
  function dampedCrossingsOf (step, spawnRadius, speedVariance) {
    const unit = step.holeDepth / step.focal
    const heavy = step.holeRadius * unit * step.holeMass
    const n = step.gravityFalloff
    const k = Math.abs(edgePull(step)) * unit / step.holeMass * heavy ** n
    const I = step.gravityInertia
    const light = fieldLight(step) * unit
    const seen = v => v * (1 + (1 / Math.sqrt(1 + v * v / (light * light)) - 1) * step.gravityFarClock)
    const s = step.speed * Math.min(1 + 2 * speedVariance, 1 + 100 * speedVariance)
    const edge = Math.hypot(Math.hypot(step.holeWorldX, step.holeWorldY) + spawnRadius, Math.max(step.holeWorldZ, step.farZ - step.holeWorldZ))
    const capture = step.captureRadius * unit
    const reach = step.gravityReach * unit
    const far = step.holeWorldZ
    const pace = r => r < reach ? k * r ** -n / (1 - I) : 0
    const PANELS = 20000
    const piece = (from, side, low, high) => {
      if (!(high > low)) return 0
      const w = (high - low) / PANELS
      let sum = 0
      for (let p = 0; p < PANELS; p++) {
        const d = Math.exp(low + (p + 0.5) * w)
        sum += d / seen(Math.abs(s - pace(from + side * d)))
      }
      return sum * w
    }
    const end = Math.min(far, reach)
    let way = far > reach && reach > capture ? (far - Math.max(reach, capture)) / seen(s) : 0
    if (end > capture) {
      const still = (k / (s * (1 - I))) ** (1 / n)
      if (still > capture && still < end) {
        way += piece(still, -1, Math.log(still * 2 ** -24), Math.log(still - capture)) + piece(still, 1, Math.log(still * 2 ** -24), Math.log(end - still))
      } else way += piece(0, 1, Math.log(capture), Math.log(end))
    }
    const fade = I > 0 ? 24 * Math.LN2 / -Math.log(I) : 0
    return (fade + SETTLE_CROSSINGS * edge / seen(s) + way) / SETTLE_SCALE
  }

  // The field's steps in the stand-in's calls (sceneOf). A draw with transform feedback takes the steps its program was
  // told (u_steps, which only the past's program reads; one until told otherwise), numbered from the step number told
  // it (u_tick, which the shader counts on as a word of 32 bits). A step is kept with its first particle, how many it
  // moves and its number, a draw with its first step's number and how many it takes. `push` makes it a sink for the
  // stand-in, for a past too long to keep every call of
  function stepSink () {
    const steps = []
    const draws = []
    // The program in use, the steps each was told and the step number it was told last
    let program = null
    const taken = new Map()
    const ticks = new Map()
    // The step's second program, told which particles it sees first (u_afresh), draws a step's picture: no step of its own
    const pictures = new Set()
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
        else if (name === 'uniform1ui' && args[0]?.name === 'u_afresh') pictures.add(program)
        else if (name === 'beginTransformFeedback') feeding = !pictures.has(program)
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

  function stepsIn (calls) {
    const sink = stepSink()
    for (const call of calls) sink.push(call)
    return sink.steps
  }
  const sendsOf = (calls, particles) => calls.filter(([name, args]) => name === 'bufferSubData' && args[4] === particles * FIELD_FLOATS).length

  law('The field\'s first births reach the card through a frame of no particles, and the step carries them through their past before any frame steps them', t => {
    const calls = []
    const { scene, input } = sceneOf(m, {}, { calls })
    // As the page does (particle_canvas.tsx): a frame of no particles once its programs are built (drawIdle), then its
    // own scene in a step with no time in it
    scene.drawIdle()
    t.is('the newborn sent up by a frame of no particles', sendsOf(calls, PARTICLES), 0)
    scene.advance(0, input, false)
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
    scene.advance(1 / 60, input)
    const first = stepsIn(calls)
    t.is('the steps the first frame that moves draws: its own alone, the newborn being settled', first.length, 1)
    t.is('its step number, none of their past\'s', past.some(step => step.tick === first[0].tick), false)
  })

  law('With one seed the field\'s first births are the same to the bit whatever Orbit Count: each subsystem of the scene draws from a stream of its own', t => {
    // Every number of each birth the scene makes for its first step
    const births = orbitCount => {
      const { scene, input } = sceneOf(m, { orbitCount })
      scene.advance(0, input, false)
      const field = scene.frame.field
      const kept = [field.x, field.y, field.z, field.vx, field.vy, field.vz, field.alpha, field.pulsePhase, field.speedMultiplier, field.color]
      return { count: field.count, numbers: kept.map(values => values.slice(0, field.count)) }
    }
    const none = births(0)
    const most = births(m.orbiters.MAX_ORBITERS)
    t.above('the particles born with no star', none.count, 0)
    t.is(`the particles born with ${m.orbiters.MAX_ORBITERS} stars`, most.count, none.count)
    let differ = 0
    none.numbers.forEach((values, k) => {
      for (let i = 0; i < values.length; i++) if (!Object.is(values[i], most.numbers[k][i])) differ++
    })
    t.is('the numbers of their births that differ', differ, 0)
  })

  law('A field that grows carries only its newborn through their past, the rest standing as they stood', t => {
    const calls = []
    const { scene, input } = sceneOf(m, {}, { calls })
    scene.advance(1 / 60, input)
    calls.length = 0
    const grown = { ...input, settings: { ...input.settings, numParticles: PARTICLES + 500 } }
    scene.advance(1 / 60, grown)
    const steps = stepsIn(calls)
    const past = steps.slice(0, -1)
    t.is('the newborn sent up, and none of the rest', sendsOf(calls, 500), 1)
    t.is('the steps of their past', past.length, scene.frame.fieldSettle)
    t.is('each of them moves the newborn alone', past.every(step => step.first === PARTICLES && step.count === 500), true)
    t.is('the frame\'s own step moves the whole field', steps.at(-1).count === PARTICLES + 500 && steps.at(-1).first === 0, true)
  })

  law('Where the flight leaves a birth bound to the hole, the newborn\'s past is SETTLE_FALLS falls into it from rest from the field\'s farthest place, (pi / 2) sqrt(r^3 / r_s) r_s / c each, and none with no pull', t => {
    // Focal length 1920 / 2 CSS pixels, the hole on the line of flight
    const perPixel = defaults.farZ * defaults.blackHoleDepth / 100 / (1920 / 2)
    const rs = defaults.blackHoleSize / 100 * 1080 / SHADOW_RADII * perPixel
    const light = LIGHT_SPEED * 1080 / REFERENCE_FPS * perPixel
    const hole = defaults.farZ * defaults.blackHoleDepth / 100
    const farthest = Math.hypot(defaults.spawnRadius, Math.max(hole, defaults.farZ - hole)) / rs
    for (const gravity of [1, 4]) {
      const { scene, input } = sceneOf(m, { gravityStrength: gravity })
      scene.advance(0, input, false)
      // The pull is g times the stars' (edgePull in step_laws.ts)
      const fall = Math.PI / 2 * Math.sqrt(farthest ** 3) * rs / (light * Math.sqrt(gravity))
      t.near(`the steps of SETTLE_SCALE frames at Gravity ${gravity}, ${(fall / REFERENCE_FPS).toFixed(1)} s a fall from ${farthest.toFixed(1)} r_s`,
        scene.frame.fieldSettle, SETTLE_FALLS * fall / SETTLE_SCALE, 1)
    }
    for (const settings of [{ gravityStrength: 0 }, { blackHoleSize: 0 }]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      t.is(`the steps with ${JSON.stringify(settings)}, the flight alone moving them`, scene.frame.fieldSettle, 0)
    }
  })

  law('No past is cut: with no flight to carry it away, a big hole near the camera at the foot of a deep field carries its newborn through the whole span the falls give, at Pull Falloff 2, 3 and 4, by each newborn\'s fall as it goes up: at Inertia 1, and at 99% by the fall Inertia drags, whose span is the fade and the fall at the pull\'s pace', t => {
    for (const gravityFalloff of [2, 3, 4]) {
      const settings = { ...STILL_CORNER, gravityFalloff }
      const want = span(settings)
      const calls = []
      const placed = sceneOf(m, settings, { calls })
      placed.scene.advance(0, placed.input, false)
      t.near(`the steps of their past at Pull Falloff ${gravityFalloff}, ${(want.fall / REFERENCE_FPS / 60).toFixed(1)} min a fall from ${want.r.toFixed(1)} r_s, which their fall carries them through`,
        placed.scene.frame.fieldPlaced, want.steps, 1)
      t.is('the steps of it the card is handed', stepsIn(calls).length, 0)
      t.is('the newborn sent up, all of them at once', sendsOf(calls, PARTICLES), 1)
      t.is('a past still to run after them', placed.scene.past(), 0)
      const dragged = []
      const { scene, input } = sceneOf(m, { ...DRAGGED_CORNER, gravityFalloff }, { calls: dragged })
      scene.advance(0, input, false)
      const falls = dampedFallsOf(scene.frame.step, scene.frame.spawnRadius)
      t.near(`at Inertia 99%, the steps of their past their damped fall carries them through, ${falls.toPrecision(4)} by the fall at the pull's pace`,
        scene.frame.fieldPlaced, falls, 1)
      t.above('at Inertia 99%, more than at 1, where nothing drags the fall', scene.frame.fieldPlaced, want.steps)
      t.is('the steps of it the card is handed', stepsIn(dragged).length, 0)
      t.is('the newborn sent up, all of them at once', sendsOf(dragged, PARTICLES), 1)
      t.is('a past still to run after them', scene.past(), 0)
    }
  })

  // Nothing of the flight knows where the line of flight lies but the hole's place and the disc's: a hole moved aside of
  // a disc on the line and a disc moved as far the other way are one world, a step to the side. So every way a newborn's
  // past is worked out on the main thread (the crossings, the falls, the fall's tables, the stream placed and in passes,
  // Expansion's span) is held to itself, record for record, with no model run
  const SHIFTED = [
    ['the crossings', { baseSpeed: 0.5 }],
    ['the falls placed', { baseSpeed: 0 }],
    ['the falls dragged', { baseSpeed: 0, gravityInertia: 0.9 }],
    ['the damped crossings', { baseSpeed: 0.148, gravityInertia: 0.99 }],
    ['the stream placed', { baseSpeed: 0, orbitalStrength: 40, spinTilt: 0 }],
    ['the stream in passes', { baseSpeed: 0, orbitalStrength: 40, blackHoleSpin: 0.5 }],
    ['a pair', { baseSpeed: 0.5, companionSize: 0.5 }],
    ['the stream round a pair', { baseSpeed: 0, orbitalStrength: 40, companionSize: 0.5 }],
    ...[0, 500000].flatMap(spawnRadius => [
      [`the crossings, Spawn Radius ${spawnRadius}`, { baseSpeed: 0.5, spawnRadius }],
      [`the falls placed, Spawn Radius ${spawnRadius}`, { baseSpeed: 0, spawnRadius }],
      [`the stream placed, Spawn Radius ${spawnRadius}`, { baseSpeed: 0, orbitalStrength: 40, spinTilt: 0, spawnRadius }],
      [`the stream in passes, Spawn Radius ${spawnRadius}`, { baseSpeed: 0, orbitalStrength: 40, blackHoleSpin: 0.5, spawnRadius }]
    ])
  ]
  law('The flight begins in a disc whose middle Spawn X and Spawn Y set, right and up of the line of flight: every newborn stands within Spawn Radius of it, and a hole off a disc on the line has the newborn and the past, record for record, of a disc as far off a hole on the line, by every way the main thread works a past out',
    SHIFTED, ([, extra]) => {
      const PARTICLES = 1000
      const perPixel = defaults.farZ * defaults.blackHoleDepth / 100 / (1920 / 2)
      // The hole's offset, CSS pixels right and down
      const RIGHT = 160
      const DOWN = 96
      const birthsOf = settings => {
        const calls = []
        const { scene, input } = sceneOf(m, { blackHoleFollowing: false, cameraFloat: 0, ...extra, ...settings, numParticles: PARTICLES }, { calls })
        scene.advance(0, input, false)
        const { frame } = scene
        const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === PARTICLES * FIELD_FLOATS)[1][2]
        const field = frame.field
        let aside = 0
        for (let i = 0; i < PARTICLES; i++) aside = Math.max(aside, Math.hypot(field.x[i] - input.settings.spawnX, field.y[i] + input.settings.spawnY))
        return { radius: input.settings.spawnRadius, settle: frame.fieldSettle, placed: frame.fieldPlaced, redrawn: frame.fieldRedrawn, aside, sent: Array.from(sent.subarray(0, PARTICLES * FIELD_FLOATS)), numbers: [frame.step.spawnX, frame.step.spawnY] }
      }
      const hole = birthsOf({ blackHoleX: 0.5 + RIGHT / 1920, blackHoleY: 0.5 + DOWN / 1080 })
      const disc = birthsOf({ spawnX: -RIGHT * perPixel, spawnY: DOWN * perPixel })
      let apart = 0
      for (let i = 0; i < PARTICLES; i++) {
        const o = i * FIELD_FLOATS
        for (let j = 0; j < 7; j++) {
          const moved = j === 0 ? -RIGHT * perPixel : j === 1 ? -DOWN * perPixel : 0
          apart = Math.max(apart, Math.abs(disc.sent[o + j] - hole.sent[o + j] - moved))
        }
      }
      return { hole: { ...hole, sent: null }, disc: { ...disc, sent: null }, apart }
    },
    (t, parts) => parts.forEach(({ hole, disc, apart }, at) => {
      const [what] = SHIFTED[at]
      t.below(`${what}: the newborn farthest from the disc's middle, past Spawn Radius, scene units`, disc.aside - disc.radius, 0.05)
      t.near(`${what}: the past's steps on the card`, disc.settle, hole.settle, 1)
      t.near(`${what}: the past's steps placed`, disc.placed, hole.placed, 1)
      t.is(`${what}: whether the card runs it in passes`, disc.redrawn, hole.redrawn)
      t.below(`${what}: the newborn sent up apart, scene units and units a frame at the widest`, apart, 0.05)
    }))

  // The card's own test of what has left the column, cut from the step's text: the one law of the disc's middle the main
  // thread does not share
  law('What a hole flings aside is made anew past the farthest place of the column the disc\'s middle stands about, as the step\'s text has it: just inside it is kept and just past it, going away, has left, with the disc 3 000 aside of the hole', t => {
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const run = readGlsl(cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'leftAside').text)
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    for (const [key, value] of [['spawnX', 3000], ['spawnY', 400], ['spawnRadius', 700], ['farZ', 5000]]) numbers[STEP_SLOTS[key]] = value
    const farthest = Math.hypot(Math.hypot(100 - 3000, -50 + 400) + 700, 3500)
    const left = (share, going) => run({ x: 100 + farthest * share, going }, '', ['leftAside(vec3(x, -50.0, 1500.0), vec3(100.0, -50.0, 1500.0), vec3(going, 0.0, 0.0)) ? 1.0 : 0.0'], { u_step: numbers })[0]
    t.is('just inside the farthest place, going away', left(0.999, 1), 0)
    t.is('just past it, going away', left(1.001, 1), 1)
    t.is('past it, coming back', left(1.1, -1), 0)
  })

  // A short column, whose whole past the step's model runs in seconds. At Gravity 1: Gravity multiplies the pull alone,
  // so at 4 a fall from rest would meet the horizon at twice light's speed, a world no hole's
  const SHORT = { farZ: 2000, blackHoleDepth: 50, spawnRadius: 300, baseSpeed: 0 }
  // Lower edges of the bins of distance from the hole, r_s
  const BANDS = [0, 2, 5, 10, 20, 40, 70, 100]
  // 15 000 at FIELD_BAR read as small a share of a band as 6 000 at 3 standard deviations, where chance (each body's
  // place and whole past swapped at even odds, chance.mjs) passed 3 in 0.26 to 0.91% of the draws a scene, breaking the
  // law of four scenes once in 37
  const COUNTED = 15000
  // A body's bins of FALL, the fall's field (fallPart)
  const DRAGGED_FALL = { gravityInertia: 0.9 }
  const FALL = { names: ['bands', 'far'], sizes: [BANDS.length, 1] }
  // The count of one field faster than the other's fastest that two draws of one stream reach but once in 8 000: with
  // each body's two speeds swapped at even odds, the k fastest of both are one field's at 2^(1 - k). 7 breaks the law
  // of four scenes once in 26 by chance (0.74 to 1.55% of the draws a scene, none at Inertia 0). 14 at 15 000 bodies
  // reads a share of the fastest under 7 at 6 000
  const FASTER_LEAST = 14

  // The step's model steps a body by its own record, number, step and seed, so the parts' bins and speeds, run in any
  // process, one after another are the whole's. A scene whole takes 79 to 141 s at Pull Falloff 4, Inertia 0.9 and
  // Inertia 0
  const FALL_SCENES = [{ gravityFalloff: 2 }, { gravityFalloff: 4 }, DRAGGED_FALL, { gravityInertia: 0, gravityStrength: 4 }]
  const FALL_PARTS = 8
  law('Where every newborn falls from rest toward one hole, the field its fall places is the one the step\'s whole past leaves, on a model of the step at the step\'s own pieces: 15 000 particles within 2 r_s, by the bands of distance out to 100 r_s and at the far end, every count within 4.75 standard deviations of the two counts\' noise, and fewer than 14 of one faster than the other\'s fastest, which a field that is the whole past\'s reads past by chance under once in 1 000; at Pull Falloff 2 and 4, and dragged at Inertia 0.9 (E64: the past\'s pieces under the drag as fine as the pull\'s change asks, dragSpan) and 0 (at Gravity 4, a quarter of the fall)',
    FALL_SCENES.flatMap(extra => Array.from({ length: FALL_PARTS }, (_, k) => [extra, k])),
    ([extra, k]) => fallPart(extra, k * COUNTED / FALL_PARTS, (k + 1) * COUNTED / FALL_PARTS),
    (t, parts) => FALL_SCENES.forEach((extra, at) => {
      const mine = parts.slice(at * FALL_PARTS, (at + 1) * FALL_PARTS)
      const { steps } = mine[0]
      const joined = side => {
        const speeds = mine.flatMap(part => part[side].speeds)
        return { bins: joinBins(mine.map(part => part[side].bins)), speeds, fastest: Math.max(...mine.map(part => part[side].fastest)) }
      }
      const one = joined('one')
      const other = joined('other')
      const gravityFalloff = JSON.stringify(extra)
      t.above(`at ${gravityFalloff}, the steps of the past their fall carries them through`, steps, 0)
      fieldBar(t, `at ${gravityFalloff}, the placed particles against the whole past's by the bands of distance out to ${BANDS[BANDS.length - 1]} r_s and at the far end, made anew in the last step, standard deviations at the widest`, one.bins, other.bins, { paired: true, kind: FALL })
      if (CHANCE_DRAWS > 0) t.below(`at ${gravityFalloff}, the share of ${CHANCE_DRAWS} draws of one field, each body's two speeds swapped, with ${FASTER_LEAST} or more of one faster than the other's fastest (read, not held)`, chanceFaster(one.speeds, other.speeds, FASTER_LEAST, { draws: CHANCE_DRAWS }), 1.1)
      t.below(`the placed particles faster than the whole past's fastest, ${other.fastest.toFixed(3)} c`, fasterThan(one.speeds, other.fastest), FASTER_LEAST)
      // Dragged, a piece of the past must take the pull's change along it: without that the fall is 0.1% too fast at
      // the horizon (0.7046 c against the placed field's 0.7038; 0.7037 at pieces four times finer). Bodies stand by
      // the far camera's clock down to the nearest a horizon takes, enough of them at that speed to tell
      t.below(`the whole past's faster than the placed field's fastest, ${one.fastest.toFixed(4)} c, the whole past's own ${other.fastest.toFixed(4)} c`, fasterThan(other.speeds, one.fastest), FASTER_LEAST)
    }))

  // The field of SHORT with `extra` over it, its bodies `from` to `to` of COUNTED, as their fall places them when sent
  // up (`one`) and as the step's model leaves the same births after their whole past (`other`): a body a row of bins
  // (chance.mjs: its band, and at the far end or NONE), the speeds, and the steps of that past
  const fasterThan = (speeds, fastest) => speeds.filter(u => u > fastest).length
  function fallPart (extra, from, to) {
    const calls = []
    const { scene, input } = sceneOf(m, { ...SHORT, ...extra, numParticles: COUNTED }, { calls })
    scene.advance(0, input, false)
    const frame = scene.frame
    const step = frame.step
    const steps = frame.fieldPlaced
    const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === COUNTED * FIELD_FLOATS)[1][2]
    const placed = new Float64Array((to - from) * RECORD)
    for (let i = from; i < to; i++) for (let j = 0; j < RECORD; j++) placed[(i - from) * RECORD + j] = sent[i * FIELD_FLOATS + j]
    const whole = new Float64Array(to * RECORD)
    const field = frame.field
    const speed = new Float32Array(3)
    for (let i = from, o = from * RECORD; i < to; i++, o += RECORD) {
      bornSpeed(step, field, i, speed, 0)
      whole.set([field.x[i], field.y[i], field.z[i], field.speedMultiplier[i], speed[0], speed[1], speed[2], field.alpha[i]], o)
    }
    stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {}).run(whole, to, steps, SETTLE_SCALE, 0, { from })
    const unit = step.holeDepth / step.focal
    const rs = step.holeRadius * unit * step.holeMass / SHADOW_RADII
    const light = fieldLight(step) * unit
    const tally = records => {
      const bins = new Uint8Array(records.length / RECORD * 2)
      const speeds = []
      for (let o = 0, b = 0; o < records.length; o += RECORD, b += 2) {
        const away = Math.hypot(records[o] - step.holeWorldX, records[o + 1] - step.holeWorldY, records[o + 2] - step.holeWorldZ) / rs
        let band = BANDS.length - 1
        while (band > 0 && away < BANDS[band]) band--
        bins[b] = band
        bins[b + 1] = records[o + 2] > step.farZ * (1 - 1e-6) ? 0 : NONE
        speeds.push(Math.hypot(records[o + 4], records[o + 5], records[o + 6]) / light)
      }
      return { bins, fastest: Math.max(...speeds), speeds }
    }
    return { steps, one: tally(placed), other: tally(whole.subarray(from * RECORD)) }
  }

  law('Where every newborn falls from rest toward one hole, each goes up where its fall from its birth puts it as the past ends, by a direct quadrature of the fall\'s time: born at the end of a step of the past, within 1e-10 of the whole fall\'s time, at its fall\'s speed there within 1e-9 and toward the hole', t => {
    const { prepareFall, placeNewborn } = m.newborn_fall
    // Gauss-Legendre on [-1, 1], eight points and weights
    const GAUSS = [[-0.9602898564975363, 0.1012285362903763], [-0.7966664774136267, 0.2223810344533745], [-0.5255324099163290, 0.3137066458778873],
      [-0.1834346424956498, 0.3626837833783620], [0.1834346424956498, 0.3626837833783620], [0.5255324099163290, 0.3137066458778873],
      [0.7966664774136267, 0.2223810344533745], [0.9602898564975363, 0.1012285362903763]]
    const PANELS = 200
    const scenes = [
      { ...STILL_CORNER, gravityFalloff: 2 }, { ...STILL_CORNER, gravityFalloff: 4 }, { ...STILL_CORNER, gravityFalloff: 12 },
      { baseSpeed: 0, gravityFalloff: 3 }, { baseSpeed: 0, gravityFalloff: 0.5 }, { baseSpeed: 0, blackHoleX: 0.3 },
      // Births near a hole this deep fall in some thirty times over the past
      { baseSpeed: 0, gravityFalloff: 9.6, blackHoleDepth: 60 }
    ]
    for (const settings of scenes) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const frame = scene.frame
      const step = frame.step
      const past = frame.fieldPlaced * SETTLE_SCALE
      const unit = step.holeDepth / step.focal
      const heavy = step.holeRadius * unit * step.holeMass
      const n = step.gravityFalloff
      // The pull is k r^-n (pullAt), the lapse 1 - h / r, and light's speed c (lightIn in step_laws.ts)
      const k = edgePull(step) * unit / step.holeMass * heavy ** n
      const h = heavy / SHADOW_RADII
      const c = fieldLight(step) * unit
      const capture = step.captureRadius * unit
      const reach = step.gravityReach * unit
      const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
      const deep = step.farZ - hole[2]
      // A fall from rest at H, x = r / H given by its log: its speed by its own clock, v^2 = 2 k H^(1 - n) (x^(1 - n) -
      // 1) / (n - 1), and that clock's pace against the far camera's at Far Clock's share
      const speedOf = (H, lnx) => Math.sqrt(2 * k * H ** (1 - n) * Math.max(Math.expm1((1 - n) * lnx) / (n - 1), 0))
      const paceOf = (r, v) => {
        const lapse = Math.max(1 - h / r, 0)
        return 1 + (lapse / Math.sqrt(Math.max(lapse + (v / c) ** 2, 1e-6)) - 1) * step.gravityFarClock
      }
      // The far camera's time of the fall from rest at H to r: over sigma = sqrt(1 - r' / H) down to half its height,
      // then over the log of the way from the lapse's radius
      const fallen = (H, r) => {
        const half = Math.max(r, H / 2)
        const end = Math.sqrt(1 - half / H)
        let sum = 0
        for (let p = 0; p < PANELS; p++) {
          for (const [at, weight] of GAUSS) {
            const s = (p + 0.5 + 0.5 * at) * end / PANELS
            const v = speedOf(H, Math.log1p(-s * s))
            sum += weight * 0.5 * end / PANELS * 2 * H * s / (v * paceOf(H * (1 - s * s), v))
          }
        }
        if (r >= half) return sum
        const from = Math.log(r - h)
        const to = Math.log(H / 2 - h)
        for (let p = 0; p < PANELS; p++) {
          for (const [at, weight] of GAUSS) {
            const there = h + Math.exp(from + (p + 0.5 + 0.5 * at) * (to - from) / PANELS)
            const v = speedOf(H, Math.log(there / H))
            sum += weight * 0.5 * (to - from) / PANELS * (there - h) / (v * paceOf(there, v))
          }
        }
        return sum
      }
      // Each 97th newborn placed in doubles, as the send places it in the card's floats
      const out = new Float64Array(FIELD_FLOATS)
      const bits = new Uint32Array(FIELD_FLOATS)
      prepareFall(step, frame.spawnRadius, frame.speedVariance, frame.field, 0, PARTICLES, frame.fieldPlaced)
      let checked = 0
      let timeOff = 0
      let speedOff = 0
      let aimOff = 0
      for (let i = 0; i < PARTICLES; i += 97) {
        placeNewborn(frame.field, i, frame.palette, frame.fieldSeed, out, bits, 0)
        const from = [out[0] - hole[0], out[1] - hole[1], out[2] - hole[2]]
        const r = Math.hypot(...from)
        const v = Math.hypot(out[4], out[5], out[6])
        if (!(v > 0)) continue
        checked++
        aimOff = Math.max(aimOff, Math.hypot(out[4] / v + from[0] / r, out[5] / v + from[1] / r, out[6] / v + from[2] / r))
        // Its birth, at rest: where the scene made it (`first`), falling from its place at the far end or from where it
        // stood; else where the far end meets the line it falls along
        const field = frame.field
        const made = [field.x[i] - hole[0], field.y[i] - hole[1], field.z[i] - hole[2]]
        const madeAt = Math.hypot(...made)
        const first = Math.hypot(made[0] / madeAt - from[0] / r, made[1] / madeAt - from[1] / r, made[2] / madeAt - from[2] / r) < 1e-9
        const H = first ? Math.max(Math.min(Math.hypot(made[0], made[1], deep), reach), madeAt) : Math.min(deep * r / from[2], reach)
        speedOff = Math.max(speedOff, Math.abs(v - speedOf(H, Math.log(r / H))) / v)
        const age = fallen(H, r)
        const whole = fallen(H, capture)
        if (first) timeOff = Math.max(timeOff, Math.abs(age - fallen(H, madeAt) - past) / whole)
        else {
          const since = (past - age) / SETTLE_SCALE
          timeOff = Math.max(timeOff, Math.abs(since - Math.round(since)) * SETTLE_SCALE / whole)
        }
      }
      const name = JSON.stringify(settings)
      t.above(`${name}: the newborn checked, a 97th of the field, at rest beyond Gravity Reach left out`, checked, 0)
      t.below(`${name}: how far the time since its birth is from a whole number of steps, as a share of the whole fall's`, timeOff, 1e-10)
      t.below(`${name}: how far its speed is from its fall's at its place, as a share of it`, speedOff, 1e-9)
      t.below(`${name}: how far it moves off the line to the hole`, aimOff, 1e-9)
    }
  })

  law('Where the flight carries every birth away, the newborn\'s past is SETTLE_CROSSINGS crossings of the field\'s sphere at the slowest speed inside it, and never more than the falls', t => {
    const scenes = [
      { gravityFalloff: 6 }, { gravityFalloff: 12 }, { gravityFalloff: 12, baseSpeed: 0.015 }, { baseSpeed: 0.148 },
      { ...CORNER }, { ...CORNER, gravityFalloff: 6 }, { ...CORNER, gravityFalloff: 12 }, { ...CORNER, baseSpeed: 0.148 },
      // The falls the shorter: the slowest share only just carried away from the corner's far end
      { ...CORNER, baseSpeed: 0.015 }
    ]
    for (const settings of scenes) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const falls = span(settings).steps
      const across = crossings(settings)
      t.near(`the steps of their past with ${JSON.stringify(settings)}: ${across.toFixed(0)} by the crossings, ${falls.toPrecision(4)} by the falls`,
        scene.frame.fieldSettle, Math.min(falls, across), 1)
    }
    // The slowest share is bound at the far end: 0.058 c against the 0.121 c that leaves the hole there
    t.is('the crossings at the defaults, the slowest share bound at the far end', crossings({}), Infinity)
  })

  law('Where the flight does not carry the field toward the camera, or pushes, the newborn\'s past is the falls however fast it flies', t => {
    // At Pull Falloff 4 the crossings would be a tenth of the falls
    const scenes = [
      { gravityStrength: -1 }, { flightDirection: -1 }
    ]
    for (const extra of scenes) {
      const settings = { gravityFalloff: 4, baseSpeed: 0.148, ...extra }
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const want = fallsOf(scene.frame.step, defaults.spawnRadius)
      t.near(`the steps of their past with ${JSON.stringify(extra)}`, scene.frame.fieldSettle, want, 1)
    }
  })

  // At Base Speed 0.02 the place where the pull's pace meets the flight's stands in the field
  const DRAGGED = [
    { gravityInertia: 0 }, { gravityInertia: 0.5 }, { gravityInertia: 0.9 }, { gravityInertia: 0.99 },
    { gravityInertia: 0.5, baseSpeed: 5 }, { gravityInertia: 0.5, baseSpeed: 0.02 }, { gravityInertia: 0.9, gravityFalloff: 1 },
    { gravityInertia: 0.5, gravityFalloff: 12 }, { gravityInertia: 0.9, ...CORNER }, { gravityInertia: 0.9, gravityReach: 3 },
    { gravityInertia: 0.9, gravityFarClock: 0, gravityRelativity: 0 }
  ]

  law('Below Inertia 1 the newborn\'s past is the fade of what it was born with, SETTLE_CROSSINGS crossings of the field\'s sphere at the slowest share of the flight and the way along the line through the hole from the capture\'s sphere to the camera at the speed the pull and Inertia leave, where one hole pulls a flight toward the camera; elsewhere the falls Inertia drags, from the main thread where every newborn falls from rest toward one hole and on the card with a spin, a second hole or Gravity below 0', t => {
    for (const settings of DRAGGED) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const frame = scene.frame
      const want = dampedCrossingsOf(frame.step, frame.spawnRadius, frame.speedVariance)
      t.near(`the steps of their past with ${JSON.stringify(settings)}, ${want.toFixed(1)} by the crossings at the speed Inertia leaves`, frame.fieldSettle, want, 1)
    }
    for (const settings of [{ gravityInertia: 0.5, baseSpeed: 0 }, { gravityInertia: 0, baseSpeed: 0, gravityFalloff: 4 }]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const falls = dampedFallsOf(scene.frame.step, scene.frame.spawnRadius)
      t.near(`the steps their damped fall carries them through with ${JSON.stringify(settings)}`, scene.frame.fieldPlaced, falls, 1)
      t.is('the steps the card carries', scene.frame.fieldSettle, 0)
    }
    for (const extra of [{ blackHoleSpin: 0.5 }, { blackHoleSpin: 0.5, baseSpeed: 0 }, { companionSize: 0.5 }, { gravityStrength: -1 }]) {
      const settings = { gravityInertia: 0.5, ...extra }
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      t.near(`the steps of their past with ${JSON.stringify(settings)}, the damped falls on the card`, scene.frame.fieldSettle, dampedFallsOf(scene.frame.step, scene.frame.spawnRadius), 1)
    }
  })

  law('Below Inertia 1, where one hole pulls a flight toward the camera, every first particle is made anew within the newborn\'s past, on the step\'s model at its own pieces, 1 500 particles of each scene: over Inertia\'s range, a fast and a slow flight, Pull Falloff 1 and 12, the corner, a short Gravity Reach, Far Clock and Relativity 0', goneCases(DRAGGED), ([settings, part]) => firstGone([{ ...settings, fieldOrbit: 0 }, part]), (t, parts) => {
    for (const settings of DRAGGED) {
      const { last, left, span } = goneAt(DRAGGED, parts, settings)
      t.is(`${JSON.stringify(settings)}: the first particles left after the span of ${span} steps`, left, 0)
      t.below('the share of the span at which the last was made anew', last / span, 1)
    }
  })

  law('Below Inertia 1, where every newborn falls from rest toward one hole, each goes up where its fall dragged by Inertia puts it as the past ends, against the fall worked out anew by its own clock (Runge and Kutta\'s fourth order, at Inertia 0 a quadrature of dr / F): born at the end of a step of the past, within 1e-5 of the whole fall\'s time, at its fall\'s speed there within 1e-4 and toward the hole', t => {
    const { prepareFall, placeNewborn } = m.newborn_fall
    for (const extra of [{ gravityInertia: 0.9 }, { gravityInertia: 0.5 }, { gravityInertia: 0, gravityFalloff: 3 }]) {
      const { scene, input } = sceneOf(m, { ...SHORT, ...extra })
      scene.advance(0, input, false)
      const frame = scene.frame
      const step = frame.step
      const past = frame.fieldPlaced * SETTLE_SCALE
      const unit = step.holeDepth / step.focal
      const heavy = step.holeRadius * unit * step.holeMass
      const n = step.gravityFalloff
      const I = step.gravityInertia
      const gamma = I > 0 ? -Math.log(I) : Infinity
      const k = edgePull(step) * unit / step.holeMass * heavy ** n
      const h = heavy / SHADOW_RADII
      const c = fieldLight(step) * unit
      const capture = step.captureRadius * unit
      const reach = step.gravityReach * unit
      const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
      const deep = step.farZ - hole[2]
      const pull = r => k * r ** -n / (1 - I)
      const paceOf = (r, v) => {
        const lapse = Math.max(1 - h / r, 0)
        return 1 + (lapse / Math.sqrt(Math.max(lapse + (v / c) ** 2, 1e-6)) - 1) * step.gravityFarClock
      }
      // The fall from rest at H by its own clock: dv / dtau = gamma (P - v), dr / dtau = -v, the far camera's time dtau
      // / pace; it ends at the far camera's time `until` or the radius `to`, whichever comes first. At Inertia 0 the
      // speed is P and the time a quadrature of dr / (P pace) on the log of the way from the lapse's radius
      const fallTo = (H, until, to) => {
        if (gamma === Infinity) {
          // Halving over the radius for the time `until`, each by the quadrature from H
          const timeTo = r => {
            const PANELS = 4000
            const from = Math.log(r - h)
            const top = Math.log(H - h)
            let sum = 0
            for (let p = 0; p < PANELS; p++) {
              const there = h + Math.exp(from + (p + 0.5) * (top - from) / PANELS)
              sum += (top - from) / PANELS * (there - h) / (pull(there) * paceOf(there, pull(there)))
            }
            return sum
          }
          if (to > 0) return { t: timeTo(to), r: to, v: pull(to) }
          let low = capture
          let high = H
          for (let i = 0; i < 60; i++) {
            const mid = 0.5 * (low + high)
            if (timeTo(mid) > until) low = mid
            else high = mid
          }
          const r = 0.5 * (low + high)
          return { t: until, r, v: pull(r) }
        }
        let r = H
        let v = 0
        let t = 0
        const rate = (r, v) => [-v, gamma * (pull(r) - v), 1 / paceOf(r, v)]
        const rk = (r, v, t, tau) => {
          const a = rate(r, v)
          const b = rate(r + 0.5 * tau * a[0], v + 0.5 * tau * a[1])
          const d = rate(r + 0.5 * tau * b[0], v + 0.5 * tau * b[1])
          const e = rate(r + tau * d[0], v + tau * d[1])
          return [r + tau * (a[0] + 2 * b[0] + 2 * d[0] + e[0]) / 6, v + tau * (a[1] + 2 * b[1] + 2 * d[1] + e[1]) / 6,
            t + tau * (a[2] + 2 * b[2] + 2 * d[2] + e[2]) / 6]
        }
        while (true) {
          const move = 2e-5 * (r - h)
          const tau = Math.min(0.05 / gamma, v > 0 ? move / v : Infinity, Math.sqrt(2 * move / Math.max(gamma * (pull(r) - v), 1e-300)))
          const [r1, v1, t1] = rk(r, v, t, tau)
          const past = to > 0 ? r1 <= to : t1 >= until
          if (past) {
            // The step that ends on it: halving its length
            let low = 0
            let high = tau
            for (let i = 0; i < 60; i++) {
              const mid = 0.5 * (low + high)
              const [rm, , tm] = rk(r, v, t, mid)
              if (to > 0 ? rm <= to : tm >= until) high = mid
              else low = mid
            }
            const [re, ve, te] = rk(r, v, t, 0.5 * (low + high))
            return { t: te, r: re, v: ve }
          }
          r = r1
          v = v1
          t = t1
        }
      }
      const out = new Float64Array(FIELD_FLOATS)
      const bits = new Uint32Array(FIELD_FLOATS)
      prepareFall(step, frame.spawnRadius, frame.speedVariance, frame.field, 0, PARTICLES, frame.fieldPlaced)
      const whole = fallTo(step.farZ - hole[2], Infinity, capture).t
      let checked = 0
      let timeOff = 0
      let speedOff = 0
      let aimOff = 0
      for (let i = 0; i < PARTICLES; i += 397) {
        placeNewborn(frame.field, i, frame.palette, frame.fieldSeed, out, bits, 0)
        const from = [out[0] - hole[0], out[1] - hole[1], out[2] - hole[2]]
        const r = Math.hypot(...from)
        const field = frame.field
        const made = [field.x[i] - hole[0], field.y[i] - hole[1], field.z[i] - hole[2]]
        const madeAt = Math.hypot(...made)
        if (!(madeAt < reach) || !(r > capture)) continue
        checked++
        const v = Math.hypot(out[4], out[5], out[6])
        if (v > 0) aimOff = Math.max(aimOff, Math.hypot(out[4] / v + from[0] / r, out[5] / v + from[1] / r, out[6] / v + from[2] / r))
        // `first`: at rest where the scene made it; else made anew at the far end on the line it falls along
        const first = Math.hypot(made[0] / madeAt - from[0] / r, made[1] / madeAt - from[1] / r, made[2] / madeAt - from[2] / r) < 1e-9 && r <= madeAt
        const H = first ? madeAt : Math.min(deep * r / from[2], reach)
        if (first) {
          const fell = fallTo(H, past, -1)
          timeOff = Math.max(timeOff, Math.abs(fell.r - r) / fell.v / whole)
          if (gamma !== Infinity) speedOff = Math.max(speedOff, Math.abs(v - fell.v) / fell.v)
        } else {
          // Made anew as the past ends, at rest at the far end
          if (r >= H * (1 - 1e-12)) {
            speedOff = Math.max(speedOff, v)
            continue
          }
          const fell = fallTo(H, Infinity, r)
          const since = (past - fell.t) / SETTLE_SCALE
          timeOff = Math.max(timeOff, Math.abs(since - Math.round(since)) * SETTLE_SCALE / whole)
          if (gamma !== Infinity) speedOff = Math.max(speedOff, Math.abs(v - fell.v) / fell.v)
        }
        if (gamma === Infinity) speedOff = Math.max(speedOff, v)
      }
      const name = JSON.stringify(extra)
      t.above(`${name}: the newborn checked, a 397th of the field`, checked, 0)
      t.below(`${name}: how far the time since its birth is from a whole number of steps, as a share of the whole fall's from the far end`, timeOff, 1e-5)
      t.below(`${name}: how far its speed is from its fall's at its place, as a share of it (at Inertia 0 the speed it keeps, none)`, speedOff, 1e-4)
      t.below(`${name}: how far it moves off the line to the hole`, aimOff, 1e-6)
    }
  })

  // Expansion's span (expansionSpan in particle_simulation.ts), steps, from the numbers a step was handed:
  // EXPANSE_SPANS times the e-folds, at Expansion's rate a frame, that take a body from a float's rounding, 24 ln 2,
  // and from the least the field is measured from (Field Depth growing, the middle's sphere of EXPANSE_MIDDLE of it
  // shrinking) to the field's size, the far end's depth across the birth disc
  function expansionSpanOf (step, spawnRadius) {
    const { EXPANSE_SIDE, EXPANSE_MIDDLE } = m.step_laws
    const size = Math.hypot(step.farZ, 2 * EXPANSE_SIDE * spawnRadius)
    const least = step.expansion > 0 ? step.farZ : EXPANSE_MIDDLE * step.farZ
    return m.particle_simulation.EXPANSE_SPANS * (24 * Math.LN2 + Math.log(size / least)) / Math.abs(step.expansion) / SETTLE_SCALE
  }
  // Scenes every first particle leaves the field in. Shrinking with no pull is not one: a body born at rest beside the
  // flight keeps its own speed 0 (Hubble's drag scales nothing) and comes to rest on the axis at F / |H| before the
  // middle, where the shrinking carries it back as fast as the flight carries it on; only a rounding the shrinking
  // grows sends it on. That scene is read by its field (OLDER)
  const EXPANDING = [
    { expansion: 0.03 }, { expansion: 1 }, { expansion: 0.3, baseSpeed: 0 }, { expansion: -0.3 }, { expansion: -3 },
    { expansion: -1, gravityFalloff: 4 }, { expansion: -1, gravityFalloff: 12 }, { expansion: -1, gravityStrength: -5 },
    { expansion: 0.3, companionSize: 0.5 }, { expansion: 0.3, gravityStrength: 0 }
  ].map(settings => ({ ...settings, fieldOrbit: 0 }))

  law('Where space grows or shrinks, the newborn\'s past is EXPANSE_SPANS spans of the e-folds of Expansion that take a body from a float\'s rounding of its place to the field\'s size, with a pull and with none, out to the slider\'s ends; below Inertia 1 with a pull the longer of that and the falls Inertia drags, into the trap the drag and the carry make at the turnaround radius', t => {
    for (const settings of [...EXPANDING, { expansion: 0.01 }, { expansion: -0.01 }, { expansion: 128 }, { expansion: -215 },
      { expansion: 0.3, blackHoleSize: 0 }, { expansion: -1, gravityInertia: 0.5, gravityStrength: 0 }]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const want = expansionSpanOf(scene.frame.step, scene.frame.spawnRadius)
      t.near(`the steps of their past with ${JSON.stringify(settings)}, ${want.toFixed(1)} by the e-folds`, scene.frame.fieldSettle, want, 1)
    }
    for (const settings of [{ expansion: -1, gravityInertia: 0.5 }, { expansion: -1, gravityInertia: 0.9 }, { expansion: -1, gravityInertia: 0 },
      { expansion: -0.3, gravityInertia: 0.5 }, { expansion: -3, gravityInertia: 0.5 }, { expansion: 0.3, gravityInertia: 0.5 },
      { expansion: -1, gravityInertia: 0.5, gravityStrength: -5 }, { expansion: -128, gravityInertia: 0.999 }]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const spans = expansionSpanOf(scene.frame.step, scene.frame.spawnRadius)
      const falls = dampedFallsOf(scene.frame.step, scene.frame.spawnRadius)
      const want = Math.max(spans, falls)
      t.near(`the steps of their past with ${JSON.stringify(settings)}, ${want.toFixed(1)}: the longer of ${spans.toFixed(1)} by the e-folds and ${falls.toFixed(1)} by the damped falls`, scene.frame.fieldSettle, want, 1)
    }
  })

  law('Where space grows or shrinks round a spin, with Orbital Force, or round a second hole off nature\'s knobs, the newborn\'s past is the falls: the step\'s model has measured neither of the first two for the flight\'s matter, and the third keeps its whole past', t => {
    const sceneAt = settings => {
      const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0 })
      scene.advance(0, input, false)
      return scene.frame
    }
    const pastAt = settings => sceneAt(settings).fieldSettle
    // In a growing space the hole's r_s is the one the comoving camera's shadow gives, its mass under 1 of the still
    // space's
    for (const settings of [{ expansion: -0.3, blackHoleSpin: 0.5 }, { expansion: 1, orbitalStrength: 100 }]) {
      const frame = sceneAt(settings)
      const want = fallsOf(frame.step, frame.spawnRadius)
      t.near(`the steps of their past with ${JSON.stringify(settings)}, ${want.toPrecision(4)} by the falls of the hole's mass ${frame.step.holeMass.toPrecision(4)}`, frame.fieldSettle, want, 1)
    }
    const pair = { companionSize: 1, companionDistance: 2.2, gravityFalloff: 6, gravityRelativity: 0.5 }
    for (const expansion of [-1, 0.3]) {
      t.is(`the steps of their past round a close pair at Pull Falloff 6, Relativity 0.5, Expansion ${expansion}, as with none`, pastAt({ ...pair, expansion }), pastAt(pair))
    }
  })

  law('Where space grows or shrinks, every first particle is made anew within the newborn\'s past but what is bound to a still hole within its turnaround radius (Kottler\'s energy under the barrier its well and angular momentum raise on its way out, which nothing carries off), on the step\'s model at its own pieces with Hubble\'s drag, 1 500 particles of each scene: growing and shrinking, with no flight, Pull Falloff 4 and 12, a push, a second hole, and growing with no pull', goneCases(EXPANDING), firstGone, (t, parts) => {
    for (const settings of EXPANDING) {
      const { last, left, bound, span } = goneAt(EXPANDING, parts, settings)
      t.is(`${JSON.stringify(settings)}: the first particles left after the span of ${span} steps but those bound within the turnaround radius, ${bound}`, left - bound, 0)
      t.below('the share of the span at which the last was made anew', last / span, 1)
    }
  })

  // The field the newborn's past leaves at `settings`, on the step's model, against the same field carried three times
  // as long again. `most`: the widest gap of their counts by distance from the hole and from the middle, by speed in
  // the field's light (a third of a decade a bin) and by the way it goes, in standard deviations of the two counts'
  // noise; `own`, `long`: the fields as bins (fieldBins); `seed` seeds the model's draws
  function againstOlder (settings, particles, { seed = 1 } = {}) {
    const { steps, own, long } = olderPart(settings, particles, 0, particles, { seed })
    return { steps, most: readingsApart(readingOf(own, FIELD), readingOf(long, FIELD)), own, long }
  }
  // againstOlder's fields of the bodies `from` to `to`: each is stepped by its own record, number, step and seed, so
  // the parts' bins one after another are the whole's
  function olderPart (settings, particles, from, to, { seed = 1 } = {}) {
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
    const steps = frame.fieldSettle
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { seed, past: true })
    const part = records.subarray(from * RECORD, to * RECORD)
    model.run(records, to, steps, SETTLE_SCALE, 0, { from })
    const own = fieldBins(step, part)
    model.run(records, to, 3 * steps, SETTLE_SCALE, steps, { from })
    return { steps, own, long: fieldBins(step, part) }
  }

  // 5 600 at FIELD_BAR read as small a share of a bin as 3 000 at 3.5 standard deviations, where a field that is its
  // own carried on (each body's two readings swapped at even odds, chance.mjs) passed 3.5 in none to 0.63% of the draws
  // a scene, breaking the law of five scenes once in 47. In OLDER_PARTS parts, run in any process and added
  const OLDER = [{ expansion: -1 }, { expansion: 0.3 }, { expansion: -1, gravityInertia: 0.5 }, { expansion: -1, companionSize: 0.5 }, { expansion: -0.3, gravityStrength: 0 }]
  const OLDER_BODIES = 5600
  const OLDER_PARTS = 8
  // Below Inertia 1 the past is the falls Inertia drags, 18 times Expansion's span at Expansion -1 and Inertia 0.5 (14
  // 686 steps, carried to 58 744), some 3 100 s of the processor: in parts of 70 bodies, some 38 s each, no case runs a
  // minute alone. At 824 steps the scene reads 7.94 standard deviations off: the trap at the turnaround radius is still
  // filling (particle_simulation.ts, settleSteps)
  const OLDER_DRAGGED_PARTS = 80
  const OLDER_SPLIT = OLDER.map(settings => settings.gravityInertia < 1 ? OLDER_DRAGGED_PARTS : OLDER_PARTS)
  law('Where space grows or shrinks, the field the newborn\'s past leaves reads as one four times as old, on the step\'s model with Hubble\'s drag: 5 600 particles by distance from the hole and from the middle, by speed and by the way it goes, every count within 4.75 standard deviations of the two counts\' noise, which a field that is its own carried on reads past by chance under once in 1 000, where the drag and the pull hold bodies at the places they balance, and shrinking with no pull, where bodies at rest beside the flight stay where the shrinking balances it',
    OLDER.flatMap((settings, at) => Array.from({ length: OLDER_SPLIT[at] }, (_, k) => [settings, k, OLDER_SPLIT[at]])),
    ([settings, k, split]) => olderPart(settings, OLDER_BODIES, k * OLDER_BODIES / split, (k + 1) * OLDER_BODIES / split),
    (t, parts) => OLDER.forEach((settings, at) => {
      const from = OLDER_SPLIT.slice(0, at).reduce((sum, split) => sum + split, 0)
      const mine = parts.slice(from, from + OLDER_SPLIT[at])
      const { steps } = mine[0]
      fieldBar(t, `${JSON.stringify(settings)}: ${steps} steps against ${4 * steps}, standard deviations at the widest`, joinBins(mine.map(part => part.own)), joinBins(mine.map(part => part.long)), { paired: true })
    }))

  // A body let go at rest `out` r_s from the hole `k` of the scene at `settings`, on the side of it away from the
  // field's middle (`side` 1) or toward it (-1), along the camera's line where the hole stands at the middle. Gives the
  // frames the step's model takes to make it anew, 600 at most; how far from the hole it stood a frame before and at
  // first, in its r_s; the speed space carries a place at the hole, in c; and the well's lift. `still` lets it go at
  // rest in a lone still hole's static frame instead of with space's carry, its place kept in a 32-bit float frame
  // after frame, as the card's record keeps it
  function fallToHorizon (settings, k, out, side, still = false) {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const hole = holesOf(step)[k]
    const rs = 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)
    const off = [hole.at[0], hole.at[1], hole.at[2] - step.holeDepth]
    const far = Math.hypot(...off)
    const way = far > 1e-6 * rs ? off.map(value => side * value / far) : [0, 0, side]
    const record = new Float64Array(RECORD)
    record.set([hole.at[0] + out * rs * way[0], hole.at[1] + out * rs * way[1], hole.at[2] + out * rs * way[2], 1, 0, 0, 0, still ? -2 : 1])
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {})
    let frames = 600
    let last = out
    let first = out
    for (let f = 0; f < 600 && frames === 600; f++) {
      if (still) for (let i = 0; i < 3; i++) record[i] = Math.fround(record[i])
      const before = Math.hypot(record[0] - hole.at[0], record[1] - hole.at[1], record[2] - hole.at[2]) / rs
      if (f === 0) first = before
      model.run(record, 1, 1, 1, f, { born: () => { frames = f + 1 } })
      last = before
    }
    return { frames, last, first, carry: Math.abs(step.expansion) * far / light, lift: step.holeLift }
  }

  law('No body stands above a horizon in a space that grows or shrinks: by a far camera\'s clock what space carries is slowed as light is along a hole\'s radius (shellPace), so on the step\'s model a body let go at rest near a hole, on the side space carries it from the hole, is taken at the horizon within 600 frames: round the default hole at Expansion 10, round a pair\'s main hole 7 r_s off the field\'s middle at Expansion 3, and round its second hole 28 r_s off it at Expansion -1, where space moves at a half and a third of light\'s speed; and at the most growth, GROWN_MOST, which only a shrinking space reaches (Expansion -15, and Expansion times Size -120 round holes of Size 1 and 102), round holes of Size 1, the default and 102, where the horizon stands 0.048 r_s inside the turnaround radius, a body let go at rest in the hole\'s static frame a twentieth and half of the way from the horizon to that radius, its place kept in a 32-bit float as the card\'s record keeps it, round the default hole a tenth of the room between the horizon and the sphere it takes at', t => {
    const pair = { companionSize: 0.5 }
    for (const [settings, k, side, outs] of [[{ expansion: 10 }, 0, 1, [1.02, 1.1, 1.2]], [{ ...pair, expansion: 3 }, 0, 1, [1.1, 1.2]], [{ ...pair, expansion: -1 }, 1, -1, [1.2, 2]]]) {
      for (const out of outs) {
        const fall = fallToHorizon(settings, k, out, side)
        const what = `${JSON.stringify(settings)}, let go ${out} r_s from the hole ${k === 0 ? 'main' : 'second'}, where space moves at ${fall.carry.toFixed(3)} c`
        t.below(`${what}: the frames it stands before it is made anew`, fall.frames, 600)
        t.below(`${what}: how far from the hole it stood a frame before that, r_s`, fall.last, 1.1)
      }
    }
    // Expansion times Size -120, past the most (-119.8), at each Size.
    // - A growing space never reaches it: the comoving camera sees Size's shadow round a lighter hole, whose growth
    //   stays under Nariai's (0.0300 at Expansion 10, 0.0812 at 15).
    // - In a shrinking space the camera past the growth's horizon sees the sky alone, Size is the static camera's
    //   shadow, and the growth is held to the most (layHolePulls).
    // - The body is let go at rest beside the hole: with space's carry it leaves, as with nature's flow (its Kottler
    //   energy, 1 - r_s / R, over the top of g_tt, 0.001).
    const { GROWN_MOST, PHOTON_SPHERE, grownHorizon, turnaroundLift } = m.units
    const horizon = grownHorizon(GROWN_MOST)
    const turn = PHOTON_SPHERE + turnaroundLift(GROWN_MOST)
    for (const settings of [{ expansion: -15 }, { blackHoleSize: 1, expansion: -120 }, { blackHoleSize: 102, expansion: -120 / 102 }]) {
      for (const share of [0.05, 0.5]) {
        const out = horizon + share * (turn - horizon)
        const fall = fallToHorizon(settings, 0, out, 1, true)
        const what = `${JSON.stringify(settings)}, let go at rest ${out.toFixed(4)} r_s from the hole, the horizon at ${horizon.toFixed(4)}`
        t.near(`${what}: the well's lift against the most growth's`, fall.lift, turnaroundLift(GROWN_MOST), 1e-12)
        t.below(`${what}: the frames it stands before it is made anew`, fall.frames, 600)
        // Taken in its first frame round a hole of Size 1, whose frame is 5.2 r_s / c
        t.below(`${what}: how far outside the horizon it stood a frame before that, a share of the way to the turnaround radius, no farther than its first place`, (fall.last - horizon) / (turn - horizon), (fall.first - horizon) / (turn - horizon) + 1e-12)
      }
    }
  })

  // Round a pair in a growing space its static frame holds what stands within the turnaround radius of the pair's whole
  // mass about its centre, or within a hole's own about it (step_space_carry.ts). Each hole takes a body at its own
  // grown sphere, Kottler's by H r_s / c of its own mass (noReturn of units.ts, scene.ts's secondTaken), where its
  // light, climbing out of that hole's grown well (holeWell, the step's lifts), is under half a level of the screen. A
  // body let go at rest within a hole's own sphere is not carried: it falls as the pair's metric moves it and is taken
  // there. Not run: the step's model does not carry the pair's frame (docs/physics_plan.md, "Left as it is")
  waiting('E38', 'In a growing space a pair\'s holes take a body at their grown spheres: round a still pair at Expansion 3 (Companion Size 0.5) the sphere the frame hands the step for each hole is the larger of its grown horizon and the sphere its grown well leaves its light under half a level at, by the growth of its own mass, past the sphere it takes at with no growth; and a body let go at rest 1.1 and 1.2 r_s from either hole, within that hole\'s own turnaround radius, is taken within 600 frames on the step\'s model, standing a frame before no more than a tenth of an r_s past that sphere, with its light there under half a level', t => {
    const { LEAST_CLIMB, PHOTON_SPHERE, grownHorizon, grownCapture, holeWell, noReturn } = m.units
    const settings = { companionSize: 0.5, expansion: 3 }
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const step = scene.frame.step
    t.above('Expansion 3: the pair\'s turnaround radius, its whole mass\'s r_s', step.pairTurn, 0)
    const holes = [
      { name: 'main', lift: step.pairMainLift, sphere: step.captureRadius * SHADOW_RADII / (step.holeRadius * step.holeMass) },
      { name: 'second', lift: step.pairSecondLift, sphere: step.companionCapture * SHADOW_RADII / step.companionRadius }
    ]
    holes.forEach((hole, k) => {
      t.above(`the ${hole.name} hole's own well`, hole.lift, 0)
      // R_t = PHOTON_SPHERE + lift, (H r_s / c)^2 R_t^3 = 1 / 2
      const turn = PHOTON_SPHERE + hole.lift
      const growth = Math.sqrt(0.5 / (turn * turn * turn))
      t.near(`the ${hole.name} hole's sphere against its grown one, r_s`, hole.sphere, Math.max(grownHorizon(growth), grownCapture(growth)), 1e-6)
      t.above(`the ${hole.name} hole's sphere past its sphere with no growth, r_s`, hole.sphere, noReturn(1, 0))
      t.below(`the ${hole.name} hole's light at its sphere, its grown well over LEAST_CLIMB`, holeWell(hole.sphere, hole.lift) / LEAST_CLIMB, 1 + 1e-6)
      for (const out of [1.1, 1.2]) {
        t.below(`let go ${out} r_s from the ${hole.name} hole: within its own turnaround radius, r_s`, out, turn)
        const fall = fallToHorizon(settings, k, out, 1)
        const what = `${JSON.stringify(settings)}, let go ${out} r_s from the ${hole.name} hole`
        t.below(`${what}: the frames it stands before it is made anew`, fall.frames, 600)
        t.below(`${what}: how far past the hole's sphere it stood a frame before that, r_s`, fall.last - hole.sphere, 0.1)
      }
    })
  })

  // Round a still hole in a growing space the metric is Kottler's, g_tt = 1 - r_s / r - (H r / c)^2, its clocks against
  // one at rest at the turnaround radius (holeWell of units.ts). growthIn: H r_s / c from a frame's numbers alone,
  // Expansion and the field's light a 60 Hz frame and the main hole's r_s
  const growthIn = step => Math.abs(step.expansion) * step.holeRadius * step.holeMass / SHADOW_RADII / fieldLight(step)
  const kottler = (r, h) => 1 - 1 / r - h * h * r * r

  law('In a growing space a still hole takes a body where its climb out of the well has left its light under half a level of the screen: round the default hole the sphere the step is handed, in the r_s of the mass it pulls with, stands where Kottler\'s g_tt over its top, at the turnaround radius, leaves LEAST_CLIMB: at Expansion 10, where the camera that moves with the growth sees Size\'s shadow round a lighter hole (F41, H r_s / c 0.0300), 1.0017 r_s out, at Expansion -10, where the camera that moves in with the shrinking has passed its horizon and sees the sky alone, 1.084 r_s out, and at the most growth, GROWN_MOST (Expansion -15, held to it), 1.4537 r_s out, by the step\'s own text, read in doubles and in a card\'s floats, a body lit white shows there at under half a level and at a tenth more climb at over half; and at no growth the sphere is the still hole\'s own', t => {
    const { SCREEN_GAMMA } = m.shift_light
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const { LEAST_CLIMB, GROWN_MOST, noReturn } = m.units
    const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const readers = [['', readGlsl(cutFunction(text, 'climbed').text)], [' in a card\'s floats', readGlsl(cutFunction(text, 'climbed').text, CARD)]]
    const levels = kept => 255 * kept ** (1 / SCREEN_GAMMA)
    // Only a shrinking space reaches GROWN_MOST round a lone still hole, past -14.4, where the camera sees the sky
    // alone: a growing one's comoving camera sees a lighter hole, growing at 0.0812 at Expansion 15
    for (const [expansion, growth, at] of [[10, 0.0300, 1.0017], [-10, 0.2568, 1.084], [-15, GROWN_MOST, 1.4537]]) {
      const { scene, input } = sceneOf(m, { expansion })
      scene.advance(0, input, false)
      const step = scene.frame.step
      // Held to the most, as the scene's (growthOf)
      const h = Math.min(growthIn(step), GROWN_MOST)
      // In r_s of the mass the step pulls with, the comoving camera's lighter hole
      const taken = step.captureRadius / (step.holeRadius * step.holeMass) * SHADOW_RADII
      const turn = Math.cbrt(0.5 / (h * h))
      t.near(`Expansion ${expansion}: H r_s / c from the frame's numbers`, h, growth, 0.0005)
      t.within(`Expansion ${expansion}: Kottler's g_tt where the step takes, over its top, over LEAST_CLIMB`, kottler(taken, h) / kottler(turn, h) / LEAST_CLIMB, 1, 1e-9)
      t.near(`Expansion ${expansion}: where the step takes, r_s`, taken, at, 0.001)
      t.near(`Expansion ${expansion}: the horizon the sphere is measured from (grownHorizon) against g_tt's root, r_s`, kottler(m.units.grownHorizon(h), h), 0, 1e-12)
      const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
      numbers[STEP_SLOTS.gravityRedshift] = step.gravityRedshift
      numbers[STEP_SLOTS.particleBeam] = step.particleBeam
      // The well's slope there, for the radius where the well leaves 1.1 LEAST_CLIMB
      const slope = (kottler(taken * 1.000001, h) - kottler(taken, h)) / (taken * 1e-6) / kottler(turn, h)
      for (const [how, still] of readers) {
        const kept = (dist, lift) => still({ dist, shadow: SHADOW_RADII, lift }, 'float shifted = 0.0; float kept = climbed(dist, shadow, lift, shifted);', ['kept'], { u_step: numbers })[0]
        t.below(`Expansion ${expansion}: levels a body lit white shows at where the step takes${how}`, levels(kept(taken, step.holeLift)), 0.5)
        t.above(`Expansion ${expansion}: levels at a tenth more climb${how}`, levels(kept(taken + 0.1 * LEAST_CLIMB / slope, step.holeLift)), 0.5)
        // Halfway from r_s to the grown horizon, inside which the light is gone. The still hole's sphere at no growth,
        // leastCapture(0), 1.0010 r_s, would not do: it stands inside the grown horizon only past H r_s / c 0.0316, and
        // at Expansion 10 the comoving camera's hole grows at 0.0300, its grown horizon at 1.0009 r_s
        const inside = (1 + m.units.grownHorizon(h)) / 2
        t.is(`Expansion ${expansion}: the light ${inside.toFixed(5)} r_s out, halfway from r_s to the grown horizon${how}`, kept(inside, step.holeLift), 0)
      }
    }
    const handed = frameOf(m, {}).step
    t.near('Expansion 0: the sphere the step is handed against the still hole\'s own, r_s', handed.captureRadius / (handed.holeRadius * handed.holeMass) * SHADOW_RADII, noReturn(1, 0), 1e-12)
    t.is('Expansion 0: the well\'s lift', handed.holeLift, 0)
  })

  // A body let go with no speed of its own `out` r_s from the default hole at the field's middle, on the camera's line,
  // at `settings`: the frames the step's model takes to make it anew at the horizon, and the far camera's time of
  // Kottler's geodesic from there to the sphere the step takes at, in frames.
  // - Space carries the body from the middle, the hole, as McVittie's flow at a steady H, so the geodesic starts as
  //   that flow's comoving observer, w = dR / dtau = H R.
  // - It runs by the camera's clock, T_0, Kottler's static time counted at the turnaround radius: E^2 = w^2 + g, g =
  //   g_tt, g_0 its top; dw / dtau = -1 / (2 R^2) + h^2 R, dT_0 / dtau = E sqrt(g_0) / g, by fourth-order Runge-Kutta
  //   in steps a thousandth of what g's change allows.
  // - `still` lets the body go at rest in the hole's static frame, its place a 32-bit float (fallToHorizon), and the
  //   geodesic from rest.
  function kottlerFall (settings, out, still = false) {
    const fall = fallToHorizon(settings, 0, out, 1, still)
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const step = scene.frame.step
    // Held to the most, as the scene's (growthOf)
    const h = Math.min(growthIn(step), m.units.GROWN_MOST)
    const top = kottler(Math.cbrt(0.5 / (h * h)), h)
    // In r_s of the mass the step pulls with, as the growth and the frame
    const taken = step.captureRadius / (step.holeRadius * step.holeMass) * SHADOW_RADII
    let r = out
    let w = still ? 0 : Math.sign(step.expansion) * h * out
    const energy = Math.sqrt(w * w + kottler(out, h))
    let far = 0
    const pull = rr => -0.5 / (rr * rr) + h * h * rr
    const pace = rr => energy * Math.sqrt(top) / kottler(rr, h)
    // r_s / c in frames of 1 / REFERENCE_FPS s
    const frame = step.holeRadius * step.holeMass / SHADOW_RADII / fieldLight(step)
    // Ended past the model's 600 frames, where only the law has a time, and at a sphere at or inside the horizon, which
    // the far clock never reaches: on one on the horizon to a double's rounding the pieces grow ever shorter, for hours
    const most = 601 / frame
    while (r > taken) {
      if (far > most || !(kottler(r, h) > 0)) return { model: fall.frames, geodesic: Infinity, h, taken, horizon: kottler(taken, h) }
      const dtau = 1e-3 * Math.min(0.05, kottler(r, h) / Math.max(Math.abs(w), 1e-3))
      const k1 = [w, pull(r), pace(r)]
      const k2 = [w + 0.5 * dtau * k1[1], pull(r + 0.5 * dtau * k1[0]), pace(r + 0.5 * dtau * k1[0])]
      const k3 = [w + 0.5 * dtau * k2[1], pull(r + 0.5 * dtau * k2[0]), pace(r + 0.5 * dtau * k2[0])]
      const k4 = [w + dtau * k3[1], pull(r + dtau * k3[0]), pace(r + dtau * k3[0])]
      const next = r + dtau * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) / 6
      const span = dtau * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) / 6
      if (next <= taken) { far += span * (r - taken) / (r - next); break }
      w += dtau * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) / 6
      if (next === r) return { model: fall.frames, geodesic: Infinity, h, taken, horizon: kottler(taken, h) }
      r = next
      far += span
    }
    return { model: fall.frames, geodesic: far * frame, h }
  }

  law('In a growing or shrinking space a fall into a still hole takes the far camera\'s time of Kottler\'s geodesic: on the step\'s model a body let go with no speed of its own 2 r_s from the default hole, where space carries it, is made anew in the frame the geodesic from there ends in at the sphere the step takes at, within a frame, at Expansion 1.2, 3, 5, -1.2 and -5: inside the turnaround radius it keeps its speed in the hole\'s static frame, handed over from the carry, and the growth pushes it out by H^2 r; and at the most growth, GROWN_MOST, which only a shrinking space reaches since F41 (Expansion -15, held to it), a body let go at rest in the hole\'s static frame halfway from the horizon to the turnaround radius, 0.024 r_s out of it, its place a 32-bit float', [{ expansion: 1.2 }, { expansion: 3 }, { expansion: 5 }, { expansion: -1.2 }, { expansion: -5 }, { expansion: -15, still: true }], (t, { still = false, ...settings }) => {
    const { GROWN_MOST, PHOTON_SPHERE, grownHorizon, turnaroundLift } = m.units
    const { model, geodesic, h, taken, horizon } = kottlerFall(settings, still ? (grownHorizon(GROWN_MOST) + PHOTON_SPHERE + turnaroundLift(GROWN_MOST)) / 2 : 2, still)
    t.near(`${JSON.stringify(settings)}${still ? ', let go at rest' : ''} (H r_s / c ${h.toFixed(4)}): the frame the step's model makes it anew in, against the geodesic's far time in frames, ${geodesic.toFixed(2)}${geodesic === Infinity ? ` (the geodesic never reaches the sphere, ${taken} r_s, where g_tt is ${horizon})` : ''}`, model, Math.ceil(geodesic), 1)
  })

  // A body of the flight on the circle `r` r_s from the default hole at `settings`, in the hole's static frame, going
  // round at `across` c by its own clock: the most it strays from the circle over 400 frames on the step's model, a
  // share of r, and the turns it took
  function circleOnModel (settings, r, across) {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const rs = step.holeRadius * step.holeMass / SHADOW_RADII * unit
    const record = new Float64Array(RECORD)
    record.set([r * rs, 0, step.holeDepth, 1, 0, across * light, 0, step.holeLift > 0 ? -2 : 1])
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {})
    let strays = 0
    let turned = 0
    let angle = 0
    for (let f = 0; f < 400; f++) {
      let born = false
      model.run(record, 1, 1, 1, f, { born: () => { born = true } })
      if (born) return { strays: Infinity, turns: turned / (2 * Math.PI), h: growthIn(step) }
      strays = Math.max(strays, Math.abs(Math.hypot(record[0], record[1], record[2] - step.holeDepth) / (r * rs) - 1))
      const next = Math.atan2(record[1], record[0])
      turned += next - angle - 2 * Math.PI * Math.round((next - angle) / (2 * Math.PI))
      angle = next
    }
    return { strays, turns: turned / (2 * Math.PI), h: growthIn(step) }
  }

  law('In a growing or shrinking space matter keeps Kottler\'s circles round a still hole: on the step\'s model a body of the flight on the circle 6 r_s from the default hole at Expansion 0.3, 0.6 and -0.3, at its speed by its own clock sqrt((1/2 - (H r_s / c)^2 r^3) / (r - 3/2)), stays within 0.3% of it over 400 frames, some two turns, as the circle of no growth does within 0.1%, where a body at that circle\'s speed strays by over 5%, and so does one past the turnaround radius (a stable circle stands there only up to H r_s / c 0.0205, which the comoving camera\'s hole reaches at Expansion 2.03 and, heavier in a shrinking space, at -0.49 (F41): stars.mjs)', t => {
    const still = circleOnModel({}, 6, Math.sqrt(0.5 / 4.5))
    t.below('Expansion 0: the most the circle strays, a share of 6 r_s', still.strays, 0.001)
    // A shrinking space's comoving camera sees Size's shadow round a heavier hole: at Expansion -0.6 H r_s / c is
    // 0.0288, past 0.0205, where the circle 6 r_s out is no longer stable (the second derivative of Kottler's potential
    // below 0 there). Expansion -0.3 grows at 0.0100, as 0.6 does at 0.0106
    for (const expansion of [0.3, 0.6, -0.3]) {
      const { h } = circleOnModel({ expansion }, 6, 0)
      const kept = circleOnModel({ expansion }, 6, Math.sqrt((0.5 - h * h * 216) / 4.5))
      t.below(`Expansion ${expansion} (H r_s / c ${h.toFixed(4)}): the most Kottler's circle strays, a share of 6 r_s, in ${kept.turns.toFixed(2)} turns`, kept.strays, 0.003)
      t.above(`Expansion ${expansion}: the most a body at the speed of the circle of no growth strays, a share of 6 r_s`, circleOnModel({ expansion }, 6, Math.sqrt(0.5 / 4.5)).strays, 0.05)
    }
    // Past the turnaround radius, 16.5 r_s at Expansion 0.6 round the comoving camera's lighter hole, no circle stands: the push outruns the pull
    const past = 1.2 * (m.units.PHOTON_SPHERE + m.units.turnaroundLift(circleOnModel({ expansion: 0.6 }, 6, 0).h))
    t.above(`Expansion 0.6: the most a body at the speed of the circle of no growth ${past.toFixed(1)} r_s out, past the turnaround radius, strays, a share of it`, circleOnModel({ expansion: 0.6 }, past, Math.sqrt(0.5 / (past - 1.5))).strays, 0.05)
  })

  law('A kept speed handed into a still hole\'s static frame and back is the speed it was, to rounding: inside the turnaround radius and past it, along the radius and across it, with space carrying it out and in, at Far Clock 0, 0.5 and 1 (handOver of base_speed.ts, the step\'s twin)', t => {
    const { handOver } = m.base_speed
    const lift = 3.2
    const there = [0, 0, 0]
    const back = [0, 0, 0]
    for (const from of [[2.4, 0.3, -0.5], [0.1, -4.6, 0.4]]) {
      for (const u of [[0.2, -0.1, 0.05], [-0.4, 0.3, 0.6], [0, 0, 0]]) {
        for (const [sign, farClock] of [[1, 0], [-1, 0], [1, 0.5], [-1, 0.5], [1, 1], [-1, 1]]) {
          const carry = from.map(value => sign * 0.05 * value)
          handOver(u, from, carry, lift, farClock, true, there)
          handOver(there, from, carry, lift, farClock, false, back)
          t.below(`from ${from}, speed ${u}, carry ${sign > 0 ? 'out' : 'in'}, Far Clock ${farClock}: how far the speed back is from the speed, light's`, Math.hypot(back[0] - u[0], back[1] - u[1], back[2] - u[2]), 1e-12)
        }
      }
    }
  })

  // A body of the flight at `share` of the turnaround radius of the default hole at `settings`, on the camera's line,
  // at rest in space's carry or (`still`) in the hole's static frame, on the step's model over a millionth of a 60 Hz
  // frame, which hands its speed over across the radius and moves it no further. Gives its speed along the radius by
  // its own clock against one at rest in the frame it is handed into, gamma v, in c; where it stands, in r_s; and the
  // growth
  function handedAcross (settings, share, still) {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const hole = holesOf(step)[0]
    const rs = 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)
    const h = Math.min(growthIn(step), m.units.GROWN_MOST)
    const out = share * (m.units.PHOTON_SPHERE + m.units.turnaroundLift(h))
    const record = new Float64Array(RECORD)
    record.set([hole.at[0], hole.at[1], hole.at[2] + out * rs, 1, 0, 0, 0, still ? -2 : 1])
    stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {}).run(record, 1, 1, 1e-6, 0)
    const r = Math.hypot(record[0] - hole.at[0], record[1] - hole.at[1], record[2] - hole.at[2]) / rs
    // Handed into the hole's frame, lengths at rest are Kottler's, 1 / sqrt(g_tt) as long (g_tt its top's past the
    // turnaround radius, where the scene's well is held); into the carry, flat space's
    const across = still ? 1 : Math.sqrt(kottler(Math.min(r, Math.cbrt(0.5 / (h * h))), h))
    return { speed: record[6] / light / across, r, h }
  }

  law('Space\'s carry hands a body into a still hole\'s static frame and out of it at McVittie\'s flow: on the step\'s model a body of the flight at rest in the carry 0.999 of the default hole\'s turnaround radius from it, at Expansion 5, 10, 15 and 128 and at 128 round a hole of Size 102 (past GROWN_MOST space grows at the H the well is held at, E59), at Far Clock 0 and 1, is handed into the hole\'s frame with the speed of McVittie\'s comoving observer against one at rest there, gamma v = H R / sqrt(g_tt), within 0.01%, and at Far Clock 1, relativity whole, one at rest in the hole\'s frame 1.001 of that radius out is handed into the carry at that speed the other way: 0.554, 1.036 and 17.9 at the growths 0.128, 0.2568 and the most, under light\'s', [{ expansion: 5 }, { expansion: 10 }, { expansion: 15 }, { expansion: 128 }, { expansion: 128, blackHoleSize: 102 }], (t, settings) => {
    for (const gravityFarClock of [0, 1]) {
      for (const [share, still] of gravityFarClock === 1 ? [[0.999, false], [1.001, true]] : [[0.999, false]]) {
        const { speed, r, h } = handedAcross({ ...settings, gravityFarClock }, share, still)
        const flow = h * r / Math.sqrt(kottler(Math.min(r, Math.cbrt(0.5 / (h * h))), h))
        t.within(`${JSON.stringify({ ...settings, gravityFarClock })} (H r_s / c ${h.toFixed(4)}), at rest in ${still ? 'the hole\'s frame' : 'the carry'} ${r.toFixed(4)} r_s from the hole: gamma v along the radius ${still ? 'against the carry' : 'against one at rest in the hole\'s frame'}, over McVittie's flow's, ${flow.toPrecision(4)}`, speed / (still ? -flow : flow), 1, 0.0001)
      }
    }
  })

  // How fast space carries a body from the hole by the scene's clock, in c, at `share` of the turnaround radius of the
  // default hole at `settings`, on the camera's line, and where it stands, in r_s: on the step's model over a millionth
  // of a 60 Hz frame, at Inertia 0, which keeps no speed, with no flight
  function carriedWithin (settings, share) {
    const { scene, input } = sceneOf(m, { ...settings, baseSpeed: 0, gravityInertia: 0, fieldOrbit: 0, numParticles: 100 })
    // The newborn's past is none of this law's: running it takes up to 1.7 x 10^7 empty draws of the stand-in a place,
    // 2 to 19 s
    Object.defineProperty(scene.frame, 'fieldSettle', { get: () => 0, set: () => {} })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const hole = holesOf(step)[0]
    const rs = 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)
    const h = Math.min(growthIn(step), m.units.GROWN_MOST)
    const out = share * (m.units.PHOTON_SPHERE + m.units.turnaroundLift(h))
    const record = new Float64Array(RECORD)
    record.set([hole.at[0], hole.at[1], hole.at[2] + out * rs, 1, 0, 0, 0, 1])
    const scale = 1e-6
    // The hole's pull left out, the well kept: at Inertia 0 the pull moves a body at the speed of a 60 Hz frame's push,
    // however short the frame, and here the carry alone is read
    stepModel(m, { ...step, gravityStrength: 0 }, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {}).run(record, 1, 1, scale, 0)
    return { pace: (record[2] - hole.at[2] - out * rs) / scale / light, r: out }
  }

  law('Within a still hole\'s turnaround radius space carries a place at McVittie\'s flow by the far clock: on the step\'s model a body of the flight that keeps no speed (Inertia 0), at a tenth, a half and 0.999 of the default hole\'s turnaround radius past its horizon, at Expansion 5, 10, 15 and 128 and at 128 round a hole of Size 102 (past GROWN_MOST space grows at the H the well is held at, E59), moves from the hole at the speed of McVittie\'s comoving observer, at Far Clock 0 by its own clock, H R, and at Far Clock 1 by Kottler\'s time counted at that radius, H R g_tt / sqrt((1 - r_s / R) g_0), g_0 the top of g_tt, under light\'s there, g_tt / sqrt(g_0), within 0.01%', [{ expansion: 5 }, { expansion: 10 }, { expansion: 15 }, { expansion: 128 }, { expansion: 128, blackHoleSize: 102 }], (t, settings) => {
    const { GROWN_MOST, PHOTON_SPHERE, grownHorizon, turnaroundLift } = m.units
    const h = Math.min(growthIn(frameOf(m, settings).step), GROWN_MOST)
    for (const gravityFarClock of [0, 1]) {
      for (const share of [0.1, 0.5, 0.999]) {
        const horizon = grownHorizon(h)
        const turn = PHOTON_SPHERE + turnaroundLift(h)
        const { pace, r } = carriedWithin({ ...settings, gravityFarClock }, (horizon + share * (turn - horizon)) / turn)
        const top = kottler(turn, h)
        const flow = gravityFarClock === 0 ? h * r : h * r * kottler(r, h) / Math.sqrt((1 - 1 / r) * top)
        t.within(`${JSON.stringify({ ...settings, gravityFarClock })} (H r_s / c ${h.toFixed(4)}), ${r.toFixed(4)} r_s from the hole: the carry by the scene's clock over McVittie's flow's, ${flow.toPrecision(4)} c, light's there ${(kottler(r, h) / Math.sqrt(top)).toPrecision(4)}`, pace / flow, 1, 0.0001)
      }
    }
  })

  // McVittie's flow at a steady H by the far clock past a still hole's turnaround radius R_t, `r` r_s from the hole of
  // growth `h`, in c, from the metric, not from the step's closed form.
  // - The far clock there is the free fall that leaves R_t at rest, of energy E = sqrt(g_0): tau = E T - integral of
  //   sqrt(E^2 - g_tt) / g_tt dR, T Kottler's static time.
  // - McVittie's own coordinates are T = t + integral of H R / (g_tt s) dR, s = sqrt(1 - r_s / R), along which the
  //   comoving observer keeps t and moves out at dR / dt = H R s, its clock ticking s of t.
  // - So its clock ticks dtau / dtau_c = E / s + H R (d tau / dR at a steady t) of the far clock, d tau / dR = (E H R /
  //   s - sqrt(E^2 - g_tt)) / g_tt, written with no difference of near numbers at the growth's own horizon, where g_tt
  //   is 0: (1 - E^2 / s^2) / (E H R / s + sqrt(E^2 - g_tt)). The flow is H R over that tick.
  const pastFlow = (r, h) => {
    const top = kottler(Math.cbrt(0.5 / (h * h)), h)
    const e = Math.sqrt(top)
    const s = Math.sqrt(1 - 1 / r)
    const tick = e / s + h * r * (1 - top / (s * s)) / (e * h * r / s + Math.sqrt(Math.max(top - kottler(r, h), 0)))
    return h * r / tick
  }

  law('Through and past a still hole\'s turnaround radius R_t space carries a place at McVittie\'s flow by the far clock: on the step\'s model a body of the flight that keeps no speed (Inertia 0) round the default hole at Expansion 1.2, 10, 15 and 128 and at 128 round a hole of Size 102 (past GROWN_MOST space grows at the H the well is held at, E59), at Far Clock 0 and 1, is carried from the hole as fast 1e-5 of R_t within it as 1e-5 of R_t past it, within 0.1% (flat space\'s carry past it jumped 3.6%, 30% and 94% at Far Clock 1), and 1.001, 1.5 and 3 R_t out moves at McVittie\'s flow, at Far Clock 0 H R, and at Far Clock 1 by the clock of the free fall that leaves R_t at rest, Kottler\'s time there and de Sitter\'s cosmic time far out, within 1%', [{ expansion: 1.2 }, { expansion: 10 }, { expansion: 15 }, { expansion: 128 }, { expansion: 128, blackHoleSize: 102 }], (t, settings) => {
    const { GROWN_MOST } = m.units
    const h = Math.min(growthIn(frameOf(m, settings).step), GROWN_MOST)
    for (const gravityFarClock of [0, 1]) {
      const name = `${JSON.stringify({ ...settings, gravityFarClock })} (H r_s / c ${h.toFixed(4)})`
      const within = carriedWithin({ ...settings, gravityFarClock }, 1 - 1e-5)
      const past = carriedWithin({ ...settings, gravityFarClock }, 1 + 1e-5)
      t.within(`${name}: the carry 1e-5 of R_t past it over 1e-5 within it, ${within.pace.toPrecision(5)} c`, past.pace / within.pace, 1, 0.001)
      for (const share of [1.001, 1.5, 3]) {
        const { pace, r } = carriedWithin({ ...settings, gravityFarClock }, share)
        const flow = gravityFarClock === 0 ? h * r : pastFlow(r, h)
        t.within(`${name}, ${r.toFixed(4)} r_s from the hole (${share} R_t${kottler(r, h) < 0 ? ', past the growth\'s own horizon' : ''}): the carry by the scene's clock over McVittie's flow's, ${flow.toPrecision(4)} c`, pace / flow, 1, 0.01)
      }
    }
  })

  // The clock of a body of the flight round the default hole at `settings`, `share` of the turnaround radius R_t from
  // it on the camera's line, at rest in the carry or moving at gamma v `out` beside it (positive: outward), on the
  // step's model over a frame too short for the pull to move it: its own time over the far time, within R_t in the
  // hole's static frame it is handed into, past it in McVittie's comoving frame
  function clockAt (settings, share, out) {
    const { scene, input } = sceneOf(m, { ...settings, baseSpeed: 0, gravityFarClock: 1, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const light = fieldLight(step) * step.holeDepth / step.focal
    const hole = holesOf(step)[0]
    const rs = hole.shadow / m.units.SHADOW_RADII
    const h = Math.min(growthIn(step), m.units.GROWN_MOST)
    const r = share * (m.units.PHOTON_SPHERE + m.units.turnaroundLift(h))
    const record = new Float64Array(RECORD)
    record.set([hole.at[0], hole.at[1], hole.at[2] + r * rs, 1, 0, 0, out * light, 1])
    let clock = NaN
    stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {}).run(record, 1, 1, 1e-6, 0, { lived: (i, own) => { clock = own } })
    return { clock, r, h }
  }

  // That clock from Kottler's metric, `r` r_s from a hole of growth `h` in a growing space, the body moving out at
  // gamma v `out` against McVittie's comoving observer: its four-velocity gamma u_c + u_r e_r, u_c = (s / g_tt, H R)
  // and e_r = (H R / g_tt, s) in Kottler's static T and R, against the far clock's observer past R_t, the free fall
  // that leaves R_t at rest, (E / g_tt, sqrt(E^2 - g_tt)), E = sqrt(g_0): d tau / d t_far = g_tt / (E (gamma s + u_r H
  // R) - sqrt(E^2 - g_tt) (gamma H R + s u_r))
  const comovingClockOf = (r, h, out) => {
    const top = kottler(Math.cbrt(0.5 / (h * h)), h)
    const g = kottler(r, h)
    const s = Math.sqrt(1 - 1 / r)
    const gamma = Math.hypot(1, out)
    return g / (Math.sqrt(top) * (gamma * s + out * h * r) - Math.sqrt(top - g) * (gamma * h * r + s * out))
  }

  const clockThrough = (t, settings) => {
    for (const out of [0, 0.5, -0.5]) {
      const within = clockAt(settings, 1 - 1e-5, out)
      const past = clockAt(settings, 1 + 1e-5, out)
      const name = `${JSON.stringify(settings)} (H r_s / c ${within.h.toFixed(4)}), gamma v ${out} out`
      t.within(`${name}: its clock 1e-5 of R_t past it over 1e-5 within it, ${within.clock.toPrecision(5)} of the far one`, past.clock / within.clock, 1, 0.001)
      for (const share of [1.5, 3]) {
        const { clock, r, h } = clockAt(settings, share, out)
        const want = comovingClockOf(r, h, out)
        t.within(`${name}, ${r.toFixed(4)} r_s from the hole (${share} R_t${kottler(r, h) < 0 ? ', past the growth\'s own horizon' : ''}): its clock over the comoving frame's, ${want.toPrecision(4)}`, clock / want, 1, 0.01)
      }
    }
  }

  law('A body of the flight keeps its clock through a still hole\'s turnaround radius R_t and past it runs by McVittie\'s comoving frame: on the step\'s model at Far Clock 1 round the default hole at Expansion 1.2, 10, 15 and 128 and at 128 round a hole of Size 102 (past GROWN_MOST space grows at the H the well is held at, E59), one at rest in the carry and one moving out and in at gamma v 0.5 beside it, 1e-5 of R_t within R_t (handed into the hole\'s static frame) and past it, keeps its clock within 0.1%, and 1.5 and 3 R_t out its clock against the far one, the free fall that leaves R_t at rest, is Kottler\'s for a body moving so against the comoving observer, within 1% (flat space\'s past R_t jumped 3.6%, 30% and 94% at rest; past GROWN_MOST the real H handed over against the held well stepped it 0.185% at Expansion 15 and 8.5 times at 128)', [{ expansion: 1.2 }, { expansion: 10 }, { expansion: 15 }, { expansion: 128 }, { expansion: 128, blackHoleSize: 102 }], clockThrough)

  // A body of the flight at Base Speed 0 `share` of the Hubble radius c / |H| from the field's middle at `settings`,
  // beyond it on the camera's line, moving from the middle at `out` (gamma v, in c), on the step's model in 60 Hz
  // frames at Far Clock 1: the frame a horizon or the field's edge makes it anew in (0 if none within `frames`), and
  // the least and the last distance it stood at before, over the Hubble radius
  function rideOut (settings, share, out, frames) {
    const { scene, input } = sceneOf(m, { ...settings, baseSpeed: 0, gravityFarClock: 1, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const light = fieldLight(step) * step.holeDepth / step.focal
    const hubble = light / -step.expansion
    const record = new Float64Array(RECORD)
    record.set([0, 0, step.holeDepth + share * hubble, 1, 0, 0, out * light, 1])
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, {})
    let made = 0
    let least = share
    let last = share
    for (let k = 0; k < frames && made === 0; k++) {
      model.run(record, 1, 1, 1, k, { born: () => { made = k + 1 } })
      if (made > 0) break
      last = (record[2] - step.holeDepth) / hubble
      least = Math.min(least, last)
    }
    return { made, least, last }
  }

  // Where Kottler's g_tt is 0 round the default hole at `settings` (a shrinking space's horizon), over the Hubble
  // radius c / |H|: past the turnaround radius g_tt only falls, so halving finds it
  const horizonShare = settings => {
    const h = growthIn(frameOf(m, settings).step)
    let near = Math.cbrt(0.5 / (h * h))
    let far = 1 / h
    for (let i = 0; i < 200; i++) {
      const r = 0.5 * (near + far)
      if (kottler(r, h) > 0) near = r
      else far = r
    }
    return near * h
  }

  law('While space shrinks its horizon takes what rides out on it and lets in what space carries in: on the step\'s model at Far Clock 1, Expansion -3 and -1, a body of the flight half the Hubble radius c / |H| from the default hole moving out at gamma v 3 is made anew within 10 seconds, and only once it stood past 0.99 of where Kottler\'s g_tt is 0, the horizon nature has it ride without end (0.959 and 0.986 of the Hubble radius, E61); one 1.01 of the Hubble radius out at rest in the carry is carried in past it and is the field\'s a quarter of a second on, and one moving out at gamma v 0.5 is the field\'s then too and rides out to the horizon after', [{ expansion: -3 }, { expansion: -1 }], (t, settings) => {
    const name = JSON.stringify(settings)
    const horizon = horizonShare(settings)
    const rider = rideOut(settings, 0.5, 3, 600)
    t.above(`${name}: half the Hubble radius out, moving out at gamma v 3: the frame it is made anew in`, rider.made, 0)
    t.above(`${name}: where it stood the frame before, over where g_tt is 0 (${horizon.toFixed(4)} of the Hubble radius)`, rider.last / horizon, 0.99)
    const still = rideOut(settings, 1.01, 0, 15)
    t.is(`${name}: 1.01 of the Hubble radius out at rest in the carry: made anew within a quarter of a second`, still.made > 0, false)
    t.below(`${name}: where it stands a quarter of a second on, over the Hubble radius`, still.last, 1)
    t.is(`${name}: 1.01 of the Hubble radius out moving out at gamma v 0.5: made anew within a quarter of a second`, rideOut(settings, 1.01, 0.5, 15).made > 0, false)
    const dipped = rideOut(settings, 1.01, 0.5, 600)
    t.above(`${name}: the frame it is made anew in, riding out after`, dipped.made, 0)
    t.above(`${name}: where it stood the frame before, over where g_tt is 0`, dipped.last / horizon, 0.99)
  })

  // The default hole's Kottler geodesic, its energy that of a body 1.01 of the Hubble radius out moving out at gamma v
  // 0.5 against McVittie's comoving observer: in McVittie's coordinates at a steady H that observer's own lengths along
  // the radius are 1 / s of R, s = sqrt(1 - r_s / R), and the static frame's Killing vector reads -s against it and -H
  // R along that radius, so E = gamma s + gamma v H R, H below 0; it turns where g_tt = E^2
  law('While space shrinks a body that moves out against the carry comes in as deep as Kottler\'s geodesic does: on the step\'s model at Far Clock 1, Expansion -3 and -1, one 1.01 of the Hubble radius c / |H| from the default hole moving out at gamma v 0.5 against the carry comes nearest where g_tt is the square of its energy in the static frame, E = gamma s - 1.01 gamma v (|H| r_s / c) R / r_s, s = sqrt(1 - r_s / R), within 0.5% at 60 Hz (6.5% and 1.9% off while its clock, lengths and pull past the turnaround radius were flat space\'s, before E61, and 1.91% and 0.65% while a frame\'s carry and drag were taken whole before its pieces, before E63; de Sitter\'s, the hole left out, sqrt(1 - E^2) at s = 1)', [{ expansion: -3 }, { expansion: -1 }], (t, settings) => {
    const h = growthIn(frameOf(m, settings).step)
    const R = 1.01 / h
    const energy = Math.hypot(1, 0.5) * Math.sqrt(1 - 1 / R) - 0.5 * h * R
    let near = 1.2
    let far = R
    for (let i = 0; i < 200; i++) {
      const r = 0.5 * (near + far)
      if (kottler(r, h) > energy * energy) near = r
      else far = r
    }
    const deepest = near * h
    const dipped = rideOut(settings, 1.01, 0.5, 600)
    t.within(`${JSON.stringify(settings)} (H r_s / c ${h.toFixed(4)}): the nearest it comes, over the Hubble radius, against Kottler's ${deepest.toFixed(4)} (de Sitter's ${Math.sqrt(1 - (Math.hypot(1, 0.5) - 1.01 * 0.5) ** 2).toFixed(4)})`, dipped.least / deepest, 1, 0.005)
  })

  // The newborn's past as the scene works it out, steps
  const pastAt = settings => {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0 })
    scene.advance(0, input, false)
    return scene.frame.fieldSettle
  }

  // Whether the newborn at `settings` go up placed on the main thread (frame.fieldPlaced), and their past's steps. A
  // hundred: the stand-in's frame carries out their placing
  const placingAt = settings => {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    scene.advance(0, input, false)
    return { placed: scene.frame.fieldPlaced > 0, past: scene.frame.fieldSettle }
  }

  law('Under Orbital Force the newborn\'s past is ORBIT_SWEEPS times the crossings where the flight carries every birth away (Inertia 1, Pull Falloff 2, one hole), and with no flight the stream\'s own state, placed on the main thread with no past on the card, round one hole whose spin, if any, lies along the swirl\'s axis and the line of flight, with the field within Gravity Reach, whether circles of the swirl\'s plane hold matter or not; with no flight beyond Gravity Reach ORBIT_FALLS falls where the step\'s model measured them; elsewhere the past without Orbital Force', t => {
    const { ORBIT_SWEEPS, ORBIT_FALLS } = m.particle_simulation
    for (const settings of [{ orbitalStrength: 40, baseSpeed: 1 }, { orbitalStrength: -200, baseSpeed: 0.3 }, { orbitalStrength: 1000, baseSpeed: 3, gravityRelativity: 0 }]) {
      const want = ORBIT_SWEEPS * Math.ceil(pastOf(settings))
      t.near(`the steps of their past with ${JSON.stringify(settings)}, ${want} by the crossings`, pastAt(settings), want, ORBIT_SWEEPS)
    }
    for (const settings of [{ orbitalStrength: 40, baseSpeed: 0 }, { orbitalStrength: -5, baseSpeed: 0 }, { orbitalStrength: 1000, baseSpeed: 0, blackHoleSize: 20 },
      { orbitalStrength: 10, baseSpeed: 0 }, { orbitalStrength: 40, baseSpeed: 0, gravityRelativity: 0 }, { orbitalStrength: 40, baseSpeed: 0, gravityFalloff: 4 },
      { orbitalStrength: 40, baseSpeed: 0, gravityFalloff: 0 }, { orbitalStrength: 40, baseSpeed: 0, gravityFalloff: 12 }, { orbitalStrength: 40, baseSpeed: 0, gravityInertia: 0.5 },
      { orbitalStrength: 40, baseSpeed: 0, gravityInertia: 0 }, { orbitalStrength: 5, baseSpeed: 0, orbitalSwirlSpeed: 0.5 }, { orbitalStrength: 40, baseSpeed: 0, blackHoleX: 0.3 },
      { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.9, spinTilt: 0 }, { orbitalStrength: 200, baseSpeed: 0, blackHoleSpin: 0.998, spinTilt: 180 },
      { orbitalStrength: -40, baseSpeed: 0, orbitalSwirlSpeed: 1.3 }, { orbitalStrength: 40, baseSpeed: 0, orbitalSwirlSpeed: 2 }, { orbitalStrength: 1000, baseSpeed: 0, gravityInertia: 0.5, orbitalSwirlSpeed: 1.5, gravityRelativity: 0 }]) {
      const { placed, past } = placingAt(settings)
      t.is(`with ${JSON.stringify(settings)}, placed in the stream's state`, placed, true)
      t.is(`with ${JSON.stringify(settings)}, the steps of their past on the card`, past, 0)
    }
    // A second hole; a spin whose axis is not the swirl's (Spin Tilt 80 and 60)
    for (const settings of [{ orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, gravityRelativity: 0 }, { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.5 }, { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.9, spinTilt: 60 }]) {
      t.is(`with ${JSON.stringify(settings)}, not placed`, placingAt(settings).placed, false)
    }
    const beyond = { orbitalStrength: 40, baseSpeed: 0, gravityReach: 20 }
    const want = ORBIT_FALLS * Math.ceil(span(beyond).steps)
    t.is(`with ${JSON.stringify(beyond)}, the field past Gravity Reach, not placed`, placingAt(beyond).placed, false)
    t.near(`the steps of their past with ${JSON.stringify(beyond)}, ${want} by the falls`, pastAt(beyond), want, ORBIT_FALLS)
    for (const settings of [{ orbitalStrength: 40, gravityInertia: 0.5 }, { orbitalStrength: 40, baseSpeed: 1, gravityFalloff: 4 }, { orbitalStrength: 40, baseSpeed: 1, companionSize: 0.5, gravityRelativity: 0 }]) {
      t.is(`the steps of their past with ${JSON.stringify(settings)}, as with no Orbital Force`, pastAt(settings), pastAt({ ...settings, orbitalStrength: 0 }))
    }
  })

  // 2 800 at FIELD_BAR read as small a share of a bin as 1 500 at 3.5 standard deviations, where a field that is its
  // own carried on (each body's two readings swapped at even odds) passed 3.5 in 0.33 to 0.49% of the draws a scene,
  // breaking the law of four scenes once in 62; at Inertia 0.5 it is 1 850, where 1 000 passed it in 0.38%. In
  // ORBIT_PARTS parts, run in any process and added: a past of ORBIT_SWEEPS 8 takes a scene 160 s of the processor
  // whole
  const ORBIT_OLDER = [{ orbitalStrength: 40, baseSpeed: 1 }, { orbitalStrength: 200, baseSpeed: 1 }, { orbitalStrength: -1000, baseSpeed: 0.3 }, { orbitalStrength: 5, baseSpeed: 3 }]
  const ORBIT_BODIES = 2800
  const ORBIT_PARTS = 8
  law('Under Orbital Force, where the flight carries every birth away, the field the newborn\'s past leaves reads as one four times as old, on the step\'s model under the stream\'s drag: 2 800 particles by distance from the hole and from the middle, by speed and by the way it goes, every count within 4.75 standard deviations, which a field that is its own carried on reads past by chance under once in 1 000',
    ORBIT_OLDER.flatMap(settings => Array.from({ length: ORBIT_PARTS }, (_, k) => [settings, k])),
    ([settings, k]) => olderPart(settings, ORBIT_BODIES, k * ORBIT_BODIES / ORBIT_PARTS, (k + 1) * ORBIT_BODIES / ORBIT_PARTS),
    (t, parts) => ORBIT_OLDER.forEach((settings, at) => {
      const mine = parts.slice(at * ORBIT_PARTS, (at + 1) * ORBIT_PARTS)
      const { steps } = mine[0]
      fieldBar(t, `${JSON.stringify(settings)}: ${steps} steps against ${4 * steps}, standard deviations at the widest`, joinBins(mine.map(part => part.own)), joinBins(mine.map(part => part.long)), { paired: true })
    }))

  law('Under Orbital Force below Inertia 1, where the flight carries every birth away, the past without Orbital Force leaves a field that reads as one four times as old, on the step\'s model under the stream\'s drag: 1 850 particles at Orbital Force 40 and Inertia 0.5, every count within 4.75 standard deviations, which a field that is its own carried on reads past by chance under once in 1 000', t => {
    const settings = { orbitalStrength: 40, gravityInertia: 0.5 }
    const { steps, own, long } = againstOlder(settings, 1850)
    fieldBar(t, `${JSON.stringify(settings)}: ${steps} steps against ${4 * steps}, standard deviations at the widest`, own, long, { paired: true })
  })

  // The scene at `settings` with the nodes of the stream's own state laid (newborn_swirl.ts)
  function swirlScene (settings, particles = 100) {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: particles })
    scene.advance(0, input, false)
    const { frame } = scene
    m.newborn_swirl.prepareSwirl(frame.step, frame.spawnRadius, frame.speedVariance)
    const model = fine => stepModel(m, frame.step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { fine })
    return { frame, step: frame.step, model }
  }
  // The steps a body spends in each sixth of a decade of its distance from the hole in r_s, from its birth at rest at
  // the far end at (x, y) to the step it is taken or leaves in, over the steps both run, and the frame it ends in, to a
  // tenth: by the law, and on the step's model at four times its pieces, where they have come to the law's (at its own
  // pieces a band may fall one step apart from the law's where a cycle is a few dozen steps, as at Pull Falloff 0)
  function cycleBands ({ frame, step, model }, x, y) {
    const unit = step.holeDepth / step.focal
    const rs = step.holeRadius * unit * step.holeMass / SHADOW_RADII
    const band = (px, py, pz) => Math.min(23, Math.max(0, Math.floor(Math.log10(Math.hypot(px - step.holeWorldX, py - step.holeWorldY, pz - step.holeWorldZ) / rs) * 6)))
    const record = new Float64Array(RECORD)
    record.set([x, y, step.farZ, 1, 0, 0, 0, 1])
    const stepped = model(4)
    const before = new Float64Array(RECORD)
    const modelPath = []
    let ended = false
    while (!ended) {
      before.set(record)
      stepped.run(record, 1, 1, SETTLE_SCALE, modelPath.length, { born: () => { ended = true } })
      modelPath.push(ended ? -1 : band(record[0], record[1], record[2]))
    }
    // The model's end to a tenth of a frame: its last step again, a tenth at a time. Counted in steps, six frames each,
    // two ends a tenth apart may read a step off (1 740.0 and 1 740.1 with the hole aside), nothing against the law's
    // 0.2% of a cycle
    let tenths = 0
    for (ended = false; !ended && tenths < 10 * SETTLE_SCALE + 10; tenths++) {
      stepped.run(before, 1, 1, 0.1, modelPath.length - 1 + tenths, { born: () => { ended = true } })
    }
    const modelEnd = (modelPath.length - 1) * SETTLE_SCALE + 0.1 * tenths
    const lawPath = []
    const out = new Float64Array(8)
    while (!m.newborn_swirl.swirlCarry(x, y, (lawPath.length + 1) * SETTLE_SCALE, out)) lawPath.push(band(out[0], out[1], out[2]))
    let lawEnd = lawPath.length * SETTLE_SCALE
    while (!m.newborn_swirl.swirlCarry(x, y, lawEnd, out)) lawEnd += 0.1
    const shared = Math.min(modelPath.length - 1, lawPath.length)
    const modelBands = new Array(24).fill(0)
    const lawBands = new Array(24).fill(0)
    for (let s = 0; s < shared; s++) {
      modelBands[modelPath[s]]++
      lawBands[lawPath[s]]++
    }
    void frame
    return { modelCycle: modelPath.length, modelEnd, lawEnd, modelBands, lawBands }
  }

  law('Under Orbital Force with no flight a body the stream\'s state carries keeps the step\'s law: a birth at the far end, a fifth and four fifths of the birth disc from the hole\'s axis, ends within 0.2% of its cycle of the frame the step\'s model at four times its pieces ends it in, read to a tenth of a frame, and spends as many steps in each sixth of a decade of its distance from the hole within 0.2% of its cycle; at Orbital Force 10, 40 and 200, Relativity 0, Pull Falloff 0 and 4, Inertia 0 and 0.5, Swirl Speed 0.5, Far Clock 0 and the hole aside', t => {
    for (const settings of [{ orbitalStrength: 10 }, { orbitalStrength: 40 }, { orbitalStrength: 200 }, { orbitalStrength: 40, gravityRelativity: 0 }, { orbitalStrength: 40, gravityFalloff: 0 },
      { orbitalStrength: 40, gravityFalloff: 4 }, { orbitalStrength: 40, gravityInertia: 0 }, { orbitalStrength: 40, gravityInertia: 0.5 }, { orbitalStrength: 5, orbitalSwirlSpeed: 0.5 },
      { orbitalStrength: -40, farClock: 0 }, { orbitalStrength: 40, blackHoleX: 0.3 }, { orbitalStrength: -40, orbitalSwirlSpeed: 1.3 }, { orbitalStrength: 40, orbitalSwirlSpeed: 2 }, { orbitalStrength: 40, blackHoleSpin: 0.9, spinTilt: 0 },
      { orbitalStrength: 200, blackHoleSpin: 0.998, spinTilt: 180 }, { orbitalStrength: -40, blackHoleSpin: 0.7, spinTilt: 0, farClock: 0, frameDrag: 3 }]) {
      const scene = swirlScene({ ...settings, baseSpeed: 0 })
      for (const share of [0.2, 0.8]) {
        const { modelCycle, modelEnd, lawEnd, modelBands, lawBands } = cycleBands(scene, scene.frame.spawnRadius * share, 0)
        const what = `${JSON.stringify(settings)}, born ${share} of the disc out`
        t.near(`${what}: the frame it ends in, against the model's`, lawEnd, modelEnd, 0.002 * modelEnd)
        t.below(`${what}: the most steps a band of distance is off, in its cycle`, Math.max(...modelBands.map((count, k) => Math.abs(count - lawBands[k]))) / modelCycle, 0.002)
      }
    }
  })





  // A field of the flight's matter, a body a row of bins (chance.mjs): distance from the hole and from the middle,
  // speed, and the way it goes (NONE where its speed along the radius is under WAY_LEAST of the whole); readingOf
  // counts them for againstOlder
  const FIELD = { names: ['hole', 'middle', 'speed', 'way'], sizes: [24, 12, 12, 2] }
  function fieldBins (step, records) {
    const unit = step.holeDepth / step.focal
    const rs = step.holeRadius * unit * step.holeMass / SHADOW_RADII
    const light = fieldLight(step) * unit
    const bins = new Uint8Array(records.length / RECORD * 4)
    for (let o = 0, b = 0; o < records.length; o += RECORD, b += 4) {
      const x = records[o] - step.holeWorldX
      const y = records[o + 1] - step.holeWorldY
      const z = records[o + 2] - step.holeWorldZ
      const d = Math.hypot(x, y, z)
      bins[b] = Math.min(23, Math.max(0, Math.floor(Math.log10(Math.max(d, 1e-9) / rs) * 6)))
      bins[b + 1] = Math.min(11, Math.floor(Math.hypot(records[o], records[o + 1], records[o + 2] - step.holeDepth) / step.farZ * 12))
      const v = Math.hypot(records[o + 4], records[o + 5], records[o + 6])
      bins[b + 2] = Math.min(11, Math.max(0, Math.floor(Math.log10(Math.max(v, 1e-12) / light) * 3 + 9)))
      const radial = (x * records[o + 4] + y * records[o + 5] + z * records[o + 6]) / Math.max(d, 1e-9)
      bins[b + 3] = Math.abs(radial) > WAY_LEAST * v ? (radial > 0 ? 0 : 1) : NONE
    }
    return bins
  }
  const readingOf = (bins, { names, sizes }) => Object.fromEntries(countsOf(bins, sizes).map((counts, g) => [names[g], counts]))
  // The bar of the laws of a field, and its chance.
  // - A law of a field reads past its bar by chance (a field that is the one it is held against, read by chance.mjs on
  //   the law's own bodies) under once in 1 000. One over that takes FIELD_BAR and as many more bodies as read a share
  //   of a bin as it read it at its bar, (FIELD_BAR / bar)^2 times: the laws then pass by chance in none to 3 draws in
  //   10 000 a law (the fall's fastest, at 1 in 10 000 a scene), the stationary field's seven scenes at 2.0e-4.
  // - The passes' laws: the model's own stationary field stands for a field that is the stream's, 9 600 bodies a scene,
  //   each read before and after three times the falls, drawn again 100 000 times as a law draws its bodies, each
  //   body's two states swapped at even odds (unswapped, the pool's own noise reads as a drift: the carry's reading
  //   passes 3.5 at 4.4% where swapped it reads 0.8%).
  // - At six seeds a scene passed 3.5 in 1.0 to 1.9% of the draws (against itself carried on 0.33 to 1.1%, against the
  //   model's own field 0.06 to 0.92%), a sixth to half of it in bins of under 40 bodies: the law round a second hole,
  //   four scenes, broke by chance once in 16, the pair on its metric once in 21.
  // - At twelve seeds 4.75 is passed in 2 to 11 draws in 100 000 a scene, under once in 3 000 for a law of four scenes,
  //   and no bin of under 4 000 bodies passes it at over 2.4e-6 (the binomial's own tail), 9.4e-4 over the 400 bins of
  //   four scenes. Twelve seeds read a share of a bin as six do at 3.5 (4.75 / sqrt(12) < 3.5 / sqrt(6)): no law reads
  //   less than at six seeds and 3.5.
  // - On the laws' own bodies, by chance.mjs, the same laws pass 4.75 in none to 6 draws in 100 000 a reading, under
  //   once in 3 700 a law.
  const FIELD_BAR = 4.75
  // A law's two fields of `kind`, given as bins, read within `bar` at their widest. Under SPACE_LAW_CHANCE=<draws>
  // the share of that many draws of one field that reach the bar stands before it, each body's two readings swapped
  // (`paired`: the same bodies read twice) or both fields' bodies dealt again (chance.mjs)
  const CHANCE_DRAWS = Number(process.env.SPACE_LAW_CHANCE) || 0
  function fieldBar (t, what, a, b, { paired, bar = FIELD_BAR, kind = FIELD }) {
    if (CHANCE_DRAWS > 0) {
      const [share] = chancePast(a, b, kind.sizes, [bar], { paired, draws: CHANCE_DRAWS })
      t.below(`${what}: the share of ${CHANCE_DRAWS} draws of one field, ${paired ? 'each body\'s two readings swapped' : 'their bodies dealt again'}, that reach ${bar} (read, not held)`, share, 1.1)
    }
    t.below(what, readingsApart(readingOf(a, kind), readingOf(b, kind)), bar)
  }
  const readingsApart = (a, b) => {
    let most = 0
    for (const key of Object.keys(a)) {
      a[key].forEach((count, k) => {
        const both = count + b[key][k]
        if (both > 0) most = Math.max(most, Math.abs(count - b[key][k]) / Math.sqrt(both))
      })
    }
    return most
  }
  // The field of `particles` newborn placed in the stream's state at `settings`, as records. Read against the
  // stationary field the model's own births make, not against itself carried on alone: a fluctuation of its
  // draws decays as it moves and reads as a drift (3.7 standard deviations at Inertia 0.5, 1.8 against the
  // model's own)
  function placedField (settings, particles) {
    const scene = swirlScene(settings, particles)
    const { frame, step } = scene
    const staging = new Float32Array(particles * FIELD_FLOATS)
    const bits = new Uint32Array(staging.buffer)
    for (let i = 0; i < particles; i++) m.newborn_swirl.placeSwirl(step, frame.field, i, frame.palette, frame.fieldSeed, staging, bits, i * FIELD_FLOATS)
    const records = new Float64Array(particles * RECORD)
    for (let i = 0; i < particles; i++) records.set(staging.subarray(i * FIELD_FLOATS, i * FIELD_FLOATS + RECORD), i * RECORD)
    return { ...scene, records }
  }

  // Each scene's STATIONARY_BODIES in STATIONARY_PARTS parts of their own, run in any process and added, each part's
  // ages drawn from a stream of its own. A scene whole takes 18 to 65 s, Orbital Force -200 the longest
  const STATIONARY = [{ orbitalStrength: 10 }, { orbitalStrength: 40 }, { orbitalStrength: -200 }, { orbitalStrength: 5, orbitalSwirlSpeed: 0.5 }, { orbitalStrength: 40, blackHoleX: 0.3 },
    { orbitalStrength: -40, orbitalSwirlSpeed: 1.3 }, { orbitalStrength: 40, blackHoleSpin: 0.9, spinTilt: 0 }]
  // 6 000 of each: of 1 500, a band of two dozen bodies read 3.8 standard deviations off by the model's own
  // draw (5 against 26, and 14 by another seed), where four times the bodies read 2.0 at the widest. 11 100 where
  // 6 000 read 3.5, which two fields that are the stream's read past by chance in 0.68 to 0.79% of the draws a
  // scene, both fields' bodies dealt again (chance.mjs), the law of seven scenes broken once in 19 (E65, 13.12.2026)
  const STATIONARY_BODIES = 11100
  const STATIONARY_PARTS = 6
  // The bodies `from` to `to` of the field placed in the stream's state at `settings`, and as many of the step's
  // model's own far-end births, each carried an age drawn evenly up to its cycle's end from the part's stream `k`
  function stationaryPart (settings, k) {
    const particles = STATIONARY_BODIES
    const from = k * particles / STATIONARY_PARTS
    const to = (k + 1) * particles / STATIONARY_PARTS
    const scene = swirlScene({ ...settings, baseSpeed: 0 }, particles)
    const { frame, step, model } = scene
    const staging = new Float32Array((to - from) * FIELD_FLOATS)
    const bits = new Uint32Array(staging.buffer)
    for (let i = from; i < to; i++) m.newborn_swirl.placeSwirl(step, frame.field, i, frame.palette, frame.fieldSeed, staging, bits, (i - from) * FIELD_FLOATS)
    const records = new Float64Array((to - from) * RECORD)
    for (let i = 0; i < to - from; i++) records.set(staging.subarray(i * FIELD_FLOATS, i * FIELD_FLOATS + RECORD), i * RECORD)
    const longest = m.newborn_swirl.swirlLongest()
    const own = new Float64Array((to - from) * RECORD)
    const stepped = model(1)
    const record = new Float64Array(RECORD)
    let word = (12345 + Math.imul(k, 0x9e3779b1)) >>> 0
    const draw = () => {
      word = (Math.imul(word, 1103515245) + 12345) >>> 0
      return word / 4294967296
    }
    for (let i = 0; i < to - from; i++) {
      for (;;) {
        const angle = draw() * 2 * Math.PI
        const r = frame.spawnRadius * Math.sqrt(draw())
        const age = Math.floor(draw() * longest)
        record.set([Math.cos(angle) * r, Math.sin(angle) * r, step.farZ, 1, 0, 0, 0, 1])
        let ended = false
        for (let s = 0; s < age && !ended; s++) stepped.run(record, 1, 1, SETTLE_SCALE, s, { born: () => { ended = true } })
        if (ended) continue
        own.set(record, i * RECORD)
        break
      }
    }
    return { placed: fieldBins(step, records), own: fieldBins(step, own) }
  }
  law('Under Orbital Force with no flight the newborn go up in the stream\'s stationary state: 11 100 placed read as 11 100 of the step\'s model\'s own far-end births, each carried an age drawn evenly up to its cycle\'s end, by distance from the hole and from the middle, by speed and by the way it goes, every count within 4.75 standard deviations, which two fields that are the stream\'s read past by chance under once in 1 000; at Orbital Force 10, 40 and -200, Swirl Speed 0.5 and the hole aside',
    STATIONARY.flatMap(settings => Array.from({ length: STATIONARY_PARTS }, (_, k) => [settings, k])),
    ([settings, k]) => stationaryPart(settings, k),
    (t, parts) => STATIONARY.forEach((settings, at) => {
      const mine = parts.slice(at * STATIONARY_PARTS, (at + 1) * STATIONARY_PARTS)
      fieldBar(t, `${JSON.stringify(settings)}: standard deviations at the widest`, joinBins(mine.map(part => part.placed)), joinBins(mine.map(part => part.own)), { paired: false })
    }))

  law('Under Orbital Force with no flight, where circles hold matter for good (Relativity 0, Swirl Speed 1, Inertia 1), the field placed in the stream\'s state reads as itself carried on 300 steps by the step\'s model at its own pieces: 1 850 at the defaults\' hole, where the first births\' own falls set some on circles, and 925 round a hole of Size 5, where the far end\'s births settle too; every count within 4.75 standard deviations, which a field that is its own carried on reads past by chance under once in 1 000', t => {
    // 1 850 and 925 at FIELD_BAR read as small a share of a bin as 1 000 and 500 at 3.5, which a field that is its own
    // carried on (each body's two readings swapped) passed by chance in 0.17% of the draws at the defaults' hole and
    // none round Size 5
    for (const [settings, particles] of [[{ orbitalStrength: 40 }, 1850], [{ orbitalStrength: 40, blackHoleSize: 5 }, 925]]) {
      const { step, records, model } = placedField({ ...settings, baseSpeed: 0, gravityRelativity: 0 }, particles)
      const before = fieldBins(step, records)
      model(1).run(records, particles, 300, SETTLE_SCALE, 0)
      fieldBar(t, `${JSON.stringify(settings)}: standard deviations at the widest`, before, fieldBins(step, records), { paired: true })
    }
  })

  // Rings that draw matter in (ringsOf in newborn_swirl.ts): below Inertia 1 the drag leaves a body on a circle a share
  // of the stream's speed that falls outward, so where the stream outruns the pull near the hole and not far out, the
  // balance turns from out to in at a ring
  law('Under Orbital Force with no flight, where a ring of the swirl\'s plane draws matter in (Inertia 0.5, Orbital Force 1 000, Swirl Speed 1.5 at Relativity 0, and 2.5 at Relativity 1 outside the ring that flings matter away), a far-end birth a fifth, half and four fifths of the disc out that the stream\'s law settles on the ring stands on the step\'s model, at half again the law\'s time, within 0.1% of the ring\'s radius and 0.1% of it off the swirl\'s plane, and one the law ends ends; and 300 placed stand on the ring within 1e-5 of its radius and read as themselves carried on 100 steps, every count within 3.5 standard deviations, which a field that is its own carried on reads past in none of 100 000 draws', t => {
    for (const settings of [{ orbitalStrength: 1000, gravityInertia: 0.5, orbitalSwirlSpeed: 1.5, gravityRelativity: 0, blackHoleSize: 5 }, { orbitalStrength: 1000, gravityInertia: 0.5, orbitalSwirlSpeed: 2.5, blackHoleSize: 5 }]) {
      const scene = swirlScene({ ...settings, baseSpeed: 0 })
      const { step, frame } = scene
      const unit = step.holeDepth / step.focal
      const rs = step.holeRadius * unit * step.holeMass / SHADOW_RADII
      const out = new Float64Array(8)
      let ring = 0
      for (const share of [0.2, 0.5, 0.8]) {
        const x = frame.spawnRadius * share
        const settles = m.newborn_swirl.swirlFate(x, 0, out)
        const lawTime = out[7]
        const lawRing = Math.hypot(out[0] - step.holeWorldX, out[1] - step.holeWorldY, out[2] - step.holeWorldZ)
        if (settles) ring = lawRing
        const record = new Float64Array(RECORD)
        record.set([x, 0, step.farZ, 1, 0, 0, 0, 1])
        const stepped = scene.model(1)
        const steps = Math.ceil(1.5 * lawTime / SETTLE_SCALE)
        let ended = false
        for (let k = 0; k < steps && !ended; k++) stepped.run(record, 1, 1, SETTLE_SCALE, k, { born: () => { ended = true } })
        const what = `${JSON.stringify(settings)}, born ${share} of the disc out`
        t.is(`${what}: ended on the model (the law: ${settles ? 'settles' : 'ends'})`, ended, !settles)
        if (!settles) continue
        const ox = record[0] - step.holeWorldX
        const oy = record[1] - step.holeWorldY
        const oz = record[2] - step.holeWorldZ
        t.near(`${what}: its distance from the hole on the model after ${steps} steps, over the ring's ${(lawRing / rs).toPrecision(5)} r_s`, Math.hypot(ox, oy, oz) / lawRing, 1, 0.001)
        t.below(`${what}: its height off the swirl's plane over the ring's radius`, Math.abs(oz) / lawRing, 0.001)
      }
      t.above(`${JSON.stringify(settings)}: the ring a far-end birth settles on, r_s`, ring / rs, 0)
      const particles = 300
      const { records, model } = placedField({ ...settings, baseSpeed: 0 }, particles)
      let most = 0
      for (let o = 0; o < records.length; o += RECORD) most = Math.max(most, Math.abs(Math.hypot(records[o] - step.holeWorldX, records[o + 1] - step.holeWorldY, records[o + 2] - step.holeWorldZ) / ring - 1))
      t.below(`${JSON.stringify(settings)}: the farthest placed newborn from the ring, as a share of its radius (a record's float holds its place to some 1e-7)`, most, 1e-5)
      const before = fieldBins(step, records)
      model(1).run(records, particles, 100, SETTLE_SCALE, 0)
      // Bar 3.5, not FIELD_BAR: every body keeps its bins
      fieldBar(t, `${JSON.stringify(settings)}: carried on 100 steps, standard deviations at the widest`, before, fieldBins(step, records), { paired: true, bar: 3.5 })
    }
  })

  // The step's pieces turn at the stream's turn (step_stream.ts), so a circle the stream holds is a point a piece
  // leaves as it found it, and under a strong draw what the drag holds goes in as relativity's term draws it
  law('Under Orbital Force the step holds the stream\'s law at its own pieces: at Relativity 0 a circle of the swirl\'s plane 1.5 r_s from a hole of Size 5 stays within 1% of its radius over 300 steps, and at Orbital Force -1 000 with no flight a birth at the far end four fifths of the disc out ends within 1% of the step the law ends it in', t => {
    const scene = swirlScene({ orbitalStrength: 40, baseSpeed: 0, gravityRelativity: 0, blackHoleSize: 5 })
    const { step } = scene
    const unit = step.holeDepth / step.focal
    const heavy = step.holeRadius * unit * step.holeMass
    const rs = heavy / SHADOW_RADII
    const r = 1.5 * rs
    const speed = Math.sqrt(edgePull(step) * unit / step.holeMass * Math.pow(heavy, step.gravityFalloff) * Math.pow(r, 1 - step.gravityFalloff))
    const record = new Float64Array(RECORD)
    record.set([step.holeWorldX + r, step.holeWorldY, step.holeWorldZ, 1, 0, -speed * Math.sign(-step.swirlZ), 0, 1])
    scene.model(1).run(record, 1, 300, SETTLE_SCALE, 0)
    t.near('the circle\'s radius after 300 steps, r_s', Math.hypot(record[0] - step.holeWorldX, record[1] - step.holeWorldY, record[2] - step.holeWorldZ) / rs, 1.5, 0.015)
    const strong = swirlScene({ orbitalStrength: -1000, baseSpeed: 0 })
    const x = strong.frame.spawnRadius * 0.8
    const out = new Float64Array(8)
    let lawCycle = 1
    while (!m.newborn_swirl.swirlCarry(x, 0, lawCycle * SETTLE_SCALE, out)) lawCycle++
    const far = new Float64Array(RECORD)
    far.set([x, 0, strong.step.farZ, 1, 0, 0, 0, 1])
    let modelCycle = 0
    let ended = false
    const stepped = strong.model(1)
    while (!ended && modelCycle < 3 * lawCycle) {
      stepped.run(far, 1, 1, SETTLE_SCALE, modelCycle, { born: () => { ended = true } })
      modelCycle++
    }
    t.near(`the step the model ends it in (${ended ? 'ended' : 'still going at three times the law\'s'}), against the law's ${lawCycle}`, modelCycle, lawCycle, 0.01 * lawCycle)
  })

  // A far-end birth's path at (x, 0), Orbital Force with no flight, the model's pieces `fine` times finer, with the
  // stream's turn or without (the leapfrog alone). With `truth` (the path 64 times finer), the farthest it strays from
  // it, a share of its distance from the hole
  function strays (scene, x, fine, turn, truth) {
    const { step } = scene
    const record = new Float64Array(RECORD)
    record.set([x, 0, step.farZ, 1, 0, 0, 0, 1])
    const stepped = stepModel(m, step, { spawnRadius: scene.frame.spawnRadius, speedVariance: scene.frame.speedVariance }, { fine, turn })
    const path = []
    let ended = false
    for (let cycle = 0; !ended && cycle < 8000; cycle++) {
      stepped.run(record, 1, 1, SETTLE_SCALE, cycle, { born: () => { ended = true } })
      if (!ended) path.push([record[0], record[1], record[2]])
    }
    if (!truth) return path
    let most = 0
    for (let k = 0; k < Math.min(path.length, truth.length); k++) {
      const d = Math.hypot(truth[k][0] - step.holeWorldX, truth[k][1] - step.holeWorldY, truth[k][2] - step.holeWorldZ)
      most = Math.max(most, Math.hypot(path[k][0] - truth[k][0], path[k][1] - truth[k][1], path[k][2] - truth[k][2]) / d)
    }
    return most
  }

  // The stream's turn takes a share of the body's own rate that falls as the 48th power of its speed's round share, so
  // a fall is stepped as the leapfrog steps it. At the first power the step strays up to 4.8 times as far as the
  // leapfrog through the plunge (the hole aside), 12 of 28 births farther
  law('Under Orbital Force with no flight the stream\'s turn costs a fall no precision: a far-end birth four fifths of the disc out strays from its path at 64 times the step\'s pieces no farther than the leapfrog without the turn, within 1%, at the step\'s own pieces and four times, through the plunge to the horizon; at Orbital Force 40 at the defaults\' hole, Pull Falloff 0, the hole aside and Swirl Speed 1.3; and at Orbital Force 200, where the stream holds it round the hole for turns, half as far or nearer', t => {
    for (const [settings, most] of [[{ orbitalStrength: 40 }, 1.01], [{ orbitalStrength: 40, gravityFalloff: 0 }, 1.01], [{ orbitalStrength: 40, blackHoleX: 0.3 }, 1.01],
      [{ orbitalStrength: 40, orbitalSwirlSpeed: 1.3 }, 1.01], [{ orbitalStrength: 200 }, 0.5]]) {
      const scene = swirlScene({ ...settings, baseSpeed: 0 })
      const x = scene.frame.spawnRadius * 0.8
      const truth = strays(scene, x, 64, true)
      for (const fine of [1, 4]) {
        const turned = strays(scene, x, fine, true, truth)
        const plain = strays(scene, x, fine, false, truth)
        t.below(`${JSON.stringify(settings)}, at ${fine} times the pieces: the farthest it strays turned, ${turned.toExponential(3)}, over the leapfrog's, ${plain.toExponential(3)}`, turned / plain, most)
      }
    }
  })

  // Round a second hole with no flight the card runs the past in passes, as round a spin whose axis is not the swirl's:
  // the past without Orbital Force, two falls, ends with the field still in step with its first births. Those at rest
  // across the column are taken within the first fall (280 of 300) and made anew at the far end, every birth falls
  // nearly as the last did, and the field breathes with that cycle until the spread the second hole gives the cycles
  // mixes it. At two falls the bodies passing the second hole, 15 to 21 r_s from the main one at a tenth to a fifth of
  // c, stand at 20 to 26 of 300 against 33 to 69 from four falls to 128, every seed alike (the first births fall by no
  // draw). Six seeds added read 7.82 standard deviations against four times the falls, where each alone reads 2.52 to
  // 3.80, so the law adds twelve seeds of the model's draws bin by bin, its bar FIELD_BAR times the noise of those sums
  // over the same bins
  const PAIRED = [{ orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, gravityRelativity: 0 }, { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.1, gravityRelativity: 0 },
    { orbitalStrength: 40, baseSpeed: 0, companionSize: 2, gravityRelativity: 0 }, { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, companionDistance: 4, gravityRelativity: 0 }]
  // Round a pair where a hole spins the card runs the past in passes too: the falls alone read 15.5 standard deviations
  // off a field four times as old at Spin 0.5 and 25.3 at Own Spin 0.5 (Size 0.5, Relativity 1, six seeds added). The
  // far end's births are carried by each spinning hole's own law or, where both pull by their metric, by its whirl
  // (newborn_swirl.ts, "Round a pair")
  const SPUN_PAIRED = [{ orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, companionOwnSpin: 0.5, gravityRelativity: 0 }]
  const SPUN_METRIC = [{ orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5 }, { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, blackHoleSpin: 0.5 },
    { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, companionOwnSpin: 0.5 }]
  // Seed each pass as the card does (stepOnce of field_feedback.ts). Drawn from the pass plus the seed, seed s + 1
  // draws seed s's passes one pass on: six seeds are not six, 1 800 bodies stand in 1 260 states, a count spreads 1.36
  // times the bar (Sum k^2 / Sum k 1.86).
  // A law of the passes' field over `scenes`, each seed of each scene a case of its own, run in any process of the run:
  // its cases (passedSeeds), what a seed works out (passedSeed), and the seeds added (fieldPassed)
  const PASSED_SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
  const passedSeeds = scenes => scenes.flatMap(settings => PASSED_SEEDS.map(seed => [settings, seed]))
  const passedSeed = ([settings, seed]) => {
    const { step, frame, records, stepped, marked, span, passes, falls, model } = passedField(settings, 300, seed)
    const own = fieldBins(step, records)
    const made = fieldBins(step, stationaryField(step, frame, model(1, seed), span, 300, (12345 + Math.imul(seed, 0x9e3779b1)) >>> 0))
    stepped.run(records, 300, 3 * falls, SETTLE_SCALE, span * passes)
    return { marked, span, passes, falls, own, made, long: fieldBins(step, records) }
  }
  const fieldPassed = scenes => (t, seeds) => scenes.forEach((settings, at) => {
    const what = JSON.stringify(settings)
    const mine = seeds.slice(at * PASSED_SEEDS.length, (at + 1) * PASSED_SEEDS.length)
    mine.forEach(({ marked, span, passes }, k) => t.is(`${what}, seed ${PASSED_SEEDS[k]}: the newborn left marked after ${passes} passes of ${span} steps`, marked, 0))
    const { span, passes, falls } = mine[0]
    const own = joinBins(mine.map(seed => seed.own))
    fieldBar(t, `${what}: ${passes} passes of ${span} steps, carried on ${3 * falls}, twelve seeds added, against themselves carried on, standard deviations at the widest`, own, joinBins(mine.map(seed => seed.long)), { paired: true })
    fieldBar(t, `${what}: twelve seeds added, against the model's own stationary field, standard deviations at the widest`, own, joinBins(mine.map(seed => seed.made)), { paired: false })
  })
  law('Under Orbital Force with no flight round a second hole, the field the newborn\'s past leaves, run in passes on the step\'s model as the card runs them, is the stream\'s: 300 newborn at each of twelve seeds of the model\'s draws, none left marked, their counts added bin by bin, read against themselves carried on three times the falls again (the past without Orbital Force, which E45 found in step with its first births) and against 300 of the model\'s own far-end births at each seed carried an age drawn evenly up to its cycle\'s end, by distance from the hole and from the middle, by speed and by the way it goes, every sum within 4.75 standard deviations, which a field that is the stream\'s reads past by chance under once in 1 000; at Orbital Force 40 and Relativity 0 round a second hole of Size 0.5, 0.1 and 2, and of Size 0.5 at Distance 4', passedSeeds(PAIRED), passedSeed, fieldPassed(PAIRED))
  // At six seeds the pair of Size 0.5 whose second hole spins 0.5 at Relativity 0, drawn as the card seeds them, reads
  // 3.64 off itself carried on (bodies at the far end in their first steps, 66 where carried on holds 115), a reading a
  // field that is the stream's gives once in 62. 24 seeds read 2.67 at most, where a field short by as much would read
  // some 7
  law('Under Orbital Force with no flight round a pair of Size 0.5 whose second hole spins 0.5 at Relativity 0, the field the newborn\'s past leaves, run in passes on the step\'s model as the card runs them, is the stream\'s: 300 newborn at each of twelve seeds, their counts added, against themselves carried on three times the falls again and against the model\'s own stationary field, every sum within 4.75 standard deviations, which a field that is the stream\'s reads past by chance under once in 1 000', passedSeeds(SPUN_PAIRED), passedSeed, fieldPassed(SPUN_PAIRED))
  law('Under Orbital Force with no flight round a pair at Relativity 1, on the pair\'s metric, the field the newborn\'s past leaves, run in passes on the step\'s model as the card runs them, is the stream\'s: 300 newborn at each of twelve seeds, their passes drawn as the card seeds them, their counts added, against themselves carried on three times the falls again and against the model\'s own stationary field, every sum within 4.75 standard deviations, which a field that is the stream\'s reads past by chance under once in 1 000; round a still pair of Size 0.5, and where one of its holes spins 0.5', passedSeeds(SPUN_METRIC), passedSeed, fieldPassed(SPUN_METRIC))

  // carrySpace and pairPiece (newborn_swirl.ts) against the step's model, as round a tilted spin. Where the streams
  // nearly hold circles (Orbital Force 1 000 at Relativity 0) the model's own cycles move up to 2% between its pieces
  // and sixteen times finer, and one birth in six 7%: there the carry is held within 10%
  law('Under Orbital Force with no flight round a second hole, a far-end birth carried in three dimensions keeps the step\'s law: born a fifth, half and four fifths of the birth disc out, a third of a turn apart, it ends in the step the step\'s model ends it in within 2% of its cycle at the step\'s own pieces, and within 0.5% at four times; round a second hole of Size 0.5, 0.1 and 2 and at Distance 4, at Relativity 0, 0.5 and 1 (the pair\'s metric), Inertia 0.5, Pull Falloff 4, Orbital Force -200 and the hole aside; round a pair of Size 0.5 where a hole spins, Spin 0.5 and Own Spin 0.5 at Relativity 1 (the metric\'s whirl), Own Spin 0.5 at Relativity 0, Spin 0.9 at Relativity 0.5 (each hole\'s own law) and Spin 0.5 at Inertia 0.5; and at Orbital Force 1 000 and Relativity 0, where the streams nearly hold circles, within 10% at its own pieces', [
    { companionSize: 0.5, gravityRelativity: 0 }, { companionSize: 0.1, gravityRelativity: 0 }, { companionSize: 2, gravityRelativity: 0 }, { companionSize: 0.5, companionDistance: 4, gravityRelativity: 0 },
    { companionSize: 0.5, gravityRelativity: 0.5 }, { companionSize: 0.5 }, { companionSize: 1, companionDistance: 2.2 }, { companionSize: 0.5, gravityInertia: 0.5, gravityRelativity: 0 },
    { companionSize: 0.5, gravityFalloff: 4, gravityRelativity: 0 }, { companionSize: 0.5, orbitalStrength: -200 }, { companionSize: 0.5, blackHoleX: 0.3 },
    { companionSize: 0.5, blackHoleSpin: 0.5 }, { companionSize: 0.5, companionOwnSpin: 0.5 }, { companionSize: 0.5, companionOwnSpin: 0.5, gravityRelativity: 0 },
    { companionSize: 0.5, blackHoleSpin: 0.9, gravityRelativity: 0.5 }, { companionSize: 0.5, blackHoleSpin: 0.5, gravityInertia: 0.5 },
    { companionSize: 0.5, orbitalStrength: 1000, gravityRelativity: 0 }
  ], (t, settings) => {
    const { step, frame, model, kind } = streamScene({ orbitalStrength: 40, baseSpeed: 0, ...settings })
    const nearly = settings.orbitalStrength === 1000
    t.is(`${JSON.stringify(settings)}: run in passes on the card (streamKind)`, kind, m.newborn_swirl.STREAM_REDRAWN)
    const stepped = model()
    const out = new Float64Array(8)
    const cycleBy = (x, y, fine) => m.newborn_swirl.streamCarry(x, y, Infinity, out, fine) ? Math.floor(out[7] / SETTLE_SCALE) + 1 : Infinity
    for (const [k, share] of [0.2, 0.5, 0.8].entries()) {
      const x = Math.cos(k * 2 * Math.PI / 3) * frame.spawnRadius * share
      const y = Math.sin(k * 2 * Math.PI / 3) * frame.spawnRadius * share
      const cycle = modelCycle(stepped, step, x, y)
      const what = `${JSON.stringify(settings)}, born ${share} of the disc out`
      // (a cycle of a step or two is held to a step)
      t.near(`${what}: the step it ends in, against the model's`, cycleBy(x, y, 1), cycle, Math.max((nearly ? 0.1 : 0.02) * cycle, 1))
      if (!nearly) t.near(`${what}: the step it ends in at a quarter of its pieces, against the model's`, cycleBy(x, y, 4), cycle, Math.max(0.005 * cycle, 1))
    }
  })

  // The past stands the pair still (settleStepNumbers) and the frame after it moves it. A sudden change of the field
  // leaves a body its place and momentum: it keeps p = h u, w = h^-1 p in the moving space (pairWhirled's `fresh`).
  // - Without that, a newborn the past leaves at a horizon's edge keeps u of the still pair's space, and ahead of a
  //   moving hole, where its -g_00 falls below 0, the shift leaves g u u = -c^2 no root with B . u above 0: a root held
  //   at L 1e-6 gives dt / dtau of 1.2e6 to 2.1e6 (the same in doubles and the card's floats) and throws it at some 1e4
  //   c by its own clock for a hundred steps (2.67e4 c three steps after the passes on the card, 24 000 bodies; 2.33e4
  //   c on this model; 0.94 to 1.04 c with the momentum kept).
  // - Where a hole spins, the still pair's space has a shift of its own: p = h u + B T, B = h b.
  // - No bar on u holds. By its own clock in the scene's coordinates a body at a moving horizon carries u = w - b T, b
  //   of the hole's speed and T growing without bound toward it: round a hole at 0.09 and 0.21 c (Size 0.5 at Distance
  //   4, Size 1 at 2.2) the same states read 1.35 and 2.7 c kept, 1.6e5 and 6.4e5 c by the root. Round a spin u carries
  //   the turn of space. States a jump sets 1.006 to 1.08 horizon radii deep read 1.6 to 2.0 c by their own clock.
  // - So the bar is on the speed against space's own observer, gamma v = sqrt(w h w) / c with w = h^-1 p, nature's at
  //   any depth. Kept through a change of the field by holes that set off at beta, a body moves as it would round the
  //   pair held still, read by an observer boosted by beta at most: gamma v stays under gamma_beta (gamma v + beta
  //   gamma) of the same states stepped with the pair still, beta the faster hole's.
  // - Both holes at 0.9 under Orbital Force 40 meet no horizon in 2 000 000 past steps (34 minutes), so that case falls
  //   from the far end (the falls).
  // The fastest gamma v of the `bodies` states of `start` over 10 frames round the pair held still where `step` places
  // it, its holes' `sizes` and `shadows`: told by the step's model where it counts a speed beside space's own (a hole
  // spins), else read each frame by the root of the still field, N dt / dtau
  function heldStill (step, shape, start, bodies, { sizes, shadows, light, unit }) {
    const held = start.slice()
    const spins = [[step.spinRight, -step.spinUp, -step.spinToward], [step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward]]
    const floors = [step.captureRadius, step.companionCapture].map((capture, k) => Math.max(capture * unit, m.units.PAIR_FLOOR * sizes[k] * m.units.horizonRadius(Math.hypot(...spins[k]))))
    const places = [[step.holeWorldX, step.holeWorldY, step.holeWorldZ], [step.companionWorldX, step.companionWorldY, step.companionWorldZ]]
    const placed = m.pair_metric.pairAt(...places, [0, 0, 0], [0, 0, 0], shadows, step.frameScale, step.frameScale)
    const row = m.pair_metric.pairRow({ ...placed, sizes, floors, spins }, light)
    const field = new Float64Array(m.pair_metric.PAIR_FIELD)
    let still = 0
    for (let f = 0; f < 10; f++) {
      stepModel(m, step, shape, { past: true }).run(held, bodies, 1, step.frameScale, f, { space: (i, speed) => { still = Math.max(still, speed) } })
      for (let o = 0; o < held.length; o += RECORD) {
        m.pair_metric.pairField(row, held.subarray(o, o + 3), field)
        const time = m.pair_metric.pairFieldTime(field, light, held.subarray(o + 4, o + 7), 0)
        if (Number.isFinite(time)) still = Math.max(still, Math.sqrt(Math.max(time * time * field[m.pair_metric.PAIR_FIELD_LAPSE] - 1, 0)))
      }
    }
    return still
  }
  const SET_OFF = [{ births: 400 }, { blackHoleSpin: 0.5, births: 200 }, { blackHoleSpin: 0.9, companionOwnSpin: 0.9, orbitalStrength: 0, births: 100 }]
  law('Round a pair, at Relativity 1, Pull Falloff 2 and Gravity 1, a newborn made where the pair stood still through its past keeps its momentum as the pair sets off: on the step\'s model, 400, 200 and 100 far-end births carried through the still pair at the past\'s step, each state within 1.1 horizon radii of either hole kept, of which the moving pair\'s clock may have no root for some (-g_00 below 0 and B . u above 0), move over the 10 frames from the one the pair sets off in no faster against space\'s own observer (gamma v) than the same states round the pair held still, boosted by the faster hole\'s speed; round a second hole of Size 0.5 at Distance 8 with no flight, spinning neither hole and the main hole at Spin 0.5 under Orbital Force 40 (E47\'s passes), and both at 0.9 falling from the far end (E53, E54, E58)', SET_OFF, (t, { births, ...spun }) => {
    const settings = { companionSize: 0.5, orbitalStrength: 40, baseSpeed: 0, ...spun }
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    // (the past is the law's: none is run, nor any birth laid by the frame)
    Object.defineProperty(scene.frame, 'fieldSettle', { get: () => 0, set: () => {} })
    Object.defineProperty(scene.frame, 'fieldRedrawn', { get: () => false, set: () => {} })
    scene.advance(0, input, false)
    for (let k = 0; k < 3; k++) scene.advance(1 / 60, input, false)
    // The pair where the past stood it, still (settleStepNumbers): where this frame placed it, which the next
    // frame's step starts from
    const before = { ...scene.frame.step }
    const shape = { spawnRadius: scene.frame.spawnRadius, speedVariance: scene.frame.speedVariance }
    const unit = before.holeDepth / before.focal
    const radius = before.holeRadius * unit
    const light = fieldLight(before) * unit
    const sizesOf = step => [radius * step.holeMass, step.companionRadius * unit].map(S => 2 * edgePull(step) * unit * radius * S / (light * light))
    const spinsOf = step => [[step.spinRight, -step.spinUp, -step.spinToward], [step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward]]
    // Each hole's horizon
    const near = sizesOf(before).map((size, k) => size * m.units.horizonRadius(Math.hypot(...spinsOf(before)[k])))
    const places = [[before.holeWorldX, before.holeWorldY, before.holeWorldZ], [before.companionWorldX, before.companionWorldY, before.companionWorldZ]]
    const past = stepModel(m, before, shape, { past: true })
    let word = 977
    const draw = () => {
      word = (Math.imul(word, 1103515245) + 12345) >>> 0
      return word / 4294967296
    }
    const kept = []
    for (let b = 0; b < births; b++) {
      const angle = 2 * Math.PI * draw()
      const r = shape.spawnRadius * Math.sqrt(draw())
      const record = new Float64Array(RECORD)
      record.set([Math.cos(angle) * r, Math.sin(angle) * r, before.farZ, 1, 0, 0, 0, 1])
      let ended = false
      for (let s = 0; s < 20000 && !ended; s++) {
        past.run(record, 1, 1, SETTLE_SCALE, s, { born: () => { ended = true } })
        if (!ended && places.some((at, k) => Math.hypot(record[0] - at[0], record[1] - at[1], record[2] - at[2]) < 1.1 * near[k])) kept.push(record.slice())
      }
    }
    const bodies = kept.length
    const made = new Float64Array(bodies * RECORD)
    kept.forEach((record, i) => made.set(record, i * RECORD))
    // The frame the pair sets off in, and the moving pair's field where each body stands as it opens
    scene.advance(1 / 60, input, false)
    const first = scene.frame.step
    const speeds = [[first.holeVelX, first.holeVelY, first.holeVelZ], [first.companionVelX, first.companionVelY, first.companionVelZ]]
    const shadows = [radius * first.holeMass, first.companionRadius * unit]
    const sizes = sizesOf(first)
    const spins = spinsOf(first)
    const floors = [first.captureRadius, first.companionCapture].map((capture, k) => Math.max(capture * unit, m.units.PAIR_FLOOR * sizes[k] * m.units.horizonRadius(Math.hypot(...spins[k]))))
    const placed = m.pair_metric.pairAt([first.holeWorldX, first.holeWorldY, first.holeWorldZ], [first.companionWorldX, first.companionWorldY, first.companionWorldZ],
      speeds[0], speeds[1], shadows, first.frameScale, first.frameScale)
    const row = m.pair_metric.pairRow({ ...placed, sizes, floors, spins }, light)
    const field = new Float64Array(m.pair_metric.PAIR_FIELD)
    // No root of g u u = -c^2 that runs forward: L = -g_00 at or below 0, and B . u above 0 or the discriminant below 0
    let rootless = 0
    for (let o = 0; o < made.length; o += RECORD) {
      m.pair_metric.pairField(row, made.subarray(o, o + 3), field)
      let along = 0
      let uhu = 0
      for (let i = 0; i < 3; i++) {
        along += field[4 + i] * made[o + 4 + i]
        uhu += made[o + 4 + i] * (field[7 + 3 * i] * made[o + 4] + field[8 + 3 * i] * made[o + 5] + field[9 + 3 * i] * made[o + 6])
      }
      if (field[0] <= 0 && (along > 0 || along * along + field[0] * light * light * (light * light + uhu) < 0)) rootless++
    }
    const beta = Math.max(...speeds.map(speed => Math.hypot(...speed))) / light
    t.above(`the states kept, ${rootless} of them with no root as the pair sets off (the main hole at ${(Math.hypot(...speeds[0]) / light).toFixed(3)} c, the second at ${(Math.hypot(...speeds[1]) / light).toFixed(3)} c)`, bodies, 0)
    // Ten frames from it, the scene moving the pair on, the newborn marked in the first; by the root, for the record;
    // and the same frames round the pair held where the past stood it
    const steps = []
    for (let f = 0; f < 10; f++) {
      if (f > 0) scene.advance(1 / 60, input, false)
      steps.push({ ...scene.frame.step })
    }
    const fastest = newbornFrom => {
      const records = made.slice()
      let most = 0
      let space = 0
      for (const [f, step] of steps.entries()) {
        stepModel(m, step, shape).run(records, bodies, 1, step.frameScale, f,
          { newbornFrom: f === 0 ? newbornFrom : Infinity, space: (i, speed) => { space = Math.max(space, speed) } })
        for (let o = 0; o < records.length; o += RECORD) {
          most = Math.max(most, Math.hypot(records[o + 4] - step.holeVelX, records[o + 5] - step.holeVelY, records[o + 6] - step.holeVelZ) / light)
        }
      }
      return { most, space }
    }
    const keeps = fastest(0)
    const rooted = fastest(Infinity)
    const still = heldStill(before, shape, made, bodies, { sizes: sizesOf(before), shadows: [radius * before.holeMass, before.companionRadius * unit], light, unit })
    const bar = (still + beta * Math.sqrt(1 + still * still)) / Math.sqrt(1 - beta * beta)
    t.below(`the fastest against space's own observer over 10 frames, gamma v, where ${rootless} of ${bodies} have no root (taken by the root, ${rooted.space.toPrecision(3)}; by its own clock ${keeps.most.toPrecision(3)} c kept, ${rooted.most.toPrecision(3)} c by the root), against the pair held still's ${still.toPrecision(4)} boosted by ${beta.toFixed(3)} c`, keeps.space, bar)
  })

  // On the card a restart puts the pair back at its Distance and Orbit Phase. Read as motion (the holes' speeds are the
  // mean of their move since the last step), that jump gives the field a second change of the pair's field, which it
  // keeps no momentum through: the main hole moves at -0.87 of its speed in the first frame after the past, and the
  // fastest reads 3.5e4 c with the newborn's momentum kept
  law('A restart is a cut for a pair: the frame after it moves the holes at no speed, and the frame after that at the speed they moved at before it, within 1%, round a second hole of Size 0.5', t => {
    const { scene, input } = sceneOf(m, { companionSize: 0.5, numParticles: 100 })
    for (let k = 0; k < 30; k++) scene.advance(1 / 60, input)
    const speeds = step => [Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ), Math.hypot(step.companionVelX, step.companionVelY, step.companionVelZ)]
    const before = speeds(scene.frame.step)
    scene.restart(input)
    scene.advance(1 / 60, input)
    const first = speeds(scene.frame.step)
    t.is('the main hole\'s speed in the frame after the restart', first[0], 0)
    t.is('the second hole\'s', first[1], 0)
    scene.advance(1 / 60, input)
    const next = speeds(scene.frame.step)
    t.within('the main hole\'s speed in the frame after that, against its speed before the restart', next[0], before[0], 0.01)
    t.within('the second hole\'s', next[1], before[1], 0.01)
  })

  // A hole moved at or past light in a step was put there, by a knob's jump or the merger; a knob that glides (a film's
  // key) moves it below light, and that is motion
  law('A hole moved at or past light is a cut, and a knob\'s glide is motion: round a second hole of Size 0.5 at Distance 8, the frame Orbit Phase jumps 0.1 rad, Distance 0.5 or Black Hole Size from 8 to 9, the frame the second hole goes and the frame it comes back from Size 0 move the holes at no speed, and the frame after at their own speed by Kepler\'s law, within 1%; as Orbit Phase glides 0.1 rad over a second the second hole moves at its speed without the glide and the glide\'s, within 2%, and as Distance glides 0.5 over a second, and as the second hole grows from Size 0 over a second from the frame after it appears, both holes move in every frame', t => {
    const speeds = step => {
      const light = step.light * step.holeDepth / step.focal
      return [Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ) / light, Math.hypot(step.companionVelX, step.companionVelY, step.companionVelZ) / light]
    }
    const run = (changes, frames = 60, from = { companionSize: 0.5 }) => {
      const { scene, input } = sceneOf(m, { ...from, numParticles: 100 })
      for (let k = 0; k < 30; k++) scene.advance(1 / 60, input)
      const read = []
      for (let k = 0; k < frames; k++) {
        Object.assign(input.settings, changes(input.settings, k))
        scene.advance(1 / 60, input)
        read.push(speeds(scene.frame.step))
      }
      read.step = scene.frame.step
      return read
    }
    const plain = run(() => ({}), 2)
    const distance = defaults.companionDistance
    const JUMPED = [
      ['Orbit Phase jumps 0.1 rad', s => ({ companionPhase: s.companionPhase + 0.1 * 180 / Math.PI }), 1],
      ['Distance jumps 0.5', s => ({ companionDistance: s.companionDistance + 0.5 }), Math.sqrt(distance / (distance + 0.5))],
      ['Black Hole Size jumps from 8 to 9', () => ({ blackHoleSize: 9 }), 1]
    ]
    for (const [what, jump, kepler] of JUMPED) {
      const read = run((s, k) => k === 0 ? jump(s) : {}, 2)
      t.is(`${what}: the main hole's speed in its frame`, read[0][0], 0)
      t.is(`${what}: the second hole's`, read[0][1], 0)
      t.within(`${what}: the second hole's speed in the frame after, against Kepler's`, read[1][1], plain[1][1] * kepler, 0.01)
    }
    const went = run((s, k) => k === 0 ? { companionSize: 0 } : k === 2 ? { companionSize: 0.5 } : {}, 4)
    t.is('the frame the second hole goes: the main hole\'s speed', went[0][0], 0)
    t.is('the frame it comes back from Size 0: the main hole\'s speed', went[2][0], 0)
    t.is('the second hole\'s', went[2][1], 0)
    t.within('the second hole\'s in the frame after, against its speed had it stayed', went[3][1], plain[1][1], 0.01)
    // A glide of Orbit Phase moves the second hole along its orbit at 0.1 rad a second times its distance from the
    // centre, Distance / 1.5 of the main hole's shadow radii
    const turned = run(s => ({ companionPhase: s.companionPhase + 0.1 / 60 * 180 / Math.PI }))
    const glide = 0.1 * distance / 1.5 * turned.step.holeRadius / (turned.step.light * 60)
    t.within('Orbit Phase glides 0.1 rad over a second: the second hole\'s speed less its speed with no glide, against the glide\'s', Math.abs(turned[30][1] - plain[1][1]), glide, 0.02)
    const opened = run(s => ({ companionDistance: s.companionDistance + 0.5 / 60 }))
    t.above('Distance glides 0.5 over a second: the slowest hole in any frame, in light\'s speed', Math.min(...opened.flat()), 0)
    const grown = run((s, k) => ({ companionSize: 0.5 * (k + 1) / 60 }), 60, {})
    t.is('the second hole grows from Size 0 over a second: the frame it appears in moves the holes at no speed', grown[0].join(' and '), '0 and 0')
    t.above('the slowest hole in the frames after it', Math.min(...grown.slice(1).flat()), 0)
  })

  // A hole moved at or past light is a cut: the frame holds the pair still where the knob put it, and the next makes
  // each body's momentum of that still field. Read as motion (the holes' speeds are the mean of their move since the
  // last step), a jump gives the field two changes, the false speed and the true one after it: on this model an Orbit
  // Phase jump of 0.1 rad round Size 0.5 at Distance 8 (past half its shadow's radius) threw the states within a few
  // horizon radii at gamma v 2.1e5 against space's own observer (1.4e4 c by their own clock), a Distance jump of 0.5 at
  // 1.7e7 (3.8e6 c), Black Hole Size from 8 to 9 at 4.3e5 (3.0e4 c); the same states with no jump read 2.78 (1.10 c).
  // The bar is gamma v against the same states round the pair held still where the jump put it, boosted by the faster
  // hole's speed (by their own clock u = w - b T has no bound toward a moving horizon). A second hole made from Size 0
  // goes the first frame and comes back where it stood as the knob jumps, its states made round the pair; read as
  // motion it reads gamma v 1.01, the holes' jump there past half a shadow's radius
  const JUMPS = [
    { what: 'Orbit Phase jumps 0.1 rad', jump: s => ({ companionPhase: s.companionPhase + 0.1 * 180 / Math.PI }) },
    { what: 'Distance jumps 0.5', jump: s => ({ companionDistance: s.companionDistance + 0.5 }) },
    { what: 'the second hole goes and comes back from Size 0', gone: { companionSize: 0 }, jump: () => ({ companionSize: 0.5 }) },
    { what: 'Black Hole Size jumps from 8 to 9', jump: () => ({ blackHoleSize: 9 }) },
    { what: 'Orbit Phase jumps 0.1 rad, the main hole at Spin 0.5', spun: { blackHoleSpin: 0.5 }, births: 200, jump: s => ({ companionPhase: s.companionPhase + 0.1 * 180 / Math.PI }) }
  ]
  waiting('E31', 'A knob\'s jump of the pair is a cut for the holes\' speeds: on the step\'s model, far-end births carried through the still pair at the past\'s step, each state within 3 horizon radii of either hole kept and carried three frames of the moving pair, move over the 10 frames from a jump no faster against space\'s own observer (gamma v) than the same states round the pair held still where the jump put it, boosted by the faster hole\'s speed; round a second hole of Size 0.5 at Distance 8 under Orbital Force 40 with no flight, as Orbit Phase jumps 0.1 rad, Distance 0.5, Black Hole Size from 8 to 9, and the second hole goes and comes back from Size 0, and as Orbit Phase jumps where the main hole spins 0.5 (E57)', JUMPS, (t, { what, gone = null, spun = {}, births = 400, jump }) => {
    const settings = { companionSize: 0.5, orbitalStrength: 40, baseSpeed: 0, ...spun }
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: 100 })
    // (the past is the law's: none is run, nor any birth laid by the frame)
    Object.defineProperty(scene.frame, 'fieldSettle', { get: () => 0, set: () => {} })
    Object.defineProperty(scene.frame, 'fieldRedrawn', { get: () => false, set: () => {} })
    scene.advance(0, input, false)
    for (let k = 0; k < 3; k++) scene.advance(1 / 60, input, false)
    const before = { ...scene.frame.step }
    const shape = { spawnRadius: scene.frame.spawnRadius, speedVariance: scene.frame.speedVariance }
    const unit = before.holeDepth / before.focal
    const light = fieldLight(before) * unit
    const spinsOf = step => [[step.spinRight, -step.spinUp, -step.spinToward], [step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward]]
    const sizesOf = step => {
      const radius = step.holeRadius * unit
      return [radius * step.holeMass, step.companionRadius * unit].map(S => 2 * edgePull(step) * unit * radius * S / (light * light))
    }
    const placesOf = step => [[step.holeWorldX, step.holeWorldY, step.holeWorldZ], [step.companionWorldX, step.companionWorldY, step.companionWorldZ]]
    const near = sizesOf(before).map((size, k) => size * m.units.horizonRadius(Math.hypot(...spinsOf(before)[k])))
    const past = stepModel(m, before, shape, { past: true })
    let word = 977
    const draw = () => {
      word = (Math.imul(word, 1103515245) + 12345) >>> 0
      return word / 4294967296
    }
    const kept = []
    for (let b = 0; b < births; b++) {
      const angle = 2 * Math.PI * draw()
      const r = shape.spawnRadius * Math.sqrt(draw())
      const record = new Float64Array(RECORD)
      record.set([Math.cos(angle) * r, Math.sin(angle) * r, before.farZ, 1, 0, 0, 0, 1])
      let ended = false
      for (let s = 0; s < 20000 && !ended; s++) {
        past.run(record, 1, 1, SETTLE_SCALE, s, { born: () => { ended = true } })
        if (!ended && placesOf(before).some((at, k) => Math.hypot(record[0] - at[0], record[1] - at[1], record[2] - at[2]) < 3 * near[k])) kept.push(record.slice())
      }
    }
    const bodies = kept.length
    const records = new Float64Array(bodies * RECORD)
    kept.forEach((record, i) => records.set(record, i * RECORD))
    const speedsOf = step => [Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ) / light, Math.hypot(step.companionVelX, step.companionVelY, step.companionVelZ) / light]
    // Three frames of the moving pair, the first where it sets off (a newborn's), the second hole gone through them
    // where it goes; the jump; nine frames on. A frame after one whose holes stood makes each body's momentum of the
    // still field, as the card's s_pairStood
    if (gone) Object.assign(input.settings, gone)
    let stood = true
    let moving = 0
    let own = 0
    let start = null
    let jumped = null
    const told = []
    for (let f = 0; f < 13; f++) {
      if (f === 3) Object.assign(input.settings, gone ? settings : {}, jump(input.settings))
      scene.advance(1 / 60, input, false)
      const step = { ...scene.frame.step }
      if (f === 3) {
        start = records.slice()
        jumped = step
      }
      if (f >= 3 && f <= 4) told.push(speedsOf(step).map(v => v.toFixed(3)).join(' and '))
      stepModel(m, step, shape).run(records, bodies, 1, step.frameScale, f, {
        newbornFrom: stood ? 0 : Infinity, space: (i, speed) => { if (f >= 3) moving = Math.max(moving, speed) }
      })
      if (f >= 3) {
        for (let o = 0; o < records.length; o += RECORD) {
          own = Math.max(own, Math.hypot(records[o + 4] - step.holeVelX, records[o + 5] - step.holeVelY, records[o + 6] - step.holeVelZ) / light)
        }
      }
      stood = speedsOf(step).every(v => v === 0)
    }
    t.is(`${what}: the holes' speeds in the frame of the jump, in light's (the frame after: ${told[1]})`, told[0], '0.000 and 0.000')
    // The same states from the jump on round the pair held still where it put them, their gamma v the normal
    // observer's Lorentz factor, N dt / dtau, by the root of the still field
    const still = heldStill(jumped, shape, start, bodies, { sizes: sizesOf(jumped), shadows: [before.holeRadius * unit * jumped.holeMass, jumped.companionRadius * unit], light, unit })
    const beta = Math.max(...speedsOf(scene.frame.step))
    const bar = (still + beta * Math.sqrt(1 + still * still)) / Math.sqrt(1 - beta * beta)
    t.below(`${what}: of ${bodies} states, the fastest against space's own observer over 10 frames, gamma v (by its own clock ${own.toPrecision(3)} c), against the pair held still's ${still.toPrecision(4)} boosted by ${beta.toFixed(3)} c`, moving, bar)
  })

  // A far-end birth round a pair of Size 0.5 whose main hole spins 0.5 at Relativity 0 settles 3.4 to 3.7 r_s from it
  // and is held there, turned, for 40 000 steps of the step's model and the carry's 2^18 pieces: a ring the stream
  // holds, no renewal's state, so the newborn go up on its rings, then the falls
  law('Under Orbital Force with no flight round a second hole the scene hands the card the passes, the far end\'s births laid a slice a frame first, and round a pair where a hole spins too; where a far-end birth\'s cycle does not end (Spin 0.5 at Relativity 0, a ring the spin turns), no pass runs and the newborn go up on its rings, the past the scene carries then the falls, and at Inertia 0 the past stays the one without Orbital Force', t => {
    const carried = settings => {
      const { scene, input } = sceneOf(m, settings)
      let told = 0
      let most = 0
      Object.defineProperty(scene.frame, 'fieldSettle', { get: () => told, set: steps => { told = steps; most = Math.max(most, steps) } })
      let slices = 0
      while (scene.settle(input) > 0 && slices < 100000) slices++
      return { most, slices, left: scene.past(input.settings) }
    }
    const settings = { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, gravityRelativity: 0, fieldOrbit: 0, numParticles: 500 }
    const { span, passes } = streamScene(settings, 500)
    const paired = carried(settings)
    t.is(`the steps of the past the scene carries, ${passes} passes of ${span}`, paired.most, passes * span)
    t.above('the slices the past took, the births laid first', paired.slices, 1)
    t.is('the past left once it is through', paired.left, 0)
    for (const spun of [{ blackHoleSpin: 0.5, gravityRelativity: 1 }, { companionOwnSpin: 0.5 }]) {
      const whirled = { ...settings, ...spun }
      const passed = streamScene(whirled, 500)
      t.is(`with ${JSON.stringify(spun)}, the steps of the past the scene carries, ${passed.passes} passes of ${passed.span}`, carried(whirled).most, passed.passes * passed.span)
    }
    for (const spun of [{ blackHoleSpin: 0.5 }, { companionOwnSpin: 0.5, gravityInertia: 0 }]) {
      const held = { ...settings, ...spun }
      const ring = streamScene(held, 500)
      t.is(`with ${JSON.stringify(spun)}, the far end's births laid, a pass of no steps (streamSpan) or none run in passes (streamKind)`, ring.kind === m.newborn_swirl.STREAM_NONE || ring.span === 0, true)
      t.is(`the steps of the past the scene carries with ${JSON.stringify(spun)}, the falls`, carried(held).most, ring.falls)
    }
  })

  // Round a spin whose axis is not the swirl's (the swirl along the line of flight, or turned partway toward the spin's
  // axis by Swirl Follows Spin) the stream's law turns no meridian plane, and the card runs the past in passes that
  // leave the stream's state (redrawStands in step_birth.ts; newborn_swirl.ts, "In three dimensions"): the falls alone
  // read 6.1, 11.8 and 17.3 standard deviations off a field four times as old there
  const TILTED = [{ orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.5 }, { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.9, gravityRelativity: 1 },
    { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.9, spinTilt: 60, gravityRelativity: 0 }]

  // The scene at `settings` with the far end's births laid in three dimensions (prepareStream), and the passes
  // they give `particles` newborn
  function streamScene (settings, particles = 100) {
    const { scene, input } = sceneOf(m, { ...settings, fieldOrbit: 0, numParticles: particles })
    // (the span is kept and none of the past run, nor the births laid by the frame: the laws lay them and run the
    // past on the step's model)
    let falls = 0
    Object.defineProperty(scene.frame, 'fieldSettle', { get: () => 0, set: steps => { falls = steps } })
    Object.defineProperty(scene.frame, 'fieldRedrawn', { get: () => false, set: () => {} })
    scene.advance(0, input, false)
    const { frame } = scene
    const kind = m.newborn_swirl.streamKind(frame.step, { radius: frame.spawnRadius, speedVariance: frame.speedVariance })
    m.newborn_swirl.prepareStream(frame.step, frame.spawnRadius, frame.speedVariance)
    const span = m.newborn_swirl.streamSpan()
    const passes = m.newborn_swirl.streamPasses(particles)
    const model = (fine = 1, seed = 1) => stepModel(m, frame.step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { fine, seed, past: true })
    return { frame, step: frame.step, model, kind, span, passes, falls }
  }

  // A far-end birth's cycle on the step's model, steps: from its birth at (x, y) at rest to the step it is taken
  // or leaves in, `most` at most
  function modelCycle (stepped, step, x, y, most = 200000) {
    const record = new Float64Array(RECORD)
    record.set([x, y, step.farZ, 1, 0, 0, 0, 1])
    let ended = false
    let cycle = 0
    while (!ended && cycle < most) {
      stepped.run(record, 1, 1, SETTLE_SCALE, cycle, { born: () => { ended = true } })
      cycle++
    }
    return ended ? cycle : Infinity
  }

  law('Under Orbital Force with no flight, with the swirl\'s axis or a spin\'s off the line of flight, a far-end birth carried in three dimensions keeps the step\'s law: born a fifth, half and four fifths of the birth disc out, a third of a turn apart, it ends in the step the step\'s model ends it in within 0.5% of its cycle; round a spin of 0.5, 0.9 and 0.998 tilted 20 to 160 degrees with the swirl following it or not, at Orbital Force 5, -200 and 1 000, Inertia 0.5 and 0, Swirl Speed 1.3, Pull Falloff 4, a hole of Size 5 and the hole aside; and at Relativity 0 round a spin of 0.9 tilted 60, where circles nearly hold, within 10%, and within 0.1% at a quarter of its pieces', [
    { blackHoleSpin: 0.5 }, { blackHoleSpin: 0.9 }, { blackHoleSpin: 0.998, spinTilt: 20 }, { blackHoleSpin: 0.9, spinTilt: 160 }, { blackHoleSpin: 0.7, spinTilt: 90, orbitalSpinFollow: 0 },
    { blackHoleSpin: 0.9, gravityInertia: 0.5 }, { blackHoleSpin: 0.9, gravityInertia: 0 }, { blackHoleSpin: 0.9, orbitalStrength: -200 }, { blackHoleSpin: 0.9, orbitalStrength: 5 },
    { blackHoleSpin: 0.9, orbitalStrength: 1000 }, { blackHoleSpin: 0.9, orbitalSwirlSpeed: 1.3 }, { blackHoleSpin: 0.9, blackHoleX: 0.3 }, { blackHoleSpin: 0.9, gravityFalloff: 4 },
    { blackHoleSpin: 0.9, blackHoleSize: 5 }, { blackHoleSpin: 0.9, spinTilt: 60, gravityRelativity: 0 }
  ], (t, settings) => {
    const { step, frame, model, kind } = streamScene({ orbitalStrength: 40, baseSpeed: 0, ...settings })
    const nearly = settings.gravityRelativity === 0
    t.is(`${JSON.stringify(settings)}: run in passes on the card (streamKind)`, kind, m.newborn_swirl.STREAM_REDRAWN)
    const stepped = model()
    const out = new Float64Array(8)
    const cycleBy = (x, y, fine) => m.newborn_swirl.streamCarry(x, y, Infinity, out, fine) ? Math.floor(out[7] / SETTLE_SCALE) + 1 : Infinity
    for (const [k, share] of [0.2, 0.5, 0.8].entries()) {
      const x = Math.cos(k * 2 * Math.PI / 3) * frame.spawnRadius * share
      const y = Math.sin(k * 2 * Math.PI / 3) * frame.spawnRadius * share
      const cycle = modelCycle(stepped, step, x, y)
      const what = `${JSON.stringify(settings)}, born ${share} of the disc out`
      // (a cycle of a step or two is held to a step)
      t.near(`${what}: the step it ends in, against the model's`, cycleBy(x, y, 1), cycle, Math.max((nearly ? 0.1 : 0.005) * cycle, 1))
      if (nearly) t.near(`${what}: the step it ends in at a quarter of its pieces, against the model's`, cycleBy(x, y, 4), cycle, Math.max(0.001 * cycle, 1))
    }
  })

  law('Under Orbital Force with no flight round a spin whose axis is not the swirl\'s or round a second hole, the passes of the newborn\'s past take the far end\'s births\' numbers: a pass is MARGIN over the longest cycle of the births laid, no shorter than the longest cycle of 48 births drawn over the disc on the step\'s model, and the share of its draws it keeps is their mean cycle over it within a tenth; the passes leave any of 24 000 newborn undrawn with a chance under 1 in 100, and one pass fewer does not; at Spin 0.5 and 0.9, Spin Tilt 80 and 60; round a second hole of Size 0.5, 0.1 and 2 and at Distance 4 at Relativity 0, of Size 0.5 at Relativity 1, and of Size 0.1 at Orbital Force 1 000, where the streams nearly hold circles; round a pair of Size 0.5 where a hole spins, Spin 0.5 at Relativity 1 and Own Spin 0.5 at Relativity 1 and 0', [...TILTED, ...PAIRED, ...SPUN_PAIRED, ...SPUN_METRIC.slice(1),
    { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5 }, { orbitalStrength: 1000, baseSpeed: 0, companionSize: 0.1, gravityRelativity: 0 }], (t, settings) => {
    const { step, frame, model, span } = streamScene(settings)
    const stepped = model()
    let word = 4711
    const draw = () => {
      word = (Math.imul(word, 1103515245) + 12345) >>> 0
      return word / 4294967296
    }
    let longest = 0
    let sum = 0
    const births = 48
    for (let b = 0; b < births; b++) {
      const angle = draw() * 2 * Math.PI
      const r = frame.spawnRadius * Math.sqrt(draw())
      const cycle = modelCycle(stepped, step, Math.cos(angle) * r, Math.sin(angle) * r)
      longest = Math.max(longest, cycle)
      sum += cycle
    }
    const what = JSON.stringify(settings)
    let laid = 0
    for (let j = 0; j < m.newborn_swirl.SWIRL_NODES; j++) laid = Math.max(laid, m.newborn_swirl.swirlCycle(j))
    t.is(`${what}: a pass's steps, MARGIN over the longest of the births laid`, span, Math.ceil(1.5 * laid))
    t.above(`${what}: a pass's steps over the longest cycle of ${births} births on the model, ${longest} steps`, span / longest, 1)
    const kept = m.newborn_swirl.streamKept()
    t.within(`${what}: the share of its draws a pass keeps, against the model's mean cycle over the pass`, kept, sum / births / span, 0.1)
    const passes = m.newborn_swirl.streamPasses(24000)
    t.below(`${what}: the chance that any of 24 000 is undrawn after the ${passes} passes`, 24000 * (1 - kept) ** passes, 0.01)
    t.above(`${what}: the same after one pass fewer`, 24000 * (1 - kept) ** (passes - 1), 0.01)
  })

  // The field the passes leave at `settings`, on the step's model as the card runs them: `particles` newborn sent
  // as the scene made them with the flight's marked as waiting (send in field_feedback.ts), carried through the
  // passes; the records, and how many are left marked or still at the far end at rest. With `from` and `to`, those
  // records alone are carried and counted, each by its own record, number, step and seed (the model's `from`)
  function passedField (settings, particles, seed = 1, { from = 0, to = particles } = {}) {
    const scene = streamScene(settings, particles)
    const { frame, step, span, passes } = scene
    const { STREAM_WAITS, STREAM_WAITS_BELOW, STREAM_KEPT_FROM } = m.step_birth
    const records = new Float64Array(particles * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < particles; i++, o += RECORD) {
      bornSpeed(step, frame.field, i, speed, 0)
      records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i] * STREAM_WAITS, speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
    }
    const stepped = scene.model(1, seed)
    stepped.run(records, to, span * passes, SETTLE_SCALE, 0, { redrawFrom: 0, redrawSpan: span, redrawPasses: passes, from })
    let marked = 0
    for (let o = from * RECORD; o < to * RECORD; o += RECORD) if (!(records[o + 3] >= STREAM_WAITS_BELOW && records[o + 3] < STREAM_KEPT_FROM)) marked++
    return { ...scene, records, stepped, marked }
  }

  // The stationary field the step's model `fresh` makes at `step`: `count` far-end births of the disc, each carried
  // an age drawn evenly up to `span` steps and kept where its cycle lasts that long, their draws from `word`
  function stationaryField (step, frame, fresh, span, count, word) {
    const made = new Float64Array(count * RECORD)
    const record = new Float64Array(RECORD)
    const draw = () => {
      word = (Math.imul(word, 1103515245) + 12345) >>> 0
      return word / 4294967296
    }
    for (let i = 0; i < count; i++) {
      for (;;) {
        const angle = draw() * 2 * Math.PI
        const r = frame.spawnRadius * Math.sqrt(draw())
        const age = Math.floor(draw() * span)
        record.set([Math.cos(angle) * r, Math.sin(angle) * r, step.farZ, 1, 0, 0, 0, 1])
        let ended = false
        for (let s = 0; s < age && !ended; s++) fresh.run(record, 1, 1, SETTLE_SCALE, s, { born: () => { ended = true } })
        if (ended) continue
        made.set(record, i * RECORD)
        break
      }
    }
    return made
  }

  // 1 850 carried on and 560 against the model's own field read at FIELD_BAR as small a share of a bin as 1 000 and 300
  // at 3.5, which a field that is the stream's passed by chance in 1.0%, 1.2% and 0.39% of the draws at its three
  // scenes (the law once in 38), and FIELD_BAR in 3, 3 and 0 draws in 100 000. At 300 carried on a fluctuation of the
  // draws reads as a drift: 3.39 standard deviations where 1 000 read 2.00 and 1 500 1.34. In TILTED_PARTS parts, run
  // in any process and added
  const TILTED_PARTICLES = 1850
  const TILTED_SAMPLED = 560
  const TILTED_PARTS = 5
  law('Under Orbital Force with no flight round a spin whose axis is not the swirl\'s, the field the newborn\'s past leaves, run in passes on the step\'s model as the card runs them, is the stream\'s: 1 850 newborn, none left marked, read as themselves carried on three times the falls again, and the first 560 of them as 560 of the model\'s own far-end births each carried an age drawn evenly up to its cycle\'s end, by distance from the hole and from the middle, by speed and by the way it goes, every count within 4.75 standard deviations, which a field that is the stream\'s reads past by chance under once in 1 000; at Spin 0.5 and 0.9, Spin Tilt 80 and 60',
    TILTED.flatMap(settings => Array.from({ length: TILTED_PARTS }, (_, k) => [settings, k])),
    ([settings, k]) => {
      const from = k * TILTED_PARTICLES / TILTED_PARTS
      const to = (k + 1) * TILTED_PARTICLES / TILTED_PARTS
      const { step, frame, records, stepped, marked, span, passes, falls, model } = passedField(settings, TILTED_PARTICLES, 1, { from, to })
      const own = fieldBins(step, records.subarray(from * RECORD, to * RECORD))
      const first = fieldBins(step, records.subarray(from * RECORD, Math.max(from, Math.min(to, TILTED_SAMPLED)) * RECORD))
      const made = k === 0 ? fieldBins(step, stationaryField(step, frame, model(), span, TILTED_SAMPLED, 12345)) : null
      stepped.run(records, to, 3 * falls, SETTLE_SCALE, span * passes, { from })
      return { marked, span, passes, falls, own, first, made, long: fieldBins(step, records.subarray(from * RECORD, to * RECORD)) }
    },
    (t, parts) => TILTED.forEach((settings, at) => {
      const what = JSON.stringify(settings)
      const mine = parts.slice(at * TILTED_PARTS, (at + 1) * TILTED_PARTS)
      const { span, passes, falls, made } = mine[0]
      t.is(`${what}: the newborn left marked after ${passes} passes of ${span} steps`, mine.reduce((sum, part) => sum + part.marked, 0), 0)
      fieldBar(t, `${what}: its first ${TILTED_SAMPLED} against the model's own stationary field, standard deviations at the widest`, joinBins(mine.map(part => part.first)), made, { paired: false })
      fieldBar(t, `${what}: carried on ${3 * falls} steps, standard deviations at the widest`, joinBins(mine.map(part => part.own)), joinBins(mine.map(part => part.long)), { paired: true })
    }))

  law('Under Orbital Force with no flight round a spin whose axis is not the swirl\'s, the scene hands the card the passes: the past it carries is the passes times a pass\'s steps, the far end\'s births laid a slice a frame first, and it ends with every newborn the field\'s; where a far-end birth\'s cycle does not end (Frame Drag 3 at Far Clock 0, a ring the spin turns), no pass runs and the newborn go up on its rings, the past the scene carries then the falls', t => {
    // The past the scene carries at `settings`, a slice a frame: the most steps the frame was told of it, and
    // the slices it took
    const carried = settings => {
      const { scene, input } = sceneOf(m, settings)
      let told = 0
      let most = 0
      Object.defineProperty(scene.frame, 'fieldSettle', { get: () => told, set: steps => { told = steps; most = Math.max(most, steps) } })
      let slices = 0
      while (scene.settle(input) > 0 && slices < 100000) slices++
      return { most, slices, left: scene.past(input.settings) }
    }
    const settings = { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.5, fieldOrbit: 0, numParticles: 500 }
    const { span, passes } = streamScene(settings, 500)
    const tilted = carried(settings)
    t.is(`the steps of the past the scene carries, ${passes} passes of ${span}`, tilted.most, passes * span)
    t.above('the slices the past took, the births laid first', tilted.slices, 1)
    t.is('the past left once it is through', tilted.left, 0)
    const held = { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.9, gravityFarClock: 0, frameDrag: 3, fieldOrbit: 0, numParticles: 500 }
    const ring = streamScene(held, 500)
    t.is('with Frame Drag 3 at Far Clock 0, run in passes by its axes (streamKind)', ring.kind, m.newborn_swirl.STREAM_REDRAWN)
    t.is('a pass\'s steps there, a far-end birth\'s cycle not ending', ring.span, 0)
    const stays = carried(held)
    t.is('the steps of the past the scene carries there, the falls', stays.most, ring.falls)
    t.is('the past left there once it is through', stays.left, 0)
  })

  // Where a ring holds matter round a spin whose axis is not the swirl's (Frame Drag 3 at Far Clock 0 round a spin of
  // 0.9) and round a pair whose main hole spins (Size 0.5, Spin 0.5 at Relativity 0, a ring 3.4 to 3.7 r_s from it), a
  // far-end birth's cycle does not end: it settles on a closed orbit the stream holds, and the newborn go up on the
  // rings the far end's births settle on (newborn_swirl.ts, "Rings in three dimensions"). The falls alone read 9.9
  // standard deviations off a field four times as old at the first and 15.5 at the second's Relativity 1. Not run; its
  // bodies and bar are the tilted passes' (1 850 at FIELD_BAR)
  const RINGED = [{ orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.9, gravityFarClock: 0, frameDrag: 3 },
    { orbitalStrength: 40, baseSpeed: 0, companionSize: 0.5, gravityRelativity: 0, blackHoleSpin: 0.5 }]
  const RINGED_PARTICLES = 1850
  const RINGED_PARTS = 5
  law('Under Orbital Force with no flight where a ring holds matter for good round a spin whose axis is not the swirl\'s (Frame Drag 3 at Far Clock 0 round a spin of 0.9) and round a pair whose main hole spins (Size 0.5, Spin 0.5 at Relativity 0), the far end\'s births settle on rings, no pass runs, and the newborn go up on them: 1 850 placed so and carried through the falls on the step\'s model read as one four times as old, by distance from the hole and from the middle, by speed and by the way it goes, every count within 4.75 standard deviations, which a field that is its own carried on reads past by chance under once in 1 000',
    RINGED.flatMap(settings => Array.from({ length: RINGED_PARTS }, (_, k) => [settings, k])),
    ([settings, k]) => {
      const from = k * RINGED_PARTICLES / RINGED_PARTS
      const to = (k + 1) * RINGED_PARTICLES / RINGED_PARTS
      const { step, frame, span, falls, model, kind } = streamScene(settings, RINGED_PARTICLES)
      const { streamRinged, streamSettled, streamRings, placeStream } = m.newborn_swirl
      // Each placed as send places it (field_feedback.ts), by its own number and the scene's seed
      const staging = new Float32Array(FIELD_FLOATS)
      const bits = new Uint32Array(staging.buffer)
      const records = new Float64Array(RINGED_PARTICLES * RECORD)
      for (let i = from; i < to; i++) {
        placeStream(i, frame.palette, frame.fieldSeed, staging, bits, 0)
        records.set(staging.subarray(0, RECORD), i * RECORD)
      }
      // The past the scene then gives the card, the falls, and three times it again
      const stepped = model(1, 1)
      stepped.run(records, to, falls, SETTLE_SCALE, 0, { from })
      const own = fieldBins(step, records.subarray(from * RECORD, to * RECORD))
      stepped.run(records, to, 3 * falls, SETTLE_SCALE, falls, { from })
      return { kind, span, falls, ringed: streamRinged(), settled: streamSettled(), rings: streamRings(), own, long: fieldBins(step, records.subarray(from * RECORD, to * RECORD)) }
    },
    (t, parts) => RINGED.forEach((settings, at) => {
      const what = JSON.stringify(settings)
      const mine = parts.slice(at * RINGED_PARTS, (at + 1) * RINGED_PARTS)
      const { kind, span, falls, ringed, settled, rings } = mine[0]
      t.is(`${what}: run in passes by its axes or round a pair (streamKind)`, kind, m.newborn_swirl.STREAM_REDRAWN)
      t.is(`${what}: the far end's births laid on rings, ${settled} of ${m.newborn_swirl.SWIRL_NODES} settling on ${rings}`, ringed, true)
      t.is(`${what}: a pass's steps there, none`, span, 0)
      fieldBar(t, `${what}: placed on its rings and carried ${falls} steps, against ${4 * falls}, standard deviations at the widest`, joinBins(mine.map(part => part.own)), joinBins(mine.map(part => part.long)), { paired: true })
    }))

  // Matter in orbit (orbit_age.ts). A field of it alone at `settings` on the step's model: the scene's numbers, and its
  // records as the flight's newborn made at the far end, which the model's first step (or the slot's own step of a
  // past) makes anew in orbit
  function orbitField (settings, particles) {
    // Collisions 0: the step's model holds no gas, and a past placed or carried is of matter the gas leaves alone
    const { scene, input } = sceneOf(m, { fieldOrbit: 1, fieldCollisions: 0, ...settings, numParticles: particles, fieldEnabled: false })
    scene.advance(0, input, false)
    const { frame } = scene
    const records = new Float64Array(particles * RECORD)
    for (let i = 0, o = 0; i < particles; i++, o += RECORD) records.set([0, 0, frame.step.farZ, 1, 0, 0, 0, 1], o)
    const model = seed => stepModel(m, frame.step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { seed })
    return { step: frame.step, records, model }
  }
  // Carried through a past of `steps` steps with its births spread over it (orbitWaits), as the card carries it
  function orbitCarried (settings, particles, steps, seed = 1) {
    const field = orbitField(settings, particles)
    field.model(seed).run(field.records, particles, steps, SETTLE_SCALE, 0, { spreadFrom: 0, spread: steps })
    return field
  }
  // The least share of its speed a record's speed along the radius must be to count it going out or in: a birth of the
  // past's last step stands at its turning point with none, a circle placed at its age has none, and the model's pieces
  // give a circle up to 0.0027 of its speed either way, which a count by sign would read as out or in at random.
  // ORBIT: a field of matter in orbit, a body a row of bins (chance.mjs): distance from the hole (six bins to a decade
  // of r_s), height off the swirl's equator (tenths of the distance) and the way it goes
  const WAY_LEAST = 0.005
  const ORBIT = { names: ['dist', 'height', 'way'], sizes: [24, 10, 2] }
  function orbitBins ({ step, records }) {
    const unit = step.holeDepth / step.focal
    const rs = step.holeRadius * unit * step.holeMass / SHADOW_RADII
    const rows = []
    for (let o = 0; o < records.length; o += RECORD) {
      if (records[o + 3] > 0) continue
      const x = records[o] - step.holeWorldX
      const y = records[o + 1] - step.holeWorldY
      const z = records[o + 2] - step.holeWorldZ
      const d = Math.hypot(x, y, z)
      const radial = (x * records[o + 4] + y * records[o + 5] + z * records[o + 6]) / d
      rows.push(Math.min(23, Math.max(0, Math.floor(Math.log10(d / rs) * 6))), Math.min(9, Math.floor(Math.abs(x * step.swirlX + y * step.swirlY + z * step.swirlZ) / d * 10)),
        Math.abs(radial) > WAY_LEAST * Math.hypot(records[o + 4], records[o + 5], records[o + 6]) ? (radial > 0 ? 0 : 1) : NONE)
    }
    return Uint8Array.from(rows)
  }
  // A field on the sheet, a body a row of bins: distance from the hole (eight bins to a decade of its radii from a
  // tenth) and the way it goes
  const SHEET = { names: ['dist', 'way'], sizes: [24, 2] }
  function sheetBins ({ records }) {
    const rows = []
    for (let o = 0; o < records.length; o += RECORD) {
      if (records[o + 3] !== -2) continue
      const d = Math.hypot(records[o], records[o + 1])
      const radial = (records[o] * records[o + 4] + records[o + 1] * records[o + 5]) / d
      rows.push(Math.min(23, Math.max(0, Math.floor(Math.log10(d / 0.1) * 8))), Math.abs(radial) > WAY_LEAST * Math.hypot(records[o + 4], records[o + 5]) ? (radial > 0 ? 0 : 1) : NONE)
    }
    return Uint8Array.from(rows)
  }

  law('Matter in orbit asks a past of its own, and the field\'s is the longer of its two classes\': none where it is placed at its age (Orbit Drag 0, one hole that does not move, no gas, every orbit within the field, a space that neither grows nor shrinks, a spin at nature\'s knobs alone), ORBIT_SPANS of its longest time where the card carries it, and the falls with a spin off nature\'s knobs, a space that does, a second hole, the gas or the jets\' field', t => {
    const { ORBIT_PLACED, ORBIT_CARRIED, ORBIT_WHOLE, ORBIT_SPANS, orbitKind, orbitSpan } = m.orbit_age
    // At Pull Falloff 4 and Base Speed 0.148 the flight's crossings are a tenth of the falls
    const flight = { gravityFalloff: 4, baseSpeed: 0.148, orbitReach: 10, fieldCollisions: 0 }
    const scenes = [
      [{ fieldViscosity: 0 }, ORBIT_PLACED], [{ fieldViscosity: 0.01 }, ORBIT_CARRIED], [{ fieldViscosity: 0, fieldOrbitScatter: 0 }, ORBIT_CARRIED],
      [{ blackHoleSpin: 0.5 }, ORBIT_WHOLE], [{ fieldCollisions: 1 }, ORBIT_WHOLE], [{ companionSize: 0.3 }, ORBIT_WHOLE],
      // Round a spin at nature's knobs Kerr's integrals place it or span it; off them, the falls
      [{ gravityFalloff: 2, blackHoleSpin: 0.9, fieldViscosity: 0 }, ORBIT_PLACED], [{ gravityFalloff: 2, blackHoleSpin: 0.9, fieldViscosity: 0.01 }, ORBIT_CARRIED],
      [{ gravityFalloff: 2, blackHoleSpin: 0.9, gravityRelativity: 0.5 }, ORBIT_WHOLE],
      // The growth's push and carry are the step's alone, round a still hole as round a spin at nature's knobs
      [{ gravityFalloff: 2, fieldViscosity: 0, expansion: 0.3 }, ORBIT_WHOLE],
      [{ gravityFalloff: 2, blackHoleSpin: 0.9, fieldViscosity: 0, expansion: 0.3 }, ORBIT_WHOLE]
    ]
    for (const [extra, kind] of scenes) {
      const bare = sceneOf(m, { ...flight, ...extra })
      bare.scene.advance(0, bare.input, false)
      const own = bare.scene.frame.fieldSettle
      const { scene, input } = sceneOf(m, { ...flight, ...extra, fieldOrbit: 0.2 })
      scene.advance(0, input, false)
      const step = scene.frame.step
      t.is(`the kind of matter in orbit's past with ${JSON.stringify(extra)}`, orbitKind(step), kind)
      const asked = kind === ORBIT_PLACED ? 0 : kind === ORBIT_CARRIED ? Math.ceil(orbitSpan() / SETTLE_SCALE) : Math.ceil(fallsOf(step, defaults.spawnRadius))
      t.near(`the steps of the field's past with ${JSON.stringify(extra)}, the flight's ${own}`, scene.frame.fieldSettle, Math.max(own, asked), 1)
      t.is(`whether its newborn go up placed at their age with ${JSON.stringify(extra)}`, scene.frame.fieldOrbitPlaced, kind === ORBIT_PLACED)
      if (kind === ORBIT_CARRIED) t.above(`its span with ${JSON.stringify(extra)}, ORBIT_SPANS ${ORBIT_SPANS} of its longest time`, orbitSpan(), 0)
    }
  })

  // 1 850 at FIELD_BAR read as small a share of a bin as 1 000 at 3.5, which two fields that are one (both fields'
  // bodies dealt again, chance.mjs) passed by chance in 0.027 to 0.22% of the draws a scene, the law of six scenes once
  // in 158
  law('Placed at its age, matter in orbit stands as the step\'s long past leaves it with its births spread over the past, on the step\'s model at its own pieces: 1 850 particles by distance, by height and by how many go out and in, every count within 4.75 standard deviations of the two counts\' noise, which two fields that are one read past by chance under once in 1 000; on orbits that stay and on orbits that each last their while', t => {
    const { placeOrbit, orbitKind, ORBIT_PLACED } = m.orbit_age
    const particles = 1850
    // Some 8 to 32 turns of the longest orbit each class holds, at Orbit Drag 0 and no gas: the defaults; a ring of
    // tilted circles, which goes round in step when born at once; a band across the last stable orbit, whose inner
    // births a horizon takes until they are born on one that stays; and Pull Falloff 4, where no orbit stays and each
    // lasts its while, until a horizon takes it or Orbit Reach (4 radii, inside the band's outer edge) makes it anew
    const scenes = [
      [{ fieldViscosity: 0 }, 3000],
      [{ fieldViscosity: 0, fieldOrbitSpread: 0, fieldOrbitThick: 0.5, fieldOrbitScatter: 0 }, 1900],
      [{ fieldViscosity: 0, fieldOrbitRadius: 1.3, fieldOrbitSpread: 1, fieldOrbitScatter: 0.1 }, 2300],
      [{ fieldViscosity: 0, gravityFalloff: 4, orbitReach: 4, fieldOrbitScatter: 0.1 }, 2600],
      // Round Spin 0.9: in the spin's equator, where the swirl follows the spin, and on orbits some 80 degrees off it,
      // whose planes turn about the spin's axis, where it does not
      [{ fieldViscosity: 0, blackHoleSpin: 0.9 }, 3000],
      [{ fieldViscosity: 0, blackHoleSpin: 0.9, orbitalSpinFollow: 0 }, 3000]
    ]
    const out = new Float32Array(16)
    const bits = new Uint32Array(out.buffer)
    const stub = { alpha: new Float32Array(particles).fill(1), pulsePhase: new Float32Array(particles), color: new Uint32Array(particles) }
    for (const [settings, steps] of scenes) {
      const past = orbitCarried(settings, particles, steps)
      t.is(`the kind of its past at ${JSON.stringify(settings)}`, orbitKind(past.step), ORBIT_PLACED)
      const placed = new Float64Array(particles * RECORD)
      for (let i = 0, o = 0; i < particles; i++, o += RECORD) {
        placeOrbit(stub, i, 7, out, bits, 0)
        placed.set([out[0], out[1], out[2], 0, out[4], out[5], out[6], 1], o)
      }
      fieldBar(t, `placed against ${steps} steps of the model at ${JSON.stringify(settings)}, standard deviations at the widest`, orbitBins({ step: past.step, records: placed }), orbitBins(past), { paired: false, kind: ORBIT })
    }
  })

  law('Matter on the sheet asks a past of its own as matter in orbit does: none where it is placed at its age (Orbit Drag 0, one hole, the well\'s bottom at the photon sphere, a spin at nature\'s knobs alone), its span where the card carries it, and the falls with a spin off nature\'s knobs or a second hole', t => {
    const { ORBIT_PLACED, ORBIT_CARRIED, ORBIT_WHOLE, sheetKind, sheetSpan } = m.orbit_age
    const flight = { gravityFalloff: 4, baseSpeed: 0.148, gridSheet: 1 }
    const scenes = [
      [{ fieldViscosity: 0 }, ORBIT_PLACED], [{ fieldViscosity: 0, gridRideOrbit: 0.5 }, ORBIT_PLACED], [{ fieldViscosity: 0.01 }, ORBIT_CARRIED],
      [{ blackHoleSpin: 0.5 }, ORBIT_WHOLE], [{ companionSize: 0.3 }, ORBIT_WHOLE],
      [{ gravityFalloff: 2, blackHoleSpin: 0.9, fieldViscosity: 0 }, ORBIT_PLACED], [{ gravityFalloff: 2, blackHoleSpin: 0.9, frameDrag: 0.5 }, ORBIT_WHOLE]
    ]
    for (const [extra, kind] of scenes) {
      const bare = sceneOf(m, { ...flight, ...extra })
      bare.scene.advance(0, bare.input, false)
      const own = bare.scene.frame.fieldSettle
      const { scene, input } = sceneOf(m, { ...flight, ...extra, gridRide: 0.3 })
      scene.advance(0, input, false)
      const step = scene.frame.step
      t.is(`the kind of the sheet's past with ${JSON.stringify(extra)}`, sheetKind(step), kind)
      const asked = kind === ORBIT_PLACED ? 0 : kind === ORBIT_CARRIED ? Math.ceil(sheetSpan() / SETTLE_SCALE) : Math.ceil(fallsOf(step, defaults.spawnRadius))
      t.near(`the steps of the field's past with ${JSON.stringify(extra)}, the flight's ${own}`, scene.frame.fieldSettle, Math.max(own, asked), 1)
      t.is(`whether its newborn go up placed at their age with ${JSON.stringify(extra)}`, scene.frame.fieldSheetPlaced, kind === ORBIT_PLACED)
    }
  })

  // The Earth weighs 5e-4 of a hole its size, so the laws of an orbit are taken there some 10^6 of its Schwarzschild radii out,
  // where a difference of two near numbers keeps few digits. No spin turns there
  law('Round the Earth matter in orbit asks the past of its longest orbit, 2 pi sqrt(a^3 / GM): the circle at its farthest birth R where all are born on circles, and where their speeds stray by a share s, one of a half axis between R and R / (2 - (1 + s)^2)', t => {
    const { ORBIT_CARRIED, orbitKind, orbitSpan } = m.orbit_age
    const { SHADOW_RADII } = m.units
    for (const fieldOrbitScatter of [0, 0.05]) {
      const { scene, input } = sceneOf(m, { ...realEarth(m), fieldOrbit: 1, fieldOrbitThick: 0, fieldCollisions: 0, fieldViscosity: 0, fieldOrbitScatter, gravityFalloff: 2, gravityRelativity: 1 })
      scene.advance(0, input, false)
      const { step } = scene.frame
      t.is(`the kind of its past, speeds straying by ${fieldOrbitScatter}`, orbitKind(step), ORBIT_CARRIED)
      const light = step.light / step.holeRadius
      const gm = light * light * step.holeMass / SHADOW_RADII / 2
      const farthest = step.fieldOrbitRadius + step.fieldOrbitSpread / 2
      const axis = Math.cbrt(gm * (orbitSpan() / 2 / Math.PI) ** 2) / farthest
      if (fieldOrbitScatter === 0) t.within('its longest orbit\'s half axis over the farthest birth, on circles', axis, 1, 1e-6)
      else {
        t.above(`the same, speeds straying by ${fieldOrbitScatter}`, axis, 1)
        t.below(`the same, speeds straying by ${fieldOrbitScatter}`, axis, 1 / (2 - (1 + fieldOrbitScatter) ** 2))
      }
    }
  })

  // 1 850 and 3 700 at FIELD_BAR read as small a share of a bin as 1 000 and 2 000 at 3.5, a bar two fields that are
  // one read past by chance in 0.064 to 0.20% of the draws a scene, both fields' bodies dealt again: a law of five such
  // scenes broke once in 143
  law('Placed at its age, matter on the sheet stands as the step\'s long past leaves it with its births spread over the past, on the step\'s model at its own pieces: 1 850 particles (3 700 at Pull Falloff 4) by distance and by how many go out and in, every count within 4.75 standard deviations of the two counts\' noise, which two fields that are one read past by chance under once in 1 000; on circles, on ellipses half a circle\'s speed whose births a horizon takes until one stays, falling from rest at Sheet Orbit 0, and at Pull Falloff 4, where none stays', t => {
    const { placeSheet, sheetKind, ORBIT_PLACED } = m.orbit_age
    const scenes = [
      [{ fieldViscosity: 0 }, 1850, 3000],
      [{ fieldViscosity: 0, gridRideOrbit: 0.5 }, 1850, 3000],
      [{ fieldViscosity: 0, gridRideOrbit: 0 }, 1850, 3000],
      [{ fieldViscosity: 0, gravityFalloff: 4, fieldOrbitScatter: 0.1 }, 3700, 6000],
      // Round Spin 0.9, going with it and, at Spin Tilt 180, against it
      [{ fieldViscosity: 0, blackHoleSpin: 0.9 }, 1850, 3000],
      [{ fieldViscosity: 0, blackHoleSpin: 0.9, spinTilt: 180 }, 1850, 3000]
    ]
    const out = new Float32Array(16)
    const bits = new Uint32Array(out.buffer)
    for (const [settings, particles, steps] of scenes) {
      const sheet = { gridSheet: 1, gridRide: 1, fieldOrbit: 0, ...settings }
      const past = orbitCarried(sheet, particles, steps)
      t.is(`the kind of its past at ${JSON.stringify(settings)}`, sheetKind(past.step), ORBIT_PLACED)
      const stub = { alpha: new Float32Array(particles).fill(1), pulsePhase: new Float32Array(particles), color: new Uint32Array(particles) }
      const placed = new Float64Array(particles * RECORD)
      for (let i = 0, o = 0; i < particles; i++, o += RECORD) {
        placeSheet(stub, i, 7, out, bits, 0)
        placed.set([out[0], out[1], 0, out[3], out[4], out[5], 0, 1], o)
      }
      fieldBar(t, `placed against ${steps} steps of the model at ${JSON.stringify(settings)}, ${particles} particles, standard deviations at the widest`, sheetBins({ records: placed }), sheetBins(past), { paired: false, kind: SHEET })
    }
  })

  // 1 850 at FIELD_BAR read as small a share of a bin as 1 000 at 3.5, which two fields that are one passed by chance
  // in 0.11 to 0.25% of the draws a scene, both fields' bodies dealt again, the law of four scenes once in 142
  law('Carried by the card with its births spread over the past, matter in orbit has settled within ORBIT_SPANS of its longest time: on the step\'s model at its own pieces 1 850 particles read then as over four times that span, every count within 4.75 standard deviations of the two counts\' noise, which two fields that are one read past by chance under once in 1 000', t => {
    const { orbitKind, orbitSpan, ORBIT_CARRIED } = m.orbit_age
    const particles = 1850
    const scenes = [{ fieldViscosity: 1 }, { fieldViscosity: 0.01 }, { fieldViscosity: 0.01, fieldOrbitSpread: 0, fieldOrbitThick: 0.5, fieldOrbitScatter: 0 }, { fieldViscosity: 1, blackHoleSpin: 0.9 }]
    for (const settings of scenes) {
      const { step } = orbitField(settings, 1)
      t.is(`the kind of its past at ${JSON.stringify(settings)}`, orbitKind(step), ORBIT_CARRIED)
      const steps = Math.ceil(orbitSpan() / SETTLE_SCALE)
      const own = orbitCarried(settings, particles, steps, 1)
      const long = orbitCarried(settings, particles, 4 * steps, 2)
      fieldBar(t, `${steps} steps against ${4 * steps} at ${JSON.stringify(settings)}, standard deviations at the widest`, orbitBins(own), orbitBins(long), { paired: false, kind: ORBIT })
    }
  })

  // 1 850 at FIELD_BAR read as small a share of a bin as 1 000 at 3.5, which two fields that are one passed by chance
  // in 0.15 to 0.29% of the draws a scene, both fields' bodies dealt again, the law of three scenes once in 160
  law('Carried by the card with its births spread over the past, matter on the sheet has settled within ORBIT_SPANS of its longest time: on the step\'s model 1 850 particles read then as over four times that span, every count within 4.75 standard deviations of the two counts\' noise, which two fields that are one read past by chance under once in 1 000', t => {
    const { sheetKind, sheetSpan, ORBIT_CARRIED } = m.orbit_age
    const particles = 1850
    for (const settings of [{ fieldViscosity: 1 }, { fieldViscosity: 0.01, gridRideOrbit: 0.5 }, { fieldViscosity: 1, blackHoleSpin: 0.9 }]) {
      const sheet = { gridSheet: 1, gridRide: 1, fieldOrbit: 0, ...settings }
      const { step } = orbitField(sheet, 1)
      t.is(`the kind of its past at ${JSON.stringify(settings)}`, sheetKind(step), ORBIT_CARRIED)
      const steps = Math.ceil(sheetSpan() / SETTLE_SCALE)
      const own = orbitCarried(sheet, particles, steps, 1)
      const long = orbitCarried(sheet, particles, 4 * steps, 2)
      fieldBar(t, `${steps} steps against ${4 * steps} at ${JSON.stringify(settings)}, standard deviations at the widest`, sheetBins(own), sheetBins(long), { paired: false, kind: SHEET })
    }
  })

  // The holes as the step has them (stepSpace): each one's place, the shadow of a hole as heavy as what stands
  // there, its reach (a second hole's the main one's in the ratio of their shadows), and its pull for potential
  function holesOf (step) {
    const unit = step.holeDepth / step.focal
    const main = { at: [step.holeWorldX, step.holeWorldY, step.holeWorldZ], shadow: step.holeRadius * unit * step.holeMass, reach: step.gravityReach * unit }
    const holes = [main]
    if (step.companionRadius > 0) {
      holes.push({
        at: [step.companionWorldX, step.companionWorldY, step.companionWorldZ], shadow: step.companionRadius * unit,
        reach: step.gravityReach * unit * step.companionRadius / step.holeRadius
      })
    }
    // pullAt: edgePull u (R / S) (S / r)^n for a hole of shadow S, R the main hole's shadow
    for (const hole of holes) {
      hole.pull = {
        edgePull: edgePull(step) * unit * step.holeRadius * unit / hole.shadow, shadow: hole.shadow, n: step.gravityFalloff, reach: hole.reach,
        light: fieldLight(step) * unit, relativity: step.gravityRelativity
      }
    }
    return holes
  }

  // The crossings round two holes where the step keeps the energy, from the numbers a step was handed: the slowest
  // share's least energy over the births, each hole's potential nearest it with the most angular momentum about it
  // (and where it spins Lense and Thirring's turn of space omega = chi c r_s^2 / (2 r^3) for that angular momentum
  // along the spin, against it, -omega L), and inside the field's sphere about the main hole each hole's potential
  // where the sphere lies farthest from it
  function pairCrossings (step, spawnRadius, speedVariance) {
    const holes = holesOf(step)
    const spins = spinsOf(step).map(spin => Math.hypot(...spin))
    const slowest = step.speed * (1 + 2 * speedVariance)
    let energy = slowest * slowest / 2
    for (const [k, { at, pull }] of holes.entries()) {
      const aside = Math.hypot(at[0], at[1])
      const near = Math.hypot(Math.max(aside - spawnRadius, 0), step.farZ - at[2])
      const most = (aside + spawnRadius) * slowest
      energy += potential(near, most ** 2, pull)
      if (spins[k] > 0) {
        const schwarzschild = pull.shadow / SHADOW_RADII
        const turn = r => spins[k] * pull.light * schwarzschild ** 2 / (2 * Math.max(r, schwarzschild) ** 3)
        energy -= most * (turn(Math.min(near, pull.reach)) - turn(pull.reach))
      }
    }
    if (!(energy >= 0)) return Infinity
    const [main, second] = holes
    const edge = Math.hypot(Math.hypot(main.at[0], main.at[1]) + spawnRadius, Math.max(main.at[2], step.farZ - main.at[2]))
    const apart = Math.hypot(second.at[0] - main.at[0], second.at[1] - main.at[1], second.at[2] - main.at[2])
    const inside = Math.sqrt(2 * (energy - potential(edge, 0, main.pull) - potential(apart + edge, 0, second.pull)))
    const light = main.pull.light
    const seen = inside * (1 + (1 / Math.sqrt(1 + inside * inside / (light * light)) - 1) * step.gravityFarClock)
    return SETTLE_CROSSINGS * edge / seen / SETTLE_SCALE
  }

  // The first GONE_BODIES particles of `settings` in GONE_PARTS parts, each a case of a law, carried on the step's
  // model for the newborn's past there at most. goneCases: the cases of a list of scenes; firstGone: one case; goneAt:
  // a scene's parts added, the step at which the last was made anew, how many were not, how many of those are bound,
  // and the span
  function goneCases (scenes) {
    return scenes.flatMap(settings => Array.from({ length: GONE_PARTS }, (_, part) => [settings, part]))
  }
  function goneAt (scenes, parts, settings) {
    const mine = parts.slice(scenes.indexOf(settings) * GONE_PARTS, (scenes.indexOf(settings) + 1) * GONE_PARTS)
    const sum = key => mine.reduce((total, part) => total + part[key], 0)
    return { last: Math.max(...mine.map(part => part.last)), left: sum('left'), bound: sum('bound'), span: mine[0].span }
  }
  function firstGone ([settings, part]) {
    const particles = GONE_BODIES
    const [from, to] = [part, part + 1].map(k => k * particles / GONE_PARTS)
    const { scene, input } = sceneOf(m, { ...settings, numParticles: particles })
    scene.advance(0, input, false)
    const { frame } = scene
    const numbers = sceneOf(m, { ...settings, numParticles: particles, fieldEnabled: false })
    numbers.scene.advance(0, numbers.input, false)
    const { step } = numbers.scene.frame
    const { field } = frame
    const records = new Float64Array(particles * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < particles; i++, o += RECORD) {
      bornSpeed(frame.step, field, i, speed, 0)
      records.set([field.x[i], field.y[i], field.z[i], field.speedMultiplier[i], speed[0], speed[1], speed[2], field.alpha[i]], o)
    }
    const bornAt = new Int32Array(particles)
    stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { past: true }).runUntilBorn(records, to, frame.fieldSettle, SETTLE_SCALE, bornAt, { from })
    const first = bornAt.map((at, i) => i >= from && i < to && at === 0 ? 1 : 0)
    const left = first.reduce((sum, one) => sum + one, 0)
    const last = bornAt.reduce((most, at) => Math.max(most, at), 0)
    // Of those left, the ones bound to a lone still hole within its turnaround radius in a growing space, kept in its
    // static frame: Kottler's energy, E^2 / g_0 = F (1 + w_t^2) + w_r^2 / g_0, under the barrier F (1 + L^2 / r^2), L =
    // r w_t, at its highest out to that radius, F the well. They never reach the radius past which space would carry
    // them
    let bound = 0
    const lift = step.holeLift
    if (lift > 0) {
      const unit = step.holeDepth / step.focal
      const rs = step.holeRadius * unit * step.holeMass / SHADOW_RADII
      const light = fieldLight(step) * unit
      const turn = m.units.PHOTON_SPHERE + lift
      for (let i = 0, o = 0; i < particles; i++, o += RECORD) {
        if (!first[i] || !(records[o + 7] < 0)) continue
        const x = (records[o] - step.holeWorldX) / rs
        const y = (records[o + 1] - step.holeWorldY) / rs
        const z = (records[o + 2] - step.holeWorldZ) / rs
        const r = Math.hypot(x, y, z)
        const w = [records[o + 4] / light, records[o + 5] / light, records[o + 6] / light]
        const along = (x * w[0] + y * w[1] + z * w[2]) / r
        const well = m.units.holeWell(r, lift)
        const acrossSq = w[0] ** 2 + w[1] ** 2 + w[2] ** 2 - along * along
        let barrier = 0
        for (let k = 0; k <= 400; k++) {
          const out = r + (turn - r) * k / 400
          barrier = Math.max(barrier, m.units.holeWell(out, lift) * (1 + r * r * acrossSq / (out * out)))
        }
        if (r < turn && well * (1 + acrossSq) + along * along * turn / lift < barrier) bound++
      }
    }
    return { last, left, bound, span: frame.fieldSettle }
  }

  // Two holes where the step keeps the energy: at Relativity 0 and neither spinning
  const PAIRS = [
    { companionSize: 0.5, baseSpeed: 0.148, gravityFalloff: 4 }, { companionSize: 1, companionDistance: 4, baseSpeed: 0.5, gravityFalloff: 4 },
    { ...CORNER, companionSize: 1, baseSpeed: 0.3 }, { companionSize: 0.3, companionTilt: 60, baseSpeed: 1, gravityFalloff: 12 },
    { companionSize: 1, companionDistance: 2.2, baseSpeed: 0.148, gravityFalloff: 2 }
  ].map(settings => ({ ...settings, gravityRelativity: 0 }))
  // The same where the step moves a body by the two holes' static metric: Pull Falloff 2, Relativity 1
  const METRIC_PAIRS = [
    { companionSize: 1, companionDistance: 2.2, baseSpeed: 0.148, gravityFalloff: 2 }, { companionSize: 0.5, companionDistance: 2, baseSpeed: 0.148, gravityFalloff: 2 },
    { companionSize: 1, companionDistance: 4, baseSpeed: 0.5, gravityFalloff: 2 }
  ]
  // The same where a hole spins, at Frame Drag 1 and Drag Falloff 0, on that metric with each hole's own field Kerr's
  const SPUN_PAIRS = [
    { ...METRIC_PAIRS[0], blackHoleSpin: 0.9 }, { ...METRIC_PAIRS[0], blackHoleSpin: 0.6, companionOwnSpin: 0.9, companionSpinTilt: 60 },
    { ...METRIC_PAIRS[1], companionOwnSpin: 0.998 }
  ]
  // Each hole's spin as the step is handed it, chi along its axis (stepSpace's spinFirst and spinSecond)
  const spinsOf = step => [[step.spinRight, -step.spinUp, -step.spinToward], [step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward]]
  // The floors of the step's metric of two holes of these `sizes` (stepSpace's pairSizes): each hole's capture
  // radius, and no nearer than PAIR_FLOOR of its horizon
  const floorsOf = (step, unit, sizes) => [step.captureRadius, step.companionCapture].map((capture, k) =>
    Math.max(capture * unit, m.units.PAIR_FLOOR * sizes[k] * m.units.horizonRadius(Math.hypot(...spinsOf(step)[k]))))

  law('With a second hole, where the step keeps the energy (Relativity 0, or the two holes\' metric at Pull Falloff 2 and Relativity 1, where a hole spins at Frame Drag 1 and Drag Falloff 0 too), the newborn\'s past is SETTLE_CROSSINGS crossings of the field\'s sphere under both holes\' potential, and never more than the falls; where it does not, the falls', t => {
    for (const settings of [...PAIRS, ...METRIC_PAIRS, ...SPUN_PAIRS]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const step = scene.frame.step
      const falls = fallsOf(step, scene.frame.spawnRadius)
      const across = pairCrossings(step, scene.frame.spawnRadius, scene.frame.speedVariance)
      t.below(`${JSON.stringify(settings)}: the crossings under both holes' potential, steps, against the falls' ${falls.toPrecision(4)}`, across, falls)
      t.near(`${JSON.stringify(settings)}: the steps of their past, ${across.toFixed(0)} by the crossings`, scene.frame.fieldSettle, across, 1)
    }
    // Relativity's term and a spin's push, each with the angular momentum about its own hole, add to no potential round
    // two: off nature's knobs the past is the falls
    for (const [base, extra] of [[PAIRS[0], { gravityRelativity: 1 }], [METRIC_PAIRS[0], { gravityRelativity: 0.5 }],
      [SPUN_PAIRS[0], { frameDrag: 2 }], [SPUN_PAIRS[1], { frameDragFalloff: 1 }], [PAIRS[4], { blackHoleSpin: 0.5 }]]) {
      const settings = { ...base, ...extra }
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      t.near(`the steps of their past with ${JSON.stringify(extra)}, the falls`, scene.frame.fieldSettle, fallsOf(scene.frame.step, scene.frame.spawnRadius), 1)
    }
  })

  const KEPT_PAIRS = [...PAIRS.filter(pair => pair.blackHoleSize !== CORNER.blackHoleSize), ...METRIC_PAIRS, ...SPUN_PAIRS]
  law('With a second hole where the step keeps the energy, every first particle is made anew within the crossings\' span, on the step\'s model at its own pieces, 1 500 particles of each scene, a spinning pair\'s among them', goneCases(KEPT_PAIRS), firstGone, (t, parts) => {
    for (const settings of KEPT_PAIRS) {
      const { last, left, span } = goneAt(KEPT_PAIRS, parts, settings)
      t.is(`${JSON.stringify(settings)}: the first particles left after the span of ${span} steps`, left, 0)
      t.below('the share of the span at which the last was made anew', last / span, 1)
    }
  })

  law('Near either hole alone the two holes\' static metric is the step\'s own law there, Schwarzschild\'s geodesic by the body\'s own clock: -G M / r^2 (1 + 3 L^2 / (c^2 r^2)) along the radius, within a millionth', t => {
    const { pairMotion, pairRow } = m.pair_metric
    const light = 20
    const size = 2
    const holes = pairRow({ first: [0, 0, 0], second: [1e9, 0, 0], sizes: [size, 1e-9], floors: [2.1, 1e-9] }, light)
    const out = [0, 0, 0, 0]
    let off = 0
    for (const [x, y, z] of [[3, 0, 0], [0, 5, 1], [-7, 2, -4], [20, -30, 9]]) {
      for (const [vx, vy, vz] of [[0, 0, 0], [4, 1, 0], [0, 9, -3], [-25, 6, 11]]) {
        pairMotion(holes, [x, y, z, vx, vy, vz], out)
        const r = Math.hypot(x, y, z)
        const momentumSq = (y * vz - z * vy) ** 2 + (z * vx - x * vz) ** 2 + (x * vy - y * vx) ** 2
        const pull = light * light * size / 2 / (r * r) * (1 + 3 * momentumSq / (light * light * r * r)) / r
        off = Math.max(off, Math.hypot(out[0] + x * pull, out[1] + y * pull, out[2] + z * pull) / (pull * r))
      }
    }
    t.below('how far the metric\'s acceleration is from the step\'s one-hole law, as a share of it', off, 1e-6)
  })

  law('Round two still holes at Pull Falloff 2 and Relativity 1 the step keeps a body\'s energy on their static metric: on the step\'s model, over 40 steps of a close pair\'s first particles, E^2 moves as the square of the pieces, 8 times less and more at pieces 4 times finer (16 for a scheme of the second order, 4 for the first)', t => {
    const medians = stillEnergy(METRIC_PAIRS[0])
    t.above(`the median of the most each body's E^2 moved at the step's own pieces, ${medians[0].toExponential(2)}, over its median at pieces 4 times finer`, medians[0] / medians[1], 8)
  })

  law('Round two still holes where one spins, at Pull Falloff 2, Relativity 1, Frame Drag 1 and Drag Falloff 0, the step keeps a body\'s energy on their stationary metric, each hole\'s own field Kerr\'s: on the step\'s model, over 40 steps of a close pair\'s first particles, E^2 moves as the square of the pieces, 8 times less and more at pieces 4 times finer, the main hole spinning, both, and the second alone', SPUN_PAIRS, (t, settings) => {
    const medians = stillEnergy(settings)
    t.above(`${JSON.stringify(settings)}: the median of the most each body's E^2 moved at the step's own pieces, ${medians[0].toExponential(2)}, over its median at pieces 4 times finer`, medians[0] / medians[1], 8)
  })

  // The median over a close still pair's first particles at `settings` of the most each one's E^2 moved over 40 steps
  // on the step's model, at its own pieces and at pieces 4 times finer
  function stillEnergy (pairSettings) {
    const settings = { ...pairSettings, numParticles: 1500 }
    const { scene, input } = sceneOf(m, settings)
    scene.advance(0, input, false)
    const frame = scene.frame
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const [main, second] = holesOf(step)
    const pair = {
      first: main.at, second: second.at, sizes: [main, second].map(hole => 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)),
      spins: spinsOf(step)
    }
    pair.floors = floorsOf(step, unit, pair.sizes)
    const speed = new Float32Array(3)
    const medians = []
    for (const fine of [1, 4]) {
      const records = new Float64Array(1500 * RECORD)
      for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
        bornSpeed(step, frame.field, i, speed, 0)
        records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
      }
      const row = m.pair_metric.pairRow(pair, light)
      const energy = o => m.pair_metric.pairEnergySq(row, [records[o], records[o + 1], records[o + 2], records[o + 4], records[o + 5], records[o + 6]])
      const first = Array.from({ length: 1500 }, (_, i) => energy(i * RECORD))
      const alive = new Uint8Array(1500).fill(1)
      const moved = new Float64Array(1500)
      const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { fine, past: true })
      for (let s = 0; s < 40; s++) {
        model.run(records, 1500, 1, SETTLE_SCALE, s)
        for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
          if (alive[i] && records[o + 2] === step.farZ && records[o + 4] === 0 && records[o + 5] === 0) alive[i] = 0
          if (alive[i]) moved[i] = Math.max(moved[i], Math.abs(energy(o) - first[i]))
        }
      }
      medians.push(Array.from(moved).sort((a, b) => a - b)[750])
    }
    return medians
  }

  // Round a spin, Kerr's field in Boyer and Lindquist's r changes over what is left of the way to the horizon: a body's
  // turn about the axis grows as 1 / Delta, and E is there a small difference of terms that grow as its speed squared,
  // 5 to 35 c by its own clock in the ergosphere of 0.998.
  // - A piece bounded by FIELD_PIECE of the distance from the hole's centre would span the whole gap there: a fall into
  //   a companion of 0.998 ends a step of the past 2 rooms from its geodesic, E^2 5.8 off, and bodies needing more
  //   pieces than FIELD_STEPS are rushed, 169 off at every fineness. So the bound is the room (fieldRoom), with
  //   FIELD_STEPS 128 (at 96 one step in 60 000 of the 0.998 pair's is rushed).
  // - That speed is nearly all the whirl, space's own velocity times dt / dtau: with it in the speed the room bounds,
  //   the pieces follow the whirl round as chords (19, 27 and 21 rounds a step near a hole, up to 324, 367 and 465, E^2
  //   moving 0.045, 0.14 and 0.41). So the step keeps w, the speed beside space's own, and rides space's velocity where
  //   a piece opens as a rigid motion (pairWhirled): 16, 22 and 18 rounds, up to 109, 103 and 304, E^2 moving 0.018,
  //   0.016 and 0.019, a step ending within 0.045, 0.009 and 0.035 of its room of the geodesic (with the whirl in the
  //   speed, 0.046, 0.031 and 0.19).
  law('Near a spinning hole of a pair the step\'s pieces carry a body no farther than FIELD_PIECE of its room, its distance from the horizon (fieldRoom), and a frame takes them all: on the step\'s model over 40 steps of a close pair\'s first particles, the main hole spinning at 0.9, both with the second\'s axis tilted, and the second alone at 0.998, no step takes its last piece past its bound, every step that ends within 3 horizon radii of a hole ends within a quarter of its room of where the metric\'s geodesic, followed by RK4 from where the step started, puts it; and over the bodies that came within 1.5 horizon radii of a spinning hole, the most any one\'s E^2 moved falls 8 times or more at pieces 4 times finer (16 for a scheme of the second order; a piece rushed past its bound moves no less). The whirl, space\'s own velocity, is ridden whole and asks no pieces of its own: that E^2 moves by under 0.03 at the step\'s own pieces, and a step that ends within 3 horizon radii of a hole takes under 25 rounds of the loop on average', SPUN_PAIRS, (t, settings) => {
    const { placeOff, most, rushed, rounds } = nearSpin(settings)
    t.is(`${JSON.stringify(settings)}: the steps whose last piece ran past its bound`, rushed, 0)
    t.below('the farthest a step ended from the geodesic, as a share of its room', placeOff, 0.25)
    t.above(`the most a body near a spin's horizon moved its E^2 at the step's own pieces, ${most[0].toExponential(2)}, over the most at pieces 4 times finer`, most[0] / most[1], 8)
    t.below('the most a body near a spin\'s horizon moved its E^2 at the step\'s own pieces', most[0], 0.03)
    t.below('the rounds a step that ends within 3 horizon radii of a hole took on average', rounds, 25)
  })

  // The same bound round a pair whose holes move: the step's model over 60 frames of 1 500 particles against the moving
  // holes' geodesic by RK4, the pair laid where it stands at each of 2 000 moments of the frame (pairAt). The geodesic
  // must carry dt / dtau by its own rate (pairMotionTimed), not take its root anew from u at each part: beside a hole
  // moving at 0.21 c -g_00 is below 0 along its motion out to 1.066 r_s, where a velocity by its own clock has two
  // clocks, and a body that falls past where they meet is on the one pairMotion does not take. Rooted anew, the
  // geodesic runs 0.57, 0.27 and 0.24 of the room off the step's path at any fineness, while the step ends within
  // 0.0007 of its room of its own law followed by RK4 (w and pairWhirled). Which turn the ride takes is the scheme's
  // choice (step_space_whirl.ts): half the curl of -b, the boosted space's, in place of Kerr's omega moves the worst
  // only 0.566 to 0.565. With the clock carried: 0.012, 0.018 and 0.0077
  law('Near a hole of a pair that moves the step\'s pieces end where the metric\'s geodesic does: on the step\'s model over 60 frames of a pair\'s first 1 500 particles, every step that ends within 3 horizon radii of a hole ends within a quarter of its room of where the geodesic of the moving holes, followed by RK4 from where the step started with its dt / dtau carried along it, puts it, round the close pair (Size 1, Distance 2.2), the same with both spinning at 0.9, and Size 0.7', [
    { companionSize: 1, companionDistance: 2.2 },
    { companionSize: 1, companionDistance: 2.2, blackHoleSpin: 0.9, companionOwnSpin: 0.9 },
    { companionSize: 0.7 }
  ], (t, settings) => {
    const count = 1500
    const PARTS = 1000
    const P = m.pair_metric
    const { scene, input } = sceneOf(m, { ...settings, numParticles: count })
    scene.advance(0, input, false)
    let frame = scene.frame
    const records = new Float64Array(count * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < count; i++, o += RECORD) {
      bornSpeed(frame.step, frame.field, i, speed, 0)
      records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
    }
    const alive = new Uint8Array(count).fill(1)
    const stateOf = (rec, o) => [rec[o], rec[o + 1], rec[o + 2], rec[o + 4], rec[o + 5], rec[o + 6]]
    const away = (y, p) => Math.hypot(y[0] - p[0], y[1] - p[1], y[2] - p[2])
    const out = new Float64Array(5)
    let worst = 0
    let ends = 0
    for (let s = 0; s < 60; s++) {
      scene.advance(1 / 60, input)
      frame = scene.frame
      const step = frame.step
      const unit = step.holeDepth / step.focal
      const light = fieldLight(step) * unit
      const edge = edgePull(step)
      const radius = step.holeRadius * unit
      const shadows = [radius * step.holeMass, step.companionRadius * unit]
      const sizes = shadows.map(S => 2 * edge * unit * (radius / S) * S * S / (light * light))
      const spins = [[step.spinRight, -step.spinUp, -step.spinToward], [step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward]]
      const horizons = sizes.map((size, k) => size * m.units.horizonRadius(Math.hypot(...spins[k])))
      const floors = [step.captureRadius, step.companionCapture].map((capture, k) => Math.max(capture * unit, m.units.PAIR_FLOOR * horizons[k]))
      const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
      const second = [step.companionWorldX, step.companionWorldY, step.companionWorldZ]
      const speeds = [[step.holeVelX, step.holeVelY, step.holeVelZ], [step.companionVelX, step.companionVelY, step.companionVelZ]]
      // The pair's row at each moment the RK4 asks, from the frame's start (before 1) to its end (before 0)
      const rows = []
      const places = []
      for (let k = 0; k <= 2 * PARTS; k++) {
        const placed = P.pairAt(hole, second, speeds[0], speeds[1], shadows, 1, 1 - k / (2 * PARTS))
        rows.push(P.pairRow({ ...placed, sizes, floors, spins }, light))
        places.push([placed.first, placed.second])
      }
      // Its place, velocity by its own clock and dt / dtau, by the far camera's time
      const rate = (y, k) => {
        P.pairMotionTimed(rows[k], y, y[6], out)
        const pace = 1 / y[6]
        return [y[3] * pace, y[4] * pace, y[5] * pace, out[0] * pace, out[1] * pace, out[2] * pace, out[4] * pace]
      }
      // The geodesic from y over the frame, starting on the clock the step takes (pairMotion's, on the root the
      // record's word names); null where it nears a horizon within a fiftieth of it
      const geodesic = (start, root) => {
        P.pairMotion(rows[0], start, out, root)
        let y = [...start, 1 / out[3]]
        const h = 1 / PARTS
        for (let i = 0; i < PARTS; i++) {
          const k1 = rate(y, 2 * i)
          const k2 = rate(y.map((v, j) => v + 0.5 * h * k1[j]), 2 * i + 1)
          const k3 = rate(y.map((v, j) => v + 0.5 * h * k2[j]), 2 * i + 1)
          const k4 = rate(y.map((v, j) => v + h * k3[j]), 2 * i + 2)
          y = y.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
          const [p1, p2] = places[2 * i + 2]
          if (Math.min(away(y, p1) - horizons[0], away(y, p2) - horizons[1]) < 0.02 * Math.min(...horizons)) return null
        }
        return y
      }
      const [e1, e2] = places[2 * PARTS]
      const before = records.slice()
      const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance })
      model.run(records, count, 1, 1, s, { born: i => { alive[i] = 0 } })
      for (let i = 0, o = 0; i < count; i++, o += RECORD) {
        const y = stateOf(records, o)
        if (!alive[i]) { alive[i] = 1; continue }
        const near = Math.min(away(y, e1) / horizons[0], away(y, e2) / horizons[1])
        if (near > 3 || near < m.units.PAIR_FLOOR) continue
        const start = stateOf(before, o)
        if (Math.min(away(start, places[0][0]) / horizons[0], away(start, places[0][1]) / horizons[1]) < m.units.PAIR_FLOOR) continue
        const exact = geodesic(start, before[o + 7] >= ROOT_WORD ? -1 : 0)
        if (!exact) continue
        ends++
        worst = Math.max(worst, Math.hypot(y[0] - exact[0], y[1] - exact[1], y[2] - exact[2]) / Math.min(away(exact, e1) - horizons[0], away(exact, e2) - horizons[1]))
      }
    }
    t.above(`${JSON.stringify(settings)}: the steps that ended within 3 horizon radii of a hole`, ends, 100)
    t.below('the farthest a step ended from the moving holes\' geodesic, as a share of its room', worst, 0.25)
  })

  // Beside a hole moving at 0.21 c -g_00 is below 0 along its motion out to 1.066 r_s, where one velocity by a body's
  // own clock has two clocks, and a body that falls past where they meet is on the other. Within a frame the step keeps
  // w, whose clock has one; the record keeps u and the root's word beside it (alphaOf of step_expansion.ts), read off
  // -U_0 where the frame ends, and the next frame makes w of u on that root (pairRoot of step_pair.ts). The pair the
  // frame ended at is the one the next opens at, so the two w differ by rounding alone. Round the spinning pair its
  // spins are held (Precession 0): a spin that precesses turns the axis of the metric the next frame opens in, where
  // the record keeps u, as nature keeps the 4-velocity, and w is the metric's own
  law('Near a hole of a pair that moves a body keeps its clock\'s root from one frame to the next: on the step\'s model over 60 frames of a pair\'s first 1 500 particles, every frame that opens counting a body\'s speed beside space\'s own opens with the w the frame before ended with, within a thousandth of it (of light\'s speed at least), round the close pair (Size 1, Distance 2.2), the same with both spinning at 0.9 (Precession 0), and Size 0.7; and some open on the root a body come from outside is not on', [
    { companionSize: 1, companionDistance: 2.2 },
    { companionSize: 1, companionDistance: 2.2, blackHoleSpin: 0.9, companionOwnSpin: 0.9, companionPrecession: 0 },
    { companionSize: 0.7 }
  ], (t, settings) => {
    const count = 1500
    const { scene, input } = sceneOf(m, { ...settings, numParticles: count })
    scene.advance(0, input, false)
    let frame = scene.frame
    const records = new Float64Array(count * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < count; i++, o += RECORD) {
      bornSpeed(frame.step, frame.field, i, speed, 0)
      records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
    }
    // The w each one ended the frame before with, whether it did, and whether its record named the other root
    const ended = new Float64Array(3 * count)
    const has = new Uint8Array(count)
    const word = new Uint8Array(count)
    let [opened, other, worst] = [0, 0, 0]
    // A frame after one whose holes stood (the past's, and the scene's first, whose holes move at no speed: a cut)
    // makes each body's momentum of the still field as the pair sets off, as the card does on s_pairStood. Its w is
    // then not the one the still frame ended with and is not read against it: round the spinning pair, whose still
    // field whirls, that reads 0.33 off
    let stood = true
    for (let s = 0; s < 60; s++) {
      scene.advance(1 / 60, input)
      frame = scene.frame
      const step = frame.step
      const light = fieldLight(step) * step.holeDepth / step.focal
      for (let i = 0, o = 0; i < count; i++, o += RECORD) word[i] = records[o + 7] >= ROOT_WORD ? 1 : 0
      const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance })
      const afterStill = stood
      stood = [step.holeVelX, step.holeVelY, step.holeVelZ, step.companionVelX, step.companionVelY, step.companionVelZ].every(v => v === 0)
      model.run(records, count, 1, 1, s, {
        newbornFrom: afterStill ? 0 : Infinity,
        born: i => { has[i] = 0 },
        whirls: (i, open, end) => {
          if (open && has[i] && !afterStill) {
            const before = ended.subarray(3 * i, 3 * i + 3)
            opened++
            other += word[i]
            worst = Math.max(worst, Math.hypot(open[0] - before[0], open[1] - before[1], open[2] - before[2]) / Math.max(Math.hypot(...before), light))
          }
          has[i] = end ? 1 : 0
          if (end) ended.set(end, 3 * i)
        }
      })
    }
    t.above(`${JSON.stringify(settings)}: the frames that opened counting a body's speed beside space's own`, opened, 1000)
    t.above('of them, those that opened on the root a body come from outside is not on', other, 0)
    t.below('the farthest such a frame opened from the w the frame before ended with, as a share of it', worst, 1e-3)
  })
  // On the step's model over 40 steps of a still close pair's first particles at `settings`: how many steps took
  // their last piece past its bound at the step's own pieces; the farthest a step ending within 3 horizon radii of
  // a hole ended from the geodesic followed by RK4 from its start (pairMotion, the far camera's time in 1 000
  // parts), as a share of the room there; the rounds of the loop such a step took on average; and at the step's own
  // pieces and at pieces 4 times finer the most E^2 moved of a body that came within 1.5 horizon radii of a
  // spinning hole
  function nearSpin (pairSettings) {
    const settings = { ...pairSettings, numParticles: 1500 }
    const { scene, input } = sceneOf(m, settings)
    scene.advance(0, input, false)
    const frame = scene.frame
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const holes = holesOf(step)
    const spins = spinsOf(step).map(spin => Math.hypot(...spin))
    const sizes = holes.map(hole => 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light))
    const horizons = sizes.map((size, k) => size * m.units.horizonRadius(spins[k]))
    const row = m.pair_metric.pairRow({
      first: holes[0].at, second: holes[1].at, sizes, floors: floorsOf(step, unit, sizes), spins: spinsOf(step)
    }, light)
    const away = (y, k) => Math.hypot(y[0] - holes[k].at[0], y[1] - holes[k].at[1], y[2] - holes[k].at[2])
    const room = y => Math.min(away(y, 0) - horizons[0], away(y, 1) - horizons[1])
    const out = new Float64Array(4)
    const rate = y => {
      m.pair_metric.pairMotion(row, y, out)
      return [y[3] * out[3], y[4] * out[3], y[5] * out[3], out[0] * out[3], out[1] * out[3], out[2] * out[3]]
    }
    // The geodesic from y over a step, or null where it nears a horizon within a fiftieth of it
    const geodesic = y => {
      const h = SETTLE_SCALE / 1000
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
    const stateOf = (records, o) => [records[o], records[o + 1], records[o + 2], records[o + 4], records[o + 5], records[o + 6]]
    const speed = new Float32Array(3)
    let placeOff = 0
    let rushed = 0
    let ends = 0
    let rounds = 0
    const took = new Int32Array(1500)
    const most = []
    let near = null
    for (const fine of [1, 4]) {
      const records = new Float64Array(1500 * RECORD)
      for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
        bornSpeed(step, frame.field, i, speed, 0)
        records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
      }
      const first = Array.from({ length: 1500 }, (_, i) => m.pair_metric.pairEnergySq(row, stateOf(records, i * RECORD)))
      const alive = new Uint8Array(1500).fill(1)
      const moved = new Float64Array(1500)
      const nearest = new Float64Array(1500).fill(Infinity)
      const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { fine, past: true })
      for (let s = 0; s < 40; s++) {
        const before = fine === 1 ? records.slice() : null
        model.run(records, 1500, 1, SETTLE_SCALE, s, { born: i => { alive[i] = 0 }, rushes: () => { if (fine === 1) rushed++ }, took: (i, n) => { took[i] = n } })
        for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
          if (!alive[i]) continue
          const y = stateOf(records, o)
          for (let k = 0; k < 2; k++) if (spins[k] > 0) nearest[i] = Math.min(nearest[i], away(y, k) / horizons[k])
          // Inside PAIR_FLOOR of a horizon, where the metric is held, a body moves by that hole's own law, whose energy
          // is that hole's alone, not the metric's
          if (Math.min(away(y, 0) / horizons[0], away(y, 1) / horizons[1]) < m.units.PAIR_FLOOR) alive[i] = 0
          if (!alive[i]) continue
          moved[i] = Math.max(moved[i], Math.abs(m.pair_metric.pairEnergySq(row, y) - first[i]))
          if (!before || Math.min(away(y, 0) / horizons[0], away(y, 1) / horizons[1]) > 3) continue
          ends++
          rounds += took[i]
          const exact = geodesic(stateOf(before, o))
          if (exact) placeOff = Math.max(placeOff, Math.hypot(y[0] - exact[0], y[1] - exact[1], y[2] - exact[2]) / room(exact))
        }
      }
      near ??= nearest.map(n => n < 1.5)
      most.push(Math.max(...Array.from(moved).filter((_, i) => near[i])))
    }
    return { placeOff, most, rushed, rounds: rounds / Math.max(ends, 1) }
  }

  // Round a lone spinning hole the step takes the hole's turn of a piece whole, a turn of place and speed about its
  // axis, so the turn asks no pieces of its own: only its rate, which grows as 1 / Delta toward the horizon, has to be
  // summed over the piece, and a far camera's time grows there the same way. Read at one place, where the piece's clock
  // is read, the two leave the turn a far camera sees as smooth as nature has it (summed from the piece's two ends
  // beside a clock read at its middle, the two rules' errors add: a quarter of the square of the share of its room a
  // piece crosses, in the turn's rate). The far time is taken in s through the pace's slope (ownSpan); the room bounds
  // the move along the radius, and across it the geometric mean of room and distance does: 19.4 and 24.5 rounds a step
  // near the hole on average, up to 31 and 37, for 0.0129 and 0.0083 of the room. With the distance across the radius
  // instead, 18.9 and 24.3 for 0.024 and 0.014: a chord across the radius leaves the sphere by (chord)^2 / 8 r, which
  // near the horizon is the room's own size
  law('Near a lone spinning hole the step takes the turn of space whole, at its rate where the piece\'s clock is read, and bounds the body\'s own motion by the room along the radius and by the geometric mean of room and distance any way: on the step\'s model over 40 steps of the past of the flight\'s first particles round Spin 0.9 and 0.998, no step takes its last piece past its bound; every step that ends within 3 horizon radii of the hole ends within a fiftieth of its room of where the same step ends at pieces 32 times finer, the precision the turn\'s speed bounded by the room gave, and 8 times nearer or more at pieces 4 times finer (16 for a scheme of the second order); and such a step takes under 30 rounds of the loop on average', t => {
    for (const spin of [0.9, 0.998]) {
      const { off, rushed, rounds } = loneOf(spin)
      t.is(`Spin ${spin}: the steps whose last piece ran past its bound`, rushed, 0)
      t.below('the farthest a step ended from where pieces 32 times finer end it, as a share of its room', off[0], 0.02)
      t.above(`that, ${off[0].toExponential(2)}, over the farthest at pieces 4 times finer`, off[0] / off[1], 8)
      t.below('the rounds a step that ends near the hole took on average', rounds, 30)
    }
  })

  // By the far camera's clock a body crawls to where a horizon takes it (1.001 of its radius), its room shrinking by a
  // share in equal times: pieces a tenth of the room long take a step of the past round Spin 0.9 up to 157 rounds (88
  // round 0.998). Taken in s through the pace's slope, the tortoise radius's law, the far time asks no room of the
  // clock: up to 31 and 37
  law('Near a lone spinning hole no step of the past takes more rounds of the loop than FIELD_STEPS, a sixth of what it may take: on the step\'s model over 40 steps of the past of the flight\'s first particles round Spin 0.9 and 0.998, the steps that end within 3 horizon radii of the hole', t => {
    for (const spin of [0.9, 0.998]) t.below(`Spin ${spin}: the most rounds one took`, loneOf(spin).most, m.step_laws.FIELD_STEPS + 1)
  })

  // nearLone's readings, kept by the spin: two laws read them
  const lone = new Map()
  const loneOf = spin => {
    if (!lone.has(spin)) lone.set(spin, nearLone(spin))
    return lone.get(spin)
  }

  // On the step's model over 40 steps of the past of the flight's first particles round a lone hole of `spin`: at
  // the step's own pieces and at pieces 4 times finer, the farthest a step that ended within 3 horizon radii ended
  // from the same step at pieces 32 times finer, as a share of the room there; how many steps took their last piece
  // past its bound; and the rounds such a step's loop ran, on average and at most
  function nearLone (spin) {
    const { scene, input } = sceneOf(m, { blackHoleSpin: spin, fieldOrbit: 0, numParticles: 1500 })
    scene.advance(0, input, false)
    const { frame } = scene
    const field = frame.field
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
    const horizon = step.holeRadius * step.holeMass * unit / SHADOW_RADII * m.units.horizonRadius(spin)
    const awayOf = (records, o) => Math.hypot(records[o] - hole[0], records[o + 1] - hole[1], records[o + 2] - hole[2])
    const records = new Float64Array(1500 * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
      bornSpeed(step, field, i, speed, 0)
      records.set([field.x[i], field.y[i], field.z[i], field.speedMultiplier[i], speed[0], speed[1], speed[2], field.alpha[i]], o)
    }
    const about = { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }
    const [own, finer, finest] = [1, 4, 32].map(fine => stepModel(m, step, about, { fine }))
    const off = [0, 0]
    let rushed = 0
    let rounds = 0
    let near = 0
    let most = 0
    const alive = new Uint8Array(1500).fill(1)
    const took = new Int32Array(1500)
    for (let s = 0; s < 40; s++) {
      const exact = records.slice()
      const fourth = records.slice()
      const gone = new Uint8Array(1500)
      finest.run(exact, 1500, 1, SETTLE_SCALE, s, { born: i => { gone[i] = 1 } })
      finer.run(fourth, 1500, 1, SETTLE_SCALE, s, { born: i => { gone[i] = 1 } })
      own.run(records, 1500, 1, SETTLE_SCALE, s, { born: i => { alive[i] = 0 }, rushes: i => { if (alive[i]) rushed++ }, took: (i, n) => { took[i] = n } })
      for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
        if (!alive[i] || gone[i]) continue
        const away = awayOf(exact, o)
        if (away > 3 * horizon) continue
        const room = away - horizon
        off[0] = Math.max(off[0], Math.hypot(records[o] - exact[o], records[o + 1] - exact[o + 1], records[o + 2] - exact[o + 2]) / room)
        off[1] = Math.max(off[1], Math.hypot(fourth[o] - exact[o], fourth[o + 1] - exact[o + 1], fourth[o + 2] - exact[o + 2]) / room)
        rounds += took[i]
        most = Math.max(most, took[i])
        near++
      }
    }
    return { off, rushed, rounds: rounds / near, most }
  }

  // A hole's metric has no meaning inside r_s, so the step reads it no nearer than PAIR_FLOOR of a hole's size
  // (units.ts), also where no horizon takes (Event Horizon 0, capture radius 0). Read at the capture radius alone it
  // throws a body let go 4 r_s from a hole to 84 c, 45 000 c and NaN; read as near as a horizon takes (leastCapture,
  // 1.001 of the size), to 1e7 and 1e10 c. Nature takes such a body at r_s; held, the pull at PAIR_FLOOR of the size
  // carries it through the sphere at 2.1 to 4.3 c by its own clock. The bound of ten is one no read inside r_s stays
  // under
  law('Round a close pair at Pull Falloff 2 and Relativity 1 with Event Horizon 0 and no Redshift, where no horizon takes, the step reads each hole\'s metric no nearer than PAIR_FLOOR of its size: on the step\'s model a body let go at rest 4 r_s from either hole, through it and 0.3 and 1 r_s aside, keeps every number of its record finite and its own speed under 10 c over 120 frames', t => {
    const { scene, input } = sceneOf(m, { ...METRIC_PAIRS[0], horizonScale: 0, gravityRedshift: 0, numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    t.is('the capture radii at Event Horizon 0', step.captureRadius + step.companionCapture, 0)
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance })
    for (const [k, hole] of holesOf(step).entries()) {
      const rs = 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)
      for (const aside of [0, 0.3, 1]) {
        const record = new Float64Array(RECORD)
        record.set([hole.at[0] + aside * rs, hole.at[1], hole.at[2] + 4 * rs, 1, 0, 0, 0, 1])
        let fastest = 0
        let finite = true
        for (let f = 0; f < 120; f++) {
          model.run(record, 1, 1, 1, f)
          finite = finite && record.every(Number.isFinite)
          fastest = Math.max(fastest, Math.hypot(record[4], record[5], record[6]) / light)
        }
        const what = `let go 4 r_s from the hole ${k === 0 ? 'main' : 'second'}, ${aside} r_s aside`
        t.is(`${what}: every number finite`, finite, true)
        t.below(`${what}: its fastest own speed, c`, fastest, 10)
      }
    }
  })

  // Inside PAIR_FLOOR of a horizon of a still pair a body moves by that hole's own law (pairOwnFloor), whose geodesic
  // slows it to nothing by the far camera's clock: dt / dr = E / ((1 - r_s / r) sqrt(E^2 - 1 + r_s / r)) with E^2 = 1 -
  // 1 / 4 for a fall from rest 4 r_s out, summed here over even steps of ln(r - r_s). The other hole, 10 r_s away,
  // slows that clock a twentieth more, which the frame allowed holds. The metric held as it stands at the floor crosses
  // it in 1.25 frames, the geodesic in 6.15
  law('A fall into a hole of a still pair takes the far camera\'s time of the hole\'s own geodesic from PAIR_FLOOR of its horizon to where it is taken, within a frame: on the step\'s model round two holes 4 shadows apart at Pull Falloff 2 and Relativity 1, a body let go at rest 4 r_s from either on the side away from the other, counted in eighths of a frame', t => {
    const { scene, input } = sceneOf(m, { ...METRIC_PAIRS[2], numParticles: 100 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const holes = holesOf(step)
    const taken = [step.captureRadius, step.companionCapture].map(capture => capture * unit)
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance })
    const floor = m.units.PAIR_FLOOR
    for (const [k, hole] of holes.entries()) {
      const rs = 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)
      const other = holes[1 - k].at
      const apart = Math.hypot(hole.at[0] - other[0], hole.at[1] - other[1], hole.at[2] - other[2])
      const record = new Float64Array(RECORD)
      record.set([0, 1, 2].map(axis => hole.at[axis] + 4 * rs * (hole.at[axis] - other[axis]) / apart).concat([1, 0, 0, 0, 1]))
      const energySq = 1 - 1 / 4
      const from = Math.log(taken[k] / rs - 1)
      const to = Math.log(floor - 1)
      let law = 0
      for (let cell = 0; cell < 4000; cell++) {
        const room = Math.exp(from + (to - from) * (cell + 0.5) / 4000)
        law += (to - from) / 4000 * Math.sqrt(energySq) * (1 + room) / Math.sqrt(energySq - room / (1 + room))
      }
      let entered = -1
      let gone = -1
      for (let f = 0; f < 8 * 600 && gone < 0; f++) {
        model.run(record, 1, 1, 1 / 8, f, { born: () => { gone = f } })
        if (entered < 0 && (gone >= 0 || Math.hypot(record[0] - hole.at[0], record[1] - hole.at[1], record[2] - hole.at[2]) < floor * rs)) entered = f
      }
      t.above(`the hole ${k === 0 ? 'main' : 'second'}: the eighth of a frame it is taken in`, gone, 0)
      t.near(`the hole ${k === 0 ? 'main' : 'second'}: the frames from ${floor} of its horizon to where it is taken, ${(law * rs / light).toFixed(2)} by its own geodesic`, (gone - entered) / 8, law * rs / light, 1)
    }
  })

  // Inside PAIR_FLOOR of a horizon of a moving pair a body moves by that hole's own law in the hole's own frame
  // (step_space_pair.ts), its metric there Schwarzschild's boosted to its velocity: its geodesic slows it to nothing by
  // the far camera's clock, t = gamma (t' + beta . x' / c), t' the hole's own as above. The default pair (Size 1,
  // Distance 8, Orbit Speed 1) moves each hole at some 0.11 c, so each eighth of a frame is a frame of the scene of its
  // own, the pair where it stands then, and the body is let go at rest in the hole's frame, on the side away from the
  // other. The other hole slows that clock some 3% more, which the frame allowed holds. The metric held as it stands at
  // the floor crosses it in 1.375 frames, the geodesic in 6.19
  law('A fall into a hole of a moving pair takes the far camera\'s time of the hole\'s own boosted geodesic from PAIR_FLOOR of its horizon to where it is taken, within a frame: on the step\'s model round the default pair at Orbit Speed 1, a body let go at rest in either hole\'s own frame 4 r_s from it on the side away from the other, counted in eighths of a frame', t => {
    const floor = m.units.PAIR_FLOOR
    const { pairBoostBy, ownPlace, labPlace } = m.pair_metric
    for (const k of [0, 1]) {
      const { scene, input } = sceneOf(m, { companionSize: 1, numParticles: 100 })
      scene.advance(0, input, false)
      for (let f = 0; f < 16; f++) scene.advance(1 / 480, input)
      // The hole's place, velocity, size and capture radius where the frame ends, and the other's place
      const holeOf = step => {
        const unit = step.holeDepth / step.focal
        const light = fieldLight(step) * unit
        const [main, second] = holesOf(step)
        const hole = k === 0 ? main : second
        return {
          light, at: hole.at, other: (k === 0 ? second : main).at, rs: 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light),
          speed: k === 0 ? [step.holeVelX, step.holeVelY, step.holeVelZ] : [step.companionVelX, step.companionVelY, step.companionVelZ],
          taken: (k === 0 ? step.captureRadius : step.companionCapture) * unit
        }
      }
      const first = holeOf(scene.frame.step)
      const boost = pairBoostBy(first.speed, first.light, [0, 0, 0, 1])
      const apart = [0, 1, 2].map(c => first.at[c] - first.other[c])
      const out = ownPlace(apart, boost, [0, 0, 0])
      const away = Math.hypot(...out)
      const n = out.map(c => c / away)
      const start = labPlace(n.map(c => 4 * first.rs * c), boost, [0, 0, 0])
      // At rest in the hole's frame: u = gamma beta c dt' / dtau, dt' / dtau = 1 / sqrt(1 - 1 / 4) at 4 r_s
      const record = new Float64Array(RECORD)
      record.set([0, 1, 2].map(c => first.at[c] + start[c]).concat([1], first.speed.map(v => v * boost[3] / Math.sqrt(0.75)), [1]))
      const energySq = 1 - 1 / 4
      const from = Math.log(first.taken / first.rs - 1)
      const to = Math.log(floor - 1)
      let own = 0
      for (let cell = 0; cell < 4000; cell++) {
        const room = Math.exp(from + (to - from) * (cell + 0.5) / 4000)
        own += (to - from) / 4000 * Math.sqrt(energySq) * (1 + room) / Math.sqrt(energySq - room / (1 + room))
      }
      const beta = boost.slice(0, 3)
      const law = boost[3] * (own + (first.taken / first.rs - floor) * (beta[0] * n[0] + beta[1] * n[1] + beta[2] * n[2])) * first.rs / first.light
      let entered = -1
      let gone = -1
      for (let f = 0; f < 8 * 120 && gone < 0; f++) {
        scene.advance(1 / 480, input)
        const step = scene.frame.step
        stepModel(m, step, { spawnRadius: scene.frame.spawnRadius, speedVariance: scene.frame.speedVariance }).run(record, 1, 1, step.frameScale, f, { born: () => { gone = f } })
        const now = holeOf(step)
        const there = ownPlace([0, 1, 2].map(c => record[c] - now.at[c]), pairBoostBy(now.speed, now.light, [0, 0, 0, 1]), [0, 0, 0])
        if (entered < 0 && (gone >= 0 || Math.hypot(...there) < floor * now.rs)) entered = f
      }
      const name = k === 0 ? 'main' : 'second'
      t.above(`the hole ${name}, moving at ${Math.hypot(...beta).toFixed(3)} c: the eighth of a frame it is taken in`, gone, 0)
      t.near(`the hole ${name}: the frames from ${floor} of its horizon to where it is taken, ${law.toFixed(2)} by its own boosted geodesic`, (gone - entered) / 8, law, 1)
    }
  })

  // Inside PAIR_FLOOR of the horizon of a spinning hole of a pair a body moves by that hole's own Kerr law
  // (step_space_pair.ts), whose geodesic along the spin's axis (L = 0, Carter's Q = a^2 (1 - E^2), Sigma = r^2 + a^2
  // there) slows it to nothing by the far camera's clock: dt / dr = (r^2 + a^2)^(3/2) E / (Delta sqrt(E^2 (r^2 + a^2) -
  // Delta)), E^2 = Delta / (r^2 + a^2) where it is let go at rest, in r_s and r_s / c, summed here over even steps of
  // ln(r - r_+), Delta = (r - r_+)(r - r_-), to where its light is lost (leastCapture, its capture radius). Held at the
  // floor, the pair's metric takes it there 6.2 frames early at spin 0.3 and 13.5 at 0.998. The other hole, 10 r_s
  // away, slows that clock some twentieth more, which the frame allowed holds
  waiting('E31', 'A fall along the axis of a spinning hole of a still pair takes the far camera\'s time of Kerr\'s geodesic from PAIR_FLOOR of its horizon to where its light is lost, within a frame: on the step\'s model round two holes 4 shadows apart at Pull Falloff 2 and Relativity 1, the second spinning at 0.3 and 0.998, a body let go at rest 4 r_s from it along its axis, counted in eighths of a frame', t => {
    const floor = m.units.PAIR_FLOOR
    for (const spin of [0.3, 0.998]) {
      const { scene, input } = sceneOf(m, { ...METRIC_PAIRS[2], companionOwnSpin: spin, numParticles: 100 })
      scene.advance(0, input, false)
      const { frame } = scene
      const step = frame.step
      const unit = step.holeDepth / step.focal
      const light = fieldLight(step) * unit
      const [main, hole] = holesOf(step)
      const rs = 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light)
      const taken = step.companionCapture * unit / rs
      const turned = spinsOf(step)[1]
      const size = Math.hypot(...turned)
      // Along its axis on the side away from the other hole
      const toward = turned.reduce((sum, c, axis) => sum + c * (hole.at[axis] - main.at[axis]), 0) < 0 ? -1 : 1
      const axis = turned.map(c => toward * c / size)
      const record = new Float64Array(RECORD)
      record.set([0, 1, 2].map(c => hole.at[c] + 4 * rs * axis[c]).concat([1, 0, 0, 0, 1]))
      const a = 0.5 * size
      const outer = m.units.horizonRadius(size)
      const inner = 1 - outer
      const energy = Math.sqrt((16 - 4 + a * a) / (16 + a * a))
      const from = Math.log(taken - outer)
      const to = Math.log(floor * outer - outer)
      let law = 0
      for (let cell = 0; cell < 4000; cell++) {
        const r = outer + Math.exp(from + (to - from) * (cell + 0.5) / 4000)
        const wide = r * r + a * a
        law += (to - from) / 4000 * wide ** 1.5 * energy / ((r - inner) * Math.sqrt(energy * energy * wide - (r - outer) * (r - inner)))
      }
      const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance })
      let entered = -1
      let gone = -1
      for (let f = 0; f < 8 * 600 && gone < 0; f++) {
        model.run(record, 1, 1, 1 / 8, f, { born: () => { gone = f } })
        if (entered < 0 && (gone >= 0 || Math.hypot(record[0] - hole.at[0], record[1] - hole.at[1], record[2] - hole.at[2]) < floor * outer * rs)) entered = f
      }
      t.above(`spin ${spin}: the eighth of a frame it is taken in`, gone, 0)
      t.near(`spin ${spin}: the frames from ${floor} of its horizon to where it is taken, ${(law * rs / light).toFixed(2)} by Kerr's geodesic along its axis`, (gone - entered) / 8,
        law * rs / light, 1)
    }
  })

  // By the hole's own law inside the floor (step_space_pair.ts) a body there falls to where its light is lost or climbs
  // out: the slowest, a prograde fall at the floor's own circle, takes some 14 frames of the far camera's from the
  // floor along the axis. Held at the floor, Kerr's field keeps bodies circling where Kerr has no circle that holds: 5
  // of 1 500 first particles round a second hole spinning at 0.998 never made anew
  law('Inside the floor of a hole of a still pair spinning at 0.998 no body circles: on the step\'s model over 120 frames of 1 500 first particles of a close pair, the second hole spinning at 0.998, none stays within PAIR_FLOOR of a horizon for more than 60 frames on end', t => {
    const { scene, input } = sceneOf(m, { ...SPUN_PAIRS[2], numParticles: 1500 })
    scene.advance(0, input, false)
    const { frame } = scene
    const step = frame.step
    const unit = step.holeDepth / step.focal
    const light = fieldLight(step) * unit
    const holes = holesOf(step)
    const floors = holes.map((hole, k) => m.units.PAIR_FLOOR * 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light) *
      m.units.horizonRadius(Math.hypot(...spinsOf(step)[k])))
    const records = new Float64Array(1500 * RECORD)
    const speed = new Float32Array(3)
    for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
      bornSpeed(step, frame.field, i, speed, 0)
      records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
    }
    const model = stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance })
    const inside = new Int32Array(1500)
    let longest = 0
    let entered = 0
    for (let f = 0; f < 120; f++) {
      const born = new Uint8Array(1500)
      model.run(records, 1500, 1, 1, f, { born: i => { born[i] = 1 } })
      for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
        const within = !born[i] && holes.some((hole, k) => Math.hypot(records[o] - hole.at[0], records[o + 1] - hole.at[1], records[o + 2] - hole.at[2]) < floors[k])
        if (within && inside[i] === 0) entered++
        inside[i] = within ? inside[i] + 1 : 0
        longest = Math.max(longest, inside[i])
      }
    }
    t.above('first particles that came within a floor', entered, 0)
    t.below('the most frames one stayed within a floor on end', longest, 61)
  })

  // Outside PAIR_FLOOR of a horizon of a moving pair a body's light reads its motion in the hole's own frame (pairSeen
  // of step_light.ts and pair_metric.ts), where the observer at rest beside the hole is at rest: a radial fall from
  // rest 4 r_s out moves there at gamma v = E v / sqrt(1 - r_s / r), v = sqrt(1 - (1 - r_s / r) / E^2) by that
  // observer's clock, E^2 = 1 - 1 / 4, boosted with the hole into the camera's frame; the other hole's observer counts
  // it along its own radius as the step does. The coordinates' u less the hole's velocity reads gamma beta c (dt' /
  // dtau - 1) more along the hole's motion: 2.0 c at the floor, 0.08 c at 2 r_s. Lit at half of white at the brightest
  // the fall is seen, at a gamma of 2.2; at Beaming 0 the shift turns its colour alone, by its doublings, a channel a
  // level for each 255th of one
  waiting('E31', 'Outside the floor of a hole of a moving pair a falling body is seen shifted as its speed in the hole\'s own frame says, within a step of an 8-bit channel at Beaming 0 and 4: on the step\'s model round the default pair at Orbit Speed 1, a body let go at rest in either hole\'s own frame 4 r_s from it on the side away from the other, read each eighth of a frame from there to the floor along the straight line to the camera', t => {
    const floor = m.units.PAIR_FLOOR
    const { SCREEN_GAMMA, heldStill } = m.shift_light
    const { pairBoostBy, ownPlace, labPlace, labSpeedOf } = m.pair_metric
    const levels = kept => 255 * Math.min(kept, 1) ** (1 / SCREEN_GAMMA)
    // motionShift of step_light.ts: the doublings of a motion (u in light's speed) toward the eye
    const shiftOf = (motion, toEye) => {
      const uu = motion[0] * motion[0] + motion[1] * motion[1] + motion[2] * motion[2]
      const gamma = Math.sqrt(1 + uu)
      const along = motion[0] * toEye[0] + motion[1] * toEye[1] + motion[2] * toEye[2]
      if (along <= 0) return -Math.log2(gamma - along)
      return Math.log2((gamma + along) / (1 + Math.max(uu - along * along, 0)))
    }
    for (const k of [0, 1]) {
      const { scene, input } = sceneOf(m, { companionSize: 1, numParticles: 100 })
      scene.advance(0, input, false)
      for (let f = 0; f < 16; f++) scene.advance(1 / 480, input)
      // Each hole's place, velocity and size where the frame ends
      const holeOf = (step, h) => {
        const unit = step.holeDepth / step.focal
        const light = fieldLight(step) * unit
        const hole = holesOf(step)[h]
        return {
          light, at: hole.at, rs: 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light),
          speed: h === 0 ? [step.holeVelX, step.holeVelY, step.holeVelZ] : [step.companionVelX, step.companionVelY, step.companionVelZ]
        }
      }
      const first = holeOf(scene.frame.step, k)
      const boost = pairBoostBy(first.speed, first.light, [0, 0, 0, 1])
      const apart = [0, 1, 2].map(c => first.at[c] - holeOf(scene.frame.step, 1 - k).at[c])
      const out = ownPlace(apart, boost, [0, 0, 0])
      const n = out.map(c => c / Math.hypot(...out))
      const start = labPlace(n.map(c => 4 * first.rs * c), boost, [0, 0, 0])
      // At rest in the hole's frame: u = gamma beta c dt' / dtau, dt' / dtau = 1 / sqrt(1 - 1 / 4) at 4 r_s
      const record = new Float64Array(RECORD)
      record.set([0, 1, 2].map(c => first.at[c] + start[c]).concat([1], first.speed.map(v => v * boost[3] / Math.sqrt(0.75)), [1]))
      const energySq = 1 - 1 / 4
      const read = []
      let gone = false
      for (let f = 0; f < 8 * 120 && !gone; f++) {
        scene.advance(1 / 480, input)
        const step = scene.frame.step
        let motion = null
        stepModel(m, step, { spawnRadius: scene.frame.spawnRadius, speedVariance: scene.frame.speedVariance }).run(record, 1, 1, step.frameScale, f, {
          born: () => { gone = true },
          seen: (i, seen) => { motion = [...seen] }
        })
        if (gone) break
        const now = holeOf(step, k)
        const other = holeOf(step, 1 - k)
        const nowBoost = pairBoostBy(now.speed, now.light, [0, 0, 0, 1])
        const otherBoost = pairBoostBy(other.speed, other.light, [0, 0, 0, 1])
        const there = ownPlace([0, 1, 2].map(c => record[c] - now.at[c]), nowBoost, [0, 0, 0])
        const r = Math.hypot(...there) / now.rs
        if (r < floor) break
        if (!motion) continue
        // The fall's speed in the hole's frame by the observer at rest there, inward, boosted into the camera's
        // frame, and counted by the other hole's observer along its radius
        const well = 1 - 1 / r
        const gammaV = Math.sqrt(Math.max(energySq - well, 0) / well)
        const inward = there.map(c => -c / (r * now.rs))
        const law = labSpeedOf(inward.map(c => c * gammaV), Math.sqrt(energySq / well), nowBoost, 1, [0, 0, 0])
        const fromOther = ownPlace([0, 1, 2].map(c => record[c] - other.at[c]), otherBoost, [0, 0, 0])
        heldStill(law, fromOther[0], fromOther[1], fromOther[2], 1 - other.rs / Math.hypot(...fromOther), otherBoost[0], otherBoost[1], otherBoost[2])
        const away = Math.hypot(record[0], record[1], record[2])
        const toEye = [0, 1, 2].map(c => -record[c] / away)
        read.push({ r, got: shiftOf(motion, toEye), law: shiftOf(law, toEye) })
      }
      const name = k === 0 ? 'main' : 'second'
      t.above(`the hole ${name}: the eighths of a frame read outside its floor`, read.length, 8)
      const lit = 0.5 / Math.max(...read.map(({ law }) => 2 ** (4 * law)))
      let worst = read[0]
      let worstLevels = 0
      let worstTurn = 0
      for (const one of read) {
        const off = Math.abs(levels(lit * 2 ** (4 * one.got)) - levels(lit * 2 ** (4 * one.law)))
        if (off > worstLevels) {
          worstLevels = off
          worst = one
        }
        worstTurn = Math.max(worstTurn, 255 * Math.abs(one.got - one.law))
      }
      t.below(`the hole ${name}, at Beaming 4: the levels its light stands off at most, at ${worst.r.toFixed(2)} r_s`, worstLevels, 1)
      t.below(`the hole ${name}, at Beaming 0: the levels its colour's turn stands off at most`, worstTurn, 1)
    }
  })

  // Round a moving pair one of whose holes spins the light reads its motion in the holes' own frames too (pairSeen of
  // step_light.ts and pair_metric.ts), read as the law above reads it:
  // - round the hole that does not spin, as above, the other's observer, who turns with space beside the spinning hole,
  //   counting it round that hole's axis as well (kerrSeen) and adding its turn (framed);
  // - round the spinning hole, the observer who turns with space in its frame counts, on its axis, a fall along it from
  //   rest 4 r_s out at gamma v = sqrt(E^2 / alpha^2 - 1), alpha^2 = Delta / (r^2 + a^2) and E^2 its value at 4 r_s,
  //   with no turn of its own there, boosted with the hole into the camera's frame, the other hole's observer counting
  //   it along its own radius.
  waiting('E31', 'Outside the floor of a hole of a moving pair one of whose holes spins a falling body is seen shifted as its speed in the hole\'s own frame says, within a step of an 8-bit channel at Beaming 0 and 4: on the step\'s model round the default pair at Own Spin 0.9 and Orbit Speed 1, a body let go at rest in the main hole\'s own frame 4 r_s from it on the side away from the other, and one at rest in the second\'s own frame 4 r_s from it along its axis on the side away from the other, read each eighth of a frame from there to the floor along the straight line to the camera', t => {
    const { PAIR_FLOOR, LEAST_CLIMB, horizonRadius } = m.units
    const { SCREEN_GAMMA, heldStill, kerrSeen } = m.shift_light
    const { pairBoostBy, ownPlace, labPlace, labSpeedOf } = m.pair_metric
    const levels = kept => 255 * Math.min(kept, 1) ** (1 / SCREEN_GAMMA)
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    // motionShift and framed of step_light.ts: the doublings of a motion (u in light's speed) and of the turn of the
    // observer who counts it toward the eye
    const shiftOf = (motion, frame, toEye) => {
      const uu = dot(motion, motion)
      const gamma = Math.sqrt(1 + uu)
      const along = dot(motion, toEye)
      const turn = frame.every(c => c === 0) ? 0 : Math.log2(Math.max(1 + dot(frame, toEye), LEAST_CLIMB))
      if (along <= 0) return turn - Math.log2(gamma - along)
      return turn + Math.log2((gamma + along) / (1 + Math.max(uu - along * along, 0)))
    }
    for (const k of [0, 1]) {
      const { scene, input } = sceneOf(m, { companionSize: 1, companionOwnSpin: 0.9, numParticles: 100 })
      scene.advance(0, input, false)
      for (let f = 0; f < 16; f++) scene.advance(1 / 480, input)
      // Each hole's place, velocity, size and spin where the frame ends
      const holeOf = (step, h) => {
        const unit = step.holeDepth / step.focal
        const light = fieldLight(step) * unit
        const hole = holesOf(step)[h]
        const spin = spinsOf(step)[h]
        const size = Math.hypot(...spin)
        return {
          light, at: hole.at, rs: 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light), size, axis: spin.map(c => size > 0 ? c / size : 0),
          speed: h === 0 ? [step.holeVelX, step.holeVelY, step.holeVelZ] : [step.companionVelX, step.companionVelY, step.companionVelZ]
        }
      }
      const first = holeOf(scene.frame.step, k)
      const a = 0.5 * first.size
      const floor = PAIR_FLOOR * horizonRadius(first.size)
      const boost = pairBoostBy(first.speed, first.light, [0, 0, 0, 1])
      const apart = [0, 1, 2].map(c => first.at[c] - holeOf(scene.frame.step, 1 - k).at[c])
      const out = ownPlace(apart, boost, [0, 0, 0])
      // The main hole's: away from the other; the second's: along its axis, on the side away from the other
      let n = out.map(c => c / Math.hypot(...out))
      if (k === 1) n = first.axis.map(c => (dot(first.axis, out) < 0 ? -1 : 1) * c)
      const start = labPlace(n.map(c => 4 * first.rs * c), boost, [0, 0, 0])
      // At rest in the hole's frame: u = gamma beta c dt' / dtau, dt' / dtau = 1 / alpha at 4 r_s, alpha^2 = Delta /
      // (r^2 + a^2) along the axis, 1 - 1 / 4 with no spin
      const energySq = (16 - 4 + a * a) / (16 + a * a)
      const record = new Float64Array(RECORD)
      record.set([0, 1, 2].map(c => first.at[c] + start[c]).concat([1], first.speed.map(v => v * boost[3] / Math.sqrt(energySq)), [1]))
      const read = []
      let gone = false
      for (let f = 0; f < 8 * 120 && !gone; f++) {
        scene.advance(1 / 480, input)
        const step = scene.frame.step
        let motion = null
        let frame = null
        stepModel(m, step, { spawnRadius: scene.frame.spawnRadius, speedVariance: scene.frame.speedVariance }).run(record, 1, 1, step.frameScale, f, {
          born: () => { gone = true },
          seen: (i, seen, turned) => {
            motion = [...seen]
            frame = [...turned]
          }
        })
        if (gone) break
        const now = holeOf(step, k)
        const other = holeOf(step, 1 - k)
        const nowBoost = pairBoostBy(now.speed, now.light, [0, 0, 0, 1])
        const otherBoost = pairBoostBy(other.speed, other.light, [0, 0, 0, 1])
        const there = ownPlace([0, 1, 2].map(c => record[c] - now.at[c]), nowBoost, [0, 0, 0])
        const r = Math.hypot(...there) / now.rs
        if (r < floor) break
        if (!motion) continue
        // The fall's speed in the hole's frame by its observer there, inward, boosted into the camera's frame, and
        // counted by the other hole's observer along its radius, round the second's axis too, with its turn
        const well = (r * r - r + a * a) / (r * r + a * a)
        const gammaV = Math.sqrt(Math.max(energySq - well, 0) / well)
        const inward = there.map(c => -c / (r * now.rs))
        const law = Float64Array.from(labSpeedOf(inward.map(c => c * gammaV), Math.sqrt(energySq / well), nowBoost, 1, [0, 0, 0]))
        const fromOther = ownPlace([0, 1, 2].map(c => record[c] - other.at[c]), otherBoost, [0, 0, 0])
        const lawFrame = new Float64Array(3)
        if (other.size > 0) {
          kerrSeen(law, fromOther[0], fromOther[1], fromOther[2], other.rs, other.axis[0], other.axis[1], other.axis[2], other.size, otherBoost[0], otherBoost[1],
            otherBoost[2], lawFrame)
        } else heldStill(law, fromOther[0], fromOther[1], fromOther[2], 1 - other.rs / Math.hypot(...fromOther), otherBoost[0], otherBoost[1], otherBoost[2])
        const away = Math.hypot(record[0], record[1], record[2])
        const toEye = [0, 1, 2].map(c => -record[c] / away)
        read.push({ r, got: shiftOf(motion, frame, toEye), law: shiftOf(law, [...lawFrame], toEye) })
      }
      const name = k === 0 ? 'main, beside the spinning second' : 'second, spinning at 0.9'
      t.above(`the hole ${name}: the eighths of a frame read outside its floor`, read.length, 8)
      const lit = 0.5 / Math.max(...read.map(({ law }) => 2 ** (4 * law)))
      let worst = read[0]
      let worstLevels = 0
      let worstTurn = 0
      for (const one of read) {
        const off = Math.abs(levels(lit * 2 ** (4 * one.got)) - levels(lit * 2 ** (4 * one.law)))
        if (off > worstLevels) {
          worstLevels = off
          worst = one
        }
        worstTurn = Math.max(worstTurn, 255 * Math.abs(one.got - one.law))
      }
      t.below(`the hole ${name}, at Beaming 4: the levels its light stands off at most, at ${worst.r.toFixed(2)} r_s`, worstLevels, 1)
      t.below(`the hole ${name}, at Beaming 0: the levels its colour's turn stands off at most`, worstTurn, 1)
    }
  })

  law('Round a circular pair at Pull Falloff 2 and Relativity 1 the step keeps E - Omega J, its field turning rigidly with the pair (the helical symmetry), where nature keeps no energy: on the step\'s model, over 40 of the page\'s longest frames of a close pair\'s first particles, it moves as the square of the pieces, 8 times less and more at pieces 4 times finer, while E itself moves more than ten times as far', t => {
    const settings = { ...METRIC_PAIRS[0], numParticles: 1500 }
    const moved = []
    for (const fine of [1, 4]) {
      const { scene, input } = sceneOf(m, settings)
      scene.advance(0, input, false)
      const frame = scene.frame
      const speed = new Float32Array(3)
      const records = new Float64Array(1500 * RECORD)
      for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
        bornSpeed(frame.step, frame.field, i, speed, 0)
        records.set([frame.field.x[i], frame.field.y[i], frame.field.z[i], frame.field.speedMultiplier[i], speed[0], speed[1], speed[2], frame.field.alpha[i]], o)
      }
      const alive = new Uint8Array(1500).fill(1)
      const first = new Float64Array(3000)
      const most = new Float64Array(3000)
      const out = [0, 0, 0, 0]
      // Frames as long as the page's longest. The first hands no speed of the holes, which the scene works out from
      // where they stood the frame before, so what is held is read from the second on
      for (let f = 0; f <= 40; f++) {
        scene.advance(SETTLE_SCALE / 60, input)
        const step = scene.frame.step
        stepModel(m, step, { spawnRadius: frame.spawnRadius, speedVariance: frame.speedVariance }, { fine }).run(records, 1500, 1, step.frameScale, f, { born: i => { alive[i] = 0 } })
        if (f === 0) continue
        // The pair where it stands, its centre and the turn of the line between the holes, Omega
        const unit = step.holeDepth / step.focal
        const light = fieldLight(step) * unit
        const [main, second] = holesOf(step)
        const H = [main.at, second.at]
        const V = [[step.holeVelX, step.holeVelY, step.holeVelZ], [step.companionVelX, step.companionVelY, step.companionVelZ]]
        const masses = [main.shadow, second.shadow]
        const placed = m.pair_metric.pairAt(H[0], H[1], V[0], V[1], masses, step.frameScale, 0)
        const sizes = [main, second].map(hole => 2 * hole.pull.edgePull * hole.shadow * hole.shadow / (light * light))
        const pair = m.pair_metric.pairRow({ ...placed, sizes, floors: floorsOf(step, unit, sizes) }, light)
        const centre = [0, 1, 2].map(c => (masses[0] * H[0][c] + masses[1] * H[1][c]) / (masses[0] + masses[1]))
        const turned = m.pair_metric.pairTurned(H[0], H[1], V[0], V[1], step.frameScale)
        const omega = [0, 1, 2].map(c => turned[c] * turned[3])
        for (let i = 0, o = 0; i < 1500; i++, o += RECORD) {
          if (!alive[i]) continue
          m.pair_metric.pairMomenta(pair, [records[o], records[o + 1], records[o + 2], records[o + 4], records[o + 5], records[o + 6]], out)
          const r = [0, 1, 2].map(c => records[o + c] - centre[c])
          const turning = omega[0] * (r[1] * out[3] - r[2] * out[2]) + omega[1] * (r[2] * out[1] - r[0] * out[3]) + omega[2] * (r[0] * out[2] - r[1] * out[1])
          const held = [out[0] - turning / (light * light), out[0]]
          for (let k = 0; k < 2; k++) {
            if (f === 1) first[2 * i + k] = held[k]
            else most[2 * i + k] = Math.max(most[2 * i + k], Math.abs(held[k] - first[2 * i + k]))
          }
        }
      }
      const median = k => Array.from(alive.keys()).filter(i => alive[i]).map(i => most[2 * i + k]).sort((a, b) => a - b)[Math.floor(alive.reduce((a, b) => a + b, 0) / 2)]
      moved.push([median(0), median(1)])
    }
    t.above(`the median of the most each body's E - Omega J moved at the step's own pieces, ${moved[0][0].toExponential(2)}, over its median at pieces 4 times finer`, moved[0][0] / moved[1][0], 8)
    t.above(`the median of the most each body's E moved, ${moved[0][1].toExponential(2)}, over E - Omega J's, at the step's own pieces`, moved[0][1] / moved[0][0], 10)
  })

  law('With a second hole a newborn goes up along the two holes\' pull with its birth\'s energy in both, and across it at the flight\'s speed: at Relativity 0, where the step keeps that energy', t => {
    for (const settings of PAIRS.slice(0, 2)) {
      const calls = []
      const { scene, input } = sceneOf(m, settings, { calls })
      scene.advance(0, input, false)
      const step = scene.frame.step
      const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === PARTICLES * FIELD_FLOATS)[1][2]
      const holes = holesOf(step)
      const unit = step.holeDepth / step.focal
      const capture = [step.captureRadius * unit, step.companionCapture * unit]
      const energyAt = (x, y, z, vx, vy, vz) => (vx * vx + vy * vy + vz * vz) / 2 +
        holes.reduce((sum, { at, pull }) => sum + potential(Math.hypot(x - at[0], y - at[1], z - at[2]), 0, pull), 0)
      let energyOff = 0
      let against = 0
      let acrossOff = 0
      let bound = 0
      let checked = 0
      for (let i = 0; i < PARTICLES; i++) {
        const o = i * FIELD_FLOATS
        const [x, y, z, share, vx, vy, vz] = sent.subarray(o, o + 7)
        if (holes.some(({ at }, k) => !(Math.hypot(x - at[0], y - at[1], z - at[2]) > capture[k]))) continue
        // The pull's way where it stands, each hole's Newton's pull out to its reach
        const g = [0, 0, 0]
        for (const { at, pull } of holes) {
          const from = [x - at[0], y - at[1], z - at[2]]
          const r = Math.hypot(...from)
          if (!(r < pull.reach)) continue
          const size = pull.edgePull * (pull.shadow / r) ** pull.n / r
          for (let a = 0; a < 3; a++) g[a] -= from[a] * size
        }
        const gSize = Math.hypot(...g)
        if (!(gSize > 0)) continue
        checked++
        const flight = -step.speed * share
        const birth = energyAt(x, y, step.farZ, 0, 0, flight)
        const energy = energyAt(x, y, z, vx, vy, vz)
        const depth = flight * flight / 2 + holes.reduce((sum, { at, pull }) => sum + Math.abs(potential(Math.hypot(x - at[0], y - at[1], z - at[2]), 0, pull)), 0)
        // Its speed along the pull, and across it, against the flight's across it
        const along = (vx * g[0] + vy * g[1] + vz * g[2]) / gSize
        const flightAlong = flight * g[2] / gSize
        const across = [vx - along * g[0] / gSize, vy - along * g[1] / gSize, vz - along * g[2] / gSize]
        const flightAcross = [-flightAlong * g[0] / gSize, -flightAlong * g[1] / gSize, flight - flightAlong * g[2] / gSize]
        acrossOff = Math.max(acrossOff, Math.hypot(across[0] - flightAcross[0], across[1] - flightAcross[1], across[2] - flightAcross[2]) / Math.max(Math.abs(flight), 1e-9))
        if (along < -1e-5 * Math.sqrt(2 * depth)) against++
        // At its birth's energy, or past the turning point of it with no less
        const off = (energy - birth) / depth
        if (Math.abs(along) > 1e-4 * Math.sqrt(2 * depth)) energyOff = Math.max(energyOff, Math.abs(off))
        else if (off < -1e-5) energyOff = Infinity
        if (birth >= 0 && energy < -1e-5 * depth) bound++
      }
      const name = JSON.stringify(settings)
      t.above(`${name}: the newborn checked, outside both horizons and within a reach`, checked, 0)
      t.below(`${name}: how far a newborn's energy in both holes' pull is from its birth's, as a share of its speed squared over two and the potentials' depth`, energyOff, 1e-5)
      t.below(`${name}: how far its speed across the pull is from the flight's, as a share of the flight`, acrossOff, 1e-5)
      t.is(`${name}: the newborn going against the pull`, against, 0)
      t.is(`${name}: the newborn bound to the pair whose birth was not`, bound, 0)
    }
  })

  law('A newborn goes up toward the hole with the energy its fall from its birth at the far end gave it, and with the flight\'s angular momentum about the hole', t => {
    for (const settings of [{}, { baseSpeed: 0.148 }, { ...CORNER, gravityFalloff: 3 }]) {
      const calls = []
      const { scene, input } = sceneOf(m, settings, { calls })
      scene.advance(0, input, false)
      const step = scene.frame.step
      const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === PARTICLES * FIELD_FLOATS)[1][2]
      const unit = step.holeDepth / step.focal
      const shadow = step.holeRadius * unit
      const pull = {
        edgePull: edgePull(step) * unit / step.holeMass, shadow: shadow * step.holeMass, n: step.gravityFalloff, reach: step.gravityReach * unit,
        light: fieldLight(step) * unit, relativity: step.gravityRelativity
      }
      const capture = step.captureRadius * unit
      let energyOff = 0
      let momentumOff = 0
      let outward = 0
      let bound = 0
      for (let i = 0; i < PARTICLES; i++) {
        const o = i * FIELD_FLOATS
        const [x, y, z, share, vx, vy, vz] = sent.subarray(o, o + 7)
        const ox = x - step.holeWorldX
        const oy = y - step.holeWorldY
        const oz = z - step.holeWorldZ
        const away = Math.hypot(ox, oy, oz)
        if (!(away > capture)) continue
        // The flight it was made with, and the angular momentum and energy of its birth at the far end
        const flight = step.speed * share
        const momentumSq = (ox * ox + oy * oy) * flight * flight
        const birth = flight * flight / 2 + potential(Math.hypot(ox, oy, step.farZ - step.holeWorldZ), momentumSq, pull)
        const sentSq = (oy * vz - oz * vy) ** 2 + (oz * vx - ox * vz) ** 2 + (ox * vy - oy * vx) ** 2
        const energy = (vx * vx + vy * vy + vz * vz) / 2 + potential(away, sentSq, pull)
        // Where it stands beyond its birth's turning point it goes up at that point, as fast as its angular
        // momentum lets it, with no less energy than its birth's
        const radialSq = 2 * (birth - potential(away, momentumSq, pull)) - momentumSq / (away * away)
        if (radialSq >= 0) energyOff = Math.max(energyOff, Math.abs(energy - birth) / (flight * flight / 2 + Math.abs(potential(away, momentumSq, pull))))
        else if (energy < birth - 1e-5 * (flight * flight / 2 + Math.abs(potential(away, momentumSq, pull)))) energyOff = Infinity
        momentumOff = Math.max(momentumOff, Math.abs(Math.sqrt(sentSq) - Math.sqrt(momentumSq)) / Math.max(Math.sqrt(momentumSq), 1e-9))
        const depth = flight * flight / 2 + Math.abs(potential(away, momentumSq, pull))
        if (vx * ox + vy * oy + vz * oz > 1e-5 * away * flight) outward++
        if (birth >= 0 && energy < -1e-5 * depth) bound++
      }
      const name = JSON.stringify(settings)
      t.below(`${name}: how far a newborn's energy is from its birth's, as a share of its speed squared over two and the potential's depth`, energyOff, 1e-5)
      t.below(`${name}: how far its angular momentum is from the flight's, as a share of it`, momentumOff, 1e-5)
      t.is(`${name}: the newborn going out from the hole`, outward, 0)
      t.is(`${name}: the newborn bound to the hole whose birth was not`, bound, 0)
    }
    // Where the step does not keep a body's speed whole the newborn goes up with the flight's own
    const calls = []
    const { scene, input } = sceneOf(m, { gravityInertia: 0.5 }, { calls })
    scene.advance(0, input, false)
    const sent = calls.find(([name, args]) => name === 'bufferSubData' && args[4] === PARTICLES * FIELD_FLOATS)[1][2]
    let off = 0
    for (let i = 0; i < PARTICLES; i++) {
      const o = i * FIELD_FLOATS
      off = Math.max(off, Math.abs(sent[o + 4]), Math.abs(sent[o + 5]), Math.abs(sent[o + 6] + scene.frame.step.speed * sent[o + 3]))
    }
    t.below('at Inertia 50%, how far a newborn\'s speed is from the flight it was made with, scene units a frame', off, 1e-5)
  })

  law('A past goes to the card in draws of many steps, PAST_DRAW_MOST particle-steps at most, so a record is read and written once a draw; a step that counts the field before it moves it takes a draw of its own', t => {
    const { PAST_DRAW_MOST, PAST_SEEN } = m.field_feedback
    for (const particles of [PARTICLES, 200000]) {
      const sink = stepSink()
      const { scene, input } = sceneOf(m, { ...DRAGGED_FLIGHT, numParticles: particles }, { calls: sink })
      scene.advance(0, input, false)
      const asked = scene.frame.fieldSettle
      const most = Math.floor(PAST_DRAW_MOST / particles)
      t.is(`the steps the card is handed at ${particles} particles, every one`, sink.steps.length, asked)
      t.is(`the draws they come in, ${most} steps each, the rest in one, and the last ${PAST_SEEN} by the frame's step a draw each`, sink.draws.length, Math.ceil((asked - PAST_SEEN) / most) + PAST_SEEN)
      t.is('each draw\'s particle-steps, PAST_DRAW_MOST at most', sink.draws.every(draw => draw.steps * draw.count <= PAST_DRAW_MOST), true)
      t.is('each draw\'s first step number, the one after the last of the draw before', sink.draws.every((draw, at) =>
        at === 0 || draw.tick === ((sink.draws[at - 1].tick + sink.draws[at - 1].steps) >>> 0)), true)
    }
    // Matter in orbit is a gas whose map is made from the records before every step (takeGas)
    const sink = stepSink()
    const { scene, input } = sceneOf(m, { ...CORNER, fieldOrbit: 0.2, fieldCollisions: 1 }, { calls: sink })
    scene.advance(0, input, false)
    t.above('the steps of a past whose gas is mapped before every step', scene.frame.fieldSettle, 1)
    t.is('the draws it comes in, one a step', sink.draws.length, scene.frame.fieldSettle)
  })

  law('With the field settling as it is shown (Settle Field First off) the newborn go up as they are born and no step of a past runs, whatever past the scene would give them; and a field made anew while its past is under way starts the one the switch then says', t => {
    // Matter of the flight in a long past, in orbit, on the sheet, at rest under a fall, and in the stream's own state
    for (const settings of [
      DRAGGED_FLIGHT, { fieldOrbit: 0.5, fieldViscosity: 0.001 }, { gridSheet: 1, gridRide: 0.5 }, { baseSpeed: 0 },
      { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.5 }
    ]) {
      const name = JSON.stringify(settings)
      const sink = stepSink()
      const { scene, input } = sceneOf(m, settings, { calls: sink })
      t.above(`${name}: the steps of its past the scene waits for`, scene.past(input.settings), 0)
      input.unsettled = true
      let slices = 0
      while (scene.past(input.settings) > 0 && slices < 1000) { scene.settle(input); slices++ }
      t.is(`${name}: the steps the card is handed before the first frame`, sink.steps.length, 0)
      scene.advance(1 / 60, input)
      t.is(`${name}: and by it, its own alone`, sink.steps.length, 1)
      t.is(`${name}: the particles it moves`, sink.steps[0].count, input.settings.numParticles)
    }
    const sink = stepSink()
    const { scene, input } = sceneOf(m, DRAGGED_FLIGHT, { calls: sink })
    for (let slice = 0; slice < 40 && sink.steps.length === 0; slice++) scene.settle(input)
    t.above('the steps left of a past under way', scene.past(input.settings), 1)
    input.unsettled = true
    scene.renewField()
    sink.length = 0
    let slices = 0
    while (scene.past(input.settings) > 0 && slices < 1000) { scene.settle(input); slices++ }
    t.is('the steps of it that still run once the field is made anew with none', sink.steps.length, 0)
    input.unsettled = false
    scene.renewField()
    scene.settle(input)
    t.above('the steps of the past it takes once it settles first again', scene.past(input.settings), 1)
  })

  law('Carried a slice a frame (scene.settle), the newborn\'s past is the steps one call takes, in their order, and where every frame is drawn whole, as a film\'s, in the same draws, each slice that carries some leaving less of it, and no frame moves the field before its last', t => {
    const whole = stepSink()
    const one = sceneOf(m, CORNER, { calls: whole })
    one.scene.advance(0, one.input, false)
    const sliced = stepSink()
    const { scene, input } = sceneOf(m, CORNER, { calls: sliced })
    let slices = 0
    let left = scene.past(input.settings)
    t.above('the past the field is born with, before its first frame', left, 0)
    let shrinking = true
    while (left > 0 && slices < 100000) {
      const before = sliced.steps.length
      const next = scene.settle(input)
      slices++
      // The page shows a frame of no particles between them when the loop is idle (drawIdle)
      if (slices === 3) scene.drawIdle()
      // The newborn go up a MiB a slice before the card carries any step of their past
      if (slices > 1 && (next > left || (sliced.steps.length > before && next >= left))) shrinking = false
      left = next
    }
    t.above('the slices it came in', slices, 1)
    t.is('each slice leaving no more of it, and less where the card carried some', shrinking, true)
    t.is('the steps, every one', sliced.steps.length, whole.steps.length)
    t.is('the particles and step numbers of each, those of one call in its order', sliced.steps.every((step, index) =>
      step.first === whole.steps[index].first && step.count === whole.steps[index].count && step.tick === whole.steps[index].tick), true)
    sliced.length = 0
    scene.advance(1 / 60, input)
    t.is('the steps the first frame that moves draws: its own alone', sliced.steps.length, 1)
    t.is('its step number, none of the past\'s', whole.steps.some(step => step.tick === sliced.steps[0].tick), false)
    // A field that grows: its newborn alone, a slice a frame, the rest standing
    sliced.length = 0
    const grown = { ...input, settings: { ...input.settings, numParticles: PARTICLES + 500 } }
    t.above('the past of 500 newborn, before they are made', scene.past(grown.settings), 0)
    while (scene.settle(grown) > 0 && sliced.steps.length < 1e6);
    t.is('the steps of their past', sliced.steps.length, scene.frame.fieldSettle)
    t.is('each moves the newborn alone', sliced.steps.every(step => step.first === PARTICLES && step.count === 500), true)
    // A driver may round the end of a draw's last step otherwise than the same step's end inside a draw, so a film's bytes
    // hang on where its draws are cut. At these counts a slice's budget ends within a draw: in the flight, in the passes
    // of the stream's own state, and with a shape, whose first step is a draw of its own
    const places = { points: new Float32Array(3), count: 1, cell: 0.1, aspect: 1 }
    for (const [name, settings] of [
      ['the flight', { ...CORNER, numParticles: 125000 }], ['the stream', { orbitalStrength: 40, baseSpeed: 0, blackHoleSpin: 0.5, numParticles: 125000 }],
      ['a shape', { ...CORNER, numParticles: 125000, shapeA: 'a word', shape: 1 }]
    ]) {
      const cuts = [false, true].map(slices => {
        const sink = stepSink()
        const { scene, input } = sceneOf(m, settings, { calls: sink })
        if (settings.shape) scene.setShape(settings.shapeA, places, true)
        if (slices) while (scene.settle(input) > 0 && sink.steps.length < 1e6);
        else scene.advance(0, input, false)
        return sink.draws.map(draw => `${draw.tick}+${draw.steps}`)
      })
      t.above(`${name}: the draws of its past in one call`, cuts[0].length, 10)
      t.is(`${name}: the draws of its past a slice a frame that are not that call's`, cuts[1].filter((cut, at) => cut !== cuts[0][at]).length + Math.abs(cuts[0].length - cuts[1].length), 0)
    }
  })

  law('Placed on the main thread a slice a frame (scene.settle with a budget of work), the newborn and the kinds of their classes, and the tables of a fall Inertia drags, are worked out over many slices, none spending more than twice its budget, and the newborn go up in one send after the last, as the records one call places', t => {
    const particles = 2000
    // Matter on the sheet and in orbit placed at its age; the flight's at Base Speed 0 and Inertia 0.5 placed by its
    // damped fall, whose tables are laid node by node
    for (const [settings, work] of [
      [{ gridSheet: 1, gridRide: 0.5, gridRideOrbit: 0.5, fieldOrbit: 0.3, fieldViscosity: 0, fieldCollisions: 0, numParticles: particles }, 20_000],
      [{ baseSpeed: 0, gravityInertia: 0.5, numParticles: particles }, 50_000]
    ]) {
      const dragged = settings.gravityInertia !== undefined
    // The records of the last send of the whole field, copied as they went up
    const sentOf = calls => {
      const sends = calls.filter(([name, args]) => name === 'bufferSubData' && args[4] === particles * FIELD_FLOATS)
      return sends.length > 0 ? Float32Array.from(sends[sends.length - 1][1][2].subarray(0, particles * FIELD_FLOATS)) : null
    }
      const wholeCalls = []
      const one = sceneOf(m, settings, { calls: wholeCalls })
      one.scene.advance(0, one.input, false)
      if (dragged) t.above('the steps the damped fall carries the newborn through', one.scene.frame.fieldPlaced, 0)
      else {
        t.is('the sheet\'s matter placed at its age', one.scene.frame.fieldSheetPlaced, true)
        t.is('matter in orbit placed at its age', one.scene.frame.fieldOrbitPlaced, true)
      }
      const whole = sentOf(wholeCalls)
      const calls = []
      const { scene, input } = sceneOf(m, settings, { calls })
      let slices = 0
      let most = 0
      // The sends of the whole field, and the slice each came in; the last slice that placed. A past the card carries
      // after the send takes slices of its own (a frame or two of the card's each), which place nothing
      const fieldSends = () => calls.filter(([name, args]) => name === 'bufferSubData' && args[4] === particles * FIELD_FLOATS).length
      const sentIn = []
      let lastPlacing = -1
      for (let left = scene.past(input.settings); left > 0 && slices < 100000; slices++) {
        const before = fieldSends()
        left = scene.settle(input, work)
        most = Math.max(most, scene.placeSpent())
        if (scene.placeSpent() > 0) lastPlacing = slices
        for (let sent = fieldSends() - before; sent > 0; sent--) sentIn.push(slices)
      }
      const name = dragged ? 'dragged at Inertia 0.5' : 'on the sheet and in orbit'
      t.above(`${name}: the slices the placing came in`, lastPlacing + 1, 10)
      t.below('the most work a slice spent, over its budget', most / work, 2)
      t.below('the sends of the field before the last slice that placed', sentIn.filter(at => at < lastPlacing).length, 1)
      t.is('the sends of the field, one', sentIn.length, 1)
      const sliced = sentOf(calls)
      t.is('the records it went up as, those one call places', sliced !== null && whole !== null && sliced.every((value, k) => Object.is(value, whole[k])), true)
    }
  })

  law('Placed a slice a frame, the newborn go up to the card SEND_FLOATS_MOST floats a slice at most, one send a slice, after the last is placed: at 200 000 particles in pieces that together are the records one call sends', t => {
    const { SEND_FLOATS_MOST } = m.field_feedback
    const particles = 200000
    const settings = { numParticles: particles }
    const wholeCalls = []
    const one = sceneOf(m, settings, { calls: wholeCalls })
    one.scene.advance(0, one.input, false)
    const sendsIn = calls => calls.filter(([name, args]) => name === 'bufferSubData' && args[2] instanceof Float32Array && args[4] % FIELD_FLOATS === 0)
    const wholeSends = sendsIn(wholeCalls)
    t.is('the sends of a past carried whole', wholeSends.length, 1)
    const [, [, , source, from, length]] = wholeSends[0]
    const whole = Float32Array.from(source.subarray(from, from + length))
    const calls = []
    const { scene, input } = sceneOf(m, settings, { calls })
    const pieces = []
    let most = 0
    let slices = 0
    for (let left = scene.past(input.settings); left > 0 && slices < 100000; slices++) {
      calls.length = 0
      left = scene.settle(input)
      const sends = sendsIn(calls)
      most = Math.max(most, sends.length)
      for (const [, [, at, data, offset, size]] of sends) pieces.push({ at: at / 4, values: Float32Array.from(data.subarray(offset, offset + size)) })
    }
    t.is(`the pieces the newborn went up in, ${Math.ceil(particles * FIELD_FLOATS / SEND_FLOATS_MOST)} at least`, pieces.length >= Math.ceil(particles * FIELD_FLOATS / SEND_FLOATS_MOST), true)
    t.below('the most sends a slice made', most, 2)
    t.below('the most floats a piece held, over SEND_FLOATS_MOST', Math.max(...pieces.map(piece => piece.values.length)) / SEND_FLOATS_MOST, 1 + 1e-9)
    const joined = new Float32Array(whole.length)
    for (const piece of pieces) joined.set(piece.values, piece.at)
    t.is('the pieces one after another from the field\'s start, with no gap', pieces.every((piece, k) => piece.at === (k === 0 ? 0 : pieces[k - 1].at + pieces[k - 1].values.length)) &&
      pieces[pieces.length - 1].at + pieces[pieces.length - 1].values.length === whole.length, true)
    t.is('the records they went up as, those one call sends', joined.every((value, k) => Object.is(value, whole[k])), true)
  })

  law('A field made anew under a past (the opening replayed) begins its own once its newborn are up, a MiB a slice, in the slice the last goes up in, in the settings that slice is handed', t => {
    const { SEND_FLOATS_MOST } = m.field_feedback
    const sink = stepSink()
    const { scene, input } = sceneOf(m, CORNER, { calls: sink })
    scene.settle(input)
    scene.settle(input)
    // The opening's first second has no hole: a past begun there would be none
    const opening = { ...input, settings: { ...input.settings, blackHoleFormed: 0 } }
    scene.restart(opening)
    sink.length = 0
    const sends = Math.ceil(PARTICLES * FIELD_FLOATS / SEND_FLOATS_MOST)
    let first = 0
    while (sink.steps.length === 0 && first < 100) {
      scene.settle(input)
      first++
    }
    t.is(`the slice after it whose past draws its first steps, the newborn going up in ${sends}`, first, sends)
    t.is('each of the whole field', sink.steps.every(step => step.first === 0 && step.count === PARTICLES), true)
    let slices = 0
    while (scene.settle(input) > 0 && slices++ < 100000);
    t.near('the steps of its past in all, the span of the settings handed', sink.steps.length, pastOf(CORNER), 1)
  })

  law('A field turned off under a past ends it, and turned on again is born anew through the whole of its own', t => {
    const sink = stepSink()
    const { scene, input } = sceneOf(m, CORNER, { calls: sink })
    scene.settle(input)
    scene.settle(input)
    t.above('the past left after two slices', scene.past(input.settings), 0)
    const off = { ...input, settings: { ...input.settings, fieldEnabled: false } }
    t.is('the past the page waits for with the field off', scene.past(off.settings), 0)
    scene.advance(1 / 60, off)
    sink.length = 0
    let slices = 0
    while (scene.settle(input) > 0 && slices++ < 100000);
    t.is('the steps when it is on again, its whole past', sink.steps.length, scene.frame.fieldSettle)
    t.is('each moves the whole field', sink.steps.every(step => step.first === 0 && step.count === PARTICLES), true)
  })
}
