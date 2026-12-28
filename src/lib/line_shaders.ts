// The line programs: the orbiting stars' traces, the space lattice and the flows, drawn anew each frame
// into the layers of lines, each end of a piece on its side of the holes (SIDE_GLSL). Their fragment
// shader is a line's (lineFragmentShaderSource in stroke_shaders.ts), kept as the brighter of two

import { LATTICE_SEGMENTS } from './space_lattice'
import {
  CUT_TEXELS, FLOW_LOOKUP_HEIGHT, FLOW_LOOKUP_ROWS, FLOW_LOOKUP_WIDTH, FLOW_SCAN_RADIX, FLOW_SEGMENTS, LEFT_TEXELS, LOOKUP_HALVINGS, MOST_SLICES, PATH_TEXELS, PIECE_SLICES,
  RECORDS_ACROSS, RECORDS_FROM, STRETCH_TEXELS
} from './flows'
import { BEHIND_GLSL } from './behind_glsl'
import { DENT_GLSL, RIDE_GLSL } from './sheet_glsl'
import { MODERN_VERTEX, STROKE_REACH } from './stroke_shaders'
import { declareRows, heldText, type UniformRows } from './uniform_rows'
import { MOTION_EYE_ROWS, MOTION_PLACE_GLSL, MOTION_ROWS } from './camera_motion'
import { SHIFT_GLSL } from './shift_light'
import { MOTION_LIGHT_GLSL } from './step_light'
import { DISC_HEAT_GLSL, DISC_SHIFT_GLSL } from './disc_glsl'
import { discHeatPeak } from './disc_heat'
import { CLOSEST_CAMERA } from './lens_trace'
import { LIGHT_TIME_GLSL } from './light_time'
import { LIGHT_DELAY_GLSL } from './step_retarded'
import { ORDER_GLSL } from './system_light'
import { LAST_ORBIT, LEAST_CLIMB, SHADOW_RADII } from './units'

// The traces' packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const ORBIT_ROWS = {
  // The camera: the point its zoom leaves in place (device pixels), the zoom
  zoom: ['centre.x', 'centre.y', 'zoom', ''],
  // The black hole (device pixels), device pixels in a Schwarzschild radius, line width in device pixels
  orbit: ['hole.x', 'hole.y', 'unit', 'width'],
  // Where the camera turns the scene's x axis, and its focal length in device pixels
  turnX: ['to.x', 'to.y', 'to.z', 'focal'],
  // Where it turns the scene's y axis, and the black hole's distance in device pixels (below 0: behind the
  // camera, not drawn)
  turnY: ['to.x', 'to.y', 'to.z', 'depth'],
  // A star's light shifted (docs/scene/light.md, "One shift of light"): Particle Doppler, Redshift, Beaming,
  // and the doublings all light reaches the camera bluer by for its own climb out of the holes' wells
  light: ['doppler', 'redshift', 'beam', 'climb'],
  // The colour a star of the palette turns toward as its light comes bluer (the photon ring's Approaching
  // Side), and Doppler Tint, its turn per doubling
  toward: ['colour.r', 'colour.g', 'colour.b', 'tint'],
  // The colour it turns toward as its light comes redder (Receding Side), and the doublings growing space
  // stretches its light by for each device pixel of the straight line from it to the camera (grownPerPixel of
  // shift_light.ts, E9; 0 with no growth)
  away: ['colour.r', 'colour.g', 'colour.b', 'growth'],
  // The main hole's spin as the stars move round it (stepOrbiters), which Kerr's ray of each image takes (F40;
  // starKerr): its unit axis in the scene's axes, turned round where the stars' time runs backwards, and chi (0:
  // none, the hole spins not or turns no space)
  starSpin: ['axis.x', 'axis.y', 'axis.z', 'chi'],
  // The second hole's spin as the stars move round it (stepOrbiters' own, kerrSeen of its observer who turns with
  // space), which Kerr's ray of each of its images takes (starKerr): the same way, none without a second hole
  starSecond: ['axis.x', 'axis.y', 'axis.z', 'chi'],
  // A pair's holes for the stars beside them (turnedOrbit), in the camera's frame, device pixels at its focal length: how
  // far from where the frame has it the main one is drawn, and how far its own space reaches (0: no pair)
  mainOff: ['to.x', 'to.y', 'to.z', 'reach'],
  // the second one's
  secondOff: ['to.x', 'to.y', 'to.z', 'reach'],
  // and where the second stands from the main one
  secondAt: ['to.x', 'to.y', 'to.z', '']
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
  // Where the camera turns the flow's own x axis, and its focal length in device pixels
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
  // distance a stroke starts to fade at and is gone at
  style: ['dimmest', 'trail', 'fadeFrom', 'fadeTo'],
  // The radii matter appears and leaves at, each to the fall's power; the band's width as a share of the
  // first; radians turned at the first radius in a life
  path: ['from', 'to', 'spread', 'wound'],
  // Spiral arms: how many a particle is born on (0 = anywhere), the share of the gap between two the births
  // spread over, radians the first stands at, radians an arm turns by over an e-fold of radius
  arms: ['count', 'width', 'turn', 'wind'],
  // Gravity Pace's path (layPath in flows.ts): the share of a particle's place it gives (0: none, no table read), the
  // row of the table its radius row stands in (its time row the next), the seconds a life spans along it, which way
  // it runs (1 in, -1 out, 0 a ring on its circles)
  pace: ['share', 'row', 'span', 'way'],
  // Its reach: the logs of its farthest and nearest radii in the flow's radii, the seconds from the one to the
  // other, and the seconds the time row's evenly spaced logarithms rest on
  track: ['far', 'near', 'end', 'rest'],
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
  inPlaneH: ['step.x', 'step.y', 'step.z', 'centre'],
  // Its light shifted as the traced disc's gas is (docs/scene/light.md, "One shift of light"): device pixels in
  // the Schwarzschild radius of the hole it turns about (0: not shifted, as on the traced disc's map, which the
  // composite shifts), Disc Doppler, Disc Tint, and the doublings all light reaches the camera bluer by for its
  // own climb out of the holes' wells
  shift: ['unit', 'doppler', 'tint', 'climb'],
  // Disc Heat, Disc Temperature, what a heat's colour is multiplied by (heatScale of shift_light.ts), Beaming
  heat: ['share', 'kelvin', 'scale', 'beam'],
  // Round a spinning hole its gas as the traced disc's (flowLight): the spin a / M of the equator's disc whose
  // last stable orbit is that of the flow's tilt round the hole it turns about, signed by the way the flow turns
  // (discSpin of disc_heat.ts; 0 round a hole that does not spin, which keeps Schwarzschild's text), that orbit
  // in Schwarzschild radii, and the log2 of its hottest ring's flux (discHeatPeak), as the traced disc's u_discOrbit;
  // 1 while the hole it turns about is the second (flowHoleKerr), 0 the main one
  orbit: ['spin', 'last', 'peak', 'second'],
  // The hole it turns about in a pair (flowBeside): how fast it moved when its light left it, in light's speed in the
  // camera's frame, and log2 of that motion's gamma
  carried: ['to.x', 'to.y', 'to.z', 'slow'],
  // and the other hole: where it stands from this one in the same frame, and its Schwarzschild radius, device pixels at the
  // focal length (0: none)
  beside: ['to.x', 'to.y', 'to.z', 'size'],
  // The colour its light turns toward as it comes bluer (the photon ring's Approaching Side)
  toward: ['colour.r', 'colour.g', 'colour.b'],
  // The colour it turns toward as it comes redder (Receding Side), and the doublings growing space stretches
  // its light by for each device pixel of the straight line from it to the camera (grownPerPixel of
  // shift_light.ts, E9; 0 with no growth and on the traced disc's map, which the composite stretches)
  away: ['colour.r', 'colour.g', 'colour.b', 'growth'],
  // Each end drawn where its particle stood when the light of its image left it (F4, seenEnd): the speed of light a
  // life in the measure the ends are timed in (as strokes the flow's centre's distance from the camera, on the traced
  // disc's map a Schwarzschild radius; 0: none), the lives every body's light shares (from the pivot's depth straight
  // ahead), on the map the image whose crossing it is drawn for (0 the primary, 1 the second, 2 the third) and the
  // lens's camera's distance from the hole in Schwarzschild radii
  delay: ['light', 'shared', 'order', 'camera'],
  // On the traced disc's map, the flow's own three directions in the camera's frame (right, down, ahead): its x and the
  // Schwarzschild radii in a texel of the map, its y and the growth H r_s / c of the camera that moves with it (F41, 0
  // for the static camera), the way its plane faces
  mapX: ['to.x', 'to.y', 'to.z', 'unit'],
  mapY: ['to.x', 'to.y', 'to.z', 'growth'],
  mapZ: ['to.x', 'to.y', 'to.z']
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
  // Front Curve; while the main hole spins the row of the outlines' texture its outline lies in (0 round: the
  // step's spinShape, shadowToward of behind_glsl.ts), its axis's turn on the picture
  sideShape: ['curve', 'spins', 'spinTurn'],
  // The second hole's outline the same way
  sideSecondShape: ['spins', 'spinTurn'],
  // How the rays of the other hole of a pair show the space about the main hole, and about the second (besideMoved of
  // behind_glsl.ts), and how far either side of their middles they are read
  sideBent: ['middle', 'level', 'slope', 'curve'],
  sideSecondBent: ['middle', 'level', 'slope', 'curve'],
  sideBentRoom: ['main', 'second'],
  // The camera the lines' images are seen by (BEHIND_GLSL's imageMass and imageGrowth): round a lone still hole in a
  // growing space the one that moves with the growth (F41), the hole's mass over the one Size gives and its growth H
  // r_s / c, the step's lensMass and lensGrowth; 1 and 0, the static camera, otherwise
  sideLens: ['mass', 'growth'],
  // Each hole's spin as Kerr's rays of its images take them (F40; sideKerr): its unit axis in the camera's frame and
  // chi, none at Gravity 0 or for a hole that does not spin, as the field's step takes it (holeKerr; seenSpin of
  // camera_pose.ts): the main hole's
  sideMainSpin: ['axis.x', 'axis.y', 'axis.z', 'chi'],
  // The second's the same way
  sideSecondSpin: ['axis.x', 'axis.y', 'axis.z', 'chi']
} as const satisfies UniformRows

// The line shaders take the side of each end of a piece: the composite pass lays the front layer over the
// holes unbent and reads the other through the lens. One draw writes both (the line fragment shader),
// a piece in the band behind the hole into both at their shares, which run from the one end's to the
// other's along it, so a piece that crosses the boundary passes from one layer into the other where it does.
// What the holes' rays move (Ray Image: the orbits' traces, the flows) is drawn at both its images, the
// second in a draw of its own (u_second), each as the rays carry the line there: its ends where they show
// them (pieceImage), its width and its round ends through their map beside each end (pieceCorner). All of it
// comes in brighter by the camera's own climb out of the holes' wells, as every light does (u_seen)
// The most slices a piece is cut into where its image sweeps round a hole (pieceSlice), and the most a slice
// turns round the hole's centre, a twenty-fourth of a turn: the straight slice of an arc that turns that far
// stands off the arc by 0.86% of its distance from the centre at most, under a pixel of an arc 116 px out.
// A trail given fewer than its pieces ask cuts each first in PIECE_SLICES (shareSlices). slicesAsked is the
// slices a turn asks
const SLICES_GLSL = `
  const float MOST_SLICES = ${MOST_SLICES}.0;
  const float PIECE_SLICES = ${PIECE_SLICES}.0;
  const float SLICE_TURN = ${(2 * Math.PI / 24).toFixed(8)};

  float slicesAsked (float turn) {
    return clamp(ceil(turn / SLICE_TURN), 1.0, MOST_SLICES);
  }
`

const SIDE_GLSL = `${declareRows(SIDE_ROWS)}
  uniform float u_second;     // 1 while the draw is of the pieces' second images, the rays the other way round a hole (Ray Image)
  uniform float u_seen;       // the share of a line's light, in the screen's numbers, the camera's own climb out of the holes' wells gives all it sees (sendSides)
  uniform float u_order;      // the nearest the camera sees, in the measure of a hole's distance, while a star system's bodies are drawn, whose depth the lines are then laid under (system_pass.ts); 0 while none is
  varying float v_front;      // the share of a piece drawn in front of the holes, the rest seen through the lens
  varying vec2 v_cut;         // where a particle's stroke crosses the boundary (the field's alone; none here)
  // A sector of a piece's image round a hole's ring (roundCuts), which the fragment shader carries back through the
  // rays (roundCover of stroke_shaders.ts): the piece's two ends from the hole's centre on the picture before the rays
  // move it, and at two places of it how far it stands from the centre, where its image does (below 0 the second
  // image's, on the far side), how far the place moves for a step of the image and its share of the piece. A step of
  // 0 is a piece drawn as the quad of its own capsule (pieceCorner); of one laid on the sheet the first then holds the
  // two holes' centres in the layer and the last, in z and w, the radius each hides it within, 0 for one that does not.
  // The four corners of a quad work out the same twelve numbers, so they are varyings as any other, never flat: Chrome
  // on Direct3D 11 draws a program with a flat one at 1.6 times the stars' time and 1.9 times a flow's
  varying vec4 v_roundPath;
  varying vec4 v_roundFirst;
  varying vec4 v_roundLast;
${SLICES_GLSL}
${BEHIND_GLSL}
  // The camera the images are seen by, BEHIND_GLSL's: the field's (u_sideLens), the static one where a program is
  // sent none
  void sideCamera () {
    imageMass = u_sideLens_mass > 0.0 ? u_sideLens_mass : 1.0;
    imageGrowth = u_sideLens_growth;
    imagePaired = u_sideMain_radius > 0.0 && u_sideSecond_radius > 0.0 ? 1.0 : 0.0;
  }

  // The spin of hole "which" (0 the main, 1 the second) as Kerr's rays of its images take it, its own (sideMainSpin,
  // sideSecondSpin): its unit axis in the camera's frame and chi, none for a hole that does not spin
  vec4 sideKerr (int which) {
    return which == 0 ? vec4(u_sideMainSpin_axis, u_sideMainSpin_chi) : vec4(u_sideSecondSpin_axis, u_sideSecondSpin_chi);
  }

  // Each hole's outline as shadowToward reads it (BEHIND_GLSL): the main hole's (xy), the second's (zw)
  vec4 sideOutlines () {
    return vec4(u_sideShape_spins, u_sideShape_spinTurn, u_sideSecondShape_spins, u_sideSecondShape_spinTurn);
  }

  // The share of an end of a piece "away" from the camera, landing at "at" in the layer, that is drawn in
  // front of the holes
  float frontShare (float away, vec2 at) {
    if (u_side_on <= 0.0) return 0.0;
    return 1.0 - behindShare(away, at, u_sideMain, u_sideSecond, vec4(u_side_depth, u_side_reach, u_side_letGo, u_sideShape_curve), sideOutlines());
  }

${ORDER_GLSL}
  // Where a place of a line "away" from the camera, landing at "at" in the layer, stands among the bodies of a star
  // system on its ray (ORDER_GLSL), as the depth buffer takes it: 0 while none is drawn
  float lineOrder (float away, vec2 at) {
    if (u_order <= 0.0) return 0.0;
    if (u_second <= 0.0) return rayOrder(away, u_order);
    vec3 eye = vec3(u_sideEye_vanish, u_sideEye_focal);
    vec4 hole = imagedBy(at, away, u_sideMain, u_sideSecond, eye) == 0 ? u_sideMain : u_sideSecond;
    return roundOrder(fromHole(at, away, hole, eye).xyz, vec3((hole.xy - eye.xy) * (hole.w / eye.z), hole.w));
  }

  // The way from a hole's centre to a place "stands" from it on the picture, the way imageShift moves it along
  vec2 wayFrom (vec2 stands) {
    float offset = length(stands);
    return offset > 0.0001 ? stands / offset : vec2(1.0, 0.0);
  }

  // A way on the picture turned by an angle
  vec2 turnedBy (vec2 way, float angle) {
    float c = cos(angle);
    float s = sin(angle);
    return vec2(way.x * c - way.y * s, way.x * s + way.y * c);
  }

  // How far round a hole's centre the way to one place turns to the way to another, less than half a turn
  float turnBetween (vec2 first, vec2 last) {
    return atan(first.x * last.y - first.y * last.x, dot(first, last));
  }

  // The way from the hole's centre one side of a sector stands (roundSlice): its first for "toLast" 0, its last for 1
  vec2 roundWay (vec4 sector, float toLast) {
    return turnedBy(sector.xy, (toLast * 2.0 - 1.0) * sector.z);
  }

  // A piece of a line at one of its images (Ray Image; docs/scene/front.md, "The image"): in "moved" the way
  // the holes' rays move its two ends (xy the first's, zw the last's), "from" and "to" on the picture, "away"
  // from the camera (x the first's, y the last's), and in "shape" the rays' map of the picture beside the end
  // this corner of its quad stands at ("own": 0 the first, 1 the last): where a step of one pixel along the
  // picture's x from that end is seen (xy), and one along its y (zw). The map is the image's two stretches,
  // whose product is the light the image holds as a multiple of the line's own (imageGain): along the line
  // from the hole's centre, how far the image moves for a step of the end outward, at the end itself
  // (imageShift's stretch), and across it, the image's distance from the centre over the end's, which grows
  // without end as the end nears the centre: a line that passes so near is drawn in sectors, which read no such map
  // (roundCuts); the other hole's two past them (mappedBeside). The second image stands on the far side of the centre, so its map turns the picture round.
  // The primary image is moved by every hole, Ray Image's share "image" of the way, its map that share of the
  // way from none. The second ("other") is the ray the other way round the hole the piece's last end stands
  // nearer in that hole's own radii (imagedBy), as a particle's is (stroke in step_stroke.ts). Comes back the
  // share of its light the image is drawn with: 1 the primary's, Ray Image's share the second's, 0 for one
  // not drawn: a piece the rays tear (rayTorn, the second image's from the centre as it is seen there), a
  // second image where Ray Image draws none. In "ray" the way the light of this corner's end leaves it along
  // the image's own ray (xyz, the camera's frame: imageShift's "leaving") and the share of its shift taken
  // along it (w: Ray Image's share for the primary, the whole for the second, 0 for none solved), as the
  // field's stroke takes a particle's (rayShift in step_stroke.ts). Round a spinning hole the ray of its image is
  // Kerr's, as the observer who turns with space sees it (kerrLeaving, F40), round the hole whose image it is, the
  // main one or the second, as the field's stroke takes it (holeKerr): "kerr" the main hole's spin, "secondKerr" the
  // second's (each its unit axis in the camera's frame and chi, none for a hole that does not spin)
  // Every solve is one call in one loop, so the card's compiler writes imageShift out once
  // (docs/step_cost.md, "Kerr's law written out once"): each end by each hole that images it, this
  // corner's end by the hole whose image it is with its stretch. The ends are solved with no seed, so two
  // pieces of a line meet at one place.
  // For a sector of a piece's image round the ring ("sector", roundSlice; its last number 0 for none) both ends come
  // with their stretch by the hole the sector is cut round: "maps" is how far each end's image stands from that
  // hole's centre along the end's own way from it (below 0 the second image's) and the image's stretch there, the
  // first end's, then the last's, and "ray" is turned round the centre to the way this corner stands (roundWay), as
  // the light of each part of the ring leaves the body toward that part. Nothing of a sector is torn
  float pieceImage (vec2 from, vec2 to, vec2 away, float own, bool other, float image, vec4 main, vec4 second, vec3 eye, vec4 spin, vec4 kerr, vec4 secondKerr, vec4 sector, out vec4 moved, out vec4 shape, out vec4 ray, out vec4 maps) {
    moved = vec4(0.0);
    shape = vec4(1.0, 0.0, 0.0, 1.0);
    ray = vec4(0.0);
    maps = vec4(0.0);
    float near = rayNear(main, second, image);
    if (near <= 0.0) return other ? 0.0 : 1.0;
    bool sectored = sector.w > 0.5;
    int which = sectored ? int(sector.w - 0.5) : imagedBy(to, away.y, main, second, eye);
    vec4 hole = which == 0 ? main : second;
    bool last = own > 0.5;
    vec2 end = last ? to : from;
    vec2 across = end - hole.xy;
    float offset = length(across);
    vec2 outward = offset > 0.0001 ? across / offset : vec2(1.0, 0.0);
    // Its own hole's rays first; the other's see the place where those show it, beside its own hole (ownSpace)
    vec4 besideHole = which == 0 ? second : main;
    int holes = other || besideHole.z <= 0.0 ? 1 : 2;
    int solves = 2 * holes;
    vec2 ownMove = vec2(0.0);
    float ownStretch = 1.0;
    vec2 beyond = vec2(1.0);
    vec2 beyondWay = vec2(1.0, 0.0);
    for (int k = 0; k < solves; k++) {
      int by = k > 1 ? 1 - which : which;
      bool atLast = k != 2 * (k / 2);
      bool mapped = by == which && atLast == last;
      bool stretched = by != which && atLast == last;
      bool solved = mapped || stretched || (sectored && by == which);
      float seed = 0.0;
      float stretch;
      // The way the light leaves the line
      vec3 leaving;
      vec2 stood = atLast ? to : from;
      float deep = atLast ? away.y : away.x;
      vec2 at = stood;
      if (by != which) {
        vec2 past = ownSpace(fromHole(stood, deep, hole, eye).xyz, hole, besideHole, eye) * (atLast ? moved.zw : moved.xy);
        deep = imageAway(stood, past, deep, hole, eye);
        at += past;
      }
      vec2 move = imageShift(at, deep, by == 0 ? main : second, eye, by == 0 ? spin.xy : spin.zw, other, seed, solved, stretch, leaving);
      if (sectored && by == which) {
        // (off the middle of the picture the ring is an oval: the image stands along the sector's own way)
        vec2 stands = stood - hole.xy;
        vec2 way = wayFrom(stands);
        vec2 seen = vec2(dot(stands + move, way), stretch * imageSpread(seed));
        float turned = roundTo(seen.x, way, sector.xy, hole, eye);
        seen *= abs(seen.x) > 0.0001 ? turned / seen.x : 1.0;
        move = way * (seen.x - dot(stands, way));
        if (atLast) maps.zw = seen;
        else maps.xy = seen;
      }
      if (atLast) moved.zw += move;
      else moved.xy += move;
      if (mapped) {
        ownMove = move;
        // (the camera that moves with the growth sees the line as wide as Kottler's measure leaves it: imageSpread)
        ownStretch = stretch * imageSpread(seed);
        ray.xyz = leaving;
      }
      if (stretched) {
        vec2 stands = at - besideHole.xy;
        beyondWay = wayFrom(stands);
        beyond = vec2(stretch, length(stands + move) / max(length(stands), 0.5));
      }
    }
    // The second image lies along its hole's shadow, and is moved and stretched with it by the other hole's rays
    vec4 past = vec4(0.0);
    if (other && besideHole.z > 0.0) {
      vec4 bent = which == 0 ? u_sideBent : u_sideSecondBent;
      float room = which == 0 ? u_sideBentRoom_main : u_sideBentRoom_second;
      vec2 map;
      past.xy = besideMoved(from + moved.xy, besideHole, eye, bent, room, map);
      if (!last) beyond = map;
      past.zw = besideMoved(to + moved.zw, besideHole, eye, bent, room, map);
      if (last) beyond = map;
      beyondWay = wayFrom(end + ownMove - besideHole.xy);
    }
    vec4 spun = which == 0 ? kerr : secondKerr;
    if (sectored) {
      vec2 toward = roundWay(sector, own);
      vec2 stands = wayFrom(across);
      ray.xy = toward * dot(ray.xy, stands) + vec2(-toward.y, toward.x) * dot(ray.xy, vec2(-stands.y, stands.x));
      ownMove = toward * dot(ownMove, stands);
      end = hole.xy + toward * offset;
    }
    if (spun.w > 0.0) ray.xyz = kerrLeaving(end, last ? away.y : away.x, end + ownMove, hole, eye, spun, ray.xyz);
    if (sectored) {
      ray.w = other ? 1.0 : near;
      if (other) {
        moved += past;
        return near;
      }
      moved *= near;
      vec2 stood = vec2(length(from - hole.xy), length(to - hole.xy));
      maps = mix(vec4(stood.x, 1.0, stood.y, 1.0), maps, near);
      return 1.0;
    }
    // A step outward goes along the line from the centre by the image's stretch there; a step across the
    // line from the centre turns round it with the image
    vec2 radial = outward * ownStretch;
    float turned = dot(across + ownMove, outward) / max(offset, 0.0001);
    vec2 beside = vec2(-outward.y, outward.x);
    shape = vec4(radial * outward.x + turned * beside * beside.x, radial * outward.y + turned * beside * beside.y);
    if (besideHole.z > 0.0) shape = vec4(mappedBeside(shape.xy, beyondWay, beyond), mappedBeside(shape.zw, beyondWay, beyond));
    ray.w = other ? 1.0 : near;
    if (other) {
      bool torn = rayTorn(from + moved.xy - hole.xy, to + moved.zw - hole.xy, hole.z);
      moved += past;
      return torn ? 0.0 : near;
    }
    moved *= near;
    shape = mix(vec4(1.0, 0.0, 0.0, 1.0), shape, near);
    return rayTorn(moved.xy, moved.zw, max(main.z, second.z)) ? 0.0 : 1.0;
  }

  // A piece of a line whose image the holes' rays sweep round a ring (docs/scene/front.md, "The image"): the
  // image of a path is the curve of its points' images, each on the line from the hole's centre through the
  // point on the picture, so a piece is drawn in slices cut where its path turns round that centre, at even
  // turns, each within a twenty-fourth of a turn (SLICE_TURN) as far as the slices it is given reach; each
  // slice is then a piece between two points of the path, drawn as pieceImage draws one, and the slices meet
  // where their images do. pieceTurn says how far a piece's path turns round that centre where its image
  // sweeps, 0 where it does not: the centre is the hole's whose image the piece is (imagedBy); a primary image
  // sweeps only where the piece reaches the depth of the hole's shadow, what stands nearer barely moved, a
  // second image wherever it stands, and nothing does where Ray Image ("image", its share) moves nothing.
  // pieceSlice cuts slice "slice" of the slices "given" (below 0: as many as the turn asks, -"given" at most): "from", "to" and "away" come in as the piece's ends on the
  // picture and their distances from the camera, and go out as the slice's; "share" comes back how far along
  // the piece's own path each of the slice's ends lies (x the first's, y the last's: 0 at "from", 1 at "to").
  // The path is straight in the scene, so its picture is a straight line, along which one over the distance
  // from the camera runs evenly. Comes back false for a slice past "slices", and for all but the first where
  // nothing sweeps.
  // A piece, a flow's or a star's stretch, is given what its trail's share of the spares gives it (shareSlices)
  float pieceTurn (bool other, float image, vec4 main, vec4 second, vec3 eye, vec2 from, vec2 to, vec2 away) {
    if (rayNear(main, second, image) <= 0.0 || min(away.x, away.y) <= 0.0) return 0.0;
    vec4 hole = imagedBy(to, away.y, main, second, eye) == 0 ? main : second;
    vec2 first = from - hole.xy;
    vec2 last = to - hole.xy;
    bool swept = other || max(away.x, away.y) > hole.w * (1.0 - hole.z / eye.z);
    return swept ? abs(atan(first.x * last.y - first.y * last.x, dot(first, last))) : 0.0;
  }

  bool pieceSlice (float slice, float given, bool other, float image, vec4 main, vec4 second, vec3 eye, inout vec2 from, inout vec2 to, inout vec2 away, out vec2 share) {
    share = vec2(0.0, 1.0);
    if (rayNear(main, second, image) <= 0.0 || min(away.x, away.y) <= 0.0) return slice < 0.5;
    if (slice >= abs(given)) return false;
    vec4 hole = imagedBy(to, away.y, main, second, eye) == 0 ? main : second;
    vec2 first = from - hole.xy;
    vec2 last = to - hole.xy;
    float across = first.x * last.y - first.y * last.x;
    float turn = atan(across, dot(first, last));
    float slices = given;
    if (given < 0.0) {
      bool swept = other || max(away.x, away.y) > hole.w * (1.0 - hole.z / eye.z);
      slices = swept ? min(slicesAsked(abs(turn)), -given) : 1.0;
    }
    if (slice >= slices) return false;
    if (slices < 1.5) return true;
    // Where along the piece's picture the path stands at each end's turn round the centre from its first end,
    // its depth there and its share of the way; the piece's own ends are kept as they come, so the slices of
    // two pieces meet at one place
    vec2 path = to - from;
    vec2 at = vec2(slice, slice + 1.0) * (turn / slices);
    vec2 sine = sin(at);
    vec2 along = clamp(sine * dot(first, first) / (cos(at) * across - sine * dot(first, path)), 0.0, 1.0);
    vec2 depth = 1.0 / mix(vec2(1.0 / away.x), vec2(1.0 / away.y), along);
    vec2 reach = along * depth / away.y;
    if (slice + 1.0 < slices) {
      to = from + path * along.y;
      away.y = depth.y;
      share.y = reach.y;
    }
    if (slice > 0.5) {
      from += path * along.x;
      away.x = depth.x;
      share.x = reach.x;
    }
    return true;
  }

  // A line that passes a hole's centre on the picture nearer than its width takes to turn ROUND_FROM round it. Its
  // image is no straight strip there: the rays keep each point of the line on its way from the centre, so the width of
  // a line that runs at the centre lies round the ring, and one the centre lies under is the whole ring. Drawn as the
  // quad of a capsule (pieceCorner) that width stands off the ring along its tangent, spikes and flat wedges up to 0.58
  // of the ring's radius long. Such a piece is drawn in sectors of its image, each a quad over that part of the ring
  // whose pixels are carried back through the rays to the line itself (roundCover of stroke_shaders.ts), so the
  // image bends as the rays bend it. Under ROUND_FROM a strip laid straight stands off its arc by 0.21% of its
  // distance from the centre at most
  const float ROUND_FROM = 0.25 * SLICE_TURN;
  const float WHOLE_TURN = 6.2831853;

  // What a piece asks where its width goes round the ring: the slices of its path before the part that does (x), the
  // sectors of that part (y; 0 for a piece whose width does not) and the slices past it (z); in w the turn its width
  // takes past its path's, a whole turn or more where the centre lies under the line; and in "core" the shares of the
  // piece's picture the part lies between. The part reaches as far from the centre as the width turns ROUND_FROM, or
  // twice as far as the line passes it, so the path past it turns a twelfth of a turn at most and is cut as
  // pieceSlice cuts one, in two slices at most each side
  vec4 roundCuts (bool other, float image, vec4 main, vec4 second, vec3 eye, vec2 from, vec2 to, vec2 away, float width, out vec2 core) {
    core = vec2(0.0, 1.0);
    if (rayNear(main, second, image) <= 0.0 || min(away.x, away.y) <= 0.0) return vec4(0.0);
    vec4 hole = imagedBy(to, away.y, main, second, eye) == 0 ? main : second;
    if (!other && max(away.x, away.y) <= hole.w * (1.0 - hole.z / eye.z)) return vec4(0.0);
    vec2 first = from - hole.xy;
    vec2 path = to - from;
    float len = length(path);
    vec2 along = len > 0.0001 ? path / len : wayFrom(vec2(-first.y, first.x));
    // Where its first end stands along the line from the line's nearest place to the centre, and how far that is
    float start = dot(first, along);
    float beside = abs(first.x * along.y - first.y * along.x);
    float reach = 0.5 * width;
    float nearest = length(vec2(beside, max(max(start, -start - len), 0.0)));
    float window = reach / sin(ROUND_FROM);
    if (nearest >= window) return vec4(0.0);
    window = max(window, 2.0 * beside);
    float open = sqrt(max(window * window - beside * beside, 0.0));
    float lead = -open - start;
    float tail = start + len - open;
    if (lead > reach) core.x = lead / len;
    if (tail > reach) core.y = 1.0 - tail / len;
    vec2 coreFirst = first + path * core.x;
    vec2 coreLast = first + path * core.y;
    vec4 cuts = vec4(0.0);
    if (core.x > 0.0) cuts.x = min(slicesAsked(abs(turnBetween(first, coreFirst))), 2.0);
    if (core.y < 1.0) cuts.z = min(slicesAsked(abs(turnBetween(coreLast, first + path))), 2.0);
    // (with a pixel past its half width, over which its edge is blurred)
    cuts.w = nearest > reach + 1.0 ? 2.0 * asin((reach + 1.0) / nearest) : WHOLE_TURN;
    float turn = min(abs(turnBetween(coreFirst, coreLast)) + cuts.w, WHOLE_TURN);
    cuts.y = clamp(ceil(turn / SLICE_TURN - 0.0001), 1.0, MOST_SLICES - cuts.x - cuts.z);
    return cuts;
  }

  // The place "along" of the way from one end of a piece's picture to the other, its distance from the camera and its
  // share of the piece's path in the scene (as pieceSlice reads them)
  vec4 pieceAt (vec2 from, vec2 to, vec2 away, float along) {
    float depth = 1.0 / mix(1.0 / away.x, 1.0 / away.y, along);
    return vec4(mix(from, to, along), depth, along * depth / away.y);
  }

  // Slice "slice" of the slices "given" a piece is cut into whose width goes round the ring (roundCuts: "cuts",
  // "core"): the slices of its path either side of the part that does, drawn as pieceSlice's, and the sectors of that
  // part, even turns round the hole's centre. Given fewer than it asks the sectors
  // are wider, which costs pixels and not the image of a piece as short as a star's stretch, and given fewer than a
  // sector past the path's slices the whole piece is drawn in sectors.
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 23.12.2026: a sector solves the
  // rays at two places of its stretch of the line and reads between them (roundCover), and a trail past its flow's
  // spares (FLOW_SPARES, ORBIT_SPARES in flows.ts) is given fewer sectors than it asks. What it leaves out: the rays'
  // own bend between the two places, so a long piece's image is thicker or thinner along a way from the centre than
  // nature's. Where it stops holding, by a piece's length on the picture (4 to 30 px wide, from 29 r_s, against the
  // rays followed directly): up to 20 px fewer sectors cost under 0.1 px; at 40 px one or two leave 0.4 to 0.8 px, at
  // 80 px 1.0 to 2.4 and at 160 px 2.6 to 6.5; all it asks leave under 0.9 px up to 80 and up to 2.0 at 160. What
  // nature's law would cost: a solve of the rays for every pixel of the image, unmeasured, or short of it every spare
  // a trail can ask, 132 a particle: 12 more read 45 us a frame at 4 000 particles, one run, none of them asked (RTX
  // 3070, 1080p, bench.mjs passes), so by proportion 0.45 ms there and 3.4 at 30 000, an estimate
  // "from", "to" and "away" go out as the slice's ends, a sector's the two places of the line its rays are solved at:
  // the ends of the stretch of the line that part of the ring images. "share" is how far along the piece's path the
  // light of its two sides is read. "sector" is the way its middle stands from the centre, half its turn, below 0
  // where the path goes round the other way, and 1 plus the hole it is cut round; for a slice of the path 1 at each
  // end that is a joint of two slices, and 0. "path" is the part's two ends from the hole's centre and "places" where
  // along it the two places stand
  bool roundSlice (float slice, float given, vec4 cuts, vec2 core, bool other, float image, vec4 main, vec4 second, vec3 eye, float width, inout vec2 from, inout vec2 to, inout vec2 away, out vec2 share, out vec4 sector, out vec4 path, out vec2 places) {
    share = vec2(0.0, 1.0);
    sector = vec4(0.0);
    path = vec4(0.0);
    places = vec2(0.0, 1.0);
    if (slice >= given) return false;
    // Too few for both: a slice of the path each side first, then none
    vec2 sides = given > cuts.x + cuts.z + 0.5 ? cuts.xz : min(cuts.xz, vec2(1.0));
    bool whole = given < sides.x + sides.y + 0.5;
    if (whole) sides = vec2(0.0);
    float lead = sides.x;
    float sectors = given - sides.x - sides.y;
    vec2 held = whole ? vec2(0.0, 1.0) : core;
    if (slice < lead || slice >= lead + sectors) {
      bool ahead = slice < lead;
      vec4 a = pieceAt(from, to, away, ahead ? 0.0 : held.y);
      vec4 b = pieceAt(from, to, away, ahead ? held.x : 1.0);
      from = a.xy;
      to = b.xy;
      away = vec2(a.z, b.z);
      vec2 within;
      bool drawn = pieceSlice(ahead ? slice : slice - lead - sectors, ahead ? lead : sides.y, other, image, main, second, eye, from, to, away, within);
      share = mix(a.ww, b.ww, within);
      sector.xy = vec2(within.x > 0.0 ? 1.0 : 0.0, within.y < 1.0 ? 1.0 : 0.0);
      return drawn;
    }
    int which = imagedBy(to, away.y, main, second, eye);
    vec2 centre = which == 0 ? main.xy : second.xy;
    path = vec4(mix(from, to, held.x) - centre, mix(from, to, held.y) - centre);
    vec2 delta = path.zw - path.xy;
    float len = length(delta);
    vec2 along = len > 0.0001 ? delta / len : wayFrom(vec2(-path.y, path.x));
    float start = dot(path.xy, along);
    // The side of the centre the line passes on
    vec2 aside = vec2(-along.y, along.x);
    float beside = dot(path.xy, aside);
    if (beside < 0.0) {
      aside = -aside;
      beside = -beside;
    }
    float reach = 0.5 * width;
    float swept = turnBetween(path.xy, path.zw);
    float turn = min(abs(swept) + cuts.w, WHOLE_TURN);
    float each = turn / sectors;
    float sense = swept < 0.0 ? -1.0 : 1.0;
    sector = vec4(turnedBy(wayFrom(path.xy), 0.5 * swept + sense * (each * (slice - lead + 0.5) - 0.5 * turn)), 0.5 * sense * each, 1.0 + float(which));
    // The stretch of the line each side of the sector images: along the way "k" of it aside and "c" along the line
    // the line's width lies from the one to the other of its edges, its middle between them
    vec4 bounds = vec4(0.0);
    vec2 read = vec2(0.0);
    vec2 facings = vec2(0.0);
    for (int j = 0; j < 2; j++) {
      vec2 toward = roundWay(sector, float(j));
      float k = dot(toward, aside);
      float c = dot(toward, along);
      float part = max(abs(k), 0.000001);
      bool facing = k > 0.0;
      float farthest = facing ? (beside + reach) / part : reach > beside ? (reach - beside) / part : 1000000.0;
      float soonest = facing ? max(beside - reach, 0.0) / part : 0.0;
      float middle = facing ? beside / part : 0.5 * farthest;
      vec3 stands = clamp(vec3(soonest, farthest, middle) * c, vec3(start), vec3(start + len));
      if (j == 0) {
        bounds.xy = stands.xy;
        read.x = stands.z;
        facings.x = facing ? 1.0 : -1.0;
      } else {
        bounds.zw = stands.xy;
        read.y = stands.z;
        facings.y = facing ? 1.0 : -1.0;
      }
    }
    float low = min(min(bounds.x, bounds.y), min(bounds.z, bounds.w));
    float high = max(max(bounds.x, bounds.y), max(bounds.z, bounds.w));
    // A sector the line's own way lies in reaches its end that way
    bool wide = each >= 0.5 * WHOLE_TURN;
    if (wide || (facings.x * facings.y < 0.0 && dot(sector.xy, along) > 0.0)) high = start + len;
    if (wide || (facings.x * facings.y < 0.0 && dot(sector.xy, along) < 0.0)) low = start;
    float span = max(len, 0.0001);
    places = (read.x <= read.y ? vec2(low, high) : vec2(high, low)) - start;
    places = clamp(places / span, 0.0, 1.0);
    vec2 reads = clamp((read - start) / span, 0.0, 1.0);
    vec4 a = pieceAt(from, to, away, mix(held.x, held.y, places.x));
    vec4 b = pieceAt(from, to, away, mix(held.x, held.y, places.y));
    share = vec2(pieceAt(from, to, away, mix(held.x, held.y, reads.x)).w, pieceAt(from, to, away, mix(held.x, held.y, reads.y)).w);
    from = a.xy;
    to = b.xy;
    away = vec2(a.z, b.z);
    return true;
  }

  // A corner of the quad a sector of a piece's image is drawn in (roundSlice), in the layer's pixels: over the part of
  // the ring between its two sides, from the nearest to the farthest from the centre the line's width is seen there by
  // the rays' map at the sector's two places ("from", "to", "moved" and "maps" pieceImage's). "toLast" is the side of
  // the sector the corner stands at and "side" the edge toward the centre (-1) or away from it (1). "lie" comes back
  // where it stands from the hole's centre (as another hole moves it), and "first" and "last" the map at the two
  // places as roundCover reads it
  vec2 roundCorner (vec2 centre, vec4 sector, vec4 path, vec2 places, vec2 from, vec2 to, vec4 moved, vec4 maps, float width, float toLast, float side, out vec2 lie, out vec4 first, out vec4 last) {
    vec2 stands = toLast > 0.5 ? to - centre : from - centre;
    vec2 stood = vec2(length(from - centre), length(to - centre));
    vec2 most = max(abs(maps.yw), vec2(0.000001));
    // (the second image of a place close behind the hole moves out as the place does, its step below 0 there)
    first = vec4(stood.x, maps.x, (maps.y < 0.0 ? -1.0 : 1.0) / most.x, places.x);
    last = vec4(stood.y, maps.z, (maps.w < 0.0 ? -1.0 : 1.0) / most.y, places.y);
    // How far from the centre the line's width reaches between the sector's sides: no nearer than its nearest place
    // less its half width, no farther than its farther end, nor than its far edge on the side nearer the line's own way
    float reach = 0.5 * width;
    vec2 delta = path.zw - path.xy;
    float len2 = dot(delta, delta);
    float at = len2 > 0.00000001 ? clamp(-dot(path.xy, delta) / len2, 0.0, 1.0) : 0.0;
    float low = max(length(path.xy + delta * at) - reach, 0.0);
    float high = max(length(path.xy), length(path.zw)) + reach;
    float turn = abs(sector.z);
    bool wide = turn >= 0.25 * WHOLE_TURN;
    if (!wide && len2 > 0.00000001) {
      vec2 aside = vec2(-delta.y, delta.x) * inversesqrt(len2);
      float beside = dot(path.xy, aside);
      vec2 k = vec2(dot(roundWay(sector, 0.0), aside), dot(roundWay(sector, 1.0), aside)) * (beside < 0.0 ? -1.0 : 1.0);
      beside = abs(beside);
      float least = min(abs(k.x), abs(k.y));
      if (k.x * k.y > 0.0 && least > 0.000001) high = min(high, (k.x > 0.0 ? beside + reach : max(reach - beside, high * least)) / least);
    }
    // Where the image of those stands from the centre by the map at either place, with the pixel its edge is blurred
    // over and what the two maps' bend leaves between them (roundCover)
    vec4 seen = vec4(maps.x + (vec2(low, high) - stood.x) * maps.y, maps.z + (vec2(low, high) - stood.y) * maps.w) * (maps.x < 0.0 ? -1.0 : 1.0);
    float blur = 0.5 + ${STROKE_REACH} + 0.125 * abs((last.z - first.z) * (maps.z - maps.x)) * max(most.x, most.y);
    float inner = max(min(min(seen.x, seen.y), min(seen.z, seen.w)) - blur, 0.0);
    float outer = max(max(seen.x, seen.y), max(seen.z, seen.w)) + blur;
    vec2 way = maps.x < 0.0 ? -sector.xy : sector.xy;
    vec2 around = vec2(-way.y, way.x) * (sector.z < 0.0 ? -1.0 : 1.0);
    float bottom = (wide ? outer : inner) * cos(turn);
    float wideness = wide ? outer : outer * sin(turn) + blur;
    lie = way * (side < 0.0 ? bottom : outer) + around * ((toLast * 2.0 - 1.0) * wideness);
    // Another hole's rays move this side of the ring beside its own
    vec2 own = toLast > 0.5 ? moved.zw : moved.xy;
    vec2 beside = own - wayFrom(stands) * (toLast > 0.5 ? maps.z - stood.y : maps.x - stood.x);
    return centre + beside + lie;
  }

  // A corner of the quad a piece is drawn in, in the layer's pixels: the piece runs from "first" to "last"
  // (where its ends are drawn), "toLast" is the end the corner stands at (0 or 1) and "side" the side of the
  // line (-1 or 1), "width" the line's own. "shape" is the map that carries the line to its image beside that
  // end (pieceImage; none: 1, 0, 0, 1): the line is a disc of its width drawn along its path, and its image
  // the disc's, an ellipse, along the image's path, so the quad is the map's picture of the line's own quad,
  // and what the fragment shader is handed ("lie": v_ends, v_across, v_halfWidth) measures the line's own
  // capsule there, in pixels of the image across the line. The image's light is then its area's, as light
  // keeps its brightness along a ray, and two pieces of a line meet in the image as they do on the line.
  // An image under a pixel wide is drawn a pixel wide, and a round end shorter than a pixel a pixel long,
  // and dimmed by the area they would cover: "light" is the share of its light a pixel of it then takes. An
  // image the rays fold flat (a map without area) holds none.
  // "own" is the line's own way there, the piece's path on the picture before the rays move it: the image's
  // path is the map's picture of it, and its width across that path is the map's area over its stretch along
  // it. A lens that keeps each point on its line from the hole's centre carries a strip of the line to a band
  // exactly that wide, so this holds where the map changes across the line's own width too, beside the sight
  // through the centre, where the image of a step across the path lies along it: the way read back from the
  // image's chord, which a slice's turn round the centre bends off the image's own way, stood a line there
  // across its path and drew it as wide as a twelfth of a turn (F24's slices, 13.12.2026).
  // "joint" is 1 where this corner's end is a joint of the slices of one piece (pieceSlice) and not an end of
  // the line: the next slice draws on from there, so the end is round, as wide as the line is drawn, and does
  // not lean, and the image of the line's disc there, which the rays lay along the ring the slices follow, is
  // the next slice's own
  vec2 pieceCorner (vec2 first, vec2 last, vec2 own, float toLast, float side, float width, vec4 shape, float joint, out vec4 lie, out float light) {
    lie = vec4(0.0);
    light = 0.0;
    vec2 path = last - first;
    float len = length(path);
    float area = shape.x * shape.w - shape.z * shape.y;
    if (abs(area) < 0.000001) return toLast > 0.5 ? last : first;
    // The line's own direction, whose image is the path's, and the way across it; a piece too short to have
    // one takes the way its image runs, read back through the map
    vec2 back = vec2(shape.w * path.x - shape.z * path.y, shape.x * path.y - shape.y * path.x) / area;
    vec2 way = length(own) > 0.0001 ? own : back;
    float wayLength = length(way);
    vec2 direction = wayLength > 0.0001 ? way / wayLength : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);
    vec2 alongImage = shape.xy * direction.x + shape.zw * direction.y;
    vec2 acrossImage = shape.xy * normal.x + shape.zw * normal.y;
    // The image's stretch along its path and, from its area, across it
    float along = length(alongImage);
    float across = abs(area) / along;
    float seen = width * across;
    float drawWidth = max(seen, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    // How far the round end reaches along the path
    float cap = joint > 0.5 ? halfWidth : max(0.5 * width * along, 0.5);
    // The path's way in the image, from end to end, the way across it on the side the line's own width goes
    // to, and how far along the path that width leans there, for each pixel of it. A line drawn wider than its
    // image takes the pixels it lacks across its path: widened in its own measure it would lean a needle along
    // it
    vec2 ahead = len > 0.0001 ? path / len : alongImage / along;
    vec2 beside = vec2(-ahead.y, ahead.x) * (area < 0.0 ? -1.0 : 1.0);
    float lean = joint > 0.5 ? 0.0 : dot(acrossImage, ahead) * 0.5 * width / halfWidth;
    float end = toLast * 2.0 - 1.0;
    vec2 corner = (toLast > 0.5 ? last : first) +
      ahead * (end * extent * cap / halfWidth) + (beside + ahead * lean) * (side * extent);
    // Along the piece the fragment shader measures only past its ends, in the round end's own measure
    float whole = len * halfWidth / cap + extent;
    lie = vec4(toLast > 0.5 ? vec2(whole, -extent) : vec2(-extent, whole), side * extent, halfWidth);
    // A joint's round end takes the light of a pixel of the line, as the next slice's does there
    float disc = 3.14159265 * (halfWidth * halfWidth + 1.0 / 12.0) * cap / halfWidth;
    float targetArea = len * seen + (joint > 0.5 ? disc * seen / drawWidth : 3.14159265 * width * width * 0.25 * abs(area));
    float drawnArea = len * drawWidth + disc;
    light = targetArea / drawnArea;
    return corner;
  }

  // Where a piece is drawn: the share of each end in front of the holes ("front": x the first's, y the
  // last's), and where the holes' rays move it (Ray Image, by "imaged" of it: 0 for what is laid on the
  // sheet, which is drawn on a diagram's surface), its ends' moves and the rays' map beside this corner's
  // end (pieceImage; "width" the line's, in the layer's pixels), at the image this draw is of (u_second),
  // and the ray this corner's end's light leaves along there (pieceImage's "ray"; round a spinning hole Kerr's, "kerr"
  // the main hole's spin and "secondKerr" the second's).
  // Comes back the share of its light the piece is drawn with, 0 for one not drawn.
  // A line the rays carry farther round its hole's centre than ROUND_FROM is drawn in sectors ("sector" roundSlice's,
  // "maps" pieceImage's), the map beside an end unread
  float pieceSide (vec2 from, vec2 to, vec2 away, float own, float imaged, vec4 kerr, vec4 secondKerr, vec4 sector, out vec4 moved, out vec2 front, out vec4 shape, out vec4 ray, out vec4 maps) {
    moved = vec4(0.0);
    maps = vec4(0.0);
    front = vec2(0.0);
    shape = vec4(1.0, 0.0, 0.0, 1.0);
    ray = vec4(0.0);
    bool other = u_second > 0.0;
    if (u_side_on <= 0.0) return other ? 0.0 : 1.0;
    vec4 spin = sideOutlines();
    float image = u_sideEye_rayImage * imaged;
    float near = rayNear(u_sideMain, u_sideSecond, image);
    float lit = pieceImage(from, to, away, own, other, image, u_sideMain, u_sideSecond, vec3(u_sideEye_vanish, u_sideEye_focal), spin, kerr, secondKerr, sector, moved, shape, ray, maps);
    // A second image stands in front of the holes whole, and so does what Ray Image takes whole
    front = vec2(1.0);
    if (!other && near < 1.0) {
      vec4 band = vec4(u_side_depth, u_side_reach, u_side_letGo, u_sideShape_curve);
      front -= (1.0 - near) * vec2(
        behindShare(away.x, from, u_sideMain, u_sideSecond, band, spin),
        behindShare(away.y, to, u_sideMain, u_sideSecond, band, spin));
    }
    return lit;
  }

  // How far a piece's path turns round the centre where its image sweeps at the image "other" names (pieceTurn),
  // "imaged" as pieceSide takes it; one whose width goes round the ring counts the turn whose slices are the slices
  // and sectors it asks (roundCuts)
  float turnSide (bool other, float imaged, float width, vec2 from, vec2 to, vec2 away) {
    if (u_side_on <= 0.0) return 0.0;
    vec2 core;
    vec4 cuts = roundCuts(other, u_sideEye_rayImage * imaged, u_sideMain, u_sideSecond, vec3(u_sideEye_vanish, u_sideEye_focal), from, to, away, width, core);
    if (cuts.y > 0.0) return (cuts.x + cuts.y + cuts.z - 0.001) * SLICE_TURN;
    return pieceTurn(other, u_sideEye_rayImage * imaged, u_sideMain, u_sideSecond, vec3(u_sideEye_vanish, u_sideEye_focal), from, to, away);
  }

  // Slice "slice" of the slices "given" a piece is cut into (pieceSlice, or roundSlice where its width goes round the
  // ring, at the image this draw is of, u_second), "imaged" as pieceSide takes it: false for one past them, and the
  // piece's whole where nothing is moved. "sector", "path" and "places" are roundSlice's, "sector" for a slice 1 at each
  // end that is a joint of two slices, and 0 in its last number
  bool sliceSide (float slice, float given, float imaged, float width, inout vec2 from, inout vec2 to, inout vec2 away, out vec2 share, out vec4 sector, out vec4 path, out vec2 places) {
    share = vec2(0.0, 1.0);
    sector = vec4(0.0);
    path = vec4(0.0);
    places = vec2(0.0, 1.0);
    if (u_side_on <= 0.0) return slice < 0.5;
    bool other = u_second > 0.0;
    float image = u_sideEye_rayImage * imaged;
    vec3 eye = vec3(u_sideEye_vanish, u_sideEye_focal);
    vec2 core;
    vec4 cuts = roundCuts(other, image, u_sideMain, u_sideSecond, eye, from, to, away, width, core);
    if (cuts.y > 0.0) return roundSlice(slice, given, cuts, core, other, image, u_sideMain, u_sideSecond, eye, width, from, to, away, share, sector, path, places);
    bool drawn = pieceSlice(slice, given, other, image, u_sideMain, u_sideSecond, eye, from, to, away, share);
    sector.xy = vec2(share.x > 0.0 ? 1.0 : 0.0, share.y < 1.0 ? 1.0 : 0.0);
    return drawn;
  }

  // A corner of a slice as the line programs draw it: a sector's quad (roundCorner), or the piece's own capsule's
  // (pieceCorner; "shape" its map beside this end), whose joints "sector" names. "lie" is what the fragment shader
  // measures the capsule by, for a sector the corner's place from the hole's centre and the line's half width, and
  // "light" the share of its light a pixel takes
  vec2 sideCorner (vec2 from, vec2 to, vec4 moved, vec4 maps, vec4 shape, vec4 sector, vec4 path, vec2 places, float width, float toLast, float side, out vec4 lie, out float light) {
    v_roundPath = path;
    v_roundFirst = vec4(0.0);
    v_roundLast = vec4(0.0);
    if (sector.w > 0.5) {
      light = 1.0;
      lie = vec4(0.0, 0.0, 0.0, 0.5 * width);
      return roundCorner(sector.w < 1.5 ? u_sideMain_centre : u_sideSecond_centre, sector, path, places, from, to, moved, maps, width, toLast, side, lie.xy, v_roundFirst, v_roundLast);
    }
    return pieceCorner(from + moved.xy, to + moved.zw, to - from, toLast, side, width, shape, toLast > 0.5 ? sector.y : sector.x, lie, light);
  }
`

// The table the spares of a line program's trails find their trails in (flowLookupVertexShaderSource): a flow's,
// a particle's trail a trail, or the stars' traces', FLOW_SEGMENTS stretches a trail in the order they are drawn,
// with the stretches themselves below its bands and the flows' paths (STRETCH_TEXELS a stretch, RECORDS_ACROSS a row). Its texels are
// 32-bit words, each number's bits. Bound on its own unit, read while the lines are drawn in slices (u_cuts 1 or 3)
// and by a flow's corners while the scene's light has a speed (leftAt)
const TABLE_GLSL = `
  uniform highp usampler2D u_flowLookup; // the table, while u_cuts is 1 or 3
  uniform float u_particles;    // the trails the table holds, which the spares search (spareOf)
  const int TRAIL_PIECES = ${FLOW_SEGMENTS};
  const int LOOKUP_WIDTH = ${FLOW_LOOKUP_WIDTH};
  const int LOOKUP_ROWS = ${FLOW_LOOKUP_ROWS};
  const int LOOKUP_STEP = ${2 ** (LOOKUP_HALVINGS - 1)};
  const int STRETCH_TEXELS = ${STRETCH_TEXELS};
  const int RECORDS_ACROSS = ${RECORDS_ACROSS};
  const int RECORDS_FROM = ${RECORDS_FROM};
  const int CUT_TEXELS = ${CUT_TEXELS};

  // Texel "k" of trail "trail" in the table
  vec4 lookupOf (int trail, int k) {
    int row = trail / LOOKUP_WIDTH;
    return uintBitsToFloat(texelFetch(u_flowLookup, ivec2(trail - row * LOOKUP_WIDTH, row + k * LOOKUP_ROWS), 0));
  }

  // Texel "k" of the stretch at "ring" in the ring of traces, below the table's bands
  uvec4 recordOf (int ring, int k) {
    int row = ring / RECORDS_ACROSS;
    return texelFetch(u_flowLookup, ivec2((ring - row * RECORDS_ACROSS) * STRETCH_TEXELS + k, RECORDS_FROM + row), 0);
  }

  // The slices piece "piece" of a trail is drawn in at the image this draw is of, from its packed cuts (the
  // table's second texel: x and y the primary image's, z and w the second's, four bits a piece, six a number)
  float cutsOf (vec4 cuts, int piece) {
    vec2 words = u_second > 0.0 ? cuts.zw : cuts.xy;
    int place = piece < 6 ? piece : piece - 6;
    float above = floor((piece < 6 ? words.x : words.y) * exp2(-4.0 * float(place)));
    return above - 16.0 * floor(above * 0.0625);
  }

  // Spare "spare" of the table's at the image this draw is of: the trail that draws it, the piece and the slice
  // it draws and the slices that piece is cut into; false for a spare past those the trails are given. The
  // table's third texel holds the spares given up to and with each trail at each image (x, y) and its own (z, w),
  // so its trail is the one after the last whose sum the spare's number reaches, found by halving, as many steps
  // as reach the most trails the table holds (LOOKUP_HALVINGS), and its piece the one its place among the trail's
  // spares falls in, counted along the trail's pieces
  bool spareOf (float spare, out int trail, out float piece, out float slice, out float slices) {
    vec2 image = u_second > 0.0 ? vec2(0.0, 1.0) : vec2(1.0, 0.0);
    int last = int(u_particles) - 1;
    trail = 0;
    piece = 0.0;
    slice = 0.0;
    slices = 0.0;
    if (last < 0 || dot(lookupOf(last, 2).xy, image) <= spare) return false;
    int below = -1;
    int step = LOOKUP_STEP;
    for (int halving = 0; halving < ${LOOKUP_HALVINGS}; halving++) {
      int probe = below + step;
      float sum = dot(lookupOf(min(probe, last), 2).xy, image);
      below = probe <= last && sum <= spare ? probe : below;
      step = step / 2;
    }
    trail = below + 1;
    vec4 sums = lookupOf(trail, 2);
    float left = spare - dot(sums.xy - sums.zw, image);
    vec4 cuts = lookupOf(trail, 1);
    bool found = false;
    for (int p = 0; p < TRAIL_PIECES; p++) {
      float count = cutsOf(cuts, p);
      bool here = !found && left < count - 1.0;
      piece = here ? float(p) : piece;
      slice = here ? left + 1.0 : slice;
      slices = here ? count : slices;
      found = found || here;
      left -= count - 1.0;
    }
    return found;
  }
`

// The light of what the lines draw as matter, the orbiting stars and the flows: one shift of light
// (SHIFT_GLSL) and the step's own laws of a body's shift (MOTION_LIGHT_GLSL of step_light.ts), the text the
// field's particles are shifted by (docs/scene/light.md, "One shift of light"). The lines are drawn in the
// screen's numbers, so a share of light kept is sent to the power 1 / SCREEN_GAMMA, as u_seen is
const LINE_LIGHT_GLSL = `${SHIFT_GLSL}
  const float LEAST_CLIMB = ${LEAST_CLIMB};
${MOTION_LIGHT_GLSL}
  // The doublings the light of a body moving at "motion" (u in light's speed, in the camera's frame: the
  // picture's x and y and the depth) comes in shifted by: along the straight line its light leaves it toward
  // the camera, "straight", and with Ray Image along its image's own ray, ray.xyz, by the share ray.w of the
  // way (pieceImage), as the field's stroke takes a particle's anew for each image (rayShift in step_stroke.ts)
  float seenMotion (vec3 motion, vec3 straight, vec4 ray) {
    float shift = motionShift(motion, straight);
    if (ray.w > 0.0) shift += ray.w * (motionShift(motion, ray.xyz) - shift);
    return shift;
  }

  // The doublings the turn of the observer who counts a body's motion round a spinning hole adds to its light
  // (framed; "frame" that observer's speed against the far camera's frame, in the camera's frame), along the
  // same ways as seenMotion: none with no spin
  float seenFramed (vec3 frame, vec3 straight, vec4 ray) {
    if (frame == vec3(0.0)) return 0.0;
    float shift = framed(frame, straight);
    if (ray.w > 0.0) shift += ray.w * (framed(frame, ray.xyz) - shift);
    return shift;
  }
`

// The traces of the orbiting stars (orbiters.ts): every stretch a star has flown is kept as a line and
// all of them are drawn anew each frame, at the camera's zoom and around the black hole as it is now.
// Each end of a stretch carries the light the star left with there (its motion as the observers at rest
// beside the holes count it and its climb out of their wells, orbiters.ts), shifted at that end along the
// way its light leaves for the image this draw is of; a stretch's two ends, a sixtieth of a second of the
// star's flight apart, are shifted each by its own, and the colour and light between them run from the one
// to the other along it. Round a spinning hole each end carries too the frame of the observer who turns with
// space there (STRETCH_FRAME of orbiters.ts), which a program of its own reads ("framed"), built the first time a
// stretch still lit was flown round a spin (orbitFramed): an attribute declared, even off, cost the orbits' pass
// a tenth with no spin (F40, 13.12.2026), so the program with none draws every other frame.
// Where the rays sweep the traces' images the stretches are cut the flows' way (F39): FLOW_SEGMENTS stretches a
// trail in the order they are drawn, oldest first, each trail's stretches' turns read once a frame
// (orbitCutVertexShaderSource), the asks summed across the traces and the table drawn from the sums as a flow's
// (flowScanVertexShaderSource, flowLookupVertexShaderSource); each stretch is then drawn in its first slice of
// those its trail's share gives it (u_cuts 1), and the slices past one in one draw of the spares the trails ask
// (u_cuts 3), each finding its stretch by the sums and reading it from the ring of traces below the table's bands
const ORBIT_GLSL = `
  uniform vec2 u_resolution;  // drawing buffer size in device pixels
${declareRows(ORBIT_ROWS)}
${declareRows(MOTION_ROWS)}
${declareRows(MOTION_EYE_ROWS)}
${MOTION_PLACE_GLSL}
  uniform float u_dimmed;     // brightness every trace has lost since the traces began
  uniform vec3 u_turnZ;       // where it turns the scene's z axis
  uniform vec2 u_orbitFrom;   // the black hole's place from the vanishing point, device pixels
  uniform float u_ringFrom;   // where in the ring of traces the oldest stretch drawn stands, and the ring's room, in stretches
  uniform float u_ringRoom;
${SIDE_GLSL}${TABLE_GLSL}
  // A point of an orbit in the camera's frame, from the main hole as it is drawn, device pixels at the focal length. A hole
  // of a pair is drawn where it stood when the light that shows it left it (layHolesSeen of camera_pose.ts), so a star in a
  // hole's own space goes there with it (ownShare, as the field's matter does: inHoleFrame of step_seen.ts), and one
  // between the holes or round them both stays where it is.
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 27.12.2026. What it leaves out: the
  // time the star's own light takes beside its hole's, by which it stands ahead on its orbit of where it is seen, and the
  // aberration's turn of that orbit with the hole. Where it stops holding: a star far before its hole or behind it stands
  // off by its speed round the hole over light's of the way between them, 1.2 r_s along its orbit for one 3 r_s out, as
  // round a lone hole, and by the hole's own speed of that way, 0.3 r_s there in the default pair (worked out). What nature's
  // law would cost: a star's past solved at each corner, which its stretches do not keep
  vec3 turnedOrbit (vec3 point) {
    vec3 turned = u_turnX_to * point.x + u_turnY_to * point.y + u_turnZ * point.z;
    if (u_mainOff_reach <= 0.0) return turned;
    return turned - u_mainOff_to * (1.0 - ownShare(length(turned) / u_mainOff_reach)) +
      u_secondOff_to * ownShare(length(turned - u_secondAt_to) / u_secondOff_reach);
  }

  // A point of an orbit, in device pixels from the black hole, as the camera sees it: each point in its
  // own perspective, the hole standing off the line of sight by its place from the vanishing point
  vec2 seenOrbit (vec3 point) {
    vec3 turned = turnedOrbit(point);
    return (turned.xy * u_turnX_focal - u_orbitFrom * turned.z) / max(u_turnY_depth + turned.z, 1.0);
  }

  // How far a point of an orbit stands from the camera along its line of sight, device pixels
  float awayOf (vec3 point) {
    return u_turnY_depth + turnedOrbit(point).z;
  }

  // Where a stretch's two ends stand on the layer, "from" and "to" its ends in the scene
  void stretchEnds (vec4 from, vec4 to, out vec2 first, out vec2 last) {
    first = u_zoom_centre + (u_orbit_hole + seenOrbit(from.xyz * u_orbit_unit) - u_zoom_centre) * u_zoom_zoom;
    last = u_zoom_centre + (u_orbit_hole + seenOrbit(to.xyz * u_orbit_unit) - u_zoom_centre) * u_zoom_zoom;
  }

  // The place in the ring of traces of the stretch drawn "drawn"th, oldest first
  int ringOf (int drawn) {
    int ring = int(u_ringFrom) + drawn;
    return ring >= int(u_ringRoom) ? ring - int(u_ringRoom) : ring;
  }
`

const orbitVertex = (framed: boolean) => MODERN_VERTEX + `
  attribute vec4 a_from;      // its start in the scene, in Schwarzschild radii from the black hole, and how far the traces had dimmed when it was last flown
  attribute vec4 a_to;        // its end, and its brightness then
  attribute uint a_color;     // its colour's four bytes as one word, red the lowest, read as a spare reads it from the ring
  attribute uvec4 a_light;    // the light the star left with at each end, half floats two to a number (orbiters.ts): its start's motion as the observers at rest beside the holes count it, u in light's speed in the scene's axes, and the doublings of its climb out of the holes' wells at Redshift 1; then its end's
${framed ? `  attribute uvec3 a_frame;    // round a spinning hole the speed of the observer who turns with space at each end against the far camera's frame (STRETCH_FRAME of orbiters.ts), in light's speed in the scene's axes, half floats: the start's x and y, its z and the end's x, the end's y and z
` : ''}
  uniform float u_cuts;       // 0: each stretch whole; 1: its first slice, of those the table gives it; 3: the spares
  uniform float u_drawnFrom;  // the stretches drawn before this draw's first, oldest first, while u_cuts is 1
${ORBIT_GLSL}${LINE_LIGHT_GLSL}
  varying vec2 v_ends;
  varying float v_across;
  varying float v_halfWidth;
  varying vec4 v_color;

  // A point of an orbit in the camera's frame, the picture's x and y and the depth, device pixels at its focal
  // length: where seenOrbit's own perspective stands it
  vec3 cameraOf (vec3 point) {
    vec3 turned = turnedOrbit(point);
    return vec3(u_orbitFrom * (u_turnY_depth / max(u_turnX_focal, 1.0)) + turned.xy, u_turnY_depth + turned.z);
  }

  // A hole's spin as Kerr's ray of each of its images takes it (pieceSide, kerrLeaving of BEHIND_GLSL), the main
  // hole's or the "second" (u_starSpin, u_starSecond, as the stars move round each): its unit axis turned into the
  // camera's frame and chi, none with no spin. Only the program with the frame reads it, as only it counts a star's
  // motion as the observer who turns with space does (orbitFramed)
  vec4 starKerr (bool second) {
    vec4 spin = second ? vec4(u_starSecond_axis, u_starSecond_chi) : vec4(u_starSpin_axis, u_starSpin_chi);
    if (spin.w <= 0.0) return vec4(0.0);
    return vec4(u_turnX_to * spin.x + u_turnY_to * spin.y + u_turnZ * spin.z, spin.w);
  }

  // The share of its light, in light, a star sends from one end of a stretch as it reaches the eye, the
  // doublings of its frequency added to "shifted": "left" the light it left with there (its motion as the
  // observers at rest beside the holes count it, or round a spin the observer who turns with space, in the
  // scene's axes, and its climb out of their wells; orbiters.ts), "frame" that observer's own speed against the
  // far camera's frame (none in the program with no frame), "place" where it stood, device pixels from the hole. The climb at
  // Redshift (climbedAt) and the motion's Doppler shift at Particle Doppler along the way its light leaves for
  // this image ("ray", seenMotion), with that observer's turn along the same way (seenFramed), and the growth's
  // stretch on its way to the camera, as the field's particles' (step_space_light.ts)
  float starLight (vec4 left, vec3 frame, vec3 place, vec4 ray, inout float shifted) {
    float kept = 1.0;
    if (u_light_redshift > 0.0) kept = climbedAt(left.w, u_light_redshift, u_light_beam, shifted);
    if (u_light_doppler > 0.0) {
      vec3 motion = u_turnX_to * left.x + u_turnY_to * left.y + u_turnZ * left.z;
      vec3 straight = -normalize(cameraOf(place));
      float seen = seenMotion(motion, straight, ray);
${framed ? `      seen += seenFramed(u_turnX_to * frame.x + u_turnY_to * frame.y + u_turnZ * frame.z, straight, ray);
` : ''}      float doppler = u_light_doppler * seen;
      kept *= shiftLight(doppler, u_light_beam);
      shifted += doppler;
    }
    // and stretched by the growth over the time its light took to come, 1 + z = e^(H t) (stretched of step_light.ts,
    // E9), u_away_growth the doublings of a device pixel of the way: t the straight line's from where it is drawn.
    // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision
    // is taken as recommended), 13.12.2026, E9 of docs/physics_plan.md; the flows drawn as strokes (flowCamera) and the
    // traced disc (discLight of composite_bodies.ts) take it too, and so does what the composite draws at the holes
    // (u_holeStretch: the rings, the grids and a white hole from the hole's middle, a star's or a planet's face from
    // each place of it; BODIES_MAIN, neutronLight, planetBody). What it leaves out: the time the hole adds to the
    // light's bent path beside the straight line's, Shapiro's delay, some 2 to 8 r_s / c for a place within ten r_s
    // of the hole seen from the default camera's 29 r_s, and some 16 r_s / c more for each turn a second image's light
    // winds round the photon sphere; and, as the flight's matter's stretch, the static camera's own motion where F41
    // keeps one (its three facts over the call in step_space_light.ts). Where it stops holding: it misses H t of those
    // times, 3 to 12 times g = H r_s / c doublings near the hole and 23 g a turn more (0.006 to 0.023 at Expansion
    // 0.15 a second at the default Size, g 0.0019; 0.55 to 2.2 at Nariai's g, 0.19; worked out, not measured: the
    // operator's word of 13.12.2026, no tests), and nothing far from the hole. What nature's law would cost: the light time of
    // each image as seenStroke solves the field's (lightLeft), which the lines do not keep: the stars and the flows
    // drawn where their light left them, their past places kept and solved a corner, and for the traced disc the
    // time along each traced ray to each crossing, which discRadii's closed form does not give (a table of it, as
    // Ray Image's light time has, a pass at each change of the hole)
    if (u_away_growth != 0.0) {
      float grown = u_away_growth * length(cameraOf(place));
      kept *= shiftLight(grown, u_light_beam);
      shifted += grown;
    }
    return kept;
  }

  void main () {
    sideCamera();
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_color = vec4(0.0);
    v_roundPath = vec4(0.0);
    v_roundFirst = vec4(0.0);
    v_roundLast = vec4(0.0);
    // The stretch this quad draws and its slice (pieceSlice): its own quad its first slice, of those its trail's
    // share gives it where the rays sweep its image (u_cuts 1); a spare, FLOW_SEGMENTS an instance, the one it
    // finds by the trails' sums (spareOf, u_cuts 3), leaving at once past them, its stretch read from the ring.
    // A stretch's words come the same from its attributes and from the ring, and its colour is turned from its
    // bytes by one expression for both, so a spare is lit to the bit as its stretch's first slice
    vec4 fromAt = a_from;
    vec4 toAt = a_to;
    uint colourAt = a_color;
    uvec4 lightAt = a_light;
${framed ? `    uvec3 frameAt = a_frame;
` : ''}    float sliceAt = 0.0;
    float slices = 1.0;
    if (u_cuts > 2.5) {
      int trail;
      float piece;
      if (!spareOf(float(gl_InstanceID * TRAIL_PIECES + gl_VertexID / 4), trail, piece, sliceAt, slices)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      int ring = ringOf(trail * TRAIL_PIECES + int(piece));
      fromAt = uintBitsToFloat(recordOf(ring, 0));
      toAt = uintBitsToFloat(recordOf(ring, 1));
      uvec4 words = recordOf(ring, 2);
      uvec4 more = recordOf(ring, 3);
      colourAt = words.x;
      lightAt = uvec4(words.yzw, more.x);
${framed ? `      frameAt = more.yzw;
` : ''}    } else if (u_cuts > 0.5) {
      int drawn = int(u_drawnFrom) + gl_InstanceID;
      int trail = drawn / TRAIL_PIECES;
      slices = cutsOf(lookupOf(trail, 1), drawn - trail * TRAIL_PIECES);
    }
    vec3 colour = vec3((uvec3(colourAt) >> uvec3(0u, 8u, 16u)) & 255u) / 255.0;
    // A trace loses brightness evenly, so every one of them reaches black
    float brightness = toAt.w - (u_dimmed - fromAt.w);
    if (brightness <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    if (u_turnY_depth < 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    v_front = 0.0;
    v_cut = vec2(0.0);
    // Each end takes its side of the holes, and the stretch runs from the one share to the other, each end
    // where the holes' rays show it, at the image this draw is of (Ray Image)
    vec3 from = fromAt.xyz * u_orbit_unit;
    vec3 to = toAt.xyz * u_orbit_unit;
    vec2 first = u_zoom_centre + (u_orbit_hole + seenOrbit(from) - u_zoom_centre) * u_zoom_zoom;
    vec2 last = u_zoom_centre + (u_orbit_hole + seenOrbit(to) - u_zoom_centre) * u_zoom_zoom;
    float width = u_orbit_width * u_zoom_zoom;
    // The corner of the quad, four to a slice of the stretch (the stretches' index buffer, drawOrbits): x picks
    // the end, y the side
    int corner = gl_VertexID % 4;
    vec2 position = vec2(float(corner & 1), float(corner >> 1)) * 2.0 - 1.0;
    float toLast = position.x * 0.5 + 0.5;
    // The slice of the stretch this corner draws, where the rays sweep its image round a ring (pieceSlice), of
    // the slices given it; and how far along the stretch its end lies
    vec2 away = vec2(awayOf(from), awayOf(to));
    vec2 slice;
    vec4 sector;
    vec4 path;
    vec2 places;
    if (!sliceSide(sliceAt, slices, 1.0, width, first, last, away, slice, sector, path, places)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float share = mix(slice.x, slice.y, toLast);
    vec4 moved;
    vec2 front;
    vec4 shape;
    vec4 ray;
    vec4 maps;
    float lit = pieceSide(first, last, away, toLast, 1.0, ${framed ? 'starKerr(false), starKerr(true)' : 'vec4(0.0), vec4(0.0)'}, sector, moved, front, shape, ray, maps);
    if (lit <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // Its light at this corner's end as it reaches the eye, the camera's own climb with it: the palette's
    // colour turned by the shift (Doppler Tint), its light by the share kept, sent in the screen's numbers.
    // Taken as soon as the image's ray is known, so the ray is not held through the corner's map
    float shifted = u_light_climb;
    vec4 left = mix(vec4(unpackHalf2x16(lightAt.x), unpackHalf2x16(lightAt.y)), vec4(unpackHalf2x16(lightAt.z), unpackHalf2x16(lightAt.w)), share);
    left.w = exp2(2.0 * left.w);
${framed ? `    vec2 frameZ = unpackHalf2x16(frameAt.y);
    vec3 frame = mix(vec3(unpackHalf2x16(frameAt.x), frameZ.x), vec3(frameZ.y, unpackHalf2x16(frameAt.z)), share);
` : `    vec3 frame = vec3(0.0);
`}    float kept = starLight(left, frame, mix(from, to, share), ray, shifted);
    // (and its colour by the camera's own motion, whose light is the composite's: camera_motion.ts)
    if (u_cameraMotion_rest > 0.0) shifted += motionTone(u_zoom_centre + (mix(first, last, toLast) - u_zoom_centre) / u_zoom_zoom);
    v_color = vec4(shiftTint(colour, shifted * u_toward_tint, u_toward_colour, u_away_colour), lit * brightness * u_seen * pow(kept, 1.0 / SCREEN_GAMMA));
    v_front = position.x < 0.0 ? front.x : front.y;
    // The image's light is its area's in front of the holes; behind them the lens's own reading holds it
    shape = mix(vec4(1.0, 0.0, 0.0, 1.0), shape, v_front);
    // The line as the rays carry it there, from its own way on the picture; one thinner than a pixel is drawn
    // a pixel wide and dimmed by the area it would cover
    vec4 lie;
    float light;
    vec2 pixel = sideCorner(first, last, moved, maps, shape, sector, path, places, width, toLast, position.y, lie, light);

    v_ends = lie.xy;
    v_across = lie.z;
    v_halfWidth = lie.w;
    v_color.a = min(v_color.a * light, 1.0);
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, lineOrder(mix(away.x, away.y, toLast), mix(first, last, toLast)), 1.0);
  }
`

export const orbitVertexShaderSource = orbitVertex(false)
export const orbitFramedVertexShaderSource = orbitVertex(true)

// The stars' traces cut once a frame where the rays sweep their images (drawOrbits): a pass of points, one a trail
// of FLOW_SEGMENTS stretches in the order they are drawn, oldest first, drawing nothing. Each stretch is read from
// the ring of traces below the table's bands, and how far its path turns round the centre where its image sweeps
// at each image (pieceTurn, 0 for one gone dark, past the last stretch drawn, or where nothing sweeps) is kept by
// transform feedback with the slices past one a stretch those turns ask, as a flow's trail keeps its pieces'
// (trailCuts in flowVertexShaderSource): the sums and the table are then a flow's
export const orbitCutVertexShaderSource = MODERN_VERTEX + `
  uniform float u_stretches;  // the stretches drawn
${ORBIT_GLSL}
  varying vec4 v_turns0;
  varying vec4 v_turns1;
  varying vec4 v_turns2;
  varying vec4 v_turns3;
  varying vec4 v_turns4;
  varying vec4 v_turns5;
  varying vec4 v_asks;

  void main () {
    sideCamera();
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    float primary[${FLOW_SEGMENTS}];
    float second[${FLOW_SEGMENTS}];
    vec2 asks = vec2(0.0);
    for (int p = 0; p < TRAIL_PIECES; p++) {
      int drawn = gl_InstanceID * TRAIL_PIECES + p;
      primary[p] = 0.0;
      second[p] = 0.0;
      if (drawn < int(u_stretches) && u_turnY_depth >= 0.0) {
        int ring = ringOf(drawn);
        vec4 from = uintBitsToFloat(recordOf(ring, 0));
        vec4 to = uintBitsToFloat(recordOf(ring, 1));
        if (to.w - (u_dimmed - from.w) > 0.0) {
          vec2 first;
          vec2 last;
          stretchEnds(from, to, first, last);
          vec2 away = vec2(awayOf(from.xyz * u_orbit_unit), awayOf(to.xyz * u_orbit_unit));
          primary[p] = turnSide(false, 1.0, u_orbit_width * u_zoom_zoom, first, last, away);
          second[p] = turnSide(true, 1.0, u_orbit_width * u_zoom_zoom, first, last, away);
        }
      }
      asks += vec2(slicesAsked(primary[p]), slicesAsked(second[p])) - 1.0;
    }
    v_turns0 = vec4(primary[0], primary[1], primary[2], primary[3]);
    v_turns1 = vec4(primary[4], primary[5], primary[6], primary[7]);
    v_turns2 = vec4(primary[8], primary[9], primary[10], primary[11]);
    v_turns3 = vec4(second[0], second[1], second[2], second[3]);
    v_turns4 = vec4(second[4], second[5], second[6], second[7]);
    v_turns5 = vec4(second[8], second[9], second[10], second[11]);
    v_asks = vec4(asks, 0.0, 0.0);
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
    v_roundPath = vec4(0.0);
    v_roundFirst = vec4(0.0);
    v_roundLast = vec4(0.0);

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
    v_front = a_position.x < 0.0 ? frontShare(first.z, startPx) : frontShare(last.z, startPx + delta);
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
    v_color = vec4(u_color_light, min(shown * targetArea / drawnArea * u_seen, 1.0));
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, lineOrder(a_position.x < 0.0 ? first.z : last.z, startPx), 1.0);
  }
`

// A flow (flows.ts): every particle is placed from its own four numbers and the flow's clock, and its trail
// is the stretch of the same path it has just come along, in pieces. Nothing about a particle is kept from
// one frame to the next. This text is in all its programs: the pass that times and cuts its trails once a frame
// (flowCutVertexShaderSource) and the strokes, which read what it kept (flowVertexShaderSource, and on the traced disc's
// map flowMapVertexShaderSource)
const FLOW_GLSL = `
  attribute vec4 a_flowSeed;    // the particle's own numbers, 0 to 1: when in a life, where round the hole, where across the band, how bright

  uniform vec2 u_resolution;    // drawing buffer size in device pixels
${declareRows(FLOW_ROWS)}
${declareRows(MOTION_ROWS)}
${declareRows(MOTION_EYE_ROWS)}
${MOTION_PLACE_GLSL}
  // The camera sees the flow (u_turnX_focal, its focal length, is 0 while the traced disc's map is drawn)
#define FLOW_3D (u_turnX_focal > 0.0)
  uniform vec2 u_flowFrom;      // the black hole's place from the vanishing point, device pixels
  uniform float u_cuts;         // 0: each piece drawn whole; 1: each piece's first slice, of those the flow's table gives it; 3: the spares
${RIDE_GLSL}${SIDE_GLSL}${TABLE_GLSL}${LINE_LIGHT_GLSL}
  const float SHADOW_RADII = ${SHADOW_RADII};
${DISC_HEAT_GLSL}
${DISC_SHIFT_GLSL}
  const float PI = 3.14159265359;
  const float PIECES = ${FLOW_SEGMENTS}.0;
  const int PIECE_COUNT = ${FLOW_SEGMENTS};

  // A point of the flow, in device pixels from the black hole along its own three directions, where the
  // camera draws it, and how far from the camera it lies as a share of the black hole's distance. Each point
  // is seen in its own perspective, the hole standing off the line of sight by its place from the vanishing
  // point. The traced disc's map (drawDiscMap) has no camera, focal 0: it lays the equator straight on, every
  // point at the black hole's distance
  vec3 seen (vec3 point) {
    vec3 turned = u_turnX_to * point.x + u_turnY_to * point.y + u_turnZ_to * point.z;
    if (!FLOW_3D) return vec3(u_place_hole + turned.xy, 1.0);
    float depth = u_turnY_depth + turned.z;
    vec2 at = (turned.xy * u_turnX_focal - u_flowFrom * turned.z) / max(depth, 1.0);
    return vec3(u_place_hole + at, depth / u_turnY_depth);
  }

  const float PATH_LAST = ${PATH_TEXELS - 1}.0;

  // Texel "at" of row "row" of the table, from 0 to PATH_LAST, between texels the parabola through the three nearest:
  // Gravity Pace's path (layPath in flows.ts), its numbers' bits. A line between two texels put a birth's time 0.012 s
  // off a path of 4 452 s, its far end's time curving in the log of the radius, and the plunge's end runs that last
  // 0.065 s in: a flow round a spin of -0.9, by its own clock, ended 3% of its radius off; the parabola, 0.2%
  vec4 pathRead (float row, float at) {
    float held = clamp(at, 0.0, PATH_LAST);
    float middle = clamp(floor(held + 0.5), 1.0, PATH_LAST - 1.0);
    float s = held - middle;
    ivec2 texel = ivec2(int(middle), int(row));
    vec4 before = uintBitsToFloat(texelFetch(u_flowLookup, texel - ivec2(1, 0), 0));
    vec4 here = uintBitsToFloat(texelFetch(u_flowLookup, texel, 0));
    vec4 after = uintBitsToFloat(texelFetch(u_flowLookup, texel + ivec2(1, 0), 0));
    return here + s * (0.5 * (after - before) + s * (0.5 * (after + before) - here));
  }

  // A particle born at "band" on Gravity Pace's path, read off its radius row at its birth's radius: the seconds
  // along the path it stands at at "age" of its life (x), the radians the path had turned at its birth (y), and a
  // ring's turn a second on its circle (z)
  vec3 pathBirth (float age, float band) {
    float at = (log(band / u_law_first) - u_track_far) / (u_track_near - u_track_far) * PATH_LAST;
    vec4 birth = pathRead(u_pace_row, at);
    return vec3(birth.x + u_pace_way * age * u_pace_span, birth.y, birth.z);
  }

  // 1 while a particle stands on Gravity Pace's path at "age", 0 once it has run past either end: in at light's circle
  // (the photon sphere, round a spin the equator's circle of light the flow's way), where the hole takes it, or out
  // past the farthest the band reaches
  float onPath (float age, float band) {
    if (u_pace_share <= 0.0 || u_pace_way == 0.0) return 1.0;
    float time = pathBirth(age, band).x;
    return time > 0.0 && time < u_track_end ? 1.0 : 0.0;
  }

  // Where Gravity Pace's path has a particle born at "band" at "age" of its life: its radius in the flow's radii
  // and the radians it has turned since its birth. A ring turns on its circle; a fall reads the time row at the
  // log of the rest of the path's time, which the row is laid evenly in
  vec2 pathAt (float age, float band) {
    vec3 birth = pathBirth(age, band);
    if (u_pace_way == 0.0) return vec2(band / u_law_first, birth.z * age * u_pace_span);
    float time = clamp(birth.x, 0.0, u_track_end);
    float whole = u_track_end + u_track_rest;
    float at = log((u_track_end - time + u_track_rest) / whole) / log(u_track_rest / whole) * PATH_LAST;
    vec4 now = pathRead(u_pace_row + 1.0, at);
    return vec2(now.x, u_pace_way * (now.y - birth.y));
  }

  // Where a particle stands at an age of 0 to 1 of its life, in device pixels from the black hole: in its
  // flow's plane, then above it. "band" is its place across the band, as a multiple of the band's middle,
  // "turn" the angle it appeared at, "lift" its own share of the disc's height and the phase of its orbit's tip.
  // Its radius to the fall's power p runs evenly from the first radius to the last (1.5 is a fall from rest),
  // and it turns at a rate of radius^-q (1.5 is Kepler's), whose sum along that fall is a power of the fall's
  // own steps, ((1 + x)^k - 1) / k with k = 1 - q / p, and a logarithm where k is 0. A thick disc is made of
  // orbits each tipped a little, so the height swings with the turn; it is the thickness's share of the radius
  // at the first radius and grows past there as the radius to the flare's power. "along" comes back the way
  // its orbit runs there, the place's rate with its angle: round the hole the way it turns, with the height's
  // swing of its tipped orbit. Under Gravity Pace the field's own path takes its share of the radius and the angle
  // (pathAt)
  vec3 placeAt (float age, float band, float turn, vec2 lift, out vec3 along) {
    float fallen = mix(u_path_from, u_path_to, age);
    float x = (u_path_to - u_path_from) * age / u_path_from;
    float k = u_law_ratio;
    float mean = abs(x) < 0.001 ? 1.0 + 0.5 * (k - 1.0) * x
      : abs(k) < 0.001 ? log(1.0 + x) / x
      : (pow(1.0 + x, k) - 1.0) / (k * x);
    float angle = turn + u_path_wound * age * mean * pow(band, -u_law_turn);
    float share = band * pow(fallen, u_law_fall);
    // Under Gravity Pace its share of the place is the field's own path's, the way Swirl turns; at Swirl 0 the way a
    // positive one would, where a spinning hole turns its fall (round one that does not, its path turns not at all)
    if (u_pace_share > 0.0) {
      vec2 path = pathAt(age, band);
      share = mix(share, path.x, u_pace_share);
      angle = mix(angle, turn + (u_path_wound < 0.0 ? -1.0 : 1.0) * path.y, u_pace_share);
    }
    float radius = share * u_place_unit;
    float height = u_shape_height * lift.x * radius;
    if (u_shape_grow != 1.0) height *= pow(share * u_law_first, u_shape_grow - 1.0);
    // The screen's y runs down, so a positive swirl turns anticlockwise to the eye
    along = (u_path_wound < 0.0 ? -1.0 : 1.0) * vec3(-radius * sin(angle), -radius * cos(angle), height * cos(angle + lift.y));
    return vec3(radius * cos(angle), -radius * sin(angle), height * sin(angle + lift.y));
  }

  // The doublings of its frequency light leaving a flow's gas "m" M from a spinning hole along "n" (a unit way,
  // in the camera's frame) comes in shifted by (flowKerrLight): "outward" its radius, "round" the way round the
  // flow's axis and "moving" the way its tipped orbit runs there, in the same frame, and "metric" alpha, omega
  // sqrt(g_phi_phi), sqrt(g_phi_phi) and sqrt(Sigma / Delta) there. The orbit tipped by the particle's height runs
  // at the circle's speed the way its drawn path does, as Schwarzschild's text has it (normalize of "along"):
  // discShift is handed the photon as the frame turned with it sees it, n_phi' = n . moving, and gives
  // (alpha + omega sqrt(g_phi_phi) n_phi') / (gamma (1 - v . n)); the observer's own turn is along the true
  // n_phi, so g is that times (alpha + omega sqrt(g_phi_phi) n_phi) / (alpha + omega sqrt(g_phi_phi) n_phi'), the
  // same where the particle lies in the plane. Light that turns so far against space that it has no energy far
  // away never reaches the eye; a way handed in that has it so is held where that energy is a millionth
  float flowKerr (float m, vec3 outward, vec3 round, vec3 moving, vec3 n, vec4 metric) {
    float turned = max(metric.x + metric.y * dot(n, moving), 0.000001);
    float drag = max(metric.x + metric.y * dot(n, round), 0.000001);
    float g = discShift(m, metric.z * dot(n, moving) / turned, metric.w * dot(n, outward) / turned, u_orbit_spin, sqrt(2.0 * u_orbit_last));
    return log2(max(g * drag / turned, 1e-12));
  }

  // flowLight round a spinning hole (F40 of docs/physics_plan.md): the flow's gas is the traced disc's, on Kerr's
  // circle in the equator of the spin u_orbit_spin about the flow's own axis and plunging inside its last stable
  // orbit, u_orbit_last (discShift, as composite_bodies.ts hands it the disc's), its light shifted by 1 / (-p . u)
  // for the photon of energy 1 far away that leaves along the way of this image's light as the observer who turns
  // with space sees it, n: its angular momentum about the flow's axis sqrt(g_phi_phi) n_phi / (alpha + omega
  // sqrt(g_phi_phi) n_phi) and its p_r sqrt(Sigma / Delta) n_r over the same, in that equator (Sigma = r^2, the
  // place's distance its r: a particle off the flow's plane by its height is on an orbit tipped by as much,
  // flowKerr). Along the straight
  // line and the image's ray, by the share ray.w of the way, as seenMotion takes them, the image's ray Kerr's
  // (flowKerrWay, kerrLeaving). Its tilt out of the spin's equator is the traced disc's agreed
  // simplification (disc_heat.ts, 11.12.2026: the equator's spin with the inner edge of its tilt); at Spin 0 it
  // is flowLight's own law. Inside the horizon, nothing reaches the eye
  float flowKerrLight (vec3 place, vec3 along, float dist, float r, vec4 ray, inout float shifted) {
    float a = u_orbit_spin;
    float m = 2.0 * r;
    float delta = m * m - 2.0 * m + a * a;
    float shift = -40.0;
    if (delta > 0.0) {
      float spread = m * m + a * a;
      float rootBig = sqrt(spread * spread - a * a * delta);
      vec4 metric = vec4(m * sqrt(delta) / rootBig, 2.0 * a / rootBig, rootBig / m, m * inversesqrt(delta));
      vec3 turned = u_turnX_to * place.x + u_turnY_to * place.y + u_turnZ_to * place.z;
      vec3 point = vec3(u_flowFrom * (u_turnY_depth / max(u_turnX_focal, 1.0)) + turned.xy, u_turnY_depth + turned.z);
      // Round the flow's own axis the way Swirl turns it (placeAt); on the axis no way round
      vec2 own = (u_path_wound < 0.0 ? -1.0 : 1.0) * vec2(place.y, -place.x);
      vec3 round = u_turnX_to * own.x + u_turnY_to * own.y;
      float roundLength = length(round);
      round = roundLength > 0.0 ? round / roundLength : vec3(0.0);
      vec3 outward = turned / dist;
      // The way its drawn orbit runs, tipped by its height's swing (placeAt's "along")
      vec3 moving = u_turnX_to * along.x + u_turnY_to * along.y + u_turnZ_to * along.z;
      float movingLength = length(moving);
      moving = movingLength > 0.0 ? moving / movingLength : round;
      shift = flowKerr(m, outward, round, moving, -normalize(point), metric);
      if (ray.w > 0.0) shift += ray.w * (flowKerr(m, outward, round, moving, ray.xyz, metric) - shift);
    }
    float doppler = u_shift_doppler * shift;
    shifted += doppler;
    return shiftLight(doppler, u_heat_beam);
  }

  // The spin the flow's gas turns round (flowKerrLight) as Kerr's ray of each image takes it (pieceSide, kerrLeaving
  // of BEHIND_GLSL, F40): about the flow's own axis at the spin u_orbit_spin, the way its orbit turns where that is
  // above 0, so the ray and the gas take one hole, the observer who turns with space round it seeing both; none at
  // Spin 0. Its tilt out of the hole's own equator is the traced disc's agreed simplification (flowKerrLight).
  // "x" and "y" are the flow's own two directions in the camera's frame: as strokes its turn, on the traced disc's
  // map the turn the map stands for (u_mapX, u_mapY), whose light's time it takes the spin of too (mapDelay)
  vec4 flowKerrWay (vec3 x, vec3 y) {
    if (u_orbit_spin == 0.0) return vec4(0.0);
    vec3 axis = normalize(cross(x, y));
    return vec4(axis * ((u_path_wound < 0.0) == (u_orbit_spin > 0.0) ? 1.0 : -1.0), abs(u_orbit_spin));
  }

  // The spin of hole "which" (0 the main, 1 the second) as Kerr's ray of each of its images takes it (pieceSide,
  // endDelay): round the hole the flow turns about (u_orbit_second) the spin its gas turns round (flowKerrWay, "x"
  // and "y" as it takes them), round the other that hole's own (sideKerr), as the field's stroke takes each (holeKerr)
  vec4 flowHoleKerr (int which, vec3 x, vec3 y) {
    return (which == 1) == (u_orbit_second > 0.5) ? flowKerrWay(x, y) : sideKerr(which);
  }

  // A flow's matter at "place" (device pixels from its hole, in the flow's own axes) in the camera's frame, the
  // picture's x and y and the depth, device pixels at its focal length
  vec3 flowCamera (vec3 place) {
    vec3 turned = u_turnX_to * place.x + u_turnY_to * place.y + u_turnZ_to * place.z;
    return vec3(u_flowFrom * (u_turnY_depth / max(u_turnX_focal, 1.0)) + turned.xy, u_turnY_depth + turned.z);
  }

  // The share of its light, in light, a flow's matter at "place" (device pixels from its hole, in the flow's
  // own axes; its orbit running "along") sends as it reaches the eye, the doublings of its frequency added
  // to "shifted": shifted as the traced disc's gas is (discShift, composite_bodies.ts), at Disc Doppler, which
  // multiplies the whole of the traced disc's shift. Round a hole that does not spin by the step's own laws of a
  // body's shift: it moves on the circular orbit there, inside the last stable one on the plunge from it
  // (discShift's, Schwarzschild's: L = 2 sqrt(3) M, (dr / dtau)^2 = 2 r (r_ms - r)^3 / (3 r_ms r^4), r in M),
  // its speed as the observer at rest beside it counts it (heldStill), Doppler shifted along the way its light
  // leaves for this image ("ray", seenMotion), and climbs out of the hole's well (climbedAt). Round one that
  // spins (u_orbit_spin, F40 of docs/physics_plan.md) it is the traced disc's gas itself (flowKerrLight).
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a
  // decision is taken as recommended), 12.12.2026, F20 of docs/physics_plan.md. What it leaves out:
  // Expansion's well round a still hole (wellOf), which the field's particles climb. Where it stops holding:
  // under Expansion, the more as the growth's own horizon nears the flow; with no growth it is the traced
  // disc's law. What nature's law would cost: Kottler's well and its circular orbits, a few operations a
  // corner and the growth handed the program, no pass
  float flowLight (vec3 place, vec3 along, vec4 ray, inout float shifted) {
    float dist = length(place);
    float r = dist / u_shift_unit;
    if (r <= 0.0) return 1.0;
    if (u_orbit_spin != 0.0) return flowKerrLight(place, along, dist, r, ray, shifted);
    float well = max(1.0 - 1.0 / r, 0.0);
    // In M: the radius, the last stable orbit; its speed circling the hole and its fall
    float m = 2.0 * r;
    float edge = 2.0 * ${LAST_ORBIT.toFixed(1)};
    float circling = inversesqrt(max(m - 3.0, 0.000001));
    float fall = 0.0;
    if (m < edge) {
      circling = ${(2 * Math.sqrt(3)).toFixed(8)} / m;
      float gap = edge - m;
      fall = -sqrt(max(m * 2.0 / (3.0 * edge) * gap * gap * gap, 0.0)) / (m * m);
    }
    vec3 motion = normalize(along) * circling + place / dist * fall;
    motion = heldStill(motion, place, well, vec3(0.0));
    vec3 moving = u_turnX_to * motion.x + u_turnY_to * motion.y + u_turnZ_to * motion.z;
    float doppler = u_shift_doppler * seenMotion(moving, -normalize(flowCamera(place)), ray);
    shifted += doppler;
    return shiftLight(doppler, u_heat_beam) * climbedAt(well, u_shift_doppler, u_heat_beam, shifted);
  }

  // What a pair makes of that light, its image seen from "way" (a unit, from the camera): flowLight counts the gas in the
  // frame of the hole it turns about, where the light keeps the energy it leaves with, and this carries that light into the
  // camera's: 1 / (gamma (1 - beta . n)), n the way it comes, beta the hole's speed when the light left it. And the light
  // climbs out of the other hole's well too, from where the gas stands ("place"). To the power of Disc Doppler, as the rest.
  // A simplification, the operator's yes under the standing word of 09.12.2026, taken 27.12.2026. What it leaves out: the
  // other hole's stretch of space along its radius in the gas's motion, the energy that hole's own motion gives the light
  // that passes it, and the fall of the two toward each other while the light crosses the flow. Where it stops holding:
  // half the other's r_s over its distance, times the gas's speed: 0.6% of the light's frequency 10 r_s out in the default
  // pair, 8% where the holes stand 5 r_s apart (worked out). What nature's law would cost: the light's frequency followed
  // along its ray through the metric of a pair that moves, a ray solved at each corner
  float flowBeside (vec3 place, vec3 way, inout float shifted) {
    float doppler = -u_shift_doppler * (u_carried_slow + log2(max(1.0 + dot(u_carried_to, way), 0.000001)));
    shifted += doppler;
    float away = length(u_turnX_to * place.x + u_turnY_to * place.y + u_turnZ_to * place.z - u_beside_to);
    return shiftLight(doppler, u_heat_beam) * climbedAt(max(1.0 - u_beside_size / max(away, 0.000001), 0.0), u_shift_doppler, u_heat_beam, shifted);
  }

  // A particle appears over the first share of its life and leaves over the last, and is gone once it leaves
  // Gravity Pace's path (onPath)
  float present (float age, float band) {
    return smoothstep(0.0, u_draw_appear, age) * (1.0 - smoothstep(1.0 - u_draw_leave, 1.0, age)) * onPath(age, band);
  }

  // A particle's life at "turns" of its flow's clock (the flow's, its own share of a life added: seed.x): how far into
  // the life it is (x) and which life it is (y), and what that life draws it with: where across the band ("band"),
  // the angle it appeared at ("turn"), its share of the disc's height and its orbit's phase ("lift"). Every life
  // starts at another place
  vec2 lifeAt (float turns, vec4 seed, out float band, out float turn, out vec2 lift) {
    float life = floor(turns);
    float age = turns - life;
    float lives = u_age_lives + life;
    turn = 2.0 * PI * fract(seed.y + lives * 0.6180340);
    band = max(1.0 + (fract(seed.z + lives * 0.7548777) - 0.5) * u_path_spread, 0.05);
    if (u_arms_count > 0.5) {
      // Born on one of the arms, spread over its share of the gap to the next; the fall and the turn then
      // carry every particle born there along one streamline, so each arm is drawn as the spiral the flow's
      // own path winds. The arms stand still while the matter runs along them
      // The arm and the place across it are the whole and the rest of one draw, so neither tells the other:
      // each arm is filled evenly
      float drawnArm = fract(seed.y + lives * 0.6180340) * u_arms_count;
      float arm = min(floor(drawnArm), u_arms_count - 1.0);
      float drawnAcross = drawnArm - arm;
      // Thick in its middle and thinning to both sides, as a crest of matter is: a bell (the logistic one, its
      // width at half its height the arm's), which an arm as wide as its gap gives up for an even circle
      float crest = 0.002 + 0.996 * drawnAcross;
      float across = mix(0.2836 * log(crest / (1.0 - crest)), drawnAcross - 0.5, u_arms_width);
      // An arm with a pitch is a logarithmic spiral: born farther out, born turned back by its wind
      turn = 2.0 * PI * (arm + across * u_arms_width) / u_arms_count + u_arms_turn + u_arms_wind * log(band);
    }
    // Its share of the disc's height and its orbit's phase, drawn from its own numbers anew every life, or
    // once for good: the share evenly from 0 to the whole, bent by the draw's power and blended toward a
    // bell (the heights of orbits whose tips follow a Rayleigh law fall as a Gaussian, about half the
    // thickness wide), the phase over the share of a turn Phase Spread gives
    float drawn = lives * u_draw_anew;
    lift = vec2(
      fract(seed.w * 13.0 + seed.z * 7.0 + drawn * 0.4142136),
      2.0 * PI * u_draw_phase * fract(seed.y * 11.0 + seed.w * 5.0 + drawn * 0.2360680));
    float even = pow(max(lift.x, 0.000001), u_shape_bend);
    lift.x = u_shape_bell > 0.0 ? mix(even, 0.5 * sqrt(-2.0 * log(max(1.0 - lift.x, 0.0001))), u_shape_bell) : even;
    return vec2(age, life);
  }

  // A point of a particle's trail as one image's light shows it (seenEnd): its place (device pixels from the hole,
  // in the flow's own axes), the way its orbit runs there (placeAt's "along"), where the camera draws it (seen),
  // its age in its life and its band, which its light is told by (present), and the life it is of
  struct FlowEnd {
    vec3 place;
    vec3 along;
    vec3 seen;
    float age;
    float band;
    float life;
  };

  // Point "k" of the trail (0 the particle, PIECES the end of its tail) of the particle whose clock stands at
  // "turns": where it stood k pieces of a life before, in the life its clock is in; before that life's birth it
  // was nowhere, so a point older than the birth stands at it
  FlowEnd endAt (float turns, float k, vec4 seed) {
    float band;
    float turn;
    vec2 lift;
    vec2 life = lifeAt(turns, seed, band, turn, lift);
    FlowEnd end;
    end.age = max(life.x - k * u_age_piece, 0.0);
    end.place = placeAt(end.age, band, turn, lift, end.along);
    end.seen = seen(end.place);
    end.band = band;
    end.life = life.y;
    return end;
  }

  // Where among the numbers a trail keeps from its asks on (v_asks, v_left0 to v_left5) the s of point "k" at image
  // "image" stands: after the asks' two, an image's points after the other's. The lines' table holds those numbers in
  // their order, past its first CUT_TEXELS texels (flowLookupVertexShaderSource)
  int keptAt (int image, int k) {
    return 2 + image * (PIECE_COUNT + 1) + k;
  }
`

// A flow's trails timed and cut once a frame, before its draws (keepTrails in particle_renderer.ts): a pass of points,
// one a particle, that draws nothing and keeps by transform feedback what every corner of its trail reads. A program of
// its own, as the stars' cut is: a card runs as many vertices at once as the program's registers leave room for, whatever
// each of them runs, and the light time's solve takes 69 of fxc's where the strokes take 43 (docs/frame_cost.md)
export const flowCutVertexShaderSource = MODERN_VERTEX + `
${FLOW_GLSL}${LIGHT_TIME_GLSL}${LIGHT_DELAY_GLSL}
  // What the pass that cuts a particle's trail keeps (trailCuts), by transform feedback: its pieces' turns at
  // the primary image (0 to 2) and the second (3 to 5), the slices past one a piece the trail asks at each (v_asks'
  // first two), and how many lives before now each image's light left each of its points (keptAt's 26: v_asks' last
  // two, then v_left0 to v_left5)
  varying vec4 v_turns0;
  varying vec4 v_turns1;
  varying vec4 v_turns2;
  varying vec4 v_turns3;
  varying vec4 v_turns4;
  varying vec4 v_turns5;
  varying vec4 v_asks;
  varying vec4 v_left0;
  varying vec4 v_left1;
  varying vec4 v_left2;
  varying vec4 v_left3;
  varying vec4 v_left4;
  varying vec4 v_left5;

  // How many lives the light of image "order" (0 the primary, 1 the second, 2 the third) takes from a place of the
  // traced disc's map ("place": texels from the hole, in the flow's own axes) to the lens's camera, u_delay_camera
  // Schwarzschild radii from the hole on the way the camera's frame looks ahead (right, down, ahead: the frame
  // u_mapX, u_mapY and u_mapZ give the flow's axes in, as the composite's u_discX and u_discY read the map). The
  // composite follows each pixel's ray through the disc's plane nearest first (discLight), a half turn round the hole
  // a crossing, so the map of crossing "order" holds the place at its image of that order: the ray from the camera
  // that sweeps psi round the hole to it, its angle from the camera's way (the primary), 2 pi - psi the other way
  // round (the second), 2 pi + psi (the third, once round the photon sphere). Its b is solved as imageShift and
  // lightDelay solve it (imageImpact), from the thin lens's b of that image, the third's from the second's, and
  // its time is the light time's table's (imageTime), Kerr's round a spin (kerrImageTime: the spin the flow's gas
  // turns round, flowKerrWay, the light's angular momentum about it of the way the image goes round, the second's
  // the other way), McVittie's clock while the camera moves with the growth (mcVittieTime, F41), as lightDelay takes
  // each. The light leaves the camera ahead, so no place on the map lies behind it, which lightDelay trades
  float mapDelay (vec3 place, float order) {
    vec3 at = (u_mapX_to * place.x + u_mapY_to * place.y + u_mapZ_to * place.z) * u_mapX_unit;
    float camera = max(u_delay_camera, ${CLOSEST_CAMERA.toFixed(1)});
    float size = length(at);
    // no nearer than the horizon's hundredth, where the climb out of the well is finite
    float far = max(size, 1.01);
    float psi = angleOf(length(at.xy), -at.z);
    // The thin lens's b of the image, the straight line's from the camera with a floor under it for a place on the
    // sight itself (lightDelay's)
    float straight = max(camera * length(at.xy) / max(length(at + vec3(0.0, 0.0, camera)), 0.000001), 0.0001);
    float behind = -far * cos(psi);
    float ring = behind > 0.0 ? 2.0 * behind * camera / (camera + behind) : 0.0;
    float root = sqrt(straight * straight + 4.0 * ring);
    float start = order < 0.5 ? 0.5 * (straight + root) : max(0.5 * (root - straight), SHADOW_RADII);
    float sweep = order < 0.5 ? psi : (order < 1.5 ? 6.2831853 - psi : 6.2831853 + psi);
    float b = imageImpact(far, sweep, camera, 0.0, start);
    float swept = sweep + cameraLeg(b, camera);
    float time = imageTime(far, swept, b, camera);
    vec4 kerr = imageGrowth != 0.0 ? vec4(0.0) : flowKerrWay(u_mapX_to, u_mapY_to);
    if (kerr.w > 0.0) {
      vec3 turn = cross(vec3(0.0, 0.0, camera), at);
      float turning = length(turn);
      float spin = turning > 0.000001 * camera * size ? kerr.w * dot(turn, kerr.xyz) / turning : 0.0;
      if (order > 0.5 && order < 1.5) spin = -spin;
      if (spin != 0.0) time = kerrImageTime(far, sweep, swept, camera, spin);
      time += kerrTilt(vec3(0.0, 0.0, -1.0), at, kerr, spin, order > 0.5 && order < 1.5, far, sweep, b, camera);
    }
    if (imageGrowth != 0.0) time = mcVittieTime(time, far, swept, b, camera, false);
    return time / u_delay_light;
  }

  // How many lives the light of image "order" takes from the end "end" to the camera, less those every body's light
  // shares (u_delay_shared, the light from the pivot's depth straight ahead, as the field's step counts it): as
  // strokes along that image's own ray round the hole whose image it is, the one it stands nearer in that hole's own
  // radii, by the field's own text (lightDelay of step_retarded.ts), the straight line's with no hole in front of the
  // camera; on the traced disc's map along the ray of its crossing from the lens's camera (mapDelay)
  float endDelay (FlowEnd end, float order) {
    if (!FLOW_3D) return mapDelay(end.place, order) - u_delay_shared;
    vec3 eye = vec3(u_sideEye_vanish, u_sideEye_focal);
    vec2 at = u_zoom_centre + (end.seen.xy - u_zoom_centre) * u_zoom_zoom;
    float away = end.seen.z;
    vec4 hole = vec4(0.0);
    imageKerr = vec4(0.0);
    if (u_side_on > 0.0 && (u_sideMain.z > 0.0 || u_sideSecond.z > 0.0)) {
      int which = imagedBy(at, away, u_sideMain, u_sideSecond, eye);
      hole = which == 0 ? u_sideMain : u_sideSecond;
      // Round the hole whose image it is while it spins, Kerr's time round its spin as its ray's way takes it
      // (flowHoleKerr, pieceImage's kerrLeaving); the camera that moves with a growth stands round a still hole alone
      if (imageGrowth == 0.0) imageKerr = flowHoleKerr(which, u_turnX_to, u_turnY_to);
    }
    float seed = 0.0;
    return lightDelay(vec3((at - eye.xy) * (away / eye.z), away), hole, eye, u_delay_light, order > 0.5, seed) - u_delay_shared;
  }

  // The root s = d(s) of the line through two of the solve's points (s0, d0) and (s1, d1), its slope held within
  // light's own (retardedDelay's); one point alone (s1 = s0), the delay itself
  float delayRoot (float s0, float d0, float s1, float d1) {
    float slope = abs(s1 - s0) > 0.000001 ? clamp((d1 - d0) / (s1 - s0), -0.999, 0.999) : 0.0;
    return (d1 - slope * s1) / (1.0 - slope);
  }

  // How many lives before now (s) the light of image "order" the camera sees now left point "k" of the trail of the
  // particle whose clock stands at "turns", and the point where it stood then ("end"), where it is drawn (F4 of docs/physics_plan.md): the crossing of its path with the
  // camera's past light cone, s = d(s), s the lives before now and d the light's lives from where it stood then
  // (endDelay), less those every body's light shares. A flow has no state: placeAt puts a particle at any time, in
  // whichever life its clock is in then, so its past is its own path and no line to an order (the field's
  // worldLine). The solve is the field's for a particle with no kept solve (retardedDelay of step_retarded.ts): the
  // light's time at its place now, at the place that time puts it and at the secant of those two, then the secant
  // of the last two, each slope held within light's own; a flow that runs faster than the scene's light, whose path
  // the cone may cross more than once, is drawn at that secant's root. In one loop whose count the compiler is not
  // told, so it writes the light's time and placeAt out once. With no light's speed (u_delay_light 0) the point
  // where it stands now, s 0. Solved once a frame a point, in the pass before the draws (trailCuts), whose s every
  // corner of the trail's pieces reads (leftAt): a corner places both its piece's ends, so solved there a point is
  // solved some twenty times over
  float seenEnd (float turns, float k, vec4 seed, float order, out FlowEnd end) {
    float s0 = 0.0;
    float d0 = 0.0;
    float s1 = 0.0;
    float d1 = 0.0;
    float s = 0.0;
    int rounds = u_delay_light > 0.0 ? 4 : 1;
    for (int i = 0; i < rounds; i++) {
      s = i > 0 ? delayRoot(s0, d0, s1, d1) : 0.0;
      end = endAt(turns - s, k, seed);
      if (i + 1 < rounds) {
        s0 = s1;
        d0 = d1;
        s1 = s;
        d1 = endDelay(end, order);
      }
    }
    return s;
  }

  // A point of a trail (seenEnd) as a corner places it before the holes' rays move it: on the layer at the camera's
  // zoom (xy), how far from the camera as a share of the black hole's distance (z), and 1 where Particles on Sheet
  // lays it, which the rays then do not move (w)
  vec4 trailPoint (FlowEnd end) {
    float laid = u_ride_share > 0.0 && rideShare(dot(u_inPlaneH_step, end.place) + u_inPlaneH_centre) > 0.0 ? 1.0 : 0.0;
    return vec4(u_zoom_centre + (end.seen.xy - u_zoom_centre) * u_zoom_zoom, end.seen.z, laid);
  }

  // A particle's trail timed and cut once a frame, by a pass of points that draws nothing: how many lives
  // before now the light left each of its points (seenEnd), which its corners read (leftAt), how far each piece's
  // path turns round the centre where its image sweeps at each image (pieceTurn, 0 where it does not, where the
  // piece is not drawn, before the particle's birth, across a rebirth or gone near the camera, and where it is laid
  // on the sheet), kept by transform feedback with the slices past one a piece those turns ask (slicesAsked), which
  // the flow's spares are drawn for (flowLookupVertexShaderSource). Each image's points stand where the light of
  // that image left them: the primary's, then the second's where one is drawn (imagesDrawn of particle_renderer.ts), or
  // on the traced disc's map those of the crossing the map is drawn for (u_delay_order), in one loop whose count the
  // compiler is not told
  void trailCuts (float turns, vec4 seed) {
    float turnsAt[${2 * FLOW_SEGMENTS}];
    for (int p = 0; p < 2 * PIECE_COUNT; p++) turnsAt[p] = 0.0;
    float kept[${4 * LEFT_TEXELS}];
    for (int n = 0; n < ${4 * LEFT_TEXELS}; n++) kept[n] = 0.0;
    vec2 asks = vec2(0.0);
    FlowEnd newer = FlowEnd(vec3(0.0), vec3(0.0), vec3(0.0), 0.0, 0.0, 0.0);
    int points = (PIECE_COUNT + 1) * (u_side_on > 0.0 && u_sideEye_rayImage > 0.0 ? 2 : 1);
    for (int j = 0; j < points; j++) {
      int image = j / (PIECE_COUNT + 1);
      int k = j - image * (PIECE_COUNT + 1);
      FlowEnd older;
      kept[keptAt(image, k)] = seenEnd(turns, float(k), seed, FLOW_3D ? float(image) : u_delay_order, older);
      if (k > 0) {
        vec4 from = trailPoint(older);
        vec4 to = trailPoint(newer);
        bool drawn = u_turnY_depth >= 0.0 && newer.life == older.life && present(newer.age, newer.band) > 0.0 && min(from.z, to.z) > u_style_fadeTo;
        float imaged = drawn && from.w + to.w <= 0.0 ? 1.0 : 0.0;
        float turned = turnSide(image > 0, imaged, u_place_width * u_zoom_zoom, from.xy, to.xy, vec2(from.z, to.z));
        turnsAt[image * PIECE_COUNT + k - 1] = turned;
        if (image > 0) asks.y += slicesAsked(turned) - 1.0;
        else asks.x += slicesAsked(turned) - 1.0;
      }
      newer = older;
    }
    v_turns0 = vec4(turnsAt[0], turnsAt[1], turnsAt[2], turnsAt[3]);
    v_turns1 = vec4(turnsAt[4], turnsAt[5], turnsAt[6], turnsAt[7]);
    v_turns2 = vec4(turnsAt[8], turnsAt[9], turnsAt[10], turnsAt[11]);
    v_turns3 = vec4(turnsAt[12], turnsAt[13], turnsAt[14], turnsAt[15]);
    v_turns4 = vec4(turnsAt[16], turnsAt[17], turnsAt[18], turnsAt[19]);
    v_turns5 = vec4(turnsAt[20], turnsAt[21], turnsAt[22], turnsAt[23]);
    v_asks = vec4(asks, kept[2], kept[3]);
${Array.from({ length: LEFT_TEXELS - 1 }, (_, n) => `    v_left${n} = vec4(${[4, 5, 6, 7].map(at => `kept[${4 * n + at}]`).join(', ')});`).join('\n')}
  }

  void main () {
    sideCamera();
    // The traced disc's map is timed from the lens's camera, which moves with the growth by its own (mapDelay)
    if (!FLOW_3D) {
      imageMass = 1.0;
      imageGrowth = u_mapY_growth;
      imagePaired = 0.0;
    }
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    // Its clock: which life it is in and how far into it (lifeAt)
    trailCuts(u_age_phase + a_flowSeed.x, a_flowSeed);
  }
`

// The strokes: a quad a piece of every particle's trail, and the spares its pieces ask
export const flowVertexShaderSource = MODERN_VERTEX + `
  attribute vec4 a_flowCorner;  // x: 0 at the piece's newer end, 1 at its older; y: the side; z: the piece, from the particle back, or the spare among its instance's
${FLOW_GLSL}
  varying vec2 v_ends;
  varying float v_across;
  varying float v_halfWidth;
  varying vec4 v_color;

  // The s of point "k" of a particle's trail at image "image", as the pass before the draws solved it (trailCuts)
  float leftAt (int particle, int image, int k) {
    int at = keptAt(image, k);
    int texel = at / 4;
    return lookupOf(particle, CUT_TEXELS + texel)[at - 4 * texel];
  }

  void main () {
    sideCamera();
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_color = vec4(0.0);
    v_roundPath = vec4(0.0);
    v_roundFirst = vec4(0.0);
    v_roundLast = vec4(0.0);

    // The particle, the piece this quad draws and its slice (pieceSlice): a piece's own quad its first slice, of
    // those the flow's table gives it where the rays sweep the pieces' images (u_cuts 1); a spare, FLOW_SEGMENTS
    // an instance, the one it finds by the trails' sums (spareOf, u_cuts 3), leaving at once past them
    vec4 seed = a_flowSeed;
    float piece = a_flowCorner.z;
    float slice = 0.0;
    float slices = 1.0;
    int particle = gl_InstanceID;
    if (u_cuts > 2.5) {
      if (!spareOf(float(gl_InstanceID * PIECE_COUNT) + a_flowCorner.z, particle, piece, slice, slices)) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      seed = lookupOf(particle, 0);
    } else if (u_cuts > 0.5) {
      slices = cutsOf(lookupOf(particle, 1), int(piece));
    }

    // Its clock: which life it is in and how far into it (lifeAt)
    float turns = u_age_phase + seed.x;

    // The piece runs from where the particle was to where it was a little later, before its birth nowhere, each end
    // where it stood when the light of this draw's image left it (on the traced disc's map, the image of the crossing
    // the map is drawn for), as many lives before now as the pass before the draws solved (leftAt), in one loop whose
    // count the compiler is not told
    FlowEnd ends[2];
    int endCount = u_second > 1.5 ? 1 : 2;
    for (int e = 0; e < endCount; e++) {
      float s = u_delay_light > 0.0 ? leftAt(particle, int(u_second), int(piece) + e) : 0.0;
      ends[e] = endAt(turns - s, piece + float(e), seed);
    }
    FlowEnd newerEnd = ends[0];
    FlowEnd olderEnd = ends[1];
    // The trail dims toward its tail as a power of what is left of it (the square by default), so the
    // particle itself stands out
    float leftNewer = 1.0 - piece / PIECES;
    float leftOlder = 1.0 - (piece + 1.0) / PIECES;
    float lightNewer = present(newerEnd.age, newerEnd.band) * pow(max(leftNewer, 0.000001), u_style_trail);
    float lightOlder = present(olderEnd.age, olderEnd.band) * pow(max(leftOlder, 0.000001), u_style_trail);
    // A piece whose two ends' light left in two lives joins two particles: it is not drawn
    if (lightNewer <= 0.0 || u_turnY_depth < 0.0 || newerEnd.life != olderEnd.life) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    // A stroke that comes near the camera fades out and is gone before it would cross the whole frame
    vec3 alongOlder = olderEnd.along;
    vec3 alongNewer = newerEnd.along;
    vec3 placeOlder = olderEnd.place;
    vec3 placeNewer = newerEnd.place;
    vec3 from = olderEnd.seen;
    vec3 to = newerEnd.seen;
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
        // Distances from the camera in CSS pixels
        float holeAway = u_turnY_depth / u_turnZ_ratio;
        float fromAway = from.z * holeAway;
        float toAway = to.z * holeAway;
        from.xy = laidOn(from.xy / u_turnZ_ratio, fromAway, laidFrom, shareOlder) * u_turnZ_ratio;
        to.xy = laidOn(to.xy / u_turnZ_ratio, toAway, laidTo, shareNewer) * u_turnZ_ratio;
        float laidOlder = mix(fromAway, laidFrom.z, shareOlder) / holeAway;
        float laidNewer = mix(toAway, laidTo.z, shareNewer) / holeAway;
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
    // by its own depth, and each end is drawn where the holes' rays show it, at the image this draw is of
    // (Ray Image)
    float own = fract(seed.w * 29.0 + seed.x * 17.0);
    float width = u_place_width * u_zoom_zoom;
    float toNewer = 1.0 - a_flowCorner.x;
    // The slice of the piece this corner draws, where the rays sweep its image round a ring (pieceSlice), and
    // how far along the piece its end lies
    vec2 away = vec2(awayOlder, awayNewer);
    vec2 cut;
    vec4 sector;
    vec4 path;
    vec2 places;
    if (!sliceSide(slice, slices, imaged, width, start, finish, away, cut, sector, path, places)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float share = mix(cut.x, cut.y, toNewer);
    vec4 moved;
    vec2 front;
    vec4 shape;
    vec4 ray;
    vec4 maps;
    float lit = pieceSide(start, finish, away, toNewer, imaged, flowHoleKerr(0, u_turnX_to, u_turnY_to), flowHoleKerr(1, u_turnX_to, u_turnY_to), sector, moved, front, shape, ray, maps);
    if (lit <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // What is laid on the sheet is drawn over the picture where the sheet lays it, as the field's matter there is
    // (stroke in step_stroke.ts): Sheet Through Lens's share of what lies behind the nearer hole goes to the lens
    bool laidOver = imaged < 0.5 && u_side_on > 0.0;
    if (laidOver) {
      float nearer = u_sideMain_radius > 0.0 ? u_sideMain_away : u_sideSecond_away;
      if (u_sideSecond_radius > 0.0) nearer = min(nearer, u_sideSecond_away);
      front = 1.0 - vec2(ridersThrough(away.x, nearer), ridersThrough(away.y, nearer));
    }
    float frontOlder = front.x > own ? 1.0 : 0.0;
    float frontNewer = front.y > own ? 1.0 : 0.0;
    v_front = mix(frontOlder, frontNewer, toNewer);
    v_cut = vec2(0.0);
    // The image's light is its area's in front of the holes; behind them the lens's own reading holds it
    shape = mix(vec4(1.0, 0.0, 0.0, 1.0), shape, v_front);
    // The line as the rays carry it there, from its own way on the picture; one thinner than a pixel is drawn
    // a pixel wide and dimmed by the area it would cover
    vec4 lie;
    float light;
    vec2 pixel = sideCorner(start, finish, moved, maps, shape, sector, path, places, width, toNewer, a_flowCorner.y, lie, light);
    // and the rest is hidden, pixel by pixel, where the piece passes behind a hole, its middle told as the sheet's
    // own lines are (gridFragmentShaderSource)
    if (laidOver && frontOlder + frontNewer > 0.0) {
      vec4 outlines = sideOutlines();
      vec2 middle = 0.5 * (start + finish);
      float depth = 0.5 * (away.x + away.y);
      v_roundPath = vec4(u_sideMain_centre, u_sideSecond_centre);
      if (u_sideMain_radius > 0.0 && depth > u_sideMain_away) v_roundLast.z = max(shadowToward(middle - u_sideMain_centre, u_sideMain_radius, outlines.xy), u_sideMain_radius * u_ride_body);
      if (u_sideSecond_radius > 0.0 && depth > u_sideSecond_away) v_roundLast.w = shadowToward(middle - u_sideSecond_centre, u_sideSecond_radius, outlines.zw);
    }

    float lightOwn = lit * u_light_brightness * mix(u_style_dimmest, 1.0, seed.w) * mix(lightOlder, lightNewer, share) * smoothstep(u_style_fadeTo, u_style_fadeFrom, nearest);
    v_ends = lie.xy;
    v_across = lie.z;
    v_halfWidth = lie.w;
    // Its light at this corner's end as it reaches the eye, shifted as the traced disc's gas is (flowLight),
    // the camera's own climb with it, in the screen's numbers. Under Disc Heat the gas is a black body at its
    // share of Disc Temperature, its whole light the fourth power of its heat, seen at its heat times g, as
    // bright to the eye at the hottest ring, unshifted, as the flow's own colour (heatColor; the traced disc's
    // in composite_bodies.ts); without, the flow's colour turns toward the ring's two by Disc Tint. Growing space
    // stretches its light on the straight line from it to the camera, as the stars' (starLight, E9; its
    // simplification's three facts there), at any Disc Doppler and round no hole too, as the traced disc's
    vec3 colour = u_light_colour;
    vec3 place = mix(placeOlder, placeNewer, share);
    float grown = u_away_growth != 0.0 ? u_away_growth * length(flowCamera(place)) : 0.0;
    if (u_shift_unit > 0.0 || grown != 0.0) {
      float shifted = u_shift_climb + grown;
      float kept = shiftLight(grown, u_heat_beam);
      // At Disc Doppler 0 nothing else is shifted, as the traced disc's light is not (discSeen)
      if (u_shift_unit > 0.0 && u_shift_doppler > 0.0) {
        kept *= flowLight(place, mix(alongOlder, alongNewer, share), ray, shifted);
        if (u_beside_size > 0.0) {
          // (from where its image is seen, off the camera's zoom)
          vec2 image = u_zoom_centre + (mix(start + moved.xy, finish + moved.zw, toNewer) - u_zoom_centre) / u_zoom_zoom;
          kept *= flowBeside(place, normalize(vec3(image - u_place_hole + u_flowFrom, u_turnX_focal)), shifted);
        }
      }
      // Its colour by the camera's own motion, whose light is the composite's (camera_motion.ts)
      if (u_cameraMotion_rest > 0.0) shifted += motionTone(u_zoom_centre + (mix(start, finish, toNewer) - u_zoom_centre) / u_zoom_zoom);
      if (u_shift_unit > 0.0 && u_heat_share > 0.0) {
        // Its inner edge is the last stable orbit of its tilt round a spin (u_orbit), as the traced disc's is
        float heat = u_heat_share * (u_orbit_spin != 0.0
          ? discHeat(length(place) / u_shift_unit, SHADOW_RADII, u_orbit_last, u_orbit_peak)
          : discHeat(length(place) / u_shift_unit, SHADOW_RADII, ${LAST_ORBIT.toFixed(1)}, ${discHeatPeak(LAST_ORBIT)}));
        vec3 hot = heatColor(u_heat_kelvin * exp2(heat + shifted)) * (u_heat_scale * exp2(4.0 * heat) * kept * dot(pow(colour, vec3(SCREEN_GAMMA)), LUMA));
        colour = pow(hot, vec3(1.0 / SCREEN_GAMMA));
      } else {
        colour = shiftTint(colour, shifted * u_shift_tint, u_toward_colour, u_away_colour) * pow(kept, 1.0 / SCREEN_GAMMA);
      }
      // A colour past the layer's white sends its excess as light
      float most = max(colour.r, max(colour.g, colour.b));
      if (most > 1.0) {
        colour /= most;
        lightOwn *= most;
      }
    }
    v_color = vec4(colour, min(lightOwn * light * u_seen, 1.0));
    gl_Position = vec4(pixel / u_resolution * 2.0 - 1.0, lineOrder(mix(away.x, away.y, toNewer), mix(start, finish, toNewer)), 1.0);
  }
`

// The strokes on the traced disc's map (drawDiscMap), which lays the equator straight on: no camera, no hole's rays, no
// sheet and no shift of light, each a number the map's draws are always sent (sendFlows), so none of it is in its text
export const flowMapVertexShaderSource = heldText(flowVertexShaderSource, {
  u_turnX_focal: 0, u_side_on: 0, u_ride_share: 0, u_shift_unit: 0, u_away_growth: 0, u_cuts: 0, u_second: 0, u_order: 0
})

// The slices a trail hands its pieces at one image, from how far each piece's path turns round the centre where
// its image sweeps (pieceTurn, 0 where it does not or the piece is not drawn), into "count" (shareSlices), and
// packed four bits a piece, six pieces a number of 24 bits, which a float holds whole (shareCuts). "given" is
// the slices past one a piece the trail is given, what its pieces ask wherever the flow's spares reach every
// trail's ask (FLOW_SPARES): then each piece is cut as its turn asks. Given fewer, each piece first takes what
// it asks as far as PIECE_SLICES, and the rest go a slice at a time to the piece
// whose slices then turn the most, as far as each asks (slicesAsked); where the pieces ask more than "given" for
// their first PIECE_SLICES, the spares go a slice at a time the same way, PIECE_SLICES a piece at most
const SHARE_GLSL = `
  const int SHARE_PIECES = ${FLOW_SEGMENTS};
  const int MOST_SPARES = ${FLOW_SEGMENTS * (MOST_SLICES - 1)};

  void shareSlices (float turns[${FLOW_SEGMENTS}], float given, out float count[${FLOW_SEGMENTS}]) {
    float most[${FLOW_SEGMENTS}];
    float first = 0.0;
    float all = 0.0;
    for (int p = 0; p < SHARE_PIECES; p++) {
      count[p] = slicesAsked(turns[p]);
      most[p] = min(count[p], PIECE_SLICES);
      first += most[p] - 1.0;
      all += count[p] - 1.0;
    }
    if (all <= given) return;
    bool fits = first <= given;
    float left = fits ? given - first : given;
    for (int p = 0; p < SHARE_PIECES; p++) {
      float asked = count[p];
      count[p] = fits ? most[p] : 1.0;
      if (fits) most[p] = asked;
    }
    for (int s = 0; s < MOST_SPARES; s++) {
      if (left < 0.5) break;
      int best = -1;
      float widest = 0.0;
      for (int p = 0; p < SHARE_PIECES; p++) {
        float each = turns[p] / count[p];
        if (count[p] < most[p] && each > widest) {
          widest = each;
          best = p;
        }
      }
      if (best < 0) break;
      count[best] += 1.0;
      left -= 1.0;
    }
  }

  vec2 shareCuts (float turns[${FLOW_SEGMENTS}], float given) {
    float count[${FLOW_SEGMENTS}];
    shareSlices(turns, given, count);
    vec2 words = vec2(0.0);
    for (int p = SHARE_PIECES - 1; p >= 0; p--) words[p / 6] = words[p / 6] * 16.0 + count[p];
    return words;
  }
`

// The sum of a flow's trails' asks across the flow (FLOW_SCAN_RADIX in flows.ts): a pass of points, one a
// particle, each the sum of RADIX numbers a stride apart up to its own, kept by transform feedback. A particle
// after one pass holds the sum of the last RADIX particles' asks up to its own, after the next the last RADIX
// squared, so after the passes whose strides reach the flow's count every particle holds the sum of all up to it
export const flowScanVertexShaderSource = MODERN_VERTEX + `
${Array.from({ length: FLOW_SCAN_RADIX }, (_, m) => `  attribute vec2 a_sum${m};`).join('\n')}
  varying vec2 v_sum;

  void main () {
    v_sum = ${Array.from({ length: FLOW_SCAN_RADIX }, (_, m) => `a_sum${m}`).join(' + ')};
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
  }
`

// The flow's table, which its spares find their trails in (spareOf in flowVertexShaderSource) and its corners how long
// ago each point's light left it (leftAt): a point to each texel, FLOW_LOOKUP_TEXELS a particle. Each trail is given
// the slices past one a piece its pieces ask (a_asks), or where the flow asks more in all than FLOW_SPARES a particle at an image (a_total, the sum over the flow) its share of
// them, the sums of what is given up to each particle being the sums of the asks scaled down and rounded down
// (FLOW_SPARES' simplification, its three facts over it in flows.ts). Its texels: the particle's own numbers;
// its pieces' slices at both images (shareCuts: x and y the primary's, z and w the second's); the spares
// given up to and with it at both images (x, y) and its own (z, w); and from the fourth on what its pass kept from
// its asks on, as it stands (trailCuts), the stars' traces having none
export const flowLookupVertexShaderSource = MODERN_VERTEX + `
  attribute vec4 a_turns0;      // its pieces' turns at the primary image (trailCuts), four a number
  attribute vec4 a_turns1;
  attribute vec4 a_turns2;
  attribute vec4 a_turns3;      // and at the second
  attribute vec4 a_turns4;
  attribute vec4 a_turns5;
  attribute vec4 a_asks;        // the slices past one a piece its trail asks at both images (x, y), and what a flow keeps after them
  attribute vec2 a_sums;        // the asks summed over the flow up to and with this particle
  attribute vec2 a_total;       // and over the whole flow
  attribute vec4 a_seed;        // its own numbers (flows.ts)
${Array.from({ length: LEFT_TEXELS - 1 }, (_, n) => `  attribute vec4 a_left${n};`).join('\n')}
  uniform float u_spares;       // the spares the flow draws at each image, FLOW_SPARES a particle
  flat out vec4 v_texel;
${SLICES_GLSL}${SHARE_GLSL}
  const int LOOKUP_WIDTH = ${FLOW_LOOKUP_WIDTH};
  const int LOOKUP_ROWS = ${FLOW_LOOKUP_ROWS};
  const vec2 LOOKUP_SIZE = vec2(${FLOW_LOOKUP_WIDTH}.0, ${FLOW_LOOKUP_HEIGHT}.0);

  // What a trail is given at both images: the spares given up to and with it (x, y) and its own (z, w), from its
  // asks summed up to and with it, its own and the whole flow's, of the spares the flow draws at an image
  vec4 givenTo (vec2 sums, vec2 asks, vec2 total, float spares) {
    vec2 share = vec2(total.x > spares ? spares / total.x : 1.0, total.y > spares ? spares / total.y : 1.0);
    vec2 upTo = floor(sums * share);
    return vec4(upTo, upTo - floor((sums - asks) * share));
  }

  void main () {
    int k = gl_VertexID;
    int particle = gl_InstanceID;
    int row = particle / LOOKUP_WIDTH;
    gl_Position = vec4((vec2(particle - row * LOOKUP_WIDTH, row + k * LOOKUP_ROWS) + 0.5) / LOOKUP_SIZE * 2.0 - 1.0, 0.0, 1.0);
    gl_PointSize = 1.0;
    vec4 given = givenTo(a_sums, a_asks.xy, a_total, u_spares);
    if (k >= ${CUT_TEXELS}) {
      vec4 left[${LEFT_TEXELS}] = vec4[${LEFT_TEXELS}](a_asks, ${Array.from({ length: LEFT_TEXELS - 1 }, (_, n) => `a_left${n}`).join(', ')});
      v_texel = left[k - ${CUT_TEXELS}];
    } else if (k == 0) {
      v_texel = a_seed;
    } else if (k == 1) {
      float primary[${FLOW_SEGMENTS}] = float[${FLOW_SEGMENTS}](a_turns0.x, a_turns0.y, a_turns0.z, a_turns0.w, a_turns1.x, a_turns1.y, a_turns1.z, a_turns1.w, a_turns2.x, a_turns2.y, a_turns2.z, a_turns2.w);
      float second[${FLOW_SEGMENTS}] = float[${FLOW_SEGMENTS}](a_turns3.x, a_turns3.y, a_turns3.z, a_turns3.w, a_turns4.x, a_turns4.y, a_turns4.z, a_turns4.w, a_turns5.x, a_turns5.y, a_turns5.z, a_turns5.w);
      v_texel = vec4(shareCuts(primary, given.z), shareCuts(second, given.w));
    } else {
      v_texel = given;
    }
  }
`

// The fragment shaders of the two: the table's texel as its point hands it, and nothing for the sums, whose
// points the rasterizer drops
export const flowLookupFragmentShaderSource = `#version 300 es
  precision highp float;
  precision highp int;
  flat in vec4 v_texel;
  out uvec4 texel;

  void main () {
    texel = floatBitsToUint(v_texel);
  }
`

export const flowScanFragmentShaderSource = `#version 300 es
  precision highp float;
  out vec4 texel;

  void main () {
    texel = vec4(0.0);
  }
`
