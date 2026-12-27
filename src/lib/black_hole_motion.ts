// The black hole's motion on screen: on the page a damped spring to its target, critically damped by default, so it feels
// heavy; in a film it stands where the film's keys have it

import type { SimulationSettings } from './simulation_presets'

export interface Spring2D {
  x: number
  y: number
  vx: number
  vy: number
}

// Radians of the spring's root over a step below which cosh and sinh go by series: the next terms are under 1e-13 of
// the first
const SERIES_ROOT = 1e-3

// springStep's output, [cos, sine] with the decay folded in: u(t) = u0 cos + (v0 + zeta w u0) sine, v(t) = v0 cos -
// (zeta w v0 + w^2 u0) sine. Typed, so V8 writes a number without boxing it
const along = new Float64Array(2)

// u'' = -w^2 u - 2 zeta w u' over `dt`, s^2 = zeta^2 - 1: cos = e^(-zeta w t) cosh(w s t), sine = e^(-zeta w t) sinh(w
// s t) / (w s); trigonometric below critical damping, 1 and t at it. Above it the exponentials are taken apart, the
// slower as e^(-w t / (zeta + s)), so a stiff, heavily damped spring neither overflows nor loses its slow root to
// cancellation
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

// `frequency` in rad/s; `ratio`, the damping ratio: 1 reaches the target without overshoot, below it rings, above
// creeps. Closed form toward a target held over the step: after a second the hole's place is the same in 60 steps as in
// 240 (scripts/laws/world.mjs)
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

// CSS pixels; `holding`: a hand holds it (ScenePointer of scene.ts)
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

// The frame's middle, CSS pixels, held by Flown of scene.ts
export interface HoleCentre {
  centerX: number
  centerY: number
}

/** Aims the spring (stepSpring): at the saved resting place unless Follow is on or a hand holds the hole */
export function aimHole (
  laid: HoleCentre, pointer: HoleTarget, own: HoleAnchor, following: boolean, viewportWidth: number, viewportHeight: number
) {
  // Each frame, as a slider or a preset may have just moved the resting place
  const centerX = viewportWidth / 2
  const centerY = viewportHeight / 2
  if (!following && !pointer.holding) {
    pointer.x = own.anchorX
    pointer.y = own.anchorY
  }
  laid.centerX = centerX
  laid.centerY = centerY
}

/**
 * Stands the hole at `x`, `y`, at rest for a spring that takes it up: its resting place, where a film's keys have it this
 * frame, or the frame's middle, where the Earth stands (earth.ts)
 */
export function standHole (hole: Spring2D, x: number, y: number) {
  hole.x = x
  hole.y = y
  hole.vx = 0
  hole.vy = 0
}

// CSS pixels, carried by the scene (its `own`)
export interface HoleRest {
  anchorX: number
  anchorY: number
}

export function locateHole (own: HoleRest, state: SimulationSettings, width: number, height: number) {
  own.anchorX = state.blackHoleX * width
  own.anchorY = state.blackHoleY * height
}
