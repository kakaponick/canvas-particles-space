import { STREAMS, streamGlslBy } from './step_chance'

// The end of a frame in stepSpace's loop as the step of the newborn's past takes it: a block of the loop's text that
// step_space.ts joins in place of the frame's own end, in the past's program alone, so the frame's step is the text it
// was. It reads the loop's own names and main's count of the draw's steps (pastTaken, field_step.ts).
// - A draw of the past takes many steps (u_steps), and the card runs a group of its threads, 32 on the cards this scene
//   is built for, through each round of the loop together. Threads that go back to main after each step make the group
//   pay, step after step, the rounds of its deepest body, the sum of its steps' mosts. A body that ends a step in space
//   and stays in the field goes on here to its next step instead, so a group pays the most of its threads' sums.
// - On the step's model of the spinning close pairs (scripts/laws/birth.mjs), 1 500 first particles over 40 steps of
//   the past: back to main each step a group paid 18.3, 23.6 and 20.9 rounds a step; the most of its threads' sums is
//   6.1, 7.2 and 9.4; with a thread going back to main where a horizon takes it or it leaves the field, as it does
//   here, 7.9, 8.7 and 10.8.
// - What main and the loop's end do between two steps is done here, so the next step is the same arithmetic and writes
//   the same record: the speed kept beside space's own made its own again (step_space_whirl.ts), the record's place and
//   speed and the root of its clock, main's chance for the step's number (rebirth draws from it), and the loop's start.
//   What that end would write and the next step throw away (the stroke, its light, the ring's) is not worked out.
// - It goes on only where nothing else between two steps reads the step: matter that keeps its speed, in a past with no
//   passes, no tear, no shape, no gas, no Expansion and no change of the flight; the rest ends its step in main as a
//   frame does.
export const SPACE_PAST_GLSL = `      if (left <= 0.0) {
        bool onward = inertial && !outside && taken == 0 && pastTaken + 1u < max(u_steps, 1u) &&
#if STEP_STREAM
          u_redrawSpan == 0u &&
#endif
#if STEP_SHAPE
          shape_held <= 0.0 &&
#endif
          s_burst <= 0.0 && gas_on <= 0.0 && s_expansion == 0.0 && s_flightBefore == s_speed && s_newbornFlight == s_speed;
        float ownTime = beside ? pairOwnTime(kept, hx, hy, hz, lapse, light) : 0.0;
        vec3 own = beside ? kept - carry * ownTime : kept;
        if (onward) onward = !(at.z <= 0.0 || (at.z > s_farZ && own.z > 0.0)) && !(hasHole && !orbiting && leftAside(at, hole, own));
        if (onward && orbiting && hasHole) {
          bool bySecond = hasSecond && dot(at - second, at - second) < dot(at - hole, at - hole);
          if (s_fieldViscosity > 0.0) {
            vec3 outward = at - (bySecond ? second : hole);
            float away = length(outward);
            if (away > 0.000001) {
              outward /= away;
              float radial = dot(own, outward);
              vec3 around = own - outward * radial;
              float turned = length(around) / away * lived;
              own = outward * radial + around * max(1.0 - s_fieldViscosity * turned, VISCOUS_KEEP);
            }
          }
          onward = length(at - hole) <= s_orbitReach * radius;
        }
        if (!onward) break;
        place.xyz = at;
        drift.xyz = own;
        // and the root of the coordinates' clock it is on, which the next step's first round reads
        drift.w = alphaOf(drift.w) + (beside && pairRootOther(kept, carry, hx, hy, hz, lapse, ownTime, light) ? ROOT_WORD : 0.0) + stillHeld;
        pastTaken++;
        age = aged(age);
        seed = ${streamGlslBy(STREAMS.chance, 'uint(gl_VertexID)', '(u_tick + pastTaken)')};
        chance();
        rushed = 0.0;
        was = at;
        kept = own;
        pair = pairAt(turn, s_frameScale);
        centres = vec3[2](hasSecond ? pair.first : hole, pair.second);
        lived = 0.0;
        nearMain = false;
        nearSecond = false;
        left = s_frameScale;
        moveFrom = at;
        closeSpan = -1.0;
        opened = bool[2](false, false);
        held = vec4[2](vec4(0.0), vec4(0.0));
        turning = float[2](0.0, 0.0);
        spanS = 0.0;
        turnOpen = vec3(0.0);
#if STEP_DRIFT
        driven = false;
#if STEP_PAIR
        drifted = false;
#endif
#endif
        beside = false;
        rode = vec3(0.0); turnedBy = vec3(0.0); carry = vec3(0.0); turnHere = vec3(0.0); hx = vec3(0.0); hy = vec3(0.0); hz = vec3(0.0);
        lapse = 1.0;
        i = -1;
        continue;
      }
`
