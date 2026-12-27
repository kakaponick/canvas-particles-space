// The real Earth (src/lib/earth.ts): how its camera flies, where the sun stands meanwhile, that it stands at first where a film's
// globe of the same place would, and that it is a body of the scene: what falls to it, what it hides and what it shades
// (step_earth.ts). What its picture is made of are the globe's own laws (air.mjs, sea.mjs, clouds.mjs, photo.mjs); how the pass
// lays it is judged by stills beside a film's globe.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, sceneOf } from './stand_in.mjs'

const RADIAN = Math.PI / 180
const EARTH = 6371
// A sidereal day (IERS), hours
const SIDEREAL = 23.93447

// The Earth's G M, km^3 / s^2 (IERS)
const GM = 398600.4418

export default function earth ({ law }, m) {
  const { layEarthHead, layEarthView, standEarth, layEarth, createEarthFrame, earthRate, earthPace } = m.earth
  const defaults = Object.fromEntries(Object.entries(m.simulation_specs.SIMULATION_SETTING_SPECS).filter(([key]) => key.startsWith('earth')).map(([key, spec]) => [key, spec.default]))
  const stands = (settings, seconds) => {
    const { views: [view], work, head } = createEarthFrame()
    const state = { ...defaults, ...settings }
    const far = EARTH + state.earthHeight
    layEarthHead(head, state)
    layEarthView(view, work, state, head, far * head[2], far * head[5], far * head[8], seconds)
    const onWorld = v => [0, 1, 2].map(k => view.turn[3 * k] * v[0] + view.turn[3 * k + 1] * v[1] + view.turn[3 * k + 2] * v[2])
    const place = onWorld(view.eye)
    const away = Math.hypot(...place)
    const sun = onWorld(view.sun)
    return {
      view, height: away - EARTH, latitude: Math.asin(place[2] / away) / RADIAN, longitude: Math.atan2(place[1], place[0]) / RADIAN,
      sunHeight: Math.asin((sun[0] * place[0] + sun[1] * place[1] + sun[2] * place[2]) / away) / RADIAN
    }
  }

  law('A camera of the Earth begins its flight where a film\'s globe of the same place, lens and sun is seen from', t => {
    for (const [latitude, longitude, height, down, heading, turn, azimuth, sunHeight] of [
      [28.09, 30.76, 419, 38, 39.84, 0, 175, 69], [47.69, -167.18, 419, 22, 65.5, 12, 114.9, 2.4], [-51, 170, 2000, 90, -120, -75, -90, -21]
    ]) {
      const globe = m.globe_view.globeView({
        latitude, longitude, turn, lightX: 0, lightY: 0, swingX: 0, swingY: 0, orbit: { height, angle: 50, falloff: 0, down, heading, sunAzimuth: azimuth, sunHeight }
      })
      const { view } = stands({ earthLatitude: latitude, earthLongitude: longitude, earthHeight: height, earthDown: down, earthHeading: heading, earthRoll: turn, earthSunAt: azimuth, earthSunUp: sunHeight }, 0)
      const apart = (one, other) => Math.max(...other.map((v, k) => Math.abs(one[k] - v)))
      t.below(`${latitude}, ${longitude}: its directions apart`, apart(view.turn, globe.turn), 1e-9)
      t.below(`${latitude}, ${longitude}: its sun`, apart(view.sun, globe.sun), 1e-9)
      t.below(`${latitude}, ${longitude}: its place, km`, apart(view.eye, globe.eye), 1e-5)
    }
  })

  // The station's mean height and period (NASA's, 2020: 419 km, 92.9 minutes), a navigation satellite's (GPS: 20 200 km, half a sidereal day) and
  // a weather satellite's, which stands over one place. The first two are held to what a point's pull gives over the pull with the
  // flattening's share, two thousandths
  law('A camera of the Earth goes round it in the time a satellite of its height does, the ground turning under it', t => {
    const period = height => 2 * Math.PI / earthRate(height) / 60
    t.within('minutes a turn at the station\'s 419 km', period(419), 92.9, 0.003)
    t.within('hours at a navigation satellite\'s 20 200 km', period(20200) / 60, SIDEREAL / 2, 0.005)
    t.within('kilometres of ground a second at 419 km, were it still', earthPace(419), 2 * Math.PI * EARTH / (92.9 * 60), 0.003)
    const over = { earthLatitude: 0, earthLongitude: 105, earthHeight: 35793, earthCourse: 90 }
    for (const hours of [3, 11]) t.near(`degrees a weather satellite has moved over the ground in ${hours} h`, stands(over, hours * 3600).longitude - 105, 0, 0.02)
    // Round once, the station comes back 23 degrees west of where it was, and as far north
    const after = stands({ earthCourse: 44.8 }, period(419) * 60)
    t.near('degrees west a turn later', defaults.earthLongitude - after.longitude, 360 * period(419) / 60 / SIDEREAL, 0.02)
    t.near('and its latitude', after.latitude, defaults.earthLatitude, 0.02)
    t.near('and its height, km', after.height, 419, 1e-6)
  })

  law('The sun of a camera of the Earth stands still among the stars: a quarter of a sidereal day after noon it sets on the ground that turns', t => {
    const noon = { earthLatitude: 0, earthLongitude: 0, earthHeight: 35793, earthCourse: 90, earthSunAt: 0, earthSunUp: 90 }
    t.near('its height at noon, degrees', stands(noon, 0).sunHeight, 90, 1e-4)
    t.near('six hours on', stands(noon, SIDEREAL / 4 * 3600).sunHeight, 0, 0.02)
    t.near('nine hours on', stands(noon, SIDEREAL / 8 * 3 * 3600).sunHeight, -45, 0.02)
  })

  law('A flight past its stretch starts over, the last view flying on while the first comes in over it, and the camera and what is round it go on as they went', t => {
    const settings = { ...defaults, earth: 1, earthTime: 10, earthStretch: 360, earthDissolve: 2 }
    const lap = 360 / earthPace(419) / 10
    const frame = createEarthFrame()
    const world = m.units.createWorld()
    const pivot = 1500
    const pose = new Float64Array(12)
    const fly = (state, dt) => {
      m.units.layLight(world, 1080)
      standEarth(frame, state, world, dt, 1920, 1080, pivot)
      const laid = { yaw: 0, pitch: 0, roll: 0, lookYaw: 0, lookPitch: 0, moveRight: 0, moveUp: 0, moveIn: 0, pivot }
      m.earth.carryCamera(frame, laid)
      m.camera_pose.cameraPose(laid.yaw, laid.pitch, laid.roll, laid.lookYaw, laid.lookPitch, laid.moveRight, laid.moveUp, laid.moveIn, pivot, pose)
      layEarth(frame, new Float32Array(8), state, pose, pivot * frame.head[2], pivot * frame.head[5], pivot * frame.head[8], pivot)
    }
    // Along its own directions the Earth's middle stands still, for the lens keeps its angle to the way flown: the way itself tells how far it is
    const apart = (view, seconds) => Math.max(...stands({}, seconds * 10).view.turn.map((v, k) => Math.abs(v - view.turn[k])))
    fly(settings, 0)
    t.is('the camera cuts as it is aimed', frame.cut, true)
    fly(settings, lap - 0.01)
    t.is('laps before its end', frame.lap, 0)
    const before = frame.carried
    fly(settings, 1.01)
    t.is('and past it', frame.lap, 1)
    t.is('and it cuts there', frame.cut, false)
    t.near('radians the camera went round in that second', frame.carried - before, 1.01 * 10 * earthRate(419), 1e-12)
    t.near('how much of the new view shows a second on, of two', frame.arrived, 0.5, 1e-6)
    t.below('the new view\'s directions apart from a second of flight\'s', apart(frame.views[0], 1), 1e-9)
    t.below('and the last one\'s from its own', apart(frame.views[1], lap + 1), 1e-9)
    let cuts = 0
    for (let k = 0; k < 700; k++) { fly(settings, 0.05); if (frame.cut) cuts++ }
    t.is('times the camera went back to where it started, by its whole laps', cuts, Math.floor(frame.lap / Math.ceil(0.35 / (360 / EARTH))))
    t.below('and the most it stands past the start, radians', frame.carried, 0.35 + 360 / EARTH)
    fly({ ...settings, earthLongitude: 40 }, 0.5)
    t.is('seconds flown once it is aimed elsewhere', frame.run, 0)
  })

  // What a frame of the scene hands the field's step, by its own names
  const { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers } = m.field_step
  const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
  const flownScene = (settings, frames) => {
    const { scene, input } = sceneOf(m, { fieldEnabled: true, numParticles: 100, earth: 1, cameraFloat: 0, ...settings })
    for (let frame = 0; frame < frames; frame++) scene.advance(1 / 60, input)
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    fillStepNumbers(numbers, scene.frame.step, 400, 0)
    return { frame: scene.frame, step: scene.frame.step, numbers, of: name => numbers[STEP_SLOTS[name]], input }
  }

  // The step's own pull is read, in its scene units and frames, and turned into kilometres and seconds of life
  law('The field\'s matter falls to the Earth by the Earth\'s own pull on the flight\'s clock, from whatever height and through whatever lens it is seen: what circles at a satellite\'s height goes round in a satellite\'s time', t => {
    const read = readGlsl(cutFunction(text, 'pullAt', ['dist', 'shadow', 'unitScale']).text, CARD)
    for (const [what, sets] of [
      ['the station, as in life', {}], ['the station, 300 times as fast', { earthTime: 300 }], ['40 000 km, 600 times', { earthHeight: 40000, earthLens: 40, earthTime: 600 }],
      ['the whole Earth through a long lens, as in life', { earthHeight: 1490814, earthLens: 0.62 }], ['and 3000 times', { earthHeight: 1490814, earthLens: 0.62, earthTime: 3000 }]
    ]) {
      const { frame, step, numbers, of, input } = flownScene(sets, 3)
      const unit = of('holeDepth') / of('focal')
      const km = frame.earth.unit
      const clock = input.settings.earthTime / 60
      for (const [body, radius, hours] of [['the station', EARTH + 419, 92.9 / 60], ['a navigation satellite', EARTH + 20200, SIDEREAL / 2]]) {
        const [pull] = read({}, '', [`pullAt(${(radius / km).toFixed(6)}, ${(step.holeRadius * step.holeMass * unit).toExponential(9)}, ${unit.toExponential(9)})`], { u_step: numbers })
        const turn = 2 * Math.PI * Math.sqrt(radius / (pull * km / (clock * clock))) / 3600
        t.within(`${what}: hours ${body} goes round in`, turn, hours, 0.005)
      }
      t.below(`${what}: the speed of what skims the ground, in the world's light`, Math.sqrt(GM / EARTH) / km * clock / (of('light') * unit), 0.0101)
      t.within(`${what}: how high over the ground it is taken, km`, (step.captureRadius / step.holeRadius - 1) * EARTH, 80, 1e-4)
      t.is(`${what}: what stands in the main body's place pulls`, of('hasHole'), 1)
    }
    t.near('with no air it is taken at the ground, in the Earth\'s radii', (({ step }) => step.captureRadius / step.holeRadius)(flownScene({ earthAir: 0 }, 2)), 1, 1e-12)
  })

  // The painter sees by its own numbers and the field's strokes by the scene's pose. The two are one camera where the Earth's middle,
  // its axis and the sun stand alike for both
  law('The scene\'s camera is the one the Earth is painted from, wherever the flight, the viewer\'s turns of it, a lap and the lens have brought it', t => {
    for (const [what, sets, frames] of [
      ['at rest', {}, 1], ['two seconds of flight at 500 times', { earthTime: 500, earthStretch: 0 }, 120], ['past two laps', { earthTime: 100, earthStretch: 400 }, 90],
      ['its head turned by Orbit Angle over a place', { cameraYaw: 35, cameraPitch: 20, earthTime: 200 }, 30],
      ['turned round the whole Earth and up over it', { earthPlace: 0, cameraYaw: 35, cameraPitch: 20, earthTime: 200 }, 30],
      ['its head turned, rolled and moved', { cameraLookYaw: 12, cameraLookPitch: -7, cameraRoll: 25, cameraMoveRight: 0.3, cameraMoveUp: 0.2, cameraMoveIn: -0.5, earthRoll: 15, earthTime: 200 }, 30],
      ['the whole Earth through a long lens', { earthHeight: 1490814, earthLens: 0.62, earthDown: 90, earthTime: 360, cameraYaw: 10 }, 60]
    ]) {
      const { frame } = flownScene(sets, frames)
      const { earth, step } = frame
      const view = earth.views[0]
      const turn = frame.composite.turn
      const seen = v => [0, 1, 2].map(row => turn[3 * row] * v[0] + turn[3 * row + 1] * v[1] + turn[3 * row + 2] * v[2])
      const flip = v => [v[0], -v[1], -v[2]]
      const apart = (one, other) => Math.max(...one.map((v, k) => Math.abs(v - other[k])))
      t.below(`${what}: the way to the north, apart`, apart(flip(seen(earth.north)), [view.turn[6], view.turn[7], view.turn[8]]), 1e-6)
      t.below(`${what}: the way to the sun`, apart(flip(seen(earth.sun)), [...view.sun]), 1e-6)
      const middle = [...step.earth.slice(0, 3)].map(v => v * earth.unit)
      t.below(`${what}: the Earth's middle, shares of its distance`, apart(flip(middle), [...view.eye].map(v => -v)) / Math.hypot(...middle), 1e-6)
      t.within(`${what}: the focal length, CSS pixels`, step.focal, 540 / earth.lens, 1e-9)
    }
  })

  // Where the painter's camera is over the ground, from the turn it sees the Earth by
  law('Orbit Angle turns the camera\'s head over a place, whose fine maps end near by, and carries it round the whole Earth', t => {
    const under = sets => {
      const { turn, eye } = flownScene({ ...AT_REST, earthTime: 0, ...sets }, 1).frame.earth.views[0]
      return [0, 1, 2].map(k => turn[3 * k] * eye[0] + turn[3 * k + 1] * eye[1] + turn[3 * k + 2] * eye[2])
    }
    const apart = (a, b) => Math.acos(Math.min((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)), 1)) / RADIAN
    t.near('degrees of ground a turn of 35 takes it over the Nile', apart(under({}), under({ cameraYaw: 35 })), 0, 0.001)
    t.near('and an elevation of 20', apart(under({}), under({ cameraPitch: 20 })), 0, 0.001)
    const whole = { earthPlace: 0, earthDown: 90, earthHeight: 30000 }
    t.near('and over the whole Earth, looking down', apart(under(whole), under({ ...whole, cameraYaw: 35 })), 35, 0.001)
    t.near('its height there, km', Math.hypot(...under({ ...whole, cameraYaw: 35 })) - EARTH, 30000, 0.01)
  })

  // What goes round with the camera: the circle's rate in the scene and the pull there are of one G M. The camera's place is read off
  // its pose, q = A (p - c) + b
  law('Matter that circles the Earth at the camera\'s height keeps beside the camera', t => {
    const { scene, input } = sceneOf(m, { ...AT_REST, earth: 1, earthTime: 300, earthStretch: 0 })
    const { step } = scene.frame
    const { frame } = scene
    // The camera from the Earth's middle, CSS pixels at its distance
    const beside = () => {
      const pose = new Float64Array(12)
      m.camera_pose.cameraPose(step.cameraYaw, step.cameraPitch, step.cameraRoll, step.cameraLookYaw, step.cameraLookPitch, step.cameraMoveRight, step.cameraMoveUp, step.cameraMoveIn, step.holeDepth, pose)
      const middle = [step.holeWorldX, step.holeWorldY, step.holeWorldZ - step.holeDepth]
      return [0, 1, 2].map(k => -(pose[k] * pose[9] + pose[3 + k] * pose[10] + pose[6 + k] * pose[11] + middle[k]) * step.focal / step.holeDepth)
    }
    scene.advance(1 / 60, input)
    const from = beside()
    for (let k = 0; k < 10; k++) scene.advance(1 / 60, input)
    const to = beside()
    const far = Math.hypot(...to)
    const rate = Math.acos((from[0] * to[0] + from[1] * to[1] + from[2] * to[2]) / (far * Math.hypot(...from))) / 10
    const gm = step.holeMass * step.light ** 2 * step.holeRadius / (2 * m.units.SHADOW_RADII)
    t.within('radians the camera goes round a frame', rate, Math.sqrt(gm / far ** 3), 1e-6)
    t.within('and the Earth\'s distance in its radii', far / step.holeRadius, (EARTH + 419) / EARTH, 1e-9)
    t.near('the way matter born in orbit turns, along the Earth\'s axis', step.swirlX * frame.earth.north[0] + step.swirlY * frame.earth.north[1] + step.swirlZ * frame.earth.north[2], 1, 1e-9)
  })

  // Held against the geometry worked out another way: the way from the camera to a place, tried point by point against the ball; and
  // the sun's disc, tried point by point against its edge
  law('The Earth hides what stands behind it from the camera and shades what stands behind it from the sun, the sun\'s disc going behind its edge by the share of it covered', t => {
    const over = readGlsl(cutFunction(text, 'earthOver', ['at', 'middle', 'far', 'way', 'along', 'miss', 'under']).text, CARD)
    const lit = readGlsl(cutFunction(text, 'earthLit', ['at', 'sun', 'off', 'behind', 'over', 'open']).text, CARD)
    const middle = [300, -200, 1400]
    const radius = 1300
    const sun = [0.6, -0.48, 0.64]
    const earth = new Float32Array([...middle, radius, ...sun, 0])
    let state = 7
    const chance = () => { state = (state * 16807) % 2147483647; return state / 2147483647 }
    const inside = p => Math.hypot(p[0] - middle[0], p[1] - middle[1], p[2] - middle[2]) < radius
    let wrong = 0
    let hidden = 0
    let tried = 0
    while (tried < 400) {
      const at = [6000 * (chance() - 0.5), 6000 * (chance() - 0.5), 6000 * chance()]
      if (inside(at)) continue
      tried++
      let met = false
      for (let step = 1; step < 4000 && !met; step++) met = inside(at.map(v => v * step / 4000))
      const [said] = over({}, '', [`earthOver(vec3(${at.map(v => v.toFixed(5)).join(', ')}))`], { u_earth: earth })
      if ((said > 0) !== met) wrong++
      if (met) hidden++
    }
    t.is('places told otherwise than their line of sight meets the ball, of 400', wrong, 0)
    t.above('of them hidden', hidden, 60)
    // Past the edge by some shares of the sun's half width, 3 radii behind
    const aside = [0.8, 0.36, -0.48]
    const half = 695700 / 149597870.7
    for (const share of [-1.2, -0.7, -0.2, 0, 0.5, 0.9, 1.3]) {
      const behind = 3 * radius
      const out = radius - share * behind * half
      const at = middle.map((v, k) => v - sun[k] * behind + aside[k] * out)
      let open = 0
      let all = 0
      for (let x = -0.995; x < 1; x += 0.01) for (let y = -0.995; y < 1; y += 0.01) if (x * x + y * y < 1) { all++; if (x > share) open++ }
      const [said] = lit({}, '', [`earthLit(vec3(${at.map(v => v.toFixed(5)).join(', ')}))`], { u_earth: earth })
      t.near(`the sun's share left where the edge stands ${share} of its half width past its middle`, said, open / all, 0.01)
    }
    earth[7] = 0.25
    const deep = middle.map((v, k) => v - sun[k] * 2 * radius)
    t.near('and in the middle of the shadow what Night Light keeps', lit({}, '', [`earthLit(vec3(${deep.map(v => v.toFixed(5)).join(', ')}))`], { u_earth: earth })[0], 0.25, 1e-4)
  })
}
