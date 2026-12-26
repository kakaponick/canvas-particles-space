// The composite pass's Lensed Grid, the sky's grid behind the holes, drawn in towards them by the lattice's law
// (DENT_GLSL) and bent by the lens as the stars are; composite_shader.ts joins it into the fragment shader. Laws:
// docs/scene.md, "The space grid"

import { DENT_GLSL } from './sheet_glsl'
import type { UniformRows } from './uniform_rows'

// The Lensed Grid's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const GRID_ROWS = {
  // How far the grid is drawn at every power of ten of its cell (0 the one grid), and the frame's short side in CSS
  // pixels
  gridDecades: ['share', 'side'],
  // Device pixels of a pulled-in cell at which its lines start to merge into a haze, and at which the haze is whole
  gridHaze: ['from', 'to'],
  // `sphere`: the share on the sky's sphere (latitudes, longitudes) rather than its box; `slant`: the power of the
  // slant by which lines keep their width; `latitude`, `longitude`: radians between two of each on the sphere
  gridShape: ['sphere', 'slant', 'latitude', 'longitude']
} as const satisfies UniformRows

export const GRID_GLSL = `${DENT_GLSL}
  // Where the pull draws a node away pixels from the hole: the lattice's law, time's slowing in shadow radii times the
  // Pull, taken as R -> R^2 / (R + wish), so no line folds over
  float pulledIn (float away) {
    float wish = u_gridPull * (away >= u_horizon ? u_horizon * dent(away, u_horizon) : away);
    return away * away / (away + wish);
  }

  // A grid line's light miss CSS pixels from it, in cells of cellSeen CSS pixels drawn squeeze times smaller by the
  // pull: lines keep their width, and where pulled cells shrink to a few pixels they merge into a haze of the light
  // they share
  float gridLineLight (float miss, float cellSeen, float squeeze) {
    float line = clamp((0.5 * u_gridSkyLine - miss * u_cameraZoom / squeeze) * u_pixelRatio + 0.5, 0.0, 1.0);
    if (squeeze > 1.0) {
      float cellPx = cellSeen * u_cameraZoom * u_pixelRatio / squeeze;
      line = mix(line, min(2.0 * u_gridSkyLine * u_pixelRatio / cellPx, 1.0), smoothstep(u_gridHaze_from, u_gridHaze_to, cellPx));
    }
    return line;
  }`

// main: the grid's light where the bent ray comes from
export const GRID_MAIN = `    if (u_gridSky > 0.0) {
      // A square grid on the sky, a line through its centre, read where the bent ray comes from: the lens, the
      // gravitational wave and the matter front bend it like the stars, and it widens where the lens magnifies
      vec2 gridAt = cssPx;
      // How many times smaller than on the flat sky the grid is drawn here
      float squeeze = 1.0;
      if (u_gridPull > 0.0 && u_horizon > 0.0) {
        // Drawn in by the lattice's law: this point shows the node that law brings here. It never folds, so the node is
        // found by bisection, then by the straight line across the last half
        vec2 fromHole = samplePx - u_hole;
        float seen = max(length(fromHole), 0.0001);
        float near = seen;
        float far = seen + u_gridPull * u_horizon;
        for (int i = 0; i < GRID_PULL_STEPS; i++) {
          float mid = 0.5 * (near + far);
          if (pulledIn(mid) < seen) near = mid; else far = mid;
        }
        float nearMiss = pulledIn(near) - seen;
        float farMiss = pulledIn(far) - seen;
        float slope = (far - near) / max(farMiss - nearMiss, 0.0001);
        float node = near - nearMiss * slope;
        gridAt = (u_hole + fromHole * (node / seen)) / u_pixelRatio;
        // Radially and across the grid shrinks by different shares; its lines keep their width against the tighter one
        squeeze = max(slope, node / seen);
      }
      vec3 ray = bentRay(gridAt);
      // Gnomonic stretch here over the middle's: 1 + m^2 radially, its root across. Raised to Grid Slant (0.75 the
      // geometric mean of the two) it keeps the lines' width
      vec2 fromMiddle = (gridAt - u_skyLens_centre) / u_skyLens_focal;
      float stretch = 1.0 + dot(fromMiddle, fromMiddle);
      float line = 0.0;
      if (u_gridShape_sphere < 1.0) {
        // The sky box's faces, a line through the middle of each: a face seen at a slant is drawn smaller, by the
        // screen's stretch over the face's
        vec3 onFace = skyFace(ray, u_skyLens_radius);
        vec2 fromLine = abs(fract(onFace.xy / u_gridCell - 0.5) - 0.5) * u_gridCell;
        vec2 faceShare = onFace.xy / u_skyLens_radius;
        float slant = pow(stretch / (1.0 + dot(faceShare, faceShare)), u_gridShape_slant) * u_skyLens_focal / u_skyLens_radius;
        float boxLine = gridLineLight(min(fromLine.x, fromLine.y) * slant, u_gridCell * slant, squeeze);
        if (u_gridDecades_share > 0.0) {
          // All powers of ten of the cell at once, each lit and widened by its own cells' size on the screen alone, so
          // a cell shrunk tenfold and set ten times larger again draws the same picture; a line shared by levels takes
          // the brightest. Four levels cover a cell of 2% to 40% of the short side, from the one faded to a single line
          // through the middle. A level fades in as its cells grow from 0.6% to 6% of the side, a few pixels to some
          // tens: precision, finer lines alias; its widening from 6% to 60% is the form of Grid Decades, which sets how
          // much of it shows
          float decades = 0.0;
          float level = 0.1;
          for (int i = 0; i < 4; i++) {
            float cell = u_gridCell * level;
            vec2 miss = abs(fract(onFace.xy / cell - 0.5) - 0.5) * cell;
            float size = cell * u_cameraZoom / u_gridDecades_side;
            float widen = 1.0 + smoothstep(0.06, 0.6, size);
            decades = max(decades, smoothstep(0.006, 0.06, size) * gridLineLight(min(miss.x, miss.y) * slant / widen, cell * slant, squeeze));
            level *= 10.0;
          }
          boxLine = mix(boxLine, decades, u_gridDecades_share);
        }
        line = (1.0 - u_gridShape_sphere) * boxLine;
      }
      if (u_gridShape_sphere > 0.0) {
        // On the sphere: latitudes about the scene's up, longitudes from straight ahead, a cell's angle apart; toward a
        // pole every other longitude gives way each time the cells halve
        vec3 dir = normalize(ray);
        float latitude = asin(clamp(-dir.y, -1.0, 1.0));
        float longitude = atan(dir.x, dir.z);
        float across = cos(latitude);
        float apart = u_gridShape_longitude * exp2(floor(log2(1.0 / max(across, 0.001))));
        float latMiss = abs(fract(latitude / u_gridShape_latitude - 0.5) - 0.5) * u_gridShape_latitude;
        float lonMiss = abs(fract(longitude / apart - 0.5) - 0.5) * apart * across;
        float slant = pow(stretch, u_gridShape_slant) * u_skyLens_focal;
        line += u_gridShape_sphere * gridLineLight(min(latMiss, lonMiss) * slant, u_gridShape_latitude * slant, squeeze);
      }
      emitted += screenLight(u_gridColor * u_gridSky * line);
    }`
