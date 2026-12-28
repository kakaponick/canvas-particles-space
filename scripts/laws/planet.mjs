// A planet of the list that wears a map (src/lib/planet_turn.ts, planet_shaders.ts): how its map lies in the scene, what lights it,
// and how much of it a camera sees.
// - Held: a frame's numbers as advance lays them, and the shader's own text run in Node against geometry and against light
//   followed round the ball.
// - Not held: the map's colours and how finely the card reads them (textureGrad), which a still shows.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, frameOf, sceneOf } from './stand_in.mjs'

export default function planet ({ law }, m) {
  const { DEGREE } = m.units
  const { planetFragmentShaderSource } = m.planet_shaders
  const { BODY_PLACE_MAIN } = m.system_shaders
  const { starSystemText } = m.star_system
  const EARTH = { name: 'Earth', face: 'planet', radius: 4 }
  const still = { ...AT_REST, fieldEnabled: false, cameraBank: 0, blackHoleSize: 0, systemSpeed: 0, planetSpin: 0 }
  const listed = (bodies, settings = {}) => ({ ...still, ...settings, starSystem: starSystemText(bodies) })
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const unit = a => a.map(c => c / Math.hypot(...a))
  const rowOf = (numbers, row) => [...numbers].slice(3 * row, 3 * row + 3)

  law('A mapped planet lies in the scene as its look says, wherever it stands: a camera at rest sees Facing Latitude and Facing Longitude at the middle and north Roll to the left of up, a camera anywhere else the same planet from its own side, turned on by Planet Spin as its light left it', t => {
    const cameras = [['at rest', {}], ['Orbit Angle 40, Elevation 20', { cameraYaw: 40, cameraPitch: 20 }], ['Orbit Angle -130, Elevation -60, Roll 25', { cameraYaw: -130, cameraPitch: -60, cameraRoll: 25 }]]
    for (const [latitude, longitude, roll] of [[15, 20, 0], [-35, -100, 60], [80, 170, -120]]) {
      const [lat, lon, north] = [latitude, longitude, roll].map(angle => angle * DEGREE)
      const look = { planetLatitude: latitude, planetLongitude: longitude, planetRoll: roll }
      // The scene's right, down and away: the map's 0 degrees east, 90 degrees east and its north
      const out = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
      const pole = [-Math.sin(north) * Math.cos(lat), -Math.cos(north) * Math.cos(lat), -Math.sin(lat)]
      for (const [where, camera] of cameras) {
        // Alone at the centre, and beside a hole on an orbit
        for (const [what, settings] of [['at the centre', listed([EARTH], { ...look, ...camera })], ['on an orbit', listed([{ ...EARTH, radius: 0.5, closest: 6, tilt: 70, phase: 50 }], { ...look, ...camera, blackHoleSize: 6 })]]) {
          const frame = frameOf(m, settings)
          const { turn } = frame.composite
          const back = [0, 1, 2].map(row => rowOf(frame.system.images[0].turned[0], row).map((_, c) => dot([turn[c], turn[3 + c], turn[6 + c]], rowOf(frame.system.images[0].turned[0], row))))
          const said = `${what}, ${where}, ${latitude} north, ${longitude} east, Roll ${roll}`
          for (let c = 0; c < 3; c++) {
            t.near(`${said}: the place toward a camera at rest, the map's ${'xyz'[c]}`, -back[c][2], out[c], 1e-6)
            t.near(`${said}: the way its north points, the scene's ${['right', 'down', 'away'][c]}`, back[2][c], pole[c], 1e-6)
          }
          t.near(`${said}: 90 degrees east stands square to the two, the way a globe has it`, dot([back[2][1] * back[0][2] - back[2][2] * back[0][1], back[2][2] * back[0][0] - back[2][0] * back[0][2], back[2][0] * back[0][1] - back[2][1] * back[0][0]], back[1]), 1, 1e-6)
        }
      }
    }
    // It turns eastward: the longitude at the middle falls by the seconds that have passed there since
    const { scene, input } = sceneOf(m, listed([EARTH], { planetSpin: 30, planetLatitude: 0, planetLongitude: 0 }))
    const facing = () => { const { turned } = scene.frame.system.images[0]; return Math.atan2(-turned[0][5], -turned[0][2]) / DEGREE }
    scene.advance(1 / 60, input)
    const first = facing()
    for (let frame = 0; frame < 60; frame++) scene.advance(1 / 60, input)
    t.near('a second on at 30 degrees a second', facing() - first, -30, 0.01)
  })

  // What a frame hands the shader of its first body's light
  const lit = readGlsl(cutFunction(planetFragmentShaderSource, 'planetLit').text, CARD)
  const lightOn = (frame, i, normal, sky = {}) => {
    const image = frame.system.images[0]
    const { night, air, from, full } = { ...frame.system.planet, ...sky }
    const [r, g, b, gr, gg, gb] = lit({ x: normal[0], y: normal[1], z: normal[2] }, 'vec3 glow; vec3 sum = planetLit(vec3(x, y, z), 0.0, glow);', ['sum.r', 'sum.g', 'sum.b', 'glow.r', 'glow.g', 'glow.b'], {
      u_bodyOthers: [...image.others[i]], u_bodyShine: [...image.shine[i]], u_bodyCount: frame.system.shown, u_bodyShades: image.shades[i],
      u_bodyWell: [...image.well[i], 0], u_bodyLook: [0, 0, 4, 0], u_planetSky: [night, air, from, full]
    })
    return { sum: 0.2126 * r + 0.7152 * g + 0.0722 * b, glow: 0.2126 * gr + 0.7152 * gg + 0.0722 * gb }
  }

  law('A list with a planet and no star is lit by the planet\'s own sun, every world of it: 1 where it stands overhead, by the cosine of its height elsewhere, nothing but Night Light where it is down, none of it in a moon\'s shadow; and a star of the list lights them in its stead', t => {
    const [x, y] = [-0.6, 0.3]
    const sun = [x, -y, -Math.sqrt(1 - x * x - y * y)]
    const alone = frameOf(m, listed([EARTH], { planetSunX: x, planetSunY: y, planetNight: 0, planetHaze: 1 }))
    const aside = unit([sun[1], -sun[0], 0])
    const at = height => sun.map((c, k) => c * Math.sin(height * DEGREE) + aside[k] * Math.cos(height * DEGREE))
    for (const height of [90, 60, 30, 10]) t.near(`its light where it stands ${height} degrees high`, lightOn(alone, 0, at(height)).sum, Math.sin(height * DEGREE), 2e-3)
    for (const height of [-2, -20, -90]) t.near(`its light ${-height} degrees under the horizon`, lightOn(alone, 0, at(height)).sum, 0, 1e-9)
    t.near('and with Night Light 0.1', lightOn(alone, 0, at(-20), { night: 0.1 }).sum, 0.1, 1e-6)
    t.near('the air\'s glow under Twilight From', lightOn(alone, 0, at(-20)).glow, 0, 1e-9)
    t.near('halfway to Twilight Full', lightOn(alone, 0, at(Math.asin(0.15) / DEGREE)).glow, 0.5, 2e-3)
    t.near('and past it', lightOn(alone, 0, at(60)).glow, 1, 2e-3)
    // A sun behind the planet as a camera at rest sees it
    const behind = frameOf(m, listed([EARTH], { planetSunX: 2, planetSunY: 0, planetNight: 0 }))
    t.near('Sun Across 2: the light on the side toward the camera', lightOn(behind, 0, [0, 0, -1]).sum, 0, 1e-9)
    t.near('and on the far one', lightOn(behind, 0, [0, 0, 1]).sum, 1, 2e-3)

    // A moon on the line to that sun, which stands toward the camera: Phase 90 of an orbit seen edge on
    const moon = { name: 'Moon', round: 'Earth', mass: 0, radius: 0.5, closest: 6, tilt: 90, phase: 90 }
    const shaded = frameOf(m, listed([EARTH, moon], { planetSunX: 0, planetSunY: 0, planetNight: 0 }))
    t.near('the light under the moon', lightOn(shaded, 0, [0, 0, -1]).sum, 0, 1e-6)
    t.near('and 20 degrees from there', lightOn(shaded, 0, [Math.sin(20 * DEGREE), 0, -Math.cos(20 * DEGREE)]).sum, Math.cos(20 * DEGREE), 2e-3)
    const image = shaded.system.images[0]
    t.above('the same sun lights the moon', image.shine[1][2], 0)
    for (let c = 0; c < 3; c++) t.near(`from the same side, ${'xyz'[c]}`, unit([...image.others[1]].slice(4, 7))[c], [0, 0, -1][c], 1e-6)

    // A star beside it: its light alone, 1 at the planet's distance, and the planet's own sun gone
    const starred = frameOf(m, listed([{ name: 'Sun', mass: 0.01, radius: 0.8, heat: 5800 }, { ...EARTH, mass: 0, radius: 0.5, closest: 5, tilt: 90, phase: 0, round: 'Sun' }], { planetNight: 0, planetSunX: 0, planetSunY: 0 }))
    const other = starred.system.images[0]
    t.is('no sun of its own beside a star', other.shine[1][2], 0)
    const toStar = unit([...other.others[1]].slice(0, 3))
    // 1 at the distance of its middle, so at the ground nearest the star by the square of the two distances more
    t.within('the light where the star stands overhead', lightOn(starred, 1, toStar).sum, (5 / 4.5) ** 2, 0.02)
    t.near('and on the far side', lightOn(starred, 1, toStar.map(c => -c)).sum, 0, 1e-9)
  })

  law('A camera sees of a body what light from it can show it there: from D off a ball of the radius R the cap out to the angle acos(R / D), and of one whose mass bends its light the cap its rays reach the camera from, followed step by step to the camera, within 1e-3 of a radian', t => {
    // The shader's lines from a pixel's place to the place of the ball, as a function of their own
    const lines = BODY_PLACE_MAIN.replace(/ {4}vec3 normal[^]*/, '').replaceAll('u_bodyWell_reach', 'reach').replaceAll('u_bodyWell_deep', 'deep')
      .replaceAll('u_bodyWell_surface', '1.0').replaceAll('length(u_bodyAt_place)', 'far')
    const run = readGlsl(`${cutFunction(planetFragmentShaderSource, 'faceTurn').text}\nfloat roundTo (float rim, float reach, float deep, float far) {\n${lines}return turn;\n}`, CARD)
    // The angle at the ball's middle from the camera to where the ray at "rim" of the way to the limb left the ground
    const seen = (deep, away, rim) => {
      const reach = m.system_light.facedRadius(1, deep) * Math.sqrt(1 - deep)
      const [turn] = run({ rim, reach, deep, away }, 'float got = roundTo(rim, reach, deep, away);', ['got'])
      // The pixel's own way stands off the line to the middle by the sine of what passes: b sqrt(1 - r_s / D) / D
      return turn - Math.asin(rim * m.system_light.facedRadius(1, deep) * Math.sqrt(1 - deep / away) / away)
    }
    for (const away of [1.2, 2, 5, 40]) t.near(`the farthest place seen from ${away} radii off`, seen(0, away, 1), Math.acos(1 / away), 2e-4)
    // w = 1 / r over the angle: w'^2 = 1 / b^2 - w^2 + u w^3, from the ground out to the camera
    const STEPS = 200000
    for (const deep of [0.05, 0.2, 1 / 3]) {
      for (const away of [3, 8, 40]) {
        for (const rim of [0.5, 0.9]) {
          const b = rim * m.system_light.facedRadius(1, deep)
          let angle = 0
          const span = 1 - 1 / away
          for (let k = 0; k < STEPS; k++) {
            const w = 1 / away + span * (k + 0.5) / STEPS
            angle += span / STEPS / Math.sqrt(1 / (b * b) - w * w + deep * w ** 3)
          }
          t.near(`a ball of ${(1 / deep).toFixed(0)} of its Schwarzschild radii from ${away} radii off, ${rim} of the way to its limb`, seen(deep, away, rim), angle, 1e-3)
        }
      }
    }
  })

  law('A place of a planet is read at its own longitude and latitude on the map, the piece a pixel covers no wider across the seam at 180 degrees than beside it', t => {
    const text = cutFunction(planetFragmentShaderSource, 'mapAt').text.replace(/return pow\(textureGrad\(u_planetMap, to, x, y\)[^;]*;/, 'return vec3(to, abs(x.x) + abs(y.x));')
    t.is('the map is read once, by its place and what a pixel covers', text.includes('return vec3(to,'), true)
    const run = readGlsl(text, CARD)
    const read = (lat, lon) => {
      const way = (a, o) => [Math.cos(a * DEGREE) * Math.cos(o * DEGREE), Math.cos(a * DEGREE) * Math.sin(o * DEGREE), Math.sin(a * DEGREE)]
      const [here, east] = [way(lat, lon), way(lat, lon + 0.1)]
      return run({ x: here[0], y: here[1], z: here[2], ex: east[0] - here[0], ey: east[1] - here[1], ez: east[2] - here[2] }, 'vec3 got = mapAt(vec3(x, y, z), vec3(ex, ey, ez), vec3(0.0));', ['got.x', 'got.y', 'got.z'])
    }
    for (const [lat, lon] of [[0, 0], [30, 45], [-60, -170], [85, 100]]) {
      const [u, v] = read(lat, lon)
      t.near(`${lat} north, ${lon} east: across the map`, u, lon / 360 + 0.5, 1e-4)
      t.near('and down it', v, 0.5 - lat / 180, 1e-4)
    }
    for (const lon of [0, 90, 179.95, -179.95]) t.within(`the piece a tenth of a degree covers at ${lon} east`, read(20, lon)[2], 0.1 / 360, 0.01)
  })
}
