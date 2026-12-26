// The laws of the field as one table (FIELD_LAWS): what moves its matter beside a lone still hole's pull, each law whole in
// one place. A law says
// - when it acts, by the step's numbers;
// - the push it gives, if it is one that adds to the holes' (Push): its line in every loop that moves matter or follows
//   it back for its images, or what that loop leaves out of it, with the three facts CLAUDE.md asks of a simplification;
// - whether each way the newborn's past is worked out by without stepping it whole (Placing) holds it. Where one does not,
//   the card carries them through the falls' span by the step itself, which runs the law: a law that refuses every
//   placing is right from its first frame, and only slower to begin.
// The compiler asks every answer: a law with a loop or a placing left out does not build (`tsc`, in `pnpm build`). The
// loops join the lines (pushesOf) and the placings ask the table (placingHolds), and neither names a law, so a new push of
// the field is a row here, its numbers (step_numbers.ts) and its function.
//
// The laws whose text is the loops' own stand here by their past alone: the holes' pull and a spin's (step_bodies.ts,
// step_kerr.ts), the pair's metric (step_pair.ts), Orbital Force's medium (step_stream.ts), Inertia's drag (step_laws.ts),
// Expansion's carry (step_space_carry.ts), a shape's hold (step_shape.ts), Orbit Drag and a blast's sweep, which end a
// frame (step_space.ts, step_blast.ts).
import type { StepSettings } from './particle_simulation'

/** The loops that move the field's matter or follow it back, each by the names its text holds */
export type Loop =
  // A round of matter in space (stepSpace, step_space.ts): `at` and `kept` in the scene's frame, `left` frames before the
  // frame's end, into `force`, per the body's own time
  | 'space'
  // A round inside the floor of a hole of a pair that moves or spins, in that hole's own frame (step_space_pair.ts):
  // `labAt` its place in the scene's frame, into `force`
  | 'floor'
  // A piece on the sheet (sheetFall, step_sheet.ts): `at` and `speed` in the hole's radii along the equator's two
  // directions, `left` frames before the frame's end, into `force`
  | 'sheet'
  // The world line an image's place is read off to third order (holesPull, step_retarded.ts): `at` and `speed` in the
  // scene's frame where the frame ends, into `pull`, in the far camera's time
  | 'line'
  // The body's past stepped back for its images (pastPush, step_past.ts): `at` and `w` in the camera's measure, into `force`
  | 'stepped'

/** What a loop leaves of a law, in the three facts of a simplification, and the operator's yes, dated */
export interface LeftOut {
  readonly leavesOut: string
  readonly stopsHolding: string
  readonly wouldCost: string
  readonly yes: string
}
/** A loop the law gives nothing to push in, and why */
export interface NotThere {
  readonly notThere: string
}

/**
 * A push beside the holes': its line in each loop, GLSL in that loop's names. `at` is where a round takes it: `beside` the
 * holes' own, which the pair's metric then closes its kick with (pairClosed, pairWhirl), or `after` that metric.
 */
export type Push = { readonly at: 'beside' | 'after' } & { readonly [loop in Loop]: string | LeftOut | NotThere }

/** The ways the newborn's past is worked out without stepping it whole, each asking the table whether it stands */
export type Placing =
  // The speed a newborn goes up with, its birth's energy kept (bornSpeed)
  | 'born'
  // The flight's crossings of the field at the slowest speed its energy leaves it (flowSpeed), and at the one Inertia below
  // 1 does (dampedCrossings)
  | 'crossings'
  | 'damped'
  // The spans measured under Orbital Force (orbitalSpan) and where space grows or shrinks (expansionSpan)
  | 'swirled'
  | 'grown'
  // The fall from rest (newborn_fall.ts) and the stream's own state (newborn_swirl.ts), which place the flight's matter
  | 'fall'
  | 'stream'
  // Matter in orbit and on the sheet, each placed at its age or carried over its own span (orbit_age.ts)
  | 'orbit'
  | 'sheet'

/** Why a placing that does not ask after a law stands under it all the same */
export interface Unasked {
  readonly unasked: string
}
/**
 * Whether a placing holds a law: it does (true: worked in, or the law never touches that matter), at the numbers a test
 * passes, unasked, or it does not, and the card steps that past (false)
 */
export type Answer = boolean | ((step: StepSettings) => boolean) | Unasked

export interface FieldLaw {
  readonly name: string
  readonly acts: (step: StepSettings) => boolean
  readonly push?: Push
  readonly past: { readonly [placing in Placing]: Answer }
}

/**
 * Whether a spinning hole moves matter by Kerr's geodesic itself: at nature's knobs, Pull Falloff 2, Relativity 1,
 * Gravity 1, Frame Drag 1 and Drag Falloff 0 (spunPull, kerrTurn in step_kerr.ts), with light to measure it by.
 * Off them the step mixes Kerr's terms in by shares, which keep no Carter's constant, and no integral places it.
 */
export function kerrExact (step: StepSettings) {
  return step.gravityFalloff === 2 && step.gravityRelativity === 1 && step.gravityStrength === 1 && step.frameDrag === 1 && step.frameDragFalloff === 0 && step.light > 0
}

/** The part of the main hole's spin along the sheet's normal, which moves matter on the sheet (sheetSpin in step_sheet.ts). */
export function sheetSpinOf (step: StepSettings) {
  const normal = step.sheet.equator
  return step.spinRight * normal[6] - step.spinUp * normal[7] - step.spinToward * normal[8]
}

const mainSpins = (step: StepSettings) => step.spinRight !== 0 || step.spinUp !== 0 || step.spinToward !== 0
const secondSpins = (step: StepSettings) => step.companionSpinRight !== 0 || step.companionSpinUp !== 0 || step.companionSpinToward !== 0

/**
 * Whether the step keeps a body's energy round two holes: by Newton's pull alone (Relativity 0), and on their static
 * metric's geodesic where it moves a body by that (Pull Falloff 2, Relativity 1, Gravity 1; docs/scene/companion.md, "The
 * field of two holes"), the past's pair standing still, and where a hole spins at Frame Drag 1 and Drag Falloff 0 on that
 * metric with each hole's own field Kerr's (E18). Elsewhere relativity's term and a spin's push, each taken with the angular
 * momentum about its own hole, which the other's pull turns, add to no potential, and on the step's model a close pair
 * (Companion Size 1, Companion Distance 2.2, Base Speed 0.148) held a first particle 2.7 crossings' spans: there the past
 * stays the falls (the decision of 10.12.2026: no stand-in where the knobs leave nature).
 */
function pairKeepsEnergy (step: StepSettings) {
  if (mainSpins(step) || secondSpins(step)) return kerrExact(step)
  return !(step.gravityRelativity > 0 && step.light > 0) || (step.gravityFalloff === 2 && step.gravityRelativity === 1 && step.gravityStrength === 1)
}

// What the images' line and past leave of the pushes that are not the holes', under one yes (step_past.ts's header says it)
const IMAGES_YES = '14.12.2026, F43, the operator\'s standing word of 09.12.2026'

// What the field leaves of a star system's bodies, under one yes
const SYSTEM_YES = '26.12.2026, the operator\'s standing word of 09.12.2026'

export const FIELD_LAWS: readonly FieldLaw[] = [
  {
    name: 'a second hole',
    acts: step => step.companionRadius > 0,
    past: {
      // Its birth's energy in the pull of both (pairEnergy)
      born: true,
      crossings: pairKeepsEnergy,
      damped: false,
      swirled: false,
      grown: pairKeepsEnergy,
      fall: false,
      // In passes on the card, where its cycles end (pairCarried of newborn_swirl.ts)
      stream: true,
      orbit: false,
      sheet: false
    }
  },
  {
    // The second hole's spin counts with it: what a second hole's row refuses, its spin does not ask again
    name: 'a spin',
    acts: step => mainSpins(step) || secondSpins(step),
    past: {
      born: true,
      crossings: true,
      damped: step => !mainSpins(step),
      swirled: step => !mainSpins(step),
      grown: false,
      fall: step => !mainSpins(step),
      stream: true,
      // Kerr's integrals place both at nature's knobs (E13e), the sheet's by the spin's part along its normal
      orbit: step => !mainSpins(step) || kerrExact(step),
      sheet: step => sheetSpinOf(step) === 0 || kerrExact(step)
    }
  },
  {
    name: 'a growing or shrinking space',
    acts: step => step.expansion !== 0,
    past: {
      born: false,
      crossings: false,
      damped: false,
      swirled: { unasked: 'with a flight the crossings refuse it; with none the span measured under Orbital Force alone is taken, 8 to 1 024 times the falls the past would be else' },
      grown: true,
      fall: false,
      stream: false,
      // The growth's push and carry move matter in orbit by a law the step alone holds, round a lone still hole (E40) and
      // round one that spins (E38)
      orbit: step => !(step.holeLift > 0) && !(step.spinGrowth > 0),
      // The sheet takes the push round a lone still hole alone (sheetFall)
      sheet: step => !(step.holeLift > 0)
    },
    // Round a pair's static frame; round a lone hole the push stands in the hole's own pull (bodyPull, kerrPull)
    push: {
      at: 'beside',
      space: `      // Within a pair's static frame in a growing space the growth's push about the frame's centre, H^2 R (E38), which on
      // the pair's metric its lapse gives (pairGrown)
      if (!paired && pairGrown.x > 0.0) force += pairGrown.x * light * light * (at - pairGrown.y * centres[0] - pairGrown.z * centres[1]);
`,
      floor: `        // Within a pair's static frame in a growing space the growth's push about the frame's centre, H^2 R, read where
        // the place stands in the coordinates, as outside the floor (pairGrown, E38)
        if (pairGrown.x > 0.0) force += pairGrown.x * light * light * (labAt - pairGrown.y * centres[0] - pairGrown.z * centres[1]);
`,
      sheet: { notThere: 'the sheet is the main hole\'s equator, whose own push stands in holePull\'s line' },
      line: {
        leavesOut: 'the growth\'s push about a pair in the pull and its rate; the chord\'s speed has it',
        stopsHolding: 'round a pair in a growing space, over a delay as long as 1 / H',
        wouldCost: 'the frame\'s centre and push handed the line, a few operations a particle',
        yes: '13.12.2026, F43\'s first part, the operator\'s standing word of 09.12.2026'
      },
      stepped: {
        leavesOut: 'every push of the growth where the camera does not move with it: nothing is stepped back there',
        stopsHolding: 'under Expansion round a pair or a spin',
        wouldCost: 'the static frame\'s hand-over and carry run backward in pastStep',
        yes: IMAGES_YES
      }
    }
  },
  {
    name: 'Orbital Force',
    acts: step => step.orbitalStrength !== 0,
    past: {
      born: { unasked: 'the medium keeps no energy; the past that follows is stepped from wherever the newborn starts' },
      crossings: { unasked: 'where no span was measured under it the one without it stands (E22)' },
      damped: { unasked: 'where no span was measured under it the one without it stands (E22)' },
      swirled: true,
      grown: false,
      fall: false,
      stream: true,
      // Matter in orbit and on the sheet feels none of it
      orbit: true,
      sheet: true
    }
  },
  {
    name: 'Inertia below 1',
    acts: step => !(step.gravityInertia >= 1),
    past: {
      born: false,
      crossings: false,
      damped: true,
      swirled: false,
      // (settleSteps takes the longer of it and the falls the drag makes)
      grown: true,
      fall: true,
      stream: true,
      // Matter in orbit and on the sheet keeps all its speed
      orbit: true,
      sheet: true
    }
  },
  {
    name: 'the flight',
    acts: step => step.speed !== 0,
    past: { born: true, crossings: true, damped: true, swirled: true, grown: true, fall: false, stream: false, orbit: true, sheet: true }
  },
  {
    name: 'a shape\'s hold',
    acts: step => step.shapeHeld > 0,
    past: {
      born: { unasked: 'what the shape takes is laid by its own loop from wherever it starts' },
      crossings: false,
      damped: false,
      swirled: false,
      grown: false,
      fall: false,
      stream: false,
      orbit: { unasked: 'what the shape claims of it leaves its orbit for the shape\'s own loop' },
      sheet: true
    }
  },
  {
    // Collisions and Pressure: matter in orbit and a torn star's (isGas) alone
    name: 'the gas',
    acts: step => step.fieldCollisions > 0 || step.fieldPressure > 0,
    past: {
      born: true,
      crossings: true,
      damped: true,
      swirled: true,
      grown: true,
      fall: true,
      stream: step => !(step.fieldOrbit > 0),
      orbit: false,
      sheet: true
    },
    push: {
      at: 'after',
      space: `      // Gas pushes from where it is dense to where it is thin (Pressure)
      if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, at - centres[0], radius);
`,
      floor: '        if (byMain && gas.grade != vec2(0.0)) force += gasPush(gas, labAt - centres[0], radius);\n',
      sheet: { notThere: 'the gas\'s map is of matter in space (step_gas.ts)' },
      line: {
        leavesOut: 'the gas\'s push in the pull and its rate; the chord\'s speed has it',
        stopsHolding: 'where Pressure turns matter within its light\'s delay',
        wouldCost: 'the gas\'s four cells read again a particle',
        yes: '13.12.2026, F43\'s first part, the operator\'s standing word of 09.12.2026'
      },
      stepped: {
        leavesOut: 'the gas\'s push over the delay',
        stopsHolding: 'where Pressure turns matter within its light\'s delay',
        wouldCost: 'the gas\'s four cells read at every piece of the past',
        yes: IMAGES_YES
      }
    }
  },
  {
    // Star System: its bodies' pull beside the holes', less what they pull the holes' centre with (systemPush,
    // step_system.ts, which says the frame it is counted in)
    name: 'the bodies of a star system',
    acts: step => step.systemBodies > 0,
    past: {
      born: { unasked: 'their pull at the far end adds no energy a newborn\'s speed there would show; the past that follows is stepped among them' },
      crossings: false,
      damped: false,
      swirled: false,
      grown: false,
      fall: false,
      stream: false,
      orbit: false,
      // What lives on the sheet feels none of them (below)
      sheet: true
    },
    push: {
      at: 'beside',
      space: `#if STEP_SYSTEM
      // The bodies of a star system, by its own speed where both holes' space carries it, w - b T (pairWhirled); one whose
      // surface its last move met has it
      {
        float gone = s_frameScale > 0.0 ? 1.0 - left / s_frameScale : 1.0;
        float systemChanges = 0.0;
        bool took;
#if STEP_PAIR
        vec3 own = beside ? kept - carry * pairOwnTime(kept, hx, hy, hz, lapse, light) : kept;
#else
        vec3 own = kept;
#endif
        force += systemPush(moveFrom, at, own, systemGone, gone, orbiting, light, nearest, room, wide, toward, systemChanges, took);
        systemGone = gone;
        if (took) {
          taken = 3;
          break;
        }
      }
#endif
`,
      floor: {
        leavesOut: 'the bodies\' tide on matter within the floor of a hole of a pair that moves or spins',
        stopsHolding: 'a body within some two Schwarzschild radii of a hole, which takes it there',
        wouldCost: 'the bodies\' loop written out a second time, in the floor\'s own loop, and with it the step\'s cold compile',
        yes: SYSTEM_YES
      },
      sheet: {
        leavesOut: 'the bodies\' pull on what lives on the sheet, the main hole\'s equator drawn as a surface, and their wells in it',
        stopsHolding: 'beside a body heavy or near enough to turn matter that goes round the hole within Disc Reach',
        wouldCost: 'the bodies\' places on the surface and their pull in its two directions, a loop over them a piece',
        yes: SYSTEM_YES
      },
      line: `#if STEP_SYSTEM
    pull += systemHolds(at, speed, light);
#endif
`,
      stepped: `#if STEP_SYSTEM
    float systemChanges = pastAmong && !opens ? systemReads(at, w, pastFar) : 0.0;
    force += pastHeld;
    if (pastAmong) {
      nearest = min(nearest, pastNear.x);
      wide = min(wide, pastNear.z);
      if (pastNear.y < room) { room = pastNear.y; toward = pastToward; }
    }
#endif
`
    }
  },
  {
    name: 'Orbit Drag',
    acts: step => step.fieldViscosity > 0,
    // It ends a frame of matter in orbit and on the sheet, whose pasts carry it over their own spans (orbitSpan, sheetSpan)
    past: { born: true, crossings: true, damped: true, swirled: true, grown: true, fall: true, stream: true, orbit: true, sheet: true }
  },
  {
    name: 'a blast\'s sweep',
    acts: step => step.blastPush > 0,
    // The past sweeps nothing: the front stands where the frame has it (settleStepNumbers)
    past: { born: true, crossings: true, damped: true, swirled: true, grown: true, fall: true, stream: true, orbit: true, sheet: true }
  }
]

/** Whether the placing `way` of the newborn's past stands at these numbers: it holds every law that acts. */
export function placingHolds (way: Placing, step: StepSettings) {
  for (let i = 0; i < FIELD_LAWS.length; i++) {
    const law = FIELD_LAWS[i]
    if (!law.acts(step)) continue
    const answer = law.past[way]
    if (answer === false || (typeof answer === 'function' && !answer(step))) return false
  }
  return true
}

/** The lines of every push in the loop `loop`, in the table's order: those `beside` the holes' or `after` the pair's metric. */
export const pushesOf = (loop: Loop, at: Push['at']) => FIELD_LAWS.map(({ push }) => {
  const line = push?.at === at ? push[loop] : ''
  return typeof line === 'string' ? line : ''
}).join('')
