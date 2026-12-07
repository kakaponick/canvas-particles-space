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
