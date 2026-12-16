// Expansion: space growing between the flight's matter, a part of the step's laws (step_laws.ts joins its text
// after the push a change of the flight gives, which Hubble's drag is taken in): the carry from the field's
// middle (expanded) at the pace of light along each hole's radius (shellPace), Hubble's drag (hubbleDrag), what
// leaves the field out of its side (leftAside) or through a shrinking space's horizon (leftSpace), the hand-over
// between space's carry and a still hole's static frame (handOver), and half a frame of carry and drag
// (expandHalf), a half before the step's loop (expand) and a half after it (step_space_carry.ts). Its constants, EXPANSE_SIDE and EXPANSE_MIDDLE, are step_laws.ts's, which the step's model reads too. A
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
    return middle + (p - middle) * exp(pace * s_frameScale * s_expansion);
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

  // McVittie's comoving frame "from" the main hole while it is a lone still one: the frame a body of the flight keeps
  // its speed in while space carries it (E61). x the frame's clock against the far one (shellPace), y the speed of the
  // far clock's own observer against it along the radius, out, in light's (within the turnaround radius R_t the one at
  // rest, H R / s in; past it the free fall that leaves R_t at rest, sqrt(1 - x^2) in; both out while space shrinks),
  // z s = sqrt(1 - r_s / R), the frame's lengths along the radius being 1 / s of the scene's, and w its speed H R / c,
  // below 0 while space shrinks. (H r_s / c)^2 is 1 / (2 R_t^3), R_t in r_s, so H R / c is x / sqrt(2 R_t), x = R / R_t.
  // The pace is shellPace's, written out here beside the rest from the hole's numbers worked out once a frame
  // (s_holeScale, R_t's inverse in the scene's units, s_holeTurn, s_holeHalf, s_holeLift, s_holeFlow, s_holeRoot,
  // s_holeTop, s_holeWay), which the step's loop would otherwise carry through every piece: lab.mjs hlsl read 3
  // temporaries computed in the loop (E61), and 1 more with R_t's inverse and the lift's half worked out of the
  // hole's shadow and lift (E63)
  vec4 comoving (vec3 from) {
    float x = s_holeScale * max(length(from), 0.000001);
    float sq = max(1.0 - 1.0 / (x * s_holeTurn), 0.000001);
    float flow = x * s_holeFlow;
    float pace = 0.0;
    float far = 0.0;
    if (x < 1.0) {
      float well = max(1.0 - (1.0 - x) * (1.0 - x) * (x + 2.0) * s_holeHalf / x, 0.0);
      pace = well * s_holeRoot * inversesqrt(max(well * s_holeLift + 0.5 * x * x, 0.000001));
      far = -flow * inversesqrt(sq);
    } else {
      pace = (0.5 * s_holeTop * sqrt(sq) + 0.5 * (x - 1.0) * sqrt(x * (x + 2.0))) / (s_holeLift + 0.5 * x * x);
      far = -s_holeWay * sqrt(max(1.0 - pace * pace, 0.0));
    }
    return vec4(pace, far, sqrt(sq), flow);
  }

  // The rate of a far camera's clock at which the clock of a body moving at "velocity" (its own clock's speed in its
  // comoving "frame", along "outward" from the hole) runs: the frame's own pace over the body's Lorentz factor against the
  // far clock's observer, pace / (gamma - beta u_r), beta that observer's speed against the frame (comoving). It is
  // that observer the far clock is the clock of, so this is 1 / gamma against it, and at R_t, where it is at rest,
  // ownClock's in the static frame there: the clock goes on through R_t as the body is handed over (handOver)
  float comovingClock (vec4 frame, vec3 outward, vec3 velocity, float light) {
    vec3 u = light > 0.0 ? velocity / light : vec3(0.0);
    return frame.x / (sqrt(1.0 + dot(u, u)) - frame.y * dot(u, outward));
  }

  // What the pull of that hole takes from a body keeping "kept" in its comoving frame "frame", "from" it and "dist"
  // away, by its own clock: Kottler's geodesic in the frame's own lengths, with its energy gamma s + u_r H R and its
  // angular momentum R u_t held, du / dtau = -gamma H u - (G M / R^2) (1 + u^2) / s n - (1 - s) / R (u^2 n - u_r u), the
  // first Hubble's drag by the frame's clock (expand takes it), the rest given here as the vector stepSpace takes
  // from its force, with Newton's "newton" (pullAt over the distance) and Relativity's share of all but Newton's
  // term. At Far Clock 0, where lengths and clocks are the camera's, the step's own pull "held" (wellPull's)
  vec3 comovingPull (vec3 from, float dist, vec3 kept, float newton, float held, vec4 frame, float light) {
    vec3 outward = from / max(dist, 0.000001);
    float uu = light > 0.0 ? dot(kept, kept) / (light * light) : 0.0;
    vec3 bent = from * newton * (1.0 + s_gravityRelativity * ((1.0 + uu) / frame.z - 1.0)) +
      s_gravityRelativity * (1.0 - frame.z) / max(dist, 0.000001) * (dot(kept, kept) * outward - dot(kept, outward) * kept);
    return mix(from * held, bent, s_gravityFarClock);
  }

  // A piece's move "move" as the scene sees it, of a body in McVittie's comoving frame "from" a lone still hole (none
  // where "comoved" says the frame does not hold it): beside the carry, which
  // expand gives by the far clock, the frame's own lengths along the radius are 1 / s of the scene's, and its clock
  // and the far one count the move from different starts, the far clock's observer moving at beta against the frame,
  // so of the move along the radius the scene sees s + beta H R / c, read where the move is halfway, Far Clock's
  // share of it. With the carry it is Kottler's geodesic, dR / dtau = gamma H R + s u_r (E61)
  vec3 comovingMove (vec3 move, vec3 from, bool comoved) {
#if STEP_GROW
    if (!comoved || s_gravityFarClock <= 0.0) return move;
    vec3 middle = from + 0.5 * move;
    vec3 outward = normalize(middle);
    vec4 frame = comoving(middle);
    return move + s_gravityFarClock * (frame.z + frame.y * frame.w - 1.0) * dot(move, outward) * outward;
#else
    return move;
#endif
  }

  // Within a lone still hole's turnaround radius the hole's static frame is Kottler's (E40): a body there keeps its
  // speed beside the hole and the growth pushes it out by H^2 r (stepSpace), where space's carry and Hubble's drag
  // are the flat space's beyond. Which frame a record's kept speed is in rides the sign of its alpha (drift.w): below
  // 0 the hole's, -1 - alpha (round a pair, where no still hole of a growing space stands, a moving hole's own inside
  // its floor: E67, step_space_pair.ts). Round a pair a kept u whose clock is on the other root of the coordinates'
  // (E49, pairRoot of step_pair.ts) has its alpha above ROOT_WORD, alpha + ROOT_WORD, an alpha being 1 at most. Round
  // a pair in a growing space a kept speed in the pair's static frame (E38, step_space_carry.ts) has STILL_WORD more
  // still, beside either word (-1 - (alpha + STILL_WORD) in a moving hole's own frame). The alpha itself, whether it is
  // on the other root, and whether it is in the pair's static frame
  const float ROOT_WORD = 2.0;
  const float STILL_WORD = 4.0;
  float alphaOf (float w) {
    float v = w < 0.0 ? -1.0 - w : w;
    if (v >= STILL_WORD) v -= STILL_WORD;
    return v >= ROOT_WORD ? v - ROOT_WORD : v;
  }

  bool rootWord (float w) {
    return (w >= STILL_WORD ? w - STILL_WORD : w) >= ROOT_WORD;
  }

  bool stillWord (float w) {
    return (w < 0.0 ? -1.0 - w : w) >= STILL_WORD;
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
    float stretch = pow(max(wellOf(dist, shadow, lift), 0.000001) * lift / (PHOTON_SPHERE + lift), 0.5 * s_gravityFarClock);
    float share = s_gravityFarClock * s_gravityFarClock;
    vec3 flow = carry / light;
    flow += (1.0 / stretch - 1.0) * dot(flow, n) * n;
    float side = toStill ? 1.0 : -1.0;
    vec3 v = u / light;
    if (!toStill) v += (1.0 / stretch - 1.0) * dot(v, n) * n;
    v += side * flow * (sqrt(1.0 + share * dot(v, v)) + side * share * dot(flow, v) / (1.0 + sqrt(1.0 + share * dot(flow, flow))));
    if (toStill) v += (stretch - 1.0) * dot(v, n) * n;
    return v * light;
  }

  // A kept speed "u" handed over between the carry and a lone spinning hole's static frame (E38), "toStill" into the
  // hole's, at "from" the hole whose shadow is "shadow" across, spinning at "spin" (its axis times its chi), where space
  // carries a place "carry" a 60 Hz frame, light's speed "light": handOver's boost, the lengths at rest along the radius
  // the root of Delta_r / Sigma, Kerr and de Sitter's 1 / g_rr (Kottler's g_tt at no spin), read no farther out than
  // the turnaround radius on the axis (s_spinReach). A stand-in, taken on the operator's standing word of 09.12.2026
  // (CLAUDE.md, "Working here": a decision is taken as recommended), 14.12.2026, E38 of docs/physics_plan.md. What it
  // leaves out: the comoving observer of a growing space round a spinning hole (step_kerr.ts, kerrClock's stand-in past
  // the radius), its speed against the static frame taken as McVittie's against Kottler's, H R over the lengths' root,
  // and Kerr's w handed over as the body's own speed, which differ by terms of (a / R)^2 off the axis. Where it stops
  // holding: exact at Spin 0 (handOver's) and on the axis; off it the boost parts as (a / R)^2 at the radius, a few
  // percent at Spin 0.9 and Expansion 10's 1.96 r_s round the default hole. What nature's law would cost: that observer
  // solved for Kerr and de Sitter's metric, the solve past the radius kerrClock's stand-in waits on
  vec3 spunOver (vec3 u, vec3 from, vec3 carry, float shadow, vec3 spin, float light, bool toStill) {
    float dist = max(length(from), 0.000001);
    vec3 n = from / dist;
    float size = length(spin);
    float r = min(SHADOW_RADII * dist / shadow, s_spinReach);
    float a2 = 0.25 * size * size;
    float up = size > 0.0 ? dot(n, spin) / size : 0.0;
    float deltaR = (r * r + a2) * (1.0 - s_spinGrowth * r * r) - r;
    float stretch = pow(max(deltaR / (r * r + a2 * up * up), 0.000001), 0.5 * s_gravityFarClock);
    float share = s_gravityFarClock * s_gravityFarClock;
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
#if STEP_GROW
    return flightKick(flightKick(u, flight, 0.0, light) * fade, 0.0, flight, light);
#else
    return u;
#endif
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

  // The square of the distance from a shrinking space's horizon's middle (horizonFrom) the flight's matter stood at
  // before expand carried it this frame: a number, not the place, so the past's loop holds no register more (lab.mjs
  // hlsl). Where expand did not run, as within a still hole's turnaround radius, it is past every horizon or an
  // earlier step's, and the body stands well inside one
  float expandedFrom = 1.0e30;

  // Where "p" stands from the middle of a shrinking space's horizon: the hole that holds a growing space's well
  // ("lift" above 0), else the middle space carries a place from
  vec3 horizonFrom (vec3 p, vec3 hole, float lift) {
    return p - (lift > 0.0 ? hole : vec3(0.0, 0.0, s_holeDepth));
  }

  // Whether the flight's matter that stood "expandedFrom" from its horizon's middle before the frame and stands at
  // "at" after it, keeping "kept", has left the field for good round the main hole "hole" ("hasHole"): out of its side
  // at no Expansion (leftAside), and while space shrinks at Far Clock 1 through its horizon. Past it space carries every
  // place in faster than light, so there nature moves every body in: a shrinking space's past horizon lets bodies in
  // and none out. One that moves out against the carry, its speed held under light's, rides the future horizon: it
  // nears it without end by the far clock, its momentum growing as space shrinks, e^(|H| t), and seen from the middle
  // its light reddens without end, as at a hole's horizon, and nothing brings it back (E56). With no hole's well that
  // horizon is the Hubble radius c / |H| from the middle; round a lone still hole it stands where Kottler's g_tt =
  // 1 - r_s / R - (H R / c)^2 is 0 (s_holeHorizon, spaceHorizon of units.ts), 0.959 of c / |H| at Expansion -3 round
  // the default hole and 0.832 at -10: there a body's own frame carries it in as fast as light moves out (E61). The
  // horizon takes a body the frame brought no nearer once it stands past it, or, past the turnaround radius, once its
  // light sent back in reaches the far clock's own observer there under LEAST_CLIMB, as a hole's horizon takes a body
  // where its light is under half a level of the screen: 1 / ((gamma + u_r) sqrt((1 - beta) / (1 + beta))), beta that
  // observer's speed against the body's frame (comovingSeen), its own Doppler shift (E63). With the frame's carry split
  // about its pieces the step, as nature, nears the horizon and does not reach it: a body moving out at gamma v 0.5
  // from 1.01 c / |H| against the carry stood 1.04e-3 and 8.1e-5 of it short at Expansion -3 and -1 for good, where
  // its momentum growing as e^(|H| t), for 10 and 31 seconds until the step's rounding took it. Taken where its light
  // is lost, 2.1 and 6.6 seconds on, it stands 0.998 and 0.9988 of the way out the frame before. What is carried in past the horizon, at rest in the carry or
  // moving out slower than it, comes nearer and is the field's. Below Far Clock 1 a body has no top speed: it outruns
  // the carry and leaves out of the side (expand)
  bool leftSpace (vec3 at, vec3 hole, vec3 kept, bool hasHole) {
#if STEP_GROW
    if (s_expansion == 0.0) return hasHole && leftAside(at, hole, kept);
    if (s_expansion > 0.0 || s_gravityFarClock < 1.0) return false;
    bool well = hasHole && s_holeLift > 0.0;
    float light = lightIn(s_holeDepth / s_focal);
    float horizon = well ? s_holeHorizon : light / max(-s_expansion, 0.000001);
    vec3 from = horizonFrom(at, hole, well ? s_holeLift : 0.0);
    float far = dot(from, from);
    if (far < expandedFrom) return false;
    if (far >= horizon * horizon) return true;
    // Past the turnaround radius, 1 / s_holeScale from the hole, its light as the far clock's observer there sees it
    if ((well && far * s_holeScale * s_holeScale <= 1.0) || light <= 0.0) return false;
    float beta = well ? comoving(from).y : 0.0;
    vec3 u = kept / light;
    return (sqrt(1.0 + dot(u, u)) + dot(u, from) * inversesqrt(far)) * sqrt((1.0 - beta) / (1.0 + beta)) >= 1.0 / LEAST_CLIMB;
#else
    return hasHole && leftAside(at, hole, kept);
#endif
  }

  // The pace space carries a place at "fromMain" the main hole and "fromSecond" the second (shellPace, Far Clock's share
  // of it), whose shadows are "shadow" and "secondShadow" across: round a main hole that holds a growing space's well
  // read from the hole's numbers worked out once a frame (comoving's pace, shellPace's written out), which the step
  // carries through no piece (lab.mjs hlsl); round a pair, past its static frame (E38), each hole's grown well, by the
  // turnaround radius of its own mass (s_pairMainLift, s_pairSecondLift: Schwarzschild's at no growth).
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 14.12.2026, E38 of docs/physics_plan.md: a spinning hole of a pair slows the carry by
  // Kottler's well of its own growth. What it leaves out: Kerr and de Sitter's Delta_r / Sigma off the axis, the spin's
  // (a / r)^2 terms, and the frame of space's turn. Where it stops holding: exact at Spin 0; near a spinning hole, where
  // the spin's terms are the well's, the carry stops at Kottler's horizon, about 1 r_s, where Kerr and de Sitter's stands
  // nearer (0.72 r_s at Spin 0.9), and past a few r_s the two part by under (a / r)^2. What nature's law would cost: the
  // comoving frame round a spinning hole, the same solve the stand-ins over kerrClock and spunOver wait on, past the
  // hole's turnaround radius, where alone a body that keeps its speed is carried round a pair (the frame's pieces within
  // it are Kerr and de Sitter's: grownFor), and within it, for a body that keeps none, Kerr and de Sitter's lapse
  // (grownLapse) of each hole's own push and top in place of Kottler's, a few dozen operations a piece
  float carryPace (vec3 fromMain, vec3 fromSecond, bool hasHole, bool hasSecond, float shadow, float secondShadow) {
    float pace = hasHole ? (s_holeLift > 0.0 ? comoving(fromMain).x : shellPace(fromMain, shadow, hasSecond ? s_pairMainLift : 0.0)) : 1.0;
    if (hasSecond) pace *= shellPace(fromSecond, secondShadow, s_pairSecondLift);
    return mix(1.0, pace, s_gravityFarClock);
  }

  // A pair's static frame in a growing space (E38, step_space_carry.ts): of the turnaround sphere of the pair's whole
  // mass about its centre of mass (s_pairTurn, in that mass's r_s) and each hole's own about the hole, the one that holds
  // a body "at", or held by none the nearest to holding it, the holes at "first" and "second" with shadows "heavy" and
  // "other" across: x how far out of it the body stands, below 0 within, y and z the shares the holes' places take in
  // its centre, w the sphere, 0 the pair's, 1 the main hole's own, 2 the second's. The pair's sphere holds where it
  // reaches; past it, a hole's own
  vec4 pairHeld (vec3 at, vec3 first, vec3 second, float heavy, float other) {
    float whole = heavy + other;
    float byPair = length(at - (heavy * first + other * second) / whole) - s_pairTurn * whole / SHADOW_RADII;
    float byFirst = length(at - first) - (PHOTON_SPHERE + s_pairMainLift) * heavy / SHADOW_RADII;
    float byOther = length(at - second) - (PHOTON_SPHERE + s_pairSecondLift) * other / SHADOW_RADII;
    if (byPair < 0.0 || (byPair <= byFirst && byPair <= byOther)) return vec4(min(byPair, min(byFirst, byOther)), vec2(heavy, other) / whole, 0.0);
    return byFirst <= byOther ? vec4(byFirst, 1.0, 0.0, 1.0) : vec4(byOther, 0.0, 1.0, 2.0);
  }

  // Half a frame of Expansion for the flight's matter at "p" keeping the speed "u" (at Inertia above 0) with its own
  // flight "flight", read where it stands: space carries the place from the middle (expanded, at "pace") and drags the
  // speed beside the flight (hubbleDrag). Round a lone still hole at "hole" ("comoved": the body is
  // in its comoving frame) the drag is by the clock of the comoving frame the body keeps its speed in, gamma times the body's clock
  // (comovingClock), Far Clock's share of it (E61). A frame takes half before its pieces (expand) and half after them,
  // where the pieces left it (Strang's split, E63): carry and drag are one flow with the body's own motion, Kottler's
  // geodesic in McVittie's comoving frame, and taken whole before the pieces, a split of the first order, a body moving
  // out at gamma v 0.5 from 1.01 c / |H| against a shrinking carry turned 1.91% and 0.65% past that geodesic at
  // Expansion -3 and -1, at 60 Hz, where the halves leave 0.08% and 0.009% (scripts/laws/birth.mjs). Its speed beside
  // the flight before the drag, in the frame the flight is at rest in, is handed back
  vec3 expandHalf (inout vec3 p, inout vec3 u, float flight, float pace, vec3 hole, bool comoved) {
#if STEP_GROW
    vec3 fromHole = p - hole;
    p = expanded(p, 0.5 * pace);
    float light = lightIn(s_holeDepth / s_focal);
    vec3 own = flightKick(u, flight, 0.0, light);
    float dragged = 1.0;
    if (comoved) {
      vec3 o = own / light;
      dragged = mix(1.0, sqrt(1.0 + dot(o, o)) * comovingClock(comoving(fromHole), normalize(fromHole), own, light), s_gravityFarClock);
    }
    if (s_inertial > 0.5) u = hubbleDrag(u, flight, exp(-(dragged * 0.5 * s_frameScale * s_expansion)), light);
    return own;
#else
    return vec3(0.0);
#endif
  }

  // Expansion before the step's loop: its first half (expandHalf), and whether that leaves it out of the field: past
  // its far end or its side while space grows; while it shrinks, into the middle, or past the far end or the side with
  // its own speed carrying it on away from the middle, which a shrinking space no longer brings back once its own speed
  // grows as fast as space shrinks under it. It is then made anew anywhere in the field (rebirth): matter made evenly
  // everywhere in a space that grows evenly keeps the field as full at every place
  bool expand (inout vec3 p, inout vec3 u, float flight, float pace, vec3 hole, float lift) {
#if STEP_GROW
    vec3 start = horizonFrom(p, hole, lift);
    expandedFrom = dot(start, start);
    vec3 own = expandHalf(p, u, flight, pace, hole, lift > 0.0);
    bool side = p.z > s_farZ || dot(p.xy, p.xy) > EXPANSE_SIDE * EXPANSE_SIDE * s_spawnRadius * s_spawnRadius;
    vec3 from = p - vec3(0.0, 0.0, s_holeDepth);
    if (s_expansion > 0.0) return side;
    return dot(from, from) < EXPANSE_MIDDLE * EXPANSE_MIDDLE * s_farZ * s_farZ || (side && s_inertial > 0.5 && dot(from, own) > 0.0);
#else
    return false;
#endif
  }
`
