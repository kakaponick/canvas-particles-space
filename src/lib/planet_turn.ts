// A planet in the black hole's stead (Planet above 0), turned each frame: how the camera sees the ball its map wraps.
// planet_map.ts reads the map; the composite pass draws the ball (planetBody, composite_planet.ts).
import { readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

const DEGREE = Math.PI / 180

// The planet's own turn and its camera's, row by row, made once
const facing = new Float64Array(9)
const seen = new Float64Array(9)
const swing = new Float64Array(9)
const partial = new Float64Array(9)

// out = a · b for 3×3 matrices row by row; out is neither a nor b
function times (a: Float64Array, b: Float64Array, out: Float64Array) {
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      out[row * 3 + column] = a[row * 3] * b[column] + a[row * 3 + 1] * b[3 + column] + a[row * 3 + 2] * b[6 + column]
    }
  }
}

/**
 * How the camera sees the planet this frame.
 * - `cameraTurn`: what sends the scene's x, y, z (right, down, away) into the right, down and ahead of the line from the
 *   camera to the planet, row by row (holeTurn of camera_pose.ts; identity: straight on)
 * - the planet stands in the scene as the rest camera (no turn) sees it in the middle of its picture: `latitude`,
 *   `longitude` the map's place at its middle, degrees; `roll` its north turned counterclockwise on the picture
 * - its sun is `sunX` to the right and `sunY` above its middle, in shares of its radius: 1 away puts the terminator
 *   through the middle, 2 puts the sun behind
 * - the viewer's tilt swings the camera round it by `swingX` to the right and `swingY` up, degrees
 * Writes into `turn` the turn from a direction seen from the camera (right, up, toward it) to one on the map's world (x
 * at 0 degrees east on the equator, z north), row by row, into `sun` the sun's direction seen from the camera the same
 * way, and returns the map's u at the place facing the camera.
 */
export function turnPlanet (
  cameraTurn: ArrayLike<number>, latitude: number, longitude: number, roll: number, sunX: number, sunY: number,
  swingX: number, swingY: number, turn: Float64Array, sun: Float64Array
) {
  const lat = latitude * DEGREE
  const lon = longitude * DEGREE
  // At rest the camera's right is east and its up north at the place it faces; then turned on the picture by the roll,
  // so north reads that way
  const east0 = -Math.sin(lon)
  const east1 = Math.cos(lon)
  const north0 = -Math.sin(lat) * Math.cos(lon)
  const north1 = -Math.sin(lat) * Math.sin(lon)
  const north2 = Math.cos(lat)
  const out0 = Math.cos(lat) * Math.cos(lon)
  const out1 = Math.cos(lat) * Math.sin(lon)
  const out2 = Math.sin(lat)
  const t = -roll * DEGREE
  const c = Math.cos(t)
  const s = Math.sin(t)
  facing[0] = east0 * c + north0 * s
  facing[1] = -east0 * s + north0 * c
  facing[2] = out0
  facing[3] = east1 * c + north1 * s
  facing[4] = -east1 * s + north1 * c
  facing[5] = out1
  facing[6] = north2 * s
  facing[7] = north2 * c
  facing[8] = out2
  // Camera (right, up, toward) to the rest camera's: D R^T D, the pose's R taken back, D = diag(1, -1, -1) reading up
  // for down and toward for away
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      seen[row * 3 + column] = (row === 0 ? 1 : -1) * (column === 0 ? 1 : -1) * cameraTurn[column * 3 + row]
    }
  }
  // The viewer's swing round the ball: to the right about its up, then up about its right
  const a = swingX * DEGREE
  const b = -swingY * DEGREE
  const ca = Math.cos(a)
  const sa = Math.sin(a)
  const cb = Math.cos(b)
  const sb = Math.sin(b)
  swing[0] = ca
  swing[1] = sa * sb
  swing[2] = sa * cb
  swing[3] = 0
  swing[4] = cb
  swing[5] = -sb
  swing[6] = -sa
  swing[7] = ca * sb
  swing[8] = ca * cb
  times(seen, swing, partial)
  times(facing, partial, turn)
  // The sun is fixed in the scene: rest camera to this one, by `partial`'s inverse
  const reach = Math.min(Math.hypot(sunX, sunY), 2)
  const flat = reach <= 1 ? reach : 2 - reach
  const side = (reach <= 1 ? 1 : -1) * Math.sqrt(Math.max(1 - flat * flat, 0))
  const across = reach > 0 ? flat / reach : 0
  const restX = sunX * across
  const restY = sunY * across
  for (let row = 0; row < 3; row++) {
    sun[row] = partial[row] * restX + partial[3 + row] * restY + partial[6 + row] * side
  }
  return Math.atan2(turn[5], turn[2]) / (2 * Math.PI) + 0.5
}

// What the planet hands the composite (CompositeSettings of particle_renderer.ts holds it)
export interface PlanetLaid {
  planet: number
  planetSurface: number
  planetFacing: number
  planetTurn: Float64Array
  planetSun: Float64Array
  planetHazeColor: SceneColor
}

// How far the planet has turned on the scene's clock, in degrees, kept by the scene from one frame to the next
// (its `own`)
export interface PlanetTurned {
  planetTurned: number
}

/**
 * A stage of advance (scene.ts) calls it: runs the planet's turn up by `dt` seconds and lays it in the hole's stead,
 * `planetAt` its surface (0: none), seen through `seenTurn`, along the line to it (holeTurn); the viewer's tilt `tiltX`, `tiltY`
 * swings it unless `reducedMotion`, the page's.
 */
export function layPlanet (
  composite: PlanetLaid, own: PlanetTurned, state: SimulationSettings, seenTurn: ArrayLike<number>, planetAt: number, dt: number,
  tiltX: number, tiltY: number, reducedMotion: boolean
) {
  own.planetTurned = (own.planetTurned + dt * state.planetSpin) % 360
  composite.planet = planetAt > 0 ? state.planet : 0
  if (planetAt > 0) {
    composite.planetSurface = planetAt
    const swingScale = reducedMotion ? 0 : state.planetParallax
    composite.planetFacing = turnPlanet(seenTurn, state.planetLatitude, state.planetLongitude - own.planetTurned, state.planetRoll,
      state.planetSunX, state.planetSunY, tiltX * swingScale, tiltY * swingScale, composite.planetTurn, composite.planetSun)
    readSceneColor(composite.planetHazeColor, state.planetHazeColor)
  }
}
