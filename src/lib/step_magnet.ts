// The magnetic field round the main hole (Magnetic Field), which throws jets out of a disc's gas: the
// flux that names a line, and what the field does to matter in orbit over a piece of a frame (magnetise),
// which field_step.ts joins and stepSpace calls

export const MAGNET_GLSL = `  // The magnetic field round the main hole (Magnetic Field), which throws jets out of a disc's gas. It is
  // told by its lines, which stand about the swirl's axis, the disc's own: a line is where the flux
  // r^nu - |z| r^(nu - 1) is one number, r the distance from the hole and |z| the height off the equator,
  // and nu is Field Shape: at 1 the lines are parabolas that leave the equator leaning 45 degrees out and
  // close round the axis as they rise (Blandford and Znajek's field), below 1 they open toward a cone,
  // above 1 they close faster. A line is named by its foot, the distance at which it crosses the equator.
  // This is the flux at "dist" from the hole and "up" off its equator, over r^(nu - 1), and that power
  float fluxOn (float dist, float up, out float power) {
    power = s_magnetShape == 1.0 ? 1.0 : pow(dist, s_magnetShape - 1.0);
    return power * (dist - up);
  }

  // What the field does over "span" frames to matter in orbit "from" the hole (whose shadow is "shadow"
  // across), moving at "velocity" beside it: both come back changed, and "tied" says whether the field
  // holds it. "fluxBefore" is the flux it stood on before this piece's move, below 0 when it was free.
  // The field is ordered out to Field Reach in the disc: the lines whose feet lie inside it. Farther out
  // a disc's field is tangled, which is what Viscosity stands for. The disc's body is too dense for the
  // field to move, so the field takes hold of gas that stands higher off the equator than Field Height of
  // its distance from the axis on one of those lines, and lets go of what comes back down to half that
  // turning no faster than an orbit, which falls on as the disc's gas does. What it has spun up past an
  // orbit it keeps: let go there, that gas flew out across the disc in a spray.
  // What it holds it holds to its line and turns with it:
  // - a line turns as what it is rooted in. One whose foot lies inside the last stable orbit (three
  //   Schwarzschild radii) threads the hole and turns at half the rate of the horizon, which the scene
  //   hands over (s_magnetTurn, 0 for a hole that does not spin); one rooted in the disc turns at the rate
  //   of a circular orbit at its foot;
  // - the speed round the axis goes to the line's, and the speed across the line dies, both at Magnetic
  //   Field times the rate of an orbit at the foot, and the place is put back on the line it left by the
  //   share of the speed across that died. So gas is a bead on a turning wire: where the wire leans out
  //   more than 30 degrees from the axis and turns as fast as an orbit or faster, the bead is flung out
  //   along it (Blandford and Payne), and the lines carry it round toward the axis into a jet. A line that
  //   turns slower than an orbit brakes its gas instead, which slides down it into the hole: a hole that
  //   spins slowly throws no jet through its own lines;
  // - the field turns matter only as far from the axis as Field Lever times the foot (the Alfven radius,
  //   past which the matter's own inertia winds the lines up): there the speed round the axis is the most
  //   it gets, so the lever sets how fast a jet ends. Past it the lines still guide the matter.
  // The speed kept is the one its own clock counts, so a line that turns faster than light far out gives
  // a speed past light's by that clock and below it as seen
  void magnetise (inout vec3 from, inout vec3 velocity, vec3 axis, float shadow, float unitScale, float light, float span, float fluxBefore, inout bool tied) {
    float lift = dot(from, axis);
    float up = abs(lift);
    float distSq = dot(from, from);
    float acrossSq = max(distSq - up * up, 0.0);
    // The disc's body, where most of the gas is and the field has no hold: no root is taken for it
    if (!tied && up * up <= s_magnetHeight * s_magnetHeight * acrossSq) return;
    float dist = sqrt(distSq);
    float across = sqrt(acrossSq);
    float power;
    float flux = fluxOn(dist, up, power);
    float foot = s_magnetShape == 1.0 ? flux : pow(max(flux, 0.0), 1.0 / s_magnetShape);
    // On the axis there is nothing to turn about
    if (across <= 0.000001 * dist) return;
    vec3 outward = (from - axis * lift) / across;
    vec3 rise = axis * (lift < 0.0 ? -1.0 : 1.0);
    vec3 around = cross(axis, outward);
    if (!tied) {
      if (up <= s_magnetHeight * across || foot >= s_magnetReach * shadow) return;
      tied = true;
    } else if (up < 0.5 * s_magnetHeight * across && abs(dot(velocity, around)) <= circularSpeed(dist, pullAt(dist, shadow * s_holeMass, unitScale), light)) {
      tied = false;
      return;
    }
    // The line's direction, out from the axis and up off the equator: across the flux's slope
    vec2 lean = vec2(dist * dist + (s_magnetShape - 1.0) * up * up - s_magnetShape * dist * up, across * (s_magnetShape * dist - (s_magnetShape - 1.0) * up));
    vec2 slope = vec2(lean.y, -lean.x) / (dist * dist);
    float leanLength = length(lean);
    lean = leanLength > 0.0 ? lean / leanLength : vec2(0.0, 1.0);
    vec3 line = outward * lean.x + rise * lean.y;

    float schwarzschild = shadow * s_holeMass / SHADOW_RADII;
    float last = LAST_ORBIT * schwarzschild;
    float held = max(foot, 0.9 * last);
    float orbit = circularSpeed(held, pullAt(held, shadow * s_holeMass, unitScale), light) / held * s_orbitSense;
    float rate = mix(s_magnetTurn * light / schwarzschild, orbit, smoothstep(0.9 * last, 1.1 * last, foot));
    float root = max(foot, schwarzschild);
    float tie = s_magnet * sqrt(pullAt(root, shadow * s_holeMass, unitScale) / root);
    float edge = s_magnetLever * root;
    float turned = 1.0 - smoothstep(0.8 * edge, 1.2 * edge, across);
    // and just above the disc's body the gas still rubs on the disc: the field turns it the less the nearer
    // it stands to the height where the field lets go. Turned there in full, what dips back into the body
    // left it faster than an orbit and flew out across the disc
    turned *= smoothstep(0.5 * s_magnetHeight * across, 2.0 * s_magnetHeight * across, up);

    float turning = dot(velocity, around);
    float along = dot(velocity, line);
    vec3 off = velocity - around * turning - line * along;
    float keepOff = exp(-tie * span);
    velocity = line * along + off * keepOff + around * mix(rate * across, turning, exp(-tie * turned * span));
    // Back onto the line it stood on, no farther than a quarter of its distance (a floor under the slope
    // keeps the division whole on the axis)
    if (fluxBefore >= 0.0) {
      float shift = (fluxBefore - flux) / power / max(dot(slope, slope), 0.000001) * (1.0 - keepOff);
      vec2 back = slope * shift;
      float most = 0.25 * dist;
      float backLength = length(back);
      if (backLength > most) back *= most / backLength;
      from += outward * back.x + rise * back.y;
    }
  }
`
