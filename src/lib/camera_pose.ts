// The camera: where it stands and looks. The step of the field (field_step.ts), the lattice and the scene see
// the scene through these numbers. The camera at rest, the reference the scene's own axes are written from, is
// the one straight on: a turn and an elevation of 0, looking down the line of flight.
import type { SimulationSettings } from './simulation_presets'
import { DEGREE } from './units'

// The turn from scene space to the camera's, a row-major 3 × 3: q = M (p - C) + C, where C is the point
// the camera circles. Yaw turns the camera around the screen's vertical (positive: the near side moves
// right), pitch raises it (positive: seen from above). Its transpose turns the camera's space back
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

// Slots of a pose (cameraPose): the turn A row by row, then the offset b
export const POSE_SLOTS = 12

/**
 * The camera's move across its own axes that keeps a point of the scene where the camera sees it while its
 * circle turns from (`yawFrom`, `pitchFrom`) to (`yawTo`, `pitchTo`), radians: `dx`, `dy`, `dz` the point's
 * place from the point the camera circles, the scene's y down, and the move in the same unit, as Move Right,
 * Move Up and Move In count it (in black hole radii both). The camera sees the point at R H (M d + v), v = (-right,
 * up, pivot - in) (cameraPose), so it stands still on the screen, and as far off, where M d + v does: v' = v +
 * (M - M') d. With d the hole's place the camera circles the hole wherever the hole stands, its head and roll
 * as they were. Into `out` the move to add; `turn` is scratch of 9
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

// Where the camera stands and looks, beyond its circle round the pivot c = (0, 0, pivot): a point p of the
// scene is at q = A (p - c) + b in the camera's space (across, down, ahead of it). The circle's turn M
// (cameraTurn) puts it as before; then the camera moves in its own axes (right, up, in toward what it
// looks at, in scene units), turns its head (to the right, then up) and rolls about its line of sight
// (positive turns the picture anticlockwise): A = R H M, b = R H ((0, 0, pivot) - move). With the move,
// the head and the roll at 0 it is the circle alone, number for number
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
  // Looking to the right moves what is ahead to the left: x and z turn about the vertical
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
  // Looking up moves what is ahead down: y and z turn about the camera's own right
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
  // The roll turns the picture about the line of sight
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
 * A hole's spin as Kerr's rays of its images take it (F40's way the light leaves, F45's light time), the step's
 * holeKerr (step_retarded.ts) on the main thread, for the line programs (sideMainSpin and sideSecondSpin of
 * line_shaders.ts): its spin's vector as the settings hold it (`right`, `up`, `toward`: the scene's y up and z toward
 * the camera) turned by the pose's turn (cameraPose) into the camera's frame as a unit axis, and its chi, into `out`
 * from `at`; none at Gravity 0 (`gravity`) or for a hole that does not spin. A mirror row holds the two
 * (`holeKerr` of scripts/mirrors/rows.mjs).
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
 * Turns the direction `x`, `y`, `z` by the shortest turn that takes the unit direction `from` onto the
 * unit direction `to`, into `out` at `offset`. Two opposite directions are turned half round a
 * direction across them.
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
    // Half round: about the direction across `from` that lies nearest the screen's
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

// A whole turn, in radians
export const FULL_TURN = Math.PI * 2

// Camera Float's sway: a sine and its overtone, Float Tremor's share of it, at most 1 in size, slow enough to
// read as a hand. Its shape is the knobs' (G9): Hand Float's degrees, the roll's, Float Aside's and Float Up's
// shares of them for the look, and Float Tremor. The rest decorrelate and shape nothing: the overtone's pace,
// 2.3 times the sine's, off any whole multiple so the two never fall into step; each axis's pace, 0.6, 0.45 and
// 0.7 times Float Pace's (their mean a slow hand's, Float Pace's unit), and phase, 1, 2 and 0.5 (the overtone's
// twice it), so no two axes move together and the sway does not repeat within a film
const SWAY_OVERTONE = 2.3
const sway = (seconds: number, rate: number, phase: number, tremor: number) => (Math.sin(rate * seconds + phase) + tremor * Math.sin(SWAY_OVERTONE * rate * seconds + 2 * phase)) / (1 + tremor)

// What the cursor adds to the camera under Camera Follows Cursor: its turn round the hole and above it, radians, and
// the move across its own axes, scene units, that keeps the hole where the camera sees it (orbitShift)
export interface CursorTurn {
  yaw: number
  pitch: number
  right: number
  up: number
  in: number
}

// What a frame lays of the camera (Camera of scene.ts holds it): its turn, elevation, roll and head in radians,
// its move right, up and in in scene units, and the point it circles; and what of the turn and the move is the cursor's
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
  cursor: CursorTurn
}

// The camera's numbers the scene carries from one frame to the next (its `view`): the radians Auto Orbit has
// turned it, the circle's angle last frame in degrees (-1e9 before the first), how fast it swings, smoothed, and
// where the camera has come to after the cursor, as the cursor's place is counted
export interface CameraHeld {
  spin: number
  circle: number
  swing: number
  cursorX: number
  cursorY: number
}

// Nearer the cursor than this, in halves of the frame, the camera has come to it: a five hundredth of a degree at
// Follow Aside's end. So a camera let go of comes back to its settings whole, and its turn costs nothing again
const CURSOR_THERE = 1e-5
const towardCursor = (from: number, goal: number, share: number) => Math.abs(goal - from) < CURSOR_THERE ? goal : from + (goal - from) * share

/**
 * Camera Follows Cursor: the camera goes round the hole after the cursor, whose place `cursor` counts from the
 * frame's middle (SceneInput), to the side the cursor is on by Follow Aside and up by Follow Rise at the frame's
 * edge. It covers all but 1 / e of what is left in Follow Lag seconds, at any frame rate, and at once under reduced motion,
 * where the hand alone moves it. Switched off, or on its way down into the hole (isDescending of descent_camera.ts),
 * it goes back to its settings the same way
 */
function layCursorTurn (
  out: CursorTurn, view: CameraHeld, state: SimulationSettings, dt: number, reducedMotion: boolean,
  cursor: { x: number, y: number }
) {
  const follows = state.cameraFollowing && !(state.cameraFall > 0 && state.blackHoleSize > 0)
  if (!follows && view.cursorX === 0 && view.cursorY === 0) {
    out.yaw = 0
    out.pitch = 0
    return
  }
  const lag = state.cameraFollowLag
  const share = reducedMotion || lag <= 0 ? 1 : -Math.expm1(-dt / lag)
  view.cursorX = towardCursor(view.cursorX, follows ? cursor.x : 0, share)
  view.cursorY = towardCursor(view.cursorY, follows ? cursor.y : 0, share)
  // The camera stands to the right of the hole at a turn below 0 (cameraTurn: a positive one carries the near side right)
  out.yaw = -state.cameraFollowAside * DEGREE * view.cursorX
  out.pitch = state.cameraFollowRise * DEGREE * view.cursorY
}

/**
 * Lays a frame's camera into `laid` and its pose into `pose`, `dt` seconds after the last: `time` the scene's
 * clock, `pivot` the depth it circles, and its moves' unit from `shadowRadius` (the hole at its full size, 0
 * with none), the frame's `shortSide` and its middle `centerX`, `centerY`, CSS pixels; `cursor` where the cursor
 * stands (layCursorTurn) and `hole` where the hole does, CSS pixels.
 */
export function layCamera (
  laid: CameraLaid, view: CameraHeld, pose: Float64Array, state: SimulationSettings, dt: number,
  reducedMotion: boolean, time: number, pivot: number, shadowRadius: number, shortSide: number, centerX: number,
  centerY: number, cursor: { x: number, y: number }, hole: { x: number, y: number }
) {
  // The field is stepped in space and seen by a camera that circles the point at the black hole's depth on
  // the line of flight. The camera's turn and elevation, in radians, then where it stands and looks beyond its
  // circle: its roll and the turn of its head, in radians, and its move right, up and in, in scene units.
  // Things have their places in the scene; the pose is how they are seen
  view.spin = (view.spin + state.cameraSpin * DEGREE * dt) % FULL_TURN
  const byCursor = laid.cursor
  layCursorTurn(byCursor, view, state, dt, reducedMotion, cursor)
  const yaw = state.cameraYaw * DEGREE + view.spin + byCursor.yaw
  const pitch = state.cameraPitch * DEGREE + byCursor.pitch
  // Camera Bank: the camera leans into a swing round the hole, by degrees for each degree a second it
  // swings, the swing smoothed over Bank Lag seconds and counted up to Bank Limit degrees a second, so a
  // whip leans no further than a fast turn; a turn of more than Cut at Turn in one frame is a cut and
  // leans nothing. The smoothing is a lag's own, 1 - e^(-dt / lag) of the way a step, so a swing held
  // steady leans the same after a second at any frame rate; the first step, with no circle before it,
  // swings at Auto Orbit's own pace, and a turn is read the short way round, so Auto Orbit's spin coming
  // round past a whole turn is no cut
  const circle = state.cameraYaw + (view.spin + byCursor.yaw) / DEGREE
  if (dt > 0) {
    const turn = view.circle > -1e8 ? ((circle - view.circle) % 360 + 540) % 360 - 180 : state.cameraSpin * dt
    const swing = Math.abs(turn * DEGREE) > state.cameraCutTurn ? 0 : Math.max(-state.cameraBankMax, Math.min(turn / dt, state.cameraBankMax))
    view.swing += (swing - view.swing) * -Math.expm1(-dt / Math.max(state.cameraBankLag, 1e-3))
  }
  view.circle = circle
  // Camera Float: a hand on the camera, a slow sway of its roll and head of about this many degrees that
  // does not repeat within a film, on the scene's own clock, Float Pace times as fast as a slow hand's;
  // still under reduced motion
  const hand = reducedMotion ? 0 : state.cameraFloat
  const pace = state.cameraFloatRate
  const tremor = state.cameraFloatTremor
  const roll = (state.cameraRoll + state.cameraBank * view.swing + hand * sway(time, 0.6 * pace, 1, tremor)) * DEGREE
  const lookYaw = (state.cameraLookYaw + state.cameraFloatAside * hand * sway(time, 0.45 * pace, 2, tremor)) * DEGREE
  const lookPitch = (state.cameraLookPitch + state.cameraFloatUp * hand * sway(time, 0.7 * pace, 0.5, tremor)) * DEGREE
  // The moves are in radii of the hole at its full size, or of the lattice's stand-in without one
  const moveUnit = (shadowRadius > 0 ? shadowRadius : state.gridLatticeUnit * shortSide) * pivot / Math.max(centerX, centerY)
  // The cursor's turn circles the hole wherever the hole stands, as the hand's does (orbitShift): its place from the
  // point the camera circles, in scene units, is its place from the vanishing point (layHolePulls)
  if (byCursor.yaw !== 0 || byCursor.pitch !== 0) {
    const away = shadowRadius > 0 ? (1 - state.fieldAtHole) * pivot / Math.max(centerX, centerY) : 0
    orbitShift(yaw - byCursor.yaw, pitch - byCursor.pitch, yaw, pitch, (hole.x - centerX) * away, (hole.y - centerY) * away, 0, byCursor, pose)
  } else {
    byCursor.right = 0
    byCursor.up = 0
    byCursor.in = 0
  }
  const moveRight = state.cameraMoveRight * moveUnit + byCursor.right
  const moveUp = state.cameraMoveUp * moveUnit + byCursor.up
  const moveIn = state.cameraMoveIn * moveUnit + byCursor.in
  cameraPose(yaw, pitch, roll, lookYaw, lookPitch, moveRight, moveUp, moveIn, pivot, pose)
  laid.yaw = yaw
  laid.pitch = pitch
  laid.roll = roll
  laid.lookYaw = lookYaw
  laid.lookPitch = lookPitch
  laid.moveRight = moveRight
  laid.moveUp = moveUp
  laid.moveIn = moveIn
  laid.pivot = pivot
}

/**
 * The pose of a camera `laid` with the cursor's part taken off, into `out`. The cursor's turn leaves the hole where the
 * camera sees it wherever the hole stands, so a place the hole is to be headed for is found through this pose
 */
export function poseBeforeCursor (laid: CameraLaid, out: Float64Array) {
  const { cursor } = laid
  cameraPose(
    laid.yaw - cursor.yaw, laid.pitch - cursor.pitch, laid.roll, laid.lookYaw, laid.lookPitch,
    laid.moveRight - cursor.right, laid.moveUp - cursor.up, laid.moveIn - cursor.in, laid.pivot, out
  )
}

// Nothing of a black hole is drawn nearer the camera than this, in scene units
export const NEAR_DEPTH = 1

// Where the camera sees a point: across, down and how far ahead, written by lookAt
export interface PointSeen {
  x: number
  y: number
  depth: number
}

// Where the camera sees a point of the scene (its pose, around the pivot at this depth), into `seen`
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

// What the camera's sight of the holes reads and writes of the step's settings (StepSettings of
// particle_simulation.ts): the focal length and the vanishing point, where each hole stands in the scene and on
// the screen, and the camera's pose this frame and the one the strokes start from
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

// The camera this frame: its turns and moves, and the depth it circles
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

// Where each black hole, and the centre they turn about, stand: on the screen, how much larger than at the
// pivot's distance each looks (0 hides one behind the camera), and how far in front of the camera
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
}

// The holes as the camera sees them this frame, into `out`, and the camera's pose into the step's settings and
// the frame; `seen` is scratch, `state` gives the cut (Cut at Turn, Cut at Move)
export function layHolesSeen (
  out: HolesSeen, settings: HolesPlaced, frame: FrameTurned, pose: ArrayLike<number>, hole: { x: number, y: number },
  view: CameraFrom, seen: PointSeen, state: Pick<SimulationSettings, 'cameraCutTurn' | 'cameraCutShift'>,
  twoHoles: PairStands, flown: PairKicked, camera: CameraStands
) {
  const { mainSceneX, mainSceneY, mainSceneZ, companionSceneX, companionSceneY, companionSceneZ } = twoHoles
  const { pairUnit, kickedX, kickedY, kickedZ } = flown
  const { yaw, pitch, roll, lookYaw, lookPitch, moveRight, moveUp, moveIn, pivot } = camera
  const composite = frame.composite
  // What the composite pass sees through the camera's turn (the sky, the waves, the ringing oval) and
  // where a swallowed star's light lands: the pose's own turn
  const seenTurn = composite.turn
  for (let slot = 0; slot < 9; slot++) seenTurn[slot] = pose[slot]
  // The particles' tint is measured from the line of flight: the scene's depth seen through that turn
  frame.flightX = seenTurn[2]
  frame.flightY = seenTurn[5]
  frame.flightZ = seenTurn[8]
  frame.flightFocal = settings.focal
  // Where each black hole, and the centre they turn about, stand: on the screen, how much larger than at
  // the pivot's distance each looks (0 hides one behind the camera), and how far in front of the camera,
  // in units of the scene
  // The camera never circles a point nearer than a share of Field Depth (pivot, above), so a black hole
  // at depth 0 still has room around it
  const focal = settings.focal
  const worldPerPixel = pivot / focal
  // The pair's centre is a place of the scene: where the camera at rest shows the black hole, as far
  // away as the pivot. A camera that turns sees it move across the screen as it sees everything else.
  // The two turn around it in the plane of their orbit, which the camera sees at an angle
  const pairX = (hole.x - settings.vanishX + kickedX) * worldPerPixel
  const pairY = (hole.y - settings.vanishY + kickedY) * worldPerPixel
  const pairZ = pivot + kickedZ * worldPerPixel
  const unit = pairUnit * worldPerPixel
  settings.holeWorldX = pairX + mainSceneX * unit
  settings.holeWorldY = pairY + mainSceneY * unit
  settings.holeWorldZ = pairZ + mainSceneZ * unit
  settings.companionWorldX = pairX + companionSceneX * unit
  settings.companionWorldY = pairY + companionSceneY * unit
  settings.companionWorldZ = pairZ + companionSceneZ * unit
  lookAt(pose, settings.vanishX, settings.vanishY, settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ, pivot, focal, seen)
  settings.companionX = seen.x
  settings.companionY = seen.y
  const companionAway = seen.depth
  const companionScale = companionAway > NEAR_DEPTH ? pivot / companionAway : 0
  lookAt(pose, settings.vanishX, settings.vanishY, settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, pivot, focal, seen)
  const holeX = seen.x
  const holeY = seen.y
  // A hole the camera has flown past is not drawn
  const holeAway = seen.depth
  const holeBehind = holeAway <= NEAR_DEPTH
  const holeScale = holeBehind ? 0 : pivot / holeAway
  lookAt(pose, settings.vanishX, settings.vanishY, pairX, pairY, pairZ, pivot, focal, seen)
  out.centreX = seen.x
  out.centreY = seen.y
  out.centreScale = seen.depth > NEAR_DEPTH ? pivot / seen.depth : 0
  settings.holeX = holeX
  settings.holeY = holeY
  settings.holeDepth = pivot
  settings.cameraYaw = yaw
  settings.cameraPitch = pitch
  settings.cameraRoll = roll
  settings.cameraLookYaw = lookYaw
  settings.cameraLookPitch = lookPitch
  settings.cameraMoveRight = moveRight
  settings.cameraMoveUp = moveUp
  settings.cameraMoveIn = moveIn
  // Strokes start where the particles were seen in the frame before, unless the camera jumped: turned
  // by more than Cut at Turn, or moved by more than Cut at Move would show at the pivot
  let turned = yaw - view.yaw
  turned -= FULL_TURN * Math.round(turned / FULL_TURN)
  let raised = pitch - view.pitch
  raised -= FULL_TURN * Math.round(raised / FULL_TURN)
  const cutTurn = state.cameraCutTurn
  const moved = Math.hypot(moveRight - view.moveRight, moveUp - view.moveUp, moveIn - view.moveIn) / worldPerPixel
  const cut = !view.stepped || Math.abs(turned) > cutTurn || Math.abs(raised) > cutTurn ||
    Math.abs(roll - view.roll) > cutTurn || Math.abs(lookYaw - view.lookYaw) > cutTurn ||
    Math.abs(lookPitch - view.lookPitch) > cutTurn || moved > state.cameraCutShift
  settings.cameraYawFrom = cut ? yaw : view.yaw
  settings.cameraPitchFrom = cut ? pitch : view.pitch
  settings.cameraRollFrom = cut ? roll : view.roll
  settings.cameraLookYawFrom = cut ? lookYaw : view.lookYaw
  settings.cameraLookPitchFrom = cut ? lookPitch : view.lookPitch
  settings.cameraMoveRightFrom = cut ? moveRight : view.moveRight
  settings.cameraMoveUpFrom = cut ? moveUp : view.moveUp
  settings.cameraMoveInFrom = cut ? moveIn : view.moveIn
  // The orbiting stars circle the main hole: the renderer turns what they draw with the camera's
  // columns (where it sends the scene's x, then y, then z) and sets them and the flows at the hole's
  // distance (below 0: the hole is behind the camera and they are not drawn)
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

// The camera's zoom as a frame lays it, which the title, the lens and the stages after read (a record of scene.ts)
export interface Zoomed {
  cameraZoom: number
  zoomX: number
  zoomY: number
}

/**
 * Lays a frame's zoom and where the camera looks, a stage of advance (scene.ts) calls it, into `record`: `kick` the
 * blast's punch of the zoom, `companion` the second hole's size (0 for none) and `companionX`, `companionY` where
 * it is seen, `centreX`, `centreY` the pair's centre and `holeX`, `holeY` the main hole as seen, `shadowRadius`
 * the shadow's, all in CSS pixels.
 */
export function layZoom (
  record: Zoomed, state: ZoomSettings, kick: number, companion: number, companionX: number, companionY: number,
  shadowRadius: number, centreX: number, centreY: number, holeX: number, holeY: number, viewportWidth: number, viewportHeight: number
) {
  // The blast punches the zoom in for an instant, round the black hole as the Zoom setting's own is
  const cameraZoom = (1 + kick) * state.cameraZoom
  let zoomX = centreX
  let zoomY = centreY
  const zoomed = 1 - 1 / cameraZoom
  // The camera looks beside the black hole: the point that far from it (in a pair, a share of the way to either
  // hole, and radii to the right and up) stands where the hole would. It is the zoom's fixed point that
  // moves, and it stays inside the frame, so the camera never looks past the picture the scene draws:
  // the farther in the zoom, the farther it can look, and at no zoom there is nowhere to look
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
}

// The settings the zoom reads (SimulationSettings of simulation_presets.ts holds them)
export interface ZoomSettings {
  cameraZoom: number
  cameraPair: number
  cameraX: number
  cameraY: number
}

// The longitude of the camera's meridian on a horizon whose axis the camera sees along (right, up, toward), a
// unit vector, counted from a meridian that stands in the scene: the one toward the scene's right, or its up
// while the axis lies along the right. axisTurn is the axis's turn on the screen, from up toward the left
export function meridianLongitude (pose: ArrayLike<number>, axisRight: number, axisUp: number, axisToward: number, axisTurn: number): number {
  // The scene's right, and its up, as the camera sees them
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
  // The camera's meridian runs toward it from the axis: the line to the camera, (0, 0, 1), less its part
  // along the axis. Looking straight down the axis the ray tracer takes it opposite the way the axis
  // points on the screen, and so does this
  let meridianRight = -axisToward * axisRight
  let meridianUp = -axisToward * axisUp
  let meridianToward = 1 - axisToward * axisToward
  if (meridianToward < 1e-9) {
    meridianRight = Math.sin(axisTurn)
    meridianUp = -Math.cos(axisTurn)
    meridianToward = 0
  }
  // Its longitude: along the reference's part across the axis, and along the axis times that
  const firstRight = refRight - along * axisRight
  const firstUp = refUp - along * axisUp
  const firstToward = refToward - along * axisToward
  return Math.atan2(
    meridianRight * (axisUp * firstToward - axisToward * firstUp) + meridianUp * (axisToward * firstRight - axisRight * firstToward) + meridianToward * (axisRight * firstUp - axisUp * firstRight),
    meridianRight * firstRight + meridianUp * firstUp + meridianToward * firstToward
  )
}

// The most a camera may zoom in a frame without having cut (the trails start afresh past it): Cut Zoom over 1
export const cutZoomOf = (cameraCutZoom: number) => 1 + cameraCutZoom

// The point the camera circles, the hole's depth: Black Hole Depth of the field, no nearer than Nearest
// Pivot
export const pivotOf = (state: SimulationSettings) => Math.max(state.farZ * state.blackHoleDepth / 100, state.farZ * state.threeDNearest)

// Where a frame drew the main hole on the screen and how long its shadow's radius is there, CSS pixels: the
// composite's zoom and shake laid over the camera's sight of it (layHolesSeen, layZoom). Radius 0 while no
// hole is seen
export interface HoleOnScreen {
  x: number
  y: number
  radius: number
}

// What holeOnScreen reads of the composite a frame laid
export interface HoleDrawn {
  holeX: number
  holeY: number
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
  out.x = drawn.zoomX + (drawn.holeX - drawn.shakeX - drawn.zoomX) * zoom
  out.y = drawn.zoomY + (drawn.holeY - drawn.shakeY - drawn.zoomY) * zoom
  // The falling camera (falling_camera.ts) sees no hole at a place of the scene to mark or to take hold of
  out.radius = drawn.fallU > 0 ? 0 : drawn.horizon * zoom
}

// What secondOnScreen reads of the composite a frame laid
export interface SecondDrawn {
  companionX: number
  companionY: number
  companionRadius: number
  cameraZoom: number
  zoomX: number
  zoomY: number
  shakeX: number
  shakeY: number
}

// Where a frame drew the second hole and how long its shadow's radius is there, as holeOnScreen gives the main
// one: radius 0 while none is seen
export function secondOnScreen (out: HoleOnScreen, drawn: SecondDrawn) {
  const zoom = drawn.cameraZoom
  out.x = drawn.zoomX + (drawn.companionX - drawn.shakeX - drawn.zoomX) * zoom
  out.y = drawn.zoomY + (drawn.companionY - drawn.shakeY - drawn.zoomY) * zoom
  out.radius = drawn.companionRadius * zoom
}

// The spin's axis as the camera sees it, a unit vector: across and down the screen, and toward the camera
export interface AxisSeen {
  x: number
  y: number
  toward: number
}

/**
 * The axis Spin Tilt and Spin Axis lay (`tilt`, `axis`, degrees), as the camera's turn sees it, into `out`: the
 * knobs lay it for the camera at rest (stepTwoHoles of companion.ts: at Spin Axis 0 it points up the screen,
 * above 0 round to the left, and Spin Tilt leans it from the line to the camera), and the camera's turn
 * (`turn`, the pose's first nine, row by row) carries it as it carries everything in the scene (seeSpins)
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
 * Spin Tilt and Spin Axis, degrees, of the axis the camera's turn sees `x` across and `y` down the screen of its
 * length (past its whole length it is held there, side-on to the camera), on the side toward the camera (`near`)
 * or away from it: axisSeen turned back through the turn's transpose, into `out`. An axis along the line to the
 * camera at rest has no way across the screen, and keeps the Spin Axis it had (`axisNow`)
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

// A hole is moved in the plane it stands in, the scene's plane at its depth, which the camera at rest faces:
// a hand that carries it keeps it under the pointer however the camera has turned. Seen edge on, the plane
// has no way across the screen to give: the share of a step's length that this damping takes away where the
// way is lost, and almost none elsewhere
const EDGE_ON_DAMPING = 1e-6
// The steps of Newton's method that solve for the place: a step of the hole is seen through a perspective,
// so one step lands within a share of its length, and each next one within the square of that. A drag asks
// at every move of the pointer, a few pixels from where the hole stands, so the first steps land it
const HEADING_STEPS = 6
// Nearer the pointer than this, CSS pixels, the place is found
const HEADING_CLOSE = 1e-4

/**
 * The place, in the CSS pixels of the hole's spring (ScenePointer), that the hole heads for to be drawn at
 * (`x`, `y`) on the screen, into `out`: `hole` is where its spring stood when the frame was laid, `drawn` where
 * that frame drew it (holeOnScreen), `sight` and `pose` the camera it was seen through, `fieldAtHole` the
 * frame's Field at Hole, `seen` scratch.
 * A CSS pixel of the spring moves the point the field is seen from, the vanishing point, by Field at Hole of a
 * pixel (layHolePulls of particle_simulation.ts) and the hole in its plane by the rest, `holeDepth / focal` of
 * the scene a pixel; the camera sees that as the step across the screen that lookAt gives, which the pose
 * turns and the depth shortens, and it is solved for the step that reaches the pointer. The zoom's fixed point follows the hole
 * (layZoom), so a step of the hole is that step on the screen at any zoom. Turned edge on, where a step has no
 * way across the screen, the step goes as far as the plane still shows it
 */
export function holeHeadingFor (
  out: { x: number, y: number }, x: number, y: number, hole: { x: number, y: number }, drawn: { x: number, y: number },
  sight: HoleSight, pose: ArrayLike<number>, fieldAtHole: number, seen: PointSeen
) {
  const { focal, vanishX, vanishY, holeWorldX, holeWorldY, holeWorldZ, holeDepth } = sight
  const unit = holeDepth / focal * (1 - fieldAtHole)
  lookAt(pose, vanishX, vanishY, holeWorldX, holeWorldY, holeWorldZ, holeDepth, focal, seen)
  // Where the frame drew the hole less where the camera alone sees it: the zoom's and the shake's part
  const shiftX = drawn.x - seen.x
  const shiftY = drawn.y - seen.y
  let stepX = 0
  let stepY = 0
  // The step that has come nearest the pointer, and how near, CSS pixels: a pointer past the plane's horizon,
  // which no place of the hole reaches, leaves the hole as near as it came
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

// What secondPlaceFor reads of the pair as the frame stepped it (Pair of companion.ts): the second hole's size in
// the main one's radii, the gap and the angle as they stand, and the Distance and the Orbit Phase, radians, they
// were last asked for
export interface PairStood {
  companion: number
  gap: number
  asked: number
  phase: number
  askedPhase: number
}

// What it reads of the composite a frame laid: its zoom and shake
export type ZoomDrawn = Pick<HoleDrawn, 'cameraZoom' | 'zoomX' | 'zoomY' | 'shakeX' | 'shakeY'>

// A ray that meets the pair's plane at less than this sine of an angle has no place on it to give: the plane
// is edge on to it
const PLANE_EDGE_ON = 1e-3

/**
 * The Distance, main hole radii, and the Orbit Phase, degrees, that put the second hole at (`x`, `y`) on the
 * screen, CSS pixels, into `out`, with the gap between the two that Distance then leaves: a hand that carries it
 * keeps it under the pointer in the plane the pair turns in, about the centre the two keep. `drawn`, `sight` and `pose` are the zoom, the sight and the camera of the
 * frame that drew it, `plane` the pair's plane as that frame carried it (its two directions, then the way it
 * faces, row by row), `stands` where the main hole stands from the pair's centre and `pairUnit` the CSS pixels
 * of a main radius at the pivot (layHolesSeen), `pair` the pair as the frame stepped it.
 * The pointer's ray from the camera, eye + t d with d = Aᵀ (r, 1) and eye = -Aᵀ b from the point the camera
 * circles, meets the plane through the centre at one point; its place along the plane's two directions is the
 * second hole's from the centre, the gap's 1 / (1 + its size), at the angle the pair's phase counts. The knobs
 * move the pair by what they are moved (stepPair), so each is what the frame was asked for and the way left to
 * go. False where the ray meets no such place: no second hole, the plane edge on to it, or behind the camera
 */
export function secondPlaceFor (
  out: { distance: number, phase: number, gap: number }, x: number, y: number, drawn: ZoomDrawn, sight: HoleSight, pose: ArrayLike<number>,
  plane: ArrayLike<number>, stands: Pick<PairStands, 'mainSceneX' | 'mainSceneY' | 'mainSceneZ'>, pairUnit: number, pair: PairStood
) {
  const { focal, vanishX, vanishY, holeWorldX, holeWorldY, holeWorldZ, holeDepth } = sight
  const unit = pairUnit * holeDepth / focal
  if (!(pair.companion > 0) || !(unit > 0)) return false
  // The point of the frame before its zoom and shake, and the ray through it in the camera's frame, 1 deep
  const zoom = drawn.cameraZoom
  const rayX = (drawn.zoomX + (x - drawn.zoomX) / zoom + drawn.shakeX - vanishX) / focal
  const rayY = (drawn.zoomY + (y - drawn.zoomY) / zoom + drawn.shakeY - vanishY) / focal
  const wayX = pose[0] * rayX + pose[3] * rayY + pose[6]
  const wayY = pose[1] * rayX + pose[4] * rayY + pose[7]
  const wayZ = pose[2] * rayX + pose[5] * rayY + pose[8]
  const eyeX = -(pose[0] * pose[9] + pose[3] * pose[10] + pose[6] * pose[11])
  const eyeY = -(pose[1] * pose[9] + pose[4] * pose[10] + pose[7] * pose[11])
  const eyeZ = -(pose[2] * pose[9] + pose[5] * pose[10] + pose[8] * pose[11])
  // The pair's centre from the point the camera circles: the main hole's place less its own from the centre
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
