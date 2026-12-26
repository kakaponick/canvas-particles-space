// The star system's bodies held at their starting places while a hand sets one of their orbits. A change of an orbit, a
// mass or a radius lays every body anew from its phase (system_motion.ts), so a drag that let them fly on between two of
// its values threw them back at the next one. Held, they jump once, to where they start: there they wait and the one
// whose orbit is set follows the hand, and they fly on from there as the hand lifts or the keys rest. And the system laid
// anew when the viewer asks to see it from its start. Both are the page's alone and no setting's: a film's scene and the
// agent's are handed the settings as they are
import type { SimulationSettings } from '../lib/simulation_presets'

// A key or a turn of the wheel holds them this long past its last value, so a run of presses is one hold
const RESTS_MS = 600

let held = false
let timer = 0
// The next frame is handed no system, so the one after lays it anew
let restarts = false
// The settings last seen and the same with the system's time stopped, made anew only when a setting moves
let source: SimulationSettings | null = null
let stopped: SimulationSettings | null = null

/** Lets the bodies fly on */
export function letSystemGo () {
  window.clearTimeout(timer)
  held = false
  source = null
  stopped = null
}

/** Holds them: under a press till letSystemGo is called, else for a moment past this value */
export function holdSystem (pressed: boolean) {
  held = true
  window.clearTimeout(timer)
  if (!pressed) timer = window.setTimeout(letSystemGo, RESTS_MS)
}

/** Puts every body back where it starts */
export function restartSystem () {
  restarts = true
}

/** The settings a frame of the page is drawn from: the ones it is handed, the system's time stopped while it is held */
export function withSystemHeld (settings: SimulationSettings): SimulationSettings {
  if (restarts) {
    restarts = false
    return { ...settings, starSystem: '' }
  }
  if (!held) return settings
  if (settings !== source || !stopped) {
    source = settings
    stopped = { ...settings, systemSpeed: 0 }
  }
  return stopped
}
