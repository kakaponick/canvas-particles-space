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

// The least radius of a body that holds itself up, in its own Schwarzschild radii: nothing its pressure does keeps a
// smaller one from falling in (Buchdahl 1959)
export const LEAST_BODY = 9 / 8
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
// The least a climb out of a hole's well leaves of a body's light before the picture loses the body: the
// square of the rate its clock runs at there against a far camera's if it does not turn against space,
// 1 - r_s / r round a hole that does not spin and Sigma Delta / A round one that does (the step's
// climbedBy). Its light arrives the root of that redder and that squared dimmer (g^4, at Redshift 1 and
// Beaming 4), a millionth of it here, and the frame's precision sets the number: the screen has 255 levels
// at a gamma of 2.2, so a body lit white shows at 0.48 of a level, which is none, and at a tenth more climb
// at 0.52, which is one (scripts/laws/kerr_matter.mjs). By a far camera's clock a body never crosses a
// horizon: it comes ever closer and dims, and here the picture has lost it, so a horizon takes it here
// (leastCapture). What that leaves out is under the frame's precision at nature's knobs alone: a body lit
// past white, Redshift under 1 or Beaming under 4, and a screen of more than 8 bits (a level of 10 bits is
// lost at a climb of 0.0002) still show a body here. The shift of its motion reddens it further: every ray
// that leaves a body near a horizon leaves it outward, (1 - r_s / r) / (2 E) with the climb whichever way it
// falls (motionShift in step_light.ts); along the straight line, which Ray Image 0 takes, it is lit only
// where that line runs into the hole, inside the shadow's disc on the picture, which covers it. Nature's
// law, no body ever taken, would hold every particle that fell at its horizon for good.
// Taken by E14 of the plan, on the operator's standing word (CLAUDE.md, "Working here": a decision is taken
// as recommended), 11.12.2026
export const LEAST_CLIMB = 0.001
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

// How fast the horizon of a hole that spins at `spin` (a / M, its chi, signed) turns, Omega_H = a / (2 r+) with
// r+ = M (1 + sqrt(1 - chi^2)): radians for each M / c of the hole's own time (holeTime)
export function horizonTurnRate (spin: number) {
  return spin / (2 * (1 + Math.sqrt(1 - spin * spin)))
}

/**
 * The nearest a horizon that is there at all takes what falls to it, in Schwarzschild radii, however small
 * Event Horizon makes it: the sphere on which the climb leaves LEAST_CLIMB where it leaves most, on the
 * spin's axis, Delta / (r^2 + a^2) there, so r = M' (1 + sqrt(1 - chi'^2)) with M' = M / (1 - LEAST_CLIMB)
 * and chi' = (1 - LEAST_CLIMB) chi: the horizon of a hole a thousandth heavier and slower. 1.001 of the
 * horizon at no spin, 1.0023 at 0.9, 1.014 at 0.998; in the equator the climb leaves less there, r^2 /
 * (r^2 + a^2) of it. Kerr's terms of the step hold r there (kerrTurn, kerrClock, kerrHeld), the metric of
 * two holes farther out (PAIR_FLOOR): a surface that takes matter stands at it or outside.
 */
export function leastCapture (spin: number) {
  return horizonRadius((1 - LEAST_CLIMB) * spin) / (1 - LEAST_CLIMB)
}

// The nearest the metric of two holes is read from either of them, as a share of its horizon's radius: nearer,
// a hole's own field is held as it stands there along the radius (pairKerr of step_pair_kerr.ts, pair_metric.ts).
// Precision holds the number: that metric's space in Schwarzschild's r, and in Boyer and Lindquist's round a
// spin, grows as 1 / Delta and its slopes as 1 / Delta^2, and the geodesic's pull is what is left of terms that
// large. Read as near as a horizon takes (leastCapture), the step's model threw a body through a hole with no
// horizon at 1e7 to 1e10 c (Event Horizon 0; held here, 2.1 to 4.3 c: scripts/laws/birth.mjs), and near a
// spinning horizon its pieces must be as short as its room (fieldRoom in step_laws.ts), some 1 800 a frame
// there. So a body of the field inside this sphere moves by that hole's own law, Schwarzschild's or Kerr's, which
// the horizon takes it by where its light is lost (leastCapture), round a pair that moves or spins in the hole's own
// frame (pairOwnFloor of step_space_pair.ts, E31, E67 and E66), and so does a star (ownStar of orbiters.ts) and a
// newborn of the far end round the still pair its past stands in (floorOf of newborn_swirl.ts): held nearer, Kerr's
// field kept a body circling where it has no circle that holds, 5 of 1 500 round a second hole spinning at 0.998.
// Taken by E14 on the operator's standing word (CLAUDE.md, "Working here": a decision is taken as recommended),
// 11.12.2026
export const PAIR_FLOOR = 1.05

/**
 * How far that sphere stands outside the horizon, leastCapture less horizonRadius, in Schwarzschild radii: the
 * room the step's pieces have where Kerr's terms are held (fieldRoom in step_laws.ts). Written with no
 * difference of near numbers, since the card works it out in 32-bit floats, which keep seven digits of each
 * radius and would leave four of their difference: with k = 1 - LEAST_CLIMB, half of (1 / k - 1) +
 * (1 / k^2 - 1) / (sqrt(1 - k^2 chi^2) / k + sqrt(1 - chi^2)).
 */
export function leastRoom (spin: number) {
  const kept = 1 - LEAST_CLIMB
  const chi = Math.min(Math.abs(spin), 1)
  return 0.5 * (LEAST_CLIMB / kept + LEAST_CLIMB * (2 - LEAST_CLIMB) / (kept * kept) /
    (Math.sqrt(Math.max(1 - kept * kept * chi * chi, 0)) / kept + Math.sqrt(1 - chi * chi)))
}

// ---- A hole that does not spin in a space that grows (E32) ----
// Space growing at a steady rate H round a mass is Kottler's metric (1918; McVittie's at a steady H, Schwarzschild
// and de Sitter's): a clock at rest r from the hole runs against a far camera's at the root of g_tt = 1 - r_s / r -
// (H r / c)^2. A hole's growth is H r_s / c, the one number that shapes it (growthOf). The hole's pull and the
// growth's push, H^2 r, balance at its turnaround radius, (G M / H^2)^(1/3), where a body at rest stays at rest: the
// hole holds what lies within it, and beyond it space carries all away. g_tt is greatest there, and the camera's
// clock is taken as a clock at rest there, the one that floats beside the hole and the growth alike (Bousso and
// Hawking 1996 count Kottler's time so): the well a body at rest climbs out of is g_tt against its value at the
// turnaround radius, and past that radius the hole holds nothing and its well is 1, what space stretches there being
// Far Redshift's (stretched of step_light.ts). The well's horizon stands where g_tt is 0, outside r_s by (H r_s /
// c)^2 of it while that is small: 1.001 r_s at Expansion 1.2 a second round the default hole, 1.084 at 10.
// At H r_s / c = 2 / (3 sqrt(3)) (Nariai's) the horizon meets the growth's own at the photon sphere and past it no
// place is at rest. A spinning hole's is Kerr and de Sitter's (spunGrowth below, E38).

// The most growth a hole's well is worked out at, H r_s / c: past it a hole keeps the well it has here. Kottler's
// metric holds a still hole up to Nariai's 2 / (3 sqrt(3)), 0.38490; precision holds the number short of it. Toward
// Nariai's the room between the horizon and the sphere a horizon takes a body at (grownCapture) closes as the square
// root of what is left: 9.2e-5 r_s at 0.375, 2.37e-5 here, 9.8e-6 at 0.3848, 0 at Nariai's. Here the step a float
// keeps of a place at the hole's depth (1500 scene units, 1.22e-4 of them, 2.35e-6 r_s round the default hole) is
// a tenth of that room: a place read to a tenth of the room reads the climb out of the well there to a tenth of
// LEAST_CLIMB, the tenth more climb at which a body lit white shows at over half a level (laws/birth.mjs, "In a
// growing space a still hole takes a body"). The share is the default hole's: round a hole of Size 1 the room is
// 1.3 of a place's steps, round one of 102, 129. The well's own arithmetic loses less: a float's last digit of r
// over the turnaround radius, carried by the well's slope there (42 a Schwarzschild radius), keeps the well at
// the sphere to 0.6% of LEAST_CLIMB. Since E35 the step's pieces ask no room of it, and a float's place stalls no
// fall: on the step's model a body let go at rest in the hole's static frame, its place rounded to a float each
// frame, is taken here in 11 frames round the default hole, 2 round a hole of Size 1 and 138 round one of 102
// (laws/birth.mjs, "No body stands above a horizon"), and in 11, 2 and 137 with this number raised to 0.38489 for a
// trial, where the room is 1.3 of a place's steps round the default hole. Here the horizon stands at 1.4536 r_s,
// the turnaround radius at 1.5016, Expansion times Size 119.8 where Nariai's is 120.0.
// What it leaves out: past it, a hole that keeps this well, horizon and capture: from here to Nariai's (Expansion
// times Size 119.8 to 120.0) where nature's hole would still be Kottler's, a place's float would not keep the room
// to a tenth of itself, and nature's law would ask a place counted from the hole, every reader of the record's place
// with it; past Nariai's, where nature holds no hole at all (no place round it is at rest and every body is either
// carried away or falls), it would ask the step a law of its own for that space, Kantowski and Sachs's. Taken by
// E32 on the operator's standing word (CLAUDE.md, "Working here": a decision is taken as recommended), 11.12.2026;
// raised from 0.375 by E44 on the same word, 12.12.2026.
// In a growing space it holds precision alone (F41, 13.12.2026): the camera that moves with the growth works the
// hole's r_s out from Size's shadow and keeps its growth under Nariai's, 0.329 at Expansion 128 round a hole of Size
// 102, so no Expansion or Size reaches it there; a shrinking space, whose camera is still the static one, meets it
// past Expansion times Size -119.8, where the field grows at the held H (E59, spaceRate in scene.ts)
export const GROWN_MOST = 0.3843

// A hole's growth, H r_s / c, held to GROWN_MOST (growthOf): space growing (or shrinking: the metric holds H^2) at `perSecond`
// of its size a second round a hole whose Schwarzschild radius light crosses in `crossing` seconds. 0 at no growth
export const growthOf = (perSecond: number, crossing: number) => Math.min(Math.abs(perSecond) * crossing, GROWN_MOST)

// The turnaround radius of a hole of growth `growth`, in Schwarzschild radii: (G M / H^2)^(1/3), G M = 1 / 2
export const turnaroundRadius = (growth: number) => Math.cbrt(0.5 / (growth * growth))

// How far the turnaround radius of a hole of growth `growth` stands past the photon sphere, in Schwarzschild radii:
// the measure its well is written in (holeWell), 0 at no growth. Worked out in doubles once a frame and handed to
// the card, where the top of the well, 1 - 1.5 / that radius, would keep few digits near Nariai's growth
export const turnaroundLift = (growth: number) => growth > 0 ? turnaroundRadius(growth) - PHOTON_SPHERE : 0

/**
 * The well of a hole that does not spin, `r` Schwarzschild radii from it, in a growing space whose turnaround radius
 * stands `lift` past the photon sphere (turnaroundLift): the square of the rate a clock at rest there runs at
 * against the camera's, g_tt = 1 - 1 / r - growth^2 r^2 over its value at the turnaround radius R, and 1 past it; 0
 * at and inside the horizon. With x = r / R and growth^2 R^3 = 1 / 2, g_tt less its top is -(1 - x)^2 (x + 2) /
 * (2 x R) and its top is lift / R, so the well is 1 - (1 - x)^2 (x + 2) / (2 x lift), written so with no difference
 * of near numbers. Schwarzschild's 1 - r_s / r at no growth (lift 0). The step's holeWell is its twin.
 */
export function holeWell (r: number, lift: number) {
  if (lift <= 0) return Math.max(1 - 1 / r, 0)
  const turn = PHOTON_SPHERE + lift
  if (r >= turn) return 1
  const x = r / turn
  return Math.max(1 - (1 - x) * (1 - x) * (x + 2) / (2 * x * lift), 0)
}

/**
 * The pace a growing space carries a place at by the far clock, `r` Schwarzschild radii from a lone still hole whose
 * turnaround radius R stands `lift` past the photon sphere, over H r: McVittie's flow at a steady H, whose comoving
 * observer moves from the hole at dR / dtau = H R by its own clock, so the pace is that clock's against the far one.
 * Within R the far clock is Kottler's static time counted at R (E56): F / sqrt(F + (H r / c)^2 / g_0), F the well
 * (holeWell) and g_0 = lift / R the top of g_tt. Past R no clock stands at rest beyond the growth's own horizon, where
 * g_tt is 0 (1.65 R at Expansion 10 round the default hole), and the far clock is the one that leaves R at rest, a
 * free fall of energy E = sqrt(g_0) (E60): it ticks with Kottler's time counted at R wherever a clock could stand,
 * and far out it is de Sitter's cosmic time, along which space carries a place at H r. Against it the comoving clock
 * runs at (E s + H r sqrt(E^2 - g_tt)) / (E^2 + (H r)^2), s = sqrt(1 - r_s / r): with x = r / R, (2 sqrt(lift R s^2)
 * + (x - 1) sqrt(x (x + 2))) / (2 lift + x^2), which meets the pace within at R, sqrt(g_0) / s there, and nears 1 far
 * out. 0 at and inside the horizon, the well at no growth. The step's shellPace is its twin.
 */
export function shellPace (r: number, lift: number) {
  const well = holeWell(r, lift)
  if (lift <= 0) return well
  const turn = PHOTON_SPHERE + lift
  const x = r / turn
  if (x < 1) return well / Math.sqrt(Math.max(well + x * x / (2 * lift), 1e-6))
  return (2 * Math.sqrt(lift * turn * (1 - 1 / r)) + (x - 1) * Math.sqrt(x * (x + 2))) / (2 * lift + x * x)
}

// The radius inside the turnaround radius where a hole's well, of growth `growth`, is `well`, in Schwarzschild
// radii: g_tt rises from the horizon to the turnaround radius, so halving the span finds it to a double's last digit
function wellAt (growth: number, well: number) {
  const target = well * (1 - 1.5 / turnaroundRadius(growth))
  let near = 1
  let far = turnaroundRadius(growth)
  for (let i = 0; i < 64; i++) {
    const r = 0.5 * (near + far)
    if (1 - 1 / r - growth * growth * r * r < target) near = r
    else far = r
  }
  return 0.5 * (near + far)
}

/**
 * The horizon of a hole that does not spin in a space of growth `growth`, in Schwarzschild radii: where its well
 * is 0, 1 at no growth.
 */
export const grownHorizon = (growth: number) => growth > 0 ? wellAt(growth, 0) : 1

/**
 * The nearest that horizon takes what falls to it, in Schwarzschild radii: where the well leaves LEAST_CLIMB
 * (leastCapture of a still hole at no growth, which says why).
 */
export const grownCapture = (growth: number) => growth > 0 ? wellAt(growth, LEAST_CLIMB) : leastCapture(0)

// ---- A hole that spins in a space that grows (E38) ----
// Kerr and de Sitter's metric (Carter 1968), in Schwarzschild radii with G M = 1 / 2, a = chi / 2 and the growth
// g = H r_s / c (growthOf): Delta_r = (r^2 + a^2)(1 - (g r)^2) - r, Delta_theta = 1 + (a g)^2 cos^2 theta and Xi = 1 +
// (a g)^2. On the spin's axis a clock at rest runs at the root of Delta_r / (Xi^2 (r^2 + a^2)) against the time t of
// the metric; that rate is greatest at the hole's turnaround radius there, where its pull and the growth's push
// balance, and the camera's clock is taken as a clock at rest there, as round a still hole (Kottler's, above): the
// well is the square of a clock's rate against it, 1 at that radius on the axis and held there past it, and Xi falls
// out of it. The horizon is the largest root of Delta_r inside that radius, farther out than Kerr's, and the sphere a
// horizon takes a body at is where the climb on the axis leaves LEAST_CLIMB (leastCapture says why).

// What spunGrowth gives, for the spin and the growth it was last asked: the turnaround radius on the axis, the axis's
// Delta_r / (r^2 + a^2) there, the horizon and the sphere it takes at, in Schwarzschild radii
const spunKept = new Float64Array([Number.NaN, Number.NaN, 0, 1, 0, 0])

/**
 * Round a hole spinning at `spin` (chi) in a space of growth `growth` (H r_s / c, above 0, held to GROWN_MOST), into
 * a list it keeps and hands back: [2] the turnaround radius on the spin's axis, where Delta_r / (r^2 + a^2) is
 * greatest, [3] that greatest value, the top the step's well is counted against (s_spinTop), [4] the horizon, the
 * largest root of Delta_r inside it, and [5] the sphere a horizon takes a body at, where the axis's climb over the
 * top leaves LEAST_CLIMB; Kerr's (0, 1, horizonRadius, leastCapture) where no place on the axis is at rest. Worked
 * out in doubles by halving each span to a double's last digit, from the still hole's turnaround radius, where the
 * axis's value is already falling, down in steps of 2% until it rises; once for a spin and a growth, then kept.
 */
export function spunGrowth (spin: number, growth: number) {
  if (spunKept[0] === spin && spunKept[1] === growth) return spunKept
  spunKept[0] = spin
  spunKept[1] = growth
  const chi = Math.min(Math.abs(spin), 1)
  const a2 = 0.25 * chi * chi
  const push = growth * growth
  const axis = (r: number) => 1 - push * r * r - r / (r * r + a2)
  const slope = (r: number) => (r * r - a2) / ((r * r + a2) * (r * r + a2)) - 2 * push * r
  const floor = horizonRadius(chi)
  let far = turnaroundRadius(growth)
  let near = far
  while (near > floor && slope(near) <= 0) near *= 0.98
  if (!(growth > 0) || near <= floor || axis(near) <= 0) {
    spunKept[2] = 0
    spunKept[3] = 1
    spunKept[4] = horizonRadius(chi)
    spunKept[5] = leastCapture(chi)
    return spunKept
  }
  for (let i = 0; i < 64; i++) {
    const r = 0.5 * (near + far)
    if (slope(r) > 0) near = r
    else far = r
  }
  const reach = 0.5 * (near + far)
  const top = axis(reach)
  // Below it, down to where the axis's value is under the target, then halved
  const rootOf = (target: number) => {
    let high = reach
    let low = reach
    while (low > floor && axis(low) >= target) low *= 0.98
    for (let i = 0; i < 64; i++) {
      const r = 0.5 * (low + high)
      if (axis(r) < target) low = r
      else high = r
    }
    return 0.5 * (low + high)
  }
  spunKept[2] = reach
  spunKept[3] = top
  spunKept[4] = rootOf(0)
  spunKept[5] = rootOf(LEAST_CLIMB * top)
  return spunKept
}

/**
 * Where a shrinking space's horizon stands round a lone still hole whose growing space's well is `lift`
 * (turnaroundLift), in Schwarzschild radii: past the turnaround radius R_t where Kottler's g_tt is 0, the largest root
 * of R^3 - 2 R_t^3 R + 2 R_t^3 ((H r_s / c)^2 = 1 / (2 R_t^3), E61); 0 with no well. The step's leftSpace reads it
 * (s_holeHorizon).
 */
export function spaceHorizon (lift: number) {
  if (lift <= 0) return 0
  const cube = 2 * (PHOTON_SPHERE + lift) ** 3
  return 2 * Math.sqrt(cube / 3) * Math.cos(Math.acos(-1.5 * Math.sqrt(3 / cube)) / 3)
}

/**
 * The surface of no return, in Schwarzschild radii: what reaches it is taken. Event Horizon (`eventHorizon`)
 * times the horizon of a hole spinning at `spin` (horizonRadius), never nearer than the sphere its light is
 * lost at (leastCapture) while Event Horizon is above 0, and at that sphere with Event Horizon 0 where what falls in
 * comes to rest in the dark (`stops`: Far Clock and Gravitational Redshift nature's): left there it gave no light, came
 * back no more, and drained the stream of four of its five particles in 40 s; or the surface of a body standing in the hole's
 * stead, `surface` Schwarzschild radii from its middle, where that lies farther out. 0 with neither. A hole that
 * does not spin in a growing space (`growth`, growthOf) takes at its grown horizon and the sphere its light is
 * lost at there (grownHorizon, grownCapture), and one that spins at Kerr and de Sitter's (spunGrowth, E38). The
 * field, the orbiting stars and the flows all take what reaches it, and no module works the surface out again.
 */
export function noReturn (eventHorizon: number, spin: number, surface = 0, growth = 0, stops = false) {
  if (eventHorizon <= 0 && !stops) return Math.max(surface, 0)
  let horizon = horizonRadius(spin)
  let least = leastCapture(spin)
  if (growth > 0 && spin === 0) {
    horizon = grownHorizon(growth)
    least = grownCapture(growth)
  } else if (growth > 0) {
    const spun = spunGrowth(spin, growth)
    horizon = spun[4]
    least = spun[5]
  }
  return Math.max(eventHorizon * horizon, least, surface)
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
// The adiabatic index of an ideal monatomic gas, c_p / c_v: a star's ionized gas, where its radiation's
// pressure is small beside the gas's (the stars' remnants: remnantStar in tidal_debris.ts)
export const IDEAL_GAS_GAMMA = 5 / 3
// The frame rate the scene's motion is counted in: a speed or a force per frame is per 1 / 60 s, and a frame
// of another length takes its share of that (frameScale)
export const REFERENCE_FPS = 60

// The universe as Planck measured it (Planck 2018 VI, TT,TE,EE+lowE+lensing), flat: the Hubble constant in km/s
// a megaparsec; the shares of today's density in matter and in radiation (photons and three massless
// neutrinos, 4.18e-5 / h^2), the rest the vacuum's; and the redshift at which the plasma let its light go
export const HUBBLE_KM_S_MPC = 67.4
export const COSMIC_MATTER = 0.315
export const COSMIC_RADIATION = 9.2e-5
export const LAST_SCATTERING_Z = 1089.9
// The heat of the light it let go, as it reaches us now, in kelvin: the cosmic microwave background (2.72548 +- 0.00057,
// Fixsen 2009)
export const COSMIC_KELVIN = 2.725
// The Sun's surface, in kelvin (the IAU's nominal 5772, 2015): the starlight of a galaxy like ours, taken together
export const SUN_KELVIN = 5772
// The Sun: its pull, G M, in km^3 a second squared, and its radius in km (the IAU's nominal ones, 2015); and the
// astronomical unit in km (exact, by its definition of 2012)
export const SUN_GM = 1.3271244e11
export const SUN_KM = 695700
/** A granule's life on the Sun, seconds: the unit its near picture's clock counts in (sunLife, sunAge) */
export const GRANULE_LIFE_S = 480
export const AU_KM = 149597870.7

/** What a Schwarzschild radius of the scene is in life: its kilometres, and the seconds light takes over it */
export interface LifeSize {
  km: number
  seconds: number
}
// The two numbers where a Schwarzschild radius is so many kilometres
const sizeOfKm = (km: number): LifeSize => ({ km, seconds: km / LIGHT_KM_S })
/**
 * The two numbers of a hole of `suns` masses of the Sun, r_s = 2 G M / c^2: the one place a mass in suns becomes a
 * length or a time. Every law of the scene counts in r_s and r_s / c, so a mass moves nothing in it, and only says
 * what its lengths and its times are.
 */
export const lifeSize = (suns: number) => sizeOfKm(2 * SUN_GM * suns / (LIGHT_KM_S * LIGHT_KM_S))
/**
 * The same where a body of a known size is the measure and no hole's mass: a body whose radius is `km` kilometres in
 * life and `rs` Schwarzschild radii in the scene. So the Earth, whose picture is drawn by its own kilometres.
 */
export const lifeSizeBy = (km: number, rs: number) => sizeOfKm(km / rs)

// The mass of a neutron star, in suns: the 1.4 the measured pulsars crowd round (Özel and Freire 2016), which it keeps
// whatever the hole's mass is, since none is known much under or over it; and its Schwarzschild radius, in km
export const PULSAR_SUNS = 1.4
export const PULSAR_RS_KM = lifeSize(PULSAR_SUNS).km
// A megaparsec in km, a billion Julian years in seconds
const MEGAPARSEC_KM = 3.0857e19
const BILLION_YEARS_S = 3.15576e16
// The Earth's radius, its mean, in km
export const EARTH_KM = 6371
// Its pull, G M, in km^3 a second squared (WGS 84, the air's with it), and the seconds it turns once in against the stars
export const EARTH_GM = 398600.4418
export const EARTH_DAY = 86164.0905
// The Hubble time, 1 / H0, in billions of years
export const HUBBLE_GYR = MEGAPARSEC_KM / HUBBLE_KM_S_MPC / BILLION_YEARS_S
// What a galaxy is measured in: the kiloparsecs a speed of 1 km/s goes in a million years, and those in a thousand light years
export const KPC_MYR_PER_KM_S = BILLION_YEARS_S / MEGAPARSEC_KM
export const KPC_PER_KLY = LIGHT_KM_S * BILLION_YEARS_S / 1e6 / (MEGAPARSEC_KM / 1e3)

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

// What a frame lays of the main hole's size (Flown of scene.ts holds it): the share of its horizon formed, and
// its shadow's radius as it stands, CSS pixels at its distance
export interface HorizonLaid {
  holeGrowth: number
  horizon: number
}

/**
 * Lays the main hole's shadow as it stands, `formed` (Black Hole Formed) of the radius `shadowRadius` CSS
 * pixels a hole of its mass casts, into `laid`, and the world's measures round it (layHole).
 */
export function layHorizon (laid: HorizonLaid, world: World, formed: number, shadowRadius: number) {
  // The visible size and the radius of no return are set apart; both grow as the horizon forms.
  // The ringdown does not resize the horizon: it squashes it into an oval (composite.holeOval)
  const holeGrowth = formed
  const horizon = shadowRadius * holeGrowth
  layHole(world, horizon)
  laid.holeGrowth = holeGrowth
  laid.horizon = horizon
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

// The clock a scene keeps: the seconds its frames have run
export interface SceneTime {
  time: number
}

// A frame's clocks and size, as stepFrameClock lays them
export interface FrameClock {
  frameScale: number
  viewportWidth: number
  viewportHeight: number
  animationTime: number
  shortSide: number
  dt: number
}

/**
 * Steps the scene's clock by `dt` seconds and lays the world's light for a frame `viewportWidth` by
 * `viewportHeight` CSS pixels, into `out`: the first thing advance (scene.ts) does a frame. Allocates nothing.
 */
export function stepFrameClock (
  clock: SceneTime, world: World, dt: number, viewportWidth: number, viewportHeight: number, out: FrameClock
) {
  // One time, in seconds; the field's step and the laws written a 60 Hz frame at a time read it as frames
  const frameScale = dt * REFERENCE_FPS

  clock.time += dt
  const animationTime = clock.time

  // The world's light first: everything that keeps time reads it (units.ts)
  const shortSide = Math.min(viewportWidth, viewportHeight)
  layLight(world, shortSide)
  out.frameScale = frameScale
  out.viewportWidth = viewportWidth
  out.viewportHeight = viewportHeight
  out.animationTime = animationTime
  out.shortSide = shortSide
  out.dt = dt
  return out
}

// A degree, in radians: what a knob set in degrees is turned into
export const DEGREE = Math.PI / 180
