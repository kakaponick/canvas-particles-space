// One shift of light: how light seen shifted by g, its frequency at the eye over its frequency where it
// left, becomes a brightness and a colour. Every program that draws shifted light reads this text
// (SHIFT_GLSL): the step for the field's and the sheet's particles, their stroke, and the composite for the
// traced disc, the photon rings, the Horizon Grid, a neutron star's surface and the blast's show. A shift is
// handed as its doublings, log2 g, so shifts met one after another (a particle's motion, the climb out of a
// well, growing space) add.
//
// - Brightness: I / nu^3 is the same for every observer (Liouville's theorem), so a surface seen g times
//   bluer sends g^4 times its light, every frequency together (shiftLight). The power is one knob, Beaming
//   (particleBeam), 4 nature's. What the composite adds in the screen's numbers rather than in light (the
//   rings, the Horizon Grid, the traced disc's flows) takes shiftScreen, so the light it stands for is still
//   g^Beaming.
// - Colour of what has a heat: a black body at T is seen as one at g T, Planck's law read at the shifted
//   heat (shiftedHeat, black_body.ts). heatColor is that colour per the body's whole light, (T / 1e6 K)^4,
//   for a caller that has lit its light by the fourth power of its heat and shiftLight already: the step lights
//   a disc's gas so, and its stroke takes the colour.
// - Colour of what has none (a particle of the palette, a ring's or a grid's colour): no law gives one, so it
//   turns toward two colours, a look (shiftTint).
//
// The TypeScript twins below are what the mirror rows `shiftLight`, `shiftTint` and `heatColor` hold the
// GLSL to.

import type { SceneColor } from './scene_color'
import { BLACK_BODY_GLSL, LUMA, blackBodyLight } from './black_body'

// The heat heatColor counts a body's whole light from: a body this hot has a luminance of 1 (black_body.ts)
export const HEAT_UNIT = 1e6

// The power the screen's numbers are raised to for the light they stand for (the composite's gamma)
export const SCREEN_GAMMA = 2.2

/** The share of its light a source seen shifted by `doublings` (log2 g) sends: g to the power `beam`. */
export const shiftLight = (doublings: number, beam: number) => 2 ** (beam * doublings)

/**
 * The light of a black body at `kelvin` seen shifted by `doublings` (log2 g), into `into`: a black body at
 * g kelvin, and the power of g past nature's 4 that `beam` adds.
 */
export function shiftedHeat (kelvin: number, doublings: number, beam: number, into: SceneColor) {
  blackBodyLight(kelvin * 2 ** doublings, into)
  const past = 2 ** ((beam - 4) * doublings)
  into.r *= past
  into.g *= past
  into.b *= past
  return into
}

/** The light of a black body at `kelvin` per its whole light, (kelvin / HEAT_UNIT)^4, into `into`. */
export function heatColor (kelvin: number, into: SceneColor) {
  blackBodyLight(kelvin, into)
  const per = (HEAT_UNIT / kelvin) ** 4
  into.r *= per
  into.g *= per
  into.b *= per
  return into
}

/**
 * What a stroke's heat colour is multiplied by: (hottest / HEAT_UNIT)^4 over the luminance of a black body
 * at `hottest`, so a body at that heat, unshifted, is as bright to the eye as its light says.
 */
export function heatScale (hottest: number, into: SceneColor) {
  blackBodyLight(hottest, into)
  return (hottest / HEAT_UNIT) ** 4 / (LUMA[0] * into.r + LUMA[1] * into.g + LUMA[2] * into.b)
}

/**
 * A colour with no heat turned by `turn` toward `toward` (above 0) or `away` (below), all the way at 1: the
 * colour turned toward is taken at the brightest of the colour's three, so the turn moves its hue and leaves
 * its light to shiftLight.
 */
export function shiftTint (color: SceneColor, turn: number, toward: SceneColor, away: SceneColor, into: SceneColor) {
  const side = turn > 0 ? toward : away
  const most = Math.max(color.r, color.g, color.b)
  const share = Math.min(Math.abs(turn), 1)
  into.r = color.r + (side.r * most - color.r) * share
  into.g = color.g + (side.g * most - color.g) * share
  into.b = color.b + (side.b * most - color.b) * share
  return into
}

export const SHIFT_GLSL = `${BLACK_BODY_GLSL}

  // The share of each primary in the light the eye calls bright (sRGB's luminance, black_body.ts)
  const vec3 LUMA = vec3(${LUMA.join(', ')});
  // The power the screen's numbers are raised to for the light they stand for
  const float SCREEN_GAMMA = ${SCREEN_GAMMA.toFixed(1)};

  // One shift of light (shift_light.ts). The share of its light a source seen shifted by "doublings" (log2 g)
  // sends: g to the power beam, Beaming, 4 nature's (I / nu^3 is the same for every observer)
  float shiftLight (float doublings, float beam) {
    return exp2(beam * doublings);
  }

  // The share of a number of the screen a shift keeps, for what the composite adds in the screen's numbers
  // (the rings, the Horizon Grid, the traced disc), light to the 1 / SCREEN_GAMMA: the light it stands for
  // keeps shiftLight's, where the same power on the number would be some 2.2 times the power in light
  float shiftScreen (float doublings, float beam) {
    return exp2(beam * doublings / SCREEN_GAMMA);
  }

  // A black body at kelvin seen shifted by "doublings" is one at g kelvin: its light then, and the power of g
  // past nature's 4 that Beaming adds
  vec3 shiftedHeat (float kelvin, float doublings, float beam) {
    return blackBodyLight(kelvin * exp2(doublings)) * exp2((beam - 4.0) * doublings);
  }

  // The light of a black body at kelvin per its whole light, (kelvin / HEAT_UNIT)^4: the colour of what has a
  // heat, for a caller that lit it by its heat's fourth power and shiftLight already
  vec3 heatColor (float kelvin) {
    float per = ${HEAT_UNIT.toFixed(1)} / max(kelvin, 1.0);
    per *= per;
    return blackBodyLight(kelvin) * (per * per);
  }

  // A colour with no heat turned by "turn" toward "toward" (above 0) or "away" (below), all the way at 1, a
  // look: the colour turned toward is taken at the brightest of the three, so the turn leaves the light to
  // shiftLight
  vec3 shiftTint (vec3 color, float turn, vec3 toward, vec3 away) {
    if (turn == 0.0) return color;
    float most = max(color.r, max(color.g, color.b));
    return mix(color, (turn > 0.0 ? toward : away) * most, min(abs(turn), 1.0));
  }`
