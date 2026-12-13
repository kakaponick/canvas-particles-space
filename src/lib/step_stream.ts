// The stream's turn in a piece of the step (E23; docs/scene/birth.md, "The stream's own state"): Orbital
// Force's medium turns round the swirl's axis through each hole and draws the flight's matter toward its speed
// (kickOver of step_laws.ts), so a body the stream holds goes round a circle of the swirl's plane. A leapfrog
// moves such a body along the chords of a polygon, and the drag, drawing its speed toward the stream's at the
// polygon's corners, took the chords' outward lean for a push: a circle 1.5 r_s out round a hole of Size 5 at
// Relativity 0 stood at 2.34 r_s after 300 steps, and under a strong draw (Orbital Force near 1 000) the pieces
// held on circles what relativity's term lets fall in, for three times the stream's own cycle and more.
//
// The law is the step's, split otherwise: a piece's move is taken at a speed that turns at w about an axis
// (dv / dtau = w x v, the move a helix) and its two kicks at the law less that turn (dv / dtau = a (flow - v) +
// b (F + rate (flow + w_stream - v)) - w x v), each solved exactly, so the three still sum to the law whatever w
// is, and the piece is of the second order as the leapfrog is. A body going round the axis at w is then a point
// the kicks leave as it is and the move turns whole: a circle the stream holds stays, and what the drag holds
// goes in as relativity's term draws it.
//
// The turn costs precision wherever it is not the body's own: turning the radial speed with the rest, the split
// strays farther than the leapfrog from a path cut finer. So w is the body's own rate round the swirl's axis
// through each hole, from the speed the closing kick left, no faster than the stream's there and none against
// it, times the share of its speed across the axis that goes round it to the 48th power, the holes' weighed as
// their draws are: whole on a circle, half where a body's speed out or in is an eighth of its speed across the
// axis, and a fall is stepped as the leapfrog steps it. Read on the step's model against itself at 64 times its
// pieces (11.12.2026), the farthest 28 far-end births' paths stray across Orbital Force 5 to ±1 000, Inertia,
// Relativity, Pull Falloff, Swirl Speed, Far Clock and the hole aside: at the first power of the round share,
// 12 births strayed farther than the leapfrog, up to 4.8 times through the plunge with the hole aside; at the
// 16th 4, 1.19 at most; at the 48th, 25 as near or nearer and three within 1.006 (Pull Falloff 0 1.005, Swirl
// Speed 1.3 1.004), the 32nd or the 64th each leaving one birth 1.03 or 1.02, the lower powers favouring Pull
// Falloff 0 and the higher Swirl Speed 1.3. The share read before the closing kick left Pull Falloff 0 at 1.011.
// Under a strong draw the turn stays: at Orbital Force 200 to ±1 000 0.02 to 0.75 of the leapfrog's stray, and a
// far-end birth's cycle within 0 to 13 steps of the one pieces 64 times finer end it in, where the leapfrog's
// ran on up to 5 111. With no stream, at Inertia 0 (nothing kept) and for matter in orbit there is no turn,
// and a kick and a move are kickOver's and straight. The step's model (scripts/laws/step_model.mjs) is its twin in doubles.
export const STREAM_GLSL = `
  // The share of the stream's turn round a hole "from" away (distSq its square) a piece turns a body keeping
  // "kept" at: its own rate round the swirl's unit axis, as a share of "stream", the stream's own (signed, about
  // the axis), held within 0 and 1, times the share of its speed across the axis that goes round it to the power
  // 48, written as squares: that share is taken as 1 less the share going out or in, which keeps its digits where
  // the share round, near 1, would hand its rounding to the 48th power
  float streamShare (vec3 from, float distSq, vec3 kept, vec3 swirl, float stream) {
    if (stream == 0.0) return 0.0;
    float up = dot(swirl, from);
    float aside = max(distSq - up * up, 1.0e-12);
    float own = dot(swirl, cross(from, kept)) / aside;
    float along = dot(swirl, kept);
    float across = dot(kept, kept) - along * along;
    if (across <= 0.0) return 0.0;
    float outward = dot(kept, from - swirl * up);
    float round2 = max(1.0 - outward * outward / (aside * across), 0.0);
    round2 *= round2;
    round2 *= round2;
    round2 *= round2;
    float round16 = round2 * round2;
    return clamp(own / stream, 0.0, 1.0) * round16 * round16 * round16;
  }

  // Orbital Force's medium round a hole "from" away, Newton's pull over the distance there "circling", at "scale"
  // (Orbital Force / 50) about the swirl's axis: the rate it draws a body at ("rate"), the rate times its speed
  // ("aim"), and the pull kept for the piece's turn ("held")
  void streamOf (vec3 from, float circling, float scale, vec3 swirl, inout float rate, inout vec3 aim, out float held) {
    rate += abs(scale) * sqrt(circling);
    aim += cross(swirl, from) * (scale * s_orbitalSwirlSpeed * circling);
    held = circling;
  }

  // The turn of the piece a body at "at" keeping "kept" opens, per its own time, from the speed the closing kick
  // left: the swirl's axis times each hole's share (streamShare) weighed as its draw is, over "rate", the draws'
  // sum; "circlings" each hole's pull over the distance where the round stands, 0 where it does not reach
  vec3 streamTurn (vec3 at, vec3 centres[2], float circlings[2], int holes, float scale, vec3 swirl, vec3 kept, float rate) {
    float spin = 0.0;
    for (int k = 0; k < holes; k++) {
      if (circlings[k] <= 0.0) continue;
      vec3 from = at - centres[k];
      spin += scale * s_orbitalSwirlSpeed * circlings[k] * streamShare(from, dot(from, from), kept, swirl, sign(scale) * s_orbitalSwirlSpeed * sqrt(circlings[k]));
    }
    return swirl * (spin / rate);
  }

  // sin(a) / a and (1 - cos a) / a of an angle "a", by their series below a radian: a card's sine is good to
  // some 5e-7 of a radian whatever the angle, so its own of a piece's angle, a thousandth of a radian, gave the
  // helix's chord to 5e-4 of itself (10.12.2026: a body near the hole parted 1e-4 from the step's model in ten
  // frames where the step before held to 1e-6). Below a radian the series' last term is under 3e-8 of the first
  vec2 turnOf (float a) {
    if (a >= 1.0) return vec2(sin(a), 1.0 - cos(a)) / a;
    float sq = a * a;
    return vec2(1.0 - sq / 6.0 * (1.0 - sq / 20.0 * (1.0 - sq / 42.0 * (1.0 - sq / 72.0))),
      a / 2.0 * (1.0 - sq / 12.0 * (1.0 - sq / 30.0 * (1.0 - sq / 56.0 * (1.0 - sq / 90.0)))));
  }

  // A kick of "span" from the speed "kept" under Inertia, the flight "flow", the push "push" (the pull with the
  // stream's rate times its speed) and the medium at "rate" (kickOver), less the piece's turn "turn": the speed it
  // leaves. Beside the flight, d = v - flow goes as d' = -g d - turn x d + q, q = b push - turn x flow, whose
  // solution is d e^(-g span) turned back by the turn's angle and the integral of q so turned,
  // Re(I) q_across + Im(I) axis x q with I = (1 - e^-z) / z span, z = (g + i |turn|) span, and q along the axis
  // gained as kickOver gains it. With no turn, kickOver's own shares
  vec3 streamKick (vec3 kept, vec3 flow, vec3 push, float span, bool whole, float rate, vec3 turn) {
    vec3 shares = kickOver(span, whole, rate);
    float size = length(turn);
    if (size <= 0.0) return kept * shares.x + flow * shares.y + push * shares.z;
    float a = whole || s_gravityInertia >= 1.0 ? 0.0 : -log(s_gravityInertia);
    float b = a > 0.0 ? a / (1.0 - s_gravityInertia) : 1.0;
    vec3 axis = turn / size;
    vec3 d = kept - flow;
    vec3 q = b * push - cross(turn, flow);
    vec2 z = vec2(a + b * rate, size) * span;
    // The turn's sine and the cosine's distance from 1
    vec2 turned = turnOf(z.y) * z.y;
    vec2 integral;
    if (dot(z, z) < 0.01) {
      // 1 - z/2 (1 - z/3 (1 - z/4 (1 - z/5))), where z is small
      vec2 s = vec2(1.0 - z.x / 5.0, -z.y / 5.0);
      s = vec2(1.0, 0.0) - vec2(z.x * s.x - z.y * s.y, z.x * s.y + z.y * s.x) / 4.0;
      s = vec2(1.0, 0.0) - vec2(z.x * s.x - z.y * s.y, z.x * s.y + z.y * s.x) / 3.0;
      integral = vec2(1.0, 0.0) - vec2(z.x * s.x - z.y * s.y, z.x * s.y + z.y * s.x) / 2.0;
    } else {
      vec2 top = vec2(1.0 - shares.x + shares.x * turned.y, shares.x * turned.x);
      integral = vec2(top.x * z.x + top.y * z.y, top.y * z.x - top.x * z.y) / dot(z, z);
    }
    vec3 dAlong = axis * dot(axis, d);
    vec3 qAlong = axis * dot(axis, q);
    return flow + shares.x * (dAlong + (d - dAlong) * (1.0 - turned.y) - cross(axis, d) * turned.x) + qAlong * (shares.z / b) +
      ((q - qAlong) * integral.x + cross(axis, q) * integral.y) * span;
  }

  // The move of a piece of "span" at "moving", which turns at "turn" as it goes: what it moves the place by, a
  // helix's chord, and "moving" turned by the piece's angle. With no turn, straight
  vec3 streamMove (inout vec3 moving, vec3 turn, float span) {
    float size = length(turn);
    if (size <= 0.0) return moving * span;
    vec3 axis = turn / size;
    vec2 shares = turnOf(size * span);
    vec3 along = axis * dot(axis, moving);
    vec3 turned = cross(axis, moving);
    vec3 moved = (along + (moving - along) * shares.x + turned * shares.y) * span;
    moving = along + (moving - along) * (1.0 - shares.y * size * span) + turned * (shares.x * size * span);
    return moved;
  }
`
