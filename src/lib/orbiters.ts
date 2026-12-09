// Stars in orbit around the black hole. Unlike the particle field they have velocity, so they keep real
// orbits: ellipses that turn a little further round on every pass (the pericentre precession S2 shows
// around Sagittarius A*), tight ones that swing close to the speed of light, and none that last inside
// three Schwarzschild radii. Gravity is the Schwarzschild geodesic's own: by its proper time a body round
// such a hole is pulled by -(GM / r^2) (1 + 3 L^2 / (c^2 r^2)) along the radius, L its angular momentum per
// mass. That is exact: the last stable orbit at 3 Schwarzschild radii, the last bound one at 2, and the
// pericentre turning by 6 pi GM / (c^2 a (1 - e^2)) a pass. Round a spinning hole the law is Kerr's geodesic
// (kerr_orbit.ts), the one the field's matter moves by: the last stable orbit draws in for a star going round
// with the spin and out for one against it, space turns about the spin's axis and carries the stars round,
// turning each tipped orbit's plane about the axis (Lense-Thirring's precession far out), and Spin Drag
// multiplies that turn and the push it gives what moves through it. A second hole adds Newton's pull of its
// mass, as the main hole feels it too. Far Clock runs each star by the clock of a camera far away, d tau / dt
// of its place and speed.
//
// The state is kept in Schwarzschild radii and units of the speed of light (so GM is 0.5), relative to the
// black hole, in the scene's three coordinates (x right, y down, z away from the camera at rest), so the orbits
// scale with the hole and move with it; a star's velocity is its proper one, dx / d tau, and round a spinning
// hole Kerr's w (kerr_orbit.ts), the same at no spin. A star is born in the hole's equator, tipped out of it
// about a node of its own; after that it is the motion alone that moves it, so a spin axis that turns later
// precesses its orbit.
//
// The trace of an orbit is kept as lines, not as a picture: a star hands the renderer the stretch it is
// flying, from where the stretch began to where the star is now, in the same Schwarzschild radii. The
// renderer keeps every stretch and draws them all anew each frame, so the traces follow the hole, grow
// with it and stay sharp at any zoom.
import { flightKick } from './base_speed'
import { nextRandom, type Random } from './random'
import { depositRingEnergy, type RingEnergy } from './ring_energy'
import { samplePaletteColor, type PaletteSampler } from './particle_simulation'
import { kerrClock, kerrHeld, kerrLapse, kerrPull, kerrTurn, orbitHeld, orbitMotion } from './kerr_orbit'
import { LEAST_CAPTURE, PHOTON_SPHERE, SHADOW_RADII, horizonRadius } from './units'

// The most stars (the top of the Orbiting Stars' Count): the main thread integrates each every frame
export const MAX_ORBITERS = 128
// The longest trace a star may leave, seconds (the top of the Orbit Trail setting). A frame draws every
// stretch still lit, up to this many seconds of them for each star, and the renderer's ring of traces grows
// to hold them only as far as the trail and the count ask
export const LONGEST_TRACE = 120
// A stretch: its start and how far the traces had dimmed when it was last flown, its end and its
// brightness, its colour as four bytes
export const STRETCH_FLOATS = 9
// A trace never loses its brightness faster than over this many seconds, so a trail of 0 still shows the star
const SHORTEST_TRACE = 0.05
// Seconds a stretch is flown before the next one begins, whatever the frame rate, so the longest trace
// of a star is a known number of them. A hair under one sixtieth: a 60 Hz frame that ran a moment short
// still closes its stretch
export const STRETCH_SECONDS = 0.016

// Longest step of the integrator, in rs / c; a frame is split into as many as it takes, up to the cap
const MAX_STEP = 0.12
const MAX_STEPS = 24
const DEGREE = Math.PI / 180
// How the orbits are made and held, beyond their number, size and pace: the Fine Tuning of the Orbiting
// Stars and the stars' part of the Photon Ring's. Made once with the scene, which fills it in every frame
export interface OrbitTuning {
  // How much the orbits differ from the size and eccentricity set: each gets a share of them
  sizeSpread: number
  eccentricitySpread: number
  // The widest an orbit's plane is tipped out of the hole's equator, in degrees
  inclination: number
  // How the tilts are drawn between 0 and that: 0 evenly in angle, 1 by the share of the sky at each tilt
  tiltSky: number
  // The arc of the equator the nodes are drawn from, in degrees from its first direction (360 all round)
  nodeSpread: number
  // The share of new stars that go round the other way
  retrograde: number
  // Closest pericentre an orbit is given, in Schwarzschild radii; closer ones exist only as plunges
  closest: number
  // A star this far out, in Schwarzschild radii, has escaped and is replaced
  escape: number
  // Seconds a new star takes to light up
  fadeIn: number
  // How hard the hole's spin turns space round it and pushes what moves through it, as a multiple of Kerr's
  drag: number
  // Light a captured star leaves in the photon ring, many times a particle's, how far round it spreads to
  // each side, and the light in each side as a multiple of the middle's
  flare: number
  flareSpread: number
  flareSides: number
  // The distance a star is torn apart at by the hole's tides, in Schwarzschild radii (0: never)
  tidal: number
}

// The values the code had before they were settings
export function createOrbitTuning (): OrbitTuning {
  return { sizeSpread: 0.8, eccentricitySpread: 0.4, inclination: 20, tiltSky: 0, nodeSpread: 360, retrograde: 0, closest: 1.3, escape: 400, fadeIn: 0.6, drag: 1, flare: 6, flareSpread: 0.2, flareSides: 0.5, tidal: 0 }
}

export interface Orbiters {
  count: number
  // Position in Schwarzschild radii and velocity in units of the speed of light, from the black hole
  x: Float64Array
  y: Float64Array
  z: Float64Array
  vx: Float64Array
  vy: Float64Array
  vz: Float64Array
  // Where the star was drawn last; NaN before it has been drawn
  drawnX: Float64Array
  drawnY: Float64Array
  drawnZ: Float64Array
  // Where the stretch the star is flying began
  fromX: Float64Array
  fromY: Float64Array
  fromZ: Float64Array
  // The stretches the stars are flying, one record each, and the same bytes for their colours
  row: Float32Array
  rowColors: Uint32Array
  // True on the frame a new row of stretches begins; false while the stars go on with the last one
  rowNew: boolean
  rowCount: number
  rowSeconds: number
  // Brightness every trace has lost since the traces began, the measure a stretch's age is kept in: it
  // grows by 1 over the seconds a trace stays lit, so a trail that changes length dims what is already
  // there at the new rate from then on. 0 again once the last star is gone
  dimmed: number
  // Seconds since the star appeared
  age: Float32Array
  color: Uint32Array
  // Whether a star was torn apart by the tides this frame, and where: its place in Schwarzschild radii and
  // its velocity in the speed of light, from the hole, in the direction its time runs
  torn: boolean
  tornAt: Float64Array
  // Every random draw of the orbits comes from here, so a seed repeats them
  random: Random
  // The settings the orbits were made for; a change makes them all again
  size: number
  eccentricity: number
  sizeSpread: number
  eccentricitySpread: number
  inclination: number
  tiltSky: number
  nodeSpread: number
  retrograde: number
  closest: number
  // The flight the stars last flew at, scene units per 60 Hz frame (kickOrbiters); NaN before the first
  flight: number
}

export function createOrbiters (random: Random): Orbiters {
  const row = new Float32Array(MAX_ORBITERS * STRETCH_FLOATS)
  return {
    random,
    count: 0,
    torn: false,
    tornAt: new Float64Array(6),
    fromX: new Float64Array(MAX_ORBITERS),
    fromY: new Float64Array(MAX_ORBITERS),
    fromZ: new Float64Array(MAX_ORBITERS),
    row,
    rowColors: new Uint32Array(row.buffer),
    rowNew: true,
    rowCount: 0,
    rowSeconds: 0,
    dimmed: 0,
    x: new Float64Array(MAX_ORBITERS),
    y: new Float64Array(MAX_ORBITERS),
    z: new Float64Array(MAX_ORBITERS),
    vx: new Float64Array(MAX_ORBITERS),
    vy: new Float64Array(MAX_ORBITERS),
    vz: new Float64Array(MAX_ORBITERS),
    drawnX: new Float64Array(MAX_ORBITERS),
    drawnY: new Float64Array(MAX_ORBITERS),
    drawnZ: new Float64Array(MAX_ORBITERS),
    age: new Float32Array(MAX_ORBITERS),
    color: new Uint32Array(MAX_ORBITERS),
    size: 0,
    eccentricity: 0,
    sizeSpread: 0,
    eccentricitySpread: 0,
    inclination: 0,
    tiltSky: 0,
    nodeSpread: 0,
    retrograde: 0,
    closest: 0,
    flight: NaN
  }
}

// A star's radial motion in its proper time: half its radial speed squared is its energy less this, the
// effective potential of Schwarzschild's geodesics for the angular momentum squared `momentumSq`
const potential = (r: number, momentumSq: number) => -0.5 / r + momentumSq * (r - 1) / (2 * r * r * r)

// The angular momentum squared of the Schwarzschild orbit that turns back at `pericentre` and `apocentre`
// Schwarzschild radii, where the potential is the same
function turningMomentum (pericentre: number, apocentre: number) {
  // The potential's third turning point is not inside this pericentre: Newton's L^2 = 2 GM ra rp / (ra + rp)
  if (2 / pericentre + 1 / apocentre >= 1) return apocentre * pericentre / (apocentre + pericentre)
  // The pull is the centripetal force: L^2 = GM r^2 / (r - 1.5 rs)
  if (apocentre - pericentre < 1e-3 * apocentre) return 0.5 * apocentre * apocentre / (apocentre - PHOTON_SPHERE)
  // The potential is the same at both ends: GM (1 / rp - 1 / ra) over the difference of what L^2 multiplies
  return (0.5 / pericentre - 0.5 / apocentre) /
    ((pericentre - 1) / (2 * pericentre * pericentre * pericentre) - (apocentre - 1) / (2 * apocentre * apocentre * apocentre))
}

// Puts a star at a random point of a random orbit of about the size and eccentricity set. Energy and
// angular momentum follow from the orbit's two turning points, where that potential is the energy, so
// the star is on that orbit wherever along it it starts. No orbit turns back inside (3 + e) / (1 + e)
// Schwarzschild radii (3 for a circle, 2 for the longest ellipse): a star asked to pass closer gets the
// angular momentum Newton would give that pass, which is too little here, and falls in. The orbit lies in the equator (its two
// directions, then the one it faces) tipped by up to `inclination` radians about a node of its own, the
// tilt drawn evenly in angle or, at `tiltSky` 1, by the share of the sky at each tilt (more orbits steep
// than flat, as for stars come from every direction), the node within `nodeSpread` of the equator's
// first direction; `retrograde` of the stars go round it the other way. Round a hole spinning at `spin`
// about the unit axis (ax, ay, az) the orbit is Kerr's of the same turning points and the same tilt from
// the spin's axis (orbitHeld in kerr_orbit.ts), in the body's own Schwarzschild radii, `mass` of the hole's,
// and the star's speed is that orbit's where it starts, going the same ways along the radius and across it:
// true then. False where it is Schwarzschild's, for a hole that does not spin or an orbit the spin leaves
// unbound, made for the hole's mass
function spawnOrbiter (
  orbiters: Orbiters, i: number, size: number, eccentricity: number, inclination: number, equator: ArrayLike<number>, palette: PaletteSampler,
  spin: number, ax: number, ay: number, az: number, mass: number
) {
  const random = orbiters.random
  const { sizeSpread, eccentricitySpread } = orbiters
  const semiMajor = size * SHADOW_RADII * (1 - sizeSpread / 2 + sizeSpread * nextRandom(random))
  const e = eccentricity * (1 - eccentricitySpread + eccentricitySpread * nextRandom(random))
  const pericentre = Math.max(semiMajor * (1 - e), orbiters.closest)
  const apocentre = Math.max(semiMajor * (1 + e), pericentre)

  let r = apocentre
  const circle = apocentre - pericentre < 1e-3 * apocentre
  if (!circle) r = pericentre + (apocentre - pericentre) * nextRandom(random)
  const momentumSq = turningMomentum(pericentre, apocentre)
  const energy = potential(apocentre, momentumSq)

  // The way round: every star the same way, unless a share is sent the other. Drawn only then, so the
  // orbits made without it keep their draws
  const against = orbiters.retrograde > 0 && nextRandom(random) < orbiters.retrograde
  const around = (against ? -1 : 1) * Math.sqrt(momentumSq) / r
  const outSign = nextRandom(random) < 0.5 ? -1 : 1
  const outward = Math.sqrt(Math.max(2 * (energy - potential(r, momentumSq)), 0)) * outSign
  // The plane: the node is a direction in the equator, and the orbit's second direction is the equator's
  // one across the node, turned out of it toward the way the equator faces by the inclination
  const node = nextRandom(random) * orbiters.nodeSpread * DEGREE
  // The sky's share of a tilt i is its sin i: the cosine is drawn evenly between that of the widest tilt and 1
  const tipDraw = nextRandom(random)
  const evenTip = tipDraw * inclination
  const tip = orbiters.tiltSky > 0
    ? evenTip + (Math.acos(1 - tipDraw * (1 - Math.cos(inclination))) - evenTip) * orbiters.tiltSky
    : evenTip
  const nodeCos = Math.cos(node)
  const nodeSin = Math.sin(node)
  const tipCos = Math.cos(tip)
  const tipSin = Math.sin(tip)
  const nx = nodeCos * equator[0] + nodeSin * equator[3]
  const ny = nodeCos * equator[1] + nodeSin * equator[4]
  const nz = nodeCos * equator[2] + nodeSin * equator[5]
  const qx = tipCos * (nodeCos * equator[3] - nodeSin * equator[0]) + tipSin * equator[6]
  const qy = tipCos * (nodeCos * equator[4] - nodeSin * equator[1]) + tipSin * equator[7]
  const qz = tipCos * (nodeCos * equator[5] - nodeSin * equator[2]) + tipSin * equator[8]
  // Where along the orbit it starts, measured from the node
  const angle = nextRandom(random) * Math.PI * 2
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const out = outward * cos - around * sin
  const side = outward * sin + around * cos
  orbiters.x[i] = r * (cos * nx + sin * qx)
  orbiters.y[i] = r * (cos * ny + sin * qy)
  orbiters.z[i] = r * (cos * nz + sin * qz)
  orbiters.vx[i] = out * nx + side * qx
  orbiters.vy[i] = out * ny + side * qy
  orbiters.vz[i] = out * nz + side * qz
  orbiters.drawnX[i] = NaN
  orbiters.drawnY[i] = NaN
  orbiters.drawnZ[i] = NaN
  orbiters.age[i] = 0
  orbiters.color[i] = samplePaletteColor(palette, random)
  if (!(spin > 0) || !(mass > 0)) return false
  // Kerr's orbit: its angular momentum leans from the spin's axis as the plane's own does (n x q, the other
  // way for a star sent against), and it crosses the radius going toward the axis where the plane's way
  // round does (away from it where that leans off the axis)
  const sense = against ? -1 : 1
  const tilt = ((ny * qz - nz * qy) * ax + (nz * qx - nx * qz) * ay + (nx * qy - ny * qx) * az) * sense
  const near = pericentre / mass
  const far = apocentre / mass
  if (!orbitHeld(near, far, tilt, spin, turningMomentum(near, far), spawnHeld)) return false
  const polar = -((qx * cos - nx * sin) * ax + (qy * cos - ny * sin) * ay + (qz * cos - nz * sin) * az) * sense
  orbitMotion(orbiters.x[i] / mass, orbiters.y[i] / mass, orbiters.z[i] / mass, ax, ay, az, spin, spawnHeld, outSign, polar, spawnMotion)
  orbiters.vx[i] = spawnMotion[0]
  orbiters.vy[i] = spawnMotion[1]
  orbiters.vz[i] = spawnMotion[2]
  return true
}
// What spawnOrbiter works a Kerr orbit out in
const spawnHeld = new Float64Array(4)
const spawnMotion = new Float64Array(3)

// What stepOrbiters works a star's step round a spinning hole out in: its constants, its clocks, its turn
// and the pull on it
const starHeld = new Float64Array(4)
const starPace = new Float64Array(2)
const starTurn = new Float64Array(2)
const starShares = new Float64Array(3)
const starPull = new Float64Array(3)

// The pull on a star at (x, y, z) round a hole spinning at `spin` about the unit axis (ax, ay, az), with the
// constants starHeld holds, into starPull: Kerr's from the main hole (kerrPull), in the body's own
// Schwarzschild radii, `mass` of the hole's, Spin Drag times the part that changes sign with the spin, the
// distance held at LEAST_CAPTURE of the horizon as kerrPull holds it; and the second hole's Newton's pull, less
// what it gives the main hole, which is per the star's own time and so counted in the time s by Sigma / r^2
function pullStar (
  x: number, y: number, z: number, ax: number, ay: number, az: number, spin: number, mass: number, drag: number, paired: boolean,
  secondX: number, secondY: number, secondZ: number, secondGrip: number, secondSq: number, givenX: number, givenY: number, givenZ: number
) {
  const inMass = 1 / mass
  kerrPull(x * inMass, y * inMass, z * inMass, ax, ay, az, spin, starHeld, starShares)
  const placed = Math.sqrt(x * x + y * y + z * z)
  const held = Math.max(placed, LEAST_CAPTURE * horizonRadius(spin) * mass)
  const grip = -0.5 * mass / (held * held)
  const outward = grip * (1 + starShares[0] + drag * starShares[1]) / placed
  const up = grip * starShares[2]
  starPull[0] = outward * x + up * ax
  starPull[1] = outward * y + up * ay
  starPull[2] = outward * z + up * az
  if (!paired) return
  const a = 0.5 * spin * mass
  const cosTheta = (x * ax + y * ay + z * az) / placed
  const sigma = 1 + a * a * cosTheta * cosTheta / (held * held)
  const dx = x - secondX
  const dy = y - secondY
  const dz = z - secondZ
  const gapSq = dx * dx + dy * dy + dz * dz
  const gapHeld = gapSq > secondSq ? gapSq : secondSq
  const toSecond = -secondGrip / (gapHeld * Math.sqrt(gapHeld))
  starPull[0] += (toSecond * dx - givenX) * sigma
  starPull[1] += (toSecond * dy - givenY) * sigma
  starPull[2] += (toSecond * dz - givenZ) * sigma
}

// Forgets the stars and the traces they left
// Slows a star just made to the speed its orbit has round a body lighter than the hole
function slowOrbiter (orbiters: Orbiters, i: number, share: number) {
  orbiters.vx[i] *= share
  orbiters.vy[i] *= share
  orbiters.vz[i] *= share
}

/**
 * Pushes the stars by the change of the flight since they last flew, to `flight` (scene units per 60 Hz
 * frame, toward the camera), with `light` the speed of light in the same unit. The flight is the motion of
 * the camera's and the holes' frame through the matter, so its change is that frame's acceleration: the
 * stars move in it and are not held to it, and feel it at once as every particle of the field does, the same
 * push added as relativity adds speeds (flightKick in base_speed.ts), their speeds being in the speed of light
 * already. The first flight pushes nothing.
 */
export function kickOrbiters (orbiters: Orbiters, flight: number, light: number) {
  const before = orbiters.flight
  orbiters.flight = flight
  if (!(before !== flight) || !Number.isFinite(before) || !(light > 0)) return
  const from = before / light
  const to = flight / light
  const { vx, vy, vz } = orbiters
  for (let i = 0; i < orbiters.count; i++) vz[i] = flightKick(vx[i], vy[i], vz[i], from, to, 1)
}

export function clearOrbiters (orbiters: Orbiters) {
  orbiters.count = 0
  orbiters.rowCount = 0
  orbiters.rowSeconds = 0
  orbiters.dimmed = 0
}

/**
 * Advances the stars by `dt` seconds and writes the stretch each is flying into `orbiters.row`. Lengths
 * are CSS pixels; `lightSpeed` is the world's speed of light in CSS pixels a second (world.light in units.ts),
 * which their time is counted by, and `speed` the multiple of it they keep time by, its sign their
 * direction (Orbit Speed: 1 is the real thing); (spinX, spinY, spinZ)
 * is the hole's spin (a/M, at most 0.998) along its axis as it stands in the scene; `equator` is the plane
 * new stars are born near (two directions in it, then the one it faces); `trail` is the seconds a trace stays
 * lit; `tuning` is how the orbits are made and held; `turn` is the camera's turn, row by row, through which a
 * swallowed star is seen round the hole. `capture` is the distance a star is taken at, in Schwarzschild
 * radii, the main hole's surface of no return (noReturn in units.ts; 0 takes none); `mass` is the mass of
 * what stands at the hole as a share of a hole's that size, 1 or a planet's own, while the unit of length
 * stays the hole's Schwarzschild radius; `farClock` is the share of a far camera's clock a
 * star moves by (0 its own, 1 the far one); `redshift` is the power of the light a star keeps climbing out
 * of the well. The second hole is its mass in main hole masses (0: none), its place from the main hole, its
 * Schwarzschild radius and the gap inside which the pair turns no faster, in the stars' unit, and its own
 * surface of no return in its own Schwarzschild radii. Returns the number of stars.
 */
export function stepOrbiters (
  orbiters: Orbiters,
  requested: number,
  size: number,
  eccentricity: number,
  speed: number,
  dt: number,
  shadowRadius: number,
  capture: number,
  mass: number,
  spinX: number,
  spinY: number,
  spinZ: number,
  equator: ArrayLike<number>,
  lightSpeed: number,
  opacity: number,
  trail: number,
  palette: PaletteSampler,
  ringEnergy: RingEnergy | null,
  tuning: OrbitTuning,
  turn: ArrayLike<number>,
  farClock: number,
  redshift: number,
  secondMass: number,
  secondX: number,
  secondY: number,
  secondZ: number,
  secondRadius: number,
  secondNearest: number,
  secondCapture: number
): number {
  const count = Math.min(Math.max(Math.floor(requested), 0), MAX_ORBITERS)
  orbiters.torn = false
  if (count === 0 || shadowRadius <= 0) {
    clearOrbiters(orbiters)
    return 0
  }

  // New settings make every orbit again; a higher count only adds stars
  const remade = size !== orbiters.size || eccentricity !== orbiters.eccentricity || tuning.sizeSpread !== orbiters.sizeSpread ||
    tuning.eccentricitySpread !== orbiters.eccentricitySpread || tuning.inclination !== orbiters.inclination || tuning.closest !== orbiters.closest ||
    tuning.tiltSky !== orbiters.tiltSky || tuning.nodeSpread !== orbiters.nodeSpread || tuning.retrograde !== orbiters.retrograde
  orbiters.size = size
  orbiters.eccentricity = eccentricity
  orbiters.sizeSpread = tuning.sizeSpread
  orbiters.eccentricitySpread = tuning.eccentricitySpread
  orbiters.inclination = tuning.inclination
  orbiters.closest = tuning.closest
  orbiters.tiltSky = tuning.tiltSky
  orbiters.nodeSpread = tuning.nodeSpread
  orbiters.retrograde = tuning.retrograde
  const inclination = tuning.inclination * DEGREE
  // The hole's spin, its chi and its axis: round a spinning hole the stars move by Kerr's law, in units of the
  // body's own Schwarzschild radius, `mass` of the hole's (none for a body with no mass)
  const spin = Math.hypot(spinX, spinY, spinZ)
  const spun = spin > 0 && mass > 0
  const ax = spun ? spinX / spin : 0
  const ay = spun ? spinY / spin : 0
  const az = spun ? spinZ / spin : 0
  // An orbit is made for a hole's mass: round a lighter body the same orbit is flown slower by the root of
  // its share, as Kepler's speeds go (Kerr's orbit is made in the body's own units)
  const slower = Math.sqrt(mass)
  for (let i = remade ? 0 : orbiters.count; i < count; i++) {
    if (!spawnOrbiter(orbiters, i, size, eccentricity, inclination, equator, palette, spun ? spin : 0, ax, ay, az, mass) && slower !== 1) slowOrbiter(orbiters, i, slower)
  }
  orbiters.count = count

  // The stars go on with the stretch they are flying until it is long enough; a change in their number
  // begins a new row of them
  const fresh = orbiters.rowCount !== count || orbiters.rowSeconds >= STRETCH_SECONDS
  orbiters.rowNew = fresh
  orbiters.rowCount = count
  orbiters.rowSeconds = fresh ? dt : orbiters.rowSeconds + dt
  orbiters.dimmed += dt / Math.max(trail, SHORTEST_TRACE)
  const dimmed = orbiters.dimmed

  const { x, y, z, vx, vy, vz, drawnX, drawnY, drawnZ, fromX, fromY, fromZ, age, color, row, rowColors } = orbiters
  const radius = shadowRadius / SHADOW_RADII
  const taken = capture
  const elapsed = dt * speed * lightSpeed / radius
  const steps = Math.min(Math.max(Math.ceil(Math.abs(elapsed) / MAX_STEP), 1), MAX_STEPS)
  const step = elapsed / steps
  // Spin Drag multiplies the turn of space round the spin and the push it gives what moves through it
  const drag = tuning.drag
  const inMass = spun ? 1 / mass : 0
  const { escape, fadeIn, flare, flareSpread } = tuning
  const flareSide = flare * tuning.flareSides
  // The second hole: none once the main one has all its mass, or while the two stand in one place
  const apartSq = secondX * secondX + secondY * secondY + secondZ * secondZ
  const paired = secondMass > 0 && apartSq > 0
  // What it gives the main hole is how the main hole moves in the scene: on a circle at Kepler's rate,
  // which the pair holds inside `secondNearest`, where two holes about to be one are no two points
  const apart = Math.max(Math.sqrt(apartSq), secondNearest)
  const secondPull = paired ? 0.5 * secondMass / (apart * apart * apart) : 0
  // The second hole as the stars feel it this frame, in their unit: G times its mass, the pull it gives the
  // main hole itself (which the stars' frame rides, so it is taken from theirs), and its Schwarzschild radius
  // squared
  const secondGrip = paired ? 0.5 * secondMass : 0
  const givenX = secondPull * secondX
  const givenY = secondPull * secondY
  const givenZ = secondPull * secondZ
  const secondSq = secondRadius * secondRadius
  // It takes a star at its own surface of no return, which a planet in the main hole's stead does not move
  const secondTaken = paired ? secondCapture * secondRadius : 0
  const light = 2 * redshift

  for (let i = 0; i < count; i++) {
    // The star being stepped, its place and its velocity, in names of this one loop: a step reads and writes
    // them a few hundred times a star, and held in the cells of an array, with a call for each pull, the same
    // arithmetic took a third longer and more (56 against 42 microseconds a frame for 128 stars, 222 against 121
    // with a second hole, a spin and the far camera's clock)
    let px = x[i]
    let py = y[i]
    let pz = z[i]
    let ux = vx[i]
    let uy = vy[i]
    let uz = vz[i]
    // Leapfrog: half a kick, a drift, half a kick. It keeps an orbit's energy over thousands of turns
    // and runs backwards as well as forwards, which is how a negative speed reverses the orbits
    for (let s = 0; s < steps; s++) {
      if (spun) {
        // Round a spinning hole, Kerr's law (kerr_orbit.ts) in the time s of its header, ds = (r^2 / Sigma)
        // dtau, in the body's own Schwarzschild radii, as the field's step moves matter (step_space.ts): the
        // star's constants where the substep starts, held through it, so the pull is a potential's and the
        // leapfrog keeps Carter's torus; half a kick, the straight drift, the turn of the place and the speed
        // together about the spin's axis by the whole substep's turn, half of it from where the substep starts
        // and half from where the drift ends, then half a kick. The turn and the drift commute, so the turn
        // stands in the middle. Far Clock's pace is taken where the substep starts
        const bx = px * inMass
        const by = py * inMass
        const bz = pz * inMass
        kerrHeld(bx, by, bz, ux, uy, uz, ax, ay, az, spin, starHeld)
        kerrClock(bx, by, bz, ax, ay, az, spin, starHeld, starPace)
        const pace = farClock > 0 ? step * (1 + farClock * (Math.max(starPace[0], 0) - 1)) : step
        const span = pace / starPace[1]
        const half = 0.5 * span
        kerrTurn(bx, by, bz, ax, ay, az, spin, starHeld, starTurn)
        let angle = (drag * starTurn[0] + starTurn[1]) * half * inMass
        pullStar(px, py, pz, ax, ay, az, spin, mass, drag, paired, secondX, secondY, secondZ, secondGrip, secondSq, givenX, givenY, givenZ)
        ux += starPull[0] * half
        uy += starPull[1] * half
        uz += starPull[2] * half
        px += ux * span
        py += uy * span
        pz += uz * span
        kerrTurn(px * inMass, py * inMass, pz * inMass, ax, ay, az, spin, starHeld, starTurn)
        angle += (drag * starTurn[0] + starTurn[1]) * half * inMass
        const c = Math.cos(angle)
        const sn = Math.sin(angle)
        let along = (ax * px + ay * py + az * pz) * (1 - c)
        const tx = px * c + (ay * pz - az * py) * sn + ax * along
        const ty = py * c + (az * px - ax * pz) * sn + ay * along
        const tz = pz * c + (ax * py - ay * px) * sn + az * along
        px = tx
        py = ty
        pz = tz
        along = (ax * ux + ay * uy + az * uz) * (1 - c)
        const wx = ux * c + (ay * uz - az * uy) * sn + ax * along
        const wy = uy * c + (az * ux - ax * uz) * sn + ay * along
        const wz = uz * c + (ax * uy - ay * ux) * sn + az * along
        ux = wx
        uy = wy
        uz = wz
        pullStar(px, py, pz, ax, ay, az, spin, mass, drag, paired, secondX, secondY, secondZ, secondGrip, secondSq, givenX, givenY, givenZ)
        ux += starPull[0] * half
        uy += starPull[1] * half
        uz += starPull[2] * half
        continue
      }
      let pace = step
      if (farClock > 0) {
        // The far camera's clock: d tau / dt = (1 - 1 / r) / E, E the star's energy per mass, from its speed
        // along the radius and across it where the step begins; nothing moves at the horizon or inside it
        const distanceSq = px * px + py * py + pz * pz
        const distance = Math.sqrt(distanceSq)
        let slowed = 0
        if (distance > mass) {
          const climb = 1 - mass / distance
          const along = (px * ux + py * uy + pz * uz) / distance
          const alongSq = along * along
          const acrossSq = ux * ux + uy * uy + uz * uz - alongSq
          slowed = climb / Math.sqrt(climb * (1 + acrossSq) + alongSq)
        }
        pace = step * (1 + farClock * (slowed - 1))
      }
      const half = pace * 0.5
      const quarter = half * 0.5
      for (let side = 0; side < 2; side++) {
        // Half a kick of the leapfrog, `half` long, at the star's place: half the pulls, then the other half
        // in the opposite order. The star stands still through it, so its distances are worked out once.
        // The main hole's pull is the geodesic's, -(GM / r^3) (1 + 3 L^2 / r^2) times the place. It is along
        // the radius, so it leaves L as it found it and runs backwards exactly. Inside the Schwarzschild
        // radius, where a star is only with no horizon (Event Horizon 0), the distance is held at that
        // radius: the law's 1 / r^5 would divide by zero at the centre
        const distanceSq = px * px + py * py + pz * pz
        const heldSq = distanceSq > 1 ? distanceSq : 1
        const held = Math.sqrt(heldSq)
        const grip = -0.5 * mass / (heldSq * held)
        let cx = py * uz - pz * uy
        let cy = pz * ux - px * uz
        let cz = px * uy - py * ux
        let pull = grip * (1 + 3 * (cx * cx + cy * cy + cz * cz) / heldSq) * quarter
        ux += pull * px
        uy += pull * py
        uz += pull * pz
        // The second hole's pull, Newton's: toward where it stands, less what it gives the main hole. Its
        // distance is held at its own Schwarzschild radius, for the same division
        let dx = 0
        let dy = 0
        let dz = 0
        let toSecond = 0
        if (paired) {
          dx = px - secondX
          dy = py - secondY
          dz = pz - secondZ
          const gapSq = dx * dx + dy * dy + dz * dz
          const gapHeld = gapSq > secondSq ? gapSq : secondSq
          toSecond = -secondGrip / (gapHeld * Math.sqrt(gapHeld)) * quarter
          ux += toSecond * dx - givenX * quarter
          uy += toSecond * dy - givenY * quarter
          uz += toSecond * dz - givenZ * quarter
        }
        if (paired) {
          ux += toSecond * dx - givenX * quarter
          uy += toSecond * dy - givenY * quarter
          uz += toSecond * dz - givenZ * quarter
        }
        cx = py * uz - pz * uy
        cy = pz * ux - px * uz
        cz = px * uy - py * ux
        pull = grip * (1 + 3 * (cx * cx + cy * cy + cz * cz) / heldSq) * quarter
        ux += pull * px
        uy += pull * py
        uz += pull * pz
        // The drift between the two
        if (side === 0) {
          px += ux * pace
          py += uy * pace
          pz += uz * pace
        }
      }
    }
    const r = Math.sqrt(px * px + py * py + pz * pz)
    const fromSecond = paired ? Math.sqrt((px - secondX) * (px - secondX) + (py - secondY) * (py - secondY) + (pz - secondZ) * (pz - secondZ)) : 0
    // Inside Tidal Radius the hole's tides tear the star apart: it is gone, one star a frame becomes the
    // field's debris (scene.ts), and a new star takes its place
    const torn = r < tuning.tidal && r >= taken
    if (torn && !orbiters.torn) {
      const way = speed < 0 ? -1 : 1
      const at = orbiters.tornAt
      at[0] = px
      at[1] = py
      at[2] = pz
      at[3] = ux * way
      at[4] = uy * way
      at[5] = uz * way
      orbiters.torn = true
    }

    let climb = r
    let secondClimb = fromSecond
    if (torn || r < taken || fromSecond < secondTaken || r > escape || r !== r) {
      // What crosses the main hole's radius of no return lights the photon ring where the camera sees it go
      // in, round the hole as the ring is drawn
      if (ringEnergy && r < taken) {
        const seenX = turn[0] * px + turn[1] * py + turn[2] * pz
        const seenY = turn[3] * px + turn[4] * py + turn[5] * pz
        depositRingEnergy(ringEnergy, seenX, seenY, flare)
        depositRingEnergy(ringEnergy, seenX - seenY * flareSpread, seenY + seenX * flareSpread, flareSide)
        depositRingEnergy(ringEnergy, seenX + seenY * flareSpread, seenY - seenX * flareSpread, flareSide)
      }
      if (!spawnOrbiter(orbiters, i, size, eccentricity, inclination, equator, palette, spun ? spin : 0, ax, ay, az, mass) && slower !== 1) slowOrbiter(orbiters, i, slower)
      px = x[i]
      py = y[i]
      pz = z[i]
      climb = Math.sqrt(px * px + py * py + pz * pz)
      if (paired) secondClimb = Math.sqrt((px - secondX) * (px - secondX) + (py - secondY) * (py - secondY) + (pz - secondZ) * (pz - secondZ))
    } else {
      x[i] = px
      y[i] = py
      z[i] = pz
      vx[i] = ux
      vy[i] = uy
      vz[i] = uz
      age[i] += dt
    }

    // A new stretch begins where the star was drawn last; a star that has just appeared begins at itself
    const drawn = drawnX[i] === drawnX[i]
    if (fresh || !drawn) {
      fromX[i] = drawn ? drawnX[i] : px
      fromY[i] = drawn ? drawnY[i] : py
      fromZ[i] = drawn ? drawnZ[i] : pz
    }
    drawnX[i] = px
    drawnY[i] = py
    drawnZ[i] = pz
    const o = i * STRETCH_FLOATS
    row[o] = fromX[i]
    row[o + 1] = fromY[i]
    row[o + 2] = fromZ[i]
    row[o + 3] = dimmed
    row[o + 4] = px
    row[o + 5] = py
    row[o + 6] = pz
    // Its light climbs out of the well: (1 - rs / r)^2 of it by Redshift 1, none from inside the
    // Schwarzschild radius, and round a spinning hole the square of the rate of a clock that does not turn
    // against space there (kerrLapse), which its angle from the axis changes too; the second hole's well takes
    // its share the same way
    let left = 1
    if (light > 0) {
      if (spun) left = Math.pow(kerrLapse(climb * inMass, (px * ax + py * ay + pz * az) / climb, spin), light)
      else left = climb > mass ? Math.pow(1 - mass / climb, light) : 0
      if (paired) left *= secondClimb > secondRadius ? Math.pow(1 - secondRadius / secondClimb, light) : 0
    }
    row[o + 7] = opacity * left * (age[i] < fadeIn ? age[i] / fadeIn : 1)
    rowColors[o + 8] = color[i]
  }

  return count
}
