// What the scene's lengths, masses and times are in life, by the mass of the hole (Black Hole Mass): the numbers measure()
// gives, and the words the panel, describe and a film's captions say beside a value in the hole's radii. units.ts turns
// the mass into kilometres and seconds (lifeSize); here is whose mass or size it is, and how it is said.
//
// The scene's laws have no length of their own: all of them count in r_s and r_s / c, so the same picture is a hole of ten
// suns and one of ten billion, and only the kilometres and the seconds differ. So the mass moves nothing drawn, and what
// has a pace or a size of its own keeps it, each for its reason:
// - a neutron star (its beams' light cylinder and height, its equator's speed) stays 1.4 suns, nature's only mass for one
//   (PULSAR_SUNS). Where it stands in the hole's place the scene's measures are by its mass, not by the hole's;
// - the real Earth is drawn by its own kilometres, and where the camera flies round it, or no hole is, the measures are by its row: its
//   Radius is 6371 km, its Mass the Earth's, and the seconds are its flight's (earthClock of earth.ts);
// - a near star's turn (days a second), a galaxy's years a second and size, a cluster's age and a blast's days are told in
//   life's own units already, at a pace the picture picks: by the hole's mass a turn of the Sun would last a scene's hours
//   or its microseconds, and a galaxy would be a million million holes wide.
//
// A hole counts whole here: as large as it is once formed (Black Hole Formed) and before a merger grew it. No frame reads this.
import { earthClock } from './earth'
import type { SimulationSettings } from './simulation_presets'
import { bodyInStead, flownEarth, readStarSystem, type SystemBody, type SystemKey, type SystemUnit } from './star_system'
import { EARTH_GM, EARTH_KM, LIGHT_KM_S, LIGHT_SPEED, PULSAR_SUNS, SHADOW_RADII, SUN_GM, lifeSize, lifeSizeBy } from './units'

/** Whose measure it is, and the scene's units in life's */
export interface Life {
  of: 'hole' | 'neutron star' | 'Earth'
  // The mass of what stands at the centre, in suns, and of a unit of mass of the list of bodies: 0 where that is no share
  // of it (a real Earth of the Mass 0)
  suns: number
  unitSuns: number
  // The kilometres of a Schwarzschild radius, and the seconds light takes over it
  km: number
  crossing: number
  // The seconds of life that pass in a second of the scene
  pace: number
}

type Weighed = Pick<SimulationSettings, 'blackHoleMass' | 'blackHoleSize' | 'blackHoleFormed' | 'companionSize' | 'gridLatticeUnit' | 'starSystem' | 'systemSpeed' | 'earthFlight' | 'earthTime'>

/** The scene's units in life's as its settings stand. With no hole they are those of the hole Lattice Unit, No Hole stands for. */
export function lifeOf (state: Weighed): Life {
  const holed = state.blackHoleSize > 0
  const row = flownEarth(state)
  if (row >= 0 && (state.earthFlight > 0 || !holed)) {
    const body = readStarSystem(state.starSystem)[row]
    const { km, seconds } = lifeSizeBy(EARTH_KM, Math.max(body.radius, 1e-6) * SHADOW_RADII)
    const suns = EARTH_GM / SUN_GM
    return { of: 'Earth', suns, unitSuns: body.mass > 0 ? suns / body.mass : 0, km, crossing: seconds, pace: earthClock(state, body) }
  }
  const star = holed && state.blackHoleFormed > 0 && bodyInStead(state.starSystem, 'main')?.face === 'neutron'
  const suns = star ? PULSAR_SUNS : state.blackHoleMass
  const { km, seconds } = lifeSize(suns)
  // The scene's seconds light takes over a Schwarzschild radius: both are shares of the frame's short side
  const crossed = (holed ? state.blackHoleSize / 100 : state.gridLatticeUnit) / SHADOW_RADII / LIGHT_SPEED
  return { of: star ? 'neutron star' : 'hole', suns, unitSuns: suns, km, crossing: seconds, pace: seconds / crossed }
}

// ---- In words ----

// A light year and the Earth's mass, in the units they are said beside
const LIGHT_YEAR_KM = LIGHT_KM_S * 86400 * 365.25
const EARTH_SUNS = EARTH_GM / SUN_GM
/** The words and the letters of a great number, the greatest first */
export const SCALES = [[1e12, 'trillion', 'T'], [1e9, 'billion', 'B'], [1e6, 'million', 'M']] as const

// Three figures of a number, and its thousands set apart from five on, as a row writes them
function figures (value: number) {
  const short = Number(value.toPrecision(3))
  if (short > 0 && short < 0.001) return short.toExponential().replace('e-', ' × 10^-').replace(/^1 × /, '')
  return Math.abs(short) < 10000 ? String(short) : short.toLocaleString('en-US')
}

/** A number to three figures, by the million from a million on: "4.3 million" */
export function amount (value: number) {
  // What three figures round up to the next scale is said in it
  const [scale, name] = SCALES.find(([least]) => Number(value.toPrecision(3)) >= least) ?? [1, '']
  return name === '' ? figures(value) : `${figures(value / scale)} ${name}`
}

/** The same with the scale by its letter, for a row's narrow place: "4.3M" */
const short = (value: number) => {
  const scale = SCALES.find(([least]) => Number(value.toPrecision(3)) >= least)
  return scale ? `${figures(value / scale[0])}${scale[2]}` : figures(value)
}
/** A mass in suns as a row writes it: "1.4 suns", "4.3M suns" */
export const sunsShort = (suns: number) => `${short(suns)} ${suns === 1 ? 'sun' : 'suns'}`

/** A mass in suns: "1.4 suns", "4.3 million suns" */
export const sunsText = (suns: number) => `${amount(suns)} ${suns === 1 ? 'sun' : 'suns'}`

/** A mass in suns, or in Earths where it is a world's: "10 Earths" */
export const massText = (suns: number) => suns >= 0.01 ? sunsText(suns) : `${amount(suns / EARTH_SUNS)} ${figures(suns / EARTH_SUNS) === '1' ? 'Earth' : 'Earths'}`

/** A length given in kilometres: "850 m", "33 million km", "4.2 light years" */
export function lengthText (km: number) {
  const long = Math.abs(km)
  if (long >= 0.1 * LIGHT_YEAR_KM) return `${amount(long / LIGHT_YEAR_KM)} light years`
  if (long >= 1) return `${amount(long)} km`
  return long >= 0.001 ? `${figures(long * 1e3)} m` : `${figures(long * 1e6)} mm`
}

const TIMES = [[2 * 365.25 * 86400, 365.25 * 86400, 'years'], [2 * 86400, 86400, 'days'], [2 * 3600, 3600, 'h'], [120, 60, 'min'], [1, 1, 's'], [1e-3, 1e-3, 'ms']] as const

/** A time given in seconds: "3.8 ms", "28 min", "2.1 years" */
export function timeText (seconds: number) {
  const [, unit, name] = TIMES.find(([least]) => seconds >= least) ?? [0, 1e-6, 'µs']
  return `${amount(seconds / unit)} ${name}`
}

// The settings whose radii are another body's, not the hole's
const OTHERS_RADII: ReadonlySet<string> = new Set(['neutronBeamReach', 'donorDiscInner'])
const KEYED = { shadowKm: lengthText, lifePace: timeText } as const

/** What `value` of the setting `key`, whose spec counts it in `unit`, is in life; undefined where it is no length, mass or speed of the hole's */
export function settingLife (key: string, unit: string, value: number, life: Life): string | undefined {
  if (OTHERS_RADII.has(key) || !Number.isFinite(value)) return undefined
  switch (unit) {
  case 'radii': return value === 0 ? undefined : lengthText(value * SHADOW_RADII * life.km)
  case 'rs': return value === 0 ? undefined : lengthText(value * life.km)
  case 'rsPower': return lengthText(10 ** value * life.km)
  case 'massPower': return massText(10 ** value * life.suns)
  case 'metres': return lengthText(10 ** value / 1000)
    // Round the Earth light goes as fast as its row's Mass asks, mostly slower than life's (earth.ts), so a share of it is no speed of life
  case 'lightSpeeds': return life.of === 'Earth' || value === 0 ? undefined : `${amount(Math.abs(value) * LIGHT_KM_S)} km/s`
  default: return undefined
  }
}

const LIFE_UNITS: ReadonlySet<string> = new Set(['radii', 'rs', 'rsPower', 'massPower', 'suns', 'metres', 'lightSpeeds'])

/** Whether a setting's value has words in life (settingLife), whatever it is */
export const hasLife = (key: string, unit: string | undefined) => key in KEYED || (unit !== undefined && LIFE_UNITS.has(unit) && !OTHERS_RADII.has(key))

/** The same for a number a film reads (LIFE_READINGS) or a setting, in a caption: a value of nothing is "0 km" there */
export const readingLife = (key: string, unit: string | undefined, value: number, life: Life) =>
  key in KEYED ? KEYED[key as keyof typeof KEYED](value) : unit === 'suns' ? sunsText(value) : settingLife(key, unit ?? '', value, life) ?? (unit === 'lightSpeeds' ? '0 km/s' : '0 km')

/** The numbers of life a film's caption or shape reads by name: the kilometres of the shadow's radius, the seconds of life in one of the scene's */
export const LIFE_READINGS = ['shadowKm', 'lifePace'] as const

export function lifeReading (key: typeof LIFE_READINGS[number], state: Weighed) {
  const life = lifeOf(state)
  return key === 'shadowKm' ? life.km * SHADOW_RADII : life.pace
}

/** The scene's own measures: in a line, "1 r = 33 million km · 1 s here = 27.5 min", and in a sentence */
export function lifeLine (life: Life) {
  const wide = lengthText(life.km * SHADOW_RADII)
  const time = life.pace > 0 ? timeText(life.pace) : 'no time'
  return {
    line: `1 r = ${wide} · 1 s here = ${time}`,
    says: `In life 1 r${life.of === 'Earth' ? '' : ', the radius of the shadow,'} is ${wide}. A second of the scene is ${time}`
  }
}

/** What a number of a body of the list is in life, by its field's unit; undefined where it has no other measure or is not read */
export function bodyFieldLife (body: SystemBody, key: SystemKey, unit: SystemUnit, life: Life): string | undefined {
  const value = body[key]
  if (typeof value !== 'number' || value === 0) return undefined
  if (key === 'mass') return body.stead !== 'orbit' || life.unitSuns === 0 ? undefined : massText(value * life.unitSuns)
  if (unit !== 'radii' || (key === 'closest' && body.stead !== 'orbit')) return undefined
  return lengthText(value * SHADOW_RADII * life.km)
}

/** A body in a line: "1.29 million suns · radius 11.5 million km · closest 198 million km". In a hole's stead it has the hole's mass. */
export function bodyLife (body: SystemBody, life: Life, second = 0) {
  const share = body.stead === 'main' ? 1 : body.stead === 'second' ? second : body.mass
  const parts = share > 0 && life.unitSuns > 0 ? [massText(share * life.unitSuns)] : []
  if (body.radius > 0) parts.push(`radius ${lengthText(body.radius * SHADOW_RADII * life.km)}`)
  if (body.stead === 'orbit') parts.push(`closest ${lengthText(body.closest * SHADOW_RADII * life.km)}`)
  return parts.join(' · ')
}
