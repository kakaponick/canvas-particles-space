// The composite pass's film look: the camera lens's colour fringe, the corners' vignette, the grain, the
// knee that rolls highlights off and the letterbox. composite_shader.ts joins these into the pass's
// fragment shader. The bloom and the grade are passes of their own (finish_shaders.ts)

import type { UniformRows } from './uniform_rows'

// The film look's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const FILM_ROWS = {
  // Where the corners start to darken and where they are darkest, in half sizes of the frame
  vignetteSpan: ['from', 'to'],
  // Brightness above which highlights roll off, the room above it, how fast they fill it (a rate for exp2)
  knee: ['level', 'room', 'rate']
} as const satisfies UniformRows

export const FRINGE_GLSL = `  // How far the camera's lens splits red from blue at a pixel: Lens Fringe at the corners, towards the
  // middle as the distance from it to the power u_lensFringeEase (1 grows evenly)
  vec2 fringeSplit (vec2 screen) {
    vec2 away = (screen - 0.5 * u_resolution) / (0.5 * length(u_resolution));
    return away * pow(max(length(away), 1e-4), u_lensFringeEase - 1.0) * u_lensFringe;
  }`

export const KNEE_GLSL = `  // Leaves everything below the knee untouched and rolls highlights off smoothly instead of clipping.
  // The fall-offs whose time or strength is a uniform are written as 2^(x * rate), with the rate worked
  // out by the renderer (expRate): exp(-x / 0.2) with the number written here compiles to that very form,
  // its constant folded in, and only the same form with the same constant draws the same bytes
  vec3 softKnee (vec3 x) {
    vec3 over = max(x - u_knee_level, 0.0);
    return min(x, u_knee_level) + u_knee_room * (1.0 - exp2(over * u_knee_rate));
  }`

// main: the film over the finished light
export const FILM_MAIN = `    // The film: dark corners, grain that changes every frame, and bars at the top and the bottom
    if (u_vignette > 0.0) {
      color *= 1.0 - u_vignette * smoothstep(u_vignetteSpan_from, u_vignetteSpan_to, length(screen / u_resolution * 2.0 - 1.0));
    }
    if (u_filmGrain > 0.0) {
      color = max(color + (hash12(screen + fract(u_time) * vec2(917.0, 613.0)) - 0.5) * u_filmGrain, 0.0);
    }
    color = softKnee(color);
    if (u_letterbox > 0.0) {
      color *= smoothstep(u_letterbox - 1.0, u_letterbox + 1.0, min(screen.y, u_resolution.y - screen.y));
    }`
