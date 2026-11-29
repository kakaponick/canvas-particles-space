import {
  Aperture, Blend, BookMarked, Cloud, Eclipse, Flame, Gauge, Grid3x3, Lightbulb, Network, Orbit, Palette, Rotate3d,
  Shapes, Sparkles, Star, Sun, Torus, Wind, type LucideIcon
} from 'lucide-react'
import type { ParticleState } from '../store/particle_store'
import { FLOW_KEYS } from './flows'

// One category of the Settings panel: a tab of the rail (settings_rail.tsx) and the SettingsSection of the
// same id that it shows
export interface SettingsCategory {
  id: string
  title: string
  icon: LucideIcon
  // What the whole category is for: in its tab's context menu (hint_menu.tsx), and read with the tab
  help?: string
  // Whether the category's effect draws anything now; its tab says so with a dot, and a tab whose effect is
  // off is drawn dim. A category without it (the hole itself, the colours) is always there
  on?: (state: ParticleState) => boolean
  // What the pane says while it is off, and how to bring it back; a category switched by an ON/OFF in its bar
  // says that its changes wait for the switch
  off?: string
}

const SWITCHED = 'OFF · changes apply once it\'s back on'

// The rail's runs, set apart by a rule: the page, the field, the holes and what moves round them, the sky
// behind, and the image as a whole
export const SETTINGS_CATEGORY_RUNS: readonly (readonly SettingsCategory[])[] = [
  [
    { id: 'presets', title: 'Presets', icon: BookMarked, help: 'Every setting, saved in this browser' },
    { id: 'playback', title: 'Playback', icon: Gauge, help: 'Motion and the frame rate', on: state => !state.isPaused, off: 'PAUSED · Scene Motion is off' },
    { id: 'three-d', title: '3D View', icon: Rotate3d, help: 'Drag the scene or use arrows to circle', on: state => state.threeD, off: SWITCHED }
  ],
  [
    { id: 'particles', title: 'Particles', icon: Sparkles, help: 'The field that flies at you', on: state => state.fieldEnabled, off: SWITCHED },
    { id: 'shape', title: 'Shape', icon: Shapes, help: 'Particles gather into words or a picture', on: state => state.shape > 0, off: 'OFF · raise Shape to gather the field' },
    { id: 'lighting', title: 'Particle Lighting', icon: Lightbulb, help: 'How bright each particle shines' },
    { id: 'colors', title: 'Colors', icon: Palette, help: 'Swatch: color · bar: how often · eye: hide' }
  ],
  [
    { id: 'black-hole', title: 'Black Hole', icon: Eclipse, help: 'The hole, its spin, its pull and its place' },
    { id: 'companion', title: 'Second Black Hole', icon: Blend, help: 'A second hole in orbit, and the merger', on: state => state.companionSize > 0, off: 'OFF · raise Size to bring it in' },
    { id: 'photon-ring', title: 'Photon Ring', icon: Torus, help: 'The thin ring of light round the shadow', on: state => state.ringEnabled, off: SWITCHED },
    { id: 'lensing', title: 'Gravitational Lensing', icon: Aperture, help: 'How the hole bends the light behind it', on: state => state.lensingEnabled, off: SWITCHED },
    { id: 'orbiting-stars', title: 'Orbiting Stars', icon: Orbit, help: 'Stars on orbits round the hole', on: state => state.orbitCount > 0, off: 'OFF · raise Count to add stars' },
    { id: 'flows', title: 'Flows', icon: Wind, help: 'Bands of matter sent round the hole', on: state => FLOW_KEYS.some(keys => state[keys.brightness] > 0), off: 'OFF · raise Flow A, B or C' }
  ],
  [
    {
      id: 'space-grid',
      title: 'Space Grid',
      icon: Grid3x3,
      help: 'The sheet, the lattice and grids of space',
      on: state => state.gridSheet > 0 || state.gridLattice > 0 || state.gridSky > 0 || state.gridHorizon > 0,
      off: 'OFF · raise Sheet, Lattice or a grid'
    },
    { id: 'stars', title: 'Background Stars', icon: Star, help: 'The stars far behind the hole', on: state => state.starsBrightness > 0, off: 'OFF · raise Brightness to show them' },
    { id: 'nebula', title: 'Nebula', icon: Cloud, help: 'Glowing clouds behind the stars', on: state => state.nebula > 0, off: 'OFF · raise Brightness to show it' },
    { id: 'web', title: 'Cosmic Web', icon: Network, help: 'Galaxies strung along filaments', on: state => state.cosmicWeb > 0, off: 'OFF · raise Brightness to show it' },
    { id: 'plasma', title: 'Primordial Plasma', icon: Flame, help: 'The young universe glowing beyond it all', on: state => state.plasma > 0, off: 'OFF · raise Brightness to show it' }
  ],
  [
    { id: 'bloom', title: 'Bloom', icon: Sun, help: 'Glow round whatever is bright', on: state => state.bloom > 0, off: 'OFF · raise Bloom to show it' }
  ]
]

export const SETTINGS_CATEGORIES: readonly SettingsCategory[] = SETTINGS_CATEGORY_RUNS.flat()

export function settingsCategory (id: string) {
  const category = SETTINGS_CATEGORIES.find(entry => entry.id === id)
  if (!category) throw new Error(`No settings category ${id}`)
  return category
}

// The ids the rail and its panels share, so a tab names the panel it shows and the panel the tab
export const categoryTabId = (id: string) => `settings-tab-${id}`
export const categoryPanelId = (id: string) => `settings-panel-${id}`
