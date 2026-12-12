// Expansion: space growing between the flight's matter, a part of the step's laws (step_laws.ts joins its text
// after the push a change of the flight gives, which Hubble's drag is taken in): the carry from the field's
// middle (expanded) at the pace of light along each hole's radius (shellPace), Hubble's drag (hubbleDrag), what
// leaves the field out of its side (leftAside) or through a shrinking space's horizon (leftSpace), the hand-over
// between space's carry and a still hole's static frame (handOver), and the whole of it before the step's loop
// (expand). Its constants, EXPANSE_SIDE and EXPANSE_MIDDLE, are step_laws.ts's, which the step's model reads too. A
// hole's well in a growing space, which the pace and the clocks read, is the hole's own measure (holeWell, HOLE_GLSL
// of step_laws.ts)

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
  // growth, 0 at the horizon and inside it. In a growing space it is McVittie's flow at a steady H, whose comoving
  // observer moves out at dR / dtau = H R by its own clock: by the far clock H R times its clock's pace. Within the
  // turnaround radius R_t (E56) F / sqrt(F + (H R / c)^2 / g_0), F the well and g_0 the top of g_tt, the speed of
  // light along the radius there, F sqrt(g_0), times its speed against one at rest, H R / sqrt(1 - r_s / R), under 1
  // between the two horizons. Past it (E60) the far clock is the free fall that leaves R_t at rest, which far out is
  // de Sitter's cosmic time: (2 sqrt(lift R_t s^2) + (x - 1) sqrt(x (x + 2))) / (2 lift + x^2), x = R / R_t and s^2 =
  // 1 - r_s / R, which meets the pace within at R_t and nears 1 far out (shellPace of units.ts, its twin, says why).
  // (H r_s / c)^2 is 1 / (2 R_t^3), R_t in r_s, and g_0 lift / R_t
  float shellPace (vec3 from, float shadow, float lift) {
    float dist = length(from);
    float well = wellOf(dist, shadow, lift);
    float turn = PHOTON_SPHERE + lift;
    float r = SHADOW_RADII * dist / shadow;
    float x = r / turn;
    if (lift <= 0.0) return well;
    if (x < 1.0) return well * sqrt(lift) * inversesqrt(max(well * lift + 0.5 * x * x, 0.000001));
    return (2.0 * sqrt(lift * turn * (r - 1.0)) * inversesqrt(r) + (x - 1.0) * sqrt(x * (x + 2.0))) / (2.0 * lift + x * x);
  }

  // Within a lone still hole's turnaround radius the hole's static frame is Kottler's (E40): a body there keeps its
  // speed beside the hole and the growth pushes it out by H^2 r (stepSpace), where space's carry and Hubble's drag
  // are the flat space's beyond. Which frame a record's kept speed is in rides the sign of its alpha (drift.w): below
  // 0 the hole's, -1 - alpha. The alpha itself
  float alphaOf (float w) {
    return w < 0.0 ? -1.0 - w : w;
  }

  // A kept speed "u" handed over between the two frames, "toStill" into the hole's, at "from" the hole whose shadow
  // is "shadow" across, its well's "lift" (above 0), where space carries a place "carry" a 60 Hz frame, with light's
  // speed "light" (the same unit). Kottler's metric in a growing space's own coordinates is McVittie's at a steady H,
  // whose comoving observer, at rest in the carry, moves from the hole at dR / dtau = H R by its own clock (E56): the
  // carry is that observer's kept speed in the hole's frame, the scene's growth a second being by the clock of one at
  // rest in it. So at Far Clock 1 a body changes frames as relativity changes observers at one place: its speed by its
  // own clock beside the one, boosted by the other's (the boost flightKick gives along the line of flight, here along
  // the carry), each speed counted along lengths at rest, which along the radius are Kottler's, the root of g_tt (the
  // well times its top, held at the top past the turnaround radius) longer than the scene's. At rest in the carry a
  // body takes McVittie's flow against one at rest in the hole's frame, gamma v = H R / sqrt(g_tt), under light's
  // between the two horizons. Far Clock's share f is relativity's share: light's speed over f and the lengths' root
  // to the power f, so at 0, where every clock is the camera's, speeds add as Newton has them, the move kept, and at
  // every share a speed handed over and back is the speed it was, a boost undoing itself
  vec3 handOver (vec3 u, vec3 from, vec3 carry, float shadow, float lift, float light, bool toStill) {
    float dist = max(length(from), 0.000001);
    vec3 n = from / dist;
    float stretch = pow(max(wellOf(dist, shadow, lift), 0.000001) * lift / (PHOTON_SPHERE + lift), 0.5 * s_farClock);
    float share = s_farClock * s_farClock;
    vec3 flow = carry / light;
    flow += (1.0 / stretch - 1.0) * dot(flow, n) * n;
    float side = toStill ? 1.0 : -1.0;
    vec3 v = u / light;
    if (!toStill) v += (1.0 / stretch - 1.0) * dot(v, n) * n;
    v += side * flow * (sqrt(1.0 + share * dot(v, v)) + side * share * dot(flow, v) / (1.0 + sqrt(1.0 + share * dot(flow, flow))));
    if (toStill) v += (stretch - 1.0) * dot(v, n) * n;
    return v * light;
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

  // The square of the distance from the middle the flight's matter stood at before expand carried it this frame: a
  // number, not the place, so the past's loop holds no register more (lab.mjs hlsl). Where expand did not run, as
  // within a still hole's turnaround radius, it is past every Hubble radius or an earlier step's, and the body stands
  // well inside one
  float expandedFrom = 1.0e30;

  // Whether the flight's matter that stood "expandedFrom" from the middle before the frame and stands at "at" after
  // it, keeping "kept", has left the field for good round the main hole "hole" ("hasHole"): out of its side at no
  // Expansion (leftAside), and while space shrinks at Far Clock 1 through its horizon. Past the Hubble radius c / |H|
  // from the middle space carries every place toward it faster than light, so there nature moves every body toward
  // the middle: a shrinking space's past horizon lets bodies in and none out. One that moves out against the carry, its
  // speed held under light's, rides the future horizon: it nears c / |H| without end by the far clock, its momentum
  // growing as space shrinks, e^(|H| t), and seen from the middle its light reddens without end, as at a hole's
  // horizon, and nothing brings it back (E56). The step's frame stands such a body a little past the radius, where
  // the carry over the frame matches light's move, 1.025 of it in a 60 Hz frame and 1.16 in the newborn's past's at
  // Expansion -3, McVittie's flow (shellPace) putting it 1.0127 of the radius out round the default hole there (where
  // g_tt is 0, nature's, waits for a body's own frame past the turnaround radius: E61 of docs/physics_plan.md): there
  // the horizon takes it, a body the frame brought no nearer the middle. What is carried in
  // past the radius, at rest in the carry or moving out slower than it, comes nearer and is the field's. Below Far
  // Clock 1 a body has no top speed: it outruns the carry and leaves out of the side (expand)
  bool leftSpace (vec3 at, vec3 hole, vec3 kept, bool hasHole) {
    if (s_expansion == 0.0) return hasHole && leftAside(at, hole, kept);
    if (s_expansion > 0.0 || s_farClock < 1.0) return false;
    vec3 middle = vec3(0.0, 0.0, s_holeDepth);
    float hubble = lightIn(s_holeDepth / s_focal) / max(-s_expansion, 0.000001);
    float far = dot(at - middle, at - middle);
    return far >= hubble * hubble && far >= expandedFrom;
  }

  // Expansion before the step's loop, for the flight's matter at "p" keeping the speed "u" (at Inertia above
  // 0) with its own flight "flight": space carries the place from the middle (expanded) and drags the speed
  // beside the flight (hubbleDrag), and whether that leaves it out of the field: past its far end or its side
  // while space grows; while it shrinks, into the middle, or past the far end or the side with its own speed
  // carrying it on away from the middle, which a shrinking space no longer brings back once its own speed
  // grows as fast as space shrinks under it. It is then made anew anywhere in the field (rebirth): matter made
  // evenly everywhere in a space that grows evenly keeps the field as full at every place
  bool expand (inout vec3 p, inout vec3 u, float flight, float pace) {
    expandedFrom = dot(p.xy, p.xy) + (p.z - s_holeDepth) * (p.z - s_holeDepth);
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
