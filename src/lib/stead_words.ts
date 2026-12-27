// What stands at the main hole's place, as the interface names it: a hint, a menu, a button and a handle say what the
// viewer sees there, and none of them names a hole where a planet, a star or the Earth stands, or nothing does
import type { SimulationSettings } from './simulation_presets'

// What the hand takes hold of there, as the scene draws it: the hole, or a planet or a neutron star in its stead; ''
// where there is none of them to take
export type Stead = 'hole' | 'planet' | 'star' | ''

type Standing = Pick<SimulationSettings, 'blackHoleSize' | 'planet' | 'neutronStar' | 'earth' | 'sun'>
type Circled = Standing & Pick<SimulationSettings, 'earthPlace'>

/** The real Earth takes the hole's stead whatever its size (layStead of hole_stead.ts) */
export const steadOf = ({ blackHoleSize, planet, neutronStar, earth }: Standing): Stead =>
  blackHoleSize <= 0 || earth > 0 ? '' : planet > 0 ? 'planet' : neutronStar > 0 ? 'star' : 'hole'

/** What stands there, to go after "the": the Earth and a near star too, which the hand cannot take; '' where nothing does */
export const nameOf = (state: Standing) => steadOf(state) || (state.earth > 0 ? 'Earth' : state.sun > 0 ? 'star' : '')

/** What moves with the hole's place, to go after "the": what stands there, or the whole scene (a cluster, a galaxy) */
export const placedOf = (state: Standing) => nameOf(state) || 'scene'

/** The same where a line says no more than its name */
export function fullNameOf (state: Standing) {
  const name = placedOf(state)
  return name === 'hole' ? 'black hole' : name === 'star' && state.sun <= 0 ? 'neutron star' : name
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
  return 'raise Black Hole Size'
}
