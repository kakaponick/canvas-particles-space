// What a camera in motion sees (Speed Seen): the sky ahead of it crowds together, brighter and bluer, the sky
// behind it thins, dims and reddens.
//
// - Special relativity at the camera alone: light that reaches one at rest there from the unit direction n reaches one that
//   goes at beta (a vector, shares of light's speed) from n' = (n / g + beta (1 + g beta.n / (g + 1))) / (1 + beta.n), g =
//   1 / sqrt(1 - beta^2) (aberration, Einstein 1905), D = g (1 + beta.n) times bluer (Doppler), and so D^Beaming times
//   brighter (SHIFT_GLSL of shift_light.ts).
// - It is taken once, where the composite reads a pixel: the pixel's direction n' is turned back to n, and all that is
//   drawn there, the sky, the holes, the bodies and the field's layers, is read as the camera at rest sees it. So what
//   stands at one place of the sky stays together whatever draws it. The layers are drawn by the camera at rest through a
//   lens as wide as the picture reaches in its measure (layMotionLens), and the diagrams laid over the picture are put
//   where the law puts them (motionPlace).
// - Colour: what has a heat, or turns by its shift, adds log2 D where it is coloured (motionBluer); its light the
//   composite gives it with all the rest.
// - The speed is the camera's own over the observer the lens is taken by, one at rest beside the hole: v / (c sqrt(f)) across
//   the hole's way and v / (c f) along it, f = 1 - r_s / D. A spacecraft's flight counts by its true share of light's speed
//   (2.6e-5 at a station's height), not by the scene's slower light.
// - 0, the default, costs nothing: u_cameraMotion_rest is 0 and every program leaves its branch.
//
// Simplifications, taken 28.12.2026 by the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here"):
// - The field, the lines and the bodies are drawn into a flat picture, which holds no direction a quarter turn or more off
//   the camera's axis, and are cut where it reaches WIDEST times the frame. Left out: matter seen from beyond that, crowded
//   in at the frame's edges; the sky is read there by the ray itself, bent by a hole as at the flat picture's end. It stops
//   holding for a camera that flies ahead past half of light's speed in a wide frame, at its corners first. Nature's would
//   take a second picture of the field, facing back: the stamp and the lines drawn twice.
// - The layers hold the pixels they have, whatever lens they are drawn through, so matter is seen softer the more of the sky
//   the picture takes in: a texel lies under 2.1 pixels at half of light's speed straight ahead, 1.4 across, 1.1 at Auto
//   Orbit's 0.23. Its light and its place stay the law's. Nature's would take layers so many times larger each way: the
//   stamp's and the composite's reads by the square of it.
// - A speed at or past light's, which the scene's slow light lets a camera have, is seen as MOST of it: left out is
//   nothing nature has.

import { cameraPose, type CameraLaid } from './camera_pose'
import { put4, type RowUniforms } from './gl_uniforms'
import type { UniformRows } from './uniform_rows'

// The fastest a camera is seen to go, of light's speed
export const MOST = 0.99
// How many times the frame a layer may reach
const WIDEST = 5
// How much a layer is drawn out at the least for each share of light's speed, so the point its lens holds, which stands off
// the picture as the camera's motion turns it, stays some twenty focal lengths off, where a float keeps its places
const LEAST_WIDER = 0.05
// Half the seconds a rate is read over
const RATE_SPAN = 1e-4

export const MOTION_ROWS = {
  // The camera's velocity along its right, down and ahead, shares of light's speed, and 1 / g; 0 for one that is seen at rest
  cameraMotion: ['way.x', 'way.y', 'way.z', 'rest']
} as const satisfies UniformRows

// The picture's middle and the field's focal length there, in a program's own measure of pixels, and how much of a colour a
// doubling of the shift turns (Doppler Tint)
export const MOTION_EYE_ROWS = {
  motionEye: ['centre.x', 'centre.y', 'focal', 'tint']
} as const satisfies UniformRows

// Written of u_cameraMotion alone; read under its _rest above 0
export const MOTION_GLSL = `  // Where a camera at rest sees the light that the moving one sees along the unit way "look"
  vec3 motionRest (vec3 look) {
    float along = dot(u_cameraMotion_way, look);
    return (u_cameraMotion_rest * look - u_cameraMotion_way * (1.0 - along / (1.0 + u_cameraMotion_rest))) / (1.0 - along);
  }

  // Where the moving camera sees the light that one at rest sees along the unit way "still"
  vec3 motionSeen (vec3 still) {
    float along = dot(u_cameraMotion_way, still);
    return (u_cameraMotion_rest * still + u_cameraMotion_way * (1.0 + along / (1.0 + u_cameraMotion_rest))) / (1.0 + along);
  }

  // The doublings by which light from the unit way "still" of the camera at rest comes in bluer to the moving one
  float motionBluer (vec3 still) {
    return log2((1.0 + dot(u_cameraMotion_way, still)) / u_cameraMotion_rest);
  }`

export const MOTION_PLACE_GLSL = `${MOTION_GLSL}

  // Where the moving camera sees what the one at rest sees at a place of the picture, in the measure of u_motionEye; what
  // it sees a quarter turn or more off its axis, 10 000 focal lengths out
  vec2 motionPlace (vec2 at) {
    vec3 seen = motionSeen(normalize(vec3(at - u_motionEye_centre, u_motionEye_focal)));
    return u_motionEye_centre + seen.xy * (u_motionEye_focal / max(seen.z, 0.0001));
  }

  // motionBluer of a place of the picture at rest
  float motionTone (vec2 at) {
    return motionBluer(normalize(vec3(at - u_motionEye_centre, u_motionEye_focal)));
  }`

// Where what a diagram over the finished picture has at a place of it is seen
export const MOTION_LAID_GLSL = `${MOTION_PLACE_GLSL}
  vec2 motionLaid (vec2 at) {
    return u_cameraMotion_rest > 0.0 ? motionPlace(at) : at;
  }`

/** motionRest: `motion` the uniform's four */
export function motionRest (motion: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array) {
  const rest = motion[3]
  const along = motion[0] * x + motion[1] * y + motion[2] * z
  const back = 1 - along / (1 + rest)
  out[0] = (rest * x - motion[0] * back) / (1 - along)
  out[1] = (rest * y - motion[1] * back) / (1 - along)
  out[2] = (rest * z - motion[2] * back) / (1 - along)
}

/** motionSeen */
export function motionSeen (motion: ArrayLike<number>, x: number, y: number, z: number, out: Float64Array) {
  const rest = motion[3]
  const along = motion[0] * x + motion[1] * y + motion[2] * z
  const on = 1 + along / (1 + rest)
  out[0] = (rest * x + motion[0] * on) / (1 + along)
  out[1] = (rest * y + motion[1] * on) / (1 + along)
  out[2] = (rest * z + motion[2] * on) / (1 + along)
}

/** motionBluer */
export const motionBluer = (motion: ArrayLike<number>, x: number, y: number, z: number) =>
  Math.log2((1 + motion[0] * x + motion[1] * y + motion[2] * z) / motion[3])

const look = new Float64Array(3)

/**
 * Into `out` where the moving camera sees what the one at rest sees at `x`, `y` of a picture whose middle is `middleX`,
 * `middleY`, `focal` its focal length (motionPlace of the shaders), and how many times wider a small thing there is seen.
 */
export function motionPlace (motion: ArrayLike<number>, x: number, y: number, middleX: number, middleY: number, focal: number, out: Float64Array) {
  const length = Math.sqrt((x - middleX) * (x - middleX) + (y - middleY) * (y - middleY) + focal * focal)
  const ahead = focal / length
  motionSeen(motion, (x - middleX) / length, (y - middleY) / length, ahead, look)
  const deep = Math.max(look[2], 0.0001)
  const bluer = 2 ** motionBluer(motion, (x - middleX) / length, (y - middleY) / length, ahead)
  out[0] = middleX + look[0] * focal / deep
  out[1] = middleY + look[1] * focal / deep
  // (a cone keeps its shape, 1 / D as wide, and the flat picture stretches it by its cosine to the power of 3 / 2)
  out[2] = Math.sqrt(ahead / deep) * (ahead / deep) / bluer
}

/** Sends a program that places or colours by the picture the camera's motion and the picture's middle and focal length */
export function sendMotion (
  gl: WebGL2RenderingContext, u: RowUniforms<typeof MOTION_ROWS> & RowUniforms<typeof MOTION_EYE_ROWS>, motion: ArrayLike<number>,
  middleX: number, middleY: number, focal: number, tint: number
) {
  put4(gl, u.cameraMotion, 'way.x', motion[0], 'way.y', motion[1], 'way.z', motion[2], 'rest', motion[3])
  put4(gl, u.motionEye, 'centre.x', middleX, 'centre.y', middleY, 'focal', focal, 'tint', tint)
}

/** How fast a camera's settings move: degrees and the hole's radii a second of the scene */
export interface CameraRates {
  cameraYaw: number
  cameraPitch: number
  cameraMoveRight: number
  cameraMoveUp: number
  cameraMoveIn: number
}
export const CAMERA_RATE_KEYS = ['cameraYaw', 'cameraPitch', 'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn'] as const satisfies readonly (keyof CameraRates)[]
export const createCameraRates = (): CameraRates => ({ cameraYaw: 0, cameraPitch: 0, cameraMoveRight: 0, cameraMoveUp: 0, cameraMoveIn: 0 })

/** What carries a camera along under its own turns and moves, taken on by so many seconds (carryCamera of earth.ts) */
export type Carries = (laid: CameraLaid, later?: number) => void

const poses = [new Float64Array(12), new Float64Array(12)]
const laid: CameraLaid = { yaw: 0, pitch: 0, roll: 0, lookYaw: 0, lookPitch: 0, moveRight: 0, moveUp: 0, moveIn: 0, pivot: 0 }

/**
 * Into `out` the velocity of a camera in the scene, scene units a second: `stands` its turns and moves before anything carries
 * it along (layCamera), `turn` radians a second round, `raise` up, `right`, `up` and `into` its moves', and `carry` what carries
 * it, by which it is moved too where it `flies`.
 */
export function cameraVelocity (
  stands: Readonly<CameraLaid>, turn: number, raise: number, right: number, up: number, into: number, carry: Carries | null, flies: boolean, out: Float64Array
) {
  for (let side = 0; side < 2; side++) {
    const at = side === 0 ? -RATE_SPAN : RATE_SPAN
    laid.yaw = stands.yaw + turn * at
    laid.pitch = stands.pitch + raise * at
    laid.roll = stands.roll
    laid.lookYaw = stands.lookYaw
    laid.lookPitch = stands.lookPitch
    laid.moveRight = stands.moveRight + right * at
    laid.moveUp = stands.moveUp + up * at
    laid.moveIn = stands.moveIn + into * at
    laid.pivot = stands.pivot
    if (carry) carry(laid, flies ? at : 0)
    cameraPose(laid.yaw, laid.pitch, laid.roll, laid.lookYaw, laid.lookPitch, laid.moveRight, laid.moveUp, laid.moveIn, laid.pivot, poses[side])
  }
  // It stands at -A^T b, A the pose's turn and b its move
  const [stood, now] = poses
  for (let k = 0; k < 3; k++) {
    out[k] = (stood[k] * stood[9] + stood[3 + k] * stood[10] + stood[6 + k] * stood[11] -
      (now[k] * now[9] + now[3 + k] * now[10] + now[6 + k] * now[11])) / (2 * RATE_SPAN)
  }
}

/**
 * Lays the motion the camera is seen by into `out` (u_cameraMotion): `velocity` its velocity in the scene over light's
 * speed there, `pose` the camera's; `holeX`, `holeY` and `focal` the hole's way from the camera and `well` r_s over its distance,
 * 0 with none.
 */
export function layCameraMotion (
  out: Float32Array, velocity: ArrayLike<number>, pose: ArrayLike<number>, holeX: number, holeY: number, focal: number, well: number
) {
  out.fill(0)
  for (let row = 0; row < 3; row++) {
    look[row] = pose[3 * row] * velocity[0] + pose[3 * row + 1] * velocity[1] + pose[3 * row + 2] * velocity[2]
  }
  if (well > 0) {
    // As the observer at rest in the hole's well counts it, by its own clock and its own lengths along the hole's way
    const f = 1 - Math.min(well, 0.99)
    const slow = 1 / Math.sqrt(f)
    const far = Math.sqrt(holeX * holeX + holeY * holeY + focal * focal)
    const along = (look[0] * holeX + look[1] * holeY + look[2] * focal) / far * (1 / f - slow)
    look[0] = look[0] * slow + holeX / far * along
    look[1] = look[1] * slow + holeY / far * along
    look[2] = look[2] * slow + focal / far * along
  }
  const speed = Math.sqrt(look[0] * look[0] + look[1] * look[1] + look[2] * look[2])
  if (!(speed > 0)) return
  const held = speed > MOST ? MOST / speed : 1
  for (let row = 0; row < 3; row++) out[row] = look[row] * held
  out[3] = Math.sqrt(1 - Math.min(speed, MOST) ** 2)
}

// Places of each of the picture's sides the layers' reach is read at
const SIDE_PLACES = 8

/**
 * Lays into `out` the zoom the layers are drawn at and the point it holds, CSS pixels, then how far past the picture's sides
 * they reach: what holds all that the moving camera sees of the picture `width` by `height` through a zoom of `zoom` about
 * `zoomX`, `zoomY`. 0 for a camera that is seen at rest.
 */
export function layMotionLens (
  out: Float32Array, motion: ArrayLike<number>, width: number, height: number, middleX: number, middleY: number, focal: number,
  zoom: number, zoomX: number, zoomY: number
) {
  out.fill(0)
  if (!(motion[3] > 0)) return
  const closer = Math.max(zoom, 1)
  const farthest = WIDEST * Math.max(width, height) / 2
  let left = Infinity
  let top = Infinity
  let right = -Infinity
  let bottom = -Infinity
  for (let place = 0; place < 4 * SIDE_PLACES; place++) {
    const along = place % SIDE_PLACES / SIDE_PLACES
    const side = Math.floor(place / SIDE_PLACES)
    const screenX = side === 0 ? along * width : side === 1 ? width : side === 2 ? (1 - along) * width : 0
    const screenY = side === 0 ? 0 : side === 1 ? along * height : side === 2 ? height : (1 - along) * height
    const x = zoomX + (screenX - zoomX) / closer - middleX
    const y = zoomY + (screenY - zoomY) / closer - middleY
    const length = Math.sqrt(x * x + y * y + focal * focal)
    motionRest(motion, x / length, y / length, focal / length, look)
    const across = Math.sqrt(look[0] * look[0] + look[1] * look[1])
    const deep = Math.max(look[2], across * focal / farthest, 1e-6)
    const atX = middleX + look[0] * focal / deep
    const atY = middleY + look[1] * focal / deep
    left = Math.min(left, atX)
    right = Math.max(right, atX)
    top = Math.min(top, atY)
    bottom = Math.max(bottom, atY)
  }
  const speed = Math.sqrt(1 - motion[3] * motion[3])
  let drawn = Math.min(width / (right - left), height / (bottom - top))
  // A lens that shifts the picture without widening it holds no point of it
  if (Math.abs(drawn - 1) < LEAST_WIDER * speed) drawn = 1 - LEAST_WIDER * speed
  out[0] = drawn
  out[1] = (width / 2 - (left + right) / 2 * drawn) / (1 - drawn)
  out[2] = (height / 2 - (top + bottom) / 2 * drawn) / (1 - drawn)
  out[3] = Math.max(-left, -top, right - width, bottom - height, 0)
}
