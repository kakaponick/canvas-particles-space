// Nature's constants and the scene's units: the one home of each. A module that needs one imports it, and a
// GLSL text takes it by interpolation (the step's in step_laws.ts, the composite's in composite_shader.ts),
// so no number here is written a second time, as a literal or under another name.
//
// Lengths round a hole that does not spin (Schwarzschild) are in its Schwarzschild radii, r_s = 2 GM / c^2,
// so GM = 1 / 2 in units of r_s and the speed of light. A spinning hole's own numbers are kerr_trace.ts's.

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
// The nearest a horizon that is there at all takes what falls to it, in Schwarzschild radii, however small
// Event Horizon makes it: there (1 - 1 / 1.05)^2, a fifth of a percent, of a body's light is left by its
// climb out of the well, under one step of the 8 bits the picture is drawn in, and by a far camera's clock
// it would take for ever to come closer
export const LEAST_CAPTURE = 1.05
// The most a black hole spins, a / M: matter falling from a thin disc spins it up until the light the disc
// sends into it against its turn holds it there, at 0.998 (Thorne 1974). Spin and Own Spin end here, and
// the spin two holes leave as they merge is held to it
export const THORNE_SPIN = 0.998

// The speed of light on the screen, in short sides of the frame a second: the scene's choice, which says
// how many seconds of a film one r_s / c is. The stars and the pair count their time by it, and the field's
// own light is the same at Gravity 1 (lightIn in step_laws.ts)
export const LIGHT_SPEED = 1.2
// The frame rate the scene's motion is counted in: a speed or a force per frame is per 1 / 60 s, and a frame
// of another length takes its share of that (frameScale)
export const REFERENCE_FPS = 60
