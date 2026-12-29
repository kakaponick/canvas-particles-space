import {
  Aperture, Atom, AudioWaveform, Blend, BookMarked, Camera, ChartScatter, Cloud, Disc3, DraftingCompass, Droplet, Earth, Eclipse, Film, Flame, Focus, Gauge, Grid3x3, Lightbulb, Merge,
  Network, Orbit, Palette, Satellite, Shapes, Sparkle, Sparkles, Star, Sun, SunDim, SunMoon, Torus, Type, Wind, Zap, type LucideIcon
} from 'lucide-react'
import { isGraded } from './grade'
import type { ParticleState } from '../store/particle_store'
import { FLOW_KEYS } from './flows'
import type { SettingsCategoryId, SimulationSliderKey, SimulationSwitchKey, SimulationSystemKey } from './simulation_specs'
import { lobeShare } from './donor'
import { EARTH_MATTER_MASS } from './earth'
import { SYSTEM_MOST, bodyInStead, hasFace, readStarSystem, starSystemText, writeStarSystem, type SystemBody, type SystemFace } from './star_system'

// One category of settings: a row of its family's menu in the bar (deck/bar.tsx) and the SettingsSection of the
// same id that it shows. The ids are SETTINGS_CATEGORY_IDS (simulation_specs.ts), which every spec names its
// category by: a new category is an id there and its line here
export interface SettingsCategory {
  id: SettingsCategoryId
  title: string
  icon: LucideIcon
  // The first of a group within its family: a rule stands over its row of the menu (the hole and its light, the
  // system's bodies, the matter that goes round)
  apart?: true
  // What the whole category is for: in its tab's context menu (hint_menu.tsx), and read with the tab
  help?: string
  // Whether the category's effect draws anything now; its tab says so with a dot, and a tab whose effect is
  // off is drawn dim. A category without it (the hole itself, the particles' lighting) is always there
  on?: (state: ParticleState) => boolean
  // What the first line of a category with no switch says while it draws nothing, its state and why, in
  // place of what it is: one line of the pane, at most 35 characters (the audit holds it). A category with a
  // switch says its state by the switch, which stands on that line, and keeps the line for what it is
  off?: string
  // What its switch, in its card's head and beside its name in the bar's menu, turns: a switch of the scene's
  // own, or the strength that brings the effect in, with the value the switch brings it in at (where the
  // strength is a multiple of nature's, 1, the real thing; a size, a count or a share, the one the presets and
  // the guides draw; a clock, a moment just after its event). A category drawn by more than one strength names
  // the others in `also`: its switch takes them all out and brings back those that stood. `with` is what the
  // effect cannot draw without, set as the switch brings it in where it holds it back. Only a category that
  // is never off (the hole, the camera) and one that is no on and off (a neutral grade, a paused scene) has none
  turn?: SimulationSwitchKey | CategoryStrength | CategoryList | CategoryFace
}

export interface CategoryStrength {
  key: SimulationSliderKey
  on: number
  also?: readonly SimulationSliderKey[]
  with?: Partial<Record<SimulationSliderKey, number>>
}

// A category whose effect is a list: its switch empties it, and brings in the list `on` gives for the scene as it stands
export interface CategoryList {
  list: SimulationSystemKey
  on: (state: ParticleState) => string
}

// A category that is the look of the list's bodies with one face: its switch takes them out of the list and brings them back, or
// puts in the first (withFace). `inStead`: the strength of what gives way to the first body of an empty list, and comes back with the switch
export interface CategoryFace {
  face: SystemFace
  inStead?: SimulationSliderKey
}

// The first body of a face, by what the category's name says it is: a neutron star with its rim at 1.4 of its hole's shadow, a planet
// twice as wide as it, the real Earth one radius wide, as heavy as matter needs that falls to it (earth.ts), a star like the Sun, light for its size, so that its own mass bends nothing
const FACED: Partial<Record<Exclude<SystemFace, 'donor'>, Partial<SystemBody>>> = {
  neutron: { name: 'Neutron Star', radius: 1.14, mass: 0.5 },
  planet: { name: 'Earth', radius: 2, mass: 0.001 },
  sun: { name: 'Sun', radius: 3, mass: 0.01, heat: 5772 },
  earth: { name: 'Earth', radius: 1, mass: EARTH_MATTER_MASS }
}

/**
 * The list with a body of the face `face` put in: in the black hole's place where one is and nothing of the list stands
 * there, at the center where there is none and the list is empty, else round the center past the others; the same where it is full.
 * A near star goes round the center wherever a hole is, and so does the real Earth, which would have the hole's mass in its place.
 * A neighbour star goes round the center, large enough to feed what stands there
 */
export function withFace (state: ParticleState, face: SystemFace) {
  const bodies = readStarSystem(state.starSystem)
  if (face === 'donor') return withNeighbour(state, bodies)
  const own = FACED[face]
  if (!own || bodies.length >= SYSTEM_MOST) return state.starSystem
  const stands = face !== 'sun' && face !== 'earth' && state.blackHoleSize > 0 && !bodyInStead(state.starSystem, 'main')
  const name = freeName(bodies, own.name!)
  const orbit = orbitPast(state, bodies, 7)
  const alone = bodies.length === 0 && !(state.blackHoleSize > 0)
  return starSystemText([...readStarSystem(state.starSystem), { ...own, name, face, ...(stands ? { stead: 'main' } : alone ? { mass: face === 'neutron' ? 1 : own.mass } : { radius: face === 'neutron' ? 0.6 : 1, closest: +orbit.toFixed(1), tilt: 60 }) }])
}

function freeName (bodies: readonly SystemBody[], name: string) {
  let free = name
  for (let count = 2; bodies.some(body => body.name === free); count++) free = `${name} ${count}`
  return free
}

// The nearest orbit round the center past the others of the list and past two holes' own, from `least` on
function orbitPast (state: ParticleState, bodies: readonly SystemBody[], least: number) {
  const farthest = Math.max(0, ...bodies.filter(body => body.stead === 'orbit').map(({ closest, eccentricity }) => eccentricity < 1 ? closest * (1 + eccentricity) / (1 - eccentricity) : closest))
  return Math.min(Math.max(1.6 * farthest, state.companionSize > 0 ? 3 * state.companionDistance : 0, least), 1000)
}

// The list with a neighbour star in it that feeds what stands at the center, at 0.7 of its mass and with a fifth more Radius than its lobe:
// as far off as a whole turn stays before the camera, up to where its gas makes a wide disc: nearer than some 26 radii it falls straight in. With no hole it feeds the list's first body, or a hot star that comes with it
function withNeighbour (state: ParticleState, bodies: readonly SystemBody[]) {
  const holed = state.blackHoleSize > 0
  if (bodies.length + (holed || bodies.length > 0 ? 1 : 2) > SYSTEM_MOST) return state.starSystem
  const fed = holed || bodies.length > 0 ? bodies : readStarSystem(starSystemText([{ name: 'White Dwarf', mass: 1, radius: 0.5, heat: 20000 }]))
  const heavy = holed ? 1 + state.companionSize : fed[0].mass || 1
  const size = holed ? state.blackHoleSize : 100 * state.gridLatticeUnit
  const closest = +orbitPast(state, holed ? fed : fed.slice(1), Math.min(Math.max(40 / size, 5), 40)).toFixed(1)
  const neighbour = { name: freeName(fed, 'Neighbour'), face: 'donor', mass: +(0.7 * heavy).toFixed(3), closest, radius: +(1.2 * lobeShare(0.7) * closest).toFixed(1), tilt: 60, phase: -50, heat: 4100 }
  return starSystemText([...fed, neighbour])
}

/** The list without the bodies of a face; what went round one goes round the center */
export function withoutFace (written: string, face: SystemFace) {
  const bodies = readStarSystem(written)
  const gone = new Set(bodies.filter(body => body.face === face).map(body => body.name))
  return writeStarSystem(bodies.filter(body => !gone.has(body.name)).map(body => gone.has(body.round) ? { ...body, round: '' } : body))
}

// The system the switch starts with, on orbits that last: round the hole a star with a world of its own and a world close
// in; round two holes the star and its world, past the holes' own orbit; with no hole a star with two worlds, one of
// which has a moon. At the hole's default size those round one hole and round none stay in the frame
const ROUND_A_HOLE = starSystemText([
  { name: 'Sun', mass: 0.3, radius: 0.35, closest: 6, tilt: 60, heat: 5800 },
  { name: 'Earth', mass: 0.0015, radius: 0.1, round: 'Sun', closest: 0.7, tilt: 60, phase: 40, color: '#5b86b5' },
  { name: 'Mars', mass: 0.003, radius: 0.12, closest: 1.8, tilt: 60, phase: 150, color: '#b5694a' }
])
const roundAPair = (gap: number) => {
  const closest = +Math.min(Math.max(4 * gap, 6), 1000).toFixed(1)
  return starSystemText([
    { name: 'Sun', mass: 0.3, radius: 0.35, closest, tilt: 60, heat: 5800 },
    { name: 'Earth', mass: 0.0015, radius: 0.1, round: 'Sun', closest: +Math.max(0.09 * closest, 0.6).toFixed(2), tilt: 60, phase: 40, color: '#5b86b5' }
  ])
}
const ROUND_A_STAR = starSystemText([
  { name: 'Sun', mass: 1, radius: 0.8, heat: 5800 },
  { name: 'Earth', mass: 0.006, radius: 0.1, round: 'Sun', closest: 3.8, tilt: 60, color: '#5b86b5' },
  { name: 'Moon', mass: 0, radius: 0.03, round: 'Earth', closest: 0.16, tilt: 60, color: '#a8a49c' },
  { name: 'Mars', mass: 0.003, radius: 0.08, round: 'Sun', closest: 6.2, tilt: 60, phase: 138, color: '#b5694a' }
])
const starterOf = (state: ParticleState) => !(state.blackHoleSize > 0)
  ? ROUND_A_STAR
  : state.companionSize > 0 ? roundAPair(state.companionDistance) : ROUND_A_HOLE

// The rail's runs, set apart by a rule: the page and its camera, the field, the body at the centre and what
// moves round it, what plays out there on a clock a film moves, the diagrams of space drawn round it, the sky
// behind, and the image as a whole. A category
// is one thing of the scene with one state of its own: a setting sits in the category of the thing it
// changes, and a thing that is on or off by itself (the look of the neutron stars, the light on the sheet) is a
// category, not a group of another's (CLAUDE.md, UX)
export const SETTINGS_CATEGORY_RUNS: readonly (readonly SettingsCategory[])[] = [
  [
    { id: 'presets', title: 'Presets', icon: BookMarked, help: 'Ready-made scenes and the ones you saved' },
    { id: 'playback', title: 'Playback', icon: Gauge, help: 'Motion, frame rate and graphics', on: state => !state.isPaused, off: 'Paused · Scene Motion is off' },
    { id: 'camera', title: 'Camera', icon: Camera, help: 'Its place round the hole, zoom and pan' }
  ],
  [
    { id: 'particles', title: 'Particles', icon: Sparkles, help: 'The field that flies at you, its colors', on: state => state.fieldEnabled, turn: 'fieldEnabled' },
    { id: 'shape', title: 'Shape', icon: Shapes, help: 'Particles gather into words or a picture', on: state => state.shape > 0, turn: { key: 'shape', on: 1 } },
    { id: 'lighting', title: 'Particle Lighting', icon: Lightbulb, help: 'How each particle shines and shifts color' }
  ],
  [
    { id: 'black-hole', title: 'Black Hole', icon: Eclipse, help: 'The hole, its spin, its pull and its place' },
    { id: 'photon-ring', title: 'Photon Ring', icon: Torus, help: 'The thin ring of light round the shadow', on: state => state.ringEnabled, turn: 'ringEnabled' },
    { id: 'lensing', title: 'Gravitational Lensing', icon: Aperture, help: 'How the hole bends the light behind it', on: state => state.lensingEnabled, turn: 'lensingEnabled' },
    { id: 'free-lens', title: 'Free Lens', icon: Focus, help: 'An unseen mass that bends all behind it', on: state => state.freeLens > 0, turn: { key: 'freeLens', on: 1 } },
    { id: 'companion', title: 'Second Black Hole', icon: Blend, help: 'A second hole in orbit, and the merger', on: state => state.companionSize > 0, turn: { key: 'companionSize', on: 0.8 } },
    { id: 'star-system', apart: true, title: 'Star System', icon: SunMoon, help: 'Stars, planets and moons on their orbits', on: state => state.starSystem !== '', turn: { list: 'starSystem', on: starterOf } },
    { id: 'sun', title: 'Sun', icon: SunDim, help: 'The look of a star seen near: the Sun, a giant', on: state => hasFace(state.starSystem, 'sun'), turn: { face: 'sun' } },
    { id: 'planet', title: 'Planet', icon: Earth, help: 'The look of the system\'s mapped planets', on: state => hasFace(state.starSystem, 'planet'), turn: { face: 'planet' } },
    { id: 'earth', title: 'Earth', icon: Satellite, help: 'The look of the real Earth, and the flight', on: state => hasFace(state.starSystem, 'earth'), turn: { face: 'earth', inStead: 'blackHoleSize' } },
    { id: 'neutron-star', title: 'Neutron Star', icon: Atom, help: 'The look of the system\'s neutron stars', on: state => hasFace(state.starSystem, 'neutron'), turn: { face: 'neutron' } },
    { id: 'neighbour-star', title: 'Neighbour Star', icon: Droplet, help: 'A close star whose gas falls on another', on: state => hasFace(state.starSystem, 'donor'), turn: { face: 'donor' } },
    { id: 'orbiting-stars', apart: true, title: 'Orbiting Stars', icon: Orbit, help: 'Stars on orbits round the hole', on: state => state.orbitCount > 0, turn: { key: 'orbitCount', on: 8 } },
    { id: 'flows', title: 'Flows', icon: Wind, help: 'Bands of matter sent round the hole', on: state => FLOW_KEYS.some(keys => state[keys.brightness] > 0), turn: { key: FLOW_KEYS[0].brightness, on: 1, also: FLOW_KEYS.slice(1).map(keys => keys.brightness) } }
  ],
  [
    { id: 'supernova', title: 'Supernova', icon: Sparkle, help: 'A star explodes at the hole, on a clock', on: state => state.blast > 0 || state.star > 0 || state.dustVolume > 0, turn: { key: 'star', on: 1, also: ['blast', 'dustVolume'] } },
    { id: 'ringdown', title: 'Ringdown', icon: AudioWaveform, help: 'The struck horizon wobbles and waves', on: state => state.ringing > 0, turn: { key: 'ringing', on: 0.05 } },
    { id: 'title', title: 'Title', icon: Type, help: 'Animated words the hole bends and takes', on: state => state.title > 0 && state.titleLeave < 1, turn: { key: 'title', on: 1, with: { titleLeave: 0 } } }
  ],
  [
    {
      id: 'space-grid',
      title: 'Space Grid',
      icon: Grid3x3,
      help: 'The sheet, the lattice and grids of space',
      // The particles on the sheet are drawn with its lines off too
      on: state => state.gridSheet > 0 || state.gridLattice > 0 || state.gridSky > 0 || state.gridHorizon > 0 || state.gridRide > 0,
      turn: { key: 'gridSheet', on: 0.5, also: ['gridLattice', 'gridSky', 'gridHorizon', 'gridRide'] }
    },
    {
      id: 'sheet-light',
      title: 'Sheet Light',
      icon: Zap,
      help: 'Light on the sheet: flash, photons, beams',
      // The holes' light and the flash light the sheet's own lines; the photons and the beams are drawn without them
      on: state => (state.gridSheet > 0 && (state.gridLight > 0 || state.gridFront > 0)) || state.gridFrontPhotons > 0 || state.gridBeams > 0,
      // The holes' light falls on the sheet's lines: with no sheet the switch brings the sheet in too
      turn: { key: 'gridLight', on: 1, also: ['gridFront', 'gridFrontPhotons', 'gridBeams'], with: { gridSheet: 0.5 } }
    },
    {
      id: 'sheet-marks',
      title: 'Sheet Marks',
      icon: DraftingCompass,
      help: 'Light\'s path, axis, rings, field lines',
      on: state => state.lightPath > 0 || state.lightPathStraight > 0 || state.spinAxisLine > 0 || state.dragRings > 0 || (state.fieldLines > 0 && hasFace(state.starSystem, 'neutron')),
      turn: { key: 'lightPath', on: 1, also: ['lightPathStraight', 'spinAxisLine', 'dragRings', 'fieldLines'] }
    }
  ],
  [
    { id: 'stars', title: 'Background Stars', icon: Star, help: 'The sky color and the stars far behind', on: state => state.starsBrightness > 0, turn: { key: 'starsBrightness', on: 1 } },
    { id: 'nebula', title: 'Nebula', icon: Cloud, help: 'Clouds of gas and dust, lit by the stars inside them', on: state => state.nebula > 0, turn: { key: 'nebula', on: 1 } },
    { id: 'galaxy', title: 'Galaxy', icon: Disc3, help: 'A spiral galaxy: stars, gas and dust', on: state => state.galaxy > 0, turn: { key: 'galaxy', on: 1 } },
    { id: 'galaxies', title: 'Galaxies Meet', icon: Merge, help: 'The Milky Way and Andromeda, till they are one', on: state => state.meet > 0, turn: { key: 'meet', on: 1 } },
    { id: 'star-cluster', title: 'Star Cluster', icon: ChartScatter, help: 'A crowd of stars born together', on: state => state.cluster > 0, turn: { key: 'cluster', on: 1 } },
    { id: 'web', title: 'Cosmic Web', icon: Network, help: 'Galaxies strung along filaments', on: state => state.cosmicWeb > 0, turn: { key: 'cosmicWeb', on: 1 } },
    { id: 'plasma', title: 'Primordial Plasma', icon: Flame, help: 'The young universe glowing beyond it all', on: state => state.plasma > 0, turn: { key: 'plasma', on: 1 } }
  ],
  [
    { id: 'bloom', title: 'Bloom', icon: Sun, help: 'Glow round whatever is bright', on: state => state.bloom > 0, turn: { key: 'bloom', on: 1 } },
    { id: 'grade', title: 'Grade', icon: Palette, help: 'Light and color of the whole picture', on: isGraded, off: 'Neutral · move a slider to grade' },
    { id: 'film', title: 'Film Look', icon: Film, help: 'Letterbox, vignette, grain, fringe, noise', on: state => state.letterbox > 0 || state.vignette > 0 || state.filmGrain > 0 || state.lensFringe > 0 || state.photoNoise > 0 || state.photoFringe > 0, turn: { key: 'vignette', on: 0.3, also: ['letterbox', 'filmGrain', 'lensFringe', 'photoNoise', 'photoFringe'] } }
  ]
]

export const SETTINGS_CATEGORIES: readonly SettingsCategory[] = SETTINGS_CATEGORY_RUNS.flat()

export function settingsCategory (id: string) {
  const category = SETTINGS_CATEGORIES.find(entry => entry.id === id)
  if (!category) throw new Error(`No settings category ${id}`)
  return category
}

// The id a category's panel stands under in the page
export const categoryPanelId = (id: string) => `settings-panel-${id}`
