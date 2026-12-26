// The text of a near star's face in white light (sun.ts says what it is, sun_pass.ts draws it), and what its passes share:
// where a pixel falls on the star, the star's field, and a volume of noise.
//
// - The face is a closed form of the place on the star, read afresh at each pixel, so it holds from the whole disc down to
//   a single spot: granules are the cells of points strewn in space and cut by the surface, each born, grown and gone in
//   its own time; a spot is where the field says; its fibres are noise drawn out along the field's own way.
// - What is finer than a pixel is left at its mean, so a far disc shows no sand.

import { BLACK_BODY_GLSL } from './black_body'
import { PENUMBRA_GAUSS, REGION_CHARGES, REGION_PORES, SUN_CHARGES, UMBRA_GAUSS } from './sun'
import { SUPERNOVA_NOISE_GLSL } from './supernova_glsl'
import { declareRows, type UniformRows } from './uniform_rows'

export const SUN_ROWS = {
  // The disc's middle, device pixels, y down, its radius in them, and the target's height
  sunView: ['x', 'y', 'radius', 'height'],
  // The star's heat, how far its limb darkens, how bright the whole is, the time in granules' lives
  sunStar: ['kelvin', 'limb', 'bright', 'lives'],
  // A granule's size, shares of the radius, how far its cells stand out, the fibres', the bright points'
  sunCell: ['size', 'granules', 'fibres', 'faculae'],
  // How far the picture is a telescope's gold, how uneven the limb is, the thin air past it, and the picture's blur
  sunSeen: ['tint', 'uneven', 'air', 'soft'],
  // How far apart the colours' own pictures lie, the seed, the dipole and the source surface
  sunMore: ['bands', 'seed', 'dipole', 'source']
} as const satisfies UniformRows

// Where a pixel looks: "at" on the disc in its radii, y up; and the star's axes
export const SUN_VIEW_GLSL = `${declareRows(SUN_ROWS)}
  uniform vec3 u_sunRight;
  uniform vec3 u_sunUp;
  uniform vec3 u_sunToward;
  vec2 discAt (vec2 fragment) {
    return vec2(fragment.x - u_sunView_x, fragment.y - (u_sunView_height - u_sunView_y)) / u_sunView_radius;
  }
  // From the picture's axes (right, up, toward) to the star's own
  vec3 onStar (vec3 seen) { return seen.x * u_sunRight + seen.y * u_sunUp + seen.z * u_sunToward; }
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
  // The same near the surface, without the images, which are thousands of times farther than a spot's charge
  // "pore" the upright field of the pores by themselves, which are told apart: "b" is all the rest
  vec3 sunFieldNear (vec3 at, out float pore) {
    float m = u_sunMore_dipole * 0.5;
    vec3 b = (3.0 * m * at.y) * at - vec3(0.0, m, 0.0), small = vec3(0.0);
    for (int i = 0; i < ${SUN_CHARGES}; i++) {
      vec3 away = at - u_sunCharges[i].xyz;
      float near = inversesqrt(dot(away, away));
      vec3 one = (u_sunCharges[i].w * near * near * near) * away;
      if (i % ${REGION_CHARGES} >= ${REGION_CHARGES - REGION_PORES}) small += one; else b += one;
    }
    pore = abs(dot(small, at));
    return b;
  }
  vec3 sunFieldNear (vec3 at) { float pore; return sunFieldNear(at, pore); }
`

// The colours of the observatories' pictures, by the light alone. The solar telescopes' gold, read off the DKIST's and the
// SDO's: "v" is its green, 0 in a spot's middle and 0.6 in a granule's mean, its red a power of that and its blue the
// fifth. An interferometer's picture of a giant is three bands of the near infrared laid as red, green and blue: brown at
// the limb, rose over the face, white where the gas is hottest, each colour by the light of its own band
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
  };
  // The cells of points strewn one to a unit cube, each with a life of its own: a point comes, its granule grows over its
  // neighbours', and goes, and the next stands elsewhere. Every point's share falls smoothly with its distance and ends a
  // unit out, so a cell is round at its corners and no search ends short of one; "uneven" sets the sizes apart
  Cells cellsAt (vec3 p, float lives, uint salt, float sharp, float uneven) {
    ivec3 base = ivec3(floor(p));
    vec3 f = p - vec3(base);
    float sum = 1e-9, square = 0.0;
    Cells found;
    found.from = vec3(0.0);
    found.lit = 0.0;
    for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      ivec3 cell = ivec3(x, y, z);
      uvec4 name = uvec4(base + cell + 65536, salt);
      float at = lives + float(pcg(name).w >> 8) * 5.9604645e-8;
      float life = floor(at), age = at - life;
      vec4 drawn = chance(uvec4(name.xyz, salt + 7u + uint(int(life) + 4096) * 31u));
      vec3 to = vec3(cell) + 0.08 + 0.84 * drawn.xyz - f;
      float near = 1.0 - dot(to, to) / 1.17;
      if (near <= 0.0) continue;
      float w = exp(sharp * log(near) + uneven * (drawn.w - 0.5)) * smoothstep(0.0, 0.28, age) * smoothstep(1.0, 0.80, age);
      sum += w; square += w * w; found.from -= w * to; found.lit += w * fract(drawn.w * 7.31);
    }
    found.leads = square / (sum * sum);
    found.from /= sum;
    found.lit /= sum;
    return found;
  }
`

export const sunFaceFragment = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler3D;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
${SUN_VIEW_GLSL}
${SUN_FIELD_GLSL}
${SUPERNOVA_NOISE_GLSL}
${BLACK_BODY_GLSL}
${SUN_TINT_GLSL}
  uniform sampler3D u_sunNoise;
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

${SUN_CELLS_GLSL}
  // The noise's lattice lies along the star's axes, and so near the frame's; what a pore's narrow field is pressed by reads
  // it askew, or the pore is slit along the frame's own lines
  const mat3 ASKEW = mat3(0.6666667, -0.6666667, 0.3333333, 0.3333333, 0.6666667, 0.6666667, -0.6666667, -0.3333333, 0.6666667);
  // How far the finest lane, "size" of the radius wide, is still seen by a pixel "foot" across
  float shown (float size, float foot) { return smoothstep(1.6, 0.45, foot / size); }

  // The granules' light about 1 at a place of the face: bright cells of rising gas, their middles a little dimmer than their
  // shoulders, dark narrow lanes where it sinks
  float granules (vec3 star, float foot, float field) {
    float size = u_sunCell_size;
    float seen = shown(size * 0.55, foot);
    if (seen <= 0.0) return 1.0;
    vec3 p = star / size;
    // The cells' borders are bent by the flows round them
    vec4 bend = textureLod(u_sunNoise, p * 0.043 + 0.3, 1.5);
    vec4 fine = textureLod(u_sunNoise, p * 0.13 + 0.7, 2.0);
    p += 1.4 * (bend.xyw - 0.5) + 1.25 * (fine.xyw - 0.5) + 0.42 * (textureLod(u_sunNoise, p * 0.27 + 0.2, 1.5).xyw - 0.5);
    Cells cell = cellsAt(p, u_sunStar_lives, uint(u_sunMore_seed) + 11u, 4.4, 3.0);
    vec4 grain = textureLod(u_sunNoise, p * 0.21 + 0.4 + 0.2 * cell.lit, 1.0);
    // Down from the middle into a wide soft lane, deepest where three meet; here a deep one, there hardly a crease
    float lane = smoothstep(0.88, 0.26, cell.leads);
    lane *= 0.50 + 0.85 * smoothstep(0.30, 0.66, textureLod(u_sunNoise, p * 0.16 + 0.15, 0.5).x);
    float brim = smoothstep(0.42, 0.80, cell.leads) * smoothstep(1.02, 0.84, cell.leads);
    // The surface is seen a little from the side, so a granule's one flank catches the light
    float flank = dot(cell.from, u_sunRight * 0.52 - u_sunUp * 0.85);
    float light = 0.20 + 0.22 * (cell.lit - 0.5) + 0.56 * (grain.x - 0.5) + 0.38 * (grain.w - 0.5) - (0.18 + 0.52 * bend.y) * lane +
      0.24 * flank * (1.0 - lane) + 0.52 * brim * smoothstep(-0.05, 0.42, flank) * smoothstep(0.44, 0.70, grain.y);
    // Now and then a granule comes apart: a crease across it
    light -= 0.16 * smoothstep(0.34, 0.0, textureLod(u_sunNoise, p * 0.10 + 0.9, 1.8).z) * (1.0 - lane);
    // Bright points in the lanes where the field gathers
    float gathered = smoothstep(0.54, 0.72, bend.z + 0.25 * field) * smoothstep(0.80, 0.50, cell.leads) * smoothstep(0.60, 0.78, textureLod(u_sunNoise, p * 0.115 + 0.5, 0.0).w);
    light += 0.50 * gathered;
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
  // Fibres: grains of light strewn over the spot, each drawn out along the way from it, brightest at its inner end and dying
  // away outward over "reach". Gives their light, and how much of it is a grain itself
  vec2 fibresAt (vec3 star, vec3 b, float size, float reach, float shift) {
    float sum = 0.0, head = 0.0, all = 0.0;
    vec3 at = star, way = fibreWay(star, b);
    float step_ = reach / 36.0;
    for (int i = 0; i < 36; i++) {
      float w = exp(-2.0 * float(i) / 36.0);
      float one = smoothstep(0.42, 0.76, textureLod(u_sunNoise, at / (size * 23.0) + shift, 1.0).w);
      sum += w * one;
      all += w;
      if (i == 1) head = sum / all;
      at -= way * step_;
      if (i == 11 || i == 23) way = fibreWay(at, sunFieldNear(at));
    }
    return vec2(sum / all, head);
  }

  // A calm face's light in its own colours at the cosine mu of its slant
  vec3 calm (float mu) {
    float top = pow(0.75 * (mu + 0.6666667), 0.25), middle = 1.0573713;
    vec3 light = blackBodyLight(u_sunStar_kelvin * mix(middle, top, u_sunStar_limb));
    return light / dot(blackBodyLight(u_sunStar_kelvin * middle), LUMA);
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
    vec2 at = discAt(gl_FragCoord.xy);
    float pixel = 1.0 / u_sunView_radius;
    float miss = length(at);
    far = near = vec4(0.0, 0.0, 0.0, 1.0);
    float edge = 0.75 * pixel;
    if (miss > 1.0 + 3.0 * edge + 0.4 * u_sunSeen_uneven && u_sunSeen_air <= 0.0) discard;
    vec3 rim = onStar(vec3(at / max(miss, 1e-4), 0.0));
    float bump = 0.0;
    if (u_sunSeen_uneven > 0.0) {
      bump = u_sunSeen_uneven * (0.030 * (textureLod(u_sunNoise, rim * 0.15 + 0.4, 1.0).x - 0.5) + 0.085 * (textureLod(u_sunNoise, rim * 0.85 + 0.1, 2.0).y - 0.5));
    }
    float off = miss / (1.0 + bump);
    float cover = smoothstep(1.0 + edge, 1.0 - edge, off);
    float inside = min(off, 1.0);
    float mu = sqrt(max(1.0 - inside * inside, 0.0));
    vec3 star = normalize(onStar(vec3(at * (inside / max(miss, 1e-4)), sqrt(max(1.0 - inside * inside, 0.0)))));
    float foot = pixel / max(mu, 0.12);
    vec3 light = calm(mu);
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
        vec3 held = 0.86 * cells * pow(u_sunStar_bright, 0.4545);
        held = min(held, 0.80) + 0.20 * (1.0 - exp(-max(held - 0.80, 0.0) / 0.20));
        light = rose(held * pow(dot(light, LUMA), 0.80));
      }
      else light *= u_sunStar_bright * pow(cells, mix(vec3(1.0), vec3(0.75, 1.0, 1.35), u_sunMore_bands));
    } else {
      // A spot is no circle: the flows round it press its field in and out
      vec3 askew = ASKEW * star;
      vec3 pressed = star + 0.0085 * (textureLod(u_sunNoise, askew * 17.0, 2.0).xyw - 0.5) + 0.0062 * (textureLod(u_sunNoise, askew * 43.0, 2.0).xyw - 0.5) + 0.0024 * (textureLod(u_sunNoise, askew * 110.0, 2.5).xyw - 0.5);
      float pore;
      vec3 b = sunFieldNear(pressed, pore);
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
      float cells = granules(place_, foot, min(strong, 1.0));
      // Past a third of the penumbra's field the cells are squeezed and dimmed
      float fine = u_sunCell_size * 0.16;
      float seen = shown(fine * 1.4, foot);
      vec2 fibre = vec2(0.24, 0.0), broad = fibre;
      if (strong > 0.45 && seen > 0.0) {
        fibre = fibresAt(star, b, fine, u_sunCell_size * 2.3, 0.17);
        broad = fibresAt(star, b, fine * 1.9, u_sunCell_size * 3.4, 0.61);
      }
      // Two ranks of them, one over the other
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
        // Umbral dots, small and few
        vec4 dots = textureLod(u_sunNoise, star / (u_sunCell_size * 5.5), 0.0);
        dark += 0.16 * smoothstep(0.72, 0.90, dots.w) * smoothstep(0.50, 0.62, dots.y) * u_sunCell_fibres;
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
      // The gold of the observatories is by the light alone
      if (u_sunSeen_tint > 0.5) light = gold(0.62 * s * mix(1.0, dot(light, LUMA), 0.8) * pow(u_sunStar_bright, 0.4545));
      else light *= s * u_sunStar_bright;
    }

    vec3 past = vec3(0.0);
    if (u_sunSeen_air > 0.0) {
      float high = max(off - 1.0, 0.0);
      float wisps = 0.45 + 1.1 * textureLod(u_sunNoise, rim * 0.23 + 0.05 * high, 1.0).x;
      vec3 cool = blackBodyLight(0.72 * u_sunStar_kelvin) / dot(blackBodyLight(0.72 * u_sunStar_kelvin), LUMA);
      past = cool * u_sunStar_bright * u_sunSeen_air * wisps * mix(1.0, wisps, 0.6) * (0.11 * exp(-high / 0.07) + 0.010 * exp(-high / 0.35));
    }
    near = vec4(mix(past, light, cover), 1.0 - cover);
  }
`

// The picture as a telescope with a beam of its own takes it, the last thing done to it: each pixel the mean of what
// lies round it by a bell "u_sunBeam" device pixels wide, read from the picture's own smaller levels
export const sunBeamFragment = `#version 300 es
  precision highp float;
  precision highp sampler2DArray;
  layout(location = 0) out vec4 far;
  layout(location = 1) out vec4 near;
  uniform sampler2DArray u_sunPlate;
  uniform vec2 u_sunSize;
  uniform float u_sunBeam;
  void main () {
    float level = log2(max(0.62 * u_sunBeam, 1.0));
    vec4 sum = textureLod(u_sunPlate, vec3(gl_FragCoord.xy / u_sunSize, 0.0), level);
    float all = 1.0;
    for (int ring = 1; ring <= 3; ring++) {
      float r = 0.72 * float(ring), w = exp(-0.5 * r * r);
      int taps = 6 * ring;
      for (int i = 0; i < taps; i++) {
        float turn = (float(i) + 0.5 * float(ring % 2)) * 6.2831853 / float(taps);
        sum += w * textureLod(u_sunPlate, vec3((gl_FragCoord.xy + r * u_sunBeam * vec2(cos(turn), sin(turn))) / u_sunSize, 0.0), level);
        all += w;
      }
    }
    far = vec4(0.0, 0.0, 0.0, 1.0);
    near = sum / all;
  }
`
