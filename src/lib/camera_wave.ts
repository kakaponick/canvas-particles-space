// The camera in a ringing hole's own field (F46 of docs/physics_plan.md): the struck hole's wave and near zone
// reach the camera and the light it sees by, so every direction it sees is moved. Worked out whole, linear
// about flat space in harmonic gauge (scripts/ringdown/camera_wave.mjs follows the light through the field
// itself): the camera is moved by the field as a free body is and keeps its gyroscopes' frame (Fermi and
// Walker's transport), and the light's turn on its way, (1/2) int d h_kk dlambda along the ray from the sky,
// reduces to the field at the camera alone. With F_ij = I_ij(t - r) / r and D_i = d_i + k_i d_t, h_kk = 2 D_i
// D_j F_ij; the parts of D along the ray are whole derivatives along it, which leave their value at the camera,
// and the rest is the third derivative across the ray of G(tau_c) = int I(t_p - tau) dtau / tau from the
// camera's tau_c = D (1 - cos theta), whose t_p, the time the ray passes the hole, a shift across the ray
// leaves: only tau_c moves. So the whole turn is the quadrupole and its two derivatives at the camera's own
// retarded time t - D, with its time integral J in the camera's slow drift, and nothing along the ray.
//
// The far part of it, the near zone's turn 8 T / b^3 at the time the ray passes the hole, is F9's (ringBend),
// which the lens draws with the hole's curvature; this is the rest: the whole less that far law at t_p = t - D
// + tau_c, the quadrupole there read from the tones. It is nought until the wave reaches the camera, and falls
// off as the camera stands farther out: on a 1080p frame from the default camera, 57.7 M out, up to 0.71 px at
// the default Wobble Size and 2.0 px at its top at Wobble Pitch 1, 0.053 px at the default Wobble Pitch 0.28 (the
// quadrupole is kappa at nature's tone, as ringBend's, so its wave goes as the square of the drawn pitch).
//
// Simplification, taken 13.12.2026 by the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a
// decision is taken as recommended). What it leaves out: the hole's own curvature along the ray and at the
// camera (the field is laid about flat space, and the ray's b is D sin(theta), not Schwarzschild's), the
// strike's own front, which a smooth strike leaves out (the scene's starts its tones at once), and the camera's
// drift in place, a parallax of 2 |dI/dt| / D^2 on the hole's own image. Where it stops holding: as M / D grows,
// a share of order M / D of the turn (1.7% from the default camera, 25% from the nearest the scene allows, 2
// r_s); the drift, 2 |dI/dt| / D^2 of the hole's direction, some 0.05 px at Wobble Pitch 1. What nature's law would cost: the
// linear field reconstructed about Schwarzschild's or Kerr's metric along each ray to the camera (F9's Target)
// and the camera's tetrad in it, a table over the camera's distance besides b and the angle.

import { SHADOW_RADII } from './units'
import { RING_TONES, type Ring } from './ring_modes'

// Five tones, each four vec4 (rate: fade and pitch in 1 / M; the complex quadrupole now at the camera, Re and Im
// of xx, xy, xz, yy, yz, zz), then J's six and the camera's distance in M and whether it is on
export const CAMERA_WAVE_VECTORS = 4 * RING_TONES + 2
export const CAMERA_WAVE_FLOATS = 4 * CAMERA_WAVE_VECTORS

const turned = new Float64Array(12)
const product = new Float64Array(12)
const total = new Float64Array(6)

// A complex symmetric tensor of the scene (Re 6, Im 6: xx, xy, xz, yy, yz, zz) seen in the camera's right, down
// and ahead (the pose's rows), into `turned`
function seenTensor (re: ArrayLike<number>, im: ArrayLike<number>, at: number, turn: ArrayLike<number>) {
  let slot = 0
  for (let row = 0; row < 3; row++) {
    for (let col = row; col < 3; col++) {
      const ax = turn[3 * row]
      const ay = turn[3 * row + 1]
      const az = turn[3 * row + 2]
      const bx = turn[3 * col]
      const by = turn[3 * col + 1]
      const bz = turn[3 * col + 2]
      for (let part = 0; part < 2; part++) {
        const q = part === 0 ? re : im
        const o = at + 6 * part
        turned[slot + 6 * part] = ax * (q[o] * bx + q[o + 1] * by + q[o + 2] * bz) + ay * (q[o + 1] * bx + q[o + 3] * by + q[o + 4] * bz) +
          az * (q[o + 2] * bx + q[o + 4] * by + q[o + 5] * bz)
      }
      slot++
    }
  }
}

/**
 * The camera's wave a frame: `since` seconds after the strike, M `mass` seconds of light, the camera `distance`
 * M from the hole, Wobble Size `wobble`, the pose's turn (nine, rows right, down, ahead). Fills `out`
 * (CAMERA_WAVE_FLOATS) and says whether the camera stands in the field; all nought while it does not.
 */
export function cameraWave (
  ring: Ring, since: number, mass: number, distance: number, wobble: number, turn: ArrayLike<number>, out: Float32Array
) {
  out.fill(0)
  const reached = since - distance * mass
  if (!ring.rings || !(reached > 0) || wobble === 0 || !(mass > 0) || !(distance > 0)) return false
  total.fill(0)
  for (let term = 0; term < RING_TONES; term++) {
    const at = term * 12
    // kappa E, the tone's quadrupole over its shape, in the scene
    const kRe = ring.kappa[2 * term] * wobble
    const kIm = ring.kappa[2 * term + 1] * wobble
    for (let part = 0; part < 6; part++) {
      const sRe = ring.shape[at + part]
      const sIm = ring.shape[at + 6 + part]
      product[part] = kRe * sRe - kIm * sIm
      product[6 + part] = kRe * sIm + kIm * sRe
    }
    seenTensor(product, product, 0, turn)
    // Its rate in 1 / M, and the tone now at the camera: A e^{-s t}, s = fade + i pitch
    const fade = ring.fade[term] * mass
    const pitch = ring.pitch[term] * mass
    const u = reached / mass
    const decay = Math.exp(-fade * u)
    const c = decay * Math.cos(pitch * u)
    const s = -decay * Math.sin(pitch * u)
    const v = 4 * 4 * term
    out[v] = fade
    out[v + 1] = pitch
    for (let part = 0; part < 6; part++) {
      const re = turned[part] * c - turned[6 + part] * s
      const im = turned[part] * s + turned[6 + part] * c
      out[v + 4 + part] = re
      out[v + 10 + part] = im
      // J = Re (A - Z) / s, the time integral of I from the strike
      const dRe = turned[part] - re
      const dIm = turned[6 + part] - im
      const size = fade * fade + pitch * pitch
      total[part] += size > 0 ? (dRe * fade + dIm * pitch) / size : 0
    }
  }
  const j = 16 * RING_TONES
  for (let part = 0; part < 6; part++) out[j + part] = total[part]
  out[j + 6] = distance
  out[j + 7] = 1
  return true
}

// The camera's wave as GLSL: the uniform's array and cameraWaveSeen, the direction the camera would see with no
// ring for the one it sees. The TypeScript twin is cameraWaveSeen below; the mirror row cameraWave holds them
export const CAMERA_WAVE_GLSL = `  uniform vec4 u_cameraWave[${CAMERA_WAVE_VECTORS}];

  // A symmetric tensor of six (xx, xy, xz, yy, yz, zz) on a vector
  vec3 waveOn (float t[6], vec3 v) {
    return vec3(t[0] * v.x + t[1] * v.y + t[2] * v.z, t[1] * v.x + t[3] * v.y + t[4] * v.z, t[2] * v.x + t[4] * v.y + t[5] * v.z);
  }

  // The direction n seen by a camera standing in a ringing hole's field, ahead the hole's direction from it
  // (camera_wave.ts): the direction that camera would see the same light at with no ring
  vec3 cameraWaveSeen (vec3 n, vec3 ahead) {
    float D = u_cameraWave[${4 * RING_TONES + 1}].z;
    vec3 k = -n;
    vec3 p = -ahead;
    float mu = dot(k, p);
    vec3 q = p - mu * k;
    // Inside the shadow the turn is its edge's
    float least = ${(2 * SHADOW_RADII).toFixed(6)} / D;
    float qq = dot(q, q);
    if (qq < least * least) {
      q *= least / sqrt(max(qq, 1e-12));
      qq = least * least;
      mu = sqrt(1.0 - qq);
    }
    float tau = D * qq / (1.0 + mu);
    float i0[6]; float i1[6]; float i2[6]; float ip[6]; float jj[6];
    for (int m = 0; m < 6; m++) { i0[m] = 0.0; i1[m] = 0.0; i2[m] = 0.0; ip[m] = 0.0; }
    for (int tone = 0; tone < ${RING_TONES}; tone++) {
      vec4 rate = u_cameraWave[4 * tone];
      float re[6]; float im[6];
      vec4 a = u_cameraWave[4 * tone + 1];
      vec4 b = u_cameraWave[4 * tone + 2];
      vec4 c = u_cameraWave[4 * tone + 3];
      re[0] = a.x; re[1] = a.y; re[2] = a.z; re[3] = a.w; re[4] = b.x; re[5] = b.y;
      im[0] = b.z; im[1] = b.w; im[2] = c.x; im[3] = c.y; im[4] = c.z; im[5] = c.w;
      // -s and s^2, s = fade + i pitch, and e^{-s tau}
      vec2 s1 = vec2(-rate.x, -rate.y);
      vec2 s2 = vec2(rate.x * rate.x - rate.y * rate.y, 2.0 * rate.x * rate.y);
      float decay = exp(-rate.x * tau);
      vec2 later = decay * vec2(cos(rate.y * tau), -sin(rate.y * tau));
      for (int m = 0; m < 6; m++) {
        i0[m] += re[m];
        i1[m] += s1.x * re[m] - s1.y * im[m];
        i2[m] += s2.x * re[m] - s2.y * im[m];
        ip[m] += later.x * re[m] - later.y * im[m];
      }
    }
    vec4 ja = u_cameraWave[${4 * RING_TONES}];
    vec4 jb = u_cameraWave[${4 * RING_TONES + 1}];
    jj[0] = ja.x; jj[1] = ja.y; jj[2] = ja.z; jj[3] = ja.w; jj[4] = jb.x; jj[5] = jb.y;
    // G', G'' and G''' of the light's integral at the camera's end, each a tensor of I, I' and I''
    float t2 = tau * tau;
    float t3 = t2 * tau;
    float g1[6]; float g2[6]; float g3[6]; float jh[6];
    for (int m = 0; m < 6; m++) {
      g1[m] = -i0[m] / tau;
      g2[m] = i1[m] / tau + i0[m] / t2;
      g3[m] = -i2[m] / tau - 2.0 * i1[m] / t2 - 2.0 * i0[m] / t3;
      jh[m] = i1[m] / (D * D) + i0[m] / (D * D * D);
    }
    vec3 g1q = waveOn(g1, q); vec3 g2q = waveOn(g2, q); vec3 g3q = waveOn(g3, q);
    vec3 g1k = waveOn(g1, k); vec3 g2k = waveOn(g2, k);
    float D2 = D * D;
    // The light's turn: across the ray, the third derivative of G(tau_c)
    vec3 light = q * dot(q, g3q)
      + 2.0 * (g2q - q * dot(q, g2q) - k * dot(k, g2q)) / D + (-dot(k, g2k) - dot(q, g2q)) * q / D
      + (3.0 * q * dot(q, g1q) + q * dot(k, g1k) - 2.0 * (g1q - k * dot(k, g1q))) / D2;
    // ... and the ends of the parts along it at the camera
    vec3 i2k = waveOn(i2, k); vec3 jhk = waveOn(jh, k);
    float i1kk = dot(k, waveOn(i1, k));
    float i0kk = dot(k, waveOn(i0, k));
    light += 2.0 * (q * dot(i2k, q) / D + 3.0 * q * dot(jhk, q) - (jhk - k * dot(k, jhk)));
    light += q * ((mu - 1.0) * dot(k, i2k) / D + (3.0 * mu - 1.0) * i1kk / D2 + 3.0 * mu * i0kk / (D2 * D));
    // The camera's frame: its drift's speed, the field's stretch and the gyroscopes' turn
    vec3 i2p = waveOn(i2, p); vec3 i1p = waveOn(i1, p); vec3 i0p = waveOn(i0, p); vec3 jp = waveOn(jj, p);
    float i2pp = dot(p, i2p); float i1pp = dot(p, i1p); float i0pp = dot(p, i0p); float jpp = dot(p, jp);
    vec3 pull = -i2pp * p / D + (2.0 * i1p - 3.0 * i1pp * p) / D2
      + 3.0 * (-i1pp * p / D2 + (2.0 * i0p - 4.0 * i0pp * p) / (D2 * D))
      + 3.0 * (-i0pp * p / (D2 * D) + (2.0 * jp - 5.0 * jpp * p) / (D2 * D2));
    vec3 spin = i2p / D + 3.0 * waveOn(jh, p);
    vec3 frame = -0.5 * pull - i2k / D - dot(spin, k) * p + mu * spin;
    vec3 whole = light + frame;
    whole -= k * dot(k, whole);
    // F9's far law at the time the ray passes the hole, which the lens draws
    float b = D * sqrt(qq);
    vec3 nb = q / sqrt(qq);
    vec3 ipn = waveOn(ip, nb);
    float ipkk = dot(k, waveOn(ip, k));
    vec3 far = (-4.0 * ipkk * nb - 16.0 * dot(nb, ipn) * nb + 8.0 * (ipn - k * dot(k, ipn))) / (b * b * b);
    // The light travels along k + whole; seen from -(k + whole); with no ring the same light comes along k + far
    return normalize(n + whole - far);
  }`

/** The TypeScript twin of cameraWaveSeen: `data` the uniform's floats, n and ahead unit vectors; into out. */
export function cameraWaveSeen (data: ArrayLike<number>, n: readonly number[], ahead: readonly number[], out: number[]) {
  const D = data[16 * RING_TONES + 6]
  const dot = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const on = (t: ArrayLike<number>, v: readonly number[]) => [
    t[0] * v[0] + t[1] * v[1] + t[2] * v[2], t[1] * v[0] + t[3] * v[1] + t[4] * v[2], t[2] * v[0] + t[4] * v[1] + t[5] * v[2]]
  const add = (...vs: number[][]) => [0, 1, 2].map(i => vs.reduce((s, v) => s + v[i], 0))
  const times = (v: readonly number[], s: number) => [v[0] * s, v[1] * s, v[2] * s]
  const k = times(n, -1)
  const p = times(ahead, -1)
  let mu = dot(k, p)
  let q = add(p, times(k, -mu))
  const least = 2 * SHADOW_RADII / D
  let qq = dot(q, q)
  if (qq < least * least) {
    q = times(q, least / Math.sqrt(Math.max(qq, 1e-12)))
    qq = least * least
    mu = Math.sqrt(1 - qq)
  }
  const tau = D * qq / (1 + mu)
  const i0 = new Array(6).fill(0)
  const i1 = new Array(6).fill(0)
  const i2 = new Array(6).fill(0)
  const ip = new Array(6).fill(0)
  for (let tone = 0; tone < RING_TONES; tone++) {
    const v = 16 * tone
    const fade = data[v]
    const pitch = data[v + 1]
    const s1 = [-fade, -pitch]
    const s2 = [fade * fade - pitch * pitch, 2 * fade * pitch]
    const decay = Math.exp(-fade * tau)
    const later = [decay * Math.cos(pitch * tau), -decay * Math.sin(pitch * tau)]
    for (let m = 0; m < 6; m++) {
      const re = data[v + 4 + m]
      const im = data[v + 10 + m]
      i0[m] += re
      i1[m] += s1[0] * re - s1[1] * im
      i2[m] += s2[0] * re - s2[1] * im
      ip[m] += later[0] * re - later[1] * im
    }
  }
  const jj = Array.from({ length: 6 }, (_, m) => data[16 * RING_TONES + m])
  const t2 = tau * tau
  const t3 = t2 * tau
  const g1 = i0.map(x => -x / tau)
  const g2 = i0.map((x, m) => i1[m] / tau + x / t2)
  const g3 = i0.map((x, m) => -i2[m] / tau - 2 * i1[m] / t2 - 2 * x / t3)
  const jh = i0.map((x, m) => i1[m] / (D * D) + x / (D * D * D))
  const g1q = on(g1, q)
  const g2q = on(g2, q)
  const g3q = on(g3, q)
  const g1k = on(g1, k)
  const g2k = on(g2, k)
  const D2 = D * D
  let light = add(
    times(q, dot(q, g3q)),
    times(add(g2q, times(q, -dot(q, g2q)), times(k, -dot(k, g2q))), 2 / D),
    times(q, (-dot(k, g2k) - dot(q, g2q)) / D),
    times(add(times(q, 3 * dot(q, g1q)), times(q, dot(k, g1k)), times(add(g1q, times(k, -dot(k, g1q))), -2)), 1 / D2))
  const i2k = on(i2, k)
  const jhk = on(jh, k)
  const i1kk = dot(k, on(i1, k))
  const i0kk = dot(k, on(i0, k))
  light = add(light, times(add(times(q, dot(i2k, q) / D), times(q, 3 * dot(jhk, q)), times(add(jhk, times(k, -dot(k, jhk))), -1)), 2))
  light = add(light, times(q, (mu - 1) * dot(k, i2k) / D + (3 * mu - 1) * i1kk / D2 + 3 * mu * i0kk / (D2 * D)))
  const i2p = on(i2, p)
  const i1p = on(i1, p)
  const i0p = on(i0, p)
  const jp = on(jj, p)
  const i2pp = dot(p, i2p)
  const i1pp = dot(p, i1p)
  const i0pp = dot(p, i0p)
  const jpp = dot(p, jp)
  const pull = add(
    times(p, -i2pp / D), times(add(times(i1p, 2), times(p, -3 * i1pp)), 1 / D2),
    times(add(times(p, -i1pp / D2), times(add(times(i0p, 2), times(p, -4 * i0pp)), 1 / (D2 * D))), 3),
    times(add(times(p, -i0pp / (D2 * D)), times(add(times(jp, 2), times(p, -5 * jpp)), 1 / (D2 * D2))), 3))
  const spin = add(times(i2p, 1 / D), times(on(jh, p), 3))
  const frame = add(times(pull, -0.5), times(i2k, -1 / D), times(p, -dot(spin, k)), times(spin, mu))
  let whole = add(light, frame)
  whole = add(whole, times(k, -dot(k, whole)))
  const b = D * Math.sqrt(qq)
  const nb = times(q, 1 / Math.sqrt(qq))
  const ipn = on(ip, nb)
  const ipkk = dot(k, on(ip, k))
  const far = times(add(times(nb, -4 * ipkk - 16 * dot(nb, ipn)), times(add(ipn, times(k, -dot(k, ipn))), 8)), 1 / (b * b * b))
  const seen = add(n as number[], whole, times(far, -1))
  const len = Math.hypot(seen[0], seen[1], seen[2])
  out[0] = seen[0] / len
  out[1] = seen[1] / len
  out[2] = seen[2] / len
  return out
}

/**
 * Lays the camera's place in the struck hole's own field once its wave gets there into `out`, nought while it
 * does not: `oval` whether the horizon rings on the picture, `since` seconds since the strike, `shadowRadius`
 * CSS pixels, `lensCamera` the camera's distance in the shadow's radii, `light` the world's speed of light,
 * `wobble` Wobble Size, `turn` the camera's right, down and ahead in the scene.
 */
export function layCameraWave (
  ring: Ring, oval: boolean, since: number, shadowRadius: number, lensCamera: number, light: number, wobble: number,
  turn: ArrayLike<number>, out: Float32Array
) {
  // The camera stands in the struck hole's own field once its wave gets there (camera_wave.ts): M in seconds of
  // the world's light, as the tones are, and the camera's distance in M, where the lens sees the hole from
  const massTime = Math.max(shadowRadius, 4) / (2 * SHADOW_RADII * light)
  if (!(oval && ring.rings && since > 0 && lensCamera > 0 && light > 0 &&
    cameraWave(ring, since, massTime, 2 * lensCamera, wobble, turn, out))) {
    out.fill(0)
  }
}
