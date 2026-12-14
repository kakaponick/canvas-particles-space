// The composite pass's film look: the camera lens's colour fringe, the corners' vignette, the grain, the
// knee that rolls highlights off and the letterbox. composite_shader.ts joins these into the pass's
// fragment shader. The bloom and the grade are passes of their own (finish_shaders.ts), and a frame they
// finish takes its knee and its grain there

import type { UniformRows } from './uniform_rows'

// The film look's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const FILM_ROWS = {
  // Where the corners start to darken and where they are darkest, in half sizes of the frame
  vignetteSpan: ['from', 'to'],
  // Brightness above which highlights roll off, the room above it, how fast they fill it (a rate for exp2); 1
  // while the composite lays Film Grain, 0 on a frame the finish takes, which lays it after the halo (F36)
  knee: ['level', 'room', 'rate', 'grain']
} as const satisfies UniformRows

export const FRINGE_GLSL = `  // How far the camera's lens splits red from blue at a pixel: Lens Fringe at the corners, towards the
  // middle as the distance from it to the power Lens Fringe Ease (1 grows evenly); Lens Fringe is CSS pixels
  vec2 fringeSplit (vec2 screen) {
    vec2 away = (screen - 0.5 * u_resolution) / (0.5 * length(u_resolution));
    return away * pow(max(length(away), 1e-4), max(u_lensFringeEase, 0.01) - 1.0) * u_lensFringe * u_pixelRatio;
  }`

export const KNEE_GLSL = `  // Leaves everything below the knee untouched and rolls highlights off smoothly instead of clipping.
  // The fall-offs whose time or strength is a uniform are written as 2^(x * rate), with the rate worked
  // out by the renderer (expRate): exp(-x / 0.2) with the number written here compiles to that very form,
  // its constant folded in, and only the same form with the same constant draws the same bytes
  vec3 softKnee (vec3 x) {
    vec3 over = max(x - u_knee_level, 0.0);
    return min(x, u_knee_level) + u_knee_room * (1.0 - exp2(over * u_knee_rate));
  }`

// The hash the composite's noise is drawn from, and the film's grain wherever it is laid (finish_shaders.ts)
export const HASH_GLSL = `  // Hash without sine (Dave Hoskins), stable across GPUs
  float hash12 (vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }`

// The film's grain at a pixel, an expression of the screen's numbers: a swing of Film Grain about 0, from the
// hash of the pixel's place on the screen (y down, from the top) and the second. The composite lays it, and
// the finish in its stead after the lens's halo and the grade (F36), the same text at the same pixel and second
export const GRAIN_GLSL = '(hash12(screen + fract(u_time) * vec2(917.0, 613.0)) - 0.5) * u_filmGrain'

// main: the film over the finished light
export const FILM_MAIN = `    // The film: dark corners, grain that changes every frame, and bars at the top and the bottom
    if (u_vignette > 0.0) {
      color *= 1.0 - u_vignette * smoothstep(u_vignetteSpan_from, u_vignetteSpan_to, length(screen / u_resolution * 2.0 - 1.0));
    }
    // None on a frame the finish takes (u_knee_grain 0), whose grain the finish lays after the halo, as a camera's
    // film takes the light its lens has scattered (F36). Laid before the halo, the grain's swing G added
    // 0.11 G^2 / s^2 of itself to the mean light of a screen's number s through it
    if (u_filmGrain > 0.0 && u_knee_grain > 0.0) {
      color = max(color + ${GRAIN_GLSL}, 0.0);
    }
    color = softKnee(color);
    if (u_letterbox > 0.0) {
      color *= smoothstep(u_letterbox - 1.0, u_letterbox + 1.0, min(screen.y, u_resolution.y - screen.y));
    }`
