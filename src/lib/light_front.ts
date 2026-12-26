// The flash of Light Front (gridFront) on the space sheet: light from a flash near a Schwarzschild hole.
// - For light a static hole is a medium: in isotropic coordinates space is conformally flat, light keeps to Fermat's
//   principle with the index n(ρ) = (1 + rs / 4ρ)³ / (1 - rs / 4ρ), and its coordinate time is the optical path t = ∫ n
//   dl. Far off n is 1 and a run of L radii is L radii.
// - Lengths in the medium are in throat radii: the critical impact parameter, 3√3 / 2 rs, is the shadow's radius, the
//   throat, so rs is 2 / (3√3) of one and the horizon stands at rs / 4.
// - The sheet's plane is not the isotropic plane: it shows a place of the medium where light whose nearest approach is
//   that place is seen (the sheet's measure, below).
// - The first light's arrival T solves the eikonal equation |∇T| = n, T = 0 at the flash, by fast marching, once each
//   time the flash's distance from the hole changes, never per frame. It bends round the hole, lags by the Shapiro
//   delay on rays passing near, and closes behind it from both sides, meeting on the flash-hole line in a cusp, the
//   start of the Einstein ring's caustic.
// - The field depends on the flash's distance alone and turns with its direction: it is solved in the hole's frame, the
//   flash on the first axis, on a polar grid mirrored across that axis (angles 0 to π from the flash's side, radii even
//   in their logarithm, closest where light bends). In (u = ln ρ, θ) the metric ρ² (du² + dθ²) is conformal, so T_u² +
//   T_θ² = (ρ n)²: the plain march on an even grid, second order where two known nodes stand in a row (Sethian 1999).
// - Factored eikonal (Fomel, Luo and Zhao 2009): T is the straight way from the flash in the flash's own index, exact
//   with its slopes, plus τ, and the upwind differences are τ's alone. That way is light's whole path in an even
//   medium, so the cone round the flash and the run across a far sheet carry no grid error (on T itself it grows with
//   the run: at a flash 1 556 radii out, 5 radii early beside it and a radius late past the hole); only the hole's part
//   errs. Along rays of every impact parameter, in and out, the first light stands within 0.003 radii of the ray
//   followed directly for a flash 60 radii out or nearer, within 0.04 for one as far as Front Place sets it
//   (scripts/laws/light_front.mjs holds 0.05).
// - The nodes round the flash are set by the straight way, along which the index is averaged.
// - scripts/light_front_check.mjs checks the field against rays traced through the medium.
// - The renderer gets the delay, T less the straight distance in the medium, in throat radii: small and smooth, so a
//   half float holds it and linear filtering reads it between the nodes. The grid vertex shader finds a sheet's place
//   in the medium (mediumRadius) and adds the straight distance back, worked out exactly.
import { kerrSheetNearest, kerrSheetSeen } from './sheet_kerr'
import { solveKerrField } from './sheet_light'
import { PHOTON_SPHERE, SHADOW_RADII } from './units'

// The field's nodes: angles from the flash's side over 0..π, radii out from the innermost. The time of a solve limits
// them (light_front_check.mjs prints both)
export const FRONT_FIELD_ANGLES = 112
export const FRONT_FIELD_RADII = 192
// Texture rows: the medium's half circle takes the first FRONT_FIELD_ANGLES, the whole circle of the sheet round a spin
// (solveKerrField, sheet_light.ts) all
export const FRONT_FIELD_ROWS = 2 * FRONT_FIELD_ANGLES

// The Schwarzschild radius in throat radii, and the horizon's isotropic radius
export const FRONT_RS = 1 / SHADOW_RADII
const HORIZON = FRONT_RS / 4

// Photon sphere's isotropic radius, throat radii: ρ = (r - rs / 2 + sqrt(r (r - rs))) / 2 at r = 1.5 rs, rs (2 + √3) /
// 4 = 0.359
export const SPHERE_RHO = FRONT_RS * (PHOTON_SPHERE - 0.5 + Math.sqrt(PHOTON_SPHERE * (PHOTON_SPHERE - 1))) / 2

// Innermost radius solved, throat radii, inside the photon sphere: no ray from outside turns back out there, so nothing
// of the sheet is reached through what lies within, a consequence of the law. Under SPHERE_RHO (0.359) by a margin the
// solve's grid needs
const FIELD_FLOOR = 0.3

// The flash's nodes set by the straight way lie within this many nodes' spacings: far enough out for the march's
// second-order steps to start from the cone's shape, near enough that the light's bend there is far below the band's
// width
const SOURCE_NODES = 4

// A delay for a place no light reaches, which a half float still holds
export const FRONT_UNREACHED = 10000

// The index of the hole's medium at an isotropic radius, in throat radii
export function frontIndex (rho: number): number {
  const q = HORIZON / rho
  return (1 + q) * (1 + q) * (1 + q) / (1 - q)
}

/**
 * ∫ n dρ: light's time straight along a radius from `near` to `far`, throat radii outside the horizon. With q = rs /
 * 4ρ, n = -q² + 4q + 1 + 8q² / (1 - q), so n dρ is the change of rs / 4 (q - 4 ln q + 1 / q + 8 ln(1 - q)); far off
 * that is the way plus rs ln(far / near), Shapiro's delay
 */
export function radialRun (near: number, far: number): number {
  const at = (rho: number) => {
    const q = HORIZON / rho
    return HORIZON * (q - 4 * Math.log(q) + 1 / q + 8 * Math.log(1 - q))
  }
  return at(far) - at(near)
}

// The sheet's measure: the sheet stands where light passing the hole is seen. What lies r from the hole (areal radius,
// r = ρ (1 + rs / 4ρ)²) is drawn at the impact parameter of light whose nearest approach is r, b = r / sqrt(1 - rs /
// r), where the step draws matter (sheetSpot in step_sheet.ts). In the medium's terms that is ρ n(ρ): a ray keeps ρ n
// sin ψ, its impact parameter, and at its nearest approach runs across the radius.
// - A place of the medium is laid n times farther from the hole: light running round the hole crosses the sheet's plane
//   as fast as light far away, light running toward or away from it more slowly, not at all at the throat.
// - ρ n is least at the photon sphere, the throat's radius, 1: within it no light turns back, the sheet has no place,
//   and what is there stands at the well's bottom, the throat, as matter does.
// - Round a hole spinning at `spin` along the sheet's normal the sheet is Kerr's equator, measured by the impact
//   parameter of light going round with the spin (kerrSheetSeen, sheet_kerr.ts): a place of the medium is laid where
//   matter as far from the hole stands, at its areal radius r.
// - At the real strength the light round a spin runs in Kerr's equator itself (sheet_light.ts), its field laid on the
//   sheet's own places over the whole circle, since light going round with the spin and against it part.
// - A hole whose pull on light is drawn stronger than life (Light Strength), the textbook's picture, keeps
//   Schwarzschild's medium round a spin too, laid by Kerr's measure, so the light its photon sphere takes stands
//   outside the throat, at kerrSheetSeen(1.5 r_s): 0.781 of the round throat's radius at a spin of 0.9 and 0.770 at
//   0.998, the throat 0.547 and 0.406.
// - A field that ends at a zone is laid on the sheet's own plane instead (LightMedium, below).

/** Where the sheet shows a place of the medium `rho` from the hole, both in throat radii: ρ n(ρ), the throat for a place within the photon sphere; round a hole spinning at `spin` along the sheet's normal where matter at its areal radius stands */
export function sheetRadius (rho: number, spin = 0): number {
  const held = Math.max(rho, SPHERE_RHO)
  if (spin > 0) return kerrSheetSeen(held * (1 + FRONT_RS / (4 * held)) ** 2 * SHADOW_RADII, spin)
  return held * frontIndex(held)
}

/**
 * sheetRadius the other way, both in throat radii: the photon sphere for the throat and for what the sheet draws within
 * it. Light seen at b comes nearest at r, the largest root of r³ = b² (r - rs): rs / r = x / (3 cos(acos(-x) / 3)) with
 * x = 1 / b (dent in sheet_glsl.ts), and ρ follows from r = ρ (1 + rs / 4ρ)²
 */
export function mediumRadius (seen: number, spin = 0): number {
  let r: number
  if (spin > 0) {
    const nearest = kerrSheetNearest(seen, spin)
    if (!(nearest > PHOTON_SPHERE)) return SPHERE_RHO
    r = nearest * FRONT_RS
  } else {
    if (!(seen > 1)) return SPHERE_RHO
    const x = 1 / seen
    r = FRONT_RS * 3 * Math.cos(Math.acos(-x) / 3) / x
  }
  return 0.5 * (r - 0.5 * FRONT_RS + Math.sqrt(r * (r - FRONT_RS)))
}

// GLSL twins of sheetRadius and mediumRadius, held by the mirror rows of those names, for the photon program (lays
// light on the sheet) and the grid's (finds a place of the sheet in the medium). Radii in throat radii
export const MEASURE_GLSL = `  // The sheet's measure for light (light_front.ts): where the sheet shows a place of the medium "rho" from
  // sheetRadius of light_front.ts: a place of the medium "rho" from the hole shows at rho n(rho), the throat within the
  // photon sphere; round a hole spinning at "spin" along the sheet's normal, where matter at its areal radius stands
  // (kerrSheetSeen)
  float sheetRadius (float rho, float spin) {
    float held = max(rho, ${SPHERE_RHO});
    float q = ${HORIZON} / held;
    if (spin > 0.0) return kerrSheetSeen(held * (1.0 + q) * (1.0 + q) * ${SHADOW_RADII}, spin);
    return held * (1.0 + q) * (1.0 + q) * (1.0 + q) / (1.0 - q);
  }

  // and the place of the medium the sheet shows "seen" from the hole: the photon sphere for the throat and
  // for what the sheet draws within it
  float mediumRadius (float seen, float spin) {
    float r;
    if (spin > 0.0) {
      float nearest = kerrSheetNearest(seen, spin);
      if (nearest <= ${PHOTON_SPHERE.toFixed(1)}) return ${SPHERE_RHO};
      r = nearest * ${FRONT_RS};
    } else {
      float x = 1.0 / max(seen, 1.0);
      r = ${FRONT_RS} * 3.0 * cos(acos(-x) / 3.0) / x;
    }
    return 0.5 * (r - ${0.5 * FRONT_RS} + sqrt(max(r * (r - ${FRONT_RS}), 0.0)));
  }
`

// The index all light on the sheet runs in (Light Front, the photons, Light Path).
// - `strength` makes the hole's excess over 1 that many times stronger (1: the real hole; above, light drawn larger
//   than life, as the textbook draws it).
// - `zone` (throat radii, 0: none): the index eases to nothing over its outer tenth, so outside it light runs free.
// - `even` (0 to 1, with a zone) spreads that share of the slowing evenly across the zone, at the excess the hole has
//   halfway out: light slows as soon as it enters, as through the textbook's ball of glass.
// - `out` gets n and n'(ρ) / n, what a ray's equation reads (photons.ts, sheet_marks.ts).
// - ZONE_EASE, the outer share eased over, is held by precision: a zone's edge is a step of the index, whose slope a
//   ray's equation reads and no march can take; over a tenth the slope stays within what a ray's steps resolve.
// - ZONE_EVEN_AT is `even`'s unit: the share of the zone whose excess `even` spreads
export const ZONE_EASE = 0.1
export const ZONE_EVEN_AT = 0.5
export function zoneIndexSlope (rho: number, strength: number, zone: number, even: number, out: Float64Array) {
  const u = HORIZON / rho
  const own = (1 + u) * (1 + u) * (1 + u) / (1 - u)
  // dn/dρ of the hole's own index, -(u / ρ) (1 + u)² (4 - 2u) / (1 - u)²
  const ownSlope = -own * (u / rho) * (4 - 2 * u) / ((1 + u) * (1 - u))
  let excess = own - 1
  if (!(zone > 0)) {
    out[0] = 1 + strength * excess
    out[1] = strength * ownSlope / out[0]
    return
  }
  let excessSlope = ownSlope
  if (even > 0) {
    excess += even * (frontIndex(ZONE_EVEN_AT * zone) - 1 - excess)
    excessSlope *= 1 - even
  }
  const share = Math.min(Math.max((rho - (1 - ZONE_EASE) * zone) / (ZONE_EASE * zone), 0), 1)
  const kept = 1 - share * share * (3 - 2 * share)
  const keptSlope = share > 0 && share < 1 ? -6 * share * (1 - share) / (ZONE_EASE * zone) : 0
  out[0] = 1 + strength * excess * kept
  out[1] = strength * (excessSlope * kept + excess * keptSlope) / out[0]
}

const indexAt = new Float64Array(2)
export function zoneIndex (rho: number, strength: number, zone: number, even = 0): number {
  zoneIndexSlope(rho, strength, zone, even, indexAt)
  return indexAt[0]
}

// The medium all light on the sheet runs through, one for Light Front's field, the flash's photons and Light Path, made
// by the scene each frame (advance) and handed to the three, so they never part. Where the sheet shows a place of it:
// - The hole's own field, however strong (no zone): by the sheet's measure (sheetRadius), where matter as far from the
//   hole stands, Kerr's measure round a spin.
// - A field that ends at a zone is the textbook's glass ball in flat space, and the sheet is that flat space: a place
//   stands at its own radius. Neither index's measure works there. The hole's own, ρ n(ρ), is no measure of flat space
//   (beyond the zone it lays a straight ray as a curve, every place r_s farther out), and the zone's, ρ n_zone(ρ),
//   folds where the field eases out (it falls along the outer tenth for a zone under about 4 radii at strength 1, two
//   places at one radius). So light inside the zone stands nearer the hole than matter as far, as the textbook draws
//   it; agreed by the operator's standing word (09.12.2026) on 11.12.2026.
// - Round a spin at the real strength with no zone and no star (`mediumKerr`) the light is Kerr's in its equator
//   (sheet_light.ts), on the sheet's own places; otherwise it keeps the static hole's medium.
export interface LightMedium {
  // How many times the hole's excess index over 1, at least 1
  strength: number
  // Where the field ends, in throat radii (0: it reaches everywhere)
  zone: number
  // The share of the zone's slowing spread evenly across it
  even: number
  // A star's surface on the sheet, in throat radii (0: a hole)
  star: number
  // The main hole's spin along the sheet's normal, above 0 turning the plane's first direction toward its
  // second (GridSettings.spin times its spinSense); the measure reads its size
  spin: number
}

export function createLightMedium (): LightMedium {
  return { strength: 1, zone: 0, even: 0, star: 0, spin: 0 }
}

export function copyMedium (to: LightMedium, from: LightMedium) {
  to.strength = from.strength
  to.zone = from.zone
  to.even = from.even
  to.star = from.star
  to.spin = from.spin
}

/** Whether two media bend light alike but for the spin, which a trace follows at once (followFlash) */
export function sameField (a: LightMedium, b: LightMedium): boolean {
  return a.strength === b.strength && a.zone === b.zone && a.even === b.even && a.star === b.star
}

// A ray's slopes in `medium` at (x, y, px, py) into `k` from `slot` on: dx/dt = p / n², dp/dt = (n' / n) x / ρ
// in coordinate time, its index read into `index`
function raySlope (medium: LightMedium, index: Float64Array, k: Float64Array, x: number, y: number, px: number, py: number, slot: number) {
  const rho = Math.sqrt(x * x + y * y)
  zoneIndexSlope(rho, medium.strength, medium.zone, medium.even, index)
  const n = index[0]
  const pull = index[1] / rho
  k[slot] = px / (n * n)
  k[slot + 1] = py / (n * n)
  k[slot + 2] = pull * x
  k[slot + 3] = pull * y
}

/**
 * One RK4 step of h in coordinate time through `medium`, for all the light on the sheet, the flash's photons
 * (photons.ts) and Light Path (sheet_marks.ts): moves `ray`, its (x, y, px, py). `index` (two numbers) and `k`
 * (sixteen, a step's four slopes) are the caller's scratch, so a frame allocates nothing; `index` is left at the last
 * slope's. The caller then holds |p| = n (rayHold), or takes the ray at its floor first
 */
export function rayStep (medium: LightMedium, ray: Float64Array, h: number, index: Float64Array, k: Float64Array) {
  const x = ray[0]
  const y = ray[1]
  const px = ray[2]
  const py = ray[3]
  raySlope(medium, index, k, x, y, px, py, 0)
  raySlope(medium, index, k, x + 0.5 * h * k[0], y + 0.5 * h * k[1], px + 0.5 * h * k[2], py + 0.5 * h * k[3], 4)
  raySlope(medium, index, k, x + 0.5 * h * k[4], y + 0.5 * h * k[5], px + 0.5 * h * k[6], py + 0.5 * h * k[7], 8)
  raySlope(medium, index, k, x + h * k[8], y + h * k[9], px + h * k[10], py + h * k[11], 12)
  ray[0] = x + h / 6 * (k[0] + 2 * k[4] + 2 * k[8] + k[12])
  ray[1] = y + h / 6 * (k[1] + 2 * k[5] + 2 * k[9] + k[13])
  ray[2] = px + h / 6 * (k[2] + 2 * k[6] + 2 * k[10] + k[14])
  ray[3] = py + h / 6 * (k[3] + 2 * k[7] + 2 * k[11] + k[15])
}

/** The ray's own law keeps |p| = n: `ray`'s momentum set back to n at `rho`, so the steps' small errors do not add up */
export function rayHold (medium: LightMedium, ray: Float64Array, rho: number, index: Float64Array) {
  zoneIndexSlope(rho, medium.strength, medium.zone, medium.even, index)
  const fix = index[0] / Math.sqrt(ray[2] * ray[2] + ray[3] * ray[3])
  ray[2] *= fix
  ray[3] *= fix
}

/** Whether the light of `medium` is Kerr's in the equator (sheet_light.ts) */
export function mediumKerr (medium: LightMedium): boolean {
  return medium.spin !== 0 && medium.strength === 1 && !(medium.zone > 0) && !(medium.star >= 1)
}

/** Whether the sheet is the medium's own plane, a place of it standing at its own radius: a field that ends at a zone */
export function mediumFlat (medium: LightMedium): boolean {
  return medium.zone > 0
}

/** The radius in the medium of a place of the sheet `seen` throat radii from the hole (not for mediumKerr's light, which runs on the sheet) */
export function mediumIn (medium: LightMedium, seen: number): number {
  return mediumFlat(medium) ? seen : mediumRadius(seen, Math.abs(medium.spin))
}

/** Where the sheet shows a place of the medium `rho` throat radii from the hole: mediumIn the other way */
export function mediumOut (medium: LightMedium, rho: number): number {
  return mediumFlat(medium) ? rho : sheetRadius(rho, Math.abs(medium.spin))
}

/**
 * The radius in the medium that takes the light reaching it: the throat's rim, or a star's surface standing
 * outside it, found in the medium. Laid by the sheet's measure the rim is the photon sphere, from which no
 * light falling in returns; on a zone's flat plane it is the rim's own radius
 */
export function mediumFloor (medium: LightMedium): number {
  const star = medium.star >= 1 ? medium.star : 0
  if (mediumFlat(medium)) return Math.max(star, 1)
  return star > 0 ? Math.max(mediumRadius(star, Math.abs(medium.spin)), SPHERE_RHO) : SPHERE_RHO
}

// Simpson's intervals for mediumRun, even in ln ρ, where the index is smooth, its zone's ease and all: 256 hold the run
// to well under a tick of the photons' clock
const RUN_INTERVALS = 256

/** ∫ n dρ: light's time straight down a radius of `medium` from `rho` throat radii to its floor */
export function mediumRun (medium: LightMedium, rho: number): number {
  const floor = mediumFloor(medium)
  if (!(rho > floor)) return 0
  if (medium.strength === 1 && !(medium.zone > 0)) return radialRun(floor, rho)
  const from = Math.log(floor)
  const step = (Math.log(rho) - from) / RUN_INTERVALS
  let sum = 0
  for (let i = 0; i <= RUN_INTERVALS; i++) {
    const at = Math.exp(from + i * step)
    const weight = i === 0 || i === RUN_INTERVALS ? 1 : i % 2 ? 4 : 2
    sum += weight * at * zoneIndex(at, medium.strength, medium.zone, medium.even)
  }
  return sum * step / 3
}

export interface FrontField {
  // Arrival less the straight distance from the flash, throat radii: a row of FRONT_FIELD_RADII per angle, from the
  // flash's side (0) to the far side (π). Round a spin (turn 1) the radii and the straight way are the sheet's, twice
  // as many rows, -π to π, above 0 the way the spin turns
  readonly delay: Float32Array
  // 0 for the medium's field, 1 for the sheet's round a spin
  turn: number
  // What its radii are measured from: 0, or round a spin KERR_FIELD_FROM of the throat's rim (sheet_light.ts)
  shift: number
  // ln of the innermost and outermost radius solved, in throat radii
  inner: number
  outer: number
  // The flash's distance from the hole the field was solved for, in throat radii; 0 while none is solved
  flash: number
  // Solves for a flash `flash` throat radii from the hole, out to `reach` and in to `floor` (a star's surface, which
  // takes the light meeting it; FIELD_FLOOR at least), in zoneIndex's index for `strength`, `zone` and `even` (1, 0 and
  // 0: the real hole). False, with no field, unless the flash is more than 5% outside the floor. Every radius is the
  // medium's
  solve: (flash: number, reach: number, floor: number, strength?: number, zone?: number, even?: number) => boolean
  // solve for what is set on the sheet, every radius the sheet's, as the grid's shader reads it: on the medium's nodes,
  // each for the place of the sheet the measure shows it at, in `medium` (LightMedium), the one the photons and Light
  // Path run in. False for a flash at the floor or within it, which takes its light.
  // - The hole's own field, however strong, is solved in the medium, from the place of it the sheet shows at the flash.
  // - A field ending at a zone is the textbook's, with flat space beyond it, the sheet's own plane (mediumFlat): solved
  //   on that plane as it is and handed over on the medium's nodes, each holding the arrival at its place of the sheet
  //   less the straight way to it in the medium.
  // - Round a spin along the sheet's normal the measure is Kerr's (sheetRadius), and the hole's own field at its real
  //   strength is Kerr's equator's, solved on the sheet by its rays (solveKerrField): turn 1
  solveSheet: (flash: number, reach: number, medium: LightMedium) => boolean
  // For checks: the arrival at (x, y) from the hole, throat radii, the flash on the first axis, read between the nodes
  // as the shader reads it. A place of the medium; round a spin (turn 1) of the sheet, the spin turning the first axis
  // toward the second
  arrival: (x: number, y: number) => number
}

// A field of the size the renderer uploads; a check may ask for another
export function createFrontField (radii = FRONT_FIELD_RADII, angles = FRONT_FIELD_ANGLES): FrontField {
  const count = radii * angles
  const delay = new Float32Array(count * 2)
  // A field solved on the sheet's plane while it is read again at the medium's nodes (solveSheet)
  const laid = new Float32Array(count)
  // The march's own: arrival times and each node's state (0 far, 1 trial, 2 known); a heap of the trial
  // nodes by time, and where each sits in it
  const time = new Float64Array(count)
  const state = new Uint8Array(count)
  const heap = new Int32Array(count)
  const place = new Int32Array(count)
  let heapSize = 0
  // The straight way at each node in the flash's own index and its slopes along u and θ, exact: only τ = T less it is
  // differenced
  const way = new Float64Array(count)
  const wayU = new Float64Array(count)
  const wayT = new Float64Array(count)
  // slowness is ρ n
  const radius = new Float64Array(radii)
  const slowness = new Float64Array(radii)
  const cosine = new Float64Array(angles)
  const sine = new Float64Array(angles)
  const angleStep = Math.PI / (angles - 1)
  for (let j = 0; j < angles; j++) {
    cosine[j] = Math.cos(j * angleStep)
    sine[j] = Math.sin(j * angleStep)
  }
  let logStep = 1
  // solveKerrField's ends of the field round a spin: ln of its innermost and outermost radius, and its shift
  const kerrEnds = new Float64Array(3)

  function rise (at: number) {
    const node = heap[at]
    const key = time[node]
    while (at > 0) {
      const up = (at - 1) >> 1
      const above = heap[up]
      if (time[above] <= key) break
      heap[at] = above
      place[above] = at
      at = up
    }
    heap[at] = node
    place[node] = at
  }

  function take (): number {
    const top = heap[0]
    heapSize--
    if (heapSize > 0) {
      const node = heap[heapSize]
      const key = time[node]
      let at = 0
      for (;;) {
        let child = 2 * at + 1
        if (child >= heapSize) break
        if (child + 1 < heapSize && time[heap[child + 1]] < time[heap[child]]) child++
        if (time[heap[child]] >= key) break
        heap[at] = heap[child]
        place[heap[at]] = at
        at = child
      }
      heap[at] = node
      place[node] = at
    }
    place[top] = -1
    return top
  }

  // An angle's row, mirrored at 0 and π: a row past either is the one as far inside
  function mirrored (j: number): number {
    if (j < 0) return -j
    if (j > angles - 1) return 2 * (angles - 1) - j
    return j
  }

  // The arrival at node (i, j) from its known neighbours. On each axis the upwind neighbour is the known one with the
  // earlier arrival (between equals, the one with a second known node beyond it, which gives a second-order difference:
  // (3τ - 4τ1 + τ2) / 2h is a first-order one toward (4τ1 - τ2) / 3 over 2h / 3). With T = way + τ and τ differenced
  // toward that neighbour on each axis, T_u = p - s (τ - a) / h and T_θ = q - s' (τ - b) / k, p and q the straight
  // way's slopes, s, s' the neighbours' sides (-1 below, 1 above): T_u² + T_θ² = m² with both axes when the root's
  // slopes run away from both neighbours. Else one axis with T's slope across it nothing (T_u = -s m), as the plain
  // march takes it, whichever gives the earlier time: light then runs along that axis, a time so found is never earlier
  // than light's, and a later update from both axes can only lower it. Taking the straight way's slope across instead
  // is no such bound where light has bent from the straight way (behind the hole, beside the flash), and the march
  // keeps those early times: 0.2 to 1 radius early round a flash 10 radii out, at any grid
  function update (i: number, j: number) {
    const node = j * radii + i
    const row = j * radii
    let nearU = Infinity
    let tauU = 0
    let stepU = logStep
    let sideU = 0
    for (let side = -1; side <= 1; side += 2) {
      const one = i + side
      if (one < 0 || one > radii - 1 || state[row + one] !== 2) continue
      const t1 = time[row + one]
      const two = i + 2 * side
      let tau = t1 - way[row + one]
      let step = logStep
      if (two >= 0 && two <= radii - 1 && state[row + two] === 2 && time[row + two] <= t1) {
        tau = (4 * tau - (time[row + two] - way[row + two])) / 3
        step = logStep * 2 / 3
      }
      if (t1 < nearU || (t1 === nearU && step < stepU)) {
        nearU = t1
        tauU = tau
        stepU = step
        sideU = side
      }
    }
    let nearT = Infinity
    let tauT = 0
    let stepT = angleStep
    let sideT = 0
    for (let side = -1; side <= 1; side += 2) {
      const one = mirrored(j + side) * radii + i
      if (state[one] !== 2) continue
      const t1 = time[one]
      const two = mirrored(j + 2 * side) * radii + i
      let tau = t1 - way[one]
      let step = angleStep
      if (state[two] === 2 && time[two] <= t1) {
        tau = (4 * tau - (time[two] - way[two])) / 3
        step = angleStep * 2 / 3
      }
      if (t1 < nearT || (t1 === nearT && step < stepT)) {
        nearT = t1
        tauT = tau
        stepT = step
        sideT = side
      }
    }
    const m = slowness[i]
    const p = wayU[node]
    const q = wayT[node]
    let arrival = Infinity
    if (nearU < Infinity && nearT < Infinity) {
      const au = -sideU / stepU
      const at = -sideT / stepT
      const pu = p - au * tauU
      const pt = q - at * tauT
      const a = au * au + at * at
      const b = au * pu + at * pt
      const c = pu * pu + pt * pt - m * m
      const square = b * b - a * c
      if (square >= 0) {
        const tau = (-b + Math.sqrt(square)) / a
        if ((pu + au * tau) * sideU <= 0 && (pt + at * tau) * sideT <= 0) arrival = way[node] + tau
      }
    }
    if (arrival === Infinity) {
      if (nearU < Infinity) arrival = way[node] + tauU + stepU * (m + sideU * p)
      if (nearT < Infinity) arrival = Math.min(arrival, way[node] + tauT + stepT * (m + sideT * q))
    }
    if (!(arrival < time[node])) return
    time[node] = arrival
    if (state[node] === 0) {
      state[node] = 1
      heap[heapSize] = node
      heapSize++
      rise(heapSize - 1)
    } else {
      rise(place[node])
    }
  }

  function settle (node: number) {
    state[node] = 2
    const i = node % radii
    const j = (node - i) / radii
    if (i > 0 && state[node - 1] !== 2) update(i - 1, j)
    if (i < radii - 1 && state[node + 1] !== 2) update(i + 1, j)
    if (j > 0 && state[node - radii] !== 2) update(i, j - 1)
    if (j < angles - 1 && state[node + radii] !== 2) update(i, j + 1)
  }

  const field: FrontField = {
    delay,
    turn: 0,
    shift: 0,
    inner: 0,
    outer: 1,
    flash: 0,
    solve (flash, reach, floor, strength = 1, zone = 0, even = 0) {
      const index = (rho: number) => zoneIndex(rho, strength, zone, even)
      const innermost = Math.max(floor, FIELD_FLOOR)
      field.flash = 0
      field.turn = 0
      field.shift = 0
      if (!(flash > innermost * 1.05)) return false
      const inner = Math.log(innermost)
      const outer = Math.log(Math.max(reach, flash * 1.25, innermost * 2))
      logStep = (outer - inner) / (radii - 1)
      for (let i = 0; i < radii; i++) {
        const rho = Math.exp(inner + i * logStep)
        radius[i] = rho
        slowness[i] = rho * index(rho)
      }
      // The flash's nodes, set by the straight way: the index's mean along it, the ends and the middle by
      // Simpson's rule
      const flashIndex = index(flash)
      const near = SOURCE_NODES * flash * Math.max(logStep, angleStep)
      heapSize = 0
      for (let j = 0; j < angles; j++) {
        for (let i = 0; i < radii; i++) {
          const node = j * radii + i
          const rho = radius[i]
          const straight = Math.sqrt(Math.max(rho * rho + flash * flash - 2 * rho * flash * cosine[j], 0))
          // The straight way in the flash's index and its slopes: ρ ∂/∂ρ and ∂/∂θ of it
          const along = straight > 0 ? flashIndex * rho / straight : 0
          way[node] = flashIndex * straight
          wayU[node] = along * (rho - flash * cosine[j])
          wayT[node] = along * flash * sine[j]
          place[node] = -1
          if (straight <= near) {
            const middle = Math.hypot(0.5 * (rho * cosine[j] + flash), 0.5 * rho * sine[j])
            time[node] = straight * (flashIndex + 4 * index(middle) + index(rho)) / 6
            state[node] = 2
          } else {
            time[node] = Infinity
            state[node] = 0
          }
        }
      }
      for (let node = 0; node < count; node++) {
        if (state[node] === 2) settle(node)
      }
      while (heapSize > 0) settle(take())
      for (let j = 0; j < angles; j++) {
        for (let i = 0; i < radii; i++) {
          const node = j * radii + i
          const rho = radius[i]
          const straight = Math.sqrt(Math.max(rho * rho + flash * flash - 2 * rho * flash * cosine[j], 0))
          const arrival = time[node]
          delay[node] = arrival < Infinity ? Math.min(arrival - straight, FRONT_UNREACHED) : FRONT_UNREACHED
        }
      }
      field.inner = inner
      field.outer = outer
      field.flash = flash
      return true
    },
    solveSheet (flash, reach, medium) {
      field.flash = 0
      field.turn = 0
      field.shift = 0
      const spin = Math.abs(medium.spin)
      const floor = mediumFloor(medium)
      if (mediumKerr(medium)) {
        if (!solveKerrField(delay, radii, 2 * angles, flash, reach, spin, FRONT_UNREACHED, kerrEnds)) return false
        field.inner = kerrEnds[0]
        field.outer = kerrEnds[1]
        logStep = (field.outer - field.inner) / (radii - 1)
        field.flash = flash
        field.turn = 1
        field.shift = kerrEnds[2]
        return true
      }
      if (!(flash > 1) && !(spin > 0)) return false
      // 0 for a hole: solve clamps to FIELD_FLOOR, within the photon sphere, from which no light returns
      if (!mediumFlat(medium)) return field.solve(mediumRadius(flash, spin), mediumRadius(reach, spin), medium.star >= 1 ? floor : 0, medium.strength)
      if (!field.solve(flash, reach, floor, medium.strength, medium.zone, medium.even)) return false
      // The plane's field, read at the place of the sheet each node of the medium stands for
      const flashIn = mediumRadius(flash, spin)
      const innermost = Math.exp(field.inner)
      const inner = Math.log(mediumRadius(innermost, spin))
      const outer = Math.log(mediumRadius(Math.exp(field.outer), spin))
      const step = (outer - inner) / (radii - 1)
      for (let i = 0; i < radii; i++) {
        const rho = Math.exp(inner + i * step)
        // The first node stands for the plane's innermost radius, which rounding must not leave outside it
        const seen = Math.max(sheetRadius(rho, spin), innermost)
        for (let j = 0; j < angles; j++) {
          const arrival = field.arrival(seen * cosine[j], seen * sine[j])
          const way = Math.sqrt(Math.max(rho * rho + flashIn * flashIn - 2 * rho * flashIn * cosine[j], 0))
          laid[j * radii + i] = Math.min(arrival - way, FRONT_UNREACHED)
        }
      }
      delay.set(laid)
      logStep = step
      field.inner = inner
      field.outer = outer
      field.flash = flashIn
      return true
    },
    arrival (x, y) {
      const rho = Math.hypot(x, y) - field.shift
      if (field.flash <= 0 || !(rho > 0) || rho < Math.exp(field.inner)) return Infinity
      const s = Math.min(Math.max((Math.log(rho) - field.inner) / logStep, 0), radii - 1)
      const rows = field.turn ? 2 * angles : angles
      const t = field.turn ? (Math.atan2(y, x) + Math.PI) / (2 * Math.PI) * (rows - 1) : Math.atan2(Math.abs(y), x) / angleStep
      const i = Math.min(Math.floor(s), radii - 2)
      const j = Math.min(Math.floor(t), rows - 2)
      const fs = s - i
      const ft = t - j
      const at = j * radii + i
      const lag = (delay[at] * (1 - fs) + delay[at + 1] * fs) * (1 - ft) + (delay[at + radii] * (1 - fs) + delay[at + radii + 1] * fs) * ft
      return Math.hypot(x - field.flash, y) + lag
    }
  }
  return field
}
