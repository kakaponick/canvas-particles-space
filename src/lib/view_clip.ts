// The view as clipboard text, one JSON object that brings back what is on the screen whole: the preset it stands on, what was
// changed from it, the camera's settings by their own keys, the loops that move them, how the page draws the picture, and the
// moment the scene stands at with its seed (scene_moment.ts); and, where asked, how much of the interface it opens with. So a view copied from the scene's
// menu pastes back there, into another tab, into a chat for someone else's page, or into window.space.set. Its camera alone
// can be laid over another scene, and a text of the camera alone, as the page once wrote it, still opens
import { withCameraLoops } from './camera_loops'
import { loopsText, readLoops, type KnobLoop } from './knob_loops'
import type { SceneStood } from './scene_hooks'
import { readMoment } from './scene_moment'
import { SIMULATION_SETTING_KEYS, changedSimulationSettings, readSimulationSettings, type SimulationSettings } from './simulation_presets'
import { RENDER_SCALE_LEAST, RENDER_SCALE_MOST, SIMULATION_SETTING_SPECS } from './simulation_specs'

// What the camera is in it: every setting that places or turns it, and Auto Orbit, which goes round as a loop does. Its other
// motion (Hand Float, Bank) and its cuts go with the scene, not with where it looks from
const VIEW_NUMBERS = [
  'cameraZoom', 'cameraX', 'cameraY', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch',
  'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn', 'cameraSpin'
] as const
type ViewNumber = typeof VIEW_NUMBERS[number]
export type View = Partial<Record<ViewNumber, number>>

// What stands apart from the camera in the text: a preset the page builds in, by its id, and the settings changed from it
interface ViewScene {
  preset: string
  // The viewer's own preset in use, by its name, '' for none
  name: string
  changed: Record<string, unknown>
  picture: Partial<ViewPicture>
}

/** The settings kept with a device that change the picture; its frame rate's cap and counter stay each viewer's own */
export interface ViewPicture {
  renderScale: number
  antialiasing: boolean
  cameraTrails: boolean
  settleField: boolean
}

/** The interface a view opens with, where it says: none, or the Bench alone with these settings on it, by their keys */
export interface ViewDeck {
  shown: 'none' | 'bench'
  bench: readonly string[]
}

export interface ViewRead {
  view: View
  // Every loop it gives, as the store keeps them, '' for a view that stands still
  loops: string
  // Why the loops it gives were not read, '' where they were
  broken: string
  // Null for a text of the camera alone
  scene: ViewScene | null
  // Null where it gives none, or one this page does not read (`anew`)
  stood: SceneStood | null
  anew: boolean
  // Null for a view that leaves the interface as it stands where it is laid
  deck: ViewDeck | null
}

const APART: ReadonlySet<string> = new Set([...VIEW_NUMBERS, 'loops'])

/**
 * The text of what stands: `preset`, one the page builds in, is what the changes are counted from, `name` the viewer's own one in
 * use, `stood` the moment, null while the scene is not up, `deck` the interface it opens with, null for whatever stands there
 */
export function viewText (settings: SimulationSettings & ViewPicture, preset: { id: string, settings: SimulationSettings }, name = '', stood: SceneStood | null = null, deck: ViewDeck | null = null): string {
  const text: Record<string, unknown> = { preset: preset.id }
  if (name !== '') text.name = name
  if (deck) text.interface = deck.shown
  if (deck?.shown === 'bench') text.bench = deck.bench
  const changed = Object.entries(changedSimulationSettings(settings, preset.settings)).filter(([key]) => !APART.has(key))
  if (changed.length > 0) text.scene = Object.fromEntries(changed)
  for (const key of VIEW_NUMBERS) text[key] = settings[key]
  const loops: readonly KnobLoop[] = readLoops(settings.loops)
  if (loops.length > 0) text.loops = loops
  const { renderScale, antialiasing, cameraTrails, settleField } = settings
  text.picture = { renderScale, antialiasing, cameraTrails, settleField }
  if (stood?.paused) text.paused = true
  if (stood) text.moment = stood.moment
  return JSON.stringify(text)
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** Whether an object is a copied view that brings its scene, and not a patch of settings */
export const isViewObject = (value: unknown) => isRecord(value) && typeof value.preset === 'string' && VIEW_NUMBERS.some(key => key in value)

function readPicture (given: unknown): Partial<ViewPicture> {
  if (!isRecord(given)) return {}
  const picture: Partial<ViewPicture> = {}
  const { renderScale } = given
  if (typeof renderScale === 'number' && renderScale >= RENDER_SCALE_LEAST && renderScale <= RENDER_SCALE_MOST) picture.renderScale = renderScale
  for (const key of ['antialiasing', 'cameraTrails', 'settleField'] as const) {
    const on = given[key]
    if (typeof on === 'boolean') picture[key] = on
  }
  return picture
}

/**
 * The view a text holds, or null: an object with at least one of the camera's settings, each a number, clamped to its
 * slider's range. Other keys are passed over, as in a stored setup (readSimulationSettings), so an older page's view
 * still opens. Loops that cannot be read leave the view standing still
 */
export function readView (text: string): ViewRead | null {
  let given: unknown
  try {
    given = JSON.parse(text.trim())
  } catch {
    return null
  }
  if (!isRecord(given)) return null
  const view: View = {}
  for (const key of VIEW_NUMBERS) {
    const value = given[key]
    if (value === undefined) continue
    if (typeof value !== 'number' || !Number.isFinite(value)) return null
    const { min, max } = SIMULATION_SETTING_SPECS[key]
    view[key] = Math.min(Math.max(value, min), max)
  }
  if (Object.keys(view).length === 0) return null
  const scene = typeof given.preset === 'string' ? {
    preset: given.preset, name: typeof given.name === 'string' ? given.name : '', changed: isRecord(given.scene) ? given.scene : {}, picture: readPicture(given.picture)
  } : null
  const moment = readMoment(given.moment)
  const bench = Array.isArray(given.bench) ? given.bench.filter((key): key is string => typeof key === 'string') : []
  const deck: ViewDeck | null = given.interface === 'none' || given.interface === 'bench' ? { shown: given.interface, bench } : null
  const rest = { view, scene, deck, stood: moment && { moment, paused: given.paused === true }, anew: given.moment !== undefined && moment === null }
  try {
    return { ...rest, loops: given.loops === undefined ? '' : loopsText(given.loops), broken: '' }
  } catch (error) {
    return { ...rest, loops: '', broken: error instanceof Error ? error.message : String(error) }
  }
}

/** The settings a view brings with its scene, over the preset it names: a value of the wrong kind leaves the preset's own */
export function sceneOfView ({ view, loops, scene }: ViewRead, preset: SimulationSettings): SimulationSettings {
  const known = Object.fromEntries(Object.entries(scene?.changed ?? {}).filter(([key]) => !APART.has(key) && (SIMULATION_SETTING_KEYS as readonly string[]).includes(key)))
  return { ...readSimulationSettings(known, preset), ...view, loops }
}

/** What a view does to the camera alone, over a scene whose loops are `loops` */
export const cameraOfView = (read: ViewRead, loops: string) => ({ ...read.view, loops: withCameraLoops(loops, read.loops) })
