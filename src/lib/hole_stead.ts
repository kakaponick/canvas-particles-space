// What stands in the main hole's stead, a planet or a neutron star, in numbers: where its surface lies and
// what its mass is, and what of the scene goes by that mass. advance (scene.ts) works them out each frame
// and hands them on; they stand here, apart from it, so that Node can hold them as laws (scripts/laws/).
//
// Black Hole Size stays the unit of every length under either body: the shadow of a hole that size is still
// drawn under it, and its radius is the "shadow radius" the lengths here are in. What a body changes is the
// mass. A neutron star has the hole's, so the lens and the well round it are a hole's and only its surface
// is new. A planet has a share of its own (Planet Mass), and the laws of the main body take that share:
//
// - the lens: a ray passes a lighter body as it passes a hole that many times smaller, seen by the same
//   camera, so the camera stands that many times farther in the body's own Schwarzschild radii
//   (massCamera), and its Einstein ring is the one those rays draw (massEinstein), narrower by the root of
//   the mass from a camera far away;
// - the well: the sheet round a lighter body is the sheet round a hole that many times smaller, its depth
//   at its own throat kept, which is Well Width times the share (massWell);
// - the pull and the clocks: the field's step is handed the share (stepMass) and gives the main body's
//   laws the radius of the shadow a hole that heavy casts; the orbiting stars take the share itself, times
//   the share of the hole formed, as the step's radius has it (stepOrbiters). The reddening of the field's light still goes by the hole's (E11 of
//   docs/physics_plan.md).
//
// Lengths are in shadow radii unless a name says otherwise.
import { ringRatio, shadowAngle } from './lens_trace'
import { surfaceDepth } from './ray_image'
import { SHADOW_RADII } from './units'
import type { SimulationSettings } from './simulation_presets'

// The least share of the hole's mass the step is handed, and the least Well Width a planet's sheet is laid
// with: floors against a division by a shadow, and by a throat, of no size. Below them nothing shows
export const LEAST_MASS = 1e-6
export const LEAST_WELL = 1e-4

/** A planet's surface: Planet Surface, never inside the shadow it covers; 0 with no planet. */
export function planetRadius (planet: number, planetSurface: number) {
  return planet > 0 ? Math.max(planetSurface, 1) : 0
}

/**
 * Where a neutron star's rim is seen: Star Surface, a star from 1 up (the sheet's rule for its well), and a
 * star that is drawn is as wide as the shadow at least. 0 with no star.
 */
export function starRim (neutronSurface: number, neutronStar: number) {
  return neutronSurface >= 1 ? neutronSurface : neutronStar > 0 ? 1 : 0
}

/**
 * The radius of a neutron star's surface itself, for a rim seen `rim` from its middle: nearer than the rim,
 * since the rim is the ray that grazes the surface (surfaceDepth in ray_image.ts). 0 with no star.
 */
export function starRadius (rim: number) {
  return rim > 0 ? 1 / (surfaceDepth(rim) * SHADOW_RADII) : 0
}

/** The mass of what stands at the hole, as a share of the hole's: a planet's own, and 1 with none. */
export function bodyMass (planetAt: number, planetMass: number) {
  return planetAt > 0 ? Math.min(Math.max(planetMass, 0), 1) : 1
}

/**
 * The circle on the picture the title's dust is taken at: Event Horizon of the shadow's radii, or the rim of
 * what stands there as it is seen, a planet's surface or a neutron star's rim.
 */
export function captureCircle (horizonScale: number, planetAt: number, starRimAt: number) {
  return Math.max(horizonScale, planetAt, starRimAt)
}

/**
 * 1 / the distance of the lens's camera from a body of `mass` (a share of the hole's), in the body's own
 * Schwarzschild radii, for a camera `cameraU` from the hole in the hole's: the same place, counted in a
 * radius that many times smaller. 0 with no mass, where there is no lens.
 */
export function massCamera (cameraU: number, mass: number) {
  return cameraU * mass
}

// The ring of a lighter body as a share of the hole's, worked out again only when the camera or the mass
// changes: a planet that stands still costs nothing
let ringCamera = NaN
let ringMass = NaN
let ringShare = 1

/**
 * The Einstein radius of a body of `mass` (a share of the hole's) where the hole's is `ratio`, in the
 * hole's shadow radii, for the lens's camera at 1 / `cameraU` from the hole: the ring the rays of that mass
 * draw through that camera, where the ray aimed at it comes out straight behind the body. The camera's
 * picture is in tan(angle), so it is the hole's ring by the two rings' own tangents: narrower by the
 * root of the mass from far away, as a point mass's is. 0 with no mass, and the hole's own at 1.
 */
export function massEinstein (ratio: number, mass: number, cameraU: number) {
  if (!(mass > 0)) return 0
  if (mass >= 1 || !(cameraU > 0)) return ratio
  if (cameraU !== ringCamera || mass !== ringMass) {
    ringCamera = cameraU
    ringMass = mass
    const own = massCamera(cameraU, mass)
    ringShare = ringRatio(own) * Math.tan(shadowAngle(own)) / (ringRatio(cameraU) * Math.tan(shadowAngle(cameraU)))
  }
  return ratio * ringShare
}

/**
 * The Well Width the sheet is laid with under a body of `mass`: the knob times the share, the well of a hole
 * that many times smaller. Held above nothing, where the sheet lies flat; the hole's own keeps the knob's
 * floor.
 */
export function massWell (wellWidth: number, mass: number) {
  return Math.max(wellWidth * mass, mass < 1 ? LEAST_WELL : 0.01)
}

/** The share of the hole's mass the field's step is handed, held above nothing (LEAST_MASS). */
export function stepMass (mass: number) {
  return Math.max(mass, LEAST_MASS)
}

// What a frame lays of what stands in the hole's stead (Flown of scene.ts holds it): a planet's surface and a
// neutron star's rim and surface, in shadow radii, the body's share of the hole's mass, and the circle the
// title's dust is taken at, CSS pixels
export interface SteadLaid {
  planetAt: number
  starSeen: number
  starAt: number
  massShare: number
  captureRadius: number
}

/** Lays what stands in the stead of a hole whose shadow is `horizon` CSS pixels as it stands, into `laid`. */
export function layStead (laid: SteadLaid, state: SimulationSettings, horizon: number) {
  // A planet in the hole's stead (its surface in shadow radii, 0 = none) takes what reaches its surface
  const planetAt = planetRadius(state.planet, state.planetSurface)
  // So does a neutron star's: Star Surface is where its rim is seen, in shadow radii, a star from 1 up (the
  // sheet's rule), and a star that is drawn is as wide as the shadow at least. Its surface itself lies
  // nearer, at the radius whose grazing light is seen there (hole_stead.ts)
  const starSeen = starRim(state.neutronSurface, state.neutronStar)
  const starAt = starRadius(starSeen)
  // The mass of what stands in the hole's stead, as a share of the hole's: a planet has its own, Planet
  // Mass, and a neutron star the hole's. Black Hole Size stays the unit of every length; the mass alone
  // scales the pull, the lens and the well
  const massShare = bodyMass(planetAt, state.planetMass)
  const captureReach = captureCircle(state.horizonScale, planetAt, starSeen)
  const captureRadius = horizon * captureReach
  laid.planetAt = planetAt
  laid.starSeen = starSeen
  laid.starAt = starAt
  laid.massShare = massShare
  laid.captureRadius = captureRadius
}
