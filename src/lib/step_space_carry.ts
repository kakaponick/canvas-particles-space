// Expansion at the two ends of a frame in the field's loop in space (stepSpace, step_space.ts): two blocks of its
// text that step_space.ts joins where they stand, so the step's text is the one the loop would hold whole. Before
// the loop, the frame in which a body keeps its speed round a lone still hole (handOver) or a lone spinning one
// (spunOver, grownFrame of step_kerr_grown.ts: E38) and the first half of the
// frame's carry and drag (expand); after it, the other half, where the pieces left the body (expandHalf), a split of
// the carry from the motion about the pieces (Strang's, E63). They read the loop's own names (where the particle
// stands and what it keeps, the holes, whether it is in orbit, what left the field and what a horizon took) and the
// laws of step_expansion.ts.
export const SPACE_CARRY_GLSL = `    // Space grows between the flight's matter (Expansion), which carries it, at the pace of light along each hole's radius there
    // (Far Clock's share of it), and drags its speed, half the frame before the loop (expand) and half after it: what it left the field by is made anew, unless a horizon took it.
    // A lone still hole's well in the growing space (holeWell, by how far its turnaround radius stands past the photon sphere; none round a spin or a pair, E38) stands in its clocks and its light
    float lifts[2] = float[2](s_holeLift, 0.0);
    // Within its turnaround radius a lone still hole that pulls holds what keeps its speed in its static frame, which the growth pushes
    // out by H^2 r and does not carry (E40), handed over as it crosses (handOver, the frame on alpha's sign); past it space carries
    // matter in orbit too. A hole that pushes (Gravity 0 or below) has no turnaround radius and holds nothing: space carries all round it
    bool still = false;
    float pushed = hasHole && s_holeLift > 0.0 ? -1.0 : 0.0;
    if (s_holeLift > 0.0 && inertial) {
      still = s_gravityStrength > 0.0 && length(at - hole) < (PHOTON_SPHERE + s_holeLift) * heavy / SHADOW_RADII;
      if (still) pushed = s_expansion * s_expansion;
      if (still != (drift.w < 0.0)) {
        drift.xyz = handOver(drift.xyz, at - hole, s_expansion * (at - vec3(0.0, 0.0, s_holeDepth)), heavy, s_holeLift, lightIn(worldPerPixel), still);
        drift.w = still ? -1.0 - alphaOf(drift.w) : alphaOf(drift.w);
      }
    }
    // Within a lone spinning hole's turnaround radius on its axis (s_spinReach) one that pulls holds it in its static
    // frame, Kerr and de Sitter's, whose terms Kerr's pieces take while grownFrame is the push (E38), handed over as it
    // crosses (spunOver); past it space carries it, matter in orbit too
    grownFrame = 0.0;
    if (s_spinGrowth > 0.0 && inertial && hasHole) {
      still = s_gravityStrength > 0.0 && length(at - hole) < s_spinReach * heavy / SHADOW_RADII;
      if (still) grownFrame = s_spinGrowth;
      if (still != (drift.w < 0.0)) {
        drift.xyz = spunOver(drift.xyz, at - hole, s_expansion * (at - vec3(0.0, 0.0, s_holeDepth)), heavy, bodySpin(0), lightIn(worldPerPixel), still);
        drift.w = still ? -1.0 - alphaOf(drift.w) : alphaOf(drift.w);
      }
    }
    if (s_expansion != 0.0 && !still && (!orbiting || s_holeLift > 0.0 || s_spinGrowth > 0.0)) {
      bool left = expand(at, drift.xyz, s_speed * flightShare(place),
        carryPace(at - hole, at - second, hasHole, hasSecond, heavy, secondRadius), hole, hasHole ? lifts[0] : 0.0);
      outside = left && !orbiting;
    }
`

export const SPACE_CARRIED_GLSL = `    // The frame's other half of space's carry and Hubble's drag, where the pieces left it, the holes where the frame ends
    // (where expand carried it before the loop: so read, the gate holds no value of its own through the loop)
    if (expandedFrom < 1.0e30 && !outside && taken == 0)
      expandHalf(at, kept, -flow.z, carryPace(at - centres[0], at - centres[1], hasHole, hasSecond, heavy, secondRadius), centres[0], pushed < 0.0);
`
