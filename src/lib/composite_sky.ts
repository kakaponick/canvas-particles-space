// The composite pass's sky: the background stars and the nebula on the sphere round the camera, the cosmic
// web and the primordial plasma round the sky's centre. composite_shader.ts joins these into the
// pass's fragment shader; the laws are in docs/scene/sky.md

import { declareRows, declareSent, type UniformRows } from './uniform_rows'
import { WEB_STARS, fillWebStars } from './cosmic_clock'
import { readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import { LINES_DIMMED, NEBULA_FACE, SCREEN_DIMMED, STRIP_READS } from './nebula'
import { DEGREE } from './units'

// The sky's packed uniforms (uniform_rows.ts): a row's components in the order they are packed
export const SKY_ROWS = {
  // The share of its cell a star may stand in, the stars a cell may hold
  starGrid: ['spread', 'perCell'],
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
  // The nebula: the share of its dust there (all of it from a Brightness of a quarter up), and the light a blast's front
  // leaves in it as it passes, with how fast that falls (a rate for exp2)
  nebulaDust: ['share', 'flash', 'flashRate'],
  // How far each shell of the nebula has turned past the camera: the turn from its own axes to the scene's, a quaternion
  nebulaNearTurn: ['turn.x', 'turn.y', 'turn.z', 'turn.w'],
  nebulaFarTurn: ['turn.x', 'turn.y', 'turn.z', 'turn.w']
} as const satisfies UniformRows

// The settings the sky reads as they are, by the store's keys (COMPOSITE_SENT of composite_shader.ts)
export const SKY_SENT = ['starCell', 'starDensity', 'starFlare', 'starBright', 'starSpikes', 'starSpikeTurn', 'starGhost', 'starGhostSize', 'starGhostShift', 'cosmicWebSuper', 'plasmaBoil', 'plasmaWall'] as const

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
  uniform float u_nebula;          // 1 while there is a nebula; 0 turns it off
  uniform vec3 u_nebulaHydrogen;   // the light of each kind a map holds, by its colour and the nebula's brightness, in light
  uniform vec3 u_nebulaOxygen;
  uniform vec3 u_nebulaStarlight;
  uniform samplerCube u_nebulaNear; // the near clouds and the far (nebula_map.ts): hydrogen's light, oxygen's, the light dust scatters, the dust's depth
  uniform samplerCube u_nebulaFar;`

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

export const SPACE_NOISE_GLSL = `  // The value noise of a place in space, for the primordial plasma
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

`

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

export const NEBULA_GLSL = `  // A direction of the scene in a shell's own axes, "turn" the quaternion from those to the scene's
  vec3 nebulaWay (vec3 way, vec4 turn) {
    return way + 2.0 * cross(cross(way, turn.xyz) + turn.w * way, turn.xyz);
  }

  // The way in the scene of one in the camera's frame
  vec3 skyWay (vec3 way) {
    return way.x * u_turnRight + way.y * u_turnDown + way.z * u_turnAhead;
  }

#ifdef FALLING
  // A map of the sky over all of it the pixel takes in. Beside the dark a pixel takes in a strip of the sky, longer and
  // longer: a pixel from the edge a sixth of the way round it, and at the edge all of it over and over, as the logarithm of
  // what is left. So the lit part of the pixel is cut into pieces, each read as the strip it is, as long as the card reads
  // along one well (STRIP_READS of nebula_map.ts), and their light averaged
  const int FALL_PIECES = 8;
  // Pixels from the edge past which the sky goes by evenly enough across a pixel for the card's own footprint: the pieces,
  // worked out for every pixel, cost the pass 0.5 ms at 1080p, and here 0.2
  const float FALL_EVEN = 4.0;
  vec4 fallRead (samplerCube map, vec4 turn) {
    float pieces = clamp(ceil(fallPace / max(length(fallAside), ${(Math.PI / 2 / NEBULA_FACE).toFixed(6)}) / ${STRIP_READS.toFixed(1)}), 1.0, float(FALL_PIECES));
    float off = max(fallOff, FALL_NEAREST);
    vec3 aside = nebulaWay(skyWay(fallAside), turn);
    vec4 sum = vec4(0.0);
    float lit = 0.0;
    for (int k = 0; k < FALL_PIECES; k++) {
      if (float(k) >= pieces) break;
      float from = max(fallOff - 0.5 + float(k) / pieces, 0.0);
      float part = fallOff - 0.5 + float(k + 1) / pieces - from;
      if (part <= 0.0) continue;
      float middle = from + 0.5 * part;
      // The way round from the pixel's own ray, and how fast the sky goes by there
      float round = off > 50.0 ? fallPace * (off - middle) : fallPace * off * log(off / middle);
      float pace = off > 50.0 ? fallPace : fallPace * off / middle;
      vec3 way = cos(round) * lensLook + sin(round) * fallDown;
      vec3 along = (cos(round) * fallDown - sin(round) * lensLook) * (pace * part);
      sum += part * textureGrad(map, nebulaWay(skyWay(way), turn), nebulaWay(skyWay(along), turn), aside);
      lit += part;
    }
    return sum / max(lit, 0.0001);
  }
#endif

  // The nebula where the sky is seen along "way" (nebula.ts): the light of its two shells, the far one's dimmed by the
  // near one's dust, and in "through" the share of the light behind them they let by, less blue than red. The
  // light front of a blast, "since" seconds past here (below 0, not yet), is scattered by the dust it reaches
  vec3 nebulaLight (vec3 way, float since, out vec3 through) {
    vec4 near = textureCube(u_nebulaNear, nebulaWay(way, u_nebulaNearTurn_turn));
    vec4 far = textureCube(u_nebulaFar, nebulaWay(way, u_nebulaFarTurn_turn));
#ifdef FALLING
    if (fallOff < FALL_EVEN) {
      near = fallRead(u_nebulaNear, u_nebulaNearTurn_turn);
      far = fallRead(u_nebulaFar, u_nebulaFarTurn_turn);
    }
#endif
    float depth = near.a * u_nebulaDust_share;
    vec3 light = near.rgb + far.rgb * exp(-depth * vec3(${LINES_DIMMED.map(times => times.toFixed(4)).join(', ')}));
    depth += far.a * u_nebulaDust_share;
    through = exp(-depth * vec3(${SCREEN_DIMMED.map(times => times.toFixed(4)).join(', ')}));
#ifdef FALLING
    vec3 color = light.r * fallHydrogen + light.g * fallOxygen + light.b * fallStarlight;
#else
    vec3 color = light.r * u_nebulaHydrogen + light.g * u_nebulaOxygen + light.b * u_nebulaStarlight;
#endif
    if (u_nebulaDust_flash > 0.0 && u_lightPowerNow > 0.0 && since >= 0.0) {
      color += screenLight(u_colorLight) * (1.0 - through) * (u_nebulaDust_flash * exp2(since * u_nebulaDust_flashRate));
    }
    return color;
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
    if (lensBehind > 0.0) return skyWay(lensLook);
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
  // put in a cell, each somewhere in the middle Star Placement of it, and a pixel reads its own cell and, where a
  // star near its cell's edge shines past it, as many rings of cells round it as that takes, past an edge of a
  // face the next face's, so a star is whole up to STAR_RINGS cells from its middle; one cell holding one star
  // that keeps inside it, the default, is read straight. The star k of a cell of a face, of
  // cells across it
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
#ifdef FALLING
    // Seen from the falling camera a star is a point still: what bends its light moves it and changes its light, by its
    // image's size over its own, and leaves it the size it was on the picture. Its place there is its place off the ray,
    // over what the ray moves by with the pixel
    if (dot(seen, lensLook) <= 0.0) return vec3(0.0);
    seen = normalize(seen);
    vec2 off = dot(seen, fallAlong) * fallAlongPx + dot(seen, fallRound) * fallRoundPx;
    return starShade(key, presence, length(off) * u_cameraZoom, flare) * fallStar(hash12(key + 29.0));
#endif
    // Read along a bent ray the picture cannot hold, a star is as far from it as the angle between them
    if (lensBehind > 0.0) return starShade(key, presence, u_skyLens_focal * length(normalize(lensLook) - normalize(seen)) * u_cameraZoom, flare);
    if (seen.z <= 0.0) return vec3(0.0);
    return starShade(key, presence, length(cssPx - u_skyLens_centre - seen.xy * (u_skyLens_focal / seen.z)) * u_cameraZoom, flare);
  }

  vec3 sphereStar (vec2 cssPx, float flare) {
    vec3 onFace = skyFace(bentRay(cssPx), 1.0);
    float cells = max(floor(2.0 * u_starSphere_angle * u_skyLens_radius / (u_starSphere_tangent * max(u_starCell, 1.0)) + 0.5), 1.0);
    vec2 home = min(floor((atan(onFace.xy * u_starSphere_tangent) / u_starSphere_angle * 0.5 + 0.5) * cells), cells - 1.0);
    // How far from its middle the brightest star still shows, a 255th of the screen's white, less how far from its cell's
    // edge Star Placement keeps it, in cells where the sphere shows them narrowest: 0.94 / cells of a turn's radius, by a
    // face's corner
    float cellPx = 0.94 * u_skyLens_focal * u_cameraZoom / cells;
    float past = sqrt(u_starLook_radiusSq * log(max(255.0 * u_backgroundStars * (1.0 + flare), 1.0))) - 0.5 * (1.0 - u_starGrid_spread) * cellPx;
    float rings = clamp(ceil(past / cellPx), 0.0, float(STAR_RINGS));
    if (u_starGrid_perCell < 1.5 && rings < 0.5) return sphereCellStar(cssPx, home, onFace.z, cells, 0.0, flare);
    vec3 light = vec3(0.0);
    for (int y = 0; y <= 2 * STAR_RINGS; y++) {
      if (float(y) > 2.0 * rings) break;
      for (int x = 0; x <= 2 * STAR_RINGS; x++) {
        if (float(x) > 2.0 * rings) break;
        vec2 cell = home + vec2(float(x), float(y)) - rings;
        float face = onFace.z;
        if (cell.x < 0.0 || cell.y < 0.0 || cell.x > cells - 1.0 || cell.y > cells - 1.0) {
          // Past an edge of its face a cell is the next face's, as far in from that edge: its middle, in half cells from the
          // cube's, folded over. Past a corner of the cube, where three faces meet, there is none
          vec3 middle = faceRay(2.0 * cell + 1.0 - cells, face, cells);
          vec3 over = max(abs(middle) - cells, 0.0);
          if (dot(over, over.yzx) > 0.0) continue;
          vec3 next = skyFace(middle - sign(middle) * over - faceRay(vec2(0.0), face, 1.0) * (over.x + over.y + over.z), cells);
          cell = floor(0.5 * (next.xy + cells));
          face = next.z;
        }
        for (int k = 0; k < STARS_PER_CELL; k++) {
          if (float(k) >= u_starGrid_perCell) break;
          light += sphereCellStar(cssPx, cell, face, cells, float(k), flare);
        }
      }
    }
    return light;
  }

  // Where the pixel is from the middle of the frame, CSS pixels of the screen: a program that draws stars sets it before
  // the first; one that leaves it has every ghost round its star, as in the middle of the frame
  vec2 frameAt = vec2(0.0);

  // The ghost of a star, "off" CSS pixels from it, as a share of the light of its point's middle: light the detector
  // throws back and a filter before it returns, a second time and out of focus, so it is the telescope's own mouth, a disc
  // with a ring at its rim and a fainter one round the shadow of the second mirror. It stands off the star the way the
  // star stands off the middle of the frame, Ghost Offset of that way. Ghost is the share of the star's light it holds,
  // spread evenly but for the rings; "point" the area of the star's point over pi, CSS pixels squared
  float starGhost (vec2 off, float point) {
    float size = max(u_starGhostSize, 1.0);
    float r = length(off - u_starGhostShift * (frameAt - off)) / size;
    if (r > 1.0) return 0.0;
    float rim = (r - 0.93) / 0.03;
    float inner = (r - 0.42) / 0.025;
    return u_starGhost * point / (size * size) * (1.0 - smoothstep(0.96, 1.0, r)) * (0.72 + 0.22 * smoothstep(0.36, 0.44, r) + 0.75 * exp(-rim * rim) + 0.4 * exp(-inner * inner));
  }

  // A star bright enough to show the telescope it is seen through, "off" CSS pixels from it: its point, the light the
  // mirror scatters round it, falling as the cube of the way out, and the cross its spider's four vanes throw, falling as
  // its square
  vec3 telescopeStar (vec2 off, vec3 tint, float flux) {
    float turn = 0.0174533 * u_starSpikeTurn;
    vec2 along = vec2(cos(turn), -sin(turn));
    vec2 out_ = vec2(dot(off, along), dot(off, vec2(-along.y, along.x)));
    vec2 sq = out_ * out_;
    float d2 = sq.x + sq.y;
    float round_ = exp(-d2 / 1.7) + 0.055 / pow(1.0 + d2 / 12.0, 1.5);
    vec2 vanes = exp(-sq.yx / 0.8) / (1.0 + sq / 50.0);
    if (u_starGhost > 0.0) round_ += starGhost(off, 1.7);
    return tint * (flux * (round_ + 0.035 * u_starSpikes * (vanes.x + vanes.y)));
  }

  // The sky's cube, whose six faces the bright stars' cells lie on: the way of a place of it, each part of it -1 to 1 and
  // the face's own -1 or 1. Even angles along a face, tan(x pi / 4) within 0.00003 of it and 1 at its edge, so two faces
  // meet cell to cell
  vec3 cubeWay (vec3 place) {
    vec3 sq = place * place;
    return place * (0.7851871 + sq * (0.1640554 + sq * (0.0316001 + sq * 0.0191574)));
  }

  // and the place a way falls on, with the axis its face stands across
  vec3 cubePlace (vec3 way, out vec3 axis) {
    vec3 size = abs(way);
    axis = size.z >= size.x && size.z >= size.y ? vec3(0.0, 0.0, 1.0) : size.x >= size.y ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    return mix(atan(way / dot(size, axis)) * (4.0 / PI), sign(way), axis);
  }

  // The cell of a cube of "cells" across a face that lies "beside" the one a place is in, by its middle in half cells
  // (odd steps along a face, "cells" across it): past a face's edge it is the next face's, and past a corner of the cube,
  // where three cells meet, there is none, which "none" tells
  vec3 cubeCell (vec3 place, vec3 axis, float cells, vec2 beside, out bool none) {
    vec3 home = mix(min(2.0 * floor((place + 1.0) * 0.5 * cells) + 1.0 - cells, cells - 1.0), place * cells, axis);
    vec3 cell = home + 2.0 * (beside.x * axis.yzx + beside.y * axis.zxy);
    vec3 past = max(abs(cell) - cells, 0.0);
    none = dot(past, axis.yzx) * dot(past, axis.zxy) > 0.0;
    return cell - sign(cell) * past - axis * sign(home) * (past.x + past.y + past.z);
  }

  // Three draws of a cell (Dave Hoskins' hash). Its numbers are mixed first, or neighbours that differ in one alone draw
  // alike and stars stand in rows; by whole numbers, which every card adds exactly: a fraction's rounding, another card's
  // own, would be the draw itself, and another card would show another sky
  vec3 hash33 (vec3 p) {
    p += vec3(dot(p.yz, vec2(17.0, 3.0)), dot(p.zx, vec2(11.0, 7.0)), dot(p.xy, vec2(23.0, 5.0)));
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yxx) * p.zyx);
  }

  // The few far brighter stars, one to a cell six of Star Cell wide, their light spread as nature counts it: ten times
  // fainter, some ten times as many. A star's glow and cross reach a cell past its own and fade out before its end; its
  // ghost, which stands aside, is looked for as many cells away as it can reach, up to BRIGHT_RINGS, frame time, and
  // fades out before the end of those. A cell is read where it comes near enough the pixel for its star to shine there, or
  // near enough the star whose ghost has its middle there
  const int BRIGHT_RINGS = 3;
  vec3 brightStars (vec2 cssPx) {
    if (lensBehind > 0.0) return vec3(0.0);
    vec3 axis;
    vec3 place = cubePlace(skyRay(cssPx), axis);
    float cells = max(floor(0.5 * PI * u_skyLens_radius / (6.0 * max(u_starCell, 1.0)) + 0.5), 1.0);
    // The least a cell is wide on the screen, CSS pixels: two thirds of one in the middle of a face, at its corners, where
    // its sides stand 120 degrees apart
    float narrow = 0.66 * 0.5 * PI * u_skyLens_focal / cells * u_cameraZoom;
    float rings = 1.0;
    // The pixel's place among the cells of its face, and that of the star whose ghost has its middle here, how far from it
    // a star's ghost still covers the pixel
    vec2 here = 0.5 * cells * vec2(dot(place, axis.yzx), dot(place, axis.zxy));
    vec2 home = min(floor(here + 0.5 * cells), cells - 1.0) + 0.5 - 0.5 * cells;
    vec2 thrower = here;
    float covers = 0.0;
    if (u_starGhost > 0.0) {
      float ghostReach = (u_starGhostSize + abs(u_starGhostShift) * length(frameAt)) / max(1.0 - abs(u_starGhostShift), 0.1);
      rings = clamp(ceil(ghostReach / (0.9 * narrow)), 1.0, float(BRIGHT_RINGS));
      vec3 way = skyRay(cssPx - frameAt * (u_starGhostShift / (max(1.0 + u_starGhostShift, 0.1) * u_cameraZoom)));
      vec3 from = atan(way / max(dot(way * sign(place), axis), 0.0001)) * (4.0 / PI);
      thrower = 0.5 * cells * vec2(dot(from, axis.yzx), dot(from, axis.zxy));
      covers = u_starGhostSize / (max(1.0 + u_starGhostShift, 0.1) * narrow) + 0.1;
    }
    vec3 light = vec3(0.0);
    for (int y = 0; y <= 2 * BRIGHT_RINGS; y++) {
      if (float(y) > 2.0 * rings) break;
      for (int x = 0; x <= 2 * BRIGHT_RINGS; x++) {
        if (float(x) > 2.0 * rings) break;
        vec2 beside = vec2(float(x), float(y)) - rings;
        vec2 away = max(abs(home + beside - here) - 0.5, 0.0);
        vec2 awayThrower = max(abs(home + beside - thrower) - 0.5, 0.0);
        if (dot(away, away) >= 1.0 && dot(awayThrower, awayThrower) >= covers * covers) continue;
        bool none;
        vec3 cell = cubeCell(place, axis, cells, beside, none);
        if (none) continue;
        // Along the axis of its face a cell is not open: that draw is the star's light
        vec3 open_ = 1.0 - step(cells - 0.5, abs(cell));
        vec3 draw = hash33(cell + 77.0);
        vec3 star = cubeWay((cell + (2.0 * draw - 1.0) * open_) / cells);
        vec3 seen = vec3(dot(u_turnRight, star), dot(u_turnDown, star), dot(u_turnAhead, star));
        if (seen.z <= 0.0) continue;
        vec2 off = (cssPx - u_skyLens_centre - seen.xy * (u_skyLens_focal / seen.z)) * u_cameraZoom;
        float far = length(off) / narrow;
        float whole = 1.0 - smoothstep(0.6, 1.0, far);
        // What the fading takes of the ghost is given back
        float ghost = u_starGhost > 0.0 && whole < 1.0 ? starGhost(off, 1.7) * (1.0 - whole) * (1.0 - smoothstep(0.9, 1.0, far / rings)) : 0.0;
        if (whole <= 0.0 && ghost <= 0.0) continue;
        vec3 tint = screenLight(mix(u_starWarm_tint, u_starCool_tint, smoothstep(0.1, 0.5, hash33(cell + 1877.0).x)));
        float flux = 40.0 * u_starBright * pow(0.03 / (0.03 + dot(draw, 1.0 - open_)), 0.95);
        if (whole > 0.0) light += telescopeStar(off, tint, flux) * whole;
        light += tint * (flux * ghost);
      }
    }
    return light;
  }`

// main: the sky's light where the bent ray comes from, each part's look made light (screenLight) and added to
// what the main takes bluer by the camera's own climb (emitted, climbed in composite_shader.ts)
export const SKY_LIT_MAIN = `    // The nebula lies before the rest of the sky, whose light its dust dims and reddens (skyThrough), and is read where
    // the bent ray comes from as the stars are. Its light is light already
    vec3 skyThrough = vec3(1.0);
#ifndef FALLING
    // and the galaxy before all of it, its dust the nebula's own
    if (u_galaxy > 0.0) skyThrough = pow(vec3(clamp(texture2D(u_image, 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0))).a, 0.0, 1.0)), vec3(${SCREEN_DIMMED.map(times => (times / SCREEN_DIMMED[1]).toFixed(4)).join(', ')}));
#endif
    if (u_nebula > 0.0) {
      vec3 nebulaThrough;
      emitted += nebulaLight(bentRay(cssPx), lit, nebulaThrough) * skyThrough;
      skyThrough *= nebulaThrough;
    }
    if (u_backgroundStars > 0.0) {
      // The flare belongs to the light front, not to the dust echo, so hiding the echo keeps it
      float flare = u_lightPowerNow > 0.0 && lit >= 0.0 ? u_starFlare * exp2(lit * u_starFlareRate) : 0.0;
      emitted += sphereStar(cssPx, flare) * pow(u_backgroundStars, SCREEN_GAMMA) * skyThrough;
#ifndef FALLING
      frameAt = (screen - 0.5 * u_resolution) / u_pixelRatio;
      if (u_starBright > 0.0) emitted += brightStars(cssPx) * pow(u_backgroundStars, SCREEN_GAMMA) * skyThrough;
#endif
    }`

// and those whose colour is no light's of a heat or a line: the cosmic web and the primordial plasma
export const SKY_FAR_MAIN = `    if (u_web > 0.0) {
      // On the screen round the sky's centre, under the grid, read where the bent ray lands, as the stars are:
      // light from behind the holes passes them, and their lenses bend it. Inside the plasma's wall, while it
      // stands, as it stood when its light left (webSeen), which multiplies its light
      float seen = u_plasma > 0.0 ? webSeen(length(cssPx - u_skyLens_centre)) : 1.0;
      if (seen > 0.0) emitted += screenLight(cosmicWeb(cssPx - u_skyLens_centre) * u_web) * seen * skyThrough;
    }
    if (u_plasma > 0.0) {
      // Round the sky's centre too, the wall the cosmic web lies within
      emitted += screenLight(primordialPlasma(cssPx - u_skyLens_centre) * u_plasma) * skyThrough;
    }`

export const SKY_MAIN = `${SKY_LIT_MAIN}
${SKY_FAR_MAIN}`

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
  nebulaShare: number
  nebulaHydrogen: SceneColor
  nebulaOxygen: SceneColor
  nebulaStarlight: SceneColor
  turn: Float32Array
  nebulaTurn: Float64Array
  starSpread: number
  starWarm: SceneColor
  starCool: SceneColor
}

// The age the web's galaxies were last worked out at: a number the scene carries from one frame to the next (its `own`)
export interface WebStarsHeld {
  webStarsAge: number
}

// Brightness's unit: at 1 a cloud lit through and through by its own star stands near the screen's white
export const NEBULA_GAIN = 2.4

/**
 * Turns the nebula's two shells past the camera by a frame of `dt` seconds of its drift. `turn` holds a quaternion each,
 * from the shell's axes to the scene's. The near clouds cross the middle of the view at Drift Speed, the way Drift
 * Direction gives along the scene's right and up, or the camera's by Drift Follows Camera (`camera`, the camera's turn);
 * the far ones, Depth times as far, that much slower, as clouds passed in flight do.
 *
 * A simplification (the operator's standing word, 09.12.2026, taken 23.12.2026): a flight carries clouds from the point
 * it heads for to the point behind it, and turning them past the camera leaves that out. It parts from a flight's toward
 * those two points, square to which, where Drift Direction is seen, the two are one; and round the axis they turn
 * about, 90 degrees off the drift, clouds circle a point where a flight's would pass it. Nature's law, the gas marched
 * anew from each place the camera has come to, would cost the maps' whole laying a frame, 0.3 s (docs/composite_cost.md)
 */
export function nebulaDrifted (
  turn: Float64Array, state: Pick<SimulationSettings, 'nebulaDrift' | 'nebulaDriftAngle' | 'nebulaDriftFollow' | 'nebulaDepth'>, camera: ArrayLike<number>,
  focal: number, dt: number
) {
  const angle = state.nebulaDrift / Math.max(focal, 1) * dt
  if (angle === 0) return
  // The axis clouds straight ahead move about to go that way: ahead x the way they go, x right and y down
  const follow = state.nebulaDriftFollow
  const right = Math.sin(state.nebulaDriftAngle * DEGREE)
  const down = Math.cos(state.nebulaDriftAngle * DEGREE)
  const x = (1 - follow) * right + follow * (right * camera[0] + down * camera[3])
  const y = (1 - follow) * down + follow * (right * camera[1] + down * camera[4])
  const z = follow * (right * camera[2] + down * camera[5])
  const size = Math.sqrt(x * x + y * y + z * z)
  if (size === 0) return
  for (let shell = 0; shell < 2; shell++) {
    const half = 0.5 * angle * size / (shell > 0 ? Math.max(state.nebulaDepth, 1) : 1)
    const s = Math.sin(half) / size
    const w = Math.cos(half)
    const at = 4 * shell
    const qx = turn[at]
    const qy = turn[at + 1]
    const qz = turn[at + 2]
    const qw = turn[at + 3]
    // This frame's turn after all those before it, held to length 1
    const nx = w * qx + s * (x * qw + y * qz - z * qy)
    const ny = w * qy + s * (y * qw + z * qx - x * qz)
    const nz = w * qz + s * (z * qw + x * qy - y * qx)
    const nw = w * qw - s * (x * qx + y * qy + z * qz)
    const length = Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw)
    turn[at] = nx / length
    turn[at + 1] = ny / length
    turn[at + 2] = nz / length
    turn[at + 3] = nw / length
  }
}

/**
 * Lays a frame's sky: `vanishX` and `vanishY` the field's vanishing point, `shortSide` CSS pixels, `dt` the
 * frame's length in seconds, `focal` the focal length the sky is seen through, CSS pixels.
 * `composite.nebulaTurn`, how far each shell of the nebula has turned (nebulaDrifted), is carried from frame to frame.
 */
export function laySky (
  composite: SkyLaid, held: WebStarsHeld, state: SimulationSettings,
  vanishX: number, vanishY: number, shortSide: number, focal: number, dt: number
) {
  // Sky Light dims the whole sky together: the stars, the nebula, the cosmic web and the plasma
  composite.backgroundStars = state.skyLight * state.starsBrightness
  // The field's vanishing point, which Sky Center moves the sky's centre toward
  composite.skyVanishX = vanishX
  composite.skyVanishY = vanishY
  // The nebula's brightness, a screen's number as every look's is, and its dust, there whole from a quarter of it up,
  // so a nebula that fades in brings its dust with it
  composite.nebula = state.skyLight * state.nebula
  composite.nebulaShare = Math.min(4 * state.nebula, 1)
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
  readSceneColor(composite.nebulaHydrogen, state.nebulaHydrogen)
  readSceneColor(composite.nebulaOxygen, state.nebulaOxygen)
  readSceneColor(composite.nebulaStarlight, state.nebulaStarlight)
  nebulaDrifted(composite.nebulaTurn, state, composite.turn, focal, dt)
  const starSize = state.starsSize / STAR_SIZE
  composite.starSpread = STAR_SPREAD * starSize * starSize
  readSceneColor(composite.starWarm, state.starsColorWarm)
  readSceneColor(composite.starCool, state.starsColorCool)
}
