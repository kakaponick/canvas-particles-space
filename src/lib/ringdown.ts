// A horizon that has been struck rings down like a bell: the shadow wobbles as an oval, its pitch and length
// following the hole's size, and the gravitational wave is that same wobble carried outward at the speed of
// light. A hole alone rings by the Ringdown Clock (`ringing`), seconds since it was struck; two holes that
// merged ring by the pair's own clock (companion.ts). Both read the wobble here.

// A real black hole's strongest ringdown tone (the l = 2 mode of a non-spinning hole): with its shadow
// radius R and the speed of light c, it wobbles at 0.309 c / R and its wobble fades by e in 2.163 R / c
export const RINGDOWN_PHYSICAL_FREQUENCY = 0.30902
export const RINGDOWN_PHYSICAL_DECAY = 2.1634

// How a horizon rings, in absolute units for the current black hole and screen
export interface RingdownTiming {
  // Wobbles per second
  frequency: number
  // Seconds for the wobble to fade by e
  decay: number
}

// The ringdown of a black hole whose shadow has this radius, seen on a screen where light moves this fast;
// both lengths in the same pixels. `pitch` and `length` scale what a real black hole of that size does
export function getRingdownTiming (pitch: number, length: number, shadowRadius: number, lightSpeed: number, out: RingdownTiming) {
  const radius = Math.max(shadowRadius, 4)
  out.frequency = pitch * RINGDOWN_PHYSICAL_FREQUENCY * lightSpeed / radius
  out.decay = length * RINGDOWN_PHYSICAL_DECAY * radius / Math.max(lightSpeed, 1)
  return out
}

// The horizon's oval wobble s seconds into the ringdown, as a share of its radius. The gravitational
// wave reads the same function at the time each point of space was reached
export function ringdownWobble (s: number, amplitude: number, ring: RingdownTiming) {
  return s > 0 ? amplitude * Math.exp(-s / ring.decay) * Math.sin(2 * Math.PI * ring.frequency * s) : 0
}
