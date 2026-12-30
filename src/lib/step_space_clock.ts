// The time a piece of stepSpace's loop in space takes, a block of its text that step_space.ts joins where it stands, so
// the step's text is the one the loop would hold whole: the piece of the far camera's time, its own time and its time s
// in it, from its clock where it starts and where its move is halfway, and with them a spinning hole's turn of the
// piece, read with the clock.
// - Reads the loop's own names and the laws' clocks (step_laws.ts, step_kerr.ts, step_pair.ts).
// - Leaves the loop piece, span, spanS, the clock and each spinning hole's turn of the piece for each frame of it
//   (middle).
// - `own` writes the round of a body inside the floor of a hole of a pair that moves or spins, in that hole's own
//   frame, which the floor's loop runs (step_space_pair.ts): the pair's metric is not read, so its clock is the frame's
//   alone, Kerr's round a spinning hole with the constants the floor's loop opened the piece with (ownHeld), its turn
//   the piece's one (middle[0]). Without it the text is the round of every other body, which holds none of the frame's.
const spaceClockGlsl = (own: boolean) => `      // The piece it takes, of the far camera's time, and its own time and its time s in it. Its own clock
      // runs at a pace of the far camera's (ownClock, round a spinning hole kerrClock; at Far Clock's share) and s at 1
      // / sPace of its own, and both change along the piece.
      // - The first round reads them where the piece starts, whose pace of s bounds it: the most s its own motion
      //   allows (pieceSpan), over that pace.
      // - While Far Clock slows the clock the pace's slope along s is read from there to where the move is halfway, and
      //   the far time is taken in s as the pace falls along it, an exponential of the far time (ownSpan: the tortoise
      //   radius's law, along which a fall nears a horizon evenly); the last round reads it again at the middle of the
      //   far time, where the turn is read with it. So taken, no room bounds a fall into a still hole. Read at the
      //   middle of the move alone, the pace ended a fall from rest within 0.3 of a frame of the geodesic's far camera
      //   only while the room bounded each piece, ten for each e-fold of the room a fall crossed.
      // - Where the pace quickens along s (a climb out of the well) the piece is held to the far time of its most s
      //   (farSpan).
      // - In a moving hole's own frame its clock there is read where its move there is halfway, and the far camera's
      //   time is gamma (dt' + beta . dx' / c) of that frame's (ownPace).
      // - Where no clock changes (Far Clock 0) the move's middle is read once for a spinning hole's turn, and twice
      //   while Relativity changes s's pace.
      // - A middle is taken no nearer a hole that does not spin than the sphere that takes what reaches it, inside
      //   which its clock stops.
      // - A spinning hole's turn of the piece is its rate where the clock is read times the piece's s there, a turn for
      //   each frame of the far camera's. The turn's rate and the far camera's time both grow as 1 / Delta toward the
      //   horizon, and read at one place they leave the turn a far camera sees, radians of its own second, as smooth as
      //   nature has it: a / r_+ at the horizon whatever the body's constants. Summed from the piece's two ends beside
      //   a clock read at its middle, the two rules' errors add, a quarter of the square of the share of its room a
      //   piece crossed, which only bounding the turn's speed by the room hides: a step of the past round 0.9 took up
      //   to 175 rounds so (590 round 0.998) and ended 0.020 of its room from where finer pieces end it
      //   (scripts/laws/birth.mjs, "Near a lone spinning hole").
      float piece = left;
      float guess = 0.0;
      vec2 clock = vec2(1.0);
      bool spun = ${own ? 'ownOpened' : 'opened[0] || opened[1]'};
      int rounds = s_gravityFarClock > 0.0 || (s_gravityRelativity > 0.0 && spun) ? 2 : (spun ? 1 : 0);
      float middle[2] = float[2](0.0, 0.0);
      // It keeps its speed in McVittie's comoving frame round a lone still hole: a body space carries, not one the
      // hole's static frame holds
      bool comoved = pushed < 0.0;
      // The pace of s against the far camera's time where the piece starts, its slope along s, and the most s
      float start = 1.0;
      float slope = 0.0;
      float most = 1.0e18;
      for (int k = 0; k <= rounds; k++) {
        vec3 moving = streamKick(kept, flow, force * sPace + openForce + swirlAim, 0.5 * guess, orbiting, swirlRate, turnOpen);
        float reach = s_gravityFarClock > 0.0 && k > 0 && k == rounds ? ownSpan(0.5 * piece, start, slope) : 0.5 * guess;
        vec3 there = at + moving * reach;
        clock = vec2(1.0);
${own ? '' : `        for (int h = 0; h < holes; h++) {
          if (!by[h]) continue;
          vec3 from = there - centres[h];
          float away = max(length(from), 1.0);
#if STEP_SPIN
          if (spins[h] > 0.0 && !paired) {
            grownFor(h);
            if (s_gravityFarClock > 0.0) clock.x *= mix(1.0, kerrClock(from / (shadows[h] / SHADOW_RADII), axes[h], spins[h], held[h]).x, s_gravityFarClock);
            float lean = 0.5 * spins[h] * (shadows[h] / SHADOW_RADII) * dot(from, axes[h]) / (away * away);
            clock.y *= 1.0 + s_gravityRelativity * lean * lean;
            if (k == rounds) {
              middle[h] = kerrRate(from, away, axes[h], spins[h], held[h], shadows[h], light);
            }
          } else if (s_gravityFarClock > 0.0 && !comoved) {
#else
          if (s_gravityFarClock > 0.0 && !comoved) {
#endif
            clock.x *= mix(1.0, ownClock(from, max(away, captures[h]), shadows[h], moving, light, lifts[h]), s_gravityFarClock);
          }
        }
`}${own ? `        // In a hole's frame (E67, E66) each hole's clock where the move there is read: the hole's own by the far
        // camera's pace of its frame (ownPace) at its speed there, dx' / dtau, which round a spinning hole is Kerr's
        // clock with the piece's constants and the motion its w gives (kerrMotion), s's pace its Sigma / r^2 and at the
        // last round its turn's rate there; the other's where that place stands in the coordinates, the two holes
        // written out with no loop of their own
        vec3 motion = moving;
        if (ownOpened) {
          float away = max(length(there), 1.0);
          float lean = 0.5 * spins[ownHole] * schwarzschild * dot(there, axis) / (away * away);
          clock.y = 1.0 + s_gravityRelativity * lean * lean;
          if (k == rounds) {
            middle[0] = kerrRate(there, away, axis, spins[ownHole], ownHeld, shadows[ownHole], light);
          }
        }
        if (s_gravityFarClock > 0.0) {
          vec4 boost = ownBoost;
          int other = 1 - ownHole;
          float rate;
          if (ownOpened) {
            grownFor(ownHole);
            rate = kerrClock(there / schwarzschild, axis, spins[ownHole], ownHeld).x;
            motion = kerrMotion(there, moving, ownHeld.x, axis, spins[ownHole], schwarzschild, light);
          } else rate = ownClock(there, max(max(length(there), 1.0), captures[ownHole]), shadows[ownHole], moving, light, lifts[ownHole]);
          clock.x = mix(1.0, ownPace(rate, motion, boost, light), s_gravityFarClock);
          vec3 from = centres[ownHole] + labPlace(there, boost) - centres[other];
          if (by[other]) clock.x *= mix(1.0, ownClock(from, max(max(length(from), 1.0), captures[other]), shadows[other], motion, light, lifts[other]), s_gravityFarClock);
        }
` : ''}        // That frame's clock (comovingClock), at any distance, as space carries it at any distance
        if (s_gravityFarClock > 0.0 && comoved) clock.x = mix(1.0, comovingClock(comoving(there - centres[0]), normalize(there - centres[0]), moving, light), s_gravityFarClock);
        else if (s_gravityFarClock > 0.0 && !byMain && !bySecond && light > 0.0) clock.x = mix(1.0, inversesqrt(1.0 + dot(moving, moving) / (light * light)), s_gravityFarClock);
        // Where both pull, the exact pair's clock is its metric's; elsewhere each hole's clock counts the slowing its
        // speed alone gives (ownClock, kerrClock), which is one, and it is taken once
${own ? '' : '#if STEP_PAIR\n'}        else if (s_gravityFarClock > 0.0 && byMain && bySecond && light > 0.0) clock.x = ${own ? '' : `paired ? mix(1.0, pairClock(there, moving,
          pairAt(turn, left - (guess > 0.0 ? 0.5 * piece : 0.0)), pairSizes, light, holes), s_gravityFarClock) :
          `}clock.x / mix(1.0, inversesqrt(1.0 + dot(${own ? 'motion, motion' : 'moving, moving'}) / (light * light)), s_gravityFarClock);
${own ? '' : `#else
        else if (s_gravityFarClock > 0.0 && byMain && bySecond && light > 0.0) clock.x = clock.x / mix(1.0, inversesqrt(1.0 + dot(moving, moving) / (light * light)), s_gravityFarClock);
#endif
`}        float pace = clock.x / clock.y;
        if (k == 0) {
          start = max(pace, 1.0e-20);
#if STEP_DRIFT
          if (nearest < 1.0e17) {
#else
          if (inertial && nearest < 1.0e17) {
#endif
            // Its own motion by its room along the radius and its width any way; a spinning hole's turn, taken whole as
            // a turn, by its distance (pieceSpan); under Inertia below 1 the drag's error as the pull changes along the
            // piece, the pull falling by Pull Falloff's powers and Relativity's two more (dragSpan). At Inertia 0 its
            // motion is the speed the place gives it, and the pull speeds it no more
#if STEP_DRIFT
            most = pieceSpan(inertial ? kept : moving, inertial ? length(force + openForce) : 0.0, toward, room, wide, nearest, turnSpeed, 1.0);
#else
            most = pieceSpan(kept, length(force + openForce), toward, room, wide, nearest, turnSpeed, 1.0);
#endif
            if (inertial && s_gravityInertia < 1.0) {
              vec2 dragged = dragOf(orbiting, swirlRate);
              most = min(most, dragSpan(kept, length(force + openForce), toward, nearest, s_gravityFalloff + (s_gravityRelativity > 0.0 ? 2.0 : 0.0), dragged.x, dragged.y, light));
            }
            float bound = most / start;
            if (i < pieces - 1) piece = min(left, bound);
            else rushed = max(left - bound, 0.0);
          }
          guess = piece * start;
        } else if (s_gravityFarClock > 0.0) {
          slope = reach > 0.0 ? (pace - start) / reach : 0.0;
#if STEP_DRIFT
          if (nearest < 1.0e17 && i < pieces - 1)
#else
          if (inertial && nearest < 1.0e17 && i < pieces - 1)
#endif
          piece = min(piece, farSpan(most, start, slope));
          guess = ownSpan(piece, start, slope);
        } else guess = piece * pace;
      }
      middle[0] *= clock.x / clock.y;
      middle[1] *= clock.x / clock.y;
      float span = guess * clock.y;
      spanS = guess;
`

export const SPACE_CLOCK_GLSL = spaceClockGlsl(false)
export const SPACE_OWN_CLOCK_GLSL = spaceClockGlsl(true)
