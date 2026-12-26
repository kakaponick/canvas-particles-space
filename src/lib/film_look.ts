// The film look as a frame lays it on the main thread, a stage of advance (scene.ts) calls it: the camera's shake,
// the letterbox's bars, the bloom over the finished frame, a photograph's detector and filters, and the grade (grade.ts). What each does to the light is
// the renderer's (composite_film.ts, finish_shaders.ts); here the settings become the numbers those passes take.
import type { SimulationSettings } from './simulation_presets'
import { readSceneColor, type SceneColor } from './scene_color'
import { readGrade, type GradeSettings } from './grade'

// The camera's shake: two sines a side, the second slower (its weight is Shake Undertone, its pace a multiple
// of its own), at these radians a second at Shake Rate 1
const SHAKE_X = [83.1, 47.3] as const
const SHAKE_Y = [71.7, 39.9] as const

// What the composite is handed of the film look (CompositeSettings of particle_renderer.ts holds it)
export interface FilmLaid {
  shakeX: number
  shakeY: number
  letterbox: number
}

// The bloom as the finish takes it (BloomSettings of particle_renderer.ts)
export interface BloomLaid {
  strength: number
  threshold: number
  knee: number
  reach: number
  tail: number
  color: SceneColor
}

// What a photograph's detector and filters do to the whole frame, as the finish takes it (PhotoSettings of
// particle_renderer.ts)
export interface PhotoLaid {
  // Whether there is any of it; false takes no pass for it
  on: boolean
  // The electrons a pixel of white light frees (0: no noise), and the amplifier's error, electrons
  full: number
  read: number
  // How far aside red and blue are read, CSS pixels
  redX: number
  redY: number
  blueX: number
  blueY: number
  // The seed's part of the noise's draws
  seedX: number
  seedY: number
}

export const createPhoto = (): PhotoLaid => ({ on: false, full: 0, read: 0, redX: 0, redY: 0, blueX: 0, blueY: 0, seedX: 0, seedY: 0 })

const part = (number: number) => number - Math.floor(number)

/**
 * Lays a frame's detector and filters. The noise of a count is its root, so a pixel of white whose noise is Detector
 * Noise of its light holds 1 / Detector Noise^2 electrons. Red's filter stands Filter Offset aside and blue's between
 * half as far and as far, a quarter to three quarters of a turn round from it: `seed` tells which way, one way over the
 * whole frame, as no two photographs' filters stand alike.
 */
export function layPhoto (photo: PhotoLaid, state: Pick<SimulationSettings, 'photoNoise' | 'photoReadNoise' | 'photoFringe'>, seed: number) {
  photo.on = state.photoNoise > 0 || state.photoFringe > 0
  if (!photo.on) return
  photo.full = state.photoNoise > 0 ? 1 / (state.photoNoise * state.photoNoise) : 0
  photo.read = state.photoReadNoise
  photo.seedX = Math.floor(509 * part(seed * 0.6180339887))
  photo.seedY = Math.floor(811 * part(seed * 0.7548776662))
  const red = 2 * Math.PI * part(seed * 0.5698402909 + 0.31)
  const blue = red + Math.PI * (0.5 + part(seed * 0.6710436067 + 0.17))
  const blueAside = state.photoFringe * (0.5 + 0.5 * part(seed * 0.8191725134 + 0.53))
  photo.redX = state.photoFringe * Math.cos(red)
  photo.redY = state.photoFringe * Math.sin(red)
  photo.blueX = blueAside * Math.cos(blue)
  photo.blueY = blueAside * Math.sin(blue)
}

// The shake's own clock, kept as its lead over the scene's and its undertone's lead over that: numbers the scene
// carries from one frame to the next (its `own`)
export interface ShakeClock {
  shakeLead: number
  undertoneLead: number
}

/**
 * Lays a frame's film look: `shake` the blast's jolt of the camera this frame, `time` the scene's clock and `dt`
 * the frame's length in seconds, `viewportHeight` CSS pixels.
 */
export function layFilm (
  film: FilmLaid, bloom: BloomLaid, grade: GradeSettings, clock: ShakeClock, state: SimulationSettings,
  shake: number, time: number, dt: number, viewportHeight: number
) {
  // The shake's own clock runs at Shake Rate; kept as its lead over the scene's, which is none at rate 1,
  // so the rate can move along a film without the tremor jumping
  clock.shakeLead += dt * (state.shakeRate - 1)
  clock.undertoneLead += dt * state.shakeRate * (state.shakeSecondRate - 1)
  const shakeTime = time + clock.shakeLead
  const undertoneTime = shakeTime + clock.undertoneLead
  const second = state.shakeSecond
  film.shakeX = shake * (Math.sin(shakeTime * SHAKE_X[0]) + second * Math.sin(undertoneTime * SHAKE_X[1])) / (1 + second)
  film.shakeY = shake * state.shakeVertical * (Math.sin(shakeTime * SHAKE_Y[0] + 1.3) + second * Math.sin(undertoneTime * SHAKE_Y[1] + 0.4)) / (1 + second)
  // The film look's letterbox, its bars' height
  film.letterbox = state.letterbox * viewportHeight
  // The bloom over the finished frame, the sheet included
  bloom.strength = state.bloom
  if (state.bloom > 0) {
    bloom.threshold = state.bloomThreshold
    bloom.knee = state.bloomKnee
    bloom.reach = state.bloomReach
    bloom.tail = state.bloomTail
    readSceneColor(bloom.color, state.bloomColor)
  }
  // The grade, the last thing done to the frame
  readGrade(grade, state)
}
