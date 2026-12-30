// The camera, where it stands and looks: the field's step (field_step.ts), the lattice and the scene see the scene
// through it. At rest, the frame the scene's axes are written in: turn and elevation 0, down the line of flight.
import type { SimulationSettings } from './simulation_presets'
import { layPairLate } from './pair_late'
import { flownEarth } from './star_system'
import { DEGREE, SHADOW_RADII } from './units'

// Scene to camera space, a row-major 3 × 3: q = M (p - C) + C, C the point the camera circles. Yaw turns the camera
// about the screen's vertical (positive: the near side moves right), pitch raises it (positive: seen from above). The
// transpose turns back.
export function cameraTurn (yaw: number, pitch: number, out: Float64Array) {
  const ca = Math.cos(yaw)
  const sa = Math.sin(yaw)
  const cp = Math.cos(pitch)
  const sp = Math.sin(pitch)
  out[0] = ca
  out[1] = 0
  out[2] = -sa
  out[3] = -sp * sa
  out[4] = cp
  out[5] = -sp * ca
  out[6] = cp * sa
  out[7] = sp
  out[8] = cp * ca
}

// A pose (cameraPose): the turn A row by row, then the offset b
export const POSE_SLOTS = 12

/**
 * The move to add to the camera, into `out`, that keeps a point of the scene where it is seen, and as far off, while
 * the circle turns from (`yawFrom`, `pitchFrom`) to (`yawTo`, `pitchTo`), radians. `dx`, `dy`, `dz`: the point from the
 * pivot, the scene's y down, in black hole radii, as Move Right, Move Up and Move In count the move. The camera sees it
 * at R H (M d + v), v = (-right, up, pivot - in) (cameraPose), so it stands still where M d + v does: v' = v + (M - M')
 * d. With d the hole's place the camera circles the hole wherever it stands, head and roll unchanged. `turn`: scratch
 * of 9.
 */
export function orbitShift (
  yawFrom: number, pitchFrom: number, yawTo: number, pitchTo: number, dx: number, dy: number, dz: number,
  out: { right: number, up: number, in: number }, turn: Float64Array
) {
  cameraTurn(yawFrom, pitchFrom, turn)
  const fromX = turn[0] * dx + turn[1] * dy + turn[2] * dz
  const fromY = turn[3] * dx + turn[4] * dy + turn[5] * dz
  const fromZ = turn[6] * dx + turn[7] * dy + turn[8] * dz
  cameraTurn(yawTo, pitchTo, turn)
  out.right = turn[0] * dx + turn[1] * dy + turn[2] * dz - fromX
  out.up = fromY - (turn[3] * dx + turn[4] * dy + turn[5] * dz)
  out.in = turn[6] * dx + turn[7] * dy + turn[8] * dz - fromZ
}

// The pose: a point p of the scene is at q = A (p - c) + b in the camera's space (across, down, ahead), c = (0, 0,
// pivot). After the circle's turn M (cameraTurn) the camera moves in its own axes (right, up, in toward what it looks
// at, scene units), turns its head (right, then up) and rolls about its line of sight (positive turns the picture
// anticlockwise): A = R H M, b = R H ((0, 0, pivot) - move). With move, head and roll 0 it is the circle alone, number
// for number.
export function cameraPose (
  yaw: number,
  pitch: number,
  roll: number,
  lookYaw: number,
  lookPitch: number,
  moveRight: number,
  moveUp: number,
  moveIn: number,
  pivot: number,
  out: Float64Array
) {
  cameraTurn(yaw, pitch, out)
  // The scene's y runs down, so a camera that rises sees everything lower
  out[9] = -moveRight
  out[10] = moveUp
  out[11] = pivot - moveIn
  // Looking right moves what is ahead left
  if (lookYaw !== 0) {
    const c = Math.cos(lookYaw)
    const s = Math.sin(lookYaw)
    for (let column = 0; column < 4; column++) {
      const xi = column < 3 ? column : 9
      const zi = column < 3 ? column + 6 : 11
      const qx = out[xi]
      const qz = out[zi]
      out[xi] = c * qx - s * qz
      out[zi] = s * qx + c * qz
    }
  }
  // Looking up moves what is ahead down
  if (lookPitch !== 0) {
    const c = Math.cos(lookPitch)
    const s = Math.sin(lookPitch)
    for (let column = 0; column < 4; column++) {
      const yi = column < 3 ? column + 3 : 10
      const zi = column < 3 ? column + 6 : 11
      const qy = out[yi]
      const qz = out[zi]
      out[yi] = c * qy + s * qz
      out[zi] = -s * qy + c * qz
    }
  }
  if (roll !== 0) {
    const c = Math.cos(roll)
    const s = Math.sin(roll)
    for (let column = 0; column < 4; column++) {
      const xi = column < 3 ? column : 9
      const yi = column < 3 ? column + 3 : 10
      const qx = out[xi]
      const qy = out[yi]
      out[xi] = c * qx + s * qy
      out[yi] = -s * qx + c * qy
    }
  }
}

/**
 * A hole's spin for the Kerr rays of its images: the main thread's twin of the step's holeKerr (step_retarded.ts), for
 * the line programs (sideMainSpin and sideSecondSpin of line_shaders.ts); mirror row `holeKerr` of
 * scripts/mirrors/rows.mjs. `right`, `up`, `toward`: the spin's vector as the settings hold it, scene y up, z toward
 * the camera. Into `out` from `at`: the unit axis in the camera's frame (turned by the pose's turn, cameraPose), then
 * chi; all 0 at Gravity 0 (`gravity`) or for a hole that does not spin.
 */
export function seenSpin (right: number, up: number, toward: number, gravity: number, pose: ArrayLike<number>, out: Float64Array, at: number) {
  const x = right
  const y = -up
  const z = -toward
  const chi = gravity > 0 ? Math.sqrt(x * x + y * y + z * z) : 0
  for (let row = 0; row < 3; row++) {
    out[at + row] = chi > 0 ? (pose[3 * row] * x + pose[3 * row + 1] * y + pose[3 * row + 2] * z) / chi : 0
  }
  out[at + 3] = chi
}

/**
 * Turns `x`, `y`, `z` by the shortest turn taking unit `from` onto unit `to`, into `out` at `offset`; for opposite
 * ones, half round an axis across them.
 */
export function turnOnto (
  fromX: number, fromY: number, fromZ: number, toX: number, toY: number, toZ: number, x: number, y: number, z: number,
  out: Float64Array, offset: number
) {
  let kx = fromY * toZ - fromZ * toY
  let ky = fromZ * toX - fromX * toZ
  let kz = fromX * toY - fromY * toX
  const cos = fromX * toX + fromY * toY + fromZ * toZ
  let sin = Math.sqrt(kx * kx + ky * ky + kz * kz)
  if (sin < 1e-9) {
    if (cos > 0) {
      out[offset] = x
      out[offset + 1] = y
      out[offset + 2] = z
      return
    }
    kx = Math.abs(fromX) < 0.9 ? 0 : -fromY
    ky = Math.abs(fromX) < 0.9 ? -fromZ : fromX
    kz = Math.abs(fromX) < 0.9 ? fromY : 0
    sin = Math.sqrt(kx * kx + ky * ky + kz * kz)
    kx /= sin
    ky /= sin
    kz /= sin
    sin = 0
  } else {
    kx /= sin
    ky /= sin
    kz /= sin
  }
  const along = (kx * x + ky * y + kz * z) * (1 - cos)
  out[offset] = x * cos + (ky * z - kz * y) * sin + kx * along
  out[offset + 1] = y * cos + (kz * x - kx * z) * sin + ky * along
  out[offset + 2] = z * cos + (kx * y - ky * x) * sin + kz * along
}

export const FULL_TURN = Math.PI * 2

// Camera Float's sway, at most 1 in size: a sine plus its overtone (Float Tremor's share), slow enough to read as a
// hand. The knobs shape it (Hand Float's degrees, the roll's; Float Aside and Float Up, its shares for the look; Float
// Tremor). The rest only decorrelate, so no two axes move together and it never repeats within a film: SWAY_OVERTONE is
// no whole multiple, so the two sines never fall into step; the axes' paces are 0.6, 0.45 and 0.7 times Float Pace's
// (their mean a slow hand's, Float Pace's unit), phases 1, 2 and 0.5 (the overtone's twice).
const SWAY_OVERTONE = 2.3
const sway = (seconds: number, rate: number, phase: number, tremor: number) => (Math.sin(rate * seconds + phase) + tremor * Math.sin(SWAY_OVERTONE * rate * seconds + 2 * phase)) / (1 + tremor)

// A frame's camera (Camera of scene.ts holds it): turn, elevation, roll and head in radians; move right, up and in in
// scene units; `pivot` the depth it circles.
export interface CameraLaid {
  yaw: number
  pitch: number
  roll: number
  lookYaw: number
  lookPitch: number
  moveRight: number
  moveUp: number
  moveIn: number
  pivot: number
}

export interface CameraOwn extends CameraLaid {
  moveUnit: number
}

// Carried between frames (the scene's `view`): `spin` the radians Auto Orbit has turned it, `circle` last frame's
// circle angle in degrees (-1e9 before the first), `swing` its speed, smoothed.
export interface CameraHeld {
  spin: number
  circle: number
  swing: number
}

/**
 * Lays a frame's camera into `laid` and its pose into `pose`, `dt` seconds after the last: `filmSeconds` those seconds by
 * the film's clock (`dt` too, but in a film at another speed), `time` the scene's clock; the moves' unit comes from
 * `shadowRadius` (the hole at its full size, 0 with none), `shortSide` and the focal length `focal`, CSS pixels. `carry` puts what
 * carries the camera along under its turns (carryCamera in earth.ts). `own` takes its turns and moves before that, and what a radius
 * of its moves is, scene units.
 */
export function layCamera (
  laid: CameraLaid, view: CameraHeld, pose: Float64Array, state: SimulationSettings, dt: number, filmSeconds: number,
  reducedMotion: boolean, time: number, pivot: number, shadowRadius: number, shortSide: number, focal: number,
  carry: ((laid: CameraLaid) => void) | null = null, own: CameraOwn | null = null
) {
  view.spin = (view.spin + state.cameraSpin * DEGREE * dt) % FULL_TURN
  const yaw = state.cameraYaw * DEGREE + view.spin
  const pitch = state.cameraPitch * DEGREE
  // Camera Bank: degrees of lean per degree a second of swing round the hole. The swing is capped at Bank Limit, so a
  // whip leans no further than a fast turn; a turn past Cut at Turn in a frame is a cut and leans nothing. The lag, 1 -
  // e^(-seconds / Bank Lag) of the way a step, leans alike at any frame rate. Both count the film's seconds, by which
  // its keys turn the camera: by the scene's own a film slowed to 0.3 would lean 3.3 times as far. A frame with no time
  // in it is one picture and keeps its lean. With no circle yet it swings at Auto Orbit's pace; the turn is read the
  // short way round, so Auto Orbit's wrap is no cut.
  const circle = state.cameraYaw + view.spin / DEGREE
  if (dt > 0) {
    const turn = view.circle > -1e8 ? ((circle - view.circle) % 360 + 540) % 360 - 180 : state.cameraSpin * dt
    const swing = Math.abs(turn * DEGREE) > state.cameraCutTurn ? 0 : Math.max(-state.cameraBankMax, Math.min(turn / filmSeconds, state.cameraBankMax))
    view.swing += (swing - view.swing) * -Math.expm1(-filmSeconds / Math.max(state.cameraBankLag, 1e-3))
  }
  view.circle = circle
  const hand = reducedMotion ? 0 : state.cameraFloat
  const pace = state.cameraFloatRate
  const tremor = state.cameraFloatTremor
  const roll = (state.cameraRoll + state.cameraBank * view.swing + hand * sway(time, 0.6 * pace, 1, tremor)) * DEGREE
  const lookYaw = (state.cameraLookYaw + state.cameraFloatAside * hand * sway(time, 0.45 * pace, 2, tremor)) * DEGREE
  const lookPitch = (state.cameraLookPitch + state.cameraFloatUp * hand * sway(time, 0.7 * pace, 0.5, tremor)) * DEGREE
  // The moves are in radii of the hole at its full size, or of the lattice's stand-in without one
  const moveUnit = (shadowRadius > 0 ? shadowRadius : state.gridLatticeUnit * shortSide) * pivot / focal
  const moveRight = state.cameraMoveRight * moveUnit
  const moveUp = state.cameraMoveUp * moveUnit
  const moveIn = state.cameraMoveIn * moveUnit
  laid.yaw = yaw
  laid.pitch = pitch
  laid.roll = roll
  laid.lookYaw = lookYaw
  laid.lookPitch = lookPitch
  laid.moveRight = moveRight
  laid.moveUp = moveUp
  laid.moveIn = moveIn
  laid.pivot = pivot
  if (own) {
    own.yaw = yaw
    own.pitch = pitch
    own.roll = roll
    own.lookYaw = lookYaw
    own.lookPitch = lookPitch
    own.moveRight = moveRight
    own.moveUp = moveUp
    own.moveIn = moveIn
    own.pivot = pivot
    own.moveUnit = moveUnit
  }
  if (carry) carry(laid)
  cameraPose(laid.yaw, laid.pitch, laid.roll, laid.lookYaw, laid.lookPitch, laid.moveRight, laid.moveUp, laid.moveIn, pivot, pose)
}

/**
 * Into `out`, row by row, in the camera's frame (right, down, ahead): the unit direction to a hole at `x`, `y` across
 * the picture from the camera's centre and `focal` ahead (CSS pixels), then the right and down square to it. The
 * composite measures the hole's shadow, ring and bend in the plane of the last two (seenFromHole, seenFromCompanion); a
 * body standing there is seen along the first.
 */
export function holeFrame (x: number, y: number, focal: number, out: Float64Array) {
  const length = Math.sqrt(x * x + y * y + focal * focal)
  const ahead0 = x / length
  const ahead1 = y / length
  const ahead2 = focal / length
  const rightLength = Math.sqrt((1 - ahead0 * ahead0) * (1 - ahead0 * ahead0) + ahead0 * ahead1 * (ahead0 * ahead1) + ahead0 * ahead2 * (ahead0 * ahead2))
  out[0] = ahead0
  out[1] = ahead1
  out[2] = ahead2
  out[3] = (1 - ahead0 * ahead0) / rightLength
  out[4] = -ahead0 * ahead1 / rightLength
  out[5] = -ahead0 * ahead2 / rightLength
  out[6] = ahead1 * out[5] - ahead2 * out[4]
  out[7] = ahead2 * out[3] - ahead0 * out[5]
  out[8] = ahead0 * out[4] - ahead1 * out[3]
}

/**
 * Turns `axis` (the camera's right, up, toward it) into the axes a body at the hole shows: right, up, and toward the
 * camera along the line from the body (holeFrame's `frame`), into `out`. A body off the middle of the picture is seen
 * along that line, turned from the camera's own by as much as it stands aside.
 */
export function seenAtHole (frame: ArrayLike<number>, axis: ArrayLike<number>, out: Float64Array) {
  const x = axis[0]
  const y = -axis[1]
  const z = -axis[2]
  out[0] = x * frame[3] + y * frame[4] + z * frame[5]
  out[1] = -(x * frame[6] + y * frame[7] + z * frame[8])
  out[2] = -(x * frame[0] + y * frame[1] + z * frame[2])
}

// The two holes' spins and the axis of the horizon's grid as each hole's own direction sees them (spinsAtHoles): the
// main one's `spinTilt` from the line to the camera and `spinAxis` its turn on the plane square to that line, from up
// toward the left, and the second's; the turn of the scene's axes onto that line (`holeTurn`: right, down and ahead of the
// main hole, row by row), which its handles lay the axis by (axisSeen); the unit axis the grid is drawn about (`axisRight`, `axisUp`, `axisToward`),
// its turn `horizonAxis` and the camera's longitude on that horizon, then the same of the second's grid
export interface SpinsAtHoles {
  holeTurn: Float64Array
  spinTilt: number
  spinAxis: number
  companionSpinTilt: number
  companionSpinAxis: number
  axisRight: number
  axisUp: number
  axisToward: number
  horizonAxis: number
  cameraLongitude: number
  secondGridTilt: number
  secondGridAxis: number
  secondGridLongitude: number
}

// What spinsAtHoles reads of the spins as the camera's own frame has them (seeSpins of companion.ts)
export interface SpinsInFrame {
  spinRight: number
  spinUp: number
  spinToward: number
  spinAxis: number
  seenRight: number
  seenUp: number
  seenToward: number
  companionSpin: number
  companionSpinAxis: number
  axisRight: number
  axisUp: number
  axisToward: number
  horizonAxis: number
}

const looks = new Float64Array(9)
const axis = new Float64Array(3)
const turnedAxis = new Float64Array(3)
const holePose = new Float64Array(9)

// An axis (right, up, toward the camera) into the frame of `looks`, into `turnedAxis`
function axisAtHole (right: number, up: number, toward: number) {
  axis[0] = right
  axis[1] = up
  axis[2] = toward
  seenAtHole(looks, axis, turnedAxis)
}

/**
 * Into `out`, the spins and the grids' axes as the line to each hole sees them, each hole off the middle of the picture
 * by (`holeX`, `holeY`) and (`secondX`, `secondY`) CSS pixels from the camera's centre at the focal length `focal`: the
 * shadow's outline, the ring, the grid and Kerr's rays are all measured on the plane square to that line (holeFrame), and
 * a hole that moves is seen turned with all that is its own (`mainTurned`, `secondTurned`: carriedTurn).
 */
export function spinsAtHoles (
  out: SpinsAtHoles, seen: SpinsInFrame, pose: ArrayLike<number>, holeX: number, holeY: number, secondX: number, secondY: number, focal: number,
  mainTurned: ArrayLike<number>, secondTurned: ArrayLike<number>
) {
  for (let which = 0; which < 2; which++) {
    holeFrame(which === 0 ? holeX : secondX, which === 0 ? holeY : secondY, focal, looks)
    for (let row = 0; row < 9; row += 3) turnBy(which === 0 ? mainTurned : secondTurned, -1, looks, row)
    for (let row = 0; row < 3; row++) {
      const from = row === 0 ? 3 : row === 1 ? 6 : 0
      for (let column = 0; column < 3; column++) {
        holePose[3 * row + column] = looks[from] * pose[column] + looks[from + 1] * pose[3 + column] + looks[from + 2] * pose[6 + column]
      }
    }
    if (which === 0) {
      out.holeTurn.set(holePose)
      axisAtHole(seen.spinRight, seen.spinUp, seen.spinToward)
      const across = Math.sqrt(turnedAxis[0] * turnedAxis[0] + turnedAxis[1] * turnedAxis[1])
      out.spinTilt = Math.atan2(across, turnedAxis[2])
      out.spinAxis = across > 0 ? Math.atan2(-turnedAxis[0], turnedAxis[1]) : seen.spinAxis
      axisAtHole(seen.axisRight, seen.axisUp, seen.axisToward)
      out.axisRight = turnedAxis[0]
      out.axisUp = turnedAxis[1]
      out.axisToward = turnedAxis[2]
      out.horizonAxis = turnedAxis[0] !== 0 || turnedAxis[1] !== 0 ? Math.atan2(-turnedAxis[0], turnedAxis[1]) : seen.horizonAxis
      out.cameraLongitude = meridianLongitude(holePose, turnedAxis[0], turnedAxis[1], turnedAxis[2], out.horizonAxis)
      continue
    }
    // The second's grid turns about its own spin, about the main grid's axis while it has none
    const spins = seen.companionSpin > 0
    if (spins) axisAtHole(seen.seenRight, seen.seenUp, seen.seenToward)
    else axisAtHole(seen.axisRight, seen.axisUp, seen.axisToward)
    const across = Math.sqrt(turnedAxis[0] * turnedAxis[0] + turnedAxis[1] * turnedAxis[1])
    const long = Math.sqrt(across * across + turnedAxis[2] * turnedAxis[2])
    out.secondGridTilt = Math.atan2(across, turnedAxis[2])
    out.secondGridAxis = across > 0 ? Math.atan2(-turnedAxis[0], turnedAxis[1]) : spins ? seen.companionSpinAxis : seen.horizonAxis
    out.secondGridLongitude = meridianLongitude(holePose, turnedAxis[0] / long, turnedAxis[1] / long, turnedAxis[2] / long, out.secondGridAxis)
    out.companionSpinTilt = spins ? out.secondGridTilt : 0
    out.companionSpinAxis = spins ? out.secondGridAxis : seen.companionSpinAxis
  }
}

// A hole as the light that shows it left it, each three numbers along the camera's right, down and ahead: where it stands
// (`stands`) and how far that is from where the frame has it (`off`), CSS pixels at the pivot's depth; how fast it moved
// then (`moves`), in light's speed; and the turn it is seen by for that (`turned`: carriedTurn)
export interface HoleCarried {
  stands: Float64Array
  off: Float64Array
  moves: Float64Array
  turned: Float64Array
}

export const createCarried = (): HoleCarried => ({
  stands: new Float64Array(3), off: new Float64Array(3), moves: new Float64Array(3), turned: new Float64Array(3)
})

/**
 * Into `out`, the turn a body that moves at `moves` (light's speed) and stands at `stands` is seen by, both along the
 * camera's right, down and ahead: its axis times its sine. The light of a body's far side leaves before its near side's,
 * so one in steady motion is seen whole and turned (Penrose 1959, Terrell 1959): from the way its light leaves in its own
 * frame to the way it comes to the camera, by the aberration's angle.
 */
export function carriedTurn (moves: ArrayLike<number>, stands: ArrayLike<number>, out: Float64Array) {
  const away = Math.sqrt(stands[0] * stands[0] + stands[1] * stands[1] + stands[2] * stands[2])
  const speedSq = moves[0] * moves[0] + moves[1] * moves[1] + moves[2] * moves[2]
  if (!(away > 0) || !(speedSq > 0)) {
    out.fill(0)
    return
  }
  const gamma = 1 / Math.sqrt(1 - Math.min(speedSq, 0.999999))
  const coming = -(moves[0] * stands[0] + moves[1] * stands[1] + moves[2] * stands[2]) / away
  const share = (1 - gamma / (1 + gamma) * coming) / ((1 - coming) * away)
  out[0] = (moves[1] * stands[2] - moves[2] * stands[1]) * share
  out[1] = (moves[2] * stands[0] - moves[0] * stands[2]) * share
  out[2] = (moves[0] * stands[1] - moves[1] * stands[0]) * share
}

/** Turns the vector of `rows` that starts at `at` by carriedTurn's `turn`, back by it where `sense` is -1. */
export function turnBy (turn: ArrayLike<number>, sense: number, rows: Float64Array | Float32Array, at: number) {
  const wx = turn[0] * sense
  const wy = turn[1] * sense
  const wz = turn[2] * sense
  const sineSq = wx * wx + wy * wy + wz * wz
  if (sineSq === 0) return
  const cosine = Math.sqrt(Math.max(1 - sineSq, 0))
  const x = rows[at]
  const y = rows[at + 1]
  const z = rows[at + 2]
  const along = (wx * x + wy * y + wz * z) / (1 + cosine)
  rows[at] = x * cosine + wy * z - wz * y + wx * along
  rows[at + 1] = y * cosine + wz * x - wx * z + wy * along
  rows[at + 2] = z * cosine + wx * y - wy * x + wz * along
}

// Nothing of a black hole is drawn nearer the camera than this, in scene units
export const NEAR_DEPTH = 1

// Written by lookAt: a point on screen and its depth ahead
export interface PointSeen {
  x: number
  y: number
  depth: number
}

export function lookAt (
  pose: ArrayLike<number>, vanishX: number, vanishY: number, x: number, y: number, z: number, pivot: number, focal: number,
  seen: PointSeen
) {
  const away = z - pivot
  const depth = pose[6] * x + pose[7] * y + pose[8] * away + pose[11]
  const scale = focal / Math.max(depth, NEAR_DEPTH)
  seen.x = (pose[0] * x + pose[1] * y + pose[2] * away + pose[9]) * scale + vanishX
  seen.y = (pose[3] * x + pose[4] * y + pose[5] * away + pose[10]) * scale + vanishY
  seen.depth = depth
}

// The part of StepSettings (particle_simulation.ts) layHolesSeen reads and writes; `...From` is the camera's pose the
// strokes start from
export interface HolesPlaced {
  focal: number
  vanishX: number
  vanishY: number
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
  companionWorldX: number
  companionWorldY: number
  companionWorldZ: number
  companionX: number
  companionY: number
  holeX: number
  holeY: number
  holeDepth: number
  pivotAway: number
  cameraYaw: number
  cameraPitch: number
  cameraRoll: number
  cameraLookYaw: number
  cameraLookPitch: number
  cameraMoveRight: number
  cameraMoveUp: number
  cameraMoveIn: number
  cameraYawFrom: number
  cameraPitchFrom: number
  cameraRollFrom: number
  cameraLookYawFrom: number
  cameraLookPitchFrom: number
  cameraMoveRightFrom: number
  cameraMoveUpFrom: number
  cameraMoveInFrom: number
}

// What a frame (FrameInput of particle_renderer.ts) is handed of the camera's turn: the line of flight the
// particles' tint is measured from, the turn the orbiting stars and the flows are drawn with, and the composite's
export interface FrameTurned {
  flightX: number
  flightY: number
  flightZ: number
  flightFocal: number
  orbitTurn: Float32Array
  orbitFocal: number
  orbitDepth: number
  composite: { turn: Float32Array }
}

// The camera's pose the field was last stepped with, and whether it has been
export interface CameraFrom {
  stepped: boolean
  yaw: number
  pitch: number
  roll: number
  lookYaw: number
  lookPitch: number
  moveRight: number
  moveUp: number
  moveIn: number
}

// This frame's camera
export interface CameraStands {
  yaw: number
  pitch: number
  roll: number
  lookYaw: number
  lookPitch: number
  moveRight: number
  moveUp: number
  moveIn: number
  pivot: number
}

// Where the two holes stand about their centre, in the pair's units, and where that centre stands
export interface PairStands {
  mainSceneX: number
  mainSceneY: number
  mainSceneZ: number
  companionSceneX: number
  companionSceneY: number
  companionSceneZ: number
}
export interface PairKicked {
  pairUnit: number
  kickedX: number
  kickedY: number
  kickedZ: number
}

// Where a hole of the pair stood from the pair's centre `back` seconds before the frame (pairStood of pair_sight.ts):
// false for a hole that stands still in the scene
export type HoleStood = (back: number, second: boolean, out: Float64Array) => boolean

// Rounds of a hole's delay on its own place: each leaves the hole's speed over light's of the last one's miss, and light
// crosses the space a hole moves through in a round at half light's speed in a thousandth of a pixel by the last
const LEFT_ROUNDS = 12
const left = new Float64Array(3)
let leftBack = 0
// Seconds either side of that moment the hole's speed is read over: its turn over them is a thousandth of a radian at
// the merger's own rate
const SPEED_SPAN = 0.0005
const soon = new Float64Array(3)

// Into `left`, where the hole (the `second` or the main one) stood when the light that shows it left it, scene units, and
// `leftBack` how long ago: the pair's centre at `x`, `y`, `z`, `unit` a main radius there, `light` CSS pixels at the pivot a
// second, `delayed` the share of the delay taken. The delay is counted from the light that left the point the camera goes round,
// `apart` scene units from it, as matter's is (pivotAway). False where the hole stands still
function holeLeft (
  stood: HoleStood, second: boolean, pose: ArrayLike<number>, x: number, y: number, z: number, unit: number, pivot: number, focal: number,
  light: number, delayed: number, apart: number
) {
  leftBack = 0
  for (let round = 0; round < LEFT_ROUNDS; round++) {
    if (!stood(leftBack, second, left)) return false
    left[0] = x + left[0] * unit
    left[1] = y + left[1] * unit
    left[2] = z + left[2] * unit
    if (!(light > 0)) return true
    const away = left[2] - pivot
    const right = pose[0] * left[0] + pose[1] * left[1] + pose[2] * away + pose[9]
    const down = pose[3] * left[0] + pose[4] * left[1] + pose[5] * away + pose[10]
    const ahead = pose[6] * left[0] + pose[7] * left[1] + pose[8] * away + pose[11]
    const next = delayed * (Math.sqrt(right * right + down * down + ahead * ahead) - apart) / pivot * focal / light
    if (Math.abs(next - leftBack) < 1e-9) return true
    leftBack = next
  }
  return true
}

// Into `out`, a hole as its light left it: `left` where holeLeft found one that moves (`moving`), else where the frame has
// it (`x`, `y`, `z`), which is then drawn
function layCarried (
  out: HoleCarried, moving: boolean, stood: HoleStood, second: boolean, pose: ArrayLike<number>, x: number, y: number, z: number, unit: number,
  pivot: number, focal: number, light: number
) {
  const { stands, off, moves } = out
  const perScene = focal / pivot
  moves.fill(0)
  if (!moving) {
    left[0] = x
    left[1] = y
    left[2] = z
  } else if (light > 0) {
    stood(leftBack - SPEED_SPAN, second, soon)
    stood(leftBack + SPEED_SPAN, second, axis)
    const pace = unit * perScene / (2 * SPEED_SPAN * light)
    for (let i = 0; i < 3; i++) axis[i] = (soon[i] - axis[i]) * pace
    // (no hole outruns light: a knob that turns the pair faster is a show, seen as fast as light has it)
    const most = 0.99 / Math.max(Math.hypot(axis[0], axis[1], axis[2]), 0.99)
    for (let row = 0; row < 3; row++) moves[row] = most * (pose[3 * row] * axis[0] + pose[3 * row + 1] * axis[1] + pose[3 * row + 2] * axis[2])
  }
  for (let row = 0; row < 3; row++) {
    const right = pose[3 * row]
    const down = pose[3 * row + 1]
    const ahead = pose[3 * row + 2]
    stands[row] = (right * left[0] + down * left[1] + ahead * (left[2] - pivot) + pose[9 + row]) * perScene
    off[row] = (right * (left[0] - x) + down * (left[1] - y) + ahead * (left[2] - z)) * perScene
  }
  carriedTurn(moves, stands, out.turned)
}

const lateOff = [new Float64Array(3), new Float64Array(3)] as const
const lateStands: [Float64Array, Float64Array] = [lateOff[0], lateOff[1]]
const lateMoves: [Float64Array, Float64Array] = [lateOff[0], lateOff[1]]
// Moves two holes laid by layCarried to where the other's well and its motion let their light show them (pair_late.ts),
// `share` of it: `unit` a main radius in CSS pixels at the pivot's depth, `size` the second hole's of the main one's,
// `gap` main radii between them as they stand. False for a pair that stands still
function carryLate (main: HoleCarried, second: HoleCarried, unit: number, size: number, gap: number, share: number) {
  if (!(share > 0)) return false
  lateStands[0] = main.stands
  lateStands[1] = second.stands
  lateMoves[0] = main.moves
  lateMoves[1] = second.moves
  layPairLate(lateOff[0], lateOff[1], lateStands, lateMoves, unit / SHADOW_RADII, size, gap * SHADOW_RADII)
  let any = false
  for (let k = 0; k < 2; k++) {
    const hole = k === 0 ? main : second
    for (let row = 0; row < 3; row++) {
      const by = share * lateOff[k][row]
      any ||= by !== 0
      hole.stands[row] += by
      hole.off[row] += by
    }
  }
  return any
}

const askedCarried = [createCarried(), createCarried()] as const
/**
 * Into `main` and `second`, where each hole of a pair stood by `stood` is seen on the picture: `x`, `y`, `z` the pair's
 * centre and `unit` a main radius there, scene units, `size` the second hole's of the main one's and `gap` main radii
 * between them; the rest as layHolesSeen has them.
 */
export function pairHolesSeen (
  main: PointSeen, second: PointSeen, stood: HoleStood, pose: ArrayLike<number>, vanishX: number, vanishY: number, x: number, y: number, z: number,
  unit: number, pivot: number, focal: number, light: number, delayed: number, size: number, gap: number, bent: number
) {
  for (let k = 0; k < 2; k++) {
    layCarried(askedCarried[k], holeLeft(stood, k === 1, pose, x, y, z, unit, pivot, focal, light, delayed, Math.hypot(pose[9], pose[10], pose[11])), stood, k === 1, pose, x, y, z, unit, pivot, focal, light)
  }
  carryLate(askedCarried[0], askedCarried[1], unit * focal / pivot, size, gap, delayed * bent)
  for (let k = 0; k < 2; k++) {
    const { stands } = askedCarried[k]
    const seen = k === 0 ? main : second
    const depth = Math.max(stands[2], 1e-9)
    seen.x = vanishX + stands[0] * focal / depth
    seen.y = vanishY + stands[1] * focal / depth
    seen.depth = stands[2] * pivot / focal
  }
}

// On screen, each black hole and the centre they turn about. Scale: size against that at the pivot's distance, 0 hides
// one behind the camera. Away: how far in front of the camera, scene units.
export interface HolesSeen {
  holeX: number
  holeY: number
  holeScale: number
  companionScale: number
  centreX: number
  centreY: number
  centreScale: number
  holeAway: number
  companionAway: number
  cut: boolean
  mainCarried: HoleCarried
  secondCarried: HoleCarried
}

// The holes as the camera sees them this frame, into `out`, and the camera's pose into the step's settings and
// the frame; `seen` is scratch, `state` gives the cut (Cut at Turn, Cut at Move). Each hole of a pair is seen where it
// stood when the light that shows it left it (`stood`, `light`, `delayed`: holeLeft), and pulls from where it stands
// (holeWorldX...). `bent`: the share of the lens shown, by which the light of one moving hole is held by the other's well.
// `rides`: the camera goes round a row of the list (rideRow of earth.ts), which stands the pivot's depth off it wherever its orbit
// has it, and not round the pivot, which may be the Sun's whole distance away
export function layHolesSeen (
  out: HolesSeen, settings: HolesPlaced, frame: FrameTurned, pose: ArrayLike<number>, hole: { x: number, y: number },
  view: CameraFrom, seen: PointSeen, state: Pick<SimulationSettings, 'cameraCutTurn' | 'cameraCutShift'>,
  twoHoles: PairStands, flown: PairKicked, camera: CameraStands, stood: HoleStood, light: number, delayed: number, bent: number, rides: boolean
) {
  const { mainSceneX, mainSceneY, mainSceneZ, companionSceneX, companionSceneY, companionSceneZ } = twoHoles
  const { pairUnit, kickedX, kickedY, kickedZ } = flown
  const { yaw, pitch, roll, lookYaw, lookPitch, moveRight, moveUp, moveIn, pivot } = camera
  const composite = frame.composite
  // The composite sees the sky, the waves, the ringing oval and a swallowed star's light through this
  const seenTurn = composite.turn
  for (let slot = 0; slot < 9; slot++) seenTurn[slot] = pose[slot]
  frame.flightX = seenTurn[2]
  frame.flightY = seenTurn[5]
  frame.flightZ = seenTurn[8]
  frame.flightFocal = settings.focal
  const focal = settings.focal
  const worldPerPixel = pivot / focal
  // The pair's centre is a place of the scene, at the pivot's depth where the camera at rest shows the hole: a turning
  // camera sees it move like everything else
  const pairX = (hole.x - settings.vanishX + kickedX) * worldPerPixel
  const pairY = (hole.y - settings.vanishY + kickedY) * worldPerPixel
  const pairZ = pivot + kickedZ * worldPerPixel
  const unit = pairUnit * worldPerPixel
  const apart = rides ? pivot : Math.hypot(pose[9], pose[10], pose[11])
  settings.holeWorldX = pairX + mainSceneX * unit
  settings.holeWorldY = pairY + mainSceneY * unit
  settings.holeWorldZ = pairZ + mainSceneZ * unit
  settings.companionWorldX = pairX + companionSceneX * unit
  settings.companionWorldY = pairY + companionSceneY * unit
  settings.companionWorldZ = pairZ + companionSceneZ * unit
  layCarried(
    out.secondCarried, holeLeft(stood, true, pose, pairX, pairY, pairZ, unit, pivot, focal, light, delayed, apart), stood, true, pose,
    settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ, unit, pivot, focal, light
  )
  lookAt(pose, settings.vanishX, settings.vanishY, left[0], left[1], left[2], pivot, focal, seen)
  settings.companionX = seen.x
  settings.companionY = seen.y
  const companionAway = seen.depth
  const companionScale = companionAway > NEAR_DEPTH ? pivot / companionAway : 0
  layCarried(
    out.mainCarried, holeLeft(stood, false, pose, pairX, pairY, pairZ, unit, pivot, focal, light, delayed, apart), stood, false, pose,
    settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, unit, pivot, focal, light
  )
  lookAt(pose, settings.vanishX, settings.vanishY, left[0], left[1], left[2], pivot, focal, seen)
  let holeX = seen.x
  let holeY = seen.y
  const holeAway = seen.depth
  const holeBehind = holeAway <= NEAR_DEPTH
  const holeScale = holeBehind ? 0 : pivot / holeAway
  lookAt(pose, settings.vanishX, settings.vanishY, pairX, pairY, pairZ, pivot, focal, seen)
  out.centreX = seen.x
  out.centreY = seen.y
  out.centreScale = seen.depth > NEAR_DEPTH ? pivot / seen.depth : 0
  const mainOut = Math.hypot(mainSceneX, mainSceneY, mainSceneZ)
  const secondOut = Math.hypot(companionSceneX, companionSceneY, companionSceneZ)
  if (secondOut > 0 && carryLate(out.mainCarried, out.secondCarried, pairUnit, mainOut / secondOut, mainOut + secondOut, delayed * bent)) {
    const { stands } = out.mainCarried
    const second = out.secondCarried.stands
    holeX = settings.vanishX + stands[0] * focal / stands[2]
    holeY = settings.vanishY + stands[1] * focal / stands[2]
    settings.companionX = settings.vanishX + second[0] * focal / second[2]
    settings.companionY = settings.vanishY + second[1] * focal / second[2]
  }
  settings.holeX = holeX
  settings.holeY = holeY
  settings.holeDepth = pivot
  settings.pivotAway = apart / worldPerPixel
  settings.cameraYaw = yaw
  settings.cameraPitch = pitch
  settings.cameraRoll = roll
  settings.cameraLookYaw = lookYaw
  settings.cameraLookPitch = lookPitch
  settings.cameraMoveRight = moveRight
  settings.cameraMoveUp = moveUp
  settings.cameraMoveIn = moveIn
  // Strokes start where the particles were last seen, unless the camera jumped: turned past Cut at Turn, or moved past
  // Cut at Move as seen at the pivot
  let turned = yaw - view.yaw
  turned -= FULL_TURN * Math.round(turned / FULL_TURN)
  let raised = pitch - view.pitch
  raised -= FULL_TURN * Math.round(raised / FULL_TURN)
  const cutTurn = state.cameraCutTurn
  const moved = Math.hypot(moveRight - view.moveRight, moveUp - view.moveUp, moveIn - view.moveIn) / worldPerPixel
  const cut = !view.stepped || Math.abs(turned) > cutTurn || Math.abs(raised) > cutTurn ||
    Math.abs(roll - view.roll) > cutTurn || Math.abs(lookYaw - view.lookYaw) > cutTurn ||
    Math.abs(lookPitch - view.lookPitch) > cutTurn || moved > state.cameraCutShift
  out.cut = cut
  settings.cameraYawFrom = cut ? yaw : view.yaw
  settings.cameraPitchFrom = cut ? pitch : view.pitch
  settings.cameraRollFrom = cut ? roll : view.roll
  settings.cameraLookYawFrom = cut ? lookYaw : view.lookYaw
  settings.cameraLookPitchFrom = cut ? lookPitch : view.lookPitch
  settings.cameraMoveRightFrom = cut ? moveRight : view.moveRight
  settings.cameraMoveUpFrom = cut ? moveUp : view.moveUp
  settings.cameraMoveInFrom = cut ? moveIn : view.moveIn
  // orbitTurn: the pose's columns (where it sends the scene's x, y, z), for the orbiting stars, which circle the main
  // hole. orbitDepth: the hole's distance, for them and the flows; below 0 the hole is behind the camera and they are
  // not drawn
  const orbitTurn = frame.orbitTurn
  orbitTurn[0] = pose[0]
  orbitTurn[1] = pose[3]
  orbitTurn[2] = pose[6]
  orbitTurn[3] = pose[1]
  orbitTurn[4] = pose[4]
  orbitTurn[5] = pose[7]
  orbitTurn[6] = pose[2]
  orbitTurn[7] = pose[5]
  orbitTurn[8] = pose[8]
  frame.orbitFocal = focal
  frame.orbitDepth = holeBehind ? -1 : focal / holeScale
  out.holeX = holeX
  out.holeY = holeY
  out.holeScale = holeScale
  out.companionScale = companionScale
  out.holeAway = holeAway
  out.companionAway = companionAway
}

// A frame's zoom (a record of scene.ts), read by the title, the lens and later stages
export interface Zoomed {
  cameraZoom: number
  zoomX: number
  zoomY: number
  // What it holds still while the camera looks nowhere
  centreX: number
  centreY: number
  // What Pan X and Pan Y count in, CSS pixels before the zoom
  radius: number
}

/**
 * Lays a frame's zoom and look into `record` (a stage of advance, scene.ts). `kick`: the blast's punch of the zoom;
 * `companion`: the second hole's size, 0 for none. In CSS pixels: `companionX/Y` as seen, `centreX/Y` what it holds
 * still, the pair's centre, `holeX/Y` the main hole as seen, `shadowRadius`.
 */
export function layZoom (
  record: Zoomed, state: ZoomSettings, kick: number, companion: number, companionX: number, companionY: number,
  shadowRadius: number, centreX: number, centreY: number, holeX: number, holeY: number, viewportWidth: number, viewportHeight: number
) {
  const cameraZoom = (1 + kick) * state.cameraZoom
  let zoomX = centreX
  let zoomY = centreY
  const zoomed = 1 - 1 / cameraZoom
  // Looking beside the hole (radii right and up; in a pair, a share of the way to either hole) moves the zoom's fixed
  // point, so the point looked at stands where the hole would. It stays inside the frame, so the camera never looks
  // past the drawn picture: the deeper the zoom, the farther it can look, at zoom 1 nowhere.
  if (zoomed > 1e-6) {
    // In a pair the zoom holds their common centre still: towards the second hole above 0, the main one below
    const inPair = companion > 0 ? state.cameraPair : 0
    const lookX = (inPair > 0 ? companionX - centreX : centreX - holeX) * inPair + state.cameraX * shadowRadius
    const lookY = (inPair > 0 ? companionY - centreY : centreY - holeY) * inPair - state.cameraY * shadowRadius
    if (lookX !== 0 || lookY !== 0) {
      zoomX = Math.min(Math.max(zoomX + lookX / zoomed, 0), viewportWidth)
      zoomY = Math.min(Math.max(zoomY + lookY / zoomed, 0), viewportHeight)
    }
  }
  record.cameraZoom = cameraZoom
  record.zoomX = zoomX
  record.zoomY = zoomY
  record.centreX = centreX
  record.centreY = centreY
  record.radius = shadowRadius
}

// Part of SimulationSettings (simulation_presets.ts)
export interface ZoomSettings {
  cameraZoom: number
  cameraPair: number
  cameraX: number
  cameraY: number
}

// The longitude of the camera's meridian on a horizon whose axis is seen along the unit (right, up, toward), counted
// from a meridian fixed in the scene: toward the scene's right, or its up while the axis lies along the right.
// `axisTurn`: the axis's turn on screen, from up toward the left.
export function meridianLongitude (pose: ArrayLike<number>, axisRight: number, axisUp: number, axisToward: number, axisTurn: number): number {
  let refRight = pose[0]
  let refUp = -pose[3]
  let refToward = -pose[6]
  let along = refRight * axisRight + refUp * axisUp + refToward * axisToward
  if (Math.abs(along) > 0.999) {
    refRight = -pose[1]
    refUp = pose[4]
    refToward = pose[7]
    along = refRight * axisRight + refUp * axisUp + refToward * axisToward
  }
  // The camera's meridian: the line to the camera, (0, 0, 1), less its part along the axis. Looking straight down the
  // axis it is taken opposite the way the axis points on screen, as the ray tracer does.
  let meridianRight = -axisToward * axisRight
  let meridianUp = -axisToward * axisUp
  let meridianToward = 1 - axisToward * axisToward
  if (meridianToward < 1e-9) {
    meridianRight = Math.sin(axisTurn)
    meridianUp = -Math.cos(axisTurn)
    meridianToward = 0
  }
  const firstRight = refRight - along * axisRight
  const firstUp = refUp - along * axisUp
  const firstToward = refToward - along * axisToward
  return Math.atan2(
    meridianRight * (axisUp * firstToward - axisToward * firstUp) + meridianUp * (axisToward * firstRight - axisRight * firstToward) + meridianToward * (axisRight * firstUp - axisUp * firstRight),
    meridianRight * firstRight + meridianUp * firstUp + meridianToward * firstToward
  )
}

// The most a frame may zoom without a cut, past which the trails start afresh
export const cutZoomOf = (cameraCutZoom: number) => 1 + cameraCutZoom

// The depth the camera circles: Black Hole Depth, no nearer than Nearest Pivot (shares of Field Depth): room round a
// hole at depth 0
export const pivotOf = (state: SimulationSettings) => Math.max(state.farZ * state.blackHoleDepth / 100, state.farZ * state.threeDNearest)

// The focal length, CSS pixels, of a frame `width` by `height`: half its long side, or, of a camera that flies round the real Earth,
// what the Earth's Lens takes in from its foot to its head (earth.ts)
export const focalOf = (state: Pick<SimulationSettings, 'starSystem' | 'blackHoleSize' | 'companionSize' | 'earthFlight' | 'earthLens'>, width: number, height: number) =>
  state.earthFlight > 0 && flownEarth(state) >= 0 ? height / 2 / Math.tan(state.earthLens * DEGREE / 2) : Math.max(width, height) / 2

// A hole as a frame drew it, CSS pixels: the composite's zoom and shake over the camera's sight of it (layHolesSeen,
// layZoom), where the other hole's rays show it (layPairBends of pair_sight.ts). `radius` is the shadow's, 0 while none
// is seen.
export interface HoleOnScreen {
  x: number
  y: number
  radius: number
}

// What holeOnScreen reads of the composite a frame laid
export interface HoleDrawn {
  holeShownX: number
  holeShownY: number
  horizon: number
  fallU: number
  cameraZoom: number
  zoomX: number
  zoomY: number
  shakeX: number
  shakeY: number
}

export function holeOnScreen (out: HoleOnScreen, drawn: HoleDrawn) {
  const zoom = drawn.cameraZoom
  out.x = drawn.zoomX + (drawn.holeShownX - drawn.shakeX - drawn.zoomX) * zoom
  out.y = drawn.zoomY + (drawn.holeShownY - drawn.shakeY - drawn.zoomY) * zoom
  // The falling camera (falling_camera.ts) sees no hole at a place of the scene to mark or to take hold of
  out.radius = drawn.fallU > 0 ? 0 : drawn.horizon * zoom
}

// What secondOnScreen reads of the composite a frame laid
export interface SecondDrawn {
  companionShownX: number
  companionShownY: number
  companionRadius: number
  cameraZoom: number
  zoomX: number
  zoomY: number
  shakeX: number
  shakeY: number
}

// holeOnScreen for the second hole: radius 0 while none is seen
export function secondOnScreen (out: HoleOnScreen, drawn: SecondDrawn) {
  const zoom = drawn.cameraZoom
  out.x = drawn.zoomX + (drawn.companionShownX - drawn.shakeX - drawn.zoomX) * zoom
  out.y = drawn.zoomY + (drawn.companionShownY - drawn.shakeY - drawn.zoomY) * zoom
  out.radius = drawn.companionRadius * zoom
}

// The spin's axis as the camera sees it, a unit vector: across and down the screen, and toward the camera
export interface AxisSeen {
  x: number
  y: number
  toward: number
}

/**
 * Into `out`, the axis of Spin Tilt and Spin Axis (`tilt`, `axis`, degrees) as a turn of the scene's axes (`turn`, row by
 * row: spinsAtHoles's holeTurn, along the line to the hole) sees it. The knobs lay it for the camera at rest (stepTwoHoles of companion.ts): Spin Axis 0
 * points up the screen, above 0 round to the left, Spin Tilt leans it from the line to the camera; the turn carries it
 * like everything in the scene (seeSpins).
 */
export function axisSeen (out: AxisSeen, tilt: number, axis: number, turn: ArrayLike<number>) {
  const across = Math.sin(tilt * DEGREE)
  const x = -across * Math.sin(axis * DEGREE)
  const y = -across * Math.cos(axis * DEGREE)
  const z = -Math.cos(tilt * DEGREE)
  out.x = turn[0] * x + turn[1] * y + turn[2] * z
  out.y = turn[3] * x + turn[4] * y + turn[5] * z
  out.toward = -(turn[6] * x + turn[7] * y + turn[8] * z)
}

/**
 * axisSeen backwards, into `out`: the Spin Tilt and Spin Axis, degrees, of the axis the turn sees `x` across and `y`
 * down, in its own length (past 1 it is held side-on to the camera), toward the camera (`near`) or away. An axis along
 * the line to the camera at rest has no Spin Axis: `axisNow` is kept.
 */
export function axisLaid (
  out: { spinTilt: number, spinAxis: number }, x: number, y: number, near: boolean, turn: ArrayLike<number>, axisNow: number
) {
  const across = Math.sqrt(x * x + y * y)
  const held = across > 1 ? 1 / across : 1
  const seenX = x * held
  const seenY = y * held
  const seenZ = (near ? -1 : 1) * Math.sqrt(Math.max(1 - seenX * seenX - seenY * seenY, 0))
  const sceneX = turn[0] * seenX + turn[3] * seenY + turn[6] * seenZ
  const sceneY = turn[1] * seenX + turn[4] * seenY + turn[7] * seenZ
  const sceneZ = turn[2] * seenX + turn[5] * seenY + turn[8] * seenZ
  const flat = Math.sqrt(sceneX * sceneX + sceneY * sceneY)
  out.spinTilt = Math.atan2(flat, -sceneZ) / DEGREE
  out.spinAxis = flat > 1e-6 ? Math.atan2(-sceneX, -sceneY) / DEGREE : axisNow
}

// What holeHeadingFor reads of the camera's sight of the hole the frame laid (HolesPlaced)
export type HoleSight = Pick<HolesPlaced, 'focal' | 'vanishX' | 'vanishY' | 'holeWorldX' | 'holeWorldY' | 'holeWorldZ' | 'holeDepth'>

// A carried hole moves in the plane it stands in, the scene's at its depth, which the camera at rest faces, so it stays
// under the pointer however the camera has turned. Seen edge on, that plane gives a step no way across the screen: this
// damping, a share of JᵀJ's trace, takes the step away there, and almost none elsewhere.
const EDGE_ON_DAMPING = 1e-6
// Newton steps for the place. Through the perspective one step lands within a share of its length, each next within the
// square of that; a drag asks at every pointer move, a few pixels from the hole, so the first ones land it.
const HEADING_STEPS = 6
// Nearer the pointer than this, CSS pixels, the place is found
const HEADING_CLOSE = 1e-4

/**
 * Into `out`, where the hole's spring (ScenePointer, its CSS pixels) must head for the hole to be drawn at (`x`, `y`)
 * on screen. `hole`: the spring when the frame was laid; `drawn`: where that frame drew the hole (holeOnScreen);
 * `sight`, `pose`: its camera; `fieldAtHole`: its Field at Hole; `seen`: scratch.
 * A CSS pixel of the spring moves the vanishing point by Field at Hole of a pixel (layHolePulls of
 * particle_simulation.ts) and the hole in its plane by the rest, holeDepth / focal of the scene a pixel; the step that
 * reaches the pointer through lookAt is solved for. The zoom's fixed point follows the hole (layZoom), so that step
 * holds at any zoom. Seen edge on, it goes as far as the plane still shows.
 */
export function holeHeadingFor (
  out: { x: number, y: number }, x: number, y: number, hole: { x: number, y: number }, drawn: { x: number, y: number },
  sight: HoleSight, pose: ArrayLike<number>, fieldAtHole: number, seen: PointSeen
) {
  const { focal, vanishX, vanishY, holeWorldX, holeWorldY, holeWorldZ, holeDepth } = sight
  const unit = holeDepth / focal * (1 - fieldAtHole)
  lookAt(pose, vanishX, vanishY, holeWorldX, holeWorldY, holeWorldZ, holeDepth, focal, seen)
  // The zoom's and the shake's part
  const shiftX = drawn.x - seen.x
  const shiftY = drawn.y - seen.y
  let stepX = 0
  let stepY = 0
  // The best step so far and its miss, CSS pixels: past the plane's horizon no place reaches the pointer, and the hole
  // stays as near as it came
  let bestX = 0
  let bestY = 0
  let bestOff = Infinity
  for (let round = 0; round <= HEADING_STEPS; round++) {
    const atX = holeWorldX + stepX * unit
    const atY = holeWorldY + stepY * unit
    const fromX = vanishX + stepX * fieldAtHole
    const fromY = vanishY + stepY * fieldAtHole
    lookAt(pose, fromX, fromY, atX, atY, holeWorldZ, holeDepth, focal, seen)
    if (seen.depth <= NEAR_DEPTH) break
    const baseX = seen.x
    const baseY = seen.y
    const ex = x - shiftX - baseX
    const ey = y - shiftY - baseY
    const off = Math.hypot(ex, ey)
    if (off < bestOff) {
      bestOff = off
      bestX = stepX
      bestY = stepY
    }
    if (round === HEADING_STEPS || off < HEADING_CLOSE) break
    lookAt(pose, fromX + fieldAtHole, fromY, atX + unit, atY, holeWorldZ, holeDepth, focal, seen)
    const ax = seen.x - baseX
    const ay = seen.y - baseY
    lookAt(pose, fromX, fromY + fieldAtHole, atX, atY + unit, holeWorldZ, holeDepth, focal, seen)
    const bx = seen.x - baseX
    const by = seen.y - baseY
    // The step s that moves the drawn hole by e: (JᵀJ + λ I) s = Jᵀ e, J's columns (ax, ay) and (bx, by)
    const damping = EDGE_ON_DAMPING * (ax * ax + ay * ay + bx * bx + by * by)
    const m11 = ax * ax + ay * ay + damping
    const m12 = ax * bx + ay * by
    const m22 = bx * bx + by * by + damping
    const r1 = ax * ex + ay * ey
    const r2 = bx * ex + by * ey
    const det = m11 * m22 - m12 * m12
    if (!(det > 0)) break
    stepX += (m22 * r1 - m12 * r2) / det
    stepY += (m11 * r2 - m12 * r1) / det
  }
  out.x = hole.x + bestX
  out.y = hole.y + bestY
}

// Of the frame's Pair (companion.ts), for secondPlaceFor: companion in main hole radii, gap and phase as they stand,
// asked and askedPhase the last asked Distance and Orbit Phase, radians
export interface PairStood {
  companion: number
  gap: number
  asked: number
  phase: number
  askedPhase: number
}

export type ZoomDrawn = Pick<HoleDrawn, 'cameraZoom' | 'zoomX' | 'zoomY' | 'shakeX' | 'shakeY'>

// Below this sine of its angle to the pair's plane a ray has no place on it: edge on
const PLANE_EDGE_ON = 1e-3

/**
 * Into `out`, the Distance (main hole radii) and Orbit Phase (degrees) that put the second hole at (`x`, `y`), CSS
 * pixels, and the gap Distance then leaves: a carried hole stays under the pointer in the pair's plane, about the
 * centre the two keep. `drawn`, `sight`, `pose`: of the frame that drew it; `plane`: that frame's pair plane (two
 * directions, then the normal, row by row); `stands`: the main hole from the pair's centre; `pairUnit`: CSS pixels of a
 * main radius at the pivot (layHolesSeen); `pair`: as the frame stepped it.
 * The pointer's ray eye + t d, d = Aᵀ (r, 1), eye = -Aᵀ b from the pivot, meets the plane through the centre; the
 * second hole stands 1 / (1 + its size) of the gap from that centre, at the angle the pair's phase counts. The knobs
 * move the pair by what they are moved (stepPair), so each answer is what the frame was asked for plus the way left.
 * False: no second hole, plane edge on, or behind the camera.
 */
export function secondPlaceFor (
  out: { distance: number, phase: number, gap: number }, x: number, y: number, drawn: ZoomDrawn, sight: HoleSight, pose: ArrayLike<number>,
  plane: ArrayLike<number>, stands: Pick<PairStands, 'mainSceneX' | 'mainSceneY' | 'mainSceneZ'>, pairUnit: number, pair: PairStood
) {
  const { focal, vanishX, vanishY, holeWorldX, holeWorldY, holeWorldZ, holeDepth } = sight
  const unit = pairUnit * holeDepth / focal
  if (!(pair.companion > 0) || !(unit > 0)) return false
  // The point before zoom and shake, and its ray in the camera's frame, 1 deep
  const zoom = drawn.cameraZoom
  const rayX = (drawn.zoomX + (x - drawn.zoomX) / zoom + drawn.shakeX - vanishX) / focal
  const rayY = (drawn.zoomY + (y - drawn.zoomY) / zoom + drawn.shakeY - vanishY) / focal
  const wayX = pose[0] * rayX + pose[3] * rayY + pose[6]
  const wayY = pose[1] * rayX + pose[4] * rayY + pose[7]
  const wayZ = pose[2] * rayX + pose[5] * rayY + pose[8]
  const eyeX = -(pose[0] * pose[9] + pose[3] * pose[10] + pose[6] * pose[11])
  const eyeY = -(pose[1] * pose[9] + pose[4] * pose[10] + pose[7] * pose[11])
  const eyeZ = -(pose[2] * pose[9] + pose[5] * pose[10] + pose[8] * pose[11])
  // The pair's centre, from the pivot
  const centreX = holeWorldX - stands.mainSceneX * unit
  const centreY = holeWorldY - stands.mainSceneY * unit
  const centreZ = holeWorldZ - holeDepth - stands.mainSceneZ * unit
  const facing = wayX * plane[6] + wayY * plane[7] + wayZ * plane[8]
  if (Math.abs(facing) < PLANE_EDGE_ON * Math.sqrt(wayX * wayX + wayY * wayY + wayZ * wayZ)) return false
  const ahead = ((centreX - eyeX) * plane[6] + (centreY - eyeY) * plane[7] + (centreZ - eyeZ) * plane[8]) / facing
  if (!(ahead > NEAR_DEPTH)) return false
  const fromX = eyeX + ahead * wayX - centreX
  const fromY = eyeY + ahead * wayY - centreY
  const fromZ = eyeZ + ahead * wayZ - centreZ
  const along = (fromX * plane[0] + fromY * plane[1] + fromZ * plane[2]) / unit
  const across = (fromX * plane[3] + fromY * plane[4] + fromZ * plane[5]) / unit
  const gap = Math.sqrt(along * along + across * across) * (1 + pair.companion)
  let turned = Math.atan2(across, along) - pair.phase
  turned -= FULL_TURN * Math.round(turned / FULL_TURN)
  out.gap = gap
  out.distance = pair.asked + gap - pair.gap
  out.phase = (pair.askedPhase + turned) / DEGREE
  return true
}
