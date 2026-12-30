// The real Earth (src/lib/earth.ts): how its camera flies, where the sun stands meanwhile, that it stands at first where a film's
// globe of the same place would, and that it is a body of the scene: what falls to it, what it hides and what it shades
// (step_ball.ts). What its picture is made of are the globe's own laws (air.mjs, sea.mjs, clouds.mjs, photo.mjs); how the pass
// lays it is judged by stills beside a film's globe.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, realEarth, sceneOf } from './stand_in.mjs'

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
    const settings = { ...m.particle_store.useParticleStore.getState(), ...realEarth(m), earthTime: 10, earthStretch: 360, earthDissolve: 2 }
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
      const middle = [pivot * frame.head[2], pivot * frame.head[5], pivot * (frame.head[8] - 1)]
      for (let k = 0; k < 3; k++) frame.middle[k] = pose[3 * k] * middle[0] + pose[3 * k + 1] * middle[1] + pose[3 * k + 2] * middle[2] + pose[9 + k]
      layEarth(frame, new Float32Array(8), state, pose)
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
    const { scene, input } = sceneOf(m, { fieldEnabled: true, numParticles: 100, ...realEarth(m), cameraFloat: 0, ...settings })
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
      const middle = [...step.ball.slice(0, 3)].map(v => v * earth.unit)
      t.below(`${what}: the Earth's middle, shares of its distance`, apart(flip(middle), [...view.eye].map(v => -v)) / Math.hypot(...middle), 1e-6)
      t.within(`${what}: the focal length, CSS pixels`, step.focal, 540 / Math.tan((sets.earthLens ?? defaults.earthLens) * RADIAN / 2), 1e-9)
    }
  })

  // A ray over the edge meets air alone, so its light is the same from anywhere on it: a camera that backs off or flies on under one sun
  // sees at each height over the edge what it saw. The photograph is ISS061-E-123466 of earth_places.ts. Goes red where its light is given by the
  // camera's kilometres from its place, or looked up by the place the ray passes
  law('What a photograph tells of the Earth\'s edge holds wherever the camera goes under its sun: backed off by the wheel or a lap flown, each height over the edge is read from the same height of the photograph', t => {
    const { PHOTO_GLSL, photoView, photoStands, photoLaid } = m.globe_photo
    const photo = { latitude: 47.61, longitude: -166.44, height: 419, angle: 5.70893, down: 19.0734, heading: 90, turn: 0.3696, sun: [90, -21.2] }
    const { turn: turned, eye: stood } = photoView(photo, 5568, 1856)
    const stands = photoStands(photo)
    const along = v => [0, 1, 2].map(row => turned[3 * row] * v[0] + turned[3 * row + 1] * v[1] + turned[3 * row + 2] * v[2])
    const placed = { u_photoEye: [...stood], u_photoHolds: [1, 1, 0.04, 4.1 * RADIAN] }
    const numbers = { ...placed, u_photoSun: along(stands.sun) }
    const lens = photoView(photo, 5568, 1856).lens
    const edge = readGlsl(cutFunction(PHOTO_GLSL, 'photoEdge').text, CARD)
    const holds = readGlsl(cutFunction(PHOTO_GLSL, 'photoEdgeHolds').text, CARD)
    const said = v => `vec3(${v.map(one => one.toFixed(8)).join(', ')})`
    const { sets } = m.preset_scenes.SCENE_PRESETS.find(({ id }) => id === 'orbital-sunrise')
    const far = (EARTH + 419) / EARTH
    let least = 1
    let off = 0
    let inside = 1
    let before = null
    let jump = 0
    for (const [seconds, reach] of [[0, 1], [5, 1], [11, 1], [21, 1], [24, 1], [5, 0.98], [5, 0.95], [5, 0.8], [5, 0.64], [5, 0.51], [5, 0.41], [5, 0.33], [5, 0.26], [5, 0.21]]) {
      const shares = []
      const { earth } = flownScene({ ...sets, fieldEnabled: false, earthTime: 60 * seconds, cameraMoveIn: far - far / reach }, 2).frame
      const { turn, eye, sun } = earth.views[0]
      const onWorld = v => [0, 1, 2].map(k => turn[3 * k] * v[0] + turn[3 * k + 1] * v[1] + turn[3 * k + 2] * v[2])
      const laid = photoLaid([{ away: Math.hypot(...onWorld(eye).map((v, k) => v - stands.at[k])), shows: stands.shows, parted: Math.hypot(...onWorld(sun).map((v, k) => v - stands.sun[k])) }])
      const passes = (x, y) => {
        const toward = [-x, -y, 1].map(v => v / Math.hypot(x, y, 1))
        const back = toward.reduce((sum, v, k) => sum + v * eye[k], 0)
        const lowest = toward.map((v, k) => eye[k] - v * back)
        return { toward, near: Math.hypot(...lowest), lowest }
      }
      for (const x of [-0.06, 0, 0.06]) {
        for (const height of [5, 20, 40, 60]) {
          // The higher on the frame the farther over the edge
          let [low, high] = [-0.2, 0.2]
          for (let k = 0; k < 60; k++) { const y = (low + high) / 2; if (passes(x, y).near < EARTH + height) low = y; else high = y }
          const { toward, near, lowest } = passes(x, high)
          const side = along(onWorld(lowest.map(v => v / near)))
          const its = edge({}, `vec3 its = photoEdge(${said(side)}, ${near.toFixed(6)});`, ['its.x', 'its.y', 'its.z'], placed)
          const [share] = holds({}, '', [`photoEdgeHolds(${said(side)}, ${said(along(onWorld(toward)))}, ${said(along([...onWorld(sun)]))}, ${said(its)})`], numbers)
          shares.push(share * laid.share)
          if (x === 0) least = Math.min(least, share * laid.share)
          // The photograph's own ray to there, and how high it passes
          const way = its.map((v, k) => v - stood[k])
          const length = Math.hypot(...way)
          inside = Math.min(inside, 1 - Math.abs(way[0] / way[2]) / lens[0], 1 - Math.abs(way[1] / way[2]) / lens[1])
          const back = way.reduce((sum, v, k) => sum + v / length * stood[k], 0)
          off = Math.max(off, Math.abs(Math.hypot(...way.map((v, k) => stood[k] - v / length * back)) - EARTH - height))
        }
      }
      shares.forEach((share, k) => { if (before) jump = Math.max(jump, Math.abs(share - before[k])) })
      before = shares
    }
    t.above('the least share of it laid down the middle, from 5 to 60 km over the edge', least, 0.98)
    t.below('and the most it changes at the frame\'s sides from one notch of the wheel to the next', jump, 0.05)
    t.below('how far off its own height a ray is read from the photograph, km', off, 0.05)
    t.above('the nearest it is read to the photograph\'s sides, of half its picture', inside, 0.04)
  })

  // As the page's hand turns the wheel (zoomCamera of particle_canvas.tsx): the point held is read once, then each frame's zoom is laid with
  // the pan that keeps it
  law('A wheel turned over the Earth keeps the place under the pointer there, whatever part of the frame it is over and however near it comes', t => {
    const { pictureAt, lookHolding, panFor, fitZoom } = m.camera_hand
    const globe = m.preset_scenes.SCENE_PRESETS.find(({ id }) => id === 'earth').sets
    for (const [x, y, sets] of [[500, 640], [420, 260], [1700, 900], [960, 540], [750, 400, globe]]) {
      const { scene, input } = sceneOf(m, sets ?? { ...AT_REST, ...realEarth(m), earthTime: 0 })
      const seen = { zoom: 1, x: 0, y: 0, centreX: 0, centreY: 0, radius: 0, width: 0, height: 0 }
      const held = { x: 0, y: 0 }
      const now = { x: 0, y: 0 }
      const look = { x: 0, y: 0 }
      scene.advance(1 / 60, input)
      scene.seeZoom(seen)
      pictureAt(seen, x, y, held)
      let worst = 0
      for (let zoom = 1.06; zoom < 12; zoom *= 1.06) {
        input.settings.cameraZoom = fitZoom(zoom)
        lookHolding(seen, held.x, held.y, x, y, input.settings.cameraZoom, look)
        panFor(look, seen, { x: 0, y: 0 }, input.settings)
        scene.advance(1 / 60, input)
        scene.seeZoom(seen)
        pictureAt(seen, x, y, now)
        worst = Math.max(worst, Math.hypot(now.x - held.x, now.y - held.y) * seen.zoom)
      }
      t.below(`${sets ? 'over the globe of the preset Earth, ' : ''}at ${x}, ${y}: how far it goes from the pointer, CSS pixels`, worst, 0.5)
    }
  })

  // The place of the ground seen at a point of the screen, and the point it is seen at, by the frame's own view, pan and zoom
  law('A hand that turns or slides the view over the Earth has the ground go with it, near or far and however long the lens', t => {
    const R = EARTH
    for (const [what, sets] of [
      ['a place, at rest', {}], ['a place at Zoom 6.5, the frame off the axis', { cameraZoom: 6.5, cameraX: -0.3, cameraY: -0.19 }], ['a place at Zoom 40', { cameraZoom: 40, cameraY: -0.2 }],
      ['the whole Earth', { earthPlace: 0, earthHeight: 30000, earthDown: 90 }], ['the whole Earth at Zoom 8', { earthPlace: 0, earthHeight: 30000, earthDown: 90, cameraZoom: 8 }]
    ]) {
      const { scene, input } = sceneOf(m, { ...AT_REST, ...realEarth(m), earthTime: 0, ...sets })
      const seen = { zoom: 1, x: 0, y: 0, centreX: 0, centreY: 0, radius: 0, width: 0, height: 0 }
      const ground = { degrees: 0, radius: 0 }
      const at = [900, 600]
      scene.advance(1 / 60, input)
      const lens = () => {
        scene.seeZoom(seen)
        const { frame } = scene
        return { view: frame.earth.views[0], x: seen.x, y: seen.y, zoom: seen.zoom, vx: frame.vanishX, vy: frame.vanishY, focal: frame.step.focal }
      }
      const placeAt = (x, y) => {
        const { view: { turn, eye }, ...l } = lens()
        const ray = [(l.x + (x - l.x) / l.zoom - l.vx) / l.focal, (l.vy - l.y - (y - l.y) / l.zoom) / l.focal, -1]
        const a = ray[0] ** 2 + ray[1] ** 2 + 1
        const b = eye[0] * ray[0] + eye[1] * ray[1] - eye[2]
        const far = (-b - Math.sqrt(b * b - a * (eye[0] ** 2 + eye[1] ** 2 + eye[2] ** 2 - R * R))) / a
        const p = ray.map((v, k) => eye[k] + far * v)
        return [0, 1, 2].map(k => turn[3 * k] * p[0] + turn[3 * k + 1] * p[1] + turn[3 * k + 2] * p[2])
      }
      const shownAt = place => {
        const { view: { turn, eye }, ...l } = lens()
        const p = [0, 1, 2].map(k => turn[k] * place[0] + turn[3 + k] * place[1] + turn[6 + k] * place[2] - eye[k])
        const x = l.vx - p[0] / p[2] * l.focal
        const y = l.vy + p[1] / p[2] * l.focal
        return [l.x + (x - l.x) * l.zoom, l.y + (y - l.y) * l.zoom]
      }
      const place = placeAt(...at)
      scene.seeGround(...at, ground)
      const { cameraYaw, cameraPitch } = input.settings
      const goes = sets => {
        Object.assign(input.settings, { cameraYaw, cameraPitch, cameraMoveRight: 0, cameraMoveUp: 0, ...sets })
        scene.advance(1 / 60, input)
        const now = shownAt(place)
        return [now[0] - at[0], now[1] - at[1]]
      }
      const near = (words, went, to) => t.below(`${what}: ${words}, how far off the hand's 40 px, px`, Math.hypot(went[0] - to[0], went[1] - to[1]), 8)
      near('turned right', goes({ cameraYaw: cameraYaw + 40 * ground.degrees }), [40, 0])
      near('turned down', goes({ cameraPitch: cameraPitch + 40 * ground.degrees }), [0, 40])
      near('slid right', goes({ cameraMoveRight: -40 / ground.radius }), [40, 0])
      near('slid down', goes({ cameraMoveUp: 40 / ground.radius }), [0, 40])
    }
  })

  // The same of a planet that wears a map, whose places lie along the scene's axes: seen by the turn of the camera and where its middle is drawn
  law('A hand that turns or slides a globe has its ground go with it, whole or near', t => {
    const { sets } = m.preset_scenes.SCENE_PRESETS.find(({ id }) => id === 'earth')
    for (const cameraZoom of [1, 4, 20]) {
      const { scene, input } = sceneOf(m, { ...sets, cameraZoom, cameraYaw: 25, cameraPitch: 10 })
      const seen = { zoom: 1, x: 0, y: 0, centreX: 0, centreY: 0, radius: 0, width: 0, height: 0 }
      const ground = { degrees: 0, radius: 0 }
      const at = [900, 600]
      const lens = () => {
        scene.advance(1 / 60, input)
        scene.seeZoom(seen)
        const { frame } = scene
        return { ...seen, middle: [...frame.system.images[0].place[0]], turn: [...frame.composite.turn], vx: frame.vanishX, vy: frame.vanishY, focal: frame.step.focal }
      }
      const from = lens()
      const [x, y, z, R] = from.middle
      const ray = [(from.x + (at[0] - from.x) / from.zoom - from.vx) / from.focal, (from.y + (at[1] - from.y) / from.zoom - from.vy) / from.focal, 1]
      const a = ray[0] ** 2 + ray[1] ** 2 + 1
      const b = x * ray[0] + y * ray[1] + z
      const far = (b - Math.sqrt(b * b - a * (x * x + y * y + z * z - R * R))) / a
      const on = [far * ray[0] - x, far * ray[1] - y, far - z]
      const place = [0, 1, 2].map(k => from.turn[k] * on[0] + from.turn[3 + k] * on[1] + from.turn[6 + k] * on[2])
      t.is(`Zoom ${cameraZoom}: the scene tells how its ground goes`, scene.seeGround(...at, ground), true)
      const goes = moved => {
        Object.assign(input.settings, { cameraYaw: 25, cameraPitch: 10, cameraMoveRight: 0, cameraMoveUp: 0, ...moved })
        const l = lens()
        const p = [0, 1, 2].map(k => l.middle[k] + l.turn[3 * k] * place[0] + l.turn[3 * k + 1] * place[1] + l.turn[3 * k + 2] * place[2])
        return [l.x + (l.vx + l.focal * p[0] / p[2] - l.x) * l.zoom - at[0], l.y + (l.vy + l.focal * p[1] / p[2] - l.y) * l.zoom - at[1]]
      }
      const near = (words, went, to) => t.below(`Zoom ${cameraZoom}: ${words}, how far off the hand's 40 px, px`, Math.hypot(went[0] - to[0], went[1] - to[1]), 8)
      near('turned right', goes({ cameraYaw: 25 + 40 * ground.degrees }), [40, 0])
      near('turned down', goes({ cameraPitch: 10 + 40 * ground.degrees }), [0, 40])
      near('slid right', goes({ cameraMoveRight: -40 / ground.radius }), [40, 0])
      near('slid down', goes({ cameraMoveUp: 40 / ground.radius }), [0, 40])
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
    const { scene, input } = sceneOf(m, { ...AT_REST, ...realEarth(m), earthTime: 300, earthStretch: 0 })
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
    const over = readGlsl(cutFunction(text, 'ballOver', ['at', 'middle', 'far', 'way', 'along', 'miss', 'under']).text, CARD)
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
      const [said] = over({}, '', [`ballOver(vec3(${at.map(v => v.toFixed(5)).join(', ')}))`], { u_ball: earth })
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
      const [said] = lit({}, '', [`earthLit(vec3(${at.map(v => v.toFixed(5)).join(', ')}))`], { u_ball: earth })
      t.near(`the sun's share left where the edge stands ${share} of its half width past its middle`, said, open / all, 0.01)
    }
    earth[7] = 0.25
    const deep = middle.map((v, k) => v - sun[k] * 2 * radius)
    t.near('and in the middle of the shadow what Night Light keeps', lit({}, '', [`earthLit(vec3(${deep.map(v => v.toFixed(5)).join(', ')}))`], { u_ball: earth })[0], 0.25, 1e-4)
  })

  // The Earth, the Moon and the Sun as they are, on the Earth's own mass: r_s over its radius 1.39e-9 (GM above), and the others' by
  // theirs (IAU 2015, DE440): a Moon of 1/81.3 of it 384 400 km off, a Sun of 332 946 of them an astronomical unit off
  const WIDE = 0.04
  const LIGHT = 299792.458
  const own = 2 * GM / (LIGHT ** 2 * EARTH) * WIDE * m.units.SHADOW_RADII
  const MOON = { name: 'Moon', mass: own * 0.0123, radius: WIDE * 1737.4 / EARTH, closest: WIDE * 384400 / EARTH, tilt: 40, phase: 30 }
  const SUN = { name: 'Sun', face: 'sun', mass: own * 332946, radius: WIDE * 695700 / EARTH, closest: WIDE * 149597870.7 / EARTH, tilt: 50, phase: 100, heat: 5772 }
  const skies = (settings = {}) => ({ ...realEarth(m, [MOON, SUN], { mass: own, radius: WIDE }), fieldEnabled: false, cameraFloat: 0, earthStretch: 0, ...settings })
  const flown = (settings, frames, dt = 1 / 30) => {
    const { scene, input } = sceneOf(m, settings)
    scene.advance(0, input)
    for (let k = 0; k < frames; k++) scene.advance(dt, input)
    return scene
  }

  law('The list keeps the flight\'s clock: of the Earth\'s own mass its light goes as fast as nature\'s, the Moon goes round it in its month and the Earth round the Sun in its year, while the camera goes round in a satellite\'s time', t => {
    const time = 3000
    const scene = flown(skies({ earthTime: time }), 0)
    const { earth, step } = scene.frame
    t.within('kilometres a second of life the scene\'s light goes', step.light * 60 * step.holeDepth / step.focal * earth.unit / time, LIGHT, 1e-6)
    const places = () => [0, 1, 2].map(i => [...scene.system.place.slice(3 * i, 3 * i + 3)])
    const from = places()
    const { input } = sceneOf(m, skies({ earthTime: time }))
    const seconds = 4
    for (let k = 0; k < 60 * seconds; k++) scene.advance(1 / 60, input)
    const to = places()
    const turned = (a, b) => Math.acos(Math.min((a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (Math.hypot(...a) * Math.hypot(...b)), 1))
    const days = angle => seconds * time * 2 * Math.PI / angle / 86400
    // From Kepler's third law with both masses; the year's is the Gaussian one
    t.within('the Moon\'s month, days', days(turned(from[1], to[1])), 2 * Math.PI * Math.sqrt(384400 ** 3 / (GM * 1.0123)) / 86400, 2e-3)
    t.within('the year, days', days(turned(from[2], to[2])), 365.2568983, 2e-3)
  })

  law('A camera that flies round the Earth goes with its row: with the Sun at the centre and the Earth on its orbit it sees the ground, the Moon and the Sun where it does with the Earth at the centre, and its height stays', t => {
    const settings = { earthTime: 200, earthHeight: 400 }
    // The same three laid from the Sun: the Earth stands off it the other way
    const turned = skies(settings)
    const list = [{ ...SUN, closest: undefined, tilt: undefined, phase: undefined }, { name: 'Earth', face: 'earth', mass: own, radius: WIDE, closest: SUN.closest, tilt: SUN.tilt, phase: SUN.phase - 180 }, { ...MOON, round: 'Earth' }]
      .map(body => Object.fromEntries(Object.entries(body).filter(([, value]) => value !== undefined)))
    const one = flown(turned, 90).frame
    const other = flown({ ...turned, starSystem: m.star_system.starSystemText(list) }, 90).frame
    const apart = (a, b) => Math.max(...Array.from(a, (v, k) => Math.abs(v - b[k])))
    t.below('the directions of the ground apart', apart(one.earth.views[0].turn, other.earth.views[0].turn), 1e-6)
    t.below('the camera\'s place over it, km', apart(one.earth.views[0].eye, other.earth.views[0].eye), 0.01)
    t.near('its height, km', Math.hypot(...other.earth.views[0].eye) - EARTH, 400, 0.01)
    // By 1e-4 of a radian, the angle the Earth goes on by while the Sun's light is on its way (20 arcseconds)
    t.below('the way to the sun', apart(one.earth.views[0].sun, other.earth.views[0].sun), 2e-4)
    const toward = (frame, i) => { const p = frame.system.images[0].place[i]; const far = Math.hypot(p[0], p[1], p[2]); return [p[0] / far, p[1] / far, p[2] / far] }
    t.below('the way to the Moon as it is drawn', apart(toward(one, 1), toward(other, 2)), 2e-4)
    t.below('and to the Sun', apart(toward(one, 2), toward(other, 0)), 2e-4)
  })

  law('The list\'s star is the Earth\'s sun: its light on the ground comes from where it is drawn, matter\'s shadow with it, it sets where the ground hides it, and its strength is a black body\'s of its size and distance', t => {
    const scene = flown(skies({ earthTime: 100 }), 0)
    const { input } = sceneOf(m, skies({ earthTime: 100 }))
    let [behind, wrong, off] = [0, 0, 0]
    for (let k = 0; k < 120; k++) {
      scene.advance(0.5, input)
      const { earth, system, step } = scene.frame
      const image = system.images[0]
      const at = system.seen.slice(12, 15)
      const far = Math.hypot(at[0], at[1], at[2])
      const { sun } = earth.views[0]
      off = Math.max(off, Math.hypot(at[0] / far - sun[0], at[1] / far + sun[1], at[2] / far + sun[2]), Math.hypot(...[0, 1, 2].map(c => step.ball[4 + c] - at[c] / far)))
      const down = [...earth.middle].map(v => v * earth.unit)
      const away = Math.hypot(...down)
      const from = Math.acos((at[0] * down[0] + at[1] * down[1] + at[2] * down[2]) / (far * away))
      const hidden = from < Math.asin(EARTH / away)
      if (hidden) behind++
      // Behind the plane through the edge it is under the Earth's layer, whether the ground hides it or the air is before it
      if (hidden && [...image.order.slice(0, image.count)].includes(2) && !image.behind[2]) wrong++
    }
    t.below('radians between the ground\'s sun and the one drawn, at most: its light late by 8 minutes and the ground 400 km under the camera', off, 2e-4)
    t.above('of 120 places of a lap, those the ground hides it at', behind, 20)
    t.is('of them drawn before the Earth', wrong, 0)
    const strengthAt = more => [...flown(skies(more), 0).frame.earth.sunlit]
    const [, usual] = strengthAt({})
    const starred = (star) => [...flown({ ...skies(), ...realEarth(m, [MOON, { ...SUN, ...star }], { mass: own, radius: WIDE }) }, 0).frame.earth.sunlit]
    // (the level is counted by the brightest star's own place, so a wider one there is as bright; an orbit that comes nearer is not)
    t.within('light at the Earth\'s distance from a sun of the Sun\'s heat', usual, 1, 0.03)
    t.within('at twice its nearest, a quarter', starred({ eccentricity: 1 / 3, phase: 180 })[1] / starred({ eccentricity: 1 / 3, phase: 0 })[1], 0.25, 0.002)
    const cold = starred({ heat: 3500 })
    t.below('a colder star\'s blue over its red, over the Sun\'s', cold[2] / cold[0], 0.5)
  })

  const { EARTH_LIGHT_GLSL } = m.earth_light
  const lightText = `uniform float u_day_unit; uniform float u_day_contrast; uniform vec3 u_earthNowNewer; uniform int u_earthStar; uniform int u_earthBefore;
${EARTH_LIGHT_GLSL.replaceAll('u_earthDay_', 'u_day_')}`
  const lightOf = name => readGlsl(cutFunction(lightText, name).text, CARD)

  // Tried another way: the star's disc point by point, each against the moon's ball on the line from the ground
  law('The Moon\'s shadow falls where the star\'s disc is covered as the ground sees it, through the half shade and into the dark', t => {
    const opened = lightOf('openAt')
    const unit = 1e-3
    const middle = [0, 0, -6771]
    const now = [0, 0, 6771]
    const sun = [0, 0.5, -Math.sqrt(0.75)]
    const sunAt = 149597870.7
    const others = new Float32Array(4 * m.star_system.SYSTEM_MOST)
    const flip = v => [v[0], -v[1], -v[2]]
    // The ground straight under the camera, and a Moon so far off the line from it to the Sun
    const ground = [0, 0, EARTH]
    for (const aside of [0, 80, 1500, 3000, 3600]) {
      const moon = ground.map((v, k) => v - sun[k] * 376000 + (k === 0 ? aside : 0))
      others.set([...flip(moon).map(v => v * unit), 1737.4 * unit], 4)
      others.set([...flip(sun.map(v => -v * sunAt)).map(v => v * unit), 695700 * unit], 8)
      let [open, all] = [0, 0]
      const to = sun.map((v, k) => -v * sunAt - ground[k])
      const far = Math.hypot(...to)
      const way = to.map(v => v / far)
      const side = [1, 0, 0]
      const up = [way[1] * side[2] - way[2] * side[1], way[2] * side[0] - way[0] * side[2], way[0] * side[1] - way[1] * side[0]]
      for (let x = -0.99; x < 1; x += 0.02) {
        for (let y = -0.99; y < 1; y += 0.02) {
          if (x * x + y * y >= 1) continue
          all++
          const p = to.map((v, k) => v + 695700 * (x * side[k] + y * up[k]))
          const long = Math.hypot(...p)
          const ray = p.map(v => v / long)
          const off = moon.map((v, k) => v - ground[k])
          const along = off[0] * ray[0] + off[1] * ray[1] + off[2] * ray[2]
          if (Math.hypot(...off.map((v, k) => v - along * ray[k])) > 1737.4) open++
        }
      }
      const [said] = opened({}, '', ['openAt(vec2(0.0))'], { u_day_unit: unit, u_earthNowNewer: now, u_earthStar: 2, u_bodyCount: 3, u_bodyShades: 2, u_bodyOthers: others })
      t.near(`the Moon ${aside} km off the line: the share of the disc open`, said, open / all, 0.01)
    }
    t.is('and the camera stood over that ground', middle[2] + now[2], 0)
  })

  // The print is the globe's own text at the two lights
  law('A print brought down by the pass is the print the globe makes under so much less light', t => {
    const text = cutFunction(m.globe_shader.GLOBE_FRAGMENT, 'developed', ['light', 'falls', 'told', 'veil', 'lens', 'print', 'bright']).text
    const print = readGlsl(`uniform vec4 u_look; uniform vec3 u_print; uniform vec4 u_camera; vec3 v_veil = vec3(0.0); vec2 v_at = vec2(0.0);\n${text}`, CARD)
    const looks = { u_look: [0, 1, 0, 1.4], u_print: [1.3, 0, 1.45], u_camera: [1.05, 1, 0.94, 0] }
    const brought = lightOf('shaded')
    let worst = 0
    for (const base of [[0.05, 0.08, 0.15], [0.3, 0.25, 0.2], [0.9, 0.85, 0.8]]) {
      for (const lit of [0.9, 0.5, 0.1, 0.01]) {
        const at = share => ['x', 'y', 'z'].map(c => `developed(vec3(${base.map(v => (v * share).toFixed(7)).join(', ')}), 0.0, vec3(1.0)).${c}`)
        const whole = print({}, '', at(1), looks)
        const less = print({}, '', at(lit), looks)
        const said = brought({}, '', ['x', 'y', 'z'].map(c => `shaded(vec3(${whole.map(v => (v ** 2.2).toFixed(8)).join(', ')}), vec3(${lit.toFixed(3)})).${c}`), { u_day_contrast: 1.3 })
        worst = Math.max(worst, ...said.map((v, k) => Math.abs(Math.max(v, 0) ** (1 / 2.2) - less[k])))
      }
    }
    t.below('the two apart at most, of the screen\'s white', worst, 0.004)
  })

  // Along the grazing ray of an air that thins by e every H the molecules' depth is the vertical one times sqrt(2 pi r / H) (Chapman); H at
  // 30 km is 6.7 km by the standard atmosphere's densities at 25 and 35
  law('A star behind the Earth\'s air is dimmed by each colour\'s own share: by Chapman\'s grazing depth high up, bluer than the sun through the ozone and red over the ground, and none past the ground', t => {
    const { EDGE_KM, EDGE_KNOTS, layAirEdge, throughEdge } = m.air_edge
    const { airBands, AIR_BANDS, AIR_KNOTS } = m.air_light
    const table = new Float32Array(4 * EDGE_KNOTS)
    layAirEdge(table, 1, 1)
    const leaves = lightOf('edgeLeaves')
    const said = low => leaves({}, '', ['x', 'y', 'z'].map(c => `edgeLeaves(${low.toFixed(3)}).${c}`), { u_airEdge: table })
    const direct = new Float64Array(3)
    const bands = airBands(1, 1)
    let worst = 0
    for (let low = 1; low < 108; low += 3.1) {
      throughEdge(low, bands, direct)
      said(low).forEach((v, c) => { worst = Math.max(worst, Math.abs(v - Math.min(Math.max(direct[c], 0), 1))) })
    }
    t.below(`the share read between heights ${EDGE_KM} km apart, off the ray's own sum`, worst, 0.02)
    // Molecules alone at 30 km
    const bare = { ...bands, aerosol: new Float32Array(AIR_BANDS), ozone: new Float32Array(AIR_BANDS) }
    throughEdge(30, bare, direct)
    const { density, km } = AIR_KNOTS
    const thins = 2 * km / Math.log(density[25 / km] / density[35 / km])
    const thick = density[30 / km] / density[0] * Math.sqrt(2 * Math.PI * (EARTH + 30) * thins)
    let green = 0
    for (let band = 0; band < AIR_BANDS; band++) green += bands.seen[AIR_BANDS + band] * Math.exp(-bands.molecules[band] * thick)
    t.within('green light past the molecules at 30 km', direct[1], green, 0.01)
    const [red30, , blue30] = said(26)
    t.above('blue over red 26 km up, by the ozone', blue30 / red30, 1.5)
    const [red6, green6] = said(6)
    t.above('red over green 6 km up', red6 / green6, 3)
    t.is('and past the ground', said(-1).join(), '0,0,0')
  })

  law('Of two real Earths the painter\'s is the one the camera is nearest, the other wears a planet\'s map turned as it is; one in a hole\'s place wears it too', t => {
    const two = [{ name: 'Far', face: 'earth', radius: 0.5, closest: 12, tilt: 90, phase: 90 }, { name: 'Near', face: 'earth', radius: 0.5, closest: 6, tilt: 90, phase: -90 }]
    const { FACE_PLANET, FACE_GLOBE } = m.system_light
    const listed = (bodies, more = {}) => flown({ ...AT_REST, fieldEnabled: false, earthFlight: 0, starSystem: m.star_system.starSystemText(bodies), ...more }, 1).frame
    const faces = frame => [...frame.system.faces.slice(0, 2)].join()
    const frame = listed(two)
    const [far, near] = [0, 1].map(i => frame.system.seen[6 * i + 2])
    t.is('the nearer of the two', frame.earth.row, near < far ? 1 : 0)
    t.is('their faces', faces(frame), near < far ? [FACE_PLANET, FACE_GLOBE].join() : [FACE_GLOBE, FACE_PLANET].join())
    t.is('in the hole\'s place it is a mapped planet', faces(listed([{ name: 'Earth', face: 'earth', stead: 'main', radius: 2 }])).split(',')[0], String(FACE_PLANET))
    // With no flight the ground told stands in the middle of what the resting camera sees
    const alone = listed([{ name: 'Earth', face: 'earth', mass: 0.00052, radius: 1 }], { blackHoleSize: 0, earthLatitude: 20, earthLongitude: 50 })
    const { turn, eye } = alone.earth.views[0]
    const place = [0, 1, 2].map(k => turn[3 * k] * eye[0] + turn[3 * k + 1] * eye[1] + turn[3 * k + 2] * eye[2])
    t.near('the latitude under the camera', Math.asin(place[2] / Math.hypot(...place)) / RADIAN, 20, 0.5)
    t.near('and the longitude', Math.atan2(place[1], place[0]) / RADIAN, 50, 0.5)
  })
}
