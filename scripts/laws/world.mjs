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
    for (let frame = 0; frame < 2; frame++) scene.advance(1, 1 / REFERENCE_FPS, input)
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
        scene.advance(1, 1 / REFERENCE_FPS, input)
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
}
