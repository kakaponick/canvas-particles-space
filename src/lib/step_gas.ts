// The gas of matter in orbit (Collisions, Pressure): where a particle stands in the gas's map, one text
// for the step and the census (GAS_GLSL); what the gas does to a particle in the step (gasMeet, gasPush),
// which field_step.ts joins; and the passes that make the map before a step (takeGas in
// field_feedback.ts): the census of the records and its means. The gas's own numbers go up in u_gas, named
// here once (GAS)
import { STEP_NUMBERS_GLSL, packed } from './step_numbers'
import { KINDS_GLSL } from './step_record'

// The cells a side of the map of the gas of matter in orbit (field_feedback.ts), and the distance from the
// main hole its innermost ring of cells starts at, in the hole's radii. The map is laid over the hole's
// equator by the angle round the hole and the logarithm of the distance, a cell as long as it is wide: a
// share 2 pi / GAS_SIDE of its distance from the hole, a twentieth, which is a thin disc's height over its
// radius and how far a collision carries momentum. It reaches from inside the horizon to e^(2 pi) times
// that, 160 radii. Finer cells hold too few particles each for a mean (a count the arithmetic holds), and
// the map is made anew every frame, which the frame's time holds
export const GAS_SIDE = 128
const GAS_INNER = 0.3

// The gas's own numbers, u_gas, as the step, the census and the means read them: Collisions, the rate its
// speed relaxes to the mean round it at, in the orbit's angular speed; Pressure, its sound speed as a share
// of a circular orbit's speed; and 1 while the field holds a gas, which is while either is above 0
const GAS = packed('u_gas', 'gas', ['collisions', 'pressure', 'on'])
// The floats u_gas takes
export const GAS_FLOATS = GAS.floats

/**
 * Writes the gas's numbers into `out`, GAS_FLOATS floats, for u_gas: Collisions, Pressure, and whether the
 * field holds a gas this step.
 */
export function fillGas (out: Float32Array, collisions: number, pressure: number, on: boolean) {
  out[GAS.slot.collisions] = collisions
  out[GAS.slot.pressure] = pressure
  out[GAS.slot.on] = on ? 1 : 0
}

// The gas of matter in orbit, one text for the field's step and the census of the gas: where a particle
// stands in the map, and the share of the way to the mean its collisions take it in a frame. It declares
// u_gas and reads the step's numbers (s_<name>) and a particle's kinds (KINDS_GLSL)
const GAS_GLSL = `
${GAS.glsl}  const int GAS_SIDE = ${GAS_SIDE};
  const float GAS_INNER = ${GAS_INNER};
  const float GAS_CELL = 6.2831853 / float(GAS_SIDE);
  // The least mass the pressure divides by, one particle: a floor against a division by zero in the empty cells
  const float GAS_ONE = 1.0;

  // The main hole's equator, which the map lies in: in space the plane across the axis the swirl turns
  // about, where matter is born in orbit (orbitBirth), flat the screen
  void gasPlane (out vec3 right, out vec3 up) {
    right = vec3(1.0, 0.0, 0.0);
    up = vec3(0.0, 1.0, 0.0);
    if (s_threeD < 0.5) return;
    vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
    right = normalize(cross(swirl, abs(swirl.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    up = cross(swirl, right);
  }

  // Whether matter that stands "from" off the main hole is its gas: with a second hole "toSecond" off the
  // main one, only what is nearer the main hole. What circles the second hole stays a cloud of test
  // particles: a map laid round the main hole knows nothing of a disc that turns about another centre
  bool gasOfMain (vec3 from, vec3 toSecond) {
    return !(s_companionRadius > 0.0 && dot(from - toSecond, from - toSecond) < dot(from, from));
  }

  // Where a particle of the record "at" stands off the main hole and how it moves beside it with the speed
  // "speed" it keeps, as the loops see it: in space by its place in the scene, flat by where it is seen on
  // the screen, in CSS pixels. "shadow" is the radius of the hole's shadow and "toSecond" the second hole
  // off the main one, in that unit, and "seenScale" turns the record's own unit into it
  void gasStand (vec4 at, vec3 speed, out vec3 from, out vec3 velocity, out vec3 toSecond, out float shadow, out float seenScale) {
    if (s_threeD > 0.5) {
      vec3 hole = vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
      from = at.xyz - hole;
      velocity = speed - vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
      toSecond = vec3(s_companionWorldX, s_companionWorldY, s_companionWorldZ) - hole;
      shadow = s_holeRadius * s_holeDepth / s_focal;
      seenScale = 1.0;
    } else {
      seenScale = s_focal / max(at.z, 0.000001);
      vec2 hole = vec2(s_holeX, s_holeY);
      from = vec3(at.xy * seenScale + vec2(s_vanishX, s_vanishY) - hole, 0.0);
      velocity = vec3(speed.xy * seenScale - vec2(s_holeVelX, s_holeVelY), 0.0);
      toSecond = vec3(vec2(s_companionX, s_companionY) - hole, 0.0);
      shadow = s_holeRadius;
    }
  }

  // Where in the map a place of the equator "spot" (the hole's radii) lies, in cells from the map's corner:
  // across by the angle round the hole, up by the logarithm of the distance. Below 0 outside the map
  vec2 gasCell (vec2 spot) {
    float ring = log(max(length(spot), 0.000001) / GAS_INNER) / GAS_CELL;
    if (!(ring >= 0.0 && ring < float(GAS_SIDE))) return vec2(-1.0);
    return vec2(fract(atan(spot.y, spot.x) / 6.2831853) * float(GAS_SIDE), ring);
  }

  // The angular speed of a circular orbit in Newton's pull "radii" hole radii from the main hole, in radians
  // per 60 Hz frame, and its square: the pull the step pushes by (pullAt) over the distance, under the root
  float gasTurnSq (float radii) {
    float ratioSq = 1.0 / max(radii * radii, 0.000001);
    float fall = s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
    return max(s_gravityStrength * s_holeMass * fall / max(radii * s_holeRadius, 0.000001), 0.0);
  }
  float gasTurn (float radii) {
    return sqrt(gasTurnSq(radii));
  }

  // The share of the way to the mean speed of the gas round it a particle goes in this frame: its speed
  // relaxes at Collisions times the orbit's angular speed there, so 1 - e^(-Collisions Omega t), the same at
  // any frame rate
  float gasShare (float radii) {
    return 1.0 - exp(-gas_collisions * gasTurn(radii) * s_frameScale);
  }
`

export const GAS_STEP_GLSL = `  // ---- The gas of matter in orbit (Collisions, Pressure) ----
  // Matter in orbit is a cloud of test particles until these make it a gas, which has two things a cloud
  // has not. Gas at one place moves together: a particle's speed in the equator relaxes toward the mean of
  // the matter round it, its speed along the radius toward theirs and its speed round the hole toward the
  // turn they would make as one body with the angular momentum they hold. That takes nothing from the
  // angular momentum of the whole, turns the motion of streams that cross into heat, which is lost, and in a
  // disc that turns faster inside than outside it is viscosity: the inner matter is held back and falls in,
  // the outer is sped up and carries the angular momentum out, so a ring spreads both ways. And gas pushes
  // from where it is dense to where it is thin, by -c_s^2 grad(Sigma) / Sigma, c_s its sound speed and
  // Sigma the matter over a patch of the equator.
  // What the matter round a particle is, is read from a map made before the step from the records
  // themselves (takeGas in field_feedback.ts): the census adds each particle into the four cells round its
  // place, and the means are read back with the same four weights, which is what keeps the sum.
${GAS_GLSL}
  uniform highp sampler2D u_gasMeans;   // the gas's means, a texel to a cell of its map (gasMeansFragmentShaderSource)

  // What a frame found of the gas where a particle stands (gasMeet), which the loops' pieces push it by
  // (gasPush)
  struct Gas {
    // The change of the logarithm of the gas's density there, per e-fold of the distance from the main hole
    // and per radian round it, times Pressure squared; 0 for what is no gas
    vec2 grade;
    // The main hole's equator as the frame laid it out (gasPlane), which the pieces push along
    vec3 right;
    vec3 up;
  };

  // What is found for matter that is no gas
  Gas noGas () {
    return Gas(vec2(0.0), vec3(0.0), vec3(0.0));
  }

  // The gas's means where a particle stands at "spot" of the equator (the hole's radii), from the four cells
  // round it by the weights the census added it with: the mean speed along the radius (radii per 60 Hz
  // frame), the mean turn round the hole (radians per frame), the change of the mass in a cell per e-fold
  // of the distance and per radian round the hole, and in "mass" that mass itself. False outside the map
  bool gasAt (vec2 spot, out vec4 means, out float mass) {
    means = vec4(0.0);
    mass = 0.0;
    vec2 cell = gasCell(spot);
    if (cell.x < 0.0) return false;
    vec2 at = cell - 0.5;
    vec2 low = floor(at);
    vec2 share = at - low;
    ivec2 corner = ivec2(low);
    for (int i = 0; i < 4; i++) {
      ivec2 nudge = ivec2(i & 1, i >> 1);
      int row = corner.y + nudge.y;
      if (row < 0 || row >= GAS_SIDE) continue;
      float weight = (nudge.x == 1 ? share.x : 1.0 - share.x) * (nudge.y == 1 ? share.y : 1.0 - share.y);
      int column = (corner.x + nudge.x + GAS_SIDE) % GAS_SIDE;
      means += weight * texelFetch(u_gasMeans, ivec2(column, row), 0);
      // The mass stands in the map's second half, and is read only for the pressure
      if (gas_pressure > 0.0) mass += weight * texelFetch(u_gasMeans, ivec2(column + GAS_SIDE, row), 0).r;
    }
    return true;
  }

  // What the gas does to a particle of it this frame, read once where the frame finds it. Collisions: its
  // speed in the equator goes the share gasShare of the way to the gas's mean there. The census weighed it
  // by that share, so each particle's change is its weight times its distance from a mean of those weights,
  // and the changes of the angular momentum add up to nothing. Pressure: the change of the logarithm of the
  // density there, times Pressure squared, which the loops push it by (gasPush). The density is the mass in
  // a cell over the cell's patch of the equator, which grows as the distance squared, so its logarithm
  // changes by the change of the mass over the mass, less 2 an e-fold. Both are read with the census's
  // weights, so a particle's own share of a cell pushes it nowhere, and the mass counts from one particle
  // up (GAS_ONE): with less than a particle round it there is no gas to push. Gives what it found, for the
  // loop that moves the particle
  Gas gasMeet () {
    Gas gas = noGas();
    vec3 from;
    vec3 velocity;
    vec3 toSecond;
    float shadow;
    float seenScale;
    gasStand(place, drift.xyz, from, velocity, toSecond, shadow, seenScale);
    if (!gasOfMain(from, toSecond)) return gas;
    vec3 right;
    vec3 up;
    gasPlane(right, up);
    // The loops' pieces push along the same plane (gasPush), which is laid out here once a frame
    gas.right = right;
    gas.up = up;
    vec2 spot = vec2(dot(from, right), dot(from, up)) / shadow;
    vec4 means;
    float mass;
    if (!gasAt(spot, means, mass)) return gas;
    gas.grade = vec2(means.z - 2.0 * mass, means.w) * (gas_pressure * gas_pressure / (mass + GAS_ONE));
    if (gas_collisions <= 0.0) return gas;
    float radii = length(spot);
    vec2 away = spot / radii;
    vec3 outward = right * away.x + up * away.y;
    vec3 around = up * away.x - right * away.y;
    vec3 toMean = outward * (means.x * shadow - dot(velocity, outward)) + around * (means.y * radii * shadow - dot(velocity, around));
    drift.xyz += toMean * (gasShare(radii) / seenScale);
    return gas;
  }

  // Pressure: the push on a particle of the gas that stands "from" off the main hole, per 60 Hz frame
  // squared in the unit of "from" and of the shadow's radius "shadow". -c_s^2 grad(Sigma) / Sigma with the
  // sound speed Pressure times the speed of a circular orbit there, whose square over the distance is the
  // orbit's turn squared times the distance: the hole's pull there, times Pressure squared, times the
  // change of the logarithm of the density per e-fold of the distance and per radian round the hole, down
  // the density. The change is the one the frame found and the plane the one it laid out ("gas"); the pull
  // and the directions in the plane are the piece's own
  vec3 gasPush (Gas gas, vec3 from, float shadow) {
    vec2 spot = vec2(dot(from, gas.right), dot(from, gas.up)) / shadow;
    float radii = max(length(spot), 0.000001);
    vec2 away = spot / radii;
    vec2 push = (away * gas.grade.x + vec2(-away.y, away.x) * gas.grade.y) * (-gasTurnSq(radii) * radii * shadow);
    return gas.right * push.x + gas.up * push.y;
  }
`

// The census of the gas of matter in orbit (Collisions, Pressure), taken before the step from the records
// as they stand. Each particle of the main hole's gas is a point two cells across laid over the four cells
// round its place in the map, and adds to each, by how near the cell's middle it stands: one (its mass),
// and, weighed by the share of the way to the mean its collisions take it this frame (gasShare) times its
// distance squared, its speed along the radius, its speed round the hole over its distance, and one. So a
// cell's second and third sums over its fourth are the gas's mean speed along the radius and the turn its
// matter would make as one body with the angular momentum it holds. The map has a spare column at each end
// of the angle, where the points at the seam land; the means fold them back
export const gasCensusVertexShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  in vec4 a_place;
  in vec4 a_drift;
  in vec3 a_look;
${STEP_NUMBERS_GLSL}
${KINDS_GLSL}
  out vec4 v_sums;   // what it adds to a cell at whose middle it stands
  out vec2 v_at;     // where it stands in the map, in texels from the target's corner
${GAS_GLSL}
  void main () {
    gl_PointSize = 2.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    // Matter born in orbit and a torn star's debris, which stepFlat and stepSpace move: not the flight,
    // what the magnetic field holds on a line, what lives on the sheet or what a shape holds
    if (a_place.w > 0.0 || a_place.w <= GAS_LEAST || a_look.y >= CLAIMED) return;
    vec3 from;
    vec3 velocity;
    vec3 toSecond;
    float shadow;
    float seenScale;
    gasStand(a_place, a_drift.xyz, from, velocity, toSecond, shadow, seenScale);
    if (!gasOfMain(from, toSecond)) return;
    vec3 right;
    vec3 up;
    gasPlane(right, up);
    vec2 spot = vec2(dot(from, right), dot(from, up)) / shadow;
    vec2 cell = gasCell(spot);
    if (cell.x < 0.0) return;
    float radii = length(spot);
    vec2 away = spot / radii;
    vec2 speed = vec2(dot(velocity, right), dot(velocity, up)) / shadow;
    float weight = gasShare(radii) * radii * radii;
    v_sums = vec4(1.0, weight * dot(speed, away), weight * (away.x * speed.y - away.y * speed.x) / radii, weight);
    v_at = cell + vec2(1.0, 0.0);
    gl_Position = vec4(v_at / vec2(float(GAS_SIDE + 2), float(GAS_SIDE)) * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const gasCensusFragmentShaderSource = `#version 300 es
  precision highp float;
  in vec4 v_sums;
  in vec2 v_at;
  out vec4 sums;
  void main () {
    vec2 off = abs(gl_FragCoord.xy - v_at);
    sums = v_sums * (max(1.0 - off.x, 0.0) * max(1.0 - off.y, 0.0));
  }
`

// The gas's means, which the step reads (gasAt), in a map twice as wide as the census's. A texel of its
// first half is a cell: the mean speed along the radius, in the hole's radii per 60 Hz frame, and the mean
// turn round the hole, in radians per frame, each the census's sum over its weights; then the change of the
// cell's mass per e-fold of the distance and per radian round the hole, each the difference of the cells on
// either side, three across the way with the middle one twice. A texel of the second half is that cell's
// mass, smoothed over the nine cells round it. The change is of the mass itself and not of its logarithm,
// so that read back with the census's weights a particle's own share of the cells cancels: a ring thinner
// than a cell is not pushed by where it stands on the map
export const gasMeansFragmentShaderSource = `#version 300 es
  precision highp float;
  precision highp int;
  uniform highp sampler2D u_gasSums;
${GAS.glsl}  out vec4 means;

  const int GAS_SIDE = ${GAS_SIDE};
  const float GAS_CELL = 6.2831853 / float(GAS_SIDE);

  // The census's sums in the cell "across" round the hole and "up" from the map's inner edge, the spare
  // columns at the seam folded in; nothing past the map's inner and outer edges
  vec4 sumsAt (int across, int up) {
    if (up < 0 || up >= GAS_SIDE) return vec4(0.0);
    int column = (across + GAS_SIDE) % GAS_SIDE;
    vec4 sums = texelFetch(u_gasSums, ivec2(column + 1, up), 0);
    if (column == 0) sums += texelFetch(u_gasSums, ivec2(GAS_SIDE + 1, up), 0);
    if (column == GAS_SIDE - 1) sums += texelFetch(u_gasSums, ivec2(0, up), 0);
    return sums;
  }

  void main () {
    ivec2 at = ivec2(gl_FragCoord.xy);
    bool second = at.x >= GAS_SIDE;
    if (second) at.x -= GAS_SIDE;
    vec4 here = sumsAt(at.x, at.y);
    // The cells round this one are read for the mass and its change, which only Pressure pushes by
    if (gas_pressure <= 0.0) {
      means = vec4(here.a > 0.0 ? here.g / here.a : 0.0, here.a > 0.0 ? here.b / here.a : 0.0, 0.0, 0.0);
      return;
    }
    float inBehind = sumsAt(at.x - 1, at.y - 1).r;
    float inside = sumsAt(at.x, at.y - 1).r;
    float inAhead = sumsAt(at.x + 1, at.y - 1).r;
    float behind = sumsAt(at.x - 1, at.y).r;
    float ahead = sumsAt(at.x + 1, at.y).r;
    float outBehind = sumsAt(at.x - 1, at.y + 1).r;
    float outside = sumsAt(at.x, at.y + 1).r;
    float outAhead = sumsAt(at.x + 1, at.y + 1).r;
    float outer = 0.25 * outBehind + 0.5 * outside + 0.25 * outAhead;
    float inner = 0.25 * inBehind + 0.5 * inside + 0.25 * inAhead;
    float front = 0.25 * inAhead + 0.5 * ahead + 0.25 * outAhead;
    float back = 0.25 * inBehind + 0.5 * behind + 0.25 * outBehind;
    if (second) {
      means = vec4(0.25 * (inner + outer + here.r) + 0.125 * (behind + ahead), 0.0, 0.0, 0.0);
      return;
    }
    means = vec4(
      here.a > 0.0 ? here.g / here.a : 0.0,
      here.a > 0.0 ? here.b / here.a : 0.0,
      (outer - inner) / (2.0 * GAS_CELL),
      (front - back) / (2.0 * GAS_CELL)
    );
  }
`
