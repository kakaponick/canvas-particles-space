// The light of a nebula's gas by its wavelength, and what of it the eye sees shifted: the falling camera
// (falling_camera.ts) sees its sky's light redder overhead and bluer beside the dark, so what it sees of a gas is another
// stretch of the gas's own spectrum at each angle. As one line goes out past the violet others come in from the infrared.
//
// - The lines are Orion's, dereddened, over H-beta's light (GAS_LINES): the visible and the near infrared as Esteban et al.
//   (2004) measured them, the ultraviolet as Blagrave et al. (2007) did, hydrogen's farther ones by its recombinations
//   (Hummer and Storey 1987, case B, 10 000 K).
// - Under them lies the light with no line (gasGlow): electrons caught by protons, passed by them, and the two photons a
//   hydrogen atom leaves its second level by. A quarter of the visible light of the hydrogen's gas, and all of it where no
//   line stands.
// - A wavelength's colour is the CIE 1931 observer's (lineLight). One purer than the screen shows is brought toward white
//   until it does, its brightness kept.
//
// The table (gasTable) holds what the eye sees of three parts of it at every shift: hydrogen's gas (the nebula's map of
// hydrogen's light) redder than GAS_PARTED and bluer, so a pink holds as much of its blue lines as it shows, and oxygen's,
// what shines where the hard photons last. A setting's colour is so much of each part (gasTaken), and what is left of it,
// a colour no line gives, goes with the brightness of its gas. Unshifted it is the setting's colour.
//
// A simplification (the operator's standing word, 09.12.2026, taken 25.12.2026):
// - Left out: the glow of the dust's own heat (its bands from 3.3 to 11.3 micrometres, and all past them), the lines past 7.5
//   micrometres, and that the dust before a light dims it by the wavelength it left at (LINES_DIMMED holds one for each kind).
// - It stops holding where light comes over some five times bluer: in free fall in the last degrees beside the dark, which
//   nature lights with warm dust; hovering, under 1.04 Schwarzschild radii. Between, the blue gas behind dust is a little bright.
// - Nature's: a fourth light in the nebula's maps, a third texture a pixel, and the dust's depth taken at each part's
//   wavelength, some six exponentials a pixel.

import { SCREEN_GAMMA } from './shift_light'
import { LUMA } from './black_body'
import { type SceneColor, createSceneColor } from './scene_color'

// The heat of the gas and its electrons a cubic centimetre, Orion's
const GAS_KELVIN = 10000
const ELECTRONS = 8900

/** Lines of the gas: nanometres, and the light over H-beta's. Hydrogen's shine throughout, oxygen's where hard photons last */
export const GAS_LINES = {
  hydrogen: [
    // Hydrogen: Balmer's, Paschen's, Brackett's and Pfund's
    [656.3, 2.85], [486.1, 1], [434, 0.469], [410.2, 0.26], [397, 0.159], [388.9, 0.105], [383.5, 0.0734],
    [1875.1, 0.332], [1281.8, 0.162], [1093.8, 0.0901], [1004.9, 0.0553], [954.6, 0.0365], [922.9, 0.0254],
    [4051.2, 0.0777], [2625.2, 0.0447], [2165.5, 0.0275], [1944.6, 0.0181], [7457.8, 0.0245], [4652.5, 0.0158], [3739.5, 0.0104],
    // Helium. Its line at 1083 nm is worked out, not measured: the recombinations to its triplets give 0.3, the electrons'
    // knocks up from the lowest of them, which holds its atoms for hours, the rest
    [587.6, 0.144], [667.8, 0.038], [706.5, 0.074], [1083, 1],
    // Nitrogen, sulphur and oxygen ionised once, sulphur twice
    [654.8, 0.122], [658.3, 0.378], [671.6, 0.019], [673.1, 0.035], [372.6, 0.558], [372.9, 0.269], [247, 0.09], [731.8, 0.054], [733, 0.042],
    [906.9, 0.302], [953.1, 0.725], [1029.7, 0.009], [1033, 0.003]
  ],
  oxygen: [
    [500.7, 3.838], [495.9, 1.282], [436.3, 0.013], [386.9, 0.229], [396.7, 0.068], [713.6, 0.162], [775.1, 0.037], [190.7, 0.078], [190.9, 0.066]
  ]
} as const satisfies Readonly<Record<string, readonly (readonly [number, number])[]>>

// h c / k, nanometres kelvin, the heat of hydrogen's ionisation and the light of H-beta for an electron and a proton a cubic
// centimetre, erg cm^3 / s
const HEAT_NM = 1.438777e7
const IONISED_KELVIN = 157888
const H_BETA = 1.235e-25
const LIGHT_NM = 2.99792458e17
const PLANCK = 6.62607e-27
// Lyman's first line, whose light the two photons share, and its frequency
const LYMAN_NM = 121.567
// The electrons caught to hydrogen's second level that leave it by two photons, cm^3 / s (Osterbrock and Ferland 2006), and
// the electrons a cubic centimetre that knock as many out of it before
const TWO_PHOTONS = 0.838e-13
const TWO_KNOCKED = 1.55e4

/** The gas's light with no line, a nanometre at `nm`, over H-beta's */
export function gasGlow (nm: number) {
  // Nothing past Lyman's edge gets out: the gas takes it again
  if (nm <= 91.18) return 0
  const x = HEAT_NM / (nm * GAS_KELVIN)
  const ionised = IONISED_KELVIN / GAS_KELVIN
  // Kramers's law: electrons passed by a proton, and caught to each level the photon's energy reaches, the first left out
  let sum = 1.1 * Math.exp(-x)
  for (let n = 2; n <= 20; n++) {
    const bound = ionised / (n * n)
    if (x >= bound) sum += 2 * ionised / n ** 3 * Math.exp(bound - x)
  }
  let light = 6.84e-38 / Math.sqrt(GAS_KELVIN) * sum
  // Two photons (Nussbaumer and Schmutz 1984), in the share of its energy one of them takes
  const y = LYMAN_NM / nm
  if (y < 1) {
    const w = y * (1 - y)
    const four = (4 * w) ** 0.8
    const chance = 202 * (w * (1 - four) + 0.88 * w ** 1.53 * 4 ** 0.8 * w ** 0.8) / 8.2249
    light += TWO_PHOTONS / (1 + ELECTRONS / TWO_KNOCKED) * PLANCK * y * chance
  }
  return light * LIGHT_NM / (nm * nm) / H_BETA
}

// How bright a line of one wavelength (nanometres) is to the eye and the screen's three primaries that show it, linear:
// the CIE 1931 observer as bells of two widths, a side each (Wyman, Sloan and Shirley 2013), and sRGB's matrix. A primary is
// below 0 where the colour is purer than the screen shows
const bell = (at: number, middle: number, below: number, above: number) => Math.exp(-0.5 * ((at - middle) / (at < middle ? below : above)) ** 2)
export function lineLight (nanometres: number, into: SceneColor) {
  const x = 1.056 * bell(nanometres, 599.8, 37.9, 31) + 0.362 * bell(nanometres, 442, 16, 26.7) - 0.065 * bell(nanometres, 501.1, 20.4, 26.2)
  const y = 0.821 * bell(nanometres, 568.8, 46.9, 40.5) + 0.286 * bell(nanometres, 530.9, 16.3, 31.1)
  const z = 1.217 * bell(nanometres, 437, 11.8, 36) + 0.681 * bell(nanometres, 459, 26, 13.8)
  into.r = 3.2406 * x - 1.5372 * y - 0.4986 * z
  into.g = -0.9689 * x + 1.8758 * y + 0.0415 * z
  into.b = 0.0557 * x - 0.204 * y + 1.057 * z
  return y
}

// The table: its parts, and GAS_FINE texels to a doubling of the shift from GAS_FROM on, unshifted light on one of them. The
// steepest side of the eye's curves falls over four texels (precision). It begins where light left as Lyman's, which the gas
// takes again, and ends 23 times bluer, past the last line held
export const GAS_PARTS = 3
export const GAS_TEXELS = 1024
export const GAS_FINE = 140
export const GAS_FROM = -385 / GAS_FINE
// The wavelength hydrogen's gas is parted at, nanometres
const GAS_PARTED = 560

let table: Float32Array | null = null
const seen = createSceneColor()

/** What the eye sees of each part of the gas's light at each shift: red, green, blue and their brightness, four to a texel */
export function gasTable () {
  if (table) return table
  table = new Float32Array(4 * GAS_TEXELS * GAS_PARTS)
  // The eye's curves on the table's own steps of the logarithm of the wavelength, from 380 to 760 nm: a source's light at a
  // step of its own is met by them as many steps on as the shift has
  const EYE = GAS_FINE + 1
  const glow = new Float64Array(GAS_TEXELS + EYE)
  const nmOf = (step: number) => 380 * 2 ** (step / GAS_FINE + GAS_FROM)
  for (let step = 0; step < glow.length; step++) glow[step] = gasGlow(nmOf(step)) * nmOf(step) * Math.LN2 / GAS_FINE
  const curves = Array.from({ length: EYE }, (_, step) => {
    lineLight(380 * 2 ** (step / GAS_FINE), seen)
    return [seen.r, seen.g, seen.b]
  })
  const sum = [0, 0, 0]
  const lines = (list: readonly (readonly [number, number])[], from: number, to: number, g: number) => {
    for (const [nm, light] of list) {
      if (nm < from || nm >= to || nm / g < 340 || nm / g > 850) continue
      lineLight(nm / g, seen)
      sum[0] += light * seen.r
      sum[1] += light * seen.g
      sum[2] += light * seen.b
    }
  }
  for (let part = 0; part < GAS_PARTS; part++) {
    const from = part === 0 ? GAS_PARTED : 0
    const to = part === 1 ? GAS_PARTED : Infinity
    for (let texel = 0; texel < GAS_TEXELS; texel++) {
      sum.fill(0)
      lines(part < 2 ? GAS_LINES.hydrogen : GAS_LINES.oxygen, from, to, 2 ** (texel / GAS_FINE + GAS_FROM))
      if (part < 2) {
        for (let step = 0; step < EYE; step++) {
          const nm = nmOf(texel + step)
          if (nm < from || nm >= to) continue
          for (let k = 0; k < 3; k++) sum[k] += glow[texel + step] * curves[step][k]
        }
      }
      const bright = Math.max(LUMA[0] * sum[0] + LUMA[1] * sum[1] + LUMA[2] * sum[2], 0)
      const least = Math.min(sum[0], sum[1], sum[2])
      const kept = least < 0 ? bright / Math.max(bright - least, 1e-30) : 1
      const at = 4 * (GAS_TEXELS * part + texel)
      for (let k = 0; k < 3; k++) table[at + k] = Math.max(bright + (sum[k] - bright) * kept, 0)
      table[at + 3] = bright
    }
  }
  return table
}

// The table's number `channel` of `part` at a shift, read between its texels as the card reads it
function tableAt (part: number, doublings: number, channel: number) {
  const laid = gasTable()
  const at = Math.min(Math.max((doublings - GAS_FROM) * GAS_FINE, 0), GAS_TEXELS - 1)
  const low = Math.min(Math.floor(at), GAS_TEXELS - 2)
  const from = 4 * (GAS_TEXELS * part + low) + channel
  return laid[from] + (laid[from + 4] - laid[from]) * (at - low)
}

/**
 * What the nebula's two colours take of the gas's light: how much of hydrogen's red part, of its blue and of oxygen's, then what
 * is left of the hydrogen's colour, over the brightness of all of its gas, and of the oxygen's
 */
export const GAS_TAKEN = 9
const left = [0, 0, 0]
const scale = [0, 0]
// As much of a part as the colour left holds, taken out of it
function take (part: number) {
  let most = Infinity
  for (let k = 0; k < 3; k++) {
    const own = tableAt(part, 0, k)
    if (own > 1e-6) most = Math.min(most, left[k] / own)
  }
  for (let k = 0; k < 3; k++) left[k] = Math.max(left[k] - most * tableAt(part, 0, k), 0)
  return most
}
export function gasTaken (hydrogen: SceneColor, oxygen: SceneColor, into: Float64Array) {
  scale[0] = tableAt(0, 0, 3) + tableAt(1, 0, 3)
  scale[1] = tableAt(2, 0, 3)
  for (let kind = 0; kind < 2; kind++) {
    const color = kind > 0 ? oxygen : hydrogen
    left[0] = color.r ** SCREEN_GAMMA
    left[1] = color.g ** SCREEN_GAMMA
    left[2] = color.b ** SCREEN_GAMMA
    if (kind > 0) into[2] = take(2)
    else {
      into[0] = take(0)
      into[1] = take(1)
    }
    for (let k = 0; k < 3; k++) into[3 + 3 * kind + k] = left[k] / scale[kind]
  }
  return into
}

/** The light of the hydrogen's gas (`kind` 0) or the oxygen's (1) seen `doublings` bluer, its photons' own gain of energy left out: linear, 1 the screen's white. The card's gasSeen */
export function gasSeen (taken: ArrayLike<number>, kind: number, doublings: number, into: SceneColor) {
  const rest = 3 + 3 * kind
  const bright = kind > 0 ? tableAt(2, doublings, 3) : tableAt(0, doublings, 3) + tableAt(1, doublings, 3)
  const of = (k: number) => bright * taken[rest + k] +
    (kind > 0 ? taken[2] * tableAt(2, doublings, k) : taken[0] * tableAt(0, doublings, k) + taken[1] * tableAt(1, doublings, k))
  into.r = of(0)
  into.g = of(1)
  into.b = of(2)
  return into
}

/** Its packed uniforms (uniform_rows.ts), each times the nebula's brightness */
export const GAS_ROWS = {
  gasTaken: ['red', 'blue', 'oxygen'],
  gasHydrogen: ['rest.r', 'rest.g', 'rest.b'],
  gasOxygen: ['rest.r', 'rest.g', 'rest.b']
} as const

export const GAS_GLSL = `  // What the eye sees of a part of the gas's light "doublings" bluer (gas_light.ts): its colour and its brightness
  uniform highp sampler3D u_gasLight;
  vec4 gasPart (float part, float doublings) {
    return texture(u_gasLight, vec3(((doublings - ${GAS_FROM.toFixed(4)}) * ${GAS_FINE.toFixed(1)} + 0.5) / ${GAS_TEXELS.toFixed(1)}, 0.5, (part + 0.5) / ${GAS_PARTS.toFixed(1)}));
  }

  // The light of the hydrogen's gas and the oxygen's seen so, in the colours the settings give them
  void gasSeen (float doublings, out vec3 hydrogen, out vec3 oxygen) {
    vec4 red = gasPart(0.0, doublings);
    vec4 blue = gasPart(1.0, doublings);
    vec4 hard = gasPart(2.0, doublings);
    hydrogen = u_gasTaken_red * red.rgb + u_gasTaken_blue * blue.rgb + (red.w + blue.w) * u_gasHydrogen_rest;
    oxygen = u_gasTaken_oxygen * hard.rgb + hard.w * u_gasOxygen_rest;
  }`
