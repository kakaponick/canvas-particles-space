// Motion of the black hole on screen: a damped spring toward its target, critically damped unless told
// otherwise, which makes it feel heavy.

import type { SimulationSettings } from './simulation_presets'

export interface Spring2D {
  x: number
  y: number
  vx: number
  vy: number
}

// Below this many radians of the spring's root over a step, cosh and sinh are taken by their series: their
// next terms are under 1e-13 of the first
const SERIES_ROOT = 1e-3

// The step's two numbers along the spring's motion, written by springStep, cos then sine: u(t) = u0 cos + (v0
// + zeta w u0) sine, v(t) = v0 cos - (zeta w v0 + w^2 u0) sine, the decay folded into both. A typed array,
// which V8 writes a number into without boxing it
const along = new Float64Array(2)

// The damped oscillator u'' = -w^2 u - 2 zeta w u' solved over `dt`: with s^2 = zeta^2 - 1, cos is e^(-zeta w
// t) cosh(w s t) and sine e^(-zeta w t) sinh(w s t) / (w s), their trigonometric twins below critical damping
// and 1 and t at it. Above it the two exponentials are taken apart, the slower as e^(-w t / (zeta + s)), so a
// stiff, heavily damped spring neither overflows nor loses its slow root to cancellation
function springStep (w: number, zeta: number, t: number) {
  const square = zeta * zeta - 1
  const s = Math.sqrt(Math.abs(square))
  const root = w * s * t
  if (root < SERIES_ROOT) {
    const decay = Math.exp(-zeta * w * t)
    const sign = square < 0 ? -1 : 1
    along[0] = decay * (1 + sign * root * root / 2)
    along[1] = decay * t * (1 + sign * root * root / 6)
  } else if (square < 0) {
    const decay = Math.exp(-zeta * w * t)
    along[0] = decay * Math.cos(root)
    along[1] = decay * Math.sin(root) / (w * s)
  } else {
    const slow = Math.exp(-w * t / (zeta + s))
    const fast = Math.exp(-w * (zeta + s) * t)
    along[0] = (slow + fast) / 2
    along[1] = (slow - fast) / (2 * w * s)
  }
}

// `frequency` in radians per second; `damping` is the damping ratio: 1 is critically damped and reaches the
// target without overshoot, below it the spring swings past and rings, above it creeps up. Solved in closed
// form toward a target that stands still over the step, so the hole's place after a second is the same in 60
// steps as in 240 (scripts/laws/world.mjs)
export function stepSpring (spring: Spring2D, targetX: number, targetY: number, dt: number, frequency: number, ratio = 1) {
  if (!(dt > 0)) return
  if (!(frequency > 0)) {
    spring.x += spring.vx * dt
    spring.y += spring.vy * dt
    return
  }
  springStep(frequency, ratio, dt)
  const cos = along[0]
  const sine = along[1]
  const ux = spring.x - targetX
  const uy = spring.y - targetY
  const vx = spring.vx
  const vy = spring.vy
  const lean = ratio * frequency
  const stiffness = frequency * frequency
  spring.x = targetX + cos * ux + sine * (vx + lean * ux)
  spring.y = targetY + cos * uy + sine * (vy + lean * uy)
  spring.vx = cos * vx - sine * (lean * vx + stiffness * ux)
  spring.vy = cos * vy - sine * (lean * vy + stiffness * uy)
}

// The point the hole is pulled toward, CSS pixels, and whether a hand holds it (ScenePointer of scene.ts)
export interface HoleTarget {
  x: number
  y: number
  holding: boolean
}

// The hole's saved resting place, CSS pixels (the scene's `own`)
export interface HoleAnchor {
  anchorX: number
  anchorY: number
}

// What a frame lays of the hole's place (Flown of scene.ts holds it): the frame's middle, CSS pixels
export interface HoleCentre {
  centerX: number
  centerY: number
}

/**
 * Lays the frame's middle into `laid` and, unless Follow is on or a hand holds it, puts the hole's target at its
 * saved resting place: the spring (stepSpring) then pulls it there.
 */
export function aimHole (
  laid: HoleCentre, pointer: HoleTarget, own: HoleAnchor, following: boolean, viewportWidth: number, viewportHeight: number
) {
  // The black hole: pulled toward its target on a spring.
  // An anchored hole rests at its saved position, which a slider or a preset may have just moved
  const centerX = viewportWidth / 2
  const centerY = viewportHeight / 2
  if (!following && !pointer.holding) {
    pointer.x = own.anchorX
    pointer.y = own.anchorY
  }
  laid.centerX = centerX
  laid.centerY = centerY
}

// Where the black hole rests: its saved position, CSS pixels, which the scene carries (its `own`)
export interface HoleRest {
  anchorX: number
  anchorY: number
}

// Where the black hole rests: its saved position
export function locateHole (own: HoleRest, state: SimulationSettings, width: number, height: number) {
  own.anchorX = state.blackHoleX * width
  own.anchorY = state.blackHoleY * height
}
