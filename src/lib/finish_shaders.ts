// The bloom (particle_renderer.ts, bloom): the finished frame, the sheet over it included, is drawn into a
// texture, and its light above Bloom Threshold is halved in size again and again, each level blurred a little
// on the way down and on the way back up, and added over the frame. Each level's blur is the dual filter's
// (Bjørge, SIGGRAPH 2015): five taps down, eight up, so a level costs a quarter of the one above it. Both
// passes, and the finish that lays the halo over the frame, draw the full-screen quad with
// compositeVertexShaderSource and place their texel by gl_FragCoord, so a level of any size reads its source
// at the same place on the frame.
//
// The levels are the mip levels of one texture on its one unit (G18, particle_renderer.ts, sizeFinish): a pass
// draws into level k and reads k - 1, the texture's base and top level, so no frame binds a texture. A mip level
// is half the one above rounded down and a bloom level half the one above rounded up, so each level lies in the
// lower corner of its mip level, which is as large or larger: a pass reads its source's own share of the mip
// level's texels (u_fill), the place clamped to the middles of the source's edge texels, which reads what
// CLAMP_TO_EDGE reads from a texture of the source's own size (levelAt).
//
// All of it works in light (F35, 12.12.2026): a lens's scatter spreads light, a convolution of it, so the
// halo of two sources over one another is the sum of their halos, and a stop of exposure doubles the light.
// The finished frame holds the composite's screen's numbers with no knee (the renderer leaves the knee to the
// finish while a frame is finished, UNKNEED there): the bright pass makes each of its texels light, the
// levels hold light, and the finish makes the frame light, adds the halo, grades it, and takes the gamma and
// the film's knee once.
//
// The film's grain is laid after the halo (F36, 12.12.2026): a camera's lens scatters the light before its film
// takes it, so the composite lays no grain on a frame the finish takes (u_knee_grain 0, composite_film.ts), and
// the finish lays it on the light the lens and the grade gave, the composite's text at the same pixel and
// second. The halo so spreads none of it, and Grade Exposure leaves it as it is. The grain is a program of its
// own (finishGrainFragmentShaderSource), drawn while Film Grain is above 0: Direct3D flattens a branch this
// small, and the finish with none would work the hash out for every pixel (lab.mjs hlsl: 15 math, a temporary)
//
// What a photograph's detector and filters do to the whole picture, whatever is in it, is a third program
// (finishPhotoFragmentShaderSource), drawn while Detector Noise or Filter Offset is above 0. Red and blue are read a
// little aside, as filters that stand each in its own place lay them, then the halo comes, then the detector counts the
// light: before the grade, so an exposure raised lifts the noise with the light, as it does a photograph's

import { LUMA } from './black_body'
import { GRAIN_GLSL, HASH_GLSL, KNEE_GLSL } from './composite_film'
import { SCREEN_GAMMA } from './shift_light'
import { declareRows, type UniformRows } from './uniform_rows'

// The bright pass's packed uniform (uniform_rows.ts)
export const BLOOM_ROWS = {
  // The threshold and the knee, levels of light, and 1 / (4 knee)
  bright: ['threshold', 'knee', 'quarter']
} as const satisfies UniformRows

// The finish's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const FINISH_ROWS = {
  // Bloom times Bloom Color's light, over the summed weights of the levels; 1 while there is a halo, 0 with none
  tint: ['halo.r', 'halo.g', 'halo.b', 'on'],
  // 1 while the frame is graded (0 = as it is), the contrast, the level of light it turns about, the saturation
  grade: ['on', 'contrast', 'pivot', 'saturation'],
  // The film's knee, Highlight Knee, which the finish takes in the composite's stead: the level, the room
  // above it, the rate for exp2 (softKnee, composite_film.ts)
  knee: ['level', 'room', 'rate']
} as const satisfies UniformRows

// The uniforms of a photograph's detector and filters (uniform_rows.ts), of the finish that lays them alone
export const PHOTO_ROWS = {
  // The electrons a pixel of white light frees in the detector (0: no noise), its amplifier's error in electrons, and the
  // scene's seed's part of the draws, two offsets of the hash's place
  photo: ['full', 'read', 'seed.x', 'seed.y'],
  // How far aside red and blue are read, device pixels
  aside: ['red.x', 'red.y', 'blue.x', 'blue.y']
} as const satisfies UniformRows

const GAMMA_GLSL = `  // The power the screen's numbers are raised to for the light they stand for (shift_light.ts)
  const float SCREEN_GAMMA = ${SCREEN_GAMMA.toFixed(1)};`

// The bright pass: the frame into the first level, its light above the threshold. It reads the four texels
// each pixel of the level lies over, each at its middle, so the light of each is made from its own numbers
// and never from a blend of four of them (a bright pixel beside dark ones, blended first, would give a fifth
// of its light), and each texel is made light once: the dual filter's five taps would read sixteen, each four
// times over, and cost the frame 1.095 of master's at Bloom 3 (1080p, RTX 3070, 12.12.2026). The level's pixels
// so hold a quarter of the light of the frame's pixels they lie over, the light of their area; the blur begins
// at the next level. Each texel's light is taken through the soft knee: light below
// Threshold - Knee is dropped, light above Threshold + Knee kept less the threshold, and a square joins the
// two, so no edge shows where the glow begins. A program of its own, so the levels after it run none of it
export const bloomBrightFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_source;
  uniform vec2 u_texel;    // one texel of the frame, in its coordinates
  uniform vec2 u_target;   // the size of the level drawn, in its pixels
${declareRows(BLOOM_ROWS)}

${GAMMA_GLSL}

  // The light of the frame's texel at \`at\`, its middle, above the threshold
  vec3 brightLight (vec2 at) {
    vec3 light = pow(max(texture2D(u_source, at).rgb, 0.0), vec3(SCREEN_GAMMA));
    float peak = max(light.r, max(light.g, light.b));
    float soft = clamp(peak - u_bright_threshold + u_bright_knee, 0.0, 2.0 * u_bright_knee);
    return light * (max(soft * soft * u_bright_quarter, peak - u_bright_threshold) / max(peak, 0.0001));
  }

  void main () {
    // The corner of the four texels the pixel lies over
    vec2 corner = floor(gl_FragCoord.xy / u_target / u_texel + 0.5) * u_texel;
    vec2 cross = vec2(0.5 * u_texel.x, -0.5 * u_texel.y);
    vec3 sum = brightLight(corner - 0.5 * u_texel) + brightLight(corner + 0.5 * u_texel) + brightLight(corner + cross) + brightLight(corner - cross);
    gl_FragColor = vec4(sum * 0.25, 1.0);
  }
`

// Halves a level into the next: five taps, each at the corner of four texels, the middle weighed four times,
// a light already
export const bloomDownFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_source;
  uniform vec2 u_texel;    // one texel of the source, in its coordinates: the taps lie a texel off diagonally, each at the corner of four
  uniform vec2 u_target;   // the size of the level drawn, in its pixels
  uniform vec2 u_fill;     // the share of its mip level's texels across and down the source's own size takes

  // The source's light at "at", a place on a texture of the source's own size: in its share of its mip level,
  // held to the middles of its edge texels, half a texel of its own size "edge" in from its sides
  vec3 levelAt (vec2 at, vec2 edge) {
    return texture2D(u_source, clamp(at, edge, 1.0 - edge) * u_fill).rgb;
  }

  void main () {
    vec2 at = gl_FragCoord.xy / u_target;
    vec2 cross = vec2(u_texel.x, -u_texel.y);
    vec2 edge = 0.5 * u_texel;
    vec3 sum = levelAt(at, edge) * 4.0 + levelAt(at - u_texel, edge) + levelAt(at + u_texel, edge)
      + levelAt(at + cross, edge) + levelAt(at - cross, edge);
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
  uniform vec2 u_fill;     // the share of its mip level's texels across and down the source's own size takes

  // The source's light at "at", a place on a texture of the source's own size: in its share of its mip level,
  // held to the middles of its edge texels, half a texel of its own size "edge" in from its sides
  vec3 levelAt (vec2 at, vec2 edge) {
    return texture2D(u_source, clamp(at, edge, 1.0 - edge) * u_fill).rgb;
  }

  void main () {
    vec2 at = gl_FragCoord.xy / u_target;
    vec2 h = u_texel;
    vec3 sum = levelAt(at + vec2(-2.0 * h.x, 0.0), h) + levelAt(at + vec2(2.0 * h.x, 0.0), h)
      + levelAt(at + vec2(0.0, -2.0 * h.y), h) + levelAt(at + vec2(0.0, 2.0 * h.y), h)
      + 2.0 * (levelAt(at + h, h) + levelAt(at - h, h)
      + levelAt(at + vec2(h.x, -h.y), h) + levelAt(at + vec2(-h.x, h.y), h));
    gl_FragColor = vec4(sum * (u_weight / 12.0), 1.0);
  }
`

// The finish (particle_renderer.ts, finish): the last pass of a frame that blooms or is graded. It reads the
// finished frame, the sheet over it included, from a half-float texture, makes it light, adds the bloom's halo
// (the first level doubled back by the same tent, times Bloom and Bloom Color's light over the levels' summed
// weights), grades the light, takes the gamma, lays the film's grain, takes the film's knee and writes it to the
// screen with a dither.
//
// The grade is the colourist's, on the light before the film's knee rolls its highlights off, so a raised
// exposure or a warm white fills the room above the knee as the scene's own light does and never clips. There
// the light is multiplied by the gain (the exposure, a doubling a stop, the temperature's white and Tint's
// light, one colour), bent about the pivot by the contrast (a power, so black stays black), and mixed with
// its luminance by the saturation; after the knee, Shadows lifts black toward its colour and leaves white
// alone. The letterbox's bars stay black through all of it.
//
// The dither is half an 8-bit step of noise fixed to the pixel: the frame comes here in half floats, so this
// is the one place it is cut to 8 bits, and a slow dark gradient (a wide faint halo, a sky the grade lifted)
// is broken into the two levels it lies between instead of bands, drawing the same bytes each time; a pixel
// that stands at a level stays there, so black stays black. It is for the page: a video's encoder smooths it
// away (docs/scene/finish.md), and a film that must not band takes grain. Its hash is the grain's, with no sine:
// GLSL leaves the sine of a large number to the card, and Chrome on Vulkan (an RTX 3070) gives none past 65504,
// which left the picture black above the line a sine's hash crosses it on
export const finishFragmentShaderSource = `
  precision highp float;

  uniform sampler2D u_frame;
  uniform sampler2D u_bloom;
  uniform vec2 u_resolution;  // the frame's size in device pixels
  uniform vec2 u_texel;       // half a texel of the bloom's first level, in its coordinates
  uniform vec2 u_fill;        // the share of its mip level's texels across and down the first level's own size takes
${declareRows(FINISH_ROWS)}
  uniform float u_letterbox;  // the bars' height in device pixels, 0 = none
  uniform vec3 u_gain;        // what the light is multiplied by: the exposure, the temperature's white and Tint's light together
  uniform vec3 u_lift;        // the colour black is lifted to (Shadows)
#ifdef FILM_GRAIN
  uniform float u_filmGrain;  // Film Grain, above 0: the grain the composite leaves to the finish
  uniform float u_time;       // the composite's seconds, which the grain changes with
#endif

${GAMMA_GLSL}

${KNEE_GLSL}

${HASH_GLSL}
#ifdef PHOTO
${declareRows(PHOTO_ROWS)}

  // The light of the frame's texel whose middle is "at", device pixels
  vec3 texelLight (vec2 at) {
    return pow(max(texture2D(u_frame, at / u_resolution).rgb, 0.0), vec3(SCREEN_GAMMA));
  }

  // The frame's light "aside" device pixels from this one: of the four texels round the place, each made light at its
  // middle, since a tap between them would blend the screen's numbers
  vec3 lightAside (vec2 aside) {
    vec2 at = gl_FragCoord.xy + aside - 0.5;
    vec2 part = fract(at);
    vec2 corner = at - part + 0.5;
    return mix(mix(texelLight(corner), texelLight(corner + vec2(1.0, 0.0)), part.x),
      mix(texelLight(corner + vec2(0.0, 1.0)), texelLight(corner + 1.0), part.x), part.y);
  }

  // Three draws of a place, even from 0 to 1 (Dave Hoskins' hash without sine, as hash12)
  vec3 hash32 (vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yzz) * p3.zyx);
  }

  // What a detector counts of a light at a place of its draws, each color by itself: so many electrons as the light frees,
  // whose number swings by its root, and the amplifier's error, the same in the dark as in the light. A normal draw taken
  // about the root of the count and squared swings by it, with its mean the light's and its longer side the brighter,
  // as a count's is. A simplification (the operator's standing word, 09.12.2026, taken 26.12.2026): electrons come
  // whole, which this leaves out; it holds from about one electron in
  // the pixel up, a light of Detector Noise squared, and under it the amplifier's error covers the steps. Poisson's own
  // draw takes a loop of some ten steps a color at every dark pixel
  vec3 detected (vec3 light, vec2 at) {
    vec3 far = sqrt(-2.0 * log(1.0 - hash32(at)));
    vec3 round_ = 6.2831853 * hash32(at + vec2(173.1, 59.7));
    vec3 root = sqrt(max(light, 0.0) * u_photo_full) + 0.5 * far * cos(round_);
    return (root * root - 0.25 + u_photo_read * far * sin(round_)) / u_photo_full;
  }
#endif

  // The halo's first level at "at", a place on a texture of its own size, as the bloom's passes read a level
  // (levelAt): in its share of its mip level, held to the middles of its edge texels
  vec3 haloAt (vec2 at) {
    return texture2D(u_bloom, clamp(at, u_texel, 1.0 - u_texel) * u_fill).rgb;
  }

  void main () {
    vec2 at = gl_FragCoord.xy / u_resolution;
    vec3 light = pow(max(texture2D(u_frame, at).rgb, 0.0), vec3(SCREEN_GAMMA));
    float clear = 1.0;
    if (u_letterbox > 0.0) {
      clear = smoothstep(u_letterbox - 1.0, u_letterbox + 1.0, min(gl_FragCoord.y, u_resolution.y - gl_FragCoord.y));
    }
#ifdef PHOTO
    // The bars are no light of the scene's, and take neither the filters nor the noise
    if (u_aside_red != vec2(0.0)) light = mix(light, vec3(lightAside(u_aside_red).r, light.g, lightAside(u_aside_blue).b), clear);
#endif
    if (u_tint_on > 0.0) {
      vec2 h = u_texel;
      vec3 halo = haloAt(at + vec2(-2.0 * h.x, 0.0)) + haloAt(at + vec2(2.0 * h.x, 0.0))
        + haloAt(at + vec2(0.0, -2.0 * h.y)) + haloAt(at + vec2(0.0, 2.0 * h.y))
        + 2.0 * (haloAt(at + h) + haloAt(at - h)
        + haloAt(at + vec2(h.x, -h.y)) + haloAt(at + vec2(-h.x, h.y)));
      light += halo * u_tint_halo * (clear / 12.0);
    }
#ifdef PHOTO
    if (u_photo_full > 0.0) light = mix(light, detected(light, vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y) + fract(u_time) * vec2(917.0, 613.0) + u_photo_seed), clear);
#endif
    if (u_grade_on > 0.0) {
      light *= u_gain;
      light = u_grade_pivot * pow(max(light, 0.0) / u_grade_pivot, vec3(u_grade_contrast));
      light = max(mix(vec3(dot(light, vec3(${LUMA.join(', ')}))), light, u_grade_saturation), 0.0);
    }
    vec3 color = pow(max(light, 0.0), vec3(1.0 / SCREEN_GAMMA));
    // The film's grain on the light the lens and the grade gave, as the composite lays it on its screen's numbers,
    // at the composite's place of the pixel (y down); the bars dim it as they dim the frame
#ifdef FILM_GRAIN
    vec2 screen = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
    color = max(color + ${GRAIN_GLSL} * clear, 0.0);
#endif
    color = softKnee(color);
    if (u_grade_on > 0.0) {
      color += u_lift * (1.0 - color);
      color *= clear;
    }
    float dither = (hash12(floor(gl_FragCoord.xy)) - 0.5) / 255.0;
    gl_FragColor = vec4(color + dither, 1.0);
  }
`

// The finish with the film's grain, drawn while Film Grain is above 0
export const finishGrainFragmentShaderSource = '#define FILM_GRAIN\n' + finishFragmentShaderSource
// The finish of a photograph, its detector's noise and its filters' offset, and the film's grain where there is any
export const finishPhotoFragmentShaderSource = '#define PHOTO\n' + finishGrainFragmentShaderSource
