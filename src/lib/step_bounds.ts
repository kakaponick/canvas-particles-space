// The step's numbers that are neither a knob nor nature's: each a knob's unit, or a bound that memory or precision
// holds, its reason beside it. A number that shapes the picture is a knob instead (CLAUDE.md).
// - the step's text takes them from BOUNDS_GLSL (LAWS_GLSL joins it)
// - the main thread's births and the step's model in Node (scripts/laws/step_model.mjs, by step_laws.ts, which passes
//   them on) take them from here

// Expansion: a particle of the flight is out of the field past this many birth discs' radii to the side, and, while
// space shrinks, within this share of Field Depth of the middle it shrinks toward (expand). Held by memory, not chosen
// for a look: the field's particles are a fixed number, and one carried past the birth disc's side (which the camera's
// view fills) or crowded into the point a shrinking space closes on is lost to the picture until made anew
export const EXPANSE_SIDE = 1
// and never nearer the line space grows from than this share of Field Depth, which the view holds over nearly all of the
// depth: a disc narrower than it (Spawn Radius down to 0) is a jet, whose matter is still seen when it has left the
// disc's own width; at the default width and depth the disc is the wider
export const EXPANSE_LEAST = 0.1
export const EXPANSE_MIDDLE = 0.02

// A stroke is drawn at least this far past the picture's sides, CSS pixels: wide enough to hide its ends
export const LEAST_MARGIN = 4

// Orbital Force's unit: the slider times this is the step's rate (orbitScale of stepSpace, SCALE of newborn_swirl.ts)
export const ORBIT_FORCE_UNIT = 0.02

// The least a frame's Orbit Drag leaves of a particle's speed round the hole: the drag is first order in the frame's
// turn (1 - Orbit Drag x turned), which past 1 turns the motion back; a bound of precision, not a look
export const VISCOUS_KEEP = 0.5

// A newborn's guards, held by precision (orbitBirth, sheetBorn of step_birth.ts; the orbits' census in orbit_age.ts
// reads them too):
// - in orbit, born no nearer than OFF_CAPTURE of the capture radius and CAPTURE_PAD CSS pixels outside it
// - on the sheet, no nearer than OFF_WELL of the well's bottom, where its first piece would take it at once
// - the sheet's band at least BAND_LEAST of its inner edge wide where Disc Reach stands inside that edge, so never
//   empty
export const BIRTH_OFF_CAPTURE = 1.05
export const BIRTH_CAPTURE_PAD = 0.5
export const BIRTH_OFF_WELL = 1.2
export const BIRTH_BAND_LEAST = 1.5

// Speed Variance's unit: a particle's speed is 1 + Speed Variance x (SPEED_LEAST + (SPEED_MOST - SPEED_LEAST) u^Speed
// Tail) times the flight's, u even in 0 to 1 (rebirth of step_birth.ts, spawnParticle of particle_simulation.ts,
// bornLook of newborn_fall.ts)
export const SPEED_LEAST = 2
export const SPEED_MOST = 100

/** u^tail, u in 0 to 1; the fifth power by products, as the step takes it. */
export function speedTail (u: number, tail: number) {
  return tail === 5 ? u * u * u * u * u : Math.pow(u, tail)
}

export const BOUNDS_GLSL = `  const float EXPANSE_SIDE = ${EXPANSE_SIDE.toFixed(1)};
  const float EXPANSE_LEAST = ${EXPANSE_LEAST.toFixed(1)};
  const float EXPANSE_MIDDLE = ${EXPANSE_MIDDLE};
  const float ORBIT_FORCE_UNIT = ${ORBIT_FORCE_UNIT};
  const float VISCOUS_KEEP = ${VISCOUS_KEEP.toFixed(1)};
`
