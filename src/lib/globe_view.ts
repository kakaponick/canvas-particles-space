// Where a film's globe (film_globe.ts) is seen from: how the camera's directions lie on the world and where the sun stands over
// it, for a pose. From far off the rays are parallel, and the globe is a ball on the frame; from an orbit they part from the
// camera's own place, a height over the ground, and the ball's edge is the horizon.
import { EARTH_KM } from './units'

const RADIAN = Math.PI / 180

/** The lowest orbit a globe is seen from, kilometres: the air's law follows a ray from outside the air, which is 110 thick */
export const ORBIT_LEAST = 120

/** A camera that flies over the globe, as a space station's: its height over the ground in kilometres, more than the air's */
export interface GlobeOrbit {
  height: number
  // Degrees its lens takes in from the frame's foot to its head
  angle: number
  // How much darker its picture is off the lens's axis, a multiple of what a plain lens gives: the cosine of the angle to the
  // fourth, for the pupil is seen aslant, stands farther from there, and its light falls aslant on a wider place
  falloff: number
  // Where its lens points: degrees under the level, and the compass's direction
  down: number
  heading: number
  // Where the sun stands for the ground under the camera: the compass's direction and the height over the horizon, degrees
  sunAzimuth: number
  sunHeight: number
}

/** What tells a globe's directions: the place that faces the camera or lies under it, the turn about the line of sight, the
 *  sun of a globe seen from far off, and the viewer's swing of the camera, degrees to the right and up */
export interface GlobeAim {
  latitude: number
  longitude: number
  turn: number
  lightX: number
  lightY: number
  swingX: number
  swingY: number
  orbit: GlobeOrbit | null
}

export interface GlobeView {
  // The turn from the camera's directions (x right, y up, z toward the camera) to the world's (x at 0 degrees east on the
  // equator, z north), row after row
  turn: readonly number[]
  // The sun's direction, seen from the camera
  sun: readonly [number, number, number]
  // The camera's place from the globe's middle along its own directions, kilometres; null from far off
  eye: readonly [number, number, number] | null
}

type Matrix = [number, number, number, number, number, number, number, number, number]
type Vector = [number, number, number]
const times = (a: Matrix, b: Matrix): Matrix => {
  const out = new Array(9).fill(0) as Matrix
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      for (let k = 0; k < 3; k++) out[row * 3 + column] += a[row * 3 + k] * b[k * 3 + column]
    }
  }
  return out
}
const mixed = (a: Vector, x: number, b: Vector, y: number): Vector => [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y]
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

/** East, north and up at a place of the world */
export function placeAxes (latitude: number, longitude: number): [Vector, Vector, Vector] {
  const lat = latitude * RADIAN
  const lon = longitude * RADIAN
  return [
    [-Math.sin(lon), Math.cos(lon), 0],
    [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)],
    [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
  ]
}

// The camera on its orbit: the viewer's tilt turns its head
function fromOrbit (aim: GlobeAim, orbit: GlobeOrbit): GlobeView {
  const [east, north, up] = placeAxes(aim.latitude, aim.longitude)
  const over = (azimuth: number, height: number) => {
    const level = mixed(north, Math.cos(azimuth * RADIAN), east, Math.sin(azimuth * RADIAN))
    return mixed(level, Math.cos(height * RADIAN), up, Math.sin(height * RADIAN))
  }
  const heading = orbit.heading + aim.swingX
  const down = orbit.down - aim.swingY
  const ahead = over(heading, -down)
  const level: Vector = over(heading + 90, 0)
  const head = over(heading, 90 - down)
  // Rolled the way the clock does not go, as a globe seen from far off is
  const t = -aim.turn * RADIAN
  const right = mixed(level, Math.cos(t), head, Math.sin(t))
  const top = mixed(level, -Math.sin(t), head, Math.cos(t))
  const sun = over(orbit.sunAzimuth, orbit.sunHeight)
  const seen = (v: Vector): Vector => [dot(v, right), dot(v, top), -dot(v, ahead)]
  const [x, y, z] = seen(up)
  const far = EARTH_KM + orbit.height
  return {
    turn: [right[0], top[0], -ahead[0], right[1], top[1], -ahead[1], right[2], top[2], -ahead[2]],
    sun: seen(sun),
    eye: [x * far, y * far, z * far]
  }
}

/** How a globe lies before the camera and where its sun stands, for a pose */
export function globeView (aim: GlobeAim): GlobeView {
  if (aim.orbit) return fromOrbit(aim, aim.orbit)
  // At rest the camera's right is east at the place it faces, its up is north there, and it looks at it
  const [east, north, out] = placeAxes(aim.latitude, aim.longitude)
  const facing: Matrix = [east[0], north[0], out[0], east[1], north[1], out[1], east[2], north[2], out[2]]
  // Turned on the frame the way the clock does not go: the frame's direction at the turn reads as north
  const t = -aim.turn * RADIAN
  const rolled = times(facing, [Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t), 0, 0, 0, 1])
  // The camera swung round the ball: to the right about its up, then up about its right
  const a = aim.swingX * RADIAN
  const b = -aim.swingY * RADIAN
  const swing = times([Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], [1, 0, 0, 0, Math.cos(b), -Math.sin(b), 0, Math.sin(b), Math.cos(b)])
  // The sun stays where it is in the world as the camera swings: seen from the camera it turns the other way
  const reach = Math.min(Math.hypot(aim.lightX, aim.lightY), 2)
  const flat = reach <= 1 ? reach : 2 - reach
  const side = (reach <= 1 ? 1 : -1) * Math.sqrt(1 - flat * flat)
  const across = reach > 0 ? flat / reach : 0
  const sun = [aim.lightX * across, aim.lightY * across, side]
  const seen = [0, 1, 2].map(row => swing[row] * sun[0] + swing[3 + row] * sun[1] + swing[6 + row] * sun[2])
  return { turn: times(rolled, swing), sun: seen as Vector, eye: null }
}

/** A ray of the picture, for the globe's shaders: seen from its place nearest the globe's middle, where the air's law follows it */
export const RAY_GLSL = `
uniform vec4 u_eye;      // the camera's place from the globe's middle along its own directions, km, and 1; 0 from far off
uniform vec4 u_look;     // the night's light, whether it has air, half a pixel's width on v_at, the exposure's light
struct Ray {
  vec3 side;    // from the globe's middle to that place, a unit; this and the next along the camera's directions
  vec3 toward;  // along the ray to the camera, a unit
  float near;   // from the globe's middle to that place, km
  float back;   // from that place to the camera, km: from far off more than any height
  float wide;   // a pixel's width there, km
};
// The ray at a place of the frame: from far off in the globe's radii from its middle, from an orbit in tangents from the lens's axis
Ray rayAt (vec2 p) {
  if (u_eye.w < 0.5) {
    float away = length(p);
    return Ray(away > 0.0 ? vec3(p / away, 0.0) : vec3(0.0, 1.0, 0.0), vec3(0.0, 0.0, 1.0), away * GROUND, 1e9, 2.0 * u_look.z * GROUND);
  }
  float shorter = inversesqrt(1.0 + dot(p, p));
  vec3 toward = vec3(-p, 1.0) * shorter;
  float back = dot(u_eye.xyz, toward);
  vec3 lowest = u_eye.xyz - toward * back;
  float near = length(lowest);
  // One that leaves the globe behind meets none of it
  if (back <= 0.0) near = 1e6;
  return Ray(lowest / length(lowest), toward, near, back, 2.0 * u_look.z * shorter * max(back, 0.0));
}
// Where a ray that passes \`near\` the middle first meets the height \`high\`, from the globe's middle, km; along the camera's directions
vec3 meets (Ray ray, float near, float high) {
  float r = GROUND + high;
  return ray.side * near + ray.toward * sqrt(max((r - near) * (r + near), 0.0));
}
`
