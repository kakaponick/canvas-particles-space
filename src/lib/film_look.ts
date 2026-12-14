// The film look as a frame lays it on the main thread, a stage of advance (scene.ts) calls it: the camera's shake,
// the letterbox's bars, the bloom over the finished frame and the grade (grade.ts). What each does to the light is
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
