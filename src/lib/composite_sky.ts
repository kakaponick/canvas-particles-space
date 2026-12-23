// The composite pass's sky: the background stars and the nebula on the sphere round the camera, the cosmic
// web and the primordial plasma round the sky's centre. composite_shader.ts joins these into the
// pass's fragment shader; the laws are in docs/scene/sky.md

import { declareRows, declareSent, type UniformRows } from './uniform_rows'
import { WEB_STARS, fillWebStars } from './cosmic_clock'
import { readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import { DEGREE } from './units'

// The sky's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const SKY_ROWS = {
  // The share of its cell a star may stand in, the stars a cell may hold, the rings of neighbouring cells
  // whose stars are drawn here
  starGrid: ['spread', 'perCell', 'rings'],
  // The sky's cells: half a face's angle times their warp (pi / 4 for equal angles), its tangent, and how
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
  // The share of today's stars the cosmic web's galaxies held when the light we see of them left, at the WEB_STARS
  // even steps of the way from the sky's centre to the plasma's wall (fillWebStars in cosmic_clock.ts)
  webStarsA: ['s0', 's1', 's2', 's3'],
  webStarsB: ['s4', 's5', 's6', 's7'],
  webStarsC: ['s8', 's9', 's10', 's11'],
  webStarsD: ['s12', 's13', 's14', 's15'],
  // The primordial plasma: its wall's radius round the sky's centre and how far past it the plasma is hottest, CSS pixels; its
  // mottles' size in CSS pixels and their share of its light
  plasmaShape: ['radius', 'depth', 'grain', 'mottle'],
  // The nebula's clouds: CSS pixels across, the level they start at and the width of their edge, how hard the slower
  // noise bends them
  nebulaShape: ['scale', 'level', 'edge', 'warp'],
  // The nebula's look: how much denser the middle of a cloud is, its grain, how far the thickest cloud turns to the core colour,
  // and the thickness that starts at
  nebulaLook: ['contrast', 'grain', 'core', 'coreFrom'],
  // The two levels of a noise the nebula's patches of the second colour turn over between; they are Patch Size
  // (u_nebulaPatch) of its clouds across
  nebulaTone: ['low', 'high'],
  // The nebula's layers of noise: how many (the last by its fraction), each this many times finer, with this share of
  // the light of the one before, and the size of the curling noise as a share of the clouds'
  nebulaNoise: ['layers', 'finer', 'fainter', 'curl'],
  // The nebula's grain: its size as a multiple of the finest layer's fineness, and what brings the layers' sum to the
  // span three halving layers have
  nebulaNorm: ['grain', 'sum']
} as const satisfies UniformRows

// The settings the sky reads as they are, by the store's keys (COMPOSITE_SENT of composite_shader.ts)
export const SKY_SENT = ['starCell', 'starDensity', 'starFlare', 'cosmicWebSuper', 'plasmaBoil', 'plasmaWall', 'nebulaPatch'] as const

// The sky's uniforms, which only its text reads: its rows, the settings it reads as they are, the stars', the
// cosmic web's, the primordial plasma's and the nebula's
export const SKY_UNIFORMS = `${declareRows(SKY_ROWS)}
${declareSent(SKY_SENT)}
  uniform float u_backgroundStars;
  uniform float u_starFlareRate;   // how fast a star's flare falls once the light front has passed it: a rate for exp2 (see softKnee)
  uniform float u_web;             // the cosmic web's brightness; 0 turns it off
  uniform float u_webHole;         // the radius round the sky's centre the web fades inside, CSS pixels (0: none)
  uniform vec3 u_webColor;
  uniform float u_plasma;          // brightness of the primordial plasma beyond the last scattering surface (0: none)
  uniform vec3 u_plasmaColor;      // the plasma at the wall, as it is seen there
  uniform vec3 u_plasmaHot;        // the plasma where it is hottest
  uniform float u_nebula;          // the nebula's brightness; 0 turns it off
  uniform vec3 u_nebulaColor;
  uniform vec3 u_nebulaColorDeep;
  uniform vec3 u_nebulaColorCore;
  uniform vec3 u_nebulaSpace;      // the sky's clouds: CSS pixels of space they have been read further along so far`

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
  // nearly bare, as the surveys show, by Supercluster Contrast (0: every filament alike). That foam is no smaller
  // than a void's own cell: it is the larger one
  float webDensity (vec2 p) {
    vec2 fine = webFoam(p, u_webShape_width);
    vec2 coarse = webFoam(p / max(u_cosmicWebSuper, 1.0) + vec2(13.7, 5.3), 0.22);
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

export const SPACE_NOISE_GLSL = `  // The value noise of a place in space, for the sky round the camera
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
  }

  vec3 hash33 (vec3 p) {
    vec3 p3 = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
  }

  // Three value noises of a place in space at the cost of one, for the nebula's wisps: each corner of the
  // cell draws three numbers. Spread as valueNoise3 is
  vec3 valueNoise33 (vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f);
    vec2 e = vec2(1.0, 0.0);
    return 0.5 + 1.1602 * (mix(
      mix(mix(hash33(i), hash33(i + e.xyy), u.x), mix(hash33(i + e.yxy), hash33(i + e.xxy), u.x), u.y),
      mix(mix(hash33(i + e.yyx), hash33(i + e.xyx), u.x), mix(hash33(i + e.yxx), hash33(i + e.xxx), u.x), u.y),
      u.z
    ) - 0.5);
  }`

export const PLASMA_GLSL = `  // The primordial plasma at a point of the picture, from the sky's centre: nothing inside the wall, the
  // surface of last scattering, where the young universe's light was let go; past it, looking further is
  // looking further back, so the plasma grows hotter and brighter out to the Big Bang's horizon, mottled by
  // the young universe's slight differences of density
  // How much of a point d CSS pixels from the sky's centre the plasma covers: none inside its wall, all past
  // it, across three pixels at its edge; with no wall left the plasma fills the frame
  float plasmaCover (float d) {
    return u_plasmaShape_radius <= 0.0 ? 1.0 : smoothstep(-1.5, 1.5, d - u_plasmaShape_radius);
  }

  vec3 primordialPlasma (vec2 fromCentre) {
    float past = length(fromCentre) - u_plasmaShape_radius;
    float wall = plasmaCover(length(fromCentre));
    if (wall <= 0.0) return vec3(0.0);
    float heat = u_plasmaShape_radius <= 0.0 ? 1.0 : clamp(past / max(u_plasmaShape_depth, 0.5), 0.0, 1.0);
    vec2 p = fromCentre / max(u_plasmaShape_grain, 1.0);
    float boil = u_time * u_plasmaBoil;
    // Three octaves, each finer and fainter, so the mottles are soft spots, not the noise's cells
    float n = 0.5 * valueNoise3(vec3(p, boil)) + 0.3 * valueNoise3(vec3(p * 2.13 + 7.1, boil * 1.7))
      + 0.2 * valueNoise3(vec3(p * 4.37 + 3.7, boil * 2.3));
    float mottle = 1.0 + u_plasmaShape_mottle * (2.0 * n - 1.0);
    return mix(u_plasmaColor, u_plasmaHot, heat) * mix(clamp(u_plasmaWall, 0.0, 1.0), 1.0, heat) * mottle * wall;
  }

  // The share of the cosmic web's light seen d CSS pixels from the sky's centre while the plasma stands round
  // it: none behind its wall, which no light crosses; inside it the web's galaxies as they stood when the light
  // we see of them left, holding the share of today's stars made by then, read straight between the steps of the
  // way out to the wall the main thread works out (webStars, fillWebStars in cosmic_clock.ts)
  float webSeen (float d) {
    float clear = 1.0 - plasmaCover(d);
    if (clear <= 0.0) return 0.0;
    float k = min(d / u_plasmaShape_radius, 1.0) * ${(WEB_STARS - 1).toFixed(1)};
    float stars = dot(max(1.0 - abs(k - vec4(0.0, 1.0, 2.0, 3.0)), 0.0), vec4(u_webStarsA_s0, u_webStarsA_s1, u_webStarsA_s2, u_webStarsA_s3))
      + dot(max(1.0 - abs(k - vec4(4.0, 5.0, 6.0, 7.0)), 0.0), vec4(u_webStarsB_s4, u_webStarsB_s5, u_webStarsB_s6, u_webStarsB_s7))
      + dot(max(1.0 - abs(k - vec4(8.0, 9.0, 10.0, 11.0)), 0.0), vec4(u_webStarsC_s8, u_webStarsC_s9, u_webStarsC_s10, u_webStarsC_s11))
      + dot(max(1.0 - abs(k - vec4(12.0, 13.0, 14.0, 15.0)), 0.0), vec4(u_webStarsD_s12, u_webStarsD_s13, u_webStarsD_s14, u_webStarsD_s15));
    return clear * stars;
  }`

export const NEBULA_GLSL = `  // The nebula: clouds made as the blast's dust is, with every number its own. The noise is read
  // through a slower one that bends it into wisps (u_nebulaShape_warp), sharpened into clouds from a level
  // (yz), made denser in the middle (u_nebulaLook_contrast) and grained (y). Its colour turns to the second one in
  // patches (u_nebulaPatch) and to the core colour where the cloud is thickest (u_nebulaLook_core, u_nebulaLook_coreFrom). This is
  // that light, from the noise of the clouds, of their grain and of the patches
  vec3 nebulaShade (float n, float grain, float tone) {
    float cloud = smoothstep(u_nebulaShape_level, u_nebulaShape_level + u_nebulaShape_edge, n);
    float density = cloud * (1.0 - u_nebulaLook_contrast + u_nebulaLook_contrast * cloud) * (1.0 - u_nebulaLook_grain + u_nebulaLook_grain * grain);
    float other = smoothstep(u_nebulaTone_low, u_nebulaTone_high, tone);
    vec3 tint = mix(u_nebulaColor, u_nebulaColorDeep, other);
    if (u_nebulaLook_core > 0.0) tint = mix(tint, u_nebulaColorCore, u_nebulaLook_core * smoothstep(u_nebulaLook_coreFrom, 1.0, cloud));
    return tint * density;
  }

  // The layers of noise the nebula's clouds are made of (Detail, u_nebulaNoise_layers), read at p, a place in
  // space, which they leave at the finest layer's place: each u_nebulaNoise_finer times finer and turned in
  // space, so no axis of the noise's cells shows, each with u_nebulaNoise_fainter of the light of the one
  // before, the last by the fraction of Detail it stands for, so Detail moves smoothly along a track. Three
  // whole layers, the default, are read in a loop of a fixed length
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

  // The nebula, on the sphere of the sky: clouds made of a noise of space, read where a direction meets the
  // sky's sphere, as many CSS pixels round as the focal length unless Sky Size sets it, so they are the same
  // size and grain in every direction. The layers' sum is brought to the span three halving layers have
  // (u_nebulaNorm_sum), so Sparseness cuts the clouds at the same level
  vec3 nebulaSphere (vec3 onSphere) {
    vec3 p = onSphere / u_nebulaShape_scale;
    p += u_nebulaShape_warp * (valueNoise33(p * u_nebulaNoise_curl + 3.1) - 0.5);
    float n = nebulaLayers3(p);
    mat3 turn = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64);
    return nebulaShade(n * u_nebulaNorm_sum, clamp(valueNoise3(p * u_nebulaNorm_grain), 0.0, 1.0), valueNoise3(turn * onSphere / max(u_nebulaPatch * u_nebulaShape_scale, 1.0) + 23.0));
  }`

export const SKY_GLSL = `  // The sky is infinitely far round the scene, and the camera turns inside it: the stars and the nebula lie
  // on a sphere, the Lensed Grid on the faces of a box, where its lines are straight, or on the sphere in
  // latitudes and longitudes. The camera at rest (Orbit Angle and Elevation 0) looks at the middle of the
  // box's face 0, CSS pixel for CSS pixel. The sky's centre and focal length come in u_skyLens_centre and u_skyLens_focal: the middle of the
  // screen and half its long side, the centre moved toward the field's vanishing point by Sky Centre. The
  // sphere is u_skyLens_radius CSS pixels round (the focal length unless Sky Size sets it).
  // The direction in the scene a point of the picture, CSS pixels, looks along
  vec3 skyRay (vec2 cssPx) {
    vec3 ray = vec3(cssPx - u_skyLens_centre, u_skyLens_focal);
    return ray.x * u_turnRight + ray.y * u_turnDown + ray.z * u_turnAhead;
  }

  // The direction in the scene the bent ray through a pixel comes from, where the lens has taken it to a point
  // of the picture, CSS pixels: that point's, or the ray's own where it comes from 90 degrees or more off the
  // camera's axis, which the picture cannot hold (lensBehind, cameraPoint in composite_lens.ts)
  vec3 bentRay (vec2 cssPx) {
    if (lensBehind > 0.0) return lensLook.x * u_turnRight + lensLook.y * u_turnDown + lensLook.z * u_turnAhead;
    return skyRay(cssPx);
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
`

export const STARS_GLSL = `  // The light of a star, by the key of its cell, the draw that put it there, and its distance from the
  // point, CSS pixels; it flares as the light front passes. Its look is the screen's numbers, made light here,
  // so the stars a pixel reads add in light
  vec3 starShade (vec2 key, float presence, float d, float flare) {
    float brightness = hash12(key + 3.7);
    float twinkle = u_starLook_steady + u_starLook_swing * sin(u_time * (u_starLook_rate * (2.0 + 3.0 * brightness)) + presence * 400.0);
    vec3 tint = mix(u_starWarm_tint, u_starCool_tint, hash12(key + 29.0));
    // The square is a constant for the frame's time: this runs for every star of every pixel, the hottest
    // loop of the pass (docs/frame_cost.md)
    return screenLight(tint * exp(-d * d / u_starLook_radiusSq) * (u_starWarm_faintest + u_starCool_span * brightness * brightness) * twinkle * (1.0 + flare));
  }

  // The stars, on the sphere of the sky. Its directions are cut by the faces of a cube, and each
  // face into cells, a whole number of them across, so an edge of a face is an edge of cells on both sides.
  // A face's coordinate x, -1..1, lies at tan(w x pi / 4) / tan(w pi / 4) on it, w the Cell Warp
  // (u_starSphere_angle, u_starSphere_tangent): at 1 the cells are of equal angles both ways and cover much the same patch of sky
  // everywhere, from 1 in the middle of a face to 1 / sqrt(2) in the middle of an edge; toward 0 they are of
  // equal lengths on the face and shrink toward its edges. A cell holds its star by the share of sky it covers
  // as far as Even Sky (z) says, so at 1 there are as many stars to a patch of sky in every direction, and
  // straight ahead about one to a cell of Star Cell CSS pixels. Up to Stars per Cell (u_starGrid_perCell) are
  // put in a cell, each somewhere in the middle Star Placement of it, and a pixel reads its own cell and the
  // rings of cells round it Star Neighbours gives, so a star larger than its cell is whole; one cell holding
  // one star, the default, is read straight. Neighbouring cells are those of the same face: a star larger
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
    // The star is set where the camera sees its direction, so it stays round wherever it is; a star is a
    // point of light: the zoom moves the stars apart and leaves each the size it was
    vec3 star = faceRay(place, face, 1.0);
    vec3 seen = vec3(dot(u_turnRight, star), dot(u_turnDown, star), dot(u_turnAhead, star));
    // Read along a bent ray the picture cannot hold, a star is as far from it as the angle between them
    if (lensBehind > 0.0) return starShade(key, presence, u_skyLens_focal * length(normalize(lensLook) - normalize(seen)) * u_cameraZoom, flare);
    if (seen.z <= 0.0) return vec3(0.0);
    return starShade(key, presence, length(cssPx - u_skyLens_centre - seen.xy * (u_skyLens_focal / seen.z)) * u_cameraZoom, flare);
  }

  vec3 sphereStar (vec2 cssPx, float flare) {
    vec3 onFace = skyFace(bentRay(cssPx), 1.0);
    float cells = max(floor(2.0 * u_starSphere_angle * u_skyLens_radius / (u_starSphere_tangent * max(u_starCell, 1.0)) + 0.5), 1.0);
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
  }`

// main: the sky's light where the bent ray comes from, each part's look made light (screenLight) and added to
// what the main takes bluer by the camera's own climb (emitted, climbed in composite_shader.ts)
export const SKY_MAIN = `    if (u_backgroundStars > 0.0) {
      // The flare belongs to the light front, not to the dust echo, so hiding the echo keeps it
      float flare = u_lightPowerNow > 0.0 && lit >= 0.0 ? u_starFlare * exp2(lit * u_starFlareRate) : 0.0;
      emitted += sphereStar(cssPx, flare) * pow(u_backgroundStars, SCREEN_GAMMA);
    }
    if (u_nebula > 0.0) {
      // Behind the stars and read where the bent ray comes from, like them, on the sky's sphere, and drifting
      // on its own through space (u_nebulaSpace, which the main thread moves along the scene's right and down,
      // or the camera's by Drift Follows Camera)
      emitted += screenLight(nebulaSphere(normalize(bentRay(cssPx)) * u_skyLens_radius + u_nebulaSpace) * u_nebula);
    }
    if (u_web > 0.0) {
      // On the screen round the sky's centre, under the grid, read where the bent ray lands, as the stars are:
      // light from behind the holes passes them, and their lenses bend it. Inside the plasma's wall, while it
      // stands, as it stood when its light left (webSeen), which multiplies its light
      float seen = u_plasma > 0.0 ? webSeen(length(cssPx - u_skyLens_centre)) : 1.0;
      if (seen > 0.0) emitted += screenLight(cosmicWeb(cssPx - u_skyLens_centre) * u_web) * seen;
    }
    if (u_plasma > 0.0) {
      // Round the sky's centre too, the wall the cosmic web lies within
      emitted += screenLight(primordialPlasma(cssPx - u_skyLens_centre) * u_plasma);
    }`

// A background star's light falls as exp(-d * d / spread), d in CSS pixels: at a Star Size of 1.55 the
// spread is the 0.6 the shader held before the size was a setting
const STAR_SIZE = 1.55
export const STAR_SPREAD = 0.6

// What the composite is handed of the sky (CompositeSettings of particle_renderer.ts holds it)
export interface SkyLaid {
  backgroundStars: number
  skyVanishX: number
  skyVanishY: number
  nebula: number
  web: number
  webCell: number
  webHole: number
  webColor: SceneColor
  webStars: Float64Array
  plasma: number
  plasmaRadius: number
  plasmaDepth: number
  plasmaColor: SceneColor
  plasmaHot: SceneColor
  nebulaColor: SceneColor
  nebulaColorDeep: SceneColor
  nebulaColorCore: SceneColor
  turn: Float32Array
  nebulaSpaceX: number
  nebulaSpaceY: number
  nebulaSpaceZ: number
  starSpread: number
  starWarm: SceneColor
  starCool: SceneColor
}

// The age the web's galaxies were last worked out at: a number the scene carries from one frame to the next (its `own`)
export interface WebStarsHeld {
  webStarsAge: number
}

/**
 * Lays a frame's sky: `vanishX` and `vanishY` the field's vanishing point, `shortSide` CSS pixels, `dt` the
 * frame's length in seconds, `nebulaSpace` the way the clouds have come through space, carried from frame to frame.
 */
export function laySky (
  composite: SkyLaid, held: WebStarsHeld, nebulaSpace: number[], state: SimulationSettings,
  vanishX: number, vanishY: number, shortSide: number, dt: number
) {
  // Sky Light dims the whole sky together: the stars, the nebula, the cosmic web and the plasma
  composite.backgroundStars = state.skyLight * state.starsBrightness
  // The field's vanishing point, which Sky Center moves the sky's centre toward
  composite.skyVanishX = vanishX
  composite.skyVanishY = vanishY
  composite.nebula = state.skyLight * state.nebula
  // The cosmic web is part of the sky too
  composite.web = state.skyLight * state.cosmicWeb
  composite.webCell = state.cosmicWebCell / 100 * shortSide
  composite.webHole = state.cosmicWebHole / 100 * shortSide
  readSceneColor(composite.webColor, state.cosmicWebColor)
  // The web's galaxies by the stars they held when their light left, while the plasma's wall stands round them
  // and tells how far back each is seen; worked out again only when the age it is seen at moves
  if (composite.web > 0 && state.skyLight * state.plasma > 0 && state.cosmicWebAge !== held.webStarsAge) {
    fillWebStars(composite.webStars, state.cosmicWebAge)
    held.webStarsAge = state.cosmicWebAge
  }
  // The primordial plasma beyond the cosmic web, round the same centre
  composite.plasma = state.skyLight * state.plasma
  composite.plasmaRadius = state.plasmaRadius / 100 * shortSide
  composite.plasmaDepth = state.plasmaDepth / 100 * shortSide
  readSceneColor(composite.plasmaColor, state.plasmaColor)
  readSceneColor(composite.plasmaHot, state.plasmaHotColor)
  readSceneColor(composite.nebulaColor, state.nebulaColor)
  readSceneColor(composite.nebulaColorDeep, state.nebulaColorDeep)
  readSceneColor(composite.nebulaColorCore, state.nebulaColorCore)
  // The sky's clouds are read further along through space by the drift, CSS pixels a second, along the
  // scene's own right and down or, by Drift Follows Camera, along the camera's, kept as the way they have
  // come so the camera's turn moves them on from where they are
  const driftX = -state.nebulaDrift * Math.cos(state.nebulaDriftAngle * DEGREE)
  const driftY = state.nebulaDrift * Math.sin(state.nebulaDriftAngle * DEGREE)
  const driftFollow = state.nebulaDriftFollow
  const driftTurn = composite.turn
  nebulaSpace[0] += (driftX * (1 - driftFollow + driftFollow * driftTurn[0]) + driftY * driftFollow * driftTurn[3]) * dt
  nebulaSpace[1] += (driftX * driftFollow * driftTurn[1] + driftY * (1 - driftFollow + driftFollow * driftTurn[4])) * dt
  nebulaSpace[2] += (driftX * driftFollow * driftTurn[2] + driftY * driftFollow * driftTurn[5]) * dt
  composite.nebulaSpaceX = nebulaSpace[0]
  composite.nebulaSpaceY = nebulaSpace[1]
  composite.nebulaSpaceZ = nebulaSpace[2]
  const starSize = state.starsSize / STAR_SIZE
  composite.starSpread = STAR_SPREAD * starSize * starSize
  readSceneColor(composite.starWarm, state.starsColorWarm)
  readSceneColor(composite.starCool, state.starsColorCool)
}
