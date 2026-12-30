// The text of a near star's face in white light (sun.ts says what it is, sun_pass.ts draws it) and what its passes
// share: the star's own directions, its field, a volume of noise.
//
// - It is a face of the list's: drawn on the lattice of its body (system_shaders.ts), whose every pixel is handed its own ray, bent
//   by the holes beside it. The lattice's ball is Swell of the star's radii, so what stands round the star is in it too.
// - The face is a closed form of the place on the star, read afresh at each pixel, so it holds from the whole disc down
//   to a single spot. Granules: cells of points strewn in space and cut by the surface, each born, grown and gone in
//   its own time. A spot is where the field says; its fibres are noise drawn out along the field's way.
// - A spot moves as the Sun's do (SPOT_MOTION of sun.ts), by the granules' clock. What travels is noise carried along the
//   fibres, two generations of it at once (Kin): each is born unseen, crosses its way in one life and goes, the other
//   at its height meanwhile, so nothing is carried farther than a life takes it and no pattern is torn. The clouds that
//   run out along the fibres are a swell in the smear itself: a grain lights the way below it, farther as time goes.
// - What is finer than a pixel is left at its mean, so a far disc shows no sand.

import { PER_WHITE } from './black_body'
import { PENUMBRA_GAUSS, REGION_CHARGES, REGION_PORES, REGION_SPOTS, SPOT_MOTION, SUN_CHARGES, SUN_REGIONS, UMBRA_GAUSS } from './sun'
import { SUPERNOVA_NOISE_GLSL } from './supernova_glsl'
import { BODY_EDGE_MAIN, BODY_FACE_GLSL, BODY_GROUND_GLSL, BODY_SENT_MAIN, bodyAsideMain } from './system_shaders'
import { declareRows, type UniformRows } from './uniform_rows'

export const SUN_ROWS = {
  // How far its limb darkens, the time in granules' lives, how many of its radii the lattice's ball is, 1 where its gas is laid
  // over a body behind the centre and joins its side
  sunStar: ['limb', 'lives', 'swell', 'veils'],
  // A granule's size, shares of the radius, how far its cells stand out, the fibres', the bright points'
  sunCell: ['size', 'granules', 'fibres', 'faculae'],
  // How far the picture is a telescope's gold, how uneven the limb is, the thin air past it, and the picture's blur
  sunSeen: ['tint', 'uneven', 'air', 'soft'],
  // How far apart the colours' own pictures lie, the seed, the dipole and the source surface
  sunMore: ['bands', 'seed', 'dipole', 'source'],
  // How fast a spot's grains, dots and clouds go, over the Sun's; the light of the clouds and of the elements it sheds; how
  // far the face is tinted by its field's way
  sunSpot: ['flow', 'waves', 'shed', 'polarity'],
  // How far the picture is put down under the lines of its field, so they stand out from it
  sunUnder: ['down', '']
} as const satisfies UniformRows

export const SUN_VIEW_GLSL = `${declareRows(SUN_ROWS)}
  // The two hues of the field, where it comes out of the star and where it goes in
  const vec3 FIELD_OUT = vec3(0.06, 0.66, 1.0), FIELD_IN = vec3(1.0, 0.26, 0.48);
  uniform vec3 u_bodyTurn[3];   // where the star's own three directions point along the camera's right, down and ahead
  // From the camera's directions to the star's own
  vec3 onStar (vec3 seen) { return vec3(dot(seen, u_bodyTurn[0]), dot(seen, u_bodyTurn[1]), dot(seen, u_bodyTurn[2])); }
`

// The star's field, gauss (sunField of sun.ts): its charges with their images in the source surface, over the dipole; past
// that surface every line runs straight out
export const SUN_FIELD_GLSL = `
  uniform vec4 u_sunCharges[${SUN_CHARGES}];
  vec3 sunField (vec3 at) {
    float source = u_sunMore_source;
    float r = length(at), thinned = 1.0;
    if (r > source) {
      thinned = source / r;
      at *= thinned;
      thinned *= thinned;
      r = source;
    }
    float held = 1.0 / (source * source * source);
    float m = u_sunMore_dipole / (2.0 + held);
    float inner = m / (r * r * r);
    vec3 b = (3.0 * inner * at.y / (r * r)) * at + vec3(0.0, m * held - inner, 0.0);
    for (int i = 0; i < ${SUN_CHARGES}; i++) {
      vec4 one = u_sunCharges[i];
      vec3 away = at - one.xyz;
      float near = inversesqrt(dot(away, away));
      b += (one.w * near * near * near) * away;
      // Its image, as an earthed ball gives one
      float k = source * source / dot(one.xyz, one.xyz);
      vec3 past = at - k * one.xyz;
      float far = inversesqrt(dot(past, past));
      b -= (one.w * sqrt(k) * far * far * far) * past;
    }
    return b * thinned;
  }
  // sunField near the surface, without the images, which are thousands of times farther than a spot's charge.
  // pore: the upright field of the pores by themselves, which are told apart; spots: that of the regions' spots alone, with
  // no patch round them; returned: all but the pores'.
  vec3 sunFieldNear (vec3 at, out float pore, out vec3 spots) {
    float m = u_sunMore_dipole * 0.5;
    vec3 b = (3.0 * m * at.y) * at - vec3(0.0, m, 0.0), small = vec3(0.0);
    spots = vec3(0.0);
    for (int i = 0; i < ${SUN_CHARGES}; i++) {
      vec3 away = at - u_sunCharges[i].xyz;
      float near = inversesqrt(dot(away, away));
      vec3 one = (u_sunCharges[i].w * near * near * near) * away;
      if (i % ${REGION_CHARGES} >= ${REGION_CHARGES - REGION_PORES}) small += one; else b += one;
      if (i < ${SUN_REGIONS * REGION_CHARGES} && i % ${REGION_CHARGES} < ${REGION_SPOTS}) spots += one;
    }
    pore = abs(dot(small, at));
    return b;
  }
  vec3 sunFieldNear (vec3 at) { float pore; vec3 spots; return sunFieldNear(at, pore, spots); }
`

// The colours of the observatories' pictures, by the light alone.
// - gold: the solar telescopes', read off the DKIST's and the SDO's. v is its green, 0 in a spot's middle and 0.6 in a
//   granule's mean
// - rose: an interferometer's picture of a giant, three bands of the near infrared laid as red, green and blue, each by
//   the light of its own band: brown at the limb, rose over the face, white where the gas is hottest
export const SUN_TINT_GLSL = `
  vec3 gold (float v) {
    float g = clamp(v, 0.0, 1.0);
    return pow(vec3(pow(g, 0.5 - 0.44 * g), g, pow(g, 4.9)), vec3(2.2));
  }
  vec3 rose (vec3 v) {
    vec3 x = clamp(v, 0.0, 1.0);
    return pow(vec3(0.99 * tanh(2.7 * x.r), x.g, pow(x.b, 1.5)), vec3(2.2));
  }
`

// Cells strewn in space and cut by the star's surface: the granules, a giant's few, the chromosphere's network
export const SUN_CELLS_GLSL = `
  struct Cells {
    // How far one cell leads the rest here: 1 in a cell's middle, a half on a lane between two, less where three meet
    float leads;
    // Where the place lies from its cell's own point, in cells
    vec3 from;
    // The cell's own light, a chance, shared with its neighbours' as the cells are
    float lit;
    // How far the flow has borne it, in cells
    vec3 slid;
  };
  // Points strewn one to a unit cube, each with a life of its own: it comes, its granule grows over its neighbours',
  // and goes, and the next stands elsewhere. A point's share falls smoothly with distance and ends a unit out, so a
  // cell is round at its corners and no search ends short of one. uneven sets the sizes apart. Added to found, whose sums
  // (sum, square) cellsOf divides; kept: the share of the points that stand, so several strewings make one of about
  // the same number, a third over it, or here and there no granule would stand; slid: how far this one has been borne, told on to what is drawn on
  // its cells, p being the place it was borne from
  void strew (inout Cells found, inout vec2 sums, vec3 p, float lives, uint salt, float sharp, float uneven, float kept, vec3 slid) {
    ivec3 base = ivec3(floor(p));
    vec3 f = p - vec3(base);
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec3 cell = ivec3(x, y, z);
      // A cube whose nearest point would be out of reach is passed over unread
      vec3 off = max(abs(vec3(cell) + 0.5 - f) - 0.42, 0.0);
      if (dot(off, off) > 1.17) continue;
      uvec4 name = uvec4(base + cell + 65536, salt);
      float at = lives + float(pcg(name).w >> 8) * 5.9604645e-8;
      float life = floor(at), age = at - life;
      vec4 drawn = chance(uvec4(name.xyz, salt + 7u + uint(int(life) + 4096) * 31u));
      float stands = kept < 1.0 ? smoothstep(-0.08, 0.08, 1.35 * kept - 0.08 - fract(drawn.w * 23.17)) : 1.0;
      if (stands <= 0.0) continue;
      vec3 to = vec3(cell) + 0.08 + 0.84 * drawn.xyz - f;
      float near = 1.0 - dot(to, to) / 1.17;
      if (near <= 0.0) continue;
      float w = exp(sharp * log(near) + uneven * (drawn.w - 0.5)) * smoothstep(0.0, 0.28, age) * smoothstep(1.0, 0.80, age) * stands;
      sums += vec2(w, w * w); found.from -= w * to; found.lit += w * fract(drawn.w * 7.31); found.slid += w * slid;
    }
  }
  const Cells NO_CELLS = Cells(0.0, vec3(0.0), 0.0, vec3(0.0));
  void cellsOf (inout Cells found, vec2 sums) {
    float sum = sums.x + 1e-9;
    found.leads = sums.y / (sum * sum);
    found.from /= sum;
    found.lit /= sum;
    found.slid /= sum;
  }
  Cells cellsAt (vec3 p, float lives, uint salt, float sharp, float uneven) {
    Cells found = NO_CELLS;
    vec2 sums = vec2(0.0);
    strew(found, sums, p, lives, salt, sharp, uneven, 1.0, vec3(0.0));
    cellsOf(found, sums);
    return found;
  }
`

export const sunFaceFragment = BODY_FACE_GLSL + BODY_GROUND_GLSL + `
  precision highp sampler3D;
${SUN_VIEW_GLSL}
${SUN_FIELD_GLSL}
${SUPERNOVA_NOISE_GLSL}
${SUN_TINT_GLSL}
  uniform sampler3D u_sunNoise;

${SUN_CELLS_GLSL}
  // The noise's lattice lies along the star's axes, near the frame's: what presses a pore's narrow field reads it
  // askew, or the pore is slit along the frame's lines
  const mat3 ASKEW = mat3(0.6666667, -0.6666667, 0.3333333, 0.3333333, 0.6666667, 0.6666667, -0.6666667, -0.3333333, 0.6666667);
  // How far the finest lane, "size" of the radius wide, is still seen by a pixel "foot" across
  float shown (float size, float foot) { return smoothstep(1.6, 0.45, foot / size); }

  // Two generations of what a spot carries, a half of a life apart
  struct Kin {
    // How far each stands off the mean, their squares a sum of 1: together they are as uneven as one by itself
    vec2 seen;
    // How far through its life each is, about its middle: -0.5 to 0.5
    vec2 age;
    // Which generation each is, and where in the noise it is cut from: another place at every birth
    vec2 born;
    vec3 first, second;
  };
  Kin kinAt (float clock) {
    vec2 at = vec2(clock, clock + 0.5), born = floor(at);
    Kin kin;
    kin.born = born;
    kin.age = at - born - 0.5;
    kin.seen = 1.0 - 2.0 * abs(kin.age);
    kin.seen /= length(kin.seen);
    kin.first = fract(born.x * vec3(0.7548777, 0.5698403, 0.6180340));
    kin.second = fract(born.y * vec3(0.7548777, 0.5698403, 0.6180340) + 0.31);
    return kin;
  }
  // The flow out over the moat round a spot, by the spots' own field: its way over the surface, how fast it bears the granules
  // and how fast the magnetic elements, granules' widths a life, and how far it is the moat here, 0 to 1
  struct Moat { vec3 way; float bears; float sheds; float here; };
  Moat moatAt (vec3 star, vec3 spots) {
    float up = dot(spots, star), strong = length(spots) / ${PENUMBRA_GAUSS.toFixed(1)};
    vec3 way = (spots - star * up) * sign(up);
    // Both slow from the fringe's edge to the moat's
    float near = smoothstep(${SPOT_MOTION.moatField[0].toFixed(3)}, ${SPOT_MOTION.moatField[1].toFixed(3)}, strong);
    return Moat(way / max(length(way), 1e-3), u_sunSpot_flow * mix(${SPOT_MOTION.moat[0].toFixed(4)}, ${SPOT_MOTION.moat[1].toFixed(4)}, near),
      u_sunSpot_flow * mix(${SPOT_MOTION.sheds[0].toFixed(4)}, ${SPOT_MOTION.sheds[1].toFixed(4)}, near), smoothstep(${(0.65 * SPOT_MOTION.moatField[0]).toFixed(3)}, ${SPOT_MOTION.moatField[0].toFixed(3)}, strong));
  }

  // A place among the granules, their borders bent by the flows round them
  vec3 bentAt (vec3 p, out vec4 bend) {
    bend = textureLod(u_sunNoise, p * 0.043 + 0.3, 1.5);
    vec4 fine = textureLod(u_sunNoise, p * 0.13 + 0.7, 2.0);
    p += 1.4 * (bend.xyw - 0.5) + 1.25 * (fine.xyw - 0.5);
    return p + 0.42 * (textureLod(u_sunNoise, p * 0.27 + 0.2, 1.5).xyw - 0.5);
  }
  // The granules' light, about 1: bright cells of rising gas, their middles a little dimmer than their shoulders, dark
  // narrow lanes where it sinks
  float granules (vec3 star, float foot, float field, Moat moat) {
    float size = u_sunCell_size;
    float seen = shown(size * 0.55, foot);
    if (seen <= 0.0) return 1.0;
    vec4 bend;
    vec3 flat_ = star / size, p = bentAt(flat_, bend);
    // In the moat a granule stands on ground that moves: two strewings are borne out over it, one going as the other comes,
    // and what stands of the three is always one granule's worth of points
    uint salt = uint(u_sunMore_seed) + 11u;
    Cells cell = NO_CELLS;
    vec2 sums = vec2(0.0);
    if (moat.here < 1.0) strew(cell, sums, p, u_sunStar_lives, salt, 4.4, 3.0, 1.0 - moat.here, vec3(0.0));
    float magnetic = 0.0;
    if (moat.here > 0.0) {
      vec4 bent;
      Kin kin = kinAt(u_sunStar_lives / ${SPOT_MOTION.moatLives.toFixed(2)});
      vec2 kept = moat.here * (1.0 - 2.0 * abs(kin.age)), borne = moat.bears * ${SPOT_MOTION.moatLives.toFixed(2)} * kin.age;
      strew(cell, sums, bentAt(flat_ - moat.way * borne.x, bent), u_sunStar_lives, salt + 101u + uint(kin.born.x), 4.4, 3.0, kept.x, moat.way * borne.x);
      strew(cell, sums, bentAt(flat_ - moat.way * borne.y, bent), u_sunStar_lives, salt + 101u + uint(kin.born.y), 4.4, 3.0, kept.y, moat.way * borne.y);
      // The magnetic elements the spot sheds: points of field on their way out through the lanes, faster than the granules
      Kin shed = kinAt(u_sunStar_lives / ${SPOT_MOTION.shedLives.toFixed(2)} + 5.0 * textureLod(u_sunNoise, p * 0.031 + 0.6, 1.0).x);
      vec3 way = moat.way * (moat.sheds * ${SPOT_MOTION.shedLives.toFixed(2)});
      vec4 one = textureLod(u_sunNoise, (p - way * shed.age.x) / 6.5 + shed.first, 0.0), two = textureLod(u_sunNoise, (p - way * shed.age.y) / 6.5 + shed.second, 0.0);
      magnetic = moat.here * dot(shed.seen, smoothstep(0.66, 0.84, vec2(one.w, two.w)) * smoothstep(0.44, 0.58, vec2(one.y, two.y)));
    }
    cellsOf(cell, sums);
    vec4 grain = textureLod(u_sunNoise, (p - cell.slid) * 0.21 + 0.4 + 0.2 * cell.lit, 1.0);
    // Down from the middle into a wide soft lane, deepest where three meet; here a deep one, there hardly a crease
    float lane = smoothstep(0.88, 0.26, cell.leads);
    lane *= 0.50 + 0.85 * smoothstep(0.30, 0.66, textureLod(u_sunNoise, p * 0.16 + 0.15, 0.5).x);
    float brim = smoothstep(0.42, 0.80, cell.leads) * smoothstep(1.02, 0.84, cell.leads);
    // The surface is seen a little from the side, so a granule's one flank catches the light
    float flank = dot(cell.from, onStar(vec3(0.52, 0.85, 0.0)));
    float light = 0.20 + 0.22 * (cell.lit - 0.5) + 0.56 * (grain.x - 0.5) + 0.38 * (grain.w - 0.5) - (0.18 + 0.52 * bend.y) * lane +
      0.24 * flank * (1.0 - lane) + 0.52 * brim * smoothstep(-0.05, 0.42, flank) * smoothstep(0.44, 0.70, grain.y);
    // Now and then a granule comes apart: a crease across it
    light -= 0.16 * smoothstep(0.34, 0.0, textureLod(u_sunNoise, p * 0.10 + 0.9, 1.8).z) * (1.0 - lane);
    // Bright points in the lanes where the field gathers
    float gathered = smoothstep(0.54, 0.72, bend.z + 0.25 * field) * smoothstep(0.80, 0.50, cell.leads) * smoothstep(0.60, 0.78, textureLod(u_sunNoise, p * 0.115 + 0.5, 0.0).w);
    light += 0.50 * gathered + ${SPOT_MOTION.shedLight.toFixed(2)} * u_sunSpot_shed * magnetic * smoothstep(0.92, 0.55, cell.leads);
    return 1.0 + u_sunCell_granules * seen * light;
  }

  // The way a fibre runs out from its spot: along the field over the surface, swept aside here and there by the flows
  vec3 fibreWay (vec3 at, vec3 b) {
    vec3 up = normalize(at);
    float rise = dot(b, up);
    vec3 way = (b - up * rise) * sign(rise);
    float swept = 4.2 * (textureLod(u_sunNoise, at * 11.0 + 0.3, 3.0).x - 0.5);
    way = way * cos(swept) + cross(up, way) * sin(swept);
    return way / max(length(way), 1e-3);
  }
  const float GRAINS_MEAN = 0.24;
  // Fibres: grains of light strewn over the spot, drawn out along the way from it, brightest at the inner end and dying
  // outward over reach. Each grain is carried "borne" along that way in its life, and its light swells by "swelling" and sinks
  // down the fibre in clouds, "cloud" apart, one past a place for each turn of "blown". Returns their light and the grains' own part
  vec2 fibresAt (vec3 star, vec3 b, float size, float reach, float shift, Kin kin, float borne, float swelling, float cloud, float blown) {
    float sum = 0.0, head = 0.0, all = 0.0;
    vec3 at = star, way = fibreWay(star, b);
    float step_ = reach / 36.0, grain = 1.0 / (size * 23.0);
    vec3 first = kin.first + shift - way * (borne * kin.age.x * grain), second = kin.second + shift - way * (borne * kin.age.y * grain);
    for (int i = 0; i < 36; i++) {
      float w = exp(-2.0 * float(i) / 36.0);
      vec4 one = textureLod(u_sunNoise, at * grain + first, 1.0), two = textureLod(u_sunNoise, at * grain + second, 1.0);
      // Each grain sends its clouds by a clock of its own
      vec2 swell = 1.0 + swelling * cos(6.2831853 * (float(i) * step_ / cloud - blown + 1.5 * vec2(one.x, two.x)));
      float lit = GRAINS_MEAN + dot(kin.seen, smoothstep(0.42, 0.76, vec2(one.w, two.w)) * swell - GRAINS_MEAN);
      sum += w * lit;
      all += w;
      if (i == 1) head = sum / all;
      at -= way * step_;
      if (i == 11 || i == 23) way = fibreWay(at, sunFieldNear(at));
    }
    return max(vec2(sum / all, head), 0.0);
  }

  const float MIDDLE = 1.0573713;   // the heat of a grey atmosphere's middle over its own
  // A calm face's light in its own colours at the cosine mu of its slant, "doublings" bluer, over its middle's as it is by itself
  vec3 calm (float mu, float doublings) {
    float top = pow(0.75 * (mu + 0.6666667), 0.25);
    vec3 light = shiftedHeat(u_bodyGround_heat * mix(MIDDLE, top, u_sunStar_limb), doublings, u_bodyLook_beam);
    return light / dot(blackBodyLight(u_bodyGround_heat * MIDDLE), LUMA);
  }

  // A giant's few huge cells: soft patches of rising gas with warm lanes between. About 1
  float hugeCells (vec3 star, float shift) {
    vec3 p = star / u_sunCell_size;
    p += 0.85 * (textureLod(u_sunNoise, p * 0.13 + 0.3, 2.5).xyw - 0.5) + shift;
    Cells cell = cellsAt(p, u_sunStar_lives, uint(u_sunMore_seed) + 11u, 3.1, 2.4);
    float broad = textureLod(u_sunNoise, p * 0.12 + 0.6, 3.0).y - 0.5;
    float lane = smoothstep(0.95, 0.40, cell.leads);
    return 1.0 + u_sunCell_granules * (0.06 + 0.95 * max(cell.lit - 0.5, -0.20) - 0.06 * lane + 0.50 * broad);
  }

  void main () {
${bodyAsideMain('u_sunStar_swell')}
    if (toward < 0.0 && u_bodyBentRoom_flat < 0.5) discard;
    float miss = length(aside);
    float edge = max(length(vec2(dFdx(miss), dFdy(miss))), 0.000001);
    if (miss > 1.0 + edge + 0.07 * u_sunSeen_uneven && u_sunSeen_air <= 0.0) discard;
    vec3 side = aside / max(miss, 0.000001);
    vec3 rimAt = onStar(side);
    float bump = 0.0;
    if (u_sunSeen_uneven > 0.0) {
      bump = u_sunSeen_uneven * (0.030 * (textureLod(u_sunNoise, rimAt * 0.15 + 0.4, 1.0).x - 0.5) + 0.085 * (textureLod(u_sunNoise, rimAt * 0.85 + 0.1, 2.0).y - 0.5));
    }
    float off = miss / (1.0 + bump);
    float beside = u_bodyEye_rayImage < 1.0 ? mix(besideShadow(v_main) * besideShadow(v_second), 1.0, u_bodyEye_rayImage) : 1.0;
    float cover = clamp((1.0 - off) / edge + 0.5, 0.0, 1.0) * beside;
    float mu;
    vec3 star = normalize(onStar(bodyGround(side, off, way, mu)));
    float pixel = bodyPixel(most, miss, u_sunStar_swell);
    float foot = pixel / max(mu, 0.12);
    float bright = max(u_bodyFace_light, 0.000001);
    // How bright the middle of so hot a star is by the list's own measure (starFace)
    float level = dot(blackBodyLight(u_bodyGround_heat * MIDDLE), LUMA) * ${PER_WHITE};
    vec3 sent = calm(mu, v_seen.x);
    if (u_sunCell_size > 0.05) {
      // Each colour of an interferometer's picture is a picture of its own, a little deeper or higher in the star
      vec3 cells;
      cells.g = hugeCells(star, 0.0);
      cells.rb = vec2(cells.g);
      if (u_sunMore_bands > 0.0) {
        cells.r = hugeCells(star, 0.045 * u_sunMore_bands);
        cells.b = hugeCells(star, -0.07 * u_sunMore_bands);
      }
      // A cell's light goes with its heat, so each colour swings by its own measure, blue the most
      cells = max(cells, 0.02);
      if (u_sunSeen_tint > 0.5) {
        // No cell outshines what the plate holds, and the limb's law goes over them all
        vec3 held = 0.86 * cells * pow(bright, 0.4545);
        held = min(held, 0.80) + 0.20 * (1.0 - exp(-max(held - 0.80, 0.0) / 0.20));
        sent = rose(held * pow(dot(sent, LUMA), 0.80)) / bright;
      }
      else sent *= level * pow(cells, mix(vec3(1.0), vec3(0.75, 1.0, 1.35), u_sunMore_bands));
    } else {
      // A spot is no circle: the flows round it press its field in and out
      vec3 askew = ASKEW * star;
      vec3 pressed = star + 0.0085 * (textureLod(u_sunNoise, askew * 17.0, 2.0).xyw - 0.5) + 0.0062 * (textureLod(u_sunNoise, askew * 43.0, 2.0).xyw - 0.5) + 0.0024 * (textureLod(u_sunNoise, askew * 110.0, 2.5).xyw - 0.5);
      float pore;
      vec3 spots;
      vec3 b = sunFieldNear(pressed, pore, spots);
      float up = dot(b, star), whole_ = length(b);
      // Where the field has no room to lean outward no fringe forms, and the granules come up to the umbra
      float bare = smoothstep(0.42, 0.25, textureLod(u_sunNoise, star * 9.0 + 0.45, 1.0).x);
      float strong = whole_ / ${PENUMBRA_GAUSS.toFixed(1)} * mix(1.0, 0.56, bare);
      float umbral = abs(up) / ${UMBRA_GAUSS.toFixed(1)};
      // A pore has no fringe, though its field is as strong as one's
      float fringed = smoothstep(0.30, 0.08, pore / ${UMBRA_GAUSS.toFixed(1)});
      // Beside a fringe the granules are small and torn along the way of its fibres
      float torn = 0.7 * smoothstep(0.42, 1.0, strong) * fringed * step(foot, u_sunCell_size);
      vec3 place_ = star;
      if (torn > 0.0) {
        vec3 along = fibreWay(star, b);
        // Slid along the fibres by threads: never so far that one place passes another, which would fold the picture
        vec4 rip = textureLod(u_sunNoise, star / (u_sunCell_size * 9.0) + 0.8, 1.6);
        place_ += along * u_sunCell_size * torn * (1.5 * (rip.w - 0.5) + 1.1 * (rip.x - 0.5));
      }
      // Deep under the fringe and the umbra no granule is seen
      float cells = strong > 1.9 && fringed >= 1.0 ? 1.0 : granules(place_, foot, min(strong, 1.0), moatAt(star, spots));
      float fine = u_sunCell_size * 0.16;
      float seen = shown(fine * 1.4, foot);
      vec2 fibre = vec2(0.24, 0.0), broad = fibre;
      if (strong > 0.45 && seen > 0.0) {
        // Neighbours are born at their own times, those of one fibre together
        float own = 4.0 * textureLod(u_sunNoise, star / (u_sunCell_size * 90.0) + 0.55, 1.0).y;
        // The grains creep in toward the umbra over the inner fringe and out over the rest
        float creep = mix(-${SPOT_MOTION.grainsIn.toFixed(4)}, ${SPOT_MOTION.grainsOut.toFixed(4)}, smoothstep(${SPOT_MOTION.parting[0].toFixed(1)}, ${SPOT_MOTION.parting[1].toFixed(1)}, whole_));
        float borne = creep * ${SPOT_MOTION.grainLives.toFixed(2)} * u_sunSpot_flow * u_sunCell_size;
        // A faster cloud is farther ahead when the next one sets out; with next to no flow there is none
        float swelling = ${SPOT_MOTION.cloudLight.toFixed(2)} * u_sunSpot_waves * smoothstep(0.0, 0.3, u_sunSpot_flow);
        float cloud = ${(SPOT_MOTION.clouds * SPOT_MOTION.cloudEvery).toFixed(3)} * max(u_sunSpot_flow, 0.1) * u_sunCell_size;
        float blown = u_sunStar_lives / ${SPOT_MOTION.cloudEvery.toFixed(3)};
        float clock = u_sunStar_lives / ${SPOT_MOTION.grainLives.toFixed(2)} + own;
        fibre = fibresAt(star, b, fine, u_sunCell_size * 2.3, 0.17, kinAt(clock), borne, swelling, cloud, blown);
        broad = fibresAt(star, b, fine * 1.9, u_sunCell_size * 3.4, 0.61, kinAt(clock + 0.25), borne, swelling, cloud, blown + 0.4);
      }
      float threads = smoothstep(0.10, 0.56, fibre.x) * 0.62 + smoothstep(0.10, 0.58, broad.x) * 0.50;
      float edgeNoise = 0.55 * (threads - 0.55);
      float soft = clamp(0.5 * foot / u_sunCell_size, 0.09, 0.40);
      float ragged = textureLod(u_sunNoise, star / (u_sunCell_size * 26.0) + 0.35, 0.5).x - 0.5;
      float inPenumbra = smoothstep(1.0 - 1.6 * soft, 1.0 + 1.6 * soft, strong + 1.05 * edgeNoise + 0.55 * ragged) * fringed;
      float inUmbra = smoothstep(1.0 - soft, 1.0 + soft, umbral - 0.75 * edgeNoise);
      float thread = 0.67 + u_sunCell_fibres * seen * (0.80 * threads - 0.38 - 0.14 * pow(1.0 - min(threads, 1.0), 4.0));
      // Their grains, brightest at the umbra's side, and loose ones within it
      float grains = max(smoothstep(0.45, 0.95, fibre.y), smoothstep(0.50, 0.95, broad.y));
      thread += u_sunCell_fibres * seen * grains * (0.03 + 0.80 * smoothstep(0.55, 0.98, umbral));
      float dark = 0.004 + u_sunCell_fibres * seen * grains * 0.95 * smoothstep(1.17, 1.0, umbral);
      if (umbral > 0.9 && foot < u_sunCell_size * 0.3) {
        // Umbral dots, small and few, each come and gone where it stands: those that creep in from the edge are the grains
        Kin kin = kinAt(u_sunStar_lives / ${SPOT_MOTION.dotLives.toFixed(2)} + 6.0 * textureLod(u_sunNoise, star / (u_sunCell_size * 26.0) + 0.2, 1.0).x);
        vec3 there = star / (u_sunCell_size * 5.5);
        vec4 one = textureLod(u_sunNoise, there + kin.first, 0.0), two = textureLod(u_sunNoise, there + kin.second, 0.0);
        vec2 dots = smoothstep(0.72, 0.90, vec2(one.w, two.w)) * smoothstep(0.50, 0.62, vec2(one.y, two.y));
        dark += 0.16 * dot(kin.seen, dots) * u_sunCell_fibres;
      }
      // A pore holds back the gas's heat and lays no fibres: its granules go brown, its middle near black
      float held = smoothstep(0.16, 0.95, pore / ${UMBRA_GAUSS.toFixed(1)} + 0.35 * (cells - 1.0));
      cells *= 1.0 - 0.90 * held;
      float s = mix(mix(cells, max(thread, 0.02), inPenumbra), dark, inUmbra);
      // Faculae: the walls of the tubes a patch's field gathers in, seen from the side, so bright toward the limb
      if (u_sunCell_faculae > 0.0 && foot > u_sunCell_size * 0.25) {
        float patchy = textureLod(u_sunNoise, star * 2.7, 0.0).z + 0.35 * (textureLod(u_sunNoise, star * 9.0, 0.0).x - 0.5);
        float plage = smoothstep(0.30, 0.16, patchy) * smoothstep(40.0, 260.0, whole_) * (1.0 - inPenumbra);
        s += u_sunCell_faculae * plage * 0.30 * (1.0 - mu * mu);
      }
      // What of the cells is finer than a pixel is left as a faint grain
      if (foot > u_sunCell_size * 0.35) {
        float grain = textureLod(u_sunNoise, star * (0.55 / (u_sunCell_size * 13.0)), 0.0).w - 0.5;
        s += u_sunCell_granules * (1.0 - inPenumbra) * 0.16 * grain * smoothstep(0.35, 1.0, foot / u_sunCell_size);
      }
      if (u_sunSeen_tint > 0.5) sent = gold(0.62 * s * mix(1.0, dot(sent, LUMA), 0.8) * pow(bright, 0.4545)) / bright;
      else sent *= s * level;
      // The upright field as a magnetogram tells it, over the picture: one hue where it comes out, the other where it goes in,
      // full at a spot's strength
      if (u_sunSpot_polarity > 0.0) {
        float told = u_sunSpot_polarity * smoothstep(80.0, 1300.0, abs(up));
        // The picture's own light and dark stay, the umbra black: the hue alone is the field's
        sent = mix(sent, (up > 0.0 ? FIELD_OUT : FIELD_IN) * dot(sent, LUMA) / dot(up > 0.0 ? FIELD_OUT : FIELD_IN, LUMA) * 0.8, told);
      }
      if (u_sunUnder_down > 0.0) sent *= 1.0 - u_sunUnder_down;
    }

    float covered = cover;
${BODY_SENT_MAIN}
    // A giant's thin air past its limb, which hides nothing
    if (u_sunSeen_air > 0.0) {
      float high = max(off - 1.0, 0.0);
      float wisps = 0.45 + 1.1 * textureLod(u_sunNoise, rimAt * 0.23 + 0.05 * high, 1.0).x;
      vec3 cool = shiftedHeat(0.72 * u_bodyGround_heat, v_seen.x, u_bodyLook_beam) / dot(blackBodyLight(0.72 * u_bodyGround_heat), LUMA);
      vec3 past = cool * level * u_sunSeen_air * wisps * mix(1.0, wisps, 0.6) * (0.11 * exp(-high / 0.07) + 0.010 * exp(-high / 0.35));
      // It ends with the lattice's ball
      past *= smoothstep(u_sunStar_swell, 0.75 * u_sunStar_swell, miss);
      light.rgb += past * ((beside - covered) * share * u_bodyFace_light * (u_bodyLook_behind + u_sunStar_veils > 0.5 ? -1.0 : 1.0));
    }
  }
`

// The star's disc in the bodies' depth, once its colours are laid: they go over whatever stands behind it with no test, the bodies
// being laid farthest first, and what is gas alone takes no place there
export const sunMarkFragment = BODY_FACE_GLSL + `
  void main () {
${BODY_EDGE_MAIN}
    if (cover * share < HOLDS) discard;
    light = vec4(0.0);
    parted = vec4(0.0);
    gl_FragDepth = gl_FragCoord.z;
  }
`

// A telescope's beam, the last thing done to the star's picture: each pixel the mean of what lies round it by a bell u_sunBeam
// device pixels wide, read from the picture's smaller levels, below 0 where the star stands behind the centre
export const sunBeamFragment = `#version 300 es
  precision highp float;
  precision highp sampler2DArray;
  layout(location = 0) out vec4 light;
  layout(location = 1) out vec4 parted;
  uniform sampler2DArray u_sunPlate;
  uniform vec2 u_sunTarget;
  uniform float u_sunBeam;
  uniform float u_sunBehind;
  void main () {
    float level = log2(max(0.62 * u_sunBeam, 1.0));
    vec4 sum = textureLod(u_sunPlate, vec3(gl_FragCoord.xy / u_sunTarget, 0.0), level);
    float all = 1.0;
    for (int ring = 1; ring <= 3; ring++) {
      float r = 0.72 * float(ring), w = exp(-0.5 * r * r);
      int taps = 6 * ring;
      for (int i = 0; i < taps; i++) {
        float turn = (float(i) + 0.5 * float(ring % 2)) * 6.2831853 / float(taps);
        sum += w * textureLod(u_sunPlate, vec3((gl_FragCoord.xy + r * u_sunBeam * vec2(cos(turn), sin(turn))) / u_sunTarget, 0.0), level);
        all += w;
      }
    }
    sum /= all;
    light = vec4(u_sunBehind > 0.5 ? -(sum.rgb + 0.00001 * sum.a) : sum.rgb, sum.a);
    parted = vec4(u_sunBehind > 0.5 ? sum.a : 0.0, sum.a, 0.0, sum.a);
  }
`
