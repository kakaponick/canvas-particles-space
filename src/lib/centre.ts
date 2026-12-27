// What stands at a scene's centre with no hole there, or round it: an opaque ball, which hides what stands behind it, and the
// plane that parts what is laid before it from what is laid behind. Each of the ball's bodies has its own picture (the Earth
// earth_pass.ts, a near star sun_pass.ts, a star before its blast and the fireball supernova_pass.ts); here they are one ball,
// the largest of those that stand there.
//
// Lengths are the scene's, places from the camera of its pose, across, down and ahead.

import type { SunFrame } from './sun'
import type { SupernovaFrame } from './supernova'

/** What the lines and the strokes are sorted by, before the centre and behind it (StepSettings of particle_simulation.ts) */
interface Sorted {
  focal: number
  holeDepth: number
  vanishX: number
  vanishY: number
  /** The ball: its middle, its radius, 0 where no ball is opaque, the way to the sun and the light left in its shadow (step_ball.ts) */
  ball: Float32Array
  frontAway: number
  holeFront: number
  holeSeen: number
}

/** The shadow's size a centre with no hole is told by where a law asks for one: too small to hide or bend anything */
export const NO_SHADOW = 1e-6

// The depth a fireball goes clear at: through a tenth of its radius there, its gas lets by a hundredth of the light behind it
// (the march's 46 a radius, supernova_glsl.ts)
const CLEARS = 0.1

/** The radius of what is opaque of an exploding star, in the shares of the short side its reach is told in: 0 once it is clear */
export const opaqueReach = (blast: SupernovaFrame) =>
  blast.stage === 1 ? blast.reach : blast.stage === 2 && blast.depth > CLEARS ? Math.min(blast.photosphere * blast.edge, blast.contact) * blast.reach : 0

/**
 * Lays the ball of a near star or of an exploding one, where the centre is seen: at `centreX`, `centreY`, CSS pixels,
 * `centreScale` times larger than at the depth the camera rests at. `gas`: whether anything else is laid there, which hides
 * nothing by itself. The Earth lays its own (layEarth).
 */
export function layBall (step: Sorted, sun: SunFrame, blast: SupernovaFrame, gas: boolean, centreX: number, centreY: number, centreScale: number, shortSide: number) {
  const { ball, focal, holeDepth: pivot } = step
  if (!(centreScale > 0) || !(gas || sun.look.sun > 0 || blast.stage > 0)) {
    if (ball[2] !== 0) ball.fill(0)
    return
  }
  const ahead = pivot / centreScale
  const x = (centreX - step.vanishX) * ahead / focal
  const y = (centreY - step.vanishY) * ahead / focal
  // A near star is drawn by rays that run parallel, a disc: the ball the camera sees as wide
  const wide = sun.look.sun > 0 ? sun.reach / focal : 0
  const star = Math.sqrt(x * x + y * y + ahead * ahead) * wide / Math.sqrt(1 + wide * wide)
  ball[0] = x
  ball[1] = y
  ball[2] = ahead
  ball[3] = Math.max(star, opaqueReach(blast) * shortSide * pivot / focal)
  ball[4] = ball[5] = ball[6] = 0
  ball[7] = 1
}

/**
 * Sorts what is laid before the centre and behind it where no hole does: the strokes, the orbiting stars' traces and the flows.
 * The strokes a ball hides are hidden each by itself (step_ball.ts).
 *
 * Taken as a simplification by the operator's standing word of 09.12.2026 on 27.12.2026: the two are parted by a plane across the
 * camera's sight, through the ball's edge where it is nearest to the middle of the frame. What it leaves out: the plane through that
 * whole edge leans toward the ball's middle. Where it stops holding: what flies within a few hundredths of the edge's distance of it,
 * seen from a low orbit toward the frame's corners, is laid over the ground there or goes behind it a little late; from where the
 * ball is seen whole it is exact. Nature's would cost each line's corner the test a stroke takes, in every program of lines.
 */
export function sortByCentre (step: Sorted) {
  const { ball } = step
  const [right, down, ahead, radius] = ball
  const far = Math.sqrt(right * right + down * down + ahead * ahead)
  if (step.frontAway > 0 || !(far > 0)) return
  const edge = Math.sqrt(Math.max(far * far - radius * radius, 0))
  // The sines and cosines of the ways to its middle and to its edge add up to the edge's from the middle of the frame
  const near = edge * (ahead * edge + Math.sqrt(right * right + down * down) * radius) / (far * far)
  if (!(near > 0)) return
  step.frontAway = near * step.focal / step.holeDepth
  step.holeFront = step.frontAway
  // It parts what is before it from what is behind, and hides nothing
  step.holeSeen = NO_SHADOW
}

/**
 * Whether a place of the camera's frame lies behind the centre: past the plane through the edge of the ball there as the camera
 * sees it, which is the plane through its middle where it has no size. `unit`: the scene's lengths a unit of `x`, `y` and `z`.
 * False where nothing stands there.
 */
export function pastBall (ball: ArrayLike<number>, x: number, y: number, z: number, unit: number) {
  const far2 = ball[0] * ball[0] + ball[1] * ball[1] + ball[2] * ball[2]
  return far2 > 0 && unit * (x * ball[0] + y * ball[1] + z * ball[2]) > far2 - ball[3] * ball[3]
}
