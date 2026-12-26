// The haze between a young remnant's shocks: electrons near light's speed in a field the shocks stretched, so smoke with no
// line of its own (supernova_pass.ts lays and draws it, supernova.ts gives the shocks).
//
// - It is a body: how much gas shines at each place is laid once for a seed into a volume that lies in the shell's own
//   axes, and a ray adds up what it crosses. So as the camera goes round, the smoke turns with the lace. Nothing of it is
//   read by the pixel or by the ray: a pattern laid along the line of sight slides over the lace at every turn.
// - What a photograph shows of it are sheets: gas folded thin, faint where the eye looks through it squarely and a bright
//   wisp where it looks along it, round hollows that stay dark; and clouds, few and thick, over a thin fog.
// - It is thickest under the forward shock, whose edge is sharp where it runs into something and soft elsewhere.
//
// The simplification at the head of supernova.ts holds here too: noise stands in for the gas's own equations.
//
// Lengths are in the forward shock's radius.

import { SUPERNOVA_NOISE_GLSL, SUPERNOVA_ROWS, SUPERNOVA_SHAPE_GLSL } from './supernova_glsl'
import { declareRows } from './uniform_rows'

/** Texels a side of the haze's volume: one is some four pixels of a remnant that fills a frame of 1080 lines */
export const HAZE_VOLUME = 256
// How far from the middle the volume reaches
const REACH = 1.28
// How long a step of the march is: under two texels, so no sheet falls between two
const STRIDE = 0.018
// The most light a texel holds
const MOST = 6

// Lays the haze, a slice a draw: how much of it there is, by its root, and whose hue it has (0 dust-brown, 1 the smoke's own)
export const hazeLayFragment = `#version 300 es
  precision highp float;
  precision highp int;
  uniform float u_slice;
  uniform float u_salt;
  out vec4 laid;
${SUPERNOVA_NOISE_GLSL}
  void main () {
    vec3 p = (vec3(gl_FragCoord.xy, u_slice + 0.5) / ${(HAZE_VOLUME / 2).toFixed(1)} - 1.0) * ${REACH.toFixed(2)};
    float r = length(p);
    laid = vec4(0.0);
    if (r > ${REACH.toFixed(2)}) return;
    uint salt = uint(u_salt) + 501u;
    // Stirred: two flows without a source, each the cross of two slopes, a broad one and one a third of it
    vec4 a = noised(p * 1.15 + 5.2, 0, salt), b = noised(p * 1.15 + 11.9, 0, salt + 1u);
    vec3 q = p + 0.13 * cross(a.yzw, b.yzw);
    vec4 c = noised(q * 3.1 + 2.7, 0, salt + 2u), d = noised(q * 3.1 + 8.1, 0, salt + 3u);
    q += 0.040 * cross(c.yzw, d.yzw);
    q += 0.010 * cross(noised(q * 9.0 + 1.3, 0, salt + 4u).yzw, c.yzw);
    // The clouds: one noise of six sizes, its power their contrast
    float cloud = 0.0, share = 0.80, size = 2.4;
    float fold = 0.0;
    for (int i = 0; i < 6; i++) {
      cloud += share * noised(q * size + 3.3, 0, salt + 10u + uint(i)).x;
      if (i < 5) fold += share * share * noised(q * size * 1.1 + 7.7, 0, salt + 30u + uint(i)).x;
      share *= 0.86;
      size *= 1.95;
    }
    // Wide hollows stay dark
    float full = smoothstep(-0.16, 0.30, noised(q * 1.7 + 9.4, 0, salt + 5u).x);
    float thick = exp(5.6 * cloud) * (0.06 + 0.94 * full);
    thick /= 1.0 + 0.12 * thick;
    // The sheets: where a folded noise is 0. Some shine and some do not
    float sheet = exp(-pow(abs(fold) / 0.026, 1.2)) * smoothstep(-0.20, 0.30, a.x + 0.7 * c.x);
    // The shell: thin inside, thickest under the shock; its edge here pushed out and there left behind
    float at = r * (1.0 + 0.10 * b.x + 0.07 * c.x + 0.03 * d.x);
    float met = smoothstep(-0.05, 0.30, a.x - 0.4 * d.x);
    float edge = smoothstep(1.0, mix(0.80, 0.955, met), at);
    float shell = 0.10 + 0.90 * smoothstep(0.60, 0.93, at);
    float rim = met * smoothstep(0.84, 0.965, at);
    float much = edge * (shell * (0.008 + 0.09 * thick) + (0.30 + 0.75 * shell) * sheet * (0.10 + 1.15 * thick) + 0.25 * rim * thick);
    // A little of it is out past the shock: what the shock is lighting ahead of itself
    much += 0.02 * thick * smoothstep(${REACH.toFixed(2)}, 1.0, at) * smoothstep(0.92, 1.05, at);
    much *= smoothstep(${REACH.toFixed(2)}, ${(REACH - 0.06).toFixed(2)}, r);
    laid = vec4(sqrt(min(much, ${MOST.toFixed(1)}) / ${MOST.toFixed(1)}), smoothstep(-0.28, 0.28, b.x + 0.5 * d.x), 0.0, 1.0);
  }
`

// The march, into the two layers the threads are drawn in too (supernova_threads.ts), at their share of the picture's size
export const hazeFragment = `#version 300 es
  precision highp float;
  precision highp sampler3D;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${declareRows(SUPERNOVA_ROWS)}
  uniform vec3 u_snRight;
  uniform vec3 u_snDown;
  uniform vec3 u_snAhead;
  uniform vec3 u_snSmoke;
  uniform sampler3D u_snHaze;
${SUPERNOVA_SHAPE_GLSL}
  void main () {
    vec2 px = vec2(gl_FragCoord.x, u_snView_height - gl_FragCoord.y);
    vec3 cam = vec3(px - u_snView.xy, u_snView_focal);
    vec3 way = normalize(cam.x * u_snRight + cam.y * u_snDown + cam.z * u_snAhead);
    vec3 eye = -u_snPlace.xyz;
    float nearest = -dot(eye, way);
    float missSq = max(dot(eye, eye) - nearest * nearest, 0.0);
    float outer = ${REACH.toFixed(2)} * (1.0 + 0.14 * u_snWind_lopsided);
    far = near = vec4(0.0, 0.0, 0.0, 1.0);
    if (missSq > outer * outer) return;
    float half_ = sqrt(outer * outer - missSq);
    if (nearest + half_ < 0.0) return;
    // Every ray stands at the same depths from the middle, so no pixel's steps show beside its neighbour's
    float from = max(ceil(-half_ / ${STRIDE.toFixed(3)}), ceil(-nearest / ${STRIDE.toFixed(3)}));
    vec2 fore = vec2(0.0), back = vec2(0.0);
    for (float i = from; i * ${STRIDE.toFixed(3)} < half_; i += 1.0) {
      float along = i * ${STRIDE.toFixed(3)};
      vec3 at = eye + way * (nearest + along);
      at /= shapeOf(at / max(length(at), 1e-4));
      vec2 held = textureLod(u_snHaze, at * ${(0.5 / REACH).toFixed(7)} + 0.5, 0.0).rg;
      float much = held.r * held.r;
      if (along < 0.0) fore += much * vec2(1.0, held.g); else back += much * vec2(1.0, held.g);
    }
    float light = 0.62 * ${(MOST * STRIDE).toFixed(4)} * u_snGas_haze * u_snStage_shocked * (1.0 - u_snShock_aged) * u_snStage_bright;
    // Its gas is not one: brown with dust in places, elsewhere the smoke's own colour paled
    float grey = dot(u_snSmoke, vec3(0.2126, 0.7152, 0.0722));
    vec3 brown = grey * vec3(1.12, 0.96, 0.92), own = mix(vec3(grey), u_snSmoke, 0.8);
    near = vec4(light * mix(brown * fore.x, own * fore.x, clamp(fore.y / max(fore.x, 1e-6), 0.0, 1.0)), 1.0);
    far = vec4(light * mix(brown * back.x, own * back.x, clamp(back.y / max(back.x, 1e-6), 0.0, 1.0)), 1.0);
  }
`
