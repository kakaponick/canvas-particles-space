// What stands at the main hole's place, as the interface names it: a hint, a menu, a button and a handle say what the
// viewer sees there, and none of them names a hole where a planet, a star or the Earth stands, or nothing does
import type { SimulationSettings } from './simulation_presets'
import { bodyInStead, flownEarth, isWorld, readStarSystem, type SystemBody } from './star_system'

// What the hand takes hold of there, as the scene draws it: the hole, or a body of the list in its stead (its row
// says where it stands: Stands of star_system.ts); '' where there is none of them to take
export type Stead = 'hole' | 'body' | ''

// The body of the list in the main hole's stead, and what it is called: by its face, or by its heat
const bodyOf = (state: Pick<SimulationSettings, 'starSystem'>) => bodyInStead(state.starSystem, 'main')
const kindOf = (body: SystemBody) => isWorld(body) ? 'planet' : 'star'

type Standing = Pick<SimulationSettings,
  'blackHoleSize' | 'blackHoleFormed' | 'companionSize' | 'whiteHole' | 'earthFlight' | 'blast' | 'star' | 'galaxy' | 'cluster' | 'meet' | 'starSystem'>
type Circled = Standing & Pick<SimulationSettings, 'earthPlace'>

/** Whether the camera flies round the real Earth (earth.ts), which holds the frame wherever the scene's centre stands */
export const fliesRound = (state: Pick<SimulationSettings, 'earthFlight' | 'starSystem' | 'blackHoleSize' | 'companionSize'>) => state.earthFlight > 0 && flownEarth(state) >= 0

/** Before Formed there is none, and round the Earth none is at hand */
export const steadOf = (state: Standing): Stead =>
  state.blackHoleSize <= 0 || state.blackHoleFormed <= 0 || fliesRound(state) ? '' : bodyOf(state) ? 'body' : 'hole'

/** The body of the list that stands at the centre: in the main hole's stead, or with no hole the first, which the others go round; null where none does */
export function centreBody (state: Pick<SimulationSettings, 'blackHoleSize' | 'blackHoleFormed' | 'companionSize' | 'earthFlight' | 'starSystem'>) {
  if (state.starSystem === '' || fliesRound(state)) return null
  return state.blackHoleSize > 0 && state.blackHoleFormed > 0 ? bodyOf(state) : readStarSystem(state.starSystem)[0]
}

/** What stands there, to go after "the": what the hand cannot take too; '' where nothing does */
export function nameOf (state: Standing) {
  if (fliesRound(state)) return 'Earth'
  const stead = steadOf(state)
  if (stead === 'body') return kindOf(bodyOf(state)!)
  if (stead) return stead
  if (state.blast > 0) return 'blast'
  if (state.star > 0) return 'star'
  if (state.galaxy > 0 || state.cluster > 0) return state.galaxy > 0 ? 'galaxy' : 'cluster'
  if (state.meet > 0) return 'pair of galaxies'
  const bodies = readStarSystem(state.starSystem)
  return bodies.length === 1 ? kindOf(bodies[0]) : bodies.length > 1 ? 'star system' : ''
}

/** What moves with the hole's place, to go after "the": what stands there, or the scene */
export const placedOf = (state: Standing) => nameOf(state) || 'scene'

/** The same where a line says no more than its name */
export function fullNameOf (state: Standing) {
  const name = placedOf(state)
  return name === 'hole' ? state.whiteHole > 0.5 ? 'white hole' : 'black hole' : steadOf(state) === 'body' && bodyOf(state)!.face === 'neutron' ? 'neutron star' : name
}

export const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1)

/** What the camera circles, to go after "the"; '' where it circles nothing seen: over a place of the Earth it turns its head */
export const circledOf = (state: Circled) => fliesRound(state) && state.earthPlace > 0 ? '' : nameOf(state)

/** What a turn of the camera does: "circle the planet" */
export function turnWords (state: Circled) {
  const circled = circledOf(state)
  return circled ? `circle the ${circled}` : fliesRound(state) ? 'look round' : 'turn the view'
}

/** Why there is no black hole, to go after a colon; '' where there is one */
export function whyNoHole (state: Standing) {
  const stead = steadOf(state)
  if (stead === 'hole') return ''
  if (fliesRound(state)) return 'the camera flies round the Earth'
  if (stead) return `a ${fullNameOf(state)} is in its place`
  return state.blackHoleSize > 0 ? 'raise Black Hole Formed' : 'raise Black Hole Size'
}

/** What is said where the hole's place moves nothing (placeMoves) */
export const NOTHING_PLACED = 'Nothing here moves with the pointer'
/** And where no particle flies, for a hand that would speed the flight up */
export const NOTHING_FLIES = 'No particles in flight to speed up'

type Placed = Standing & Pick<SimulationSettings,
  'orbitCount' | 'flowA' | 'flowB' | 'flowC' | 'gridSheet' | 'gridLattice' | 'gridSky' | 'fieldAtHole' | 'fieldEnabled' | 'skyCenter'>

/**
 * Whether the hole's place (Position X, Position Y) moves anything seen: what stands there, goes round it or is drawn
 * from it. A camera that flies round the real Earth has it before it, whatever the place
 */
export function placeMoves (state: Placed) {
  if (fliesRound(state)) return false
  return nameOf(state) !== '' || state.orbitCount > 0 || state.flowA > 0 || state.flowB > 0 || state.flowC > 0 ||
    state.gridSheet > 0 || state.gridLattice > 0 || state.gridSky > 0 || state.skyCenter > 0 || (state.fieldEnabled && state.fieldAtHole > 0)
}
