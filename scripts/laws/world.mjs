// The world a frame stands in (src/lib/units.ts, layWorld): one speed of light, which `advance` lays once a
// frame and hands by name to every law that keeps time (src/lib/scene.ts, read through stand_in.mjs). A knob
// that paces one of them is its multiple, 1 the real thing: Light Crossing for a blast, Horizon Pace for a
// horizon's turn, Wobble Pitch and Wobble Length for a ringing hole. Light on the sheet runs on Front Run,
// radii of the well's throat a film's track moves, whose pace 1 is the world's light over the throat.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

export default function world ({ law }, m) {
  const { LIGHT_SPEED, REFERENCE_FPS, SHADOW_RADII } = m.units
  const { PHOTON_COLUMNS, createPhotonClock, layTicks, photonAt, photonCore, setClock, tracePhoton, LONGEST_RUN, PHOTON_SAMPLES } = m.photons

  // 3D off holds the camera still, so what turns between two frames is the scene's own
  const STILL = { threeD: false }
  // A hole struck a second ago that rings and sends its wave, and a supernova half a second after it went off
  const STRUCK = { ringing: 1, ringdownAmplitude: 0.12 }
  // 3D off holds the camera at rest, which sees the blast's place, the pair's centre, at the scale of the pivot
  const SCALE = 1
  const BLAST = 0.5
  const FRAMES = [[1920, 1080], [1024, 768], [1080, 1080], [2560, 1080]]

  // The scene after two 60 Hz frames, and what it measures
  function frameAt (settings, width, height) {
    const { scene, input } = sceneOf(m, { ...STILL, ...settings }, { width, height })
    for (let frame = 0; frame < 2; frame++) scene.advance(1 / REFERENCE_FPS, input)
    return { scene, input, frame: scene.frame, measured: scene.measure() }
  }

  law('measure().world.light is the one speed of light, LIGHT_SPEED short sides a second in a frame of any shape: the field\'s step, a blast\'s light front and a ringing hole\'s wave run at it, Light Crossing\'s multiple slowing the front alone', t => {
    for (const [width, height] of FRAMES) {
      const shape = `${width}x${height}`
      for (const crossing of [1, 2.5]) {
        const { frame, measured } = frameAt({ ...STRUCK, blast: BLAST, lightCrossTime: crossing }, width, height)
        const { composite, step } = frame
        const light = measured.world.light
        if (crossing === 1) {
          t.within(`${shape}: the world's light, short sides a second`, light / Math.min(width, height), LIGHT_SPEED, 1e-12)
          t.within(`${shape}: the field's step's (s_light), CSS pixels a second`, step.light * REFERENCE_FPS, light, 1e-12)
        }
        // The front's radius at the blast's depth over its scale on the screen there, in seconds of the world's light
        t.within(`${shape}, Light Crossing ${crossing}: the light front's run ${BLAST} s after the blast, seconds of light`,
          composite.lightRadius / SCALE / light, BLAST / crossing, 1e-9)
        t.within(`${shape}, Light Crossing ${crossing}: the light front's speed the dust's echo is timed by, of the world's light`,
          composite.lightSpeed / SCALE / light, 1 / crossing, 1e-9)
        t.within(`${shape}, Light Crossing ${crossing}: the ringing hole's wave, of the world's light`, composite.gravityWaveSpeed / light, 1, 1e-12)
      }
    }
  })

  law('The field keeps the world\'s light at any Gravity and with no hole: its step is handed it, and lightIn gives it whatever Gravity says', t => {
    const read = readGlsl(cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'lightIn').text)
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    for (const [what, settings] of [['Gravity 0', { gravityStrength: 0 }], ['Gravity -2', { gravityStrength: -2 }], ['no hole', { blackHoleSize: 0 }]]) {
      const { frame, measured } = frameAt(settings, 1920, 1080)
      t.within(`${what}: the step's light, CSS pixels a second`, frame.step.light * REFERENCE_FPS, measured.world.light, 1e-12)
    }
    for (const gravity of [1, 0, -2]) {
      const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
      numbers[STEP_SLOTS.gravityStrength] = gravity
      numbers[STEP_SLOTS.light] = 21.6
      const [light] = read({ unit: 0.5 }, 'float light = lightIn(unit);', ['light'], { u_step: numbers })
      t.within(`lightIn at Gravity ${gravity}, light 21.6 a frame, half a unit a pixel`, light, 10.8, 1e-6)
    }
  })

  law('Base Speed is the flight in c, the same in a frame of any shape and at any depth: the step flies it times the world\'s light in scene units a frame at the hole\'s depth', t => {
    for (const [width, height] of FRAMES) {
      for (const settings of [{ baseSpeed: 0.3 }, { baseSpeed: 0.3, blackHoleDepth: 70 }, { baseSpeed: 2.5, flightDirection: -1 }]) {
        const { frame } = frameAt(settings, width, height)
        const { step } = frame
        // The field's light at the hole's depth, as the step reads it (lightIn), scene units a 60 Hz frame
        const light = step.light * step.holeDepth / step.focal
        t.within(`${width}x${height}, ${JSON.stringify(settings)}: the step's flight over the field's light, c`,
          step.speed / light, settings.baseSpeed * (settings.flightDirection ?? 1), 1e-12)
      }
    }
  })

  law('A horizon turns at Omega_H = a / (2 r+) a unit of the hole\'s own time M, which runs at c / (r_s / 2) of the world\'s light a second: Horizon Pace 1 is the real pace round a hole of any size', t => {
    const spin = 0.998
    const omega = spin / (2 * (1 + Math.sqrt(1 - spin * spin)))
    for (const size of [8, 30, 102]) {
      for (const pace of [1, 0.2]) {
        const { scene, input, frame, measured } = frameAt({ gridHorizon: 1, blackHoleSpin: spin, blackHoleSize: size, gridHorizonPace: pace }, 1920, 1080)
        const before = frame.composite.horizonTurn
        scene.advance(1 / REFERENCE_FPS, input)
        // The meridian's longitude falls as the horizon turns; a turn past half the circle is read the short way
        const turned = ((before - frame.composite.horizonTurn) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI
        const time = 2 * measured.world.light / measured.world.rs
        t.within(`radians a 60 Hz frame at Black Hole Size ${size}%, Horizon Pace ${pace}`, turned, omega * time * pace / REFERENCE_FPS, 1e-9)
      }
    }
    const { measured } = frameAt({ gridHorizon: 1, blackHoleSpin: spin, gridHorizonPace: 1 }, 1920, 1080)
    t.within('M a second round the default hole: 2 SHADOW_RADII LIGHT_SPEED / 0.08', 2 * measured.world.light / measured.world.rs, 2 * SHADOW_RADII * LIGHT_SPEED / 0.08, 1e-9)
  })

  law('At every pace 1 the blast\'s light front, a photon on the sheet and a ringing hole\'s wave cross 10 radii of the hole in the same time, within 2%', t => {
    const RADII = 10
    // A photon from a flash 100 throat radii from the hole, sent straight away from it: Shapiro's delay over
    // its way, r_s ln(110 / 100), is 0.4% of it
    const clock = createPhotonClock()
    const ticks = new Float64Array(PHOTON_SAMPLES)
    const table = new Float32Array(PHOTON_COLUMNS * 2)
    const out = new Float64Array(2)
    setClock(clock, photonCore(100), LONGEST_RUN)
    layTicks(clock, ticks)
    tracePhoton(table, 0, 100, 0, 0, ticks)
    photonAt(table, 0, RADII, clock, out)
    const photonRadii = Math.hypot(out[0] - 100, out[1])
    for (const [width, height] of FRAMES) {
      const shape = `${width}x${height}`
      const { frame, measured } = frameAt({ ...STRUCK, blast: BLAST, gridSheet: 1, gridFrontPhotons: 1, gridWellWidth: 1 }, width, height)
      const { composite } = frame
      const { shadow, light } = measured.world
      const front = RADII * shadow / (composite.lightSpeed / SCALE)
      const wave = RADII * shadow / composite.gravityWaveSpeed
      // Front Run at pace 1 runs the world's light over the throat, the shadow at Well Width 1, a second
      const photon = RADII / photonRadii * RADII * shadow / light
      t.within(`${shape}: seconds the light front takes, against the photon's`, front, photon, 0.02)
      t.within(`${shape}: seconds the wave takes, against the photon's`, wave, photon, 0.02)
      t.within(`${shape}: seconds the photon takes, against 10 radii at the world's light`, photon, RADII * shadow / light, 0.02)
    }
  })

  // A scene whose hole follows a cursor 300 pixels off, whose camera circles and leans into the turn, and
  // whose pair of spinning holes closes by its waves and precesses fast enough to be seen within the second
  const MOVING = {
    threeD: true, cameraSpin: 24, cameraBank: 0.6, cameraBankLag: 0.4, blackHoleFollowing: true,
    followFrequency: 6, followDamping: 0.3, companionSize: 0.5, companionDistance: 8, companionInspiral: 800, companionSpeed: 1,
    blackHoleSpin: 0.9, spinTilt: 50, companionOwnSpin: 0.7, companionSpinTilt: 120, companionPrecession: 1
  }

  // The scene after one second in `frames` steps
  function secondIn (frames) {
    const { scene, input } = sceneOf(m, MOVING, { width: 1920, height: 1080 })
    const fromX = scene.hole.x
    const fromY = scene.hole.y
    scene.pointer.x += 300
    scene.pointer.y -= 120
    for (let frame = 0; frame < frames; frame++) scene.advance(1 / frames, input)
    const step = scene.frame.step
    return {
      x: scene.hole.x, y: scene.hole.y, moved: Math.hypot(scene.hole.x - fromX, scene.hole.y - fromY), world: [step.holeWorldX, step.holeWorldY, step.holeWorldZ],
      second: [step.companionWorldX, step.companionWorldY, step.companionWorldZ], roll: step.cameraRoll,
      yaw: step.cameraYaw, pair: scene.measure().pair, time: scene.time
    }
  }

  law('One time: a second stepped as 60 frames and as 240 leaves the hole\'s place, the camera and the pair\'s phase the same within 1e-6 of their size', t => {
    const slow = secondIn(REFERENCE_FPS)
    const fast = secondIn(4 * REFERENCE_FPS)
    t.near('the scene\'s seconds, 240 steps against 60', fast.time, slow.time, 1e-12)
    // The hole has moved on its spring, the camera leans, the pair has turned and closed: what is held moves
    t.above('pixels the hole moved toward the cursor in the second', slow.moved, 100)
    t.above('the camera\'s lean into its turn, radians', Math.abs(slow.roll), 1e-3)
    t.above('r_s the pair\'s gap closed in the second', (8 - slow.pair.gap) * SHADOW_RADII, 0.1)
    t.near('the hole on the screen, x, of the view\'s width', fast.x / 1920, slow.x / 1920, 1e-6)
    t.near('the hole on the screen, y, of the view\'s width', fast.y / 1920, slow.y / 1920, 1e-6)
    const reach = Math.hypot(...slow.world)
    for (let axis = 0; axis < 3; axis++) t.near(`the hole in the scene, ${'xyz'[axis]}, of its distance`, fast.world[axis] / reach, slow.world[axis] / reach, 1e-6)
    // The second hole stands where the pair's phase and the precession of its plane put it
    for (let axis = 0; axis < 3; axis++) t.near(`the second hole in the scene, ${'xyz'[axis]}, of the main one's distance`, fast.second[axis] / reach, slow.second[axis] / reach, 1e-6)
    t.within('the camera\'s roll, radians', fast.roll, slow.roll, 1e-6)
    t.within('the camera\'s turn round the hole, radians', fast.yaw, slow.yaw, 1e-6)
    t.within('the pair\'s phase, radians', fast.pair.phase, slow.pair.phase, 1e-6)
    t.within('the pair\'s gap, main radii', fast.pair.gap, slow.pair.gap, 1e-6)
  })

  law('The pair\'s phase over a step is the integral of Kepler\'s omega while Peters\' law closes the orbit, through Orbit Floor too', t => {
    const { closedPhase } = m.companion
    const kepler = 1.3
    // The integral by the midpoint rule in a million steps, a^4 falling evenly and the orbit held at the floor
    const summed = (span, closing, floor, dt) => {
      const count = 1e6
      const h = dt / count
      let sum = 0
      for (let i = 0; i < count; i++) {
        const a = Math.max(Math.sqrt(Math.sqrt(Math.max(span ** 4 - closing * (i + 0.5) * h, 0))), floor)
        sum += kepler / (a * Math.sqrt(a)) * h
      }
      return sum
    }
    for (const [what, span, closing, floor, dt] of [
      ['far from the floor', 20, 1e4, 3, 1], ['reaching the floor within the step', 6, 2e3, 5, 1],
      ['at the floor', 4, 2e3, 5, 1], ['closing by a hair', 20, 1e-6, 3, 1 / 60]
    ]) {
      t.within(`${what}: radians`, closedPhase(kepler, span, closing, floor, dt), summed(span, closing, floor, dt), 1e-9)
    }
  })

  law('A closing pair\'s precession over a second, and the moment and phase of its merger, are the same in one step as in 10 000, through Orbit Floor too', t => {
    const { createPair, stepPair, precessPair } = m.companion
    const turnedIn = (steps, distance, inspiral) => {
      const pair = createPair()
      stepPair(pair, 0.5, distance, 1, 0, 40, 0, 0, 0.6, inspiral)
      for (let step = 0; step < steps; step++) {
        stepPair(pair, 0.5, distance, 1, 0, 40, 1 / steps, (step + 1) / steps, 0.6, inspiral)
        precessPair(pair, 0.5, pair.gap, 1, 40, 1 / steps, 0.6, 1, 0, 0.6, 0.8, 0.9, 0, 0, 0, 0.35, 0.2)
      }
      return { turned: pair.precessed, gap: pair.gap, mergedAt: pair.mergedAt, mergedPhase: pair.mergedPhase }
    }
    for (const [what, distance, inspiral] of [['closing a tenth of its gap', 8, 330], ['closing to Orbit Floor within the second', 3, 30]]) {
      const one = turnedIn(1, distance, inspiral)
      const many = turnedIn(10000, distance, inspiral)
      t.above(`${what}: main radii the gap closed`, distance - one.gap, 0.05 * distance)
      t.within(`${what}: radians the plane turned`, one.turned, many.turned, 1e-9)
      if (one.gap > 0) continue
      t.below(`${what}: the second of the merger`, one.mergedAt, 1)
      t.within(`${what}: the second of the merger, in one step against 10 000`, one.mergedAt, many.mergedAt, 1e-9)
      t.within(`${what}: the pair's phase at the merger, radians`, one.mergedPhase, many.mergedPhase, 1e-9)
    }
  })
}
