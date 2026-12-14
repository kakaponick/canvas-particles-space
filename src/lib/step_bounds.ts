// The step's numbers that are neither a knob nor nature's (G9 of docs/physics_plan.md): each a knob's unit, or a
// bound that memory or precision holds, with the reason beside it. A number of the picture is a knob instead
// (CLAUDE.md, "A number that shapes the picture is a knob"). The step's text takes them from BOUNDS_GLSL (LAWS_GLSL
// joins it), the main thread's births and the step's model in Node (scripts/laws/step_model.mjs, by step_laws.ts,
// which passes them on) from here.

// Expansion: a particle of the flight is out of the field past this many birth discs' radii to the side, and,
// while space shrinks, within this share of Field Depth of the middle it shrinks toward (expand). Both are held
// by memory, not chosen for a look: the field has a fixed number of particles, and one carried past the birth
// disc's side (which the camera's view fills) or crowded into the point a shrinking space closes on is one the
// picture loses; made anew where it is seen, it is drawn again
export const EXPANSE_SIDE = 1
export const EXPANSE_MIDDLE = 0.02

// Orbital Force's unit: the slider's number times this is the step's rate (orbitScale of stepSpace, SCALE of
// newborn_swirl.ts); a number that only scales a knob is that knob's unit, the picture the knob's to shape
export const ORBIT_FORCE_UNIT = 0.02

// The least a frame's Viscosity leaves of a particle's speed round the hole: the drag is taken to first order in
// the frame's turn (1 - Viscosity x turned), which past a half would turn the motion back in one frame, a bound
// of the step's precision, not a look
export const VISCOUS_KEEP = 0.5

// A newborn's guards, held by precision: born in orbit no nearer than this share of the capture's radius and this
// many CSS pixels outside it, and on the sheet no nearer than this share of the well's bottom, where its first
// piece would take it at once; and the sheet's band at least this share of its inner edge wide, where Disc Reach
// stands inside that edge, so the band is never empty (orbitBirth and sheetBorn of step_birth.ts; the orbits'
// census in orbit_age.ts reads them too)
export const BIRTH_OFF_CAPTURE = 1.05
export const BIRTH_CAPTURE_PAD = 0.5
export const BIRTH_OFF_WELL = 1.2
export const BIRTH_BAND_LEAST = 1.5

// Speed Variance's unit: a particle's speed is 1 + Speed Variance x (SPEED_LEAST + (SPEED_MOST - SPEED_LEAST)
// u^Speed Tail) times the flight's, u even in 0 to 1 (rebirth of step_birth.ts, spawnParticle of
// particle_simulation.ts, bornLook of newborn_fall.ts); Speed Tail is the knob that shapes it
export const SPEED_LEAST = 2
export const SPEED_MOST = 100

/** The share `u` (0 to 1) takes of Speed Variance's spread at Speed Tail `tail`: the fifth power by products, as the step takes it. */
export function speedTail (u: number, tail: number) {
  return tail === 5 ? u * u * u * u * u : Math.pow(u, tail)
}

// The step's text of them: the expanse (held by memory), Orbital Force's unit and the least a frame's Viscosity
// leaves of the speed round a hole (precision)
export const BOUNDS_GLSL = `  const float EXPANSE_SIDE = ${EXPANSE_SIDE.toFixed(1)};
  const float EXPANSE_MIDDLE = ${EXPANSE_MIDDLE};
  const float ORBIT_FORCE_UNIT = ${ORBIT_FORCE_UNIT};
  const float VISCOUS_KEEP = ${VISCOUS_KEEP.toFixed(1)};
`
