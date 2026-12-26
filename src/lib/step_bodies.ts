// A body of the bodies' table (BODY_TABLE of step_numbers.ts) as the field's loops meet it, by its index k, the main
// hole first.
// - its pull, its turn of space as a piece opens and what it takes, called by every loop over the holes: stepSpace
//   (step_space.ts) and the floor's loop of a hole of a pair that moves or spins (step_space_pair.ts)
// - its measure, the radius of its shadow and the radius it takes a body at, which those loops' lists of the holes read
//   too
// - joined last into step_laws.ts's text, after Expansion's, whose comoving pull it calls
// - a loop hands each law what it gates: the spin it leaves the body (none with gravity off, on the pair's metric, or
//   for the other hole inside a floor), whether a piece is open round it, what a growing space pushes
// - round a spinning hole of a pair within its static frame in a growing space, each law makes that hole's own Kerr and
//   de Sitter's pieces the ones read (grownFor)
export const BODY_LAWS_GLSL = `
  // ---- A body by its index k (step_bodies.ts) ----
  // Its measure, "unit" the scene units of a CSS pixel at the main hole's depth: shadow radius (the measure of its
  // mass; b_mass the share it pulls with, below 1 a planet lighter than the hole, 1 the second hole) and capture radius
  float bodyShadow (int k, float unit) {
    return b_size(k) * unit * b_mass(k);
  }

  float bodyCapture (int k, float unit) {
    return b_capture(k) * unit;
  }

  // Its pull on a body "from" it, "away" away (the loop's floor held), moving at "kept" by its own clock, "light"
  // light's speed a frame: the force by its own clock the loop takes away.
  // Where Kerr's law moves the body round it ("spin" above 0, about the unit "axis") that is none: s runs at Sigma /
  // r^2 of the body's own time (Relativity's share), multiplied into "pace", and while a piece is open round it
  // ("closes"), "closing" gets the pull by the constants "held" it opened with, closing the piece, with the push its
  // turning space gives what moves through it while "pushes" (kerrClose).
  // Else Newton's pull with relativity's term (wellPull) along the distance, less a growing space's push "pushed" on
  // what a still hole's static frame holds (step_space_carry.ts), or, round the main hole where space carries the body
  // (pushed below 0), McVittie's comoving pull (comovingPull)
  vec3 bodyPull (int k, vec3 from, float away, vec3 kept, float spin, vec3 axis, vec4 held, bool closes, bool pushes, float pushed,
    float unit, float light, inout float pace, inout vec3 closing) {
    float shadow = bodyShadow(k, unit);
#if STEP_SPIN
    if (spin > 0.0) {
      grownFor(k);
      float lean = 0.5 * spin * (shadow / SHADOW_RADII) * dot(from, axis) / (away * away);
      pace *= 1.0 + s_gravityRelativity * lean * lean;
      if (closes) closing += kerrClose(from, away, axis, spin, held, shadow, unit, pushes);
      return vec3(0.0);
    }
#endif
    vec3 momentum = cross(from, kept);
    float pull = pullAt(away, shadow, unit) * wellPull(dot(momentum, momentum), away, light) / away;
    return k == 0 && pushed < 0.0 ? comovingPull(from, away, kept, pullAt(away, shadow, unit) / away, pull, comoving(from), light) : from * (pull - pushed);
  }

  // Its turn of space as a piece opens round it, spinning at "spin" about the unit "axis": "held" gets the body's
  // constants as the kick left it at "kept", held to the piece's close; "opening" their pull, with the push of its
  // turning space while "pushes" (kerrOpen). Returns the speed its turn carries the body round at there (kerrRate times
  // the distance from the axis), which bounds the piece
  float bodyTurn (int k, vec3 from, float away, vec3 kept, float spin, vec3 axis, bool pushes, float unit, float light, out vec4 held, inout vec3 opening) {
#if STEP_SPIN
    float shadow = bodyShadow(k, unit);
    grownFor(k);
    opening += kerrOpen(from, away, kept, axis, spin, shadow, unit, light, pushes, held);
    return abs(kerrRate(from, away, axis, spin, held, shadow, light)) * length(cross(axis, from));
#else
    return 0.0;
#endif
  }

  // Share of the straight move "from" to "to" at which it first comes within the radius it takes a body at, round
  // "centre" where it stands, or -1 (horizonMet)
  float bodyTakes (int k, vec3 from, vec3 to, vec3 centre, float unit) {
    return horizonMet(from, to, centre, bodyCapture(k, unit));
  }
`
