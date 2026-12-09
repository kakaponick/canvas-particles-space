// Motion of the black hole on screen: a damped spring toward its target, critically damped unless told
// otherwise, which makes it feel heavy.

export interface Spring2D {
  x: number
  y: number
  vx: number
  vy: number
}

const MAX_SPRING_STEP = 1 / 120

// The longest sub-step a spring of this frequency and damping ratio takes. The kick-then-move step below holds
// only while frequency × step × (ratio + sqrt(ratio^2 + 1)) stays under 2 (the step's matrix has its
// determinant 1 - 2 ratio frequency step and its trace 2 - (frequency step)^2 - 2 ratio frequency step); past
// it the hole flies off, which a 120th of a second let happen within the sliders (Follow Stiffness 40 at
// Follow Damping 3). Half of that bound is kept
function springStep (frequency: number, ratio: number) {
  const reach = frequency * (ratio + Math.sqrt(ratio * ratio + 1))
  return reach > 0 ? Math.min(MAX_SPRING_STEP, 1 / reach) : MAX_SPRING_STEP
}

// `frequency` in radians per second; `damping` is the damping ratio: 1 is critically damped and reaches the
// target without overshoot, below it the spring swings past and rings, above it creeps up
export function stepSpring (spring: Spring2D, targetX: number, targetY: number, dt: number, frequency: number, ratio = 1) {
  const steps = Math.max(1, Math.ceil(dt / springStep(frequency, ratio)))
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
