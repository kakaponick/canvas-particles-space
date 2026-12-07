// The composite pass's sky: the background stars, the nebula, the cosmic web and the primordial plasma,
// on the flat backdrop and on the sphere round the 3D camera. composite_shader.ts joins these into the
// pass's fragment shader; the laws are in docs/scene.md, "3D's places and sky"

import type { UniformRows } from './uniform_rows'

// The sky's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const SKY_ROWS = {
  // The sky's centre on the picture and the focal length the camera sees it through, then the radius of its
  // sphere, CSS pixels
  skyLens: ['centre.x', 'centre.y', 'focal', 'radius'],
  // The share of its cell a star may stand in, the stars a cell may hold, the rings of neighbouring cells
  // whose stars are drawn here
  starGrid: ['spread', 'perCell', 'rings'],
  // The 3D sky's cells: half a face's angle times their warp (pi / 4 for equal angles), its tangent, and how
  // far a cell's chance follows the share of sky it covers
  starSphere: ['angle', 'tangent', 'even'],
  // A background star: the warmest tint, and the brightness of the faintest star
  starWarm: ['tint.r', 'tint.g', 'tint.b', 'faintest'],
  // A background star's coolest tint, and what the brightest star adds to the faintest
  starCool: ['tint.r', 'tint.g', 'tint.b', 'span'],
  // The square of the star's radius in CSS pixels, then its twinkle: the light it keeps, the light that
  // swings, the rate as a multiple of its own
  starLook: ['radiusSq', 'steady', 'swing', 'rate'],
  // The cosmic web's mix: the share of galaxy places that hold a galaxy at a density of 1, the light of the clusters where three
  // walls meet, the density of the voids, how far the superclusters set rich filaments apart from bare ones
  webMix: ['fill', 'clusters', 'voids', 'contrast'],
  // The cosmic web's shape: a void's width in CSS pixels, the filaments' half width as a share of it, galaxy places across a void, a
  // galaxy's width as a share of the gap between places
  webShape: ['cell', 'width', 'galaxies', 'size'],
  // The primordial plasma: its wall's radius round the sky's centre and how far past it the plasma is hottest, CSS pixels; its
  // mottles' size in CSS pixels and their share of its light
  plasmaShape: ['radius', 'depth', 'grain', 'mottle'],
  // The nebula's clouds: CSS pixels across, the level they start at and the width of their edge, how hard the slower
  // noise bends them
  nebulaShape: ['scale', 'level', 'edge', 'warp'],
  // The nebula's look: how much denser the middle of a cloud is, its grain, how far the thickest cloud turns to the core colour,
  // and the thickness that starts at
  nebulaLook: ['contrast', 'grain', 'core', 'coreFrom'],
  // The nebula's patches of the second colour: CSS pixels across, the two levels of a noise they turn over between
  nebulaPatch: ['scale', 'low', 'high'],
  // The nebula's layers of noise: how many (the last by its fraction), each this many times finer, with this share of
  // the light of the one before, and the size of the curling noise as a share of the clouds'
  nebulaNoise: ['layers', 'finer', 'fainter', 'curl'],
  // The nebula's grain: its size as a multiple of the finest layer's fineness, and what brings the layers' sum to the
  // span three halving layers have
  nebulaNorm: ['grain', 'sum']
} as const satisfies UniformRows

export const WEB_GLSL = `  // A Voronoi foam at a place of it, in its cells: how near the place is to a wall between two cells and to a
  // corner where three meet, each as a bell of the half width w (the corner half again as wide). The wall is
  // where the nearest two seeds are as near, the corner where the nearest three are
  vec2 webFoam (vec2 p, float w) {
    vec2 home = floor(p);
    vec2 inCell = p - home;
    float d1 = 8.0;
    float d2 = 8.0;
    float d3 = 8.0;
    for (int y = -1; y <= 1; y++) {
      for (int x = -1; x <= 1; x++) {
        vec2 cell = home + vec2(float(x), float(y));
        vec2 seed = vec2(float(x), float(y)) + 0.05 + 0.9 * vec2(hash12(cell + 11.3), hash12(cell + 47.9)) - inCell;
        float d = length(seed);
        if (d < d1) { d3 = d2; d2 = d1; d1 = d; } else if (d < d2) { d3 = d2; d2 = d; } else if (d < d3) { d3 = d; }
      }
    }
    float wall = (d2 - d1) / w;
    float node = (d3 - d1) / (1.5 * w);
    return vec2(exp(-wall * wall), exp(-node * node));
  }

  // The cosmic web's density at a place of it, in voids: galaxies on the walls between voids (filaments, in a
  // slice) and thickest where three meet (clusters, Cluster Light), a few in the voids (Void Galaxies); and a
  // foam Supercluster Size times larger over it, the superclusters, so some filaments are rich and others
  // nearly bare, as the surveys show, by Supercluster Contrast (0: every filament alike)
  float webDensity (vec2 p) {
    vec2 fine = webFoam(p, u_webShape_width);
    vec2 coarse = webFoam(p / u_webSuper + vec2(13.7, 5.3), 0.22);
    return (0.6 * fine.x + u_webMix_clusters * fine.y + u_webMix_voids) * mix(1.0, 0.35 + 0.65 * coarse.x + 0.9 * coarse.y, u_webMix_contrast);
  }

  // The cosmic web's light at a point of the picture, CSS pixels from the sky's centre. Its galaxies stand at the
  // places of two grids of it, the bright ones Galaxies across a void and four times as many faint ones, each
  // kept by the density there and as wide as Galaxy Size of the gap between places, in the web's own lengths:
  // so the web's light per area is the same at every scale, as a real one's is, and a level whose places come
  // within a few pixels is drawn as that same light spread evenly, then the whole web once a void is
  const float WEB_GAIN = 8.0;
  vec3 cosmicWeb (vec2 fromCentre) {
    float voidPx = u_webShape_cell;
    vec2 p = fromCentre / voidPx + vec2(37.13, 91.71);
    float density = webDensity(p);
    float k = u_webShape_size;
    // The average a place gives, its light spread over its square: the mean of glow is 0.5
    float mean = u_webMix_fill * 0.5 * 3.14159 * k * k;
    float light = 0.0;
    float across = u_webShape_galaxies;
    float bright = 1.0;
    for (int level = 0; level < 2; level++) {
      float placePx = voidPx / across;
      float shared = density * mean * bright;
      float drawn = 0.0;
      if (placePx > 1.5) {
        vec2 q = p * across;
        vec2 place = floor(q);
        vec2 at = place + 0.2 + 0.6 * vec2(hash12(place + 3.1 + float(level) * 71.0), hash12(place + 8.7 + float(level) * 53.0));
        float kept = step(hash12(place + 5.3 + float(level) * 29.0), u_webMix_fill * webDensity(at / across));
        float glow = 0.25 + 0.75 * pow(hash12(place + 19.7 + float(level) * 13.0), 3.0) * 2.0;
        float r = k * placePx;
        float rd = max(r, 0.7);
        float d = length(q - at) * placePx;
        drawn = kept * glow * bright * (r * r) / (rd * rd) * exp(-d * d / (rd * rd));
      }
      light += mix(drawn, shared, smoothstep(4.0, 1.5, placePx));
      across *= 4.0;
      bright *= 0.5;
    }
    // A void a few pixels across: the even glow of the web's average density, the voids' and 1.4 filament
    // widths' worth at Cluster Light 2, of which the walls give six tenths and the clusters four (measured
    // over the foam at the usual width)
    light = mix(light, (u_webMix_voids + (0.83 + 0.285 * u_webMix_clusters) * u_webShape_width) * mean * 1.5, smoothstep(10.0, 3.0, voidPx));
    // Room in the middle for a map laid over it
    if (u_webHole > 0.0) light *= smoothstep(0.6 * u_webHole, u_webHole, length(fromCentre));
    return u_webColor * light * WEB_GAIN;
  }`

export const SPACE_NOISE_GLSL = `  // The value noise of a place in space, for the sky round the 3D camera
  float hash13 (vec3 p) {
    vec3 p3 = fract(p * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  // Spread as widely about its middle as valueNoise is: each way the noise is blended across narrows it by
  // the root of 52 / 70, so the third is undone by its inverse, 1.1602, and a level cuts the clouds of both
  // at the same share of the sky
  float valueNoise3 (vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(1.0, 0.0);
    return 0.5 + 1.1602 * (mix(
      mix(mix(hash13(i), hash13(i + e.xyy), u.x), mix(hash13(i + e.yxy), hash13(i + e.xxy), u.x), u.y),
      mix(mix(hash13(i + e.yyx), hash13(i + e.xyx), u.x), mix(hash13(i + e.yxx), hash13(i + e.xxx), u.x), u.y),
      u.z
    ) - 0.5);
  }`

export const PLASMA_GLSL = `  // The primordial plasma at a point of the picture, from the sky's centre: nothing inside the wall, the
  // surface of last scattering, where the young universe's light was let go; past it, looking further is
  // looking further back, so the plasma grows hotter and brighter out to the Big Bang's horizon, mottled by
  // the young universe's slight differences of density
  vec3 primordialPlasma (vec2 fromCentre) {
    float past = length(fromCentre) - u_plasmaShape_radius;
    // With no wall left the plasma fills the frame, hottest everywhere
    float wall = u_plasmaShape_radius <= 0.0 ? 1.0 : smoothstep(-1.5, 1.5, past);
    if (wall <= 0.0) return vec3(0.0);
    float heat = u_plasmaShape_radius <= 0.0 ? 1.0 : clamp(past / max(u_plasmaShape_depth, 0.5), 0.0, 1.0);
    vec2 p = fromCentre / max(u_plasmaShape_grain, 1.0);
    float boil = u_time * u_plasmaBoil;
    // Three octaves, each finer and fainter, so the mottles are soft spots, not the noise's cells
    float n = 0.5 * valueNoise3(vec3(p, boil)) + 0.3 * valueNoise3(vec3(p * 2.13 + 7.1, boil * 1.7))
      + 0.2 * valueNoise3(vec3(p * 4.37 + 3.7, boil * 2.3));
    float mottle = 1.0 + u_plasmaShape_mottle * (2.0 * n - 1.0);
    return mix(u_plasmaColor, u_plasmaHot, heat) * mix(u_plasmaWall, 1.0, heat) * mottle * wall;
  }`

export const NEBULA_GLSL = `  // The nebula: clouds made as the blast's dust is, with every number its own. The noise is read
  // through a slower one that bends it into wisps (u_nebulaShape_warp), sharpened into clouds from a level
  // (yz), made denser in the middle (u_nebulaLook_contrast) and grained (y). Its colour turns to the second one in
  // patches (u_nebulaPatch) and to the core colour where the cloud is thickest (u_nebulaLook_core, u_nebulaLook_coreFrom). This is
  // that light, from the noise of the clouds, of their grain and of the patches
  vec3 nebulaShade (float n, float grain, float tone) {
    float cloud = smoothstep(u_nebulaShape_level, u_nebulaShape_level + u_nebulaShape_edge, n);
    float density = cloud * (1.0 - u_nebulaLook_contrast + u_nebulaLook_contrast * cloud) * (1.0 - u_nebulaLook_grain + u_nebulaLook_grain * grain);
    float other = smoothstep(u_nebulaPatch_low, u_nebulaPatch_high, tone);
    vec3 tint = mix(u_nebulaColor, u_nebulaColorDeep, other);
    if (u_nebulaLook_core > 0.0) tint = mix(tint, u_nebulaColorCore, u_nebulaLook_core * smoothstep(u_nebulaLook_coreFrom, 1.0, cloud));
    return tint * density;
  }

  // The layers of noise the nebula's clouds are made of (Detail, u_nebulaNoise_layers), read at p, which they leave
  // at the finest layer's place: each u_nebulaNoise_finer times finer and turned, each with u_nebulaNoise_fainter of the
  // light of the one before, the last by the fraction of Detail it stands for, so Detail moves smoothly along
  // a track. Three whole layers, the default, are read in a loop of a fixed length
  float nebulaLayers (inout vec2 p) {
    mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
    float n = 0.0;
    float amplitude = 0.5;
    if (u_nebulaNoise_layers == 3.0) {
      for (int i = 0; i < 3; i++) {
        n += amplitude * valueNoise(p);
        p = turn * p * u_nebulaNoise_finer + 11.7;
        amplitude *= u_nebulaNoise_fainter;
      }
      return n;
    }
    for (int i = 0; i < NEBULA_LAYERS; i++) {
      float share = clamp(u_nebulaNoise_layers - float(i), 0.0, 1.0);
      if (share <= 0.0) break;
      n += amplitude * share * valueNoise(p);
      p = turn * p * u_nebulaNoise_finer + 11.7;
      amplitude *= u_nebulaNoise_fainter;
    }
    return n;
  }

  // The same in space, each layer turned in space, so no axis of the noise's cells shows
  float nebulaLayers3 (inout vec3 p) {
    mat3 turn = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
    float n = 0.0;
    float amplitude = 0.5;
    if (u_nebulaNoise_layers == 3.0) {
      for (int i = 0; i < 3; i++) {
        n += amplitude * valueNoise3(p);
        p = turn * p * u_nebulaNoise_finer + 11.7;
        amplitude *= u_nebulaNoise_fainter;
      }
      return n;
    }
    for (int i = 0; i < NEBULA_LAYERS; i++) {
      float share = clamp(u_nebulaNoise_layers - float(i), 0.0, 1.0);
      if (share <= 0.0) break;
      n += amplitude * share * valueNoise3(p);
      p = turn * p * u_nebulaNoise_finer + 11.7;
      amplitude *= u_nebulaNoise_fainter;
    }
    return n;
  }

  // The flat mode's nebula, a backdrop: its noise is read at the CSS pixel. The layers' sum is brought to the
  // span three halving layers have (u_nebulaNorm_sum), so Sparseness cuts the clouds at the same level
  vec3 nebulaFlat (vec2 cssPx) {
    vec2 p = cssPx / u_nebulaShape_scale;
    p += u_nebulaShape_warp * (vec2(valueNoise(p * u_nebulaNoise_curl + 3.1), valueNoise(p * u_nebulaNoise_curl + 17.4)) - 0.5);
    float n = nebulaLayers(p);
    return nebulaShade(n * u_nebulaNorm_sum, valueNoise(p * u_nebulaNorm_grain), valueNoise(cssPx / u_nebulaPatch_scale + 23.0));
  }

  // The 3D camera's nebula, on the sphere of the sky: the same clouds made of a noise of space, read where a
  // direction meets the sky's sphere, as many CSS pixels round as the focal length unless Sky Size sets it,
  // so straight ahead they are as large as the flat mode's and they are the same size and grain in every
  // direction
  vec3 nebulaSphere (vec3 onSphere) {
    vec3 p = onSphere / u_nebulaShape_scale;
    p += u_nebulaShape_warp * (valueNoise33(p * u_nebulaNoise_curl + 3.1) - 0.5);
    float n = nebulaLayers3(p);
    mat3 turn = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
    return nebulaShade(n * u_nebulaNorm_sum, clamp(valueNoise3(p * u_nebulaNorm_grain), 0.0, 1.0), valueNoise3(turn * onSphere / u_nebulaPatch_scale + 23.0));
  }`

export const SKY_GLSL = `  // The sky is infinitely far round the scene, and the 3D camera turns inside it: the stars and the nebula lie
  // on a sphere, the Lensed Grid on the faces of a box, where its lines are straight, or on the sphere in
  // latitudes and longitudes. Straight on the camera looks at the middle of the box's face 0, which is the flat
  // sky, CSS pixel for CSS pixel. The sky's centre and focal length come in u_skyLens_centre and u_skyLens_focal: the middle of the
  // screen and half its long side, the centre moved toward the field's vanishing point by Sky Centre. The
  // sphere is u_skyLens_radius CSS pixels round (the focal length unless Sky Size sets it).
  // The direction in the scene a point of the picture, CSS pixels, looks along
  vec3 skyRay (vec2 cssPx) {
    vec3 ray = vec3(cssPx - u_skyLens_centre, u_skyLens_focal);
    return ray.x * u_turnRight + ray.y * u_turnDown + ray.z * u_turnAhead;
  }

  // The face of the box a direction meets and the place on it, CSS pixels from its middle: (x, y, face).
  // Faces 0 and 1 lie across z, 2 and 3 across x, 4 and 5 across y, the odd one on the negative side. Two
  // faces that meet share the coordinate along their edge, so a line of the grid runs on across it
  vec3 skyFace (vec3 ray, float focal) {
    vec3 size = abs(ray);
    if (size.z >= size.x && size.z >= size.y) return vec3(ray.xy * (focal / size.z), ray.z < 0.0 ? 1.0 : 0.0);
    if (size.x >= size.y) return vec3(ray.zy * (focal / size.x), ray.x < 0.0 ? 3.0 : 2.0);
    return vec3(ray.xz * (focal / size.y), ray.y < 0.0 ? 5.0 : 4.0);
  }

  // The direction in the scene of a place on a face, skyFace the other way
  vec3 faceRay (vec2 onFace, float face, float focal) {
    float side = mod(face, 2.0) > 0.5 ? -focal : focal;
    if (face < 1.5) return vec3(onFace, side);
    if (face < 3.5) return vec3(side, onFace.y, onFace.x);
    return vec3(onFace.x, side, onFace.y);
  }

  // Where the flat mode's backdrop is read at a point of the picture: on the screen, or while the camera eases
  // into 3D, by Ease Bend (u_skyBend), where the camera's ray meets the plane of the box's face ahead, so the
  // backdrop turns with the camera as the sphere comes in, as the Lensed Grid does. A point of that plane seen
  // at a slant is farther, and its light falls as a star's does with the square of its distance; nothing of
  // it is behind the plane. shown is the share of its light kept. The viewer's tilt slides it by u_skyShift
  vec2 flatAt (vec2 cssPx, out float shown) {
    shown = 1.0;
    if (u_skyBend <= 0.0) return cssPx + u_skyShift;
    vec3 ray = skyRay(cssPx);
    float ahead = ray.z / length(ray);
    shown = 1.0 - u_skyBend + u_skyBend * max(ahead, 0.0) * max(ahead, 0.0);
    if (ray.z <= 0.0) return cssPx + u_skyShift;
    return mix(cssPx, u_skyLens_centre + ray.xy * (u_skyLens_focal / ray.z), u_skyBend) + u_skyShift;
  }`

export const STARS_GLSL = `  // The light of a star, by the key of its cell, the draw that put it there, and its distance from the
  // point, CSS pixels; it flares as the light front passes
  vec3 starShade (vec2 key, float presence, float d, float flare) {
    float brightness = hash12(key + 3.7);
    float twinkle = u_starLook_steady + u_starLook_swing * sin(u_time * (u_starLook_rate * (2.0 + 3.0 * brightness)) + presence * 400.0);
    vec3 tint = mix(u_starWarm_tint, u_starCool_tint, hash12(key + 29.0));
    // The square is a constant for the frame's time: this runs for every star of every pixel, the hottest
    // loop of the pass (docs/frame_cost.md)
    return tint * exp(-d * d / u_starLook_radiusSq) * (u_starWarm_faintest + u_starCool_span * brightness * brightness) * twinkle * (1.0 + flare);
  }

  // The flat mode's stars, a backdrop: up to Stars per Cell (u_starGrid_perCell) per square cell of the screen, each
  // somewhere in the middle Star Placement (x) of it, and drawn from its own cell and the rings of cells
  // round it Star Neighbours (z) gives, so a star larger than its cell is whole. One cell holding one star,
  // the default, is read straight; the loops stop at the counts the knobs give
  vec3 flatCellStar (vec2 cssPx, vec2 cell, float k, float flare) {
    vec2 key = cell + k * vec2(419.0, 631.0);
    float presence = hash12(key);
    if (presence > u_starDensity) return vec3(0.0);
    vec2 position = (cell + 0.5 + u_starGrid_spread * (vec2(hash12(key + 7.3), hash12(key + 13.1)) - 0.5)) * u_starCell;
    // A star is a point of light: the zoom moves the stars apart and leaves each the size it was
    return starShade(key, presence, length(cssPx - position) * u_cameraZoom, flare);
  }

  vec3 flatStar (vec2 cssPx, float flare) {
    vec2 home = floor(cssPx / u_starCell);
    if (u_starGrid_perCell < 1.5 && u_starGrid_rings < 0.5) return flatCellStar(cssPx, home, 0.0, flare);
    float rings = u_starGrid_rings;
    vec3 light = vec3(0.0);
    for (int y = 0; y <= 2 * STAR_RINGS; y++) {
      if (float(y) > 2.0 * rings) break;
      for (int x = 0; x <= 2 * STAR_RINGS; x++) {
        if (float(x) > 2.0 * rings) break;
        vec2 cell = home + vec2(float(x), float(y)) - rings;
        for (int k = 0; k < STARS_PER_CELL; k++) {
          if (float(k) >= u_starGrid_perCell) break;
          light += flatCellStar(cssPx, cell, float(k), flare);
        }
      }
    }
    return light;
  }

  // The 3D camera's stars, on the sphere of the sky. Its directions are cut by the faces of a cube, and each
  // face into cells, a whole number of them across, so an edge of a face is an edge of cells on both sides.
  // A face's coordinate x, -1..1, lies at tan(w x pi / 4) / tan(w pi / 4) on it, w the Cell Warp
  // (u_starSphere_angle, u_starSphere_tangent): at 1 the cells are of equal angles both ways and cover much the same patch of sky
  // everywhere, from 1 in the middle of a face to 1 / sqrt(2) in the middle of an edge; toward 0 they are of
  // equal lengths on the face and shrink toward its edges. A cell holds its star by the share of sky it covers
  // as far as Even Sky (z) says, so at 1 there are as many stars to a patch of sky in every direction, and as
  // many straight ahead as in the flat mode. Neighbouring cells are those of the same face: a star larger
  // than its cell is still cut where two faces meet. The star k of a cell of a face, of cells across it
  vec3 sphereCellStar (vec2 cssPx, vec2 cell, float face, float cells, float k, float flare) {
    float halfAngle = u_starSphere_angle;
    float tangent = u_starSphere_tangent;
    vec2 key = cell + face * vec2(1543.0, 2741.0) + k * vec2(419.0, 631.0);
    float presence = hash12(key);
    if (presence > u_starDensity) return vec3(0.0);
    vec2 middle = tan(((cell + 0.5) / cells * 2.0 - 1.0) * halfAngle) / tangent;
    vec2 slope = 1.0 + middle * middle * tangent * tangent;
    float area = slope.x * slope.y / pow(1.0 + dot(middle, middle), 1.5);
    if (presence > u_starDensity * mix(1.0, area, u_starSphere_even)) return vec3(0.0);
    vec2 at = cell + 0.5 + u_starGrid_spread * (vec2(hash12(key + 7.3), hash12(key + 13.1)) - 0.5);
    vec2 place = tan((at / cells * 2.0 - 1.0) * halfAngle) / tangent;
    // The star is set where the camera sees its direction, so it stays round wherever it is
    vec3 star = faceRay(place, face, 1.0);
    vec3 seen = vec3(dot(u_turnRight, star), dot(u_turnDown, star), dot(u_turnAhead, star));
    if (seen.z <= 0.0) return vec3(0.0);
    return starShade(key, presence, length(cssPx - u_skyLens_centre - seen.xy * (u_skyLens_focal / seen.z)) * u_cameraZoom, flare);
  }

  vec3 sphereStar (vec2 cssPx, float flare) {
    vec3 onFace = skyFace(skyRay(cssPx), 1.0);
    float cells = max(floor(2.0 * u_starSphere_angle * u_skyLens_radius / (u_starSphere_tangent * u_starCell) + 0.5), 1.0);
    vec2 home = min(floor((atan(onFace.xy * u_starSphere_tangent) / u_starSphere_angle * 0.5 + 0.5) * cells), cells - 1.0);
    if (u_starGrid_perCell < 1.5 && u_starGrid_rings < 0.5) return sphereCellStar(cssPx, home, onFace.z, cells, 0.0, flare);
    float rings = u_starGrid_rings;
    vec3 light = vec3(0.0);
    for (int y = 0; y <= 2 * STAR_RINGS; y++) {
      if (float(y) > 2.0 * rings) break;
      for (int x = 0; x <= 2 * STAR_RINGS; x++) {
        if (float(x) > 2.0 * rings) break;
        vec2 cell = home + vec2(float(x), float(y)) - rings;
        if (cell.x < 0.0 || cell.y < 0.0 || cell.x > cells - 1.0 || cell.y > cells - 1.0) continue;
        for (int k = 0; k < STARS_PER_CELL; k++) {
          if (float(k) >= u_starGrid_perCell) break;
          light += sphereCellStar(cssPx, cell, onFace.z, cells, float(k), flare);
        }
      }
    }
    return light;
  }

  // Static distant stars: the flat mode's backdrop, the 3D camera's sphere, and while the camera eases from
  // one to the other both, in its share
  vec3 backgroundStar (vec2 cssPx, float flare) {
    vec3 light = vec3(0.0);
    if (u_skySphere < 1.0) {
      float shown;
      vec2 at = flatAt(cssPx, shown);
      light = (1.0 - u_skySphere) * shown * flatStar(at, flare);
    }
    if (u_skySphere > 0.0) light += u_skySphere * sphereStar(cssPx, flare);
    return light;
  }`

// main: the sky's light where the bent ray comes from
export const SKY_MAIN = `    if (u_backgroundStars > 0.0) {
      // The flare belongs to the light front, not to the dust echo, so hiding the echo keeps it
      float flare = u_lightPower > 0.0 && lit >= 0.0 ? u_starFlare * exp2(lit * u_starFlareRate) : 0.0;
      emitted += backgroundStar(cssPx, flare) * u_backgroundStars;
    }
    if (u_nebula > 0.0) {
      // Behind the stars and read where the bent ray comes from, like them, and drifting on its own: the flat
      // mode's backdrop, the 3D camera's sphere, both while it eases in. The sphere's clouds drift through
      // space (u_nebulaSpace, which the main thread moves along the scene's right and down, or the camera's
      // by Drift Follows Camera)
      vec3 nebula = vec3(0.0);
      if (u_skySphere < 1.0) {
        float shown;
        vec2 at = flatAt(cssPx, shown);
        nebula = (1.0 - u_skySphere) * shown * nebulaFlat(at + u_nebulaDrift * u_time);
      }
      if (u_skySphere > 0.0) {
        nebula += u_skySphere * nebulaSphere(normalize(skyRay(cssPx)) * u_skyLens_radius + u_nebulaSpace);
      }
      emitted += nebula * u_nebula;
    }
    if (u_web > 0.0) {
      // On the screen round the sky's centre, under the grid; nothing at these scales bends it
      emitted += cosmicWeb(cssPx - u_skyLens_centre) * u_web;
    }
    if (u_plasma > 0.0) {
      // Round the sky's centre too, the wall the cosmic web lies within
      emitted += primordialPlasma(cssPx - u_skyLens_centre) * u_plasma;
    }`
