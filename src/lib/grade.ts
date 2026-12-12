// The grade: the look a colourist gives a film, laid on the finished frame's light by the renderer's finish
// pass (finishFragmentShaderSource in finish_shaders.ts, which says what each number does to the light). Here
// the settings become the few numbers that pass takes, once a frame and without a loop: the exposure, the
// temperature's white and Tint are one colour the light is multiplied by, and a frame none of them moves
// is told so and takes no pass (GradeSettings.on).
import { LUMA } from './black_body'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'

// The temperature at which the light is left as it is: daylight, the white a screen is made for
export const NEUTRAL_KELVIN = 6500

export interface GradeSettings {
  // Whether any setting stands off its neutral value; false leaves the frame as it is, with no pass for it
  on: boolean
  // What the light is multiplied by, each channel: 2^Exposure, the temperature's white and Tint's light together
  gain: SceneColor
  // The power the light is bent by, and the level of light that stays where it is
  contrast: number
  pivot: number
  // The share of its own colour the light keeps over its luma: 0 black and white, above 1 richer
  saturation: number
  // The colour black is lifted to (Shadows)
  lift: SceneColor
  // Tint as read from its setting, the temperature the white was worked out for, and that white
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

// Whether the settings grade the frame at all: the Settings panel's dot for the category. The scene asks the
// same of the colours it has read (readGrade)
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

// The colour of a black body at `kelvin`, as light, in the screen's three primaries with green at 1: Kim's
// fit of the Planckian locus in CIE xy (1667 to 25 000 K, to 0.0001 of the true locus), carried to linear
// sRGB. A colour the primaries cannot show (the reddest bodies) is cut at none of that primary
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
  // The luminance is 1, so X = x / y and Z = (1 - x - y) / y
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

// The white a light of `kelvin` turns the frame's white into, as light: a black body's colour over daylight's,
// scaled so the white is as bright to the eye as it was (its luminance stays 1). 6500 K is white itself; lower
// is the orange of a cool star or a lamp, higher the blue of a hot one
export function kelvinWhite (kelvin: number, into: SceneColor) {
  blackBody(kelvin, into)
  const red = into.r / daylight.r
  const blue = into.b / daylight.b
  const luminance = LUMA[0] * red + LUMA[1] + LUMA[2] * blue
  into.r = red / luminance
  into.g = 1 / luminance
  into.b = blue / luminance
}

// Reads the grade from the settings as they stand this frame. The white is worked out again only when the
// temperature moves; the rest is a handful of comparisons, three powers and three multiplies. A stop of
// exposure doubles the light (F35); Tint is a colour of the screen's numbers, so the light it lets through is
// that colour to the gamma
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
