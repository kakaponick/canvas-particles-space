// The finished picture put on the screen when it is smoothed or drawn finer than the screen (screen_pass.ts):
//
// - A picture drawn finer (Render Scale) is averaged over each pixel of the screen, its light and not its numbers: half
//   white and half black is half the light. A texel two pixels share counts in each by the part that lies there.
// - Antialiasing is SMAA 1x (Jimenez, Echevarria, Sousa and Gutierrez, "SMAA: Enhanced Subpixel Morphological
//   Antialiasing", Computer Graphics Forum 31, 2012), at its authors' Ultra preset: where the picture steps from one
//   brightness to another (smaaEdges), how long each step of the staircase is and how it ends, which tells the line it
//   was cut from, so how much of each pixel lies past that line (smaaWeights), and each pixel mixed with the one
//   beside it by that share (smoothAt), in light. Its two tables come from smaa_table.ts.
//
// GLSL ES 3.00, each texture an array of one layer (ARRAY_UNITS). A place is a texel's, the first row the picture's
// lowest: SMAA names its first row the top, and reads a picture upside down alike.
//
// The text of the three passes is a port of the authors' SMAA.hlsl, under its licence:
//
// Copyright (C) 2013 Jorge Jimenez (jorge@iryoku.com)
// Copyright (C) 2013 Jose I. Echevarria (joseignacioechevarria@gmail.com)
// Copyright (C) 2013 Belen Masia (bmasia@unizar.es)
// Copyright (C) 2013 Fernando Navarro (fernandn@microsoft.com)
// Copyright (C) 2013 Diego Gutierrez (diegog@unizar.es)
//
// Permission is hereby granted, free of charge, to any person obtaining a copy this software and associated
// documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
// rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit
// persons to whom the Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or substantial portions of the
// Software. As clarification, there is no requirement that the copyright notice and permission be included in binary
// distributions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
// WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
// COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
// OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
import { LUMA } from './black_body'
import { SCREEN_GAMMA } from './shift_light'

/** The size of SMAA's table of areas as it is kept: the part for one sample a pixel, a fourteenth of the whole */
export const AREA_WIDTH = 160
export const AREA_HEIGHT = 80
/** The size of its table of the last step's lengths */
export const SEARCH_WIDTH = 64
export const SEARCH_HEIGHT = 16

// SMAA's Ultra preset: the least step of brightness that is an edge, in the screen's numbers, the most steps of two
// texels along a line and of one along a diagonal, and how far a corner is rounded, a share
const EDGE_LEAST = 0.05
const LINE_STEPS = 32
const DIAGONAL_STEPS = 16
const CORNER_ROUNDING = 0.25

const HEAD = `#version 300 es
  precision highp float;
  precision highp sampler2DArray;
`

export const screenVertexShaderSource = `#version 300 es
  in vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

export const smaaEdgesFragmentShaderSource = `${HEAD}
  uniform sampler2DArray u_shown;
  out vec4 edges;

  float lumaAt (ivec2 at) {
    ivec2 last = textureSize(u_shown, 0).xy - 1;
    return dot(texelFetch(u_shown, ivec3(clamp(at, ivec2(0), last), 0), 0).rgb, vec3(${LUMA.join(', ')}));
  }

  // 1 where the texel's brightness steps from the one before it across (r) and down (g)
  void main () {
    ivec2 at = ivec2(gl_FragCoord.xy);
    float here = lumaAt(at);
    float left = lumaAt(at + ivec2(-1, 0));
    float top = lumaAt(at + ivec2(0, -1));
    vec2 step1 = abs(here - vec2(left, top));
    vec2 found = step(${EDGE_LEAST}, step1);
    edges = vec4(0.0);
    if (found.x + found.y == 0.0) return;
    // A step beside another twice as high is the eye's to miss
    vec2 past = abs(here - vec2(lumaAt(at + ivec2(1, 0)), lumaAt(at + ivec2(0, 1))));
    vec2 before = abs(vec2(left, top) - vec2(lumaAt(at + ivec2(-2, 0)), lumaAt(at + ivec2(0, -2))));
    vec2 most = max(max(step1, past), before);
    edges.rg = found * step(max(most.x, most.y), 2.0 * step1);
  }
`

export const smaaWeightsFragmentShaderSource = `${HEAD}
  uniform sampler2DArray u_edges;
  uniform sampler2DArray u_area;    // the areas past a line, by its two lengths and its ends; the diagonals' in its right half
  uniform sampler2DArray u_search;  // how much of the last step along a line is the line's
  out vec4 weights;

  // One texel of the picture, in its coordinates
  vec2 texel;

  const float AREA_MOST = 16.0;
  const float AREA_MOST_DIAGONAL = 20.0;
  const vec2 AREA_TEXEL = 1.0 / vec2(${AREA_WIDTH}.0, ${AREA_HEIGHT}.0);

  // The edges at a place between texels, two or four told apart by where it lies between them
  vec2 edgesAt (vec2 at) {
    return textureLod(u_edges, vec3(at, 0.0), 0.0).rg;
  }

  // Two edges read at once a quarter of a texel off: 0.25 or 1 is one of them, 0.75 or 1 the other
  vec2 toldApart (vec2 e) {
    e.r = e.r * abs(5.0 * e.r - 3.75);
    return round(e);
  }

  // Along a diagonal: the steps gone and, above 0.9, that it goes on
  vec2 alongDiagonal (vec2 at, vec2 way, out vec2 e) {
    float gone = -1.0;
    float goesOn = 1.0;
    e = vec2(0.0);
    while (gone < ${(DIAGONAL_STEPS - 1).toFixed(1)} && goesOn > 0.9) {
      at += texel * way;
      gone += 1.0;
      e = edgesAt(at);
      goesOn = dot(e, vec2(0.5));
    }
    return vec2(gone, goesOn);
  }
  vec2 alongOtherDiagonal (vec2 at, vec2 way, out vec2 e) {
    float gone = -1.0;
    float goesOn = 1.0;
    e = vec2(0.0);
    at.x += 0.25 * texel.x;
    while (gone < ${(DIAGONAL_STEPS - 1).toFixed(1)} && goesOn > 0.9) {
      at += texel * way;
      gone += 1.0;
      e = toldApart(edgesAt(at));
      goesOn = dot(e, vec2(0.5));
    }
    return vec2(gone, goesOn);
  }

  vec2 diagonalArea (vec2 lengths, vec2 ends) {
    vec2 at = AREA_TEXEL * (AREA_MOST_DIAGONAL * ends + lengths + 0.5);
    return textureLod(u_area, vec3(at.x + 0.5, at.y, 0.0), 0.0).rg;
  }

  // The shares of a pixel on a diagonal, the two there can be
  vec2 diagonalWeights (vec2 at, vec2 e) {
    vec2 found = vec2(0.0);
    vec2 end;
    vec2 first = vec2(0.0);
    if (e.r > 0.0) {
      first = alongDiagonal(at, vec2(-1.0, 1.0), end);
      first.x += float(end.y > 0.9);
    }
    vec2 second = alongDiagonal(at, vec2(1.0, -1.0), end);
    if (first.x + second.x > 2.0) {
      vec2 one = toldApart(edgesAt(at + texel * vec2(-first.x + 0.25 - 1.0, first.x)));
      vec2 other = toldApart(edgesAt(at + texel * vec2(second.x + 1.0, -second.x - 0.25)).rg);
      // Where the search ended before the line did, its end is not known
      vec2 ends = vec2(2.0 * one.g + one.r, 2.0 * other.g + other.r) * (1.0 - step(0.9, vec2(first.y, second.y)));
      found += diagonalArea(vec2(first.x, second.x), ends);
    }
    first = alongOtherDiagonal(at, vec2(-1.0, -1.0), end);
    second = vec2(0.0);
    if (edgesAt(at + vec2(texel.x, 0.0)).r > 0.0) {
      second = alongOtherDiagonal(at, vec2(1.0, 1.0), end);
      second.x += float(end.y > 0.9);
    }
    if (first.x + second.x > 2.0) {
      float one = edgesAt(at + texel * vec2(-first.x - 1.0, -first.x)).g;
      float two = edgesAt(at + texel * vec2(-first.x, -first.x - 1.0)).r;
      vec2 other = edgesAt(at + texel * vec2(second.x + 1.0, second.x)).gr;
      vec2 ends = vec2(2.0 * one + two, 2.0 * other.x + other.y) * (1.0 - step(0.9, vec2(first.y, second.y)));
      found += diagonalArea(vec2(first.x, second.x), ends).gr;
    }
    return found;
  }

  // How much of the last step along a line, two texels, is the line's: 0 to 2, by the edges read there
  float lastStep (vec2 e, float side) {
    vec2 at = vec2(32.0, -32.0) * e + vec2(66.0 * side + 0.5, 32.5);
    return 255.0 / 127.0 * textureLod(u_search, vec3(at / vec2(${SEARCH_WIDTH}.0, ${SEARCH_HEIGHT}.0), 0.0), 0.0).r;
  }

  // To the end of a line of edges, two texels a step, both edges of a step read at once; "way" -1 or 1
  float alongX (vec2 at, float end, float way) {
    vec2 e = vec2(0.0, 1.0);
    while ((end - at.x) * way > 0.0 && e.g > 0.8281 && e.r == 0.0) {
      e = edgesAt(at);
      at.x += 2.0 * way * texel.x;
    }
    return at.x - way * texel.x * (3.25 - lastStep(e, way < 0.0 ? 0.0 : 0.5));
  }
  float alongY (vec2 at, float end, float way) {
    vec2 e = vec2(1.0, 0.0);
    while ((end - at.y) * way > 0.0 && e.r > 0.8281 && e.g == 0.0) {
      e = edgesAt(at);
      at.y += 2.0 * way * texel.y;
    }
    return at.y - way * texel.y * (3.25 - lastStep(e.gr, way < 0.0 ? 0.0 : 0.5));
  }

  vec2 lineArea (vec2 lengths, float end1, float end2) {
    vec2 at = AREA_TEXEL * (AREA_MOST * round(4.0 * vec2(end1, end2)) + sqrt(lengths) + 0.5);
    return textureLod(u_area, vec3(at, 0.0), 0.0).rg;
  }

  // The part of a corner's rounding each end takes, the nearer alone
  vec2 cornerParts (vec2 lengths) {
    vec2 nearer = step(lengths.xy, lengths.yx);
    return ${(1 - CORNER_ROUNDING).toFixed(2)} * nearer / (nearer.x + nearer.y);
  }

  void main () {
    texel = 1.0 / vec2(textureSize(u_edges, 0).xy);
    vec2 at = gl_FragCoord.xy * texel;
    weights = vec4(0.0);
    vec2 e = texelFetch(u_edges, ivec3(gl_FragCoord.xy, 0), 0).rg;
    float reach = 2.0 * ${LINE_STEPS.toFixed(1)};
    if (e.g > 0.0) {
      weights.rg = diagonalWeights(at, e);
      if (weights.r + weights.g == 0.0) {
        float y = at.y - 0.25 * texel.y;
        vec2 left = at + texel * vec2(-0.25, -0.125);
        vec2 right = at + texel * vec2(1.25, -0.125);
        vec2 ends = vec2(alongX(left, left.x - reach * texel.x, -1.0), alongX(right, right.x + reach * texel.x, 1.0));
        vec2 lengths = abs(round(ends / texel.x - gl_FragCoord.x));
        weights.rg = lineArea(lengths, edgesAt(vec2(ends.x, y)).r, edgesAt(vec2(ends.y + texel.x, y)).r);
        vec2 round1 = cornerParts(lengths);
        vec2 kept = vec2(1.0);
        kept.x -= round1.x * edgesAt(vec2(ends.x, at.y + texel.y)).r + round1.y * edgesAt(vec2(ends.y + texel.x, at.y + texel.y)).r;
        kept.y -= round1.x * edgesAt(vec2(ends.x, at.y - 2.0 * texel.y)).r + round1.y * edgesAt(vec2(ends.y + texel.x, at.y - 2.0 * texel.y)).r;
        weights.rg *= clamp(kept, 0.0, 1.0);
      } else {
        e.r = 0.0;
      }
    }
    if (e.r > 0.0) {
      float x = at.x - 0.25 * texel.x;
      vec2 up = at + texel * vec2(-0.125, -0.25);
      vec2 down = at + texel * vec2(-0.125, 1.25);
      vec2 ends = vec2(alongY(up, up.y - reach * texel.y, -1.0), alongY(down, down.y + reach * texel.y, 1.0));
      vec2 lengths = abs(round(ends / texel.y - gl_FragCoord.y));
      weights.ba = lineArea(lengths, edgesAt(vec2(x, ends.x)).g, edgesAt(vec2(x, ends.y + texel.y)).g);
      vec2 round1 = cornerParts(lengths);
      vec2 kept = vec2(1.0);
      kept.x -= round1.x * edgesAt(vec2(at.x + texel.x, ends.x)).g + round1.y * edgesAt(vec2(at.x + texel.x, ends.y + texel.y)).g;
      kept.y -= round1.x * edgesAt(vec2(at.x - 2.0 * texel.x, ends.x)).g + round1.y * edgesAt(vec2(at.x - 2.0 * texel.x, ends.y + texel.y)).g;
      weights.ba *= clamp(kept, 0.0, 1.0);
    }
  }
`

// The most texels a pixel of the screen lies over each way: two whole and the parts of two more, at Render Scale's top
const TEXELS_OVER = 4

export const screenFragmentShaderSource = `${HEAD}
  uniform sampler2DArray u_shown;
#ifdef SMOOTH
  uniform sampler2DArray u_weights;
#endif
  uniform vec2 u_finer;  // texels of the picture across a pixel of the screen, and down
  out vec4 color;

  vec3 lightAt (ivec2 at) {
    ivec2 last = textureSize(u_shown, 0).xy - 1;
    return pow(texelFetch(u_shown, ivec3(clamp(at, ivec2(0), last), 0), 0).rgb, vec3(${SCREEN_GAMMA.toFixed(1)}));
  }

#ifdef SMOOTH
  vec4 weightsAt (ivec2 at) {
    return at.x < textureSize(u_weights, 0).x && at.y < textureSize(u_weights, 0).y ? texelFetch(u_weights, ivec3(at, 0), 0) : vec4(0.0);
  }

  // A texel mixed with those beside it by the shares of it past the lines the picture's edges were cut from
  vec3 smoothAt (ivec2 at) {
    vec4 own = weightsAt(at);
    // To the right, below, to the left and above
    vec4 share = vec4(weightsAt(at + ivec2(1, 0)).a, weightsAt(at + ivec2(0, 1)).g, own.b, own.r);
    vec3 here = lightAt(at);
    if (share.x + share.y + share.z + share.w < 0.00001) return here;
    bool across = max(share.x, share.z) > max(share.y, share.w);
    vec2 by = across ? share.xz : share.yw;
    ivec2 way = across ? ivec2(1, 0) : ivec2(0, 1);
    return (by.x * mix(here, lightAt(at + way), by.x) + by.y * mix(here, lightAt(at - way), by.y)) / (by.x + by.y);
  }
#else
#define smoothAt lightAt
#endif

  void main () {
    vec2 from = floor(gl_FragCoord.xy) * u_finer;
    vec2 to = from + u_finer;
    ivec2 first = ivec2(floor(from + 0.001));
    vec3 light = vec3(0.0);
    float over = 0.0;
    for (int y = 0; y < ${TEXELS_OVER}; y++) {
      for (int x = 0; x < ${TEXELS_OVER}; x++) {
        ivec2 at = first + ivec2(x, y);
        vec2 part = min(to, vec2(at) + 1.0) - max(from, vec2(at));
        if (part.x < 0.001 || part.y < 0.001) continue;
        light += part.x * part.y * smoothAt(at);
        over += part.x * part.y;
      }
    }
    color = vec4(pow(light / over, vec3(1.0 / ${SCREEN_GAMMA.toFixed(1)})), 1.0);
  }
`
export const screenSmoothFragmentShaderSource = screenFragmentShaderSource.replace(HEAD, HEAD + '#define SMOOTH\n')
