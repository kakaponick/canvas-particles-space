// The gas of matter in orbit (Collisions, Pressure).
// - GAS_GLSL, one text for the step and the census: where a particle stands in the gas's map
// - what the gas does to a particle in the step (gasMeet, gasPush), joined by field_step.ts
// - the passes that make the map before a step (takeGas in field_feedback.ts): the census of the records and its means
// - the gas's own numbers go up in u_gas, named once here (GAS)
import { STEP_ALL, gatedText } from './step_gates'
import { STEP_NUMBERS_GLSL, packed } from './step_numbers'
import { KINDS_GLSL } from './step_record'
import { HOLE_GLSL } from './step_laws'

// The gas map's cells a side (field_feedback.ts) and the radius its innermost ring starts at, in the hole's radii,
// inside the horizon. The map is laid over the hole's equator by angle and log distance, each cell square: 2 pi /
// GAS_SIDE of its distance from the hole, a twentieth, a thin disc's height over its radius and how far a collision
// carries momentum. It reaches e^(2 pi) times the inner radius, 160 radii. Finer cells hold too few particles for a
// mean, and the map is made anew every frame, which the frame's time holds
export const GAS_SIDE = 128
const GAS_INNER = 0.3

// u_gas, read by the step, the census and the means:
// - Collisions: the rate a particle's speed relaxes to the mean round it, in the orbit's angular speed
// - Pressure: the sound speed as a share of a circular orbit's speed
// - 1 while the field holds a gas: while either is above 0
const GAS = packed('u_gas', 'gas', ['collisions', 'pressure', 'on'])
export const GAS_FLOATS = GAS.floats

export function fillGas (out: Float32Array, collisions: number, pressure: number, on: boolean) {
  out[GAS.slot.collisions] = collisions
  out[GAS.slot.pressure] = pressure
  out[GAS.slot.on] = on ? 1 : 0
}

// One text for the step and the census. Declares u_gas; reads the step's numbers (s_<name>) and a particle's kinds
// (KINDS_GLSL)
const GAS_GLSL = `
${GAS.glsl}  const int GAS_SIDE = ${GAS_SIDE};
  const float GAS_INNER = ${GAS_INNER};
  const float GAS_CELL = 6.2831853 / float(GAS_SIDE);
  // The least mass the pressure divides by, one particle: a floor against a division by zero in the empty cells
  const float GAS_ONE = 1.0;

  // The main hole's equator, which the map lies in: the plane across the axis the swirl turns about, where
  // matter is born in orbit (orbitBirth)
  void gasPlane (out vec3 right, out vec3 up) {
    vec3 swirl = vec3(s_swirlX, s_swirlY, s_swirlZ);
    right = normalize(cross(swirl, abs(swirl.x) < 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)));
    up = cross(swirl, right);
  }

  // With a second hole, "toSecond" off the main one, only matter nearer the main hole is its gas ("from" off it). What
  // circles the second hole stays a cloud of test particles: a map laid round the main hole knows nothing of a disc
  // turning about another centre
  bool gasOfMain (vec3 from, vec3 toSecond) {
    return !(b_size(1) > 0.0 && dot(from - toSecond, from - toSecond) < dot(from, from));
  }

  // The disc's gas is what the hole holds (boundTo): what flies off for good (a torn star's that escapes) is no disc's.
  // "shadow" in scene units
  bool gasBound (vec3 from, vec3 velocity, float shadow) {
    return boundTo(from, velocity, shadow * s_holeMass, lightIn(s_holeDepth / s_focal), vec3(s_spinRight, -s_spinUp, -s_spinToward), s_holeLift);
  }

  // Where the record "at" keeping "speed" stands off the main hole and moves beside it, as the loop sees it, by its
  // place in the scene. "shadow": the hole's shadow radius; "toSecond": the second hole off the main one; in scene
  // units
  void gasStand (vec4 at, vec3 speed, out vec3 from, out vec3 velocity, out vec3 toSecond, out float shadow) {
    vec3 hole = vec3(s_holeWorldX, s_holeWorldY, s_holeWorldZ);
    from = at.xyz - hole;
    velocity = speed - vec3(s_holeVelX, s_holeVelY, s_holeVelZ);
    toSecond = bodyAt(1) - hole;
    shadow = s_holeRadius * s_holeDepth / s_focal;
  }

  // "spot" (the hole's radii) in cells from the map's corner: x by the angle round the hole, y by the log of the
  // distance; below 0 outside the map
  vec2 gasCell (vec2 spot) {
    float ring = log(max(length(spot), 0.000001) / GAS_INNER) / GAS_CELL;
    if (!(ring >= 0.0 && ring < float(GAS_SIDE))) return vec2(-1.0);
    return vec2(fract(atan(spot.y, spot.x) / 6.2831853) * float(GAS_SIDE), ring);
  }

  // A circular orbit's angular speed in Newton's pull, "radii" hole radii out, radians per 60 Hz frame, and its square:
  // the step's pull (pullAt) over the distance
  float gasTurnSq (float radii) {
    float ratioSq = 1.0 / max(radii * radii, 0.000001);
    float fall = s_gravityFalloff == 2.0 ? ratioSq : pow(ratioSq, 0.5 * s_gravityFalloff);
    return max(edgePull() * s_holeMass * fall / max(radii * s_holeRadius, 0.000001), 0.0);
  }
  float gasTurn (float radii) {
    return sqrt(gasTurnSq(radii));
  }

  // The share of the way to the gas's mean speed round it a particle goes this frame: its speed relaxes at Collisions x
  // the orbit's angular speed, so 1 - e^(-Collisions Omega t), the same at any frame rate
  float gasShare (float radii) {
    return 1.0 - exp(-gas_collisions * gasTurn(radii) * s_frameScale);
  }
`

export const GAS_STEP_GLSL = `  // ---- The gas of matter in orbit (Collisions, Pressure) ----
  // Until Collisions and Pressure make it a gas, matter in orbit is a cloud of test particles. A gas has two things
  // more.
  // - gas at one place moves together: a particle's speed in the equator relaxes toward the mean of the matter round
  //   it, along the radius toward theirs and round the hole toward the turn they would make as one body with the
  //   angular momentum they hold. That keeps the whole's angular momentum, turns the motion of crossing streams into
  //   heat, which is lost, and in a disc turning faster inside than out is viscosity: the inner matter is held back and
  //   falls in, the outer is sped up and carries the angular momentum out, so a ring spreads both ways
  // - gas pushes from dense to thin, by -c_s^2 grad(Sigma) / Sigma, c_s its sound speed, Sigma the matter over a patch
  //   of the equator
  // The matter round a particle is read from a map made before the step from the records (takeGas in
  // field_feedback.ts): the census adds each particle into the four cells round its place, and the means are read back
  // with the same four weights, which keeps the sum
${GAS_GLSL}
  uniform highp sampler2D u_gasMeans;   // the gas's means, a texel to a cell of its map (gasMeansFragmentShaderSource)

  // What gasMeet found where the particle stands, which the loops' pieces push it by (gasPush)
  struct Gas {
    // d ln(density) per e-fold of the distance from the main hole (x) and per radian round it (y), times Pressure^2; 0
    // for no gas
    vec2 grade;
    // The main hole's equator as the frame laid it out (gasPlane), which the pieces push along
    vec3 right;
    vec3 up;
  };

  Gas noGas () {
    return Gas(vec2(0.0), vec3(0.0), vec3(0.0));
  }

  // The gas's means at "spot" (the hole's radii), from the four cells round it by the census's weights. "means": speed
  // along the radius (radii per 60 Hz frame), turn round the hole (radians per frame), the change of a cell's mass per
  // e-fold of the distance and per radian round the hole; "mass": that mass. False outside the map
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
      // The mass stands in the map's second half
      if (gas_pressure > 0.0) mass += weight * texelFetch(u_gasMeans, ivec2(column + GAS_SIDE, row), 0).r;
    }
    return true;
  }

  // What the gas does to a particle of it this frame, read once where the frame finds it; returns what it found for the
  // loop that moves it.
  // - Collisions: its speed in the equator goes gasShare of the way to the gas's mean. The census weighed it by that
  //   share, so its change is its weight times its distance from a mean of those weights, and the changes of angular
  //   momentum add up to nothing
  // - Pressure: the change of the log density, times Pressure squared, which the loops push it by (gasPush). The
  //   density is a cell's mass over its patch of the equator, which grows as the distance squared, so its log changes
  //   by the mass's change over the mass, less 2 an e-fold
  // Both are read with the census's weights, so a particle's own share of a cell pushes it nowhere; the mass counts
  // from one particle up (GAS_ONE): with less than a particle round it there is no gas to push
  Gas gasMeet () {
    Gas gas = noGas();
    vec3 from;
    vec3 velocity;
    vec3 toSecond;
    float shadow;
    gasStand(place, drift.xyz, from, velocity, toSecond, shadow);
    if (!gasOfMain(from, toSecond) || !gasBound(from, velocity, shadow)) return gas;
    vec3 right;
    vec3 up;
    gasPlane(right, up);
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
    drift.xyz += toMean * gasShare(radii);
    return gas;
  }

  // Pressure's push on a particle of the gas "from" off the main hole, per 60 Hz frame squared, in the unit of "from"
  // and "shadow". It is -c_s^2 grad(Sigma) / Sigma with c_s Pressure times a circular orbit's speed there: c_s^2 over
  // the distance is Pressure^2 times the orbit's turn squared times the distance, so the push is the hole's pull there
  // times Pressure^2 times the log density's change per e-fold of the distance and per radian round the hole, down the
  // density. The change and the plane are the frame's ("gas"); the pull and the directions in the plane are the piece's
  // own
  vec3 gasPush (Gas gas, vec3 from, float shadow) {
    vec2 spot = vec2(dot(from, gas.right), dot(from, gas.up)) / shadow;
    float radii = max(length(spot), 0.000001);
    vec2 away = spot / radii;
    vec2 push = (away * gas.grade.x + vec2(-away.y, away.x) * gas.grade.y) * (-gasTurnSq(radii) * radii * shadow);
    return gas.right * push.x + gas.up * push.y;
  }
`

// The gas's census, before the step, from the records as they stand. Each particle of the main hole's gas is a point
// two cells across over the four cells round its place, adding to each, by its nearness to the cell's middle: 1 (its
// mass) and, weighed by gasShare times its distance squared, its speed along the radius, its speed round the hole over
// its distance, and 1. So a cell's second and third sums over its fourth are the gas's mean speed along the radius and
// the turn its matter would make as one body with its angular momentum. A spare column at each end of the angle takes
// the points at the seam; the means fold them back
export const gasCensusVertexShaderSource = gatedText(`#version 300 es
  precision highp float;
  precision highp int;

  in vec4 a_place;
  in vec4 a_drift;
  in vec3 a_look;
${STEP_NUMBERS_GLSL}
${KINDS_GLSL}
${HOLE_GLSL}
  out vec4 v_sums;   // what it adds to a cell at whose middle it stands
  out vec2 v_at;     // where it stands in the map, in texels from the target's corner
${GAS_GLSL}
  void main () {
    gl_PointSize = 2.0;
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    // Gas: matter born in orbit and a torn star's debris, which stepSpace moves, while the main hole holds it; not the
    // flight, what lives on the sheet or what a shape holds
    if (!isGas(a_place) || isClaimed(a_look)) return;
    vec3 from;
    vec3 velocity;
    vec3 toSecond;
    float shadow;
    gasStand(a_place, a_drift.xyz, from, velocity, toSecond, shadow);
    if (!gasOfMain(from, toSecond) || !gasBound(from, velocity, shadow)) return;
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
`, STEP_ALL)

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

// The means the step reads (gasAt), in a map twice as wide as the census's.
// - a texel of the first half, a cell: the mean speed along the radius (hole radii per 60 Hz frame) and mean turn round
//   the hole (radians per frame), each the census's sum over its weights; then the change of the cell's mass per e-fold
//   of the distance and per radian round the hole, each a difference of the cells on either side, three across the way
//   with the middle one twice
// - a texel of the second half: that cell's mass smoothed over the nine cells round it
// The change is of the mass, not its logarithm, so read back with the census's weights a particle's own share of the
// cells cancels: a ring thinner than a cell is not pushed by where it stands on the map
export const gasMeansFragmentShaderSource = `#version 300 es
  precision highp float;
  precision highp int;
  uniform highp sampler2D u_gasSums;
${GAS.glsl}  out vec4 means;

  const int GAS_SIDE = ${GAS_SIDE};
  const float GAS_CELL = 6.2831853 / float(GAS_SIDE);

  // The census's sums of a cell ("across" round the hole, "up" from the inner edge), the seam's spare columns folded in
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
