// The light of a black body: the colour and brightness a heat shows the eye, in linear sRGB primaries (white:
// daylight's).
// - Planck's law at one wavelength a primary, 638.8, 547.5 and 437.2 nm, weighted to give the colour the whole spectrum
//   gives through the CIE 1931 observer: within 0.004 of its chromaticity and 2.5% of its luminance from 3000 K up
//   (scripts/laws/heat.mjs holds it)
// - Below some 2500 K the reddest bodies leave the primaries; the three wavelengths, never below 0 of a primary, keep a
//   little green and blue
// - Above some 100 000 K all visible light is in Rayleigh and Jeans's tail, linear in the heat: one blue white, only
//   brightness tells hotter from cooler
//
// Seen through a shift g (frequency at the eye over its own), a black body is one at g T, so a shifted surface's light
// is this function at the shifted heat: shift_light.ts reads it so for every light with a heat (a neutron star's
// surface, a disc's gas) and joins its GLSL to every program that draws shifted light. The mirror `blackBodyLight`
// holds the two texts together.
//
// A star's light is counted against one of STAR_WHITE, 1 to the eye (starLight): a neighbour's face, a supernova's, a
// star system's all take that unit here and lay an exposure of their own on it.

import type { SceneColor } from './scene_color'

// hc / (lambda k) at each primary's wavelength, K: well below it Wien's law, e^(-hc / lambda k T), well above it
// Rayleigh and Jeans's, as T
export const BLACK_BODY_HEATS = [22523.6, 26281.5, 32908.2] as const
// Each primary's weight, so that a body of a million kelvin has a luminance of 1
export const BLACK_BODY_WEIGHTS = [0.0152304, 0.0259415, 0.0746686] as const

// cd/m^2 of a million-kelvin body (683 lm/W of Planck's law through the eye's curve): a light of this module times it
// is in world units
export const BLACK_BODY_NITS = 6.34e12

// sRGB's luminance weights
export const LUMA = [0.2126, 0.7152, 0.0722] as const

// K, a floor: a colder body reads as at it, under 1e-25 of a million kelvin's light, nothing on screen. Guards a
// division by zero and keeps exp within a float32 on the card (e^78 for blue here)
const COLDEST = 420

const lessOne = (x: number) => Math.expm1(x)

export function blackBodyLight (kelvin: number, into: SceneColor) {
  const heat = Math.max(kelvin, COLDEST)
  into.r = BLACK_BODY_WEIGHTS[0] / lessOne(BLACK_BODY_HEATS[0] / heat)
  into.g = BLACK_BODY_WEIGHTS[1] / lessOne(BLACK_BODY_HEATS[1] / heat)
  into.b = BLACK_BODY_WEIGHTS[2] / lessOne(BLACK_BODY_HEATS[2] / heat)
  return into
}

/** How bright a colour of linear light is to the eye. */
export const lightLuma = (color: SceneColor) => LUMA[0] * color.r + LUMA[1] * color.g + LUMA[2] * color.b

// The heat a star's brightness is counted by, kelvin: one so hot shines as bright as the screen's white
export const STAR_WHITE = 5800
/** The brightness to the eye of a black body at STAR_WHITE: a light of this module over it is a star's (starLight). */
export const WHITE_SHINE = lightLuma(blackBodyLight(STAR_WHITE, { source: '', r: 0, g: 0, b: 0 }))
/** The light of a black body at `kelvin` beside one at STAR_WHITE, whose brightness to the eye is 1. */
export function starLight (kelvin: number, into: SceneColor) {
  blackBodyLight(kelvin, into)
  into.r /= WHITE_SHINE
  into.g /= WHITE_SHINE
  into.b /= WHITE_SHINE
  return into
}

const vec3 = (numbers: readonly number[]) => `vec3(${numbers.map(value => String(value)).join(', ')})`

// GLSL twin. e^x - 1 by its series below 0.01, where float32 exp(x) - 1 loses x's digits (the next term is under 4e-8
// of it)
export const BLACK_BODY_GLSL = `  // The light of a black body at kelvin, in the screen's primaries made linear (black_body.ts): Planck's
  // law at one wavelength for each primary
  vec3 blackBodyLight (float kelvin) {
    vec3 x = ${vec3(BLACK_BODY_HEATS)} / max(kelvin, ${COLDEST.toFixed(1)});
    vec3 lessOne = mix(x * (1.0 + x * (0.5 + x / 6.0)), exp(x) - 1.0, step(0.01, x));
    return ${vec3(BLACK_BODY_WEIGHTS)} / lessOne;
  }`
// One over WHITE_SHINE, as a GLSL literal
export const PER_WHITE = (1 / WHITE_SHINE).toFixed(4)
// starLight's twin, for a program that draws a star's light with no shift
export const STAR_LIGHT_GLSL = `${BLACK_BODY_GLSL}
  // The light of a black body at kelvin beside one at ${STAR_WHITE} K, whose brightness to the eye is 1 (black_body.ts)
  vec3 starLight (float kelvin) { return blackBodyLight(kelvin) * ${PER_WHITE}; }`
