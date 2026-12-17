// The view as text, for the clipboard: the camera's settings as one JSON object of the settings' own keys, so
// a view copied from the scene's menu pastes back there, into another tab, or into window.space.set
import { SIMULATION_SETTING_SPECS } from './simulation_specs'

// What a view is: 3D View and every setting that places or turns the camera. The camera's motion (Auto
// Orbit, Hand Float, Bank) and its cuts are the scene's, not where it looks from
const VIEW_NUMBERS = [
  'cameraZoom', 'cameraX', 'cameraY', 'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch',
  'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn'
] as const
type ViewNumber = typeof VIEW_NUMBERS[number]
export type View = Partial<Record<ViewNumber, number>> & { threeD?: boolean }

/** The view of these settings, as the text the clipboard takes */
export function viewText (settings: Record<ViewNumber, number> & { threeD: boolean }): string {
  const view: Record<string, number | boolean> = { threeD: settings.threeD }
  for (const key of VIEW_NUMBERS) view[key] = settings[key]
  return JSON.stringify(view)
}

/**
 * The view a text holds, or null when it holds none: an object of view settings alone, at least one of them,
 * each number inside its slider's range (a number past an end is held at it) and 3D View true or false
 */
export function readView (text: string): View | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(text.trim())
  } catch {
    return null
  }
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const entries = Object.entries(parsed as Record<string, unknown>)
  if (entries.length === 0) return null
  const view: View = {}
  for (const [key, value] of entries) {
    if (key === 'threeD') {
      if (typeof value !== 'boolean') return null
      view.threeD = value
      continue
    }
    if (!(VIEW_NUMBERS as readonly string[]).includes(key) || typeof value !== 'number' || !Number.isFinite(value)) return null
    const { min, max } = SIMULATION_SETTING_SPECS[key as ViewNumber]
    view[key as ViewNumber] = Math.min(Math.max(value, min), max)
  }
  return view
}
