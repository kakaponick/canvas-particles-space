// How a pair of black holes is seen (docs/scene/pair_sight.md).
//
// - pairStood: where the two stood some seconds before the frame, or will stand after it. A hole is drawn where it stood
//   when the light that shows it left it, as its matter is (step_retarded.ts); what it pulls with stands where it is.
// - layPairBends: how far each hole's rays move the other on the picture, its shadow, ring and lens with the matter
//   round it. The other hole stands at a finite distance beside the one that bends, so its light takes only part of the
//   bend the sky's takes: in the weak field r_s (sqrt(z^2 + b^2) + z) / b of the other hole, away from the one that
//   bends, for a place z behind it and b beside it, 1 r_s at its very depth, 2 r_s z / b (the thin lens) far behind it.
//   The number here is no weak field's but the image's own, the ray's through the place to the camera (cameraImpact of
//   ray_image.ts), as imageShift of behind_glsl.ts moves matter there, so a hole and its matter are moved as one.
//
// A place seen at the tan x of its angle from the bending hole's direction by a straight line is seen at s = x + P / s
// by its rays. For a thin lens P is the square of the Einstein ring's tan whatever s is, and beside the hole's very depth
// it grows as s; so over the other hole's shadow and ring it is laid as a parabola through three places the ray is
// solved at: their middle's s, then P there, its slope and its curve (BENT). The step, the lines and the bodies read an
// image's place by it (besideMoved of behind_glsl.ts), and where the frame says each hole is shown; the composite follows
// the light round both itself (pair_rays_pass.ts). Within 0.3 px of the ray over a shadow of 85 px and half as far out again, two equal holes 8 radii
// apart (scripts/laws/pair_sight.mjs).
import { closedGap, closedPhase, closingSpan, gapBefore, type Pair } from './companion'
import {
  NEAR_DEPTH, pairHolesSeen, secondPlaceFor, type HoleSight, type HoleStood, type PairStands, type PointSeen, type ZoomDrawn
} from './camera_pose'
import { shadowScaleAt, type ShadowShape } from './kerr_shadow'
import { cameraImpact } from './ray_image'
import { CRITICAL_IMPACT, DEGREE, SHADOW_RADII } from './units'

// A hole's numbers by the other's rays, in tans of the angle from the other's direction. `room`: how far either side of
// the middle P is read, below 0 for the nearer of the two, whose P falls as s^2 inside that (besideMoved)
export const BENT = { middle: 0, level: 1, slope: 2, curve: 3, room: 4, length: 5 } as const

// How far either side of a hole's centre the parabola is laid, in its shadow's radii: the shadow, the photon ring and the
// images of its near matter lie within
const BENT_REACH = 1.6
// The nearest the other hole's centre may stand to the hole that bends, in its r_s: two holes about to be one
const BENT_NEAREST = 1.02

// The pair's phase and gap, main hole radii, `back` seconds of the scene's clock before the frame, by the laws stepPair
// moves it by: Kepler's phase over the closing's gap. After it (`back` below 0) no further than the merger
const ago = { phase: 0, gap: 0 }
function pairAgo (pair: Pair, back: number) {
  const span = pair.gap * SHADOW_RADII
  if (!(pair.closing > 0)) {
    ago.phase = pair.phase - pair.omega * back
    ago.gap = pair.gap
    return
  }
  const { closing, top, meet, floor } = pair
  const held = Math.max(span, floor)
  const kepler = pair.omega * held * Math.sqrt(held)
  const left = closingSpan(span, meet, closing, top)
  if (back > 0) {
    const before = gapBefore(meet, closing, top, left + back)
    ago.phase = pair.phase - closedPhase(kepler, before, closing, floor, back, top)
    ago.gap = before / SHADOW_RADII
    return
  }
  const on = Math.min(-back, left)
  ago.phase = pair.phase + closedPhase(kepler, span, closing, floor, on, top)
  ago.gap = (span - closedGap(span, closing, top, on)) / SHADOW_RADII
}

// Seconds either side of the frame the gap is read over
const NARROWS_SPAN = 0.0005
/** How fast the pair's gap closes as the frame has it, a share of itself a second of the scene's clock */
export function pairNarrows (pair: Pair) {
  if (!(pair.closing > 0)) return 0
  pairAgo(pair, NARROWS_SPAN)
  const before = ago.gap
  pairAgo(pair, 0)
  return (before - ago.gap) / (NARROWS_SPAN * Math.max(ago.gap, 1e-6))
}

/**
 * Into `out`, how far from the pair's centre the main hole (or the `second`) stood `back` seconds of the scene's clock
 * before the frame, main hole radii along the scene's x, y and z; `plane` the pair's as it stands (tiltPlane's rows).
 * False for no pair, or one that is one hole.
 * A simplification, the operator's yes under the standing word of 09.12.2026, taken 27.12.2026. What it leaves out:
 * precession's turn of the orbit's plane over the delay. Where it stops holding: spins off the orbit's axis near the
 * merger, or Precession far above 1, where the plane turns while light crosses the pair. What nature's law would cost:
 * the pair's clock carried through the precession (clockHoles of pair_clock.ts) some ten times a frame.
 */
export function pairStood (pair: Pair, plane: ArrayLike<number>, back: number, second: boolean, out: Float64Array) {
  if (!(pair.companion > 0) || pair.since >= 0) return false
  pairAgo(pair, back)
  const size = pair.companion
  const along = ago.gap * (second ? 1 : -size) / (1 + size)
  const x = along * Math.cos(ago.phase)
  const y = along * Math.sin(ago.phase)
  out[0] = x * plane[0] + y * plane[3]
  out[1] = x * plane[1] + y * plane[4]
  out[2] = x * plane[2] + y * plane[5]
  return true
}

// The tan the rays of a hole move a place by, away from its direction, the camera's own space counted (imagePaired of
// behind_glsl.ts): the camera `camera` of its r_s from it, the place
// `ahead` along that way and `aside` of it (imageShift's own law, off the ray and not the table)
function movedBy (camera: number, ahead: number, aside: number) {
  const away = Math.max(Math.hypot(aside, ahead - camera), BENT_NEAREST)
  const psi = Math.atan2(aside, camera - ahead)
  const still = Math.sqrt(1 - 1 / camera) / camera
  const seen = Math.min(cameraImpact(1 / away, psi, 1 / camera) * still, 0.999)
  return seen / Math.sqrt(1 - seen * seen) - aside / ahead
}

// What layPairBends reads of a hole as the camera sees it: its place on the picture from the vanishing point, focal
// lengths, its depth, and its r_s in the depth's unit; its outline while it spins
export interface HoleBeside {
  x: number
  y: number
  depth: number
  size: number
  shape: ShadowShape
  turn: number
}

export const createBeside = (shape: ShadowShape): HoleBeside => ({ x: 0, y: 0, depth: 0, size: 0, shape, turn: 0 })

const places = new Float64Array(3)
const levels = new Float64Array(3)

/**
 * Into `out` (BENT), how `share` of what the rays of `bends` move them by shows the places about the hole `seen`; none
 * where either stands behind the camera or has no size. Hands back how much farther the middle of `seen` is then seen from
 * the direction of `bends` than it stands, a tan.
 */
export function layBent (out: Float64Array, seen: HoleBeside, bends: HoleBeside, share: number) {
  out.fill(0)
  if (!(seen.depth > 0) || !(bends.depth > 0) || !(seen.size > 0) || !(bends.size > 0)) return 0
  // Lengths in r_s of the hole that bends
  const slant = Math.sqrt(1 + bends.x * bends.x + bends.y * bends.y)
  const camera = bends.depth * slant / bends.size
  const long = Math.sqrt(1 + seen.x * seen.x + seen.y * seen.y)
  const far = seen.depth * long / bends.size
  const cos = (seen.x * bends.x + seen.y * bends.y + 1) / (slant * long)
  const sin = Math.sqrt(Math.max(1 - cos * cos, 0))
  if (!(far * cos > 0.05 * camera) || !(camera > 1.5)) return 0
  // The places lie on the plane through the hole's middle square to its own direction, where its images are measured:
  // `t` along it from the middle, away from the one that bends, no farther back than the line to that one
  const reach = BENT_REACH * CRITICAL_IMPACT * seen.size / bends.size
  const low = Math.max(-reach, -far * sin / cos)
  // The outline of the one that bends toward the other, over a round one's: the images' stretch (imageShift's reach)
  const outline = share * (bends.shape.spin > 0 ? shadowScaleAt(bends.shape, Math.atan2(-(seen.y - bends.y), seen.x - bends.x), bends.turn) : 1)
  for (let i = 0; i < 3; i++) {
    const t = low + 0.5 * i * (reach - low)
    const ahead = far * cos - t * sin
    const aside = Math.max(far * sin + t * cos, 1e-6 * camera)
    const move = outline * movedBy(camera, ahead, aside)
    places[i] = aside / ahead + move
    levels[i] = move * places[i]
  }
  const first = (levels[1] - levels[0]) / (places[1] - places[0])
  const curve = ((levels[2] - levels[1]) / (places[2] - places[1]) - first) / (places[2] - places[0])
  out[BENT.middle] = places[1]
  out[BENT.level] = levels[1]
  out[BENT.slope] = first + (places[1] - places[0]) * curve
  out[BENT.curve] = curve
  out[BENT.room] = Math.max(places[1] - places[0], places[2] - places[1])
  return outline * movedBy(camera, far * cos, Math.max(far * sin, 1e-6 * camera))
}

/**
 * Where the middle of the hole `seen` is drawn, moved by `move` (layBent) away from the direction of `bends`: into `out`
 * from `at`, x and y from the vanishing point, focal lengths. On the plane square to the direction of `bends`, as the
 * composite measures a hole (seenFromHole)
 */
export function shownBeside (out: Float64Array, at: number, seen: HoleBeside, bends: HoleBeside, move: number) {
  out[at] = seen.x
  out[at + 1] = seen.y
  const dx = seen.x - bends.x
  const dy = seen.y - bends.y
  const apart = Math.sqrt(dx * dx + dy * dy)
  if (move === 0 || !(apart > 1e-9)) return
  // The way from the one to the other on the picture and what it makes of that plane (pictureLine of behind_glsl.ts)
  const wayX = dx / apart
  const wayY = dy / apart
  const long = 1 + bends.x * bends.x + bends.y * bends.y
  const beside = bends.x * wayY - bends.y * wayX
  const lineX = (bends.x * wayX + bends.y * wayY) / long
  const lineY = Math.sqrt(1 + beside * beside) / long
  const stands = apart * lineY / (1 + apart * lineX) + move
  const seenAt = stands / Math.max(lineY - stands * lineX, 1e-4 * lineY)
  out[at] = bends.x + wayX * seenAt
  out[at + 1] = bends.y + wayY * seenAt
}

// The composite's fields layPairBends writes: the farther hole's depth behind the nearer over its own distance (below 0 where the second is the farther), and where each
// hole's middle is drawn, CSS pixels
export interface PairBentLaid {
  pairBehind: number
  holeShownX: number
  holeShownY: number
  companionShownX: number
  companionShownY: number
}

// The step's numbers of the same (its bodies' table): how the rays of the hole beside it show each hole's near space, the
// lens formed whole (Ray Image takes Lens Formed's share of an image's move)
export interface PairBentTaken {
  focal: number
  vanishX: number
  vanishY: number
  holeX: number
  holeY: number
  companionX: number
  companionY: number
  bentMiddle: number
  bentLevel: number
  bentSlope: number
  bentCurve: number
  bentRoom: number
  companionBentMiddle: number
  companionBentLevel: number
  companionBentSlope: number
  companionBentCurve: number
  companionBentRoom: number
}

const shown = new Float64Array(4)

// How the other hole's rays show each hole (BENT)
const mainBent = new Float64Array(BENT.length)
const secondBent = new Float64Array(BENT.length)
/**
 * How each hole of a pair is seen through the other's rays, for the composite and for matter's images. `horizon`,
 * `companionRadius`: the shadows' radii in CSS pixels at the pivot's depth `pivot`; `holeAway`, `companionAway`: how far
 * in front of the camera each stands, 0 or less for one not seen; `massShare` the share of its shadow's mass the main
 * body bends light with; `share`: Lens Formed while the lens is on. `main`, `second`: scratch that holds each one's outline
 * (createBeside)
 */
export function layPairBends (
  composite: PairBentLaid, settings: PairBentTaken, main: HoleBeside, second: HoleBeside, holeAway: number, companionAway: number,
  horizon: number, companionRadius: number, massShare: number, pivot: number, share: number
) {
  const { focal, vanishX, vanishY } = settings
  const paired = holeAway > 0 && companionAway > 0 && horizon > 0 && companionRadius > 0
  main.x = (settings.holeX - vanishX) / focal
  main.y = (settings.holeY - vanishY) / focal
  main.depth = paired ? holeAway : 0
  main.size = horizon / CRITICAL_IMPACT * massShare * pivot / focal
  second.x = (settings.companionX - vanishX) / focal
  second.y = (settings.companionY - vanishY) / focal
  second.depth = paired ? companionAway : 0
  second.size = companionRadius / CRITICAL_IMPACT * pivot / focal
  const mainMove = layBent(mainBent, main, second, 1)
  const secondMove = layBent(secondBent, second, main, 1)
  const mainSlant = Math.sqrt(1 + main.x * main.x + main.y * main.y)
  const secondSlant = Math.sqrt(1 + second.x * second.x + second.y * second.y)
  const secondNearer = second.depth * secondSlant <= main.depth * mainSlant
  const mainSide = secondNearer ? 1 : -1
  settings.bentMiddle = mainBent[BENT.middle]
  settings.bentLevel = mainBent[BENT.level]
  settings.bentSlope = mainBent[BENT.slope]
  settings.bentCurve = mainBent[BENT.curve]
  settings.bentRoom = mainSide * mainBent[BENT.room]
  settings.companionBentMiddle = secondBent[BENT.middle]
  settings.companionBentLevel = secondBent[BENT.level]
  settings.companionBentSlope = secondBent[BENT.slope]
  settings.companionBentCurve = secondBent[BENT.curve]
  settings.companionBentRoom = -mainSide * secondBent[BENT.room]
  shownBeside(shown, 0, main, second, share === 1 ? mainMove : layBent(mainBent, main, second, share))
  shownBeside(shown, 2, second, main, share === 1 ? secondMove : layBent(secondBent, second, main, share))
  composite.holeShownX = vanishX + shown[0] * focal
  composite.holeShownY = vanishY + shown[1] * focal
  composite.companionShownX = vanishX + shown[2] * focal
  composite.companionShownY = vanishY + shown[3] * focal
  composite.pairBehind = 0
  if (!paired) return
  // Along the nearer's way: the farther's distance past it over the farther's own
  const lean = main.x * second.x + main.y * second.y + 1
  const near = secondNearer ? second.depth * secondSlant : main.depth * mainSlant
  const past = secondNearer ? main.depth * lean / secondSlant : second.depth * lean / mainSlant
  const behind = past > near ? (past - near) / past : 0
  composite.pairBehind = secondNearer ? behind : -Math.max(behind, 1e-6)
}

// Rounds of a carried hole's place on the miss its light and the other hole's rays leave: each leaves a fifth of the last
// one's at most, so the last is under a thousandth of a pixel from a jump across the frame
const CARRY_ROUNDS = 12
const CARRY_CLOSE = 1e-3
const askedBent = new Float64Array(BENT.length)
const askedShown = new Float64Array(2)
const askedMain: PointSeen = { x: 0, y: 0, depth: 0 }
const askedSecond: PointSeen = { x: 0, y: 0, depth: 0 }

/**
 * Into `out`, the Distance and the Orbit Phase that show the second hole at (`x`, `y`) on screen, and the gap Distance then
 * leaves (secondPlaceFor of camera_pose.ts, whose arguments these are). It has the place the hole must stand at for a point
 * it is seen at along a straight line; from there its light takes its time and passes the main hole, so the point is moved
 * by the miss until none is left. `main`, `second`: as layPairBends left them this frame; `light` and `delayed`:
 * layHolesSeen's; `share`: layPairBends'. False: secondPlaceFor's.
 */
export function secondCarriedTo (
  out: { distance: number, phase: number, gap: number }, x: number, y: number, drawn: ZoomDrawn, sight: HoleSight, pose: ArrayLike<number>,
  plane: ArrayLike<number>, stands: Pick<PairStands, 'mainSceneX' | 'mainSceneY' | 'mainSceneZ'>, pairUnit: number, pair: Pair,
  main: HoleBeside, second: HoleBeside, light: number, delayed: number, share: number
) {
  const { focal, vanishX, vanishY, holeDepth } = sight
  const unit = pairUnit * holeDepth / focal
  const centreX = sight.holeWorldX - stands.mainSceneX * unit
  const centreY = sight.holeWorldY - stands.mainSceneY * unit
  const centreZ = sight.holeWorldZ - stands.mainSceneZ * unit
  const held = Math.max(pair.gap * SHADOW_RADII, pair.floor)
  let aimX = x
  let aimY = y
  for (let round = 0; ; round++) {
    if (!secondPlaceFor(out, aimX, aimY, drawn, sight, pose, plane, stands, pairUnit, pair)) return false
    if (round === CARRY_ROUNDS) return true
    // The pair as the knobs would have it, turning at Kepler's rate for its new gap (stepPair)
    const asked: Pair = {
      ...pair, gap: out.gap, phase: pair.phase + out.phase * DEGREE - pair.askedPhase,
      omega: pair.omega * (held / Math.max(out.gap * SHADOW_RADII, pair.floor)) ** 1.5
    }
    const stood: HoleStood = (back, which, place) => pairStood(asked, plane, back, which, place)
    pairHolesSeen(
      askedMain, askedSecond, stood, pose, vanishX, vanishY, centreX, centreY, centreZ, unit, holeDepth, focal, light, delayed, pair.companion, asked.gap, share
    )
    for (const [hole, seen] of [[main, askedMain], [second, askedSecond]] as const) {
      hole.x = (seen.x - vanishX) / focal
      hole.y = (seen.y - vanishY) / focal
      hole.depth = seen.depth
    }
    if (!(second.depth > NEAR_DEPTH)) return true
    shownBeside(askedShown, 0, second, main, main.depth > NEAR_DEPTH ? layBent(askedBent, second, main, share) : 0)
    const missX = x - (drawn.zoomX + (vanishX + askedShown[0] * focal - drawn.shakeX - drawn.zoomX) * drawn.cameraZoom)
    const missY = y - (drawn.zoomY + (vanishY + askedShown[1] * focal - drawn.shakeY - drawn.zoomY) * drawn.cameraZoom)
    if (Math.abs(missX) + Math.abs(missY) < CARRY_CLOSE) return true
    aimX += missX
    aimY += missY
  }
}
