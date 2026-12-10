import { FRONT_FIELD_ANGLES, FRONT_FIELD_RADII, MEASURE_GLSL } from './light_front'
import { SHEET_GLSL } from './sheet_glsl'
import { STROKE_REACH } from './stroke_shaders'
import { SHADOW_RADII } from './units'
import { declareRows, type UniformRows } from './uniform_rows'

// The packed uniforms of the sheet's lines, which the vertex shader reads (uniform_rows.ts): a row's
// components in the order they are packed
export const GRID_LINE_ROWS = {
  // Cell size, how far from the black hole the lines reach, the place the lines are counted from
  lines: ['cell', 'span', 'anchor.x', 'anchor.y'],
  // Line width where the focal length is the distance, the most a line widens near the camera, the distance
  // from the black hole the lines begin to fade out at
  sheet: ['width', 'widen', 'fadeFrom', ''],
  // The camera the sheet is drawn for: centre of its zoom, the zoom, unused (the scene camera's over the
  // frame, the layer's into the layer the lens reads)
  lens: ['centre.x', 'centre.y', 'zoom', ''],
  // Rings drawn around the black hole in place of the square cells (0 = the cells), lines through the hole
  // drawn across them, the share of the way the rings are moved from equal steps of depth to equal radii;
  // unused
  rings: ['count', 'spokes', 'even', ''],
  // How many times brighter a line is at a throat (0 = even), the power of the slowing of time it follows,
  // the light the holes shed on the sheet (0 = none), the shadow radii it falls to half at
  glow: ['throat', 'curve', 'light', 'reach'],
  // A flash running over the lines: its band's brightness (0 = none), where it flashed on the plane from the
  // main hole, how long its light has run
  flash: ['light', 'at.x', 'at.y', 'run'],
  // The band's rise ahead of the run and its tail behind it, how many flashes go off one after another and
  // the run between them
  flashShape: ['lead', 'tail', 'pulses', 'gap'],
  // Its delay field (light_front.ts): ln of the innermost radius solved, in throat radii; nodes per unit of
  // that logarithm; nodes per radian
  flashField: ['inner', 'perLog', 'perRadian']
} as const satisfies UniformRows

// The flash's ghost, which both of the sheet's shaders read
export const GRID_GHOST_ROWS = {
  // The ghost's colour at its brightness, and 1 while it is drawn
  flashGhost: ['colour.r', 'colour.g', 'colour.b', 'on']
} as const satisfies UniformRows

// The packed uniforms of the sheet's light, which the fragment shader reads (uniform_rows.ts): a row's
// components in the order they are packed
export const GRID_LIGHT_ROWS = {
  // Rgb at the sheet's brightness
  color: ['light.r', 'light.g', 'light.b', ''],
  // The black hole as the frame shows it: centre and shadow radius; radius 0 = none
  shadow: ['centre.x', 'centre.y', 'radius', ''],
  // A second black hole, the same way
  shadow2: ['centre.x', 'centre.y', 'radius', ''],
  // Height of the drawing buffer, height of each letterbox bar
  frame: ['height', 'letterbox'],
  // The shadow radii inside which a line is gone and beyond which it is whole
  clearing: ['from', 'to'],
  // The share drawn of a piece behind the holes, and of one in front of them
  kept: ['behind', 'front']
} as const satisfies UniformRows

// The space sheet (space_grid.ts), drawn over the finished frame: the surface of SHEET_GLSL seen through its
// pose. Lengths on the sheet are in the plane's units, places on the screen in CSS pixels
export const gridVertexShaderSource = `
  attribute vec2 a_position;  // quad corner: x picks the end of the piece, y the side
  attribute vec4 a_gridLine;  // line number counted from the black hole, start and end along the line (-1..1), 1 = runs along the plane's first direction

  uniform vec2 u_resolution;  // drawing buffer size in device pixels
  uniform float u_pixelRatio;
${declareRows(GRID_LINE_ROWS)}
  uniform vec2 u_jolt;        // the scene camera's shake (0 into the layer the lens reads, which the composite pass shakes)
  uniform float u_front;      // 3D: the nearer black hole's distance from the camera as a share of the main one's (0 = nothing is in front)
  uniform float u_body;       // a planet at the main hole: the radius on the plane within which the sheet lies inside it (0 = none)
  uniform sampler2D u_flashDelay; // the delay over the straight way from the flash in the medium, in throat radii: a row of the medium's radii for each angle from the flash's side
${SHEET_GLSL}
${MEASURE_GLSL}
  varying vec2 v_ends;        // distance along the piece from its start and from its end
  varying float v_across;     // signed distance from its axis
  varying float v_halfWidth;
  varying float v_alpha;
  varying float v_front;      // 1 for a piece nearer the camera than the holes, which passes in front of them
  varying vec2 v_glow;        // the gain on the sheet's own colour, and how lit it is by the holes
${declareRows(GRID_GHOST_ROWS)}
  varying vec2 v_flash;       // how lit by the flash, 0 to 1, and by its ghost, where its light would be with no hole

  // How lit by the flash a place of the plane is, 0 to 1. Its light reaches the place at the time the
  // eikonal field of the hole's medium gives (light_front.ts). The light runs in the medium, and the sheet
  // shows a place of it by its own measure, where matter that far from the hole stands: so the place and
  // the flash are found in the medium (mediumRadius), the straight way between them is worked out there,
  // and the delay over it is read from the field solved round the main hole with the flash on its first
  // axis, the place turned into that frame by its angle from the flash's side, mirrored across it. The
  // light runs as fast as on a flat sheet far from the hole, bends round it, lags over it and closes behind
  // it; the well's bottom, the throat and what the sheet draws within it, is no place of the medium and is
  // never lit. The band rises smoothly over its lead ahead of the run and fades behind it as the square of
  // what is left of its tail
  // The band's light at a place a distance behind the run (negative ahead of it)
  float flashBand (float behind, float lead, float tail) {
    // The floors keep a band with no lead or no tail off a division by zero
    if (behind < 0.0) {
      float rise = clamp(1.0 + behind / max(lead, 0.0001), 0.0, 1.0);
      return rise * rise * (3.0 - 2.0 * rise);
    }
    float left = max(1.0 - behind / max(tail, 0.0001), 0.0);
    return left * left;
  }

  // The light of the train of flashes at a place a distance behind the first one's run: the nearest flash's band
  float flashTrain (float behind, float lead, float tail) {
    if (u_flashShape_pulses > 1.0 && behind > 0.0) behind -= u_flashShape_gap * clamp(floor((behind + lead) / u_flashShape_gap), 0.0, u_flashShape_pulses - 1.0);
    return flashBand(behind, lead, tail);
  }

  vec2 flashAt (vec2 at) {
    float straight = length(at - u_flash_at);
    float run = u_flash_run;
    float lead = u_flashShape_lead;
    float tail = u_flashShape_tail;
    // Light takes no less time between two places than the straight way across the sheet is long (it crosses
    // the sheet's plane no faster than light far away), so a place that way leaves ahead of the band is dark
    // unread
    if (straight > run + lead) return vec2(0.0);
    // The ghost: the first flash's band where its light would stand with no hole, the straight way across
    // the sheet and no delay (one ring, not the train: a train of ghosts would weave through the train of fronts)
    float ghost = u_flashGhost_on > 0.0 ? flashBand(run - straight, lead, tail) : 0.0;
    float throat = u_sheetWell_throat;
    float seen = length(at) / throat;
    if (seen <= sheetRim() / throat) return vec2(0.0, ghost);
    // The place and the flash in the medium, in the plane's units: each as far from the hole as the measure
    // says, the same way from it
    float rho = mediumRadius(seen, u_sheetShape_spin);
    float flashSeen = length(u_flash_at) / throat;
    vec2 from = u_flash_at * (mediumRadius(flashSeen, u_sheetShape_spin) / max(flashSeen, 0.000001));
    float way = length(at * (rho / seen) - from);
    float node = (log(rho) - u_flashField_inner) * u_flashField_perLog;
    if (node < 0.0) return vec2(0.0, ghost);
    float angle = atan(abs(at.x * u_flash_at.y - at.y * u_flash_at.x), dot(at, u_flash_at)) * u_flashField_perRadian;
    float delay = texture2D(u_flashDelay, vec2((node + 0.5) / ${FRONT_FIELD_RADII}.0, (angle + 0.5) / ${FRONT_FIELD_ANGLES}.0)).r;
    return vec2(flashTrain(run - way - delay * throat, lead, tail), ghost);
  }

  // Halvings of the search for a ring of a well drawn toward curved space: 2^-18 of four sheets' edges
  const int CONTOUR_HALVINGS = 18;

  // The radius of ring k of the n the sheet is drawn with, at k / (n + 1) of the way down the well, so the
  // rings are its contour lines. dent() turned inside out gives it: a share of the depth is a slowing of
  // time, 1 - sqrt(1 - rs / nearest), and light that comes that near is seen at
  // b = nearest / sqrt(1 - rs / nearest), with the shadow's edge at SHADOW_RADII rs (units.ts)
  // For a well drawn toward curved space (Well Shape), or round a spinning hole (Kerr's equator, sheet_kerr.ts),
  // the contour is found by halving, out to four times the sheet's edge, at that share of the well's depth at
  // its throat
  float contour (float k) {
    if (u_sheetShape_space > 0.0 || u_sheetShape_spin > 0.0) {
      float low = sheetRim();
      float share = k / (u_rings_count + 1.0) * sheetDent(low, u_sheetWell_throat, 0.0, u_sheetShape_spin);
      float high = max(u_sheetShape_rim, low * 1.01) * 4.0;
      for (int i = 0; i < CONTOUR_HALVINGS; i++) {
        float middle = 0.5 * (low + high);
        if (sheetDent(middle, u_sheetWell_throat, 0.0, u_sheetShape_spin) > share) low = middle;
        else high = middle;
      }
      return 0.5 * (low + high);
    }
    float kept = 1.0 - k / (u_rings_count + 1.0) / 2.3660254;
    float sunk = 1.0 - kept * kept;
    return u_sheetWell_throat / (${SHADOW_RADII} * sunk * kept);
  }

  // A hole's light on the sheet a distance from it, for a light that falls to half at "reach": 1 at the
  // hole and as the square of the distance far off
  float shed (float dist, float reach) {
    return reach * reach / (reach * reach + dist * dist);
  }

  // A point of the sheet, given from the black hole on the plane: where it lies in the space of the
  // sheet's camera, and how lit it is; "glow" takes the gain on the sheet's colour there and the holes' light
  vec4 onSurface (vec2 fromHole, out vec2 glow) {
    float r = length(fromHole);
    float depth = sheetDepth(fromHole) + sheetWave(fromHole);
    glow = vec2(1.0, 0.0);
    // At a throat the line glows by the slowing of time there, the share dent() gives: 1 at the shadow's
    // edge, where the sheet stands vertical, and falling as 1 / r far off, with no depth needed to show it
    if (u_glow_throat > 0.0) {
      float slowed = u_sheetWell_throat > 0.0 ? sheetSlow(r, u_sheetWell_throat, u_sheetWell_star, u_sheetShape_spin) : 0.0;
      if (u_sheetWell2_radius > 0.0) slowed = max(slowed, dent(length(fromHole - u_sheetWell2_at), u_sheetWell2_radius));
      glow.x += u_glow_throat * pow(clamp(slowed, 0.0, 1.0), u_glow_curve);
    }
    // Each hole lights the sheet round it: the main one from where it stands in its well, so its throat's
    // wall is lit nearest, a second one across the plane, each by its own radii
    if (u_glow_light > 0.0) {
      if (u_sheetWell_throat > 0.0) glow.y += shed(length(vec3(fromHole, depth - u_sheetWell_stands)), u_glow_reach * u_sheetWell_throat);
      if (u_sheetWell2_radius > 0.0) glow.y += shed(length(fromHole - u_sheetWell2_at), u_glow_reach * u_sheetWell2_radius);
      glow.y *= u_glow_light;
    }
    return vec4(sheetSeen(fromHole, depth), 1.0 - smoothstep(u_sheet_fadeFrom, u_lines_span, r));
  }

  // Inside a throat the sheet lies below the horizon, where light from it does not come back, and it is not
  // drawn from any side: the part of a piece of the plane inside the circle round "centre" is dropped, and a
  // piece that crosses the circle ends on it, so every line comes down the wall to the horizon's ring at the
  // well's full depth. Without the cut the inside would lie flat at that depth, a disc at the bottom that
  // the hole's shadow covers only while the well's bottom is the hole and the camera looks down, and a piece
  // from the wall to that disc would cut across the steepest part of the wall at a height of its own
  bool outsideThroat (inout vec2 a, inout vec2 b, vec2 centre, float radius) {
    vec2 fromA = a - centre;
    vec2 fromB = b - centre;
    float insideA = dot(fromA, fromA) - radius * radius;
    float insideB = dot(fromB, fromB) - radius * radius;
    if (insideA >= 0.0 && insideB >= 0.0) return true;
    if (insideA < 0.0 && insideB < 0.0) return false;
    // Where along the piece it is the radius from the centre: |fromA + t (b - a)| = radius
    vec2 step = b - a;
    float square = dot(step, step);
    float lean = dot(fromA, step);
    float root = sqrt(max(lean * lean - square * insideA, 0.0));
    if (insideA < 0.0) a += step * (-lean + root) / square;
    else b = a + step * (-lean - root) / square;
    return true;
  }

  // Both throats' cuts of a piece of the plane; false when nothing of it is left. A star has no throat: its
  // sheet goes on over its round bottom
  bool outsideThroats (inout vec2 a, inout vec2 b) {
    if (u_sheetWell_throat > 0.0 && u_sheetWell_star < 1.0 && !outsideThroat(a, b, vec2(0.0), sheetRim())) return false;
    if (u_sheetWell2_radius > 0.0 && !outsideThroat(a, b, u_sheetWell2_at, u_sheetWell2_radius)) return false;
    // What lies within a planet's surface is inside the planet: drawn, it would cross the planet's face
    if (u_body > 0.0 && !outsideThroat(a, b, vec2(0.0), u_body)) return false;
    return true;
  }

  // Where a point of the camera's space is drawn on the frame, the scene camera's zoom and shake with the
  // rest of it, and how much wider than at the focal length's distance a line is drawn there
  vec3 onFrame (vec3 seen) {
    vec2 point = u_lens_centre + (sheetScreen(seen) - u_jolt - u_lens_centre) * u_lens_zoom;
    return vec3(point, u_sheetU_focal / seen.z * u_lens_zoom);
  }

  // Where a piece starts and ends along its line, from the line's nearest approach to the main hole, for a
  // line that passes it "offset" away. Pieces crowd toward that approach as the square of their number,
  // short where the sheet curves and long far off. A line through the throat starts at the throat's edge
  // instead, so no piece is spent inside it, and since the well's depth grows there as the square root of
  // the distance from the edge, the pieces step down the wall in even steps of depth to the horizon's ring.
  // Over a star's round bottom the line runs on from its middle
  vec2 alongLine (float offset) {
    float rim = sheetRim();
    float start = u_sheetWell_star < 1.0 && rim > abs(offset) ? sqrt(rim * rim - offset * offset) : 0.0;
    vec2 share = a_gridLine.yz;
    return sign(share) * (start + share * share * (u_lines_span - start));
  }

  void main () {
    bool crosswise = a_gridLine.w > 0.5;
    float across;
    bool kept = true;
    vec4 first;
    vec4 last;
    vec2 firstGlow;
    vec2 lastGlow;
    // The ends' places on the plane, for the flash
    vec2 firstAt;
    vec2 lastAt;
    if (u_rings_count > 0.0 && u_sheetWell_throat > 0.0) {
      // Rings and spokes around the black hole in place of the square cells. A line the count leaves out
      // is put past the sheet's reach, where it is dropped below
      if (crosswise) {
        // A ring lies at one depth, its contour; moved toward equal steps of radius it lies that share of
        // the way to its even place between the shadow's edge and the outermost contour, which stays
        across = a_gridLine.x < 1.0 || a_gridLine.x > u_rings_count ? 2.0 * u_lines_span : 0.0;
        float k = clamp(a_gridLine.x, 1.0, u_rings_count);
        float radius = contour(k);
        float rim = sheetRim();
        if (u_rings_even > 0.0) radius = mix(radius, rim + (contour(1.0) - rim) * (u_rings_count + 1.0 - k) / u_rings_count, u_rings_even);
        if (radius < u_body) across = 2.0 * u_lines_span;
        vec2 turn = 3.14159265 * a_gridLine.yz;
        firstAt = radius * vec2(cos(turn.x), sin(turn.x));
        lastAt = radius * vec2(cos(turn.y), sin(turn.y));
      } else {
        // A line through the hole is two spokes
        across = a_gridLine.x < 0.0 || a_gridLine.x >= u_rings_spokes ? 2.0 * u_lines_span : 0.0;
        float angle = 3.14159265 * a_gridLine.x / max(u_rings_spokes, 1.0);
        vec2 spoke = vec2(cos(angle), sin(angle));
        vec2 along = alongLine(0.0);
        firstAt = spoke * along.x;
        lastAt = spoke * along.y;
        kept = outsideThroats(firstAt, lastAt);
      }
    } else {
      // The lines are counted from a place that stays put while the black hole moves across the sheet
      across = (a_gridLine.x - fract(-(crosswise ? u_lines_anchor.y : u_lines_anchor.x) / u_lines_cell)) * u_lines_cell;
      vec2 along = alongLine(across);
      firstAt = crosswise ? vec2(along.x, across) : vec2(across, along.x);
      lastAt = crosswise ? vec2(along.y, across) : vec2(across, along.y);
      kept = outsideThroats(firstAt, lastAt);
    }
    first = onSurface(firstAt, firstGlow);
    last = onSurface(lastAt, lastGlow);

    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_alpha = 0.0;
    v_front = 0.0;
    v_glow = vec2(1.0, 0.0);
    v_flash = vec2(0.0);
    // What lies nearer than the camera's near plane is cut off where the piece crosses it, as a stroke of
    // the field is
    float near = u_sheetV_near;
    if (!kept || abs(across) > u_lines_span || (first.z < near && last.z < near) || first.w + last.w <= 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    if (first.z < near || last.z < near) {
      float share = (near - first.z) / (last.z - first.z);
      vec4 cut = mix(first, last, share);
      vec2 cutGlow = mix(firstGlow, lastGlow, share);
      vec2 cutAt = mix(firstAt, lastAt, share);
      if (first.z < near) { first = cut; firstGlow = cutGlow; firstAt = cutAt; }
      else { last = cut; lastGlow = cutGlow; lastAt = cutAt; }
    }
    // A piece whose middle is nearer the camera than the nearer hole passes in front of the holes, and no
    // shadow clears it. The main hole stands in its well, at its depth there, in the sheet camera's space
    if (u_front > 0.0 && first.z + last.z < 2.0 * u_front * (u_sheetO_at.z + u_sheetN_to.z * u_sheetWell_stands)) v_front = 1.0;
    vec3 from = onFrame(first.xyz);
    vec3 to = onFrame(last.xyz);

    vec2 start = from.xy * u_pixelRatio;
    vec2 delta = to.xy * u_pixelRatio - start;
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    // Lines thinner than a pixel are drawn one pixel wide and dimmed by the area they would cover
    float end = a_position.x * 0.5 + 0.5;
    float width = u_sheet_width * u_pixelRatio * min(mix(from.z, to.z, end), u_sheet_widen);
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    float alongPiece = mix(-extent, len + extent, end);
    float acrossPiece = a_position.y * extent;
    vec2 pixel = start + direction * alongPiece + normal * acrossPiece;

    v_ends = vec2(alongPiece, len - alongPiece);
    v_across = acrossPiece;
    v_halfWidth = halfWidth;
    v_alpha = mix(first.w, last.w, end) * width / drawWidth;
    v_glow = mix(firstGlow, lastGlow, end);
    // A corner of the quad stands at one end of the piece, so the flash is measured to that end alone
    if (u_flash_light > 0.0) v_flash = flashAt(end < 0.5 ? firstAt : lastAt);

    // The screen has its first row at the top
    gl_Position = vec4(pixel.x / u_resolution.x * 2.0 - 1.0, 1.0 - pixel.y / u_resolution.y * 2.0, 0.0, 1.0);
  }
`
// Every length uniform here is in device pixels with a top-left origin
export const gridFragmentShaderSource = `
  precision highp float;

${declareRows(GRID_LIGHT_ROWS)}
  uniform vec3 u_lightColor; // colour of the holes' light on the sheet, at the sheet's brightness
  uniform vec3 u_flashColor; // colour of the flash running over the lines, at its band's brightness
${declareRows(GRID_GHOST_ROWS)}

  varying vec2 v_ends;
  varying float v_across;
  varying float v_halfWidth;
  varying float v_alpha;
  varying float v_front;
  varying vec2 v_glow;
  varying vec2 v_flash;

  void main () {
    // Round caps, so the pieces of a line join without a notch
    float beyondEnds = max(0.0, -min(v_ends.x, v_ends.y));
    float alpha = v_alpha * clamp(v_halfWidth + 0.5 - length(vec2(beyondEnds, v_across)), 0.0, 1.0);
    vec2 screen = vec2(gl_FragCoord.x, u_frame_height - gl_FragCoord.y);
    // Over the frame the sheet behind the holes is drawn less what is drawn through the lens, and into the
    // layer the lens reads, where the shadow covers it, nothing in front of them
    alpha *= v_front < 0.5 ? u_kept_behind : u_kept_front;
    // A line behind the black hole does not cross its shadow or its ring; one in front of the holes does
    if (v_front < 0.5) {
      if (u_shadow_radius > 0.0) alpha *= smoothstep(u_shadow_radius * u_clearing_from + 1.0, u_shadow_radius * u_clearing_to + 2.0, length(screen - u_shadow_centre));
      if (u_shadow2_radius > 0.0) alpha *= smoothstep(u_shadow2_radius * u_clearing_from + 1.0, u_shadow2_radius * u_clearing_to + 2.0, length(screen - u_shadow2_centre));
    }
    if (u_frame_letterbox > 0.0) alpha *= smoothstep(u_frame_letterbox - 1.0, u_frame_letterbox + 1.0, min(screen.y, u_frame_height - screen.y));
    gl_FragColor = vec4((u_color_light * v_glow.x + u_lightColor * v_glow.y + u_flashColor * v_flash.x + u_flashGhost_colour * v_flash.y) * alpha, 1.0);
  }
`
