// The light of a black body: the colour and the brightness a body of a given heat shows the eye, in the
// screen's three primaries made linear (sRGB's, whose white is daylight's). Planck's law is read at one
// wavelength for each primary, 638.8, 547.5 and 437.2 nm, each weighted so that the three give the colour
// Planck's whole spectrum gives through the CIE 1931 observer: within 0.004 of its chromaticity and 2.5% of
// its luminance from 3000 K up (scripts/laws/heat.mjs holds it). Below some 2500 K the reddest bodies leave
// the primaries, and the three wavelengths, which never give less than none of a primary, keep a little of
// green and blue there. Above some 100 000 K every visible wavelength lies in Rayleigh and Jeans's tail,
// where a black body's light goes as its heat: the colour stays one blue white and only the brightness tells
// a hotter body from a cooler one.
//
// A body seen through a shift g (its light's frequency at the eye over its own) is a black body at g T: the
// light a surface with a heat sends, shifted, is this function read at the shifted heat. One shift of light
// (shift_light.ts) reads it so for every light with a heat, a neutron star's surface and a disc's gas, and
// joins its GLSL to every program that draws shifted light; the mirror `blackBodyLight` holds the two texts
// together.

import type { SceneColor } from './scene_color'

// hc / (lambda k) at each primary's wavelength, in kelvin: well below it a body's light there follows Wien's
// law, falling away as e^(-hc / lambda k T), and well above it Rayleigh and Jeans's, growing as T
export const BLACK_BODY_HEATS = [22523.6, 26281.5, 32908.2] as const
// Each primary's weight, so that a body of a million kelvin has a luminance of 1
export const BLACK_BODY_WEIGHTS = [0.0152304, 0.0259415, 0.0746686] as const

// The luminance a body of a million kelvin has in candelas a square metre: 683 lumens a watt of Planck's law through the
// eye's curve. So a light of this module times it is one of the world's
export const BLACK_BODY_NITS = 6.34e12

// The share of each primary in the light the eye calls bright (sRGB's luminance)
export const LUMA = [0.2126, 0.7152, 0.0722] as const

// The coldest heat read: a body below it is read at it, where its light is under 1e-25 of a million
// kelvin's, nothing on any screen. A floor against a division by no heat, and against exp past a single
// float's reach on the card (e^78 for the blue's wavelength here)
const COLDEST = 420

// e^x - 1, kept whole where x is small
const lessOne = (x: number) => Math.expm1(x)

/** The light of a black body at `kelvin`, in the screen's primaries made linear, into `into`. */
export function blackBodyLight (kelvin: number, into: SceneColor) {
  const heat = Math.max(kelvin, COLDEST)
  into.r = BLACK_BODY_WEIGHTS[0] / lessOne(BLACK_BODY_HEATS[0] / heat)
  into.g = BLACK_BODY_WEIGHTS[1] / lessOne(BLACK_BODY_HEATS[1] / heat)
  into.b = BLACK_BODY_WEIGHTS[2] / lessOne(BLACK_BODY_HEATS[2] / heat)
  return into
}

/** How bright a colour of linear light is to the eye. */
export const lightLuma = (color: SceneColor) => LUMA[0] * color.r + LUMA[1] * color.g + LUMA[2] * color.b

const vec3 = (numbers: readonly number[]) => `vec3(${numbers.map(value => String(value)).join(', ')})`

// The same in GLSL: e^x - 1 is its series below a hundredth, where exp(x) - 1 in single floats loses the
// digits of x (its next term is under 4e-8 of it)
export const BLACK_BODY_GLSL = `  // The light of a black body at kelvin, in the screen's primaries made linear (black_body.ts): Planck's
  // law at one wavelength for each primary
  vec3 blackBodyLight (float kelvin) {
    vec3 x = ${vec3(BLACK_BODY_HEATS)} / max(kelvin, ${COLDEST.toFixed(1)});
    vec3 lessOne = mix(x * (1.0 + x * (0.5 + x / 6.0)), exp(x) - 1.0, step(0.01, x));
    return ${vec3(BLACK_BODY_WEIGHTS)} / lessOne;
  }`
