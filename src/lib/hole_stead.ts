// What stands in a hole's stead, a body of the list (Stands of star_system.ts) or, with no hole, the real Earth (earth.ts), in numbers: its surface,
// its mass, and what of the scene goes by that mass. advance (scene.ts) works them out each frame; here, apart from it, Node can hold them as
// laws (scripts/laws/).
//
// Black Hole Size stays the unit of every length under either body: a shadow of that size is still drawn under it, its
// radius the "shadow radius" here. A body changes the mass. One of the list has the hole's, so the lens and the well are
// a hole's and only its surface is new. An Earth that is the list's first row where no hole is has its row's Mass, which the main body's laws take:
// - lens: a ray passes a lighter body as a hole that many times smaller, seen by the same camera: the camera stands
//   that many times farther in the body's own Schwarzschild radii (massCamera), and the Einstein ring is those rays'
//   (massEinstein), narrower by the root of the mass from a camera far away
// - well: the sheet's is that of a hole that many times smaller, its depth at its own throat kept: Well Width times the
//   share (massWell)
// - pull, clocks and light: the field's step is handed the share (stepMass) and gives the main body's laws the radius
//   of the shadow a hole that heavy casts, so the field's light climbs out of that body's well and its disc's heat is
//   that of a disc round that mass; the orbiting stars take the share times the share of the hole formed, as the step's
//   radius has it (stepOrbiters)
//
// Lengths are in shadow radii unless a name says otherwise.
import { ringRatio, shadowAngle } from './lens_trace'
import { bodyInStead, isWorld } from './star_system'
import { CRITICAL_IMPACT, PHOTON_SPHERE, SHADOW_RADII } from './units'
import type { SimulationSettings } from './simulation_presets'

// Floors of the step's mass share and of a light body's Well Width, against dividing by a shadow or a throat of no size;
// nothing shows below them
export const LEAST_MASS = 1e-6
export const LEAST_WELL = 1e-4

/**
 * How deep the surface of a body in a hole's stead lies, r_s over its radius: `radius`, its Radius, in the main hole's shadow
 * radii, `size` its own hole's over the main one's. No deeper than the photon sphere.
 * A simplification, taken as recommended (the operator's standing word of 09.12.2026, 28.12.2026). What it leaves out: a body
 * smaller than 1.5 of its Schwarzschild radii, which is drawn and takes matter as one of 1.5. Where it stops holding: Radius
 * under 0.58 of its hole's. What nature's law would cost: nothing in time, and no body: nuclear matter holds up none under 1.41
 * (Lattimer and Prakash's bound by causality)
 */
export const steadDepth = (radius: number, size = 1) => Math.min(size / Math.max(radius * SHADOW_RADII, 1e-9), 1 / PHOTON_SPHERE)

/** Where the rim of a body `depth` deep is seen, in its hole's shadow radii: the ray that grazes the surface passes farther out than it lies */
export const steadRim = (depth: number) => depth > 0 ? 1 / (depth * Math.sqrt(1 - depth) * CRITICAL_IMPACT) : 0

/**
 * The circle the title's dust is taken at: Event Horizon of the shadow's radii, or the seen rim of what stands there
 */
export const captureCircle = (horizonScale: number, starRimAt: number) => Math.max(horizonScale, starRimAt)

/**
 * 1 / the lens camera's distance from a body of `mass` (a share of the hole's), in the body's own Schwarzschild radii;
 * `cameraU` is the same for the hole. 0 with no mass: no lens
 */
export function massCamera (cameraU: number, mass: number) {
  return cameraU * mass
}

// Cached: a lighter body's ring as a share of the hole's; one standing still costs nothing
let ringCamera = NaN
let ringMass = NaN
let ringShare = 1

/**
 * Einstein radius, in the hole's shadow radii, of a body of `mass` (a share of the hole's) where the hole's is `ratio`,
 * the lens camera 1 / `cameraU` from the hole: where a ray comes out straight behind the body. The picture is in
 * tan(angle), so the hole's ring is scaled by the two rings' tangents: from far away narrower by the root of the mass,
 * as a point mass's. 0 with no mass, `ratio` at 1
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
 * Well Width under a body of `mass`: the knob times the share, held above 0, where the sheet lies flat; the hole's own
 * keeps the knob's floor
 */
export function massWell (wellWidth: number, mass: number) {
  return Math.max(wellWidth * mass, mass < 1 ? LEAST_WELL : 0.01)
}

/** The step's mass share, floored (LEAST_MASS) */
export function stepMass (mass: number) {
  return Math.max(mass, LEAST_MASS)
}

// What a frame lays of the hole's stead (Flown of scene.ts holds it): the surface of an Earth at the centre (planetAt), the rim (starSeen) and the
// surface (starAt) of a body of the list there in shadow radii, the same rim where the body is a world, no star (worldAt), whose
// face the sheet's lines are kept off, and the surface of one in the second hole's stead (secondAt) in that hole's; massShare of the hole's, and as the step is handed it (stepMass); captureRadius, the
// title dust's circle, CSS pixels
export interface SteadLaid {
  planetAt: number
  starSeen: number
  starAt: number
  worldAt: number
  secondAt: number
  massShare: number
  stepShare: number
  captureRadius: number
}

/** Lays the stead of a hole whose shadow now is `horizon` CSS pixels into `laid`, or the Earth's, where it is the main body */
export function layStead (laid: SteadLaid, state: SimulationSettings, horizon: number, earth: { central: boolean, mass: number, takes: number }) {
  if (earth.central) {
    laid.planetAt = earth.takes
    laid.starSeen = 0
    laid.starAt = 0
    laid.worldAt = 0
    laid.secondAt = 0
    laid.massShare = earth.mass
    laid.stepShare = earth.mass
    laid.captureRadius = horizon * earth.takes
    return
  }
  // A body of the list there takes what reaches its surface
  const body = bodyInStead(state.starSystem, 'main')
  const depth = body ? steadDepth(body.radius) : 0
  const starSeen = steadRim(depth)
  const starAt = depth > 0 ? 1 / (depth * SHADOW_RADII) : 0
  const second = state.companionSize > 0 ? bodyInStead(state.starSystem, 'second') : null
  laid.planetAt = 0
  laid.starSeen = starSeen
  laid.starAt = starAt
  laid.worldAt = body && isWorld(body) ? Math.max(starSeen, 1) : 0
  laid.secondAt = second ? 1 / (steadDepth(second.radius, state.companionSize) * SHADOW_RADII) : 0
  // It keeps the hole's mass
  laid.massShare = 1
  laid.stepShare = 1
  laid.captureRadius = horizon * captureCircle(state.horizonScale, starSeen)
}
