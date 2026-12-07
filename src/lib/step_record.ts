// A particle's record in the field's two buffers (field_feedback.ts), which the step reads and writes
// (field_step.ts) and the strokes and the ring's light are drawn from

// A particle's record in the buffer, in floats: its state (place and speed multiplier; kept speed and
// alpha; pulse phase, the claim a shape has on it and colour), then what it draws this frame (the stroke's ends, its width,
// its opacity, whose sign is the side of the black holes its start is on: below 0 in front of them, the
// share of the way along it crosses to the other side, 0 when it does not, and how far its light is shifted,
// the doublings of its frequency times Doppler Tint) and the light it leaves in the ring (where round the
// hole, how much). The speed share of a particle born in orbit is 0 (it does not fly), and of one torn from
// a star below 0
export const FIELD_FLOATS = 22
export const FIELD_STRIDE = FIELD_FLOATS * 4

// Where in the record the colour's four bytes, the stroke, its style and the ring's light lie, in bytes
export const FIELD_COLOR_OFFSET = 40
export const FIELD_SEGMENT_OFFSET = 44
export const FIELD_STYLE_OFFSET = 60
export const FIELD_DEPOSIT_OFFSET = 76
// What the feedback writes, in the record's order
export const FIELD_VARYINGS = ['v_place', 'v_drift', 'v_look', 'v_segment', 'v_style', 'v_deposit']
// A colour's bytes are kept in a float; this byte on top keeps that float an ordinary number, which a card
// passes on bit for bit
export const COLOR_KEPT = 0x40000000

// Where in the record a particle's state lies, in floats: its place (x, y, z), its share of the flight
// speed, the speed it keeps (x, y, z) and the claim a shape has on it. For what reads records on the main
// thread (scene_measure.ts): the step's shader takes them as a_place, a_drift and a_look
export const FIELD_PLACE_FLOAT = 0
export const FIELD_SHARE_FLOAT = 3
export const FIELD_DRIFT_FLOAT = 4
export const FIELD_CLAIM_FLOAT = 9

// What a particle is, which is the loop of the step that moves it: the flight, matter in orbit, a torn
// star's debris, what lives on the sheet, what the magnetic field holds on one of its lines, what a shape
// holds. fieldKind tells which from a record
export const FIELD_KINDS = ['flight', 'orbit', 'debris', 'sheet', 'line', 'shape'] as const
export type FieldKind = typeof FIELD_KINDS[number]

// The marks the step's shader tells a kind by, as it writes them into the record: the speed share of what
// lives on the sheet and the most of what the magnetic field holds (SHEET_PLACE and LINE_PLACE of
// field_step.ts), and the least claim of a shape (CLAIMED of step_claim.ts)
const SHEET_SHARE = -2
const LINE_SHARE = -3
const CLAIMED = 1

/**
 * The kind of the particle whose record holds the speed share `share` and the claim `claim`: the one
 * reading of a kind off a record outside the shader. A shape's claim comes first (it holds flight and orbit
 * alike, their speed share kept); above 0 the share is the flight's, 0 is matter born in orbit, at
 * SHEET_SHARE it lives on the sheet, at LINE_SHARE and below the magnetic field holds it (matter in orbit or
 * debris, lowered by that much), and what is left below 0 is debris.
 */
export function fieldKind (share: number, claim: number): FieldKind {
  if (claim >= CLAIMED) return 'shape'
  if (share > 0) return 'flight'
  if (share === 0) return 'orbit'
  if (share === SHEET_SHARE) return 'sheet'
  if (share <= LINE_SHARE) return 'line'
  return 'debris'
}
