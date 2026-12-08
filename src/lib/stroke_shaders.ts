// The strokes: the programs that fade the trails and stamp a particle's stroke, and what every stroke
// program shares (the quad, its reach, the fragment shader that writes a stroke into its two layers). The
// line programs (line_shaders.ts), the sheet's (grid_shaders.ts), the photons' and Sheet Marks' draw their
// strokes by the same quad and the same fragment shader

import { declareRows, type UniformRows } from './uniform_rows'

// The fade's packed uniform (uniform_rows.ts): the share of the light a fade step takes, and the 8-bit step it
// takes besides
export const FADE_ROWS = {
  fade: ['share', 'step']
} as const satisfies UniformRows

// The stamp's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const PARTICLE_ROWS = {
  // Where the field's far end lies for the camera (the scene's +z turned), its focal length in CSS pixels
  flight: ['to.x', 'to.y', 'to.z', 'focal'],
  // How fast it turns from one to the other per half screen diagonal, the most of a colour it replaces
  tint: ['gradient', 'limit'],
  // The camera: the point its zoom leaves in place (device pixels), the zoom
  zoom: ['centre.x', 'centre.y', 'zoom', ''],
  // The camera of the frame before, the same way
  zoomFrom: ['centre.x', 'centre.y', 'zoom', '']
} as const satisfies UniformRows

// The packed uniforms of a stroke drawn on the sheet over the finished frame, which the photons'
// (photon_program.ts) and Sheet Marks' (marks_program.ts) programs read alike (uniform_rows.ts)
export const OVER_FRAME_ROWS = {
  // Drawing buffer size in device pixels, device pixels per CSS pixel
  frame: ['size.x', 'size.y', 'ratio', ''],
  // The scene camera's zoom: the point it leaves in place, in CSS pixels, the zoom
  lens: ['centre.x', 'centre.y', 'zoom', ''],
  // The scene camera's shake, CSS pixels
  jolt: ['shake.x', 'shake.y', '', ''],
  // The stroke's colour at its brightness
  color: ['light.r', 'light.g', 'light.b', ''],
  // Where the composite pass put the main hole, in device pixels from the top left, and the radii inside
  // which a stroke behind it is gone and beyond which it is whole (a radius of 0: nothing hidden)
  shadow: ['centre.x', 'centre.y', 'gone', 'whole']
} as const satisfies UniformRows

// The programs that fade and stamp strokes are GLSL ES 3.00, where a fragment can write two targets at
// once. Their vertex shaders are written as the others are and read as 3.00 through these two words
export const MODERN_VERTEX = '#version 300 es\n#define attribute in\n#define varying out\n'

// A strip of two triangles covering clip space, which the stroke programs reuse as a segment's corners;
// every draw of it is a gl.TRIANGLE_STRIP. A stroke is four vertices, not six: with 200 000 particles the
// stamp's time is its vertices' (143 of its 187 us went on strokes that drew nothing), and nothing shares a
// vertex between two triangles drawn apart
export const QUAD_VERTICES = new Float32Array([
  -1, -1,
  1, -1,
  -1, 1,
  1, 1
])

export const QUAD_VERTEX_COUNT = 4

// How far past its half width a stroke's quad reaches, in device pixels. A stroke's light ends half a pixel
// past it (the coverage of the stroke fragment shaders), and a sixteenth more keeps the pixels on that edge
// inside the quad however a card rounds its corners. A pixel of the quad beyond that is shaded and blended
// for nothing, into two targets in 3D, and at a display's frame rate the stamp's time is its pixels': a
// reach of a whole pixel made a particle's quad twice its light's area
export const STROKE_REACH = '0.5625'

export const fadeVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

export const fadeFragmentShaderSource = `#version 300 es
  precision mediump float;

  // The share of the light a fade step takes, and the 8-bit step it takes besides: the layers hold light
  // above the background (the scene texture) or above black (the layer in front of the black holes, bound
  // beside it), and the renderer blends this as dst * (1 - share) - step, clamped at 0. Without the step,
  // light under half a step divided by the share (16 levels at a Trail Fade of 0.03) rounds back to itself
  // and stays for ever; with it every trail fades all the way
${declareRows(FADE_ROWS)}
  layout(location = 0) out vec4 behind;
  layout(location = 1) out vec4 before;

  void main () {
    behind = vec4(vec3(u_fade_step), u_fade_share);
    before = behind;
  }
`

export const particleVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;  // quad corner: x picks the segment end, y the side
  attribute vec4 a_segment;   // x0, y0, x1, y1 in CSS pixels, top-left origin
  attribute vec4 a_style;     // line width in CSS pixels, opacity, its speed's glow already in it (field_step.ts), below 0 when its start is in front of the holes; the share of the way along it crosses to the other side (0: it does not); its light's shift by its own motion, doublings times Doppler Tint (above 0 bluer)
  attribute vec4 a_color;     // rgb as normalized bytes

  uniform vec2 u_resolution;  // drawing buffer size in device pixels
  uniform float u_pixelRatio;
  uniform vec2 u_center;      // vanishing point in CSS pixels
${declareRows(PARTICLE_ROWS)}
  uniform float u_doppler;    // 0 at rest, 1 near the speed of light
  uniform vec3 u_tintAhead;   // the tint of a fast flight: its colour along the line of flight,
  uniform vec3 u_tintEdge;    // its colour away from it, up to a quarter turn,
  uniform vec3 u_tintBehind;  // its colour straight behind, which the edge colour turns to past a quarter turn,
  uniform vec3 u_shiftToward; // the colour a particle's light turns toward as its own motion brings it nearer,
  uniform vec3 u_shiftAway;   // and as it carries it away (the photon ring's two sides)

  varying vec2 v_ends;        // distance along the segment from its start and from its end
  varying float v_across;     // signed distance from the segment axis
  varying float v_halfWidth;
  varying vec4 v_color;
  varying float v_front;      // the share of a stroke drawn in front of the black holes: a particle's is 0 or 1, at its start
  varying vec2 v_cut;         // how far past the point the stroke crosses to the other side, device pixels along it; 1 while it does

  const float PI = 3.14159265359;

  void main () {
    // A particle that draws nothing this frame has no opacity; one in front of the holes has it below 0
    float opacity = abs(a_style.y);
    v_front = a_style.y < 0.0 ? 1.0 : 0.0;
    v_cut = vec2(0.0);
    if (opacity <= 0.0) {
      v_ends = vec2(0.0);
      v_across = 0.0;
      v_halfWidth = 0.0;
      v_color = vec4(0.0);
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    // The camera's zoom is applied to the segment itself, not to the finished picture, so a magnified
    // particle is drawn anew at its larger size and keeps a sharp edge. The stroke starts where the
    // particle stood in the last frame's picture, through that frame's camera, so its trail stays one
    // unbroken line while the camera zooms or follows the black hole
    vec2 start = u_zoomFrom_centre + (a_segment.xy * u_pixelRatio - u_zoomFrom_centre) * u_zoomFrom_zoom;
    vec2 delta = u_zoom_centre + (a_segment.zw * u_pixelRatio - u_zoom_centre) * u_zoom_zoom - start;
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    // Lines thinner than a pixel are drawn one pixel wide and dimmed by the area they would cover
    float width = a_style.x * u_pixelRatio * u_zoom_zoom;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};

    // The particle is a filled disc; over a frame it sweeps a capsule, a stroke with round caps
    float along = mix(-extent, len + extent, a_position.x * 0.5 + 0.5);
    float across = a_position.y * extent;
    vec2 pixel = start + direction * along + normal * across;

    // Exact area of the requested round-capped line versus the area the anti-aliased capsule covers
    float targetArea = len * width + PI * width * width * 0.25;
    float drawnArea = len * drawWidth + PI * (halfWidth * halfWidth + 1.0 / 12.0);

    // Relativistic aberration, stylised: light ahead shifts blue, light off the line of flight shifts red.
    // Measured by the angle from the line of flight, as the tangent of it in half screen diagonals at the
    // focal length; straight on that is the distance from the vanishing point
    vec3 tinted = a_color.rgb;
    // Its own motion's shift (Particle Doppler), a whole turn of the colour at Doppler Tint doublings
    if (a_style.w != 0.0) tinted = mix(tinted, a_style.w > 0.0 ? u_shiftToward : u_shiftAway, min(abs(a_style.w), 1.0));
    if (u_doppler > 0.0) {
      vec3 toward = vec3((a_segment.zw - u_center) / u_flight_focal, 1.0);
      float ahead = dot(toward, u_flight_to);
      float aside = sqrt(max(dot(toward, toward) - ahead * ahead, 0.0));
      float radial = (ahead > 0.0001 ? aside / ahead : 1000.0) * u_flight_focal * 2.0 * u_pixelRatio / max(length(u_resolution), 1.0);
      float shift = u_doppler * (1.0 - u_tint_gradient * radial);
      // Past a quarter turn off the line of flight (3D, a camera that looks back) the edge colour turns to
      // the colour behind, by the cosine of the angle beyond it
      vec3 edge = ahead < 0.0 ? mix(u_tintEdge, u_tintBehind, min(-ahead * inversesqrt(dot(toward, toward)), 1.0)) : u_tintEdge;
      tinted = mix(tinted, shift > 0.0 ? u_tintAhead : edge, min(abs(shift), u_tint_limit));
    }

    // A stroke that crosses the boundary of the holes passes to the other layer where it does
    if (a_style.z > 0.0) v_cut = vec2(along - a_style.z * len, 1.0);
    v_ends = vec2(along, len - along);
    v_across = across;
    v_halfWidth = halfWidth;
    v_color = vec4(tinted, min(opacity * targetArea / drawnArea, 1.0));

    // Rows stay top-down in the scene texture, which is the layout the composite pass samples
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, 0.0, 1.0);
  }
`

export const particleFragmentShaderSource = `#version 300 es
  precision highp float;

  in vec2 v_ends;
  in float v_across;
  in float v_halfWidth;
  in vec4 v_color;
  in float v_front;
  in vec2 v_cut;
  // The background, which the scene texture holds its light above: the field's strokes into it are the
  // light over it (max(stroke, background + held) is background + max(stroke - background, held)); 0 for
  // the layers of lines, which hold light above black
  uniform vec3 u_floor;
  // What lies behind the black holes, which the lens reads, and what stands in front of them (3D): one
  // draw writes each stroke into the two targets at its shares, a whole stroke into one and nothing into
  // the other, which the brighter-of-two blend leaves as it was
  layout(location = 0) out vec4 behind;
  layout(location = 1) out vec4 before;

  void main () {
    // Distance to the segment: past either end it is measured from the end point, which rounds the cap
    float beyondEnds = max(0.0, -min(v_ends.x, v_ends.y));
    float coverage = clamp(v_halfWidth + 0.5 - length(vec2(beyondEnds, v_across)), 0.0, 1.0);
    // Premultiplied, the form the brighter-of-two blend compares
    float alpha = v_color.a * coverage;
    vec4 light = vec4(v_color.rgb * alpha, alpha);
    // A particle's stroke that crosses the boundary turns to the other side a pixel past the crossing
    float front = v_cut.y > 0.5 ? abs(v_front - clamp(v_cut.x + 0.5, 0.0, 1.0)) : v_front;
    behind = light * (1.0 - front);
    behind.rgb = max(behind.rgb - u_floor, 0.0);
    before = light * front;
  }
`
