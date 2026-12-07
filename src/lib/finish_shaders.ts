// The bloom (particle_renderer.ts, bloom): the finished frame, the sheet over it included, is drawn into a
// texture, and the light of it above Bloom Threshold is halved in size again and again, each level blurred
// a little on the way down and on the way back up, and added over the frame. Each level's blur is the dual
// filter's (Bjørge, SIGGRAPH 2015): five taps down, eight up, so a level costs a quarter of the one above
// it. Both passes, and the finish that lays the halo over the frame, draw the full-screen quad with
// compositeVertexShaderSource and place their texel by gl_FragCoord, so a level of any size reads its source
// at the same place on the frame

import { declareRows, type UniformRows } from './uniform_rows'

// The bright pass's packed uniform (uniform_rows.ts)
export const BLOOM_ROWS = {
  // The threshold, the knee, 1 / (4 knee), and 1 for the bright pass (the first level), 0 after it
  bright: ['threshold', 'knee', 'quarter', 'first']
} as const satisfies UniformRows

// The finish's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const FINISH_ROWS = {
  // Bloom times Bloom Color, over the summed weights of the levels; 1 while there is a halo, 0 with none
  tint: ['halo.r', 'halo.g', 'halo.b', 'on'],
  // 1 while the frame is graded (0 = as it is), the contrast, the level it turns about, the saturation
  grade: ['on', 'contrast', 'pivot', 'saturation'],
  // The film's knee as the composite pass has it: the level, the room above it, the rate for exp2
  knee: ['level', 'room', 'rate']
} as const satisfies UniformRows

// Halves a level: the frame into the first level, through the bright pass, then each level into the next.
// The bright pass is the soft knee: light below Threshold - Knee is dropped, light above Threshold + Knee
// kept less the threshold, and a square joins the two, so no edge shows where the glow begins
export const bloomDownFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_source;
  uniform vec2 u_texel;    // one texel of the source, in its coordinates: the taps lie a texel off diagonally, each at the corner of four
  uniform vec2 u_target;   // the size of the level drawn, in its pixels
${declareRows(BLOOM_ROWS)}

  vec3 tap (vec2 at) {
    vec3 color = texture2D(u_source, at).rgb;
    if (u_bright_first > 0.0) {
      float peak = max(color.r, max(color.g, color.b));
      float soft = clamp(peak - u_bright_threshold + u_bright_knee, 0.0, 2.0 * u_bright_knee);
      color *= max(soft * soft * u_bright_quarter, peak - u_bright_threshold) / max(peak, 0.0001);
    }
    return color;
  }

  void main () {
    vec2 at = gl_FragCoord.xy / u_target;
    vec2 cross = vec2(u_texel.x, -u_texel.y);
    vec3 sum = tap(at) * 4.0 + tap(at - u_texel) + tap(at + u_texel) + tap(at + cross) + tap(at - cross);
    gl_FragColor = vec4(sum * 0.125, 1.0);
  }
`

// Doubles a level back: the tent of eight taps round the place, which the renderer adds into the level
// above at u_weight, the share Bloom Tail gives the wider halo
export const bloomUpFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_source;
  uniform vec2 u_texel;    // half a texel of the source, in its coordinates
  uniform vec2 u_target;   // the size of the level drawn into, in its pixels
  uniform float u_weight;

  void main () {
    vec2 at = gl_FragCoord.xy / u_target;
    vec2 h = u_texel;
    vec3 sum = texture2D(u_source, at + vec2(-2.0 * h.x, 0.0)).rgb + texture2D(u_source, at + vec2(2.0 * h.x, 0.0)).rgb
      + texture2D(u_source, at + vec2(0.0, -2.0 * h.y)).rgb + texture2D(u_source, at + vec2(0.0, 2.0 * h.y)).rgb
      + 2.0 * (texture2D(u_source, at + h).rgb + texture2D(u_source, at - h).rgb
      + texture2D(u_source, at + vec2(h.x, -h.y)).rgb + texture2D(u_source, at + vec2(-h.x, h.y)).rgb);
    gl_FragColor = vec4(sum * (u_weight / 12.0), 1.0);
  }
`

// The finish (particle_renderer.ts, finish): the last pass of a frame that blooms or is graded. It reads the
// finished frame, the sheet over it included, from a half-float texture, adds the bloom's halo (the first
// level doubled back by the same tent, times Bloom and Bloom Color over the levels' summed weights), grades
// the sum and writes it to the screen with a dither.
//
// The grade is the colourist's: it works on the light as it stood before the film's knee rolled its
// highlights off (the knee undone, then done again), so a raised exposure or a warm white fills the room
// above the knee as the scene's own light does and never clips. There the light is multiplied by the gain
// (the exposure, the temperature's white and Tint, one colour), bent about the pivot by the contrast (a
// power, so black stays black), and mixed with its own luma by the saturation; after the knee, Shadows lifts
// black toward its colour and leaves white alone. The letterbox's bars stay black through all of it.
//
// The dither is half an 8-bit step of noise fixed to the pixel: the frame comes here in half floats, so this
// is the one place it is cut to 8 bits, and a slow dark gradient (a wide faint halo, a sky the grade lifted)
// is broken into the two levels it lies between instead of bands, drawing the same bytes each time; a pixel
// that stands at a level stays there, so black stays black. It is for the page: a video's encoder smooths it
// away (docs/scene.md, "The finish"), and a film that must not band takes grain
export const finishFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_frame;
  uniform sampler2D u_bloom;
  uniform vec2 u_resolution;  // the frame's size in device pixels
  uniform vec2 u_texel;       // half a texel of the bloom's first level, in its coordinates
${declareRows(FINISH_ROWS)}
  uniform float u_letterbox;  // the bars' height in device pixels, 0 = none
  uniform vec3 u_gain;        // what the light is multiplied by: the exposure, the temperature's white and Tint together
  uniform vec3 u_lift;        // the colour black is lifted to (Shadows)

  void main () {
    vec2 at = gl_FragCoord.xy / u_resolution;
    vec3 color = texture2D(u_frame, at).rgb;
    float clear = 1.0;
    if (u_letterbox > 0.0) {
      clear = smoothstep(u_letterbox - 1.0, u_letterbox + 1.0, min(gl_FragCoord.y, u_resolution.y - gl_FragCoord.y));
    }
    if (u_tint_on > 0.0) {
      vec2 h = u_texel;
      vec3 halo = texture2D(u_bloom, at + vec2(-2.0 * h.x, 0.0)).rgb + texture2D(u_bloom, at + vec2(2.0 * h.x, 0.0)).rgb
        + texture2D(u_bloom, at + vec2(0.0, -2.0 * h.y)).rgb + texture2D(u_bloom, at + vec2(0.0, 2.0 * h.y)).rgb
        + 2.0 * (texture2D(u_bloom, at + h).rgb + texture2D(u_bloom, at - h).rgb
        + texture2D(u_bloom, at + vec2(h.x, -h.y)).rgb + texture2D(u_bloom, at + vec2(-h.x, h.y)).rgb);
      color += halo * u_tint_halo * (clear / 12.0);
    }
    if (u_grade_on > 0.0) {
      // The knee undone: softKnee's own curve read backward. Full white stands for light 5.5 rooms above the
      // knee and no more (0.996 of the room: the last 8-bit step), where the logarithm has no end
      vec3 filled = clamp((color - u_knee_level) / u_knee_room, 0.0, 0.996);
      vec3 light = min(color, u_knee_level) + log2(1.0 - filled) / u_knee_rate;
      light *= u_gain;
      light = u_grade_pivot * pow(max(light, 0.0) / u_grade_pivot, vec3(u_grade_contrast));
      light = max(mix(vec3(dot(light, vec3(0.2126, 0.7152, 0.0722))), light, u_grade_saturation), 0.0);
      vec3 over = max(light - u_knee_level, 0.0);
      color = min(light, u_knee_level) + u_knee_room * (1.0 - exp2(over * u_knee_rate));
      color += u_lift * (1.0 - color);
      color *= clear;
    }
    float dither = (fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0;
    gl_FragColor = vec4(color + dither, 1.0);
  }
`
