// Nature's constants and the scene's units: the one home of each. A module that needs one imports it, and a
// GLSL text takes it by interpolation (the step's in step_laws.ts, the composite's in composite_shader.ts),
// so no number here is written a second time, as a literal or under another name.
//
// Lengths round a hole that does not spin (Schwarzschild) are in its Schwarzschild radii, r_s = 2 GM / c^2,
// so GM = 1 / 2 in units of r_s and the speed of light. A spinning hole's own numbers are kerr_trace.ts's
// for light and kerr_orbit.ts's for matter; its horizon, and so the surface of no return, are here.

// The photon sphere, in Schwarzschild radii: light circles the hole at r = 3 GM / c^2, where
// (1 - r_s / r) / r^2, the height of the wall light climbs, is greatest. A circular orbit of matter there
// would move at the speed of light, L^2 = GM r^2 / (r - 1.5 r_s), so there is none at it or inside it
export const PHOTON_SPHERE = 1.5
// The last stable orbit, in Schwarzschild radii: r = 6 GM / c^2, where the angular momentum of a circular
// orbit is least. Inside it no circle holds and matter plunges, so it is a thin disc's inner edge
export const LAST_ORBIT = 3
// Schwarzschild radii in the radius of the shadow. Light that passes the hole at the nearest distance r is
// seen at the impact parameter b = r / sqrt(1 - r_s / r), which is least at the photon sphere: 1.5 sqrt(3)
// r_s. A ray aimed closer winds onto the photon sphere and falls in, so a far camera sees a dark disc of
// that radius, and Black Hole Size is that disc's: r_s is the hole's radius on the screen over this
export const SHADOW_RADII = Math.sqrt(27) / 2
// The same number by the name light's law gives it: the impact parameter under which a ray falls in
export const CRITICAL_IMPACT = SHADOW_RADII
// The nearest a horizon that is there at all takes what falls to it, as a share of the horizon's own radius,
// however small Event Horizon makes it: there, round a hole that does not spin, (1 - 1 / 1.05)^2, a fifth of a
// percent, of a body's light is left by its climb out of the well, and by a far camera's clock it would take
// for ever to come closer. Round a hole spinning at 0.998 a body that does not turn with space keeps a quarter
// of a percent there. The picture adds light in linear light, where a fifth of a percent of a body lit white
// shows at 16 of the screen's 255 levels, so the eye can find where a body is taken
export const LEAST_CAPTURE = 1.05
// The most a black hole spins, a / M: matter falling from a thin disc spins it up until the light the disc
// sends into it against its turn holds it there, at 0.998 (Thorne 1974). Spin and Own Spin end here, and
// the spin two holes leave as they merge is held to it
export const THORNE_SPIN = 0.998

// The radius of the horizon of a hole that spins at `spin` (a / M, its chi), in Schwarzschild radii:
// M (1 + sqrt(1 - chi^2)), with r_s = 2 M. It is r_s at no spin, and half of it at the most a hole can spin
export function horizonRadius (spin: number) {
  const chi = Math.min(Math.abs(spin), 1)
  return 0.5 * (1 + Math.sqrt(1 - chi * chi))
}

/**
 * The surface of no return, in Schwarzschild radii: what reaches it is taken. Event Horizon (`eventHorizon`)
 * times the horizon of a hole spinning at `spin` (horizonRadius), never nearer than LEAST_CAPTURE of that
 * horizon while Event Horizon is above 0; or the surface of a body standing in the hole's stead, `surface`
 * Schwarzschild radii from its middle, where that lies farther out. 0 with neither. The field, the orbiting
 * stars and the flows all take what reaches it, and no module works the surface out again.
 */
export function noReturn (eventHorizon: number, spin: number, surface = 0) {
  const sphere = eventHorizon > 0 ? Math.max(eventHorizon, LEAST_CAPTURE) * horizonRadius(spin) : 0
  return Math.max(sphere, surface)
}

// The speed of light on the screen, in short sides of the frame a second: the scene's choice, which says
// how many seconds of a film one r_s / c is. The stars and the pair count their time by it, and the field's
// own light is the same at Gravity 1 (lightIn in step_laws.ts)
export const LIGHT_SPEED = 1.2
// The frame rate the scene's motion is counted in: a speed or a force per frame is per 1 / 60 s, and a frame
// of another length takes its share of that (frameScale)
export const REFERENCE_FPS = 60
