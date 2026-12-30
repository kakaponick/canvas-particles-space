// A whirled piece of stepSpace's loop, a block of its text that step_space.ts joins where it stands, so the step's text
// is the one the loop would hold whole: the piece of a body both holes of a spinning or moving pair pull (pairWhirled
// of step_pair_whirl.ts says what the speed kept is there: w, beside space's own). It reads the loop's own names (the
// particle's place and kept speed, the push that opens the piece, the pair, the field where the round stands: carry,
// lapse, turnHere and the space's rows) and leaves the place and the speed the piece ends with, its own time, and the
// turn it rode (rode).
// The body rides space's own velocity where the piece opens, -b, turning at the turn of space there, a rigid motion.
// The ride and the rest (the body's own motion at w less what space's velocity differs from the ride's by, and the rate
// of w less the ride's turn of it) sum to the geodesic whatever rigid motion is taken, so the piece is of the second
// order as the leapfrog is, and round a lone still hole the ride is the hole's own symmetry and costs no precision. The
// ride is taken whole, a helix, half before the move and half after it, over the far camera's time of the piece: its
// own time times dt / dtau where the move is halfway, read there with the field. So the whirl asks no pieces of its
// own: the room bounds the body's own motion alone, and the ride's speed by the body's own clock the piece by the
// distance.
// The turn is each spinning hole's Kerr omega, and near a moving hole no more: its boosted space has a turn of its own,
// of the order of r_s v / r^2, and riding half the curl of -b there moved the farthest step of the law over moving
// pairs (scripts/laws/birth.mjs, "Near a hole of a pair that moves") from 0.566 to 0.565 of its room, the pieces ending
// within 0.018 of it with the turn as it is.
// A whirled piece's width (pieceSpan's `wide`) is the room: the operator's word of 11.12.2026 (under the standing word
// of 09.12.2026), a trade of pieces for what the laws read. On the step's model of the pair's law over its three pairs
// (scripts/laws/birth.mjs, "Near a spinning hole of a pair"), the farthest a step of the past ends from the geodesic as
// a share of its room; E^2's change; the rounds a group of 32 paid a step:
// - the room: 0.045, 0.009 and 0.035; 0.018, 0.016 and 0.019; 18 to 24
// - twice the room: 0.045, 0.025 and 0.058; 0.031, 0.025 and 0.040; 14 to 16
// - the geometric mean of room and distance: 0.045, 0.018 and 0.051; 0.022, 0.027 and 0.098; 13 to 15
// - the distance: 0.046, 0.068 and 0.43, past the law's quarter
// What keeps no speed (Inertia 0) rides nothing: its w is the place's alone, the flight's with the push and the medium there,
// the push less the turn of space, which turns the place as a lone hole's does (turnAbout of stepSpace). Less space's own
// velocity by its own clock it is a speed of the coordinates, which a piece moves it at, closed by the speed's change along
// the piece (Heun's), the holes where the round has them.
export const SPACE_DRIFT_GLSL = `#if STEP_DRIFT
#if STEP_PAIR
      vec3 drifts = vec3(0.0);
      float driftsBound = 1.0e18;
      float driftsPace = 1.0;
      if (whirled && !inertial) {
        vec3 w = streamKick(kept, flow, force - pairOwnTime(kept, hx, hy, hz, lapse, light) * cross(turnHere, kept) + swirlAim, 0.0, orbiting, swirlRate, turnOpen);
        float time = pairOwnTime(w, hx, hy, hz, lapse, light);
        driftsPace = mix(1.0, 1.0 / time, s_gravityFarClock);
        drifts = (w - carry * time) * driftsPace;
        driftsBound = pieceSpan(w, 0.0, toward, room, wide, nearest, length(carry) * time, driftsPace);
        if (closeSpan >= 0.0 && drifted) at += (drifts - drove) * closeSpan;
      }
#endif
#endif
`

export const SPACE_WHIRL_GLSL = `      // A whirled piece: where both holes of a spinning pair pull, the body rides space's own velocity where
      // the piece opens, turning at the turn of space there, half before its move and half after it, and moves between
      // at its own velocity, w less what space's velocity there differs from the ride's by. The pull the closing kick
      // took was less the turn of the piece it closed; the opening one is less this piece's. Its clock where it starts
      // bounds the piece (pieceSpan, w the speed it reads: the whirl is the ride's); then the middle of its move is
      // found, once, and twice while Far Clock makes its own time the clock's: the field there gives its clock, which
      // the ride's far time is counted by, and its own velocity. The last round moves it by the field the round before
      // read
#if STEP_PAIR
#if STEP_DRIFT
      drifted = whirled && !inertial;
      if (drifted) {
        float piece = left;
        if (i < pieces - 1) piece = min(left, driftsBound);
        else rushed = max(left - driftsBound, 0.0);
        moveFrom = at;
        drove = drifts;
        at += drifts * piece;
        closeSpan = 0.5 * piece;
        lived += piece * driftsPace;
        driven = false;
        left -= piece;
        continue;
      }
#endif
      if (whirled) {
        float time = pairOwnTime(kept, hx, hy, hz, lapse, light);
        vec3 opens = force + time * cross(turnedBy - turnHere, kept) + swirlAim;
        turnedBy = turnHere;
        vec3 rides = -carry;
        float piece = left;
        float pace = mix(1.0, 1.0 / time, s_gravityFarClock);
        if (inertial) {
          float bound = pieceSpan(kept, length(opens - swirlAim), toward, room, wide, nearest, length(rides) * time, pace);
          // and under Inertia below 1 the drag's error as the pull changes along it (dragSpan)
          if (s_gravityInertia < 1.0) {
            vec2 dragged = dragOf(orbiting, swirlRate);
            bound = min(bound, dragSpan(kept, length(opens - swirlAim), toward, nearest, s_gravityFalloff + (s_gravityRelativity > 0.0 ? 2.0 : 0.0), dragged.x, dragged.y, light) / pace);
          }
          if (i < pieces - 1) piece = min(left, bound);
          else rushed = max(left - bound, 0.0);
        }
        float own = piece * pace;
        int middles = s_gravityFarClock > 0.0 ? 2 : 1;
        vec3 beside;
        vec3 going;
        vec3 from;
        vec3 there = at;
        float ridden;
        vec3 carryMid; float lapseMid; vec3 turnMid; vec3 mx; vec3 my; vec3 mz;
        for (int k = 0; k <= middles; k++) {
          beside = streamKick(kept, flow, opens, 0.5 * own, orbiting, swirlRate, turnOpen);
          ridden = own * time;
          vec3 ride = rides;
          from = at + streamMove(ride, turnedBy, 0.5 * ridden);
          streamMove(beside, turnedBy, 0.5 * ridden);
          // w where the move is halfway, the stream's turn of the piece half taken
          vec3 middle = beside;
          streamMove(middle, turnOpen, 0.5 * own);
          if (k == 0) going = middle;
          if (k < middles) {
            vec3 start = going;
            streamMove(start, -turnOpen, 0.5 * own);
            there = from + streamMove(start, turnOpen, 0.5 * own);
            vec3 none = vec3(0.0);
            pairWhirl(there, none, false, false, false, vec3(0.0), vec3(0.0), vec3(0.0), vec3(0.0), pairAt(turn, left - 0.5 * piece), pairSizes, light, holes, 0, carryMid,
              lapseMid, turnMid, mx, my, mz);
          }
          time = pairOwnTime(middle, mx, my, mz, lapseMid, light);
          going = middle - (carryMid + rides + cross(turnedBy, there - at)) * time;
          if (k < middles) own = piece * mix(1.0, 1.0 / time, s_gravityFarClock);
        }
        vec3 start = going;
        streamMove(start, -turnOpen, 0.5 * own);
        moveFrom = at;
        at = from + streamMove(start, turnOpen, own);
        streamMove(beside, turnOpen, own);
        vec3 ride = rides + cross(turnedBy, at - moveFrom);
        at += streamMove(ride, turnedBy, 0.5 * ridden);
        streamMove(beside, turnedBy, 0.5 * ridden);
        if (inertial) kept = beside;
        rode = turnedBy * ridden;
        closeSpan = 0.5 * own;
        lived += own;
        left -= piece;
        continue;
      }
#endif

`
