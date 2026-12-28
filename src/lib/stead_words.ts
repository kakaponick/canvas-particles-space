// What stands at the main hole's place, as the interface names it: a hint, a menu, a button and a handle say what the
// viewer sees there, and none of them names a hole where a planet, a star or the Earth stands, or nothing does
import type { SimulationSettings } from './simulation_presets'
import { bodyInStead, isWorld, readStarSystem, type SystemBody } from './star_system'

// What the hand takes hold of there, as the scene draws it: the hole, or a body of the list in its stead (its row
// says where it stands: Stands of star_system.ts); '' where there is none of them to take
export type Stead = 'hole' | 'body' | ''

// The body of the list in the main hole's stead, and what it is called: by its face, or by its heat
const bodyOf = (state: Pick<SimulationSettings, 'starSystem'>) => bodyInStead(state.starSystem, 'main')
const kindOf = (body: SystemBody) => isWorld(body) ? 'planet' : 'star'

type Standing = Pick<SimulationSettings,
  'blackHoleSize' | 'blackHoleFormed' | 'whiteHole' | 'earth' | 'sun' | 'blast' | 'star' | 'galaxy' | 'cluster' | 'starSystem'>
type Circled = Standing & Pick<SimulationSettings, 'earthPlace'>

/** The real Earth takes the hole's stead whatever its size (layStead of hole_stead.ts), and before Formed there is none */
export const steadOf = (state: Standing): Stead =>
  state.blackHoleSize <= 0 || state.blackHoleFormed <= 0 || state.earth > 0 ? '' : bodyOf(state) ? 'body' : 'hole'

/** The body of the list that stands at the centre: in the main hole's stead, or with no hole the first, which the others go round; null where none does */
export function centreBody (state: Pick<SimulationSettings, 'blackHoleSize' | 'blackHoleFormed' | 'earth' | 'starSystem'>) {
  if (state.starSystem === '' || state.earth > 0) return null
  return state.blackHoleSize > 0 && state.blackHoleFormed > 0 ? bodyOf(state) : readStarSystem(state.starSystem)[0]
}

/** What stands there, to go after "the": what the hand cannot take too; '' where nothing does */
export function nameOf (state: Standing) {
  if (state.earth > 0) return 'Earth'
  const stead = steadOf(state)
  if (stead === 'body') return kindOf(bodyOf(state)!)
  if (stead || state.sun > 0) return stead || 'star'
  if (state.blast > 0) return 'blast'
  if (state.star > 0) return 'star'
  if (state.galaxy > 0 || state.cluster > 0) return state.galaxy > 0 ? 'galaxy' : 'cluster'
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
export const circledOf = (state: Circled) => state.earth > 0 && state.earthPlace > 0 ? '' : nameOf(state)

/** What a turn of the camera does: "circle the planet" */
export function turnWords (state: Circled) {
  const circled = circledOf(state)
  return circled ? `circle the ${circled}` : state.earth > 0 ? 'look round' : 'turn the view'
}

/** Why there is no black hole, to go after a colon; '' where there is one */
export function whyNoHole (state: Standing) {
  const stead = steadOf(state)
  if (stead === 'hole') return ''
  if (stead || state.earth > 0) return `${stead ? `a ${fullNameOf(state)}` : 'the Earth'} is in its place`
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
 * from it. The real Earth stands under its camera, whatever the place
 */
export function placeMoves (state: Placed) {
  if (state.earth > 0) return false
  return nameOf(state) !== '' || state.orbitCount > 0 || state.flowA > 0 || state.flowB > 0 || state.flowC > 0 ||
    state.gridSheet > 0 || state.gridLattice > 0 || state.gridSky > 0 || state.skyCenter > 0 || (state.fieldEnabled && state.fieldAtHole > 0)
}
