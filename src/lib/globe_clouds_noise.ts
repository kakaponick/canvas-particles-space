// What a cloud's shape is under the satellite's map (globe_clouds.ts): a block of noise in space that repeats, laid once.
//
// A cloud field's thickness changes with distance as the wind's speed does, its variance at a wave falling as the wave's length to
// the power 5/3 (Davis and others 1996; Wood and Hartmann 2006): each octave, half as long as the one before, is 2 to the -1/3 as
// strong. The block holds OCTAVES of them, and its smaller levels, which a far pixel reads, hold fewer. Its shapes are heaps: round
// tops that meet in creases, as a cumulus field's are.
// A texel is 1/2 and a multiple of the block's own spread, so the reader takes off the half and multiplies by NOISE_SPREAD.

/** The block's texels a side */
export const NOISE_SIZE = 128
/** The longest wave's share of the block's side: so many of them in it */
export const NOISE_WAVES = 4
const OCTAVES = 4
/** What a reading less its half is multiplied by, so its spread is 1 */
export const NOISE_SPREAD = 6

const NOISE_LAW_GLSL = `
// Whole numbers drawn from a corner of the lattice (Jarzynski and Olano 2020, pcg3d)
uvec3 drawn (uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 drawAt (vec3 corner, float around, float draw) {
  vec3 c = mod(corner, around);
  return vec3(drawn(uvec3(uint(c.x) + 7u, uint(c.y) + 131u * uint(draw), uint(c.z) + 17u)) >> 8u) / 16777215.0;
}
`
export const NOISE_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform float u_layer;
out vec4 outColor;
${NOISE_LAW_GLSL}
// Heaps: how near the nearest of the places drawn one to a cell stands (Worley 1996), its round tops up
float heaps (vec3 p, float around, float draw) {
  vec3 corner = floor(p);
  vec3 f = p - corner;
  float near = 8.0;
  for (int i = 0; i < 27; i++) {
    vec3 step_ = vec3(float(i % 3), float((i / 3) % 3), float(i / 9)) - 1.0;
    vec3 to = step_ + drawAt(corner + step_, around, draw) - f;
    near = min(near, dot(to, to));
  }
  return 1.0 - sqrt(near);
}
void main () {
  vec3 p = vec3(gl_FragCoord.xy, u_layer + 0.5) / ${NOISE_SIZE}.0;
  float sum = 0.0;
  float strong = 1.0;
  float many = ${NOISE_WAVES}.0;
  for (int octave = 0; octave < ${OCTAVES}; octave++) {
    sum += strong * (heaps(p * many, many, float(octave) * 3.0) - 0.45) / 0.18;
    strong *= 0.793701;
    many *= 2.0;
  }
  // The octaves' spreads add as squares: 1 + 0.63 + 0.40 + 0.25
  outColor = vec4(clamp(0.5 + sum / 1.51 / ${NOISE_SPREAD}.0, 0.0, 1.0), 0.0, 0.0, 1.0);
}`
