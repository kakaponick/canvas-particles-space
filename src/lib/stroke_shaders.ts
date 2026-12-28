// The strokes: the programs that fade the trails and stamp a particle's stroke, and what every stroke
// program shares (the quad, its reach). A particle's stroke lays the light it gave off over the frame, added
// to what the frame's strokes laid before it (particleFragmentShaderSource), and the fade adds the frame's
// light to what the trails hold (fadeFragmentShaderSource), whose brightest a pass finds on demand
// (brightestFragmentShaderSource); the line programs (line_shaders.ts) draw their
// strokes by the same quad into the layers of lines, keeping the brighter of two (lineFragmentShaderSource),
// and the sheet's (grid_shaders.ts), the photons' and Sheet Marks' by the same quad as well

import { MODERN_VERTEX } from './gl_program'
import { declareRows, type UniformRows } from './uniform_rows'
import { SHIFT_GLSL } from './shift_light'
import { MOTION_EYE_ROWS, MOTION_PLACE_GLSL, MOTION_ROWS } from './camera_motion'
import { ORDER_GLSL } from './system_light'
import { SHEET_SHARE } from './step_record'

// The fade's packed uniform (uniform_rows.ts): the share of the light a frame's fade takes, and the light it
// takes besides, both 0 on a frame that takes none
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

// The packed uniforms of the strokes' order under a star system's bodies (particleOrderedVertexShaderSource): the pose that
// sees the scene (cameraPose), row by row
export const ORDER_ROWS = {
  orderRight: ['turn.x', 'turn.y', 'turn.z', 'move'],
  orderDown: ['turn.x', 'turn.y', 'turn.z', 'move'],
  orderAhead: ['turn.x', 'turn.y', 'turn.z', 'move'],
  // The holes in the camera's frame and their Schwarzschild radii (0: none), in the scene's units
  orderHole: ['place.x', 'place.y', 'place.z', 'size'],
  orderSecond: ['place.x', 'place.y', 'place.z', 'size'],
  // The depth of the point the pose turns about; the nearest the camera sees; the flight's speed where matter keeps none of
  // its own (Inertia 0; else 0) and light's, a 60 Hz frame
  orderPivot: ['depth', 'near', 'flight', 'light'],
  // 1 while every stroke is laid in front of the holes, there being none; the pull's strength (Gravity); how fast space
  // grows, shares a 60 Hz frame (Expansion)
  orderSide: ['before', 'pull', 'growth']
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
export { MODERN_VERTEX }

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
// for nothing, into two targets while something can stand before the holes, and at a display's frame rate the stamp's time is its pixels': a
// reach of a whole pixel made a particle's quad twice its light's area
export const STROKE_REACH = '0.5625'

// The most the frame's layers of strokes hold (R11F_G11F_B10F, the blue's ten bits the least of the three): what a
// stroke lays on a pixel, carried as the trails carry it (trailCarried of particle_renderer.ts), is held within it,
// so no stroke writes an infinity there, which no fade takes away. Precision holds this bound, not a law: the
// composite reads the trails no brighter than a half float's most anyway
export const STROKE_MOST = 64512

// What those layers are cleared to in the stead of 0, which the fade takes back off: the least that red, green and blue
// all hold there, so what a stroke lays beside it is rounded as over 0. NVIDIA's driver (595, Vulkan) at times read such a
// layer cleared to 0 by the colour another texture was cleared to: a layer of bodies' (0, 0, 0, 1) in half floats
// (body_layer.ts), read as words of 11, 11 and 10 bits, is blue 0.0059 in every second column, and the empty sky stood in
// stripes, in one run of a film and not in the next. A colour that is not 0 it kept in every run
export const FRESH_EMPTY = 2 ** -19

export const fadeVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

export const fadeFragmentShaderSource = `#version 300 es
  precision highp float;

  // The frame's strokes, laid into layers cleared for the frame (behind the black holes and in front of
  // them), added into the trails with the frame's fade: the trails hold light in half floats, linear light
  // above black (the scene's layer and the layer in front of the holes, bound beside it), and the renderer
  // blends this as src + dst * (1 - share), so a pixel keeps what it held less the share and the step, and
  // gains the frame's light (particle_renderer.ts, FADE_FLOOR). A frame without a fade sends both as 0
  uniform sampler2D u_fresh;
  uniform sampler2D u_freshFront;
  const float FRESH_EMPTY = ${FRESH_EMPTY.toFixed(19)};
${declareRows(FADE_ROWS)}
  layout(location = 0) out vec4 behind;
  layout(location = 1) out vec4 before;

  void main () {
    ivec2 at = ivec2(gl_FragCoord.xy);
    behind = vec4(texelFetch(u_fresh, at, 0).rgb - FRESH_EMPTY - u_fade_step, u_fade_share);
    before = vec4(texelFetch(u_freshFront, at, 0).rgb - FRESH_EMPTY - u_fade_step, u_fade_share);
  }
`

// The brightest light the trails hold, which a paused film's tail is told by (brightest in
// particle_renderer.ts): each pixel of a target BRIGHTEST_BLOCK times smaller each way takes the most of any
// colour over its block of the trails behind the holes and, while they hold light, in front of them. Drawn
// with the fade's vertex shader, over the whole of its target
export const BRIGHTEST_BLOCK = 16

export const brightestFragmentShaderSource = `#version 300 es
  precision highp float;

  uniform sampler2D u_behind;
  uniform sampler2D u_before;
  uniform float u_beforeLit;
  out vec4 most;

  void main () {
    ivec2 size = textureSize(u_behind, 0);
    ivec2 from = ivec2(gl_FragCoord.xy) * ${BRIGHTEST_BLOCK};
    ivec2 to = min(from + ${BRIGHTEST_BLOCK}, size);
    float light = 0.0;
    for (int y = from.y; y < to.y; y++) {
      for (int x = from.x; x < to.x; x++) {
        vec3 held = texelFetch(u_behind, ivec2(x, y), 0).rgb;
        if (u_beforeLit > 0.0) held = max(held, texelFetch(u_before, ivec2(x, y), 0).rgb);
        light = max(light, max(held.r, max(held.g, held.b)));
      }
    }
    most = vec4(light, 0.0, 0.0, 1.0);
  }
`

// Where a particle stood when the light of an image left it, on the circle its hole's pull there turns it on, by the numbers
// of ORDER_ROWS: the strokes' under a star system's bodies, and the trails' drawn anew (steady_shaders.ts)
export const STOOD_GLSL = `  // Where it stood "ago" frames back, "from" a hole of the Schwarzschild radius "size" (0: none) and moving at "speed"
  vec3 stoodAt (vec3 from, vec3 speed, float size, float ago) {
    float away = max(length(from), 0.000001);
    speed *= sqrt(max(1.0 - size / away, 0.02) / (1.0 + dot(speed, speed) / (u_orderPivot_light * u_orderPivot_light)));
    float turn = u_orderPivot_light * sqrt(0.5 * u_orderSide_pull * size / away) / away;
    float swept = turn * ago;
    return from * cos(swept) - speed * (abs(swept) > 0.0001 ? sin(swept) / turn : ago);
  }

  // How many frames ago the light of an image left it, by the record's "left": 0 where none was solved, or while the
  // particle is young and its age stands there (b below 0). With no hole a ray has no b, and its light's time is solved all the same
  float leftAgo (vec2 left) {
    return left.y < 0.0 ? 0.0 : left.x;
  }

  // The speed in the scene of a particle of the record's "place" and "drift", as the step reads it: the speed it keeps,
  // which the flight is in, and at Inertia 0, where the flight's matter keeps none, the flight alone (u_orderPivot_flight, 0 above)
  vec3 recordSpeed (vec4 place, vec3 drift) {
    return u_orderPivot_flight != 0.0 && place.w > 0.0 ? vec3(0.0, 0.0, -u_orderPivot_flight * place.w) : drift;
  }

  // What a growing space carries it by beside that, scene units a 60 Hz frame: none in a hole's static frame, where the
  // record's "alpha" is below 0 (alphaOf in step_expansion.ts)
  vec3 recordCarry (vec4 place, float alpha) {
    return alpha < 0.0 ? vec3(0.0) : u_orderSide_growth * vec3(place.xy, place.z - u_orderPivot_depth);
  }
`

// What the camera's own motion makes of the colour of a stroke that ends at `at` on the picture, CSS pixels: the heat it is
// seen at, "kelvin", and its turn by the shift, `turns`; its light is the composite's (camera_motion.ts)
export const motionTint = (at: string, turns: string) => `    if (u_cameraMotion_rest > 0.0) {
      float bluer = motionTone(${at});
      kelvin *= exp2(bluer);
      ${turns} += bluer * u_motionEye_tint;
    }`

// The tint a fast flight gives a stroke that ends at `at` on the picture (CSS pixels), over "tinted" and "kelvin", which
// the text it stands in declares; read from PARTICLE_ROWS and the uniforms beside them
export const flightTint = (at: string) => `    // Relativistic aberration, stylised: light ahead shifts blue, light off the line of flight shifts red.
    // Measured by the angle from the line of flight, as the tangent of it in half screen diagonals at the
    // focal length; straight on that is the distance from the vanishing point
    if (u_doppler > 0.0 && kelvin <= 0.0) {
      vec3 toward = vec3((${at} - u_center) / u_flight_focal, 1.0);
      float ahead = dot(toward, u_flight_to);
      float aside = sqrt(max(dot(toward, toward) - ahead * ahead, 0.0));
      float radial = (ahead > 0.0001 ? aside / ahead : 1000.0) * u_flight_focal * 2.0 * u_pixelRatio / max(length(u_resolution), 1.0);
      float shift = u_doppler * (1.0 - u_tint_gradient * radial);
      // Past a quarter turn off the line of flight (a camera that looks back) the edge colour turns to
      // the colour behind, by the cosine of the angle beyond it
      vec3 edge = ahead < 0.0 ? mix(u_tintEdge, u_tintBehind, min(-ahead * inversesqrt(dot(toward, toward)), 1.0)) : u_tintEdge;
      tinted = shiftTint(tinted, sign(shift) * min(abs(shift), u_tint_limit), u_tintAhead, edge);
    }
`

// "ordered": the strokes laid while a star system's bodies are drawn (system_pass.ts), each at its particle's place among
// them on the camera's ray (ORDER_GLSL), so the bodies' depth leaves out what stands behind one; what lives on the sheet, a
// diagram laid over the picture, before them all. That place is where the light of the image left it, as the step solved it
// (lightLeft): the matter's record keeps the place the frame ends at, carried back here on the circle its hole's pull there turns
// it on, exact for matter that goes round
const particleVertex = (ordered: boolean) => MODERN_VERTEX + `
  attribute vec2 a_position;  // quad corner: x picks the segment end, y the side
  attribute vec4 a_segment;   // x0, y0, x1, y1 in CSS pixels, top-left origin
  attribute vec4 a_style;     // line width in CSS pixels; its light, a share of Light Energy (field_step.ts), below 0 when its start is in front of the holes; the share of the way along it crosses to the other side (0: it does not); its light's shift by its own motion, doublings times Doppler Tint (above 0 bluer), 0 for a disc's gas
  attribute vec4 a_color;     // rgb as normalized bytes, the palette's
  attribute vec3 a_secondLight;   // the second image's light, its colour, its own ray's shift (step_record.ts): the heat a disc's gas is seen at there, else its shift times Doppler Tint, and its width, CSS pixels; read while u_second is 1
  attribute float a_heat;     // the heat a disc's gas is seen at, kelvin (step_record.ts); 0 for the palette's particles
${ordered ? `  attribute vec4 a_place;     // where it stands in the scene, and its speed share, which marks what lives on the sheet
  attribute vec4 a_drift;     // the speed the holes gave it, scene units a 60 Hz frame of its own clock
  attribute vec4 a_lightLeft; // how many frames ago the light of each image left it, and its ray's b (0: not solved)
${declareRows(ORDER_ROWS)}
${ORDER_GLSL}
${STOOD_GLSL}` : ''}
  uniform vec2 u_resolution;  // drawing buffer size in device pixels
  uniform float u_pixelRatio;
  uniform vec2 u_center;      // vanishing point in CSS pixels
  // 1 while the strokes drawn are the particles' second images: a_segment is then that stroke, its light, its
  // shift and its width a_secondLight's, in front of the holes
  uniform float u_second;
${declareRows(PARTICLE_ROWS)}
${declareRows(MOTION_ROWS)}
${declareRows(MOTION_EYE_ROWS)}
${MOTION_PLACE_GLSL}
  uniform float u_doppler;    // 0 at rest, 1 near the speed of light
  uniform vec3 u_tintAhead;   // the tint of a fast flight: its colour along the line of flight,
  uniform vec3 u_tintEdge;    // its colour away from it, up to a quarter turn,
  uniform vec3 u_tintBehind;  // its colour straight behind, which the edge colour turns to past a quarter turn,
  uniform vec3 u_shiftToward; // the colour a particle's light turns toward as its own motion brings it nearer,
  uniform vec3 u_shiftAway;   // and as it carries it away (the photon ring's two sides)
  uniform float u_heatScale;  // what the colour of a disc's gas is multiplied by (heatScale in shift_light.ts)
  // The light a particle of light 1 lays on each device pixel of its disc over this frame, in linear light:
  // Light Energy, times the frame's share of a 60 Hz frame and the mean of the trails' fade over it
  uniform float u_energy;

  varying vec2 v_ends;        // distance along the segment from its start and from its end
  varying float v_across;     // signed distance from the segment axis
  varying float v_halfWidth;
  varying vec4 v_color;
  varying float v_front;      // the share of a stroke drawn in front of the black holes: a particle's is 0 or 1, at its start
  varying vec2 v_cut;         // how far past the point the stroke crosses to the other side, device pixels along it; 1 while it does

${SHIFT_GLSL}

  void main () {
    // A particle that draws nothing this frame has no opacity; one in front of the holes has it below 0
    float light = u_second > 0.0 ? -a_secondLight.x : a_style.y;
    float opacity = abs(light);
    v_front = light < 0.0 ? 1.0 : 0.0;
${ordered ? '    v_front = max(v_front, u_orderSide_before);\n' : ''}    v_cut = vec2(0.0);
    // Nor does a stroke whose light, ends or width are no finite number: abs(NaN) passes a test of "<= 0", and
    // a stroke so drawn writes NaN into both targets (Inf times the share 0 of the other), which the trails'
    // fade keeps for ever and the composite shows black (the step holds its strokes finite too, stroke of
    // step_stroke.ts; this is the trails' own guard, so nothing another writer leaves reaches them)
    vec4 own = vec4(a_style.xzw, a_heat);
    vec3 second = u_second > 0.0 ? a_secondLight : vec3(0.0);
    if (opacity <= 0.0 || isnan(opacity) || isinf(opacity) || any(isnan(a_segment)) || any(isinf(a_segment)) || any(isnan(own)) || any(isinf(own)) ||
      any(isnan(second)) || any(isinf(second))) {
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

    // A particle under a pixel wide is drawn a pixel wide, its disc's light spread over the wider disc
    float width = (u_second > 0.0 ? a_secondLight.z : a_style.x) * u_pixelRatio * u_zoom_zoom;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};

    // The particle is a filled disc; over a frame it sweeps a capsule, a stroke with round caps
    float along = mix(-extent, len + extent, a_position.x * 0.5 + 0.5);
    float across = a_position.y * extent;
    vec2 pixel = start + direction * along + normal * across;

    // A disc's gas is a black body at the heat it is seen at, its light lit by the step already (heatColor);
    // a particle of the palette turns by its own motion's shift (Particle Doppler), a whole turn of the colour
    // at Doppler Tint doublings, toward the ring's two colours (shiftTint)
    // The second image's light left the particle along a ray of its own, shifted by its own motion there
    float kelvin = u_second > 0.0 && a_heat > 0.0 ? a_secondLight.y : a_heat;
    float turns = u_second > 0.0 && a_heat <= 0.0 ? a_secondLight.y : a_style.w;
${motionTint('a_segment.zw', 'turns')}
    vec3 tinted = shiftTint(a_color.rgb, turns, u_shiftToward, u_shiftAway);
${flightTint('a_segment.zw')}
    // A stroke that crosses the boundary of the holes passes to the other layer where it does
    if (a_style.z > 0.0 && u_second <= 0.0) v_cut = vec2(along - a_style.z * len, 1.0);
    v_ends = vec2(along, len - along);
    v_across = across;
    v_halfWidth = halfWidth;
    // The light it lays on each pixel of the disc drawn, in linear light: a disc keeps its brightness
    // whatever its size, so its light goes as its area, and one drawn wider than it is spreads its area's
    // light over the disc drawn
    float spread = width < 1.0 ? width * width : 1.0;
    vec3 shines = kelvin > 0.0 ? heatColor(kelvin) * u_heatScale : pow(tinted, vec3(2.2));
    // held within the most the layer it is laid in holds (STROKE_MOST)
    v_color = vec4(min(shines * min(opacity * u_energy * spread, ${STROKE_MOST}.0), vec3(${STROKE_MOST}.0)), 0.0);

${ordered ? `    vec3 from = vec3(a_place.xy, a_place.z - u_orderPivot_depth);
    vec3 seen = vec3(dot(u_orderRight_turn, from) + u_orderRight_move, dot(u_orderDown_turn, from) + u_orderDown_move, dot(u_orderAhead_turn, from) + u_orderAhead_move);
    vec3 speed = recordSpeed(a_place, a_drift.xyz);
    speed = vec3(dot(u_orderRight_turn, speed), dot(u_orderDown_turn, speed), dot(u_orderAhead_turn, speed));
    vec3 grown = recordCarry(a_place, a_drift.w);
    grown = vec3(dot(u_orderRight_turn, grown), dot(u_orderDown_turn, grown), dot(u_orderAhead_turn, grown));
    // The hole it stands nearer in that hole's own radii, whose image it is (imagedBy)
    vec4 hole = vec4(u_orderHole_place, u_orderHole_size);
    if (u_orderSecond_size > 0.0 && (hole.w <= 0.0 || distance(seen, u_orderSecond_place) * hole.w < distance(seen, hole.xyz) * u_orderSecond_size)) hole = vec4(u_orderSecond_place, u_orderSecond_size);
    vec2 left = u_second > 0.0 ? a_lightLeft.zw : a_lightLeft.xy;
    float ago = leftAgo(left);
    vec3 stood = stoodAt(seen - hole.xyz, speed, hole.w, ago) - grown * ago;
    float order = a_place.w == ${SHEET_SHARE.toFixed(1)} ? -1.0 : (u_second > 0.0 ? roundOrder(stood, hole.xyz) : rayOrder(stood.z + hole.z, u_orderPivot_near));
` : ''}    // Rows stay top-down in the scene texture, which is the layout the composite pass samples
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, ${ordered ? 'order' : '0.0'}, 1.0);
  }
`
export const particleVertexShaderSource = particleVertex(false)
export const particleOrderedVertexShaderSource = particleVertex(true)

// What the trails would have kept by now of the light a stretch of a trail lays on a pixel (steadyFragmentShaderSource)
const STEADY_LIGHT_GLSL = `  // The share of its light a stretch has kept on a pixel "across" from its line and "from" along it past its older
  // end, "len" long, of a disc of radius r: the mean of e^(-rate age) over the part of its way the disc covered the
  // pixel for. "ages": of its older end, of its newer, the rate. A stretch no longer than its disc is wide covers
  // the pixel all its way, a long one while the chord passes it
  float steadyKept (float across, float from, float len, float r, vec3 ages) {
    float reach = sqrt(max(r * r - across * across, 0.0)) + 0.5;
    vec2 way = len > 0.01 ? clamp(vec2(from - reach, from + reach) / len, 0.0, 1.0) : vec2(0.0, 1.0);
    vec2 owed = ages.z * mix(ages.xx, ages.yy, way);
    float spanned = 0.5 * (owed.x - owed.y);
    float middle = exp(-0.5 * (owed.x + owed.y));
    return spanned > 0.001 ? middle * sinh(spanned) / spanned : middle;
  }

`

// A particle's stroke: the light it gave off over the frame, laid where its disc stood for as long as it
// stood there, added to what the trails hold. A disc of radius r, whose centre went "len" along the stroke
// over the frame, lit a point for the share of the frame it covered it: the length of the chord through the
// point that lies on the way, over len. Across, each row of pixels takes the disc's area between its edges,
// the chord there its mean (rowChord), so the rows' light adds up to the disc's whole light; along, the
// chord's share is taken over the pixel's width (swept). So a stroke lays exactly the light of its disc
// over the frame, two strokes of half a frame lay what one of the whole frame lays, a particle that stands
// still lays its light on its disc, and the frame rate changes nothing. Blended by adding, into half floats
// "steady": a stretch of a trail drawn anew (steady_shaders.ts), many frames long: its light fades along it by the trails'
// own rate, from its older end to its newer
const particleFragment = (steady: boolean) => `#version 300 es
  precision highp float;

  in vec2 v_ends;
  in float v_across;
  in float v_halfWidth;
  in vec4 v_color;
  in float v_front;
  in vec2 v_cut;
${steady ? `  in vec3 v_ages;             // how many 60 Hz frames ago its light was laid at its older end and its newer, and the e-folds a frame it has faded by since
` : ''}  // What lies behind the black holes, which the lens reads, and what stands in front of them: one
  // draw writes each stroke into the two targets at its shares, a whole stroke into one and nothing into
  // the other, which the blend that adds leaves as it was
  layout(location = 0) out vec4 behind;
  layout(location = 1) out vec4 before;

  // The area of a disc of radius r between its middle and the chord t from it, below 0 for t below 0: twice
  // the integral of sqrt(r^2 - u^2) from 0 to t, t held within the disc. The area between two chords is the
  // difference of two. Direct3D divides by a reciprocal, so r / r can come out a hair over 1, where asin has
  // no value and the light it gave would be a NaN the trails kept for ever: the ratio is held within [-1, 1]
  float discArea (float t, float r) {
    float u = clamp(t, -r, r);
    return u * sqrt(max(r * r - u * u, 0.0)) + r * r * asin(clamp(u / r, -1.0, 1.0));
  }

  // A disc wider than WIDE_DISC device pixels across takes its rows' areas by Gauss and Legendre's three
  // points, never as a difference of two areas: those are r^2 large where a row's is r, and a card's float
  // keeps seven digits and Direct3D's asin four, so a disc a hundred pixels across lost a share of its rows
  // and one a thousand across drew noise. A body near the camera is that wide (footprint, step_disc.ts)
  const float WIDE_DISC = 4.0;
  // The band within a pixel of the disc's edge, where the chord's square root bends: there u = r - t^2, so
  // the integral of the chord is of 2 t^2 sqrt(2 r - t^2), smooth in t
  const float EDGE_BAND = 1.0;
  // The integral of sqrt(r^2 - u^2) over u from "near" to "far" from the disc's middle, within the band at
  // its edge: three points of Gauss and Legendre in t, u = r - t^2
  float edgeChord (float near, float far, float r) {
    if (far <= near) return 0.0;
    float lo = sqrt(max(r - far, 0.0));
    float hi = sqrt(max(r - near, 0.0));
    vec3 t = 0.5 * (lo + hi) + 0.5 * (hi - lo) * vec3(-0.7745966692, 0.0, 0.7745966692);
    return 0.5 * (hi - lo) * dot(vec3(0.5555555556, 0.8888888889, 0.5555555556), 2.0 * t * t * sqrt(2.0 * r - t * t));
  }

  // The integral of sqrt(r^2 - u^2) from a to b, off the band: three points of Gauss and Legendre in u, the
  // square under the root taken as a product
  float innerChord (float a, float b, float r) {
    if (b <= a) return 0.0;
    vec3 u = 0.5 * (a + b) + 0.5 * (b - a) * vec3(-0.7745966692, 0.0, 0.7745966692);
    return 0.5 * (b - a) * dot(vec3(0.5555555556, 0.8888888889, 0.5555555556), sqrt(max((r - u) * (r + u), 0.0)));
  }

  // The mean half chord of a disc of radius r over the row of pixels whose middle is "across" from its
  // middle: the integral of sqrt(r^2 - u^2) over the row, which summed over the rows is half the disc's area
  float rowChord (float across, float r) {
    if (r <= WIDE_DISC) return 0.5 * (discArea(across + 0.5, r) - discArea(across - 0.5, r));
    float a = max(across - 0.5, -r);
    float b = min(across + 0.5, r);
    float band = r - EDGE_BAND;
    return edgeChord(-min(b, -band), -a, r) + innerChord(max(a, -band), min(b, band), r) + edgeChord(max(a, band), b, r);
  }

  // Half the square of x past 0, the integral of the integral of a step
  float rise (float x) {
    float p = max(x, 0.0);
    return 0.5 * p * p;
  }

  // A pixel's share of a chord's end swept along a stroke len long, x the end's distance past the pixel's
  // middle at the stroke's start: the integral up to the pixel's two edges of the integral of the step at the
  // end, taken at the stroke's two ends, the four as one second difference. A chord swept wholly past the
  // pixel gives len, one wholly short of it 0, each without the squares of a wide disc's numbers
  float swept (float x, float len) {
    if (x - len - 0.5 >= 0.0) return len;
    if (x + 0.5 <= 0.0) return 0.0;
    return rise(x + 0.5) - rise(x - 0.5) - rise(x - len + 0.5) + rise(x - len - 0.5);
  }

  // The share of a stroke's light a pixel takes, for a disc of radius r swept over a frame along a stroke
  // len long, the pixel's middle "across" from the stroke's line and "from" along it past its start, device
  // pixels: the area of the disc's strip on the pixel's row (rowChord), swept along the stroke over the
  // frame and seen through the pixel's width (swept, from the chord's two ends). Summed over the pixels it is
  // the disc's area at any length and any width, and two strokes of half a frame, each at half the light,
  // lay on each pixel what the stroke of the whole frame lays (scripts/laws/light.mjs). A stroke shorter than
  // a hundredth of a pixel is its disc: the chord's share of the pixel's width
  float strokeLight (float across, float from, float len, float r) {
    float c = rowChord(across, r);
    return len < 0.01
      ? max(min(from + 0.5, c) - max(from - 0.5, -c), 0.0)
      : (swept(from + c, len) - swept(from - c, len)) / len;
  }

${steady ? STEADY_LIGHT_GLSL : ''}  void main () {
    vec4 light = vec4(v_color.rgb * strokeLight(v_across, v_ends.x, v_ends.x + v_ends.y, v_halfWidth), 0.0);
${steady ? '    light.rgb *= steadyKept(v_across, v_ends.x, v_ends.x + v_ends.y, v_halfWidth, v_ages);\n' : ''}    // A particle's stroke that crosses the boundary turns to the other side a pixel past the crossing
    float front = v_cut.y > 0.5 ? abs(v_front - clamp(v_cut.x + 0.5, 0.0, 1.0)) : v_front;
    behind = light * (1.0 - front);
    before = light * front;
  }
`
export const particleFragmentShaderSource = particleFragment(false)
export const steadyFragmentShaderSource = particleFragment(true)

const LINE_ROUND_INS = `  // A sector of a piece's image round a hole's ring, read by roundCover; 0 in v_roundFirst.z for a capsule. v_ends is
  // then the pixel's place from the hole's centre and v_halfWidth the line's own. A capsule laid on the sheet behind a
  // hole has the holes' centres in the first and in the last, z and w, the radius each hides it within
  in vec4 v_roundPath;
  in vec4 v_roundFirst;
  in vec4 v_roundLast;
`

const LINE_ROUND_GLSL = `  // Where the way from a hole's centre along the unit "way" lies within "reach" of a place "at" from it: from x to y,
  // y below x where it does not
  vec2 wayPast (vec2 way, vec2 at, float reach) {
    float middle = dot(way, at);
    float beside = way.x * at.y - way.y * at.x;
    float open = reach * reach - beside * beside;
    return open > 0.0 ? middle + vec2(-1.0, 1.0) * sqrt(open) : vec2(1000000.0, -1000000.0);
  }

  // Where that way crosses the band between two places along a direction it goes "slant" of, from x to y
  vec2 wayAcross (float slant, float first, float last) {
    vec2 at = vec2(first, last) / (abs(slant) > 0.000001 ? slant : 0.000001);
    return vec2(min(at.x, at.y), max(at.x, at.y));
  }

  // How long a stretch of that way, from the centre on, lies within "reach" of a line from "path.xy" to "path.zw":
  // within its two ends' discs and the band between them, whose stretches meet
  float wayWithin (vec2 way, vec4 path, float reach) {
    vec2 first = wayPast(way, path.xy, reach);
    vec2 last = wayPast(way, path.zw, reach);
    vec2 held = vec2(min(first.x, last.x), max(first.y, last.y));
    vec2 delta = path.zw - path.xy;
    float len = length(delta);
    if (len > 0.0001) {
      vec2 along = delta / len;
      vec2 aside = vec2(-along.y, along.x);
      float beside = dot(path.xy, aside);
      vec2 wide = wayAcross(dot(way, aside), beside - reach, beside + reach);
      vec2 span = wayAcross(dot(way, along), dot(path.xy, along), dot(path.zw, along));
      vec2 body = vec2(max(wide.x, span.x), min(wide.y, span.y));
      if (body.y > body.x) held = vec2(min(held.x, body.x), max(held.y, body.y));
    }
    return max(held.y - max(held.x, 0.0), 0.0);
  }

  // How much of the pixel "at", from a hole's centre, the image of a line covers whose width the rays carry round the
  // ring (roundCuts of line_shaders.ts). A hole's rays keep each point on its way from the centre, so the pixel shows
  // the place on its own way (the way opposite, for the second image) that stands as far from the centre as the rays
  // carry to it, and is lit where that place lies within "reach" of the line, from "path.xy" to "path.zw". "first" and
  // "last" hold the rays' map at two places of the line: how far each stands from the centre, where its image does
  // (below 0 the second image's), how far the place moves for a step of its image, and its share of the line. Between
  // them the distance is read by both, each to its share of the way, with half the bend between their two steps,
  // which a map of an even bend has exactly; the share is that of the line's nearest place, found in four rounds.
  // The edge is blurred over a pixel and an image thinner than one is drawn a pixel wide at the share of the pixel it
  // covers, by how far the place moves for a step of the pixel across the edge: along the way from the centre by the
  // map, round it by the place's distance over the image's. The two images of a line the centre lies under meet on
  // the ring, each drawn whole half a pixel past it, where the brighter of the two is kept, so no dark seam parts them
  float roundCover (vec2 at, vec4 path, vec4 first, vec4 last, float reach) {
    float stands = max(length(at), 0.0001);
    bool mirrored = first.y < 0.0;
    vec2 way = (mirrored ? -at : at) / stands;
    float seen = mirrored ? -stands : stands;
    vec2 delta = path.zw - path.xy;
    float len2 = dot(delta, delta);
    vec2 by = vec2(first.x + (seen - first.y) * first.z, last.x + (seen - last.y) * last.z);
    float gap = last.y - first.y;
    float bend = 0.5 * (last.z - first.z) * gap;
    float span = last.w - first.w;
    float share = abs(gap) > 0.5 ? clamp((seen - first.y) / gap, 0.0, 1.0) : 0.5;
    float from = 0.0;
    float along = 0.0;
    for (int i = 0; i < 4; i++) {
      from = mix(by.x, by.y, share) + bend * share * (1.0 - share);
      along = len2 > 0.00000001 ? clamp(dot(way * from - path.xy, delta) / len2, 0.0, 1.0) : 0.0;
      share = abs(span) > 0.000001 ? clamp((along - first.w) / span, 0.0, 1.0) : 0.5;
    }
    float slope = max(abs(mix(first.z, last.z, share)), 0.000001);
    vec2 off = way * from - path.xy - delta * along;
    float away = length(off);
    vec2 across = away > 0.0001 ? off / away : len2 > 0.00000001 ? vec2(-delta.y, delta.x) * inversesqrt(len2) : way;
    float grain = max(length(vec2(dot(across, way) * slope, (across.x * way.y - across.y * way.x) * from / stands)), 0.000001);
    float shown = reach / grain;
    // Beside the ring itself, where the way ends at the centre and a pixel may span the whole line, the image is as
    // thick as the stretch of the way past the centre the line covers
    float thick = wayWithin(way, path, reach) / slope;
    float light = min(min(2.0 * shown, 1.0), mix(1.0, thick, clamp(2.0 - from / slope, 0.0, 1.0)));
    return clamp(max(shown, 0.5) + 0.5 - away / grain, 0.0, 1.0) * light * clamp(1.5 - 0.5 * light + from / slope, 0.0, 1.0);
  }

`

const LINE_ROUND_COVER = `    float coverage = v_roundFirst.z != 0.0
      ? roundCover(v_ends, v_roundPath, v_roundFirst, v_roundLast, v_halfWidth)
      : clamp(v_halfWidth + 0.5 - length(vec2(beyondEnds, v_across)), 0.0, 1.0);
    if (v_roundFirst.z == 0.0 && v_roundLast.z + v_roundLast.w > 0.0) {
      // Rows stay top-down in the layers, so the pixel is where the vertex shader measured the centres
      vec2 apart = vec2(distance(gl_FragCoord.xy, v_roundPath.xy), distance(gl_FragCoord.xy, v_roundPath.zw));
      coverage *= v_roundLast.z > 0.0 ? clamp(apart.x - v_roundLast.z + 0.5, 0.0, 1.0) : 1.0;
      coverage *= v_roundLast.w > 0.0 ? clamp(apart.y - v_roundLast.w + 0.5, 0.0, 1.0) : 1.0;
    }
`

// A line's stroke (the orbits' traces, the lattice, the flows): its coverage of the pixel, premultiplied,
// which the layers of lines keep the brighter of (the blend MAX), so the pieces of a line and crossing lines
// do not add up. Those layers hold light above black, drawn anew every frame
const lineFragment = (round: boolean) => `#version 300 es
  precision highp float;

  in vec2 v_ends;
  in float v_across;
  in float v_halfWidth;
  in vec4 v_color;
  in float v_front;
  in vec2 v_cut;
${round ? LINE_ROUND_INS : ''}  // What lies behind the black holes, which the lens reads, and what stands in front of them: one
  // draw writes each stroke into the two targets at its shares, a whole stroke into one and nothing into
  // the other, which the brighter-of-two blend leaves as it was
  layout(location = 0) out vec4 behind;
  layout(location = 1) out vec4 before;

${round ? LINE_ROUND_GLSL : ''}  void main () {
    // Distance to the segment: past either end it is measured from the end point, which rounds the cap
    float beyondEnds = max(0.0, -min(v_ends.x, v_ends.y));
${round ? LINE_ROUND_COVER : `    float coverage = clamp(v_halfWidth + 0.5 - length(vec2(beyondEnds, v_across)), 0.0, 1.0);
`}    // Premultiplied, the form the brighter-of-two blend compares
    float alpha = v_color.a * coverage;
    vec4 light = vec4(v_color.rgb * alpha, alpha);
    // A stroke that crosses the boundary turns to the other side a pixel past the crossing
    float front = v_cut.y > 0.5 ? abs(v_front - clamp(v_cut.x + 0.5, 0.0, 1.0)) : v_front;
    behind = light * (1.0 - front);
    before = light * front;
  }
`

// Of the lines a hole's ring can carry round in sectors (the orbits' traces, the flows as strokes), and of those no
// sector is ever drawn of (the lattice, the flows on the traced disc's map): what a sector is drawn by, three vectors
// handed on from every corner, costs every line it is carried for (docs/frame_cost.md)
export const lineFragmentShaderSource = lineFragment(true)
export const plainLineFragmentShaderSource = lineFragment(false)
