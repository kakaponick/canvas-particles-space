// The line programs: the orbiting stars' traces, the space lattice and the flows, drawn anew each frame
// into the layers of lines, each end of a piece on its side of the holes (SIDE_GLSL). Their fragment
// shader is the strokes' (stroke_shaders.ts)

import { LATTICE_SEGMENTS } from './space_lattice'
import { FLOW_SEGMENTS } from './flows'
import { BEHIND_GLSL } from './behind_glsl'
import { DENT_GLSL, RIDE_GLSL } from './sheet_glsl'
import { MODERN_VERTEX, STROKE_REACH } from './stroke_shaders'
import { declareRows, type UniformRows } from './uniform_rows'

// The traces' packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const ORBIT_ROWS = {
  // The camera: the point its zoom leaves in place (device pixels), the zoom
  zoom: ['centre.x', 'centre.y', 'zoom', ''],
  // The black hole (device pixels), device pixels in a Schwarzschild radius, line width in device pixels
  orbit: ['hole.x', 'hole.y', 'unit', 'width'],
  // 3D: where the camera turns the scene's x axis, and its focal length in device pixels (0 = flat)
  turnX: ['to.x', 'to.y', 'to.z', 'focal'],
  // Where it turns the scene's y axis, and the black hole's distance in device pixels (below 0: behind the
  // camera, not drawn)
  turnY: ['to.x', 'to.y', 'to.z', 'depth']
} as const satisfies UniformRows

// The lattice's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const LATTICE_ROWS = {
  // The camera: the point its zoom leaves in place (device pixels), the zoom
  zoom: ['centre.x', 'centre.y', 'zoom', ''],
  // The camera's turn, row by row: the x row, and the focal length in device pixels
  row0: ['turn.x', 'turn.y', 'turn.z', 'focal'],
  // The y row, and the depth of the point the camera circles
  row1: ['turn.x', 'turn.y', 'turn.z', 'pivot'],
  // The z row, and the distance under which lines fade out near the camera
  row2: ['turn.x', 'turn.y', 'turn.z', 'near'],
  // The black hole in the scene, the radius of its shadow (0 = no pull)
  hole: ['at.x', 'at.y', 'at.z', 'edge'],
  // A second black hole, the same way
  companion: ['at.x', 'at.y', 'at.z', 'edge'],
  // Cell size, how far the lines reach, the pull, line width in device pixels
  lattice: ['cell', 'reach', 'pull', 'width'],
  // Share of a cell the nearest lines lie past the black hole on each axis, unused
  anchor: ['past.x', 'past.y', 'past.z', ''],
  // Rgb at the lattice's brightness, unused
  color: ['light.r', 'light.g', 'light.b', ''],
  // The distance from the black hole the lines begin to fade out at, the share of their light lines far
  // behind the point the camera circles keep, and the distance from the camera a line is gone at
  fade: ['from', 'farthest', 'gone']
} as const satisfies UniformRows

// The flows' packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const FLOW_ROWS = {
  // The camera: the point its zoom leaves in place (device pixels), the zoom
  zoom: ['centre.x', 'centre.y', 'zoom', ''],
  // The black hole (device pixels), device pixels in a black hole radius, stroke width in device pixels
  place: ['hole.x', 'hole.y', 'unit', 'width'],
  // Where the camera turns the flow's own x axis, and in 3D its focal length in device pixels (0 = flat,
  // straight on)
  turnX: ['to.x', 'to.y', 'to.z', 'focal'],
  // Where it turns the flow's y axis, and the black hole's distance in device pixels
  turnY: ['to.x', 'to.y', 'to.z', 'depth'],
  // Where it turns the way the flow's plane faces, device pixels in a CSS pixel
  turnZ: ['to.x', 'to.y', 'to.z', 'ratio'],
  // The path's law: one over the fall's power, the turn's falloff, one less their ratio, one over the first
  // radius
  law: ['fall', 'turn', 'ratio', 'first'],
  // The disc: half height as a share of the radius at the first radius, the power it grows with past there,
  // the share of a bell in the heights, the power the height draw is bent by
  shape: ['height', 'grow', 'bell', 'bend'],
  // The share of a full turn an orbit's phase is drawn over, 1 to draw anew each life (0 keeps the draws),
  // the shares of a life to appear and to leave
  draw: ['phase', 'anew', 'appear', 'leave'],
  // The dimmest a particle is among its flow's, the power its trail dims by, the shares of the hole's
  // distance a 3D stroke starts to fade at and is gone at
  style: ['dimmest', 'trail', 'fadeFrom', 'fadeTo'],
  // The radii matter appears and leaves at, each to the fall's power; the band's width as a share of the
  // first; radians turned at the first radius in a life
  path: ['from', 'to', 'spread', 'wound'],
  // Spiral arms: how many a particle is born on (0 = anywhere), the share of the gap between two the births
  // spread over, radians the first stands at, radians an arm turns by over an e-fold of radius
  arms: ['count', 'width', 'turn', 'wind'],
  // The flow's clock in lives: the share of the life now running, the whole lives before; the share of a life
  // one piece of trail spans
  age: ['phase', 'lives', 'piece'],
  // Colour, brightness
  light: ['colour.r', 'colour.g', 'colour.b', 'brightness'],
  // Particles on Sheet: how far along the equator's first direction a step along each of the flow's own three
  // goes, per device pixel; where its centre stands from the main hole that way, CSS pixels
  inPlaneU: ['step.x', 'step.y', 'step.z', 'centre'],
  // The same along the equator's second direction
  inPlaneV: ['step.x', 'step.y', 'step.z', 'centre'],
  // The same along the way the equator faces, its height off it
  inPlaneH: ['step.x', 'step.y', 'step.z', 'centre']
} as const satisfies UniformRows

// The packed uniforms a line program takes its side of the holes by (uniform_rows.ts), which sendSides in
// particle_renderer.ts sends: a row's components in the order they are packed
export const SIDE_ROWS = {
  // 1 while something can stand in front of the black holes (0: all of it is behind them); Front Depth,
  // in the shader's own measure of depth; how far the nearer hole's lens reaches on the picture, in its
  // shadow's radii; the multiple of a reach by which it lets go (the nearer hole's, and the image's)
  side: ['on', 'depth', 'reach', 'letGo'],
  // The main hole's shadow in the layer: its centre and radius, device pixels at the camera's zoom; the
  // hole's distance from the camera, in the shader's own measure
  sideMain: ['centre.x', 'centre.y', 'radius', 'away'],
  // The second hole's shadow, the same way (radius 0 without one)
  sideSecond: ['centre.x', 'centre.y', 'radius', 'away'],
  // The camera as the layer has it: its vanishing point and its focal length, device pixels at the camera's
  // zoom; Ray Image (0: matter is drawn at its straight projection)
  sideEye: ['vanish.x', 'vanish.y', 'focal', 'rayImage'],
  // Front Curve; 1 while the main hole spins, its axis's turn on the picture; Image Reach, in a hole's radii
  sideShape: ['curve', 'spins', 'spinTurn', 'imageReach']
} as const satisfies UniformRows

// The line shaders take the side of each end of a piece: the composite pass lays the front layer over the
// holes unbent and reads the other through the lens. One draw writes both (the stroke fragment shader),
// a piece in the band behind the hole into both at their shares, which run from the one end's to the
// other's along it, so a piece that crosses the boundary passes from one layer into the other where it does
const SIDE_GLSL = `${declareRows(SIDE_ROWS)}
  varying float v_front;      // the share of a piece drawn in front of the holes, the rest seen through the lens
  varying vec2 v_cut;         // where a particle's stroke crosses the boundary (the field's alone; none here)
${BEHIND_GLSL}
  // The side of an end of a piece "away" from the camera that lands at "at" in the layer: x the share in
  // front, y and z the way the holes' rays move it there (Ray Image, by "imaged" of it: 0 for what is laid
  // on the sheet, which is drawn on a diagram's surface)
  vec3 sideOf (float away, vec2 at, float imaged) {
    if (u_side_on <= 0.0) return vec3(0.0);
    float behind = behindShare(away, at, u_sideMain, u_sideSecond, vec4(u_side_depth, u_side_reach, u_side_letGo, u_sideShape_curve), vec2(u_sideShape_spins, u_sideShape_spinTurn));
    if (u_sideEye_rayImage * imaged <= 0.0) return vec3(1.0 - behind, 0.0, 0.0);
    vec3 moved = rayMove(at, away, u_sideMain, u_sideSecond, vec3(u_sideEye_vanish, u_sideEye_focal), vec3(u_sideEye_rayImage * imaged, u_sideShape_imageReach, u_side_letGo), vec2(u_sideShape_spins, u_sideShape_spinTurn));
    return vec3(1.0 - behind * (1.0 - moved.z), moved.xy);
  }

  // Whether the rays tear a piece whose ends took these sides (rayTorn): it is not drawn
  bool tornBy (vec3 side, vec3 other) {
    return rayTorn(side.yz, other.yz, max(u_sideMain_radius, u_sideSecond_radius));
  }
`

// The traces of the orbiting stars (orbiters.ts): every stretch a star has flown is kept as a line and
// all of them are drawn anew each frame, at the camera's zoom and around the black hole as it is now
export const orbitVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;  // quad corner: x picks the end of the stretch, y the side
  attribute vec4 a_from;      // its start in the scene, in Schwarzschild radii from the black hole, and how far the traces had dimmed when it was last flown
  attribute vec4 a_to;        // its end, and its brightness then
  attribute vec4 a_color;     // rgb as normalized bytes

  uniform vec2 u_resolution;  // drawing buffer size in device pixels
${declareRows(ORBIT_ROWS)}
  uniform float u_dimmed;     // brightness every trace has lost since the traces began
  uniform vec3 u_turnZ;       // where it turns the scene's z axis
  uniform vec2 u_orbitFrom;   // 3D: the black hole's place from the vanishing point, device pixels
${SIDE_GLSL}
  varying vec2 v_ends;
  varying float v_across;
  varying float v_halfWidth;
  varying vec4 v_color;

  const float PI = 3.14159265359;

  // A point of an orbit, in device pixels from the black hole, as the 3D camera sees it: each point in its
  // own perspective, the hole standing off the line of sight by its place from the vanishing point
  vec2 seenOrbit (vec3 point) {
    vec3 turned = u_turnX_to * point.x + u_turnY_to * point.y + u_turnZ * point.z;
    return (turned.xy * u_turnX_focal - u_orbitFrom * turned.z) / max(u_turnY_depth + turned.z, 1.0);
  }

  // How far a point of an orbit stands from the camera along its line of sight, device pixels
  float awayOf (vec3 point) {
    return u_turnY_depth + u_turnX_to.z * point.x + u_turnY_to.z * point.y + u_turnZ.z * point.z;
  }

  void main () {
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_color = vec4(0.0);
    // A trace loses brightness evenly, so every one of them reaches black
    float brightness = a_to.w - (u_dimmed - a_from.w);
    if (brightness <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec2 start;
    vec2 delta;
    if (u_turnY_depth < 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    v_front = 0.0;
    v_cut = vec2(0.0);
    if (u_turnX_focal > 0.0) {
      // Each end takes its side of the holes, and the stretch runs from the one share to the other, each end
      // where the holes' rays show it (Ray Image)
      vec3 from = a_from.xyz * u_orbit_unit;
      vec3 to = a_to.xyz * u_orbit_unit;
      vec2 first = u_zoom_centre + (u_orbit_hole + seenOrbit(from) - u_zoom_centre) * u_zoom_zoom;
      vec2 last = u_zoom_centre + (u_orbit_hole + seenOrbit(to) - u_zoom_centre) * u_zoom_zoom;
      vec3 sideFirst = sideOf(awayOf(from), first, 1.0);
      vec3 sideLast = sideOf(awayOf(to), last, 1.0);
      if (tornBy(sideFirst, sideLast)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      start = first + sideFirst.yz;
      delta = last + sideLast.yz - start;
      v_front = a_position.x < 0.0 ? sideFirst.x : sideLast.x;
    } else {
      // Flat, the orbits are seen straight on, down the scene's z
      start = u_zoom_centre + (u_orbit_hole + a_from.xy * u_orbit_unit - u_zoom_centre) * u_zoom_zoom;
      delta = (a_to.xy - a_from.xy) * u_orbit_unit * u_zoom_zoom;
    }
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    float width = u_orbit_width * u_zoom_zoom;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    float along = mix(-extent, len + extent, a_position.x * 0.5 + 0.5);
    float across = a_position.y * extent;
    vec2 pixel = start + direction * along + normal * across;

    float targetArea = len * width + PI * width * width * 0.25;
    float drawnArea = len * drawWidth + PI * (halfWidth * halfWidth + 1.0 / 12.0);

    v_ends = vec2(along, len - along);
    v_across = across;
    v_halfWidth = halfWidth;
    v_color = vec4(a_color.rgb, min(brightness * targetArea / drawnArea, 1.0));
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, 0.0, 1.0);
  }
`

// The lines of the space lattice (space_lattice.ts): each piece is bent towards the black holes and set in
// front of the camera, at the camera's zoom, into the layer the orbits' traces are drawn in
export const latticeVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;     // quad corner: x picks the end of the piece, y the side
  attribute vec4 a_latticeLine;  // two line numbers across the line, counted from the black hole, the piece's number along it, the axis it runs along (0 x, 1 y, 2 z)

  uniform vec2 u_resolution;     // drawing buffer size in device pixels
${declareRows(LATTICE_ROWS)}
  uniform vec3 u_shift;          // where the point the camera circles lands in the camera's space, after its move and its head
  uniform vec2 u_vanish;         // the vanishing point in device pixels
${SIDE_GLSL}
  varying vec2 v_ends;
  varying float v_across;
  varying float v_halfWidth;
  varying vec4 v_color;

  const float PI = 3.14159265359;
  const float SEGMENTS = ${LATTICE_SEGMENTS}.0;

${DENT_GLSL}
  // The share of its distance a node at this distance from a black hole is pulled in by. The pull wished
  // for is the slowing of time, in shadow radii times the Pull, and in proportion inside the shadow; it is
  // taken as r -> r^2 / (r + pull), which is the pull itself while it is small and never brings a node to
  // the centre, so a strong pull draws the lines in tight and no line folds over
  float pull (float away, float edge) {
    float wish = u_lattice_pull * (away >= edge ? edge * dent(away, edge) : away);
    return wish / (away + wish);
  }

  vec3 bent (vec3 node) {
    vec3 fromHole = node - u_hole_at;
    float away = length(fromHole);
    vec3 placed = node;
    if (u_hole_edge > 0.0) placed -= fromHole * pull(away, u_hole_edge);
    if (u_companion_edge > 0.0) {
      vec3 fromCompanion = node - u_companion_at;
      float awayCompanion = length(fromCompanion);
      placed -= fromCompanion * pull(awayCompanion, u_companion_edge);
    }
    return placed;
  }

  // A point of the scene in the camera's space: across, down, and its distance in front of the camera
  vec3 seen (vec3 point) {
    vec3 fromPivot = point - vec3(0.0, 0.0, u_row1_pivot);
    return vec3(dot(u_row0_turn, fromPivot), dot(u_row1_turn, fromPivot), dot(u_row2_turn, fromPivot)) + u_shift;
  }

  // A node of the line, given by its place across and how far along the line it lies from the black hole
  vec3 lineNode (vec2 across, float along) {
    float axis = a_latticeLine.w;
    vec3 offset = axis < 0.5 ? vec3(along, across) : axis < 1.5 ? vec3(across.x, along, across.y) : vec3(across, along);
    return u_hole_at + offset;
  }

  // Where a point in the camera's space lands in the layer, at the camera's zoom
  vec2 onLayer (vec3 point) {
    vec2 screen = u_vanish + point.xy * u_row0_focal / point.z;
    return u_zoom_centre + (screen - u_zoom_centre) * u_zoom_zoom;
  }

  void main () {
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_color = vec4(0.0);

    // The lines stay where they are in the scene while the black hole moves through them
    float axis = a_latticeLine.w;
    vec2 anchor = axis < 0.5 ? u_anchor_past.yz : axis < 1.5 ? u_anchor_past.xz : u_anchor_past.xy;
    vec2 across = (a_latticeLine.xy - anchor) * u_lattice_cell;
    // Pieces are short near the black hole, where the lines bend, and long far from it
    float start = a_latticeLine.z / SEGMENTS * 2.0 - 1.0;
    float stop = (a_latticeLine.z + 1.0) / SEGMENTS * 2.0 - 1.0;
    vec3 firstNode = lineNode(across, sign(start) * start * start * u_lattice_reach);
    vec3 lastNode = lineNode(across, sign(stop) * stop * stop * u_lattice_reach);
    // The lattice is a ball around the hole: it fades out toward the end of its reach
    float lit = 1.0 - smoothstep(u_fade_from, u_lattice_reach, length(0.5 * (firstNode + lastNode) - u_hole_at));
    vec3 first = seen(bent(firstNode));
    vec3 last = seen(bent(lastNode));
    float nearest = min(first.z, last.z);
    if (lit <= 0.0 || nearest < u_fade_gone) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    // Each end takes its side of the holes, and the piece runs from the one share to the other. The lattice
    // is a diagram of space, bent by its own law (bent), so the holes' rays do not move it (Ray Image)
    vec2 startPx = onLayer(first);
    vec2 delta = onLayer(last) - startPx;
    v_front = a_position.x < 0.0 ? sideOf(first.z, startPx, 0.0).x : sideOf(last.z, startPx + delta, 0.0).x;
    v_cut = vec2(0.0);
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    // Lines thinner than a pixel are drawn one pixel wide and dimmed by the area they would cover
    float width = u_lattice_width;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    float along = mix(-extent, len + extent, a_position.x * 0.5 + 0.5);
    float acrossPiece = a_position.y * extent;
    vec2 pixel = startPx + direction * along + normal * acrossPiece;
    float targetArea = len * width + PI * width * width * 0.25;
    float drawnArea = len * drawWidth + PI * (halfWidth * halfWidth + 1.0 / 12.0);

    // Near the camera the lines fade out; far behind the point it circles they dim with distance
    float shown = lit * smoothstep(u_fade_gone, u_row2_near, nearest) * clamp(u_row1_pivot / nearest, u_fade_farthest, 1.0);
    v_ends = vec2(along, len - along);
    v_across = acrossPiece;
    v_halfWidth = halfWidth;
    v_color = vec4(u_color_light, min(shown * targetArea / drawnArea, 1.0));
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, 0.0, 1.0);
  }
`

// A flow (flows.ts): every particle is placed from its own four numbers and the flow's clock, and its trail
// is the stretch of the same path it has just come along, in pieces. Nothing about a particle is kept from
// one frame to the next
export const flowVertexShaderSource = MODERN_VERTEX + `
  attribute vec3 a_flowCorner;  // x: 0 at the piece's newer end, 1 at its older; y: the side; z: the piece, from the particle back
  attribute vec4 a_flowSeed;    // the particle's own numbers, 0 to 1: when in a life, where round the hole, where across the band, how bright

  uniform vec2 u_resolution;    // drawing buffer size in device pixels
${declareRows(FLOW_ROWS)}
  uniform vec2 u_flowFrom;      // 3D: the black hole's place from the vanishing point, device pixels
${RIDE_GLSL}${SIDE_GLSL}
  varying vec2 v_ends;
  varying float v_across;
  varying float v_halfWidth;
  varying vec4 v_color;

  const float PI = 3.14159265359;
  const float PIECES = ${FLOW_SEGMENTS}.0;

  // A point of the flow, in device pixels from the black hole along its own three directions, where the
  // camera draws it, and how far from the camera it lies as a share of the black hole's distance (1 in the
  // flat mode, which sees it straight on). Each point is seen in its own perspective, the hole standing off
  // the line of sight by its place from the vanishing point
  vec3 seen (vec3 point) {
    vec3 turned = u_turnX_to * point.x + u_turnY_to * point.y + u_turnZ_to * point.z;
    float away = 1.0;
    vec2 at = turned.xy;
    if (u_turnX_focal > 0.0) {
      float depth = u_turnY_depth + turned.z;
      away = depth / u_turnY_depth;
      at = (turned.xy * u_turnX_focal - u_flowFrom * turned.z) / max(depth, 1.0);
    }
    return vec3(u_place_hole + at, away);
  }

  // Where a particle stands at an age of 0 to 1 of its life, in device pixels from the black hole: in its
  // flow's plane, then above it. "band" is its place across the band, as a multiple of the band's middle,
  // "turn" the angle it appeared at, "lift" its own share of the disc's height and the phase of its orbit's tip.
  // Its radius to the fall's power p runs evenly from the first radius to the last (1.5 is a fall from rest),
  // and it turns at a rate of radius^-q (1.5 is Kepler's), whose sum along that fall is a power of the fall's
  // own steps, ((1 + x)^k - 1) / k with k = 1 - q / p, and a logarithm where k is 0. A thick disc is made of
  // orbits each tipped a little, so the height swings with the turn; it is the thickness's share of the radius
  // at the first radius and grows past there as the radius to the flare's power
  vec3 placeAt (float age, float band, float turn, vec2 lift) {
    float fallen = mix(u_path_from, u_path_to, age);
    float x = (u_path_to - u_path_from) * age / u_path_from;
    float k = u_law_ratio;
    float mean = abs(x) < 0.001 ? 1.0 + 0.5 * (k - 1.0) * x
      : abs(k) < 0.001 ? log(1.0 + x) / x
      : (pow(1.0 + x, k) - 1.0) / (k * x);
    float angle = turn + u_path_wound * age * mean * pow(band, -u_law_turn);
    float share = band * pow(fallen, u_law_fall);
    float radius = share * u_place_unit;
    float height = u_shape_height * lift.x * radius;
    if (u_shape_grow != 1.0) height *= pow(share * u_law_first, u_shape_grow - 1.0);
    // The screen's y runs down, so a positive swirl turns anticlockwise to the eye
    return vec3(radius * cos(angle), -radius * sin(angle), height * sin(angle + lift.y));
  }

  // A particle appears over the first share of its life and leaves over the last
  float present (float age) {
    return smoothstep(0.0, u_draw_appear, age) * (1.0 - smoothstep(1.0 - u_draw_leave, 1.0, age));
  }

  void main () {
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_color = vec4(0.0);

    // Which life the particle is in and how far into it; every life starts at another place
    float turns = u_age_phase + a_flowSeed.x;
    float life = floor(turns);
    float age = turns - life;
    float lives = u_age_lives + life;
    float turn = 2.0 * PI * fract(a_flowSeed.y + lives * 0.6180340);
    float band = max(1.0 + (fract(a_flowSeed.z + lives * 0.7548777) - 0.5) * u_path_spread, 0.05);
    if (u_arms_count > 0.5) {
      // Born on one of the arms, spread over its share of the gap to the next; the fall and the turn then
      // carry every particle born there along one streamline, so each arm is drawn as the spiral the flow's
      // own path winds. The arms stand still while the matter runs along them
      float arm = floor(fract(a_flowSeed.y * 7.0 + lives * 0.3819660) * u_arms_count);
      float across = fract(a_flowSeed.y + lives * 0.6180340) - 0.5;
      // An arm with a pitch is a logarithmic spiral: born farther out, born turned back by its wind
      turn = 2.0 * PI * (arm + across * u_arms_width) / u_arms_count + u_arms_turn + u_arms_wind * log(band);
    }
    // Its share of the disc's height and its orbit's phase, drawn from its own numbers anew every life, or
    // once for good: the share evenly from 0 to the whole, bent by the draw's power and blended toward a
    // bell (the heights of orbits whose tips follow a Rayleigh law fall as a Gaussian, about half the
    // thickness wide), the phase over the share of a turn Phase Spread gives
    float drawn = lives * u_draw_anew;
    vec2 lift = vec2(
      fract(a_flowSeed.w * 13.0 + a_flowSeed.z * 7.0 + drawn * 0.4142136),
      2.0 * PI * u_draw_phase * fract(a_flowSeed.y * 11.0 + a_flowSeed.w * 5.0 + drawn * 0.2360680));
    float even = pow(max(lift.x, 0.000001), u_shape_bend);
    lift.x = u_shape_bell > 0.0 ? mix(even, 0.5 * sqrt(-2.0 * log(max(1.0 - lift.x, 0.0001))), u_shape_bell) : even;

    // The piece runs from where the particle was to where it was a little later; before its birth it was nowhere
    float newer = max(age - a_flowCorner.z * u_age_piece, 0.0);
    float older = max(age - (a_flowCorner.z + 1.0) * u_age_piece, 0.0);
    // The trail dims toward its tail as a power of what is left of it (the square by default), so the
    // particle itself stands out
    float leftNewer = 1.0 - a_flowCorner.z / PIECES;
    float leftOlder = 1.0 - (a_flowCorner.z + 1.0) / PIECES;
    float lightNewer = present(newer) * pow(max(leftNewer, 0.000001), u_style_trail);
    float lightOlder = present(older) * pow(max(leftOlder, 0.000001), u_style_trail);
    if (lightNewer <= 0.0 || u_turnY_depth < 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    // A stroke that comes near the camera fades out and is gone before it would cross the whole frame
    vec3 placeOlder = placeAt(older, band, turn, lift);
    vec3 placeNewer = placeAt(newer, band, turn, lift);
    vec3 from = seen(placeOlder);
    vec3 to = seen(placeNewer);
    float nearest = min(from.z, to.z);
    // How far each end stands, as a share of the black hole's distance, which its side is told by
    float awayOlder = from.z;
    float awayNewer = to.z;
    // What is laid on the sheet is drawn on a diagram's surface, where the holes' rays do not move it
    float imaged = 1.0;
    if (u_ride_share > 0.0) {
      // Particles on Sheet: a particle of the flow is laid from its place in the scene, its tilt and its
      // height in the disc with it, as one of the field is: dropped onto the equator, ridden by its height
      vec3 olderIn = vec3(dot(u_inPlaneU_step, placeOlder), dot(u_inPlaneV_step, placeOlder), dot(u_inPlaneH_step, placeOlder)) +
        vec3(u_inPlaneU_centre, u_inPlaneV_centre, u_inPlaneH_centre);
      vec3 newerIn = vec3(dot(u_inPlaneU_step, placeNewer), dot(u_inPlaneV_step, placeNewer), dot(u_inPlaneH_step, placeNewer)) +
        vec3(u_inPlaneU_centre, u_inPlaneV_centre, u_inPlaneH_centre);
      float shareOlder = rideShare(olderIn.z);
      float shareNewer = rideShare(newerIn.z);
      if (shareOlder + shareNewer > 0.0) {
        imaged = 0.0;
        vec3 laidFrom = underneath(olderIn.xy);
        vec3 laidTo = underneath(newerIn.xy);
        // An end nearer than the sheet camera's near plane is cut back to it, the stroke with it
        float cut = rideCut(laidFrom, laidTo);
        if (cut < 0.0) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          return;
        }
        if (cut > 0.0) {
          if (laidFrom.z < laidTo.z) {
            laidFrom = mix(laidFrom, laidTo, cut);
            from = mix(from, to, cut);
            shareOlder = mix(shareOlder, shareNewer, cut);
          } else {
            laidTo = mix(laidFrom, laidTo, cut);
            to = mix(from, to, cut);
            shareNewer = mix(shareOlder, shareNewer, cut);
          }
        }
        // Distances from the camera in CSS pixels; the flat mode sees the flow straight on, at no depth
        float holeAway = u_turnX_focal > 0.0 ? u_turnY_depth / u_turnZ_ratio : 1.0;
        float fromAway = from.z * holeAway;
        float toAway = to.z * holeAway;
        from.xy = laidOn(from.xy / u_turnZ_ratio, fromAway, laidFrom, shareOlder) * u_turnZ_ratio;
        to.xy = laidOn(to.xy / u_turnZ_ratio, toAway, laidTo, shareNewer) * u_turnZ_ratio;
        float laidOlder = mix(fromAway, mix(fromAway, laidFrom.z, u_ride_shared), shareOlder) / holeAway;
        float laidNewer = mix(toAway, mix(toAway, laidTo.z, u_ride_shared), shareNewer) / holeAway;
        nearest = min(laidOlder, laidNewer);
        awayOlder = laidOlder;
        awayNewer = laidNewer;
      }
    }
    if (nearest <= u_style_fadeTo) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // The camera's zoom is applied to the stroke itself, so it is drawn anew at its larger size
    vec2 start = u_zoom_centre + (from.xy - u_zoom_centre) * u_zoom_zoom;
    vec2 finish = u_zoom_centre + (to.xy - u_zoom_centre) * u_zoom_zoom;
    // A particle goes wholly to one side, past a share of its own, as the field's do, each end of its stroke
    // by its own depth, and each end is drawn where the holes' rays show it (Ray Image)
    float own = fract(a_flowSeed.w * 29.0 + a_flowSeed.x * 17.0);
    vec3 sideOlder = sideOf(awayOlder, start, imaged);
    vec3 sideNewer = sideOf(awayNewer, finish, imaged);
    if (tornBy(sideOlder, sideNewer)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float frontOlder = sideOlder.x > own ? 1.0 : 0.0;
    float frontNewer = sideNewer.x > own ? 1.0 : 0.0;
    start += sideOlder.yz;
    vec2 delta = finish + sideNewer.yz - start;
    v_cut = vec2(0.0);
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    // Lines thinner than a pixel are drawn one pixel wide and dimmed by the area they would cover
    float width = u_place_width * u_zoom_zoom;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    float toNewer = 1.0 - a_flowCorner.x;
    v_front = mix(frontOlder, frontNewer, toNewer);
    float along = mix(-extent, len + extent, toNewer);
    float across = a_flowCorner.y * extent;
    vec2 pixel = start + direction * along + normal * across;
    float targetArea = len * width + PI * width * width * 0.25;
    float drawnArea = len * drawWidth + PI * (halfWidth * halfWidth + 1.0 / 12.0);

    float light = u_light_brightness * mix(u_style_dimmest, 1.0, a_flowSeed.w) * mix(lightOlder, lightNewer, toNewer) * smoothstep(u_style_fadeTo, u_style_fadeFrom, nearest);
    v_ends = vec2(along, len - along);
    v_across = across;
    v_halfWidth = halfWidth;
    v_color = vec4(u_light_colour, min(light * targetArea / drawnArea, 1.0));
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, 0.0, 1.0);
  }
`
