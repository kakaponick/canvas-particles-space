// A blast's matter front sweeping the field it overtakes (E10), a part of the field's step that field_step.ts
// joins: blastAt, where the blast stands in the scene, and blastSweep, the push the front gives what it overtakes,
// with sweptSpeed, the speed by the particle's own clock that its push asks. SPACE_BLAST_GLSL is a block of
// stepSpace's text (step_space.ts) that calls it where the frame's loop has ended. Its numbers are the step's
// (s_blastPush, s_blastSpeed, s_blastFront: blastStepNumbers in scene.ts's advance), 0 while no front pushes, so
// the block costs a comparison a particle then (docs/scene/flight.md, "A blast's front sweeps the field").

export const BLAST_GLSL = `  // Where the blast happened in the scene: at the hole's depth, where the camera at rest shows the hole
  vec3 blastAt (vec2 vanish, float worldPerPixel, float pivot) {
    return vec3((vec2(s_revealX, s_revealY) - vanish) * worldPerPixel, pivot);
  }

  // The speed along a way, by a body's own clock and in light's, that carries it "far" of light's speed along it by
  // a far camera's clock, its speed across the way "acrossSq" (its square) kept. Away from every hole the far
  // camera's time runs sqrt(1 + u^2) times its own at Far Clock 1 and as its own at 0, the loop's pace a mix of the
  // two by Far Clock (ownClock and the free clock of step_space_clock.ts): at both ends a closed form, between them
  // Newton's root of u (1 - F + F / sqrt(1 + u^2 + across^2)) = far from u = far, which rises to it from below, the
  // function rising and bending down, BLAST_ROUNDS times (eight take it to a float's last digit from Far Clock 0.01
  // to 0.99 at Matter Speed's top, each halving what is left at the least).
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 13.12.2026, E10 of docs/physics_plan.md: the clock of free space. What it leaves out: the
  // holes' wells and turn of space on the swept body's clock, so within a hole's reach the far speed it is given is
  // short of the front's by the well's pace, about sqrt(1 - r_s / r): where it stops holding, swept within some 10 r_s
  // of the hole, 5% there and 0.5% at 100 r_s, the front's first half second at the defaults (a frame's sweep of
  // 8.6 px then trails the front by 0.4 px a frame, and the hole's pull holds it more). What nature's law would cost:
  // the loop's own clocks (ownClock, kerrClock, pairClock) read in this solve, a second writing of each in the step's
  // text, which the compiler works through again, for the few particles a frame sweeps up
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

  // The front's push on what it overtook this frame, from "from" where the frame began to "at" where it ends, its
  // speed kept "kept", the front round "centre", light's speed "light" (scene units a 60 Hz frame). The front is a
  // sphere whose radius grows at s_blastSpeed of light's speed by the far camera's clock to s_blastFront at the
  // frame's end. What it overtook (outside it at the start, inside at the end) it takes along: its speed out from the
  // blast is made s_blastPush of light's by the far camera's clock if it was slower, its speed across kept, as a
  // shock keeps the speed along its face. Both moved evenly through the frame, so the front met it where the share
  // of the frame its gap closed in is; from there it moves at the new speed, which carries it on by the difference
  // for the rest of the frame
  void blastSweep (vec3 from, inout vec3 at, inout vec3 kept, vec3 centre, float light) {
    float end = s_blastFront;
    float start = end - s_blastSpeed * light * s_frameScale;
    float before = length(from - centre);
    vec3 outward = at - centre;
    float after = length(outward);
    if (before <= start || after > end || after <= 0.0 || light <= 0.0) return;
    vec3 way = outward / after;
    float along = dot(kept, way) / light;
    vec3 across = kept - along * light * way;
    float acrossSq = dot(across, across) / (light * light);
    float pushed = sweptSpeed(s_blastPush, acrossSq);
    if (pushed <= along) return;
    float met = (before - start) / max(before - start + end - after, 0.000001);
    float pace = mix(1.0, inversesqrt(1.0 + dot(kept, kept) / (light * light)), s_gravityFarClock);
    at += way * (s_blastPush - along * pace) * light * (1.0 - met) * s_frameScale;
    kept = across + pushed * light * way;
  }
`

// The block of stepSpace's text where its loop has ended, before Expansion carries the frame's end: what a horizon
// took, what is not moved by its own speed and what the jets' field holds the front does not move
export const SPACE_BLAST_GLSL = `    // A blast's matter front takes along what it overtook (blastSweep, step_blast.ts)
    if (s_blastPush > 0.0 && taken == 0 && inertial && !tied) blastSweep(was, at, kept, blastAt(vanish, worldPerPixel, pivot), light);
`
