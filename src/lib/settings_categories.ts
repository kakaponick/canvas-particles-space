import {
  Aperture, Atom, AudioWaveform, Blend, BookMarked, Camera, Cloud, DraftingCompass, Earth, Eclipse, Film, Flame, Gauge, Grid3x3, Lightbulb,
  Network, Orbit, Palette, Rotate3d, Shapes, Sparkle, Sparkles, Star, Sun, Torus, Type, Wind, Zap, type LucideIcon
} from 'lucide-react'
import { isGraded } from './grade'
import type { ParticleState } from '../store/particle_store'
import { FLOW_KEYS } from './flows'
import type { SettingsCategoryId } from './simulation_specs'

// One category of settings: a row of its family's menu in the bar (deck/bar.tsx) and the SettingsSection of the
// same id that it shows. The ids are SETTINGS_CATEGORY_IDS (simulation_specs.ts), which every spec names its
// category by: a new category is an id there and its line here
export interface SettingsCategory {
  id: SettingsCategoryId
  title: string
  icon: LucideIcon
  // What the whole category is for: in its tab's context menu (hint_menu.tsx), and read with the tab
  help?: string
  // Whether the category's effect draws anything now; its tab says so with a dot, and a tab whose effect is
  // off is drawn dim. A category without it (the hole itself, the particles' lighting) is always there
  on?: (state: ParticleState) => boolean
  // What the pane says while it is off, and how to bring it back; a category switched by an ON/OFF in its bar
  // says that its changes wait for the switch; one that is off for more than one reason says which
  off?: string | ((state: ParticleState) => string)
}

// A note is one line of the pane: at most 35 characters (the audit holds it)
const SWITCHED = 'OFF · changes wait for the switch'

// The rail's runs, set apart by a rule: the page and its camera, the field, the body at the centre and what
// moves round it, what plays out there on a clock a film moves, the diagrams of space drawn round it, the sky
// behind, and the image as a whole. A category
// is one thing of the scene with one state of its own: a setting sits in the category of the thing it
// changes, and a thing that is on or off by itself (a star in the hole's stead, the light on the sheet) is a
// category, not a group of another's (CLAUDE.md, UX)
export const SETTINGS_CATEGORY_RUNS: readonly (readonly SettingsCategory[])[] = [
  [
    { id: 'presets', title: 'Presets', icon: BookMarked, help: 'Every setting, saved in this browser' },
    { id: 'playback', title: 'Playback', icon: Gauge, help: 'Motion and the frame rate', on: state => !state.isPaused, off: 'PAUSED · Scene Motion is off' },
    { id: 'camera', title: 'Camera', icon: Camera, help: 'Zoom and pan of the picture, its scale' },
    { id: 'three-d', title: '3D View', icon: Rotate3d, help: 'Drag the scene or use arrows to circle', on: state => state.threeD, off: SWITCHED }
  ],
  [
    { id: 'particles', title: 'Particles', icon: Sparkles, help: 'The field that flies at you, its colors', on: state => state.fieldEnabled, off: SWITCHED },
    { id: 'shape', title: 'Shape', icon: Shapes, help: 'Particles gather into words or a picture', on: state => state.shape > 0, off: 'OFF · raise Shape to gather it' },
    { id: 'lighting', title: 'Particle Lighting', icon: Lightbulb, help: 'How each particle shines and shifts color' }
  ],
  [
    { id: 'black-hole', title: 'Black Hole', icon: Eclipse, help: 'The hole, its spin, its pull and its place' },
    { id: 'neutron-star', title: 'Neutron Star', icon: Atom, help: 'A hot, magnetised star in the hole\'s stead', on: state => state.neutronStar > 0 || state.neutronSurface > 0, off: 'OFF · raise Neutron Star to draw it' },
    { id: 'planet', title: 'Planet', icon: Earth, help: 'A mapped world in the hole\'s stead', on: state => state.planet > 0, off: 'OFF · raise Planet to show it' },
    { id: 'companion', title: 'Second Black Hole', icon: Blend, help: 'A second hole in orbit, and the merger', on: state => state.companionSize > 0, off: 'OFF · raise Size to bring it in' },
    { id: 'photon-ring', title: 'Photon Ring', icon: Torus, help: 'The thin ring of light round the shadow', on: state => state.ringEnabled, off: SWITCHED },
    { id: 'lensing', title: 'Gravitational Lensing', icon: Aperture, help: 'How the hole bends the light behind it', on: state => state.lensingEnabled, off: SWITCHED },
    { id: 'orbiting-stars', title: 'Orbiting Stars', icon: Orbit, help: 'Stars on orbits round the hole', on: state => state.orbitCount > 0, off: 'OFF · raise Count to add stars' },
    { id: 'flows', title: 'Flows', icon: Wind, help: 'Bands of matter sent round the hole', on: state => FLOW_KEYS.some(keys => state[keys.brightness] > 0), off: 'OFF · raise Flow A, B or C' }
  ],
  [
    { id: 'supernova', title: 'Supernova', icon: Sparkle, help: 'A star explodes at the hole, on a clock', on: state => state.blast > 0 || state.star > 0, off: 'OFF · raise Blast Clock or Star' },
    { id: 'ringdown', title: 'Ringdown', icon: AudioWaveform, help: 'The struck horizon wobbles and waves', on: state => state.ringing > 0, off: 'OFF · raise Clock to strike it' },
    { id: 'title', title: 'Title', icon: Type, help: 'Words in space that the hole can take', on: state => state.title > 0 && state.titleLeave < 1, off: 'OFF · raise Title to bring it in' }
  ],
  [
    {
      id: 'space-grid',
      title: 'Space Grid',
      icon: Grid3x3,
      help: 'The sheet, the lattice and grids of space',
      // The particles on the sheet are drawn with its lines off too
      on: state => state.gridSheet > 0 || state.gridLattice > 0 || state.gridSky > 0 || state.gridHorizon > 0 || state.gridRide > 0,
      off: 'OFF · raise Sheet, Lattice, a grid'
    },
    {
      id: 'sheet-light',
      title: 'Sheet Light',
      icon: Zap,
      help: 'Light on the sheet: flash, photons, beams',
      // The holes' light and the flash light the sheet's own lines; the photons and the beams are drawn without them
      on: state => (state.gridSheet > 0 && (state.gridLight > 0 || state.gridFront > 0)) || state.gridFrontPhotons > 0 || state.gridBeams > 0,
      off: state => state.gridSheet <= 0 && (state.gridLight > 0 || state.gridFront > 0)
        ? 'OFF · raise Sheet, Photons, Beams'
        : 'OFF · raise one of the lights'
    },
    {
      id: 'sheet-marks',
      title: 'Sheet Marks',
      icon: DraftingCompass,
      help: 'Light\'s path, axis, rings, field lines',
      on: state => state.lightPath > 0 || state.lightPathStraight > 0 || state.spinAxisLine > 0 || state.dragRings > 0 || (state.fieldLines > 0 && state.magnet > 0),
      off: 'OFF · raise one of its marks'
    }
  ],
  [
    { id: 'stars', title: 'Background Stars', icon: Star, help: 'The sky color and the stars far behind', on: state => state.starsBrightness > 0, off: 'OFF · raise Brightness to show them' },
    { id: 'nebula', title: 'Nebula', icon: Cloud, help: 'Glowing clouds behind the stars', on: state => state.nebula > 0, off: 'OFF · raise Brightness to show it' },
    { id: 'web', title: 'Cosmic Web', icon: Network, help: 'Galaxies strung along filaments', on: state => state.cosmicWeb > 0, off: 'OFF · raise Brightness to show it' },
    { id: 'plasma', title: 'Primordial Plasma', icon: Flame, help: 'The young universe glowing beyond it all', on: state => state.plasma > 0, off: 'OFF · raise Brightness to show it' }
  ],
  [
    { id: 'bloom', title: 'Bloom', icon: Sun, help: 'Glow round whatever is bright', on: state => state.bloom > 0, off: 'OFF · raise Bloom to show it' },
    { id: 'grade', title: 'Grade', icon: Palette, help: 'Light and colour of the whole picture', on: isGraded, off: 'NEUTRAL · move a slider to grade' },
    { id: 'film', title: 'Film Look', icon: Film, help: 'Letterbox, vignette, grain and fringe', on: state => state.letterbox > 0 || state.vignette > 0 || state.filmGrain > 0 || state.lensFringe > 0, off: 'OFF · raise one of its effects' }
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
