// Every numeric simulation setting: its name, range, step, unit and hint, the category of the panel it stands
// in, and what is known of it (nature's value, the settings it needs, the mode it works in); and name, hint
// and category of every colour, shape and text setting. The Settings panel builds its rows from here, the
// agent API (scene_api.ts) validates settings with it and tells it through describe (describe_settings.ts);
// what each setting means, at length, is in setting_descriptions.ts, which only the agent API loads.
import { BASE_SPEED_MAX, BASE_SPEED_MIN, BASE_SPEED_STEP } from './base_speed'
import { HORIZON_SCALE_MAX } from './simulation_presets'
import { GRID_LINES_PER_SIDE } from './space_grid'
import { LATTICE_LINES_PER_SIDE } from './space_lattice'
import { FLOW_CAPACITY, FLOW_KEYS, FLOW_METRES_OFF, METRES_HIGHEST, METRES_LOWEST, type FlowColorKey, type FlowSharedKey, type FlowSliderKey } from './flows'
import { LONGEST_TRACE, MAX_ORBITERS } from './orbiters'
import { MAX_PHOTONS } from './photons'
import { FIELD_KINDS } from './sheet_marks'
import { TITLE_ENTRANCES, TITLE_EXITS, TITLE_FONT_NAMES, TITLE_TEXT_MAX_LENGTH } from './title_life'

// The categories of the Settings panel by id, in the rail's order (settings_categories.ts gives each its name,
// its icon and its state): the thing of the scene a setting changes, and the pane its row stands in
export const SETTINGS_CATEGORY_IDS = [
  'presets', 'playback', 'camera', 'three-d', 'particles', 'shape', 'lighting', 'black-hole', 'neutron-star', 'planet', 'companion',
  'photon-ring', 'lensing', 'orbiting-stars', 'flows', 'supernova', 'ringdown', 'title', 'space-grid', 'sheet-light', 'sheet-marks',
  'stars', 'nebula', 'web', 'plasma', 'bloom', 'grade', 'film'
] as const

export type SettingsCategoryId = typeof SETTINGS_CATEGORY_IDS[number]

// What a setting's number counts, told to an agent in these words. The list is closed, and a unit is written
// one way wherever a value is shown (UNIT_FORMATS): a new unit is a line here and a line there
export const SETTING_UNITS = {
  radii: 'radii of the black hole\'s shadow (Black Hole Size), 2.6 Schwarzschild radii each; a second hole\'s or a body\'s own where the hint says "its"',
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
  share: 'a share of one, shown as a percentage: 0.5 is 50%',
  percent: 'percent of what the hint names (the frame\'s short side, Field Depth): 50 is 50%',
  times: 'a multiple of a law or of what the hint names; where nature gives the law, 1 is the real thing',
  count: 'a whole number of things',
  stops: 'stops of exposure, each a doubling of the light',
  metres: 'a length in metres, as the power of ten it is',
  kelvin: 'kelvin',
  gauss: 'a magnetic field in gauss, as the power of ten it is',
  lightSpeeds: 'a share of the speed of light',
  em: 'ems of the title\'s type',
  cells: 'cells of the lattice',
  switch: 'a switch kept as a number, so it moves along a film\'s track: on from a half up',
  choice: 'the place of one of its options in their list',
  none: 'a bare number: a power, a curve, a ratio or an index'
} as const

export type SettingUnit = keyof typeof SETTING_UNITS

// The mode a setting works in where the other ignores it: the 3D view (the switch threeD) or the camera at rest
export type SettingMode = '3d' | 'flat'

export interface SimulationSettingSpec {
  label: string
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
  // min + (max - min) * p^curve, so a range spanning decades keeps room for its low end. Absent, the track is
  // even. Only the panel reads it: the value is the same number, on the same step, everywhere else
  curve?: number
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
  // The settings this one needs to act: while any entry of the list fails, changing it changes nothing. An
  // entry is a key that must be on (true, a number other than 0, text that is not empty), '!key' for one
  // that must be off, or 'a|b' for either (readGate)
  gate?: readonly string[]
  // The one mode it acts in; absent, it acts in both
  mode?: SettingMode
}

// A gate's entry as the keys either of which opens it, each with whether it must be on or off
export function readGate (entry: string) {
  return entry.split('|').map(name => name.startsWith('!') ? { key: name.slice(1), on: false } : { key: name, on: true })
}

// A number at so many digits, with no minus before a zero
function fix (value: number, digits: number) {
  const text = value.toFixed(digits)
  return Number(text) === 0 ? (0).toFixed(digits) : text
}

const whole = (value: number) => Math.round(value).toLocaleString('en-US')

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
  count: whole,
  // With the sign: each stop is a doubling of the light
  stops: (value, digits) => `${value > 0 ? '+' : ''}${fix(value, digits)} EV`,
  // Shown with a caret, and said in words (metresSaid)
  metres: (value, digits) => `10^${value.toFixed(digits)} m`,
  kelvin: (value, digits) => `${fix(value, digits)} K`,
  // Shown with a caret, and said in words (gaussSaid)
  gauss: (value, digits) => `10^${value.toFixed(digits)} G`,
  lightSpeeds: (value, digits) => `${fix(value, digits)} c`,
  em: (value, digits) => `${fix(value, digits)} em`,
  cells: (value, digits) => `${fix(value, digits)} cells`,
  switch: value => value >= 0.5 ? 'on' : 'off',
  choice: whole,
  none: fix
}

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
const pxPerFrame = measure('pxPerFrame')
const deg = measure('deg')
const degPerSecond = measure('degPerSecond')
const rad = measure('rad')
const radPerSecond = measure('radPerSecond')
// digits of the percentage: share(0) shows 0.5 as 50%, share(1) as 50.0%
const share = measure('share')
const percent = measure('percent')
const times = measure('times')
const kelvin = measure('kelvin')
const lightSpeeds = measure('lightSpeeds')
const em = measure('em')
const cells = measure('cells')
const plain = measure('none')
const count: Measure = ['count', 0]
const scene: Measure = ['scene', 0]
const stops: Measure = ['stops', 2]
const metres: Measure = ['metres', 2]
const gauss: Measure = ['gauss', 1]
const onOff: Measure = ['switch', 0]

// A spec before its category, which the run it is written in gives it (within)
type SpecDraft = Omit<SimulationSettingSpec, 'category'>

// What is known of a setting beside its range: the fields of the same names, and the words a value is shown
// as in place of its number (undefined where the number stands)
interface SpecFacts {
  real?: number | 'none'
  gate?: readonly string[]
  mode?: SettingMode
  words?: (value: number) => string | undefined
}

// The full explanation of each is SIMULATION_SETTING_DESCRIPTIONS in setting_descriptions.ts
function spec (label: string, min: number, max: number, step: number, [unit, digits]: Measure, hint: string, { words, ...facts }: SpecFacts = {}): SpecDraft {
  const shown = UNIT_FORMATS[unit]
  const format = words ? (value: number) => words(value) ?? shown(value, digits) : (value: number) => shown(value, digits)
  return { label, min, max, step, unit, digits, format, hint, ...facts }
}

// A choice between named options, kept as the place of the chosen one in the list
const choice = (label: string, options: readonly string[], hint: string, facts: Omit<SpecFacts, 'words'> = {}): SpecDraft =>
  ({ label, min: 0, max: options.length - 1, step: 1, unit: 'choice', digits: 0, format: value => options[Math.round(value)] ?? options[0], hint, options, ...facts })

// Gives a spec the name screen readers use; it contains the visible label, so voice control finds it too
const spoken = (setting: SpecDraft, spokenName: string): SpecDraft => ({ ...setting, spokenName })

// Gives a spec the panel's curve (SimulationSettingSpec.curve), for a range of an order of magnitude or more
const curved = (setting: SpecDraft, curve: number): SpecDraft => ({ ...setting, curve })

// Gives a spec the words a screen reader says its value in (SimulationSettingSpec.speak)
const said = (setting: SpecDraft, speak: (value: number) => string): SpecDraft => ({ ...setting, speak })

// Gives a run of specs the category of the panel their rows stand in
const within = <Key extends string>(category: SettingsCategoryId, specs: Record<Key, SpecDraft>) =>
  Object.fromEntries(Object.entries<SpecDraft>(specs).map(([key, draft]) => [key, { ...draft, category }])) as Record<Key, SimulationSettingSpec>

// A length given as the power of ten of metres it is, said in words
const metresSaid = (value: number) => `10 to the ${+value.toFixed(2)} metres`
const gaussSaid = (value: number) => `10 to the ${+value.toFixed(1)} gauss`
const flowMetresOff = (value: number) => value <= FLOW_METRES_OFF ? 'off' : undefined
const flowMetresSaid = (value: number) => flowMetresOff(value) ?? metresSaid(value)
// Base Speed's way: toward the camera, away, or a share of either
const direction = (value: number) => value === 1 ? 'toward you' : value === -1 ? 'away' : undefined

// A gate on spin is 'blackHoleSpin|companionSize': the scene's spin is the main hole's, a second hole's and
// what their merger leaves, so a hole set to no spin still turns once a pair has merged

// A flow's own switch, and any of them: what the settings every flow shares need
const anyFlow = FLOW_KEYS.map(keys => keys.brightness).join('|')

// The settings of the flows (flows.ts): the same ones for each slot, told once. Each but its brightness acts
// while that brightness is above 0
const FLOW_SPECS = Object.fromEntries(FLOW_KEYS.flatMap(keys => {
  const name = `Flow ${keys.slot}`
  const own = [keys.brightness]
  return [
    [keys.brightness, spec(name, 0, 6, 0.01, times(2), 'Matter sent round the hole; 0 = off')],
    [keys.count, curved(spoken(spec('Count', 0, FLOW_CAPACITY, 100, count, 'How many particles the flow holds', { gate: own }), `${name} Count`), 2)],
    [keys.from, curved(spoken(spec('From', 0.2, 200, 0.1, radii(1), 'Radius matter appears at, in hole radii', { gate: own }), `${name} From`), 3)],
    [keys.to, curved(spoken(spec('To', 0, 200, 0.1, radii(1), 'Radius it leaves at; same as From = ring', { gate: own }), `${name} To`), 3)],
    [keys.spread, curved(spoken(spec('Spread', 0, 200, 0.1, radii(1), 'Width of the band it starts in, in radii', { gate: own }), `${name} Spread`), 3)],
    [keys.swirl, spoken(spec('Swirl', -5, 5, 0.01, perSecond(2), 'Turns a second at one radius; sign = way', { gate: own }), `${name} Swirl`)],
    [keys.life, curved(spoken(spec('Life', 0.2, 120, 0.1, seconds(1), 'Seconds a particle takes from From to To', { gate: own }), `${name} Life`), 3)],
    [keys.trail, curved(spoken(spec('Trail', 0, 10, 0.01, seconds(2), 'Seconds of path drawn behind a particle', { gate: own }), `${name} Trail`), 2)],
    [keys.size, curved(spoken(spec('Size', 0.3, 20, 0.1, px(1), 'Width of a stroke of the flow', { gate: own }), `${name} Size`), 2)],
    [keys.pair, spoken(spec('Around', -1, 1, 0.01, plain(2), 'It circles: -1 main, 0 centre, 1 second', { gate: [...own, 'companionSize'] }), `${name} Around`)],
    [keys.tilt, spoken(spec('Tilt', 0, 180, 1, deg(0), 'Tips it out of the equator; 90° = polar', { gate: own }), `${name} Tilt`)],
    [keys.node, spoken(spec('Node', -180, 180, 1, deg(0), 'Side that tips up; 0° = right', { gate: [...own, keys.tilt] }), `${name} Node`)],
    [keys.thick, spoken(spec('Thickness', 0, 0.5, 0.01, share(0), 'Disc\'s half height, share of radius', { gate: own }), `${name} Thickness`)],
    [keys.fall, spoken(spec('Fall Power', 0.25, 4, 0.05, plain(2), 'Power of the radius that runs evenly', { gate: own }), `${name} Fall Power`)],
    [keys.falloff, spoken(spec('Turn Falloff', 0, 3, 0.05, plain(2), 'Turn rate falls as radius to -this', { real: 1.5, gate: own }), `${name} Turn Falloff`)],
    [keys.face, spoken(spec('Face Camera', 0, 1, 0.01, share(0), 'Turns it to face the camera; 0 = equator', { gate: own }), `${name} Face Camera`)],
    [keys.flare, spoken(spec('Flare', -1, 3, 0.05, plain(2), 'Height grows as radius^this; 1 = even', { gate: own }), `${name} Flare`)],
    [keys.bell, spoken(spec('Bell', 0, 1, 0.01, share(0), 'Heights crowd the middle; 0 = to the edge', { gate: own }), `${name} Bell`)],
    [keys.arms, spoken(spec('Arms', 0, 8, 1, count, 'Spiral arms it is born on; 0 = none', { gate: own }), `${name} Arms`)],
    [keys.armWidth, spoken(spec('Arm Width', 0, 1, 0.01, share(0), 'Arm\'s share of the gap between arms', { gate: [...own, keys.arms] }), `${name} Arm Width`)],
    [keys.armPitch, spoken(spec('Arm Pitch', 2, 90, 0.5, deg(1), 'Arms\' angle to the circle; 90 = spokes', { gate: [...own, keys.arms] }), `${name} Arm Pitch`)],
    [keys.metres, said(spoken(spec('Metres', METRES_LOWEST, METRES_HIGHEST, 0.01, metres, 'One radius in metres; off at the lowest', { gate: own, words: flowMetresOff }), `${name} Metres`), flowMetresSaid)]
  ]
})) as Record<FlowSliderKey, SpecDraft>

// The settings all three flows share (flows.ts), but the light they leave in the photon ring, which is the
// ring's
const FLOW_SHARED_SPECS: Record<Exclude<FlowSharedKey, 'flowRingFeed' | 'flowRingFlicker'>, SpecDraft> = {
  flowPairPlane: spoken(spec('Pair Plane', 0, 1, 0.01, share(0), 'Round a pair: lie in its orbit\'s plane', { gate: [anyFlow, 'companionSize'] }), 'Flow Pair Plane'),
  flowLiftPower: spoken(spec('Height Power', 0, 4, 0.05, plain(2), 'Higher: more particles near the middle', { gate: [anyFlow] }), 'Flow Height Power'),
  flowPhaseSpread: spoken(spec('Phase Spread', 0, 1, 0.01, share(0), 'Share of a turn orbit tips are spread on', { gate: [anyFlow] }), 'Flow Phase Spread'),
  flowLiftRenew: spoken(spec('Redraw Each Life', 0, 1, 1, onOff, 'On: a new height and phase each life', { gate: [anyFlow] }), 'Flow Redraw Each Life'),
  flowFadeIn: spoken(spec('Fade In', 0, 0.5, 0.01, share(0), 'Share of a life a particle takes to appear', { gate: [anyFlow] }), 'Flow Fade In'),
  flowFadeOut: spoken(spec('Fade Out', 0, 0.5, 0.01, share(0), 'Share of a life it takes to leave', { gate: [anyFlow] }), 'Flow Fade Out'),
  flowDimmest: spoken(spec('Dimmest', 0, 1, 0.01, share(0), 'Least brightness a particle has; 1 = even', { gate: [anyFlow] }), 'Flow Dimmest'),
  flowTrailFade: spoken(spec('Trail Fade', 0, 6, 0.05, plain(2), 'Higher: trails fade sooner behind', { gate: [anyFlow] }), 'Flow Trail Fade'),
  flowNearFade: spoken(spec('Near Fade', 0.01, 2, 0.01, share(0), 'Fades nearer than this of hole\'s dist', { gate: [anyFlow] }), 'Flow Near Fade'),
  flowNearGone: spoken(spec('Near Gone', 0.01, 1, 0.01, share(0), 'Gone nearer than this of hole\'s dist', { gate: [anyFlow] }), 'Flow Near Gone'),
  flowSeed: spoken(spec('Seed', 0, 999, 1, plain(0), 'Which set of particles; 0 = the usual one', { gate: [anyFlow] }), 'Flow Seed'),
  flowGravity: spoken(spec('Gravity Pace', 0, 1, 0.01, share(0), 'Share of the pace gravity sets; 0 = Swirl', { real: 1, gate: [anyFlow] }), 'Flow Gravity Pace'),
  flowArmTurn: spoken(spec('Arm Turn', -180, 180, 1, deg(0), 'Where the first spiral arm starts', { gate: [anyFlow] }), 'Flow Arm Turn')
}

// A category at a time, in the rail's order: the run a spec is written in is the pane its row stands in
export const SIMULATION_SETTING_SPECS = {
  ...within('camera', {
    frameMetres: said(spoken(spec('Frame Size', METRES_LOWEST, METRES_HIGHEST, 0.001, metres, 'Frame\'s short side, in metres'), 'Frame Size in Metres'), metresSaid),
    cameraZoom: curved(spoken(spec('Zoom', 0.5, 32, 0.05, times(2), 'Above 1 = closer · below 1 = wider'), 'Camera Zoom'), 3),
    cameraX: spoken(spec('Pan X', -60, 60, 0.1, radii(1), 'Camera right of the hole, in radii'), 'Camera Pan X'),
    cameraY: spoken(spec('Pan Y', -60, 60, 0.1, radii(1), 'Camera above the hole, in radii'), 'Camera Pan Y'),
    cameraPair: spoken(spec('Pan in Pair', -1, 1, 0.01, share(0), '-100% main · 0 centre · 100% second', { gate: ['companionSize'] }), 'Camera Pan in a Pair'),
    cameraCutZoom: curved(spoken(spec('Cut at Zoom', 0, 4, 0.01, share(0), 'Zoom jump in a frame that cuts the trails'), 'Camera Cut at Zoom'), 3),
    cameraCutShift: curved(spoken(spec('Cut at Move', 0, 4000, 5, px(0), 'Pan jump in a frame that cuts the trails'), 'Camera Cut at Move'), 3),
    cameraCutTurn: spoken(spec('Cut at Turn', 0, 3.15, 0.01, rad(2), '3D: turn in a frame that cuts the trails', { mode: '3d' }), 'Camera Cut at Turn')
  }),
  ...within('three-d', {
    cameraYaw: spoken(spec('Orbit Angle', -180, 180, 1, deg(0), 'Around the hole; drag or arrows turn it', { mode: '3d' }), 'Camera Orbit Angle'),
    cameraPitch: spoken(spec('Elevation', -89, 89, 1, deg(0), 'Higher: seen more from above', { mode: '3d' }), 'Camera Elevation'),
    cameraSpin: spoken(spec('Auto Orbit', -60, 60, 1, degPerSecond(0), 'Camera circles the hole; 0 = still', { mode: '3d' }), 'Camera Auto Orbit'),
    cameraFloat: spoken(spec('Hand Float', 0, 3, 0.05, deg(2), 'Camera sways as if held by hand', { mode: '3d' }), 'Camera Hand Float'),
    cameraBank: spoken(spec('Bank', 0, 0.5, 0.01, plain(2), 'Lean, degrees per °/s of its swing', { mode: '3d' }), 'Camera Bank'),
    cameraFloatRate: curved(spoken(spec('Float Pace', 0, 5, 0.05, times(2), 'How fast the hand sways; 1 = a slow hand', { gate: ['cameraFloat'], mode: '3d' }), 'Camera Hand Float Pace'), 2),
    cameraBankLag: curved(spoken(spec('Bank Lag', 0, 3, 0.05, seconds(2), 'Seconds the lean trails the swing by', { gate: ['cameraBank'], mode: '3d' }), 'Camera Bank Lag'), 2),
    cameraBankMax: curved(spoken(spec('Bank Limit', 0, 360, 1, degPerSecond(0), 'Fastest swing the camera leans into', { gate: ['cameraBank'], mode: '3d' }), 'Camera Bank Limit'), 2),
    cameraRoll: spoken(spec('Roll', -180, 180, 1, deg(0), 'Tilt of the picture; + = anticlockwise', { mode: '3d' }), 'Camera Roll'),
    cameraLookYaw: spoken(spec('Look Aside', -180, 180, 1, deg(0), 'Camera looks right of the hole; − = left', { mode: '3d' }), 'Camera Look Aside'),
    cameraLookPitch: spoken(spec('Look Up', -89, 89, 1, deg(0), 'Camera looks above the hole; − = below', { mode: '3d' }), 'Camera Look Up'),
    cameraMoveRight: spoken(spec('Move Right', -100, 100, 0.1, radii(1), 'Camera moves right, in hole radii', { mode: '3d' }), 'Camera Move Right'),
    cameraMoveUp: spoken(spec('Move Up', -100, 100, 0.1, radii(1), 'Camera moves up, in hole radii', { mode: '3d' }), 'Camera Move Up'),
    cameraMoveIn: spoken(spec('Move In', -100, 100, 0.1, radii(1), 'Camera moves toward the hole, in radii', { mode: '3d' }), 'Camera Move In'),
    threeDEndFade: spoken(spec('Column Ends', 0, 0.5, 0.01, share(0), 'Fade at the column\'s ends, % of depth', { mode: '3d' }), '3D Column End Fade')
  }),
  ...within('particles', {
    numParticles: curved(spoken(spec('Count', 500, 200000, 500, count, 'How many particles fly at once', { gate: ['fieldEnabled'] }), 'Particle Count'), 3),
    farZ: curved(spec('Field Depth', 500, 50000, 500, scene, 'How deep the field reaches, in scene units'), 3),
    baseSpeed: curved(spec('Base Speed', BASE_SPEED_MIN, BASE_SPEED_MAX, BASE_SPEED_STEP, perFrame(2), 'How fast the field flies'), 3),
    flightDirection: spoken(spec('Direction', -1, 1, 0.01, share(0), 'Way it flies: 1 toward you, -1 away', { words: direction }), 'Flight Direction'),
    scaleFlight: curved(spec('Scale Flight', 0, 20, 0.05, times(2), 'Flies as fast as Frame Size moves; 0 = off'), 2),
    scrollSpeedStep: curved(spec('Scroll Speed Step', 0, 10, 0.1, perFrame(1), 'Speed change per wheel notch; 0 = off'), 2),
    speedVariance: curved(spec('Speed Variance', 0, 3, 0.05, plain(2), 'Spread of speeds between particles'), 2),
    trailIntensity: curved(spec('Trail Fade', 0, 1, 0.01, share(0), 'Higher: shorter trails'), 2),
    particleSize: curved(spoken(spec('Size', 0.3, 50, 0.1, px(1), 'Width of the nearest particles'), 'Particle Size'), 3),
    particleSizeMin: curved(spoken(spec('Min Size', 0, 50, 0.05, px(2), 'Width of the farthest particles'), 'Particle Min Size'), 3),
    particleSizeSpread: spoken(spec('Size Spread', 0, 2, 0.01, plain(2), 'How much the particles differ in width'), 'Particle Size Spread'),
    spawnRadius: curved(spec('Spawn Radius', 50, 5000, 50, scene, 'Birth disc radius, in scene units'), 3),
    fieldAtHole: spec('Field at Hole', 0, 1, 0.01, share(0), 'Field centred on the hole; 0 = the frame'),
    expansion: spec('Expansion', -1, 1, 0.01, perSecond(2), 'Share of its size space grows a second'),
    expansionRedshift: spec('Far Redshift', 0, 10, 0.05, plain(2), 'Redshift z at the far end of the field', { gate: ['expansion'] }),
    magnet: curved(spec('Magnetic Field', 0, 100, 0.5, times(1), 'How hard the field holds gas to its lines'), 2),
    magnetReach: curved(spec('Field Reach', 0.5, 10, 0.05, radii(2), 'How far out the field stands, hole radii', { gate: ['magnet'] }), 2),
    magnetLever: spec('Field Lever', 1, 10, 0.1, times(1), 'Higher: faster jets', { gate: ['magnet'] }),
    magnetShape: spec('Field Shape', 0.25, 1.5, 0.05, plain(2), 'Higher: narrower jets', { gate: ['magnet'] }),
    magnetHeight: curved(spec('Field Height', 0, 0.5, 0.005, share(1), 'Lower: more of the disc goes to the jets', { gate: ['magnet'] }), 2),
    jetLength: spec('Jet Length', 2, 200, 1, radii(0), 'How far a jet flies, in hole radii', { gate: ['magnet'] }),
    fieldOrbit: spec('Orbit Birth', 0, 1, 0.01, share(0), 'Share of particles born in orbit', { gate: ['gravityStrength', 'blackHoleSize'] }),
    fieldOrbitRadius: curved(spec('Orbit Radius', 1, 40, 0.1, radii(1), 'Middle of the orbit band, in hole radii'), 2),
    fieldOrbitSpread: curved(spec('Orbit Spread', 0, 40, 0.1, radii(1), 'Width of the orbit band, in hole radii'), 2),
    fieldOrbitThick: spec('Orbit Thickness', 0, 1, 0.01, share(0), 'Height off the equator, share of radius', { gate: ['fieldOrbit'] }),
    fieldOrbitScatter: spec('Orbit Scatter', 0, 0.5, 0.01, share(0), 'Spread of speeds round a circular orbit', { gate: ['fieldOrbit|gridRide'] }),
    fieldOrbitSecond: spec('Around Second', 0, 1, 0.01, share(0), 'Share of orbit matter round the 2nd hole', { gate: ['fieldOrbit', 'companionSize'] }),
    fieldViscosity: curved(spec('Viscosity', 0, 0.2, 0.001, share(1), 'Higher: orbit matter spirals in sooner'), 2),
    fieldCollisions: curved(spec('Collisions', 0, 10, 0.01, times(2), 'Higher: orbit matter flows as one gas'), 2),
    fieldPressure: spec('Pressure', 0, 1, 0.01, share(0), 'Higher: orbit gas pushes itself apart'),
    fieldOrbitHeat: spec('Orbit Heat', 0, 1, 0.01, share(0), 'Outer orbits redder, dimmer; 100% = real', { real: 1 })
  }),
  ...within('shape', {
    shape: spec('Shape', 0, 1, 0.01, share(0), 'Gathers its share of the field; 0 = none', { gate: ['fieldEnabled', 'shapeA|shapeB'] }),
    shapeShare: spoken(spec('Share', 0, 1, 0.01, share(0), 'Share of the field round it it takes', { gate: ['shape'] }), 'Shape Share'),
    shapeReach: curved(spoken(spec('Reach', 0.02, 4, 0.01, share(0), 'How far round it particles are taken from', { gate: ['shape'] }), 'Shape Reach'), 2),
    shapeMorph: spoken(spec('Morph', 0, 1, 0.01, share(0), 'From shape A (0%) to shape B (100%)', { gate: ['shape'] }), 'Shape Morph'),
    shapeStagger: spoken(spec('Stagger', 0, 1, 0.01, share(0), 'Higher: particles leave one after another', { gate: ['shape'] }), 'Shape Stagger'),
    shapeShuffle: spoken(spec('Shuffle', 0, 1, 0.01, share(0), 'Higher: a morph swarms; lower: melts', { gate: ['shape'] }), 'Shape Shuffle'),
    shapeX: spoken(spec('Across', 0, 1, 0.005, share(1), 'Middle across the frame; 50% = centre', { gate: ['shape'] }), 'Shape Across'),
    shapeY: spoken(spec('Down', 0, 1, 0.005, share(1), 'Middle down the frame; 50% = centre', { gate: ['shape'] }), 'Shape Down'),
    shapeSize: curved(spoken(spec('Size', 0.02, 3, 0.005, share(1), 'Its height as a share of the frame\'s', { gate: ['shape'] }), 'Shape Size'), 2),
    shapeTurn: spoken(spec('Turn', -180, 180, 0.5, deg(1), 'Turns it on the screen; + = clockwise', { gate: ['shape'] }), 'Shape Turn'),
    shapeGather: curved(spoken(spec('Gather', 0.05, 20, 0.05, seconds(2), 'Seconds a particle takes to settle', { gate: ['shape'] }), 'Shape Gather'), 2),
    shapeBounce: spoken(spec('Bounce', 0, 0.95, 0.01, share(0), 'How far particles run past their place', { gate: ['shape'] }), 'Shape Bounce'),
    shapeCore: curved(spoken(spec('Core', 0.02, 3, 0.01, share(0), 'Lower: farther particles fall in later', { gate: ['shape'] }), 'Shape Core'), 2),
    shapeSpread: curved(spoken(spec('Spread', 0, 0.3, 0.001, share(1), 'Scatter round each place, of its height', { gate: ['shape'] }), 'Shape Spread'), 2),
    shapeStir: curved(spoken(spec('Stir', 0, 0.1, 0.001, share(1), 'Circle each particle runs, of its height', { gate: ['shape'] }), 'Shape Stir'), 2),
    shapeStirRate: curved(spoken(spec('Stir Rate', 0, 10, 0.05, perSecond(2), 'Turns a second; higher: a brighter shape', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Rate'), 2),
    shapeStirSpread: spoken(spec('Stir Spread', 0, 1, 0.01, share(0), 'How unlike one another the circles are', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Spread'),
    shapeStirRateSpread: spoken(spec('Rate Spread', 0, 1, 0.01, share(0), 'How unlike one another their paces are', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Rate Spread'),
    shapeStirClockwise: spoken(spec('Clockwise', 0, 1, 0.01, share(0), 'Share circling clockwise; 50% = mixed', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Clockwise'),
    shapeDepth: spoken(spec('Depth', 0.1, 3, 0.01, times(2), 'Nearer at lower; 1 = at the hole\'s depth', { gate: ['shape'] }), 'Shape Depth'),
    shapeFace: spoken(spec('Face Camera', 0, 1, 0.01, share(0), '3D: turns it to face the camera', { gate: ['shape'], mode: '3d' }), 'Shape Face Camera')
  }),
  ...within('lighting', {
    baseBrightness: curved(spec('Base Brightness', 0, 10, 0.1, times(1), 'Multiplies every particle\'s brightness'), 2),
    speedGlow: curved(spec('Speed Glow', 0, 20, 0.05, plain(2), 'Higher: only fast particles glow'), 2),
    speedGlowKnee: curved(spoken(spec('Glow Knee', 0.01, 20, 0.01, pxPerFrame(2), 'Speed the brightness curve bends at'), 'Speed Glow Knee'), 3),
    gravityRedshift: curved(spoken(spec('Redshift', 0, 3, 0.01, times(2), 'Light lost leaving the well; 1 = nature', { real: 1 }), 'Gravitational Redshift'), 2),
    particleDoppler: spoken(spec('Doppler', 0, 3, 0.01, times(2), 'Light shifted by its speed; 1 = nature', { real: 1 }), 'Particle Doppler'),
    particleBeam: spoken(spec('Beaming', 0, 6, 0.05, plain(2), 'Brightness as this power of the shift', { real: 4 }), 'Particle Beaming'),
    particleDopplerTint: spoken(spec('Doppler Tint', 0, 4, 0.05, times(2), 'Colour turned per doubling of the shift'), 'Particle Doppler Tint'),
    particleLightSpread: curved(spoken(spec('Light Spread', 0, 3, 0.01, plain(2), 'How much the particles differ in light'), 'Particle Light Spread'), 2),
    depthFade: spec('Depth Fade', -3, 6, 0.05, plain(2), 'Higher: far particles fade more'),
    minOpacity: spec('Min Opacity', 0, 1, 0.01, share(0), 'Floor for far, faint particles'),
    maxOpacity: spec('Max Opacity', 0, 1, 0.01, share(0), 'Ceiling for near, bright particles'),
    pulseIntensity: curved(spec('Pulse Intensity', 0, 10, 0.05, plain(2), 'Strength of the brightness pulse'), 2),
    pulseSpeedMultiplier: curved(spec('Pulse Speed', 0, 40, 0.1, times(1), 'Pulse rate; 0 = no pulse'), 2),
    flightTintGradient: curved(spec('Flight Tint Gradient', 0, 10, 0.05, plain(2), 'Higher: red begins nearer the centre'), 2),
    flightTintLimit: spec('Flight Tint Limit', 0, 1, 0.01, share(0), 'Most of a color the tint replaces'),
    flightTintFrom: curved(spec('Flight Tint From', 0, 200, 0.1, perFrame(1), 'Flight speed where the tint begins'), 3),
    flightTintFull: curved(spec('Flight Tint Full', 0, 200, 0.1, perFrame(1), 'Flight speed where the tint is whole'), 3)
  }),
  ...within('black-hole', {
    blackHoleSize: curved(spoken(spec('Size', 0, 60, 0.1, percent(1), 'Shadow radius, % of short side; 0 = none'), 'Black Hole Size'), 2),
    horizonScale: curved(spec('Event Horizon', 0, HORIZON_SCALE_MAX, 0.05, times(2), 'Radius of no return; 1 = real, 0 = none', { real: 1 }), 3),
    blackHoleSpin: spoken(spec('Spin', 0, 0.998, 0.002, plain(3), 'How fast the hole turns; 0 = not at all'), 'Black Hole Spin'),
    spinTilt: spec('Spin Tilt', 0, 180, 1, deg(0), '0° = axis at you · 90° = seen side-on'),
    spinAxis: spec('Spin Axis', -180, 180, 1, deg(0), 'Axis direction on screen; 0° = up'),
    frameDrag: curved(spec('Frame Drag', 0, 40, 0.1, times(1), 'How hard spin swirls particles; 1 = real', { real: 1, gate: ['blackHoleSpin|companionSize', 'gravityStrength', 'gravityReach'] }), 2),
    frameDragFalloff: spec('Drag Falloff', 0, 3, 0.05, plain(2), 'Extra powers the drag fades by; 0 = real', { real: 0 }),
    // Gravity has no edge; from about 200 radii the wake behind the hole stops changing, so the top is nature's
    gravityReach: curved(spec('Gravity Reach', 0, 200, 0.5, radii(1), 'How far gravity reaches, in hole radii', { real: 200 }), 3),
    blackHoleDepth: spoken(spec('Depth', 0, 100, 1, percent(0), 'Where the hole sits, % of Field Depth'), 'Black Hole Depth'),
    gravityStrength: spec('Gravity', -20, 50, 0.5, times(1), 'Pull, × the stars\' gravity; below 0 pushes', { real: 1 }),
    gravityFalloff: spec('Pull Falloff', 0, 4, 0.05, plain(2), 'Power the pull fades by; 2 = Newton', { real: 2, gate: ['gravityStrength', 'gravityReach'] }),
    orbitalStrength: spec('Orbital Force', -1000, 1000, 5, plain(0), 'Swirl around the hole; sign sets direction', { real: 0, gate: ['gravityStrength'] }),
    orbitalSpinFollow: spec('Swirl Follows Spin', 0, 1, 0.01, share(0), 'Swirl turns about the spin\'s axis'),
    orbitalSpinFollowCurve: spec('Follow Curve', 0, 4, 0.05, plain(2), 'Higher: only fast spins turn the swirl', { gate: ['orbitalSpinFollow'] }),
    gravityInertia: spec('Inertia', 0, 1, 0.01, share(0), 'Speed kept from gravity; 100% = real', { real: 1, gate: ['gravityStrength', 'gravityReach'] }),
    gravityRelativity: spec('Relativity', 0, 1, 0.01, share(0), 'Relativity\'s term in orbits; 100% = real', { real: 1 }),
    gravityFarClock: spec('Far Clock', 0, 1, 0.01, share(0), 'Time as a far camera sees it; 100% = real', { real: 1 }),
    followFrequency: curved(spec('Follow Stiffness', 0.1, 60, 0.1, radPerSecond(1), 'Lower: the hole trails the cursor more'), 2),
    followDamping: spec('Follow Damping', 0.05, 3, 0.05, plain(2), 'Below 1: the hole swings past its place'),
    blackHoleX: spec('Position X', 0, 1, 0.01, share(0), 'Anchor, left to right; turns Follow off'),
    blackHoleY: spec('Position Y', 0, 1, 0.01, share(0), 'Anchor, top to bottom; turns Follow off'),
    whiteHole: spoken(spec('White Hole', 0, 1, 0.01, share(0), 'Shadow lit as a white hole; 0 = black'), 'White Hole Share'),
    blackHoleFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its size the hole has grown to'), 'Black Hole Formed'),
    threeDNearest: curved(spoken(spec('Nearest Pivot', 0.01, 1, 0.01, share(0), 'Nearest the hole may sit, % of depth'), 'Black Hole Nearest Pivot'), 2),
    threeDFrontDepth: curved(spoken(spec('Front Depth', 0, 20, 0.1, radii(1), 'Depth the lens takes over, in hole radii'), 'Front Layer Depth'), 2),
    threeDFrontCurve: curved(spoken(spec('Front Curve', 0.2, 5, 0.05, plain(2), 'Higher: the lens takes the band later', { real: 1, gate: ['threeDFrontDepth'] }), 'Front Layer Curve'), 2),
    threeDFrontLetGo: spoken(spec('Front Let Go', 1.05, 6, 0.05, times(2), 'Higher: the reach fades out slower', { gate: ['companionSize|threeDImage'] }), 'Front Layer Let Go'),
    threeDFrontAdd: spoken(spec('Front Add', 0, 1, 0.01, share(0), 'Light in front added, not the brighter'), 'Front Layer Add'),
    threeDFrontWaves: spoken(spec('Front Waves', 0, 1, 0.01, share(0), 'Waves move what is in front too', { real: 1 }), 'Front Layer Waves')
  }),
  ...within('neutron-star', {
    neutronStar: spoken(spec('Neutron Star', 0, 2, 0.01, share(0), 'Star drawn in the hole\'s stead; 0 = none'), 'Neutron Star'),
    neutronHeat: curved(spoken(spec('Pole Heat', 1000, 10000000, 1000, kelvin(0), 'Heat at its magnetic poles', { gate: ['neutronStar'] }), 'Neutron Star Pole Heat'), 3),
    neutronCaps: spoken(spec('Cap Contrast', 1, 10, 0.05, times(2), 'Poles over equator in heat; 1 = even', { gate: ['neutronStar'] }), 'Neutron Star Cap Contrast'),
    neutronTilt: spoken(spec('Magnetic Tilt', 0, 180, 1, deg(0), 'Magnetic axis from the spin axis', { gate: ['neutronStar'] }), 'Neutron Star Magnetic Tilt'),
    neutronSpot: curved(spoken(spec('Hot Spot', 0, 30000000, 10000, kelvin(0), 'Heat of a spot at its north pole; 0 = none', { gate: ['neutronStar'] }), 'Neutron Star Hot Spot'), 3),
    neutronSpotSize: spoken(spec('Spot Size', 1, 90, 0.5, deg(1), 'The hot spot\'s radius round the pole', { gate: ['neutronStar', 'neutronSpot'] }), 'Neutron Star Spot Size'),
    neutronField: said(spoken(spec('Dipole Field', 8, 16, 0.1, gauss, 'Field at its magnetic poles', { gate: ['neutronStar', 'neutronLoopLight', 'neutronTwist'] }), 'Neutron Star Dipole Field'), gaussSaid),
    neutronTwist: spoken(spec('Field Twist', 0, 2.5, 0.01, rad(2), 'A magnetar\'s twist of its loops; 0 = none', { real: 0, gate: ['neutronStar', 'fieldLines|neutronLoopLight'] }), 'Neutron Star Field Twist'),
    neutronLoopLight: spoken(spec('Loop Light', 0, 3, 0.01, times(2), 'Twisted loops\' faint light; 0 = none', { real: 'none', gate: ['neutronStar', 'neutronTwist'] }), 'Neutron Star Loop Light'),
    neutronLoopWidth: curved(spoken(spec('Loop Width', 2, 60, 0.5, px(1), 'Width of the loops\' light', { gate: ['neutronStar', 'neutronTwist', 'neutronLoopLight'] }), 'Neutron Star Loop Width'), 2),
    neutronTurn: spoken(spec('Star Turn', -2, 2, 0.01, perSecond(2), 'Turns a second about its axis; sign: way', { gate: ['neutronStar'] }), 'Neutron Star Turn'),
    neutronBend: spoken(spec('Surface Bend', 0, 1, 0.01, share(0), 'Its gravity bends, reddens its light', { real: 1, gate: ['neutronStar'] }), 'Neutron Star Surface Bend'),
    neutronShade: spoken(spec('Limb Darkening', 0, 1, 0.01, share(0), 'Dimmer toward the rim; 60% = real', { real: 0.6, gate: ['neutronStar'] }), 'Neutron Star Limb Darkening'),
    neutronDoppler: spoken(spec('Turn Doppler', 0, 3, 0.05, times(2), 'Shift by its spin\'s turn; 1 = real', { real: 1, gate: ['neutronStar', 'blackHoleSpin|companionSize'] }), 'Neutron Star Turn Doppler'),
    neutronVeinLight: spoken(spec('Vein Light', 0, 4, 0.05, times(2), 'Veins of plasma, a show; 0 = none', { real: 0, gate: ['neutronStar'] }), 'Neutron Star Vein Light'),
    neutronVeins: spoken(spec('Veins', 0.5, 12, 0.1, plain(1), 'Veins across the star; higher: finer', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Veins'),
    neutronVeinSharp: spoken(spec('Vein Thinness', 1, 30, 0.5, plain(1), 'Higher: thinner, sharper veins', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Vein Thinness'),
    neutronWarp: spoken(spec('Vein Wander', 0, 3, 0.05, plain(2), 'Higher: veins branch and wander more', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Vein Wander'),
    neutronLayers: spoken(spec('Vein Layers', 1, 6, 1, count, 'Layers of veins; higher: finer branches', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Vein Layers'),
    neutronBranch: spoken(spec('Branching', 0, 6, 0.05, plain(2), 'Higher: fine veins keep near coarse ones', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Branching'),
    neutronCore: spoken(spec('Hot Core', 0, 2, 0.01, share(0), 'Brightest veins turn to the core colour', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Hot Core'),
    neutronStir: spoken(spec('Turbulence', 0, 1, 0.01, share(0), 'Surface stirred between the veins', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Turbulence'),
    neutronFlow: spoken(spec('Plasma Flow', 0, 3, 0.01, perSecond(2), 'How fast the veins flow; 0 = still', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Plasma Flow'),
    neutronCross: spoken(spec('Flow Cross', 0, 1, 0.01, share(0), 'Layers flow against each other', { gate: ['neutronStar', 'neutronVeinLight'] }), 'Neutron Star Flow Cross'),
    neutronLimb: spoken(spec('Limb Light', 0, 3, 0.05, times(2), 'Lit rim, a show; 0 = none', { real: 0, gate: ['neutronStar'] }), 'Neutron Star Limb Light'),
    neutronGlowLight: spoken(spec('Glow Light', 0, 3, 0.01, times(2), 'Glow round the star, a show; 0 = none', { real: 0, gate: ['neutronStar'] }), 'Neutron Star Glow Light'),
    neutronGlow: spoken(spec('Glow Reach', 0, 3, 0.01, times(2), 'How far the star\'s glow reaches, radii', { gate: ['neutronStar', 'neutronGlowLight'] }), 'Neutron Star Glow Reach'),
    neutronSurface: spoken(spec('Star Surface', 0, 6, 0.05, radii(2), 'Star in place of the hole, radii; 0 = hole'), 'Star Surface')
  }),
  ...within('planet', {
    planet: spec('Planet', 0, 2, 0.01, share(0), 'Mapped world in the hole\'s stead; 0 = none'),
    planetSurface: curved(spoken(spec('Planet Surface', 1, 200, 0.01, radii(2), 'Radius in hole radii; larger = weaker lens'), 'Planet Surface'), 3),
    planetMass: spec('Planet Mass', 0, 1, 0.01, share(0), 'Share of the hole\'s mass; 0 bends nothing', { real: 0, gate: ['planet'] }),
    planetLatitude: spoken(spec('Facing Latitude', -90, 90, 0.1, deg(1), 'Latitude at its middle; + = north to you', { gate: ['planet'] }), 'Planet Facing Latitude'),
    planetLongitude: spoken(spec('Facing Longitude', -180, 180, 0.1, deg(1), 'Longitude at its middle; + = east', { gate: ['planet'] }), 'Planet Facing Longitude'),
    planetRoll: spoken(spec('Roll', -180, 180, 0.5, deg(1), 'North turned on screen; + = to the left', { gate: ['planet'] }), 'Planet Roll'),
    planetSpin: spec('Planet Spin', -30, 30, 0.05, degPerSecond(2), 'Degrees a second; + = the Earth\'s way', { gate: ['planet'] }),
    planetSunX: spoken(spec('Sun Across', -2, 2, 0.01, times(2), 'Sun to the right, its radii; 1 = at limb', { gate: ['planet'] }), 'Planet Sun Across'),
    planetSunY: spoken(spec('Sun Up', -2, 2, 0.01, times(2), 'Sun upward, its radii; 2 = behind it', { gate: ['planet'] }), 'Planet Sun Up'),
    planetNight: spoken(spec('Night Light', 0, 1, 0.01, share(0), 'Light its night side keeps', { gate: ['planet'] }), 'Planet Night Light'),
    planetHaze: spoken(spec('Air', 0, 1, 0.01, share(0), 'Air seen at its rim; 0 = none', { gate: ['planet'] }), 'Planet Air'),
    planetParallax: spoken(spec('Tilt Parallax', 0, 60, 1, deg(0), 'Swing round it at a phone\'s full tilt', { gate: ['planet'] }), 'Planet Tilt Parallax')
  }),
  ...within('companion', {
    companionSize: curved(spoken(spec('Size', 0, 4, 0.01, radii(2), 'Second hole, in main hole radii; 0 = none'), 'Second Black Hole Size'), 2),
    companionDistance: curved(spoken(spec('Distance', 0, 100, 0.1, radii(1), 'Gap between the two, in hole radii', { gate: ['companionSize'] }), 'Second Black Hole Distance'), 2),
    companionInspiral: curved(spoken(spec('Inspiral', 0, 200, 0.1, times(1), 'Waves close the gap; 1 = real · 0 = off', { real: 1, gate: ['companionSize'] }), 'Pair Inspiral'), 3),
    companionSpeed: spoken(spec('Orbit Speed', -5, 5, 0.05, times(2), 'Rate of the pair\'s time; sign: direction', { gate: ['companionSize'] }), 'Pair Orbit Speed'),
    companionWaves: curved(spoken(spec('Waves', 0, 43, 0.05, times(2), 'Strain of the pair\'s waves; 1 = real', { real: 1, gate: ['companionSize'] }), 'Gravitational Wave Strength'), 2),
    companionTilt: spoken(spec('Orbit Tilt', 0, 180, 1, deg(0), '0° = faces the camera · 90° = edge-on', { gate: ['companionSize'] }), 'Pair Orbit Tilt'),
    companionNode: spoken(spec('Tilt Toward', -180, 180, 1, deg(0), 'Edge tipped away; 0° = top · 90° = left', { gate: ['companionSize', 'companionTilt'] }), 'Pair Orbit Tilt Toward'),
    companionClosest: spoken(spec('Orbit Floor', 0.1, 2, 0.05, times(2), 'Pair turns no faster inside, × touching', { gate: ['companionSize'] }), 'Pair Orbit Floor'),
    companionSpin: curved(spoken(spec('Merger Spin', 0, 6, 0.05, times(2), 'Spin a merger leaves; 1 = real', { real: 1, gate: ['companionSize'] }), 'Merger Spin'), 2),
    companionOval: curved(spoken(spec('Merger Oval', 0, 20, 0.1, times(1), 'Oval a merger leaves, × a ringdown\'s', { gate: ['companionSize'] }), 'Merger Oval'), 2),
    companionHandover: curved(spoken(spec('Wave Handover', 0.01, 4, 0.01, plain(2), 'Wobbles the ringing takes to take over', { gate: ['companionSize'] }), 'Merger Wave Handover'), 3),
    companionOwnSpin: spoken(spec('Own Spin', 0, 0.998, 0.002, plain(3), 'How fast the second hole turns; 0 = not', { gate: ['companionSize'] }), 'Second Black Hole Spin'),
    companionSpinTilt: spoken(spec('Own Spin Tilt', 0, 180, 1, deg(0), '0° = axis at you · 90° = seen side-on', { gate: ['companionSize', 'companionOwnSpin'] }), 'Second Black Hole Spin Tilt'),
    companionSpinAxis: spoken(spec('Own Spin Axis', -180, 180, 1, deg(0), 'Its axis on screen; 0° = up', { gate: ['companionSize', 'companionOwnSpin'] }), 'Second Black Hole Spin Axis'),
    companionPrecession: curved(spoken(spec('Precession', 0, 100, 0.5, times(1), 'Spins turn the orbit\'s plane, × real', { real: 1, gate: ['companionSize'] }), 'Pair Precession'), 3),
    companionRingFeed: spoken(spec('Ring Feed', 0, 3, 0.05, times(2), 'Its ring lit by infall, × the main ring\'s', { gate: ['companionSize', 'ringEnabled', 'ringFeedEnabled'] }), 'Second Black Hole Ring Feed'),
    companionRingSides: spoken(spec('Ring Sides', 0, 5, 0.05, times(2), 'Its ring\'s bright side, × the main ring\'s', { gate: ['companionSize', 'ringEnabled'] }), 'Second Black Hole Ring Sides'),
    companionLensCore: spoken(spec('Lens Core', 0.05, 2, 0.05, times(2), 'Its lens softens inside, × its shadow', { gate: ['companionSize', 'lensingEnabled'] }), 'Second Black Hole Lens Core'),
    companionLensStyle: spoken(spec('Lens Style', 0, 1, 0.05, share(0), '0 = point mass · 1 = the stylized lens', { real: 0, gate: ['companionSize', 'lensingEnabled'] }), 'Second Black Hole Lens Style'),
    companionLensDepth: curved(spoken(spec('Lens Through', 0, 20, 0.1, times(1), 'Far hole bent by the near one, × real', { real: 1, gate: ['companionSize', 'lensingEnabled'] }), 'Pair Lens Through'), 2),
    companionHideDepth: curved(spoken(spec('Hide Depth', 0.05, 10, 0.05, times(2), 'Depth gap where a shadow hides the ring', { gate: ['companionSize'] }), 'Pair Hide Depth'), 3),
    companionWaveLens: curved(spoken(spec('Wave Through', 0, 20, 0.1, times(1), 'Waves bent by the nearer hole, × real', { real: 1, gate: ['companionSize'] }), 'Pair Wave Through Lens'), 2),
    threeDFrontReach: spoken(spec('Front Reach', 0, 8, 0.1, times(1), 'Nearer hole takes, in Einstein rings', { gate: ['companionSize'] }), 'Pair Front Reach'),
    threeDFrontReachBare: spoken(spec('Bare Reach', 0, 8, 0.1, radii(1), 'Least reach, in shadow radii', { gate: ['companionSize'] }), 'Pair Bare Reach'),
    loneTilt: spoken(spec('Lone Ring Tilt', 0, 180, 1, deg(0), 'Plane a hole alone rings in; 0° = facing', { gate: ['ringing'] }), 'Lone Hole Ring Tilt'),
    loneNode: spoken(spec('Lone Ring Toward', -180, 180, 1, deg(0), 'Edge tipped away; 0° = top · 90° = left', { gate: ['ringing', 'loneTilt'] }), 'Lone Hole Ring Tilt Toward')
  }),
  ...within('photon-ring', {
    ringBrightness: curved(spoken(spec('Brightness', 0, 20, 0.05, times(2), 'Brightness of the photon ring', { gate: ['ringEnabled'] }), 'Ring Brightness'), 2),
    ringGlow: curved(spoken(spec('Glow', 0, 6, 0.05, times(2), 'Soft light around the ring; 0 = none', { gate: ['ringEnabled'] }), 'Ring Glow'), 2),
    ringWidth: curved(spoken(spec('Thickness', 0, 0.5, 0.001, radii(3), 'Added width, in hole radii; 0 = finest', { gate: ['ringEnabled'] }), 'Ring Thickness'), 2),
    ringDoppler: spec('Doppler Contrast', 0, 1, 0.01, share(0), 'Contrast of the bright and dim sides', { gate: ['ringEnabled'] }),
    ringSide: spec('Bright Side', 0, 6.28, 0.05, rad(2), 'Bright side\'s direction; 0 = right', { gate: ['ringEnabled'] }),
    ringSpinFollow: spoken(spec('Follow Spin', 0, 1, 0.01, share(0), 'Bright side follows the spin as seen', { real: 1, gate: ['ringEnabled'] }), 'Ring Follow Spin'),
    ringBase: spec('Base Light', 0, 3, 0.01, plain(2), 'Ring glow with nothing falling in', { gate: ['ringEnabled'] }),
    ringFeed: curved(spec('Infall Strength', 0, 10, 0.01, plain(2), 'How brightly infall lights the ring', { real: 'none', gate: ['ringEnabled', 'ringFeedEnabled'] }), 2),
    ringAfterglow: curved(spec('Afterglow', 0.05, 30, 0.05, seconds(2), 'How long infall light lingers', { gate: ['ringEnabled'] }), 3),
    ringFlowSpeed: spec('Patch Speed', -30, 30, 0.1, radPerSecond(2), 'Bright patches\' speed; sign sets direction', { gate: ['ringEnabled'] }),
    ringWidthMin: curved(spoken(spec('Finest Line', 0.5, 20, 0.1, px(1), 'Width of the line at Thickness 0', { gate: ['ringEnabled'] }), 'Ring Finest Line'), 2),
    ringOffset: spoken(spec('Line Offset', -3, 10, 0.05, times(2), 'Line\'s place off the shadow, in widths', { gate: ['ringEnabled'] }), 'Ring Line Offset'),
    ringSoftness: curved(spoken(spec('Line Softness', 0.1, 3, 0.05, share(0), 'Bell of the line, as a share of its width', { gate: ['ringEnabled'] }), 'Ring Line Softness'), 2),
    ringGlowCore: curved(spoken(spec('Glow Core', 0.005, 1, 0.005, radii(3), 'Reach of the tight glow, in hole radii', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Core Reach'), 3),
    ringGlowCoreShare: curved(spoken(spec('Core Strength', 0, 3, 0.01, share(0), 'Share of Glow in the tight core', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Core Strength'), 2),
    ringGlowSkirt: curved(spoken(spec('Glow Skirt', 0.005, 1, 0.005, radii(3), 'Reach of the wide glow, in hole radii', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Skirt Reach'), 3),
    ringGlowSkirtShare: curved(spoken(spec('Skirt Strength', 0, 3, 0.01, share(0), 'Share of Glow in the wide skirt', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Skirt Strength'), 2),
    ringFeedCapture: curved(spoken(spec('Capture Light', 0, 10, 0.05, plain(2), 'Light a captured particle leaves', { gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Capture Light'), 2),
    ringFeedSkim: curved(spoken(spec('Skim Light', 0, 0.05, 0.0001, perFrame(4), 'Light a passing particle adds a frame', { gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Skim Light'), 3),
    ringFeedReach: curved(spoken(spec('Skim Reach', 1, 10, 0.05, radii(2), 'How near a passer lights it, in radii', { gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Skim Reach'), 2),
    ringStarFlare: curved(spoken(spec('Star Flare', 0, 100, 0.5, plain(1), 'Light a captured star leaves', { gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare'), 2),
    ringStarSpread: spoken(spec('Flare Spread', 0, 1.5, 0.01, rad(2), 'How far round a star\'s flare spreads', { gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare Spread'),
    ringStarSides: spoken(spec('Flare Sides', 0, 2, 0.05, times(2), 'Light in each side of a flare, × middle', { gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare Sides'),
    ringFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its light the ring shows', { gate: ['ringEnabled'] }), 'Ring Formed'),
    flowRingFeed: spoken(spec('Flow Light', 0, 5, 0.05, times(2), 'Light a flow falling in leaves in the ring', { gate: ['ringEnabled', 'ringFeedEnabled', anyFlow] }), 'Ring Flow Light'),
    flowRingFlicker: spoken(spec('Flow Flicker', 0, 1, 0.01, share(0), 'How unevenly a flow\'s light is spread', { gate: ['ringEnabled', 'ringFeedEnabled', anyFlow] }), 'Ring Flow Flicker')
  }),
  ...within('lensing', {
    lensingRadius: curved(spec('Einstein Radius', 0, 30, 0.05, radii(2), 'Lens ring size, in hole radii; 0 = no lens'), 2),
    lensingFromCamera: spoken(spec('From Camera', 0, 1, 0.01, share(0), 'Lens seen from where the camera stands', { real: 1 }), 'Lens From Camera'),
    lensingReach: spoken(spec('Reach', 0, 1, 0.05, share(0), '0 = compact bubble · 1 = whole sky bends', { real: 1, gate: ['lensingEnabled', '!lensingTraced'] }), 'Lens Reach'),
    lensingBubble: curved(spoken(spec('Bubble', 0.25, 4, 0.05, plain(2), 'Higher: tighter bubble, more rings inside', { gate: ['lensingEnabled', '!lensingTraced'] }), 'Lens Bubble'), 2),
    lensingRotation: spec('Twist', -10, 10, 0.05, plain(2), 'Swirl of the sky; sign sets direction', { real: 0, gate: ['lensingEnabled', '!lensingTraced'] }),
    lensingTwistLimit: curved(spec('Twist Limit', 0, 64, 0.5, times(1), 'How tightly the swirl winds inward', { gate: ['lensingEnabled', '!lensingTraced'] }), 2),
    lensingFalloff: spec('Falloff', 0.5, 4, 0.1, plain(1), '2 = realistic · higher widens the lens', { real: 2, gate: ['lensingEnabled', '!lensingTraced'] }),
    lensingPivot: spec('Falloff Pivot', 1, 300, 1, percent(0), 'No-effect distance, % of short side', { gate: ['lensingEnabled', '!lensingTraced'] }),
    lensingMaxBend: curved(spec('Fold Limit', 1, 256, 1, plain(0), 'Higher: more nested rings in the lens', { gate: ['lensingEnabled', '!lensingTraced'] }), 2),
    lensingCore: spec('Core', 0, 2, 0.05, times(2), 'Higher: more detail inside the ring', { gate: ['lensingEnabled', '!lensingTraced'] }),
    lensingAbsorption: curved(spec('Light Absorption', 0, 5, 0.05, plain(2), 'Dark zone around the shadow; 0 = none', { real: 0, gate: ['lensingEnabled'] }), 2),
    lensingFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its strength the lens has', { gate: ['lensingEnabled'] }), 'Lens Formed'),
    threeDImage: spoken(spec('Ray Image', 0, 1, 0.01, share(0), 'Matter seen where a hole\'s rays show it', { real: 1, gate: ['lensingEnabled'] }), 'Lens Ray Image'),
    threeDImageReach: curved(spoken(spec('Image Reach', 0, 20, 0.1, radii(1), 'How far from a hole, in its radii', { gate: ['threeDImage', 'lensingEnabled'] }), 'Lens Image Reach'), 2)
  }),
  ...within('orbiting-stars', {
    orbitCount: spoken(spec('Count', 0, MAX_ORBITERS, 1, count, 'Stars in orbit around the hole; 0 = none'), 'Orbiting Star Count'),
    orbitSize: curved(spec('Orbit Size', 1.5, 40, 0.1, radii(1), 'Mean orbit radius, in hole radii', { gate: ['orbitCount'] }), 2),
    orbitEccentricity: spec('Eccentricity', 0, 0.95, 0.01, plain(2), '0 = circles · higher: longer ellipses', { gate: ['orbitCount'] }),
    orbitSpeed: spec('Orbit Speed', -5, 5, 0.05, times(2), 'Rate of the orbits\' time; sign: direction', { gate: ['orbitCount'] }),
    orbitTrail: curved(spoken(spec('Trail', 0, LONGEST_TRACE, 0.5, seconds(1), 'Seconds an orbit\'s trace stays lit', { gate: ['orbitCount'] }), 'Orbit Trail'), 2),
    orbitStarSize: curved(spoken(spec('Star Size', 0.5, 20, 0.5, px(1), 'Width of a star and its trace', { gate: ['orbitCount'] }), 'Orbiting Star Size'), 2),
    orbitBrightness: curved(spoken(spec('Brightness', 0, 4, 0.01, times(2), 'Light of the stars and their traces', { gate: ['orbitCount'] }), 'Orbiting Star Brightness'), 2),
    orbitDrag: curved(spoken(spec('Spin Drag', 0, 30, 0.1, times(1), 'How hard spin swings orbits; 1 = real', { real: 1, gate: ['orbitCount', 'blackHoleSpin|companionSize'] }), 'Orbit Spin Drag'), 2),
    orbitSizeSpread: spoken(spec('Size Spread', 0, 1.9, 0.05, plain(2), 'How much the orbits differ in size', { gate: ['orbitCount'] }), 'Orbit Size Spread'),
    orbitEccentricitySpread: spoken(spec('Shape Spread', 0, 1, 0.05, share(0), 'How much the orbits differ in stretch', { gate: ['orbitCount'] }), 'Orbit Shape Spread'),
    orbitInclination: spoken(spec('Inclination', 0, 90, 1, deg(0), 'Widest tilt of an orbit off the equator', { gate: ['orbitCount'] }), 'Orbit Inclination'),
    orbitTiltSky: spoken(spec('Tilt Spread', 0, 1, 0.01, share(0), '0 = even in angle · 1 = as the sky gives', { gate: ['orbitCount'] }), 'Orbit Tilt Spread'),
    orbitNodeSpread: spoken(spec('Node Spread', 0, 360, 1, deg(0), 'Arc of the equator orbits tip about', { gate: ['orbitCount'] }), 'Orbit Node Spread'),
    orbitRetrograde: spoken(spec('Retrograde', 0, 1, 0.01, share(0), 'Share of stars going round the other way', { gate: ['orbitCount'] }), 'Orbit Retrograde'),
    orbitClosest: curved(spoken(spec('Closest Pass', 1.2, 100, 0.05, rs(2), 'Nearest a new orbit dips; shadow 2.6 rs', { gate: ['orbitCount'] }), 'Orbit Closest Pass'), 3),
    orbitEscape: curved(spoken(spec('Escape Radius', 5, 2000, 5, rs(0), 'A star this far out is replaced', { gate: ['orbitCount'] }), 'Orbit Escape Radius'), 3),
    orbitFadeIn: curved(spoken(spec('Fade In', 0, 10, 0.05, seconds(2), 'Seconds a new star takes to light up', { gate: ['orbitCount'] }), 'Orbit Fade In'), 2),
    orbitTidal: curved(spoken(spec('Tidal Radius', 0, 100, 0.5, rs(1), 'Stars torn apart inside this; 0 = never', { gate: ['orbitCount'] }), 'Orbit Tidal Radius'), 2),
    orbitTidalShare: spoken(spec('Debris Share', 0, 0.5, 0.005, share(1), 'Share of particles a torn star becomes', { gate: ['orbitCount', 'orbitTidal'] }), 'Orbit Debris Share'),
    orbitTidalSpread: spoken(spec('Debris Spread', 0, 1, 0.01, share(0), 'Spread of the debris\'s speeds', { gate: ['orbitCount', 'orbitTidal'] }), 'Orbit Debris Spread')
  }),
  ...within('flows', {
    ...FLOW_SPECS,
    ...FLOW_SHARED_SPECS,
    flowTrace: spec('Traced Disc', 0, 1, 0.01, share(0), 'Equator flows seen along light paths', { gate: ['flowA|flowB|flowC', 'lensingEnabled', 'lensingTraced'] }),
    flowTraceHide: spec('Disc Hides', 0, 1, 0.01, share(0), 'How much the disc hides behind it', { gate: ['flowTrace'] }),
    flowTraceDoppler: curved(spec('Disc Doppler', 0, 6, 0.01, times(2), 'Beaming and redshift; 1 = nature', { real: 1, gate: ['flowTrace'] }), 2),
    flowTraceBeam: spec('Disc Beaming', 0, 6, 0.05, plain(2), 'Brightness as this power of the shift', { real: 4, gate: ['flowTrace'] }),
    flowTraceTint: spec('Disc Tint', 0, 4, 0.05, times(2), 'Colour turned per doubling of the shift', { gate: ['flowTrace'] }),
    flowTraceHeat: spec('Disc Heat', 0, 1, 0.01, share(0), 'Outer disc redder, dimmer; 100% = real', { real: 1, gate: ['flowTrace'] })
  }),
  ...within('supernova', {
    blast: spec('Blast Clock', 0, 60, 0.01, seconds(2), 'Seconds since the explosion; 0 = none'),
    star: spoken(spec('Star', 0, 1, 0.01, share(0), 'The star before it explodes; 0 = none'), 'Progenitor Star'),
    blastBirth: spoken(spec('Births Field', 0, 1, 1, onOff, 'On: the field shows behind the front', { gate: ['blast'] }), 'Blast Births Field'),
    starPeakGlow: spoken(spec('Peak Glow', 0, 5, 0.05, times(2), 'Star brightness just before it explodes', { gate: ['star'] }), 'Star Peak Glow'),
    starRadiusStart: spoken(spec('Size at Start', 0, 0.05, 0.001, share(1), 'Glow radius at start, % of short side', { gate: ['star'] }), 'Star Size at Start'),
    starRadiusGrowth: spoken(spec('Size Growth', 0, 0.05, 0.001, share(1), 'Glow growth to the blast, % of short side', { gate: ['star'] }), 'Star Size Growth'),
    starChargeEase: spoken(spec('Brightening Curve', 0.2, 6, 0.1, plain(1), 'Higher: dim for longer, then flares up', { gate: ['star'] }), 'Star Brightening Curve'),
    glareRise: spoken(spec('Rise', 0.005, 0.5, 0.005, seconds(3), 'Time from the explosion to peak glare', { gate: ['blast'] }), 'Glare Rise'),
    glarePeak: spoken(spec('Peak', 0, 20, 0.1, times(1), 'Peak brightness of the explosion', { gate: ['blast'] }), 'Glare Peak'),
    glareDecay: spoken(spec('Decay', 0.02, 2, 0.01, seconds(2), 'Higher: the glare lingers longer', { gate: ['blast'] }), 'Glare Decay'),
    glareRadius: spoken(spec('Radius', 0.002, 0.2, 0.001, share(1), 'Halo radius, % of short side', { gate: ['blast'] }), 'Glare Radius'),
    exposureDip: spec('Exposure Dip', 0, 2, 0.01, times(2), 'How much the scene darkens under the glare', { gate: ['blast'] }),
    lightCrossTime: spoken(spec('Crossing', 0.2, 4, 0.05, seconds(2), 'Seconds for light to cross the screen'), 'Light Crossing'),
    lightPower: spoken(spec('Brightness', 0, 8, 0.1, times(1), 'Light front brightness on dust', { gate: ['blast'] }), 'Front Brightness'),
    lightPowerDecay: spoken(spec('Fade', 0.1, 5, 0.05, seconds(2), 'Higher: the light front fades slower', { gate: ['blast'] }), 'Front Fade'),
    lightWidth: spoken(spec('Width', 0.001, 0.05, 0.001, share(1), 'Front thickness, % of short side', { gate: ['blast'] }), 'Front Width'),
    lightDustContrast: spoken(spec('Needs Dust', 0, 1, 0.01, share(0), '0 = even ring · 1 = only where dust is', { gate: ['blast'] }), 'Front Needs Dust'),
    lightReach: spoken(spec('Reach', 0.5, 3, 0.01, times(2), 'Fronts\' run, × the farthest corner'), 'Front Reach'),
    echoPower: spoken(spec('Brightness', 0, 4, 0.05, times(2), 'Dust glow after the light front passes', { gate: ['blast'] }), 'Echo Brightness'),
    echoPowerDecay: spoken(spec('Fade', 0.1, 6, 0.05, seconds(2), 'Higher: the whole echo fades slower', { gate: ['blast', 'echoPower'] }), 'Echo Fade'),
    echoDecay: spoken(spec('Afterglow', 0.02, 2, 0.01, seconds(2), 'Higher: dust glows longer, in a wider band', { gate: ['blast', 'echoPower'] }), 'Echo Afterglow'),
    echoFloor: spoken(spec('Stays Lit', 0, 1, 0.01, share(0), 'Glow the dust keeps after the flash', { gate: ['blast', 'echoPower'] }), 'Echo Stays Lit'),
    dustShock: spec('Matter Lights Dust', 0, 5, 0.05, times(2), 'Dust flare where the matter front hits', { gate: ['blast'] }),
    dustScale: spoken(spec('Scale', 40, 800, 5, px(0), 'Size of the dust structures', { gate: ['blast'] }), 'Dust Scale'),
    dustThreshold: spoken(spec('Sparseness', 0, 0.95, 0.01, share(0), 'Higher: fewer, thinner wisps', { gate: ['blast'] }), 'Dust Sparseness'),
    dustSweep: spec('Matter Clears Dust', 0, 1, 0.01, share(0), 'How fully the matter wipes out the dust', { gate: ['blast'] }),
    dustBlow: spec('Blast Pushes Dust', 0, 600, 5, px(0), 'How far the blast pushes the dust', { gate: ['blast'] }),
    dustDrift: spoken(spec('Drift Speed', 0, 80, 1, pxPerSecond(0), 'How fast the dust drifts on its own', { gate: ['blast'] }), 'Dust Drift Speed'),
    echoHoldThin: spoken(spec('Thin Haze Hold', 0.05, 3, 0.05, times(2), 'Thin haze holds light this × Afterglow', { gate: ['blast', 'echoPower'] }), 'Echo Thin Haze Hold'),
    echoHoldThick: spoken(spec('Thick Cloud Hold', 0.05, 6, 0.05, times(2), 'Thick cloud holds light this × Afterglow', { gate: ['blast', 'echoPower'] }), 'Echo Thick Cloud Hold'),
    echoSwell: spoken(spec('Swell', 0, 2, 0.01, times(2), 'Time the glow takes to rise, × Afterglow', { gate: ['blast', 'echoPower'] }), 'Echo Swell'),
    echoSwellMin: spoken(spec('Least Swell', 0.005, 0.5, 0.005, seconds(3), 'Shortest time the glow takes to rise', { gate: ['blast', 'echoPower'] }), 'Echo Least Swell'),
    echoReach: spoken(spec('Dims Over', 0.05, 4, 0.05, share(0), 'Half as bright this far out, % of width', { gate: ['blast', 'echoPower'] }), 'Echo Dims Over'),
    dustBlowTime: spoken(spec('Push Time', 0.05, 6, 0.05, seconds(2), 'Higher: the blast pushes the dust longer', { gate: ['blast', 'dustBlow'] }), 'Dust Push Time'),
    dustDriftAngle: spoken(spec('Drift Direction', 0, 360, 1, deg(0), '0° = right · 90° = up · 180° = left', { gate: ['blast', 'dustDrift'] }), 'Dust Drift Direction'),
    dustShockOffset: spoken(spec('Flare Place', -2, 3, 0.05, times(2), 'Flare ahead of the front, in its widths', { gate: ['blast', 'dustShock'] }), 'Matter Flare Place'),
    dustShockSharpness: spoken(spec('Flare Sharpness', 0.2, 20, 0.1, plain(1), 'Higher: a thinner flare at the front', { gate: ['blast', 'dustShock'] }), 'Matter Flare Sharpness'),
    dustShockTint: spoken(spec('Flare Tint', 0, 1, 0.01, share(0), '0 = dust color · 1 = light front color', { gate: ['blast', 'dustShock'] }), 'Matter Flare Tint'),
    dustLayers: spoken(spec('Noise Layers', 1, 6, 0.05, plain(2), 'Higher: finer detail on the clouds', { gate: ['blast'] }), 'Dust Noise Layers'),
    dustFineness: spoken(spec('Layer Fineness', 1.2, 4, 0.05, times(2), 'How much finer each noise layer is', { gate: ['blast'] }), 'Dust Layer Fineness'),
    dustRoughness: spoken(spec('Roughness', 0.1, 0.9, 0.01, share(0), 'Higher: grittier clouds, more fine grain', { gate: ['blast'] }), 'Dust Roughness'),
    dustWarp: spoken(spec('Curl', 0, 3, 0.05, plain(2), 'Higher: clouds drawn into curled wisps', { gate: ['blast'] }), 'Dust Curl'),
    dustWarpScale: spoken(spec('Curl Size', 0.1, 3, 0.05, times(2), 'Lower: wider curls; higher: tighter', { gate: ['blast', 'dustWarp'] }), 'Dust Curl Size'),
    dustEdge: spoken(spec('Cloud Edges', 0.02, 1, 0.01, plain(2), 'Higher: softer cloud edges', { gate: ['blast'] }), 'Dust Cloud Edges'),
    dustContrast: spoken(spec('Cloud Contrast', 0, 1, 0.01, share(0), 'Higher: thick clouds outshine thin ones', { gate: ['blast'] }), 'Dust Cloud Contrast'),
    dustGrain: spoken(spec('Grain', 0, 1, 0.01, share(0), 'Fine grain over the clouds', { gate: ['blast'] }), 'Dust Grain'),
    dustGrainSize: spoken(spec('Grain Size', 0.2, 8, 0.05, times(2), 'Higher: finer grain', { gate: ['blast', 'dustGrain'] }), 'Dust Grain Size'),
    echoTintEase: spoken(spec('Cooling Curve', 0.25, 8, 0.05, plain(2), 'Higher: struck dust takes its color sooner', { gate: ['blast', 'echoPower'] }), 'Echo Cooling Curve'),
    matterSpeed: spoken(spec('Speed', 0.05, 0.95, 0.01, lightSpeeds(2), 'Matter speed; 1 c = speed of light', { gate: ['blast'] }), 'Matter Speed'),
    waveRefraction: spoken(spec('Refraction', 0, 80, 1, px(0), 'How much the matter front bends the view', { gate: ['blast'] }), 'Matter Refraction'),
    waveWidth: spoken(spec('Front Width', 0.01, 0.3, 0.005, share(1), 'Band width, % of short side', { gate: ['blast'] }), 'Matter Front Width'),
    burstPeak: spoken(spec('Speed', 0, 15, 0.1, times(1), 'Extra particle speed after the explosion', { gate: ['blast'] }), 'Burst Speed'),
    burstCurve: spoken(spec('Falloff', 0.5, 6, 0.1, plain(1), 'Higher: the burst slows down sooner', { gate: ['blast', 'burstPeak'] }), 'Burst Falloff'),
    revealFeather: spoken(spec('Softness', 1, 400, 1, px(0), 'Soft edge where new particles appear', { gate: ['blast', 'blastBirth'] }), 'Birth Softness'),
    remnantAt: spoken(spec('Starts Fading', 0, 5, 0.05, seconds(2), 'Seconds after the blast it starts to dim', { gate: ['blast'] }), 'Core Starts Fading'),
    remnantDecay: spoken(spec('Fade', 0.05, 3, 0.01, seconds(2), 'Higher: the core dims slower', { gate: ['blast'] }), 'Core Fade'),
    redshiftDuration: spec('Redshift Duration', 0.05, 3, 0.05, seconds(2), 'Time for the core to go from white to red', { gate: ['blast'] }),
    remnantRadius: spoken(spec('Size', 0.002, 0.08, 0.001, share(1), 'Core glow radius, % of short side', { gate: ['blast'] }), 'Core Size'),
    remnantEmberAt: spoken(spec('Ember At', 0.05, 0.95, 0.01, share(0), 'Share of the redshift it is the ember at', { gate: ['blast'] }), 'Core Ember At'),
    remnantWhiteness: spoken(spec('Ember Whiteness', 0, 1, 0.01, share(0), 'Flash color left in the ember', { gate: ['blast'] }), 'Core Ember Whiteness'),
    remnantDeep: spoken(spec('Deep Red', 0, 2, 0.01, times(2), 'Brightness of the last, deep color', { gate: ['blast'] }), 'Core Deep Red'),
    remnantDim: spoken(spec('Dims By', 0, 1, 0.01, share(0), 'Glow lost by the end of the redshift', { gate: ['blast'] }), 'Core Dims By'),
    cameraKick: spec('Zoom Punch', 0, 0.5, 0.01, times(2), 'Instant zoom-in at the blast; 0 = none', { gate: ['blast'] }),
    shakeAmount: spec('Shake', 0, 60, 0.5, px(1), 'Camera jolt from the blast; 0 = none', { gate: ['blast'] }),
    shakeDecay: spec('Shake Decay', 0.05, 3, 0.05, seconds(2), 'Higher: the shake lasts longer', { gate: ['blast', 'shakeAmount'] }),
    cameraKickDecay: spec('Punch Decay', 0.02, 2, 0.01, seconds(2), 'Higher: the zoom punch lasts longer', { gate: ['blast', 'cameraKick'] }),
    shakeRate: spec('Shake Rate', 0.1, 4, 0.05, times(2), 'Higher: a faster, finer tremor', { gate: ['blast', 'shakeAmount'] }),
    shakeSecond: spec('Shake Undertone', 0, 2, 0.01, times(2), 'Weight of the slower second tremor', { gate: ['blast', 'shakeAmount'] }),
    shakeSecondRate: spec('Undertone Rate', 0.1, 3, 0.01, times(2), 'Speed of the slower tremor, × its own', { gate: ['blast', 'shakeAmount', 'shakeSecond'] }),
    shakeVertical: spec('Shake Up-Down', 0, 3, 0.01, times(2), 'Up-down shake, × the sideways shake', { gate: ['blast', 'shakeAmount'] })
  }),
  ...within('ringdown', {
    ringing: spoken(spec('Clock', 0, 60, 0.01, seconds(2), 'Seconds since the horizon rang; 0 = none'), 'Ringdown Clock'),
    ringdownAmplitude: spec('Wobble Size', 0, 0.3, 0.005, share(1), 'Oval squash, % of shadow radius'),
    ringdownPitch: spec('Wobble Pitch', 0.05, 2, 0.01, times(2), 'Higher: faster wobble, closer ripples', { real: 1 }),
    ringdownLength: spec('Wobble Length', 0.5, 30, 0.1, times(1), 'Higher: the wobble rings longer', { real: 1 }),
    ringFlicker: spec('Ring Flicker', 0, 10, 0.1, times(1), 'How much the ring flickers with the wobble'),
    gravityWaveGain: spoken(spec('Strength', 0, 30, 0.1, times(1), 'Warp of the sky by the gravitational wave'), 'Wave Strength')
  }),
  ...within('title', {
    title: spec('Title', 0, 1, 0.01, share(0), 'How far the title has arrived; 0 = none'),
    titleLeave: spoken(spec('Leaving', 0, 1, 0.01, share(0), 'How far the title has left; 1 = gone', { gate: ['title'] }), 'Title Leaving'),
    titleFont: spoken(choice('Font', TITLE_FONT_NAMES, 'The face the words are set in', { gate: ['title'] }), 'Title Font'),
    titleUppercase: spoken(spec('Uppercase', 0, 1, 1, onOff, 'On: the words are set in capitals', { gate: ['title'] }), 'Title Uppercase'),
    titleOffset: spoken(spec('Position', -0.5, 0.5, 0.01, share(0), 'Title height; negative = above center', { gate: ['title'] }), 'Title Position'),
    titleSize: spoken(spec('Size', 0.2, 0.95, 0.01, share(0), 'Longest line, as % of screen width', { gate: ['title'] }), 'Title Size'),
    titleWeight: spoken(spec('Weight', 100, 900, 10, plain(0), 'Stroke weight of the letters', { gate: ['title'] }), 'Title Weight'),
    titleTracking: spoken(spec('Letter Spacing', 0, 0.6, 0.01, em(2), 'Space between letters', { gate: ['title'] }), 'Title Letter Spacing'),
    titleGlow: spoken(spec('Glow', 0, 3, 0.05, times(2), 'Letter brightness after the flash cools', { gate: ['title'] }), 'Title Glow'),
    titleFlash: spoken(spec('Flash', 0, 8, 0.1, times(1), 'Flash where the light hits the letters', { gate: ['title'] }), 'Title Flash'),
    titleCooling: spoken(spec('Cooling', 0.05, 3, 0.05, seconds(2), 'Higher: the flash cools slower', { gate: ['title'] }), 'Title Cooling'),
    titleDust: spoken(spec('Dust Texture', 0, 1, 0.01, share(0), '0 = solid letters · 1 = grains of dust', { gate: ['title'] }), 'Title Dust Texture'),
    titlePush: spoken(spec('Push-In', 0, 0.4, 0.01, share(0), 'How much larger the title is drawn', { gate: ['title'] }), 'Title Push-In'),
    titleHalo: spoken(spec('Halo', 0, 3, 0.05, times(2), 'Brightness of the glow around the letters', { gate: ['title'] }), 'Title Halo'),
    titleHaloRadius: spoken(spec('Halo Size', 1, 60, 1, px(0), 'How far the glow reaches', { gate: ['title', 'titleHalo'] }), 'Title Halo Size'),
    titleStreak: spoken(spec('Halo Streak', 1, 8, 0.1, times(1), 'Higher: the glow stretches out sideways', { gate: ['title', 'titleHalo'] }), 'Title Halo Streak'),
    titleFringe: spoken(spec('Color Fringe', 0, 12, 0.1, px(1), 'Red and blue edges on the letters', { gate: ['title'] }), 'Title Color Fringe'),
    titleFallEase: spoken(spec('Fall Acceleration', 1, 5, 0.05, plain(2), 'Higher: hangs, then rushes; Falls in only', { gate: ['title'] }), 'Title Fall Acceleration'),
    titleDrift: spoken(spec('Dust Pull', 0, 3000, 5, px(0), 'How far the hole pulls the falling dust', { gate: ['title'] }), 'Title Dust Pull'),
    titleSwirl: spoken(spec('Dust Swirl', 0, 4, 0.05, times(2), 'How much the dust swirls around the hole', { gate: ['title'] }), 'Title Dust Swirl'),
    titleRedshift: spoken(spec('Dust Redshift', 0, 1, 0.01, share(0), 'How much the dust reddens as it falls', { gate: ['title'] }), 'Title Dust Redshift'),
    titleGrain: spoken(spec('Dissolve Grain', 0, 1, 0.01, share(0), '0 = whole · 1 = specks; Falls in only', { gate: ['title'] }), 'Title Dissolve Grain'),
    titleTidal: spoken(spec('Near End First', 1, 5, 0.05, plain(2), 'Higher: the near end is taken first', { gate: ['title'] }), 'Title Near End First'),
    titleSpiral: spoken(spec('Spiral Tightness', 0, 1, 0.01, share(0), 'Higher: tighter spiral; needs Dust Swirl', { gate: ['title', 'titleSwirl'] }), 'Title Spiral Tightness'),
    titleSpread: spoken(spec('Speck Speed Spread', 0, 1, 0.01, share(0), 'Specks\' speed spread; needs Dissolve Grain', { gate: ['title', 'titleGrain'] }), 'Title Speck Speed Spread'),
    titleStream: spoken(spec('Speck Streams', 0, 1, 0.01, share(0), 'Patchy speck motion; needs Dissolve Grain', { gate: ['title', 'titleGrain'] }), 'Title Speck Streams'),
    titleOrder: spoken(spec('Vanish Order', 0, 1, 0.01, share(0), '0 = random · 1 = outward from the hole', { gate: ['title', 'titleGrain'] }), 'Title Vanish Order'),
    titleTrail: spoken(spec('Trail', 0, 1.2, 0.01, times(2), 'Brightness of the letters\' streak', { gate: ['title'] }), 'Title Trail'),
    titleHeat: spoken(spec('Infall Heat', 0, 5, 0.05, times(2), 'How much the title brightens as it falls', { gate: ['title'] }), 'Title Infall Heat'),
    titleEntrance: spoken(choice('Arrives', TITLE_ENTRANCES, 'How the title appears', { gate: ['title'] }), 'Title Arrives'),
    titleExit: spoken(choice('Leaves', TITLE_EXITS, 'How the title leaves', { gate: ['title'] }), 'Title Leaves'),
    titleLineHeight: spoken(spec('Line Spacing', 0.8, 3, 0.05, em(2), 'Distance between the lines of the title', { gate: ['title'] }), 'Title Line Spacing'),
    titleMaxWidth: spoken(spec('Widest Line', 200, 4000, 10, px(0), 'Cap on the longest line\'s width', { gate: ['title'] }), 'Title Widest Line'),
    titleMargin: spoken(spec('Edge Margin', 0, 200, 1, px(0), 'Room kept from screen edges and bars', { gate: ['title'] }), 'Title Edge Margin'),
    titleInOversize: spoken(spec('Fade-In Oversize', 0, 1, 0.01, share(0), 'Extra size it settles from; Fades in', { gate: ['title'] }), 'Title Fade-In Oversize'),
    titleInEase: spoken(spec('Fade-In Curve', 1, 8, 0.1, plain(1), 'Higher: appears fast, settles longer', { gate: ['title'] }), 'Title Fade-In Curve'),
    titleRiseEase: spoken(spec('Gathering Curve', 1, 8, 0.1, plain(1), 'Higher: rushes in, then eases; dust, hole', { gate: ['title'] }), 'Title Gathering Curve'),
    titleFlyGrowth: spoken(spec('Fly-Past Growth', 0, 40, 0.5, times(1), 'Sizes it gains by the end; Flies past', { gate: ['title'] }), 'Title Fly-Past Growth'),
    titleFlyEase: spoken(spec('Fly-Past Curve', 1, 8, 0.1, plain(1), 'Higher: hangs, then rushes; Flies past', { gate: ['title'] }), 'Title Fly-Past Curve'),
    titleOutGrowth: spoken(spec('Fade-Out Growth', 0, 1, 0.01, share(0), 'Size it gains as it goes; Fades out', { gate: ['title'] }), 'Title Fade-Out Growth'),
    titleOutEase: spoken(spec('Fade-Out Curve', 1, 8, 0.1, plain(1), 'Higher: holds, then goes; Fades out', { gate: ['title'] }), 'Title Fade-Out Curve'),
    titlePullLimit: spoken(spec('Strongest Hole', 1, 20, 0.5, times(1), 'Most a stronger hole counts, × default', { gate: ['title'] }), 'Title Strongest Hole'),
    titleSpeckSize: spoken(spec('Speck Size', 0.5, 12, 0.5, px(1), 'Size of a grain of the title\'s dust', { gate: ['title'] }), 'Title Speck Size'),
    titleCurrentSize: spoken(spec('Stream Width', 2, 80, 1, px(0), 'Width of the currents specks move in', { gate: ['title'] }), 'Title Stream Width'),
    titleBeyondSpeed: spoken(spec('Far Dust Speed', 0, 1, 0.01, plain(2), 'Fall speed of dust beyond Gravity Reach', { gate: ['title'] }), 'Title Far Dust Speed'),
    titleWink: spoken(spec('Wink Out', 0.01, 1, 0.01, share(0), 'Share of the fall a speck takes to vanish', { gate: ['title'] }), 'Title Wink Out'),
    titleSpiralRadius: spoken(spec('Spiral Pivot', 0.05, 1, 0.01, share(0), 'Distance that turns as set, % of height', { gate: ['title', 'titleSwirl'] }), 'Title Spiral Pivot'),
    titleSpiralMin: spoken(spec('Spiral Outer Turn', 0, 1, 0.05, times(2), 'Least the far part winds round', { gate: ['title', 'titleSwirl'] }), 'Title Spiral Outer Turn'),
    titleSpiralMax: spoken(spec('Spiral Inner Turn', 1, 12, 0.1, times(1), 'Most the near part winds round', { gate: ['title', 'titleSwirl'] }), 'Title Spiral Inner Turn'),
    titleBurnGrain: spoken(spec('Burn Tongues', 2, 120, 1, px(0), 'Size of the fire edge\'s large tongues', { gate: ['title'] }), 'Title Burn Tongues'),
    titleBurnFine: spoken(spec('Burn Teeth', 1, 40, 0.5, px(1), 'Size of the fire edge\'s small teeth', { gate: ['title'] }), 'Title Burn Teeth'),
    titleBurnEnds: spoken(spec('Burn From Ends', 0, 1, 0.01, share(0), '0 = all over at once · 1 = ends inward', { gate: ['title'] }), 'Title Burn From Ends'),
    titleBurnRim: spoken(spec('Burn Rim', 0, 8, 0.1, times(1), 'Glow of the burning edge, × Ember Color', { gate: ['title'] }), 'Title Burn Rim'),
    titleBurnRimWidth: spoken(spec('Burn Rim Width', 0.01, 0.5, 0.01, plain(2), 'Higher: a wider glowing edge', { gate: ['title'] }), 'Title Burn Rim Width'),
    titleFallFadeAt: spoken(spec('Fall Dims From', 0, 0.95, 0.01, share(0), 'Share of the fall when it starts to dim', { gate: ['title'] }), 'Title Fall Dims From'),
    titleFlyFadeAt: spoken(spec('Fly-Past Dims From', 0, 0.95, 0.01, share(0), 'Share of the flight when it starts to dim', { gate: ['title'] }), 'Title Fly-Past Dims From'),
    titleRiseLitBy: spoken(spec('Gathering Lit By', 0.05, 1, 0.01, share(0), 'Share of the arrival by which it is lit', { gate: ['title'] }), 'Title Gathering Lit By'),
    titleCurrentContrast: spoken(spec('Stream Contrast', 0, 6, 0.1, times(1), 'Higher: streams differ more in speed', { gate: ['title'] }), 'Title Stream Contrast'),
    titleOrderReach: spoken(spec('Vanish Order Reach', 0.05, 2, 0.01, share(0), 'Distance the order spans, % of height', { gate: ['title'] }), 'Title Vanish Order Reach'),
    titleCaptureEdge: spoken(spec('Horizon Edge', 0, 2, 0.01, share(0), 'Width dust fades over at the horizon', { gate: ['title'] }), 'Title Horizon Edge'),
    titleReachFade: spoken(spec('Reach Fade', 0.05, 4, 0.05, times(2), 'Width the pull fades over, × reach', { gate: ['title'] }), 'Title Reach Fade'),
    titleDustSize: spoken(spec('Dust Clump Size', 0.5, 40, 0.1, px(1), 'Size of the clumps in Dust Texture', { gate: ['title', 'titleDust'] }), 'Title Dust Clump Size'),
    titleDustClumps: spoken(spec('Dust Clumping', 0, 1, 0.01, share(0), '0 = each speck alone · 1 = soft clumps', { gate: ['title', 'titleDust'] }), 'Title Dust Clumping'),
    titleDustLow: spoken(spec('Dust Gaps', 0, 0.95, 0.01, plain(2), 'Higher: more of the letters left empty', { gate: ['title', 'titleDust'] }), 'Title Dust Gaps'),
    titleDustHigh: spoken(spec('Dust Solid', 0.05, 1.5, 0.01, plain(2), 'Lower: more of the letters fully lit', { gate: ['title', 'titleDust'] }), 'Title Dust Solid'),
    titleBurnMix: spoken(spec('Burn Tongue Share', 0, 1, 0.01, share(0), '0 = only small teeth · 1 = only tongues', { gate: ['title'] }), 'Title Burn Tongue Share'),
    titleBurnEdge: spoken(spec('Burn Edge', 0.005, 0.15, 0.005, plain(3), 'Higher: a softer edge where it burns', { gate: ['title'] }), 'Title Burn Edge'),
    titleTrailCopies: spoken(spec('Trail Copies', 0, 8, 1, count, 'Fainter copies the falling letters leave', { gate: ['title', 'titleTrail'] }), 'Title Trail Copies'),
    titleTrailLag: spoken(spec('Trail Spacing', 0.01, 0.5, 0.01, share(0), 'How far each copy lags, % of the fall', { gate: ['title', 'titleTrail'] }), 'Title Trail Spacing')
  }),
  ...within('space-grid', {
    gridCell: curved(spoken(spec('Spacing', 2, 40, 0.5, percent(1), 'Cell of the sheet and the lensed grid'), 'Grid Spacing'), 2),
    gridSheet: spoken(spec('Sheet', 0, 1, 0.01, share(0), 'Curved sheet under the hole; 0 = off'), 'Sheet Brightness'),
    gridTilt: spec('Sheet Tilt', 0, 85, 1, deg(0), '0° = from above · higher: from the side', { mode: 'flat' }),
    // The well is laid only while something stands on the sheet (advance, where it lays the sheet)
    gridDepth: spec('Well Depth', 0, 12, 0.1, radii(1), 'Depth of the dent, in hole radii; 0 = flat', {
      real: 'none', gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines']
    }),
    gridRings: spoken(spec('Rings', 0, GRID_LINES_PER_SIDE, 1, count, 'Rings at equal steps of depth; 0 = squares', { gate: ['gridSheet'] }), 'Sheet Rings'),
    gridRide: spoken(spec('Particles on Sheet', 0, 1, 0.01, share(0), 'Share of the field living on the sheet'), 'Particles on Sheet'),
    gridRideOrbit: spoken(spec('Sheet Orbit', 0, 1.5, 0.01, share(0), 'Birth speed round the hole; 0 = falls in', { gate: ['gridRide'] }), 'Sheet Orbit'),
    gridSpokes: spoken(spec('Spokes', 0, 64, 2, count, 'Lines out from the hole, drawn with Rings', { gate: ['gridSheet', 'gridRings'] }), 'Sheet Spokes'),
    gridLattice: spoken(spec('Lattice', 0, 1, 0.01, share(0), 'Lattice of space around the hole; 0 = off'), 'Lattice Brightness'),
    gridLatticeCell: curved(spec('Lattice Spacing', 0.5, 20, 0.1, radii(1), 'Lattice cell, in hole radii', { gate: ['gridLattice'] }), 2),
    gridLatticeWarp: curved(spec('Lattice Pull', 0, 30, 0.1, plain(1), 'How far nodes are drawn in; 0 = straight', { gate: ['gridLattice'] }), 2),
    gridSky: spoken(spec('Lensed Grid', 0, 1, 0.01, share(0), 'Flat grid seen through the lens; 0 = off'), 'Lensed Grid Brightness'),
    gridSkyPull: spoken(spec('Grid Pull', 0, 20, 0.1, plain(1), 'Grid drawn in toward the hole; 0 = flat', { real: 'none', gate: ['gridSky'] }), 'Lensed Grid Pull'),
    gridHorizon: spoken(spec('Horizon Grid', 0, 1, 0.01, share(0), 'Grid on the horizon itself; 0 = off'), 'Horizon Grid Brightness'),
    gridHorizonCells: curved(spoken(spec('Horizon Cells', 2, 36, 1, count, 'Cells from pole to pole', { gate: ['gridHorizon'] }), 'Horizon Grid Cells'), 2),
    gridHorizonPace: curved(spoken(spec('Horizon Pace', 0, 20, 0.1, perSecond(1), 'Hole\'s time (M) a second; 0 = still', { gate: ['gridHorizon'] }), 'Horizon Grid Pace'), 2),
    gridHorizonLine: curved(spoken(spec('Horizon Grid Line', 0.25, 6, 0.05, px(2), 'Width of the horizon grid\'s lines', { gate: ['gridHorizon'] }), 'Horizon Grid Line Width'), 2),
    gridHorizonHaze: spoken(spec('Horizon Haze', 0, 1, 0.01, share(0), 'Light of lines too dense to draw', { gate: ['gridHorizon'] }), 'Horizon Grid Haze'),
    gridSkyLine: curved(spoken(spec('Lensed Grid Line', 0.25, 20, 0.05, px(2), 'Width of the lensed grid\'s lines', { gate: ['gridSky'] }), 'Lensed Grid Line Width'), 2),
    gridSkyHaze: curved(spoken(spec('Pull Haze From', 1, 200, 0.5, px(1), 'Pulled cell size where lines turn to haze', { gate: ['gridSky', 'gridSkyPull'] }), 'Lensed Grid Pull Haze From'), 3),
    gridSkyHazeSpan: spoken(spec('Pull Haze Span', 0.05, 0.95, 0.01, share(0), 'Higher: lines fade into haze more slowly', { gate: ['gridSky', 'gridSkyPull'] }), 'Lensed Grid Pull Haze Span'),
    gridSkySphere: spoken(spec('Grid on Sphere', 0, 1, 0.01, share(0), 'Lensed grid on a box (0) or a sphere (1)', { gate: ['gridSky'] }), 'Lensed Grid on Sphere'),
    gridSkySlant: spoken(spec('Grid Slant', 0, 2, 0.01, plain(2), 'How lines keep their width at the edges', { gate: ['gridSky'] }), 'Lensed Grid Slant'),
    gridSkyDecades: spoken(spec('Grid Decades', 0, 1, 0.01, share(0), 'Lines at every power of ten of the cell', { gate: ['gridSky'] }), 'Lensed Grid Decades'),
    gridSkyZoom: spoken(spec('Grid Zoom', 0, 100, 0.001, plain(3), 'Powers of ten the lensed grid shrank by', { gate: ['gridSky'] }), 'Lensed Grid Zoom'),
    gridHorizonHazeFrom: curved(spoken(spec('Horizon Haze From', 0.5, 40, 0.1, px(1), 'Cell size where lines start to haze', { gate: ['gridHorizon'] }), 'Horizon Grid Haze From'), 2),
    gridHorizonHazeTo: curved(spoken(spec('Horizon Haze Full', 0.1, 40, 0.1, px(1), 'Cell size where the haze is whole', { gate: ['gridHorizon'] }), 'Horizon Grid Haze Full'), 3),
    gridHorizonCellsAround: spoken(spec('Horizon Cells Around', 0, 72, 1, count, 'Cells round the equator; 0 = square', { words: value => value > 0 ? undefined : 'square', gate: ['gridHorizon'] }), 'Horizon Grid Cells Around'),
    gridHorizonShift: spoken(spec('Horizon Shift', 0, 1, 0.01, share(0), 'Lines blue/red by the horizon\'s turn', { gate: ['gridHorizon', 'blackHoleSpin|companionSize'] }), 'Horizon Grid Shift'),
    gridHorizonCompanion: spoken(spec('Second Hole Grid', 0, 1, 0.01, share(0), 'Horizon grid on the second hole too', { gate: ['gridHorizon', 'companionSize'] }), 'Horizon Grid on Second Hole'),
    gridLine: curved(spoken(spec('Sheet Line', 0.25, 12, 0.05, px(2), 'Width of the sheet\'s lines', { gate: ['gridSheet'] }), 'Sheet Line Width'), 2),
    gridLineNear: curved(spoken(spec('Near Line', 1, 20, 0.1, times(1), 'Most the lines widen near the camera', { gate: ['gridSheet'] }), 'Sheet Near Line Width'), 2),
    gridSpan: curved(spoken(spec('Sheet Span', 0.2, 8, 0.1, times(1), 'How far the sheet reaches, in long sides'), 'Sheet Span'), 2),
    gridFade: spoken(spec('Sheet Edge Fade', 0.01, 1, 0.01, share(0), 'Share of the span the sheet fades over'), 'Sheet Edge Fade'),
    gridClearing: spoken(spec('Hole Clearing', 0, 5, 0.01, radii(2), 'Lines gone this near a hole, in radii', { gate: ['gridSheet'] }), 'Sheet Hole Clearing'),
    gridClearingEdge: spoken(spec('Clearing Edge', 0, 10, 0.01, radii(2), 'Lines whole this far from a hole, radii', { gate: ['gridSheet'] }), 'Sheet Clearing Edge'),
    gridWaveLift: curved(spoken(spec('Wave Lift', 0, 40, 0.5, times(1), 'Height of a wave on the sheet, × the sky\'s'), 'Sheet Wave Lift'), 2),
    gridWaveOrbit: spoken(spec('Wave Turn', 0, 1, 0.05, share(0), '0 = with the wells · 1 = with the orbit', { gate: ['companionSize'] }), 'Sheet Wave Turn'),
    gridRideDepth: curved(spoken(spec('Ride Depth', 0.1, 400, 0.1, radii(1), 'Slab that rides the sheet, in hole radii', { gate: ['gridRide'] }), 'Sheet Ride Depth'), 3),
    gridRingSpacing: spoken(spec('Ring Spacing', 0, 1, 0.01, share(0), '0 = equal steps of depth · 1 = equal radii', { gate: ['gridSheet', 'gridRings'] }), 'Sheet Ring Spacing'),
    gridLift: spoken(spec('Sheet Lift', 0, 1, 0.01, share(0), 'Share of the well the sheet is lifted by'), 'Sheet Lift'),
    gridWellShape: spoken(spec('Well Shape', 0, 1, 0.01, share(0), '0 = slowed time · 1 = curved space'), 'Sheet Well Shape'),
    gridWellWidth: curved(spoken(spec('Well Width', 0.5, 8, 0.05, times(2), '1 = the real well · higher: wider bowl', { real: 1 }), 'Well Width'), 2),
    gridWell2Bottom: spoken(spec('Second Well Reach', 0, 1, 0.01, share(0), 'Second well reaches its hole · 0 = own', { gate: ['companionSize'] }), 'Sheet Second Well Reach'),
    gridLensed: spoken(spec('Sheet Through Lens', 0, 1, 0.01, share(0), 'Sheet behind the holes seen through lens', { gate: ['gridSheet'] }), 'Sheet Through Lens'),
    gridRideStretch: spoken(spec('Ride Keeps Light', 0, 1, 0.01, share(0), 'Stretched stroke keeps its light; 1 = full', { gate: ['gridRide'] }), 'Sheet Ride Keeps Light'),
    gridRideSoft: spoken(spec('Ride Edge', 0.01, 1, 0.01, share(0), 'Share of the slab the ride fades over', { gate: ['gridRide'] }), 'Sheet Ride Edge'),
    gridRideFar: spoken(spec('Ride Far Side', 0, 4, 0.05, times(2), 'Slab past the sheet, × Ride Depth', { gate: ['gridRide'] }), 'Sheet Ride Far Side'),
    gridRideWave: spoken(spec('Ride the Waves', 0, 1, 0.01, share(0), 'Share of the sheet\'s waves riders follow', { gate: ['gridRide'] }), 'Sheet Ride the Waves'),
    gridRideCut: spoken(spec('Ride Near Cut', 0, 1, 0.01, share(0), 'Share cut at the near plane; rest dropped', { gate: ['gridRide'] }), 'Sheet Ride Near Cut'),
    gridThroatGlow: curved(spoken(spec('Throat Glow', 0, 8, 0.05, times(2), 'Lines brighter down the well; 0 = even', { gate: ['gridSheet'] }), 'Sheet Throat Glow'), 2),
    gridThroatCurve: curved(spoken(spec('Throat Curve', 0.25, 8, 0.05, plain(2), 'Higher: glow only at the very bottom', { gate: ['gridSheet', 'gridThroatGlow'] }), 'Sheet Throat Curve'), 2),
    gridLatticeLine: curved(spoken(spec('Lattice Line', 0.25, 12, 0.05, px(2), 'Width of the lattice\'s lines', { gate: ['gridLattice'] }), 'Lattice Line Width'), 2),
    gridLatticeGain: spoken(spec('Lattice Gain', 0, 8, 0.05, times(2), 'Lattice brightness, × the grids\' color', { gate: ['gridLattice'] }), 'Lattice Gain'),
    gridLatticeReach: spoken(spec('Lattice Reach', 1, LATTICE_LINES_PER_SIDE, 0.1, cells(1), 'How far the lattice reaches, in cells', { gate: ['gridLattice'] }), 'Lattice Reach'),
    gridLatticeFade: spoken(spec('Lattice Edge Fade', 0.01, 1, 0.01, share(0), 'Share of its reach the lattice fades over', { gate: ['gridLattice'] }), 'Lattice Edge Fade'),
    gridLatticeNear: curved(spoken(spec('Lattice Near Fade', 0.05, 2, 0.05, share(0), 'Lines fade this near the camera', { gate: ['gridLattice'] }), 'Lattice Near Fade'), 2),
    gridLatticeFar: spoken(spec('Lattice Far Dim', 0, 1, 0.01, share(0), 'Light kept by lines far behind the hole', { gate: ['gridLattice'] }), 'Lattice Far Dim'),
    gridLatticeNearEdge: spoken(spec('Lattice Near Edge', 0, 0.95, 0.05, share(0), 'Share of the near fade where lines end', { gate: ['gridLattice'] }), 'Lattice Near Edge'),
    gridLatticeUnit: curved(spoken(spec('Lattice Unit, No Hole', 0.01, 0.5, 0.01, share(0), 'Cell unit with no hole, of the short side', { gate: ['!blackHoleSize|!blackHoleFormed'] }), 'Lattice Unit Without Hole'), 2)
  }),
  ...within('sheet-light', {
    gridLight: curved(spoken(spec('Sheet Light', 0, 8, 0.05, times(2), 'Holes\' light on the sheet\'s lines; 0 = off', { gate: ['gridSheet'] }), 'Sheet Light'), 2),
    gridLightReach: curved(spoken(spec('Light Reach', 0.25, 40, 0.05, radii(2), 'Light falls to half here, in radii', { gate: ['gridSheet', 'gridLight'] }), 'Sheet Light Reach'), 2),
    gridFront: curved(spoken(spec('Light Front', 0, 8, 0.05, times(2), 'Flash over the sheet\'s lines; 0 = none', { gate: ['gridSheet'] }), 'Sheet Light Front'), 2),
    gridFrontX: spoken(spec('Front Place X', -60, 60, 0.1, radii(1), 'Where the flash is, right of the well', { gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Place X'),
    gridFrontY: spoken(spec('Front Place Y', -60, 60, 0.1, radii(1), 'Where the flash is, away from the camera', { gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Place Y'),
    gridFrontRun: curved(spoken(spec('Front Run', 0, 120, 0.05, radii(2), 'How far the flash has run, in radii', { gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Run'), 2),
    gridFrontWidth: curved(spoken(spec('Front Width', 0.1, 20, 0.05, radii(2), 'Width of the lit band, in radii', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Width'), 2),
    gridFrontLead: spoken(spec('Front Lead', 0, 1, 0.01, share(0), 'Share of the band rising at its front', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Lead'),
    gridFrontPhotons: curved(spoken(spec('Photons', 0, 8, 0.05, times(2), 'Light of the flash as photons; 0 = none'), 'Sheet Light Front Photons'), 2),
    gridBeams: curved(spoken(spec('Sheet Beams', 0, 8, 0.05, times(2), 'Two beams along the dented sheet; 0 = none'), 'Sheet Beams'), 2),
    gridBeamX: spoken(spec('Beam Start', -60, 60, 0.1, radii(1), 'Where both beams start, right of the well', { gate: ['gridBeams'] }), 'Sheet Beam Start'),
    gridBeamNear: spoken(spec('Beam Near', 0, 20, 0.05, radii(2), 'How close the near beam passes the well', { gate: ['gridBeams'] }), 'Sheet Beam Near'),
    gridBeamFar: spoken(spec('Beam Far', 0, 60, 0.1, radii(1), 'How far the far beam passes the well', { gate: ['gridBeams'] }), 'Sheet Beam Far'),
    gridBeamRun: curved(spoken(spec('Beam Run', 0, 60, 0.05, radii(2), 'How far both beams have run, in radii', { gate: ['gridBeams'] }), 'Sheet Beam Run'), 2),
    gridBeamTrail: curved(spoken(spec('Beam Trail', 0, 30, 0.05, radii(2), 'Trail behind each beam, in radii', { gate: ['gridBeams'] }), 'Sheet Beam Trail'), 2),
    gridBeamWidth: curved(spoken(spec('Beam Width', 0.25, 12, 0.05, px(2), 'Width of a beam\'s stroke', { gate: ['gridBeams'] }), 'Sheet Beam Width'), 2),
    gridBeamFade: curved(spoken(spec('Beam Fade', 0.05, 20, 0.05, radii(2), 'Run a beam at the throat fades over', { gate: ['gridBeams'] }), 'Sheet Beam Fade'), 2),
    gridPhotonCount: curved(spoken(spec('Photon Count', 64, MAX_PHOTONS, 64, count, 'How many photons the flash sends', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Count'), 2),
    gridPhotonTrail: curved(spoken(spec('Photon Trail', 0, 30, 0.05, radii(2), 'Trail behind each photon, in radii', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Trail'), 2),
    gridPhotonWidth: curved(spoken(spec('Photon Width', 0.25, 8, 0.05, px(2), 'Width of a photon\'s stroke', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Width'), 2),
    gridPhotonFade: curved(spoken(spec('Photon Fade', 0.05, 20, 0.05, radii(2), 'Run a fallen photon fades over', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Fade'), 2),
    gridFrontGhost: spoken(spec('Front Ghost', 0, 1, 0.01, share(0), 'Ring where the light would be with no hole', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Ghost'),
    gridFrontPulses: spoken(spec('Front Pulses', 1, 16, 1, count, 'Flashes one after another; 1 = one', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Pulses'),
    gridFrontPulseGap: curved(spoken(spec('Front Pulse Gap', 0.2, 20, 0.05, radii(2), 'Run between the flashes, in radii', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Pulse Gap'), 2),
    gridFrontStrength: curved(spoken(spec('Front Strength', 1, 20, 0.05, times(2), 'Hole\'s pull on light, × the real one', { real: 1, gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Strength'), 2),
    gridFrontField: spoken(spec('Front Field', 0, 30, 0.1, radii(1), 'Where the field for light ends; 0 = none', { gate: ['gridFront|gridFrontFieldLine'] }), 'Sheet Front Field'),
    gridFrontFieldEven: spoken(spec('Front Field Even', 0, 1, 0.01, share(0), 'Slowing even across the field; 0 = hole\'s', { gate: ['gridSheet', 'gridFront', 'gridFrontField'] }), 'Sheet Front Field Even'),
    gridFrontFieldLine: curved(spoken(spec('Front Field Line', 0, 4, 0.05, times(2), 'Dashed circle at the field\'s edge; 0 = off', { gate: ['gridFrontField'] }), 'Sheet Front Field Line'), 2),
    gridFrontFieldWidth: curved(spoken(spec('Field Line Width', 0.25, 12, 0.05, px(2), 'Width of the field\'s dashed circle', { gate: ['gridFrontField', 'gridFrontFieldLine'] }), 'Sheet Front Field Line Width'), 2)
  }),
  ...within('sheet-marks', {
    lightPath: curved(spec('Light Path', 0, 8, 0.05, times(2), 'Traced light, source to observer; 0 = none'), 2),
    lightPathRun: spec('Path Drawn', 0, 1, 0.005, share(1), 'Share of the light\'s trip drawn; 1 = all', { gate: ['lightPath'] }),
    lightPathSourceX: spoken(spec('Source X', -60, 60, 0.01, radii(2), 'Light\'s source, right of the well', { gate: ['lightPath|lightPathStraight'] }), 'Light Path Source X'),
    lightPathSourceY: spoken(spec('Source Y', -60, 60, 0.01, radii(2), 'Light\'s source, away from the camera', { gate: ['lightPath|lightPathStraight'] }), 'Light Path Source Y'),
    lightPathObserverX: spoken(spec('Observer X', -60, 60, 0.01, radii(2), 'Where the light ends, right of the well', { gate: ['lightPath|lightPathStraight'] }), 'Light Path Observer X'),
    lightPathObserverY: spoken(spec('Observer Y', -60, 60, 0.01, radii(2), 'Where it ends, away from the camera', { gate: ['lightPath|lightPathStraight'] }), 'Light Path Observer Y'),
    lightPathStraight: curved(spec('Straight Path', 0, 8, 0.05, times(2), 'Its way with no body; 0 = none'), 2),
    lightPathSide: spoken(spec('Path Side', -1, 1, 2, plain(0), 'Side of the body the light passes', { words: value => value > 0 ? 'left' : 'right', gate: ['lightPath'] }), 'Light Path Side'),
    lightPathStrength: curved(spoken(spec('Path Field', 1, 20, 0.05, times(2), 'Pull on the light, × the real one', { real: 1, gate: ['lightPath'] }), 'Light Path Field'), 2),
    lightPathWidth: curved(spoken(spec('Path Width', 0.25, 12, 0.05, px(2), 'Width of the light path\'s stroke', { gate: ['lightPath'] }), 'Light Path Width'), 2),
    lightPathArrow: curved(spoken(spec('Path Arrow', 0, 40, 0.5, px(1), 'Arrowhead at the light\'s head; 0 = none', { gate: ['lightPath'] }), 'Light Path Arrow'), 2),
    lightPathStraightWidth: curved(spoken(spec('Straight Width', 0.25, 12, 0.05, px(2), 'Width of the straight path\'s stroke', { gate: ['lightPathStraight'] }), 'Straight Path Width'), 2),
    lightPathDash: curved(spoken(spec('Straight Dash', 0, 4, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { gate: ['lightPathStraight'] }), 'Straight Path Dash'), 2),
    spinAxisLine: curved(spec('Spin Axis Line', 0, 4, 0.05, times(2), 'The spin\'s axis and turn; 0 = none'), 2),
    spinAxisLength: curved(spoken(spec('Axis Length', 0.5, 30, 0.01, radii(2), 'How far past the centre, in radii', { gate: ['spinAxisLine'] }), 'Spin Axis Length'), 2),
    spinAxisTurn: curved(spoken(spec('Turn Arrow', 0, 10, 0.01, radii(2), 'Arrow round the axis, radius; 0 = none', { gate: ['spinAxisLine'] }), 'Spin Axis Turn Arrow'), 2),
    spinAxisTurnAt: spoken(spec('Turn Arrow Height', -30, 30, 0.01, radii(2), 'Arrow\'s height up the axis, in radii', { gate: ['spinAxisLine', 'spinAxisTurn'] }), 'Spin Axis Turn Arrow Height'),
    spinAxisTurnArc: spoken(spec('Turn Arrow Arc', 0.05, 1, 0.01, share(0), 'Share of a turn the arrow spans', { gate: ['spinAxisLine', 'spinAxisTurn'] }), 'Spin Axis Turn Arrow Arc'),
    spinAxisWidth: curved(spoken(spec('Axis Width', 0.25, 12, 0.05, px(2), 'Width of the axis and its arrow', { gate: ['spinAxisLine'] }), 'Spin Axis Width'), 2),
    spinAxisDash: curved(spoken(spec('Axis Dash', 0, 4, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { gate: ['spinAxisLine'] }), 'Spin Axis Dash'), 2),
    spinAxisHead: curved(spoken(spec('Turn Arrow Head', 0, 40, 0.5, px(1), 'Head of the turn arrow; 0 = none', { gate: ['spinAxisLine', 'spinAxisTurn'] }), 'Spin Axis Turn Arrow Head'), 2),
    dragRings: curved(spec('Drag Rings', 0, 4, 0.05, times(2), 'Rings frame dragging turns; 0 = none'), 2),
    dragRingCount: spoken(spec('Ring Count', 1, 6, 1, count, 'How many rings round the body', { gate: ['dragRings'] }), 'Drag Ring Count'),
    dragRingInner: curved(spoken(spec('Ring Radius', 1, 30, 0.05, radii(2), 'First ring, in the well\'s radii', { gate: ['dragRings'] }), 'Drag Ring Radius'), 2),
    dragRingGap: curved(spoken(spec('Ring Gap', 1.05, 4, 0.01, times(2), 'Each next ring this many times out', { gate: ['dragRings'] }), 'Drag Ring Gap'), 2),
    dragRingPace: curved(spoken(spec('Ring Pace', 0, 10000, 0.01, times(2), 'Turn rate, × the drag\'s own; 1 = real', { real: 1, gate: ['dragRings'] }), 'Drag Ring Pace'), 3),
    dragRingArcs: spoken(spec('Ring Arcs', 1, 6, 1, count, 'Arrowed arcs on each ring', { gate: ['dragRings'] }), 'Drag Ring Arcs'),
    dragRingArc: spoken(spec('Ring Arc', 0.05, 1, 0.01, share(0), 'Share of its slot each arc spans', { gate: ['dragRings'] }), 'Drag Ring Arc'),
    dragRingWidth: curved(spoken(spec('Ring Width', 0.25, 12, 0.05, px(2), 'Width of the rings\' arcs', { gate: ['dragRings'] }), 'Drag Ring Width'), 2),
    dragRingHead: curved(spoken(spec('Ring Head', 0, 40, 0.5, px(1), 'Arrowhead on each arc; 0 = none', { gate: ['dragRings'] }), 'Drag Ring Head'), 2),
    fieldLines: curved(spec('Field Lines', 0, 4, 0.05, times(2), 'The magnetic field\'s lines; 0 = none', { gate: ['magnet|neutronStar'] }), 2),
    fieldKind: spoken(choice('Field Kind', FIELD_KINDS, 'Jets\' field or a star\'s dipole', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar'] }), 'Field Line Kind'),
    fieldLineFeet: spoken(spec('Line Feet', 1, 4, 1, count, 'Rings of feet; for a dipole, its shells', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar'] }), 'Field Line Feet'),
    fieldLineCount: spoken(spec('Line Count', 1, 12, 1, count, 'Lines round the axis from each foot', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar'] }), 'Field Line Count'),
    fieldLineLength: curved(spoken(spec('Line Length', 1, 200, 0.5, radii(1), 'How far the lines reach, in radii', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar'] }), 'Field Line Length'), 2),
    fieldLinePace: curved(spoken(spec('Line Pace', 0, 1, 0.001, times(3), 'Turn rate, × the lines\' own; 1 = real', { real: 1, gate: ['fieldLines', 'magnet'] }), 'Field Line Pace'), 3),
    fieldLineTwist: spoken(spec('Line Twist', 0, 1, 0.01, share(0), 'Winding past the lever; 100% = real', { real: 1, gate: ['fieldLines', 'magnet'] }), 'Field Line Twist'),
    fieldLineWidth: curved(spoken(spec('Line Width', 0.25, 12, 0.05, px(2), 'Width of the field lines\' stroke', { gate: ['fieldLines', 'magnet|neutronStar'] }), 'Field Line Width'), 2),
    fieldLineDash: curved(spoken(spec('Line Dash', 0, 4, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { gate: ['fieldLines', 'magnet|neutronStar'] }), 'Field Line Dash'), 2)
  }),
  ...within('stars', {
    starsBrightness: curved(spoken(spec('Brightness', 0, 10, 0.05, times(2), 'Brightness of the background stars'), 'Star Brightness'), 2),
    starDensity: spoken(spec('Density', 0, 1, 0.01, share(0), 'Share of grid cells that hold a star', { gate: ['starsBrightness'] }), 'Star Density'),
    starCell: curved(spoken(spec('Spacing', 4, 200, 1, px(0), 'Grid cell size; smaller packs stars closer', { gate: ['starsBrightness'] }), 'Star Spacing'), 2),
    starsSize: curved(spoken(spec('Size', 0.5, 48, 0.05, px(2), 'Width of a star\'s point of light', { gate: ['starsBrightness'] }), 'Star Size'), 3),
    starsTwinkle: spoken(spec('Twinkle', 0, 0.5, 0.01, share(0), 'Share of a star\'s light that flickers', { gate: ['starsBrightness'] }), 'Star Twinkle'),
    starsTwinkleSpeed: curved(spoken(spec('Twinkle Speed', 0, 20, 0.1, times(1), 'How fast the stars flicker; 0 = still', { gate: ['starsBrightness', 'starsTwinkle'] }), 'Star Twinkle Speed'), 2),
    starsFaintest: spoken(spec('Faintest', 0, 1, 0.01, share(0), 'Faintest star, share of the brightest', { gate: ['starsBrightness'] }), 'Faintest Star'),
    starsPlacement: spoken(spec('Placement', 0, 1, 0.01, share(0), 'Share of its cell a star may stand in', { gate: ['starsBrightness'] }), 'Star Placement'),
    starsPerCell: spoken(spec('Per Cell', 1, 4, 1, count, 'Most stars a cell of the grid holds', { gate: ['starsBrightness'] }), 'Stars per Cell'),
    starsNeighbors: spoken(spec('Neighbors', 0, 2, 1, count, 'Higher: wide stars are not cut off', { gate: ['starsBrightness'] }), 'Star Neighbors'),
    starsCellWarp: spoken(spec('Cell Warp', 0, 1, 0.01, share(0), 'Cells of equal angles (1) or lengths', { gate: ['starsBrightness'] }), 'Star Cell Warp'),
    starsSkyEven: spoken(spec('Even Sky', 0, 1, 0.01, share(0), 'Star chance follows sky a cell covers', { gate: ['starsBrightness'] }), 'Star Even Sky'),
    skyCenter: spec('Sky Center', 0, 1, 0.01, share(0), 'Sky centred on screen (0) or field (1)'),
    skySize: spec('Sky Size', 0, 4000, 10, px(0), 'Sphere radius; 0 = the focal length', { words: value => value > 0 ? undefined : 'focal' }),
    skyLight: spec('Sky Light', 0, 1, 0.01, share(0), 'Share of the sky\'s light let through'),
    starFlare: spoken(spec('Flare', 0, 10, 0.1, times(1), 'Star flash as the light front passes', { gate: ['starsBrightness', 'blast'] }), 'Stars Flare'),
    starFlareDecay: spoken(spec('Flare Decay', 0.02, 3, 0.01, seconds(2), 'Higher: stars stay flared longer', { gate: ['starsBrightness', 'blast', 'starFlare'] }), 'Stars Flare Decay')
  }),
  ...within('nebula', {
    nebula: spoken(spec('Brightness', 0, 3, 0.01, times(2), 'Glowing clouds behind the stars; 0 = off'), 'Nebula Brightness'),
    nebulaScale: curved(spoken(spec('Cloud Size', 20, 2000, 1, px(0), 'Size of the nebula\'s clouds', { gate: ['nebula'] }), 'Nebula Cloud Size'), 3),
    nebulaSparseness: spoken(spec('Sparseness', 0, 0.95, 0.01, share(0), 'Higher: fewer, thinner clouds', { gate: ['nebula'] }), 'Nebula Sparseness'),
    nebulaEdge: spoken(spec('Cloud Edges', 0.02, 1, 0.01, plain(2), 'Higher: softer cloud edges', { gate: ['nebula'] }), 'Nebula Cloud Edges'),
    nebulaWarp: curved(spoken(spec('Curl', 0, 15, 0.05, plain(2), 'Higher: clouds curl into wisps', { gate: ['nebula'] }), 'Nebula Curl'), 2),
    nebulaContrast: spoken(spec('Cloud Contrast', 0, 1, 0.01, share(0), 'Higher: thick clouds outshine haze', { gate: ['nebula'] }), 'Nebula Cloud Contrast'),
    nebulaGrain: spoken(spec('Grain', 0, 1, 0.01, share(0), 'Fine grain over the clouds', { gate: ['nebula'] }), 'Nebula Grain'),
    nebulaDrift: curved(spoken(spec('Drift Speed', 0, 200, 0.5, pxPerSecond(1), 'How fast the clouds drift; 0 = still', { gate: ['nebula'] }), 'Nebula Drift Speed'), 2),
    nebulaDriftAngle: spoken(spec('Drift Direction', -180, 180, 1, deg(0), 'Drift way; 0° = right · 90° = up', { gate: ['nebula', 'nebulaDrift'] }), 'Nebula Drift Direction'),
    nebulaPatch: curved(spoken(spec('Patch Size', 0.5, 20, 0.1, times(1), 'Second color patches, in clouds across', { gate: ['nebula'] }), 'Nebula Patch Size'), 2),
    nebulaPatchShare: spoken(spec('Patch Share', 0, 1, 0.01, share(0), 'Share of sky in the second color', { gate: ['nebula'] }), 'Nebula Patch Share'),
    nebulaPatchSoftness: spoken(spec('Patch Softness', 0.02, 1, 0.01, plain(2), 'Higher: softer turn between colors', { gate: ['nebula'] }), 'Nebula Patch Softness'),
    nebulaCore: spoken(spec('Core Glow', 0, 1, 0.01, share(0), 'Thickest clouds turn Core Color; 0 = off', { gate: ['nebula'] }), 'Nebula Core Glow'),
    nebulaCoreFrom: spoken(spec('Core From', 0, 0.99, 0.01, share(0), 'Cloud thickness the core color starts at', { gate: ['nebula', 'nebulaCore'] }), 'Nebula Core From'),
    nebulaDriftFollow: spoken(spec('Drift Follows Camera', 0, 1, 0.01, share(0), '3D: drift on screen (1) or in space (0)', { gate: ['nebula', 'nebulaDrift'], mode: '3d' }), 'Nebula Drift Follows Camera'),
    nebulaDetail: spoken(spec('Detail', 1, 8, 0.1, plain(1), 'Layers of noise the clouds are made of', { gate: ['nebula'] }), 'Nebula Detail'),
    nebulaLacunarity: spoken(spec('Layer Scale', 1.2, 4, 0.05, times(2), 'Each layer this many times finer', { gate: ['nebula'] }), 'Nebula Layer Scale'),
    nebulaRoughness: spoken(spec('Roughness', 0.1, 0.9, 0.01, share(0), 'Higher: fine layers show more', { gate: ['nebula'] }), 'Nebula Roughness'),
    nebulaCurlSize: curved(spoken(spec('Curl Size', 0.1, 4, 0.05, times(2), 'Higher: finer, tighter curls', { gate: ['nebula', 'nebulaWarp'] }), 'Nebula Curl Size'), 2),
    nebulaGrainSize: curved(spoken(spec('Grain Size', 0.2, 8, 0.05, times(2), 'Higher: finer grain', { gate: ['nebula', 'nebulaGrain'] }), 'Nebula Grain Size'), 2)
  }),
  ...within('web', {
    cosmicWeb: spoken(spec('Brightness', 0, 3, 0.01, times(2), 'The cosmic web of galaxies; 0 = off'), 'Cosmic Web Brightness'),
    cosmicWebCell: curved(spoken(spec('Void Size', 0.05, 2000, 0.01, percent(2), 'A void\'s width, % of the short side', { gate: ['cosmicWeb'] }), 'Cosmic Web Void Size'), 3),
    cosmicWebWidth: spoken(spec('Filament Width', 0.01, 0.3, 0.005, share(1), 'Filaments\' half width, share of a void', { gate: ['cosmicWeb'] }), 'Cosmic Web Filament Width'),
    cosmicWebGalaxies: curved(spoken(spec('Galaxies', 4, 120, 1, count, 'Galaxy places across one void', { gate: ['cosmicWeb'] }), 'Cosmic Web Galaxies'), 2),
    cosmicWebSize: spoken(spec('Galaxy Size', 0.02, 0.5, 0.01, share(0), 'A galaxy\'s width, share of the gap', { gate: ['cosmicWeb'] }), 'Cosmic Web Galaxy Size'),
    cosmicWebHole: curved(spoken(spec('Clear Middle', 0, 400, 0.1, percent(1), 'Web faded round the middle, % short side', { gate: ['cosmicWeb'] }), 'Cosmic Web Clear Middle'), 3),
    cosmicWebFill: spoken(spec('Fill', 0.05, 1, 0.01, share(0), 'Share of galaxy places that hold one', { gate: ['cosmicWeb'] }), 'Cosmic Web Fill'),
    cosmicWebClusters: curved(spoken(spec('Cluster Light', 0, 8, 0.05, times(2), 'Galaxies where three filaments meet', { gate: ['cosmicWeb'] }), 'Cosmic Web Cluster Light'), 2),
    cosmicWebVoids: curved(spoken(spec('Void Galaxies', 0, 0.5, 0.005, share(1), 'Galaxies inside the voids; 0 = empty', { gate: ['cosmicWeb'] }), 'Cosmic Web Void Galaxies'), 2),
    cosmicWebSuper: curved(spoken(spec('Size', 1, 12, 0.1, times(1), 'A supercluster\'s cell, in voids across', { gate: ['cosmicWeb'] }), 'Cosmic Web Supercluster Size'), 2),
    cosmicWebSuperContrast: spoken(spec('Contrast', 0, 1, 0.01, share(0), 'Rich filaments against bare; 0 = alike', { gate: ['cosmicWeb'] }), 'Cosmic Web Supercluster Contrast')
  }),
  ...within('plasma', {
    plasma: spoken(spec('Brightness', 0, 3, 0.01, times(2), 'The young universe\'s glowing wall; 0 = off'), 'Plasma Brightness'),
    plasmaRadius: curved(spoken(spec('Last Scattering', 0, 400, 0.1, percent(1), 'Radius of the plasma\'s wall, % short side', { gate: ['plasma'] }), 'Plasma Last Scattering'), 3),
    plasmaDepth: curved(spoken(spec('Depth', 0, 100, 0.1, percent(1), 'How far past the wall it is hottest', { gate: ['plasma'] }), 'Plasma Depth'), 3),
    plasmaGrain: curved(spoken(spec('Mottle Size', 2, 400, 1, px(0), 'Size of the plasma\'s mottles', { gate: ['plasma'] }), 'Plasma Mottle Size'), 3),
    plasmaMottle: spoken(spec('Mottling', 0, 1, 0.01, share(0), 'Mottles\' share of the plasma\'s light', { gate: ['plasma'] }), 'Plasma Mottling'),
    plasmaBoil: spoken(spec('Boil', 0, 3, 0.01, perSecond(2), 'How fast the mottles change', { gate: ['plasma'] }), 'Plasma Boil'),
    plasmaWall: spoken(spec('Wall Light', 0, 1, 0.01, share(0), 'Light at the wall, share of the hottest', { gate: ['plasma'] }), 'Plasma Wall Light')
  }),
  ...within('bloom', {
    bloom: curved(spoken(spec('Bloom', 0, 12, 0.01, times(2), 'Glow round bright things; 0 = off'), 'Bloom Strength'), 2),
    bloomThreshold: spoken(spec('Threshold', 0, 1, 0.01, share(0), 'Brightness the glow starts at; lower: more', { gate: ['bloom'] }), 'Bloom Threshold'),
    bloomKnee: spoken(spec('Knee', 0, 1, 0.01, share(0), 'Softness of the threshold\'s edge', { gate: ['bloom'] }), 'Bloom Knee'),
    bloomReach: curved(spoken(spec('Reach', 0.005, 0.5, 0.005, share(1), 'How far the halo spreads, share of height', { gate: ['bloom'] }), 'Bloom Reach'), 2),
    bloomTail: spoken(spec('Tail', 0, 1.5, 0.01, plain(2), 'Light of the wide halo; lower: tighter', { gate: ['bloom'] }), 'Bloom Tail')
  }),
  ...within('grade', {
    gradeExposure: spoken(spec('Exposure', -4, 4, 0.05, stops, 'Whole frame\'s light, in stops; 0 = as is'), 'Grade Exposure'),
    gradeContrast: spoken(spec('Contrast', 0.5, 2, 0.01, times(2), 'Higher: darks darker, lights lighter'), 'Grade Contrast'),
    gradeSaturation: spoken(spec('Saturation', 0, 2, 0.01, share(0), 'Colour kept; 0% = black and white'), 'Grade Saturation'),
    gradeTemperature: curved(spoken(spec('Temperature', 2000, 15000, 50, kelvin(0), 'White as a body this hot; lower: warmer'), 'Grade Temperature'), 2),
    gradePivot: spoken(spec('Contrast Pivot', 0.02, 1, 0.01, share(0), 'Level that Contrast leaves in place'), 'Grade Contrast Pivot')
  }),
  ...within('film', {
    lensFringe: spec('Lens Fringe', 0, 20, 0.1, px(1), 'Red and blue edges toward the corners'),
    vignette: spec('Vignette', 0, 1, 0.01, share(0), 'How much the frame corners darken'),
    filmGrain: spoken(spec('Grain', 0, 0.5, 0.005, share(1), 'Flickering grain over the frame; 0 = none'), 'Film Grain'),
    letterbox: spec('Letterbox', 0, 0.3, 0.005, share(1), 'Bar height top and bottom, % of screen'),
    lensFringeEase: spec('Fringe Curve', 0.25, 6, 0.05, plain(2), 'Higher: fringes only near the corners', { gate: ['lensFringe'] }),
    vignetteStart: spec('Vignette Start', 0, 2, 0.01, times(2), 'Darkening starts here; 1 = frame edge', { gate: ['vignette'] }),
    vignetteEnd: spec('Vignette End', 0.1, 3, 0.01, times(2), 'Darkest here; 1.41 = frame corner', { gate: ['vignette'] }),
    filmKnee: spec('Highlight Knee', 0.3, 0.99, 0.01, share(0), 'Highlights roll off above this level')
  })
} satisfies Record<string, SimulationSettingSpec>

export type SimulationSliderKey = keyof typeof SIMULATION_SETTING_SPECS

// A colour setting. It is kept in the store as '#rrggbb' (its default is the store's own), edited with a
// colour picker (SettingColor), set through the agent API as that string and moved channel by channel
// along a film's track. A new one is a string field in the store, its key in SIMULATION_SETTING_KEYS, a
// spec here, in the run of its category, and a SettingColor row in that category's pane; the scene reads it
// with readSceneColor (scene_color.ts)
export interface SimulationColorSpec {
  label: string
  // In the row's context menu (at most 42 characters)
  hint: string
  spokenName?: string
  // The category of the Settings panel its row stands in
  category: SettingsCategoryId
}

type ColorDraft = Omit<SimulationColorSpec, 'category'>

// The full explanation of each is SIMULATION_COLOR_DESCRIPTIONS in setting_descriptions.ts
const color = (label: string, hint: string, spokenName?: string): ColorDraft =>
  ({ label, hint, spokenName })

// Gives a run of colours the category of the panel their rows stand in
const tinted = <Key extends string>(category: SettingsCategoryId, specs: Record<Key, ColorDraft>) =>
  Object.fromEntries(Object.entries<ColorDraft>(specs).map(([key, draft]) => [key, { ...draft, category }])) as Record<Key, SimulationColorSpec>

const FLOW_COLOR_SPECS = Object.fromEntries(FLOW_KEYS.map(keys => [
  keys.color,
  color('Color', 'Color of the flow\'s particles', `Flow ${keys.slot} Color`)
])) as Record<FlowColorKey, ColorDraft>

export const SIMULATION_COLOR_SPECS = {
  ...tinted('lighting', {
    flightTintAhead: color('Flight Tint Ahead', 'Color a fast flight turns the middle'),
    flightTintEdge: color('Flight Tint Edges', 'Color a fast flight turns the edges', 'Flight Tint at the Edges'),
    flightTintBehind: color('Flight Tint Behind', 'Color behind the flight, in 3D', 'Flight Tint Behind the Flight')
  }),
  ...tinted('black-hole', {
    whiteHoleColor: color('White Hole Color', 'Light of a white hole\'s surface', 'White Hole Surface Color')
  }),
  ...tinted('neutron-star', {
    neutronCoreColor: color('Core Color', 'Color of the veins\' white-hot middles', 'Neutron Star Core Color'),
    neutronVeinColor: color('Vein Color', 'Color of its veins, limb and glow', 'Neutron Star Vein Color')
  }),
  ...tinted('planet', {
    planetHazeColor: color('Air Color', 'Colour of the air at the planet\'s rim', 'Planet Air Color')
  }),
  ...tinted('photon-ring', {
    ringColor: color('Color', 'Color of the photon ring', 'Ring Color'),
    ringColorApproaching: color('Approaching Side', 'Tint of the side coming toward you', 'Ring Approaching Side Color'),
    ringColorReceding: color('Receding Side', 'Tint of the side moving away', 'Ring Receding Side Color')
  }),
  ...tinted('flows', {
    ...FLOW_COLOR_SPECS
  }),
  ...tinted('supernova', {
    colorFlash: color('Flash Color', 'Color of the star and the explosion'),
    colorLight: color('Color', 'Color of the light front', 'Light Color'),
    colorDust: color('Color', 'Color of the glowing dust', 'Dust Color'),
    colorEmber: color('Ember Color', 'Color of the cooling core and falling dust')
  }),
  ...tinted('title', {
    colorTitle: color('Color', 'Color of the lit letters', 'Title Color')
  }),
  ...tinted('space-grid', {
    gridColor: color('Grid Color', 'Color of the sheet, lattice and grid lines')
  }),
  ...tinted('sheet-light', {
    gridLightColor: color('Sheet Light Color', 'Color of the holes\' light on the sheet'),
    gridFrontColor: color('Light Front Color', 'Color of the flash running over the sheet', 'Sheet Light Front Color'),
    gridFrontGhostColor: color('Ghost Color', 'Color of the ring with no hole', 'Sheet Front Ghost Color'),
    gridFrontFieldColor: color('Field Line Color', 'Color of the field\'s dashed circle', 'Sheet Front Field Line Color'),
    gridBeamColor: color('Beam Color', 'Color of the two beams along the sheet', 'Sheet Beam Color'),
    gridPhotonColor: color('Photon Color', 'Color of the flash\'s photons', 'Sheet Photon Color')
  }),
  ...tinted('sheet-marks', {
    lightPathColor: color('Light Path Color', 'Color of the traced path of light'),
    lightPathStraightColor: color('Straight Path Color', 'Color of its straight twin'),
    spinAxisColor: color('Spin Axis Color', 'Color of the spin\'s axis and turn arrow'),
    dragRingColor: color('Drag Ring Color', 'Color of the frame-dragging rings'),
    fieldLineColor: color('Field Line Color', 'Color of the magnetic field\'s lines')
  }),
  ...tinted('stars', {
    starsColorWarm: color('Warm Tint', 'Color of the warmest background stars', 'Star Warm Tint'),
    starsColorCool: color('Cool Tint', 'Color of the coolest background stars', 'Star Cool Tint')
  }),
  ...tinted('nebula', {
    nebulaColor: color('Color', 'Main color of the nebula', 'Nebula Color'),
    nebulaColorDeep: color('Second Color', 'Color of the nebula\'s other patches', 'Nebula Second Color'),
    nebulaColorCore: color('Core Color', 'Color of the thickest clouds', 'Nebula Core Color')
  }),
  ...tinted('web', {
    cosmicWebColor: color('Web Color', 'Colour of the cosmic web\'s galaxies', 'Cosmic Web Color')
  }),
  ...tinted('plasma', {
    plasmaColor: color('Wall Color', 'The plasma at its wall', 'Plasma Wall Color'),
    plasmaHotColor: color('Hot Color', 'The plasma where it is hottest', 'Plasma Hot Color')
  }),
  ...tinted('bloom', {
    bloomColor: color('Color', 'Tint of the glow round bright things', 'Bloom Color')
  }),
  ...tinted('grade', {
    gradeTint: color('Tint', 'Colour the frame\'s light is multiplied by', 'Grade Tint'),
    gradeShadows: color('Shadows', 'Colour that black is lifted to', 'Grade Shadows')
  })
} satisfies Record<string, SimulationColorSpec>

export type SimulationColorKey = keyof typeof SIMULATION_COLOR_SPECS

// A shape of the field, kept in the store as it is written: words, 'path:' and an SVG path's data, or
// 'image:' and a picture's address ('' is the field; shape_spec.ts reads it). Edited in a text row
// (SettingShape), set through the agent API as that text and switched at a key's second along a film's
// track; the scene takes the places it is spread over from the table the page or a film makes of it
// (shape_table.ts, scene.setShape)
export interface SimulationShapeSpec {
  label: string
  // In the row's context menu (at most 42 characters)
  hint: string
  // The category of the Settings panel its row stands in
  category: SettingsCategoryId
}

// The full explanation of each is SIMULATION_SHAPE_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_SHAPE_SPECS = {
  shapeA: { label: 'Shape A', hint: 'Words, path:… or image:…; empty = field', category: 'shape' },
  shapeB: { label: 'Shape B', hint: 'The shape a morph goes to; empty = field', category: 'shape' }
} satisfies Record<string, SimulationShapeSpec>

export type SimulationShapeKey = keyof typeof SIMULATION_SHAPE_SPECS

// A setting that is plain words (the title's): kept in the store as written, edited in a text row
// (SettingShape), set through the agent API as that text and switched at a key's second along a film's track
export interface SimulationTextSpec {
  label: string
  // In the row's context menu (at most 42 characters)
  hint: string
  // The most letters it holds
  maxLength: number
  // The category of the Settings panel its row stands in
  category: SettingsCategoryId
}

// The full explanation of each is SIMULATION_TEXT_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_TEXT_SPECS = {
  titleText: { label: 'Words', hint: 'The title\'s words; Shift+Enter: new line', maxLength: TITLE_TEXT_MAX_LENGTH, category: 'title' }
} satisfies Record<string, SimulationTextSpec>

export type SimulationTextKey = keyof typeof SIMULATION_TEXT_SPECS

// The category of each setting that has no spec above: the switches (agent_values.ts tells what each does),
// the particles' palette, the background and the frame rate's cap
export const PLAIN_SETTING_CATEGORIES: Record<string, SettingsCategoryId> = {
  fieldEnabled: 'particles',
  colorPalette: 'particles',
  blackHoleFollowing: 'black-hole',
  ringEnabled: 'photon-ring',
  ringFeedEnabled: 'photon-ring',
  lensingEnabled: 'lensing',
  lensingTraced: 'lensing',
  threeD: 'three-d',
  backgroundR: 'stars',
  backgroundG: 'stars',
  backgroundB: 'stars',
  frameRateCap: 'playback',
  fpsCounter: 'playback'
}

// The settings only the stylized lens reads; the ray traced lens, the default, leaves them alone
export const STYLIZED_LENS_KEYS = [
  'lensingReach', 'lensingBubble', 'lensingFalloff', 'lensingPivot', 'lensingRotation', 'lensingTwistLimit', 'lensingMaxBend', 'lensingCore'
] as const satisfies readonly SimulationSliderKey[]
