// A nebula by the laws of a real one: turbulent gas, dust mixed into it, and the hot stars inside that light both.
// It lies round the camera in two shells of space, the near clouds and the far (Depth times as far away), each
// marched once along every direction of the sky into a cube map (nebula_map.ts), so a frame reads two texels.
//
// - The gas's density is lognormal, as supersonic turbulence leaves it: its logarithm is a Gaussian field whose
//   width is the turbulence's Mach number's (gasWidth) and whose spectrum is Kolmogorov's (Roughness), part of it
//   gathered into the sheets shocks leave (Filaments).
// - A star ionises the gas out to where its photons are spent on the recombinations between, the integral of
//   n^2 r^2 along each way from it (Stromgren 1939), so a dense clump stops them and stands dark, its shadow behind
//   it, with a bright rim. The ionised gas shines as n^2: hydrogen's lines throughout, oxygen's [O III] where the
//   hard photons last.
// - Dust goes with the gas. It dims what lies behind it by the extinction curve of the Milky Way (dustDims), blue
//   more than red, and scatters the stars' light toward the camera.
//
// What a map holds, a texel: hydrogen's light, oxygen's light, the starlight the dust scatters (the lighting stars
// themselves among it), each as it leaves the shell toward the camera, and the dust's optical depth through the
// shell in the green (V). Colours and brightness are laid over it by the composite, so they move no map.
//
// Lengths are in the shell's own distance from the camera, 1; L is a cloud's size in them, Cloud Size's angle.

import { declareRows, type UniformRows } from './uniform_rows'

// The share of a density contrast a halving of its size leaves, in Kolmogorov's turbulence: a spectrum of k^(-11/3)
// in space holds an amplitude of k^(-1/3) in each octave
export const KOLMOGOROV_KEPT = 2 ** (-1 / 3)

// The width of the logarithm of the density at a Mach number: sigma^2 = ln(1 + b^2 M^2), with b = 0.4 for a
// turbulence stirred both ways, along and across (Federrath, Klessen and Schmidt 2008)
export const TURBULENT_FORCING = 0.4
export const gasWidth = (mach: number) => Math.sqrt(Math.log(1 + (TURBULENT_FORCING * mach) ** 2))

// How much the Milky Way's dust dims light of a wavelength (nanometres), as a multiple of how much it dims the
// green (V): Cardelli, Clayton and Mathis (1989) at R_V = 3.1, their optical curve (303 to 909 nm)
export function dustDims (nanometres: number) {
  const y = 1000 / nanometres - 1.82
  const a = 1 + y * (0.17699 + y * (-0.50447 + y * (-0.02427 + y * (0.72085 + y * (0.01979 + y * (-0.77530 + y * 0.32999))))))
  const b = y * (1.41338 + y * (2.28305 + y * (1.07233 + y * (-5.38434 + y * (-0.62251 + y * (5.30260 + y * -2.09002))))))
  return a + b / 3.1
}
// The wavelengths, nanometres, of hydrogen's red line (H-alpha) and oxygen's green one ([O III])
export const HYDROGEN_LINE = 656.3
export const OXYGEN_LINE = 500.7
// Hydrogen's red line (H-alpha), oxygen's green one ([O III]) and the blue a hot star's scattered light is brightest
// in: how much dust dims each of a map's three lights; and a screen's red, green and blue primaries, by which it
// dims the stars behind
export const LINES_DIMMED = [dustDims(HYDROGEN_LINE), dustDims(OXYGEN_LINE), dustDims(440)] as const
export const SCREEN_DIMMED = [dustDims(612), dustDims(549), dustDims(464)] as const

// How far forward dust throws the light it scatters, the mean cosine of the turn (Draine 2003, the green)
export const DUST_FORWARD = 0.54
// The power of the neutral gas's density the ionised gas keeps: at some 10 000 K its turbulence is hardly faster than
// its sound, so its contrasts are smoothed
const IONISED_KEEPS = 0.6
// The share of its dust ionised gas keeps, the hot star's light having driven out or broken the rest
const IONISED_DUST = 0.3
// The share of a star's photons spent where its light still holds oxygen twice ionised (over 35.1 eV): the inner half
// of a hot star's reach, as in the Rosette
export const HARD_PHOTONS = 0.15
// Oxygen's green line against hydrogen's red where both shine, and how much of that red it takes away: 500.7 nm lies
// outside a screen's colours, whose sum for it (CIE 1931) takes 0.995 of red to 1 of green, and Nebula Oxygen Color
// holds 0.69 of green
const OXYGEN_SHINES = 1.1
const OXYGEN_HIDES = 0.75
// How near a star the light on the dust still grows, clouds squared: nearer, a real star's glare hides it
const GLARE = 0.2

// Simplifications (the operator's standing word, 09.12.2026, taken 23.12.2026), each with what it leaves out, where it
// parts from nature and what nature's law costs:
// - A star's photons are counted together, HARD_PHOTONS cutting off its oxygen. Every star is as hot as the next so: no
//   nebula of cool stars all red, none of a white dwarf all teal, but by the colours. Each energy followed on its own
//   takes a march of the stars' maps for each, some eight times their laying.
// - Light is scattered once. Clouds deeper than Dust 5 stand darker inside than nature's; following it on is a march
//   from every step to every side, hundreds of times the maps' laying.
// - The dust between a star and a place is held as two depths along each way (nebulaReach), true for even gas: a clump
//   past the second casts no shadow of its own. A depth for each step takes a map in three dimensions a star.
// - The maps hold what a ray meets to its end, so all of the sky's stars lie behind the nebula. Some before it take
//   the dust's depth read at each star's own distance, a third texture and a read a star.

// The most stars that light a shell, and the most of them a ray or a star's own map meets: the loops stop there
// (frame time); scripts/laws/nebula.mjs holds that no ray meets more
export const NEBULA_STARS = 96
export const NEBULA_NEAR = 32
// The clouds a star's own is wide each way on the average, Lit Share 1: one lighting star to a patch of sky this many
// clouds square
const STAR_APART = 2.6
// The fewest lighting stars of a shell, Lit Share 1: inside one cloud as wide as the sky stands a cluster of them
const STARS_LEAST = 6
// Clouds out from a star its reach is followed, at Star Reach and at the least, past which it has died away
const REACH_FOLLOWED = 2.2
const REACH_LEAST = 2
// Clouds out from a star the gas gathers round it, past which nothing of it is left (e^(-0.8 r^2) there is under a thousandth)
const GATHERED = 3

// Every number the maps are laid from, by name: those of a shell the two passes take (rows of uniforms)
export const NEBULA_ROWS = {
  // A cloud's size L, the shell's nearest and farthest gas, and where in the noise it lies
  nebulaCloud: ['size', 'near', 'far', 'seed'],
  // The width of the log of the density, the share a finer layer keeps, what brings the layers' sum to a width of 1, and
  // the share of them in sheets
  nebulaGas: ['width', 'kept', 'norm', 'sheets'],
  // The level a cloud starts at, the noise's layers, a texel's width in radians, the steps along a ray
  nebulaDraw: ['level', 'layers', 'texel', 'steps'],
  // How far a star ionises (L), the dust's optical depth through a cloud, the scattered light, the stars' own light
  nebulaLight: ['reach', 'dust', 'scattered', 'stars'],
  // How far a star's light is followed (L), the stars there are, the first layer of their maps and those maps' width
  nebulaStars: ['followed', 'count', 'layer', 'width'],
  // The face of the cube drawn or the star whose map is drawn, and the width of the target in texels
  nebulaPass: ['face', 'width']
} as const satisfies UniformRows

// The settings the maps are laid from, by the store's keys: a map is laid anew when one of them moves
export const NEBULA_LAID = [
  'nebulaSize', 'nebulaSparseness', 'nebulaMach', 'nebulaRoughness', 'nebulaFilaments', 'nebulaLit', 'nebulaReach', 'nebulaDust',
  'nebulaScatter', 'nebulaStars', 'nebulaDepth'
] as const
export type NebulaLaid = Readonly<Record<typeof NEBULA_LAID[number], number>>

// A shell as its passes are handed it: its numbers and its stars, each its place and its light
export interface NebulaShell {
  size: number
  near: number
  far: number
  seed: number
  followed: number
  count: number
  stars: Float32Array
}
export const createNebulaShell = (): NebulaShell => ({ size: 1, near: 0, far: 2, seed: 0, followed: 1, count: 0, stars: new Float32Array(4 * NEBULA_STARS) })

const fract = (x: number) => x - Math.floor(x)
// The steps of a sequence that spreads points evenly however many are taken (Roberts's R2, of the plastic number)
const PLASTIC = 1.324717957244746

// Lays shell `which` (0 the near one, 1 the far) for `laid`: the far clouds are as large as the near ones and Depth times
// as far, so they look that much smaller. Its lighting stars are spread evenly over the sky, one to STAR_APART
// clouds each way at Lit Share 1, the last by the share of one it stands for, so none appears at once; few are
// bright and most are faint, as stars are born
export function layNebulaShell (shell: NebulaShell, laid: NebulaLaid, which: number) {
  const size = laid.nebulaSize * Math.PI / 180 / (which > 0 ? Math.max(laid.nebulaDepth, 1) : 1)
  shell.size = size
  shell.near = Math.max(1 - 0.8 * size, 0.3)
  shell.far = 1 + 0.8 * size
  shell.seed = 7.31 * which
  shell.followed = Math.max(REACH_FOLLOWED * laid.nebulaReach, REACH_LEAST)
  const wanted = Math.min(laid.nebulaLit * Math.max(4 * Math.PI / (STAR_APART * size) ** 2, STARS_LEAST), NEBULA_STARS)
  shell.count = Math.ceil(wanted)
  for (let i = 0; i < shell.count; i++) {
    const n = i + 1 + 13 * which
    const up = 1 - 2 * fract(0.5 + n / PLASTIC)
    const round = 2 * Math.PI * fract(0.5 + n / (PLASTIC * PLASTIC))
    const across = Math.sqrt(1 - up * up)
    const away = shell.near + (shell.far - shell.near) * (0.35 + 0.3 * fract(n * 0.618034))
    shell.stars[4 * i] = away * across * Math.cos(round)
    shell.stars[4 * i + 1] = away * up
    shell.stars[4 * i + 2] = away * across * Math.sin(round)
    shell.stars[4 * i + 3] = (0.15 + 1.25 * fract(n * 0.7548777) ** 3) * Math.min(wanted - i, 1)
  }
}

// Texels across a face of a cube, a quarter turn of the sky: some two CSS pixels each in the middle of a 1080p frame.
// Twice as many would take four times the memory (128 MB for both cubes now) and four times the laying
export const NEBULA_FACE = 1024
// The most places the card reads along the longer side of the sky a pixel takes in. A lens draws the sky out thin, so a pixel
// beside a hole takes in a strip of it, many times longer than wide: read as a square it is a blur or a stitch of specks
export const STRIP_READS = 16

// The layers of noise a map `texel` radians fine shows of clouds of `size`: each 2.03 times finer than the last from half
// a cloud down to two texels, the last by its share, so a map drawn coarse is the fine one blurred
export const NEBULA_FINER = 2.03
export const NEBULA_LAYERS = 9
export const nebulaLayers = (size: number, texel: number) =>
  Math.min(Math.max(Math.log(0.25 * size / texel) / Math.log(NEBULA_FINER) + 1, 1), NEBULA_LAYERS)
// What brings the sum of the layers, each `kept` of the last, to a width of 1
export function nebulaNorm (kept: number) {
  let squares = 0
  for (let layer = 0; layer < NEBULA_LAYERS; layer++) squares += kept ** (2 * layer)
  return 1 / Math.sqrt(squares)
}
// The level the clouds start at, from haze over the whole sky to a few of them
export const nebulaLevel = (sparseness: number) => -0.6 + 3.2 * sparseness

const number = (value: number) => {
  const text = String(value)
  return /[.e]/.test(text) ? text : `${text}.0`
}

// What both passes share: the noise, the gas and the stars near a ray
const NEBULA_COMMON_GLSL = `#version 300 es
  precision highp float;
  precision highp int;
  precision highp sampler2DArray;
${declareRows(NEBULA_ROWS)}
  uniform vec4 u_nebulaStar[${NEBULA_STARS}];
  out vec4 laid;

  // A corner's own direction of the noise, by its whole numbers alone (Jarzynski and Olano 2020, pcg3d), so every card
  // draws the same clouds
  vec3 nebulaCorner (ivec3 cell) {
    uvec3 v = uvec3(cell) * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v = v ^ (v >> 16u);
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return vec3(v) * ${number(2 / 4294967295)} - 1.0;
  }

  // Gradient noise of a place in space, of mean 0 and width 1 (its own width, one over 5.2371, taken out)
  float nebulaNoise (vec3 p) {
    vec3 cell = floor(p);
    vec3 f = p - cell;
    vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    ivec3 i = ivec3(cell);
    float a = mix(dot(nebulaCorner(i), f), dot(nebulaCorner(i + ivec3(1, 0, 0)), f - vec3(1.0, 0.0, 0.0)), u.x);
    float b = mix(dot(nebulaCorner(i + ivec3(0, 1, 0)), f - vec3(0.0, 1.0, 0.0)), dot(nebulaCorner(i + ivec3(1, 1, 0)), f - vec3(1.0, 1.0, 0.0)), u.x);
    float c = mix(dot(nebulaCorner(i + ivec3(0, 0, 1)), f - vec3(0.0, 0.0, 1.0)), dot(nebulaCorner(i + ivec3(1, 0, 1)), f - vec3(1.0, 0.0, 1.0)), u.x);
    float d = mix(dot(nebulaCorner(i + ivec3(0, 1, 1)), f - vec3(0.0, 1.0, 1.0)), dot(nebulaCorner(i + ivec3(1, 1, 1)), f - vec3(1.0, 1.0, 1.0)), u.x);
    return 5.2371 * mix(mix(a, b, u.y), mix(c, d, u.y), u.z);
  }

  // A place turned in space, so no axis of a layer's cells lies along the last's
  vec3 nebulaTurned (vec3 p) {
    return vec3(-0.8 * p.y - 0.6 * p.z, 0.8 * p.x + 0.36 * p.y - 0.48 * p.z, 0.6 * p.x - 0.48 * p.y + 0.64 * p.z);
  }

  // The stars a stretch of a ray can meet, by their numbers: those within "most" clouds of it, whose light or whose gas
  // may reach it, found once before its march
  float met[${NEBULA_NEAR}];
  int metCount;
  void nebulaMeet (vec3 from, vec3 way, float first, float last, float most) {
    most *= u_nebulaCloud_size;
    metCount = 0;
    for (int i = 0; i < int(u_nebulaStars_count); i++) {
      vec3 to = u_nebulaStar[i].xyz - from;
      vec3 off = to - way * clamp(dot(to, way), first, last);
      if (dot(off, off) < most * most && metCount < ${NEBULA_NEAR}) {
        met[metCount] = float(i);
        metCount++;
      }
    }
  }

  // The logarithm of the density's swing at a place, a Gaussian field of mean 0 and width 1: layers of noise, each finer
  // and by u_nebulaGas_kept fainter, those past the first partly folded into the thin sheets that shocks press gas
  // into (e^(-2|v|) of a noise v, by its own mean and width)
  float nebulaSwing (vec3 x, float layers) {
    vec3 p = 2.0 * x / u_nebulaCloud_size + 91.0 + u_nebulaCloud_seed;
    float sum = 0.0;
    float amplitude = 1.0;
    for (int i = 0; i < ${NEBULA_LAYERS}; i++) {
      float share = min(layers - float(i), 1.0);
      if (share <= 0.0) break;
      float v = nebulaNoise(p);
      if (i > 0) v = mix(v, (exp(-2.0 * abs(v)) - 0.3363) * 3.632, u_nebulaGas_sheets);
      sum += share * amplitude * v;
      p = nebulaTurned(p) * ${number(NEBULA_FINER)} + 11.7;
      amplitude *= u_nebulaGas_kept;
    }
    return sum * u_nebulaGas_norm;
  }

  // The gas's density at a place, 1 on the average inside a cloud. The clouds gather round the stars born of them, thin out
  // past them without an edge, and end inside the shell; each star has blown its own hollow
  float nebulaGas (vec3 x, float layers) {
    float r = length(x);
    float rim = 0.35 * (u_nebulaCloud_far - u_nebulaCloud_near);
    float inside = smoothstep(u_nebulaCloud_near, u_nebulaCloud_near + rim, r) * (1.0 - smoothstep(u_nebulaCloud_far - rim, u_nebulaCloud_far, r));
    if (inside <= 0.0) return 0.0;
    float gathered = 0.0;
    float hollow = 1.0;
    for (int j = 0; j < metCount; j++) {
      vec4 star = u_nebulaStar[int(met[j])];
      vec3 off = (x - star.xyz) / u_nebulaCloud_size;
      float square = dot(off, off);
      float full = min(star.w * 3.0, 1.0);
      gathered = max(gathered, full * exp(-0.8 * square));
      hollow = min(hollow, mix(1.0, smoothstep(0.0, 0.35 * max(u_nebulaLight_reach, 0.2), sqrt(square)), 0.85 * full));
    }
    vec3 q = 0.5 * x / u_nebulaCloud_size + 37.0 + u_nebulaCloud_seed;
    float thick = 0.8 * nebulaNoise(q) + 0.45 * nebulaNoise(nebulaTurned(q) * ${number(NEBULA_FINER)} + 5.1) + 2.2 * gathered;
    float cloud = inside * hollow / sqrt(1.0 + exp(min(4.0 * (u_nebulaDraw_level + 1.1 - thick), 40.0)));
    // The haze ends where it is 0.004 of a cloud, thinning out to nothing there
    if (cloud <= 0.004) return 0.0;
    return (cloud - 0.004) * exp(u_nebulaGas_width * nebulaSwing(x, layers) - 0.5 * u_nebulaGas_width * u_nebulaGas_width);
  }

  // The square of the ionised gas's density, which its light and its recombinations go by, for the neutral gas's density
  // n there, over its mean
  float nebulaPairs (float n) {
    return pow(n, ${number(2 * IONISED_KEEPS)}) * exp(-${number(IONISED_KEEPS * (2 * IONISED_KEEPS - 1))} * u_nebulaGas_width * u_nebulaGas_width);
  }
`

// A star's own map: how far its light goes each way, in clouds, an octahedron's faces unfolded to a square with a texel
// round it. Where its hard photons are spent, where the ionising ones are, and where dust has dimmed its light to
// e^-0.7 and to e^-2.5
export const nebulaReachFragmentShaderSource = NEBULA_COMMON_GLSL + `
  // The direction of a place on the unfolded octahedron, -1..1 each way, or past an edge the one it folds to
  vec3 nebulaUnfolded (vec2 p) {
    if (abs(p.x) > 1.0) p = vec2(sign(p.x) * 2.0 - p.x, -p.y);
    if (abs(p.y) > 1.0) p = vec2(-p.x, sign(p.y) * 2.0 - p.y);
    vec3 way = vec3(p, 1.0 - abs(p.x) - abs(p.y));
    if (way.z < 0.0) way.xy = (1.0 - abs(p.yx)) * vec2(p.x >= 0.0 ? 1.0 : -1.0, p.y >= 0.0 ? 1.0 : -1.0);
    return normalize(way);
  }

  // How far the light of the star at "from", "light" of a full one's, goes along "way", clouds. The photons it sends
  // into a cone are spent on the recombinations in it, the integral of n^2 r^2: a full star's go
  // u_nebulaLight_reach clouds through gas of the mean density
  vec4 nebulaReach (vec3 from, vec3 way, float light, float steps) {
    float most = u_nebulaStars_followed;
    vec4 ends = vec4(most);
    float photons = pow(u_nebulaLight_reach, 3.0) / 3.0 * light;
    float spent = 0.0;
    float depth = 0.0;
    float dr = most / steps;
    // 1 for each end found
    vec4 told = vec4(0.0);
    for (int k = 0; k < int(steps); k++) {
      float r = float(k) * dr;
      float n = nebulaGas(from + way * (r + 0.5 * dr) * u_nebulaCloud_size, min(u_nebulaDraw_layers, 5.0));
      // Within a step the photons go with the volume passed, so where they end is a cube root
      float inner = r * r * r;
      float shell = (r + dr) * (r + dr) * (r + dr) - inner;
      float more = nebulaPairs(n) * shell / 3.0;
      if (told.x < 0.5 && spent + more > ${number(HARD_PHOTONS)} * photons) {
        ends.x = pow(inner + shell * (${number(HARD_PHOTONS)} * photons - spent) / more, 1.0 / 3.0);
        told.x = 1.0;
      }
      if (told.y < 0.5 && spent + more > photons) {
        ends.y = pow(inner + shell * (photons - spent) / more, 1.0 / 3.0);
        told.y = 1.0;
      }
      // The dust is thin as far into the step as the gas is ionised
      float dims = n * mix(1.0, ${number(IONISED_DUST)}, clamp((ends.y - r) / dr, 0.0, 1.0)) * u_nebulaLight_dust * dr;
      if (told.z < 0.5 && depth + dims > 0.7) {
        ends.z = r + dr * (0.7 - depth) / dims;
        told.z = 1.0;
      }
      if (told.w < 0.5 && depth + dims > 2.5) {
        ends.w = r + dr * (2.5 - depth) / dims;
        told.w = 1.0;
      }
      spent += more;
      depth += dims;
      if (told.y + told.w > 1.5) break;
    }
    return ends;
  }

  void main () {
    vec4 star = u_nebulaStar[int(u_nebulaPass_face)];
    // On its light's way lies the gas gathered round the stars near it too
    nebulaMeet(star.xyz, vec3(0.0, 0.0, 1.0), 0.0, 0.0, u_nebulaStars_followed + ${number(GATHERED)});
    vec2 place = (gl_FragCoord.xy - 1.0) / (u_nebulaPass_width - 2.0) * 2.0 - 1.0;
    laid = nebulaReach(star.xyz, nebulaUnfolded(place), star.w, u_nebulaDraw_steps);
  }
`

// A face of a shell's cube: the light and the dust along each direction of the sky
export const nebulaSkyFragmentShaderSource = NEBULA_COMMON_GLSL + `
  uniform sampler2DArray u_nebulaReachMaps;

  // Where star i's light ends along the unit way w from it (nebulaReach), read "off" texels aside
  vec4 nebulaEnds (float i, vec3 w, vec2 off) {
    vec2 p = w.xy / (abs(w.x) + abs(w.y) + abs(w.z));
    if (w.z < 0.0) p = (1.0 - abs(p.yx)) * vec2(w.x >= 0.0 ? 1.0 : -1.0, w.y >= 0.0 ? 1.0 : -1.0);
    vec2 texel = clamp(1.0 + (p * 0.5 + 0.5) * (u_nebulaStars_width - 2.0) + off, 0.5, u_nebulaStars_width - 0.5);
    return textureLod(u_nebulaReachMaps, vec3(texel / vec2(textureSize(u_nebulaReachMaps, 0).xy), u_nebulaStars_layer + i), 0.0);
  }

  // The share of the light coming "along" (the cosine of its turn) that dust scatters to a square radian, times 4 pi: 1
  // on the average (Henyey and Greenstein 1941)
  float dustScatters (float along) {
    const float g = ${number(DUST_FORWARD)};
    return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * along, 1.5);
  }

  // The nebula along a direction of the sky, from the nearest gas to the farthest
  vec4 nebulaSeen (vec3 way) {
    float size = u_nebulaCloud_size;
    float dt = (u_nebulaCloud_far - u_nebulaCloud_near) / u_nebulaDraw_steps;
    nebulaMeet(vec3(0.0), way, u_nebulaCloud_near, u_nebulaCloud_far, max(u_nebulaStars_followed, ${number(GATHERED)}));
    float hydrogen = 0.0;
    float oxygen = 0.0;
    float scattered = 0.0;
    float depth = 0.0;
    float most = u_nebulaStars_followed;
    for (int k = 0; k < int(u_nebulaDraw_steps); k++) {
      float t = u_nebulaCloud_near + (float(k) + 0.5) * dt;
      vec3 x = way * t;
      float n = nebulaGas(x, u_nebulaDraw_layers);
      float ionised = 0.0;
      float hard = 0.0;
      float lit = 0.0;
      for (int j = 0; j < metCount; j++) {
        vec4 star = u_nebulaStar[int(met[j])];
        float away = length(star.xyz);
        // The star itself, where the ray passes it: a point the map's texel spreads, its light the same in a coarse map as in
        // the finest, with the glow round it, as wide in both
        if (t - away <= 0.5 * dt && t - away > -0.5 * dt) {
          // gone two clouds out, before the ray's list of its stars ends
          vec3 off = way - star.xyz / away;
          float square = dot(off, off) / (u_nebulaDraw_texel * u_nebulaDraw_texel);
          float finest = ${number(Math.PI / 2 / NEBULA_FACE)} / u_nebulaDraw_texel;
          float glow = 0.3 / (1.0 + 0.1 * square / (finest * finest)) * max(1.0 - 0.25 * dot(off, off) / (size * size), 0.0);
          scattered += u_nebulaLight_stars * star.w * exp(-${number(LINES_DIMMED[2])} * depth) * (14.0 * finest * finest * exp(-square / 1.6) + glow * glow * 3.0);
        }
        if (n <= 0.0) continue;
        vec3 from = (x - star.xyz) / size;
        float r = length(from);
        if (r >= most) continue;
        vec3 w = from / max(r, 0.0001);
        // A star's light dies away where its map ends, so its end shows no edge
        float fades = 1.0 - smoothstep(0.6 * most, most, r);
        float soft = 0.02 + 0.03 * r;
        // The edge of a clump's shadow is as wide as the light the glowing gas round it sends in: some two texels of
        // the star's map, a mean of four reads of it
        float glows = 0.0;
        float glowsHard = 0.0;
        float passes = 0.0;
        for (int tap = 0; tap < 4; tap++) {
          vec2 off = tap == 0 ? vec2(0.5, 1.4) : tap == 1 ? vec2(-1.4, 0.5) : tap == 2 ? vec2(-0.5, -1.4) : vec2(1.4, -0.5);
          vec4 ends = nebulaEnds(met[j], w, off);
          glows += 0.25 * (1.0 - smoothstep(ends.y - soft, ends.y + soft, r));
          glowsHard += 0.25 * (1.0 - smoothstep(ends.x - 5.0 * soft, ends.x + 5.0 * soft, r));
          passes += 0.25 * exp(-(r < ends.z ? 0.7 * r / ends.z : 0.7 + 1.8 * (r - ends.z) / max(ends.w - ends.z, 0.02)));
        }
        if (u_nebulaLight_reach > 0.0) {
          ionised = max(ionised, fades * glows);
          hard = max(hard, fades * glowsHard);
        }
        lit += star.w * passes * dustScatters(-dot(w, way)) / (r * r + ${number(GLARE)}) * fades;
      }
      if (n <= 0.0) continue;
      float shines = nebulaPairs(n) * ionised * dt / size;
      float dims = n * mix(1.0, ${number(IONISED_DUST)}, ionised) * u_nebulaLight_dust * dt / size;
      hydrogen += shines * exp(-${number(LINES_DIMMED[0])} * depth) * (1.0 - ${number(OXYGEN_HIDES)} * hard);
      oxygen += shines * exp(-${number(LINES_DIMMED[1])} * depth) * ${number(OXYGEN_SHINES)} * hard;
      // The light of the galaxy's other stars, the same everywhere, lights all dust a little
      scattered += (0.12 * lit + 0.002) * u_nebulaLight_scattered * exp(-${number(LINES_DIMMED[2])} * depth) * (1.0 - exp(-${number(LINES_DIMMED[2])} * dims));
      depth += dims;
      if (depth > 12.0) break;
    }
    return vec4(hydrogen, oxygen, scattered, depth);
  }

  void main () {
    vec2 p = gl_FragCoord.xy / u_nebulaPass_width * 2.0 - 1.0;
    float face = u_nebulaPass_face;
    vec3 way = face < 0.5 ? vec3(1.0, -p.y, -p.x) : face < 1.5 ? vec3(-1.0, -p.y, p.x) : face < 2.5 ? vec3(p.x, 1.0, p.y) :
      face < 3.5 ? vec3(p.x, -1.0, -p.y) : face < 4.5 ? vec3(p.x, -p.y, 1.0) : vec3(-p.x, -p.y, -1.0);
    laid = nebulaSeen(normalize(way));
  }
`
