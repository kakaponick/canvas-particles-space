// A blast's matter front sweeping the field it overtakes: a part of the field's step, joined by field_step.ts
// (docs/scene/flight.md, "A blast's front sweeps the field").
// - SPACE_BLAST_GLSL, a block of stepSpace's text (step_space.ts), calls blastSweep
// - the step's numbers s_blastPush, s_blastSpeed, s_blastFront (blastStepNumbers in scene.ts's advance) are 0 while no
//   front pushes: the block then costs a comparison a particle
import { SWEPT_FASTEST } from './blast'

export const BLAST_GLSL = `  // Where the blast happened in the scene: at the hole's depth, where the camera at rest shows the hole
  vec3 blastAt (vec2 vanish, float worldPerPixel, float pivot) {
    return vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, pivot);
  }

  // u, the speed along a way by a body's own clock, in light's, that makes "far" of light's along it by a far camera's
  // clock, its speed across the way kept ("acrossSq" its square). Away from every hole the far camera's time runs
  // sqrt(1 + u^2 + across^2) times the body's at Far Clock 1 and as the body's at 0, the loop's pace a mix of the two
  // by Far Clock F (ownClock and the free clock of step_space_clock.ts): a closed form at both ends, between them
  // Newton's root of u (1 - F + F / sqrt(1 + u^2 + across^2)) = far from u = far, which rises to it from below (the
  // function rises and bends down), BLAST_ROUNDS times: eight reach a float's last digit from Far Clock 0.01 to 0.99 at
  // Matter Speed's top, each halving what is left at the least.
  // A simplification, yes of 13.12.2026 by the operator's standing word of 09.12.2026: the clock of free space. Left
  // out: the holes' wells and turn of space on the swept body's clock, so within a hole's reach the far speed it is
  // given is short of the front's by the well's pace, about sqrt(1 - r_s / r). Stops holding: swept within some 10 r_s
  // of the hole, 5% there and 0.5% at 100 r_s, the front's first half second at the defaults (a frame's sweep of 8.6 px
  // then trails the front by 0.4 px a frame, and the hole's pull holds it more). Nature's law would cost: the loop's
  // own clocks (ownClock, kerrClock, pairClock) read in this solve, a second writing of each in the step's text,
  // compiled again, for the few particles a frame sweeps up
  const int BLAST_ROUNDS = 8;
  float sweptSpeed (float far, float acrossSq) {
    if (s_gravityFarClock <= 0.0) return far;
    if (s_gravityFarClock >= 1.0) return far * sqrt((1.0 + acrossSq) / (1.0 - far * far));
    float u = far;
    for (int i = 0; i < BLAST_ROUNDS; i++) {
      float q = inversesqrt(1.0 + u * u + acrossSq);
      float pace = 1.0 - s_gravityFarClock + s_gravityFarClock * q;
      float slope = 1.0 - s_gravityFarClock + s_gravityFarClock * (1.0 + acrossSq) * q * q * q;
      u -= (u * pace - far) / slope;
    }
    return u;
  }

  // The front's hold on what it meets this frame, moved "from" to "at", keeping "kept", the front round "centre",
  // "light" light's speed (scene units a 60 Hz frame). The front is a sphere whose radius grows at s_blastSpeed of
  // light's by the far camera's clock, to s_blastFront at the frame's end.
  // - What was outside it at the frame's start and inside at its end has its speed out from the blast raised to
  //   s_blastPush of light's by the far camera's clock if it was slower, its speed across kept, as a shock keeps the speed
  //   along its face. Both move evenly through the frame, so the front met it at the share of the frame its gap closed in;
  //   for the rest of the frame the new speed carries it on by the difference.
  // - What was within it, or on it (RIDES of light's way in the frame, a float's rounding of a place at the hole's depth),
  //   and would run out through it ends the frame on it, no faster out than the front itself: an exploding star's shell
  //   slows as it gathers gas, and what it gathered slows with it.
  // A simplification of the second, yes of 27.12.2026 by the operator's standing word of 09.12.2026: matter without a
  // pressure is held by the front's place alone. Left out: the gas's own flow behind the shock, which leaves what is swept
  // in a layer a twelfth of the radius deep, moving at three quarters of the shock's speed and less inward (Sedov's), where
  // here all of it rides the shock's face. Stops holding: nowhere in the knobs' ranges does it move the front, and an old
  // remnant's shell is drawn as deep as nature's only by its own passes. Nature's law would cost: a gas's equations for the
  // field, which its particles do not carry
  const float RIDES = 0.001;
  void blastSweep (vec3 from, inout vec3 at, inout vec3 kept, vec3 centre, float light) {
    float end = s_blastFront;
    float start = end - s_blastSpeed * light * s_frameScale;
    float before = length(from - centre);
    vec3 outward = at - centre;
    float after = length(outward);
    if (after <= 0.0 || light <= 0.0) return;
    bool within = before <= start + RIDES * light * s_frameScale;
    if (within == (after <= end)) return;
    vec3 way = outward / after;
    float along = dot(kept, way) / light;
    vec3 across = kept - along * light * way;
    float acrossSq = dot(across, across) / (light * light);
    float pushed = sweptSpeed(within ? min(s_blastSpeed, ${SWEPT_FASTEST}) : s_blastPush, acrossSq);
    if (within) {
      at = centre + way * end;
      kept = across + min(along, pushed) * light * way;
      return;
    }
    if (pushed <= along) return;
    float met = (before - start) / max(before - start + end - after, 0.000001);
    float pace = mix(1.0, inversesqrt(1.0 + dot(kept, kept) / (light * light)), s_gravityFarClock);
    at += way * (s_blastPush - along * pace) * light * (1.0 - met) * s_frameScale;
    kept = across + pushed * light * way;
  }
`

// Goes where stepSpace's loop has ended, before Expansion carries the frame's end
export const SPACE_BLAST_GLSL = `    // A blast's matter front takes along what it overtook (blastSweep, step_blast.ts)
    if (s_blastPush > 0.0 && taken == 0 && inertial) blastSweep(was, at, kept, blastAt(vanish, worldPerPixel, pivot), light);
`
