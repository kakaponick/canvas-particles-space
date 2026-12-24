// The world a frame stands in (src/lib/units.ts, layWorld): one speed of light, which `advance` lays once a
// frame and hands by name to every law that keeps time (src/lib/scene.ts, read through stand_in.mjs). A knob
// that paces one of them is its multiple, 1 the real thing: Light Crossing for a blast, Horizon Pace for a
// horizon's turn, Wobble Pitch and Wobble Length for a ringing hole. Light on the sheet runs on Front Run,
// radii of the well's throat a film's track moves, whose pace 1 is the world's light over the throat.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, sceneOf } from './stand_in.mjs'

export default function world ({ law }, m) {
  const { LIGHT_SPEED, REFERENCE_FPS, SHADOW_RADII } = m.units
  const { PHOTON_COLUMNS, createPhotonClock, layTicks, photonAt, photonCore, setClock, tracePhoton, LONGEST_RUN, PHOTON_SAMPLES } = m.photons

  // A hole struck a second ago that rings and sends its wave, and a supernova half a second after it went off
  const STRUCK = { ringing: 1, ringdownAmplitude: 0.12 }
  // The camera at rest sees the blast's place, the pair's centre, at the scale of the pivot
  const SCALE = 1
  const BLAST = 0.5
  const FRAMES = [[1920, 1080], [1024, 768], [1080, 1080], [2560, 1080]]

  // The scene after two 60 Hz frames, the camera still, so what turns between them is the scene's own, and what
  // it measures
  function frameAt (settings, width, height) {
    const { scene, input } = sceneOf(m, { ...AT_REST, ...settings }, { width, height })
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
    cameraSpin: 24, cameraBank: 0.6, cameraBankLag: 0.4, blackHoleFollowing: true,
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

  // The camera circles the point at the hole's depth on the line of flight (cameraPose); a hole that stands off
  // that line, anchored aside or following the pointer, the hand's turn keeps where it is by moving the camera across
  // its own axes as orbitShift says (camera_pose.ts, particle_canvas.tsx's turnTo): M d + v held, d the hole's place
  // from that point in radii, (hole - vanishing point) over the shadow's radius at full size. Turned alone, the hole
  // swings across the screen
  law('A turn of the camera with orbitShift\'s move keeps a hole that stands off the line of flight where the camera sees it, as large: anchored a quarter of the frame from its middle, turned 60° round and 30° up, its place within 0.05 px and its shadow\'s radius within 1e-4 of itself, where the turn alone moves it over 100 px', t => {
    const { DEGREE } = m.units
    const { orbitShift } = m.camera_pose
    const settings = { fieldEnabled: false, cameraFloat: 0, cameraBank: 0, cameraYaw: 40, cameraPitch: 20, blackHoleFollowing: false, blackHoleX: 0.25, blackHoleY: 0.35 }
    const drawn = (turnedTo) => {
      const { scene, input } = sceneOf(m, { ...settings, ...turnedTo })
      for (let frame = 0; frame < 2; frame++) scene.advance(1 / REFERENCE_FPS, input)
      const hole = { x: 0, y: 0, radius: 0 }
      scene.seeHole(hole)
      const zoom = { zoom: 1, x: 0, y: 0, centreX: 0, centreY: 0, radius: 0, width: 0, height: 0 }
      scene.seeZoom(zoom)
      return { hole, away: [(scene.hole.x - scene.frame.vanishX) / zoom.radius, (scene.hole.y - scene.frame.vanishY) / zoom.radius] }
    }
    const { hole: before, away } = drawn({})
    t.above('the hole off the frame\'s middle, px', Math.hypot(before.x - 960, before.y - 540), 300)
    const move = { right: 0, up: 0, in: 0 }
    orbitShift(40 * DEGREE, 20 * DEGREE, 100 * DEGREE, 50 * DEGREE, away[0], away[1], 0, move, new Float64Array(9))
    const { hole: alone } = drawn({ cameraYaw: 100, cameraPitch: 50 })
    t.above('turned alone, how far the hole swings, px', Math.hypot(alone.x - before.x, alone.y - before.y), 100)
    const { hole: after } = drawn({ cameraYaw: 100, cameraPitch: 50, cameraMoveRight: move.right, cameraMoveUp: move.up, cameraMoveIn: move.in })
    t.near('turned with the move, across, px', after.x, before.x, 0.05)
    t.near('and down, px', after.y, before.y, 0.05)
    t.within('its shadow\'s radius', after.radius, before.radius, 1e-4)
  })

  // Camera Follows Cursor (layCursorTurn of camera_pose.ts): the cursor's place in the frame turns the camera round the
  // hole and above it, on top of its settings and by the same orbitShift as the hand, so the hole stays put
  law('Camera Follows Cursor circles the hole after the cursor and moves the hole nowhere: with the cursor in the frame\'s upper right corner the camera stands Follow Aside to the right and Follow Rise higher, a hole a quarter of the frame off the middle within 0.05 px and its shadow within 1e-4 of itself; it covers all but 1 / e of the way in Follow Lag at 60 and at 240 frames a second, and at once under reduced motion; switched off or in a descent it comes back to its settings whole; and a hole sent to a point through it is drawn within 0.01 px of the point', t => {
    const { DEGREE } = m.units
    const still = { fieldEnabled: false, cameraFloat: 0, cameraBank: 0, cameraYaw: 40, cameraPitch: 20, blackHoleFollowing: false, blackHoleX: 0.25, blackHoleY: 0.35 }
    const follows = { ...still, cameraFollowing: true, cameraFollowAside: 30, cameraFollowRise: 15, cameraFollowLag: 0.3 }
    const run = ({ scene, input }, seconds, fps = REFERENCE_FPS) => {
      for (let frame = 0; frame < Math.round(seconds * fps); frame++) scene.advance(1 / fps, input)
      const hole = { x: 0, y: 0, radius: 0 }
      scene.seeHole(hole)
      const { cameraYaw, cameraPitch, cameraRoll, cameraMoveRight, cameraMoveUp, cameraMoveIn } = scene.frame.step
      return { hole, yaw: cameraYaw / DEGREE, pitch: cameraPitch / DEGREE, roll: cameraRoll / DEGREE, moves: [cameraMoveRight, cameraMoveUp, cameraMoveIn] }
    }
    const rest = run(sceneOf(m, still), 0.1)
    const made = sceneOf(m, follows)
    const middle = run(made, 0.1)
    t.is('the cursor in the middle leaves the camera its settings, to the last bit', JSON.stringify(middle), JSON.stringify(rest))
    Object.assign(made.input.cursor, { x: 1, y: 1 })
    const corner = run(made, 6)
    t.near('the cursor in the corner: the camera\'s Orbit Angle, 30° to the right of 40°', corner.yaw, 10, 1e-9)
    t.near('and its Elevation, 15° over 20°', corner.pitch, 35, 1e-9)
    t.above('the hole off the frame\'s middle, px', Math.hypot(rest.hole.x - 960, rest.hole.y - 540), 300)
    t.near('the hole across, px', corner.hole.x, rest.hole.x, 0.05)
    t.near('and down, px', corner.hole.y, rest.hole.y, 0.05)
    t.within('its shadow\'s radius', corner.hole.radius, rest.hole.radius, 1e-4)

    for (const fps of [REFERENCE_FPS, 4 * REFERENCE_FPS]) {
      const moving = sceneOf(m, follows)
      Object.assign(moving.input.cursor, { x: -1, y: 0.5 })
      const lagged = run(moving, 0.3, fps)
      t.near(`${fps} frames a second: the share of the way round left after Follow Lag`, 1 - (lagged.yaw - 40) / 30, Math.exp(-1), 1e-9)
      t.near('and of the way up', 1 - (lagged.pitch - 20) / 7.5, Math.exp(-1), 1e-9)
    }
    const calm = sceneOf(m, follows)
    calm.input.reducedMotion = true
    Object.assign(calm.input.cursor, { x: 1, y: -1 })
    const jumped = run(calm, 1 / REFERENCE_FPS)
    t.near('under reduced motion a frame takes it the whole way round', jumped.yaw, 10, 1e-9)
    t.near('and down', jumped.pitch, 5, 1e-9)
    const drone = sceneOf(m, { ...follows, cameraBank: 0.2 })
    Object.assign(drone.input.cursor, { x: 1, y: 0 })
    t.above('Bank leans the camera into the swing, degrees', Math.abs(run(drone, 0.3).roll), 1)

    made.input.settings = { ...made.input.settings, cameraFollowing: false }
    t.is('switched off, the camera is back on its settings to the last bit', JSON.stringify(run(made, 6)), JSON.stringify(rest))
    const falling = sceneOf(m, follows)
    Object.assign(falling.input.cursor, { x: 1, y: 1 })
    run(falling, 1)
    falling.input.settings = { ...falling.input.settings, cameraFall: 8 }
    const fallen = run(falling, 6)
    t.is('and in a descent', JSON.stringify([fallen.yaw, fallen.pitch, fallen.moves]), JSON.stringify([rest.yaw, rest.pitch, rest.moves]))

    const heading = { x: 0, y: 0 }
    for (const [aside, rise] of [[30, 15], [-150, 40]]) {
      const carried = sceneOf(m, { ...follows, cameraFollowAside: aside, cameraFollowRise: rise })
      Object.assign(carried.input.cursor, { x: 0.8, y: -0.6 })
      run(carried, 6)
      for (const [x, y] of [[700, 420], [1300, 700]]) {
        carried.scene.headHoleFor(x, y, heading)
        Object.assign(carried.scene.hole, { x: heading.x, y: heading.y, vx: 0, vy: 0 })
        Object.assign(carried.scene.pointer, { x: heading.x, y: heading.y, holding: true })
        const { hole } = run(carried, 1 / REFERENCE_FPS)
        t.near(`Follow Aside ${aside}, Rise ${rise}: a hole sent to ${x}, ${y} is drawn there, across, px`, hole.x, x, 0.01)
        t.near('and down, px', hole.y, y, 0.01)
      }
    }
  })

  law('Elevation goes round over the poles: past one the camera is the camera of the far side turned upside down, and the turn from 179.5 to -179.5 degrees is one degree of a move and no cut', t => {
    const { DEGREE } = m.units
    const { cameraTurn } = m.camera_pose
    const pose = (yaw, pitch) => {
      const out = new Float64Array(9)
      cameraTurn(yaw * DEGREE, pitch * DEGREE, out)
      return out
    }
    for (const [yaw, pitch] of [[40, 90], [40, 120], [-70, 180], [10, -135]]) {
      const past = pose(yaw, pitch)
      const far = pose(yaw + 180, 180 - pitch)
      let off = 0
      for (let k = 0; k < 9; k++) off = Math.max(off, Math.abs(past[k] - (k < 6 ? -far[k] : far[k])))
      t.near(`Orbit Angle ${yaw}, Elevation ${pitch}, against the far side's upside down`, off, 0, 1e-12)
      let square = 0
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) square = Math.max(square, Math.abs(past[3 * a] * past[3 * b] + past[3 * a + 1] * past[3 * b + 1] + past[3 * a + 2] * past[3 * b + 2] - (a === b ? 1 : 0)))
      t.near('and its three ways square and whole', square, 0, 1e-12)
    }
    const { scene, input } = sceneOf(m, { cameraFloat: 0, cameraBank: 0, cameraPitch: 179.5 })
    scene.advance(1 / REFERENCE_FPS, input)
    input.settings = { ...input.settings, cameraPitch: -179.5 }
    scene.advance(1 / REFERENCE_FPS, input)
    t.near('where the strokes start, degrees of Elevation', scene.frame.step.cameraPitchFrom / DEGREE, 179.5, 1e-6)
    input.settings = { ...input.settings, cameraPitch: 90 }
    scene.advance(1 / REFERENCE_FPS, input)
    t.near('and a quarter turn in a frame is a cut', scene.frame.step.cameraPitchFrom / DEGREE, 90, 1e-6)
  })

  // A handle on the hole (hole_handles.ts, particle_canvas.tsx): the tip of the spin's axis is drawn where the camera
  // sees the axis Spin Tilt and Spin Axis lay (axisSeen of camera_pose.ts), and a drag of it lays the two whose axis
  // the camera sees there (axisLaid). The scene's own sight of the spin, which its shadow, lens and ring are drawn
  // by, is seeSpins' (companion.ts); the frame's turn is the pose's in the card's floats, which holds an angle to 1e-6
  law('The spin\'s axis a handle shows is the axis the scene sees, and a drag of its tip lays the axis shown there: axisSeen\'s lean from the line to the camera and its turn on the screen against the frame\'s own, within 1e-5 rad at rest and with the camera turned, rolled and looking aside; axisLaid of axisSeen gives Spin Tilt and Spin Axis back within a thousandth of a degree, the tip on the camera\'s side and on the far one', t => {
    const { DEGREE } = m.units
    const { axisSeen, axisLaid } = m.camera_pose
    const seen = { x: 0, y: 0, toward: 0 }
    const laid = { spinTilt: 0, spinAxis: 0 }
    const cameras = [
      ['the camera at rest', AT_REST],
      ['Orbit Angle 40, Elevation 20', { cameraYaw: 40, cameraPitch: 20 }],
      ['Orbit Angle -130, Elevation -60, Roll 25, Look Aside 10', { cameraYaw: -130, cameraPitch: -60, cameraRoll: 25, cameraLookYaw: 10 }]
    ]
    let far = 0
    for (const [where, camera] of cameras) {
      for (const [tilt, axis] of [[80, 0], [35, 120], [140, -75], [90, 90], [5, 10]]) {
        const { scene, input } = sceneOf(m, { fieldEnabled: false, cameraFloat: 0, cameraBank: 0, blackHoleSpin: 0.6, spinTilt: tilt, spinAxis: axis, ...camera })
        for (let frame = 0; frame < 2; frame++) scene.advance(1 / REFERENCE_FPS, input)
        const { composite } = scene.frame
        const what = `${where}, Spin Tilt ${tilt}, Spin Axis ${axis}`
        axisSeen(seen, tilt, axis, composite.turn)
        if (seen.toward < 0) far++
        t.near(`${what}: its length`, Math.hypot(seen.x, seen.y, seen.toward), 1, 1e-6)
        t.near(`${what}: its lean from the line to the camera against the frame's, rad`, Math.atan2(Math.hypot(seen.x, seen.y), seen.toward), composite.spinTilt, 1e-5)
        // Its turn on the screen, from up toward the left, the short way round
        const turn = Math.atan2(-seen.x, -seen.y) - composite.spinAxis
        t.near(`${what}: its turn on the screen against the frame's, rad`, turn - 2 * Math.PI * Math.round(turn / (2 * Math.PI)), 0, 1e-5)
        axisLaid(laid, seen.x, seen.y, seen.toward >= 0, composite.turn, axis)
        t.near(`${what}: laid from where it is seen, Spin Tilt`, laid.spinTilt, tilt, 1e-3)
        const back = laid.spinAxis - axis
        t.near(`${what}: and Spin Axis, off`, back - 360 * Math.round(back / 360), 0, 1e-3)
      }
    }
    t.above('the cases whose tip is the end away from the camera', far, 3)
    // Past its whole length the tip is held there: side-on to the camera at rest, its way kept
    const rest = [1, 0, 0, 0, 1, 0, 0, 0, 1]
    axisLaid(laid, 3, -4, true, rest, 0)
    t.near('a tip five lengths out, right and up, at rest: Spin Tilt', laid.spinTilt, 90, 1e-9)
    t.near('and Spin Axis, round to the right of up', laid.spinAxis, -Math.atan2(3, 4) / DEGREE, 1e-9)
    axisLaid(laid, 0, 0, true, rest, 33)
    t.near('a tip at the hole\'s middle: Spin Tilt', laid.spinTilt, 0, 1e-9)
    t.near('and the Spin Axis it had', laid.spinAxis, 33, 1e-9)
  })

  // A hand carries the second hole by the two settings that place it (particle_canvas.tsx's carrySecond): the pair
  // turns in its own plane about the centre the two keep, where the hole's place puts it, so the point under the
  // pointer is where the pointer's ray meets that plane, and the knobs move the pair by what they are moved (stepPair)
  law('A second hole carried to a point of the screen stands there: with the Distance and the Orbit Phase scene.placeSecondFor gives, the next frame draws it within 0.01 px of the point, the main hole the rest of the gap the other way from a centre that has not moved; with the camera at rest and turned, moved and zoomed, the plane tilted, the gap closed by Inspiral and the plane carried by precession', t => {
    const { secondOnScreen } = m.camera_pose
    const pairs = [
      ['the camera at rest, the plane the screen\'s', { ...AT_REST, companionSize: 0.5 }],
      ['the camera at rest, zoomed 2.5 and panned', { ...AT_REST, companionSize: 0.5, cameraZoom: 2.5, cameraX: 1.5, cameraY: -1 }],
      ['Orbit Angle 40, Elevation 20, Orbit Tilt 40 toward 30', { cameraYaw: 40, cameraPitch: 20, companionSize: 0.7, companionTilt: 40, companionNode: 30 }],
      ['turned, moved, rolled and zoomed, Size 3, Inspiral 300', { cameraYaw: -70, cameraPitch: 35, cameraRoll: 20, cameraMoveRight: 3, cameraMoveUp: -2, cameraMoveIn: 4, cameraZoom: 1.6, companionSize: 3, companionDistance: 14, companionTilt: 60, companionNode: -100, companionInspiral: 300 }],
      ['both holes spinning off the orbit, Precession 40', { cameraYaw: 25, cameraPitch: -15, companionSize: 0.5, companionTilt: 30, companionNode: 60, blackHoleSpin: 0.9, spinTilt: 50, companionOwnSpin: 0.9, companionSpinTilt: 120, companionSpinAxis: 70, companionPrecession: 40, companionInspiral: 20 }]
    ]
    const drawn = { x: 0, y: 0, radius: 0 }
    const placed = { distance: 0, phase: 0, gap: 0 }
    for (const [what, settings] of pairs) {
      const { scene, input } = sceneOf(m, { fieldEnabled: false, cameraFloat: 0, cameraBank: 0, blackHoleFollowing: false, blackHoleX: 0.45, blackHoleY: 0.55, ...settings })
      // A second of the pair's own turning, so the gap and the phase are its own and its plane has been carried
      for (let frame = 0; frame < 60; frame++) scene.advance(1 / REFERENCE_FPS, input)
      secondOnScreen(drawn, scene.frame.composite)
      t.above(`${what}: the second hole is drawn, its shadow's radius, px`, drawn.radius, 5)
      const before = scene.measure().pair
      if (settings.companionInspiral) t.above(`${what}: radii the waves have closed the gap below Distance`, input.settings.companionDistance - before.gap, 1e-3)
      // The pair's centre on the screen before the carry: the two holes' places by their masses' shares
      const { step } = scene.frame
      const share = settings.companionSize / (1 + settings.companionSize)
      const centre = [0, 1, 2].map(axis => step[`holeWorld${'XYZ'[axis]}`] + (step[`companionWorld${'XYZ'[axis]}`] - step[`holeWorld${'XYZ'[axis]}`]) * share)
      for (const [dx, dy] of [[140, -90], [-260, 60], [30, 210]]) {
        const x = drawn.x + dx
        const y = drawn.y + dy
        t.is(`${what}, ${dx} px across and ${dy} down: a place is found`, scene.placeSecondFor(x, y, placed), true)
        input.settings.companionDistance = placed.distance
        input.settings.companionPhase = placed.phase
        // A frame with no time in it moves the pair by what the knobs moved alone
        scene.advance(0, input)
        secondOnScreen(drawn, scene.frame.composite)
        t.near(`${what}, ${dx} px across and ${dy} down: the second hole across, px`, drawn.x, x, 0.01)
        t.near('and down, px', drawn.y, y, 0.01)
        t.near('the gap it stands at against the one the carry gave, radii', scene.measure().pair.gap, placed.gap, 1e-9)
        const now = [0, 1, 2].map(axis => step[`holeWorld${'XYZ'[axis]}`] + (step[`companionWorld${'XYZ'[axis]}`] - step[`holeWorld${'XYZ'[axis]}`]) * share)
        t.near('the centre the pair keeps, moved, of the gap', Math.hypot(now[0] - centre[0], now[1] - centre[1], now[2] - centre[2]) / Math.hypot(step.companionWorldX - step.holeWorldX, step.companionWorldY - step.holeWorldY, step.companionWorldZ - step.holeWorldZ), 0, 1e-9)
      }
    }
    // No second hole, and the two become one: no place to carry it to
    const { scene: lone, input: loneInput } = sceneOf(m, { fieldEnabled: false, companionSize: 0 })
    lone.advance(1 / REFERENCE_FPS, loneInput)
    t.is('with no second hole no place is given', lone.placeSecondFor(900, 500, placed), false)
    const { scene: one, input: oneInput } = sceneOf(m, { fieldEnabled: false, companionSize: 0.5, companionDistance: 0.5 })
    for (let frame = 0; frame < 2; frame++) one.advance(1 / REFERENCE_FPS, oneInput)
    t.is('nor once the two are one', one.placeSecondFor(900, 500, placed), false)
  })

  // Orbit Speed runs the pair's time, and at 0 it stands: the pair neither turns nor closes, whatever Inspiral says.
  // The closing's span to any gap is then without end, and closedGap, its inverse, closes nothing; read as a root of
  // 0 times that span it was no number, and the pair's gap with it
  law('A pair whose time stands closes nothing: at Orbit Speed 0 with Inspiral 300 a second of frames leaves the gap and the phase where they were, where Orbit Speed 1 closes it; closedGap of a closing of none, or of one with no top speed, is 0', t => {
    const { closedGap } = m.companion
    const settings = { ...AT_REST, fieldEnabled: false, companionSize: 0.7, companionDistance: 6, companionInspiral: 300 }
    const { scene, input } = sceneOf(m, settings)
    for (let frame = 0; frame < 30; frame++) scene.advance(1 / REFERENCE_FPS, input)
    const turning = scene.measure().pair
    t.above('radii Orbit Speed 1 has closed the gap in half a second', 6 - turning.gap, 1e-3)
    input.settings.companionSpeed = 0
    for (let frame = 0; frame < 60; frame++) scene.advance(1 / REFERENCE_FPS, input)
    const stood = scene.measure().pair
    t.near('the gap after a second at Orbit Speed 0, radii, against the gap before it', stood.gap, turning.gap, 1e-12)
    t.near('and the phase, rad', stood.phase, turning.phase, 1e-12)
    t.is('the two still apart', stood.since < 0, true)
    t.is('closedGap of a closing of none', closedGap(15, 0, 0, 1 / 60), 0)
    t.is('and of a closing with no top speed', closedGap(15, 2400, 0, 1 / 60), 0)
    t.above('where a closing with a top speed closes, r_s in a frame', closedGap(15, 2400, 25, 1 / 60), 1e-4)
  })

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

  law('The pair\'s phase over a step is the integral of Kepler\'s omega while Peters\' law closes the orbit, held below light or not, through Orbit Floor too', t => {
    const { closedPhase } = m.companion
    const kepler = 1.3
    // The integral by the midpoint rule in a million steps, the gap where the time from the span (span^4 - a^4) /
    // closing + (span - a) / top is the moment, found by halving, and the orbit held at the floor
    const summed = (span, closing, floor, dt, top) => {
      const count = 1e6
      const h = dt / count
      let sum = 0
      let hi = span
      for (let i = 0; i < count; i++) {
        const moment = (i + 0.5) * h
        let lo = 0
        let up = hi
        for (let k = 0; k < 60 && up - lo > 1e-14 * up; k++) {
          const mid = (lo + up) / 2
          if ((span ** 4 - mid ** 4) / closing + (span - mid) / top > moment) lo = mid
          else up = mid
        }
        hi = up
        const a = Math.max((lo + up) / 2, floor)
        sum += kepler / (a * Math.sqrt(a)) * h
      }
      return sum
    }
    for (const [what, span, closing, floor, dt, top] of [
      ['far from the floor', 20, 1e4, 3, 1, Infinity], ['reaching the floor within the step', 6, 2e3, 5, 1, Infinity],
      ['at the floor', 4, 2e3, 5, 1, Infinity], ['closing by a hair', 20, 1e-6, 3, 1 / 60, Infinity],
      ['held below light, far from the floor', 20, 1e4, 3, 1, 1.5], ['held below light, reaching the floor within the step', 6, 3840, 3.12, 2.5, 1.92],
      ['held below light, closing by a hair', 20, 1e-6, 3, 1 / 60, 1.92]
    ]) {
      t.within(`${what}: radians`, closedPhase(kepler, span, closing, floor, dt, top), summed(span, closing, floor, dt, top), 1e-9)
    }
  })

  law('A closing pair\'s precession over a second, and the moment and phase of its merger, are the same in one step as in 10 000, through Orbit Floor too', t => {
    const { CARRIED, createPair, stepPair, precessPair, carry } = m.companion
    const turnedIn = (steps, distance, inspiral) => {
      const pair = createPair()
      stepPair(pair, 0.5, distance, 1, 0, 40, 0, 0, 0.6, inspiral)
      for (let step = 0; step < steps; step++) {
        stepPair(pair, 0.5, distance, 1, 0, 40, 1 / steps, (step + 1) / steps, 0.6, inspiral)
        precessPair(pair, 0.5, 1, 40, 1 / steps, 1, 0, 0.6, 0.8, 0.9, 0, 0, 0, 0.35, 0.2)
      }
      // The way the plane faces and its own first direction, carried, and each spin by its own turn
      const shown = (turn, v) => {
        const out = new Float64Array(3)
        carry(pair.carried, turn, v[0], v[1], v[2], out, 0)
        return out
      }
      return {
        face: shown(CARRIED.plane, [0, 0.6, 0.8]), first: shown(CARRIED.plane, [1, 0, 0]), main: shown(CARRIED.first, [0.9, 0, 0]),
        second: shown(CARRIED.second, [0, 0.35, 0.2]), gap: pair.gap, mergedAt: pair.mergedAt, mergedPhase: pair.mergedPhase
      }
    }
    const off = (a, b) => Math.hypot(...a.map((c, k) => c - b[k]))
    for (const [what, distance, inspiral] of [['closing a tenth of its gap', 8, 330], ['closing to Orbit Floor within the second', 3, 30]]) {
      const one = turnedIn(1, distance, inspiral)
      const many = turnedIn(10000, distance, inspiral)
      t.above(`${what}: main radii the gap closed`, distance - one.gap, 0.05 * distance)
      t.above(`${what}: radians the main hole's spin turned`, off(many.main, [0.9, 0, 0]) / 0.9, 1e-3)
      t.near(`${what}: the plane's normal, carried, against 10 000 steps`, off(one.face, many.face), 0, 1e-9)
      t.near(`${what}: the plane's first direction, carried, against 10 000 steps`, off(one.first, many.first), 0, 1e-9)
      t.near(`${what}: the main hole's spin, carried, against 10 000 steps`, off(one.main, many.main), 0, 1e-9)
      t.near(`${what}: the second hole's spin, carried, against 10 000 steps`, off(one.second, many.second), 0, 1e-9)
      if (one.gap > 0) continue
      t.below(`${what}: the second of the merger`, one.mergedAt, 1)
      t.within(`${what}: the second of the merger, in one step against 10 000`, one.mergedAt, many.mergedAt, 1e-9)
      t.within(`${what}: the pair's phase at the merger, radians`, one.mergedPhase, many.mergedPhase, 1e-9)
    }
  })

  // Precession to the second post-Newtonian order (Kidder 1995, eq. 2.4, averaged over an orbit with each black
  // hole's own quadrupole, Racine 2008) integrated finely in the scene's own frame and seconds: each spin turns at
  // Omega_i = P / h^3 ((2 + 1.5 q_i) L m + 0.5 S_j - 1.5 (S_j . m) m - 1.5 q_i (S_i . m) m), q_1 = m2 / m1 and q_2 its
  // inverse, the plane's normal m takes what they give, dm / dt = -(Omega_1 x S1 + Omega_2 x S2) / L, the waves
  // taking L = lean sqrt(h) down along it; the plane's first direction e turns at m x dm / dt (the frame of least
  // rotation); the orbit's phase at Kepler's rate k / h^1.5 in that plane; h the gap held at the Orbit Floor, the
  // gap closing by Peters' law held below light up to where the horizons meet (E42): the time from the start
  // (a0^4 - a^4) / C + (a0 - a) / w, a found by halving. Fourth-order Runge and Kutta, `fine` steps a frame: the kink at
  // the floor holds it to the second order there, so a pair that reaches its floor fast takes 256 (16 left it 3e-6 off)
  function finePrecession ({ size, distance, closest, inspiral, share, spin1, spin2, perSecond, frames, fine }) {
    const P = 2 * perSecond * share / 8
    const lean = size * Math.sqrt(2 / (1 + size))
    const kepler = perSecond * Math.sqrt((1 + size) / 2)
    const closing = 6.4 * inspiral * size * (1 + size) * perSecond
    const from = distance * SHADOW_RADII
    const floor = m.companion.orbitFloor(size, closest, 0, 0)
    const meet = m.companion.horizonGap(size, Math.hypot(...spin1), Math.hypot(...spin2))
    const top = m.companion.closingTop(kepler, perSecond, size, floor, meet)
    const since = a => (from ** 4 - a ** 4) / closing + (from - a) / top
    const merger = closing > 0 ? since(meet) : Infinity
    const gapAt = t => {
      if (!(closing > 0)) return from
      let lo = meet
      let hi = from
      for (let k = 0; k < 200 && hi - lo > 1e-15 * hi; k++) {
        const mid = (lo + hi) / 2
        if (since(mid) > t) lo = mid
        else hi = mid
      }
      return (lo + hi) / 2
    }
    const held = t => Math.max(gapAt(Math.min(t, merger)), floor)
    const c1 = 2 + 1.5 * size
    const c2 = 2 + 1.5 / size
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    // y: m, S1, S2, e, the phase
    const rate = (t, y, out) => {
      if (t > merger) return out.fill(0)
      const h = held(t)
      const L = lean * Math.sqrt(h)
      const g = P / (h * h * h)
      const m = [y[0], y[1], y[2]]
      const S1 = [y[3], y[4], y[5]]
      const S2 = [y[6], y[7], y[8]]
      const along1 = dot(m, S1)
      const along2 = dot(m, S2)
      const w1 = m.map((c, k) => g * ((c1 * L - 1.5 * along2 - 1.5 * size * along1) * c + 0.5 * S2[k]))
      const w2 = m.map((c, k) => g * ((c2 * L - 1.5 * along1 - 1.5 / size * along2) * c + 0.5 * S1[k]))
      const g1 = cross(w1, S1)
      const g2 = cross(w2, S2)
      const dm = g1.map((c, k) => -(c + g2[k]) / L)
      const frame = cross(m, dm)
      const de = cross(frame, [y[9], y[10], y[11]])
      for (let c = 0; c < 3; c++) {
        out[c] = dm[c]
        out[3 + c] = g1[c]
        out[6 + c] = g2[c]
        out[9 + c] = de[c]
      }
      out[12] = kepler / (h * Math.sqrt(h))
      return out
    }
    const y = Float64Array.from([0, 0, 1, ...spin1, ...spin2.map(c => size * size * c), 1, 0, 0, 0])
    const n = y.length
    const k1 = new Float64Array(n)
    const k2 = new Float64Array(n)
    const k3 = new Float64Array(n)
    const k4 = new Float64Array(n)
    const at = new Float64Array(n)
    const states = []
    const dt = 1 / REFERENCE_FPS / fine
    for (let step = 0; step < frames * fine; step++) {
      const t = step * dt
      // The merger falls within a step: the step ends there
      const h = Math.min(dt, Math.max(merger - t, 0))
      if (h > 0) {
        rate(t, y, k1)
        for (let c = 0; c < n; c++) at[c] = y[c] + h / 2 * k1[c]
        rate(t + h / 2, at, k2)
        for (let c = 0; c < n; c++) at[c] = y[c] + h / 2 * k2[c]
        rate(t + h / 2, at, k3)
        for (let c = 0; c < n; c++) at[c] = y[c] + h * k3[c]
        rate(t + h, at, k4)
        for (let c = 0; c < n; c++) y[c] += h / 6 * (k1[c] + 2 * k2[c] + 2 * k3[c] + k4[c])
      }
      if ((step + 1) % fine === 0) {
        const L = lean * Math.sqrt(held(Math.min(t + dt, merger)))
        const m = [y[0], y[1], y[2]]
        const S1 = [y[3], y[4], y[5]]
        const S2 = [y[6], y[7], y[8]]
        const J = [0, 1, 2].map(c => L * m[c] + S1[c] + S2[c])
        const e = [y[9], y[10], y[11]]
        const f = cross(m, e)
        states.push({
          J: J.map(c => c / Math.hypot(...J)), line: e.map((c, k) => Math.cos(y[12]) * c + Math.sin(y[12]) * f[k]), m, S1, S2,
          effective: dot(m, S1.map((c, k) => c + S2[k] / size))
        })
      }
    }
    return states
  }

  // The same pair stepped as the scene steps it (stepPair, precessPair, the plane and each spin carried by its own
  // turn: scene.ts), at 60 frames a second
  function steppedPrecession ({ size, distance, closest, inspiral, share, spin1, spin2, perSecond, frames }) {
    const { CARRIED, createPair, stepPair, precessPair, carry } = m.companion
    const pair = createPair()
    const out = new Float64Array(3)
    const states = []
    const lean = size * Math.sqrt(2 / (1 + size))
    for (let frame = 0; frame < frames; frame++) {
      stepPair(pair, size, distance, 1, 0, perSecond, 1 / REFERENCE_FPS, (frame + 1) / REFERENCE_FPS, closest, inspiral, 0, 0, Math.hypot(...spin1), Math.hypot(...spin2))
      precessPair(pair, size, 1, perSecond, 1 / REFERENCE_FPS, share, 0, 0, 1, ...spin1, ...spin2)
      const shown = (turn, v) => {
        carry(pair.carried, turn, v[0], v[1], v[2], out, 0)
        return Array.from(out)
      }
      const m3 = shown(CARRIED.plane, [0, 0, 1])
      const e = shown(CARRIED.plane, [1, 0, 0])
      const f = shown(CARRIED.plane, [0, 1, 0])
      const S1 = shown(CARRIED.first, spin1)
      const S2 = shown(CARRIED.second, spin2.map(c => size * size * c))
      const L = lean * Math.sqrt(Math.max(pair.gap * SHADOW_RADII, pair.floor))
      const J = [0, 1, 2].map(c => L * m3[c] + S1[c] + S2[c])
      const n = Math.hypot(...J)
      states.push({ J: J.map(c => c / n), line: e.map((c, k) => Math.cos(pair.phase) * c + Math.sin(pair.phase) * f[k]), m: m3, S1, S2, since: pair.since })
    }
    return states
  }

  // The closest equal pair from half again its Orbit Floor at Inspiral 1 round the main hole at Spin 0.9, 100
  // degrees off the orbit's axis, which reaches its floor and merges within the minute; Size 0.7 from Distance 8 at
  // Inspiral 300 with both holes spinning off the axis, at Precession 1 and 40; and Size 0.5 from Distance 17 at
  // Inspiral 300, both holes spinning off the axis, over a minute it does not merge in, where the second spin turns
  // 1.8 times as fast as the main one, at Precession 1 and 40
  // The Orbit Floor that holds two equal holes, their spins none along the orbit, 5.7 r_s apart (orbitFloor)
  const CLOSEST_PAIR = 5.7 / m.companion.orbitFloor(1, 1, 0, 0)
  const PRECESSING = [
    ['the closest equal pair from half again its Orbit Floor at Inspiral 1, Spin 0.9 100 degrees off the axis', { size: 1, distance: 1.5 * 5.7 / SHADOW_RADII, closest: CLOSEST_PAIR, inspiral: 1, share: 1, spin1: [0.9 * Math.sin(1.745), 0, 0.9 * Math.cos(1.745)], spin2: [0, 0, 0], perSecond: 39, frames: 3600, fine: 8 }],
    ['Size 0.7 from Distance 8 at Inspiral 300, both holes spinning off the axis', { size: 0.7, distance: 8, closest: 1.1, inspiral: 300, share: 1, spin1: [0.5, -0.6, 0.3], spin2: [0, 0.7, 0], perSecond: 39, frames: 600, fine: 256 }],
    ['that pair at Precession 40', { size: 0.7, distance: 8, closest: 1.1, inspiral: 300, share: 40, spin1: [0.5, -0.6, 0.3], spin2: [0, 0.7, 0], perSecond: 39, frames: 600, fine: 256 }],
    ['Size 0.5 from Distance 17 at Inspiral 300 over a minute, both holes spinning off the axis', { size: 0.5, distance: 17, closest: 1.1, inspiral: 300, share: 1, spin1: [0.6, 0.2, 0.5], spin2: [-0.3, 0.8, -0.2], perSecond: 39, frames: 3600, fine: 16 }],
    ['that pair at Precession 40', { size: 0.5, distance: 17, closest: 1.1, inspiral: 300, share: 40, spin1: [0.6, 0.2, 0.5], spin2: [-0.3, 0.8, -0.2], perSecond: 39, frames: 3600, fine: 16 }]
  ]

  law('The orbit\'s plane and each hole\'s spin precess by the second post-Newtonian equations, each spin at its own rate and the spins turning each other, the plane taking what they give and J moved by the waves alone, its phase Kepler\'s in the plane carried with no turn of its own: the scene\'s steps against those equations integrated finely, J\'s way, the plane\'s normal and each spin within 1e-6 and the line between the two within 1e-6 rad of it every frame', PRECESSING, (t, [name, pair]) => {
    const fine = finePrecession(pair)
    const stepped = steppedPrecession(pair)
    const off = (a, b) => Math.hypot(...a.map((c, k) => c - b[k]))
    let way = 0
    let line = 0
    let normal = 0
    let spins = 0
    let swung = 0
    for (let frame = 0; frame < stepped.length; frame++) {
      const a = stepped[frame]
      const b = fine[frame]
      way = Math.max(way, off(a.J, b.J))
      line = Math.max(line, off(a.line, b.line))
      normal = Math.max(normal, off(a.m, b.m))
      spins = Math.max(spins, off(a.S1, b.S1), off(a.S2, b.S2))
      swung = Math.max(swung, off(b.J, fine[0].J))
    }
    t.above(`${name}: J's way moved over the run, as the waves took L down along m`, swung, 1e-4)
    t.below(`${name}: J's way off the fine integration's, at the farthest`, way, 1e-6)
    t.below(`${name}: the plane's normal off the fine integration's, at the farthest`, normal, 1e-6)
    t.below(`${name}: a spin off the fine integration's, in the main hole's mass squared, at the farthest`, spins, 1e-6)
    t.below(`${name}: the line between the two off the fine integration's, radians at the farthest`, line, 1e-6)
  })

  law('Under precession each spin keeps its size and the pair its effective spin (S1 / m1 + S2 / m2) . L^, as the equations with each hole\'s own quadrupole keep them (Racine 2008), and the second spin turns about the orbit 1.8 times as fast as the main one at Size 0.5: the scene\'s steps', t => {
    const [, pair] = PRECESSING[4]
    const stepped = steppedPrecession(pair)
    const first = stepped[0]
    const effective = s => s.m.reduce((sum, c, k) => sum + c * (s.S1[k] + s.S2[k] / pair.size), 0)
    let sizes = 0
    let kept = 0
    for (const s of stepped) {
      sizes = Math.max(sizes, Math.abs(Math.hypot(...s.S1) - Math.hypot(...first.S1)), Math.abs(Math.hypot(...s.S2) - Math.hypot(...first.S2)))
      kept = Math.max(kept, Math.abs(effective(s) - effective(first)))
    }
    t.below('a spin\'s size moved over the minute, in the main hole\'s mass squared', sizes, 1e-12)
    t.below('the effective spin moved over the minute', kept, 1e-9)
    // Each spin's turn about the orbit's axis over a second of tiny spins at a gap that stands still: its rate there
    // is (2 + 1.5 q_i) L / r^3 as the other terms are the spins' own size smaller
    const still = { size: 0.5, distance: 8, closest: 1.1, inspiral: 0, share: 40, spin1: [1e-4, 0, 1e-4], spin2: [1e-4, 0, 1e-4], perSecond: 39, frames: 60 }
    const turned = steppedPrecession(still)
    const end = turned[turned.length - 1]
    const azimuth = S => Math.atan2(S[1], S[0])
    const ratio = azimuth(end.S2) / azimuth(end.S1)
    t.above('radians the main hole\'s spin turned about the orbit in the second', Math.abs(azimuth(end.S1)), 0.01)
    t.within('the second spin\'s turn about the orbit over the main one\'s, against (2 + 1.5 m1 / m2) / (2 + 1.5 m2 / m1)', ratio, (2 + 1.5 / 0.5) / (2 + 1.5 * 0.5), 1e-3)
  })
}
