import type { Hand } from '../store/workspace_store'

/** The hand's own settings by the names their rows give them. Mouse Look's switch is not here: it is no step of the undo */
export const HAND_NAMES: Readonly<Record<Exclude<keyof Hand, 'mouseLook'>, string>> = {
  orbit: 'Turn Pace',
  zoom: 'Zoom Pace',
  move: 'Move Pace',
  look: 'Descent Look Pace',
  descent: 'Descent Pace',
  mouse: 'Mouse Look Pace',
  invertOrbit: 'Invert Vertical Drag',
  invertZoom: 'Invert Zoom',
  trackpad: 'Trackpad',
  glide: 'Glide',
  keys: 'Single-key Shortcuts'
}

/** A pace of the hand as its row writes it */
export const formatPace = (pace: number) => `${pace.toFixed(2)}\u00d7`
