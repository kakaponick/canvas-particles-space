// The colour grade, laid on the finished frame's light by the finish pass (finishFragmentShaderSource in
// finish_shaders.ts, which says what each number does). Here the settings become the few numbers that pass takes, once
// a frame and without a loop: exposure, the temperature's white and Tint are one colour the light is multiplied by, and
// a frame that moves none of the settings takes no pass (GradeSettings.on).
import { LUMA } from './black_body'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'

// Daylight, the screen's white: the light is left as it is
export const NEUTRAL_KELVIN = 6500

export interface GradeSettings {
  // False: no setting off neutral, no pass
  on: boolean
  // Per channel: 2^Exposure * the temperature's white * Tint's light
  gain: SceneColor
  // The power the light is bent by, and the level it leaves unmoved
  contrast: number
  pivot: number
  // Share of the colour kept over luma: 0 black and white, above 1 richer
  saturation: number
  // The colour black is lifted to (Shadows)
  lift: SceneColor
  // Tint as read; `white`, cached for `kelvin`
  tint: SceneColor
  kelvin: number
  white: SceneColor
}

// The settings a grade is read from: the store's, and a film's as its tracks left them
export interface GradeState {
  gradeExposure: number
  gradeContrast: number
  gradePivot: number
  gradeSaturation: number
  gradeTemperature: number
  gradeTint: string
  gradeShadows: string
}

// Whether the settings grade the frame at all, for the category's dot in the Settings panel. Twin: grade.on in
// readGrade
export const isGraded = (state: GradeState) =>
  state.gradeExposure !== 0 || state.gradeContrast !== 1 || state.gradeSaturation !== 1 ||
  state.gradeTemperature !== NEUTRAL_KELVIN || state.gradeTint.toLowerCase() !== '#ffffff' || state.gradeShadows !== '#000000'

export const createGrade = (): GradeSettings => ({
  on: false,
  gain: createSceneColor(),
  contrast: 1,
  pivot: 0.18,
  saturation: 1,
  lift: createSceneColor(),
  tint: createSceneColor(),
  kelvin: NEUTRAL_KELVIN,
  white: createSceneColor()
})

// Black body at `kelvin` as linear sRGB light, green 1: Kim's fit of the Planckian locus in CIE xy (1667 to 25 000 K,
// within 0.0001 of the true locus). A colour out of the primaries' gamut (the reddest bodies) is clamped to 0 in that
// primary
function blackBody (kelvin: number, into: SceneColor) {
  const t = Math.min(Math.max(kelvin, 1667), 25000)
  const x = t < 4000
    ? -0.2661239e9 / (t * t * t) - 0.2343589e6 / (t * t) + 0.8776956e3 / t + 0.17991
    : -3.0258469e9 / (t * t * t) + 2.1070379e6 / (t * t) + 0.2226347e3 / t + 0.24039
  const y = t < 2222
    ? ((-1.1063814 * x - 1.3481102) * x + 2.18555832) * x - 0.20219683
    : t < 4000
      ? ((-0.9549476 * x - 1.37418593) * x + 2.09137015) * x - 0.16748867
      : ((3.081758 * x - 5.8733867) * x + 3.75112997) * x - 0.37001483
  // At luminance Y = 1
  const bigX = x / y
  const bigZ = (1 - x - y) / y
  const red = Math.max(3.2406 * bigX - 1.5372 - 0.4986 * bigZ, 0)
  const green = Math.max(-0.9689 * bigX + 1.8758 + 0.0415 * bigZ, 0.0001)
  const blue = Math.max(0.0557 * bigX - 0.204 + 1.057 * bigZ, 0)
  into.r = red / green
  into.g = 1
  into.b = blue / green
}

const daylight = createSceneColor()
blackBody(NEUTRAL_KELVIN, daylight)

// White at `kelvin`, linear light: the black body's colour over daylight's, its luminance kept at 1. 6500 K is white;
// lower is the orange of a cool star or a lamp, higher the blue of a hot one
export function kelvinWhite (kelvin: number, into: SceneColor) {
  blackBody(kelvin, into)
  const red = into.r / daylight.r
  const blue = into.b / daylight.b
  const luminance = LUMA[0] * red + LUMA[1] + LUMA[2] * blue
  into.r = red / luminance
  into.g = 1 / luminance
  into.b = blue / luminance
}

// Reads the grade from this frame's settings; the white is recomputed only when the temperature moves. A stop of
// exposure doubles the light. Tint is in screen values: the light it passes is it to the gamma
export function readGrade (grade: GradeSettings, state: GradeState) {
  const { tint, lift, white, gain } = grade
  readSceneColor(tint, state.gradeTint)
  readSceneColor(lift, state.gradeShadows)
  grade.on = state.gradeExposure !== 0 || state.gradeContrast !== 1 || state.gradeSaturation !== 1 ||
    state.gradeTemperature !== NEUTRAL_KELVIN || tint.r < 1 || tint.g < 1 || tint.b < 1 ||
    lift.r > 0 || lift.g > 0 || lift.b > 0
  if (!grade.on) return
  if (grade.kelvin !== state.gradeTemperature || white.source === '') {
    grade.kelvin = state.gradeTemperature
    white.source = 'kelvin'
    kelvinWhite(grade.kelvin, white)
  }
  const exposure = 2 ** state.gradeExposure
  gain.r = exposure * white.r * tint.r ** SCREEN_GAMMA
  gain.g = exposure * white.g * tint.g ** SCREEN_GAMMA
  gain.b = exposure * white.b * tint.b ** SCREEN_GAMMA
  grade.contrast = state.gradeContrast
  grade.pivot = state.gradePivot
  grade.saturation = state.gradeSaturation
}
