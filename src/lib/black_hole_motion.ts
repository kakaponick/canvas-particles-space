// Motion of the black hole on screen: a damped spring toward its target, critically damped unless told
// otherwise, which makes it feel heavy.

export interface Spring2D {
  x: number
  y: number
  vx: number
  vy: number
}

const MAX_SPRING_STEP = 1 / 120

// `frequency` in radians per second; `damping` is the damping ratio: 1 is critically damped and reaches the
// target without overshoot, below it the spring swings past and rings, above it creeps up
export function stepSpring (spring: Spring2D, targetX: number, targetY: number, dt: number, frequency: number, ratio = 1) {
  const steps = Math.max(1, Math.ceil(dt / MAX_SPRING_STEP))
  const h = dt / steps
  const stiffness = frequency * frequency
  const damping = 2 * ratio * frequency
  for (let i = 0; i < steps; i++) {
    spring.vx += (stiffness * (targetX - spring.x) - damping * spring.vx) * h
    spring.vy += (stiffness * (targetY - spring.y) - damping * spring.vy) * h
    spring.x += spring.vx * h
    spring.y += spring.vy * h
  }
}
