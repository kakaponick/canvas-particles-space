// The time a piece of the field's loop in space takes (stepSpace, step_space.ts), a block of its text that
// step_space.ts joins where it stands, so the step's text is the one the loop would hold whole: the piece of the
// far camera's time, its own time and its time s in it, found where its move is halfway, and with them a
// spinning hole's turn of the piece, read at that same middle. It reads the loop's own names (the holes' list,
// where the particle stands and what it keeps, the push that opens the piece, the constants a spinning hole
// opened it with) and the laws' clocks (step_laws.ts, step_kerr.ts, step_pair.ts), and leaves the loop piece,
// span, spanS, the clock and each spinning hole's rate of turn at the middle (middle).
export const SPACE_CLOCK_GLSL = `      // The piece it takes, of the far camera's time, and its own time and its time s in it. Its own clock
      // runs at a pace of the far camera's (ownClock, round a spinning hole kerrClock; at Far Clock's share)
      // and s at 1 / sPace of its own, and both change along the piece: so its own time is the far camera's
      // at the pace where its move is halfway, the move at the speed the opening kick of that time leaves,
      // and a round finds that middle from the time the round before gave. The first round is where the
      // piece starts, whose pace bounds its own time (the turn of space carries it round besides); while a
      // clock changes, two more at its middle follow. Near a horizon the pace falls two or three times over a
      // piece: the pace where it starts ended a fall from rest there 0.5 to 2 frames before the geodesic's far
      // camera does, a middle found once (from that pace) lay deeper than the move reached and ended it up to
      // 5 frames late, and a middle found twice ends it within 0.3 of a frame. A middle is taken no nearer a
      // hole that does not spin than the sphere that takes what reaches it, inside which its clock stops
      // A spinning hole's turn of the piece is its rate at that middle, where the clock is read, times the piece's
      // s. The turn's rate and the far camera's time both grow as 1 / Delta toward the horizon, and read at one
      // place they leave the turn a far camera sees, radians of its own second, as smooth as nature has it: a / r_+
      // at the horizon whatever the body's constants. Summed from the piece's two ends beside a clock read at its
      // middle, the two rules' errors added, a quarter of the square of the share of its room a piece crossed, and
      // only the turn's speed bounded by the room hid it: a step of the past round 0.9 took up to 175 rounds so
      // (590 round 0.998) and ended 0.020 of its room from where finer pieces end it, where 87 now end it within
      // 0.007 (scripts/laws/birth.mjs, "Near a lone spinning hole"). Where no clock changes (Relativity 0 and Far
      // Clock 0) the middle is found once, for the turn
      float piece = left;
      float guess = 0.0;
      vec2 clock = vec2(1.0);
      bool spun = opened[0] || opened[1];
      int rounds = s_farClock > 0.0 || (s_relativity > 0.0 && spun) ? 2 : (spun ? 1 : 0);
      float middle[2] = float[2](0.0, 0.0);
      for (int k = 0; k <= rounds; k++) {
        vec3 moving = streamKick(kept, flow, force * sPace + openForce + swirlAim, 0.5 * guess, orbiting, swirlRate, turnOpen);
        vec3 there = at + moving * (0.5 * guess);
        clock = vec2(1.0);
        for (int h = 0; h < holes; h++) {
          if (!by[h]) continue;
          vec3 from = there - centres[h];
          float away = max(length(from), 1.0);
          if (spins[h] > 0.0 && !paired) {
            if (s_farClock > 0.0) clock.x *= mix(1.0, kerrClock(from / (shadows[h] / SHADOW_RADII), axes[h], spins[h], held[h]).x, s_farClock);
            float lean = 0.5 * spins[h] * (shadows[h] / SHADOW_RADII) * dot(from, axes[h]) / (away * away);
            clock.y *= 1.0 + s_relativity * lean * lean;
            if (k == rounds) {
              vec2 turn = kerrTurn(from / (shadows[h] / SHADOW_RADII), axes[h], spins[h], held[h]);
              middle[h] = (dragAt(away, shadows[h]) * turn.x + s_relativity * turn.y) * (light / (shadows[h] / SHADOW_RADII));
            }
          } else if (s_farClock > 0.0) {
            clock.x *= mix(1.0, ownClock(from, max(away, captures[h]), shadows[h], moving, light), s_farClock);
          }
        }
        if (s_farClock > 0.0 && !byMain && !bySecond && light > 0.0) clock.x = mix(1.0, inversesqrt(1.0 + dot(moving, moving) / (light * light)), s_farClock);
        // Where both pull, the exact pair's clock is its metric's; elsewhere each hole's clock counts the slowing
        // its speed alone gives (ownClock, kerrClock), which is one, and it is taken once (E13b)
        else if (s_farClock > 0.0 && byMain && bySecond && light > 0.0) clock.x = paired ? mix(1.0, pairClock(there, moving,
          pairAt(turn, left - (guess > 0.0 ? 0.5 * piece : 0.0)), pairSizes, light, holes), s_farClock) :
          clock.x / mix(1.0, inversesqrt(1.0 + dot(moving, moving) / (light * light)), s_farClock);
        if (k == 0 && inertial && nearest < 1.0e17) {
          // Its own motion by its room; a spinning hole's turn, taken whole as a turn, by its distance
          float fast = max(length(kept), sqrt(length(force + openForce) * nearest));
          float bound = FIELD_PIECE * room / max(fast * clock.x / clock.y, 0.000001);
          if (turnSpeed > 0.0) bound = min(bound, FIELD_PIECE * nearest / max(turnSpeed * clock.x / clock.y, 0.000001));
          if (i < pieces - 1) piece = min(left, bound);
          else rushed = max(left - bound, 0.0);
        }
        guess = piece * clock.x / clock.y;
      }
      float span = piece * clock.x;
      spanS = guess;
`
