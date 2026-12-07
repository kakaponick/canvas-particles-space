// The composite pass's Lensed Grid: the grid on the sky behind the holes, drawn in towards them by the
// lattice's law (DENT_GLSL) and bent by the lens as the stars are. composite_shader.ts joins these into the
// pass's fragment shader; the laws are in docs/scene.md, "The space grid"

import { DENT_GLSL } from './sheet_glsl'

export const GRID_GLSL = `${DENT_GLSL}
  // Where the Lensed Grid's pull draws a node this many pixels from the black hole: the lattice's law, the
  // slowing of time in shadow radii times the Pull, taken as R -> R^2 / (R + wish), so no line folds over
  float pulledIn (float away) {
    float wish = u_gridPull * (away >= u_horizon ? u_horizon * dent(away, u_horizon) : away);
    return away * away / (away + wish);
  }

  // How bright the Lensed Grid's line is at a point miss CSS pixels of the screen from it, in cells of
  // cellSeen CSS pixels, drawn squeeze times smaller by its pull: its lines keep their width, and where the
  // pulled cells shrink to a few pixels they merge into a haze of the light they share
  float gridLineLight (float miss, float cellSeen, float squeeze) {
    float line = clamp((u_skyGridLine - miss * u_cameraZoom / squeeze) * u_pixelRatio + 0.5, 0.0, 1.0);
    if (squeeze > 1.0) {
      float cellPx = cellSeen * u_cameraZoom * u_pixelRatio / squeeze;
      line = mix(line, min(4.0 * u_skyGridLine * u_pixelRatio / cellPx, 1.0), smoothstep(u_gridHaze.x, u_gridHaze.y, cellPx));
    }
    return line;
  }`

// main: the grid's light where the bent ray comes from
export const GRID_MAIN = `    if (u_skyGrid > 0.0) {
      // A square grid on the sky, with a line through the sky's centre. It is read where the bent ray comes
      // from, so the lens, the gravitational wave and the matter front bend it like the stars, and it widens
      // where the lens magnifies
      vec2 gridAt = cssPx;
      // How many times smaller than on the flat sky the grid is drawn here
      float squeeze = 1.0;
      if (u_gridPull > 0.0 && u_horizon > 0.0) {
        // Drawn in towards the hole by the lattice's law: a node R from the hole is seen at
        // R^2 / (R + wish), so this point shows the node that law brings here. The law never folds, so the
        // node is found by halving the span it can lie in, then by the straight line across the last half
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
        // Along the way to the hole and across it the grid shrinks by different shares; its lines keep
        // their width against the tighter one
        squeeze = max(slope, node / seen);
      }
      vec3 ray = skyRay(gridAt);
      // The screen's stretch at this point over the middle's (gnomonic): its radial way 1 + m^2, the way
      // across its root. Raised to Grid Slant, 0.75 the geometric mean of the two, it keeps the lines' width
      vec2 fromMiddle = (gridAt - u_skyLens.xy) / u_skyLens.z;
      float stretch = 1.0 + dot(fromMiddle, fromMiddle);
      float line = 0.0;
      if (u_gridShape.x < 1.0) {
        // On the faces of the sky's box, with a line through the middle of each: a face seen at a slant is
        // drawn smaller, by the screen's stretch over the face's
        vec3 onFace = skyFace(ray, u_skyLens.w);
        vec2 fromLine = abs(fract(onFace.xy / u_gridCell - 0.5) - 0.5) * u_gridCell;
        vec2 faceShare = onFace.xy / u_skyLens.w;
        float slant = pow(stretch / (1.0 + dot(faceShare, faceShare)), u_gridShape.y) * u_skyLens.z / u_skyLens.w;
        float boxLine = gridLineLight(min(fromLine.x, fromLine.y) * slant, u_gridCell * slant, squeeze);
        if (u_gridDecades.x > 0.0) {
          // Every power of ten of the cell at once, each level lit and widened by its own cells' size on the
          // screen alone, so a cell that shrinks tenfold and is set ten times larger again draws the same
          // picture: a line shared by several levels takes the brightest. Four levels cover a cell of 2% to
          // 40% of the short side, from the one that has faded to a single line through the middle
          float decades = 0.0;
          float level = 0.1;
          for (int i = 0; i < 4; i++) {
            float cell = u_gridCell * level;
            vec2 miss = abs(fract(onFace.xy / cell - 0.5) - 0.5) * cell;
            float size = cell * u_cameraZoom / u_gridDecades.y;
            float widen = 1.0 + smoothstep(0.06, 0.6, size);
            decades = max(decades, smoothstep(0.006, 0.06, size) * gridLineLight(min(miss.x, miss.y) * slant / widen, cell * slant, squeeze));
            level *= 10.0;
          }
          boxLine = mix(boxLine, decades, u_gridDecades.x);
        }
        line = (1.0 - u_gridShape.x) * boxLine;
      }
      if (u_gridShape.x > 0.0) {
        // On the sphere, in latitudes about the scene's up and longitudes from straight ahead, a cell's
        // angle apart; toward a pole every other longitude gives way each time the cells halve
        vec3 dir = normalize(ray);
        float latitude = asin(clamp(-dir.y, -1.0, 1.0));
        float longitude = atan(dir.x, dir.z);
        float across = cos(latitude);
        float apart = u_gridShape.w * exp2(floor(log2(1.0 / max(across, 0.001))));
        float latMiss = abs(fract(latitude / u_gridShape.z - 0.5) - 0.5) * u_gridShape.z;
        float lonMiss = abs(fract(longitude / apart - 0.5) - 0.5) * apart * across;
        float slant = pow(stretch, u_gridShape.y) * u_skyLens.z;
        line += u_gridShape.x * gridLineLight(min(latMiss, lonMiss) * slant, u_gridShape.z * slant, squeeze);
      }
      emitted += u_gridColor * u_skyGrid * line;
    }`
