// The space sheet's GLSL, shared text: how deep a well lies (DENT_GLSL), the sheet as a surface and its pose
// (SHEET_GLSL), and how what is laid on the sheet stands on it (RIDE_GLSL). The grid program draws the
// surface (grid_shaders.ts); the field's step, the flows, the photons and Sheet Marks lay things on it;
// the lattice and the Lensed Grid follow the same well. space_grid.ts sends the numbers (sendSheet)

import { MERGER_GLSL, MERGER_SHEET_ROW } from './merger_ring'
import { RING_GLSL, RING_TONES } from './ring_modes'
import { declareRows, type UniformRows } from './uniform_rows'
import { KERR_SHEET_GLSL } from './sheet_kerr'
import { SHADOW_RADII } from './units'

// A term of a ringing hole as the sheet reads it (ringForms in ring_modes.ts): its pitch (radians a second)
// and fade (1 / seconds), then the complex forms of its shape along the sheet's two directions
const SHEET_RING_ROW = ['pitch', 'fade', 'xx.x', 'xx.y'] as const
const SHEET_RING_FORM_ROW = ['xy.x', 'xy.y', 'yy.x', 'yy.y'] as const

// The two rows of each term, in the order of the terms
export const SHEET_RING_ROWS = [
  ['sheetRing0', 'sheetRingForm0'], ['sheetRing1', 'sheetRingForm1'], ['sheetRing2', 'sheetRingForm2'],
  ['sheetRing3', 'sheetRingForm3'], ['sheetRing4', 'sheetRingForm4']
] as const satisfies readonly (readonly [string, string])[] & { length: typeof RING_TONES }

// How deep the sheet lies, how far a node of the lattice is pulled in and how far the Lensed Grid is drawn in,
// at a distance from a black hole; one text, so the three follow the same law
// The sheet's packed uniforms (uniform_rows.ts), which sendSheet in space_grid.ts sends: a row's components
// in the order they are packed
export const SHEET_ROWS = {
  // The sheet's pose: where its camera sends the plane's first direction, its focal length
  sheetU: ['to.x', 'to.y', 'to.z', 'focal'],
  // Where the sheet's camera sends the plane's second direction, the nearest it draws
  sheetV: ['to.x', 'to.y', 'to.z', 'near'],
  // Where the sheet's camera sends the way the wells go down, the x of its picture's centre
  sheetN: ['to.x', 'to.y', 'to.z', 'centreX'],
  // Where the plane's place over the main hole stands, the y of its picture's centre; the hole is at its
  // well's bottom
  sheetO: ['at.x', 'at.y', 'at.z', 'centreY'],
  // The main hole's well: its throat's radius, its depth there, the depth the hole stands at, a star's
  // surface in throat radii (0 = a hole)
  sheetWell: ['throat', 'depth', 'stands', 'star'],
  // A second hole's well: where it falls on the plane from the main hole, its radius and depth (0 = none)
  sheetWell2: ['at.x', 'at.y', 'radius', 'depth'],
  // A ringing hole's wave on the sheet, its terms the rows below: height, in the plane's units squared (Wave
  // Lift times h D / 2 times a shadow radius, its 1 / r taken out; 0 = none), seconds since it left the hole, the seconds either side of the moment two became one over which the wave of the hole they leave
  // takes over from the pair's (0 = a struck hole's, which starts at the strike)
  sheetWave: ['height', 'since', 'handover', ''],
  // The ringing hole's wave: its source's size, the horizon, beyond which it weakens, how far it travels a second
  sheetWaveSpread: ['edge', 'speed', '', ''],
  // The wave of the hole two leave, read from its table (merger_ring.ts) instead of the terms: the seconds of
  // its first sample from the moment they became one and of a sample, and on, 1 while it is out
  sheetMerger: ['start', 'step', 'on', ''],
  sheetRing0: SHEET_RING_ROW,
  sheetRingForm0: SHEET_RING_FORM_ROW,
  sheetRing1: SHEET_RING_ROW,
  sheetRingForm1: SHEET_RING_FORM_ROW,
  sheetRing2: SHEET_RING_ROW,
  sheetRingForm2: SHEET_RING_FORM_ROW,
  sheetRing3: SHEET_RING_ROW,
  sheetRingForm3: SHEET_RING_FORM_ROW,
  sheetRing4: SHEET_RING_ROW,
  sheetRingForm4: SHEET_RING_FORM_ROW,
  // The pair's spiral wave: height, as the ringing hole's (0 = none), the pair's angle on the sheet, turn of its
  // arms per unit of distance, its source's size, the farther body's orbit, beyond which it weakens
  sheetPairWave: ['height', 'angle', 'pitch', 'edge'],
  // The centre the pair turns around, from the main hole
  sheetPairAt: ['at.x', 'at.y', '', ''],
  // Once the two are one: seconds since then (negative = not yet), how far the wave travels a second, seconds
  // the old wave takes to give way to the new
  sheetPairFront: ['since', 'speed', 'soft', ''],
  // The share of the way the wells are drawn from slowed time to curved space (Well Shape), the sheet's edge,
  // where the well of space stands at no depth, from the main hole, the well of space's unit in the well of
  // time's: a throat radius of it is this many of a well's depth (Well Width over TIME_WELL, space_grid.ts),
  // and the main hole's spin along the sheet's normal, whose equator the main well is (sheet_kerr.ts; 0 = a
  // hole that does not spin, or a star)
  sheetShape: ['space', 'rim', 'scale', 'spin']
} as const satisfies UniformRows

// The packed uniforms of what rides on the sheet (uniform_rows.ts): a row's components in the order they
// are packed, by which the field's step (fillRide in step_sheet.ts) and the flows (particle_renderer.ts)
// are sent them
export const RIDE_ROWS = {
  // The share of the way a particle is laid on the sheet (0 = none), the half thickness of the slab whose
  // particles ride, the share of the riders behind the holes that is seen through the lens (Sheet Through Lens, as
  // the sheet's own lines take it), and how far out what stands at the main hole is seen, in its shadow's radii (1 a
  // hole; a star's or a planet's surface), within which it hides the riders behind it
  ride: ['share', 'slab', 'lensed', 'body'],
  // The share of the slab the ride fades over, the slab's half thickness on the side the well goes down as a
  // multiple of the other's, the share of the sheet's waves the riders go with, the most of a stroke nearer
  // than the near plane that is cut there rather than dropped
  rideShape: ['soft', 'far', 'wave', 'cut']
} as const satisfies UniformRows

export const DENT_GLSL = `  // How deep the sheet lies at a distance from a black hole whose shadow has the radius "edge", as a
  // share of its depth at the shadow's edge. The sheet is drawn in the picture's own measure: a point of
  // it stands where light passing the hole at that distance is seen, and lies as deep as time is slowed at
  // the nearest that light comes to the hole, 1 - sqrt(1 - rs / nearest). Far away that is the Newtonian
  // well, rs / 2r. At the shadow's edge the light skims the photon sphere, 1.5 rs, where a clock runs at
  // 1 / sqrt(3) of its rate, and the sheet stands vertical: light any closer does not come back. The
  // nearest approach of light seen at b is the largest root of r^3 = b^2 (r - rs), and the edge is at
  // b = SHADOW_RADII rs (units.ts), which leaves rs / nearest = x / (3 cos(acos(-x) / 3)) with x = edge / b.
  // Inside the shadow x is edge / edge, which a GPU may round a hair above 1: acos has no answer there, the
  // root is taken of nothing, and the bottom of the well is drawn 2.366 times too deep for that frame. So x
  // stops at 1
  float dent (float away, float edge) {
    float x = min(edge / max(away, edge), 1.0);
    float slowed = 1.0 - sqrt(max(1.0 - x / (3.0 * cos(acos(-x) / 3.0)), 0.0));
    return slowed * 2.3660254;
  }
`

// The space sheet (space_grid.ts) as a surface and its pose: one text for the grid program that draws it,
// the field's step and the flows that lay particles on it. A place of the plane is given from the main hole
// in the plane's units, along its two directions; the surface lies that deep in the wells along the way the
// plane faces; the pose takes it into the space of the camera that sees the sheet (right, down, ahead) and
// draws it there. Lengths are in the plane's units (space_grid.ts), screen places in CSS pixels
// A ringing hole's terms summed along the direction n on the sheet, t seconds after they left
const SHEET_RING_SUM = SHEET_RING_ROWS
  .map(([ring, form]) => `ringTone(u_${ring}_pitch, u_${ring}_fade, u_${ring}_xx, u_${form}_xy, u_${form}_yy, n, emitted)`)
  .join('\n            + ')

export const SHEET_GLSL = `${declareRows(SHEET_ROWS)}
  // The main hole's well is a star's, its surface u_sheetWell_star throat radii out (0 = a hole)
#define SHEET_STAR (u_sheetWell_star >= 1.0)

${DENT_GLSL}
${KERR_SHEET_GLSL}
  // dent() for the well of a star instead of a hole, its surface seen "star" throat radii from its middle
  // (0 = a hole, whose well ends at the horizon), and for a hole spinning at "spin" along the sheet's normal,
  // its well Kerr's equator's: a clock that does not turn against space slowed at the distance the sheet's
  // measure gives (sheet_kerr.ts), its rim the throat's (kerrSheetThroat). Outside the surface the well is the same; within it time
  // is slowed as within a ball of even density, the inner Schwarzschild solution,
  // sqrt(1 - rs / R) * 1.5 - sqrt(1 - rs r^2 / R^3) * 0.5, which meets the outer well at the surface and lies
  // flat at the centre, so the sheet closes in a round bottom. The star's radius R is the nearest approach of
  // light seen grazing its surface. Within it no light is seen, and a point a share u of the way out to the
  // surface on the sheet stands u (a + (1 - a) u) of the way out in the star: that meets the outside, where
  // dr / db = (R - 1.5) / (R - 1) * R / b in rs, with the same slope, so the sheet has no crease at the
  // surface; a stays at 0 or more, the most a star at the photon sphere can match. A surface at the throat's
  // edge or beyond keeps R at 1.5 rs or more, well clear of 9/8 rs, below which no star stands
  float sheetSlow (float away, float edge, float star, float spin) {
    if (spin > 0.0 && star < 1.0) return kerrSheetSlowed(kerrSheetNearest(away / edge, spin), spin) * 2.3660254;
    if (star < 1.0 || away >= star * edge) return dent(away, edge);
    float x = 1.0 / star;
    float shallow = x / (3.0 * cos(acos(-x) / 3.0));
    float share = away / (star * edge);
    float a = max(2.0 - (1.0 - shallow) / max(1.0 - 1.5 * shallow, 0.001), 0.0);
    float within = share * (a + (1.0 - a) * share);
    float rate = 1.5 * sqrt(1.0 - shallow) - 0.5 * sqrt(max(1.0 - shallow * within * within, 0.0));
    return (1.0 - rate) * 2.3660254;
  }

  // The well of curved space, in the same measure as the well of time, as deep as nature has it, in the
  // throat's radii: Flamm's paraboloid, the hole's space in its equator laid out along one more direction,
  // w = 2 sqrt(rs (r - rs)) for the nearest approach r of light seen at "away", or within a star of even
  // density, whose space is a cap of a sphere, w = w(R) - sqrt(a - r^2) + sqrt(a - R^2) with a = R^3 / rs
  // (r a share of the way out in the star as sheetSlow puts it). The throat stands at the shadow's edge,
  // SHADOW_RADII rs. The paraboloid has no bottom far away: it rises as sqrt(r) for ever, so its height at
  // the sheet's edge ("rim") is taken off, and the sheet stands at no depth there. Round a hole spinning at
  // "spin" along the sheet's normal it is Kerr's equator laid out the same way (kerrSheetRise), its throat
  // the rim kerrSheetThroat gives
  float sheetSpace (float away, float edge, float star, float rim, float spin) {
    if (spin > 0.0 && star < 1.0) {
      float edgeAt = kerrSheetNearest(max(rim, edge * 1.01) / edge, spin);
      return max(kerrSheetRise(kerrSheetNearest(away / edge, spin), edgeAt, spin), 0.0);
    }
    float xRim = min(edge / max(rim, edge * 1.01), 1.0);
    float top = sqrt(max(3.0 * cos(acos(-xRim) / 3.0) / xRim - 1.0, 0.0));
    float x = min(edge / max(away, edge), 1.0);
    float rise;
    if (star < 1.0 || away >= star * edge) {
      rise = sqrt(max(3.0 * cos(acos(-x) / 3.0) / x - 1.0, 0.0));
    } else {
      float xs = 1.0 / star;
      float shallow = xs / (3.0 * cos(acos(-xs) / 3.0));
      float share = away / (star * edge);
      float a = max(2.0 - (1.0 - shallow) / max(1.0 - 1.5 * shallow, 0.001), 0.0);
      float within = share * (a + (1.0 - a) * share);
      float surface = 1.0 / shallow;
      float cap = surface * surface * surface;
      float inside = within * surface;
      rise = sqrt(max(surface - 1.0, 0.0)) - 0.5 * (sqrt(max(cap - inside * inside, 0.0)) - sqrt(max(cap - surface * surface, 0.0)));
    }
    // Past the edge the plane lies at no depth: the paraboloid would rise on above it, and what lies on the
    // sheet there (Particles on Sheet, a flow laid on it) would hang over the cut sheet like a ceiling
    // w = 2 rs rise, and rs = edge / SHADOW_RADII
    return max(top - rise, 0.0) * ${2 / SHADOW_RADII};
  }

  // How deep a well lies at "away" from it, in its depth: the well of slowed time as a share of its depth at
  // the shadow's edge, and Well Shape of the way toward the well of curved space, whose throat radii are
  // u_sheetShape_scale of that depth. At Well Shape 1, Well Width 1 and Well Depth 1 the sheet is Flamm's
  // paraboloid itself, or round a spinning hole Kerr's equator, its height at the sheet's edge taken off
  float sheetDent (float away, float edge, float star, float spin) {
    float slow = sheetSlow(away, edge, star, spin);
    return u_sheetShape_space > 0.0 ? mix(slow, u_sheetShape_scale * sheetSpace(away, edge, star, u_sheetShape_rim, spin), u_sheetShape_space) : slow;
  }

  // How deep the wells lie at a place of the plane
  float sheetDepth (vec2 at) {
    float depth = 0.0;
    if (u_sheetWell_depth > 0.0) depth = u_sheetWell_depth * sheetDent(length(at), u_sheetWell_throat, u_sheetWell_star, u_sheetShape_spin);
    // A second black hole dents the sheet the same way, and the dents add up
    if (u_sheetWell2_depth > 0.0) depth += u_sheetWell2_depth * sheetDent(length(at - u_sheetWell2_at), u_sheetWell2_radius, 0.0, 0.0);
    return depth;
  }

  // The main well's rim on the plane: its throat round a hole that does not spin, and round a spinning one the
  // circle light runs round with the spin (kerrSheetThroat), inside the round throat its measure is in
  float sheetRim () {
    return u_sheetShape_spin > 0.0 ? u_sheetWell_throat * kerrSheetThroat(u_sheetShape_spin) : u_sheetWell_throat;
  }

  // How far a gravitational wave reaches from its source's middle: the distance there, and within the source
  // its own size. Outside the source its strain falls as 1 / r, the leading term of the field its stress sends
  // (2 G d2I/dt2 / (c^4 r) at the time it left, in Lorenz's gauge, which holds down to the source's size). Within
  // it that stress lies on the orbit of the farther body, or on the horizon of a ringing hole, and the leading
  // term of the field a slow shell sends is the same everywhere inside it: the strain there is the one at its
  // edge, in size and in the time it left, and the surface is whole across the edge
  float sheetAway (float dist, float source) {
    return max(dist, source);
  }

${RING_GLSL}
${MERGER_GLSL}

  // How far the sheet's waves lift it at a place of the plane, given from the main hole, along the way the
  // wells go down: a diagram of the strain of the wave that passes there, Wave Lift times the stretch h R / 2
  // it gives one shadow radius R of space across its way. The pair's spiral wave rises where the wave
  // stretches space along the line the two stood on as it left, and sinks where it squeezes: -2 h_tt for t
  // across the way the wave goes, the transverse strain of a quadrupole in the sheet; the wave of a struck hole
  // the same way, in its tones (ring_modes.ts), its shape as it left read along the direction from the hole; the
  // wave of the hole two leave as the strain of its modes, -2 h_tt along the sheet across that direction
  // (merger_ring.ts), read from its table. The sky is not moved by them (docs/scene.md, "Every gravitational
  // wave")
  float sheetWave (vec2 fromHole) {
    float depth = 0.0;
    if (u_sheetPairWave_height > 0.0) {
      vec2 fromPair = fromHole - u_sheetPairAt_at;
      float pairDist = length(fromPair);
      float away = sheetAway(pairDist, u_sheetPairWave_edge);
      float turn = 2.0 * (u_sheetPairWave_pitch * away - u_sheetPairWave_angle);
      float height = u_sheetPairWave_height / away;
      if (u_sheetPairFront_since >= 0.0) height *= smoothstep(-u_sheetPairFront_soft, u_sheetPairFront_soft, away / u_sheetPairFront_speed - u_sheetPairFront_since);
      depth += height *
        ((fromPair.x * fromPair.x - fromPair.y * fromPair.y) * cos(turn) - 2.0 * fromPair.x * fromPair.y * sin(turn)) / max(pairDist * pairDist, 0.0001);
    }
    if (u_sheetWave_height > 0.0) {
      float r = length(fromHole);
      float away = sheetAway(r, u_sheetWaveSpread_edge);
      float emitted = u_sheetWave_since - away / u_sheetWaveSpread_speed;
      // The wave of two that became one takes over from the pair's round the moment they met
      float handover = u_sheetWave_handover;
      if (emitted > -handover) {
        vec2 n = fromHole / max(r, 0.0001);
        float along;
        if (u_sheetMerger_on > 0.0) along = mergerWave((emitted - u_sheetMerger_start) / u_sheetMerger_step, n, ${MERGER_SHEET_ROW.toFixed(1)});
        else along = ${SHEET_RING_SUM};
        if (handover > 0.0) along *= smoothstep(-handover, handover, emitted);
        depth += u_sheetWave_height / away * along;
      }
    }
    return depth;
  }

  // A point of the surface, at a place of the plane and a depth, in the space of the sheet's camera
  vec3 sheetSeen (vec2 at, float depth) {
    return u_sheetU_to * at.x + u_sheetV_to * at.y + u_sheetN_to * depth + u_sheetO_at;
  }

  // Where the sheet's camera draws a point of its space that lies beyond its near plane
  vec2 sheetScreen (vec3 seen) {
    return vec2(u_sheetN_centreX, u_sheetO_centreY) + seen.xy * (u_sheetU_focal / seen.z);
  }
`

// Particles on Sheet: the sheet's surface and pose (SHEET_GLSL), and how what is laid on it stands there:
// the particle field's matter in the equator (stepSheet in field_step.ts), and the flows. A flow near the
// main hole's equator is dropped along the way the plane faces onto the plane, and only within a slab round
// the plane, the more the nearer it; its two coordinates there give the point of the surface it is drawn at,
// seen through the sheet's pose. Places are in CSS pixels seen straight on at the black hole's distance
export const RIDE_GLSL = `${declareRows(RIDE_ROWS)}
${SHEET_GLSL}
  // The share of the way a particle this high off the equator, along the way the well goes down, is laid
  // on the sheet: all of it in the plane and within the share of the slab that does not fade, none at the
  // slab's edge
  float rideShare (float height) {
    float depth = max(height > 0.0 ? u_ride_slab * u_rideShape_far : u_ride_slab, 0.001);
    return u_ride_share * (1.0 - smoothstep(depth * (1.0 - u_rideShape_soft), depth, abs(height)));
  }

  // The point of the surface over a place of the equator, given from the main hole, in the space of the
  // sheet's camera, risen and sunk with the sheet's waves as far as the riders go with them
  vec3 underneath (vec2 inPlane) {
    vec2 at = inPlane;
    float depth = sheetDepth(at);
    if (u_rideShape_wave > 0.0) depth += u_rideShape_wave * sheetWave(at);
    return sheetSeen(at, depth);
  }

  // The share of what rides the sheet "away" from the camera that is seen through the lens, the nearer hole "nearer"
  // from it: Sheet Through Lens's behind that hole, as the sheet's own lines take it, and none before it. The sheet
  // already stands where light passing the hole is seen, so what is read through the lens again is bent twice
  float ridersThrough (float away, float nearer) {
    return away > nearer ? u_ride_lensed : 0.0;
  }

  // Where a ridden stroke from "a" to "b" (the sheet camera's space) crosses the near plane: 0 while both
  // ends lie beyond it, the share of the way from "a" otherwise, or -1 when the stroke is dropped, wholly
  // nearer or with more of it nearer than may be cut
  float rideCut (vec3 a, vec3 b) {
    float near = u_sheetV_near;
    if (min(a.z, b.z) >= near) return 0.0;
    if (max(a.z, b.z) < near) return -1.0;
    float t = (near - a.z) / (b.z - a.z);
    return (a.z < near ? t : 1.0 - t) > u_rideShape_cut ? -1.0 : t;
  }

  // A particle drawn "share" of the way from where it is seen (on the screen, and "away" from the camera,
  // CSS pixels straight on) to the point of the surface "laid" (the sheet camera's space), which stands at
  // its own distance: the places are blended in the scene before they are seen
  vec2 laidOn (vec2 screen, float away, vec3 laid, float share) {
    float weight = laid.z * share;
    float kept = away * (1.0 - share);
    return (screen * kept + sheetScreen(laid) * weight) / (kept + weight);
  }
`
