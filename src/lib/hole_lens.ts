// The knobs of the black hole's own lens, Einstein Radius, Falloff and Twist: what each hands the composite, the text that
// reads it, and its sending. The lens itself, the ray followed past the hole, is composite_lens.ts's and lens_trace.ts's;
// at nature's values (1, 1, 0) nothing of this module runs. Laws: docs/scene/lens.md, "The hole's lens has knobs".
//
// A simplification, taken as recommended (the operator's standing word of 09.12.2026), 29.12.2026, of the knobs the operator
// asked for that day. What it leaves out: they change what is seen as the sky through the lens, while matter's images, the
// traced disc, the horizon's grid and a struck hole's bend keep the hole's own rays. Where it stops holding: off nature's
// values with Ray Image above 0, and beside a second hole, whose light is followed round both, where they do nothing. What
// the whole would cost: the step's images and the disc's crossings by the lens's own camera, and the pair's ray by two.
//
// - A wider ring is the same hole's from farther off through as much longer a lens: its shadow keeps its pixels, and the
//   tangents of the two cameras' angles go as their focal lengths (aim). A heavier hole's instead would have a shadow of its
//   own wider than the one drawn, and nothing to show between the two.
// - A narrower ring is a lighter body's from where the camera stands, as a planet's in the hole's stead is (hole_stead.ts);
//   it goes in behind the shadow.
// - Falloff multiplies the bend by a power of the distance past the ring alone, so the ring and all inside it are the rays'.
// - Twist turns the way out about the hole's direction.
import type { LensLaid, LensSeen } from './lens_trace'
import { ringTangent, shadowSeen } from './lens_trace'
import { put2, put4, type RowUniforms } from './gl_uniforms'
import type { SimulationSettings } from './simulation_presets'
import type { UniformRows } from './uniform_rows'
import { DEGREE } from './units'

export const HOLE_LENS_ROWS = {
  // The ring drawn, device pixels, 0 at nature's values; 1 / the distance the lens is seen from, r_s; the scene's focal
  // length over that lens's; 1 less Falloff
  holeLens: ['ring', 'camera', 'aim', 'slope'],
  // Twist, radians on the ring
  holeLensTwist: ['turn', '']
} as const satisfies UniformRows

/** What a frame hands the composite of them, lengths in CSS pixels */
export interface HoleLens {
  ring: number
  camera: number
  aim: number
  slope: number
  twist: number
}
export const createHoleLens = (): HoleLens => ({ ring: 0, camera: 0, aim: 1, slope: 0, twist: 0 })

// Functions of their arguments (lens_shape.ts), called before the ray is followed and after it (LENS_MAIN)
export const HOLE_LENS_GLSL = `  // The angle psi (sine and cosine) from the hole's direction as a camera sees it whose focal length is the scene's over aim
  vec2 holeLensAim (vec2 psi, float aim) {
    return normalize(vec2(psi.x * aim, psi.y));
  }

  // That angle in radians, good to a float's last digits: a far camera's are as small as the pixels it is thrown back over
  float holeLensAngle (vec2 psi) {
    return psi.y > 0.0 ? kerrAtan(psi.x / psi.y) : PI - kerrAtan(psi.x / max(-psi.y, 0.000001));
  }

  // The way "look" out of the lens, back through the scene's own camera and turned about the hole's direction "ahead"
  vec3 holeLensBack (vec3 look, vec3 ahead, vec3 right, vec3 down, float aim, float turn, float rings) {
    vec2 across = lensTurned(vec2(dot(look, right), dot(look, down)), turn, rings);
    return normalize(across.x * right + across.y * down + dot(look, ahead) * aim * ahead);
  }`

// How near the search comes to the ring asked, a share of it, and its most turns: the ring goes nearly as the root of what
// it is sought by, so far off it is done in three or four
const RING_NEAR = 1e-6
const RING_TURNS = 24
// The farthest camera a wider ring is seen from, r_s: past it a card's floats break the sky's far lines into dots
export const FARTHEST_RING = 3000

/**
 * The lens whose ring is `wider` times nature's, `ring` in the shadow's radii, for a body of `mass`, the hole's share, and a
 * camera at 1 / `u` of the hole's r_s: `camera` 1 / the distance of the lens's in the body's r_s, `seenFrom` in the hole's,
 * `wider` as reached, FARTHEST_RING holding the widest. Worked out again only when one of the four changes
 */
export function createRingSought () {
  let at = NaN
  let asked = NaN
  let weighed = NaN
  let times = NaN
  const out = { camera: 0, seenFrom: 0, wider: 1 }
  return (u: number, ring: number, mass: number, wider: number) => {
    if (u === at && ring === asked && mass === weighed && wider === times) return out
    at = u
    asked = ring
    weighed = mass
    times = wider
    const least = Math.min(u, 1 / FARTHEST_RING)
    let from = u
    let share = mass
    for (let turn = 0; turn < RING_TURNS; turn++) {
      const off = ring * wider * shadowSeen(from) / ringTangent(from * share)
      if (Math.abs(off - 1) < RING_NEAR || (wider > 1 && off > 1 && from <= least)) break
      if (wider > 1) from = Math.max(from / (off * off), least)
      else share *= off * off
    }
    out.camera = from * share
    out.seenFrom = from
    out.wider = ringTangent(out.camera) / shadowSeen(from) / ring
    return out
  }
}

/** Lays the knobs on the main hole's lens, after layLensTrace has laid the lens itself; `paired`: beside a second hole */
export function layHoleLens (
  out: HoleLens, composite: LensLaid, state: SimulationSettings, sights: LensSeen & { cameraU: number }, focal: number, massShare: number, paired: boolean,
  sought: ReturnType<typeof createRingSought>
) {
  const { lensingRing, lensingFalloff, lensingTwist } = state
  out.ring = 0
  if (!(composite.einstein > 0) || paired || (lensingRing === 1 && lensingFalloff === 1 && lensingTwist === 0)) return
  // No ring is no lens, though the traced disc still has its camera
  if (!(lensingRing > 0)) {
    composite.einstein = 0
    return
  }
  const found = sought(sights.cameraU, sights.bodyRatio, massShare, lensingRing)
  composite.einstein *= found.wider
  out.ring = sights.shadowSeenPx * sights.bodyRatio * found.wider
  out.camera = found.camera
  out.aim = focal * shadowSeen(found.seenFrom) / sights.shadowSeenPx
  out.slope = 1 - lensingFalloff
  out.twist = lensingTwist * DEGREE
}

/** Sends them to a program that declares HOLE_LENS_ROWS; `ratio`: device pixels a CSS pixel */
export function sendHoleLens (gl: WebGL2RenderingContext, u: RowUniforms<typeof HOLE_LENS_ROWS>, lens: HoleLens, ratio: number) {
  put4(gl, u.holeLens, 'ring', lens.ring * ratio, 'camera', lens.camera, 'aim', lens.aim, 'slope', lens.slope)
  put2(gl, u.holeLensTwist, 'turn', lens.twist, '', 0)
}
