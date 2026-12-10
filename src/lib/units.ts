// Nature's constants and the scene's units: the one home of each. A module that needs one imports it, and a
// GLSL text takes it by interpolation (the step's in step_laws.ts, the composite's in composite_shader.ts),
// so no number here is written a second time, as a literal or under another name. A number is copied in the
// form the formula at hand wants: before one gets its name here, grep its inverse, its square and its small
// multiples to four digits too (the shadow's radius stood as 0.3849002, as 2 / (3 * Math.sqrt(3)) and as
// Math.sqrt(27 * ...)), and read the modules whose header states its law.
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
// shows at 16 of the screen's 255 levels, so the eye can find where a body is taken. Kerr's terms of the step
// hold r there (kerrTurn, kerrClock, kerrHeld): a surface that takes matter stands at it or outside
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
// how many seconds of a film one r_s / c is. A frame's world (layWorld) turns it into CSS pixels a second,
// the one speed of light everything that keeps time reads
export const LIGHT_SPEED = 1.2
// The speed of light in km/s (exact, by the metre's definition), for a speed nature gives in km/s
export const LIGHT_KM_S = 299792.458
// The speed of light in CSS pixels a second, in a frame whose short side is `shortSide` CSS pixels: the world's
// (layWorld), and what reads it before a frame is laid (the blast's crossing, which the flight a field is made
// at needs) reads it here
export const lightAcross = (shortSide: number) => LIGHT_SPEED * shortSide
// The frame rate the scene's motion is counted in: a speed or a force per frame is per 1 / 60 s, and a frame
// of another length takes its share of that (frameScale)
export const REFERENCE_FPS = 60

/**
 * The world a frame stands in, which advance (scene.ts) lays once a frame and hands on by name: the main
 * hole's shadow as it stands (formed, grown by a merger) and its Schwarzschild radius, in CSS pixels at the
 * hole's distance; its G M, c^2 r_s / 2, in CSS pixels cubed a second squared; and the speed of light, CSS
 * pixels a second. One c for all: the field's step (s_light), the orbiting stars, the pair, the blast's
 * fronts, both ringdowns and the horizon's turn keep time by it, each a multiple of it where a knob paces it.
 */
export interface World {
  shadow: number
  rs: number
  gm: number
  light: number
}

export function createWorld (): World {
  return { shadow: 0, rs: 0, gm: 0, light: 0 }
}

/**
 * Lays the world's light for a frame whose short side is `shortSide` CSS pixels: the first thing a frame
 * lays, since the pair it steps before the main hole's measures are known keeps time by it.
 */
export function layLight (world: World, shortSide: number) {
  world.light = lightAcross(shortSide)
  return world
}

/**
 * Lays the main hole's measures round a shadow whose radius is `shadow` CSS pixels at its distance, as it
 * stands, by the world's light laid before (layLight).
 */
export function layHole (world: World, shadow: number) {
  world.shadow = shadow
  world.rs = shadow / SHADOW_RADII
  world.gm = 0.5 * world.light * world.light * world.rs
  return world
}

/**
 * Lays `world` whole for a frame whose short side is `shortSide` CSS pixels, round a main hole whose shadow's
 * radius is `shadow` CSS pixels at its distance, as it stands.
 */
export function layWorld (world: World, shortSide: number, shadow: number) {
  return layHole(layLight(world, shortSide), shadow)
}

// The time of a hole whose shadow's radius is `shadow` CSS pixels, in its masses M (G M / c^3) a second of the
// world: c / (r_s / 2), 0 with no hole
export const holeTime = (world: World, shadow: number) => shadow > 0 ? 2 * SHADOW_RADII * world.light / shadow : 0
