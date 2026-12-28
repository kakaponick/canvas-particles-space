// How the planets of the list are turned and what lights them (Face "planet" of star_system.ts): the place of the map each shows
// a camera at rest, the turn on its axis, and the sun of its own that lights a list with no star in it. planet_map.ts reads the
// map; planet_shaders.ts draws the face. One look for every planet of the list.
import type { EarthFrame } from './earth'
import { readSceneColor, type SceneColor, createSceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'
import type { SimulationSettings } from './simulation_presets'
import { DEGREE } from './units'

/** What a frame of the list lays of its planets' look: PLANET_ROWS of planet_shaders.ts, and the colour of their air as light. */
export interface PlanetLook {
  night: number
  air: number
  from: number
  full: number
  color: Float32Array
}
export const createPlanetLook = (): PlanetLook => ({ night: 0, air: 0, from: 0, full: 1, color: new Float32Array(3) })

/** What the scene hands the list of its planets beside the settings: how far they have turned, degrees, and how far a viewer's tilt swings the camera round them, to the right and up, degrees; and the real Earth, whose own turn and sun are its flight's (earth.ts). */
export interface PlanetSky {
  turned: number
  swingX: number
  swingY: number
  earth: EarthFrame | null
}
export const PLANETS_AT_REST: PlanetSky = { turned: 0, swingX: 0, swingY: 0, earth: null }

const ink: SceneColor = createSceneColor()

/** Lays the look every planet of the list wears. */
export function layPlanetLook (look: PlanetLook, state: SimulationSettings) {
  look.night = state.planetNight
  look.air = state.planetHaze
  look.from = state.planetTwilightFrom
  // Held a hair above where the glow begins where both stand at the horizon, as smoothstep needs
  look.full = Math.max(state.planetTwilightFull, state.planetTwilightFrom + 0.01)
  readSceneColor(ink, state.planetHazeColor)
  look.color[0] = ink.r ** SCREEN_GAMMA
  look.color[1] = ink.g ** SCREEN_GAMMA
  look.color[2] = ink.b ** SCREEN_GAMMA
}

/**
 * Where the three directions of a planet's map point in the camera's frame (right, down, ahead), three numbers each, into `into`: 0
 * degrees east on the equator, 90 degrees east on it, the north pole. A camera at rest that has the planet in the middle of its
 * picture sees `latitude` and `longitude` at the planet's middle, degrees, and its north turned `roll` counterclockwise. `pose`
 * takes the scene's directions into the camera's.
 */
export function turnPlanet (into: Float32Array, pose: ArrayLike<number>, latitude: number, longitude: number, roll: number, swingX: number, swingY: number) {
  const lat = latitude * DEGREE
  const lon = longitude * DEGREE
  const north = roll * DEGREE
  const cosLat = Math.cos(lat)
  const sinLat = Math.sin(lat)
  const cosLon = Math.cos(lon)
  const sinLon = Math.sin(lon)
  const cos = Math.cos(north)
  const sin = Math.sin(north)
  for (let row = 0; row < 3; row++) {
    // The direction by the place at the middle: along its east, along its north, and out of the ground there, toward the camera
    const east = row === 0 ? -sinLon : row === 1 ? cosLon : 0
    const up = row === 0 ? -sinLat * cosLon : row === 1 ? -sinLat * sinLon : cosLat
    const out = row === 0 ? cosLat * cosLon : row === 1 ? cosLat * sinLon : sinLat
    // North turned on the picture; down and away for up and toward
    lookAlong(into, 3 * row, pose, east * cos - up * sin, -(up * cos + east * sin), -out, swingX, swingY)
  }
}

/** The way to the planets' own sun in the camera's frame, into `into`: `sunX` to the right of a planet's middle and `sunY` above it as a camera at rest sees it, in shares of its radius: 1 away puts the edge of the night through the middle, 2 puts the sun behind. */
export function sunOfPlanets (into: Float32Array, pose: ArrayLike<number>, sunX: number, sunY: number, swingX: number, swingY: number) {
  const reach = Math.min(Math.hypot(sunX, sunY), 2)
  const flat = reach <= 1 ? reach : 2 - reach
  const across = reach > 0 ? flat / Math.hypot(sunX, sunY) : 0
  lookAlong(into, 0, pose, sunX * across, -sunY * across, (reach <= 1 ? -1 : 1) * Math.sqrt(Math.max(1 - flat * flat, 0)), swingX, swingY)
}

// A direction of the scene (right, down, away) as a camera sees it that the viewer's tilt has swung round the planet: about its
// up, then about its right
function lookAlong (into: Float32Array, o: number, pose: ArrayLike<number>, x: number, y: number, z: number, swingX: number, swingY: number) {
  const right = pose[0] * x + pose[1] * y + pose[2] * z
  const down = pose[3] * x + pose[4] * y + pose[5] * z
  const ahead = pose[6] * x + pose[7] * y + pose[8] * z
  const ca = Math.cos(swingX * DEGREE)
  const sa = Math.sin(swingX * DEGREE)
  const cb = Math.cos(swingY * DEGREE)
  const sb = Math.sin(swingY * DEGREE)
  const side = ca * right + sa * ahead
  const back = ca * ahead - sa * right
  into[o] = side
  into[o + 1] = cb * down - sb * back
  into[o + 2] = cb * back + sb * down
}
