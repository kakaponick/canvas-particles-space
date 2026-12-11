// Expansion: space growing between the flight's matter, a part of the step's laws (step_laws.ts joins its text
// after the push a change of the flight gives, which Hubble's drag is taken in): the carry from the field's
// middle (expanded) at the pace of light along each hole's radius (shellPace), Hubble's drag (hubbleDrag), what
// leaves the field out of its side (leftAside) and the whole of it before the step's loop (expand). Its
// constants, EXPANSE_SIDE and EXPANSE_MIDDLE, are step_laws.ts's, which the step's model reads too. A hole's
// well in a growing space, which the pace and the clocks read, is the hole's own measure (holeWell, HOLE_GLSL of
// step_laws.ts)

export const EXPANSION_GLSL = `  // Expansion: space itself grows, by the same share of every distance a second, so the flight's matter
  // moves apart and from any place the rest recedes at a speed that goes as its distance, Hubble's law.
  // It is drawn from the point the camera circles, the middle of the field at the hole's depth: "p" is
  // carried away from there by the share space grew this step (toward it while space shrinks), at "pace" of
  // that: by a far camera's clock nothing moves along a hole's radius faster than light, the well's share of c
  // (holeWell), so what space carries is slowed as light is (shellPace) and a horizon keeps its place, the
  // growing space's own (E32; E14, 11.12.2026). Matter in orbit, on the sheet or in a shape is bound
  vec3 expanded (vec3 p, float pace) {
    vec3 middle = vec3(0.0, 0.0, s_holeDepth);
    return middle + (p - middle) * exp(s_expansion * s_frameScale * pace);
  }

  // That pace "from" a hole whose shadow is "shadow" across, its well's "lift" (holeWell): 1 - r_s / r with no
  // growth, 0 at the horizon and inside it, 1 past the turnaround radius
  float shellPace (vec3 from, float shadow, float lift) {
    return wellOf(length(from), shadow, lift);
  }

  // Within a lone still hole's turnaround radius the hole's static frame is Kottler's (E40): a body there keeps its
  // speed beside the hole and the growth pushes it out by H^2 r (stepSpace), where space's carry and Hubble's drag
  // are the flat space's beyond. Which frame a record's kept speed is in rides the sign of its alpha (drift.w): below
  // 0 the hole's, -1 - alpha. The alpha itself
  float alphaOf (float w) {
    return w < 0.0 ? -1.0 - w : w;
  }

  // A kept speed "u" handed over between the two frames, "toStill" into the hole's, at "from" the hole whose shadow
  // is "shadow" across, its well's "lift", where space carries a place "carry" a 60 Hz frame, with light's speed
  // "light" (the same unit). Both move a body by the scene's one clock, at the pace its speed and Far Clock give
  // (ownClock, energySq: the far clock's share f of the well over the energy), so the hand-over keeps the move by
  // that clock: the carry joins it into the hole's frame and is left out of it into the growth's, and the speed
  // kept is k times the move that gives it at the pace there: k (1 - f) + f k F / sqrt(k^2 A + F) = 1, F the well
  // and A the move's square as the energy reads it. That rises in k and bends down, so Newton's steps close on it,
  // from the root at f = 1, sqrt(F / (F^2 - A)), past which it never stands (a move at light's pace there or past
  // it, which has none, is held at A = 0.9999 F^2). A body a frame's step carried across
  // the turnaround radius has been moved at the pace its place gives, which the hand-over reads on both sides
  vec3 handOver (vec3 u, vec3 from, vec3 carry, float shadow, float lift, float light, bool toStill) {
    float dist = max(length(from), 0.000001);
    vec3 n = from / dist;
    float well = max(wellOf(dist, shadow, lift), 0.000001);
    float top = wellTop(dist, shadow, lift);
    vec3 v = u / light;
    float along = dot(v, n);
    float clock = well / sqrt(along * along / top + well * (1.0 + dot(v, v) - along * along));
    vec3 move = v * mix(1.0, clock, s_farClock) + (toStill ? carry : -carry) / light;
    along = dot(move, n);
    float square = along * along / top + well * (dot(move, move) - along * along);
    float most = sqrt(well / max(well * well - square, 0.0001 * well * well));
    float k = mix(1.0, most, s_farClock);
    for (int round = 0; round < 6; round++) {
      float root = sqrt(k * k * square + well);
      k = min(k - (k * (1.0 - s_farClock) + s_farClock * k * well / root - 1.0) / (1.0 - s_farClock + s_farClock * well * well / (root * root * root)), most);
    }
    return move * light * k;
  }

  // Hubble's drag: as space grows a body's own momentum against it falls as 1 / a, a the share every distance
  // grew by, e^(Expansion t). The speed the step keeps is by the body's own clock, u = gamma v, its momentum
  // over its mass, so that speed beside its flight falls as e^-(Expansion t) whole, at any speed: taken into
  // the frame its flight is at rest in (the boost flightKick gives, its flight to none), scaled by "fade", and
  // taken back. While space shrinks it grows as much. "flight" is the body's own (Base Speed times its share);
  // base_speed.ts's hubbleDrag is its twin
  vec3 hubbleDrag (vec3 u, float flight, float fade, float light) {
    return flightKick(flightKick(u, flight, 0.0, light) * fade, 0.0, flight, light);
  }

  // Expansion before the step's loop, for the flight's matter at "p" keeping the speed "u" (at Inertia above
  // 0) with its own flight "flight": space carries the place from the middle (expanded) and drags the speed
  // beside the flight (hubbleDrag), and whether that leaves it out of the field: past its far end or its side
  // while space grows; while it shrinks, into the middle, or past the far end or the side with its own speed
  // carrying it on away from the middle, which a shrinking space no longer brings back once its own speed
  // grows as fast as space shrinks under it. It is then made anew anywhere in the field (rebirth): matter made
  // evenly everywhere in a space that grows evenly keeps the field as full at every place
  // Whether the flight's matter at "at", keeping "kept", has left the field out of its side: farther from the main
  // hole than any place of the column and going on away from it, where what a hole flung aside leaves for good.
  // Nothing brings it back, and kept, it left the stream ever thinner: past the column, 2 064 particles of the
  // default field at its birth and 3 242 two minutes on (docs/scene/birth.md, "What leaves the field is made
  // anew"). The column's farthest place from the hole: aside of it by the birth disc and the hole's own offset,
  // along it to the farther of its two ends
  bool leftAside (vec3 at, vec3 hole, vec3 kept) {
    vec3 fromHole = at - hole;
    vec2 farthest = vec2(length(hole.xy) + s_spawnRadius, max(hole.z, s_farZ - hole.z));
    return dot(fromHole, fromHole) > dot(farthest, farthest) && dot(fromHole, kept) > 0.0;
  }

  bool expand (inout vec3 p, inout vec3 u, float flight, float pace) {
    p = expanded(p, pace);
    float light = lightIn(s_holeDepth / s_focal);
    // Its speed beside the flight, in the frame the flight is at rest in
    vec3 own = flightKick(u, flight, 0.0, light);
    if (s_inertial > 0.5) u = hubbleDrag(u, flight, exp(-s_expansion * s_frameScale), light);
    bool side = p.z > s_farZ || dot(p.xy, p.xy) > EXPANSE_SIDE * EXPANSE_SIDE * s_spawnRadius * s_spawnRadius;
    vec3 from = p - vec3(0.0, 0.0, s_holeDepth);
    if (s_expansion > 0.0) return side;
    return dot(from, from) < EXPANSE_MIDDLE * EXPANSE_MIDDLE * s_farZ * s_farZ || (side && s_inertial > 0.5 && dot(from, own) > 0.0);
  }
`
