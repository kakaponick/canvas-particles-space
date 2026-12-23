// The view as text, for the clipboard: the camera's settings as one JSON object of the settings' own keys, so
// a view copied from the scene's menu pastes back there, into another tab, or into window.space.set
import { SIMULATION_SETTING_SPECS } from './simulation_specs'

// What a view is: every setting that places or turns the camera. The camera's motion (Auto
// Orbit, Hand Float, Bank) and its cuts are the scene's, not where it looks from
const VIEW_NUMBERS = [
  'cameraZoom', 'cameraX', 'cameraY', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch',
  'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn'
] as const
type ViewNumber = typeof VIEW_NUMBERS[number]
export type View = Partial<Record<ViewNumber, number>>

/** The view of these settings, as the text the clipboard takes */
export function viewText (settings: Record<ViewNumber, number>): string {
  const view: View = {}
  for (const key of VIEW_NUMBERS) view[key] = settings[key]
  return JSON.stringify(view)
}

/**
 * The view a text holds, or null when it holds none: an object with at least one of a view's settings, each a
 * number, held inside its slider's range. A key that is none of them is passed over, as a stored setup's is
 * (readSimulationSettings), so a view copied from an older page still opens
 */
export function readView (text: string): View | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text.trim())
  } catch {
    return null
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const given = parsed as Record<string, unknown>
  const view: View = {}
  for (const key of VIEW_NUMBERS) {
    const value = given[key]
    if (value === undefined) continue
    if (typeof value !== 'number' || !Number.isFinite(value)) return null
    const { min, max } = SIMULATION_SETTING_SPECS[key]
    view[key] = Math.min(Math.max(value, min), max)
  }
  return Object.keys(view).length > 0 ? view : null
}
