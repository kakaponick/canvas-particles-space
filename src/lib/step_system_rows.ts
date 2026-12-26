// The numbers of the bodies of a star system as the field's step takes them (step_system.ts, whose header says the frame they
// are counted in): what each row of u_systemHead and u_systemBodies holds, and how the main thread fills them from the
// module's (SystemPulls of system_motion.ts), once a frame as the holes stand in the scene, and for a step of the newborn's
// past, where the bodies stand still.
import { packed } from './step_numbers'
import { SYSTEM_MOST } from './star_system'
import { FRAME_CENTRE, FRAME_FLOATS, FRAME_SPEED, type StarSystem } from './system_motion'
import { pullStrength, type OrbitTuning } from './orbiters'
import { SHADOW_RADII } from './units'

// The nearest a clock is let run toward a horizon in a body's own well (LEAST_PACE of system_motion.ts)
export const LEAST_PACE = 1e-9

// The system's own numbers: how many bodies there are; Gravity (the step's own is 0 with no hole); where the holes' centre
// stands as the frame ends, how far it went over it, its velocity as it ends and how fast that changes; the change of its
// velocity no pull gave this frame, whether matter in orbit feels that too; and how far it leapt as the list was laid,
// which matter in orbit is carried by. In the scene's units, by the 60 Hz frame
export const HEAD = packed('u_systemHead', 'system', [
  'count', 'gravity', 'centreX', 'centreY', 'centreZ', 'movedX', 'movedY', 'movedZ', 'goesX', 'goesY', 'goesZ', 'turnsX', 'turnsY', 'turnsZ',
  'jumpX', 'jumpY', 'jumpZ', 'jumpHeld', 'leaptX', 'leaptY', 'leaptZ'
])
// A body's rows, a vec4 each: its place from the centre as the frame begins and its Schwarzschild radius; how far it goes
// over the frame and its surface's radius; its velocity in the frame of who stands still there and its distance from the
// centre squared; each hole's unit way and the stretch of lengths there (frames of system_motion.ts), two; the unit way to
// the centre in its own frame and what it pulls one at rest there with; how fast the centre's velocity changes for it and
// that pull's part of the speed across; its part of the speed along, and the body's reach
export const ROWS = 8
export const PLACE = 0
export const MOVE = 1
export const SPEED = 2
export const NEAR = 3
export const CENTRE = 5
export const FALL = 6
export const MORE = 7

/** The numbers of a frame's star system as the step takes them, filled in place by fillStepSystem. */
export interface StepSystem {
  readonly head: Float32Array
  readonly bodies: Float32Array
}
export const createStepSystem = (): StepSystem => ({ head: new Float32Array(HEAD.floats), bodies: new Float32Array(4 * ROWS * SYSTEM_MOST) })

/** Where the head keeps a number, by its name, and how many numbers a body has, for what reads them beside the step (scripts/laws/system.mjs). */
export const SYSTEM_SLOTS = HEAD.slot
export const SYSTEM_BODY_FLOATS = 4 * ROWS

/**
 * Lays the system `system` into `out` for the step: `length` is the scene's units a Schwarzschild radius of the module's
 * is, `light` light's speed in them a 60 Hz frame, `pace` how fast the system's clock runs against the field's, `reach`
 * Gravity Reach in the shadow radii of a hole of a body's mass, and `centreX`, `centreY`, `centreZ` where the holes'
 * centre stands in the scene as the frame ends.
 */
export function fillStepSystem (
  out: StepSystem, system: StarSystem, length: number, light: number, pace: number, reach: number, tuning: OrbitTuning,
  centreX: number, centreY: number, centreZ: number
) {
  const { head, bodies } = out
  const { pulls, moved, goes, jump, leapt } = system
  const at = HEAD.slot
  const speed = light * pace
  const push = light * light / Math.max(length, 1e-300)
  const far = pulls.far
  const relativity = Math.max(tuning.gravityRelativity, 0)
  head.fill(0)
  head[at.count] = pulls.count
  head[at.gravity] = tuning.gravity
  head[at.centreX] = centreX
  head[at.centreY] = centreY
  head[at.centreZ] = centreZ
  for (let c = 0; c < 3; c++) {
    head[at.movedX + c] = moved[c] * length
    head[at.goesX + c] = goes[c] * speed
    head[at.jumpX + c] = jump[c] * speed
    head[at.leaptX + c] = leapt[c] * length
  }
  head[at.jumpHeld] = system.laidNow ? 0 : 1
  for (let n = 0; n < pulls.count; n++) {
    const row = 4 * ROWS * n
    const p = 3 * n
    const f = FRAME_FLOATS * n
    const mass = pulls.mass[n]
    let off = 0
    let centred = 0
    for (let c = 0; c < 3; c++) {
      bodies[row + 4 * PLACE + c] = pulls.from[p + c] * length
      bodies[row + 4 * MOVE + c] = pulls.move[p + c] * length
      bodies[row + 4 * SPEED + c] = pulls.frames[f + FRAME_SPEED + c] * light
      bodies[row + 4 * FALL + c] = pulls.falls[p + c] * pace * pace * push
      head[at.turnsX + c] += bodies[row + 4 * FALL + c]
      off += (pulls.from[p + c] + 0.5 * pulls.move[p + c]) ** 2
      centred += pulls.frames[f + FRAME_CENTRE + c] ** 2
    }
    for (let c = 0; c < 8; c++) bodies[row + 4 * NEAR + c] = pulls.frames[f + c]
    bodies[row + 4 * PLACE + 3] = mass * length
    bodies[row + 4 * MOVE + 3] = pulls.radius[n] * length
    bodies[row + 4 * SPEED + 3] = off * length * length
    bodies[row + 4 * MORE + 1] = reach * mass * length
    // What it pulls one with that stands at the centre (pullInWell), whose way and distance are the frame's own; nothing for
    // the body at a centre with no hole
    const away = Math.sqrt(centred)
    const pulling = away > 0 && mass > 0
    const root = pulling ? Math.sqrt(Math.max(1 - mass / away, LEAST_PACE)) : 1
    const well = 1 + far * (root - 1)
    const newton = pulling ? pullStrength(mass, tuning) * Math.pow(away, -tuning.gravityFalloff) : 0
    for (let c = 0; c < 3; c++) bodies[row + 4 * CENTRE + c] = pulling ? pulls.frames[f + FRAME_CENTRE + c] / away : 0
    bodies[row + 4 * CENTRE + 3] = newton * well * well * push
    bodies[row + 4 * FALL + 3] = 3 * relativity * newton / length
    bodies[row + 4 * MORE] = pulling ? far * mass / (2 * centred * root * well) / length : 0
  }
}

// What a frame's star system is laid from (layStepSystem): the step's settings, and the scene's records
interface SystemStepped {
  focal: number
  light: number
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
  holeVelX: number
  holeVelY: number
  holeVelZ: number
  companionVelX: number
  companionVelY: number
  companionVelZ: number
  system: StepSystem
  systemBodies: number
}
const VELOCITIES = [['holeVelX', 'holeVelY', 'holeVelZ'], ['companionVelX', 'companionVelY', 'companionVelZ']] as const
// The least share of light's speed a hole counted beside the centre moves at: under it what is left is a float's own
const LEAST_SPEED = 1e-9

/**
 * Lays the frame's star system `system` for the step, once the holes stand in the scene (layHolesSeen) and their speeds are
 * told (stepHoleMotion), which are counted beside their centre from here on, as the step moves matter. `main` is the main
 * hole's place from the centre in units of `pairUnit` CSS pixels at the pivot's distance, `pace` how fast the system's
 * clock runs against the field's, `reach` Gravity Reach.
 */
export function layStepSystem (
  settings: SystemStepped, system: StarSystem, tuning: OrbitTuning, pivot: number, frameScale: number, pairUnit: number,
  main: { mainSceneX: number, mainSceneY: number, mainSceneZ: number }, pace: number, reach: number
) {
  settings.systemBodies = system.pulls.count
  if (system.count === 0) {
    settings.system.head.fill(0)
    return
  }
  const worldPerPixel = pivot / settings.focal
  const length = system.unit * worldPerPixel
  const light = settings.light * worldPerPixel
  const unit = pairUnit * worldPerPixel
  fillStepSystem(
    settings.system, system, length, light, pace, reach * SHADOW_RADII, tuning, settings.holeWorldX - main.mainSceneX * unit,
    settings.holeWorldY - main.mainSceneY * unit, settings.holeWorldZ - main.mainSceneZ * unit
  )
  if (!(frameScale > 0)) return
  for (const names of VELOCITIES) {
    // (a hole that was put where it stands moves at no speed, and none that is not there does)
    if (settings[names[0]] === 0 && settings[names[1]] === 0 && settings[names[2]] === 0) continue
    for (let c = 0; c < 3; c++) {
      const beside = settings[names[c]] - system.moved[c] * length / frameScale
      settings[names[c]] = Math.abs(beside) < LEAST_SPEED * light ? 0 : beside
    }
  }
}

/**
 * Writes into `out` the numbers `from` of a frame as a step of the newborn's past has them: the bodies stand still where the
 * frame begins, and the centre with them, so what stands far off is drawn by them alone and what goes round the holes
 * feels their tide.
 */
export function settleStepSystem (out: StepSystem, from: StepSystem) {
  out.head.set(from.head)
  out.bodies.set(from.bodies)
  const at = HEAD.slot
  const { head, bodies } = out
  for (let c = 0; c < 3; c++) {
    head[at.movedX + c] = 0
    head[at.goesX + c] = 0
    head[at.jumpX + c] = 0
    head[at.leaptX + c] = 0
  }
  for (let n = 0; n < head[at.count]; n++) {
    const row = 4 * ROWS * n
    for (let c = 0; c < 3; c++) {
      bodies[row + 4 * MOVE + c] = 0
      bodies[row + 4 * FALL + c] = 0
    }
  }
  for (let c = 0; c < 3; c++) head[at.turnsX + c] = 0
}
