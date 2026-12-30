// Every numeric simulation setting: its name, range, step, unit and hint, the category of the panel it stands
// in, and what is known of it (nature's value, the settings it needs, the mode it works in); and name, hint
// and category of every colour, shape and text setting. The Settings panel builds its rows from here, the
// agent API (scene_api.ts) validates settings with it and tells it through describe (describe_settings.ts);
// what each setting means, at length, is in setting_descriptions.ts, which only the agent API loads.
import { BASE_SPEED_MAX, BASE_SPEED_MIN, BASE_SPEED_STEP } from './base_speed'
import { SWEPT_FASTEST } from './blast'
import { GRID_LINES_PER_SIDE } from './space_grid'
import { LATTICE_LINES_PER_SIDE } from './space_lattice'
import { FLOW_CAPACITY, FLOW_KEYS, FLOW_METRES_OFF, METRES_HIGHEST, METRES_LOWEST, createFlowState, type FlowColorKey, type FlowSharedKey, type FlowSliderKey } from './flows'
import { LONGEST_TRACE, MAX_ORBITERS } from './orbiters'
import { STAR_INDEX_MOST } from './tidal_debris'
import { LONGEST_RUN, MAX_PHOTONS } from './photons'
import { TITLE_ENTRANCES, TITLE_EXITS, TITLE_FONT_NAMES, TITLE_TEXT_MAX_LENGTH } from './title_life'
import { EARTH_CAMERAS, EARTH_CLOUDS, EARTH_LOWEST, EARTH_PLACES } from './earth'
import { sunsShort, sunsText } from './life_size'
import { COSMIC_KELVIN, GRANULE_LIFE_S, LIGHT_SPEED, REFERENCE_FPS, SUN_KM, lifeSize } from './units'

// The categories of the Settings panel by id, in the rail's order (settings_categories.ts gives each its name,
// its icon and its state): the thing of the scene a setting changes, and the pane its row stands in
export const SETTINGS_CATEGORY_IDS = [
  'presets', 'playback', 'camera', 'particles', 'shape', 'lighting', 'black-hole', 'photon-ring', 'lensing', 'free-lens', 'companion',
  'star-system', 'sun', 'planet', 'earth', 'neutron-star', 'neighbour-star', 'orbiting-stars', 'flows', 'supernova', 'ringdown', 'title', 'space-grid', 'sheet-light', 'sheet-marks',
  'stars', 'nebula', 'galaxy', 'galaxies', 'star-cluster', 'web', 'plasma', 'bloom', 'grade', 'film'
] as const

export type SettingsCategoryId = typeof SETTINGS_CATEGORY_IDS[number]

// What a setting's number counts, told to an agent in these words. The list is closed, and a unit is written
// one way wherever a value is shown (UNIT_FORMATS): a new unit is a line here and a line there
export const SETTING_UNITS = {
  radii: 'radii of the black hole\'s shadow (Black Hole Size), 2.6 Schwarzschild radii each; another body\'s own where the hint says so',
  rs: 'Schwarzschild radii, 2.6 of them to a radius of the shadow',
  px: 'CSS pixels on the screen',
  scene: 'scene units, the field\'s own length: a CSS pixel at the depth of the focal length, half the frame\'s long side',
  seconds: 'seconds',
  perSecond: 'a second: turns, shares or the hole\'s own time, as the hint says',
  perFrame: 'in a 60th of a second (a 60 Hz frame), the same at any frame rate',
  pxPerSecond: 'CSS pixels a second',
  pxPerFrame: 'CSS pixels in a 60th of a second, the same at any frame rate',
  deg: 'degrees',
  degPerSecond: 'degrees a second',
  rad: 'radians',
  radPerSecond: 'radians a second',
  share: 'a share of one, shown in percent',
  percent: 'percent of what the hint names (the frame\'s short side, Field Depth): 50 is 50%',
  times: 'a multiple of what the hint names; of nature\'s law, 1 is the real thing',
  solarPace: 'lives of a granule a second, shown as times the Sun\'s own pace: 1 is 480×, its eight minutes in a second',
  count: 'a whole number of things',
  stops: 'stops of exposure, each a doubling of the light',
  metres: 'a length in metres, as the power of ten it is',
  km: 'kilometres',
  kelvin: 'kelvin',
  gyr: 'billions of years',
  myr: 'millions of years',
  myrPerSecond: 'millions of years a second',
  kyr: 'thousands of years',
  kyrPerSecond: 'thousands of years a second',
  lightYears: 'thousands of light years',
  gauss: 'a magnetic field in gauss, as the power of ten it is',
  rsPower: 'a length in Schwarzschild radii of the main black hole, as the power of ten it is',
  massPower: 'a mass in the main black hole\'s masses, as the power of ten it is',
  suns: 'masses of the Sun',
  lightSpeeds: 'a share of the speed of light',
  em: 'ems of the title\'s type',
  cells: 'cells of the lattice',
  switch: 'a switch as a number, for a film\'s track: on from 0.5 up',
  choice: 'an option\'s place in their list',
  none: 'a bare number: a power, ratio or index'
} as const

export type SettingUnit = keyof typeof SETTING_UNITS

export interface SimulationSettingSpec {
  label: string
  // The value the scene starts at: the store's (particle_store.ts) and the Default preset's
  default: number
  min: number
  max: number
  step: number
  // What the number counts, and how many digits of it are shown after the point
  unit: SettingUnit
  digits: number
  // The value as the panel shows it and a screen reader says it: made from the unit and the digits, so one
  // unit has one spelling, but for the few values shown as a word ('off', 'focal')
  format: (value: number) => string
  // How a screen reader says it instead, where the shown form leans on a sign (10^27.30 m)
  speak?: (value: number) => string
  // One line under the slider in the panel (at most 42 characters): what it changes
  hint: string
  // The name screen readers use where the short visible label leans on its section ("Brightness")
  spokenName?: string
  // How the panel's slider spreads the range along its track: the value at a share p of the track is
  // min + (max - min) * p^curve, so a range spanning decades keeps room for its low end; a range that crosses
  // zero is spread so from zero each way, zero standing where an even track puts it; 'log' gives every power of
  // ten the same room, and the hand sets three figures. Absent, the track is
  // even. Only the panel reads it: the value is the same number, on the same step, everywhere else
  curve?: number | 'log'
  // A choice: the value is the place of one of these in the list, shown and said by its name; the agent API
  // and a film take the name too
  options?: readonly string[]
  // The category of the Settings panel its row stands in (the audit holds the two together)
  category: SettingsCategoryId
  // Nature's value, on the slider's own grid, where a law gives one: the Schwarzschild geodesic's term at 1,
  // Newton's falloff at 2; where nature's value lies past the slider's end and the picture stops changing
  // before that end, the end (Gravity Reach's 200, for gravity with no edge). 'none' for a knob that stands
  // in for something nature gives no value to (a diagram's depth, a stand-in's strength). Absent for what is
  // the picture's own (a width in pixels, a title's curve, the camera's place) and for what nobody has
  // settled yet. The Nature preset (preset_store.ts) is every number here over the defaults
  real?: number | 'none'
  // Nature's value where the hole's mass fixes it, by that mass in suns; `real` is then its value at the default
  // mass, and describe gives the one at the mass that stands (realAt)
  realBy?: (suns: number) => number
  // The settings this one needs to act: while any entry of the list fails, changing it changes nothing. An
  // entry is a key that must be on (true, a number other than 0, text that is not empty), '!key' for one
  // that must be off, 'key<1' for a number that must stand below that, 'starSystem=neutron' for a list of bodies one of which has
  // that face, or 'a|b' for either (readGate)
  gate?: readonly string[]
}

// One key of a gate's entry and what opens it: on, or off, or a number under `below`, or a list of bodies with a `face`
export interface GatePart {
  key: string
  on: boolean
  below?: number
  face?: string
}

// A gate's entry as the keys either of which opens it
export function readGate (entry: string): GatePart[] {
  return entry.split('|').map(name => {
    const [list, face] = name.split('=')
    if (face !== undefined) return { key: list, on: true, face }
    const [key, below] = name.split('<')
    if (below !== undefined) return { key, on: true, below: Number(below) }
    return key.startsWith('!') ? { key: key.slice(1), on: false } : { key, on: true }
  })
}

// A number at so many digits, with no minus before a zero, and its thousands set apart from five figures
// on, where the eye no longer counts them
function fix (value: number, digits: number) {
  const text = value.toFixed(digits)
  if (Number(text) === 0) return (0).toFixed(digits)
  return Math.abs(value) < 10000 ? text : value.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}

const whole = (value: number) => Math.round(value).toLocaleString('en-US')

// A power of ten's exponent, to so many digits and no zero carried past its last: 10^0, 10^13.5
const power = (value: number, digits: number) => String(Number(fix(value, digits).replace(/,/g, '')))

// How each unit is written: the one place a unit's sign is spelled
const UNIT_FORMATS: Record<SettingUnit, (value: number, digits: number) => string> = {
  radii: (value, digits) => `${fix(value, digits)} r`,
  rs: (value, digits) => `${fix(value, digits)} rs`,
  px: (value, digits) => `${fix(value, digits)} px`,
  scene: value => `${whole(value)} u`,
  seconds: (value, digits) => `${fix(value, digits)} s`,
  perSecond: (value, digits) => `${fix(value, digits)} /s`,
  perFrame: (value, digits) => `${fix(value, digits)} /f`,
  pxPerSecond: (value, digits) => `${fix(value, digits)} px/s`,
  pxPerFrame: (value, digits) => `${fix(value, digits)} px/f`,
  deg: (value, digits) => `${fix(value, digits)}°`,
  degPerSecond: (value, digits) => `${fix(value, digits)} °/s`,
  rad: (value, digits) => `${fix(value, digits)} rad`,
  radPerSecond: (value, digits) => `${fix(value, digits)} rad/s`,
  share: (value, digits) => `${fix(value * 100, digits)}%`,
  percent: (value, digits) => `${fix(value, digits)}%`,
  times: (value, digits) => `${fix(value, digits)}×`,
  // A tenth shows under ten alone, where a second beside life is told apart
  solarPace: value => `${fix(value * GRANULE_LIFE_S, value * GRANULE_LIFE_S < 9.95 ? 1 : 0)}×`,
  count: whole,
  // With the sign: each stop is a doubling of the light
  stops: (value, digits) => `${value > 0 ? '+' : ''}${fix(value, digits)} EV`,
  // Shown with a caret, and said in words (metresSaid)
  metres: (value, digits) => `10^${power(value, digits)} m`,
  km: (value, digits) => `${fix(value, digits)} km`,
  kelvin: (value, digits) => `${fix(value, digits)} K`,
  gyr: (value, digits) => `${fix(value, digits)} Gyr`,
  myr: (value, digits) => `${fix(value, digits)} Myr`,
  myrPerSecond: (value, digits) => `${fix(value, digits)} Myr/s`,
  kyr: (value, digits) => `${fix(value, digits)} kyr`,
  kyrPerSecond: (value, digits) => `${fix(value, digits)} kyr/s`,
  lightYears: (value, digits) => `${fix(value, digits)} kly`,
  // Shown with a caret, and said in words (gaussSaid)
  gauss: (value, digits) => `10^${power(value, digits)} G`,
  // Shown with a caret, and said in words (rsSaid, massSaid)
  rsPower: (value, digits) => `10^${power(value, digits)} rs`,
  massPower: (value, digits) => `10^${power(value, digits)} M`,
  // Shown with the scale's letter, and said in words (sunsText)
  suns: value => sunsShort(value),
  lightSpeeds: (value, digits) => `${fix(value, digits)} c`,
  em: (value, digits) => `${fix(value, digits)} em`,
  cells: (value, digits) => `${fix(value, digits)} cells`,
  switch: value => value >= 0.5 ? 'on' : 'off',
  choice: whole,
  none: fix
}
/** A number as a row writes it in a unit, for what has a unit and no spec of its own (a body's fields, star_system.ts) */
export const inUnit = (unit: SettingUnit, digits: number) => (value: number) => UNIT_FORMATS[unit](value, digits)

// A unit with the digits a value of it is shown to
type Measure = readonly [unit: SettingUnit, digits: number]
const measure = (unit: SettingUnit) => (digits: number): Measure => [unit, digits]
const radii = measure('radii')
const rs = measure('rs')
const px = measure('px')
const seconds = measure('seconds')
const perSecond = measure('perSecond')
const perFrame = measure('perFrame')
const pxPerSecond = measure('pxPerSecond')
const deg = measure('deg')
const degPerSecond = measure('degPerSecond')
const rad = measure('rad')
const radPerSecond = measure('radPerSecond')
// The units whose sign alone does not say what it counts (r, u, a caret's power): a row says it in words
// where its value is explained, its tip and its menu, from the one text that says what the unit is
const SIGNED_UNITS: ReadonlySet<SettingUnit> = new Set<SettingUnit>(['radii', 'rs', 'scene', 'perFrame', 'pxPerFrame', 'stops', 'lightSpeeds', 'em'])
const POWER_SIGNED_UNITS: ReadonlySet<SettingUnit> = new Set<SettingUnit>(['metres', 'gauss', 'rsPower', 'massPower'])
/** A unit's sign and what it counts ('r: radii of the black hole\'s shadow...'), or nothing for a unit that says itself */
export function unitNote (unit: SettingUnit): string | undefined {
  if (!SIGNED_UNITS.has(unit) && !POWER_SIGNED_UNITS.has(unit)) return undefined
  // The sign as a value is written with it: what follows the number
  const sign = UNIT_FORMATS[unit](1, 0).replace(/^[\d.,+^ \u2212-]+/, '')
  return `${POWER_SIGNED_UNITS.has(unit) ? `10^n ${sign}` : sign}: ${SETTING_UNITS[unit]}`
}

// digits of the percentage: share(0) shows 0.5 as 50%, share(1) as 50.0%
const share = measure('share')
const percent = measure('percent')
const times = measure('times')
const kelvin = measure('kelvin')
const gyr = measure('gyr')
const myr = measure('myr')
const myrPerSecond = measure('myrPerSecond')
const kyr = measure('kyr')
const kyrPerSecond = measure('kyrPerSecond')
const lightYears = measure('lightYears')
const lightSpeeds = measure('lightSpeeds')
const em = measure('em')
const cells = measure('cells')
const plain = measure('none')
const solarPace: Measure = ['solarPace', 4]
const count: Measure = ['count', 0]
const scene: Measure = ['scene', 0]
const stops: Measure = ['stops', 2]
const metres: Measure = ['metres', 2]
const km: Measure = ['km', 0]
const gauss: Measure = ['gauss', 1]
const rsPower: Measure = ['rsPower', 2]
const massPower: Measure = ['massPower', 2]
const suns: Measure = ['suns', 1]
const onOff: Measure = ['switch', 0]

// A spec before its category, which the run it is written in gives it (within)
type SpecDraft = Omit<SimulationSettingSpec, 'category'>

// What is known of a setting beside its range: the fields of the same names, and the words a value is shown
// as in place of its number (undefined where the number stands)
interface SpecFacts {
  default: number
  real?: number | 'none'
  realBy?: (suns: number) => number
  gate?: readonly string[]
  words?: (value: number) => string | undefined
}

// The full explanation of each is SIMULATION_SETTING_DESCRIPTIONS in setting_descriptions.ts
function spec (label: string, min: number, max: number, step: number, [unit, digits]: Measure, hint: string, { words, ...facts }: SpecFacts): SpecDraft {
  const shown = UNIT_FORMATS[unit]
  const format = words ? (value: number) => words(value) ?? shown(value, digits) : (value: number) => shown(value, digits)
  const draft: SpecDraft = { label, min, max, step, unit, digits, format, hint, ...facts }
  return facts.realBy ? { ...draft, real: realAt(draft, HOLE_SUNS) } : draft
}

// The mass the scene's hole has unless told: Sagittarius A*'s, 4.3 million suns (GRAVITY 2022)
const HOLE_SUNS = 4.3e6

/** Nature's value of a setting round a hole of `suns`, on its slider's grid; past an end, the end */
export function realAt ({ real, realBy, min, max, step }: Pick<SimulationSettingSpec, 'real' | 'realBy' | 'min' | 'max' | 'step'>, suns: number) {
  if (!realBy) return real
  const held = Math.min(Math.max(realBy(suns), min), max)
  return Number(Math.min(min + Math.round((held - min) / step) * step, max).toFixed(6))
}

// A choice between named options, kept as the place of the chosen one in the list
// The two ways a camera goes down into the hole (falling_camera.ts)
const DESCENTS = ['hovering', 'free fall'] as const
// What the sky's stars are seen through, in the order telescopeStar takes them (composite_sky.ts)
const TELESCOPES = ['the eye', 'Hubble', 'Webb', 'the ground'] as const
// What the photographed sky's settings wait for
const PHOTOGRAPHED = ['starsBrightness', 'starTelescope', 'skyLight']

// Whose eye sees a supernova's lines, in the order of SUPERNOVA_FILTERS (supernova.ts)
const SUPERNOVA_EYES = ['the eye', 'Hubble', 'Webb'] as const
// Whose colours a near star is shown in (sunTint)
const SUN_EYES = ['the eye', 'a solar telescope', 'an interferometer'] as const
// What a near star is seen in (sunSeen): three lines of the far ultraviolet by their wavelength
const SUN_LIGHTS = ['white light', '171 Å', '193 Å', '304 Å'] as const

const choice = (label: string, options: readonly string[], hint: string, facts: Omit<SpecFacts, 'words'>): SpecDraft =>
  ({ label, min: 0, max: options.length - 1, step: 1, unit: 'choice', digits: 0, format: value => options[Math.round(value)] ?? options[0], hint, options, ...facts })

// Gives a spec the name screen readers use; it contains the visible label, so voice control finds it too
const spoken = (setting: SpecDraft, spokenName: string): SpecDraft => ({ ...setting, spokenName })

// Gives a spec the panel's curve (SimulationSettingSpec.curve), for a range of an order of magnitude or more
const curved = (setting: SpecDraft, curve: number | 'log'): SpecDraft => ({ ...setting, curve })

// The same over every power of ten, its value shown to three figures, as the hand sets it, and to the digits of its
// step at the finest
const decades = (setting: SpecDraft): SpecDraft => ({
  ...setting,
  curve: 'log',
  format: value => UNIT_FORMATS[setting.unit](value, value === 0 ? 0 : Math.min(Math.max(2 - Math.floor(Math.log10(Math.abs(value))), 0), setting.digits))
})

// Gives a spec the words a screen reader says its value in (SimulationSettingSpec.speak)
const said = (setting: SpecDraft, speak: (value: number) => string): SpecDraft => ({ ...setting, speak })

// Gives a run of specs the category of the panel their rows stand in
const within = <Key extends string>(category: SettingsCategoryId, specs: Record<Key, SpecDraft>) =>
  Object.fromEntries(Object.entries<SpecDraft>(specs).map(([key, draft]) => [key, { ...draft, category }])) as Record<Key, SimulationSettingSpec>

// A length given as the power of ten of metres it is, said in words
const metresSaid = (value: number) => `10 to the ${+value.toFixed(2)} metres`
const gaussSaid = (value: number) => `10 to the ${+value.toFixed(1)} gauss`
const rsSaid = (value: number) => `10 to the ${+value.toFixed(2)} Schwarzschild radii`
const massSaid = (value: number) => `10 to the ${+value.toFixed(2)} hole masses`
const flowMetresOff = (value: number) => value <= FLOW_METRES_OFF ? 'off' : undefined
const flowMetresSaid = (value: number) => flowMetresOff(value) ?? metresSaid(value)
// Base Speed's way: toward the camera, away, or a share of either
const direction = (value: number) => value === 1 ? 'toward you' : value === -1 ? 'away' : undefined

// The frame's reach, in radii of the hole: past the corner of a 16:9 frame round the smallest hole (Size 0.1,
// a radius a thousandth of the short side, so the corner is 1 020 radii out), where a length that places or
// sizes something round the hole puts it outside every picture
const FRAME_REACH = 1100
// The longest film, an hour (film.ts takes it as MAX_DURATION): a span of time past it never runs through
export const LONGEST_FILM = 3600
// The fastest flight there is, in c: Base Speed's top times a blast's burst at Burst Speed's top (1 + 199)
const FASTEST_FLIGHT = Number((BASE_SPEED_MAX * 200).toFixed(3))
// A brightness ends at ten times its white point (decided on 09.12.2026): there its own place turns white
// where it is a tenth of its peak, and past it more of the frame only turns white. The white point is the
// least value at which the brightest place it lights turns white, every channel full, through the film's knee
// at the default exposure: a 1080p still of a scene that shows it at its brightest moment, read where the
// still differs from one without it and where that one is under half white in every channel, its own place,
// so that light it falls on does not turn it white first. Read so, a light of a deep colour has its full
// point instead, where a channel fills, and a density its full point, where its densest place is full. A
// light the ring keeps in its energy, which a byte holds, never turns its own place white: it ends where the
// picture stops, as the ring's Capture Light does
// Half a turn in a 60 Hz frame, in turns a second and in degrees a second: a turn faster reads backward
const HALF_TURN_A_FRAME = REFERENCE_FPS / 2
const HALF_TURN_DEGREES = 360 * HALF_TURN_A_FRAME

// A gate on spin is 'blackHoleSpin|companionSize': the scene's spin is the main hole's, a second hole's and
// what their merger leaves, so a hole set to no spin still turns once a pair has merged

// What the flight acts on: the field, and by a change of it what keeps its speed, the stars that circle the hole
const FLIGHT = ['fieldEnabled|orbitCount']

// What the band behind the hole is seen on (Front Depth): what the hole's rays do not place themselves. That is a field short
// of Ray Image and Lens Formed whole; a shape's letters; the lattice; and matter in a space that grows. With no hole there is no band
const FRONT_BAND = ['blackHoleSize', 'threeDImage<1|lensingFormed<1|shape|gridLattice|expansion']

// The top of the Event Horizon slider: the hole's radius of no return as a multiple of its shadow's (preset
// readers keep a saved value under it too, simulation_presets.ts)
export const HORIZON_SCALE_MAX = 2700

// The flows' settings at their defaults, which flows.ts gives for every slot at once (createFlowState)
const FLOW_STATE = createFlowState()

// A flow's own switch, and any of them: what the settings every flow shares need
const anyFlow = FLOW_KEYS.map(keys => keys.brightness).join('|')

// The settings of the flows (flows.ts): the same ones for each slot, told once. Each but its brightness acts
// while that brightness is above 0
const FLOW_SPECS = Object.fromEntries(FLOW_KEYS.flatMap(keys => {
  const name = `Flow ${keys.slot}`
  const own = [keys.brightness]
  return [
    // Ends: 0, off; 6, where the picture stops: 12 moves the frame 20% as much as the default to 6 does (a
    // 1080p still)
    [keys.brightness, spec(name, 0, 6, 0.01, times(2), 'Matter sent round the hole; 0 = off', { default: FLOW_STATE[keys.brightness] })],
    // Ends: 0, none; 40 000, memory: a flow's buffer holds that many (FLOW_CAPACITY)
    [keys.count, curved(spoken(spec('Count', 0, FLOW_CAPACITY, 100, count, 'How many particles the flow holds', { default: FLOW_STATE[keys.count], gate: own }), `${name} Count`), 2)],
    // Ends: 0.05, precision: nearer the centre a turn's rate has no end (FLOW_NEAREST); 1 100, the frame's
    // reach
    [keys.from, curved(spoken(spec('From', 0.05, FRAME_REACH, 0.05, radii(1), 'Radius matter appears at, in hole radii', { default: FLOW_STATE[keys.from], gate: own }), `${name} From`), 3)],
    // Ends: 0, the centre; 1 100, the frame's reach
    [keys.to, curved(spoken(spec('To', 0, FRAME_REACH, 0.1, radii(1), 'Radius it leaves at; same as From = ring', { default: FLOW_STATE[keys.to], gate: own }), `${name} To`), 3)],
    // Ends: 0, one radius; 1 100, the frame's reach
    [keys.spread, curved(spoken(spec('Spread', 0, FRAME_REACH, 0.1, radii(1), 'Width of the band it starts in, in radii', { default: FLOW_STATE[keys.spread], gate: own }), `${name} Spread`), 3)],
    // Ends: ±30, the frame rate: half a turn in a 60 Hz frame at one radius, past which the turn reads backward
    [keys.swirl, curved(spoken(spec('Swirl', -HALF_TURN_A_FRAME, HALF_TURN_A_FRAME, 0.01, perSecond(2), 'Turns a second at one radius; sign = way', { default: FLOW_STATE[keys.swirl], gate: own }), `${name} Swirl`), 3)],
    // Ends: 0.02, where the picture stops: a life within a 60 Hz frame is drawn as one; 3 600, the longest film
    [keys.life, curved(spoken(spec('Life', 0.02, LONGEST_FILM, 0.01, seconds(1), 'Seconds a particle takes from From to To', { default: FLOW_STATE[keys.life], gate: own }), `${name} Life`), 5)],
    // Ends: 0, no trail: the particle alone; 80, where the picture stops: 160 draws as 80 does
    [keys.trail, curved(spoken(spec('Trail', 0, 80, 0.01, seconds(2), 'Seconds of path drawn behind a particle', { default: FLOW_STATE[keys.trail], gate: own }), `${name} Trail`), 5)],
    // Ends: 0.3, where the picture stops: 0.075 moves the frame 18% as much as the default to 0.3 does; 168,
    // frame time: past it a flow's pass alone takes longer than a 60 Hz frame (16.7 ms), 15.0 ms at 160 px and
    // 18.0 at 176, a flow of 6 000 particles drawn at both its images (bench.mjs passes --rate 60 at 1080p,
    // read back on an RTX 3070; docs/frame_cost.md)
    [keys.size, curved(spoken(spec('Size', 0.3, 168, 0.1, px(1), 'Width of a stroke of the flow', { default: FLOW_STATE[keys.size], gate: own }), `${name} Size`), 3)],
    // Ends: -1 and 1, its own range: one hole and the other
    [keys.pair, spoken(spec('Around', -1, 1, 0.01, plain(2), 'It circles: -1 main, 0 centre, 1 second', { default: FLOW_STATE[keys.pair], gate: [...own, 'companionSize'] }), `${name} Around`)],
    // Ends: 0° and 180°, its own range: the equator and turned over
    [keys.tilt, spoken(spec('Tilt', 0, 180, 1, deg(0), 'Tips it out of the equator; 90° = polar', { default: FLOW_STATE[keys.tilt], gate: own }), `${name} Tilt`)],
    [keys.node, spoken(spec('Node', -180, 180, 1, deg(0), 'Side that tips up; 0° = right', { default: FLOW_STATE[keys.node], gate: [...own, keys.tilt] }), `${name} Node`)],
    // Ends: 0, one plane; 100%, its own range: orbits tipped up to the poles, a ball
    [keys.thick, curved(spoken(spec('Thickness', 0, 1, 0.01, share(0), 'Disc\'s half height, share of radius', { default: FLOW_STATE[keys.thick], gate: own }), `${name} Thickness`), 2)],
    // Ends: 0.05, precision: below it the shader's power has no answer (MIN_FALL); 12, precision: past it the
    // radius's power (1 100^12.7) leaves a 32-bit float
    [keys.fall, curved(spoken(spec('Fall Power', 0.05, 12, 0.05, plain(2), 'Power of the radius that runs evenly', { default: FLOW_STATE[keys.fall], gate: own }), `${name} Fall Power`), 2)],
    // Ends: 0, a wheel; 2, nature's: a free vortex's, the steepest a flow's turning falls (1.5 Kepler's)
    [keys.falloff, spoken(spec('Turn Falloff', 0, 2, 0.05, plain(2), 'Turn rate falls as radius to -this', { default: FLOW_STATE[keys.falloff], real: 1.5, gate: own }), `${name} Turn Falloff`)],
    [keys.face, spoken(spec('Face Camera', 0, 1, 0.01, share(0), 'Turns it to face the camera; 0 = equator', { default: FLOW_STATE[keys.face], gate: own }), `${name} Face Camera`)],
    // Ends: ±8, precision: past it the power of the widest ratio of radii (22 000^8.8) leaves a 32-bit float
    [keys.flare, curved(spoken(spec('Flare', -8, 8, 0.05, plain(2), 'Height grows as radius^this; 1 = even', { default: FLOW_STATE[keys.flare], gate: own }), `${name} Flare`), 2)],
    [keys.bell, spoken(spec('Bell', 0, 1, 0.01, share(0), 'Heights crowd the middle; 0 = to the edge', { default: FLOW_STATE[keys.bell], gate: own }), `${name} Bell`)],
    // Ends: 0, none: no arms; 4 096, where the picture stops: the arms stand closer than the strokes are wide, an
    // even band, and 8 192 moves the frame 14% as much as the default to 4 096 does (1080p stills, Flow A at its
    // defaults)
    [keys.arms, curved(spoken(spec('Arms', 0, 4096, 1, count, 'Spiral arms it is born on; 0 = none', { default: FLOW_STATE[keys.arms], gate: own }), `${name} Arms`), 4)],
    [keys.armWidth, spoken(spec('Arm Width', 0, 1, 0.01, share(0), 'Arm\'s share of the gap between arms', { default: FLOW_STATE[keys.armWidth], gate: [...own, keys.arms] }), `${name} Arm Width`)],
    // Ends: 2°, where the picture stops: 0.5° draws as 2° does; 90°, its own range: a quarter turn, the arms
    // running straight out
    [keys.armPitch, spoken(spec('Arm Pitch', 2, 90, 0.5, deg(1), 'Arms\' angle to the circle; 90 = spokes', { default: FLOW_STATE[keys.armPitch], gate: [...own, keys.arms] }), `${name} Arm Pitch`)],
    // Ends: -36 and 28, nature's lengths and a margin, as Frame Size's; the lowest is off
    [keys.metres, said(spoken(spec('Metres', METRES_LOWEST, METRES_HIGHEST, 0.01, metres, 'One radius in metres; off at the lowest', { default: FLOW_STATE[keys.metres], gate: own, words: flowMetresOff }), `${name} Metres`), flowMetresSaid)]
  ]
})) as Record<FlowSliderKey, SpecDraft>

// The settings all three flows share (flows.ts), but the light they leave in the photon ring, which is the
// ring's
const FLOW_SHARED_SPECS: Record<Exclude<FlowSharedKey, 'flowRingFeed' | 'flowRingFlicker'>, SpecDraft> = {
  flowPairPlane: spoken(spec('Pair Plane', 0, 1, 0.01, share(0), 'Round a pair: lie in its orbit\'s plane', { default: FLOW_STATE['flowPairPlane'], gate: [anyFlow, 'companionSize'] }), 'Flow Pair Plane'),
  // Ends: 0, its own range: every orbit tipped the whole Thickness, all to the disc's faces; 16, where the
  // picture stops: 32 moves the frame 21% as much as the default to 4 does
  flowLiftPower: curved(spoken(spec('Height Power', 0, 16, 0.05, plain(2), 'Higher: more particles near the middle', { default: FLOW_STATE['flowLiftPower'], gate: [anyFlow] }), 'Flow Height Power'), 3),
  flowPhaseSpread: spoken(spec('Phase Spread', 0, 1, 0.01, share(0), 'Share of a turn orbit tips are spread on', { default: FLOW_STATE['flowPhaseSpread'], gate: [anyFlow] }), 'Flow Phase Spread'),
  flowLiftRenew: spoken(spec('Redraw Each Life', 0, 1, 1, onOff, 'On: a new height and phase each life', { default: FLOW_STATE['flowLiftRenew'], gate: [anyFlow] }), 'Flow Redraw Each Life'),
  // Ends: 0, at once; 50%, its own range: half a life, where the fade in meets the fade out
  flowFadeIn: spoken(spec('Fade In', 0, 0.5, 0.01, share(0), 'Share of a life a particle takes to appear', { default: FLOW_STATE['flowFadeIn'], gate: [anyFlow] }), 'Flow Fade In'),
  // Ends: 0, at once; 50%, its own range: half a life, where the fade out meets the fade in
  flowFadeOut: spoken(spec('Fade Out', 0, 0.5, 0.01, share(0), 'Share of a life it takes to leave', { default: FLOW_STATE['flowFadeOut'], gate: [anyFlow] }), 'Flow Fade Out'),
  flowDimmest: spoken(spec('Dimmest', 0, 1, 0.01, share(0), 'Least brightness a particle has; 1 = even', { default: FLOW_STATE['flowDimmest'], gate: [anyFlow] }), 'Flow Dimmest'),
  // Ends: 0, its own range: the trail as bright as the particle to its end; 48, where the picture stops: four times
  // it moves the frame by 0.1 levels of 255
  flowTrailFade: curved(spoken(spec('Trail Fade', 0, 48, 0.05, plain(2), 'Higher: trails fade sooner behind', { default: FLOW_STATE['flowTrailFade'], gate: [anyFlow] }), 'Flow Trail Fade'), 3),
  // Ends: 0.01, precision: the step above none, the fade's two edges kept apart (MIN_NEAR); 3.99, where the
  // picture stops: 7.97 moves the frame 13% as much as the default to 2 does
  flowNearFade: curved(spoken(spec('Near Fade', 0.01, 3.99, 0.01, share(0), 'Flow fades within this % of hole distance', { default: FLOW_STATE['flowNearFade'], gate: [anyFlow] }), 'Flow Near Fade'), 2),
  // Ends: 0.01, precision: the step above none, the fade's two edges kept apart (MIN_NEAR); 1.99, where the
  // picture stops: 3.97 draws as 1.99 does
  flowNearGone: curved(spoken(spec('Near Gone', 0.01, 1.99, 0.01, share(0), 'Flow gone within this % of hole distance', { default: FLOW_STATE['flowNearGone'], gate: [anyFlow] }), 'Flow Near Gone'), 2),
  // Ends: 0 and 4 294 967 295, its own range: every seed a 32-bit number holds
  flowSeed: spoken(spec('Seed', 0, 4294967295, 1, plain(0), 'Which set of particles; 0 = the usual one', { default: FLOW_STATE['flowSeed'], gate: [anyFlow] }), 'Flow Seed'),
  flowGravity: spoken(spec('Gravity Pace', 0, 1, 0.01, share(0), 'Share of the pace gravity sets; 0 = Swirl', { default: FLOW_STATE['flowGravity'], real: 1, gate: [anyFlow] }), 'Flow Gravity Pace'),
  // Ends: 0.001 and 1, nature's: the discs' alpha from the quiescent dwarf novae's 0.01 and below to the turbulence's
  // speed of sound, past which no subsonic eddy carries the turn (Shakura and Sunyaev 1973; King, Pringle and Livio
  // 2007). Nature gives no one value, so no `real`: the default is the outbursts' 0.1
  flowViscosity: curved(spoken(spec('Viscosity', 0.001, 1, 0.001, plain(3), 'Disc\'s alpha: how fast matter drifts in', { default: FLOW_STATE['flowViscosity'], gate: [anyFlow, 'flowGravity'] }), 'Flow Viscosity'), 3),
  flowArmTurn: spoken(spec('Arm Turn', -180, 180, 1, deg(0), 'Where the first spiral arm starts', { default: FLOW_STATE['flowArmTurn'], gate: [anyFlow] }), 'Flow Arm Turn')
}

// A slider's ends lie where past them no still or motion changes, where its law has no answer, or where frame
// time, memory or precision, measured, stops it (CLAUDE.md, "Every control opens as far as it goes"); the "Ends:" comment
// over a spec says which, end by end. A share from 0 to 1, an angle round the whole turn, a switch and a
// choice need none: those ends are the quantity's own. An end the comment calls open is not settled yet: the
// stills of its scene did not show it, the picture still moved at 32 times the range, or frame time sets it,
// which a still cannot read (a width the card stamps as a quad for every particle or piece of a line). The
// comments name:
// - its own range: what the number can be at all (none of a strength, both ways of a sign, an axis turned
//   over, a share of something whole)
// - the law: past the end it has no answer, named. Nature's own range is no stop (`real` and the hint tell it):
//   an end a comment still calls nature's is to be opened
// - where the picture stops: at a doubling past the end the picture, its motion too, is the same as at the end
//   or is lost (white, black, noise), in the scene that shows the knob most (docs/settings.md, "An end is found
//   by doubling past it"), or the law holds it there
// - a pixel: a width under one draws no thinner, only dimmer
// - the frame rate: a pace past half a turn (half a cycle) in a 60 Hz frame reads backward
// - the longest film: a span of time past an hour (MAX_DURATION in film.ts) is never run through in a film
// - the frame's reach: a length round the hole past the corner of a 16:9 frame round the smallest hole
//   (Size 0.1, 1 020 radii out) stands outside every picture, so those lengths end at 1 100; a length in
//   short sides of the frame ends at 1.1 (the corner is 1.02 out), one in CSS px at 2 400 (a 4K screen's
//   corner at a pixel ratio of 1 is 2 203 px out)
// - frame time, memory, precision: what the machine holds, named

// A category at a time, in the rail's order: the run a spec is written in is the pane its row stands in
export const SIMULATION_SETTING_SPECS = {
  ...within('camera', {
    // Ends: -36 and 28, nature's lengths and a margin: under the Planck length (10^-34.8 m), over the
    // observable universe (10^26.9 m)
    frameMetres: said(spoken(spec('Frame Size', METRES_LOWEST, METRES_HIGHEST, 0.001, metres, 'Frame\'s short side, in metres', { default: 0 }), 'Frame Size in Metres'), metresSaid),
    // Ends: 1, the whole picture: below it the composite reads the scene past the frame's edge mirrored; 56,
    // precision: at 64 the traced lens reads past the picture the zoom draws and the shadow's edge turns grey
    // (720p stills, c31cf40)
    cameraZoom: curved(spoken(spec('Zoom', 1, 56, 0.05, times(2), 'Closer above 1; 1 = the whole picture', { default: 1 }), 'Camera Zoom'), 3),
    // Ends: ±1 100, where the picture stops: the pan halts at the picture's edge, half a 16:9 frame's long
    // side, which is 889 radii out at the smallest hole (Size 0.1)
    cameraX: curved(spoken(spec('Pan X', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera right of the hole, in radii', { default: 0 }), 'Camera Pan X'), 3),
    // Ends: ±1 100, as Pan X's: the pan halts at the picture's edge, under 889 radii at the smallest hole
    cameraY: curved(spoken(spec('Pan Y', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera above the hole, in radii', { default: 0 }), 'Camera Pan Y'), 3),
    // Ends: -1 and 1, its own range: one hole and the other
    cameraPair: spoken(spec('Pan in Pair', -1, 1, 0.01, share(0), '-100% main · 0 center · 100% second hole', { default: 0, gate: ['companionSize'] }), 'Camera Pan in a Pair'),
    // Ends: 0, any zoom cuts; 55, where the picture stops: Zoom's whole range is 1 to 56, so no jump within it
    // passes 55
    cameraCutZoom: curved(spoken(spec('Cut at Zoom', 0, 55, 0.01, share(0), 'Zoom jump in one frame that clears trails', { default: 0.08 }), 'Camera Cut at Zoom'), 4),
    // Ends: 0, any move cuts; 4 000, where the picture stops: past a 4K frame's long side (3 840 px) no move
    // cuts
    cameraCutShift: curved(spoken(spec('Cut at Move', 0, 4000, 5, px(0), 'Pan jump in one frame that clears trails', { default: 80 }), 'Camera Cut at Move'), 3),
    // Ends: 0, any turn cuts; 3.15, where the picture stops: past half a turn (pi) no turn cuts
    cameraCutTurn: spoken(spec('Cut at Turn', 0, 3.15, 0.01, rad(2), 'Turn in one frame that clears the trails', { default: 0.35 }), 'Camera Cut at Turn'),
    cameraYaw: spoken(spec('Orbit Angle', -180, 180, 1, deg(0), 'Around the hole; drag or arrows turn it', { default: 40 }), 'Camera Orbit Angle'),
    // Ends: ±180, its own range: a whole turn over the poles, past which the camera stands upside down
    cameraPitch: spoken(spec('Elevation', -180, 180, 1, deg(0), 'Higher: seen more from above', { default: 20 }), 'Camera Elevation'),
    // Ends: ±10 800, the frame rate: half a turn in a 60 Hz frame, past which the orbit reads backward
    cameraSpin: curved(spoken(spec('Auto Orbit', -HALF_TURN_DEGREES, HALF_TURN_DEGREES, 1, degPerSecond(0), 'Camera circles the hole; 0 = still', { default: 0 }), 'Camera Auto Orbit'), 3),
    // Ends: 0, seen as by a camera at rest, the default since a film's camera move is a way of looking and no flight
    // (28.12.2026); 1, its own speed. A faster look is a faster move, light's speed its end (camera_motion.ts)
    cameraOwnSpeed: spoken(spec('Speed Seen', 0, 1, 0.01, times(2), 'Sky crowds, brightens ahead of its motion', { default: 0, real: 1 }), 'Camera Speed Seen'),
    // Ends: 0, still; 180, its own range: a sway of the roll's whole half turn
    cameraFloat: curved(spoken(spec('Hand Float', 0, 180, 0.05, deg(2), 'Camera sways as if held by hand', { default: 0.3 }), 'Camera Hand Float'), 3),
    // Ends: 0, level; 0.5, its own range: with Bank Limit's top (360°/s) a lean of 180°, the roll's whole half
    // turn
    cameraBank: spoken(spec('Bank', 0, 0.5, 0.01, plain(2), 'Degrees of lean per °/s of camera swing', { default: 0.08 }), 'Camera Bank'),
    // Ends: 0, frozen; 117, the frame rate: the sway's fastest wave (1.61 × this radians a second) turns half a
    // turn in a 60 Hz frame
    cameraFloatRate: curved(spoken(spec('Float Pace', 0, 117, 0.05, times(2), 'How fast the hand sways; 1 = a slow hand', { default: 1, gate: ['cameraFloat'] }), 'Camera Hand Float Pace'), 3),
    // The look's sway, side to side and up and down, in shares of Hand Float's degrees, the roll's (G9). Ends: 0,
    // a look held still; 2, its own range: at Hand Float's top the look swings a whole turn
    cameraFloatAside: spoken(spec('Float Aside', 0, 2, 0.01, times(2), 'Look\'s side sway, a share of the roll\'s', { default: 0.7, gate: ['cameraFloat'] }), 'Camera Hand Float Aside'),
    cameraFloatUp: spoken(spec('Float Up', 0, 2, 0.01, times(2), 'Look\'s up-down sway, share of the roll\'s', { default: 0.5, gate: ['cameraFloat'] }), 'Camera Hand Float Up'),
    // The share of the sway's overtone, 2.3 times as fast, in each axis's sway (G9). Ends: 0, one smooth sine; 1,
    // where the picture stops: past it the overtone leads and the sway is only a faster one, which Float Pace gives
    cameraFloatTremor: spoken(spec('Float Tremor', 0, 1, 0.01, share(0), 'Faster wobble in the sway; 0 = smooth', { default: 0.5, gate: ['cameraFloat'] }), 'Camera Hand Float Tremor'),
    // Ends: 0, at once; 3 600, an hour, the longest film: a lag past it never leans in within one
    cameraBankLag: curved(spoken(spec('Bank Lag', 0, LONGEST_FILM, 0.05, seconds(2), 'Seconds the lean trails the swing by', { default: 0.4, gate: ['cameraBank'] }), 'Camera Bank Lag'), 5),
    // Ends: 0, no lean; 360, its own range: with Bank's top (0.5) a swing this fast leans 180°, the roll's half
    // turn
    cameraBankMax: curved(spoken(spec('Bank Limit', 0, 360, 1, degPerSecond(0), 'Fastest swing the camera leans into', { default: 90, gate: ['cameraBank'] }), 'Camera Bank Limit'), 2),
    cameraRoll: spoken(spec('Roll', -180, 180, 1, deg(0), 'Tilt of the picture; + = anticlockwise', { default: 0 }), 'Camera Roll'),
    cameraLookYaw: spoken(spec('Look Aside', -180, 180, 1, deg(0), 'Camera looks right of the hole; − = left', { default: 0 }), 'Camera Look Aside'),
    // Ends: ±89, a degree short of straight up and down, where the camera's up is lost (precision)
    cameraLookPitch: spoken(spec('Look Up', -89, 89, 1, deg(0), 'Camera looks above the hole; − = below', { default: 0 }), 'Camera Look Up'),
    // Ends: 0, off; 50, where the picture stops: the dark is 6 degrees across there, as from any camera so far. Round a
    // hole that spins a falling camera's view ends above 0, at the second horizon (fallSpunFrame). Its step
    // is a sky 9 degrees across over the horizon; a hand goes finer, to where it is a point (descentLeast)
    cameraFall: curved(spoken(spec('Distance', 0, 50, 0.001, rs(3), 'To center; 1 = horizon (no spin), 0 = off', { default: 0, gate: ['blackHoleSize'] }), 'Descent Distance'), 3),
    cameraFallFree: spoken(choice('Motion', DESCENTS, 'Free fall goes inside; hovering stops at 1', { default: 0, gate: ['cameraFall', 'blackHoleSize'] }), 'Descent Motion'),
    // Ends: ±180, its own range: a whole turn, straight up out of the hole at both
    cameraFallLook: spoken(spec('Look', -180, 180, 1, deg(0), '0 = at the hole, 180 = straight up', { default: 0, gate: ['cameraFall', 'blackHoleSize'] }), 'Descent Look'),
    cameraFallTurn: spoken(spec('Turn', -180, 180, 1, deg(0), 'About the vertical, to the right; − = left', { default: 0, gate: ['cameraFall', 'blackHoleSize'] }), 'Descent Turn'),
    // Ends: 0, a camera of one exposure; 1, its own range: all the sky's change of brightness taken up
    cameraFallExposure: spoken(spec('Auto Exposure', 0, 1, 0.01, share(0), '1 = adapts to the light, as an eye does', { default: 1, gate: ['cameraFall', 'blackHoleSize'] }), 'Descent Auto Exposure'),
    // Ends: 0, none; 330 000, where the picture stops: four times it moves the frame by 0.5 levels of 255
    cosmicBackground: curved(spec('Cosmic Background', 0, 330000, 0.005, kelvin(3), 'The Big Bang\'s afterglow; 0 = none', { default: COSMIC_KELVIN, real: COSMIC_KELVIN, gate: ['cameraFall', 'blackHoleSize', 'skyLight'] }), 10),
    // Ends: ±1 100, where the picture stops: the hole leaves the frame, half a 16:9 frame's long side across,
    // 889 radii at the smallest hole (Size 0.1)
    cameraMoveRight: curved(spoken(spec('Move Right', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera moves right, in hole radii', { default: 0 }), 'Camera Move Right'), 3),
    // Ends: ±1 100, as Move Right's: past it the hole is out of the frame at the smallest hole
    cameraMoveUp: curved(spoken(spec('Move Up', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera moves up, in hole radii', { default: 0 }), 'Camera Move Up'), 3),
    // Ends: ±1 100, where the picture stops: past the camera's own distance from the smallest hole (889 radii,
    // half a 16:9 frame's long side at Size 0.1) the hole is behind it, and backward the hole is a point
    cameraMoveIn: curved(spoken(spec('Move In', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera moves toward the hole, in radii', { default: 0 }), 'Camera Move In'), 3)
  }),
  ...within('particles', {
    // Ends: 500, a step of the count (Particles off is none); 200 000, frame time: the step and a stroke for
    // each particle, and a carpet more particles only close
    numParticles: curved(spoken(spec('Count', 500, 200000, 500, count, 'How many particles fly at once', { default: 24000, gate: ['fieldEnabled'] }), 'Particle Count'), 3),
    // Ends: 500, where the picture stops: 250 and less draw as 500 does; 50 000, where the picture stops:
    // 99 500 moves the frame 5% as much as the default to 50 000 does (1080p stills)
    farZ: curved(spec('Field Depth', 500, 50000, 500, scene, 'How deep the field reaches, in scene units', { default: 5000, gate: ['fieldEnabled|gridLattice'] }), 3),
    // Ends: 0, hard ends; 50%, its own range: the fades from both ends meet in the column's middle
    threeDEndFade: spoken(spec('Column Ends', 0, 0.5, 0.01, share(0), 'Fade at the column\'s ends, % of depth', { default: 0.12, gate: ['fieldEnabled'] }), 'Column End Fade'),
    // A speed in c, u by a particle's own clock. Ends: 0, still; 8.8, where the picture stops: the flight is within
    // 0.7% of light's pace, and what it carries toward the camera is lit (2u)^4 times, past the knee's white
    // (base_speed.ts)
    baseSpeed: curved(spec('Base Speed', BASE_SPEED_MIN, BASE_SPEED_MAX, BASE_SPEED_STEP, lightSpeeds(3), 'How fast the field flies, in c', { default: 0.044, gate: FLIGHT }), 3),
    // Ends: -1 and 1, its own range: away and toward at the whole of Base Speed
    flightDirection: spoken(spec('Direction', -1, 1, 0.01, share(0), 'Way it flies: 1 toward you, -1 away', { default: 1, words: direction, gate: FLIGHT }), 'Flight Direction'),
    // Base Speed, in c, a power of ten a second. Ends: 0, off; 17.6, its own range: Base Speed's whole span (-8.8 to
    // 8.8 c) at a dive of one power of ten a second
    scaleFlight: curved(spec('Scale Flight', 0, 2 * BASE_SPEED_MAX, BASE_SPEED_STEP, times(3), 'Flies as fast as Frame Size moves; 0 = off', { default: 0, gate: FLIGHT }), 3),
    // Ends: 0, off; 8.8, its own range: past it one notch already crosses Base Speed's whole range
    scrollSpeedStep: curved(spec('Scroll Speed Step', 0, BASE_SPEED_MAX, BASE_SPEED_STEP, lightSpeeds(3), 'Speed per Shift + wheel notch; 0 = off', { default: 0.015, gate: FLIGHT }), 3),
    // Ends: 0, one speed; 3, where the picture stops: the spread of speeds is 43 times, near its most (50), and
    // more only raises every speed, which Base Speed does
    speedVariance: curved(spec('Speed Variance', 0, 3, 0.05, plain(2), 'Spread of speeds between particles', { default: 0.15, gate: ['fieldEnabled'] }), 2),
    // The power of the speeds' tail (G9): a particle flies at 1 + Speed Variance x (2 + 98 u^this), u even in 0 to 1.
    // Ends: 1, an even spread of speeds; 20, where the picture stops: past half the top speed 3.4% of particles fly
    // (1 - 0.5^(1/20)), and a higher power leaves only the base share, which Speed Variance already sets
    speedVarianceTail: spec('Speed Tail', 1, 20, 0.1, plain(1), 'Higher: fewer of the fastest particles', { default: 5, gate: ['fieldEnabled', 'speedVariance'] }),
    trailIntensity: curved(spec('Trail Fade', 0, 1, 0.01, share(0), 'Higher: shorter trails', { default: 0.15, gate: ['fieldEnabled'] }), 2),
    // Ends: 0.01, where the picture stops: Zoom widens a particle with the rest, and at its top, 56, that is 0.56
    // CSS px, under a pixel, where the stamp keeps the pixel and spreads the light over it, so a narrower particle
    // is only dimmer, as Light Energy makes it (law: scripts/laws/ends.mjs); 4, where the picture stops: a
    // particle is a body Size wide at the hole's depth, so from 5 the camera stands
    // within the nearest bodies' radius in some frames and the frame is white (5 white at 1 s, 6 at 116 of 255
    // at another second; 1080p stills at the defaults). The strokes' stamp at 4: 52 us (bench.mjs passes
    // --rate 60 --readback 8 at 1080p on an RTX 3070; docs/frame_cost.md)
    particleSize: curved(spoken(spec('Size', 0.01, 4, 0.01, px(2), 'Width at the hole\'s depth', { default: 1.5, gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Size'), 3),
    // Ends: 0, nature's: the least footprint is the stamp's pixel, under which a disc's light is spread over
    // it; 64, frame time: there, seen from the default camera, where the far particles take it, the strokes' stamp alone
    // takes 5.1 ms, a third of a 60 Hz frame (2.9 at 48, 7.9 at 80), strokes a 60 Hz frame long at the default
    // count, laid into a layer cleared for the frame (bench.mjs passes --rate 60 --readback 8 at 1080p on an RTX
    // 3070; docs/frame_cost.md, the decision of 12.12.2026). The picture still moves past 59: 118 moves the frame
    // 36% as much as the default to 59 does (1080p stills)
    particleSizeMin: curved(spoken(spec('Min Size', 0, 64, 0.05, px(2), 'Least width drawn, its light kept', { default: 0, real: 0, gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Min Size'), 3),
    // Ends: 0, alike; 3.74, where the picture stops: from there the few widest bodies cover the frame, 5% of it
    // burnt to white at 3.74, 15% at 4.5, 29% at 5.5 and 86% at 7.48 (1080p stills at the defaults)
    particleSizeSpread: curved(spoken(spec('Size Spread', 0, 3.74, 0.01, plain(2), 'How much the particles differ in width', { default: 0.5, gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Size Spread'), 2),
    // The disc's middle off the line of flight, along the gizmo's axes, y up. Ends: 500 000 each way, where the picture stops
    // and precision: seen from the page's own camera a stream 50 000 aside still moves the frame by 1.0 level of 255 in the
    // mean, 500 000 aside by 0.1 (1080p stills at Base Speed 0.5); past it a card's float tells places 0.06 apart, 4% of
    // what the default flight moves in a 60 Hz frame
    spawnX: curved(spec('Spawn X', -500000, 500000, 1, scene, 'Birth disc to the right, in scene units', { default: 0, gate: ['fieldEnabled'] }), 5),
    spawnY: curved(spec('Spawn Y', -500000, 500000, 1, scene, 'Birth disc up, in scene units', { default: 0, gate: ['fieldEnabled'] }), 5),
    // Ends: 0, its own range: every particle on one line; 500 000, frame time: the past of so wide a field is 323 000 steps,
    // 97 s of an RTX A40 before the page shows it at 24 000 particles and ten minutes at 200 000 (Settle Field First),
    // and it grows with the radius
    spawnRadius: curved(spec('Spawn Radius', 0, 500000, 1, scene, 'Birth disc radius; 0 = one line', { default: 700, gate: ['fieldEnabled'] }), 5),
    fieldAtHole: spec('Field at Hole', 0, 1, 0.01, share(0), 'Field centered on the hole; 0 = the frame', { default: 0 }),
    // Ends: -215, where the picture stops: space shrinks the field 36-fold in a 60 Hz frame, into the middle's
    // sphere (2% of Field Depth) where every particle is made anew, so none draws a stroke, the ring stands alone
    // and -216 draws as -215 does; 128, where the picture stops: space grows 8.4-fold in a 60 Hz frame and carries
    // all but a few particles out of the field as fast as they are made, and 256, which leaves none, moves the
    // frame 24% as much as the default to 128 does (1080p stills)
    expansion: curved(spec('Expansion', -215, 128, 0.01, perSecond(2), 'Space\'s growth a second, as a share', { default: 0 }), 3),
    // A multiple of the redshift growing space gives the light (stretched of step_light.ts, E9), of its doublings, 1 the
    // real thing. Ends: 0, none; 10, where the picture stops: at the Expansion of a film of growth, 0.15 a second, the
    // far end's 0.45 doublings at the defaults become 4.5, its light 2^-18 of itself at Beaming 4, out of sight
    // (worked out, not measured)
    expansionRedshift: spec('Far Redshift', 0, 10, 0.05, times(2), 'Growth\'s redshift; 1 = real', { default: 1, real: 1, gate: ['expansion'] }),
    // Ends: 2, the disc's own: nearer, matter in orbit is made anew among the disc's inner rings (the last stable
    // orbit is 1.15 radii round a hole that does not spin, and 1.73 at the farthest, a disc going against Spin
    // 0.998); 60 000, precision: past it a float, the card's number, stops telling a move at light's speed
    // in a 60 Hz frame from its place to a hundredth at the default size (scripts/laws/ends.mjs)
    orbitReach: curved(spec('Orbit Reach', 2, 60000, 1, radii(0), 'Matter in orbit is made anew past this', { default: 200, gate: ['fieldOrbit|orbitTidal'] }), 3),
    fieldOrbit: spec('Orbit Birth', 0, 1, 0.01, share(0), 'Share of particles born in orbit', { default: 0, gate: ['gravityStrength', 'blackHoleSize|starSystem=earth', 'fieldEnabled'] }),
    // Ends: 0.3, nature's: the first step of the slider's grid outside the last stable orbit of a disc going
    // round with a hole of the top spin (Spin 0.998: 0.618 Schwarzschild radii, 0.24 radii; lastOrbit in
    // kerr_orbit.ts), inside which no orbit holds; 1 100, where the picture stops: past the corner of a 16:9
    // frame at the smallest hole (1 020 radii at Size 0.1)
    fieldOrbitRadius: curved(spec('Orbit Radius', 0.3, FRAME_REACH, 0.1, radii(1), 'Middle of the orbit band, in hole radii', { default: 3, gate: ['fieldEnabled'] }), 3),
    // Ends: 0, a ring; 1 100, as Orbit Radius's: past the frame's corner at the smallest hole (1 020 radii)
    fieldOrbitSpread: curved(spec('Orbit Spread', 0, FRAME_REACH, 0.1, radii(1), 'Width of the orbit band, in hole radii', { default: 2, gate: ['fieldEnabled'] }), 3),
    fieldOrbitThick: spec('Orbit Thickness', 0, 1, 0.01, share(0), 'Height off the equator, share of radius', { default: 0.04, gate: ['fieldOrbit'] }),
    // Ends: 0, circles; 100%, its own range: speeds from none to twice a circle's
    fieldOrbitScatter: spec('Orbit Scatter', 0, 1, 0.01, share(0), 'Spread of speeds round a circular orbit', { default: 0.03, gate: ['fieldOrbit|gridRide'] }),
    fieldOrbitSecond: spec('Around Second', 0, 1, 0.01, share(0), 'Orbiting matter round the second hole', { default: 0, gate: ['fieldOrbit', 'companionSize'] }),
    // A drag nature has not: it takes angular momentum from matter in orbit to nowhere, where a disc's own
    // viscosity (Collisions) carries it outward and keeps its sum (E4, 13.12.2026). Ends: 0, nature's; 1, a
    // share a radian, where an orbit is wound in within a sixth of a turn and the picture stops changing
    fieldViscosity: curved(spec('Orbit Drag', 0, 1, 0.001, share(1), 'Pulls orbit matter in, a drag; 0 = real', { default: 0, real: 0, gate: ['fieldEnabled', 'fieldOrbit|gridRide|orbitTidal'] }), 3),
    // Ends: 0, none: a cloud of bodies that pass through each other; 6, nature's: alpha = Collisions / 6
    // reaches 1, past which the turbulence would outrun sound (Shakura and Sunyaev). The default, 0.6, is
    // alpha 0.1, the thin disc's own (Shakura and Sunyaev's; 0.1 to 0.4 read off discs that outburst, King,
    // Pringle and Livio 2007), the disc's viscosity that carries its angular momentum out (E4, 13.12.2026)
    fieldCollisions: curved(spec('Collisions', 0, 6, 0.01, times(2), 'Higher: orbit matter flows as one gas', { default: 0.6, gate: ['fieldEnabled', 'fieldOrbit|orbitTidal'] }), 2),
    fieldPressure: spec('Pressure', 0, 1, 0.01, share(0), 'Higher: orbit gas pushes itself apart', { default: 0, gate: ['fieldEnabled', 'fieldOrbit|orbitTidal'] }),
    fieldOrbitHeat: spec('Orbit Heat', 0, 1, 0.01, share(0), 'Outer orbits redder, dimmer; 100% = real', { default: 0, real: 1, gate: ['fieldEnabled', 'fieldOrbit|gridRide|orbitTidal'] })
  }),
  ...within('shape', {
    shape: spec('Shape', 0, 1, 0.01, share(0), 'Gathers its share of the field; 0 = none', { default: 0, gate: ['fieldEnabled', 'shapeA|shapeB'] }),
    shapeShare: spoken(spec('Share', 0, 1, 0.01, share(0), 'Share of nearby particles the shape takes', { default: 1, gate: ['shape'] }), 'Shape Share'),
    // Ends: 0, takes nothing; 110, where the picture stops: past it the reach holds the whole frame round the
    // smallest shape (Size 0.02), whose heights make a 16:9 frame's diagonal 102 of them
    shapeReach: curved(spoken(spec('Reach', 0, 110, 0.01, share(0), 'How far from the shape it takes particles', { default: 1, gate: ['shape'] }), 'Shape Reach'), 3),
    shapeMorph: spoken(spec('Morph', 0, 1, 0.01, share(0), 'From shape A (0%) to shape B (100%)', { default: 0, gate: ['shape'] }), 'Shape Morph'),
    shapeStagger: spoken(spec('Stagger', 0, 1, 0.01, share(0), 'Higher: particles leave one after another', { default: 0.5, gate: ['shape'] }), 'Shape Stagger'),
    shapeShuffle: spoken(spec('Shuffle', 0, 1, 0.01, share(0), 'Higher: a morph swarms; lower: melts', { default: 0, gate: ['shape'] }), 'Shape Shuffle'),
    shapeX: spoken(spec('Across', 0, 1, 0.005, share(1), 'Middle across the frame; 50% = center', { default: 0.5, gate: ['shape'] }), 'Shape Across'),
    shapeY: spoken(spec('Down', 0, 1, 0.005, share(1), 'Middle down the frame; 50% = center', { default: 0.5, gate: ['shape'] }), 'Shape Down'),
    // Ends: 0.02, where the picture stops: 0.005 draws as 0.02 does; 6, where the picture stops: 12 moves the
    // frame 9% as much as the default to 3 does
    shapeSize: curved(spoken(spec('Size', 0.02, 6, 0.005, share(1), 'Its height as a share of the frame\'s', { default: 0.5, gate: ['shape'] }), 'Shape Size'), 3),
    // Ends: the lengths a frame can be measured in (Frame Size's own); the lowest is off
    shapeMetres: said(spoken(spec('Metres', METRES_LOWEST, METRES_HIGHEST, 0.001, metres, 'Its height in metres; off at the lowest', { default: METRES_LOWEST, gate: ['shape'], words: flowMetresOff }), 'Shape Metres'), flowMetresSaid),
    shapeTurn: spoken(spec('Turn', -180, 180, 0.5, deg(1), 'Turns it on the screen; + = clockwise', { default: 0, gate: ['shape'] }), 'Shape Turn'),
    // Ends: 0.001, where the picture stops: a gather a sixteenth of a 60 Hz frame settles a particle within one
    // frame even at Bounce 100%, and the step floors it there; 3 600, an hour, the longest film: a slower
    // gather never settles within one
    shapeGather: curved(spoken(spec('Gather', 0.001, LONGEST_FILM, 0.001, seconds(2), 'Seconds a particle takes to settle', { default: 1.5, gate: ['shape'] }), 'Shape Gather'), 5),
    // Ends: 0, no overshoot; 100%, its own range: an undamped spring, ringing round its place for ever
    shapeBounce: spoken(spec('Bounce', 0, 1, 0.01, share(0), 'How far particles run past their place', { default: 0.15, gate: ['shape'] }), 'Shape Bounce'),
    // Ends: 0, no pull from outside the box; 3, where the picture stops: past it the field round the shape is
    // within the spring's core (to 6 moves the frame by 0.06 of a level)
    shapeCore: curved(spoken(spec('Core', 0, 3, 0.01, share(0), 'Pull is a spring inside it, gravity beyond', { default: 1, gate: ['shape'] }), 'Shape Core'), 2),
    // Ends: 0, sharp; 1, its own range: a scatter as wide as the shape, past which nothing of it is left to
    // soften
    shapeSpread: curved(spoken(spec('Spread', 0, 1, 0.001, share(1), 'Scatter round each place, of its height', { default: 0.004, gate: ['shape'] }), 'Shape Spread'), 3),
    // Ends: 0, still; 0.5, its own range: a circle as wide as the shape, past which nothing of it is left to
    // stir
    shapeStir: curved(spoken(spec('Stir', 0, 0.5, 0.001, share(1), 'Circle each particle runs, of its height', { default: 0.006, gate: ['shape'] }), 'Shape Stir'), 3),
    // Ends: 0, still; 30, the frame rate: half a turn in a 60 Hz frame, past which a circle reads backward
    shapeStirRate: curved(spoken(spec('Stir Rate', 0, HALF_TURN_A_FRAME, 0.05, perSecond(2), 'Turns a second round its circle', { default: 1.5, gate: ['shape', 'shapeStir'] }), 'Shape Stir Rate'), 2),
    shapeStirSpread: spoken(spec('Stir Spread', 0, 1, 0.01, share(0), 'How unlike one another the circles are', { default: 0.5, gate: ['shape', 'shapeStir'] }), 'Shape Stir Spread'),
    shapeStirRateSpread: spoken(spec('Rate Spread', 0, 1, 0.01, share(0), 'How unlike one another their paces are', { default: 0.4, gate: ['shape', 'shapeStir'] }), 'Shape Stir Rate Spread'),
    shapeStirClockwise: spoken(spec('Clockwise', 0, 1, 0.01, share(0), 'Share circling clockwise; 50% = mixed', { default: 0.5, gate: ['shape', 'shapeStir'] }), 'Shape Stir Clockwise'),
    // Ends: 0.01, precision: nearer, a shape of the shallowest field (500) stands within the near plane's reach
    // (NEAR_DEPTH, 1 scene unit); 3, where the picture stops (to 6 moves nothing)
    shapeDepth: spoken(spec('Depth', 0.01, 3, 0.01, times(2), 'Nearer at lower; 1 = at the hole\'s depth', { default: 1, gate: ['shape'] }), 'Shape Depth'),
    shapeFace: spoken(spec('Face Camera', 0, 1, 0.01, share(0), 'Turns it to face the camera', { default: 1, gate: ['shape'] }), 'Shape Face Camera')
  }),
  ...within('lighting', {
    // Ends: 0, dark; 640, where the picture stops: four times it moves the frame by 0.1 levels of 255
    baseBrightness: curved(spec('Base Brightness', 0, 640, 0.1, times(1), 'Multiplies every particle\'s brightness', { default: 1.0, gate: ['fieldEnabled', 'lightEnergy'] }), 5),
    // Ends: 0, dark: no particle gives off light; 1 000, where the picture stops: the faintest particle of
    // the default field (Min Opacity 0.02, Min Size 0.3 px, its light spread over a pixel) lays 1.8 times
    // white on its pixel a 60th there, so all of the field but what a hole's well dims is white
    lightEnergy: curved(spec('Light Energy', 0, 1000, 0.01, times(2), 'Light of a particle; 1 = white when still', { default: 2, gate: ['fieldEnabled'] }), 4),
    // Ends: 0, none: light climbs out of the well undimmed; 24, where the picture stops: 48 moves the frame 14%
    // as much as the default to 3 does
    gravityRedshift: curved(spoken(spec('Redshift', 0, 24, 0.01, times(2), 'Light lost leaving the well; 1 = real', { default: 1, real: 1 }), 'Gravitational Redshift'), 3),
    // Ends: 0, none; 48, precision: by 192 a card's float overflows and the frame is dark
    particleDoppler: curved(spoken(spec('Doppler', 0, 48, 0.01, times(2), 'Light shifted by its speed; 1 = real', { default: 1, real: 1, gate: ['fieldEnabled|orbitCount|starSystem'] }), 'Particle Doppler'), 3),
    // Ends: 0, none: a shift moves only the colour; 192, precision: by 768 a card's float overflows and the frame is
    // dark
    particleBeam: curved(spoken(spec('Beaming', 0, 192, 0.05, plain(2), 'Brightness as this power of the shift', { default: 4, real: 4 }), 'Beaming'), 3),
    // Ends: 0, no tint; 16, where the picture stops: four times it moves the frame by 0.3 levels of 255
    particleDopplerTint: curved(spoken(spec('Doppler Tint', 0, 16, 0.05, times(2), 'Color turned per doubling of the shift', { default: 1, real: 'none', gate: ['fieldEnabled|orbitCount'] }), 'Particle Doppler Tint'), 2),
    // Ends: 1 000, nature's: the coldest discs that shine, round a young star; 10 000 000, nature's: a stellar
    // hole's disc near its Eddington rate, and where the picture stops, the whole disc out to a hundred inner
    // edges then in Rayleigh and Jeans's tail, one blue white. No real value: a disc's heat is its hole's mass
    // and feeding, which the scene does not have
    discKelvin: curved(spec('Disc Temperature', 1000, 10000000, 100, kelvin(0), 'Heat of a disc\'s hottest ring', { default: 20000, gate: ['fieldOrbitHeat|flowTraceHeat'] }), 3),
    // Ends: 0, all alike; 380, where the picture stops: four times it moves the frame by 0.7 levels of 255
    particleLightSpread: curved(spoken(spec('Light Spread', 0, 380, 0.01, plain(2), 'How much the particles differ in light', { default: 0.6, gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Light Spread'), 5),
    // Ends: -4, where the picture stops: -8 moves the frame 16% as much as the default to -4 does; 8, where
    // the picture stops: 16 moves it 13% as much as the default to 8 does (1080p stills at Size 1.5)
    depthFade: spec('Depth Fade', -4, 8, 0.05, times(2), 'Power light falls with distance; 1 = real', { default: 1.0, real: 1, gate: ['fieldEnabled', 'lightEnergy'] }),
    // A newborn's own light, drawn evenly from this share to 1 (G9). Ends: 0 and 1, its own range: 1 lights every
    // newborn alike
    particleGlowLeast: spec('Glow Floor', 0, 1, 0.01, share(0), 'Least light a new particle can start with', { default: 0.3, gate: ['fieldEnabled', 'lightEnergy'] }),
    minOpacity: spec('Min Opacity', 0, 1, 0.01, share(0), 'Floor for the faintest particles', { default: 0.02, gate: ['fieldEnabled', 'lightEnergy'] }),
    maxOpacity: spec('Max Opacity', 0, 1, 0.01, share(0), 'Ceiling for the brightest particles', { default: 1.0, gate: ['fieldEnabled', 'lightEnergy'] }),
    // Ends: 0, none; 640, where the picture stops: four times it moves the frame by 0.8 levels of 255
    pulseIntensity: curved(spec('Pulse Intensity', 0, 640, 0.05, plain(2), 'Strength of the brightness pulse', { default: 1, gate: ['fieldEnabled', 'lightEnergy'] }), 5),
    // Ends: 0, no pulse; 94, the frame rate: the fastest beat (2 radians a second times this) is half a cycle
    // in a 60 Hz frame
    pulseSpeedMultiplier: curved(spec('Pulse Speed', 0, 94, 0.1, times(1), 'Pulse rate; 0 = no pulse', { default: 1.0, gate: ['fieldEnabled', 'lightEnergy', 'pulseIntensity'] }), 2),
    // Ends: 0, the colour ahead; 10, where the picture stops: the turn a tenth of the way to the corner, past
    // which all is the edges' colour but a spot (to 20 moves the frame by under half a level)
    flightTintGradient: curved(spec('Flight Tint Gradient', 0, 10, 0.05, plain(2), 'Higher: red begins nearer the center', { default: 1.7, gate: ['fieldEnabled'] }), 2),
    flightTintLimit: spec('Flight Tint Limit', 0, 1, 0.01, share(0), 'Most of a color the tint replaces', { default: 0.8, gate: ['fieldEnabled'] }),
    // In c, as the flight is. Ends: 0, any flight; 1 760, its own range: the fastest flight, Base Speed's top
    // times a blast's burst at its top (8.8 × (1 + 199), Burst Speed)
    flightTintFrom: curved(spec('Flight Tint From', 0, FASTEST_FLIGHT, BASE_SPEED_STEP, lightSpeeds(3), 'Flight speed where the tint begins', { default: 0.059, gate: ['fieldEnabled'] }), 3),
    // Ends: 0, any flight; 1 760, as Flight Tint From's: the fastest flight there is
    flightTintFull: curved(spec('Flight Tint Full', 0, FASTEST_FLIGHT, BASE_SPEED_STEP, lightSpeeds(3), 'Flight speed where the tint is whole', { default: 0.356, gate: ['fieldEnabled'] }), 3)
  }),
  ...within('black-hole', {
    // Ends: 0, none; 102, where the picture stops: the shadow covers a 16:9 frame to its corners
    blackHoleSize: curved(spoken(spec('Size', 0, 102, 0.1, percent(1), 'Shadow radius, % of short side; 0 = none', { default: 8 }), 'Black Hole Size'), 2),
    // What the scene's lengths and times are in life (life_size.ts): it moves nothing drawn. Ends: 0.1, nature's, about
    // the least star that burns and under any dead star; 1e11, nature's: the heaviest holes measured (TON 618, some 4e10 to 7e10)
    blackHoleMass: curved(said(spoken(spec('Mass', 0.1, 1e11, 0.1, suns, 'Sets km and seconds; the picture stays', { default: HOLE_SUNS }), 'Black Hole Mass'), sunsText), 'log'),
    // Ends: 0, none; 2 700, where the picture stops: a sphere past the frame's corners at the smallest hole
    // (1 020 radii, 2 650 Schwarzschild radii) takes all the frame holds
    horizonScale: curved(spec('Event Horizon', 0, HORIZON_SCALE_MAX, 0.05, times(2), 'Radius of no return; 1 = real, 0 = none', { default: 1, real: 1, gate: ['blackHoleSize', 'fieldEnabled|orbitCount|flowA|flowB|flowC'] }), 5),
    // Ends: 0, none; 0.998, nature's: as far as infalling matter spins a hole up (Thorne)
    blackHoleSpin: spoken(spec('Spin', 0, 0.998, 0.002, plain(3), 'How fast the hole turns; 0 = not at all', { default: 0, gate: ['blackHoleSize'] }), 'Black Hole Spin'),
    // Ends: 0° and 180°, its own range: the axis at the camera and turned over
    spinTilt: spec('Spin Tilt', 0, 180, 1, deg(0), '0° = axis at you · 90° = seen side-on', { default: 80, gate: ['blackHoleSpin|gridHorizon|starSystem=neutron|spinAxisLine'] }),
    spinAxis: spec('Spin Axis', -180, 180, 1, deg(0), 'Axis direction on screen; 0° = up', { default: 0, gate: ['blackHoleSpin|gridHorizon|starSystem=neutron|spinAxisLine'] }),
    // Ends: 0, none: space is not carried round; 5.2, the frame rate: at the fastest spin (0.998) space round the
    // default hole turns half a turn in a 60 Hz frame at 0.539 r_s, the nearest a horizon takes (leastCapture
    // and noReturn in units.ts), where Kerr's omega is 0.924 radians for each r_s / c, past which what it
    // carries there reads backward (scripts/laws/ends.mjs)
    frameDrag: curved(spec('Frame Drag', 0, 5.2, 0.1, times(1), 'How hard spin swirls particles; 1 = real', { default: 1, real: 1, gate: ['blackHoleSpin|companionSize', 'gravityStrength'] }), 2),
    // Ends: 0, nature's: space turns as Kerr's omega gives, as the cube of the distance far out (Lense-Thirring);
    // 1.7, the frame rate: at the fastest spin and Frame Drag 1 the powers it adds (of the shadow's radius over
    // the distance, held at r_s) turn space round the default hole half a turn in a 60 Hz frame at the nearest a
    // horizon takes (scripts/laws/ends.mjs)
    frameDragFalloff: spec('Drag Falloff', 0, 1.7, 0.05, plain(2), 'Extra powers the drag fades by; 0 = real', { default: 0, real: 0, gate: ['blackHoleSpin|companionSize'] }),
    // Gravity has no edge; from about 200 radii the wake behind the hole stops changing, so the top is nature's
    // Ends: 0, none; 2 100, nature's (gravity has no edge): the reach holds the field's far end round the
    // smallest hole (2 070 radii at Size 0.1 and the default Depth)
    gravityReach: curved(spec('Gravity Reach', 0, 2100, 0.5, radii(1), 'How far gravity reaches, in hole radii', { default: 2100, real: 2100, gate: ['blackHoleSize|starSystem', 'fieldEnabled|orbitCount'] }), 3),
    // Ends: 0 and 100%, its own range: the near end of the field and its far end
    blackHoleDepth: spoken(spec('Depth', 0, 100, 1, percent(0), 'Where the hole sits, % of Field Depth', { default: 30, gate: ['fieldEnabled|gridLattice'] }), 'Black Hole Depth'),
    // Ends: -20, where the picture stops: -40 moves the frame 16% as much as the default to -20 does; 35,
    // precision: past it the step's pieces run out for some of the field (none of 24 000 at 35 after 300 and after
    // 600 steps, one at 40 and at 45, a third of a percent at 100: measure().field.rushed)
    gravityStrength: spec('Gravity', -20, 35, 0.5, times(1), 'Pull, × the stars\' gravity; below 0 pushes', { default: 1, real: 1 }),
    // Ends: 0, the pull even at every distance; 12, where the picture stops: from 12 on a doubling moves the
    // frame under a quarter of what the default to 4 does (10 to 12: 14%, 16 to 32: 8%)
    gravityFalloff: curved(spec('Pull Falloff', 0, 12, 0.05, plain(2), 'Power the pull fades by; 2 = Newton', { default: 2, real: 2, gate: ['gravityStrength'] }), 2),
    // Ends: ±1 000, where the picture stops: the stream's draw is then 20 times the circular orbit's rate, so
    // matter turns with the stream within a twentieth of an orbit, as it does at any draw past it (E21)
    orbitalStrength: spec('Orbital Force', -1000, 1000, 5, plain(0), 'Swirl around the hole; sign sets direction', { default: 0, real: 0, gate: ['blackHoleSize', 'fieldEnabled'] }),
    // Ends: 0, a medium at rest, which only brakes; 2, the law: the medium turns at the speed of light at the
    // innermost stable orbit
    orbitalSwirlSpeed: spec('Swirl Speed', 0, 2, 0.01, times(2), 'Swirl\'s speed, × a circular orbit\'s', { default: 1, real: 1, gate: ['orbitalStrength'] }),
    orbitalSpinFollow: spec('Swirl Follows Spin', 0, 1, 0.01, share(0), 'Swirl turns about the spin\'s axis', { default: 1, gate: ['blackHoleSpin|companionSize'] }),
    // Ends: 0, any spin turns the swirl; 16, where the picture stops: 32 moves the frame 7% as much as the
    // default to 4 does
    orbitalSpinFollowCurve: curved(spec('Follow Curve', 0, 16, 0.05, plain(2), 'Higher: only fast spins turn the swirl', { default: 1, gate: ['orbitalSpinFollow', 'blackHoleSpin|companionSize'] }), 2),
    gravityInertia: spec('Inertia', 0, 1, 0.01, share(0), 'Speed kept from gravity; 100% = real', { default: 1, real: 1, gate: ['fieldEnabled'] }),
    gravityRelativity: spec('Relativity', 0, 1, 0.01, share(0), 'Relativity\'s term in orbits; 100% = real', { default: 1, real: 1, gate: ['fieldEnabled|orbitCount|starSystem'] }),
    gravityFarClock: spec('Far Clock', 0, 1, 0.01, share(0), 'Time as a far camera sees it; 100% = real', { default: 1, real: 1, gate: ['fieldEnabled|orbitCount|starSystem'] }),
    // Ends: 0.1, the step above none: at 0 the hole stands where it is, which Follow off gives; 60, where the
    // picture stops: the hole trails a moving cursor by 2 / this seconds (critically damped), so 120 takes off
    // 6% as much of the trail as the default to 60 does. The page's alone: a film does not follow the cursor
    // (stepSpring, solved in closed form, settles at every corner of the two sliders, scripts/laws/ends.mjs)
    followFrequency: curved(spec('Follow Stiffness', 0.1, 60, 0.1, radPerSecond(1), 'Lower: the hole trails the cursor more', { default: 6 }), 2),
    // Ends: 0.05, the step above none: at 0 the hole rings about the cursor for ever; 13.45, where the picture
    // stops, on the page, where alone it acts: 2 s after the cursor steps, the hole's place moves by under a
    // quarter as much from 13.45 to 26.9 as from the default to 13.45 (0.249, and 0.250 a step under), at the
    // default stiffness (stepSpring, the spring solved in closed form, scripts/laws/ends.mjs)
    followDamping: curved(spec('Follow Damping', 0.05, 13.45, 0.05, plain(2), 'Below 1: the hole swings past its place', { default: 1 }), 2),
    blackHoleX: spec('Position X', 0, 1, 0.01, share(0), 'Anchor, left to right; turns Follow off', { default: 0.5 }),
    blackHoleY: spec('Position Y', 0, 1, 0.01, share(0), 'Anchor, top to bottom; turns Follow off', { default: 0.5 }),
    whiteHole: spoken(spec('White Hole', 0, 1, 0.01, share(0), 'Shadow lit as a white hole; 0 = black', { default: 0, gate: ['blackHoleSize'] }), 'White Hole Share'),
    blackHoleFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its size the hole has grown to', { default: 1, gate: ['blackHoleSize'] }), 'Black Hole Formed'),
    // Ends: 1%, precision: a hole at no depth would stand at the camera; 100%, the field's far end
    threeDNearest: curved(spoken(spec('Nearest Pivot', 0.01, 1, 0.01, share(0), 'Nearest the hole may sit, % of depth', { default: 0.05, gate: ['fieldEnabled|gridLattice'] }), 'Black Hole Nearest Pivot'), 2),
    // Ends: 0, a hard plane; 20, where the picture stops: the band reaches no more of what stands round the
    // hole (to 40 moves the frame by 0.6 of a level)
    threeDFrontDepth: curved(spoken(spec('Front Depth', 0, 20, 0.1, radii(1), 'Depth the lens takes over, in hole radii', { default: 2, gate: FRONT_BAND }), 'Front Layer Depth'), 2),
    // Ends: 0.1, where the picture stops: 0.0625 moves the frame 13% as much as the default to 0.125 does; 8,
    // where the picture stops: 16 moves it 16% as much as the default to 8 does (1080p stills of the default scene
    // with Ray Image 0: at its default 1 the rays place every stroke near the hole themselves, and the curve does
    // not show)
    threeDFrontCurve: curved(spoken(spec('Front Curve', 0.1, 8, 0.05, plain(2), 'Higher: the lens takes the band later', { default: 1, real: 1, gate: [...FRONT_BAND, 'threeDFrontDepth'] }), 'Front Layer Curve'), 2),
    // Ends: 1.05, the step above 1, which the fade divides by its excess; 24, where the picture stops: 48 moves
    // the frame 20% as much as the default to 6 does
    threeDFrontLetGo: curved(spoken(spec('Front Let Go', 1.05, 24, 0.05, times(2), 'Higher: the lens\'s reach fades out slower', { default: 2, gate: ['companionSize|threeDImage'] }), 'Front Layer Let Go'), 3),
    threeDFrontWaves: spoken(spec('Front Waves', 0, 1, 0.01, share(0), 'Matter front moves what is in front too', { default: 0, real: 1, gate: ['blast'] }), 'Front Layer Waves')
  }),
  ...within('neutron-star', {
    // Ends: 1 000 K, where the picture stops: a dark star; 10^10 K, where it stops: one blue white, which Neutron
    // Star brightens
    neutronHeat: decades(spoken(spec('Pole Heat', 1000, 10000000000, 1000, kelvin(0), 'Heat at its magnetic poles', { default: 1000000, gate: ['starSystem=neutron'] }), 'Neutron Star Pole Heat')),
    // Ends: 1, its own range: poles no hotter than the equator; 10, where the picture stops (to 19 moves
    // nothing)
    neutronCaps: spoken(spec('Cap Contrast', 1, 10, 0.05, times(2), 'Poles over equator in heat; 1 = even', { default: 2, gate: ['starSystem=neutron'] }), 'Neutron Star Cap Contrast'),
    // Ends: 0° and 180°, its own range: the magnetic axis on the spin's and turned over
    neutronTilt: spoken(spec('Magnetic Tilt', 0, 180, 1, deg(0), 'Magnetic axis from the spin axis', { default: 30, gate: ['starSystem=neutron'] }), 'Neutron Star Magnetic Tilt'),
    // Ends: 0, none; 3·10^7 K, nature's, an accreting pulsar's hot spot, where the picture has long stopped:
    // above 10^5 K the spot is one blue white
    neutronSpot: curved(spoken(spec('Hot Spot', 0, 30000000, 10000, kelvin(0), 'Heat of a spot at its north pole; 0 = none', { default: 0, gate: ['starSystem=neutron'] }), 'Neutron Star Hot Spot'), 3),
    // Ends: 0.2°, past nature's least, the polar cap of the slowest pulsars (sqrt(R Ω / c) at 12 s, 0.26°);
    // 90°, its own range: a hemisphere
    neutronSpotSize: spoken(spec('Spot Size', 0.2, 90, 0.1, deg(1), 'The hot spot\'s radius round the pole', { default: 12, gate: ['starSystem=neutron', 'neutronSpot'] }), 'Neutron Star Spot Size'),
    // Ends: 0, 1 gauss, the beam at its lowest; 10^16 G, where the picture stops: 10^20 draws the same
    neutronField: said(spoken(spec('Dipole Field', 0, 16, 0.1, gauss, 'Field at its magnetic poles', { default: 14, gate: ['starSystem=neutron', 'neutronLoopLight|neutronBeam', 'neutronTwist|neutronBeam'] }), 'Neutron Star Dipole Field'), gaussSaid),
    // Its top is nature's: the largest twist a static field of any star holds, the
    // shallowest's, 1.127 rad at a radius of 15 Schwarzschild radii (magnetosphere.ts); past a star's own largest no static field
    // exists, its magnetosphere opens, and the field is drawn at that largest
    // Ends: 0, none: an untwisted field; 1.13, nature's, as the comment above says
    neutronTwist: spoken(spec('Field Twist', 0, 1.13, 0.01, rad(2), 'Twist of its most twisted loop; 0 = none', { default: 0, real: 0, gate: ['starSystem=neutron'] }), 'Neutron Star Field Twist'),
    // Ends: 0, none; 3 000, where the picture stops: four times it moves the frame by 2 levels of 255
    neutronLoopLight: curved(spoken(spec('Loop Light', 0, 3000, 0.01, times(2), 'Twisted loops\' faint light; 0 = none', { default: 0, real: 'none', gate: ['starSystem=neutron', 'neutronTwist'] }), 'Neutron Star Loop Light'), 7),
    // Ends: 2 px, where the picture stops (to 0.5 moves nothing); 4 000 px, where the picture stops: a bell
    // wider than a 4K frame's long side (3 840 px) lights it evenly
    neutronLoopWidth: curved(spoken(spec('Loop Width', 2, 4000, 0.5, px(1), 'Width of the loops\' light', { default: 16, gate: ['starSystem=neutron', 'neutronTwist', 'neutronLoopLight'] }), 'Neutron Star Loop Width'), 3),
    // Ends: ±30, the frame rate: half a turn in a 60 Hz frame (a pulsar's hundreds of turns no frame shows)
    neutronTurn: curved(spoken(spec('Star Turn', -HALF_TURN_A_FRAME, HALF_TURN_A_FRAME, 0.01, perSecond(2), 'Turns a second about its axis; sign: way', { default: 0.2, gate: ['starSystem=neutron'] }), 'Neutron Star Turn'), 3),
    // Ends: ±180°, its own range: a whole turn round
    neutronPhase: spoken(spec('Star Phase', -180, 180, 1, deg(0), 'Its turn\'s start; Star Turn adds to it', { default: 0, gate: ['starSystem=neutron'] }), 'Neutron Star Phase'),
    // Ends: 0, none; 4 000, where the picture stops: four times it moves the frame by 1 level of 255
    neutronBeam: curved(spoken(spec('Radio Beams', 0, 4000, 0.01, times(2), 'Beams from its magnetic poles; 0 = none', { default: 0, real: 'none', gate: ['starSystem=neutron'] }), 'Neutron Star Radio Beams'), 7),
    // Ends: 0.0001, where the picture stops: the light cylinder on the star, so the beam is as wide as it goes; 1
    // 000, where it stops: a beam under a pixel
    neutronPeriod: decades(spoken(spec('Pulsar Period', 0.0001, 1000, 0.0001, seconds(4), 'The longer its turn, the narrower beams', { default: 1, gate: ['starSystem=neutron', 'neutronBeam'] }), 'Neutron Star Pulsar Period')),
    // Ends: 0, the surface itself; 10, where the picture stops: past it a beam opens further only beyond where the radio
    // leaves, 280 star radii out at a period of a second, and a fast pulsar's is held where its last open line runs level
    neutronBeamHeight: curved(spoken(spec('Emission Height', 0, 10, 0.05, times(2), 'Where the radio leaves; 1 = as measured', { default: 1, real: 1, gate: ['starSystem=neutron', 'neutronBeam'] }), 'Neutron Star Emission Height'), 2),
    // Ends: 1, the shadow's rim: a glow on the poles; 1 100, where the picture stops: past the corner of the frame at
    // the smallest hole
    neutronBeamReach: curved(spoken(spec('Beam Reach', 1, FRAME_REACH, 1, radii(0), 'How far out the beams are seen, radii', { default: 60, gate: ['starSystem=neutron', 'neutronBeam'] }), 'Neutron Star Beam Reach'), 3),
    neutronBend: spoken(spec('Surface Bend', 0, 1, 0.01, share(0), 'Its gravity bends, reddens its light', { default: 1, real: 1, gate: ['starSystem=neutron'] }), 'Neutron Star Surface Bend'),
    neutronShade: spoken(spec('Limb Darkening', 0, 1, 0.01, share(0), 'Dimmer toward the rim; 60% = real', { default: 0.6, real: 0.6, gate: ['starSystem=neutron'] }), 'Neutron Star Limb Darkening'),
    // Ends: 0, none: the surface's turn shifts none of its light; 12, where the picture stops: the shift is the
    // Doppler factor to this power, so the side turning away has gone black and the side coming on white, and
    // 24 moves the frame 17% as much as the default to 12 does (1080p stills, spin 0.5)
    neutronDoppler: spoken(spec('Turn Doppler', 0, 12, 0.05, times(2), 'Shift by its spin\'s turn; 1 = real', { default: 1, real: 1, gate: ['starSystem=neutron', 'blackHoleSpin|companionSize'] }), 'Neutron Star Turn Doppler')
  }),
  ...within('planet', {
    // Ends: ±90°, its own range: the poles
    planetLatitude: spoken(spec('Facing Latitude', -90, 90, 0.1, deg(1), 'Latitude at its middle; + = north to you', { default: 15, gate: ['starSystem=planet'] }), 'Planet Facing Latitude'),
    planetLongitude: spoken(spec('Facing Longitude', -180, 180, 0.1, deg(1), 'Longitude at its middle; + = east', { default: 15, gate: ['starSystem=planet'] }), 'Planet Facing Longitude'),
    planetRoll: spoken(spec('Roll', -180, 180, 0.5, deg(1), 'North turned on screen; + = to the left', { default: 0, gate: ['starSystem=planet'] }), 'Planet Roll'),
    // Ends: ±10 800, the frame rate: half a turn in a 60 Hz frame, past which the turn reads backward
    planetSpin: curved(spec('Planet Spin', -HALF_TURN_DEGREES, HALF_TURN_DEGREES, 0.05, degPerSecond(2), 'Degrees a second; + = the Earth\'s way', { default: 0.5, gate: ['starSystem=planet'] }), 3),
    // Ends: ±2, its own range: two radii from the middle puts the sun straight behind the planet
    planetSunX: spoken(spec('Sun Across', -2, 2, 0.01, times(2), 'No star in the list: its sun, to the right', { default: -0.4, gate: ['starSystem=planet without a star'] }), 'Planet Sun Across'),
    // Ends: ±2, as Sun Across's: two radii from the middle puts the sun straight behind it
    planetSunY: spoken(spec('Sun Up', -2, 2, 0.01, times(2), 'No star in the list: its sun, upward', { default: 0.35, gate: ['starSystem=planet without a star'] }), 'Planet Sun Up'),
    planetNight: spoken(spec('Night Light', 0, 1, 0.01, share(0), 'Light its night side keeps', { default: 0.06, gate: ['starSystem=planet'] }), 'Planet Night Light'),
    planetHaze: spoken(spec('Air', 0, 1, 0.01, share(0), 'Air seen at its rim; 0 = none', { default: 0, gate: ['starSystem=planet'] }), 'Planet Air'),
    // The band of the sun's height, its sine, over which the air's glow comes on (G9). Ends: -1, the sun straight
    // below, and 0, the horizon: below the horizon is where twilight lies (the Earth's ends near 18°
    // down, a sine of -0.31)
    planetTwilightFrom: spoken(spec('Twilight From', -1, 0, 0.01, plain(2), 'Sun height (sine) the air glow starts at', { default: -0.3, gate: ['starSystem=planet', 'planetHaze'] }), 'Planet Twilight From'),
    // Ends: 0, the horizon, a glow that is full as the sun rises; 1, the zenith, its own range
    planetTwilightFull: spoken(spec('Twilight Full', 0, 1, 0.01, plain(2), 'Sun height (sine) the air glows fully at', { default: 0.6, gate: ['starSystem=planet', 'planetHaze'] }), 'Planet Twilight Full'),
    // Ends: 0, still; 180°, its own range: a swing of half a turn round the planet
    planetParallax: curved(spoken(spec('Tilt Parallax', 0, 180, 1, deg(0), 'Swing round it at a phone\'s full tilt', { default: 20, gate: ['starSystem=planet without a star'] }), 'Planet Tilt Parallax'), 2)
  }),
  // The look of the list's real Earth and the flight round it (earth.ts): the Nile's delta by day from the space station by its defaults
  ...within('earth', {
    earthFlight: spoken(choice('Camera', EARTH_CAMERAS, 'Whose camera sees it', { default: 1, gate: ['starSystem=earth'] }), 'Earth Camera'),
    earthPlace: spoken(choice('Place', EARTH_PLACES, 'Whose fine maps it wears', { default: 1, gate: ['starSystem=earth'] }), 'Earth Place'),
    // Ends: ±90° and ±180°, their own ranges
    earthLatitude: spoken(spec('Latitude', -90, 90, 0.01, deg(2), 'Of the ground under the camera', { default: 28.09, gate: ['starSystem=earth'] }), 'Earth Latitude'),
    earthLongitude: spoken(spec('Longitude', -180, 180, 0.01, deg(2), 'Of the ground under the camera', { default: 30.76, gate: ['starSystem=earth'] }), 'Earth Longitude'),
    // Ends: 120, over the air, whose law follows a ray from outside it; 2 000 000, past the place between the Earth and the Sun
    // a million and a half away its photographs are taken from
    earthHeight: curved(spoken(spec('Height', EARTH_LOWEST, 2000000, 1, km, 'Over the ground; the station\'s is 420', { default: 419, gate: ['earthFlight'] }), 'Earth Height'), 6),
    // Ends: 0.2, where the maps stop: a pixel of the finest is ten of the frame's; 120, a lens as wide as there is
    earthLens: curved(spoken(spec('Lens', 0.2, 120, 0.01, deg(2), 'Degrees from the foot to the head', { default: 53.57, gate: ['earthFlight'] }), 'Earth Lens'), 2),
    // Ends: -20, over the horizon, all of it sky; 90, straight down
    earthDown: spoken(spec('Look Down', -20, 90, 0.01, deg(2), 'Under the level; the edge lies at 20', { default: 38, gate: ['earthFlight'] }), 'Earth Look Down'),
    earthHeading: spoken(spec('Heading', -180, 180, 0.01, deg(2), 'Where it looks: 0 north, 90 east', { default: 39.84, gate: ['starSystem=earth'] }), 'Earth Heading'),
    earthRoll: spoken(spec('Roll', -180, 180, 0.01, deg(2), 'The horizon\'s tilt', { default: 0, gate: ['starSystem=earth'] }), 'Earth Roll'),
    earthCourse: spoken(spec('Course', -180, 180, 0.1, deg(1), 'Where it flies: 0 north, 90 east', { default: 44.8, gate: ['earthFlight', 'earthTime'] }), 'Earth Course'),
    // Ends: 0, still; 3 000, where the picture stops: from far off the Earth turns twelve degrees a second, and from a station's
    // height the ground is gone in one
    earthTime: curved(spoken(spec('Time', 0, 3000, 0.1, times(1), 'How fast it flies; 1 = as in life', { default: 1, real: 1, gate: ['earthFlight'] }), 'Earth Time'), 5),
    // Ends: 0, it flies on; 40 000, once round the Earth
    earthStretch: curved(spoken(spec('Stretch', 0, 40000, 1, km, 'Flown, then it starts over; 0 = on', { default: 400, gate: ['earthFlight', 'earthTime'] }), 'Earth Stretch'), 4),
    // Ends: 0, a cut; 10, a slow dissolve's
    earthDissolve: spoken(spec('Dissolve', 0, 10, 0.1, seconds(1), 'How long the start comes in over the end', { default: 2, gate: ['earthFlight', 'earthTime', 'earthStretch'] }), 'Earth Dissolve'),
    earthSunAt: spoken(spec('Sun Direction', -180, 180, 0.01, deg(2), 'By the compass, where it starts', { default: 175, gate: ['starSystem=earth without a star'] }), 'Earth Sun Direction'),
    // Ends: ±90°, its own range
    earthSunUp: spoken(spec('Sun Height', -90, 90, 0.01, deg(2), 'Over the horizon, where it starts', { default: 69, gate: ['starSystem=earth without a star'] }), 'Earth Sun Height'),
    earthClouds: spoken(choice('Clouds', EARTH_CLOUDS, 'How finely they stand in the round', { default: 2, gate: ['starSystem=earth', 'earthPlace', 'earthAir'] }), 'Earth Clouds'),
    // Ends: 0, a dull sea with no light on it; 48, where the picture stops: four times it moves the frame by 0.4
    // levels of 255
    earthWind: curved(spoken(spec('Sea Wind', 0, 48, 0.01, times(2), 'Against that day\'s; 0 = the map alone', { default: 1, real: 1, gate: ['starSystem=earth', 'earthPlace', 'earthAir'] }), 'Earth Sea Wind'), 3),
    earthPhoto: spoken(spec('Photographed Light', 0, 1, 0.01, share(0), 'Of the crew\'s pictures, near where taken', { default: 1, gate: ['starSystem=earth', 'earthAir'] }), 'Earth Photographed Light'),
    // Ends: 0, none; 4, where the picture stops: the ground behind it is a white veil
    earthAir: curved(spoken(spec('Air', 0, 4, 0.01, times(2), 'Its haze and blue edge; 1 = real', { default: 1, real: 1, gate: ['starSystem=earth'] }), 'Earth Air'), 2),
    // Ends: 0, none, a pale sunset; 16 000, where the picture stops: four times it moves the frame by 0.1 levels of
    // 255
    earthOzone: curved(spoken(spec('Ozone', 0, 16000, 0.01, times(2), 'The blue over a sunset; 1 = real', { default: 1, real: 1, gate: ['starSystem=earth', 'earthAir'] }), 'Earth Ozone'), 8),
    earthNight: curved(spoken(spec('Night Light', 0, 1, 0.001, share(1), 'Light its night side keeps', { default: 0, real: 0, gate: ['starSystem=earth'] }), 'Earth Night Light'), 3),
    // Ends: where the picture stops: black at -8 by day, white at 10 by night
    earthExposure: spoken(spec('Exposure', -8, 10, 0.01, stops, 'Over white ground at noon', { default: 0.22, gate: ['starSystem=earth'] }), 'Earth Exposure'),
    // Ends: 500, where the picture stops: a quarter of it draws the same; 190 000, where the picture stops: four
    // times it moves the frame by 0.5 levels of 255
    earthWhite: curved(spoken(spec('White', 500, 190000, 10, kelvin(0), 'The light its camera prints as white', { default: 5760, gate: ['starSystem=earth'] }), 'Earth White'), 3),
    // Ends: 0.01, where the picture stops: a flat gray; 750, where the picture stops: black but for the brightest
    // places
    earthContrast: curved(spoken(spec('Contrast', 0.01, 750, 0.01, times(2), 'Of the print against the light seen', { default: 1.3, real: 1, gate: ['starSystem=earth'] }), 'Earth Contrast'), 5),
    // Ends: 0, gray; 750, where the picture stops: black but for the purest colors
    earthColor: curved(spoken(spec('Color', 0, 750, 0.01, times(2), 'Of the print against the light seen', { default: 1.45, real: 1, gate: ['starSystem=earth'] }), 'Earth Color'), 5),
    // Ends: 0, as the eye sees it; 48, where the picture stops: four times it draws the same
    earthClear: curved(spoken(spec('Clear', 0, 48, 0.01, times(2), 'The noon haze the print takes off', { default: 0.7, real: 0, gate: ['starSystem=earth', 'earthAir'] }), 'Earth Clear'), 4),
    // Ends: 0, none; 190, where the picture stops: four times it moves the frame by 0.5 levels of 255
    earthFalloff: curved(spoken(spec('Lens Falloff', 0, 190, 0.01, times(2), 'Darker corners; 1 = a plain lens', { default: 0.3, gate: ['starSystem=earth'] }), 'Earth Lens Falloff'), 5)
  }),
  // The look of a star seen near (sun.ts): the Sun by its defaults. Its size, its heat and its light are its row's
  ...within('sun', {
    sunSeen: spoken(choice('Seen in', SUN_LIGHTS, 'Its face, or its hot gas in ultraviolet', { default: 0, gate: ['starSystem=sun'] }), 'Sun Seen in'),
    sunTint: spoken(choice('Colors by', SUN_EYES, 'The eye\'s, or a telescope\'s own', { default: 0, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Colors by'),
    sunLongitude: spoken(spec('Longitude', -180, 180, 0.01, deg(2), 'The place of it that faces the camera', { default: 0, gate: ['starSystem=sun'] }), 'Sun Longitude'),
    sunTilt: spoken(spec('Latitude', -90, 90, 0.01, deg(2), 'The Sun\'s, from the Earth: up to 7.25°', { default: 0, gate: ['starSystem=sun'] }), 'Sun Latitude'),
    sunRoll: spoken(spec('Roll', -180, 180, 0.5, deg(1), 'Its north, turned from up', { default: 0, gate: ['starSystem=sun'] }), 'Sun Roll'),
    // Ends: 0, still; 25, the frame rate: a turn a second
    sunPace: curved(spoken(spec('Turning', 0, 25, 0.01, plain(2), 'Days a second; the Sun turns in 25', { default: 0.2, gate: ['starSystem=sun'] }), 'Sun Turning'), 3),
    // Ends: 0, its own range; 365, its own range: fourteen turns
    sunClock: spoken(spec('Days', 0, 365, 0.01, plain(2), 'Days it has turned; a film moves it', { default: 0, gate: ['starSystem=sun'] }), 'Sun Days'),
    // Ends: 0, still; 10, the frame rate: a granule's whole life in six frames
    sunLife: curved(spoken(spec('Time Speed', 0, 10, 0.0001, solarPace, 'Of all but its turning; 1 = as in life', { default: 0.08, real: 0.0021, gate: ['starSystem=sun', 'sunSeen|sunGranules|sunActivity'] }), 'Sun Time Speed'), 3),
    // Ends: 0 and 1 000, its own range: lives past it are other granules of the same kind
    sunAge: curved(spoken(spec('Granule Clock', 0, 1000, 0.01, plain(2), 'In a granule\'s lives; a film moves it', { default: 0, gate: ['starSystem=sun', 'sunSeen|sunGranules|sunActivity'] }), 'Sun Granule Clock'), 2),
    // Ends: 0, a flat disc, as telescopes' pictures are often levelled; 128, where the picture stops: four times it
    // moves the frame by 0.3 levels of 255
    sunLimb: curved(spoken(spec('Limb Darkening', 0, 128, 0.01, times(2), 'Its rim against its middle; 1 = real', { default: 1, real: 1, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Limb Darkening'), 4),
    // Ends: 0, smooth; 750, where the picture stops: four times less moves the frame by 4 levels of 255
    sunGranules: curved(spoken(spec('Granules', 0, 750, 0.01, times(2), 'How far its boiling cells stand out', { default: 1, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Granules'), 5),
    // Ends: 0.02, where the picture stops: cells too fine to see; 500, where it stops: one cell is the whole face
    sunCells: curved(spoken(spec('Granule Size', 0.02, 500, 0.001, percent(3), '% of its radius; a red giant some 45', { default: 0.187, real: 0.187, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Granule Size'), 5),
    sunActivity: spoken(spec('Activity', 0, 1, 0.01, share(0), 'How many active regions; 0 = none', { default: 0.6, gate: ['starSystem=sun'] }), 'Sun Activity'),
    // Ends: 0, none; 4, nature's: the greatest spots seen
    sunSpots: curved(spoken(spec('Spot Size', 0, 4, 0.01, times(2), 'Against a common spot; 0 = none', { default: 1, gate: ['starSystem=sun', 'sunActivity'] }), 'Sun Spot Size'), 2),
    // Ends: 0, none; 128, where the picture stops: four times it moves the frame by 0.3 levels of 255
    sunPenumbra: curved(spoken(spec('Spot Fibers', 0, 128, 0.01, times(2), 'Threads round a spot, seen from near', { default: 1, gate: ['starSystem=sun', '!sunSeen', 'sunActivity', 'sunSpots'] }), 'Sun Spot Fibers'), 4),
    // Past 4 a grain is carried so far in its life that its fibre is crumpled: from 6 on it shows
    sunFlow: curved(spoken(spec('Spot Flow', 0, 4, 0.01, times(2), 'How fast a spot\'s grains and flows go', { default: 1, real: 1, gate: ['starSystem=sun', '!sunSeen', 'sunActivity', 'sunSpots'] }), 'Sun Spot Flow'), 2),
    // At 3.33 a wave is dark between its crests; past that its light would be less than none
    sunWaves: spoken(spec('Spot Waves', 0, 3.33, 0.01, times(2), 'Light that runs out along the threads', { default: 1, gate: ['starSystem=sun', '!sunSeen', 'sunActivity', 'sunSpots', 'sunFlow'] }), 'Sun Spot Waves'),
    // By 64 every point is burnt white
    sunShed: curved(spoken(spec('Spot Bright Points', 0, 64, 0.01, times(2), 'Knots of its field, borne off round it', { default: 1, gate: ['starSystem=sun', '!sunSeen', 'sunActivity', 'sunSpots', 'sunGranules'] }), 'Sun Spot Bright Points'), 4),
    sunFieldLines: spoken(spec('Field Lines', 0, 1, 0.01, share(0), 'Lines of its magnetic field over its face', { default: 0, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Field Lines'),
    // The texture the lines are followed in holds 16 384
    sunFieldCount: spoken(spec('Field Line Count', 0.1, 16, 0.1, plain(1), 'Lines over the whole star, in thousands', { default: 3, gate: ['starSystem=sun', '!sunSeen', 'sunFieldLines'] }), 'Sun Field Line Count'),
    sunFieldWaves: spoken(spec('Field Waves', 0, 1, 0.01, share(0), 'Waves that run up the lines from a spot', { default: 1, gate: ['starSystem=sun', '!sunSeen', 'sunFieldLines'] }), 'Sun Field Waves'),
    // Ends: 0, none; 1, all of it: a mirror. Nature's by the two sounds' speeds (TURNED_BACK of sun.ts)
    sunFieldReflection: spoken(spec('Wave Reflection', 0, 1, 0.01, share(0), 'What of a wave turns back 2,000 km up', { default: 0.78, real: 0.78, gate: ['starSystem=sun', '!sunSeen', 'sunFieldLines', 'sunFieldWaves'] }), 'Sun Wave Reflection'),
    // Ends: 0, still; 24, where the law stops: a loop of 40 000 km swings by a tenth of its length
    sunFieldSway: curved(spoken(spec('Line Sway', 0, 24, 0.01, times(2), 'How far the lines swing to and fro', { default: 1, real: 1, gate: ['starSystem=sun', '!sunSeen', 'sunFieldLines'] }), 'Sun Line Sway'), 2),
    sunFieldUnder: spoken(spec('Field Backdrop', 0, 1, 0.01, share(0), 'How dark the picture is under the lines', { default: 0.93, gate: ['starSystem=sun', '!sunSeen', 'sunFieldLines'] }), 'Sun Field Backdrop'),
    sunPolarity: spoken(spec('Polarity', 0, 1, 0.01, share(0), 'Blue: its field comes out · red: goes in', { default: 0, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Polarity'),
    // Ends: 0, none; 6, where the picture stops: patches white at the limb
    sunFaculae: curved(spoken(spec('Faculae', 0, 6, 0.01, times(2), 'Bright patches near the limb', { default: 1, gate: ['starSystem=sun', '!sunSeen', 'sunActivity', 'sunSpots'] }), 'Sun Faculae'), 2),
    // Ends: 0, round; 4, a supergiant's limb out by a tenth; 2 000, where the picture stops: its rays cover the frame
    sunUneven: curved(spoken(spec('Uneven Limb', 0, 2000, 0.01, times(2), 'How far from round a giant is', { default: 0, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Uneven Limb'), 6),
    // Ends: 0, none; 160 000, where the picture stops: four times it moves the frame by 0.3 levels of 255
    sunAir: curved(spoken(spec('Thin Air', 0, 160000, 0.01, times(2), 'A giant\'s wide faint atmosphere', { default: 0, gate: ['starSystem=sun', '!sunSeen'] }), 'Sun Thin Air'), 10),
    // Ends: 0, sharp; 1 600, where the picture stops: its light spread too thin to see
    sunSoft: curved(spoken(spec('Softness', 0, 1600, 0.1, percent(1), 'The telescope\'s blur, % of its radius', { default: 0, gate: ['starSystem=sun'] }), 'Sun Softness'), 4),
    // Ends: 0, one picture; 3, where the picture stops: three pictures that share no cell
    sunBands: spoken(spec('Band Spread', 0, 3, 0.01, times(2), 'How far a giant\'s three colors differ', { default: 0.7, gate: ['starSystem=sun', '!sunSeen', 'sunGranules'] }), 'Sun Band Spread'),
    // Ends: 0, the first; 9 999, precision: the noise is read at up to 2.17 times it, where a card's float tells places a 500th of the noise's tile apart
    sunSeed: curved(spoken(spec('Seed', 0, 9999, 1, count, 'Another star of the same kind', { default: 34, gate: ['starSystem=sun'] }), 'Sun Seed'), 2),
    // Ends: 1.01, its own range: at 1 the field has no height to stand in; 40, where the picture stops: a plain
    // dipole's far lines
    sunSource: curved(spoken(spec('Open Field From', 1.01, 40, 0.01, plain(2), 'Field runs straight past this many radii', { default: 2.5, real: 2.5, gate: ['starSystem=sun', 'sunSeen|sunCorona'] }), 'Sun Open Field From'), 3),
    // Ends: 0, none; 4, where the picture stops: the regions white
    sunLoops: curved(spoken(spec('Loops', 0, 4, 0.01, times(2), 'Light of the gas on its field\'s lines', { default: 1, gate: ['starSystem=sun', 'sunSeen'] }), 'Sun Loops'), 2),
    // Ends: 0, none; 16, memory: nearly every line the scene keeps, twenty-one megabytes of them
    sunStrands: spoken(spec('Threads', 0, 16, 0.1, plain(1), 'Lines of its field drawn, in thousands', { default: 14, gate: ['starSystem=sun', 'sunSeen|sunCorona'] }), 'Sun Threads'),
    // Ends: 0, an even face; 48, where the picture stops: four times it moves the frame by 0.1 levels of 255
    sunNetwork: curved(spoken(spec('Network', 0, 48, 0.01, times(2), 'How far the threads of its skin show', { default: 1, gate: ['starSystem=sun', 'sunSeen'] }), 'Sun Network'), 3),
    // Ends: 0, none; 1, nature's: a hole black in 193
    sunHoles: spoken(spec('Coronal Holes', 0, 1, 0.01, share(0), 'Dark where its field runs out', { default: 1, gate: ['starSystem=sun', 'sunSeen'] }), 'Sun Coronal Holes'),
    // Ends: 0, none; 4, where the picture stops: arches as bright as the face
    // Past 4 a thread is borne farther than its neighbours keep its way, and the pattern folds over itself
    sunStir: curved(spoken(spec('Thread Motion', 0, 4, 0.01, times(2), 'How far its threads flow; 1 = real', { default: 1, real: 1, gate: ['starSystem=sun', 'sunSeen'] }), 'Sun Thread Motion'), 2),
    // By 32 the faintest is burnt white
    sunSparks: curved(spoken(spec('Flashes', 0, 32, 0.01, times(2), 'Small bursts of light all over its skin', { default: 1, gate: ['starSystem=sun', 'sunSeen'] }), 'Sun Flashes'), 3),
    // From 12.5 it is dark between two crests, and by 64 every crest is burnt white
    sunLoopWaves: curved(spoken(spec('Loop Waves', 0, 64, 0.01, times(2), 'Light that runs up its loops; 1 = real', { default: 1, real: 1, gate: ['starSystem=sun', 'sunSeen', 'sunLoops'] }), 'Sun Loop Waves'), 4),
    sunFilaments: curved(spoken(spec('Prominences', 0, 4, 0.01, times(2), 'Cool gas held up: arches, dark threads', { default: 1, gate: ['starSystem=sun', 'sunSeen|sunCorona'] }), 'Sun Prominences'), 2),
    // Ends: 0, none; 320, where the picture stops: four times it moves the frame by 0.5 levels of 255
    sunCorona: curved(spoken(spec('Corona', 0, 320, 0.01, times(2), 'Its hot gas; in white, at an eclipse', { default: 1, gate: ['starSystem=sun'] }), 'Sun Corona'), 5),
    // Ends: 1, a rim as thin as the chromosphere; 60 000, where the picture stops: four times it moves the frame by
    // 0.3 levels of 255
    sunCoronaHeight: curved(spoken(spec('Corona Height', 1, 60000, 0.1, percent(1), 'Where its glow has thinned, % of radius', { default: 9, gate: ['starSystem=sun', 'sunSeen', 'sunCorona'] }), 'Sun Corona Height'), 7),
    // Ends: 0.07, where the picture stops: loops alone on black; 16, where the picture stops: four times it moves the
    // frame by 0.1 levels of 255
    sunRange: curved(spoken(spec('Plate Range', 0.07, 16, 0.01, times(2), 'Higher: faint parts show beside the bright', { default: 1, gate: ['starSystem=sun', 'sunSeen|sunCorona'] }), 'Sun Plate Range'), 2),
    // Ends: 0, a smooth glow; 4 000, where the picture stops: four times it moves the frame by 0.2 levels of 255
    sunRays: curved(spoken(spec('Rays', 0, 4000, 0.01, times(2), 'How far an eclipse\'s rays stand out', { default: 1, gate: ['starSystem=sun', '!sunSeen', 'sunCorona'] }), 'Sun Rays'), 7)
  }),
  ...within('companion', {
    // Ends: 0, none; 1 100, the frame's reach: past it the second hole is wider than the frame round the
    // smallest main hole
    companionSize: curved(spoken(spec('Size', 0, FRAME_REACH, 0.01, radii(2), 'Second hole, in main hole radii; 0 = none', { default: 0 }), 'Second Black Hole Size'), 4),
    // Ends: 0, one hole; 1 100, the frame's reach: past it the two stand outside every frame round the smallest
    // hole
    companionDistance: curved(spoken(spec('Distance', 0, FRAME_REACH, 0.1, radii(1), 'Gap between the two, in hole radii', { default: 8, gate: ['companionSize'] }), 'Second Black Hole Distance'), 3),
    // Ends: 0, off; 800, where the picture stops: 1 600 moves the frame 24% as much as the default to 200 does
    companionInspiral: curved(spoken(spec('Inspiral', 0, 800, 0.1, times(1), 'Waves close the gap; 1 = real · 0 = off', { default: 0, real: 1, gate: ['companionSize'] }), 'Pair Inspiral'), 4),
    // Ends: 0, the pair's own merger; 3 600, the longest film: no film runs the clock past an hour
    merger: curved(spec('Merger Clock', 0, LONGEST_FILM, 0.01, seconds(2), 'Seconds since the merger; 0 = still a pair', { default: 0, gate: ['companionSize'] }), 4),
    // Ends: -180° and 180°, its own range: once round the orbit. A tenth of a degree, so a film that starts at
    // the angle a played merger met at stands within 0.05° of it
    companionPhase: spoken(spec('Orbit Phase', -180, 180, 0.1, deg(1), 'Where it starts on the orbit; 0° = right', { default: 0, gate: ['companionSize'] }), 'Pair Orbit Phase'),
    // Ends: ±1, nature's (E50): past it the pair's time outruns the world's light, and no law holds its holes
    // below it; at 1 a closing pair's lighter hole already reaches 0.99984 c (Size 0.1, both holes at Spin 0.998,
    // Inspiral 800, where their horizons meet), and the closest pair (Size 1, 5.7 r_s) passes light from 1.036 at
    // Inspiral 300
    companionSpeed: curved(spoken(spec('Orbit Speed', -1, 1, 0.01, times(2), '1 = real · 0 = still · below 0 = backward', { default: 1, real: 1, gate: ['companionSize'] }), 'Pair Orbit Speed'), 2),
    // Ends: 0, none; 13.5, where the law stops: two equal holes touching send a strain of 2 / 27 of this to
    // the shadow's edge, 1 at 13.5, past which no wave is weak enough for the quadrupole formula's linear field
    companionWaves: curved(spoken(spec('Waves', 0, 13.5, 0.05, times(2), 'Strain of the pair\'s waves; 1 = real', { default: 4.3, real: 1, gate: ['companionSize', 'gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Gravitational Wave Strength'), 2),
    // Ends: 0° and 180°, its own range: the plane facing the camera and turned over
    companionTilt: spoken(spec('Orbit Tilt', 0, 180, 1, deg(0), 'Front view: 0° = face-on · 90° = edge-on', { default: 0, gate: ['companionSize'] }), 'Pair Orbit Tilt'),
    companionNode: spoken(spec('Tilt Toward', -180, 180, 1, deg(0), 'Side tipped away: 0° = top · 90° = left', { default: 0, gate: ['companionSize', 'companionTilt'] }), 'Pair Orbit Tilt Toward'),
    // A multiple of the gap where the pair's 2 Omega is the ringing's |omega_22| at the peak (orbitFloor, E8). Ends:
    // 0.2, where the picture stops: the two are one where their horizons meet (E42), which lies outside the floor
    // below 0.239 for every pair (Size 1 100, both holes at Spin 0.998 against the orbit); 2310.2, where the picture
    // stops: past it the floor lies beyond Distance's top (1 100 radii) for every pair (Size 0.01, both holes at
    // Spin 0.998 along the orbit, the floor nearest: 2310.16), so every turn runs at one rate
    companionClosest: curved(spoken(spec('Orbit Floor', 0.2, 2310.2, 0.05, times(2), 'Gap the chirp stops at; 1 = real', { default: 1, real: 1, gate: ['companionSize'] }), 'Pair Orbit Floor'), 4),
    // Ends: 0, none: the merged hole keeps the two holes' own spins alone; 29.7, where the picture stops: past
    // it even the lightest pair (a second hole of Size 0.01, whose orbit leaves 0.0336) is spun to Thorne's
    // 0.998, where every spin is held
    companionSpin: curved(spoken(spec('Merger Spin', 0, 29.7, 0.05, times(2), 'Spin a merger leaves; 1 = real', { default: 1, real: 1, gate: ['companionSize'] }), 'Merger Spin'), 2),
    // Ends: 0, round; 1, where the law holds: two equal holes leave an oval of Wobble Size times it, and at
    // Wobble Size's top (0.1) the oval's first order, which the composite draws, holds to within 1% of the
    // radius
    companionOval: curved(spoken(spec('Merger Oval', 0, 1, 0.1, times(1), 'Merged hole\'s oval, × Wobble Size', { default: 1, gate: ['companionSize'] }), 'Merger Oval'), 2),
    // Ends: 0.03, where the picture stops: 0.0156 moves the frame 14% as much as the default to 0.031 does; 16,
    // where the picture stops: 32 moves it 19% as much as the default to 16 does (1080p stills of an equal pair
    // merging at Inspiral 400, seen straight on, with the sheet on, a third of a second after the merger)
    companionHandover: curved(spoken(spec('Wave Handover', 0.03, 16, 0.01, plain(2), 'Wobbles until the ringing has taken over', { default: 0.25, gate: ['companionSize'] }), 'Merger Wave Handover'), 3),
    // Ends: 0, none; 0.998, nature's: as far as infalling matter spins a hole up (Thorne)
    companionOwnSpin: spoken(spec('Own Spin', 0, 0.998, 0.002, plain(3), 'How fast the second hole turns; 0 = not', { default: 0, gate: ['companionSize'] }), 'Second Black Hole Spin'),
    // Ends: 0° and 180°, its own range: the axis at the camera and turned over
    companionSpinTilt: spoken(spec('Own Spin Tilt', 0, 180, 1, deg(0), '0° = axis at you · 90° = seen side-on', { default: 80, gate: ['companionSize', 'companionOwnSpin'] }), 'Second Black Hole Spin Tilt'),
    companionSpinAxis: spoken(spec('Own Spin Axis', -180, 180, 1, deg(0), 'Its axis on screen; 0° = up', { default: 0, gate: ['companionSize', 'companionOwnSpin'] }), 'Second Black Hole Spin Axis'),
    // Ends: 0, none; 360, the frame rate: a touching pair's plane (some 6 turns of the pair at 1) turns half a
    // turn in a 60 Hz frame
    companionPrecession: curved(spoken(spec('Precession', 0, 360, 0.5, times(1), 'Spins turn the orbit\'s plane, × real', { default: 1, real: 1, gate: ['companionSize'] }), 'Pair Precession'), 3),
    // Ends: 0, none: its ring is not fed; 100, ten times its white point (10.3..10.5, a second hole of Size 1)
    companionRingFeed: curved(spoken(spec('Ring Feed', 0, 100, 0.05, times(2), 'Infall light on its ring, × main ring\'s', { default: 1, gate: ['companionSize', 'ringEnabled', 'ringFeedEnabled'] }), 'Second Black Hole Ring Feed'), 4),
    // Ends: 0, a plain line; 5, where the picture stops: the contrast reaches the main ring's strongest, 1, at
    // the default Doppler Contrast
    companionRingSides: spoken(spec('Ring Sides', 0, 5, 0.05, times(2), 'Its ring\'s bright side, × the main ring\'s', { default: 1, gate: ['companionSize', 'ringEnabled'] }), 'Second Black Hole Ring Sides'),
    // Ends: 0.05, the step above none: at 0 neither shadow hides the other's ring; 16, where the picture stops: 32
    // moves the frame 12% as much as the default to 16 does (1080p stills of an equal pair seen edge on, Orbit
    // Tilt 90° at Orbit Angle and Elevation 0, 3.8 s in, as one passes behind the other)
    companionHideDepth: curved(spoken(spec('Hide Depth', 0.05, 16, 0.05, times(2), 'Depth gap where a shadow hides the ring', { default: 1, gate: ['companionSize'] }), 'Pair Hide Depth'), 3),
    // Ends: 0, its own range: Bare Reach alone; 8, where the picture stops: 16 draws as 8 does (a 1080p still)
    threeDFrontReach: spoken(spec('Front Reach', 0, 8, 0.1, times(1), 'Nearer hole\'s reach, in Einstein rings', { default: 2, gate: ['companionSize'] }), 'Pair Front Reach'),
    // Ends: 0, its own range: no floor under Front Reach, and nothing taken while Lensing is off; 8, where the
    // picture stops: 16 moves the frame 14% as much as the default to 8 does (a 1080p still)
    threeDFrontReachBare: spoken(spec('Bare Reach', 0, 8, 0.1, radii(1), 'Least reach, in shadow radii', { default: 1.5, gate: ['companionSize'] }), 'Pair Bare Reach'),
    // Ends: 0° and 180°, its own range: facing the camera and turned over
    loneTilt: spoken(spec('Lone Ring Tilt', 0, 180, 1, deg(0), 'Tilt of a lone hole\'s ringing; 0° = facing', { default: 0, gate: ['ringing'] }), 'Lone Hole Ring Tilt'),
    loneNode: spoken(spec('Lone Ring Toward', -180, 180, 1, deg(0), 'Side tipped away: 0° = top · 90° = left', { default: 0, gate: ['ringing', 'loneTilt'] }), 'Lone Hole Ring Tilt Toward')
  }),
  ...within('photon-ring', {
    // Ends: 0, none: the ring dark; 580, where the picture stops: four times it moves the frame by 0.3 levels of 255
    ringBrightness: curved(spoken(spec('Brightness', 0, 580, 0.05, times(2), 'Brightness of the photon ring', { default: 1, gate: ['ringEnabled'] }), 'Ring Brightness'), 5),
    // Ends: 0, none: no glow round the line; 21, ten times its white point (2.09..2.12, the default scene)
    ringGlow: curved(spoken(spec('Glow', 0, 21, 0.05, times(2), 'Soft light around the ring; 0 = none', { default: 0.3, gate: ['ringEnabled'] }), 'Ring Glow'), 4),
    // Ends: 0, its own range: the thinnest ring, Finest Line alone; 2, where the picture stops: 4 moves the
    // frame 21% as much as the default to 0.5 does
    ringWidth: curved(spoken(spec('Thickness', 0, 2, 0.001, radii(3), 'Added width, in hole radii; 0 = finest', { default: 0, gate: ['ringEnabled'] }), 'Ring Thickness'), 5),
    ringDoppler: spec('Doppler Contrast', 0, 1, 0.01, share(0), 'Contrast of the bright and dim sides', { default: 0.2, gate: ['ringEnabled'] }),
    // Ends: 0 and 6.28, its own range: the whole turn
    ringSide: spec('Bright Side', 0, 6.28, 0.05, rad(2), 'Bright side\'s direction; 0 = right', { default: 1.9, gate: ['ringEnabled'] }),
    ringSpinFollow: spoken(spec('Follow Spin', 0, 1, 0.01, share(0), 'Bright side follows the spin as seen', { default: 0, real: 1, gate: ['ringEnabled'] }), 'Ring Follow Spin'),
    // Ends: 0, none: the ring dark while nothing falls in; 960, where the picture stops: four times it moves the
    // frame by 0.3 levels of 255
    ringBase: curved(spec('Base Light', 0, 960, 0.01, plain(2), 'Ring glow with nothing falling in', { default: 0.8, gate: ['ringEnabled'] }), 6),
    // Ends: 0, none: what falls in leaves the ring as it was; 1 660, where the picture stops: four times it moves the
    // frame by 0.3 levels of 255
    ringFeed: curved(spec('Infall Strength', 0, 1660, 0.01, plain(2), 'How brightly infall lights the ring', { default: 0.9, real: 'none', gate: ['ringEnabled', 'ringFeedEnabled'] }), 6),
    // Ends: 0.003, where the picture stops: the light is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    ringAfterglow: curved(spec('Afterglow', 0.003, LONGEST_FILM, 0.001, seconds(2), 'How long infall light lingers', { default: 0.6, gate: ['ringEnabled'] }), 5),
    // Ends: ±188.4, the frame rate: half a turn in a 60 Hz frame (188.5 radians a second), past which a patch's
    // turn reads backward
    ringFlowSpeed: curved(spec('Patch Speed', -188.4, 188.4, 0.1, radPerSecond(2), 'Bright patches\' speed; sign sets direction', { default: 0.6, gate: ['ringEnabled'] }), 3),
    // Ends: 0.25, where the picture stops: 0.125 moves the frame 24% as much as the default to 0.5 does; 312.5,
    // where the picture stops: 624.5 moves the frame 15% as much as the default to 20 does (1080p stills)
    ringWidthMin: curved(spoken(spec('Finest Line', 0.25, 312.5, 0.05, px(1), 'Width of the line at Thickness 0', { default: 1.5, gate: ['ringEnabled'] }), 'Ring Finest Line'), 5),
    // Ends: -42, where the picture stops: -94 moves the frame 17% as much as from the default to -3; 680, where
    // the picture stops: the line stands past the corner of the frame, and 1 360 moves the frame 3% as much as the
    // default to 680 does (1080p stills)
    ringOffset: curved(spoken(spec('Line Offset', -42, 680, 0.05, times(2), 'Line\'s place off the shadow, in widths', { default: 0.7, gate: ['ringEnabled'] }), 'Ring Line Offset'), 3),
    // Ends: 0.02, where the picture stops: under 0.025 it draws as 0.025 does (0.0125 too); 768, where the picture
    // stops: the bell has spread the ring's light over the whole frame, and 1 536 moves the frame 12% as much as
    // the default to 768 does (1080p stills)
    ringSoftness: curved(spoken(spec('Line Softness', 0.02, 768, 0.01, share(0), 'Bell of the line, as a share of its width', { default: 0.45, gate: ['ringEnabled'] }), 'Ring Line Softness'), 4),
    // Ends: 0.005, where the picture stops: a reach under a pixel of the default hole draws no narrower glow, and
    // 0.0025 moves the frame 10% as much as the default to 0.005 does; 64, where the picture stops: four times it
    // moves the frame by 0.2 levels of 255
    ringGlowCore: curved(spoken(spec('Glow Core', 0.005, 64, 0.005, radii(3), 'Reach of the tight glow, in hole radii', { default: 0.035, gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Core Reach'), 6),
    // Ends: 0, none: no core to the glow; 31, ten times its white point (3.09..3.15, the default scene)
    ringGlowCoreShare: curved(spoken(spec('Core Strength', 0, 31, 0.01, share(0), 'Share of Glow in the tight core', { default: 0.3, gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Core Strength'), 4),
    // Ends: 0.005, where the picture stops: 0.0025 moves the frame 2% as much as the default to 0.005 does; 64, where
    // the picture stops: four times it moves the frame by 0.1 levels of 255
    ringGlowSkirt: curved(spoken(spec('Glow Skirt', 0.005, 64, 0.005, radii(3), 'Reach of the wide glow, in hole radii', { default: 0.18, gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Skirt Reach'), 5),
    // Ends: 0, none: no skirt to the glow; 28, ten times its white point (2.82..2.87, the default scene)
    ringGlowSkirtShare: curved(spoken(spec('Skirt Strength', 0, 28, 0.01, share(0), 'Share of Glow in the wide skirt', { default: 0.12, gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Skirt Strength'), 5),
    // Ends: 0, none: a captured particle leaves no light; 10, where the picture stops: the light infall leaves
    // saturates, and 20 moves the frame 6% as much as the default to 10 does (1080p stills)
    ringFeedCapture: curved(spoken(spec('Capture Light', 0, 10, 0.05, plain(2), 'Light a captured particle leaves', { default: 0.9, gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Capture Light'), 2),
    // Ends: 0, none: only the captured light the ring; 0.128, where the picture stops: the ring keeps its energy
    // in a byte, which skimming fills, and 0.256 moves the ring 12% as much as the default to 0.128 does (1080p
    // stills of the default scene, read round the ring)
    ringFeedSkim: curved(spoken(spec('Skim Light', 0, 0.128, 0.0001, perFrame(4), 'Light a passing particle adds a frame', { default: 0.0005, gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Skim Light'), 5),
    // Ends: 0.2, none: at the real Event Horizon a particle that near is taken before it can skim, at every spin
    // (noReturn: 0.385 radii without spin, 0.208 at the fastest; scripts/laws/ends.mjs); 12, where the picture
    // stops: 24 moves the frame 9% as much as the default to 12 does (a 1080p still of the ring lit by skimming
    // alone: Base Light 0, Capture Light 0, Skim Light 0.005)
    ringFeedReach: curved(spoken(spec('Skim Reach', 0.2, 12, 0.05, radii(2), 'How near a passer lights it, in radii', { default: 1.5, gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Skim Reach'), 2),
    // Ends: 0, none: a star taken leaves no flare; 192, where the picture stops: the ring's energy fills, and 384
    // moves the ring 24% as much as the default to 192 does (1080p stills of 128 stars on orbits of Eccentricity
    // 0.97, read round the ring)
    ringStarFlare: curved(spoken(spec('Star Flare', 0, 192, 0.5, plain(1), 'Light a captured star leaves', { default: 6, gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare'), 3),
    // Ends: 0, a point: the flare stays where the star went in; 2, where the picture stops: a side of the flare
    // stands atan(this) round the ring from the middle, 63° at 2, and 4 turns it 12.5° more, 24% of the 52° the
    // default to 2 turns it (scripts/laws/ends.mjs)
    ringStarSpread: spoken(spec('Flare Spread', 0, 2, 0.01, rad(2), 'How far round a star\'s flare spreads', { default: 0.2, gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare Spread'),
    // Ends: 0, its own range: a single point of light where the star went in; 16, where the picture stops: the
    // ring's energy fills, and 32 moves the ring 24.9% as much as the default to 16 does (1080p stills of 128
    // stars on orbits of Eccentricity 0.97, read round the ring)
    ringStarSides: curved(spoken(spec('Flare Sides', 0, 16, 0.05, times(2), 'Light in each side of a flare, × middle', { default: 0.5, gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare Sides'), 3),
    ringFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its light the ring shows', { default: 1, gate: ['ringEnabled'] }), 'Ring Formed'),
    // Ends: 0, none: the flows leave the ring as it was; 8, where the picture stops: the ring's energy fills, and
    // 16 moves the ring 17% as much as the default to 8 does (1080p stills of Flow A falling in to 0.2 radii, read
    // round the ring)
    flowRingFeed: curved(spoken(spec('Flow Light', 0, 8, 0.05, times(2), 'Light a flow falling in leaves in the ring', { default: FLOW_STATE.flowRingFeed, gate: ['ringEnabled', 'ringFeedEnabled', anyFlow] }), 'Ring Flow Light'), 2),
    flowRingFlicker: spoken(spec('Flow Flicker', 0, 1, 0.01, share(0), 'How unevenly a flow\'s light is spread', { default: FLOW_STATE.flowRingFlicker, gate: ['ringEnabled', 'ringFeedEnabled', anyFlow] }), 'Ring Flow Flicker')
  }),
  ...within('lensing', {
    // Ends: 0, no lens; 9, precision: round the default hole a ring of 30 shadow radii, a lens seen from 3 000 Schwarzschild
    // radii off, past which the graphics card's floats no longer trace a hole that does not spin cleanly (FARTHEST_RING of hole_lens.ts)
    lensingRing: curved(spec('Einstein Radius', 0, 9, 0.01, times(2), 'Its ring, times the real one; 0 = no lens', { default: 1, real: 1, gate: ['lensingEnabled', 'blackHoleSize', '!companionSize'] }), 2),
    // Ends: 0, a bend the same at every distance, as a galaxy's halo gives; 8, where the picture stops: half a ring past
    // the ring 4% of the bend is left
    lensingFalloff: curved(spoken(spec('Falloff', 0, 8, 0.05, plain(2), 'Higher: the bend ends nearer the ring', { default: 1, real: 1, gate: ['lensingEnabled', 'lensingRing', 'blackHoleSize', '!companionSize'] }), 'Lens Falloff'), 2),
    // Ends: two turns on the ring either way, where the picture stops: more only winds the sky finer than a pixel beside it
    lensingTwist: curved(spoken(spec('Twist', -720, 720, 1, deg(0), 'Sky wound round the hole, by its ring', { default: 0, real: 0, gate: ['lensingEnabled', 'lensingRing', 'blackHoleSize', '!companionSize'] }), 'Lens Twist'), 2),
    // Ends: 0, nature's: a lens moves light and keeps its surface brightness; 10, where the picture stops: 20
    // moves the frame 17% as much as the default to 5 does
    lensingAbsorption: curved(spec('Light Absorption', 0, 10, 0.05, plain(2), 'Dark zone around the shadow; 0 = none', { default: 0.25, real: 0, gate: ['lensingEnabled'] }), 4),
    lensingFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its strength the lens has', { default: 1, gate: ['lensingEnabled'] }), 'Lens Formed'),
    threeDImage: spoken(spec('Ray Image', 0, 1, 0.01, share(0), 'Matter seen where a hole\'s rays show it', { default: 1, real: 1, gate: ['lensingEnabled'] }), 'Lens Ray Image')
  }),
  ...within('free-lens', {
    freeLens: spoken(spec('Strength', 0, 1, 0.01, share(0), 'Share of its bend; 0 = no lens', { default: 0 }), 'Free Lens Strength'),
    // Ends: 0, none; 102, a ring round the whole of a 16:9 frame from its middle
    freeLensRadius: curved(spoken(spec('Einstein Radius', 0, 102, 0.1, percent(1), 'Its ring, % of the short side', { default: 12, gate: ['freeLens'] }), 'Free Lens Einstein Radius'), 2),
    // Ends: -20 and 21, where the picture stops: the widest ring twenty frames past either edge, whose light barely
    // bends the frame (from six frames to twenty-four, 5 levels of 255)
    freeLensX: curved(spoken(spec('Position X', -20, 21, 0.001, share(1), 'Its middle, left to right', { default: 0.28, gate: ['freeLens'] }), 'Free Lens Position X'), 2),
    // Ends: as Position X's
    freeLensY: curved(spoken(spec('Position Y', -20, 21, 0.001, share(1), 'Its middle, top to bottom', { default: 0.42, gate: ['freeLens'] }), 'Free Lens Position Y'), 2),
    // Ends: 0, a galaxy's halo, whose bend is the same at every distance; 500, where the picture stops: four times it
    // moves the frame by 0.2 levels of 255
    freeLensFalloff: curved(spoken(spec('Falloff', 0, 500, 0.05, plain(2), '1 = a point mass · 0 = a galaxy\'s halo', { default: 1, real: 1, gate: ['freeLens'] }), 'Free Lens Falloff'), 5),
    // Ends: 0, a point mass; 2 000, where the picture stops: four times it moves the frame by 0.1 levels of 255
    freeLensCore: curved(spoken(spec('Core', 0, 2000, 0.01, share(0), 'Soft middle, % of the ring; 0 = a point', { default: 0.2, gate: ['freeLens'] }), 'Free Lens Core'), 8),
    // Ends: 0, round; 0.9, where the picture stops: a mass ten times as long as it is wide, its two ends near a line
    freeLensStretch: spoken(spec('Stretch', 0, 0.9, 0.01, share(0), 'A long mass: arcs and crosses for a ring', { default: 0, gate: ['freeLens'] }), 'Free Lens Stretch'),
    freeLensAngle: spoken(spec('Angle', -90, 90, 1, deg(0), 'Way it is stretched; 0° = level', { default: 0, gate: ['freeLens', 'freeLensStretch'] }), 'Free Lens Angle'),
    // Ends: two turns on the ring either way, where the picture stops: more only winds what is seen finer than a pixel
    freeLensTwist: curved(spoken(spec('Twist', -720, 720, 1, deg(0), 'What is seen wound round it, by its ring', { default: 0, real: 0, gate: ['freeLens'] }), 'Free Lens Twist'), 2)
  }),
  ...within('orbiting-stars', {
    // Ends: 0, none; 128, frame time: the main thread steps every star each frame (MAX_ORBITERS)
    orbitCount: spoken(spec('Count', 0, MAX_ORBITERS, 1, count, 'Stars in orbit around the hole; 0 = none', { default: 0 }), 'Orbiting Star Count'),
    // Ends: 0.25, nature's: the first step of the slider's grid outside the last stable orbit of a star going
    // round with a hole of the top spin (Spin 0.998: 0.618 Schwarzschild radii, 0.24 radii; 1.15 radii, 3
    // Schwarzschild radii, round a hole that does not spin), inside which no star circles; 1 100, the frame's
    // reach
    orbitSize: curved(spec('Orbit Size', 0.25, FRAME_REACH, 0.05, radii(1), 'Mean orbit radius, in hole radii', { default: 4, gate: ['orbitCount'] }), 3),
    // Ends: 0, circles; 0.99, nature's: a bound orbit's eccentricity is under one, and at one the orbit is a
    // parabola that never comes back
    orbitEccentricity: spec('Eccentricity', 0, 0.99, 0.01, plain(2), '0 = circles · higher: longer ellipses', { default: 0.5, gate: ['orbitCount'] }),
    // Ends: ±1, nature's (E52): past it the stars' time outruns the world's light, and a star moves Orbit Speed
    // times its own speed against it: at 1 the closest stars reach 0.49 c (a pass at 2.1 r_s, or 0.54 r_s round
    // Spin 0.998) and one the flight pushed 0.70 c, so they pass light from 1.4 on, 70 c where the slider reached
    // 100; and a torn star's debris, handed the star's own speed, moves on the world's clock
    orbitSpeed: curved(spec('Orbit Speed', -1, 1, 0.01, times(2), '1 = real · 0 = still · below 0 = backward', { default: 1, real: 1, gate: ['orbitCount'] }), 2),
    // Ends: 0, the star alone; 120, frame time and memory: every lit piece of every star's trace is kept and
    // drawn each frame (LONGEST_TRACE)
    orbitTrail: curved(spoken(spec('Trail', 0, LONGEST_TRACE, 0.5, seconds(1), 'Seconds an orbit\'s trace stays lit', { default: 8, gate: ['orbitCount'] }), 'Orbit Trail'), 2),
    // Ends: 0.5, where the picture stops: 0.125 moves the frame 11% as much as the default to 0.5 does; 2 400, the
    // frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the card
    // stamps eight stars and their traces this wide at both their images in 13.5 ms (bench.mjs passes at
    // 1080p, read back on an RTX 3070; docs/frame_cost.md)
    orbitStarSize: curved(spoken(spec('Star Size', 0.5, 2400, 0.5, px(1), 'Width of a star and its trace', { default: 5, gate: ['orbitCount'] }), 'Orbiting Star Size'), 4),
    // Ends: 0, hidden: the stars orbit unseen; 4, where the picture stops: 8 moves the frame 5% as much as the
    // default to 4 does (a 1080p still)
    orbitBrightness: curved(spoken(spec('Brightness', 0, 4, 0.01, times(2), 'Light of the stars and their traces', { default: 1, gate: ['orbitCount'] }), 'Orbiting Star Brightness'), 2),
    // Ends: 0, one size; 1.9, its own range: sizes from 5% to 195% of Orbit Size, short of 2, where the least
    // would be none
    orbitSizeSpread: spoken(spec('Size Spread', 0, 1.9, 0.05, plain(2), 'How much the orbits differ in size', { default: 0.8, gate: ['orbitCount'] }), 'Orbit Size Spread'),
    orbitEccentricitySpread: spoken(spec('Shape Spread', 0, 1, 0.05, share(0), 'How much the orbits differ in stretch', { default: 0.4, gate: ['orbitCount'] }), 'Orbit Shape Spread'),
    // Ends: 0°, the equator; 90°, its own range: tilts up to across it
    orbitInclination: spoken(spec('Inclination', 0, 90, 1, deg(0), 'Widest tilt of an orbit off the equator', { default: 20, gate: ['orbitCount'] }), 'Orbit Inclination'),
    orbitTiltSky: spoken(spec('Tilt Spread', 0, 1, 0.01, share(0), '0 = even in angle · 1 = as the sky gives', { default: 0, gate: ['orbitCount'] }), 'Orbit Tilt Spread'),
    orbitNodeSpread: spoken(spec('Node Spread', 0, 360, 1, deg(0), 'Arc of the equator orbits tip about', { default: 360, gate: ['orbitCount'] }), 'Orbit Node Spread'),
    orbitRetrograde: spoken(spec('Retrograde', 0, 1, 0.01, share(0), 'Share of stars going round the other way', { default: 0, gate: ['orbitCount'] }), 'Orbit Retrograde'),
    // Ends: 0.55, nature's: the nearest a horizon takes (leastCapture and noReturn in units.ts), that of the
    // top spin (Spin 0.998: 0.539 Schwarzschild radii; 1.001 round a hole that does not spin), the first
    // step of the slider's grid outside it; 2 900, where the picture stops: past the widest orbit (Orbit
    // Size's top, 2 860 Schwarzschild radii) every orbit is held off
    orbitClosest: curved(spoken(spec('Closest Pass', 0.55, 2900, 0.05, rs(2), 'Nearest a new orbit dips; shadow 2.6 rs', { default: 1.3, gate: ['orbitCount'] }), 'Orbit Closest Pass'), 4),
    // Ends: 0, its own range: a distance's least, and like every radius inside the horizon it replaces every
    // star at once; 11 000, where the picture stops: past the widest orbit's far turning point (Orbit Size's
    // top at its spread and eccentricity, 10 900) no star is replaced
    orbitEscape: curved(spoken(spec('Escape Radius', 0, 11000, 5, rs(0), 'A star this far out is replaced', { default: 400, gate: ['orbitCount'] }), 'Orbit Escape Radius'), 4),
    // Ends: 0, at once; 3 600, the longest film: a fade past an hour never ends in one
    orbitFadeIn: curved(spoken(spec('Fade In', 0, LONGEST_FILM, 0.05, seconds(2), 'Seconds a new star takes to light up', { default: 0.6, gate: ['orbitCount'] }), 'Orbit Fade In'), 5),
    // Ends: 0, never; 21 400, where the picture stops for the default star: its r_t (0.134 r_s, Star Radius and
    // Star Mass) that many times over lies past the widest orbit (2 860 Schwarzschild radii), and every star is
    // torn as it is born
    orbitTidal: curved(spoken(spec('Tidal Radius', 0, 21400, 0.01, times(2), 'Where stars tear, × their r_t; 1 = real', { default: 1, real: 1, gate: ['orbitCount'] }), 'Orbit Tidal Radius'), 5),
    // Nature's value of the star's radius and mass is the Sun's at the hole's mass, so at Tidal Radius 1 it is torn where the Sun is
    // Ends: -4.3, where the picture stops: at Tidal Radius 1 the lightest star (Star Mass's end, 10^-11.7) this
    // small is torn 0.40 Schwarzschild radii out at most, inside the nearest horizon there is (0.539, the top
    // spin's), and swallowed whole; 3.46, where the picture stops: a star as wide as the widest orbit (2 860
    // Schwarzschild radii) is torn wherever it is born, its r_t never less than its radius
    orbitStarRadius: said(spoken(spec('Star Radius', -4.3, 3.46, 0.01, rsPower, 'A star\'s radius, 10^x of the hole\'s rs', { default: -3.16, realBy: suns => Math.log10(SUN_KM / lifeSize(suns).km), gate: ['orbitCount', 'orbitTidal'] }), 'Orbiting Star Radius'), rsSaid),
    // Ends: -11.7, nature's: a red dwarf of 0.08 Suns round the heaviest hole known (TON 618, some 4e10 Suns);
    // 0, nature's: a star as heavy as the hole, past which its r_t lies inside it and the hole falls into the
    // star rather than tear it
    orbitStarMass: said(spoken(spec('Star Mass', -11.7, 0, 0.01, massPower, 'A star\'s mass, 10^x of the hole\'s', { default: -6.86, realBy: suns => -Math.log10(suns), gate: ['orbitCount', 'orbitTidal'] }), 'Orbiting Star Mass'), massSaid),
    // Ends: 0, a star of even density; 4.9, its own range: at 5 a polytrope has no surface (STAR_INDEX_MOST)
    orbitStarIndex: spoken(spec('Star Index', 0, STAR_INDEX_MOST, 0.1, plain(1), 'How its mass gathers in: 0 even, 3 the Sun', { default: 1.5, gate: ['orbitCount', 'orbitTidal'] }), 'Orbiting Star Polytropic Index'),
    // Ends: 0, none; 100%, its own range: the whole field
    orbitTidalShare: spoken(spec('Debris Share', 0, 1, 0.005, share(1), 'Share of particles a torn star becomes', { default: 0.1, gate: ['orbitCount', 'orbitTidal'] }), 'Orbit Debris Share'),
    // Ends: 0, none: every piece keeps the star's own energy; 200, where the picture stops: past (M_hole /
    // M_star)^(1/3) times nature's spread (194 for the default star) the spread outgrows the energy a star on a
    // parabola moves with at r_t, and the pieces it slows most stand still
    orbitTidalSpread: curved(spoken(spec('Debris Spread', 0, 200, 0.01, times(2), 'Spread of the debris\'s energy; 1 = real', { default: 1, real: 1, gate: ['orbitCount', 'orbitTidal', 'orbitTidalShare'] }), 'Orbit Debris Spread'), 4)
  }),
  ...within('star-system', {
    // The bodies themselves are a list (starSystem below); what is all of theirs stands here
    // Ends: ±1, nature's, as the orbiting stars': past it the bodies' time outruns the world's light
    systemSpeed: curved(spoken(spec('Orbit Speed', -1, 1, 0.01, times(2), '1 = real · 0 = still · below 0 = backward', { default: 1, real: 1, gate: ['starSystem'] }), 'Star System Orbit Speed'), 2),
    // Ends: 0, dark; 100, where the picture stops: a face a hundred times as bright burns white from edge to edge
    systemBrightness: curved(spoken(spec('Brightness', 0, 100, 0.01, times(2), 'Brightness of stars and all they light', { default: 1, gate: ['starSystem'] }), 'Star System Brightness'), 4),
    systemFill: curved(spoken(spec('Fill Light', 0, 1, 0.005, share(1), 'Extra light on night sides; 0 = real', { default: 0.02, real: 0, gate: ['starSystem'] }), 'Star System Fill Light'), 3),
    systemDetail: spoken(spec('Detail', 0, 1, 0.01, share(0), 'Surface detail: star spots, planet ground', { default: 1, gate: ['starSystem'] }), 'Star System Detail')
  }),
  ...within('neighbour-star', {
    // The look of the star system's neighbour stars, a face of its list, and of the gas they lose (donor.ts): each one's place, mass, Radius, heat
    // and light are its row's
    // Ends: 0, none; 40 000 K, where the picture stops: that side burns white
    donorHeated: curved(spoken(spec('Near Side Heat', 0, 40000, 50, kelvin(0), 'Heat of the side that faces the fed body', { default: 4600, gate: ['starSystem=donor'] }), 'Neighbour Near Side Heat'), 2),
    donorSpots: spoken(spec('Spots', 0, 1, 0.01, share(0), 'How dark the spots on its face are', { default: 1, gate: ['starSystem=donor'] }), 'Neighbour Spots'),
    // Ends: 0, none; 4, where the picture stops: the disc burns white
    donorStream: curved(spoken(spec('Mass Loss', 0, 4, 0.01, times(2), 'The gas it loses; more = a hotter disc', { default: 1, gate: ['starSystem=donor'] }), 'Neighbour Mass Loss'), 2),
    // Ends: 0, the gas has yet to leave the star; 60 turns, where the picture stops: the disc takes in as much as falls out of it
    donorFed: curved(spoken(spec('Fed For', 0, 60, 0.05, plain(1), 'Turns fed before the start; 0 = none yet', { default: 6, gate: ['starSystem=donor', 'donorStream'] }), 'Neighbour Fed For'), 3),
    // Ends: 0, none; 4, where the picture stops: the disc burns white
    donorDisc: curved(spoken(spec('Gas Light', 0, 4, 0.01, times(2), 'Brightness of the stream and the disc', { default: 1, gate: ['starSystem=donor'] }), 'Neighbour Gas Light'), 2),
    // Ends: 1, the hole's own rim; 1 100, the frame's reach
    donorDiscInner: curved(spoken(spec('Inner Edge', 1, FRAME_REACH, 0.05, radii(2), 'Where the field or gravity ends the disc', { default: 1.15, gate: ['starSystem=donor', 'donorStream'] }), 'Neighbour Disc Inner Edge'), 4),
    // Ends: nature's: 1 000 K, a disc's coldest edge; 40 000 K, a new outburst's
    donorDiscHeat: curved(spoken(spec('Rim Heat', 1000, 40000, 50, kelvin(0), 'Of a full disc near its rim; hotter inward', { default: 6000, gate: ['starSystem=donor', 'donorDisc'] }), 'Neighbour Disc Rim Heat'), 2),
    // Ends: 1%, nature's, a cold disc's; 30%, nature's, one swollen by its own light
    donorDiscThick: spoken(spec('Thickness', 0.01, 0.3, 0.005, share(1), 'Height over radius at the rim', { default: 0.05, gate: ['starSystem=donor', 'donorStream'] }), 'Neighbour Disc Thickness'),
    // Ends: nature's: 1%, a cold disc's in quiet; 50%, one in outburst
    donorDiscDrag: curved(spoken(spec('Friction', 0.01, 0.5, 0.005, share(1), 'More = gas falls in sooner, thinner disc', { default: 0.1, gate: ['starSystem=donor', 'donorStream'] }), 'Neighbour Disc Friction'), 2),
    // Ends: 0, a gas that friction alone moves; 2, nature's most, eddies as fast as sound
    donorDiscLumps: spoken(spec('Turbulence', 0, 2, 0.01, times(2), 'How hard magnetic eddies stir the gas', { default: 1, real: 1, gate: ['starSystem=donor', 'donorStream'] }), 'Neighbour Turbulence'),
    // Ends: 0, the gas still; 8, where frame time stops it: past it the steps a second are the most there are
    donorFlow: curved(spoken(spec('Gas Pace', 0, 8, 0.05, times(2), '1 = real: by the pair\'s own turn', { default: 1, real: 1, gate: ['starSystem=donor'] }), 'Neighbour Gas Pace'), 3),
    // Ends: 0, none; 4, where the picture stops: the curtains burn white
    donorFall: curved(spoken(spec('Polar Fall', 0, 4, 0.01, times(2), 'Gas dropping on the magnetic poles', { default: 1, gate: ['starSystem=donor', 'starSystem=neutron'] }), 'Neighbour Polar Fall'), 2)
  }),
  ...within('flows', {
    ...FLOW_SPECS,
    ...FLOW_SHARED_SPECS,
    flowTrace: spec('Traced Disc', 0, 1, 0.01, share(0), 'Equator flows seen along light paths', { default: 0, gate: ['flowA|flowB|flowC', 'lensingEnabled'] }),
    flowTraceHide: spec('Disc Hides', 0, 1, 0.01, share(0), 'How much the disc hides behind it', { default: 1, gate: ['flowTrace'] }),
    // Ends: 0, none: no shift of light by its speed; 4, where the picture stops: the side going away is dark, and
    // 8 moves the frame 24.6% as much as the default to 4 does (1080p stills of the Traced Disc preset)
    flowTraceDoppler: spec('Disc Doppler', 0, 4, 0.01, times(2), 'Beaming and redshift; 1 = real', { default: 1, real: 1, gate: ['flowA|flowB|flowC'] }),
    // Ends: 0, none: no tint; 32, where the picture stops: four times it moves the frame by 0.2 levels of 255
    flowTraceTint: curved(spec('Disc Tint', 0, 32, 0.05, times(2), 'Color turned per doubling of the shift', { default: 1, real: 'none', gate: ['flowA|flowB|flowC', '!flowTraceHeat'] }), 3),
    flowTraceHeat: spec('Disc Heat', 0, 1, 0.01, share(0), 'Outer disc redder, dimmer; 100% = real', { default: 0, real: 1, gate: ['flowA|flowB|flowC'] })
  }),
  ...within('supernova', {
    // Ends: 0, none; 3 600, the longest film: no film runs the clock past an hour
    blast: curved(spec('Blast Clock', 0, LONGEST_FILM, 0.01, seconds(2), 'Seconds since the explosion; 0 = none', { default: 0 }), 4),
    star: spoken(spec('Star', 0, 1, 0.01, share(0), 'The star before it explodes; 0 = none', { default: 0 }), 'Progenitor Star'),
    // The star, its blast and what it leaves, drawn as they are (supernova.ts). Its times are the star's own, which
    // the clock runs through ever faster
    // Ends: 0, none; 4, where the picture stops: from 2 it moves the frame less than from the default to 2 did, the
    // fireball's face burnt white (720p stills, as every number below)
    supernova: curved(spoken(spec('Exploding Star', 0, 4, 0.01, times(2), 'The star, its blast, its remnant; 0 = none', { default: 0, gate: ['blast|star'] }), 'Exploding Star'), 2),
    // Ends: 0.001, where the picture stops: the star yet to break; 40 000 000, where it stops: the remnant has faded
    // to black
    supernovaPace: decades(spoken(spec('Star Pace', 0.001, 40000000, 0.001, plain(3), 'Star\'s days per second, at the start', { default: 12, gate: ['supernova', 'blast'] }), 'Star Pace')),
    // Ends: 0.2, ten thousand years within 3 s; 1 000, where the picture stops: from 33 on the days run evenly and it
    // moves the frame 2% as much as the default to 33 does
    supernovaRush: curved(spoken(spec('Star Rush', 0.2, 1000, 0.01, seconds(2), 'Seconds until star time runs 2.7 × faster', { default: 1.1, gate: ['supernova', 'blast'] }), 'Star Rush'), 3),
    // Ends: 0.01, a point; 3, three times the frame's reach (the corner of a 16:9 frame is 1.02 short sides from its
    // middle): the camera stands deep inside
    supernovaSize: curved(spoken(spec('Size', 0.01, 3, 0.005, share(1), 'Shock radius at 10 s, % of short side', { default: 0.36, gate: ['supernova', 'blast'] }), 'Remnant Size'), 2),
    // Ends: 0, its full size at once; 10, where the picture stops: it stands still
    // at first and is gone from the frame at once
    supernovaGrowth: curved(spoken(spec('Growth', 0, 10, 0.01, plain(2), '1 = even growth · lower: fast, then slow', { default: 0.45, gate: ['supernova', 'blast'] }), 'Remnant Growth'), 2),
    // Ends: 0.005, the ball gone clear within its first second; 100 000, where the picture stops: matter so slow no
    // shock is lit
    supernovaMass: decades(spoken(spec('Ejecta', 0.005, 100000, 0.005, plain(3), 'Suns of matter thrown out', { default: 10, real: 10, gate: ['supernova', 'blast'] }), 'Ejecta Mass')),
    // Ends: 0.0001 and 3 000, where the picture stops: an old remnant dark, and its shock alone
    supernovaEnergy: decades(spoken(spec('Energy', 0.0001, 3000, 0.0001, times(4), 'Energy of motion, × 10^51 erg', { default: 1, real: 1, gate: ['supernova', 'blast'] }), 'Blast Energy')),
    // Ends: 0.0001 and 100 000, where the picture stops: an old remnant dark, and its shock alone
    supernovaGas: decades(spoken(spec('Surrounding Gas', 0.0001, 100000, 0.0001, plain(4), 'Atoms a cm³ the shock runs into', { default: 20, gate: ['supernova', 'blast'] }), 'Surrounding Gas')),
    // Ends: 0, none; 1, more than a white dwarf's blast makes (0.6)
    supernovaNickel: curved(spoken(spec('Nickel', 0, 1, 0.005, plain(3), 'Suns of nickel, whose decay lights it', { default: 0.07, real: 0.07, gate: ['supernova', 'blast'] }), 'Nickel'), 2),
    // Ends: 0, none; 24 000, where the picture stops: four times it draws the same
    supernovaKick: curved(spoken(spec('Birth Kick', 0, 24000, 10, plain(0), 'km/s the core is thrown out at', { default: 100, gate: ['supernova', 'blast'] }), 'Birth Kick'), 5),
    // Ends: 0, none; 1 048, as many as the lace's maps hold (1 024 by 1 024): memory and frame time stop it
    supernovaKnots: curved(spoken(spec('Knots', 0, 1048, 1, plain(0), 'Thousands of needles in the ejecta', { default: 1000, gate: ['supernova', 'blast'] }), 'Knot Count'), 2),
    // Ends: 0, none; 10, the crests burnt to white
    supernovaKnotLight: curved(spoken(spec('Knot Light', 0, 10, 0.01, times(2), 'Brightness of the ejecta\'s lace', { default: 1, gate: ['supernova', 'blast'] }), 'Knot Brightness'), 2),
    // Ends: 0.0002, where the picture stops: a needle is under a pixel and drawn as one; 0.02, blots no needle is told in
    supernovaKnotSize: curved(spoken(spec('Knot Size', 0.0002, 0.02, 0.0001, plain(4), 'Of the shock\'s radius', { default: 0.0009, gate: ['supernova', 'blast', 'supernovaKnots'] }), 'Knot Size'), 2),
    // Ends: 0, points; 5 000, where the picture stops: needles past the frame, too thin to see
    supernovaHairs: curved(spoken(spec('Hairs', 0, 5000, 0.1, times(1), 'How long the lace\'s needles are', { default: 0.8, gate: ['supernova', 'blast', 'supernovaKnots'] }), 'Knot Hairs'), 5),
    // Ends: 0, a smooth ball; 150, where the picture stops: a few white shreds of it are left
    supernovaLumps: curved(spoken(spec('Lumps', 0, 150, 0.01, times(2), 'Higher: a more ragged fireball', { default: 0.5, gate: ['supernova', 'blast'] }), 'Ejecta Lumps'), 4),
    // Ends: 0, none; 65 000, where the picture stops: four times it moves the frame by 1 level of 255
    supernovaHaze: curved(spoken(spec('Haze', 0, 65000, 0.01, times(2), 'Smoky glow between the shocks', { default: 1, gate: ['supernova', 'blast'] }), 'Remnant Haze'), 9),
    // Ends: 0, none; 160 000, where the picture stops: four times it moves the frame by 0.7 levels of 255
    supernovaSheets: curved(spoken(spec('Shock Light', 0, 160000, 0.01, times(2), 'Brightness of the shock\'s thin sheets', { default: 1, gate: ['supernova', 'blast'] }), 'Shock Brightness'), 10),
    // Ends: 0, no broad folds; 20, where the picture stops: the ribbons folded out of sight
    supernovaFolds: curved(spoken(spec('Shock Folds', 0, 20, 0.005, share(1), 'How far the shock\'s sheets are folded', { default: 0.12, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Folds'), 4),
    // An old shock's threads (supernova_threads.ts). Ends: 0, a front with its broad waves alone; 500, where the
    // picture stops: no thread is told from the next
    supernovaRipples: curved(spoken(spec('Ripples', 0, 500, 0.01, times(2), 'How crumpled an old shock\'s sheets are', { default: 1.1, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Ripples'), 4),
    // Ends: 0.5%, frame time: a step is a sixth of a ripple, and a ray takes no more than its count; 20%, over
    // half the broad waves' length (33%)
    supernovaRippleSize: curved(spoken(spec('Ripple Size', 0.005, 0.2, 0.001, share(1), 'Longest ripple, % of the radius', { default: 0.019, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Ripple Size'), 2),
    // Ends: 1, waves alike every way; 12, where the picture stops: crests run straight through the frame
    supernovaDrawn: spoken(spec('Drawn Out', 1, 12, 0.1, times(1), 'How much longer threads are than wide', { default: 1.2, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Drawn Out'),
    // Ends: 0.00001, none; 0.32, where the picture stops: four times it moves the frame by 0.2 levels of 255
    supernovaThread: curved(spoken(spec('Thread Width', 0.00001, 0.32, 0.00001, share(3), 'Thickness of a sheet, % of the radius', { default: 0.00002, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Thread Width'), 9),
    // Ends: 0, every line in one place; 1, where the picture stops: hydrogen lies a whole radius behind, out of sight
    supernovaCooling: curved(spoken(spec('Cooling Depth', 0, 1, 0.00001, share(3), 'How far hydrogen lies behind oxygen', { default: 0.00005, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Cooling Depth'), 6),
    // Ends: none of the gas cooled, and all of it
    supernovaCooled: spoken(spec('Cooled Gas', 0, 1, 0.01, share(0), '0 = oxygen alone · 1 = red and gold', { default: 0.43, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Cooled Gas'),
    // Ends: next to none of the shock in a cloud, and nearly all of it
    supernovaCover: spoken(spec('Cloud Cover', 0, 1, 0.01, share(0), 'How much of the shock is in a cloud', { default: 0.46, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Cloud Cover'),
    // Ends: 0, whole sheets; 600, where the picture stops: the sheets burnt to white
    supernovaTorn: curved(spoken(spec('Torn', 0, 600, 0.1, times(1), 'Higher: the cooled gas breaks into shreds', { default: 8, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Torn'), 3),
    // Ends: 0.01, threads alone; 10, where the picture stops: 60 draws the same
    supernovaVeil: curved(spoken(spec('Sheet Veil', 0.01, 10, 0.01, times(2), 'Light kept by sheets seen face on', { default: 0.16, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Sheet Veil'), 3),
    // Ends: 0, black sky outside the clouds; 1 000, where the picture stops: the front burnt to one red sheet
    supernovaBare: curved(spoken(spec('Bare Shock', 0, 1000, 0.01, share(0), 'Faint red threads outside the clouds', { default: 0.04, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Bare Shock'), 6),
    // The net of cooled gas behind the front. Ends: 0.6%, frame time: a step is a third of a mesh, and the pass
    // takes 1.7 times what it does at the default; 10%, a mesh as wide as the front's own folds, a few films of it in a close-up
    supernovaNetSize: curved(spoken(spec('Net Mesh', 0.006, 0.1, 0.0001, share(2), 'Width of a loop, % of the radius', { default: 0.0118, gate: ['supernova', 'blast', 'supernovaSheets', 'supernovaNetLight'] }), 'Shock Net Mesh'), 2),
    // Ends: 0.4%, a single film right behind the ribbons; 6%, frame time: the pass takes twice what it does at
    // the default
    supernovaNetDepth: curved(spoken(spec('Net Depth', 0.004, 0.06, 0.001, share(1), 'How far behind the front the net ends', { default: 0.018, gate: ['supernova', 'blast', 'supernovaSheets', 'supernovaNetLight'] }), 'Shock Net Depth'), 2),
    // Ends: 0, the ribbons alone; 1 000, where the picture stops: the net burnt to white
    supernovaNetLight: curved(spoken(spec('Net Light', 0, 1000, 0.01, times(2), 'Brightness of the loops behind the front', { default: 1.1, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Net Light'), 5),
    // Ends: 0, light as it adds; 4, where the picture stops: the brightest crest is no brighter than a veil
    supernovaStretch: curved(spoken(spec('Photo Stretch', 0, 4, 0.01, times(2), 'Tones bright threads down, as photos do', { default: 0.24, gate: ['supernova', 'blast', 'supernovaSheets'] }), 'Shock Photo Stretch'), 2),
    // Ends: 0, round; 1 000, where the picture stops: its lobes are past the frame
    supernovaLopsided: curved(spoken(spec('Lopsided', 0, 1000, 0.01, times(2), 'How far from round the blast is', { default: 1, gate: ['supernova', 'blast'] }), 'Remnant Lopsided'), 4),
    // Ends: 0, none; 4, its beads burnt to white
    supernovaRing: curved(spoken(spec('Old Ring', 0, 4, 0.01, times(2), 'A ring the star shed; the shock lights it', { default: 0, gate: ['supernova', 'blast'] }), 'Old Ring'), 2),
    // Ends: 0.01, inside the star; 1.1, the frame's reach
    supernovaRingSize: curved(spoken(spec('Ring Size', 0.01, 1.1, 0.005, share(1), 'Ring radius, % of short side', { default: 0.2, gate: ['supernova', 'blast', 'supernovaRing'] }), 'Old Ring Size'), 2),
    // Ends: every way it can lie
    supernovaRingTilt: spoken(spec('Ring Tilt', -90, 90, 1, deg(0), '0° = face on · 90° = edge on', { default: 45, gate: ['supernova', 'blast', 'supernovaRing'] }), 'Old Ring Tilt'),
    // Ends: every way it can lie
    supernovaRingTurn: spoken(spec('Ring Turn', -90, 90, 1, deg(0), 'Turns the ring about the vertical', { default: 0, gate: ['supernova', 'blast', 'supernovaRing'] }), 'Old Ring Turn'),
    // Ends: 0, none; 65 000, where the picture stops: four times it moves the frame by 0.7 levels of 255
    supernovaWind: curved(spoken(spec('Pulsar Wind', 0, 65000, 0.01, times(2), 'Glow blown by a pulsar left inside', { default: 0, gate: ['supernova', 'blast'] }), 'Pulsar Wind'), 10),
    // Ends: 0.05, a spark at the middle, 0.01 the same; 8, where the picture stops: the wind fills the frame
    supernovaWindSize: curved(spoken(spec('Wind Size', 0.05, 8, 0.01, share(0), 'Of the shock\'s radius', { default: 0.8, gate: ['supernova', 'blast', 'supernovaWind'] }), 'Pulsar Wind Size'), 2),
    supernovaFilter: spoken(choice('Seen by', SUPERNOVA_EYES, 'Whose filters color the remnant\'s lines', { default: 0, gate: ['supernova', 'blast'] }), 'Remnant Seen by'),
    // Ends: 0, the first; 16 777 215, precision: the last whole number a card's float tells from the next
    supernovaSeed: curved(spoken(spec('Shape', 0, 16777215, 1, plain(0), 'Another number, another remnant', { default: 0, gate: ['supernova', 'blast|star'] }), 'Remnant Seed'), 5),
    blastBirth: spoken(spec('Births Field', 0, 1, 1, onOff, 'On: the field shows behind the front', { default: 0 }), 'Blast Births Field'),
    // Ends: 0, none; 14, ten times its white point (1.43..1.46, the star on, 2 s in)
    starPeakGlow: curved(spoken(spec('Peak Glow', 0, 14, 0.05, times(2), 'Star brightness just before it explodes', { default: 1.4, gate: ['star'] }), 'Star Peak Glow'), 2),
    // Ends: 0, a pixel: the renderer draws the glow no narrower than half a device pixel; 1.1, the frame's
    // reach: the corner of a 16:9 frame is 1.02 short sides from its middle
    starRadiusStart: curved(spoken(spec('Size at Start', 0, 1.1, 0.001, share(1), 'Glow radius at start, % of short side', { default: 0.004, gate: ['star|supernova'] }), 'Star Size at Start'), 3),
    // Ends: 0, none: the glow keeps its size; 1.1, the frame's reach: the corner of a 16:9 frame is 1.02 short
    // sides from its middle
    starRadiusGrowth: curved(spoken(spec('Size Growth', 0, 1.1, 0.001, share(1), 'Glow growth to the blast, % of short side', { default: 0.01, gate: ['star|supernova'] }), 'Star Size Growth'), 3),
    // Ends: 0, its own range: the star is at its peak glow the moment it appears (any charge to the 0 is 1); 6,
    // where the picture stops: the star stays dark until its last moments, and 12 moves the frame 6% as much as
    // the default to 6 does (a 1080p still)
    starChargeEase: spoken(spec('Brightening Curve', 0, 6, 0.1, plain(1), 'Higher: dim for longer, then flares up', { default: 2, gate: ['star'] }), 'Star Brightening Curve'),
    // Ends: 0.005, where the picture stops: a rise within a 60 Hz frame is a step; 3 600, the longest film
    glareRise: curved(spoken(spec('Rise', 0.005, LONGEST_FILM, 0.005, seconds(3), 'Time from the explosion to peak glare', { default: 0.04, gate: ['blast'] }), 'Glare Rise'), 5),
    // Ends: 0, none; 2 600 000, where the picture stops: four times it moves the frame by 0.1 levels of 255
    glarePeak: curved(spoken(spec('Peak', 0, 2600000, 0.1, times(1), 'Peak brightness of the explosion', { default: 6, gate: ['blast'] }), 'Glare Peak'), 10),
    // Ends: 0.003, where the picture stops: the glare is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    glareDecay: curved(spoken(spec('Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the glare lingers longer', { default: 0.2, gate: ['blast'] }), 'Glare Decay'), 5),
    // Ends: 0, a pixel: the renderer draws the halo no narrower than half a device pixel; 1.1, the frame's
    // reach: the corner of a 16:9 frame is 1.02 short sides from its middle
    glareRadius: curved(spoken(spec('Radius', 0, 1.1, 0.001, share(1), 'Halo radius, % of short side', { default: 0.025, gate: ['blast'] }), 'Glare Radius'), 3),
    // Ends: 0, none: the camera keeps its exposure; 130 000, where the picture stops: four times it moves the frame
    // by 0.2 levels of 255
    exposureDip: curved(spec('Exposure Dip', 0, 130000, 0.01, times(2), 'How much the scene darkens under the glare', { default: 0.35, gate: ['blast'] }), 10),
    // A multiple of the time the world's light takes, 1 the real thing. Ends: 0.01, where the picture stops:
    // light that runs the frame's diagonal (2.04 short sides at 16:9) within a 60 Hz frame is everywhere at once;
    // 4 320, the longest film: light then takes its 3 600 s to run a short side
    lightCrossTime: curved(spoken(spec('Crossing', 0.01, LONGEST_FILM * LIGHT_SPEED, 0.01, times(2), 'Higher: slower light; 1 = real', { default: 1, real: 1, gate: ['blast'] }), 'Light Crossing'), 5),
    // Ends: 0, none; 17, ten times its white point (1.71..1.74, the default supernova at Blast Clock 0.5)
    lightPower: curved(spoken(spec('Brightness', 0, 17, 0.1, times(1), 'Light front brightness on dust', { default: 3, gate: ['blast'] }), 'Front Brightness'), 2),
    // Ends: 0.003, where the picture stops: the front's light is under a 255th by the next 60 Hz frame; 3 600,
    // the longest film
    lightPowerDecay: curved(spoken(spec('Fade', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the light front fades slower', { default: 1.2, gate: ['blast'] }), 'Front Fade'), 5),
    // Ends: 0, a pixel: the renderer draws the front no thinner than a device pixel; 1.1, the frame's reach:
    // the corner of a 16:9 frame is 1.02 short sides from its middle
    lightWidth: curved(spoken(spec('Width', 0, 1.1, 0.001, share(1), 'Front thickness, % of short side', { default: 0.008, gate: ['blast'] }), 'Front Width'), 3),
    lightDustContrast: spoken(spec('Needs Dust', 0, 1, 0.01, share(0), '0 = even ring · 1 = only where dust is', { default: 0.94, gate: ['blast'] }), 'Front Needs Dust'),
    // Ends: 0.01, precision: the step above none, under which the matter's push is spent where it starts and the
    // fronts' shares of the reach divide by none; 3, where the picture stops: the fronts have run out of the
    // frame by then, and 6 moves the frame 18% as much as the default to 3 does (a 1080p still at Blast Clock 0.5)
    lightReach: spoken(spec('Reach', 0.01, 3, 0.01, times(2), 'Where the push fades, × farthest corner', { default: 1.15, gate: ['blast'] }), 'Front Reach'),
    // Ends: 0, none; 130, where clouds in space (Dust Volume) lit by a short flash burn to white over half their lips; the
    // flat sheet's white point is 4.22..4.31 (the default supernova at Blast Clock 0.5)
    echoPower: curved(spoken(spec('Brightness', 0, 130, 0.05, times(2), 'Dust glow after the light front passes', { default: 0.9, gate: ['blast'] }), 'Echo Brightness'), 4),
    // Ends: 0.003, where the picture stops: the echo is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    echoPowerDecay: curved(spoken(spec('Fade', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the whole echo fades slower', { default: 3.5, gate: ['blast', 'echoPower'] }), 'Echo Fade'), 5),
    // Ends: 0.003, where the picture stops: struck dust is dark by the next 60 Hz frame; 3 600, the longest
    // film
    echoDecay: curved(spoken(spec('Afterglow', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: dust glows longer, in a wider band', { default: 0.3, gate: ['blast', 'echoPower'] }), 'Echo Afterglow'), 5),
    echoFloor: spoken(spec('Stays Lit', 0, 1, 0.01, share(0), 'Glow the dust keeps after the flash', { default: 0.35, gate: ['blast', 'echoPower'] }), 'Echo Stays Lit'),
    // Ends: 0, none; 30 000, where the picture stops: four times it moves the frame by 2 levels of 255
    dustShock: curved(spec('Matter Lights Dust', 0, 30000, 0.05, times(2), 'Dust flare where the matter front hits', { default: 1.2, gate: ['blast'] }), 8),
    // Ends: 1, a pixel: the renderer reads the noise in cells of a CSS pixel at the least; 2 400, the frame's
    // reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle
    dustScale: curved(spoken(spec('Scale', 1, 2400, 1, px(0), 'Size of the dust structures', { default: 220, gate: ['blast|dustVolume'] }), 'Dust Scale'), 3),
    dustVolume: spoken(spec('Volume', 0, 1, 0.01, share(0), '0 = a flat sheet · 1 = clouds in space', { default: 0 }), 'Dust Volume'),
    // Ends: 0.02, a cloud of the hole's own size; 30, where the picture stops: its near wall is behind the camera
    dustShell: curved(spoken(spec('Shell Size', 0.02, 30, 0.01, share(0), 'Radius of the dust shell, % of short side', { default: 0.4, real: 'none', gate: ['dustVolume'] }), 'Dust Shell Size'), 4),
    // Ends: 0.05, a skin; 1, dust from the blast out
    dustShellDepth: spoken(spec('Shell Depth', 0.05, 1, 0.01, share(0), '100% = dust from the blast outward', { default: 0.45, real: 'none', gate: ['dustVolume'] }), 'Dust Shell Depth'),
    // Ends: 0, none; 8, a lit cloud is an even sheet, past what light thrown once stands for (blast_dust.ts)
    dustDims: curved(spoken(spec('Dims Behind', 0, 8, 0.01, times(2), 'How much dust dims what lies behind it', { default: 1, gate: ['dustVolume'] }), 'Dust Dims Behind'), 2),
    // Ends: 0, black dust; 5 000, where the picture stops: the shell burnt to white
    dustStarlight: curved(spoken(spec('Starlight', 0, 5000, 0.01, times(2), 'Light on dust the flash has not reached', { default: 0.1, gate: ['dustVolume'] }), 'Dust Starlight'), 6),
    // Ends: 0, turbulence of one kind every way; 20, where the picture stops: threads thinner than the maps hold
    dustThreads: curved(spoken(spec('Drawn Out', 0, 20, 0.01, times(2), 'Higher: folds drawn out into threads', { default: 1, gate: ['dustVolume'] }), 'Dust Drawn Out'), 3),
    // Ends: 0, none; 1.5, hollows that open into one another and leave walls alone
    dustHollows: spoken(spec('Hollows', 0, 1.5, 0.01, times(2), 'Round holes blown in the dust; 0 = none', { default: 0.6, gate: ['dustVolume'] }), 'Dust Hollows'),
    // Ends: 0, none; 1, a hollow as thick with dust as the clouds
    dustHaze: curved(spoken(spec('Haze', 0, 1, 0.0005, share(2), 'Thin dust left in the hollows', { default: 0.005, gate: ['dustVolume'] }), 'Dust Haze'), 2),
    // Ends: 0, none; 330 000, where the picture stops: four times it moves the frame by 0.1 levels of 255
    dustCore: curved(spoken(spec('Core Lights Dust', 0, 330000, 0.05, times(2), 'Steady light of the core left behind', { default: 0, gate: ['blast', 'dustVolume'] }), 'Core Lights Dust'), 10),
    // Ends: 0, the first; 16 777 215, precision: the last whole number a card's float tells from the next
    dustSeed: curved(spoken(spec('Shape', 0, 16777215, 1, plain(0), 'Another number, other clouds', { default: 0, gate: ['dustVolume'] }), 'Dust Shape'), 5),
    // Ends: ±0.99, the law: at ±1 all the light goes straight on or straight back, and the share thrown any other way
    // is none
    dustForward: spoken(spec('Thrown Forward', -0.99, 0.99, 0.01, plain(2), 'How far forward dust throws light', { default: 0.54, real: 0.54, gate: ['blast', 'echoPower|dustCore', 'dustVolume'] }), 'Dust Thrown Forward'),
    dustThreshold: spoken(spec('Sparseness', 0, 1, 0.01, share(0), 'Higher: fewer, thinner wisps', { default: 0.55, gate: ['blast|dustVolume'] }), 'Dust Sparseness'),
    dustSweep: spec('Matter Clears Dust', 0, 1, 0.01, share(0), 'How fully the matter wipes out the dust', { default: 1, gate: ['blast'] }),
    // Where the dust lies is the scene's choice, which nature gives no value: real 'none'. Ends: -190, where the
    // picture stops: dust 190 radii behind the blast is lit once light has run 380 radii, 25 s at Light Crossing 1,
    // the echo's whole life at the defaults; 190 in front, where the picture stops: seen from a camera farther
    // off (889 radii at Size 0.1% on a 16:9 frame), dust that far before the blast is lit 10 radii to its side
    // within two 60 Hz frames, R^2 = (ct)^2 + 2 ct z. Dust nearer than the camera stands (11 radii round the
    // default hole) lies behind it and is not seen
    dustDepth: spoken(spec('Depth', -190, 190, 0.5, radii(1), 'Dust sheet\'s place: + toward the camera', { default: 0, real: 'none', gate: ['blast'] }), 'Dust Depth'),
    // Ends: 0, still: the dust stays in place; 2 400, the frame's reach: the corner of a 4K screen at a pixel
    // ratio of 1 is 2 203 px from its middle
    dustBlow: curved(spec('Blast Pushes Dust', 0, 2400, 5, px(0), 'How far the blast pushes the dust', { default: 90, gate: ['blast'] }), 3),
    // Ends: 0, still; 2 590, nature's: dust is matter and drifts slower than light, 1.2 short sides a second
    // (LIGHT_SPEED), 2 592 px a second across the 2 160 px short side of a 4K screen at a pixel ratio of 1
    dustDrift: curved(spoken(spec('Drift Speed', 0, 2590, 1, pxPerSecond(0), 'How fast the dust drifts on its own', { default: 10, gate: ['blast'] }), 'Dust Drift Speed'), 3),
    // Ends: 0.05, where the picture stops: 0.025 moves the frame 8% as much as the default to 0.05 does; 190, where
    // the picture stops: four times it moves the frame by 0.1 levels of 255
    echoHoldThin: curved(spoken(spec('Thin Haze Hold', 0.05, 190, 0.05, times(2), 'Thin haze\'s glow time, × Afterglow', { default: 0.4, gate: ['blast', 'echoPower'] }), 'Echo Thin Haze Hold'), 5),
    // Ends: 0.05, where the picture stops: 0.025 moves the frame 2% as much as the default to 0.05 does; 190, where
    // the picture stops: four times it moves the frame by 0.1 levels of 255
    echoHoldThick: curved(spoken(spec('Thick Cloud Hold', 0.05, 190, 0.05, times(2), 'Thick cloud\'s glow time, × Afterglow', { default: 1.8, gate: ['blast', 'echoPower'] }), 'Echo Thick Cloud Hold'), 4),
    // Ends: 0, the glow swells over Least Swell alone; 2, where the picture stops: 4 moves the frame 14% as much
    // as the default to 2 does (1080p stills at Blast Clock 0.5)
    echoSwell: spoken(spec('Swell', 0, 2, 0.01, times(2), 'Time the glow takes to rise, × Afterglow', { default: 0.15, gate: ['blast', 'echoPower'] }), 'Echo Swell'),
    // Ends: 0.005, where the picture stops: a rise within a 60 Hz frame is a step; 3 600, the longest film
    echoSwellMin: curved(spoken(spec('Least Swell', 0.005, LONGEST_FILM, 0.005, seconds(3), 'Shortest time the glow takes to rise', { default: 0.02, gate: ['blast', 'echoPower'] }), 'Echo Least Swell'), 5),
    // Ends: 0.05, where the picture stops: 0.025 moves the frame 14% as much as the default to 0.05 does, and the
    // glow's falloff divides by it; 4, where the picture stops: 8 moves the frame 11% as much as the default to 4
    // does (1080p stills at Blast Clock 0.5)
    echoReach: spoken(spec('Dims Over', 0.05, 4, 0.05, share(0), 'Higher: the echo stays bright farther out', { default: 0.5, gate: ['blast', 'echoPower'] }), 'Echo Dims Over'),
    // Ends: 0.01, where the picture stops: a push within a 60 Hz frame is a jump; 3 600, the longest film
    dustBlowTime: curved(spoken(spec('Push Time', 0.01, LONGEST_FILM, 0.01, seconds(2), 'Higher: the blast pushes the dust longer', { default: 1.2, gate: ['blast', 'dustBlow'] }), 'Dust Push Time'), 5),
    dustDriftAngle: spoken(spec('Drift Direction', 0, 360, 1, deg(0), '0° = right · 90° = up · 180° = left', { default: 217, gate: ['blast', 'dustDrift'] }), 'Dust Drift Direction'),
    // Ends: -1 and 1, its own range: the band in which the matter front sweeps the dust, from all of it swept
    // (-1 width) to none (1 width; Matter Clears Dust's smoothstep)
    dustShockOffset: spoken(spec('Flare Place', -1, 1, 0.05, times(2), 'Flare ahead of the front, in its widths', { default: 0.6, gate: ['blast', 'dustShock'] }), 'Matter Flare Place'),
    // Ends: 0, its own range: no band, the flare lights all the dust evenly; 20, where the picture stops: 40 moves
    // the frame 19% as much as the default to 20 does (1080p stills at Blast Clock 0.5)
    dustShockSharpness: spoken(spec('Flare Sharpness', 0, 20, 0.1, plain(1), 'Higher: a thinner flare at the front', { default: 3, gate: ['blast', 'dustShock'] }), 'Matter Flare Sharpness'),
    dustShockTint: spoken(spec('Flare Tint', 0, 1, 0.01, share(0), '0 = dust color · 1 = light front color', { default: 0.5, gate: ['blast', 'dustShock'] }), 'Matter Flare Tint'),
    // Ends: 1, its own range: the first layer (with none there is no cloud: the noise is divided by the layers'
    // total); 6, frame time: the noise's loop runs six layers at most, a read of noise each for every pixel of
    // dust
    dustLayers: spoken(spec('Noise Layers', 1, 6, 0.05, plain(2), 'Higher: finer detail on the clouds', { default: 3, gate: ['blast'] }), 'Dust Noise Layers'),
    // Ends: 1, its own range: each layer as fine as the one before (the renderer holds it there); 14.8, a pixel:
    // the finest of Noise Layers' three has cells Cloud Size / this^2 across, under a pixel past 14.8 at the
    // default Cloud Size (220 px; scripts/laws/ends.mjs)
    dustFineness: curved(spoken(spec('Layer Fineness', 1, 14.8, 0.05, times(2), 'How much finer each noise layer is', { default: 2.1, gate: ['blast'] }), 'Dust Layer Fineness'), 2),
    dustRoughness: spoken(spec('Roughness', 0, 1, 0.01, share(0), 'Higher: grittier clouds, more fine grain', { default: 0.5, gate: ['blast|dustVolume'] }), 'Dust Roughness'),
    // Ends: 0, none: plain clouds; 41.55, a pixel: past it the curl carries two neighbouring pixels a whole cell
    // of the finest layer apart where its noise is steepest (1.5 a cell), at the defaults (Cloud Size 220 px, Curl
    // Size 0.8, Layer Fineness 2.1, three layers), and the wisps break into grain (scripts/laws/ends.mjs)
    dustWarp: curved(spoken(spec('Curl', 0, 41.55, 0.05, plain(2), 'Higher: clouds drawn into curled wisps', { default: 0.9, gate: ['blast|dustVolume'] }), 'Dust Curl'), 2),
    // Ends: 0, its own range: the curling noise read at no fineness is one value, the clouds shift whole; 220, a
    // pixel: the curl's cells are Cloud Size / this across, under a pixel past 220 at the default Cloud Size (220
    // px; scripts/laws/ends.mjs)
    dustWarpScale: curved(spoken(spec('Curl Size', 0, 220, 0.05, times(2), 'Lower: wider curls; higher: tighter', { default: 0.8, gate: ['blast', 'dustWarp'] }), 'Dust Curl Size'), 4),
    // Ends: 0.01, where the picture stops: 0.005 moves the frame 2% as much as the default to 0.01 does, and
    // smoothstep needs its two edges apart; 1, where the picture stops: 2 moves the frame 2% as much as the
    // default to 1 does (1080p stills at Blast Clock 0.5)
    dustEdge: spoken(spec('Cloud Edges', 0.01, 1, 0.01, plain(2), 'Higher: softer cloud edges', { default: 0.22, gate: ['blast|dustVolume'] }), 'Dust Cloud Edges'),
    dustContrast: spoken(spec('Cloud Contrast', 0, 1, 0.01, share(0), 'Higher: thick clouds outshine thin ones', { default: 0.55, gate: ['blast|dustVolume'] }), 'Dust Cloud Contrast'),
    dustGrain: spoken(spec('Grain', 0, 1, 0.01, share(0), 'Fine grain over the clouds', { default: 0.3, gate: ['blast'] }), 'Dust Grain'),
    // Ends: 0, its own range: the grain is one value over all the dust, so there is none; 23.75, a pixel: the
    // grain is read at the finest layer's place, its cells Cloud Size / (Layer Fineness^layers × this) across,
    // under a pixel past 23.75 at the defaults (220 px, 2.1, 3; scripts/laws/ends.mjs)
    dustGrainSize: curved(spoken(spec('Grain Size', 0, 23.75, 0.05, times(2), 'Higher: finer grain', { default: 1.7, gate: ['blast', 'dustGrain'] }), 'Dust Grain Size'), 2),
    // Ends: 0.05, precision: the graphics card leaves 0 to the power 0 undefined, so the step above none; 8, where
    // the picture stops: 16 moves the frame 5% as much as the default to 8 does (1080p stills at Blast Clock 0.5)
    echoTintEase: spoken(spec('Cooling Curve', 0.05, 8, 0.05, plain(2), 'Higher: struck dust takes its color sooner', { default: 2, gate: ['blast', 'echoPower'] }), 'Echo Cooling Curve'),
    // Ends: 0, still: the matter stays at the blast and bears no field; 0.99, nature's: matter is slower than
    // light, the step under c (SWEPT_FASTEST, what a swept particle is given at most)
    matterSpeed: spoken(spec('Speed', 0, SWEPT_FASTEST, 0.01, lightSpeeds(2), 'Matter speed; 1 c = speed of light', { default: 0.4, gate: ['blast', '!supernova'] }), 'Matter Speed'),
    // Ends: 0, none: the front sweeps nothing along; 1, nature's top: what the ejecta sweep up rides their front, and
    // nothing it sweeps outruns the matter that sweeps it
    matterPush: spoken(spec('Push', 0, 1, 0.01, share(0), 'Speed of swept particles, % of the front\'s', { default: 1, real: 1, gate: ['blast', 'matterSpeed|supernova'] }), 'Matter Push'),
    // Ends: 0, none; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from
    // its middle
    waveRefraction: curved(spoken(spec('Refraction', 0, 2400, 1, px(0), 'How much the matter front bends the view', { default: 24, gate: ['blast'] }), 'Matter Refraction'), 3),
    // Ends: 0, a pixel: the renderer draws the band no narrower than a device pixel; 1.1, the frame's reach:
    // the corner of a 16:9 frame is 1.02 short sides from its middle
    waveWidth: curved(spoken(spec('Front Width', 0, 1.1, 0.005, share(1), 'Band width, % of short side', { default: 0.06, gate: ['blast'] }), 'Matter Front Width'), 3),
    // Ends: 0, none; 199, Base Speed's top: at the burst's peak it takes the default flight (1.5) to 300, the
    // fastest Base Speed flies (scripts/laws/ends.mjs)
    burstPeak: curved(spoken(spec('Speed', 0, 199, 0.1, times(1), 'Extra particle speed after the explosion', { default: 5, gate: ['blast'] }), 'Burst Speed'), 3),
    // Ends: 0.1, precision: the step above none, since at 0 the burst would never end (0 to the power 0 is 1);
    // 11.9, where the picture stops: 23.7 draws as 11.9 does
    burstCurve: curved(spoken(spec('Falloff', 0.1, 11.9, 0.1, plain(1), 'Higher: the burst slows down sooner', { default: 2, gate: ['blast', 'burstPeak'] }), 'Burst Falloff'), 2),
    // Ends: 1, a pixel: the step's fade divides by it and keeps a CSS pixel at the least; 2 400, the frame's
    // reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle
    revealFeather: curved(spoken(spec('Softness', 1, 2400, 1, px(0), 'Soft edge where new particles appear', { default: 80, gate: ['blast', 'blastBirth'] }), 'Birth Softness'), 3),
    // Ends: 0, at once; 3 600, the longest film
    remnantAt: curved(spoken(spec('Starts Fading', 0, LONGEST_FILM, 0.05, seconds(2), 'Seconds after the blast it starts to dim', { default: 0.4, gate: ['blast'] }), 'Core Starts Fading'), 5),
    // Ends: 0.003, where the picture stops: the core is dark by the next 60 Hz frame; 3 600, the longest film
    remnantDecay: curved(spoken(spec('Fade', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the core dims slower', { default: 0.35, gate: ['blast'] }), 'Core Fade'), 5),
    // Ends: 0.01, where the picture stops: a reddening within a 60 Hz frame is a jump; 3 600, the longest film
    redshiftDuration: curved(spec('Redshift Duration', 0.01, LONGEST_FILM, 0.01, seconds(2), 'Time for the core to go from white to red', { default: 0.7, gate: ['blast'] }), 5),
    // Ends: 0, a pixel: the renderer draws the glow no narrower than half a device pixel; 1.1, the frame's
    // reach: the corner of a 16:9 frame is 1.02 short sides from its middle
    remnantRadius: curved(spoken(spec('Size', 0, 1.1, 0.001, share(1), 'Core glow radius, % of short side', { default: 0.012, gate: ['blast'] }), 'Core Size'), 3),
    remnantEmberAt: spoken(spec('Ember At', 0, 1, 0.01, share(0), 'When in the redshift it is ember-colored', { default: 0.5, gate: ['blast'] }), 'Core Ember At'),
    remnantWhiteness: spoken(spec('Ember Whiteness', 0, 1, 0.01, share(0), 'Flash color left in the ember', { default: 0.25, gate: ['blast'] }), 'Core Ember Whiteness'),
    // Ends: 0, black; 230, ten times its full point, where a channel of its brightest place fills (22.3..22.9, the
    // hole not yet formed, at Blast Clock 0.95): its colour, the Ember Color squared, holds a sixty-eighth as much
    // blue as red, and turns white only through the knee, past 320
    remnantDeep: curved(spoken(spec('Deep Red', 0, 230, 0.01, times(2), 'Brightness of the last, deep color', { default: 0.6, gate: ['blast'] }), 'Core Deep Red'), 5),
    remnantDim: spoken(spec('Dims By', 0, 1, 0.01, share(0), 'Glow lost by the end of the redshift', { default: 0.7, gate: ['blast'] }), 'Core Dims By'),
    // Ends: 0, none; 55, Zoom's top: the punch takes a frame at Zoom 1 to 56, the most the camera zooms
    cameraKick: curved(spec('Zoom Punch', 0, 55, 0.01, times(2), 'Instant zoom-in at the blast; 0 = none', { default: 0, gate: ['blast'] }), 3),
    // Ends: 0, none; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from
    // its middle
    shakeAmount: curved(spec('Shake', 0, 2400, 0.5, px(1), 'Camera jolt from the blast; 0 = none', { default: 0, gate: ['blast'] }), 3),
    // Ends: 0.003, where the picture stops: the jolt is gone by the next 60 Hz frame; 3 600, the longest film
    shakeDecay: curved(spec('Shake Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the shake lasts longer', { default: 0.5, gate: ['blast', 'shakeAmount'] }), 5),
    // Ends: 0.003, where the picture stops: the punch is gone by the next 60 Hz frame; 3 600, the longest film
    cameraKickDecay: curved(spec('Punch Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the zoom punch lasts longer', { default: 0.16, gate: ['blast', 'cameraKick'] }), 5),
    // Ends: 0, still: the tremor's clock stops; 2.25, the frame rate: the fast tremor, 83.1 radians a second at
    // 1, reaches half a turn in a 60 Hz frame (188.5 radians a second) at 2.27
    shakeRate: spec('Shake Rate', 0, 2.25, 0.05, times(2), 'Higher: a faster, finer tremor', { default: 1, gate: ['blast', 'shakeAmount'] }),
    // Ends: 0, none: a clean buzz; 8, where the picture stops: 16 moves the frame 23% as much as the default to
    // 2 does
    shakeSecond: curved(spec('Shake Undertone', 0, 8, 0.01, times(2), 'Weight of the slower second tremor', { default: 0.6, gate: ['blast', 'shakeAmount'] }), 3),
    // Ends: 0, still: the undertone's clock stops; 1.77, the frame rate: the undertone, 47.3 radians a second
    // at 1, times Shake Rate's top (2.25) turns half a turn in a 60 Hz frame (188.5 radians a second) at 1.771
    shakeSecondRate: spec('Undertone Rate', 0, 1.77, 0.01, times(2), 'Speed of the slower tremor, × its own', { default: 1, gate: ['blast', 'shakeAmount', 'shakeSecond'] }),
    // Ends: 0, sideways only; 2 400, the frame's reach: at a Shake of a pixel, the least that moves the frame, the
    // up-down jolt (this × Shake) is 2 400 px, past the corner of a 4K screen at a pixel ratio of 1
    // (scripts/laws/ends.mjs)
    shakeVertical: curved(spec('Shake Up-Down', 0, 2400, 0.01, times(2), 'Up-down shake, × the sideways shake', { default: 1, gate: ['blast', 'shakeAmount'] }), 4)
  }),
  ...within('ringdown', {
    // Ends: 0, a quiet hole; 3 600, the longest film: no film runs the clock past an hour
    ringing: curved(spoken(spec('Clock', 0, LONGEST_FILM, 0.01, seconds(2), 'Seconds since the horizon rang; 0 = none', { default: 0, gate: ['blackHoleSize'] }), 'Ringdown Clock'), 4),
    // Ends: 0, none; 0.1, where the law holds: the oval is the first order of the squash (composite_shader.ts),
    // which holds there to within 1% of the radius, the second order being the squash squared
    ringdownAmplitude: spec('Wobble Size', 0, 0.1, 0.005, share(1), 'Oval squash, % of shadow radius', { default: 0.035, gate: ['ringing|companionSize', 'blackHoleSize'] }),
    // A multiple of the hole's own tones, which follow its spin (ring_modes.ts): 1 is each tone nature's.
    // Ends: 0.01, precision: the step above none, at which nothing swings and the wave's shader divides by
    // none; 2.57, the frame rate: in the default scene the fastest tone, m = 2 of a hole of Spin 0.998, rings
    // 11.64 times a second at 1 by the world's light, and at 2.57 nearly reaches half a cycle in a 60 Hz frame
    ringdownPitch: spec('Wobble Pitch', 0.01, 2.57, 0.01, times(2), 'Higher: faster wobble, closer ripples', { default: 0.28, real: 1, gate: ['ringing', 'blackHoleSize'] }),
    // A multiple of how long each of the hole's own tones rings: 1 is nature's. Ends: 0, none: the wobble
    // dies the moment it is struck; 25 000, the longest film: in the default scene a hole without spin, whose
    // tones fade soonest, fades by e in 0.144 s at 1, and rings for an hour at 25 000
    ringdownLength: curved(spec('Wobble Length', 0, 25000, 0.1, times(1), 'Higher: the wobble rings longer', { default: 5.1, real: 1, gate: ['ringing', 'blackHoleSize'] }), 5),
    // Ends: 0, steady: the ring keeps its light; 1 000, ten times its white point (102..104, the ring at Ringdown
    // Clock 0.1)
    ringFlicker: curved(spec('Ring Flicker', 0, 1000, 0.1, times(1), 'How much the ring flickers with the wobble', { default: 2, gate: ['ringing|companionSize', 'ringEnabled', 'blackHoleSize'] }), 5)
  }),
  ...within('title', {
    title: spec('Title', 0, 1, 0.01, share(0), 'How far the title has arrived; 0 = none', { default: 0 }),
    titleLeave: spoken(spec('Leaving', 0, 1, 0.01, share(0), 'How far the title has left; 1 = gone', { default: 0, gate: ['title'] }), 'Title Leaving'),
    titleFont: spoken(choice('Font', TITLE_FONT_NAMES, 'The face the words are set in', { default: 0, gate: ['title'] }), 'Title Font'),
    titleUppercase: spoken(spec('Uppercase', 0, 1, 1, onOff, 'On: the words are set in capitals', { default: 1, gate: ['title'] }), 'Title Uppercase'),
    // Ends: -1.1 and 1.1, the frame's reach: in short sides, past the corner of a 16:9 frame (1.02) and the top
    // of an upright one (0.89 at 9:16), where the words are held inside the screen (keepInside in title_life.ts)
    titleOffset: spoken(spec('Position', -1.1, 1.1, 0.01, share(0), 'Title height; negative = above center', { default: -0.17, gate: ['title'] }), 'Title Position'),
    titleSize: spoken(spec('Size', 0, 1, 0.01, share(0), 'Longest line, as % of screen width', { default: 0.6, gate: ['title'] }), 'Title Size'),
    // Ends: 100 and 900, where the picture stops: the faces' weight axes end there (Geist Mono's runs 100 to
    // 900, Unbounded's 200 to 900, Orbitron has 400 alone), and a weight past them draws the nearest
    titleWeight: spoken(spec('Weight', 100, 900, 10, plain(0), 'Stroke weight of the letters', { default: 500, gate: ['title'] }), 'Title Weight'),
    // Ends: 0, none: the face's own spacing; 4.8, where the picture stops: four times it moves the frame by 0.3
    // levels of 255
    titleTracking: curved(spoken(spec('Letter Spacing', 0, 4.8, 0.01, em(2), 'Space between letters', { default: 0.08, gate: ['title'] }), 'Title Letter Spacing'), 3),
    // Ends: 0, none; 620, where the picture stops: four times it moves the frame by 0.3 levels of 255
    titleGlow: curved(spoken(spec('Glow', 0, 620, 0.05, times(2), 'Letter brightness after the flash cools', { default: 1.5, gate: ['title'] }), 'Title Glow'), 5),
    // Ends: 0, none; 100, ten times its white point (10.1..10.2, the flash alone, Glow 0, at Blast Clock 1.5)
    titleFlash: curved(spoken(spec('Flash', 0, 100, 0.1, times(1), 'Flash where the light hits the letters', { default: 1.2, gate: ['title'] }), 'Title Flash'), 4),
    // Ends: 0.003, where the picture stops: the flash is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    titleCooling: curved(spoken(spec('Cooling', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the flash cools slower', { default: 0.45, gate: ['title'] }), 'Title Cooling'), 5),
    titleDust: spoken(spec('Dust Texture', 0, 1, 0.01, share(0), '0 = solid letters · 1 = grains of dust', { default: 0.45, gate: ['title'] }), 'Title Dust Texture'),
    // Ends: 0, none; 1.72, where the picture stops: at the default Size and Widest Line the longest line is
    // 1 400 px on a 4K screen, and 2.72 times that spans it less Edge Margin (3 808 px); past it the words are
    // held inside
    titlePush: curved(spoken(spec('Push-In', 0, 1.72, 0.01, share(0), 'How much larger the title is drawn', { default: 0.05, gate: ['title'] }), 'Title Push-In'), 3),
    // Ends: 0, none; 256, where the picture stops: four times it moves the frame by 0.3 levels of 255
    titleHalo: curved(spoken(spec('Halo', 0, 256, 0.05, times(2), 'Brightness of the glow around the letters', { default: 0.5, gate: ['title'] }), 'Title Halo'), 5),
    // Ends: 1, a pixel: a glow reaching under one CSS pixel is the letters themselves; 190, memory: the title's
    // sprite is at most 4 096 px a side (MAX_BITMAP_SIZE), and a wider glow (Halo Streak 3, a pixel ratio of 2)
    // draws the letters coarser
    titleHaloRadius: curved(spoken(spec('Halo Size', 1, 190, 1, px(0), 'How far the glow reaches', { default: 10, gate: ['title', 'titleHalo'] }), 'Title Halo Size'), 2),
    // Ends: 1, where the picture stops: the drawing takes no less (title_draw.ts), a round glow; 57, memory: the
    // title's sprite is at most 4 096 px a side (MAX_BITMAP_SIZE), and a longer streak (Halo Size 10, a pixel
    // ratio of 2) draws the letters coarser, as Halo Size's top does (scripts/laws/ends.mjs)
    titleStreak: curved(spoken(spec('Halo Streak', 1, 57, 0.1, times(1), 'Higher: the glow stretches out sideways', { default: 3, gate: ['title', 'titleHalo'] }), 'Title Halo Streak'), 2),
    // Ends: 0, none; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from
    // its middle. The split is read as a share of the title's half-width, its glow's room included, and the shader
    // holds it at that half, where red is read at the title's centre and blue at twice its size
    // (composite_show.ts): past 646.5 px the default title in a 1080p frame no longer changes (779.5 at 4K)
    titleFringe: curved(spoken(spec('Color Fringe', 0, 2400, 0.1, px(1), 'Red and blue edges on the letters', { default: 1.5, gate: ['title'] }), 'Title Color Fringe'), 4),
    // Ends: 1, an even pace, nature's least: a fall from rest only gathers speed; 5, where the picture stops: 10
    // moves the frame 4% as much as the default to 5 does (a 1080p still halfway through the fall)
    titleFallEase: spoken(spec('Fall Acceleration', 1, 5, 0.05, plain(2), 'Higher: hangs, then rushes; Falls in only', { default: 2, gate: ['title'] }), 'Title Fall Acceleration'),
    // Ends: 0, none: the dust winks out where it stands; 2 400, the frame's reach: dust pulled past the corner
    // of a 4K screen from its middle (2 203 px)
    titleDrift: curved(spoken(spec('Dust Pull', 0, 2400, 5, px(0), 'How far the hole pulls the falling dust', { default: 160, gate: ['title'] }), 'Title Dust Pull'), 2),
    // Ends: 0, none: the dust falls straight; 6 687.3, precision: it draws its pattern anew at every doubling,
    // and past it the fastest speck turns by over 4 096 radians at the knob's unit (Orbital Force 40, gravity 1,
    // every part winding as the pivot), where the last bit of a 32-bit turn moves dust at the frame's reach
    // more than half a pixel (scripts/laws/ends.mjs)
    titleSwirl: curved(spoken(spec('Dust Swirl', 0, 6687.3, 0.05, times(2), 'How much the dust swirls around the hole', { default: 1, gate: ['title', 'orbitalStrength'] }), 'Title Dust Swirl'), 4),
    titleRedshift: spoken(spec('Dust Redshift', 0, 1, 0.01, share(0), 'How much the dust reddens as it falls', { default: 0.7, gate: ['title'] }), 'Title Dust Redshift'),
    titleGrain: spoken(spec('Dissolve Grain', 0, 1, 0.01, share(0), '0 = whole · 1 = specks; Falls in only', { default: 1, gate: ['title'] }), 'Title Dissolve Grain'),
    // Ends: 1, where the picture stops: the renderer takes no less, the whole title sliding alike; 5, where the
    // picture stops: 10 moves the frame 2% as much as the default to 5 does (a 1080p still halfway through the
    // fall)
    titleTidal: spoken(spec('Near End First', 1, 5, 0.05, plain(2), 'Higher: the near end is taken first', { default: 2, gate: ['title'] }), 'Title Near End First'),
    titleSpiral: spoken(spec('Spiral Tightness', 0, 1, 0.01, share(0), 'Higher: tighter spiral; needs Dust Swirl', { default: 1, gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Tightness'),
    titleSpread: spoken(spec('Speck Speed Spread', 0, 1, 0.01, share(0), 'Specks\' speed spread; needs Dissolve Grain', { default: 0.75, gate: ['title', 'titleGrain'] }), 'Title Speck Speed Spread'),
    titleStream: spoken(spec('Speck Streams', 0, 1, 0.01, share(0), 'Patchy speck motion; needs Dissolve Grain', { default: 0.5, gate: ['title', 'titleGrain'] }), 'Title Speck Streams'),
    titleOrder: spoken(spec('Vanish Order', 0, 1, 0.01, share(0), '0 = random · 1 = outward from the hole', { default: 0.3, gate: ['title', 'titleGrain'] }), 'Title Vanish Order'),
    // Ends: 0, none; 22, ten times its white point (2.15..2.18, the title falling into the hole, at Leaving 0.6)
    titleTrail: curved(spoken(spec('Trail', 0, 22, 0.01, times(2), 'Brightness of the letters\' streak', { default: 0.8, gate: ['title'] }), 'Title Trail'), 3),
    // Ends: 0, none: an even light; 120, ten times its white point (11.8..11.9, the title falling into the hole,
    // at Leaving 0.6)
    titleHeat: curved(spoken(spec('Infall Heat', 0, 120, 0.05, times(2), 'How much the title brightens as it falls', { default: 1.6, gate: ['title'] }), 'Title Infall Heat'), 4),
    titleEntrance: spoken(choice('In', TITLE_ENTRANCES, 'How the title arrives', { default: 1, gate: ['title'] }), 'Title In'),
    titleExit: spoken(choice('Out', TITLE_EXITS, 'How the title leaves', { default: 0, gate: ['title'] }), 'Title Out'),
    // Ends: 0.8, memory: the sprite gives each line its spacing and the whole 0.4 em more (title_draw.ts), and
    // a line's letters with their ascent and descent take some 1.2 em, so a closer spacing cuts them; 12, where
    // the picture stops: the two lines of the default title stand past the frame's top and bottom, and 24
    // moves nothing more (a 1080p still)
    titleLineHeight: spoken(spec('Line Spacing', 0.8, 12, 0.05, em(2), 'Distance between the lines of the title', { default: 1.3, gate: ['title'] }), 'Title Line Spacing'),
    // Ends: 0, none: no width, no words; 3 840, the frame's reach: Size takes at most the screen's width, and a
    // 4K frame's long side is 3 840 px, so a cap past it never binds
    titleMaxWidth: spoken(spec('Widest Line', 0, 3840, 10, px(0), 'Cap on the longest line\'s width', { default: 1400, gate: ['title'] }), 'Title Widest Line'),
    // Ends: 0, none: the words may touch the edges; 1 920, where the picture stops: the words keep inside the
    // screen's width less twice it, and at half a 4K frame's (3 840 px) nothing of them is left
    titleMargin: curved(spoken(spec('Edge Margin', 0, 1920, 1, px(0), 'Room kept from screen edges and bars', { default: 16, gate: ['title'] }), 'Title Edge Margin'), 3),
    titleInOversize: spoken(spec('Fade-In Oversize', 0, 1, 0.01, share(0), 'Extra size it settles from; Fades in', { default: 0.12, gate: ['title'] }), 'Title Fade-In Oversize'),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 15 moves the
    // frame 20% as much as the default to 8 does (a 1080p still)
    titleInEase: spoken(spec('Fade-In Curve', 1, 8, 0.1, plain(1), 'Higher: appears fast, settles longer', { default: 4, gate: ['title'] }), 'Title Fade-In Curve'),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 15 moves the
    // frame 9% as much as the default to 8 does (a 1080p still)
    titleRiseEase: spoken(spec('Gathering Curve', 1, 8, 0.1, plain(1), 'Title gathers: higher rushes in at first', { default: 3, gate: ['title'] }), 'Title Gathering Curve'),
    // Ends: 0, none: it keeps its size; 800, where the picture stops: by the middle of its leaving the title has
    // grown past the frame, and 1 600 moves the frame 23% as much as the default to 800 does, where 1 440 moved it
    // 36% as much as the default to 720 (1080p stills at Leave 0.5 of a fly-past)
    titleFlyGrowth: curved(spoken(spec('Fly-Past Growth', 0, 800, 0.5, times(1), 'Sizes it gains by the end; Flies past', { default: 9, gate: ['title'] }), 'Title Fly-Past Growth'), 3),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 16 moves the
    // frame 23% as much as the default to 8 does (a 1080p still halfway past the camera)
    titleFlyEase: spoken(spec('Fly-Past Curve', 1, 8, 0.1, plain(1), 'Higher: hangs, then rushes; Flies past', { default: 4, gate: ['title'] }), 'Title Fly-Past Curve'),
    titleOutGrowth: spoken(spec('Fade-Out Growth', 0, 1, 0.01, share(0), 'Size it gains as it goes; Fades out', { default: 0.06, gate: ['title'] }), 'Title Fade-Out Growth'),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 16 moves the
    // frame 3% as much as the default to 8 does (a 1080p still halfway through the fade)
    titleOutEase: spoken(spec('Fade-Out Curve', 1, 8, 0.1, plain(1), 'Higher: holds, then goes; Fades out', { default: 3, gate: ['title'] }), 'Title Fade-Out Curve'),
    // Ends: 1, its own range: the default hole, whose pull Dust Pull is set for; 50, where the picture stops:
    // Gravity reaches 50 and Orbital Force 1 000 (25 times 40), so a limit past 50 never binds
    titlePullLimit: curved(spoken(spec('Strongest Hole', 1, 50, 0.5, times(1), 'Cap on the hole\'s pull, × the default pull', { default: 4, gate: ['title'] }), 'Title Strongest Hole'), 2),
    // Ends: 0.5, a pixel: one device pixel at the top pixel ratio, 2 (MAX_PIXEL_RATIO); 3 840, the frame's
    // reach: a speck as wide as a 4K frame's long side holds the whole frame, which then falls as one
    titleSpeckSize: curved(spoken(spec('Speck Size', 0.5, 3840, 0.5, px(1), 'Size of a grain of the title\'s dust', { default: 2, gate: ['title'] }), 'Title Speck Size'), 5),
    // Ends: 1, a pixel: a current under one CSS pixel wide draws no finer; 3 840, the frame's reach: a 4K
    // frame's long side, past which the whole frame lies in one cell of the currents' noise
    titleCurrentSize: curved(spoken(spec('Stream Width', 1, 3840, 1, px(0), 'Width of the currents specks move in', { default: 11, gate: ['title'] }), 'Title Stream Width'), 4),
    // Ends: 0 and 1, its own range: a share of the speed inside the reach, from standing still to the same
    // speed
    titleBeyondSpeed: spoken(spec('Far Dust Speed', 0, 1, 0.01, plain(2), 'Fall speed of dust beyond Gravity Reach', { default: 0.15, gate: ['title'] }), 'Title Far Dust Speed'),
    // Ends: 0.01, precision: the step above none, since smoothstep's two edges must differ (a speck goes at
    // once); 1, its own range: the whole of Leaving
    titleWink: spoken(spec('Wink Out', 0.01, 1, 0.01, share(0), 'Share of the fall a speck takes to vanish', { default: 0.15, gate: ['title'] }), 'Title Wink Out'),
    // Ends: 0, its own range: the pivot at the hole, so every part winds the least (Spiral Outer Turn); 1.1,
    // the frame's reach: in frame heights, past the corner of a 16:9 frame (1.02)
    titleSpiralRadius: spoken(spec('Spiral Pivot', 0, 1.1, 0.01, share(0), 'Nearer than this winds more; % of height', { default: 0.3, gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Pivot'),
    // Ends: 0, none: the far part does not wind; 1, its own range: the turn Dust Swirl sets, the pivot's, which
    // the far part winds no more than
    titleSpiralMin: spoken(spec('Spiral Outer Turn', 0, 1, 0.05, times(2), 'Least the far part winds round', { default: 0.4, gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Outer Turn'),
    // Ends: 1, its own range: the turn Dust Swirl sets, the pivot's, which the near part winds no less than; 6,
    // where the picture stops: 12 moves the frame 22% as much as the default to 6 does (a 1080p still of the title
    // over the hole, Position 0, falling in at Leaving 0.6 under Orbital Force 40)
    titleSpiralMax: spoken(spec('Spiral Inner Turn', 1, 6, 0.1, times(1), 'Most the near part winds round', { default: 3, gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Inner Turn'),
    // Ends: 1, a pixel: a tongue under one CSS pixel draws no finer; 3 840, the frame's reach: a 4K frame's
    // long side, past which the whole frame lies in one cell of the tongues' noise
    titleBurnGrain: curved(spoken(spec('Burn Tongues', 1, 3840, 1, px(0), 'Size of the fire edge\'s large tongues', { default: 18, gate: ['title'] }), 'Title Burn Tongues'), 4),
    // Ends: 1, a pixel: a tooth under one CSS pixel draws no finer; 3 840, the frame's reach: a 4K frame's long
    // side, past which the whole frame lies in one cell of the teeth's noise
    titleBurnFine: curved(spoken(spec('Burn Teeth', 1, 3840, 0.5, px(1), 'Size of the fire edge\'s small teeth', { default: 5, gate: ['title'] }), 'Title Burn Teeth'), 5),
    titleBurnEnds: spoken(spec('Burn From Ends', 0, 1, 0.01, share(0), '0 = all over at once · 1 = ends inward', { default: 0.45, gate: ['title'] }), 'Title Burn From Ends'),
    // Ends: 0, no glow: the edge ahead of the fire goes dark; 75, ten times its white point (7.40..7.51, the title
    // burning away, at Leaving 0.3)
    titleBurnRim: curved(spoken(spec('Burn Rim', 0, 75, 0.1, times(1), 'Glow of the burning edge, × Ember Color', { default: 2.5, gate: ['title'] }), 'Title Burn Rim'), 3),
    // Ends: 0.01, precision: the step above none, since smoothstep's two edges must differ (a thin line); 1,
    // its own range: the fuel's whole range (0 to 1), so the rim spans all that is left
    titleBurnRimWidth: curved(spoken(spec('Burn Rim Width', 0.01, 1, 0.01, plain(2), 'Higher: a wider glowing edge', { default: 0.1, gate: ['title'] }), 'Title Burn Rim Width'), 2),
    titleFallFadeAt: spoken(spec('Fall Dims From', 0, 1, 0.01, share(0), 'Share of the fall when it starts to dim', { default: 0.6, gate: ['title'] }), 'Title Fall Dims From'),
    titleFlyFadeAt: spoken(spec('Fly-Past Dims From', 0, 1, 0.01, share(0), 'Share of the flight when it starts to dim', { default: 0.55, gate: ['title'] }), 'Title Fly-Past Dims From'),
    titleRiseLitBy: spoken(spec('Gathering Lit By', 0, 1, 0.01, share(0), 'Share of the arrival by which it is lit', { default: 0.4, gate: ['title'] }), 'Title Gathering Lit By'),
    // The power its light comes on by over Gathering Lit By (G9), as Gathering Curve's. Ends: 1, an even pace; 8,
    // Gathering Curve's own end
    titleRiseLitEase: spoken(spec('Gathering Light Curve', 1, 8, 0.1, plain(1), 'Higher: lit at once, then settles', { default: 3, gate: ['title', 'titleRiseLitBy'] }), 'Title Gathering Light Curve'),
    // Ends: 0, none: every current the same speed; 6, where the picture stops: 12 moves the frame 24% as much as
    // the default to 6 does (a 1080p still halfway through the fall)
    titleCurrentContrast: spoken(spec('Stream Contrast', 0, 6, 0.1, times(1), 'Higher: streams differ more in speed', { default: 1.8, gate: ['title'] }), 'Title Stream Contrast'),
    // Ends: 0.01, precision: the step above none, since the distance divides; 1.1, the frame's reach: in frame
    // heights, past the corner of a 16:9 frame (1.02)
    titleOrderReach: spoken(spec('Vanish Order Reach', 0.01, 1.1, 0.01, share(0), 'Distance the order spans, % of height', { default: 0.6, gate: ['title'] }), 'Title Vanish Order Reach'),
    // Ends: 0, none: the dust is cut off at the horizon; 1 099, the frame's reach: at the real Event Horizon
    // (1) the fade then ends 1 100 radii out, past the corner of a 16:9 frame round the smallest hole
    titleCaptureEdge: curved(spoken(spec('Horizon Edge', 0, 1099, 0.01, share(0), 'Width dust fades over at the horizon', { default: 0.25, gate: ['title'] }), 'Title Horizon Edge'), 5),
    // Ends: 0.05, precision: the step above none, since smoothstep's two edges must differ (a sharp line); 4,
    // where the picture stops: 8 moves the frame 17% as much as the default to 4 does at Gravity Reach 3 and 7% at
    // 5 (1080p stills of the title falling in)
    titleReachFade: spoken(spec('Reach Fade', 0.05, 4, 0.05, times(2), 'Width the pull fades over, × reach', { default: 1, gate: ['title'] }), 'Title Reach Fade'),
    // Ends: 0.5, a pixel: one device pixel at the top pixel ratio, 2 (MAX_PIXEL_RATIO); 3 840, the frame's
    // reach: a 4K frame's long side, past which the whole frame lies in one cell of the clumps' noise
    titleDustSize: curved(spoken(spec('Dust Clump Size', 0.5, 3840, 0.1, px(1), 'Size of the clumps in Dust Texture', { default: 2.4, gate: ['title', 'titleDust'] }), 'Title Dust Clump Size'), 5),
    titleDustClumps: spoken(spec('Dust Clumping', 0, 1, 0.01, share(0), '0 = each speck alone · 1 = soft clumps', { default: 0.55, gate: ['title', 'titleDust'] }), 'Title Dust Clumping'),
    // Ends: 0 and 1, its own range: the grain the cut lies on runs from 0 to 1, and at 1 every grain is empty
    titleDustLow: spoken(spec('Dust Gaps', 0, 1, 0.01, plain(2), 'Higher: more of the letters left empty', { default: 0.15, gate: ['title', 'titleDust'] }), 'Title Dust Gaps'),
    // Ends: 0 and 1, its own range: the grain the cut lies on runs from 0 to 1 (the renderer keeps it above
    // Dust Gaps)
    titleDustHigh: spoken(spec('Dust Solid', 0, 1, 0.01, plain(2), 'Lower: more of the letters fully lit', { default: 0.8, gate: ['title', 'titleDust'] }), 'Title Dust Solid'),
    titleBurnMix: spoken(spec('Burn Tongue Share', 0, 1, 0.01, share(0), '0 = only small teeth · 1 = only tongues', { default: 0.6, gate: ['title'] }), 'Title Burn Tongue Share'),
    // Ends: 0.005, precision: the step above none, since smoothstep's two edges must differ (a sharp cut);
    // 0.15, its own range: the fire runs to 1.15 of the fuel (composite_show.ts), so a softer edge leaves
    // letters standing as Leaving ends
    titleBurnEdge: spoken(spec('Burn Edge', 0.005, 0.15, 0.005, plain(3), 'Higher: a softer edge where it burns', { default: 0.06, gate: ['title'] }), 'Title Burn Edge'),
    // Ends: 0, none; 8, frame time: the composite pass reads the sprite once a copy at every pixel of the
    // falling title, in a loop of 8
    titleTrailCopies: spoken(spec('Trail Copies', 0, 8, 1, count, 'Fainter copies the falling letters leave', { default: 3, gate: ['title', 'titleTrail'] }), 'Title Trail Copies'),
    titleTrailLag: curved(spoken(spec('Trail Spacing', 0, 1, 0.01, share(0), 'How far each copy lags, % of the fall', { default: 0.13, gate: ['title', 'titleTrail'] }), 'Title Trail Spacing'), 2)
  }),
  ...within('space-grid', {
    // Ends: 0.3, where the picture stops: the lines cover the sky; 100, where it stops: one line crosses the frame
    gridCell: curved(spoken(spec('Spacing', 0.3, 100, 0.1, percent(1), 'Cell of the sheet and the lensed grid', { default: 4, gate: ['gridSheet|gridSky'] }), 'Grid Spacing'), 3),
    gridSheet: spoken(spec('Sheet', 0, 1, 0.01, share(0), 'Curved sheet under the hole; 0 = off', { default: 0 }), 'Sheet Brightness'),
    // The well is laid only while something stands on the sheet (advance, where it lays the sheet)
    // A multiple of nature's depth: 1 is Flamm's paraboloid at Well Shape 1 and Well Width 1, round a spin Kerr's
    // equator (sheet_kerr.ts). The well of slowed
    // time has no length in nature, and 1 draws it TIME_WELL (space_grid.ts), 2.5 of the hole's radii, deep at
    // the shadow's edge: the scene's unit. Ends: 0, flat; 440, the frame's reach: the well of time 1 100 radii
    // deep, and past 1 020 it runs past the corner of every frame round the smallest hole; the well of space,
    // 8.1 radii deep at 1 round the default hole on a 1080p frame, leaves the frame sooner
    gridDepth: curved(spec('Well Depth', 0, 440, 0.01, times(2), '1 = the real well (Shape 1) · 0 = flat', { default: 1,
      real: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines']
    }), 3),
    // Ends: 0, its own range: the square cells; 112, memory: the sheet's buffer holds 112 lines each side of
    // the hole (GRID_LINES_PER_SIDE), a ring each
    gridRings: spoken(spec('Rings', 0, GRID_LINES_PER_SIDE, 1, count, 'Rings at equal steps of depth; 0 = squares', { default: 0, gate: ['gridSheet'] }), 'Sheet Rings'),
    gridRide: spoken(spec('Particles on Sheet', 0, 1, 0.01, share(0), 'Share of the field living on the sheet', { default: 0 }), 'Particles on Sheet'),
    // Ends: 0, none: born at rest, matter falls straight down the well along a spoke; 6, where the picture
    // stops: 12 moves the frame 23% as much as the default to 1.5 does
    gridRideOrbit: curved(spoken(spec('Sheet Orbit', 0, 6, 0.01, share(0), 'Birth speed round the hole; 0 = falls in', { default: 1, gate: ['gridRide'] }), 'Sheet Orbit'), 2),
    // Ends: 2, where the picture stops: the disc reaches at least 1.5 times its inner edge, the last stable
    // orbit at 1.15 radii, so 1.73 radii, and the step below (1.5) is born the same; 1 100, the frame's reach:
    // matter born past 1 020 radii stands outside every frame round the smallest hole
    gridRideReach: curved(spoken(spec('Disc Reach', 2, 1100, 0.5, radii(1), 'How far out it is born, in hole radii', { default: 5, gate: ['gridRide'] }), 'Sheet Disc Reach'), 3),
    // Ends: 0, none: the rings alone; 224, memory: the sheet's buffer holds 112 lines through the hole
    // (GRID_LINES_PER_SIDE), each drawn as two spokes
    gridSpokes: spoken(spec('Spokes', 0, 224, 2, count, 'Lines out from the hole, drawn with Rings', { default: 24, gate: ['gridSheet', 'gridRings'] }), 'Sheet Spokes'),
    gridLattice: spoken(spec('Lattice', 0, 1, 0.01, share(0), 'Lattice of space around the hole; 0 = off', { default: 0 }), 'Lattice Brightness'),
    // Ends: 0.25, where the picture stops: 0.125 moves the frame 5% as much as the default to 0.5 does; 1 100,
    // the frame's reach: a cell past 1 020 radii puts every line but those of the hole's own cell outside every
    // frame round the smallest hole
    gridLatticeCell: curved(spec('Lattice Spacing', 0.25, 1100, 0.05, radii(1), 'Lattice cell, in hole radii', { default: 1, gate: ['gridLattice'] }), 4),
    // Ends: 0, none: straight lines; 120, where the picture stops: 240 moves the frame 18% as much as the
    // default to 30 does
    gridLatticeWarp: curved(spec('Lattice Pull', 0, 120, 0.1, plain(1), 'How far nodes are drawn in; 0 = straight', { default: 3, gate: ['gridLattice'] }), 4),
    gridSky: spoken(spec('Lensed Grid', 0, 1, 0.01, share(0), 'Flat grid seen through the lens; 0 = off', { default: 0 }), 'Lensed Grid Brightness'),
    // Ends: 0, none: the grid flat; 130, precision: past it the composite's search for the node a pixel shows
    // (GRID_PULL_STEPS halvings and a straight line across the last) misses it by over half a pixel near the
    // default hole (0.48 px at 130, 0.53 at 140, 1.6 at 320 in a 1080p frame; scripts/laws/ends.mjs)
    gridSkyPull: curved(spoken(spec('Grid Pull', 0, 130, 0.1, plain(1), 'Grid drawn in toward the hole; 0 = flat', { default: 0, real: 'none', gate: ['gridSky'] }), 'Lensed Grid Pull'), 2),
    gridHorizon: spoken(spec('Horizon Grid', 0, 1, 0.01, share(0), 'Grid on the horizon itself; 0 = off', { default: 0, gate: ['blackHoleSize'] }), 'Horizon Grid Brightness'),
    // Ends: 2, its own range: the fewest cells from pole to pole with a latitude between them, the equator; 70,
    // where the picture stops: 138 moves the frame 13% as much as the default to 36 does
    gridHorizonCells: curved(spoken(spec('Horizon Cells', 2, 70, 1, count, 'Cells from pole to pole', { default: 6, gate: ['gridHorizon'] }), 'Horizon Grid Cells'), 3),
    // A multiple of the hole's own time, 1 the real thing: 77.9 M a second round the default hole (Black Hole
    // Size 8%), 6.11 round the largest (102%). Ends: 0, still; 66, the frame rate: from 65.7 the largest hole's
    // horizon at the fastest spin (0.998, 0.469 radians a unit of its time) turns half a turn in a 60 Hz frame,
    // as every smaller one's does sooner, past which a meridian reads backward. The default, 0.2, is the fastest
    // pace at which the default grid still reads at every spin: its 30° meridians turn at most a quarter of their
    // spacing in a 60 Hz frame at spin 0.998 round the default hole, 7.0° of nature's 34.9°
    gridHorizonPace: curved(spoken(spec('Horizon Pace', 0, 66, 0.001, times(3), 'Horizon\'s turn × nature\'s; 0 = still', { default: 0.2, real: 1, gate: ['gridHorizon'] }), 'Horizon Grid Pace'), 3),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: wider than a 4K frame is from its middle to its corner at a pixel ratio of 1
    // (2 203 px)
    gridHorizonLine: curved(spoken(spec('Horizon Grid Line', 0.25, 2400, 0.05, px(2), 'Width of the horizon grid\'s lines', { default: 1.5, gate: ['gridHorizon'] }), 'Horizon Grid Line Width'), 4),
    gridHorizonHaze: spoken(spec('Horizon Haze', 0, 1, 0.01, share(0), 'Light of lines too dense to draw', { default: 0.3, gate: ['gridHorizon'] }), 'Horizon Grid Haze'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: wider than a 4K frame is from its middle to its corner at a pixel ratio of 1
    // (2 203 px)
    gridSkyLine: curved(spoken(spec('Lensed Grid Line', 0.25, 2400, 0.05, px(2), 'Width of the lensed grid\'s lines', { default: 1.5, gate: ['gridSky'] }), 'Lensed Grid Line Width'), 4),
    // Ends: 1, a pixel: a cell under a pixel holds no line of its own, so the haze begins no later; 2 400, the
    // frame's reach: past it every pulled cell of a 4K frame at a pixel ratio of 1 is haze, its corner 2 203 px
    // from its middle
    gridSkyHaze: curved(spoken(spec('Pull Haze From', 1, 2400, 0.5, px(1), 'Pulled cell size where lines turn to haze', { default: 6, gate: ['gridSky', 'gridSkyPull'] }), 'Lensed Grid Pull Haze From'), 3),
    // Ends: 0.05, where the picture stops: the turn to haze spans 5% of Pull Haze From, 0.3 px at its default
    // 6, and a shorter one is as abrupt; 0.95, where the picture stops: the haze is whole from a twentieth of
    // Pull Haze From, 0.3 px at its default, under a pixel, where no line is drawn
    gridSkyHazeSpan: spoken(spec('Pull Haze Span', 0.05, 0.95, 0.01, share(0), 'Higher: lines fade into haze more slowly', { default: 0.5, gate: ['gridSky', 'gridSkyPull'] }), 'Lensed Grid Pull Haze Span'),
    gridSkySphere: spoken(spec('Grid on Sphere', 0, 1, 0.01, share(0), 'Lensed grid on a box (0) or a sphere (1)', { default: 0, gate: ['gridSky'] }), 'Lensed Grid on Sphere'),
    // Ends: 0, its own range: the lines widen with the sky; 1, its own range: the power of the screen's
    // strongest stretch, along the way to the middle (1 + m²), past which a line thins more than the sky
    // stretches it any way
    gridSkySlant: spoken(spec('Grid Slant', 0, 1, 0.01, plain(2), 'How lines keep their width at the edges', { default: 0.75, gate: ['gridSky'] }), 'Lensed Grid Slant'),
    gridSkyDecades: spoken(spec('Grid Decades', 0, 1, 0.01, share(0), 'Lines at every power of ten of the cell', { default: 0, gate: ['gridSky'] }), 'Lensed Grid Decades'),
    // Ends: 0, its own range: the grid at Grid Spacing; 68, the frame's own: Frame Size's top (10^28 m) drives
    // it to 67.6 (film_powers.ts), and past it the ruler would stand for more than the observable universe
    gridSkyZoom: spoken(spec('Grid Zoom', 0, 68, 0.001, plain(3), 'Powers of ten the lensed grid shrank by', { default: 0, gate: ['gridSky'] }), 'Lensed Grid Zoom'),
    // Ends: 1, a pixel: a cell under a pixel holds no line of its own, so the haze begins no later; 2 400, the
    // frame's reach: no cell of a 4K frame at a pixel ratio of 1 is larger than its middle to its corner (2 203
    // px)
    gridHorizonHazeFrom: curved(spoken(spec('Horizon Haze From', 1, 2400, 0.1, px(1), 'Cell size where lines start to haze', { default: 4, gate: ['gridHorizon'] }), 'Horizon Grid Haze From'), 4),
    // Ends: 0, its own range: the haze whole only where a cell shrinks to nothing; 2 400, the frame's reach: as
    // Horizon Haze From's, which holds it below
    gridHorizonHazeTo: curved(spoken(spec('Horizon Haze Full', 0, 2400, 0.1, px(1), 'Cell size where the haze is whole', { default: 1.5, gate: ['gridHorizon'] }), 'Horizon Grid Haze Full'), 4),
    // Ends: 0, its own range: twice Horizon Cells, square at the equator; 72, where the picture stops: 144
    // moves the frame 12% as much as the default to 72 does (a 1080p still)
    gridHorizonCellsAround: spoken(spec('Horizon Cells Around', 0, 72, 1, count, 'Cells round the equator; 0 = square', { default: 0, words: value => value > 0 ? undefined : 'square', gate: ['gridHorizon'] }), 'Horizon Grid Cells Around'),
    gridHorizonShift: spoken(spec('Horizon Shift', 0, 1, 0.01, share(0), 'Lines blue/red by the horizon\'s turn', { default: 0, gate: ['gridHorizon', 'blackHoleSpin|companionSize'] }), 'Horizon Grid Shift'),
    gridHorizonCompanion: spoken(spec('Second Hole Grid', 0, 1, 0.01, share(0), 'Horizon grid on the second hole too', { default: 1, gate: ['gridHorizon', 'companionSize'] }), 'Horizon Grid on Second Hole'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 454, frame time: past it the sheet's pass alone takes longer than a 60 Hz frame (16.7 ms), 15.8 ms at 448 px
    // and 20.1 at 480 (bench.mjs passes at 1080p, read back on an RTX 3070; docs/frame_cost.md)
    gridLine: curved(spoken(spec('Sheet Line', 0.25, 454, 0.05, px(2), 'Width of the sheet\'s lines', { default: 1.25, gate: ['gridSheet'] }), 'Sheet Line Width'), 3),
    // Ends: 1, its own range: no widening, every line held to Sheet Line or thinner; 12, where the picture stops:
    // 24 moves the frame 6% as much as the default to 12 does, and nothing past 24 (1080p stills of the sheet seen
    // from Orbit Angle 80°; at 88° and Elevation 0° it stops at 6)
    gridLineNear: curved(spoken(spec('Near Line', 1, 12, 0.1, times(1), 'Most the lines widen near the camera', { default: 3, gate: ['gridSheet'] }), 'Sheet Near Line Width'), 2),
    // Ends: 0.1, where the picture stops: at the default Size the shadow's clearing (1.04 radii) reaches 0.05
    // long sides, within which a sheet is all cleared; 25.2, where the picture stops: the sheet ends at its
    // 112th line (GRID_LINES_PER_SIDE) whatever its span, 112 cells of the largest Spacing (40% of the short
    // side), 25.2 long sides of a 16:9 frame
    gridSpan: curved(spoken(spec('Sheet Span', 0.1, 25.2, 0.1, times(1), 'How far the sheet reaches, in long sides', { default: 2.2, gate: ['gridSheet'] }), 'Sheet Span'), 2),
    // Ends: 0.01, precision: at 0 the fade's two ends meet and smoothstep divides by nothing, so the step above
    // none; 1, its own range: faded all the way from the hole
    gridFade: spoken(spec('Sheet Edge Fade', 0.01, 1, 0.01, share(0), 'Share of the span the sheet fades over', { default: 0.5, gate: ['gridSheet'] }), 'Sheet Edge Fade'),
    // Ends: 0, none: the lines cross the shadow; 1 100, the frame's reach: the clearing is drawn round the
    // shadow on the screen, and past 1 020 radii it clears every frame round the smallest hole
    gridClearing: curved(spoken(spec('Hole Clearing', 0, 1100, 0.01, radii(2), 'Lines gone this near a hole, in radii', { default: 1.04, gate: ['gridSheet'] }), 'Sheet Hole Clearing'), 4),
    // Ends: 0, its own range: whole from the middle, held no nearer than Hole Clearing; 1 100, the frame's
    // reach: as Hole Clearing's
    gridClearingEdge: curved(spoken(spec('Clearing Edge', 0, 1100, 0.01, radii(2), 'Lines whole this far from a hole, radii', { default: 1.2, gate: ['gridSheet'] }), 'Sheet Clearing Edge'), 4),
    // A diagram's height: the sheet stands this × h R / 2 off itself where a wave's strain is h, R the shadow's
    // radius (sheetWave in sheet_glsl.ts). Ends: 0, still: the sheet does not ripple; 174.5, the frame's reach:
    // the crest two equal holes send as they touch, at the default Waves, stands 13.76 px × this off the sheet at
    // the shadow's edge in a 1080p frame, 2 400 px at 174.5, past the corner of a 4K screen at a pixel ratio of 1
    // (scripts/laws/ends.mjs)
    gridWaveLift: curved(spoken(spec('Wave Lift', 0, 174.5, 0.5, times(1), 'Height of a wave on the sheet', { default: 4, real: 'none', gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines', 'companionSize|ringing'] }), 'Sheet Wave Lift'), 2),
    gridWaveOrbit: spoken(spec('Wave Turn', 0, 1, 0.05, share(0), '0 = with the wells · 1 = with the orbit', { default: 0, gate: ['companionSize', 'gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Wave Turn'),
    // Ends: 0, its own range: only what runs in the plane itself rides; 1 100, the frame's reach: a slab past
    // 1 020 radii takes flows from outside every frame round the smallest hole
    gridRideDepth: curved(spoken(spec('Ride Depth', 0, 1100, 0.1, radii(1), 'Slab\'s half thickness, in hole radii', { default: 40, gate: ['gridRide'] }), 'Sheet Ride Depth'), 3),
    gridRingSpacing: spoken(spec('Ring Spacing', 0, 1, 0.01, share(0), '0 = equal steps of depth · 1 = equal radii', { default: 0, gate: ['gridSheet', 'gridRings'] }), 'Sheet Ring Spacing'),
    gridLift: spoken(spec('Sheet Lift', 0, 1, 0.01, share(0), 'Share of the well the sheet is lifted by', { default: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Lift'),
    // Ends: 0 and 1, its own range. 1 is nature's: the well of curved space, Flamm's paraboloid or round a spin
    // Kerr's equator, is the surface the hole's space makes, where the well of slowed time has no length in nature
    gridWellShape: spoken(spec('Well Shape', 0, 1, 0.01, share(0), '0 = slowed time · 1 = curved space', { default: 0, real: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Well Shape'),
    // Ends: 1, nature's: the real well, its wall vertical at the shadow's edge; a narrower one would stand its
    // throat inside the shadow; 1 100, the frame's reach: the throat stands this many radii out, and past 1 020
    // outside every frame round the smallest hole
    gridWellWidth: curved(spoken(spec('Well Width', 1, 1100, 0.05, times(2), '1 = the real well · higher: wider bowl', { default: 1, real: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Well Width'), 4),
    gridWell2Bottom: spoken(spec('Second Well Reach', 0, 1, 0.01, share(0), '0 = own depth · 100% = down to its hole', { default: 1, gate: ['companionSize', 'gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Second Well Reach'),
    gridLensed: spoken(spec('Sheet Through Lens', 0, 1, 0.01, share(0), 'Sheet behind the holes seen through lens', { default: 0, gate: ['gridSheet|gridRide'] }), 'Sheet Through Lens'),
    // Ends: 0.01, precision: at 0 the fade's two ends meet and smoothstep divides by nothing, so the step above
    // none; 1, its own range: faded over the whole slab
    gridRideSoft: spoken(spec('Ride Edge', 0.01, 1, 0.01, share(0), 'Share of the slab the ride fades over', { default: 1, gate: ['gridRide'] }), 'Sheet Ride Edge'),
    // Ends: 0, none: only the near side rides; 27.5, the frame's reach: the far side reaches Ride Depth times
    // this, 1 100 radii at the default Ride Depth (40)
    gridRideFar: curved(spoken(spec('Ride Far Side', 0, 27.5, 0.05, times(2), 'Slab\'s half on the far side, × Ride Depth', { default: 1, gate: ['gridRide'] }), 'Sheet Ride Far Side'), 2),
    gridRideWave: spoken(spec('Ride the Waves', 0, 1, 0.01, share(0), 'Share of the sheet\'s waves riders follow', { default: 1, gate: ['gridRide'] }), 'Sheet Ride the Waves'),
    gridRideCut: spoken(spec('Ride Near Cut', 0, 1, 0.01, share(0), 'Too near the camera: 0 drops, 100% trims', { default: 1, gate: ['gridRide'] }), 'Sheet Ride Near Cut'),
    // Ends: 0, none: every line alike; 950 000, where the picture stops: four times it moves the frame by 0.4 levels
    // of 255
    gridThroatGlow: curved(spoken(spec('Throat Glow', 0, 950000, 0.05, times(2), 'Lines brighter down the well; 0 = even', { default: 1.5, gate: ['gridSheet'] }), 'Sheet Throat Glow'), 10),
    // Ends: 0.05, precision: at 0 the glow would be the slowing to the power 0, which a graphics card leaves
    // undefined where nothing is slowed, so the step above none; 8, where the picture stops: 15.75 moves the
    // frame 3% as much as the default to 8 does (a 1080p still)
    gridThroatCurve: curved(spoken(spec('Throat Curve', 0.05, 8, 0.05, plain(2), 'Higher: glow only at the very bottom', { default: 2, gate: ['gridSheet', 'gridThroatGlow'] }), 'Sheet Throat Curve'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 12, where the picture stops: 23.75 moves the frame 23% as much as the default to 12 does (a 1080p still)
    gridLatticeLine: curved(spoken(spec('Lattice Line', 0.25, 12, 0.05, px(2), 'Width of the lattice\'s lines', { default: 1.5, gate: ['gridLattice'] }), 'Lattice Line Width'), 2),
    // Ends: 0, none; 8, where the picture stops: 16 draws as 8 does (a 1080p still)
    gridLatticeGain: spoken(spec('Lattice Gain', 0, 8, 0.05, times(2), 'Lattice brightness, × the grids\' color', { default: 1.6, gate: ['gridLattice'] }), 'Lattice Gain'),
    // Ends: 0.1, precision: at 0 the ball's fade has no width and smoothstep divides by nothing, so the step
    // above none; 12, memory: the lattice's buffer holds 12 lines each side of the hole
    // (LATTICE_LINES_PER_SIDE)
    gridLatticeReach: spoken(spec('Lattice Reach', 0.1, LATTICE_LINES_PER_SIDE, 0.1, cells(1), 'How far the lattice reaches, in cells', { default: 6, gate: ['gridLattice'] }), 'Lattice Reach'),
    // Ends: 0.01, precision: at 0 the fade's two ends meet and smoothstep divides by nothing, so the step above
    // none; 1, its own range: faded all the way from the hole
    gridLatticeFade: spoken(spec('Lattice Edge Fade', 0.01, 1, 0.01, share(0), 'Share of its reach the lattice fades over', { default: 0.5, gate: ['gridLattice'] }), 'Lattice Edge Fade'),
    // Ends: 0.05, precision: at 0 the fade's two ends meet at the camera and smoothstep divides by nothing, so
    // the step above none; 2, where the picture stops: 3.95 moves the frame 21% as much as the default to 2
    // does (a 1080p still)
    gridLatticeNear: curved(spoken(spec('Lattice Near Fade', 0.05, 2, 0.05, share(0), 'Lines fade this near the camera', { default: 0.5, gate: ['gridLattice'] }), 'Lattice Near Fade'), 2),
    gridLatticeFar: spoken(spec('Lattice Far Dim', 0, 1, 0.01, share(0), 'Light kept by lines far behind the hole', { default: 0.3, gate: ['gridLattice'] }), 'Lattice Far Dim'),
    // Ends: 0, its own range: lines fade all the way to the camera; 0.95, precision: at 1 the fade's two ends
    // meet and smoothstep divides by nothing, so the step below whole
    gridLatticeNearEdge: spoken(spec('Lattice Near Edge', 0, 0.95, 0.05, share(0), 'Share of the near fade where lines end', { default: 0.25, gate: ['gridLattice'] }), 'Lattice Near Edge'),
    // Ends: 0.01, precision: a cell of nothing divides by nothing where the lines are counted (latticeAnchor),
    // so the step above none; 1.1, the frame's reach: a unit past the corner of a 16:9 frame (1.02 short sides)
    gridLatticeUnit: curved(spoken(spec('Lattice Unit, No Hole', 0.01, 1.1, 0.01, share(0), 'Cell unit with no hole, of the short side', { default: 0.08, gate: ['!blackHoleSize|!blackHoleFormed'] }), 'Lattice Unit Without Hole'), 2)
  }),
  ...within('sheet-light', {
    // Ends: 0, none: the sheet unlit; 8 400, where the picture stops: four times less moves the frame by 1.5 levels
    // of 255
    gridLight: curved(spoken(spec('Sheet Light', 0, 8400, 0.05, times(2), 'Holes\' light on the sheet\'s lines; 0 = off', { default: 1, gate: ['gridSheet'] }), 'Sheet Light'), 8),
    // Ends: 0.05, where the picture stops: the sheet comes no nearer a hole than its throat's rim, a well
    // radius off, where a reach under 0.063 sheds under a 255th of Sheet Light 1; 1 100, the frame's reach:
    // past 1 020 radii the light falls to half outside every frame round the smallest hole
    gridLightReach: curved(spoken(spec('Light Reach', 0.05, 1100, 0.05, radii(2), 'Light falls to half here, in radii', { default: 3, gate: ['gridSheet', 'gridLight'] }), 'Sheet Light Reach'), 3),
    // Ends: 0, none: nothing solved or drawn; 128, where the picture stops: four times it moves the frame by 0.3
    // levels of 255
    gridFront: curved(spoken(spec('Light Front', 0, 128, 0.05, times(2), 'Flash over the sheet\'s lines; 0 = none', { default: 0, gate: ['gridSheet'] }), 'Sheet Light Front'), 4),
    // Ends: ±1 100, the frame's reach: a flash past 1 020 radii goes off outside every frame round the smallest
    // hole. Its light bends by nature's law all the way: the photons' table holds Front Run from any flash
    // here (LONGEST_RUN), and Light Front's field is solved for it (light_front.ts)
    gridFrontX: spoken(spec('Front Place X', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Where the flash is, right of the well', { default: -10, gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Place X'),
    // Ends: ±1 100, the frame's reach: as Front Place X's
    gridFrontY: spoken(spec('Front Place Y', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Where the flash is, away from the camera', { default: 0, gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Place Y'),
    // Ends: 0, its own range: the flash has not gone off; 2 600, the frame's reach: from a flash at the corner
    // of its place (1 100 radii along each way, 1 556 out) the light has crossed the far corner of every frame
    // round the smallest hole (1 020 radii past the hole), with its delay; the photons' table holds it
    // (LONGEST_RUN, photons.ts)
    gridFrontRun: curved(spoken(spec('Front Run', 0, LONGEST_RUN, 0.05, radii(2), 'How far the flash has run, in radii', { default: 12, gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Run'), 3),
    // Ends: 0.25, precision: the band is read at the ends of a line's pieces (192 a line), a quarter radius
    // apart where it passes the hole at the default Span, and a narrower band falls between them; 2 200, the
    // frame's reach: a band longer than any frame is across, corner to corner (2 040 radii round the smallest
    // hole)
    gridFrontWidth: curved(spoken(spec('Front Width', 0.25, 2200, 0.05, radii(2), 'Width of the lit band, in radii', { default: 3, gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Width'), 4),
    gridFrontLead: spoken(spec('Front Lead', 0, 1, 0.01, share(0), 'Share of the band rising at its front', { default: 0.15, gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Lead'),
    // Ends: 0, none: nothing traced or drawn; 500, where the picture stops: four times it moves the frame by 0.3
    // levels of 255
    gridFrontPhotons: curved(spoken(spec('Photons', 0, 500, 0.05, times(2), 'Light of the flash as photons; 0 = none', { default: 0, gate: ['blackHoleSize'] }), 'Sheet Light Front Photons'), 5),
    // Ends: 0, none: nothing laid or drawn; 21, ten times its white point (2.09..2.13, the beams run 6 radii out)
    gridBeams: curved(spoken(spec('Sheet Beams', 0, 21, 0.05, times(2), 'Two beams along the dented sheet; 0 = none', { default: 0, gate: ['blackHoleSize', 'gridBeamRun'] }), 'Sheet Beams'), 2),
    // Ends: ±1 100, the frame's reach: beams set off past 1 020 radii start outside every frame round the
    // smallest hole; the beams' table holds Beam Run from any start here (LONGEST_RUN, photons.ts)
    gridBeamX: spoken(spec('Beam Start', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Where both beams start, right of the well', { default: -12, gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Start'),
    // Ends: 0, its own range: along the line through the well's middle, into the throat; 1 100, the frame's
    // reach: a lane past 1 020 radii runs outside every frame round the smallest hole
    gridBeamNear: curved(spoken(spec('Beam Near', 0, 1100, 0.05, radii(2), 'How close the near beam passes the well', { default: 1.3, gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Near'), 4),
    // Ends: 0, its own range: along the line through the well's middle, into the throat; 1 100, the frame's
    // reach: a lane past 1 020 radii runs outside every frame round the smallest hole
    gridBeamFar: curved(spoken(spec('Beam Far', 0, 1100, 0.1, radii(1), 'How far the far beam passes the well', { default: 8, gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Far'), 3),
    // Ends: 0, its own range: not yet set off; 2 200, the frame's reach: from a start at the end of its place
    // (1 100 radii out) the beams have crossed the far corner of every frame round the smallest hole (1 020
    // radii past the hole), with what the well adds to the near one's way
    gridBeamRun: curved(spoken(spec('Beam Run', 0, 2200, 0.05, radii(2), 'How far both beams have run, in radii', { default: 0, gate: ['gridBeams'] }), 'Sheet Beam Run'), 3),
    // Ends: 0, none: the beam alone; 32, precision: the trail is drawn in 32 straight pieces (PHOTON_PIECES), a
    // radius each at most here, short beside the few radii the near beam's dip spans
    gridBeamTrail: curved(spoken(spec('Beam Trail', 0, 32, 0.05, radii(2), 'Trail behind each beam, in radii', { default: 3, gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Trail'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here; 2
    // 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the
    // card draws six beams this wide in 0.3 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    gridBeamWidth: curved(spoken(spec('Beam Width', 0.25, 2400, 0.05, px(2), 'Width of a beam\'s stroke', { default: 3, gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Width'), 4),
    // Ends: 0, its own range: gone the moment the throat takes it; 2 200, the frame's reach: past the longest
    // run (Beam Run's 2 200) a beam never fades out
    gridBeamFade: curved(spoken(spec('Beam Fade', 0, 2200, 0.05, radii(2), 'How far a beam in the throat takes to fade', { default: 1, gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Fade'), 4),
    // Ends: 64, a step of the count (Photons 0 is none); 4 096, memory and frame time: the table is 8.5 MB at the
    // most photons, traced on the main thread at about 0.05 ms a photon, 0.2 s a trace
    gridPhotonCount: curved(spoken(spec('Photon Count', 64, MAX_PHOTONS, 64, count, 'How many photons the flash sends', { default: 2048, gate: ['gridFrontPhotons'] }), 'Sheet Photon Count'), 2),
    // Ends: 0, none: the photon alone; 32, precision: the trail is drawn in 32 straight pieces (PHOTON_PIECES),
    // a radius each at most here, which follow a ray passing two radii off within a pixel at the default Size
    gridPhotonTrail: curved(spoken(spec('Photon Trail', 0, 32, 0.05, radii(2), 'Trail behind each photon, in radii', { default: 2, gate: ['gridFrontPhotons'] }), 'Sheet Photon Trail'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 460, frame time: past it the photons' pass alone takes longer than a 60 Hz frame (16.7 ms), 15.8 ms at 448
    // px and 18.1 at 480, at Front Run 12 (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    gridPhotonWidth: curved(spoken(spec('Photon Width', 0.25, 460, 0.05, px(2), 'Width of a photon\'s stroke', { default: 1.5, gate: ['gridFrontPhotons'] }), 'Sheet Photon Width'), 3),
    // Ends: 0, its own range: gone the moment the hole takes it; 2 600, the frame's reach: past the longest run
    // (Front Run's 2 600) a taken photon never fades out
    gridPhotonFade: curved(spoken(spec('Photon Fade', 0, LONGEST_RUN, 0.05, radii(2), 'How far a fallen photon takes to fade', { default: 2, gate: ['gridFrontPhotons'] }), 'Sheet Photon Fade'), 4),
    gridFrontGhost: spoken(spec('Front Ghost', 0, 1, 0.01, share(0), 'Ring where the light would be with no hole', { default: 0, gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Ghost'),
    // Ends: 1, its own range: the one flash; 10 401, where the picture stops: a flash goes off each Pulse Gap
    // of run, so no more than Front Run over Pulse Gap, and the first, have gone off: 2 600 over 0.25 at their
    // ends
    gridFrontPulses: curved(spoken(spec('Front Pulses', 1, 10401, 1, count, 'Flashes one after another; 1 = one', { default: 1, gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Pulses'), 4),
    // Ends: 0.25, precision: as Front Width's, the train is read at the ends of a line's pieces, a quarter
    // radius apart where it passes the hole; 2 200, the frame's reach: a gap longer than any frame is across
    // (2 040 radii round the smallest hole) leaves one front in it
    gridFrontPulseGap: curved(spoken(spec('Front Pulse Gap', 0.25, 2200, 0.05, radii(2), 'Run between the flashes, in radii', { default: 2, gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Pulse Gap'), 4),
    // Ends: 1, nature's: the hole's own field for light, which the code holds it no weaker than; 153, where the
    // picture stops: 305 moves Light Front's frame 5% as much as the default to 20 does. One medium for all the
    // light on the sheet (LightMedium, light_front.ts): Light Front, Photons and Light Path, whose picture stops
    // sooner, near 50 (scripts/laws/ends.mjs)
    gridFrontStrength: curved(spoken(spec('Light Strength', 1, 153, 0.05, times(2), 'Hole\'s pull on light, × the real one', { default: 1, real: 1, gate: ['gridFront|gridFrontPhotons|lightPath'] }), 'Sheet Light Strength'), 5),
    // Ends: 0, its own range: no zone, the hole's field reaching everywhere; 1 100, the frame's reach: a zone
    // past 1 020 radii ends outside every frame round the smallest hole (a dash of its circle is a row of a
    // photon table on a clock that reaches the dash, field_ring.ts)
    gridFrontField: curved(spoken(spec('Light Field', 0, FRAME_REACH, 0.1, radii(1), 'Where the field for light ends; 0 = none', { default: 0, gate: ['gridFront|gridFrontPhotons|lightPath|gridFrontFieldLine'] }), 'Sheet Light Field'), 3),
    gridFrontFieldEven: spoken(spec('Light Field Even', 0, 1, 0.01, share(0), 'Light slowed evenly in field; 0 = as hole', { default: 0, gate: ['gridFront|gridFrontPhotons|lightPath', 'gridFrontField'] }), 'Sheet Light Field Even'),
    // Ends: 0, none; 4, where the picture stops: 8 moves the frame 14% as much as the default to 4 does (a
    // 1080p still)
    gridFrontFieldLine: curved(spoken(spec('Light Field Line', 0, 4, 0.05, times(2), 'Dashed circle at the field\'s edge; 0 = off', { default: 0, gate: ['gridFrontField'] }), 'Sheet Light Field Line'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 1 733, frame time: past it the field's dashed circles alone take longer than a 60 Hz frame (16.7 ms), 15.4
    // ms at 1 600 px and 23.4 at 2 400, at Light Field 6 (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    // Ends: 4, the fewest that still trace a circle; 360, where the picture stops: a dash a degree, the line's own
    // width at the default and more already closing the gaps (a row of a photon table each, field_ring.ts) (G9)
    gridFrontFieldDashes: spoken(spec('Field Line Dashes', 4, 360, 1, count, 'How many dashes go round the circle', { default: 56, gate: ['gridFrontField', 'gridFrontFieldLine'] }), 'Sheet Light Field Line Dashes'),
    // Ends: 0.01, a dash a hundredth of its place; 1, its own range: the dashes close into one line (G9)
    gridFrontFieldDash: spoken(spec('Field Line Fill', 0.01, 1, 0.01, share(0), 'Share of each dash\'s place it fills', { default: 0.55, gate: ['gridFrontField', 'gridFrontFieldLine'] }), 'Sheet Light Field Line Fill'),
    gridFrontFieldWidth: curved(spoken(spec('Field Line Width', 0.25, 1733, 0.05, px(2), 'Width of the field\'s dashed circle', { default: 2, gate: ['gridFrontField', 'gridFrontFieldLine'] }), 'Sheet Light Field Line Width'), 4)
  }),
  ...within('sheet-marks', {
    // Ends: 0, none: nothing traced or drawn; 8, where the picture stops: 16 moves the frame 13% as much as the
    // default to 8 does (a 1080p still)
    lightPath: curved(spec('Light Path', 0, 8, 0.05, times(2), 'Traced light, source to observer; 0 = none', { default: 0, gate: ['blackHoleSize'] }), 2),
    lightPathRun: spec('Path Drawn', 0, 1, 0.005, share(1), 'Share of the light\'s trip drawn; 1 = all', { default: 1, gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }),
    // Ends: ±1 100, the frame's reach: a source past 1 020 radii stands outside every frame round the smallest
    // hole. The path's 256 points crowd where the light passes the hole, however far apart its ends (MARK_POINTS,
    // traceLightPath), so its bend is drawn as finely from here as from near
    lightPathSourceX: spoken(spec('Source X', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Light\'s source, right of the well', { default: -20, gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Source X'),
    // Ends: ±1 100, the frame's reach: as Source X's
    lightPathSourceY: spoken(spec('Source Y', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Light\'s source, away from the camera', { default: 4, gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Source Y'),
    // Ends: ±1 100, the frame's reach: as Source X's, for where the light ends
    lightPathObserverX: spoken(spec('Observer X', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Where the light ends, right of the well', { default: 20, gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Observer X'),
    // Ends: ±1 100, the frame's reach: as Observer X's
    lightPathObserverY: spoken(spec('Observer Y', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Where it ends, away from the camera', { default: -4, gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Observer Y'),
    // Ends: 0, none; 8, where the picture stops: 16 moves the frame 9% as much as the default to 8 does (a
    // 1080p still)
    lightPathStraight: curved(spec('Straight Path', 0, 8, 0.05, times(2), 'Light\'s way with no body there; 0 = none', { default: 0, gate: ['blackHoleSize'] }), 2),
    // Ends: -1 and 1, its own range: the two ways round the body, right and left
    lightPathSide: spoken(spec('Path Side', -1, 1, 2, plain(0), 'Side of the body the light passes', { default: 1, words: value => value > 0 ? 'left' : 'right', gate: ['lightPath', 'blackHoleSize'] }), 'Light Path Side'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here; 2
    // 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the
    // card draws the path this wide in 3.5 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    lightPathWidth: curved(spoken(spec('Path Width', 0.25, 2400, 0.05, px(2), 'Width of the light path\'s stroke', { default: 3, gate: ['lightPath', 'blackHoleSize'] }), 'Light Path Width'), 4),
    // Ends: 0, none: no arrowhead; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2
    // 203 px from its middle, and the card draws barbs this long in no time its clock can tell (bench.mjs passes;
    // docs/frame_cost.md)
    lightPathArrow: curved(spoken(spec('Path Arrow', 0, 2400, 0.5, px(1), 'Arrowhead at the light\'s head; 0 = none', { default: 0, gate: ['lightPath', 'blackHoleSize'] }), 'Light Path Arrow'), 4),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here; 2
    // 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the
    // card draws the straight path this wide in 2.7 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    lightPathStraightWidth: curved(spoken(spec('Straight Width', 0.25, 2400, 0.05, px(2), 'Width of the straight path\'s stroke', { default: 1.5, gate: ['lightPathStraight', 'blackHoleSize'] }), 'Straight Path Width'), 4),
    // Ends: 0, its own range: solid; 1 100, the frame's reach: a dash and its gap past 1 020 radii are longer
    // than every frame round the smallest hole is from its middle to its corner
    lightPathDash: curved(spoken(spec('Straight Dash', 0, 1100, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { default: 0.3, gate: ['lightPathStraight', 'blackHoleSize'] }), 'Straight Path Dash'), 4),
    // Ends: 0, none; 4, where the picture stops: 8 moves the frame 17% as much as the default to 4 does (a
    // 1080p still)
    spinAxisLine: curved(spec('Spin Axis Line', 0, 4, 0.05, times(2), 'The spin\'s axis and turn; 0 = none', { default: 0, gate: ['blackHoleSize'] }), 2),
    // Ends: 1, where the picture stops: the axis starts at the body's outline, the shadow's radius, and is held
    // no shorter (max with the body); 1 100, the frame's reach: past 1 020 radii its end stands outside every
    // frame round the smallest hole
    spinAxisLength: curved(spoken(spec('Axis Length', 1, 1100, 0.01, radii(2), 'How far past the center, in radii', { default: 4, gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Length'), 3),
    // Ends: 0, none: no arrow; 1 100, the frame's reach: an arrow past 1 020 radii round the axis stands
    // outside every frame round the smallest hole
    spinAxisTurn: curved(spoken(spec('Turn Arrow', 0, 1100, 0.01, radii(2), 'Radius of the arrow round it; 0 = none', { default: 1.6, gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Turn Arrow'), 4),
    // Ends: ±1 100, the frame's reach: an arrow past 1 020 radii up the axis stands outside every frame round
    // the smallest hole
    spinAxisTurnAt: curved(spoken(spec('Turn Arrow Height', -1100, 1100, 0.01, radii(2), 'Arrow\'s height up the axis, in radii', { default: 2.6, gate: ['spinAxisLine', 'spinAxisTurn', 'blackHoleSize'] }), 'Spin Axis Turn Arrow Height'), 3),
    // Ends: 0.01, precision: at 0 the arc has no length and its head no way to point, so the step above none;
    // 1, its own range: a whole turn
    spinAxisTurnArc: spoken(spec('Turn Arrow Arc', 0.01, 1, 0.01, share(0), 'Share of a turn the arrow spans', { default: 0.8, gate: ['spinAxisLine', 'spinAxisTurn', 'blackHoleSize'] }), 'Spin Axis Turn Arrow Arc'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and
    // the card draws the axis and its arrows this wide in 13.1 ms (bench.mjs passes at 1080p, read back on an RTX
    // 3070; docs/frame_cost.md)
    spinAxisWidth: curved(spoken(spec('Axis Width', 0.25, 2400, 0.05, px(2), 'Width of the axis and its arrow', { default: 1.5, gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Width'), 4),
    // Ends: 0, its own range: solid; 1 100, the frame's reach: a dash and its gap past 1 020 radii are longer
    // than every frame round the smallest hole is from its middle to its corner
    spinAxisDash: curved(spoken(spec('Axis Dash', 0, 1100, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { default: 0.25, gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Dash'), 4),
    // Ends: 0, none: no arrowhead; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2
    // 203 px from its middle, and the card draws barbs this long in no time its clock can tell (bench.mjs passes;
    // docs/frame_cost.md)
    spinAxisHead: curved(spoken(spec('Turn Arrow Head', 0, 2400, 0.5, px(1), 'Head of the turn arrow; 0 = none', { default: 9, gate: ['spinAxisLine', 'spinAxisTurn', 'blackHoleSize'] }), 'Spin Axis Turn Arrow Head'), 4),
    // Ends: 0, none; 4, where the picture stops: 8 moves the frame 23% as much as the default to 4 does
    dragRings: curved(spec('Drag Rings', 0, 4, 0.05, times(2), 'Rings turned by frame dragging; 0 = none', { default: 0, gate: ['blackHoleSize'] }), 2),
    // Ends: 1, its own range: one ring; 6, memory: the marks' table holds a row a ring (MAX_DRAG_RINGS)
    dragRingCount: spoken(spec('Ring Count', 1, 6, 1, count, 'How many rings round the body', { default: 3, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Count'),
    // Ends: 1, where the picture stops: the throat's rim, inside which the sheet has no place and a ring is
    // held to the photon sphere (sheetDistance); 1 100, the frame's reach: a ring past 1 020 radii stands
    // outside every frame round the smallest hole
    dragRingInner: curved(spoken(spec('Ring Radius', 1, 1100, 0.05, radii(2), 'First ring, in the well\'s radii', { default: 2, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Radius'), 4),
    // Ends: 1, its own range: every ring on the first; 4, the frame's reach: the sixth ring (MAX_DRAG_RINGS) of
    // a first at its least, 1 radius, stands 4^5 = 1 024 radii out, past the corner of every frame round the
    // smallest hole (1 020)
    dragRingGap: curved(spoken(spec('Ring Gap', 1, 4, 0.01, times(2), 'Each next ring this many times out', { default: 1.4, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Gap'), 2),
    // Ends: 0, still; 943, the frame rate: at the default Size and Ring Radius with the fastest spin (0.998)
    // the first ring turns 0.2 radians a second, and here half a turn in a 60 Hz frame (188.5 radians a
    // second), past which its arcs read backward
    dragRingPace: curved(spoken(spec('Ring Pace', 0, 943, 0.01, times(2), 'Turn rate, × the drag\'s own; 1 = real', { default: 1, real: 1, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Pace'), 3),
    // Ends: 1, its own range: one arc; 6, memory: a ring's arcs are copies of one draw, six at most
    // (MAX_RING_ARCS)
    dragRingArcs: spoken(spec('Ring Arcs', 1, 6, 1, count, 'Arrowed arcs on each ring', { default: 2, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Arcs'),
    dragRingArc: spoken(spec('Ring Arc', 0, 1, 0.01, share(0), 'Share of its slot each arc spans', { default: 0.72, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Arc'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and
    // the card draws six rings' arcs this wide in 9.7 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    dragRingWidth: curved(spoken(spec('Ring Width', 0.25, 2400, 0.05, px(2), 'Width of the rings\' arcs', { default: 1.6, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Width'), 4),
    // Ends: 0, none: no arrowhead; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2
    // 203 px from its middle, and the card draws barbs this long in no time its clock can tell (bench.mjs passes;
    // docs/frame_cost.md)
    dragRingHead: curved(spoken(spec('Ring Head', 0, 2400, 0.5, px(1), 'Arrowhead on each arc; 0 = none', { default: 7, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Head'), 4),
    // Ends: 0, none; 64, where the picture stops: lines white across their width, 250 moves the frame 0.5% as much as 0 to 64
    // does (stills)
    fieldLines: curved(spec('Field Lines', 0, 64, 0.05, times(2), 'A star\'s magnetic field\'s lines; 0 = none', { default: 0, gate: ['starSystem=neutron', 'blackHoleSize'] }), 2),
    // Ends: 1, its own range; 12, memory: a row of the marks' table each (MAX_FIELD_FEET)
    fieldLineFeet: spoken(spec('Line Shells', 1, 12, 1, count, 'How many shells of loops are drawn', { default: 2, gate: ['fieldLines|neutronLoopLight', 'starSystem=neutron', 'blackHoleSize'] }), 'Field Line Shells'),
    // Ends: 1, its own range; 72, memory: a turn in the program each, a loop every 5 degrees (MAX_FIELD_LINES)
    fieldLineCount: spoken(spec('Line Count', 1, 72, 1, count, 'Loops round the axis in each shell', { default: 4, gate: ['fieldLines|neutronLoopLight', 'starSystem=neutron', 'blackHoleSize'] }), 'Field Line Count'),
    // Ends: 1, the star's own surface; 1 000, where the picture stops: 5 000 moves the frame 3% as much as none to 1 000
    // does (stills)
    fieldLineLength: curved(spoken(spec('Line Length', 1, 1000, 0.5, radii(1), 'How far out the outermost loop reaches', { default: 12, gate: ['fieldLines|neutronLoopLight', 'starSystem=neutron', 'blackHoleSize'] }), 'Field Line Length'), 2),
    // Ends: 0.25, a pixel, as Ring Width's; 800, where the picture stops: the whole frame white, 2 400 no whiter (stills)
    fieldLineWidth: curved(spoken(spec('Line Width', 0.25, 800, 0.05, px(2), 'Width of the field lines\' stroke', { default: 1.4, gate: ['fieldLines', 'starSystem=neutron', 'blackHoleSize'] }), 'Field Line Width'), 2),
    // Ends: 0, solid; 64, where the picture stops: a dash as long as the default loops, 400 the same picture (stills)
    fieldLineDash: curved(spoken(spec('Line Dash', 0, 64, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { default: 0, gate: ['fieldLines', 'starSystem=neutron', 'blackHoleSize'] }), 'Field Line Dash'), 2)
  }),
  ...within('stars', {
    // Ends: 0, none; 29, ten times its white point (2.87..2.91, the default scene)
    starsBrightness: curved(spoken(spec('Brightness', 0, 29, 0.05, times(2), 'Brightness of the background stars', { default: 1, gate: ['skyLight'] }), 'Star Brightness'), 3),
    starTelescope: spoken(choice('Telescope', TELESCOPES, 'What photographs the stars; whose rays', { default: 0, gate: ['starsBrightness|cluster|dustCore', 'skyLight|cluster|dustCore'] }), 'Star Telescope'),
    // Ends: 0, none; 20 000, where the picture stops: every place of the frame lies under a star burnt white
    starCount: curved(spoken(spec('Count', 0, 20000, 1, count, 'Stars that burn white, per megapixel', { default: 300, gate: PHOTOGRAPHED }), 'Star Count'), 4),
    // Ends: 0.1, where the picture stops: the brightest star outshines all the rest, and a quarter of it draws the
    // same; 48, where the picture stops: four times it moves the frame by 0.4 levels of 255
    starSteep: curved(spoken(spec('Steepness', 0.1, 48, 0.01, plain(2), 'Higher: more faint stars per bright one', { default: 1, gate: PHOTOGRAPHED }), 'Star Steepness'), 3),
    // Ends: 0, none; 128 000, where the picture stops: four times it moves the frame by 0.3 levels of 255
    starGiants: curved(spoken(spec('Giants', 0, 128000, 0.1, plain(1), 'Bright stars alike in light, per megapixel', { default: 2, gate: PHOTOGRAPHED }), 'Star Giants'), 9),
    // Ends: 1, none stand out; 50 000 000, where the picture stops: four times it moves the frame by 7 levels of 255
    starGiantLight: curved(spoken(spec('Giants\' Light', 1, 50000000, 0.1, times(1), 'How far the giants outshine the rest', { default: 4, gate: [...PHOTOGRAPHED, 'starGiants'] }), 'Star Giants\' Light'), 10),
    starPairs: spoken(spec('Pairs', 0, 1, 0.01, share(0), 'Share of stars with another close by', { default: 0.44, real: 0.44, gate: PHOTOGRAPHED }), 'Star Pairs'),
    // Ends: 0, even; 3, where the picture stops: all its stars lie in a few heaps
    starClumps: spoken(spec('Clumps', 0, 3, 0.01, times(2), 'How the stars gather; 0 = evenly', { default: 0.5, gate: PHOTOGRAPHED }), 'Star Clumps'),
    // Ends: 10, a pixel: the field's finest part is a few across; 2 400, the frame's reach
    starClumpSize: curved(spoken(spec('Clump Size', 10, 2400, 1, px(0), 'Width of the clumps', { default: 180, gate: [...PHOTOGRAPHED, 'starClumps'] }), 'Star Clump Size'), 2),
    // Ends: 0, none; 2 560, where the picture stops: four times it moves the frame by 0.1 levels of 255
    starHaze: curved(spoken(spec('Haze', 0, 2560, 0.01, times(2), 'Light of stars too faint to tell apart', { default: 0, gate: PHOTOGRAPHED }), 'Star Haze'), 5),
    starGalaxies: spoken(spec('Galaxies', 0, 1, 0.01, share(0), 'Share of its points that are far galaxies', { default: 0, gate: PHOTOGRAPHED }), 'Far Galaxies'),
    // Ends: 2 600 and 40 000, where the law holds it: no star of the sky is drawn cooler or hotter (photoHeat)
    starHeat: curved(spoken(spec('Heat', 2600, 40000, 50, kelvin(0), 'Heat of most stars, which colors them', { default: 5600, gate: PHOTOGRAPHED }), 'Star Heat'), 2),
    // Ends: 0, all alike; 3, where the picture stops: the few at either end stand at the coolest and the hottest
    starHeatSpread: spoken(spec('Heat Spread', 0, 3, 0.01, times(2), 'How far stars\' heat varies from Heat', { default: 1, gate: PHOTOGRAPHED }), 'Star Heat Spread'),
    // Ends: 0, none; 0.4, where the picture stops: the faint are all at the coolest and the bright at the hottest
    starHeatRise: spoken(spec('Main Sequence', 0, 0.4, 0.01, plain(2), 'The brighter the hotter; 0 = no tie', { default: 0.05, gate: PHOTOGRAPHED }), 'Star Main Sequence'),
    // Ends: 0, all white; 96, where the picture stops: four times it draws the same
    starTint: curved(spoken(spec('Color Depth', 0, 96, 0.05, times(2), 'How deep the photograph colors them', { default: 1.2, real: 1, gate: PHOTOGRAPHED }), 'Star Color Depth'), 4),
    // Ends: 500 and 60 000, where the picture stops: every star blue, and every star amber
    starWhite: decades(spoken(spec('White Star', 500, 60000, 50, kelvin(0), 'Heat of the star shown white', { default: 5800, gate: PHOTOGRAPHED }), 'Star White Point')),
    // Ends: 0.03, where the picture stops: its white stars are magenta; 24, where the picture stops: four times it
    // moves the frame by 0.2 levels of 255
    starGreen: curved(spoken(spec('Green', 0.03, 24, 0.01, times(2), 'Green against red and blue', { default: 1, gate: PHOTOGRAPHED }), 'Star Green Balance'), 3),
    starMap: spoken(choice('Color Map', ['own colors', 'heat map'], 'Their colors, or one filter\'s brightness', { default: 0, gate: PHOTOGRAPHED }), 'Star Color Map'),
    starDensity: spoken(spec('Density', 0, 1, 0.01, share(0), 'Share of grid cells that hold a star', { default: 0.12, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Star Density'),
    // Ends: 1, a pixel: a cell a CSS pixel across, the least the renderer draws (max(starCell, 1)); 2 400, the
    // frame's reach: cells past the corner of a 4K screen (2 203 px from its middle), where a face of the sky,
    // a quarter turn, is one cell from 1.05 sky radii
    starCell: curved(spoken(spec('Spacing', 1, 2400, 1, px(0), 'Grid cell size; smaller packs stars closer', { default: 26, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Star Spacing'), 3),
    // Ends: 0.5, a pixel: half a CSS pixel is a device pixel at the largest pixel ratio (2), and narrower draws
    // no thinner, only dimmer; 2 400, the frame's reach: a star past the corner of a 4K screen (2 203 px from
    // its middle) is wider than every picture
    starsSize: curved(spoken(spec('Size', 0.5, 2400, 0.05, px(2), 'Width of a star\'s point of light', { default: 1.55, gate: ['starsBrightness|cluster|dustCore', 'skyLight|cluster|dustCore'] }), 'Star Size'), 5),
    // Ends: 0, none; 2 600 000, where the picture stops: four times less moves the frame by 3 levels of 255
    starBright: curved(spoken(spec('Bright Ones', 0, 2600000, 0.05, times(2), 'A few far brighter stars; 0 = none', { default: 0, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Bright Stars'), 10),
    // Ends: 0, none; 10, where the picture stops: the brightest stand each in a white disc to its cell's edge
    starHalo: curved(spoken(spec('Halo', 0, 10, 0.05, times(2), 'Light scattered round a bright star', { default: 1, gate: ['starsBrightness|cluster|dustCore', 'starTelescope|starBright|cluster|dustCore', 'skyLight|cluster|dustCore'] }), 'Star Halo'), 2),
    // Ends: 0, a smooth glow; 20, the law: past it the needles' dark sides turn the glow to colored rings (100)
    starNeedles: curved(spoken(spec('Needles', 0, 20, 0.05, times(2), 'Fine needles in a bright star\'s glow', { default: 0.5, gate: ['starsBrightness|cluster|dustCore', 'starTelescope', 'skyLight|cluster|dustCore'] }), 'Star Needles'), 3),
    // Ends: 0, a telescope with no vanes; 2 000, where the picture stops: the crosses burnt to white across their
    // cells
    starSpikes: curved(spoken(spec('Spikes', 0, 2000, 0.05, times(2), 'Rays a telescope draws round bright stars', { default: 1, gate: ['starsBrightness|cluster|dustCore', 'starTelescope', 'skyLight|cluster|dustCore'] }), 'Star Spikes'), 6),
    starSpikeTurn: spoken(spec('Spikes Turn', -45, 45, 1, deg(0), 'How the rays are turned', { default: 0, gate: ['starsBrightness|cluster|dustCore', 'starTelescope', 'skyLight|cluster|dustCore'] }), 'Star Spikes Turn'),
    // Nature's: a filter's glass gives back some 1% of the light the detector throws at it. Ends: 0, none; 800, where
    // the picture stops: four times it moves the frame by 0.4 levels of 255
    starGhost: curved(spoken(spec('Ghost', 0, 800, 0.001, share(1), 'Share of a star\'s light in a disc by it', { default: 0, real: 0.01, gate: ['starsBrightness|cluster|dustCore', 'starBright|starTelescope|cluster|dustCore', 'skyLight|cluster|dustCore'] }), 'Star Ghost'), 9),
    // Ends: 1, a pixel: a disc no wider than the star; 2 400, the frame's reach: a disc past the corner of a 4K screen
    // (2 203 px from its middle)
    starGhostSize: curved(spoken(spec('Ghost Size', 1, 2400, 1, px(0), 'Radius of the disc', { default: 60, gate: ['starsBrightness|cluster|dustCore', 'starBright|starTelescope|cluster|dustCore', 'starGhost', 'skyLight|cluster|dustCore'] }), 'Star Ghost Size'), 4),
    // Ends: -1, a disc in the frame's middle wherever its star is; 1, its own range: a disc as far past its star again
    starGhostShift: spoken(spec('Ghost Offset', -1, 1, 0.005, share(1), 'How far from the star, by its way out', { default: 0.045, gate: ['starsBrightness|cluster|dustCore', 'starBright|starTelescope|cluster|dustCore', 'starGhost', 'skyLight|cluster|dustCore'] }), 'Star Ghost Offset'),
    // Ends: 0, steady; 0.5, its own range: a star's swing reaches none at its bottom (1 - 2 × 50%), and past it
    // its light would go below none
    starsTwinkle: spoken(spec('Twinkle', 0, 0.5, 0.01, share(0), 'Share of a star\'s light that flickers', { default: 0.15, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Star Twinkle'),
    // Ends: 0, still: each star held where its swing stands; 37.7, the frame rate: the brightest star swings at
    // 5 radians a second times this, here 188.5, half a swing in a 60 Hz frame, past which it reads backward
    starsTwinkleSpeed: curved(spoken(spec('Twinkle Speed', 0, 37.7, 0.1, times(1), 'How fast the stars flicker; 0 = still', { default: 1, gate: ['starsBrightness', '!starTelescope', 'starsTwinkle', 'skyLight'] }), 'Star Twinkle Speed'), 2),
    starsFaintest: spoken(spec('Faintest', 0, 1, 0.01, share(0), 'Faintest star, share of the brightest', { default: 0.25, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Faintest Star'),
    starsPlacement: spoken(spec('Placement', 0, 1, 0.01, share(0), 'Share of its cell a star may stand in', { default: 0.6, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Star Placement'),
    // Ends: 1, its own range: a star or none to a cell, as Density draws; 4, frame time: the composite shader's
    // loop stops at STARS_PER_CELL, each star of a cell its own work at every pixel
    starsPerCell: spoken(spec('Per Cell', 1, 4, 1, count, 'Most stars a cell of the grid holds', { default: 1, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Stars per Cell'),
    starsCellWarp: spoken(spec('Cell Warp', 0, 1, 0.01, share(0), 'Cells of equal angles (1) or lengths', { default: 1, gate: ['starsBrightness', '!starTelescope', 'skyLight'] }), 'Star Cell Warp'),
    starsSkyEven: spoken(spec('Even Sky', 0, 1, 0.01, share(0), 'As many stars to each patch of the sky', { default: 1, gate: ['starsBrightness', 'skyLight'] }), 'Star Even Sky'),
    skyCenter: spec('Sky Center', 0, 1, 0.01, share(0), 'Sky centered on screen (0) or field (1)', { default: 0 }),
    // Ends: 0, the frame's own focal length, half its long side; 24 960, a pixel: the stars stand Star Spacing
    // apart on the sphere (26 px), which the frame shows the focal length / this as wide, under a CSS pixel past
    // 24 960 in a 1080p frame (focal 960 px), where the stars run into an even grain (scripts/laws/ends.mjs)
    skySize: curved(spec('Sky Size', 0, 24960, 10, px(0), 'Sphere radius; 0 = the focal length', { default: 0, words: value => value > 0 ? undefined : 'focal', gate: ['starsBrightness|gridSky'] }), 3),
    skyLight: spec('Sky Light', 0, 1, 0.01, share(0), 'Share of the sky\'s light let through', { default: 1 }),
    // Ends: 0, none; 61, ten times its white point (6.03..6.14, the default supernova at Blast Clock 0.4)
    starFlare: curved(spoken(spec('Flare', 0, 61, 0.1, times(1), 'Star flash as the light front passes', { default: 3, gate: ['starsBrightness', 'blast', 'skyLight'] }), 'Stars Flare'), 3),
    // Ends: 0.003, where the picture stops: the flare falls under a 255th of itself by the next 60 Hz frame;
    // 3 600, the longest film
    starFlareDecay: curved(spoken(spec('Flare Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: stars stay flared longer', { default: 0.18, gate: ['starsBrightness', 'blast', 'starFlare', 'skyLight'] }), 'Stars Flare Decay'), 5)
  }),
  ...within('nebula', {
    // Ends: 0, off; 64, where the picture stops: four times it moves the frame by 0.2 levels of 255
    nebula: curved(spoken(spec('Brightness', 0, 64, 0.01, times(2), 'Clouds of gas and dust; 0 = off', { default: 0, gate: ['skyLight'] }), 'Nebula Brightness'), 4),
    // Ends: 4, the map's precision: a cloud 45 of its texels across (NEBULA_FACE in nebula.ts), its layers of noise
    // four; 60, where the picture stops: a frame of 90 degrees stands inside one cloud, and wider ones are its haze
    nebulaSize: curved(spoken(spec('Cloud Size', 4, 60, 0.5, deg(1), 'Width of a near cloud on the sky', { default: 20, gate: ['nebula', 'skyLight'] }), 'Nebula Cloud Size'), 2),
    nebulaSparseness: spoken(spec('Sparseness', 0, 1, 0.01, share(0), 'Higher: fewer, thinner clouds', { default: 0.5, gate: ['nebula', 'skyLight'] }), 'Nebula Sparseness'),
    // Ends: 0, smooth gas; 100 000, where the picture stops: all of it gathered in a few sparks
    nebulaMach: curved(spoken(spec('Turbulence', 0, 100000, 0.1, plain(1), 'Its Mach number; higher: denser knots', { default: 6, gate: ['nebula', 'skyLight'] }), 'Nebula Turbulence'), 6),
    nebulaFilaments: spoken(spec('Filaments', 0, 1, 0.01, share(0), 'Share of the gas in thin sheets', { default: 0.45, gate: ['nebula', 'skyLight'] }), 'Nebula Filaments'),
    // Ends: 0, the largest clouds alone; 3, where the picture stops: the finest grain alone, a haze
    nebulaRoughness: spoken(spec('Roughness', 0, 3, 0.01, share(0), 'Higher: finer detail; 79% = real', { default: 0.79, real: 0.79, gate: ['nebula', 'skyLight'] }), 'Nebula Roughness'),
    nebulaLit: spoken(spec('Lit Share', 0, 1, 0.01, share(0), 'Clouds with a star inside; 0 = dark', { default: 0.6, gate: ['nebula', 'skyLight'] }), 'Nebula Lit Share'),
    // Ends: 0, none: stars too cool to make gas glow; 1.6, memory: the most stars a ray and a star's own map
    // meet fill their loops (NEBULA_NEAR; law: scripts/laws/nebula.mjs)
    nebulaReach: spoken(spec('Star Reach', 0, 1.6, 0.01, plain(2), 'How far its gas glows, in clouds; 0 = none', { default: 0.8, gate: ['nebula', 'nebulaLit', 'skyLight'] }), 'Nebula Star Reach'),
    // Ends: 0, none; 1 900, where the picture stops: four times it moves the frame by 0.5 levels of 255
    nebulaDust: curved(spoken(spec('Dust', 0, 1900, 0.1, plain(1), 'Its depth through a cloud; 0 = clear gas', { default: 3, gate: ['nebula', 'skyLight'] }), 'Nebula Dust'), 5),
    // Ends: 0, none; 40 000, where the picture stops: four times it moves the frame by 0.1 levels of 255
    nebulaScatter: curved(spoken(spec('Dust Light', 0, 40000, 0.05, times(2), 'Starlight its dust scatters', { default: 1, gate: ['nebula', 'nebulaDust', 'skyLight'] }), 'Nebula Dust Light'), 9),
    // Ends: 0, none; 10, where the picture stops: a star's glow white as wide as its hollow
    nebulaStars: curved(spoken(spec('Star Glow', 0, 10, 0.05, times(2), 'The stars inside, as seen; 0 = hidden', { default: 1, gate: ['nebula', 'nebulaLit', 'skyLight'] }), 'Nebula Star Glow'), 2),
    // Ends: 1, its own range: all clouds one distance away; 5, the map's precision: the far clouds at the default Cloud
    // Size as small as its bottom, 4 degrees
    nebulaDepth: spoken(spec('Depth', 1, 5, 0.05, times(2), 'How much farther the far clouds lie', { default: 1.8, gate: ['nebula', 'skyLight'] }), 'Nebula Depth'),
    // Ends: 0, still; 10 000, the frame rate: half a cloud of the default Cloud Size in a 60 Hz frame of 1080p, past
    // which no cloud's drift reads as one (scripts/laws/ends.mjs)
    nebulaDrift: curved(spoken(spec('Drift Speed', 0, 10000, 0.5, pxPerSecond(1), 'How fast the near clouds drift; 0 = still', { default: 6, gate: ['nebula', 'skyLight'] }), 'Nebula Drift Speed'), 4),
    nebulaDriftAngle: spoken(spec('Drift Direction', -180, 180, 1, deg(0), 'Drift way; 0° = right · 90° = up', { default: -143, gate: ['nebula', 'nebulaDrift', 'skyLight'] }), 'Nebula Drift Direction'),
    nebulaDriftFollow: spoken(spec('Drift Follows Camera', 0, 1, 0.01, share(0), 'Drift on screen (1) or in space (0)', { default: 0, gate: ['nebula', 'nebulaDrift', 'skyLight'] }), 'Nebula Drift Follows Camera'),
    // Ends: 0, none; 1 280, where the picture stops: four times it moves the frame by 0.3 levels of 255
    nebulaFlash: curved(spoken(spec('Blast Flash', 0, 1280, 0.1, times(1), 'Its dust lit as the light front passes', { default: 1, gate: ['nebula', 'nebulaDust', 'blast', 'skyLight'] }), 'Nebula Blast Flash'), 6),
    // Ends: 0.003, where the picture stops: the flash falls under a 255th of itself by the next 60 Hz frame; 3 600, the
    // longest film
    nebulaFlashDecay: curved(spoken(spec('Flash Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: its dust stays lit longer', { default: 1.2, gate: ['nebula', 'nebulaDust', 'nebulaFlash', 'blast', 'skyLight'] }), 'Nebula Flash Decay'), 5)
  }),
  ...within('galaxy', {
    // Where an end below is where the picture stops, a value twice as far moves a frame by under a quarter of what
    // the way from the default to it does (its disc 50 degrees off its pole, on the card). Ends: 0, off; 500 000,
    // precision: by 2 000 000 a card's float overflows and the frame is white
    galaxy: curved(spoken(spec('Brightness', 0, 500000, 0.01, times(2), 'A spiral galaxy round the hole; 0 = off', { default: 0 }), 'Galaxy Brightness'), 10),
    // Ends: 1, the frame: a galaxy ten pixels across; 100 000, frame time and precision: a parsec to a pixel of 1080p
    galaxySize: curved(spoken(spec('Size', 1, 100000, 1, percent(0), 'Its disc across, % of the short side', { default: 90, gate: ['galaxy'] }), 'Galaxy Size'), 5),
    galaxyTilt: spoken(spec('Tilt', -180, 180, 0.5, deg(1), 'Its plane, from facing the resting camera', { default: 0, gate: ['galaxy'] }), 'Galaxy Tilt'),
    galaxyNode: spoken(spec('Tilt Direction', -180, 180, 1, deg(0), 'The way it tips; 0° = its top away', { default: 0, gate: ['galaxy', 'galaxyTilt'] }), 'Galaxy Tilt Direction'),
    // Ends: 3 000 each way, nature's: past the nearest great neighbour of a galaxy as the Milky Way, Andromeda at 2 500
    galaxyAcross: curved(spoken(spec('Across', -3000, 3000, 0.1, lightYears(1), 'Its middle, right of the hole', { default: 0, gate: ['galaxy'] }), 'Galaxy Across'), 3),
    galaxyDown: curved(spoken(spec('Down', -3000, 3000, 0.1, lightYears(1), 'Its middle, below the hole', { default: 0, gate: ['galaxy'] }), 'Galaxy Down'), 3),
    galaxyAway: curved(spoken(spec('Away', -3000, 3000, 0.1, lightYears(1), 'Its middle, beyond the hole', { default: 0, gate: ['galaxy'] }), 'Galaxy Away'), 3),
    galaxyTurn: spoken(spec('Turn', -180, 180, 0.5, deg(1), 'Its arms and bar, turned in its plane', { default: 0, gate: ['galaxy'] }), 'Galaxy Turn'),
    // Ends: 0, its own range; 13 600, nature's: the age of the Milky Way's oldest stars
    galaxyClock: curved(spoken(spec('Clock', 0, 13600, 0.01, myr(2), 'Its time; a film moves it', { default: 0, gate: ['galaxy'] }), 'Galaxy Clock'), 3),
    // Ends: 0, still; 1 000, the frame rate: near the core a cloud goes round once in two frames
    galaxyPace: curved(spoken(spec('Pace', 0, 1000, 0.01, myrPerSecond(2), 'How fast it turns by itself; 0 = still', { default: 1, gate: ['galaxy'] }), 'Galaxy Pace'), 4),
    // Ends: 1, its own range; 64, where the picture stops: the arms too fine to tell apart
    galaxyArms: curved(spoken(spec('Arms', 1, 64, 1, count, 'The Milky Way has 4: 2 strong, 2 weak', { default: 4, gate: ['galaxy', 'galaxyWave'] }), 'Galaxy Arms'), 2),
    // Ends: 0.1, where the picture stops: the arms wound too tight to tell apart; 90, its own range: spokes
    galaxyPitch: curved(spoken(spec('Arm Pitch', 0.1, 90, 0.1, deg(1), 'Higher: looser arms; Milky Way 13°', { default: 13, gate: ['galaxy', 'galaxyWave'] }), 'Galaxy Arm Pitch'), 2),
    // Ends: 0, a disc with no wave; 1 000, where the picture stops: the arms burnt to white
    galaxyWave: curved(spoken(spec('Arm Strength', 0, 1000, 0.01, times(2), 'How far the arms stand out; 0 = none', { default: 1, gate: ['galaxy'] }), 'Galaxy Arm Strength'), 6),
    // Ends: 0, arms drawn clean; 3, its own range: an arm swings half the way to the next, and past it the same broken disc
    // is only broken elsewhere
    galaxyRagged: spoken(spec('Raggedness', 0, 3, 0.01, times(2), 'How far the arms bend, break and fade', { default: 1, gate: ['galaxy', 'galaxyWave'] }), 'Galaxy Raggedness'),
    // Ends: 0, none; 4, nature's: the strongest bars hold a third of their galaxy's light
    galaxyBar: curved(spoken(spec('Bar', 0, 4, 0.01, times(2), 'Its bar of old stars; 0 = none', { default: 1, gate: ['galaxy'] }), 'Galaxy Bar'), 2),
    // Ends: 0.03, where the picture stops: a bar lost in the bulge; 20, where it stops: the bar runs out of the frame
    galaxyBarLength: curved(spoken(spec('Bar Length', 0.03, 20, 0.01, times(2), 'Against the Milky Way\'s', { default: 1, gate: ['galaxy'] }), 'Galaxy Bar Length'), 3),
    // Ends: 0, none; 5 000 000, where the picture stops: four times it moves the frame by 6 levels of 255
    galaxyBulge: curved(spoken(spec('Bulge', 0, 5000000, 0.01, times(2), 'The round heap of old stars in it', { default: 1, gate: ['galaxy'] }), 'Galaxy Bulge'), 10),
    // Ends: 0, none; 100 000, nature's: a quasar outshines its galaxy a hundredfold
    galaxyCore: curved(spoken(spec('Core Light', 0, 100000, 0.01, times(2), 'The light of its very middle', { default: 1, gate: ['galaxy'] }), 'Galaxy Core Light'), 5),
    // Ends: 0, none; 250 000, where the picture stops: four times it moves the frame by 0.3 levels of 255
    galaxyYoungLight: curved(spoken(spec('Young Stars', 0, 250000, 0.01, times(2), 'Light of the stars born in the arms', { default: 1.5, gate: ['galaxy'] }), 'Galaxy Young Stars'), 10),
    // Ends: 0, none; 5 000 000, where the picture stops: four times it moves the frame by 0.5 levels of 255
    galaxyHydrogenLight: curved(spoken(spec('Hydrogen', 0, 5000000, 0.01, times(2), 'Its small red clouds; 0 = none', { default: 1.4, gate: ['galaxy', 'galaxyWave'] }), 'Galaxy Hydrogen'), 10),
    // Ends: 0, none; 320, where the picture stops: four times it moves the frame by 0.1 levels of 255
    galaxyDust: curved(spoken(spec('Dust', 0, 320, 0.01, times(2), 'Dims and reddens what is behind it', { default: 1, gate: ['galaxy'] }), 'Galaxy Dust'), 5),
    // Ends: 0, none; 2 600 000, where the picture stops: four times it moves the frame by 2 levels of 255
    galaxyScatter: curved(spoken(spec('Dust Light', 0, 2600000, 0.05, times(2), 'Starlight its dust scatters', { default: 0.5, gate: ['galaxy', 'galaxyDust'] }), 'Galaxy Dust Light'), 10),
    // Ends: 0, nature's: the bands the eye tells; 100, where the picture stops: the dust dims no red at all from 2.8
    // on, and blue to black
    galaxyRedden: curved(spoken(spec('Dust Reddening', 0, 100, 0.01, share(0), '0 = as the eye sees; 100% = a telescope', { default: 0.7, real: 0, gate: ['galaxy', 'galaxyDust'] }), 'Galaxy Dust Reddening'), 5),
    // Ends: 0, smooth gas; 1 000, where the picture stops: 100 000 moves it by 0.3 levels of 255
    galaxyMach: curved(spoken(spec('Turbulence', 0, 1000, 0.1, plain(1), 'Its Mach number; higher: denser knots', { default: 6, gate: ['galaxy'] }), 'Galaxy Turbulence'), 4),
    galaxyFilaments: spoken(spec('Filaments', 0, 1, 0.01, share(0), 'Share of the gas in thin sheets', { default: 0.45, gate: ['galaxy'] }), 'Galaxy Filaments'),
    // Ends: 0, the largest clouds alone; 3, where the picture stops: the finest grain alone
    galaxyRoughness: spoken(spec('Roughness', 0, 3, 0.01, share(0), 'Higher: finer detail; 79% = real', { default: 0.79, real: 0.79, gate: ['galaxy'] }), 'Galaxy Roughness'),
    // Ends: 0.1, precision: a disc a map's texel thick; 5, nature's: a small irregular galaxy's, a third as high as it is wide
    galaxyThick: curved(spoken(spec('Thickness', 0.1, 5, 0.01, times(2), 'Its disc\'s height; 1 = real', { default: 1, real: 1, gate: ['galaxy'] }), 'Galaxy Thickness'), 2),
    // Ends: 0, none, the crowd's neither; 400 000, frame time
    galaxyStars: curved(spoken(spec('Star Count', 0, 400000, 1000, count, 'Its brightest young stars, in clusters', { default: 200000, gate: ['galaxy', 'galaxyStarLight'] }), 'Galaxy Star Count'), 2),
    // Ends: 0, none; 6 500 000, where the picture stops: four times it moves the frame by 2 levels of 255
    galaxyStarLight: curved(spoken(spec('Star Light', 0, 6500000, 0.01, times(2), 'Light of each star; 1 = real, more = fewer', { default: 1, real: 1, gate: ['galaxy', 'galaxyStars'] }), 'Galaxy Star Light'), 10),
    // Ends: 1, the light as it is; 100 000 000, where the picture stops: four times it moves the frame by 4 levels of
    // 255
    galaxyContrast: curved(spoken(spec('Range', 1, 100000000, 1, plain(0), 'Higher: faint parts lifted to the middle', { default: 180, gate: ['galaxy'] }), 'Galaxy Range'), 10),
    // Ends: 0, the first; 16 777 215, precision: the last whole number a card's float tells from the next
    galaxySeed: curved(spoken(spec('Seed', 0, 16777215, 1, count, 'Another galaxy of the same kind', { default: 1, gate: ['galaxy'] }), 'Galaxy Seed'), 5),
    // Ends: 0, none; 1 200, where the picture stops: four times it moves the frame by 0.1 levels of 255
    galaxyFront: curved(spoken(spec('Light Front', 0, 1200, 0.1, lightYears(1), 'How far a flash has gone; 0 = none', { default: 0, gate: ['galaxy', 'galaxyDust', 'galaxyFrontLight'] }), 'Galaxy Light Front'), 3),
    // Ends: 0.1, a pixel: a hundred light years of a galaxy a frame wide; 100, where the picture stops
    galaxyFrontDepth: curved(spoken(spec('Front Depth', 0.1, 100, 0.1, lightYears(1), 'How far behind it the light lingers', { default: 4, gate: ['galaxy', 'galaxyDust', 'galaxyFront', 'galaxyFrontLight'] }), 'Galaxy Front Depth'), 3),
    // Ends: 0, none; 1 600, where the picture stops: four times it moves the frame by 0.4 levels of 255
    galaxyFrontLight: curved(spoken(spec('Front Light', 0, 1600, 0.1, times(1), 'Glow of gas and dust lit by the front', { default: 1, gate: ['galaxy', 'galaxyDust', 'galaxyFront'] }), 'Galaxy Front Light'), 6),
    galaxyFrontDelay: spoken(spec('Front Delay', 0, 1, 0.01, share(0), 'Seen as late as its light comes; 1 = real', { default: 0, real: 1, gate: ['galaxy', 'galaxyDust', 'galaxyFront', 'galaxyFrontLight'] }), 'Galaxy Front Delay'),
    // Ends: 0, none; 1, nature's for a flash of visible light. A hard X-ray's, the light whose echo is seen crossing the
    // Milky Way (Sunyaev, Markevitch and Pavlinsky 1993): 2.4e21 hydrogen atoms a square centimetre stand for a depth
    // of 1 in the visible (Guver and Ozel 2009), and each takes 2.5e-24 of a photon of 6.4 keV, scattered ones with it
    // (Morrison and McCammon 1983)
    galaxyFrontDim: curved(spoken(spec('Front Dimming', 0, 1, 0.001, share(1), 'Dust dims the flash: 0.6% for X-rays', { default: 0.006, real: 0.006, gate: ['galaxy', 'galaxyDust', 'galaxyFront', 'galaxyFrontLight'] }), 'Galaxy Front Dimming'), 3)
  }),
  ...within('galaxies', {
    // Ends: 0, off; 2 000 000, where the picture stops: four times it moves the frame by 2 levels of 255
    meet: curved(spoken(spec('Brightness', 0, 2000000, 0.01, times(2), 'Two galaxies that meet; 0 = off', { default: 0 }), 'Galaxies Meet Brightness'), 10),
    // Ends: 0, today; 10 000, precision and frame time: 5 000 steps from today, long past the merger
    meetClock: spoken(spec('Clock', 0, 10000, 1, myr(0), 'From today; they pass at 3 860', { default: 3300, gate: ['meet'] }), 'Galaxies Meet Clock'),
    // Ends: 0, still; 1 000, frame time: eight steps of the stars a frame
    meetPace: curved(spoken(spec('Pace', 0, 1000, 1, myrPerSecond(0), 'How fast it goes by itself; 0 = still', { default: 100, gate: ['meet'] }), 'Galaxies Meet Pace'), 2),
    // Ends: 0.5, one star's own disc across the frame; 100 000, where the picture stops: both a point
    meetSpan: decades(spoken(spec('Frame', 0.5, 100000, 0.5, lightYears(1), 'The short side; 100 000 a disc', { default: 750, gate: ['meet'] }), 'Galaxies Meet Frame')),
    // Ends: 0, straight into each other; 2 000, where the picture stops: they never meet and leave the frame
    meetAside: curved(spoken(spec('Sideways', 0, 2000, 1, plain(0), 'km/s Andromeda goes aside at; 17 = real', { default: 17, real: 17, gate: ['meet'] }), 'Galaxies Meet Sideways Speed'), 3),
    // Ends: 0.01 and 100, where the picture stops: they part with no pull to turn them, and fall through each other
    // at once
    meetMass: decades(spoken(spec('Mass', 0.01, 100, 0.01, times(2), 'Of both, dark halos too; 1 = real', { default: 1, real: 1, gate: ['meet'] }), 'Galaxies Meet Mass')),
    // Ends: 0, none; 48, where the picture stops: four times it moves the frame by 0.2 levels of 255
    meetArms: curved(spoken(spec('Arms', 0, 48, 0.01, times(2), 'How far the spiral arms stand out', { default: 1, gate: ['meet'] }), 'Galaxies Meet Arms'), 3),
    // Ends: 1 000, a scatter of dots; 1 000 000, frame time and memory: 128 MB
    meetStars: curved(spoken(spec('Stars', 1000, 1000000, 1000, count, 'How many are followed one by one', { default: 400000, gate: ['meet'] }), 'Galaxies Meet Stars'), 2),
    // Ends: 0.1, a pixel; 60, where the picture stops: a mist
    meetPoint: curved(spoken(spec('Star Size', 0.1, 60, 0.01, times(2), 'Larger: a smoother mist', { default: 1, gate: ['meet'] }), 'Galaxies Meet Star Size'), 3),
    // Ends: 1, light as it is; 100 000 000, where the picture stops: four times it moves the frame by 1.5 levels of
    // 255
    meetRange: curved(spoken(spec('Range', 1, 100000000, 1, plain(0), 'Higher: faint tails lifted', { default: 400, gate: ['meet'] }), 'Galaxies Meet Range'), 10),
    // Ends: 0, the first; 16 777 215, precision: the last whole number a card's float tells from the next
    meetSeed: curved(spoken(spec('Seed', 0, 16777215, 1, count, 'Other stars of the same two', { default: 1, gate: ['meet'] }), 'Galaxies Meet Seed'), 5)
  }),
  ...within('star-cluster', {
    // Ends: 0, off; 50, where the picture stops: its faintest star white
    cluster: curved(spoken(spec('Brightness', 0, 50, 0.01, times(2), 'A star cluster at the hole; 0 = off', { default: 0 }), 'Star Cluster Brightness'), 3),
    // Ends: 1, the frame: a cluster ten pixels across; 100 000, precision: a thousandth of its radius to a pixel of 1080p
    clusterSize: curved(spoken(spec('Size', 1, 100000, 0.5, percent(1), 'Circle of half its stars, % of short side', { default: 24, gate: ['cluster'] }), 'Star Cluster Size'), 5),
    // Ends: 1, a star; 600 000, frame time
    clusterStars: curved(spoken(spec('Stars', 1, 600000, 1, count, 'How many reach down to Depth', { default: 120000, gate: ['cluster'] }), 'Star Cluster Stars'), 4),
    // Ends: 0.001, where the picture stops: every star new; 10 000 000, where it stops: a white core of giants
    clusterAge: decades(spoken(spec('Age', 0.001, 10000000, 0.001, myr(3), 'Old: red giants; young: blue stars', { default: 12500, gate: ['cluster'] }), 'Star Cluster Age')),
    // Ends: -8, the law: soon past it a star's life by the fit has no answer and the frame is white; 20, where the
    // picture stops: every star a red ember
    clusterMetals: curved(spoken(spec('Metals', -8, 20, 0.01, plain(2), 'Power of ten of the Sun\'s share; 0 = Sun', { default: -1.7, gate: ['cluster'] }), 'Star Cluster Metals'), 2),
    // Ends: -6, the law: soon past it no star is left to count and the frame is white; 12, where the picture stops:
    // the least star that burns hydrogen is in
    clusterDepth: spoken(spec('Depth', -6, 12, 0.1, plain(1), 'Magnitudes seen under the brightest dwarfs', { default: 3, gate: ['cluster'] }), 'Star Cluster Depth'),
    // Ends: 0.01, where the picture stops: a ball with an edge; 8, precision: by 15 the stars fall on rings
    clusterConcentration: curved(spoken(spec('Concentration', 0.01, 8, 0.01, plain(2), 'Higher: a small dense core in a wide halo', { default: 1.7, gate: ['cluster'] }), 'Star Cluster Concentration'), 2),
    // Ends: 0, none; 1, all of them
    clusterClumps: spoken(spec('Clumps', 0, 1, 0.01, share(0), 'Share of its stars in clumps; young ones', { default: 0, gate: ['cluster'] }), 'Star Cluster Clumps'),
    // Ends: -10, the light at the middle; 0, all mixed; 1, nature's: every mass with the same energy; 40, where the
    // picture stops: the heavy in one point
    clusterSegregation: curved(spoken(spec('Heavy Stars Sink', -10, 40, 0.01, share(0), 'How far the heavy have sunk to its middle', { default: 0.5, gate: ['cluster'] }), 'Star Cluster Heavy Stars Sink'), 3),
    // Ends: 0, none; 80 000, where the picture stops: four times it moves the frame by 0.1 levels of 255
    clusterGiants: curved(spoken(spec('Giants', 0, 80000, 0.05, times(2), 'Stars past their prime; 1 = real', { default: 1, real: 1, gate: ['cluster'] }), 'Star Cluster Giants'), 9),
    // Ends: 0, none; 300 000, where the picture stops: four times it moves the frame by 6 levels of 255
    clusterStragglers: curved(spoken(spec('Blue Stragglers', 0, 300000, 0.05, times(2), 'Merged stars, blue again', { default: 0.5, gate: ['cluster', 'clusterGiants'] }), 'Star Cluster Blue Stragglers'), 10),
    // Ends: 0, one exposure at every distance; 1, one exposed anew at each
    clusterFollows: spoken(spec('Exposure Follows', 0, 1, 0.01, share(0), 'Exposed for the light where you stand', { default: 1, gate: ['cluster'] }), 'Star Cluster Exposure Follows'),
    // Ends: 0, all white; 64, precision: by 256 a card's float overflows and the frame is white
    clusterColor: curved(spoken(spec('Color Depth', 0, 64, 0.05, times(2), '1 = Hubble\'s filters; the eye sees 0.6', { default: 1, real: 1, gate: ['cluster'] }), 'Star Cluster Color Depth'), 3),
    // Ends: 500, the law: by 100 no star is so cool and the frame is white; 1 000 000, where the picture stops: every
    // star amber
    clusterWhite: decades(spoken(spec('White Heat', 500, 1000000, 50, kelvin(0), 'The heat of a star shown white', { default: 6000, gate: ['cluster', 'clusterColor'] }), 'Star Cluster White Heat')),
    // Ends: 0.1, the light as it is; 100 000, where the picture stops: every star's glow as white as its point
    clusterRange: curved(spoken(spec('Range', 0.1, 100000, 0.1, plain(1), 'Higher: faint stars lifted to the bright', { default: 30, gate: ['cluster'] }), 'Star Cluster Range'), 4),
    // Ends: 0.3, the picture's own pixels; 6, frame time
    clusterPoint: curved(spoken(spec('Star Size', 0.3, 6, 0.01, times(2), 'A star\'s point in the telescope', { default: 1, gate: ['cluster'] }), 'Star Cluster Star Size'), 2),
    // Ends: 0, the first; 9 999, precision: the noise is read at up to 2.17 times it, where a card's float tells places a 500th of the noise's tile apart
    clusterSeed: curved(spoken(spec('Seed', 0, 9999, 1, count, 'Another cluster of the same kind', { default: 1, gate: ['cluster'] }), 'Star Cluster Seed'), 2),
    // Ends: 0, none; 80 000, where the picture stops: four times it moves the frame by 2 levels of 255
    clusterDust: curved(spoken(spec('Dust', 0, 80000, 0.01, times(2), 'Dust round it; at 1 a third gets through', { default: 0, gate: ['cluster'] }), 'Star Cluster Dust'), 9),
    // Ends: 0, none; 12 800, where the picture stops: four times it moves the frame by 1 level of 255
    clusterDustLight: curved(spoken(spec('Dust Light', 0, 12800, 0.01, times(2), 'Its stars\' light on the dust; 1 = real', { default: 1, real: 1, gate: ['cluster', 'clusterDust'] }), 'Star Cluster Dust Light'), 8),
    // Ends: 0, soft clouds; 1, all of it in threads
    clusterStreaks: spoken(spec('Streaks', 0, 1, 0.01, share(0), 'Dust combed into fine threads', { default: 0.6, gate: ['cluster', 'clusterDust'] }), 'Star Cluster Streaks'),
    // Ends: 0.01, where the picture stops: a cloud under a pixel; 100, where it stops: too thin to see
    clusterDustSize: curved(spoken(spec('Dust Size', 0.01, 100, 0.01, times(2), 'The cloud, against its stars', { default: 1.6, gate: ['cluster', 'clusterDust'] }), 'Star Cluster Dust Size'), 4),
    // Ends: 0 and 10 000, precision: past it the threads' place in the turbulence is a texel off
    clusterClock: curved(spoken(spec('Clock', 0, 10000, 0.1, kyr(1), 'The dust\'s time as it passes the stars', { default: 0, gate: ['cluster', 'clusterDust'] }), 'Star Cluster Clock'), 3),
    // Ends: 0, still; 300, where the picture stops: the cloud goes by in a second
    clusterPace: curved(spoken(spec('Pace', 0, 300, 0.1, kyrPerSecond(1), 'How fast the dust drifts by; 0 = still', { default: 2, gate: ['cluster', 'clusterDust'] }), 'Star Cluster Pace'), 3),
    // Ends: 0, the stars' own colour; 96, where the picture stops: four times it draws the same
    clusterDustColor: curved(spoken(spec('Dust Blue', 0, 96, 0.05, times(2), 'How much more blue than red it throws', { default: 1.3, real: 1.3, gate: ['cluster', 'clusterDust', 'clusterDustLight'] }), 'Star Cluster Dust Blue'), 4)
  }),
  ...within('web', {
    // Ends: 0, off; 6 500, where the picture stops: four times it moves the frame by 0.1 levels of 255
    cosmicWeb: curved(spoken(spec('Brightness', 0, 6500, 0.01, times(2), 'The cosmic web of galaxies; 0 = off', { default: 0, gate: ['skyLight'] }), 'Cosmic Web Brightness'), 9),
    // Ends: 0.05, where the picture stops: a void under 3 px is drawn as the web's even glow, and 0.05% of the
    // largest frame's short side (3 840 px) is 1.9 px; 2 000, nature's: a void's 50 megaparsecs (VOID in
    // film_powers.ts) over a frame 2.5 Mpc high, a group of galaxies' size, in which a frame shows galaxies and
    // not the web
    cosmicWebCell: curved(spoken(spec('Void Size', 0.05, 2000, 0.01, percent(2), 'A void\'s width, % of the short side', { default: 30, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Void Size'), 3),
    // Ends: 0.005, precision: the step above none, since a wall's bell is divided by it; 1.185, where the
    // picture stops: 2.365 moves the frame 16% as much as the default to 0.3 does
    cosmicWebWidth: curved(spoken(spec('Filament Width', 0.005, 1.185, 0.005, share(1), 'Filaments\' half width, share of a void', { default: 0.06, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Filament Width'), 3),
    // Ends: 1, its own range: one galaxy place across a void, the first (the renderer holds it there); 216,
    // where the picture stops: at the defaults a void is 324 px (30% of a 1080p frame's short side), and places
    // 1.5 px apart or nearer, from 216 across, are drawn as the light they share
    cosmicWebGalaxies: curved(spoken(spec('Galaxies', 1, 216, 1, count, 'Galaxy places across one void', { default: 24, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Galaxies'), 2),
    // Ends: 0, none: a galaxy of no width holds no light (the web's light per area goes as its square); 0.5,
    // its own range: a galaxy's radius half the gap, its light reaching its neighbour's place, and a point
    // reads its own place alone, so wider is cut square
    cosmicWebSize: spoken(spec('Galaxy Size', 0, 0.5, 0.01, share(0), 'A galaxy\'s width, share of the gap', { default: 0.12, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Galaxy Size'),
    // Ends: 0, none: the web everywhere; 400, where the picture stops: 800 draws as 400 does (a 1080p still)
    cosmicWebHole: curved(spoken(spec('Clear Middle', 0, 400, 0.1, percent(1), 'Web faded round the middle, % short side', { default: 0, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Clear Middle'), 3),
    // Ends: 0 and 1, its own range: a share of the places where the web's density is 1, none of them to all
    cosmicWebFill: spoken(spec('Fill', 0, 1, 0.01, share(0), 'Share of galaxy places that hold one', { default: 0.42, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Fill'),
    // Ends: 0, none: the walls alone, a foam of even filaments; 1 000 000, where the picture stops: four times it
    // moves the frame by 4 levels of 255
    cosmicWebClusters: curved(spoken(spec('Cluster Light', 0, 1000000, 0.05, times(2), 'Galaxies where three filaments meet', { default: 2, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Cluster Light'), 10),
    // Ends: 0, none: empty voids; 250, where the picture stops: four times it moves the frame by 0.1 levels of 255
    cosmicWebVoids: curved(spoken(spec('Void Galaxies', 0, 250, 0.005, share(1), 'Galaxies inside the voids; 0 = empty', { default: 0.03, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Void Galaxies'), 7),
    // Ends: 1, its own range: a supercluster's cell no smaller than a void (the renderer holds it there); 80, the
    // frame's reach: at the default Void Size (30 px) a supercluster's cell is 2 400 px across, past the corner of
    // a 4K screen at a pixel ratio of 1 (scripts/laws/ends.mjs)
    cosmicWebSuper: curved(spoken(spec('Size', 1, 80, 0.1, times(1), 'A supercluster\'s cell, in voids across', { default: 3.1, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Supercluster Size'), 3),
    cosmicWebSuperContrast: spoken(spec('Contrast', 0, 1, 0.01, share(0), 'Rich filaments against bare; 0 = alike', { default: 1, gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Supercluster Contrast'),
    // Ends: 0, its own range: the Big Bang, before any light was let go, every galaxy still to come; 13.79,
    // nature's: today (AGE_TODAY in cosmic_clock.ts, Planck's 13.787), the oldest anyone has seen the universe.
    // It acts while the plasma's wall stands round the web, which says how far back a point of it is seen
    cosmicWebAge: spoken(spec('Seen At', 0, 13.79, 0.01, gyr(2), 'The universe\'s age the web is seen at', { default: 13.79, real: 13.79, gate: ['cosmicWeb', 'plasma', 'plasmaRadius', 'skyLight'] }), 'Cosmic Web Seen At')
  }),
  ...within('plasma', {
    // Ends: 0, off; 3, where the picture stops: 6 draws as 3 does (a 1080p still)
    plasma: spoken(spec('Brightness', 0, 3, 0.01, times(2), 'The young universe\'s glowing wall; 0 = off', { default: 0, gate: ['skyLight'] }), 'Plasma Brightness'),
    // Ends: 0, its own range: no wall, the plasma fills the frame as it filled the universe before its light
    // was let go; 21 000, where the picture stops: the wall tells the cosmic web how far back each point of it is
    // seen, and from 210 short sides out the web at the farthest corner a 16:9 frame has from a sky's centre
    // anywhere on it (2.04 short sides) holds 0.99 of today's stars and more (fillWebStars in cosmic_clock.ts),
    // so a pull back from the web's first scale (a frame 172 times smaller than the wall) finds it true
    plasmaRadius: curved(spoken(spec('Last Scattering', 0, 21000, 0.1, percent(1), 'Radius of the plasma\'s wall, % short side', { default: 40, gate: ['plasma', 'skyLight'] }), 'Plasma Last Scattering'), 4),
    // Ends: 0, none: hottest at the wall, a sharp rim; 100, where the picture stops: 200 moves the frame 11% as
    // much as the default to 100 does (a 1080p still)
    plasmaDepth: curved(spoken(spec('Depth', 0, 100, 0.1, percent(1), 'How far past the wall it is hottest', { default: 3, gate: ['plasma', 'skyLight'] }), 'Plasma Depth'), 3),
    // Ends: 1, a pixel: a mottle a CSS pixel across, the least the renderer draws (max(plasmaGrain, 1)); 2 400,
    // the frame's reach: a mottle past the corner of a 4K screen (2 203 px from its middle) is wider than every
    // picture
    plasmaGrain: curved(spoken(spec('Mottle Size', 1, 2400, 1, px(0), 'Size of the plasma\'s mottles', { default: 18, gate: ['plasma', 'skyLight'] }), 'Plasma Mottle Size'), 4),
    plasmaMottle: spoken(spec('Mottling', 0, 1, 0.01, share(0), 'Mottles\' share of the plasma\'s light', { default: 0.35, gate: ['plasma', 'skyLight'] }), 'Plasma Mottling'),
    // Ends: 0, still, as the background we see is; 30, the frame rate: half a mottle's own size in a 60 Hz
    // frame, past which they flicker instead of changing
    plasmaBoil: curved(spoken(spec('Boil', 0, 30, 0.01, perSecond(2), 'How fast the mottles change', { default: 0.3, gate: ['plasma', 'skyLight'] }), 'Plasma Boil'), 3),
    plasmaWall: spoken(spec('Wall Light', 0, 1, 0.01, share(0), 'Light at the wall, share of the hottest', { default: 0.55, gate: ['plasma', 'skyLight'] }), 'Plasma Wall Light')
  }),
  ...within('bloom', {
    // Ends: 0, off: the frame goes straight to the screen; 45 000, where the picture stops: four times it moves the
    // frame by 0.2 levels of 255
    bloom: curved(spoken(spec('Bloom', 0, 45000, 0.01, times(2), 'Glow round bright things; 0 = off', { default: 0 }), 'Bloom Strength'), 9),
    // Levels of light, 1 the light of white before the film's knee (F35). Ends: 0, nature's: a lens scatters all
    // the light, a convolution of it; 4, past the light Highlight Knee's default shows within half an 8-bit step
    // of white (3.3): a threshold above it takes only light the frame shows as flat white
    bloomThreshold: curved(spoken(spec('Threshold', 0, 40, 0.01, plain(2), 'Light the glow starts at; 1 = white', { default: 0.07, gate: ['bloom'] }), 'Bloom Threshold'), 4),
    // Ends: 0, its own range: a hard cut; 256, where the picture stops: four times it moves the frame by 0.2 levels
    // of 255
    bloomKnee: curved(spoken(spec('Knee', 0, 256, 0.01, plain(2), 'Softness of the threshold\'s edge, in light', { default: 0.07, gate: ['bloom'] }), 'Bloom Knee'), 7),
    // Ends: 0, where the picture stops: the halo is one halving at the least, which every reach under 4 device
    // pixels draws (0.0019 of a 4K frame's height); 0.5, where the picture stops: from 2^9 device pixels, 0.47
    // of a 1080p frame's height, the halo has all eight halvings (BLOOM_LEVELS, where the smallest level is a
    // few pixels high) and widens no more
    bloomReach: curved(spoken(spec('Reach', 0, 0.5, 0.005, share(1), 'How far the halo spreads, share of height', { default: 0.08, gate: ['bloom'] }), 'Bloom Reach'), 2),
    // Ends: 0, its own range: the narrowest blur alone; 48, precision: by 192 a card's float overflows and the frame
    // is dark
    bloomTail: curved(spoken(spec('Tail', 0, 48, 0.01, plain(2), 'Light of the wide halo; lower: tighter', { default: 0.85, gate: ['bloom'] }), 'Bloom Tail'), 3)
  }),
  ...within('grade', {
    // A stop doubles the light (F35). Ends: -21.5 and 21.5, where the picture stops: from 21.47 stops down the
    // light Highlight Knee's default shows within half an 8-bit step of white (3.32) is under half an 8-bit step
    // (1.1e-6 of white's light), and from 21.47 up the faintest light it shows at 0 is full white
    gradeExposure: curved(spoken(spec('Exposure', -21.5, 21.5, 0.05, stops, 'Whole frame\'s light, in stops; 0 = as is', { default: 0 }), 'Grade Exposure'), 2),
    // Ends: 0.01, precision: the step above a power of none, which leaves black undefined (pow(0, 0)): every
    // light but black flattened to the pivot; 7.97, where the picture stops: 15.93 moves the frame 20% as much
    // as the default to 2 does
    gradeContrast: curved(spoken(spec('Contrast', 0.01, 7.97, 0.01, times(2), 'Higher: darks darker, lights lighter', { default: 1 }), 'Grade Contrast'), 2),
    // Ends: 0, its own range: black and white, no colour kept; 4 000, where the picture stops: each pixel one pure
    // color or black
    gradeSaturation: curved(spoken(spec('Saturation', 0, 4000, 0.01, share(0), 'Color kept; 0% = black and white', { default: 1 }), 'Grade Saturation'), 7),
    // Ends: 1 700, the black body's table: Kim's fit of its colour (blackBody, grade.ts) holds from 1 667 K and
    // clamps there, within a step of 50; 25 000, where the picture stops: the fit ends and clamps there, and
    // hotter a black body's white moves under 4% of the slider's span (CIE x 0.252 against 0.240 at infinite
    // heat and 0.561 at 1 700)
    gradeTemperature: curved(spoken(spec('Temperature', 1700, 25000, 50, kelvin(0), 'White as a body this hot; lower: warmer', { default: 6500 }), 'Grade Temperature'), 2),
    // A level of light, 1 white's (F35). Ends: 0.001, precision: the step above none, since the light is divided
    // by it; 1, its own range: full white
    gradePivot: curved(spoken(spec('Contrast Pivot', 0.001, 1, 0.001, share(1), 'Light that Contrast leaves in place', { default: 0.18 }), 'Grade Contrast Pivot'), 2)
  }),
  ...within('film', {
    // Ends: 0, none; 2 400, the frame's reach: past the corner of a 4K screen (2 203 px from its middle) a
    // corner's red is taken from beyond the frame's middle and its blue from outside the frame
    lensFringe: curved(spec('Lens Fringe', 0, 2400, 0.1, px(1), 'Red and blue edges toward the corners', { default: 0 }), 5),
    vignette: spec('Vignette', 0, 1, 0.01, share(0), 'How much the frame corners darken', { default: 0 }),
    // Ends: 0, none; 1, its own range: a grain whose swing is all of the frame's light, half of white either
    // way
    filmGrain: spoken(spec('Grain', 0, 1, 0.005, share(1), 'Flickering grain over the frame; 0 = none', { default: 0 }), 'Film Grain'),
    // The noise of a count is its root, so this is one over the root of the electrons white frees: 1%, ten thousand of
    // them. Ends: 0, none; 1, its own range: a single electron is white
    photoNoise: curved(spoken(spec('Detector Noise', 0, 1, 0.001, share(1), 'Noise of a white pixel, % of its light', { default: 0 }), 'Photo Detector Noise'), 3),
    // Ends: 0, a detector that counts single electrons; 100 000, where the picture stops: noise alone
    photoReadNoise: curved(spoken(spec('Read Noise', 0, 100000, 0.1, plain(1), 'Noise of the dark, in electrons', { default: 4, gate: ['photoNoise'] }), 'Photo Read Noise'), 5),
    // Ends: 0, none; 2 400, the frame's reach: past the corner of a 4K screen (2 203 px from its middle)
    photoFringe: curved(spoken(spec('Filter Offset', 0, 2400, 0.05, px(2), 'Red and blue moved aside, all over', { default: 0 }), 'Photo Filter Offset'), 5),
    // Ends: 0, none; 0.5, its own range: bars of half the screen each meet in the middle
    letterbox: spec('Letterbox', 0, 0.5, 0.005, share(1), 'Bar height top and bottom, % of screen', { default: 0 }),
    // Ends: 0, its own range: a power of none, the whole frame split as far as its corners (the renderer keeps
    // a hundredth); 6, where the picture stops: 11.75 moves the frame 9% as much as the default to 6 does (a
    // 1080p still)
    lensFringeEase: spec('Fringe Curve', 0, 6, 0.05, plain(2), 'Higher: fringes only near the corners', { default: 1, gate: ['lensFringe'] }),
    // Ends: 0, its own range: the frame's middle; 1.42, where the picture stops: the corner is the root of 2
    // (1.414) half sizes from the middle, and a vignette that starts past it darkens nothing
    vignetteStart: spec('Vignette Start', 0, 1.42, 0.01, times(2), 'Darkening starts here; 1 = frame edge', { default: 0.45, gate: ['vignette'] }),
    // Ends: 0, its own range: the frame's middle (an End at or before Start is a hard edge at Start); 27, where
    // the picture stops: at the default Start (0.45) the corner darkens by under a 255th past it
    vignetteEnd: curved(spec('Vignette End', 0, 27, 0.01, times(2), 'Darkest here; 1.41 = frame corner', { default: 1.45, gate: ['vignette'] }), 3),
    // Ends: 0, its own range: every light rolled off, none left as it is; 0.99, precision: the room above the
    // knee, 1 - Knee, divides the roll-off, a step at the least
    filmKnee: spec('Highlight Knee', 0, 0.99, 0.01, share(0), 'Highlights roll off above this level', { default: 0.8 })
  })
} satisfies Record<string, SimulationSettingSpec>

export type SimulationSliderKey = keyof typeof SIMULATION_SETTING_SPECS

// A colour setting. It is kept in the store as '#rrggbb', edited with a colour picker (SettingColor), set
// through the agent API as that string and moved channel by channel along a film's track. A new one is a spec
// here, in the run of its category, its description and a SettingColor row in that category's pane (the store's
// field and the setting's key are made from the spec); the scene reads it with readSceneColor (scene_color.ts)
export interface SimulationColorSpec {
  label: string
  // The colour the scene starts at, '#rrggbb'
  default: string
  // In the row's context menu (at most 42 characters)
  hint: string
  spokenName?: string
  // The category of the Settings panel its row stands in
  category: SettingsCategoryId
  // The settings it needs to act, read as a slider's gate is
  gate?: readonly string[]
}

type ColorDraft = Omit<SimulationColorSpec, 'category'>

// The full explanation of each is SIMULATION_COLOR_DESCRIPTIONS in setting_descriptions.ts
const color = (label: string, value: string, hint: string, spokenName?: string, gate?: readonly string[]): ColorDraft =>
  gate === undefined ? { label, default: value, hint, spokenName } : { label, default: value, hint, spokenName, gate }

// Gives a run of colours the category of the panel their rows stand in
const tinted = <Key extends string>(category: SettingsCategoryId, specs: Record<Key, ColorDraft>) =>
  Object.fromEntries(Object.entries<ColorDraft>(specs).map(([key, draft]) => [key, { ...draft, category }])) as Record<Key, SimulationColorSpec>

const FLOW_COLOR_SPECS = Object.fromEntries(FLOW_KEYS.map(keys => [
  keys.color,
  color('Color', FLOW_STATE[keys.color], 'Color of the flow\'s particles', `Flow ${keys.slot} Color`, [keys.brightness])
])) as Record<FlowColorKey, ColorDraft>

export const SIMULATION_COLOR_SPECS = {
  ...tinted('lighting', {
    flightTintAhead: color('Flight Tint Ahead', '#99c2ff', 'Color a fast flight turns the middle', undefined, ['fieldEnabled']),
    flightTintEdge: color('Flight Tint Edges', '#ff946b', 'Color a fast flight turns the edges', 'Flight Tint at the Edges', ['fieldEnabled']),
    flightTintBehind: color('Flight Tint Behind', '#ff946b', 'Color behind the flight', 'Flight Tint Behind the Flight', ['fieldEnabled'])
  }),
  ...tinted('black-hole', {
    whiteHoleColor: color('White Hole Color', '#fff4e6', 'Light of a white hole\'s surface', 'White Hole Surface Color', ['whiteHole', 'blackHoleSize'])
  }),
  ...tinted('neutron-star', {
    neutronBeamColor: color('Beam Color', '#8fc6ff', 'Color its radio beams are drawn in', 'Neutron Star Beam Color', ['starSystem=neutron', 'neutronBeam'])
  }),
  ...tinted('planet', {
    planetHazeColor: color('Air Color', '#8fb8ff', 'Color of the air at the planet\'s rim', 'Planet Air Color', ['starSystem=planet', 'planetHaze'])
  }),
  ...tinted('photon-ring', {
    ringColor: color('Color', '#ffffff', 'Color of the photon ring', 'Ring Color', ['ringEnabled']),
    ringColorApproaching: color('Approaching Side', '#cce6ff', 'Tint of the side coming toward you', 'Ring Approaching Side Color', ['blackHoleSize']),
    ringColorReceding: color('Receding Side', '#ff6b29', 'Tint of the side moving away', 'Ring Receding Side Color', ['blackHoleSize'])
  }),
  ...tinted('flows', {
    ...FLOW_COLOR_SPECS
  }),
  ...tinted('supernova', {
    supernovaHydrogenColor: color('Hydrogen', '#ff2a1a', 'Hydrogen\'s light in the remnant', 'Remnant Hydrogen Color', ['supernova', 'blast', '!supernovaFilter']),
    supernovaOxygenColor: color('Oxygen', '#2fd6b8', 'Oxygen\'s light in the remnant', 'Remnant Oxygen Color', ['supernova', 'blast', '!supernovaFilter']),
    supernovaHazeColor: color('Haze', '#93a4cc', 'Light of the shocked haze', 'Remnant Haze Color', ['supernova', 'blast', '!supernovaFilter']),
    supernovaSulphurColor: color('Sulphur', '#ff7a2a', 'Light of sulphur and its like', 'Remnant Sulphur Color', ['supernova', 'blast', '!supernovaFilter']),
    colorFlash: color('Flash Color', '#fff7eb', 'Color of the star and the explosion', undefined, ['blast|star']),
    colorLight: color('Color', '#dbebff', 'Color of the light front', 'Light Color', ['blast|galaxyFront']),
    colorDust: color('Color', '#ffd6a8', 'Color of the glowing dust', 'Dust Color', ['blast']),
    colorEmber: color('Ember Color', '#ff5c1f', 'Color of the cooling core and falling dust', undefined, ['blast'])
  }),
  ...tinted('title', {
    colorTitle: color('Color', '#ffe6c7', 'Color of the lit letters', 'Title Color', ['title'])
  }),
  ...tinted('space-grid', {
    gridColor: color('Grid Color', '#80bdff', 'Color of the sheet, lattice and grid lines', undefined, ['gridSheet|gridSky|gridLattice|gridHorizon'])
  }),
  ...tinted('sheet-light', {
    gridLightColor: color('Sheet Light Color', '#d6ebff', 'Color of the holes\' light on the sheet', undefined, ['gridSheet', 'gridLight']),
    gridFrontColor: color('Light Front Color', '#fff1c8', 'Color of the flash running over the sheet', 'Sheet Light Front Color', ['gridSheet', 'gridFront']),
    gridFrontGhostColor: color('Ghost Color', '#d9ebff', 'Color of the ring with no hole', 'Sheet Front Ghost Color', ['gridSheet', 'gridFront', 'gridFrontGhost']),
    gridFrontFieldColor: color('Field Line Color', '#ffffff', 'Color of the field\'s dashed circle', 'Sheet Light Field Line Color', ['gridFrontField', 'gridFrontFieldLine']),
    gridBeamColor: color('Beam Color', '#ffd27a', 'Color of the two beams along the sheet', 'Sheet Beam Color', ['gridBeams', 'gridBeamRun']),
    gridPhotonColor: color('Photon Color', '#fff1c8', 'Color of the flash\'s photons', 'Sheet Photon Color', ['gridFrontPhotons'])
  }),
  ...tinted('sheet-marks', {
    lightPathColor: color('Light Path Color', '#ffb35c', 'Color of the traced path of light', undefined, ['lightPath', 'blackHoleSize']),
    lightPathStraightColor: color('Straight Path Color', '#ffffff', 'Color of its straight twin', undefined, ['lightPathStraight', 'blackHoleSize']),
    spinAxisColor: color('Spin Axis Color', '#ffffff', 'Color of the spin\'s axis and turn arrow', undefined, ['spinAxisLine', 'blackHoleSize']),
    dragRingColor: color('Drag Ring Color', '#6fc3ff', 'Color of the frame-dragging rings', undefined, ['dragRings', 'blackHoleSize']),
    fieldLineColor: color('Field Line Color', '#c79bff', 'Color of a star\'s magnetic field\'s lines', undefined, ['fieldLines', 'starSystem=neutron', 'blackHoleSize'])
  }),
  ...tinted('stars', {
    starsColorWarm: color('Warm Tint', '#ffd19e', 'Color of the warmest background stars', 'Star Warm Tint', ['starsBrightness', '!starTelescope', 'skyLight']),
    starsColorCool: color('Cool Tint', '#bfd9ff', 'Color of the coolest background stars', 'Star Cool Tint', ['starsBrightness', '!starTelescope', 'skyLight'])
  }),
  ...tinted('galaxy', {
    galaxyOld: color('Old Stars', '#fdf5e0', 'The bulge, the bar and the old disc', 'Galaxy Old Stars Color', ['galaxy']),
    galaxyYoung: color('Young Stars', '#b2c8ff', 'The hot stars born along the arms', 'Galaxy Young Stars Color', ['galaxy']),
    galaxyHydrogen: color('Hydrogen', '#ff6a72', 'Gas that glows round the hottest stars', 'Galaxy Hydrogen Color', ['galaxy', 'galaxyHydrogenLight'])
  }),
  ...tinted('galaxies', {
    meetOld: color('Old Stars', '#ffdca8', 'The bulges and the old discs', 'Galaxies Meet Old Stars Color', ['meet']),
    meetYoung: color('Young Stars', '#86aaff', 'The hot stars along the arms', 'Galaxies Meet Young Stars Color', ['meet']),
    meetHydrogen: color('Hydrogen', '#ff6a86', 'Gas that glows where stars are born', 'Galaxies Meet Hydrogen Color', ['meet', 'meetArms'])
  }),
  ...tinted('nebula', {
    nebulaHydrogen: color('Hydrogen', '#ff5468', 'Gas lit as far as a star shines', 'Nebula Hydrogen Color', ['nebula', 'nebulaLit', 'nebulaReach', 'skyLight']),
    nebulaOxygen: color('Oxygen', '#48d8c0', 'Gas that glows nearest the hot stars', 'Nebula Oxygen Color', ['nebula', 'nebulaLit', 'nebulaReach', 'skyLight']),
    nebulaStarlight: color('Starlight', '#a9c4ff', 'The stars inside and the dust they light', 'Nebula Starlight Color', ['nebula', 'skyLight'])
  }),
  ...tinted('web', {
    cosmicWebColor: color('Web Color', '#ffe6c8', 'Color of the cosmic web\'s galaxies', 'Cosmic Web Color', ['cosmicWeb', 'skyLight'])
  }),
  ...tinted('plasma', {
    plasmaColor: color('Wall Color', '#ff9a4a', 'The plasma at its wall', 'Plasma Wall Color', ['plasma', 'skyLight']),
    plasmaHotColor: color('Hot Color', '#fff2e0', 'The plasma where it is hottest', 'Plasma Hot Color', ['plasma', 'skyLight'])
  }),
  ...tinted('bloom', {
    bloomColor: color('Color', '#ffffff', 'Tint of the glow round bright things', 'Bloom Color', ['bloom'])
  }),
  ...tinted('grade', {
    gradeTint: color('Tint', '#ffffff', 'Color the frame\'s light is multiplied by', 'Grade Tint'),
    gradeShadows: color('Shadows', '#000000', 'Color that black is lifted to', 'Grade Shadows')
  })
} satisfies Record<string, SimulationColorSpec>

export type SimulationColorKey = keyof typeof SIMULATION_COLOR_SPECS

// A shape of the field, kept in the store as it is written: words, 'path:' and an SVG path's data, 'image:'
// and a picture's address or 'points:' and a file of places' ('' is the field; shape_spec.ts reads it). Edited in a text row
// (SettingShape), set through the agent API as that text and switched at a key's second along a film's
// track; the scene takes the places it is spread over from the table the page or a film makes of it
// (shape_table.ts, scene.setShape)
export interface SimulationShapeSpec {
  label: string
  // The shape the scene starts at ('' the field)
  default: string
  // In the row's context menu (at most 42 characters)
  hint: string
  // The category of the Settings panel its row stands in
  category: SettingsCategoryId
  // The settings it needs to act, read as a slider's gate is
  gate?: readonly string[]
}

// The full explanation of each is SIMULATION_SHAPE_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_SHAPE_SPECS = {
  shapeA: { label: 'Shape A', default: '', hint: 'Words, path:, image:, points: or empty', category: 'shape', gate: ['fieldEnabled', 'shape'] },
  shapeB: { label: 'Shape B', default: '', hint: 'The shape a morph goes to; empty = field', category: 'shape', gate: ['fieldEnabled', 'shape', 'shapeMorph'] }
} satisfies Record<string, SimulationShapeSpec>

export type SimulationShapeKey = keyof typeof SIMULATION_SHAPE_SPECS

// A list of bodies, kept in the store as its one text (star_system.ts: writeStarSystem), '' for none; set through the agent
// API and a film as that text or as the array itself, and switched at a key's second along a film's track
export interface SimulationSystemSpec {
  label: string
  // The name screen readers and an agent use, where the label leans on its section
  spokenName?: string
  default: string
  // In the row's context menu (at most 42 characters)
  hint: string
  // The category of the Settings panel it stands in
  category: SettingsCategoryId
  gate?: readonly string[]
}

// The full explanation of each is SIMULATION_SYSTEM_DESCRIPTIONS in setting_descriptions.ts, of a body's fields SYSTEM_FIELDS
export const SIMULATION_SYSTEM_SPECS = {
  starSystem: { label: 'Bodies', spokenName: 'Star System', default: '', hint: 'Stars, planets and moons on their orbits', category: 'star-system' }
} satisfies Record<string, SimulationSystemSpec>

export type SimulationSystemKey = keyof typeof SIMULATION_SYSTEM_SPECS

// A setting that is plain words (the title's): kept in the store as written, edited in a text row
// (SettingShape), set through the agent API as that text and switched at a key's second along a film's track
export interface SimulationTextSpec {
  label: string
  // The words the scene starts at
  default: string
  // In the row's context menu (at most 42 characters)
  hint: string
  // The most letters it holds
  maxLength: number
  // The category of the Settings panel its row stands in
  category: SettingsCategoryId
  // The settings it needs to act, read as a slider's gate is
  gate?: readonly string[]
}

// The full explanation of each is SIMULATION_TEXT_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_TEXT_SPECS = {
  titleText: { label: 'Words', default: 'Experience\nthe speed of light', hint: 'The title\'s words; Shift+Enter: new line', maxLength: TITLE_TEXT_MAX_LENGTH, category: 'title', gate: ['title'] }
} satisfies Record<string, SimulationTextSpec>

export type SimulationTextKey = keyof typeof SIMULATION_TEXT_SPECS

// The switches, each with the value the scene starts at: each takes true or false and cuts at a key's second.
// What each does is told under its key in SIMULATION_SWITCH_DESCRIPTIONS (setting_descriptions.ts)
export const SIMULATION_SWITCHES = {
  fieldEnabled: true, blackHoleFollowing: true, ringEnabled: true, ringFeedEnabled: true, lensingEnabled: true, fpsCounter: false, antialiasing: false,
  cameraTrails: true, settleField: true
} satisfies Record<string, boolean>
export type SimulationSwitchKey = keyof typeof SIMULATION_SWITCHES
export const SIMULATION_SWITCH_KEYS = Object.keys(SIMULATION_SWITCHES) as readonly SimulationSwitchKey[]

// The settings kept per device, so they are in no preset and no film: the frame rate's cap and its counter, how much
// finer than the screen the picture is drawn, whether it is smoothed, whether the camera's own motion draws tails, and
// whether the page waits for a newborn field to go through its past
export const DEVICE_SETTING_KEYS = ['frameRateCap', 'fpsCounter', 'renderScale', 'antialiasing', 'cameraTrails', 'settleField'] as const

// Render Scale's ends: 1, the screen's own pixels (a coarser picture would be a lighter mode for a weak device); 2, frame
// time and memory: four times the pixels, each pixel of the screen the mean of four
export const RENDER_SCALE_LEAST = 1
export const RENDER_SCALE_MOST = 2
export const RENDER_SCALE_STEP = 0.25

// The switches that hand a thing of the scene to the cursor: off in every film, which has none, and refused in a track or
// a script with what to move instead (INSTEAD_OF_CURSOR in agent_values.ts)
export const CURSOR_SETTING_KEYS = ['blackHoleFollowing'] as const

// The settings that are neither a spec's nor a switch, as describe tells them (the background's red tells its
// green and blue as well). What each is is told under its key in SIMULATION_PLAIN_DESCRIPTIONS
export const SIMULATION_PLAIN_KEYS = ['colorPalette', 'backgroundR', 'loops', 'frameRateCap', 'renderScale'] as const
export type SimulationPlainKey = typeof SIMULATION_PLAIN_KEYS[number]

// The name of each setting that has no spec above, as its row, the Changed list and a step taken back write it
export const PLAIN_SETTING_NAMES: Record<SimulationSwitchKey, string> & Record<string, string | undefined> = {
  fieldEnabled: 'Particle Field',
  blackHoleFollowing: 'Follow Pointer',
  ringEnabled: 'Photon Ring',
  ringFeedEnabled: 'Infall Light',
  lensingEnabled: 'Gravitational Lensing',
  fpsCounter: 'FPS Counter',
  antialiasing: 'Antialiasing',
  cameraTrails: 'Camera Trails',
  settleField: 'Settle Field First',
  colorPalette: 'Color Palette',
  background: 'Background Color',
  loops: 'Loops',
  frameRateCap: 'FPS Limit',
  renderScale: 'Render Scale'
}

// The category of each setting that has no spec above: the switches, the particles' palette, the background,
// the loops of the sliders, the frame rate's cap and the picture's scale
export const PLAIN_SETTING_CATEGORIES: Record<string, SettingsCategoryId> = {
  fieldEnabled: 'particles',
  colorPalette: 'particles',
  blackHoleFollowing: 'black-hole',
  ringEnabled: 'photon-ring',
  ringFeedEnabled: 'photon-ring',
  lensingEnabled: 'lensing',
  backgroundR: 'stars',
  backgroundG: 'stars',
  backgroundB: 'stars',
  loops: 'playback',
  frameRateCap: 'playback',
  fpsCounter: 'playback',
  renderScale: 'playback',
  antialiasing: 'playback',
  cameraTrails: 'playback',
  settleField: 'playback'
}

// The gate of each switch that has one, read as a slider's gate is
export const PLAIN_SETTING_GATES: Record<string, readonly string[]> = {
  // A star system's stars bend the light behind them with no hole there
  lensingEnabled: ['blackHoleSize|starSystem'],
  ringEnabled: ['blackHoleSize'],
  ringFeedEnabled: ['ringEnabled'],
  cameraTrails: ['fieldEnabled']
}
