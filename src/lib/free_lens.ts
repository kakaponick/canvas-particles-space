// A lens of its own, the Free Lens: a mass that is not drawn, between the camera and all the composite draws, which bends
// the whole picture behind it, the holes, their shadows and the matter too. Where a pixel looks is turned once, before
// anything is read there (SEEN_MAIN of composite_seen.ts), so every part of the composite, a pair's rays with it, is seen
// through the lens and none knows of it. Laws: docs/scene/lens.md, "The Free Lens".
//
// - The lens equation of a thin lens, lengths in its Einstein ring: a pixel x from its middle shows what lies at
//   y = x - Strength a(x). a is the slope of the elliptical potential of a softened power law (Blandford & Kochanek 1987),
//   q^2 = core^2 + (1 - e) x1^2 + (1 + e) x2^2, a = A q^-(n + 1) ((1 - e) x1, (1 + e) x2), n Falloff, e Stretch:
//   n = 1 with no core is a point mass, n = 0 a galaxy's halo, whose bend is the same at every distance.
// - A = (1 + core^2)^((n + 1) / 2) keeps the ring of a round lens where Radius puts it, whatever Core and Falloff.
// - Twist turns what is seen about the middle, by its whole angle on the ring, falling as 2 / (1 + x^2).
//
// A simplification, taken as recommended (the operator's standing word of 09.12.2026), 29.12.2026, of the lens the operator
// asked for that day. What it leaves out: a depth of its own, so all is bent as if it lay far behind; light that goes round
// it, and a shadow; the bend of the sheet of space, its marks and photons, drawn over the composite. Where it stops holding:
// within some rings of a mass as compact as a hole, and for what stands beside it in depth. What nature's law would cost: a ray
// followed past it for every pixel, as the hole's lens is, and each thing of the scene read at its own depth.
import { DEGREE } from './units'
import { put4, type RowUniforms } from './gl_uniforms'
import type { UniformRows } from './uniform_rows'

export const FREE_LENS_ROWS = {
  // Its middle on the screen and its Einstein ring, device pixels; Strength, 0 with no lens
  freeLens: ['at.x', 'at.y', 'ring', 'share'],
  // (n + 1) / 2 of Falloff, the core's square, in rings, Stretch and Twist, radians on the ring
  freeLensShape: ['power', 'core', 'stretch', 'twist'],
  // The way it is stretched along, on the screen
  freeLensWay: ['along.x', 'along.y', '', '']
} as const satisfies UniformRows

/** The settings it reads, as the store holds them */
export const FREE_LENS_KEYS = [
  'freeLens', 'freeLensRadius', 'freeLensX', 'freeLensY', 'freeLensFalloff', 'freeLensCore', 'freeLensStretch', 'freeLensAngle', 'freeLensTwist'
] as const
export type FreeLensSettings = Readonly<Record<typeof FREE_LENS_KEYS[number], number>>

export const FREE_LENS_GLSL = `  // Where on the screen the light of its point comes from through the Free Lens, device pixels
  vec2 freeLensSeen (vec2 point) {
    vec2 along = u_freeLensWay_along;
    vec2 over = vec2(-along.y, along.x);
    vec2 from = (point - u_freeLens_at) / u_freeLens_ring;
    vec2 source = thinLensSource(vec2(dot(from, along), dot(from, over)), u_freeLens_share, u_freeLensShape_power, u_freeLensShape_core, u_freeLensShape_stretch);
    source = lensTurned(source, u_freeLens_share * u_freeLensShape_twist, length(from));
    return u_freeLens_at + u_freeLens_ring * (source.x * along + source.y * over);
  }`

/** Sends the lens to a program that reads SEEN_MAIN; `width`, `height`: the picture, device pixels */
export function sendFreeLens (gl: WebGL2RenderingContext, u: RowUniforms<typeof FREE_LENS_ROWS>, state: FreeLensSettings, width: number, height: number) {
  const ring = state.freeLensRadius / 100 * Math.min(width, height)
  const share = ring > 0 ? state.freeLens : 0
  put4(gl, u.freeLens, 'at.x', state.freeLensX * width, 'at.y', state.freeLensY * height, 'ring', ring, 'share', share)
  if (!(share > 0)) return
  const angle = state.freeLensAngle * DEGREE
  put4(gl, u.freeLensShape, 'power', 0.5 * (state.freeLensFalloff + 1), 'core', state.freeLensCore ** 2, 'stretch', state.freeLensStretch, 'twist', state.freeLensTwist * DEGREE)
  put4(gl, u.freeLensWay, 'along.x', Math.cos(angle), 'along.y', -Math.sin(angle), '', 0, '', 0)
}
