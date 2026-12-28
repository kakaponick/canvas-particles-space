// Work another module does on the page's own frames: `before` runs just before the scene reads its settings
// and advances, `after` once the frame is drawn, with the scene. The page's loop (particle_canvas.tsx) calls
// them; a film played inside the scene (film_in_scene.ts) moves its settings in one and draws its graphics
// and captions over the frame in the other. Empty, they cost the loop two checks of a null. `makeShapes` is
// the page's own: it makes the shapes of the field given (shape_table.ts) as the page makes those its
// settings write, a picture at the address `urls` gives for it (a film of the library's), and resolves once the
// scene has them, so such a film makes its shapes before its first frame. `measure` is the page's own too:
// its scene's state in numbers (scene.measure), which the agent API asks for between frames and the loop never
// calls; `system`, the star system's list as it flies and what took each body of it (scene.system), which the
// panel's editor asks for, and `filmSystem` the same of the film on show (film_session.ts), null while none is; `past`, the steps of the field's past still to run (scene.past), which reads nothing back;
// `compiling`, the parts the page's last frame left out while the driver compiled their programs, or before
// its first frame the scene's own programs the driver still compiles (scene.compiling); and
// `step`, the page's scene stepped `count` times by `dt` seconds by the agent API, the page
// paused first so its loop steps nothing between, from the field made anew under `seed` when one is given
// `moment`: the moment the page's own scene stands at, null while it is not the viewer's to see; `layMoment`: lays one, with
// whether the scene stands paused in it, over the settings the store holds by the next frame
// `cameraPace`: how fast the keys of the film played in the page's scene move its camera, null while none plays
import type { CameraRates } from './camera_motion'
import type { Scene, SceneMeasure } from './scene'
import type { SceneMoment } from './scene_moment'

/** The moment a scene stands at, and whether it is paused in it */
export interface SceneStood { moment: SceneMoment, paused: boolean }

export const sceneHooks: {
  before: (() => void) | null
  after: ((scene: Scene) => void) | null
  makeShapes: ((written: readonly string[], urls: Record<string, string>) => Promise<void>) | null
  measure: ((from?: number, to?: number, light?: readonly [number, number, number, number]) => SceneMeasure) | null
  system: Scene['system'] | null
  filmSystem: (() => Scene['system'] | null) | null
  past: (() => number) | null
  compiling: (() => number) | null
  step: ((count: number, dt: number, seed?: number) => number) | null
  moment: (() => SceneStood | null) | null
  layMoment: ((stood: SceneStood) => void) | null
  cameraPace: CameraRates | null
} = { before: null, after: null, makeShapes: null, measure: null, system: null, filmSystem: null, past: null, compiling: null, step: null, moment: null, layMoment: null, cameraPace: null }
