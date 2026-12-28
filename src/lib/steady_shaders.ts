// The programs of the trails drawn anew while the camera moves (steady_trails.ts): one keeps where each particle stood and
// its stroke ended, one finds where the camera sees a kept place now (both by transform feedback, nothing drawn), and one
// draws the stretches between two places so found. The stretch's fragment shader is the stroke's, its light fading along
// it (steadyFragmentShaderSource). A place is found once a frame for the four corners of the two stretches it ends: the
// holes' rays are most of the work.

import { BEHIND_GLSL } from './behind_glsl'
import { MOTION_EYE_ROWS, MOTION_PLACE_GLSL, MOTION_ROWS } from './camera_motion'
import { SHIFT_GLSL } from './shift_light'
import { SHEET_SHARE } from './step_record'
import { ORDER_ROWS, PARTICLE_ROWS, STOOD_GLSL, STROKE_MOST, STROKE_REACH, flightTint, motionTint } from './stroke_shaders'
import { ORDER_GLSL } from './system_light'
import { declareRows, type UniformRows } from './uniform_rows'

// The packed uniforms both programs see a place through (uniform_rows.ts), in the field's step's own measures
// (StepSettings): CSS pixels before the zoom, distances from the camera in CSS pixels seen straight on
export const STEADY_ROWS = {
  // The camera's vanishing point and focal length; the scene units in a CSS pixel at the pivot's depth
  steadyEye: ['vanish.x', 'vanish.y', 'focal', 'unit'],
  // Each hole's shadow on the picture and its distance from the camera (radius 0: none)
  steadyMain: ['centre.x', 'centre.y', 'radius', 'away'],
  steadySecond: ['centre.x', 'centre.y', 'radius', 'away'],
  // Each hole's outline, as shadowToward reads it
  steadySpin: ['main.x', 'main.y', 'second.x', 'second.y'],
  // The camera the images are seen by (imageMass, imageGrowth); Ray Image, 0 with no hole in front of the camera
  steadyLens: ['mass', 'growth', 'image', 'past']
} as const satisfies UniformRows

// The packed uniforms of a stretch: how long ago its newer and its older end were kept, 60 Hz frames; the e-folds of its
// light the trails lose a frame
export const STRETCH_ROWS = {
  steadyAges: ['newer', 'older', 'rate']
} as const satisfies UniformRows

// What a kept place takes, floats: STEADY_VARYINGS in this order. The offsets are bytes
export const STEADY_VARYINGS = ['v_at', 'v_look', 'v_secondAt', 'v_secondLook'] as const
export const STEADY_FLOATS = 14
export const STEADY_STRIDE = STEADY_FLOATS * 4
export const STEADY_AT_OFFSET = 0
export const STEADY_LIFE_OFFSET = 12
export const STEADY_LOOK_OFFSET = 16
export const STEADY_COLOUR_OFFSET = 24
export const STEADY_OFF_OFFSET = 28
export const STEADY_SECOND_AT_OFFSET = 32
export const STEADY_SECOND_LOOK_OFFSET = 44
export const STEADY_SECOND_OFF_OFFSET = 52

// What a place takes as the camera sees it now, the same way
export const SEEN_VARYINGS = ['v_seen', 'v_moved', 'v_secondSeen', 'v_secondStands'] as const
export const SEEN_STRIDE = 8 * 4
export const SEEN_AT_OFFSET = 0
export const SEEN_MOVED_OFFSET = 12
export const SEEN_SECOND_AT_OFFSET = 16
export const SEEN_SECOND_STANDS_OFFSET = 28

const SEEN_GLSL = `${declareRows(STEADY_ROWS)}
${BEHIND_GLSL}
  // What kind of matter a place is, over its colour's three bytes: what lives on the sheet, what a shape holds; and a
  // place that drew nothing for lying off the picture, whose light is then the place's nearest it that drew
  const uint RIDES = 0x1000000u;
  const uint CLAIMED_BY = 0x2000000u;
  const uint OFF_PICTURE = 0x4000000u;
  // Strokes are cut where they pass this close in front of the camera, in scene units, as the step's are (NEAR)
  const float NEAREST = 1.0;

  // Where a place of the camera's frame, scene units, is seen on the picture
  vec2 straight (vec3 place) {
    return u_steadyEye_vanish + place.xy * (u_steadyEye_focal / place.z);
  }

  // The hole whose image a place is: the one it stands nearer in that hole's own radii
  int steadyHole (vec3 place) {
    return imagedBy(straight(place), place.z / u_steadyEye_unit, u_steadyMain, u_steadySecond, vec3(u_steadyEye_vanish, u_steadyEye_focal));
  }

  // How far the holes' rays move it there (Ray Image): its primary image, or with "second" its second, round hole "by"
  vec2 raysMove (vec3 place, bool second, int by) {
    if (u_steadyLens_image <= 0.0) return vec2(0.0);
    imageMass = u_steadyLens_mass;
    imageGrowth = u_steadyLens_growth;
    imagePaired = u_steadyMain.z > 0.0 && u_steadySecond.z > 0.0 ? 1.0 : 0.0;
    vec3 eye = vec3(u_steadyEye_vanish, u_steadyEye_focal);
    vec2 at = straight(place);
    float away = place.z / u_steadyEye_unit;
    vec2 move = vec2(0.0);
    for (int k = 0; k < 2; k++) {
      vec4 hole = k == 0 ? u_steadyMain : u_steadySecond;
      if (hole.z <= 0.0 || (second && k != by)) continue;
      float seed = 0.0;
      float stretch;
      vec3 leaving;
      move += imageShift(at, away, hole, eye, k == 0 ? u_steadySpin_main : u_steadySpin_second, second, seed, false, stretch, leaving);
    }
    return second ? move : move * u_steadyLens_image;
  }
`

// Keeps a particle's place: where its light left it in the camera's frame (the primary image's, then the second's), whose
// life it is (its pulse phase, drawn anew at every birth), its stroke's look, and how far the stroke's end was drawn from
// where the text below has the place seen. That rest holds what the text leaves out (the light's time solved whole, the
// disc's stretch by the rays, the sheet's well), so while the camera stands a place is drawn where its stroke ended
export const steadyKeepVertexShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  in vec4 a_place;          // where it stands in the scene, and its speed share; on the sheet its place in the main hole's equator, in the hole's radii
  in vec4 a_drift;          // the speed the holes gave it
  in vec3 a_look;           // its pulse phase, a shape's claim, its colour's bytes
  in vec4 a_segment;        // its stroke, CSS pixels
  in vec4 a_style;          // the stroke's width, light, crossing and shift
  in vec4 a_secondStroke;   // its second image's stroke
  in vec3 a_secondLight;    // that image's light, its heat or its shift, and its width
  in float a_heat;          // the heat a disc's gas is seen at (0: none)
  in vec4 a_lightLeft;      // how many frames ago the light of each image left it, and its ray's b (0: not solved)
  uniform vec2 u_picture;         // the picture's size, CSS pixels
  uniform vec3 u_steadyEquator[3];  // the main hole's equator in the scene: its two directions, the way its well goes
  uniform float u_steadyRadius;   // the main hole's shadow's radius, scene units
${declareRows(ORDER_ROWS)}
  out vec4 v_at;
  flat out uvec4 v_look;
  out vec3 v_secondAt;
  flat out uvec3 v_secondLook;

${SEEN_GLSL}
${STOOD_GLSL}
  vec3 turned (vec3 way) {
    return vec3(dot(u_orderRight_turn, way), dot(u_orderDown_turn, way), dot(u_orderAhead_turn, way));
  }

  // Where the light of an image left what stands at "seen" in the camera's frame and moves at "speed", space carrying it by "grown"
  vec3 leftFrom (vec3 seen, vec3 speed, vec3 grown, vec2 left) {
    float ago = leftAgo(left);
    vec4 hole = vec4(u_orderHole_place, u_orderHole_size);
    if (u_orderSecond_size > 0.0 && (hole.w <= 0.0 || distance(seen, u_orderSecond_place) * hole.w < distance(seen, hole.xyz) * u_orderSecond_size)) hole = vec4(u_orderSecond_place, u_orderSecond_size);
    return stoodAt(seen - hole.xyz, speed, hole.w, ago) + hole.xyz - grown * ago;
  }

  // Moves "seen", at its depth, to the place whose image by hole "by" stands at "drawn", where the text has it at
  // "modelled", and returns where the text then has it. A place and its images stand on one line through the hole's
  // centre, the second on the far side; along it the primary's image moves by half to all of the place's step, so a step
  // of the whole miss closes on it, and the second's hardly moves, so only its way round the hole is taken. Beside the
  // sight line behind a hole a place some pixels off has its image a quarter turn round the ring
  vec2 unbend (inout vec3 seen, vec2 modelled, vec2 drawn, bool second, int by) {
    vec4 hole = by == 0 ? u_steadyMain : u_steadySecond;
    vec2 shown = drawn - hole.xy;
    float apart = length(shown);
    if (hole.z <= 0.0 || apart < 0.001) return modelled;
    vec2 way = shown / (second != (seen.z < 0.0) ? -apart : apart);
    float stands = length(straight(seen) - hole.xy);
    vec3 found = seen;
    vec2 image = modelled;
    for (int k = 0; k < (second ? 1 : 4); k++) {
      found.xy = (hole.xy + way * stands - u_steadyEye_vanish) * (seen.z / u_steadyEye_focal);
      image = straight(found) + raysMove(found, second, by);
      stands = max(stands + apart - length(image - hole.xy), 0.0);
    }
    if (distance(image, drawn) >= distance(modelled, drawn)) return modelled;
    seen = found;
    return image;
  }

  bool finite (vec4 v) {
    return !any(isnan(v)) && !any(isinf(v));
  }

  bool onPicture (vec2 at) {
    return all(greaterThanEqual(at, vec2(-u_steadyLens_past))) && all(lessThanEqual(at, u_picture + u_steadyLens_past));
  }

  void main () {
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
    bool rides = a_place.w == ${SHEET_SHARE.toFixed(1)};
    bool claimed = !rides && a_look.y >= 1.0;
    float light = finite(a_segment) && finite(a_style) ? clamp(a_style.y, -65000.0, 65000.0) : 0.0;
    vec3 seen;
    vec3 seenSecond;
    if (rides) {
      seen = u_orderHole_place + turned((u_steadyEquator[0] * a_place.x + u_steadyEquator[1] * a_place.y) * u_steadyRadius);
      // up or down the sheet's well, to where its stroke ended on the picture
      if (light != 0.0) {
        vec3 well = turned(u_steadyEquator[2]);
        vec3 ray = vec3((a_segment.zw - u_steadyEye_vanish) / u_steadyEye_focal, 1.0);
        vec3 side = cross(well, ray);
        float steep = dot(side, side);
        if (steep > 0.0001) seen -= well * (dot(cross(seen, ray), side) / steep);
      }
      seenSecond = seen;
    } else {
      vec3 now = turned(vec3(a_place.xy, a_place.z - u_orderPivot_depth)) + vec3(u_orderRight_move, u_orderDown_move, u_orderAhead_move);
      vec3 speed = turned(recordSpeed(a_place, a_drift.xyz));
      vec3 grown = turned(recordCarry(a_place, a_drift.w));
      seen = claimed ? now : leftFrom(now, speed, grown, a_lightLeft.xy);
      seenSecond = claimed ? now : leftFrom(now, speed, grown, a_lightLeft.zw);
    }
    // A place that is no number belongs to no life
    bool stands = finite(vec4(seen, a_look.x)) && finite(vec4(seenSecond, 0.0));
    if (!stands) light = 0.0;
    uint marks = floatBitsToUint(a_look.z) & 0xffffffu;
    if (rides) marks |= RIDES;
    if (claimed) marks |= CLAIMED_BY;
    vec2 off = vec2(0.0);
    if (stands && seen.z >= NEAREST) {
      bool imaged = !rides && !claimed;
      vec2 modelled = straight(seen) + (imaged ? raysMove(seen, false, 0) : vec2(0.0));
      if (light == 0.0) marks |= onPicture(modelled) ? 0u : OFF_PICTURE;
      else if (onPicture(a_segment.zw)) {
        if (imaged) modelled = unbend(seen, modelled, a_segment.zw, false, steadyHole(seen));
        off = a_segment.zw - modelled;
      }
    }
    else if (light == 0.0) marks |= OFF_PICTURE;
    v_at = stands ? vec4(seen, a_look.x) : vec4(0.0, 0.0, 0.0, -1.0);
    v_look = uvec4(packHalf2x16(vec2(a_style.x, light)), packHalf2x16(vec2(a_style.w, a_heat > 1.0 ? log2(a_heat) : 0.0)), marks, packHalf2x16(off));

    // The second image, always in front of the holes; on the sheet the rest of a stroke cut in two behind a hole
    float secondLit = stands && finite(a_secondStroke) && finite(vec4(a_secondLight, 0.0)) ? min(a_secondLight.x, 65000.0) : 0.0;
    vec2 secondOff = vec2(0.0);
    if (secondLit > 0.0 && abs(seenSecond.z) >= NEAREST) {
      int by = steadyHole(seenSecond);
      vec2 modelled = straight(seenSecond) + (rides ? vec2(0.0) : raysMove(seenSecond, true, by));
      if (!rides && u_steadyLens_image > 0.0) modelled = unbend(seenSecond, modelled, a_secondStroke.zw, true, by);
      secondOff = a_secondStroke.zw - modelled;
    }
    bool hot = a_heat > 0.0 && a_secondLight.y > 1.0;
    v_secondAt = stands ? seenSecond : vec3(0.0);
    v_secondLook = uvec3(packHalf2x16(vec2(a_secondLight.z, -secondLit)), packHalf2x16(vec2(a_heat > 0.0 ? 0.0 : a_secondLight.y, hot ? log2(a_secondLight.y) : 0.0)), packHalf2x16(secondOff));
  }
`

// Where the camera sees a place kept, now: carried from its frame to this one, moved by the rays of the holes as they stood
// then (a hole that moves drags the images behind it, which is no motion of the camera's), and off that by as much as its
// stroke's end was then
export const steadySeenVertexShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  in vec3 a_at;            // the place in the camera's frame as it was kept
  in uint a_colour;        // its colour's bytes and what it is (RIDES, CLAIMED_BY)
  in uint a_off;           // how far its stroke's end was drawn from there, halves
  in vec3 a_secondAt;      // the second image's the same way
  in uint a_secondOff;
  uniform vec4 u_carry[3]; // from the camera's frame then to its frame now, row by row, the move in w
  uniform float u_face;    // how far a shape goes with the camera (Shape Face), and what it holds with it
  uniform float u_ordered; // 1 while a star system's bodies are drawn, among which the second images are laid
  out vec3 v_seen;               // on the picture, CSS pixels before the zoom, and its depth, scene units; nearer than the camera sees, its place in the camera's frame
  flat out uint v_moved;         // how far the rays moved it, halves
  out vec3 v_secondSeen;         // the second image, its depth 0 where it has none
  flat out uint v_secondStands;  // where it stands among a star system's bodies, and the hole it is the image of, halves

${SEEN_GLSL}
${ORDER_GLSL}
  vec3 carried (vec3 at) {
    vec3 now = vec3(dot(u_carry[0].xyz, at) + u_carry[0].w, dot(u_carry[1].xyz, at) + u_carry[1].w, dot(u_carry[2].xyz, at) + u_carry[2].w);
    return (a_colour & CLAIMED_BY) != 0u ? mix(now, at, u_face) : now;
  }

  void main () {
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
    bool imaged = (a_colour & (RIDES | CLAIMED_BY)) == 0u;
    vec3 now = carried(a_at);
    v_seen = now;
    v_moved = 0u;
    if (now.z >= NEAREST) {
      vec2 moved = imaged ? raysMove(now, false, 0) : vec2(0.0);
      v_seen.xy = straight(now) + moved + unpackHalf2x16(a_off);
      v_moved = packHalf2x16(moved);
    }
    v_secondSeen = vec3(0.0);
    v_secondStands = 0u;
    now = carried(a_secondAt);
    // A place behind the camera still has its second image
    if (u_steadyLens_image > 0.0 && (imaged ? abs(now.z) : now.z) >= NEAREST) {
      int by = steadyHole(now);
      vec4 hole = by == 0 ? u_steadyMain : u_steadySecond;
      vec3 about = vec3((hole.xy - u_steadyEye_vanish) * (hole.w / u_steadyEye_focal), hole.w) * u_steadyEye_unit;
      v_secondSeen = vec3(straight(now) + (imaged ? raysMove(now, true, by) : vec2(0.0)) + unpackHalf2x16(a_secondOff), now.z);
      v_secondStands = packHalf2x16(vec2(u_ordered > 0.0 ? roundOrder(now - about, about) : 0.0, float(by)));
    }
  }
`

// A stretch of a particle's trail, from the older of two places to the newer as the camera sees them now, with the light
// laid over the time between them. It is drawn while both belong to one life
export const steadyVertexShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  in vec3 a_newerSeen;    // the newer place as the camera sees it (steadySeenVertexShaderSource)
  in uint a_newerStands;  // how far the rays moved it; of a second image where it stands among the bodies, and its hole
  in vec2 a_newerLife;    // its depth and whose life it is, its look and its colour, as they were kept
  in uvec2 a_newerLook;
  in uint a_newerColour;
  in vec3 a_olderSeen;    // the older place the same way
  in uint a_olderStands;
  in float a_olderLife;
  in uvec2 a_olderLook;
  in float a_nowLife;     // the particle's life, look and colour this frame
  in uvec2 a_nowLook;
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  uniform vec2 u_center;
  uniform float u_second;   // 1 while the stretches drawn are of the particles' second images
  uniform float u_ordered;  // 1 while a star system's bodies are drawn, under whose depth the strokes lie
${declareRows(STRETCH_ROWS)}
${declareRows(PARTICLE_ROWS)}
${declareRows(ORDER_ROWS)}
${declareRows(MOTION_ROWS)}
${declareRows(MOTION_EYE_ROWS)}
${MOTION_PLACE_GLSL}
  uniform float u_doppler;
  uniform vec3 u_tintAhead;
  uniform vec3 u_tintEdge;
  uniform vec3 u_tintBehind;
  uniform vec3 u_shiftToward;
  uniform vec3 u_shiftAway;
  uniform float u_heatScale;
  uniform float u_energy;   // the light a particle of light 1 lays on each device pixel of its disc over a 60 Hz frame

  out vec2 v_ends;
  out float v_across;
  out float v_halfWidth;
  out vec4 v_color;
  out float v_front;
  out vec2 v_cut;
  out vec3 v_ages;

${SHIFT_GLSL}
${SEEN_GLSL}
${ORDER_GLSL}
  // The end of a stretch on the camera's near plane, where the other, "seen", stands beyond it and "nearer" before it, in
  // the camera's frame; "share": how far along from "nearer" that is
  vec3 onNearPlane (vec3 nearer, vec3 seen, out float share) {
    vec3 beyond = vec3((seen.xy - u_steadyEye_vanish) * (seen.z / u_steadyEye_focal), seen.z);
    share = (NEAREST - nearer.z) / (beyond.z - nearer.z);
    return vec3(straight(vec3(mix(nearer.xy, beyond.xy, share), NEAREST)), NEAREST);
  }

  void main () {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_color = vec4(0.0);
    v_front = 0.0;
    v_cut = vec2(0.0);
    v_ages = vec3(0.0);
    float life = a_newerLife.y;
    if (life < 0.0 || life != a_olderLife) return;
    bool second = u_second > 0.0;
    uint marks = a_newerColour;
    uvec2 look = a_newerLook;
    vec2 drawn = unpackHalf2x16(look.x);
    // What lay off the picture then may be on it now: it shone as it does now, or as it did when it was last seen
    if (drawn.y == 0.0 && !second && (marks & OFF_PICTURE) != 0u) {
      if (a_nowLife == life) look = a_nowLook;
      drawn = unpackHalf2x16(look.x);
      if (drawn.y == 0.0) {
        look = a_olderLook;
        drawn = unpackHalf2x16(look.x);
      }
    }
    if (drawn.y == 0.0) return;

    vec3 to = a_newerSeen;
    vec3 from = a_olderSeen;
    vec2 ages = vec2(u_steadyAges_older, u_steadyAges_newer);
    bool imaged = (marks & (RIDES | CLAIMED_BY)) == 0u && u_steadyLens_image > 0.0;
    vec2 stands = unpackHalf2x16(a_newerStands);
    if (second) {
      if (to.z * from.z <= 0.0) return;
      // What the rays sweep round a ring is not drawn across it, as the step's strokes are not
      vec4 hole = stands.y < 0.5 ? u_steadyMain : u_steadySecond;
      if (imaged && rayTorn(from.xy - hole.xy, to.xy - hole.xy, hole.z)) return;
    } else if (min(to.z, from.z) < NEAREST) {
      if (max(to.z, from.z) < NEAREST) return;
      float share;
      if (from.z < NEAREST) {
        from = onNearPlane(from, to, share);
        ages.x = mix(ages.x, ages.y, share);
      } else {
        to = onNearPlane(to, from, share);
        ages.y = mix(ages.y, ages.x, share);
      }
    }
    else if (imaged && rayTorn(unpackHalf2x16(a_olderStands), stands, max(u_steadyMain_radius, u_steadySecond_radius))) return;

    vec2 first = u_zoom_centre + (from.xy * u_pixelRatio - u_zoom_centre) * u_zoom_zoom;
    vec2 delta = u_zoom_centre + (to.xy * u_pixelRatio - u_zoom_centre) * u_zoom_zoom - first;
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);
    // Its disc as wide as it is from where the camera stands now, and so its light by the inverse square
    float nearer = second ? 1.0 : clamp(a_newerLife.x / to.z, 0.25, 4.0);
    float width = drawn.x * nearer * u_pixelRatio * u_zoom_zoom;
    float halfWidth = max(width, 1.0) * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    float along = mix(-extent, len + extent, corner.x);
    float across = (corner.y * 2.0 - 1.0) * extent;
    vec2 pixel = first + direction * along + normal * across;

    vec2 tone = unpackHalf2x16(look.y);
    float kelvin = tone.y > 0.0 ? exp2(tone.y) : 0.0;
    vec3 palette = vec3(marks & 0xffu, (marks >> 8) & 0xffu, (marks >> 16) & 0xffu) / 255.0;
${motionTint('to.xy', 'tone.x')}
    vec3 tinted = shiftTint(palette, tone.x, u_shiftToward, u_shiftAway);
${flightTint('to.xy')}
    v_ends = vec2(along, len - along);
    v_across = across;
    v_halfWidth = halfWidth;
    v_front = drawn.y < 0.0 ? 1.0 : 0.0;
    v_ages = vec3(ages, u_steadyAges_rate);
    float spread = width < 1.0 ? width * width : 1.0;
    vec3 shines = kelvin > 0.0 ? heatColor(kelvin) * u_heatScale : pow(tinted, vec3(2.2));
    v_color = vec4(min(shines * min(abs(drawn.y) * u_energy * (ages.x - ages.y) * spread, ${STROKE_MOST}.0), vec3(${STROKE_MOST}.0)), 0.0);

    float order = 0.0;
    if (u_ordered > 0.0) {
      v_front = max(v_front, u_orderSide_before);
      order = (marks & RIDES) != 0u ? -1.0 : (second ? stands.x : rayOrder(to.z, u_orderPivot_near));
    }
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, order, 1.0);
  }
`
