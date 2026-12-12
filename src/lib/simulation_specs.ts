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
import { STAR_INDEX_MOST } from './tidal_debris'
import { LONGEST_RUN, MAX_PHOTONS } from './photons'
import { FIELD_KINDS } from './sheet_marks'
import { JET_KINDS, JET_LENGTH_MOST } from './jet_table'
import { TITLE_ENTRANCES, TITLE_EXITS, TITLE_FONT_NAMES, TITLE_TEXT_MAX_LENGTH } from './title_life'
import { LIGHT_SPEED, REFERENCE_FPS } from './units'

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
  rsPower: 'a length in Schwarzschild radii of the main black hole, as the power of ten it is',
  massPower: 'a mass in the main black hole\'s masses, as the power of ten it is',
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
  // min + (max - min) * p^curve, so a range spanning decades keeps room for its low end; a range that crosses
  // zero is spread so from zero each way, zero standing where an even track puts it. Absent, the track is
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
  // Shown with a caret, and said in words (rsSaid, massSaid)
  rsPower: (value, digits) => `10^${value.toFixed(digits)} rs`,
  massPower: (value, digits) => `10^${value.toFixed(digits)} M`,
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
const rsPower: Measure = ['rsPower', 2]
const massPower: Measure = ['massPower', 2]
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
    [keys.brightness, spec(name, 0, 6, 0.01, times(2), 'Matter sent round the hole; 0 = off')],
    // Ends: 0, none; 40 000, memory: a flow's buffer holds that many (FLOW_CAPACITY)
    [keys.count, curved(spoken(spec('Count', 0, FLOW_CAPACITY, 100, count, 'How many particles the flow holds', { gate: own }), `${name} Count`), 2)],
    // Ends: 0.05, precision: nearer the centre a turn's rate has no end (FLOW_NEAREST); 1 100, the frame's
    // reach
    [keys.from, curved(spoken(spec('From', 0.05, FRAME_REACH, 0.05, radii(1), 'Radius matter appears at, in hole radii', { gate: own }), `${name} From`), 3)],
    // Ends: 0, the centre; 1 100, the frame's reach
    [keys.to, curved(spoken(spec('To', 0, FRAME_REACH, 0.1, radii(1), 'Radius it leaves at; same as From = ring', { gate: own }), `${name} To`), 3)],
    // Ends: 0, one radius; 1 100, the frame's reach
    [keys.spread, curved(spoken(spec('Spread', 0, FRAME_REACH, 0.1, radii(1), 'Width of the band it starts in, in radii', { gate: own }), `${name} Spread`), 3)],
    // Ends: ±30, the frame rate: half a turn in a 60 Hz frame at one radius, past which the turn reads backward
    [keys.swirl, curved(spoken(spec('Swirl', -HALF_TURN_A_FRAME, HALF_TURN_A_FRAME, 0.01, perSecond(2), 'Turns a second at one radius; sign = way', { gate: own }), `${name} Swirl`), 3)],
    // Ends: 0.02, where the picture stops: a life within a 60 Hz frame is drawn as one; 3 600, the longest film
    [keys.life, curved(spoken(spec('Life', 0.02, LONGEST_FILM, 0.01, seconds(1), 'Seconds a particle takes from From to To', { gate: own }), `${name} Life`), 5)],
    // Ends: 0, no trail: the particle alone; 80, where the picture stops: 160 draws as 80 does
    [keys.trail, curved(spoken(spec('Trail', 0, 80, 0.01, seconds(2), 'Seconds of path drawn behind a particle', { gate: own }), `${name} Trail`), 5)],
    // Ends: 0.3, where the picture stops: 0.075 moves the frame 18% as much as the default to 0.3 does; 168,
    // frame time: past it a flow's pass alone takes longer than a 60 Hz frame (16.7 ms), 15.0 ms at 160 px and
    // 18.0 at 176, a flow of 6 000 particles drawn at both its images (bench.mjs passes --rate 60 at 1080p,
    // read back on an RTX 3070; docs/frame_cost.md)
    [keys.size, curved(spoken(spec('Size', 0.3, 168, 0.1, px(1), 'Width of a stroke of the flow', { gate: own }), `${name} Size`), 3)],
    // Ends: -1 and 1, its own range: one hole and the other
    [keys.pair, spoken(spec('Around', -1, 1, 0.01, plain(2), 'It circles: -1 main, 0 centre, 1 second', { gate: [...own, 'companionSize'] }), `${name} Around`)],
    // Ends: 0° and 180°, its own range: the equator and turned over
    [keys.tilt, spoken(spec('Tilt', 0, 180, 1, deg(0), 'Tips it out of the equator; 90° = polar', { gate: own }), `${name} Tilt`)],
    [keys.node, spoken(spec('Node', -180, 180, 1, deg(0), 'Side that tips up; 0° = right', { gate: [...own, keys.tilt] }), `${name} Node`)],
    // Ends: 0, one plane; 100%, its own range: orbits tipped up to the poles, a ball
    [keys.thick, curved(spoken(spec('Thickness', 0, 1, 0.01, share(0), 'Disc\'s half height, share of radius', { gate: own }), `${name} Thickness`), 2)],
    // Ends: 0.05, precision: below it the shader's power has no answer (MIN_FALL); 12, precision: past it the
    // radius's power (1 100^12.7) leaves a 32-bit float
    [keys.fall, curved(spoken(spec('Fall Power', 0.05, 12, 0.05, plain(2), 'Power of the radius that runs evenly', { gate: own }), `${name} Fall Power`), 2)],
    // Ends: 0, a wheel; 2, nature's: a free vortex's, the steepest a flow's turning falls (1.5 Kepler's)
    [keys.falloff, spoken(spec('Turn Falloff', 0, 2, 0.05, plain(2), 'Turn rate falls as radius to -this', { real: 1.5, gate: own }), `${name} Turn Falloff`)],
    [keys.face, spoken(spec('Face Camera', 0, 1, 0.01, share(0), 'Turns it to face the camera; 0 = equator', { gate: own }), `${name} Face Camera`)],
    // Ends: ±8, precision: past it the power of the widest ratio of radii (22 000^8.8) leaves a 32-bit float
    [keys.flare, curved(spoken(spec('Flare', -8, 8, 0.05, plain(2), 'Height grows as radius^this; 1 = even', { gate: own }), `${name} Flare`), 2)],
    [keys.bell, spoken(spec('Bell', 0, 1, 0.01, share(0), 'Heights crowd the middle; 0 = to the edge', { gate: own }), `${name} Bell`)],
    // Ends: 0, none: no arms; 4 096, where the picture stops: the arms stand closer than the strokes are wide, an
    // even band, and 8 192 moves the frame 14% as much as the default to 4 096 does (1080p stills, Flow A at its
    // defaults)
    [keys.arms, curved(spoken(spec('Arms', 0, 4096, 1, count, 'Spiral arms it is born on; 0 = none', { gate: own }), `${name} Arms`), 4)],
    [keys.armWidth, spoken(spec('Arm Width', 0, 1, 0.01, share(0), 'Arm\'s share of the gap between arms', { gate: [...own, keys.arms] }), `${name} Arm Width`)],
    // Ends: 2°, where the picture stops: 0.5° draws as 2° does; 90°, its own range: a quarter turn, the arms
    // running straight out
    [keys.armPitch, spoken(spec('Arm Pitch', 2, 90, 0.5, deg(1), 'Arms\' angle to the circle; 90 = spokes', { gate: [...own, keys.arms] }), `${name} Arm Pitch`)],
    // Ends: -36 and 28, nature's lengths and a margin, as Frame Size's; the lowest is off
    [keys.metres, said(spoken(spec('Metres', METRES_LOWEST, METRES_HIGHEST, 0.01, metres, 'One radius in metres; off at the lowest', { gate: own, words: flowMetresOff }), `${name} Metres`), flowMetresSaid)]
  ]
})) as Record<FlowSliderKey, SpecDraft>

// The settings all three flows share (flows.ts), but the light they leave in the photon ring, which is the
// ring's
const FLOW_SHARED_SPECS: Record<Exclude<FlowSharedKey, 'flowRingFeed' | 'flowRingFlicker'>, SpecDraft> = {
  flowPairPlane: spoken(spec('Pair Plane', 0, 1, 0.01, share(0), 'Round a pair: lie in its orbit\'s plane', { gate: [anyFlow, 'companionSize'] }), 'Flow Pair Plane'),
  // Ends: 0, its own range: every orbit tipped the whole Thickness, all to the disc's faces; 16, where the
  // picture stops: 32 moves the frame 21% as much as the default to 4 does
  flowLiftPower: curved(spoken(spec('Height Power', 0, 16, 0.05, plain(2), 'Higher: more particles near the middle', { gate: [anyFlow] }), 'Flow Height Power'), 3),
  flowPhaseSpread: spoken(spec('Phase Spread', 0, 1, 0.01, share(0), 'Share of a turn orbit tips are spread on', { gate: [anyFlow] }), 'Flow Phase Spread'),
  flowLiftRenew: spoken(spec('Redraw Each Life', 0, 1, 1, onOff, 'On: a new height and phase each life', { gate: [anyFlow] }), 'Flow Redraw Each Life'),
  // Ends: 0, at once; 50%, its own range: half a life, where the fade in meets the fade out
  flowFadeIn: spoken(spec('Fade In', 0, 0.5, 0.01, share(0), 'Share of a life a particle takes to appear', { gate: [anyFlow] }), 'Flow Fade In'),
  // Ends: 0, at once; 50%, its own range: half a life, where the fade out meets the fade in
  flowFadeOut: spoken(spec('Fade Out', 0, 0.5, 0.01, share(0), 'Share of a life it takes to leave', { gate: [anyFlow] }), 'Flow Fade Out'),
  flowDimmest: spoken(spec('Dimmest', 0, 1, 0.01, share(0), 'Least brightness a particle has; 1 = even', { gate: [anyFlow] }), 'Flow Dimmest'),
  // Ends: 0, its own range: the trail as bright as the particle to its end; 12, where the picture stops: 24
  // moves the frame 24% as much as the default to 6 does
  flowTrailFade: curved(spoken(spec('Trail Fade', 0, 12, 0.05, plain(2), 'Higher: trails fade sooner behind', { gate: [anyFlow] }), 'Flow Trail Fade'), 2),
  // Ends: 0.01, precision: the step above none, the fade's two edges kept apart (MIN_NEAR); 3.99, where the
  // picture stops: 7.97 moves the frame 13% as much as the default to 2 does
  flowNearFade: curved(spoken(spec('Near Fade', 0.01, 3.99, 0.01, share(0), 'Fades nearer than this of hole\'s dist', { gate: [anyFlow] }), 'Flow Near Fade'), 2),
  // Ends: 0.01, precision: the step above none, the fade's two edges kept apart (MIN_NEAR); 1.99, where the
  // picture stops: 3.97 draws as 1.99 does
  flowNearGone: curved(spoken(spec('Near Gone', 0.01, 1.99, 0.01, share(0), 'Gone nearer than this of hole\'s dist', { gate: [anyFlow] }), 'Flow Near Gone'), 2),
  // Ends: 0 and 4 294 967 295, its own range: every seed a 32-bit number holds
  flowSeed: spoken(spec('Seed', 0, 4294967295, 1, plain(0), 'Which set of particles; 0 = the usual one', { gate: [anyFlow] }), 'Flow Seed'),
  flowGravity: spoken(spec('Gravity Pace', 0, 1, 0.01, share(0), 'Share of the pace gravity sets; 0 = Swirl', { real: 1, gate: [anyFlow] }), 'Flow Gravity Pace'),
  flowArmTurn: spoken(spec('Arm Turn', -180, 180, 1, deg(0), 'Where the first spiral arm starts', { gate: [anyFlow] }), 'Flow Arm Turn')
}

// A slider's ends lie where nature puts its range, where the picture stops changing, or where frame time,
// memory or precision stops it (CLAUDE.md, "A number that shapes the picture is a knob"); the "Ends:" comment
// over a spec says which, end by end. A share from 0 to 1, an angle round the whole turn, a switch and a
// choice need none: those ends are the quantity's own. An end the comment calls open is not settled yet: the
// stills of its scene did not show it, the picture still moved at 32 times the range, or frame time sets it,
// which a still cannot read (a width the card stamps as a quad for every particle or piece of a line). The
// comments name:
// - its own range: what the number can be at all (none of a strength, both ways of a sign, an axis turned
//   over, a share of something whole)
// - nature's: the range a law or the sky gives it, named
// - where the picture stops: past the end the frame moves by under a quarter of what the slider's own range
//   moves it (stills of the knob's scene at its defaults, a 1080p film 2 s in, at the end and at a doubling
//   of the range past it), or the law holds it there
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
    frameMetres: said(spoken(spec('Frame Size', METRES_LOWEST, METRES_HIGHEST, 0.001, metres, 'Frame\'s short side, in metres'), 'Frame Size in Metres'), metresSaid),
    // Ends: 1, the whole picture: below it the composite reads the scene past the frame's edge mirrored; 56,
    // precision: at 64 the traced lens reads past the picture the zoom draws and the shadow's edge turns grey
    // (720p stills, c31cf40)
    cameraZoom: curved(spoken(spec('Zoom', 1, 56, 0.05, times(2), 'Closer above 1; 1 = the whole picture'), 'Camera Zoom'), 3),
    // Ends: ±1 100, where the picture stops: the pan halts at the picture's edge, half a 16:9 frame's long
    // side, which is 889 radii out at the smallest hole (Size 0.1)
    cameraX: curved(spoken(spec('Pan X', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera right of the hole, in radii'), 'Camera Pan X'), 3),
    // Ends: ±1 100, as Pan X's: the pan halts at the picture's edge, under 889 radii at the smallest hole
    cameraY: curved(spoken(spec('Pan Y', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera above the hole, in radii'), 'Camera Pan Y'), 3),
    // Ends: -1 and 1, its own range: one hole and the other
    cameraPair: spoken(spec('Pan in Pair', -1, 1, 0.01, share(0), '-100% main · 0 centre · 100% second', { gate: ['companionSize'] }), 'Camera Pan in a Pair'),
    // Ends: 0, any zoom cuts; 55, where the picture stops: Zoom's whole range is 1 to 56, so no jump within it
    // passes 55
    cameraCutZoom: curved(spoken(spec('Cut at Zoom', 0, 55, 0.01, share(0), 'Zoom jump in a frame that cuts the trails'), 'Camera Cut at Zoom'), 4),
    // Ends: 0, any move cuts; 4 000, where the picture stops: past a 4K frame's long side (3 840 px) no move
    // cuts
    cameraCutShift: curved(spoken(spec('Cut at Move', 0, 4000, 5, px(0), 'Pan jump in a frame that cuts the trails'), 'Camera Cut at Move'), 3),
    // Ends: 0, any turn cuts; 3.15, where the picture stops: past half a turn (pi) no turn cuts
    cameraCutTurn: spoken(spec('Cut at Turn', 0, 3.15, 0.01, rad(2), '3D: turn in a frame that cuts the trails', { mode: '3d' }), 'Camera Cut at Turn')
  }),
  ...within('three-d', {
    cameraYaw: spoken(spec('Orbit Angle', -180, 180, 1, deg(0), 'Around the hole; drag or arrows turn it', { mode: '3d' }), 'Camera Orbit Angle'),
    // Ends: ±89, a degree short of the poles, where the camera's up is lost (precision)
    cameraPitch: spoken(spec('Elevation', -89, 89, 1, deg(0), 'Higher: seen more from above', { mode: '3d' }), 'Camera Elevation'),
    // Ends: ±10 800, the frame rate: half a turn in a 60 Hz frame, past which the orbit reads backward
    cameraSpin: curved(spoken(spec('Auto Orbit', -HALF_TURN_DEGREES, HALF_TURN_DEGREES, 1, degPerSecond(0), 'Camera circles the hole; 0 = still', { mode: '3d' }), 'Camera Auto Orbit'), 3),
    // Ends: 0, still; 180, its own range: a sway of the roll's whole half turn
    cameraFloat: curved(spoken(spec('Hand Float', 0, 180, 0.05, deg(2), 'Camera sways as if held by hand', { mode: '3d' }), 'Camera Hand Float'), 3),
    // Ends: 0, level; 0.5, its own range: with Bank Limit's top (360°/s) a lean of 180°, the roll's whole half
    // turn
    cameraBank: spoken(spec('Bank', 0, 0.5, 0.01, plain(2), 'Lean, degrees per °/s of its swing', { mode: '3d' }), 'Camera Bank'),
    // Ends: 0, frozen; 117, the frame rate: the sway's fastest wave (1.61 × this radians a second) turns half a
    // turn in a 60 Hz frame
    cameraFloatRate: curved(spoken(spec('Float Pace', 0, 117, 0.05, times(2), 'How fast the hand sways; 1 = a slow hand', { gate: ['cameraFloat'], mode: '3d' }), 'Camera Hand Float Pace'), 3),
    // Ends: 0, at once; 3 600, an hour, the longest film: a lag past it never leans in within one
    cameraBankLag: curved(spoken(spec('Bank Lag', 0, LONGEST_FILM, 0.05, seconds(2), 'Seconds the lean trails the swing by', { gate: ['cameraBank'], mode: '3d' }), 'Camera Bank Lag'), 5),
    // Ends: 0, no lean; 360, its own range: with Bank's top (0.5) a swing this fast leans 180°, the roll's half
    // turn
    cameraBankMax: curved(spoken(spec('Bank Limit', 0, 360, 1, degPerSecond(0), 'Fastest swing the camera leans into', { gate: ['cameraBank'], mode: '3d' }), 'Camera Bank Limit'), 2),
    cameraRoll: spoken(spec('Roll', -180, 180, 1, deg(0), 'Tilt of the picture; + = anticlockwise', { mode: '3d' }), 'Camera Roll'),
    cameraLookYaw: spoken(spec('Look Aside', -180, 180, 1, deg(0), 'Camera looks right of the hole; − = left', { mode: '3d' }), 'Camera Look Aside'),
    // Ends: ±89, a degree short of straight up and down, where the camera's up is lost (precision)
    cameraLookPitch: spoken(spec('Look Up', -89, 89, 1, deg(0), 'Camera looks above the hole; − = below', { mode: '3d' }), 'Camera Look Up'),
    // Ends: ±1 100, where the picture stops: the hole leaves the frame, half a 16:9 frame's long side across,
    // 889 radii at the smallest hole (Size 0.1)
    cameraMoveRight: curved(spoken(spec('Move Right', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera moves right, in hole radii', { mode: '3d' }), 'Camera Move Right'), 3),
    // Ends: ±1 100, as Move Right's: past it the hole is out of the frame at the smallest hole
    cameraMoveUp: curved(spoken(spec('Move Up', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera moves up, in hole radii', { mode: '3d' }), 'Camera Move Up'), 3),
    // Ends: ±1 100, where the picture stops: past the camera's own distance from the smallest hole (889 radii,
    // half a 16:9 frame's long side at Size 0.1) the hole is behind it, and backward the hole is a point
    cameraMoveIn: curved(spoken(spec('Move In', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Camera moves toward the hole, in radii', { mode: '3d' }), 'Camera Move In'), 3),
    // Ends: 0, hard ends; 50%, its own range: the fades from both ends meet in the column's middle
    threeDEndFade: spoken(spec('Column Ends', 0, 0.5, 0.01, share(0), 'Fade at the column\'s ends, % of depth', { mode: '3d' }), '3D Column End Fade')
  }),
  ...within('particles', {
    // Ends: 500, a step of the count (Particles off is none); 200 000, frame time: the step and a stroke for
    // each particle, and a carpet more particles only close
    numParticles: curved(spoken(spec('Count', 500, 200000, 500, count, 'How many particles fly at once', { gate: ['fieldEnabled'] }), 'Particle Count'), 3),
    // Ends: 500, where the picture stops: 250 and less draw as 500 does; 50 000, where the picture stops:
    // 99 500 moves the frame 5% as much as the default to 50 000 does (1080p stills)
    farZ: curved(spec('Field Depth', 500, 50000, 500, scene, 'How deep the field reaches, in scene units'), 3),
    // A speed in c, u by a particle's own clock. Ends: 0, still; 8.8, where the picture stops: the flight is within
    // 0.7% of light's pace, and what it carries toward the camera is lit (2u)^4 times, past the knee's white
    // (base_speed.ts)
    baseSpeed: curved(spec('Base Speed', BASE_SPEED_MIN, BASE_SPEED_MAX, BASE_SPEED_STEP, lightSpeeds(3), 'How fast the field flies, in c'), 3),
    // Ends: -1 and 1, its own range: away and toward at the whole of Base Speed
    flightDirection: spoken(spec('Direction', -1, 1, 0.01, share(0), 'Way it flies: 1 toward you, -1 away', { words: direction }), 'Flight Direction'),
    // Base Speed, in c, a power of ten a second. Ends: 0, off; 17.6, its own range: Base Speed's whole span (-8.8 to
    // 8.8 c) at a dive of one power of ten a second
    scaleFlight: curved(spec('Scale Flight', 0, 2 * BASE_SPEED_MAX, BASE_SPEED_STEP, times(3), 'Flies as fast as Frame Size moves; 0 = off'), 3),
    // Ends: 0, off; 8.8, its own range: past it one notch already crosses Base Speed's whole range
    scrollSpeedStep: curved(spec('Scroll Speed Step', 0, BASE_SPEED_MAX, BASE_SPEED_STEP, lightSpeeds(3), 'Speed change per wheel notch; 0 = off'), 3),
    // Ends: 0, one speed; 3, where the picture stops: the spread of speeds is 43 times, near its most (50), and
    // more only raises every speed, which Base Speed does
    speedVariance: curved(spec('Speed Variance', 0, 3, 0.05, plain(2), 'Spread of speeds between particles', { gate: ['fieldEnabled'] }), 2),
    trailIntensity: curved(spec('Trail Fade', 0, 1, 0.01, share(0), 'Higher: shorter trails', { gate: ['fieldEnabled'] }), 2),
    // Ends: 0.3, where the picture stops: 0.15 moves the frame 15% as much as the default to 0.3 does; 4,
    // where the picture stops: a particle is a body Size wide at the hole's depth, so from 5 the camera stands
    // within the nearest bodies' radius in some frames and the frame is white (5 white at 1 s, 6 at 116 of 255
    // at another second; 1080p stills at the defaults). The strokes' stamp at 4: 52 us (bench.mjs passes
    // --rate 60 --readback 8 at 1080p on an RTX 3070; docs/frame_cost.md)
    particleSize: curved(spoken(spec('Size', 0.3, 4, 0.05, px(2), 'Width at the hole\'s depth', { gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Size'), 3),
    // Ends: 0, nature's: the least footprint is the stamp's pixel, under which a disc's light is spread over
    // it; 64, frame time: there, in 3D, the default, where the far particles take it, the strokes' stamp alone
    // takes 5.1 ms, a third of a 60 Hz frame (2.9 at 48, 7.9 at 80), strokes a 60 Hz frame long at the default
    // count, laid into a layer cleared for the frame (bench.mjs passes --rate 60 --readback 8 at 1080p on an RTX
    // 3070; docs/frame_cost.md, the decision of 12.12.2026). The picture still moves past 59: 118 moves the frame
    // 36% as much as the default to 59 does (1080p stills)
    particleSizeMin: curved(spoken(spec('Min Size', 0, 64, 0.05, px(2), 'Least width drawn, its light kept', { real: 0, gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Min Size'), 3),
    // Ends: 0, alike; 3.74, its own range: the widths it spreads reach Size's whole range (0.3 to 4 px) from
    // any Size, log2(4 / 0.3) = 3.737
    particleSizeSpread: curved(spoken(spec('Size Spread', 0, 3.74, 0.01, plain(2), 'How much the particles differ in width', { gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Size Spread'), 2),
    // Ends: 50, where the picture stops: 12.5 moves the frame 14% as much as the default to 50 does; 10 000,
    // where the picture stops: 20 000 moves the frame 5% as much as the default to 5 000 does
    spawnRadius: curved(spec('Spawn Radius', 50, 10000, 50, scene, 'Birth disc radius, in scene units', { gate: ['fieldEnabled'] }), 3),
    fieldAtHole: spec('Field at Hole', 0, 1, 0.01, share(0), 'Field centred on the hole; 0 = the frame'),
    // Ends: -215, where the picture stops: space shrinks the field 36-fold in a 60 Hz frame, into the middle's
    // sphere (2% of Field Depth) where every particle is made anew, so none draws a stroke, the ring stands alone
    // and -216 draws as -215 does; 128, where the picture stops: space grows 8.4-fold in a 60 Hz frame and carries
    // all but a few particles out of the field as fast as they are made, and 256, which leaves none, moves the
    // frame 24% as much as the default to 128 does (1080p stills)
    expansion: curved(spec('Expansion', -215, 128, 0.01, perSecond(2), 'Share of its size space grows a second', { gate: ['fieldEnabled'] }), 3),
    // Ends: 0, none; 10, where the picture stops: the far field's light is shifted out of sight (to 20 moves
    // the frame by 0.3 of a level)
    expansionRedshift: spec('Far Redshift', 0, 10, 0.05, plain(2), 'Redshift z at the far end of the field', { gate: ['expansion', 'fieldEnabled'] }),
    // The jets' field: which simulation's (jet_table.ts)
    magnet: choice('Magnetic Field', JET_KINDS, 'Field that throws jets: SANE or MAD', { gate: ['gravityStrength', 'blackHoleSize', 'fieldEnabled'] }),
    // Ends: 0.001, where the picture stops: a jet's Lorentz factor may reach 1 001, past any jet measured, and
    // the table's own speeds are the slower; 1, where the picture stops: a jet held under twice its rest mass
    // is slower than any jet's sheath
    jetLoading: curved(spec('Jet Loading', 0.001, 1, 0.001, plain(3), 'Matter on the field; lower: faster jets', { gate: ['magnet'] }), 3),
    // Ends: 1, a cone; 2, a paraboloid: the shapes jets are measured between far out (M87's keeps 1.7)
    jetShape: spec('Jet Shape', 1, 2, 0.05, plain(2), 'Far jet\'s length as width^this; 1 = cone', { gate: ['magnet'] }),
    // Ends: 2, the disc's own: nearer, matter in orbit is made anew among the disc's inner rings (the last stable
    // orbit is 1.15 radii round a hole that does not spin, and 1.73 at the farthest, a disc going against Spin
    // 0.998); 60 000, precision: past it a float, the card's number, stops telling a jet's move
    // in a 60 Hz frame from its place to a hundredth at the default size (JET_LENGTH_MOST)
    jetLength: curved(spec('Jet Length', 2, JET_LENGTH_MOST, 1, radii(0), 'Orbits and jets are made anew past this', { gate: ['fieldOrbit|orbitTidal'] }), 3),
    fieldOrbit: spec('Orbit Birth', 0, 1, 0.01, share(0), 'Share of particles born in orbit', { gate: ['gravityStrength', 'blackHoleSize', 'fieldEnabled'] }),
    // Ends: 0.3, nature's: the first step of the slider's grid outside the last stable orbit of a disc going
    // round with a hole of the top spin (Spin 0.998: 0.618 Schwarzschild radii, 0.24 radii; lastOrbit in
    // kerr_orbit.ts), inside which no orbit holds; 1 100, where the picture stops: past the corner of a 16:9
    // frame at the smallest hole (1 020 radii at Size 0.1)
    fieldOrbitRadius: curved(spec('Orbit Radius', 0.3, FRAME_REACH, 0.1, radii(1), 'Middle of the orbit band, in hole radii', { gate: ['fieldEnabled'] }), 3),
    // Ends: 0, a ring; 1 100, as Orbit Radius's: past the frame's corner at the smallest hole (1 020 radii)
    fieldOrbitSpread: curved(spec('Orbit Spread', 0, FRAME_REACH, 0.1, radii(1), 'Width of the orbit band, in hole radii', { gate: ['fieldEnabled'] }), 3),
    fieldOrbitThick: spec('Orbit Thickness', 0, 1, 0.01, share(0), 'Height off the equator, share of radius', { gate: ['fieldOrbit'] }),
    // Ends: 0, circles; 100%, its own range: speeds from none to twice a circle's
    fieldOrbitScatter: spec('Orbit Scatter', 0, 1, 0.01, share(0), 'Spread of speeds round a circular orbit', { gate: ['fieldOrbit|gridRide'] }),
    fieldOrbitSecond: spec('Around Second', 0, 1, 0.01, share(0), 'Share of orbit matter round the 2nd hole', { gate: ['fieldOrbit', 'companionSize'] }),
    fieldViscosity: curved(spec('Viscosity', 0, 1, 0.001, share(1), 'Higher: orbit matter spirals in sooner', { gate: ['fieldEnabled', 'fieldOrbit|gridRide|orbitTidal'] }), 3),
    // Ends: 0, none: a cloud of bodies that pass through each other; 6, nature's: alpha = Collisions / 6
    // reaches 1, past which the turbulence would outrun sound (Shakura and Sunyaev)
    fieldCollisions: curved(spec('Collisions', 0, 6, 0.01, times(2), 'Higher: orbit matter flows as one gas', { gate: ['fieldEnabled', 'fieldOrbit|gridRide|orbitTidal'] }), 2),
    fieldPressure: spec('Pressure', 0, 1, 0.01, share(0), 'Higher: orbit gas pushes itself apart', { gate: ['fieldEnabled', 'fieldOrbit|gridRide|orbitTidal'] }),
    fieldOrbitHeat: spec('Orbit Heat', 0, 1, 0.01, share(0), 'Outer orbits redder, dimmer; 100% = real', { real: 1, gate: ['fieldEnabled', 'fieldOrbit|gridRide|orbitTidal'] })
  }),
  ...within('shape', {
    shape: spec('Shape', 0, 1, 0.01, share(0), 'Gathers its share of the field; 0 = none', { gate: ['fieldEnabled', 'shapeA|shapeB'] }),
    shapeShare: spoken(spec('Share', 0, 1, 0.01, share(0), 'Share of the field round it it takes', { gate: ['shape'] }), 'Shape Share'),
    // Ends: 0, takes nothing; 110, where the picture stops: past it the reach holds the whole frame round the
    // smallest shape (Size 0.02), whose heights make a 16:9 frame's diagonal 102 of them
    shapeReach: curved(spoken(spec('Reach', 0, 110, 0.01, share(0), 'How far round it particles are taken from', { gate: ['shape'] }), 'Shape Reach'), 3),
    shapeMorph: spoken(spec('Morph', 0, 1, 0.01, share(0), 'From shape A (0%) to shape B (100%)', { gate: ['shape'] }), 'Shape Morph'),
    shapeStagger: spoken(spec('Stagger', 0, 1, 0.01, share(0), 'Higher: particles leave one after another', { gate: ['shape'] }), 'Shape Stagger'),
    shapeShuffle: spoken(spec('Shuffle', 0, 1, 0.01, share(0), 'Higher: a morph swarms; lower: melts', { gate: ['shape'] }), 'Shape Shuffle'),
    shapeX: spoken(spec('Across', 0, 1, 0.005, share(1), 'Middle across the frame; 50% = centre', { gate: ['shape'] }), 'Shape Across'),
    shapeY: spoken(spec('Down', 0, 1, 0.005, share(1), 'Middle down the frame; 50% = centre', { gate: ['shape'] }), 'Shape Down'),
    // Ends: 0.02, where the picture stops: 0.005 draws as 0.02 does; 6, where the picture stops: 12 moves the
    // frame 9% as much as the default to 3 does
    shapeSize: curved(spoken(spec('Size', 0.02, 6, 0.005, share(1), 'Its height as a share of the frame\'s', { gate: ['shape'] }), 'Shape Size'), 3),
    shapeTurn: spoken(spec('Turn', -180, 180, 0.5, deg(1), 'Turns it on the screen; + = clockwise', { gate: ['shape'] }), 'Shape Turn'),
    // Ends: 0.001, where the picture stops: a gather a sixteenth of a 60 Hz frame settles a particle within one
    // frame even at Bounce 100%, and the step floors it there; 3 600, an hour, the longest film: a slower
    // gather never settles within one
    shapeGather: curved(spoken(spec('Gather', 0.001, LONGEST_FILM, 0.001, seconds(2), 'Seconds a particle takes to settle', { gate: ['shape'] }), 'Shape Gather'), 5),
    // Ends: 0, no overshoot; 100%, its own range: an undamped spring, ringing round its place for ever
    shapeBounce: spoken(spec('Bounce', 0, 1, 0.01, share(0), 'How far particles run past their place', { gate: ['shape'] }), 'Shape Bounce'),
    // Ends: 0, no pull from outside the box; 3, where the picture stops: past it the field round the shape is
    // within the spring's core (to 6 moves the frame by 0.06 of a level)
    shapeCore: curved(spoken(spec('Core', 0, 3, 0.01, share(0), 'Lower: farther particles fall in later', { gate: ['shape'] }), 'Shape Core'), 2),
    // Ends: 0, sharp; 1, its own range: a scatter as wide as the shape, past which nothing of it is left to
    // soften
    shapeSpread: curved(spoken(spec('Spread', 0, 1, 0.001, share(1), 'Scatter round each place, of its height', { gate: ['shape'] }), 'Shape Spread'), 3),
    // Ends: 0, still; 0.5, its own range: a circle as wide as the shape, past which nothing of it is left to
    // stir
    shapeStir: curved(spoken(spec('Stir', 0, 0.5, 0.001, share(1), 'Circle each particle runs, of its height', { gate: ['shape'] }), 'Shape Stir'), 3),
    // Ends: 0, still; 30, the frame rate: half a turn in a 60 Hz frame, past which a circle reads backward
    shapeStirRate: curved(spoken(spec('Stir Rate', 0, HALF_TURN_A_FRAME, 0.05, perSecond(2), 'Turns a second round its circle', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Rate'), 2),
    shapeStirSpread: spoken(spec('Stir Spread', 0, 1, 0.01, share(0), 'How unlike one another the circles are', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Spread'),
    shapeStirRateSpread: spoken(spec('Rate Spread', 0, 1, 0.01, share(0), 'How unlike one another their paces are', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Rate Spread'),
    shapeStirClockwise: spoken(spec('Clockwise', 0, 1, 0.01, share(0), 'Share circling clockwise; 50% = mixed', { gate: ['shape', 'shapeStir'] }), 'Shape Stir Clockwise'),
    // Ends: 0.01, precision: nearer, a shape of the shallowest field (500) stands within the near plane's reach
    // (NEAR_DEPTH, 1 scene unit); 3, where the picture stops (to 6 moves nothing)
    shapeDepth: spoken(spec('Depth', 0.01, 3, 0.01, times(2), 'Nearer at lower; 1 = at the hole\'s depth', { gate: ['shape'] }), 'Shape Depth'),
    shapeFace: spoken(spec('Face Camera', 0, 1, 0.01, share(0), '3D: turns it to face the camera', { gate: ['shape'], mode: '3d' }), 'Shape Face Camera')
  }),
  ...within('lighting', {
    // Ends: 0, dark; 10, where the picture stops: 20 moves the frame 20% as much as the default to 10 does
    baseBrightness: curved(spec('Base Brightness', 0, 10, 0.1, times(1), 'Multiplies every particle\'s brightness', { gate: ['fieldEnabled', 'lightEnergy'] }), 2),
    // Ends: 0, dark: no particle gives off light; 1 000, where the picture stops: the faintest particle of
    // the default field (Min Opacity 0.02, Min Size 0.3 px, its light spread over a pixel) lays 1.8 times
    // white on its pixel a 60th there, so all of the field but what a hole's well dims is white
    lightEnergy: curved(spec('Light Energy', 0, 1000, 0.01, times(2), 'Light a disc gives off a 60th; 1 = white', { gate: ['fieldEnabled'] }), 4),
    // Ends: 0, none: light climbs out of the well undimmed; 24, where the picture stops: 48 moves the frame 14%
    // as much as the default to 3 does
    gravityRedshift: curved(spoken(spec('Redshift', 0, 24, 0.01, times(2), 'Light lost leaving the well; 1 = nature', { real: 1, gate: ['fieldEnabled|orbitCount'] }), 'Gravitational Redshift'), 3),
    // Ends: 0, none; 12, where the picture stops: 24 moves the frame 19% as much as the default to 3 does
    particleDoppler: curved(spoken(spec('Doppler', 0, 12, 0.01, times(2), 'Light shifted by its speed; 1 = nature', { real: 1, gate: ['fieldEnabled|orbitCount'] }), 'Particle Doppler'), 2),
    // Ends: 0, none: a shift moves only the colour; 48, where the picture stops: 96 moves the frame 24% as
    // much as 3 to 6 does. No gate: every shifted light reads it (shift_light.ts), the field's, the traced
    // disc's, the rings', the Horizon Grid's and a neutron star's
    particleBeam: curved(spoken(spec('Beaming', 0, 48, 0.05, plain(2), 'Brightness as this power of the shift', { real: 4 }), 'Beaming'), 3),
    // Ends: 0, no tint; 4, where the picture stops: past it every shift past a fifth of a doubling is wholly
    // turned (to 8 moves the frame by under a level)
    particleDopplerTint: spoken(spec('Doppler Tint', 0, 4, 0.05, times(2), 'Colour turned per doubling of the shift', { real: 'none', gate: ['fieldEnabled|orbitCount'] }), 'Particle Doppler Tint'),
    // Ends: 1 000, nature's: the coldest discs that shine, round a young star; 10 000 000, nature's: a stellar
    // hole's disc near its Eddington rate, and where the picture stops, the whole disc out to a hundred inner
    // edges then in Rayleigh and Jeans's tail, one blue white. No real value: a disc's heat is its hole's mass
    // and feeding, which the scene does not have
    discKelvin: curved(spec('Disc Temperature', 1000, 10000000, 100, kelvin(0), 'Heat of a disc\'s hottest ring', { gate: ['fieldOrbitHeat|flowTraceHeat'] }), 3),
    // Ends: 0, all alike; 24, where the picture stops: 30 moves it 9%, a doubling about a quarter, of what the
    // default to 3 does
    particleLightSpread: curved(spoken(spec('Light Spread', 0, 24, 0.01, plain(2), 'How much the particles differ in light', { gate: ['fieldEnabled', 'lightEnergy'] }), 'Particle Light Spread'), 3),
    // Ends: -4, where the picture stops: -8 moves the frame 16% as much as the default to -4 does; 8, where
    // the picture stops: 16 moves it 13% as much as the default to 8 does (1080p stills at Size 1.5)
    depthFade: spec('Depth Fade', -4, 8, 0.05, times(2), 'Inverse square\'s power; 1 = nature', { real: 1, gate: ['fieldEnabled', 'lightEnergy'] }),
    minOpacity: spec('Min Opacity', 0, 1, 0.01, share(0), 'Floor for the faintest particles', { gate: ['fieldEnabled', 'lightEnergy'] }),
    maxOpacity: spec('Max Opacity', 0, 1, 0.01, share(0), 'Ceiling for the brightest particles', { gate: ['fieldEnabled', 'lightEnergy'] }),
    // Ends: 0, none; 40, where the picture stops: 80 moves the frame 22% as much as the default to 10 does
    pulseIntensity: curved(spec('Pulse Intensity', 0, 40, 0.05, plain(2), 'Strength of the brightness pulse', { gate: ['fieldEnabled', 'lightEnergy'] }), 3),
    // Ends: 0, no pulse; 94, the frame rate: the fastest beat (2 radians a second times this) is half a cycle
    // in a 60 Hz frame
    pulseSpeedMultiplier: curved(spec('Pulse Speed', 0, 94, 0.1, times(1), 'Pulse rate; 0 = no pulse', { gate: ['fieldEnabled', 'lightEnergy', 'pulseIntensity'] }), 2),
    // Ends: 0, the colour ahead; 10, where the picture stops: the turn a tenth of the way to the corner, past
    // which all is the edges' colour but a spot (to 20 moves the frame by under half a level)
    flightTintGradient: curved(spec('Flight Tint Gradient', 0, 10, 0.05, plain(2), 'Higher: red begins nearer the centre'), 2),
    flightTintLimit: spec('Flight Tint Limit', 0, 1, 0.01, share(0), 'Most of a color the tint replaces'),
    // In c, as the flight is. Ends: 0, any flight; 1 760, its own range: the fastest flight, Base Speed's top
    // times a blast's burst at its top (8.8 × (1 + 199), Burst Speed)
    flightTintFrom: curved(spec('Flight Tint From', 0, FASTEST_FLIGHT, BASE_SPEED_STEP, lightSpeeds(3), 'Flight speed where the tint begins'), 3),
    // Ends: 0, any flight; 1 760, as Flight Tint From's: the fastest flight there is
    flightTintFull: curved(spec('Flight Tint Full', 0, FASTEST_FLIGHT, BASE_SPEED_STEP, lightSpeeds(3), 'Flight speed where the tint is whole'), 3)
  }),
  ...within('black-hole', {
    // Ends: 0, none; 102, where the picture stops: the shadow covers a 16:9 frame to its corners
    blackHoleSize: curved(spoken(spec('Size', 0, 102, 0.1, percent(1), 'Shadow radius, % of short side; 0 = none'), 'Black Hole Size'), 2),
    // Ends: 0, none; 2 700, where the picture stops: a sphere past the frame's corners at the smallest hole
    // (1 020 radii, 2 650 Schwarzschild radii) takes all the frame holds
    horizonScale: curved(spec('Event Horizon', 0, HORIZON_SCALE_MAX, 0.05, times(2), 'Radius of no return; 1 = real, 0 = none', { real: 1 }), 5),
    // Ends: 0, none; 0.998, nature's: as far as infalling matter spins a hole up (Thorne)
    blackHoleSpin: spoken(spec('Spin', 0, 0.998, 0.002, plain(3), 'How fast the hole turns; 0 = not at all'), 'Black Hole Spin'),
    // Ends: 0° and 180°, its own range: the axis at the camera and turned over
    spinTilt: spec('Spin Tilt', 0, 180, 1, deg(0), '0° = axis at you · 90° = seen side-on'),
    spinAxis: spec('Spin Axis', -180, 180, 1, deg(0), 'Axis direction on screen; 0° = up'),
    // Ends: 0, none: space is not carried round; 5.2, the frame rate: at the fastest spin (0.998) space round the
    // default hole turns half a turn in a 60 Hz frame at 0.539 r_s, the nearest a horizon takes (leastCapture
    // and noReturn in units.ts), where Kerr's omega is 0.924 radians for each r_s / c, past which what it
    // carries there reads backward (scripts/laws/ends.mjs)
    frameDrag: curved(spec('Frame Drag', 0, 5.2, 0.1, times(1), 'How hard spin swirls particles; 1 = real', { real: 1, gate: ['blackHoleSpin|companionSize', 'gravityStrength'] }), 2),
    // Ends: 0, nature's: space turns as Kerr's omega gives, as the cube of the distance far out (Lense-Thirring);
    // 1.7, the frame rate: at the fastest spin and Frame Drag 1 the powers it adds (of the shadow's radius over
    // the distance, held at r_s) turn space round the default hole half a turn in a 60 Hz frame at the nearest a
    // horizon takes (scripts/laws/ends.mjs)
    frameDragFalloff: spec('Drag Falloff', 0, 1.7, 0.05, plain(2), 'Extra powers the drag fades by; 0 = real', { real: 0, gate: ['blackHoleSpin|companionSize'] }),
    // Gravity has no edge; from about 200 radii the wake behind the hole stops changing, so the top is nature's
    // Ends: 0, none; 2 100, nature's (gravity has no edge): the reach holds the field's far end round the
    // smallest hole (2 070 radii at Size 0.1 and the default Depth)
    gravityReach: curved(spec('Gravity Reach', 0, 2100, 0.5, radii(1), 'How far gravity reaches, in hole radii', { real: 2100 }), 3),
    // Ends: 0 and 100%, its own range: the near end of the field and its far end
    blackHoleDepth: spoken(spec('Depth', 0, 100, 1, percent(0), 'Where the hole sits, % of Field Depth'), 'Black Hole Depth'),
    // Ends: -20, where the picture stops: -40 moves the frame 16% as much as the default to -20 does; 35,
    // precision: past it the step's pieces run out for some of the field (none of 24 000 at 35 after 300 and after
    // 600 steps, one at 40 and at 45, a third of a percent at 100: measure().field.rushed)
    gravityStrength: spec('Gravity', -20, 35, 0.5, times(1), 'Pull, × the stars\' gravity; below 0 pushes', { real: 1 }),
    // Ends: 0, the pull even at every distance; 12, where the picture stops: from 12 on a doubling moves the
    // frame under a quarter of what the default to 4 does (10 to 12: 14%, 16 to 32: 8%)
    gravityFalloff: curved(spec('Pull Falloff', 0, 12, 0.05, plain(2), 'Power the pull fades by; 2 = Newton', { real: 2, gate: ['gravityStrength'] }), 2),
    // Ends: ±1 000, where the picture stops: the stream's draw is then 20 times the circular orbit's rate, so
    // matter turns with the stream within a twentieth of an orbit, as it does at any draw past it (E21)
    orbitalStrength: spec('Orbital Force', -1000, 1000, 5, plain(0), 'Swirl around the hole; sign sets direction', { real: 0 }),
    // Ends: 0, a medium at rest, which only brakes; 1.4, where nature puts its range: just short of the escape
    // speed, sqrt(2) of the circular, past which a medium would hold nothing bound
    orbitalSwirlSpeed: spec('Swirl Speed', 0, 1.4, 0.01, times(2), 'Speed the swirl drags toward, × circular', { real: 1, gate: ['orbitalStrength'] }),
    orbitalSpinFollow: spec('Swirl Follows Spin', 0, 1, 0.01, share(0), 'Swirl turns about the spin\'s axis', { gate: ['blackHoleSpin|companionSize'] }),
    // Ends: 0, any spin turns the swirl; 16, where the picture stops: 32 moves the frame 7% as much as the
    // default to 4 does
    orbitalSpinFollowCurve: curved(spec('Follow Curve', 0, 16, 0.05, plain(2), 'Higher: only fast spins turn the swirl', { gate: ['orbitalSpinFollow', 'blackHoleSpin|companionSize'] }), 2),
    gravityInertia: spec('Inertia', 0, 1, 0.01, share(0), 'Speed kept from gravity; 100% = real', { real: 1 }),
    gravityRelativity: spec('Relativity', 0, 1, 0.01, share(0), 'Relativity\'s term in orbits; 100% = real', { real: 1 }),
    gravityFarClock: spec('Far Clock', 0, 1, 0.01, share(0), 'Time as a far camera sees it; 100% = real', { real: 1 }),
    // Ends: 0.1, the step above none: at 0 the hole stands where it is, which Follow off gives; 60, where the
    // picture stops: the hole trails a moving cursor by 2 / this seconds (critically damped), so 120 takes off
    // 6% as much of the trail as the default to 60 does. The page's alone: a film does not follow the cursor
    // (stepSpring, solved in closed form, settles at every corner of the two sliders, scripts/laws/ends.mjs)
    followFrequency: curved(spec('Follow Stiffness', 0.1, 60, 0.1, radPerSecond(1), 'Lower: the hole trails the cursor more'), 2),
    // Ends: 0.05, the step above none: at 0 the hole rings about the cursor for ever; 13.45, where the picture
    // stops, on the page, where alone it acts: 2 s after the cursor steps, the hole's place moves by under a
    // quarter as much from 13.45 to 26.9 as from the default to 13.45 (0.249, and 0.250 a step under), at the
    // default stiffness (stepSpring, the spring solved in closed form, scripts/laws/ends.mjs)
    followDamping: curved(spec('Follow Damping', 0.05, 13.45, 0.05, plain(2), 'Below 1: the hole swings past its place'), 2),
    blackHoleX: spec('Position X', 0, 1, 0.01, share(0), 'Anchor, left to right; turns Follow off'),
    blackHoleY: spec('Position Y', 0, 1, 0.01, share(0), 'Anchor, top to bottom; turns Follow off'),
    whiteHole: spoken(spec('White Hole', 0, 1, 0.01, share(0), 'Shadow lit as a white hole; 0 = black', { gate: ['blackHoleSize'] }), 'White Hole Share'),
    blackHoleFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its size the hole has grown to'), 'Black Hole Formed'),
    // Ends: 1%, precision: a hole at no depth would stand at the camera; 100%, the field's far end
    threeDNearest: curved(spoken(spec('Nearest Pivot', 0.01, 1, 0.01, share(0), 'Nearest the hole may sit, % of depth'), 'Black Hole Nearest Pivot'), 2),
    // Ends: 0, a hard plane; 20, where the picture stops: the band reaches no more of what stands round the
    // hole (to 40 moves the frame by 0.6 of a level)
    threeDFrontDepth: curved(spoken(spec('Front Depth', 0, 20, 0.1, radii(1), 'Depth the lens takes over, in hole radii'), 'Front Layer Depth'), 2),
    // Ends: 0.1, where the picture stops: 0.0625 moves the frame 13% as much as the default to 0.125 does; 8,
    // where the picture stops: 16 moves it 16% as much as the default to 8 does (1080p stills of the default scene
    // with Ray Image 0: at its default 1 the rays place every stroke near the hole themselves, and the curve does
    // not show)
    threeDFrontCurve: curved(spoken(spec('Front Curve', 0.1, 8, 0.05, plain(2), 'Higher: the lens takes the band later', { real: 1, gate: ['threeDFrontDepth'] }), 'Front Layer Curve'), 2),
    // Ends: 1.05, the step above 1, which the fade divides by its excess; 24, where the picture stops: 48 moves
    // the frame 20% as much as the default to 6 does
    threeDFrontLetGo: curved(spoken(spec('Front Let Go', 1.05, 24, 0.05, times(2), 'Higher: the reach fades out slower', { gate: ['companionSize|threeDImage'] }), 'Front Layer Let Go'), 3),
    threeDFrontWaves: spoken(spec('Front Waves', 0, 1, 0.01, share(0), 'Matter front moves what is in front too', { real: 1 }), 'Front Layer Waves')
  }),
  ...within('neutron-star', {
    // Ends: 0, none; 2, where the picture stops: its face burns white (to 4: under a fifth of the change below)
    neutronStar: spoken(spec('Neutron Star', 0, 2, 0.01, share(0), 'Star drawn in the hole\'s stead; 0 = none'), 'Neutron Star'),
    // Ends: 1 000 K and 10^7 K, nature's: a star cooled for the universe's age and past a newborn one; above
    // 10^5 K the colour is one blue white, which Neutron Star brightens
    neutronHeat: curved(spoken(spec('Pole Heat', 1000, 10000000, 1000, kelvin(0), 'Heat at its magnetic poles', { gate: ['neutronStar'] }), 'Neutron Star Pole Heat'), 3),
    // Ends: 1, its own range: poles no hotter than the equator; 10, where the picture stops (to 19 moves
    // nothing)
    neutronCaps: spoken(spec('Cap Contrast', 1, 10, 0.05, times(2), 'Poles over equator in heat; 1 = even', { gate: ['neutronStar'] }), 'Neutron Star Cap Contrast'),
    // Ends: 0° and 180°, its own range: the magnetic axis on the spin's and turned over
    neutronTilt: spoken(spec('Magnetic Tilt', 0, 180, 1, deg(0), 'Magnetic axis from the spin axis', { gate: ['neutronStar'] }), 'Neutron Star Magnetic Tilt'),
    // Ends: 0, none; 3·10^7 K, nature's, an accreting pulsar's hot spot, where the picture has long stopped:
    // above 10^5 K the spot is one blue white
    neutronSpot: curved(spoken(spec('Hot Spot', 0, 30000000, 10000, kelvin(0), 'Heat of a spot at its north pole; 0 = none', { gate: ['neutronStar'] }), 'Neutron Star Hot Spot'), 3),
    // Ends: 0.2°, past nature's least, the polar cap of the slowest pulsars (sqrt(R Ω / c) at 12 s, 0.26°);
    // 90°, its own range: a hemisphere
    neutronSpotSize: spoken(spec('Spot Size', 0.2, 90, 0.1, deg(1), 'The hot spot\'s radius round the pole', { gate: ['neutronStar', 'neutronSpot'] }), 'Neutron Star Spot Size'),
    // Ends: 10^8 G and 10^16 G, nature's: a millisecond pulsar's field and past the strongest magnetar's
    // (10^15)
    neutronField: said(spoken(spec('Dipole Field', 8, 16, 0.1, gauss, 'Field at its magnetic poles', { gate: ['neutronStar', 'neutronLoopLight', 'neutronTwist'] }), 'Neutron Star Dipole Field'), gaussSaid),
    // Its top is nature's: the largest twist a static field of any star Star Surface makes holds, the
    // shallowest's, 1.127 rad at Star Surface 6 (magnetosphere.ts); past a star's own largest no static field
    // exists, its magnetosphere opens, and the field is drawn at that largest
    // Ends: 0, none: an untwisted field; 1.13, nature's, as the comment above says
    neutronTwist: spoken(spec('Field Twist', 0, 1.13, 0.01, rad(2), 'Twist of its most twisted loop; 0 = none', { real: 0, gate: ['neutronStar'] }), 'Neutron Star Field Twist'),
    // Ends: 0, none; 3, where the picture stops: the loops burn white (to 6: under a level)
    neutronLoopLight: spoken(spec('Loop Light', 0, 3, 0.01, times(2), 'Twisted loops\' faint light; 0 = none', { real: 'none', gate: ['neutronStar', 'neutronTwist'] }), 'Neutron Star Loop Light'),
    // Ends: 2 px, where the picture stops (to 0.5 moves nothing); 4 000 px, where the picture stops: a bell
    // wider than a 4K frame's long side (3 840 px) lights it evenly
    neutronLoopWidth: curved(spoken(spec('Loop Width', 2, 4000, 0.5, px(1), 'Width of the loops\' light', { gate: ['neutronStar', 'neutronTwist', 'neutronLoopLight'] }), 'Neutron Star Loop Width'), 3),
    // Ends: ±30, the frame rate: half a turn in a 60 Hz frame (a pulsar's hundreds of turns no frame shows)
    neutronTurn: curved(spoken(spec('Star Turn', -HALF_TURN_A_FRAME, HALF_TURN_A_FRAME, 0.01, perSecond(2), 'Turns a second about its axis; sign: way', { gate: ['neutronStar'] }), 'Neutron Star Turn'), 3),
    neutronBend: spoken(spec('Surface Bend', 0, 1, 0.01, share(0), 'Its gravity bends, reddens its light', { real: 1, gate: ['neutronStar'] }), 'Neutron Star Surface Bend'),
    neutronShade: spoken(spec('Limb Darkening', 0, 1, 0.01, share(0), 'Dimmer toward the rim; 60% = real', { real: 0.6, gate: ['neutronStar'] }), 'Neutron Star Limb Darkening'),
    // Ends: 0, none: the surface's turn shifts none of its light; 12, where the picture stops: the shift is the
    // Doppler factor to this power, so the side turning away has gone black and the side coming on white, and
    // 24 moves the frame 17% as much as the default to 12 does (1080p stills, spin 0.5)
    neutronDoppler: spoken(spec('Turn Doppler', 0, 12, 0.05, times(2), 'Shift by its spin\'s turn; 1 = real', { real: 1, gate: ['neutronStar', 'blackHoleSpin|companionSize'] }), 'Neutron Star Turn Doppler'),
    // Ends: 0, a hole; 1 100, where the picture stops: past the corner of a 16:9 frame at the smallest hole
    // (1 020 radii at Size 0.1) the star's face holds the whole frame
    neutronSurface: curved(spoken(spec('Star Surface', 0, FRAME_REACH, 0.05, radii(2), 'Star in place of the hole, radii; 0 = hole'), 'Star Surface'), 4)
  }),
  ...within('planet', {
    // Ends: 0, none; 2, where the picture stops: the map burns toward white (to 4: a fifth of the change below)
    planet: spec('Planet', 0, 2, 0.01, share(0), 'Mapped world in the hole\'s stead; 0 = none', { gate: ['blackHoleSize'] }),
    // Ends: 1, where the picture stops: smaller is drawn at the shadow's radius; 1 100, where the picture
    // stops: past the corner of a 16:9 frame at the smallest hole (1 020 radii at Size 0.1)
    planetSurface: curved(spoken(spec('Planet Surface', 1, FRAME_REACH, 0.01, radii(2), 'Radius in hole radii; larger = weaker lens', { gate: ['planet', 'blackHoleSize'] }), 'Planet Surface'), 4),
    planetMass: spec('Planet Mass', 0, 1, 0.01, share(0), 'Share of the hole\'s mass; 0 bends nothing', { real: 0, gate: ['planet'] }),
    // Ends: ±90°, its own range: the poles
    planetLatitude: spoken(spec('Facing Latitude', -90, 90, 0.1, deg(1), 'Latitude at its middle; + = north to you', { gate: ['planet'] }), 'Planet Facing Latitude'),
    planetLongitude: spoken(spec('Facing Longitude', -180, 180, 0.1, deg(1), 'Longitude at its middle; + = east', { gate: ['planet'] }), 'Planet Facing Longitude'),
    planetRoll: spoken(spec('Roll', -180, 180, 0.5, deg(1), 'North turned on screen; + = to the left', { gate: ['planet'] }), 'Planet Roll'),
    // Ends: ±10 800, the frame rate: half a turn in a 60 Hz frame, past which the turn reads backward
    planetSpin: curved(spec('Planet Spin', -HALF_TURN_DEGREES, HALF_TURN_DEGREES, 0.05, degPerSecond(2), 'Degrees a second; + = the Earth\'s way', { gate: ['planet'] }), 3),
    // Ends: ±2, its own range: two radii from the middle puts the sun straight behind the planet
    planetSunX: spoken(spec('Sun Across', -2, 2, 0.01, times(2), 'Sun to the right, its radii; 1 = at limb', { gate: ['planet'] }), 'Planet Sun Across'),
    // Ends: ±2, as Sun Across's: two radii from the middle puts the sun straight behind it
    planetSunY: spoken(spec('Sun Up', -2, 2, 0.01, times(2), 'Sun upward, its radii; 2 = behind it', { gate: ['planet'] }), 'Planet Sun Up'),
    planetNight: spoken(spec('Night Light', 0, 1, 0.01, share(0), 'Light its night side keeps', { gate: ['planet'] }), 'Planet Night Light'),
    planetHaze: spoken(spec('Air', 0, 1, 0.01, share(0), 'Air seen at its rim; 0 = none', { gate: ['planet'] }), 'Planet Air'),
    // Ends: 0, still; 180°, its own range: a swing of half a turn round the planet
    planetParallax: curved(spoken(spec('Tilt Parallax', 0, 180, 1, deg(0), 'Swing round it at a phone\'s full tilt', { gate: ['planet'] }), 'Planet Tilt Parallax'), 2)
  }),
  ...within('companion', {
    // Ends: 0, none; 1 100, the frame's reach: past it the second hole is wider than the frame round the
    // smallest main hole
    companionSize: curved(spoken(spec('Size', 0, FRAME_REACH, 0.01, radii(2), 'Second hole, in main hole radii; 0 = none'), 'Second Black Hole Size'), 4),
    // Ends: 0, one hole; 1 100, the frame's reach: past it the two stand outside every frame round the smallest
    // hole
    companionDistance: curved(spoken(spec('Distance', 0, FRAME_REACH, 0.1, radii(1), 'Gap between the two, in hole radii', { gate: ['companionSize'] }), 'Second Black Hole Distance'), 3),
    // Ends: 0, off; 800, where the picture stops: 1 600 moves the frame 24% as much as the default to 200 does
    companionInspiral: curved(spoken(spec('Inspiral', 0, 800, 0.1, times(1), 'Waves close the gap; 1 = real · 0 = off', { real: 1, gate: ['companionSize'] }), 'Pair Inspiral'), 4),
    // Ends: 0, the pair's own merger; 3 600, the longest film: no film runs the clock past an hour
    merger: curved(spec('Merger Clock', 0, LONGEST_FILM, 0.01, seconds(2), 'Seconds since the merger; 0 = the pair\'s', { gate: ['companionSize'] }), 4),
    // Ends: -180° and 180°, its own range: once round the orbit. A tenth of a degree, so a film that starts at
    // the angle a played merger met at stands within 0.05° of it
    companionPhase: spoken(spec('Orbit Phase', -180, 180, 0.1, deg(1), 'Where it starts on the orbit; 0° = right', { gate: ['companionSize'] }), 'Pair Orbit Phase'),
    // Ends: ±1, nature's (E50): past it the pair's time outruns the world's light, and no law holds its holes
    // below it; at 1 a closing pair's lighter hole already reaches 0.99984 c (Size 0.1, both holes at Spin 0.998,
    // Inspiral 800, where their horizons meet), and the closest pair (Size 1, 5.7 r_s) passes light from 1.036 at
    // Inspiral 300
    companionSpeed: curved(spoken(spec('Orbit Speed', -1, 1, 0.01, times(2), 'Pair\'s time × real, ≤ 1; sign: direction', { real: 1, gate: ['companionSize'] }), 'Pair Orbit Speed'), 2),
    // Ends: 0, none; 13.5, where the law stops: two equal holes touching send a strain of 2 / 27 of this to
    // the shadow's edge, 1 at 13.5, past which no wave is weak enough for the quadrupole formula's linear field
    companionWaves: curved(spoken(spec('Waves', 0, 13.5, 0.05, times(2), 'Strain of the pair\'s waves; 1 = real', { real: 1, gate: ['companionSize', 'gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Gravitational Wave Strength'), 2),
    // Ends: 0° and 180°, its own range: the plane facing the camera and turned over
    companionTilt: spoken(spec('Orbit Tilt', 0, 180, 1, deg(0), '0° = faces the camera · 90° = edge-on', { gate: ['companionSize'] }), 'Pair Orbit Tilt'),
    companionNode: spoken(spec('Tilt Toward', -180, 180, 1, deg(0), 'Edge tipped away; 0° = top · 90° = left', { gate: ['companionSize', 'companionTilt'] }), 'Pair Orbit Tilt Toward'),
    // A multiple of the gap where the pair's 2 Omega is the ringing's |omega_22| at the peak (orbitFloor, E8). Ends:
    // 0.2, where the picture stops: the two are one where their horizons meet (E42), which lies outside the floor
    // below 0.239 for every pair (Size 1 100, both holes at Spin 0.998 against the orbit); 2310.2, where the picture
    // stops: past it the floor lies beyond Distance's top (1 100 radii) for every pair (Size 0.01, both holes at
    // Spin 0.998 along the orbit, the floor nearest: 2310.16), so every turn runs at one rate
    companionClosest: curved(spoken(spec('Orbit Floor', 0.2, 2310.2, 0.05, times(2), 'Gap the chirp stops at; 1 = real', { real: 1, gate: ['companionSize'] }), 'Pair Orbit Floor'), 4),
    // Ends: 0, none: the merged hole keeps the two holes' own spins alone; 29.7, where the picture stops: past
    // it even the lightest pair (a second hole of Size 0.01, whose orbit leaves 0.0336) is spun to Thorne's
    // 0.998, where every spin is held
    companionSpin: curved(spoken(spec('Merger Spin', 0, 29.7, 0.05, times(2), 'Spin a merger leaves; 1 = real', { real: 1, gate: ['companionSize'] }), 'Merger Spin'), 2),
    // Ends: 0, round; 1, where the law holds: two equal holes leave an oval of Wobble Size times it, and at
    // Wobble Size's top (0.1) the oval's first order, which the composite draws, holds to within 1% of the
    // radius
    companionOval: curved(spoken(spec('Merger Oval', 0, 1, 0.1, times(1), 'Oval a merger leaves, × a ringdown\'s', { gate: ['companionSize'] }), 'Merger Oval'), 2),
    // Ends: 0.03, where the picture stops: 0.0156 moves the frame 14% as much as the default to 0.031 does; 16,
    // where the picture stops: 32 moves it 19% as much as the default to 16 does (1080p stills of an equal pair
    // merging at Inspiral 400 with 3D off and the sheet on, a third of a second after the merger)
    companionHandover: curved(spoken(spec('Wave Handover', 0.03, 16, 0.01, plain(2), 'Wobbles the ringing takes to take over', { gate: ['companionSize'] }), 'Merger Wave Handover'), 3),
    // Ends: 0, none; 0.998, nature's: as far as infalling matter spins a hole up (Thorne)
    companionOwnSpin: spoken(spec('Own Spin', 0, 0.998, 0.002, plain(3), 'How fast the second hole turns; 0 = not', { gate: ['companionSize'] }), 'Second Black Hole Spin'),
    // Ends: 0° and 180°, its own range: the axis at the camera and turned over
    companionSpinTilt: spoken(spec('Own Spin Tilt', 0, 180, 1, deg(0), '0° = axis at you · 90° = seen side-on', { gate: ['companionSize', 'companionOwnSpin'] }), 'Second Black Hole Spin Tilt'),
    companionSpinAxis: spoken(spec('Own Spin Axis', -180, 180, 1, deg(0), 'Its axis on screen; 0° = up', { gate: ['companionSize', 'companionOwnSpin'] }), 'Second Black Hole Spin Axis'),
    // Ends: 0, none; 360, the frame rate: a touching pair's plane (some 6 turns of the pair at 1) turns half a
    // turn in a 60 Hz frame
    companionPrecession: curved(spoken(spec('Precession', 0, 360, 0.5, times(1), 'Spins turn the orbit\'s plane, × real', { real: 1, gate: ['companionSize'] }), 'Pair Precession'), 3),
    // Ends: 0, none: its ring is not fed; 100, ten times its white point (10.3..10.5, a second hole of Size 1)
    companionRingFeed: curved(spoken(spec('Ring Feed', 0, 100, 0.05, times(2), 'Its ring lit by infall, × the main ring\'s', { gate: ['companionSize', 'ringEnabled', 'ringFeedEnabled'] }), 'Second Black Hole Ring Feed'), 4),
    // Ends: 0, a plain line; 5, where the picture stops: the contrast reaches the main ring's strongest, 1, at
    // the default Doppler Contrast
    companionRingSides: spoken(spec('Ring Sides', 0, 5, 0.05, times(2), 'Its ring\'s bright side, × the main ring\'s', { gate: ['companionSize', 'ringEnabled'] }), 'Second Black Hole Ring Sides'),
    // Ends: 0.05, where the picture stops: inside the shadow no light the lens bends reaches the camera, so 0.025
    // draws as 0.05 and as the default do; 16, where the picture stops: 32 moves the frame 15% as much as the
    // default to 16 does (1080p stills, Second Black Hole Size 4)
    companionLensCore: curved(spoken(spec('Lens Core', 0.05, 16, 0.05, times(2), 'Its lens softens inside, × its shadow', { gate: ['companionSize', 'lensingEnabled'] }), 'Second Black Hole Lens Core'), 3),
    // Ends: 0, its own lens alone; 20, where the picture stops: the share is held at the whole bend (to 40
    // moves nothing)
    companionLensDepth: curved(spoken(spec('Lens Through', 0, 20, 0.1, times(1), 'Far hole bent by the near one, × real', { real: 1, gate: ['companionSize', 'lensingEnabled'] }), 'Pair Lens Through'), 2),
    // Ends: 0.05, the step above none: at 0 neither shadow hides the other's ring; 16, where the picture stops: 32
    // moves the frame 12% as much as the default to 16 does (1080p stills of an equal pair seen edge on, Orbit
    // Tilt 90° with 3D off, 3.8 s in, as one passes behind the other)
    companionHideDepth: curved(spoken(spec('Hide Depth', 0.05, 16, 0.05, times(2), 'Depth gap where a shadow hides the ring', { gate: ['companionSize'] }), 'Pair Hide Depth'), 3),
    // Ends: 0, its own range: Bare Reach alone; 8, where the picture stops: 16 draws as 8 does (a 1080p still)
    threeDFrontReach: spoken(spec('Front Reach', 0, 8, 0.1, times(1), 'Nearer hole takes, in Einstein rings', { gate: ['companionSize'] }), 'Pair Front Reach'),
    // Ends: 0, its own range: no floor under Front Reach, and nothing taken while Lensing is off; 8, where the
    // picture stops: 16 moves the frame 14% as much as the default to 8 does (a 1080p still)
    threeDFrontReachBare: spoken(spec('Bare Reach', 0, 8, 0.1, radii(1), 'Least reach, in shadow radii', { gate: ['companionSize'] }), 'Pair Bare Reach'),
    // Ends: 0° and 180°, its own range: facing the camera and turned over
    loneTilt: spoken(spec('Lone Ring Tilt', 0, 180, 1, deg(0), 'Plane a hole alone rings in; 0° = facing', { gate: ['ringing'] }), 'Lone Hole Ring Tilt'),
    loneNode: spoken(spec('Lone Ring Toward', -180, 180, 1, deg(0), 'Edge tipped away; 0° = top · 90° = left', { gate: ['ringing', 'loneTilt'] }), 'Lone Hole Ring Tilt Toward')
  }),
  ...within('photon-ring', {
    // Ends: 0, none: the ring dark; 9.1, ten times its white point (0.907..0.922, the default scene)
    ringBrightness: curved(spoken(spec('Brightness', 0, 9.1, 0.05, times(2), 'Brightness of the photon ring', { gate: ['ringEnabled'] }), 'Ring Brightness'), 2),
    // Ends: 0, none: no glow round the line; 21, ten times its white point (2.09..2.12, the default scene)
    ringGlow: curved(spoken(spec('Glow', 0, 21, 0.05, times(2), 'Soft light around the ring; 0 = none', { gate: ['ringEnabled'] }), 'Ring Glow'), 4),
    // Ends: 0, its own range: the thinnest ring, Finest Line alone; 2, where the picture stops: 4 moves the
    // frame 21% as much as the default to 0.5 does
    ringWidth: curved(spoken(spec('Thickness', 0, 2, 0.001, radii(3), 'Added width, in hole radii; 0 = finest', { gate: ['ringEnabled'] }), 'Ring Thickness'), 5),
    ringDoppler: spec('Doppler Contrast', 0, 1, 0.01, share(0), 'Contrast of the bright and dim sides', { gate: ['ringEnabled'] }),
    // Ends: 0 and 6.28, its own range: the whole turn
    ringSide: spec('Bright Side', 0, 6.28, 0.05, rad(2), 'Bright side\'s direction; 0 = right', { gate: ['ringEnabled'] }),
    ringSpinFollow: spoken(spec('Follow Spin', 0, 1, 0.01, share(0), 'Bright side follows the spin as seen', { real: 1, gate: ['ringEnabled'] }), 'Ring Follow Spin'),
    // Ends: 0, none: the ring dark while nothing falls in; 15, ten times its white point (1.51..1.53, the default
    // scene)
    ringBase: curved(spec('Base Light', 0, 15, 0.01, plain(2), 'Ring glow with nothing falling in', { gate: ['ringEnabled'] }), 2),
    // Ends: 0, none: what falls in leaves the ring as it was; 26, ten times its white point (2.56..2.61, the
    // default scene)
    ringFeed: curved(spec('Infall Strength', 0, 26, 0.01, plain(2), 'How brightly infall lights the ring', { real: 'none', gate: ['ringEnabled', 'ringFeedEnabled'] }), 3),
    // Ends: 0.003, where the picture stops: the light is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    ringAfterglow: curved(spec('Afterglow', 0.003, LONGEST_FILM, 0.001, seconds(2), 'How long infall light lingers', { gate: ['ringEnabled'] }), 5),
    // Ends: ±188.4, the frame rate: half a turn in a 60 Hz frame (188.5 radians a second), past which a patch's
    // turn reads backward
    ringFlowSpeed: curved(spec('Patch Speed', -188.4, 188.4, 0.1, radPerSecond(2), 'Bright patches\' speed; sign sets direction', { gate: ['ringEnabled'] }), 3),
    // Ends: 0.25, where the picture stops: 0.125 moves the frame 24% as much as the default to 0.5 does; 312.5,
    // where the picture stops: 624.5 moves the frame 15% as much as the default to 20 does (1080p stills)
    ringWidthMin: curved(spoken(spec('Finest Line', 0.25, 312.5, 0.05, px(1), 'Width of the line at Thickness 0', { gate: ['ringEnabled'] }), 'Ring Finest Line'), 5),
    // Ends: -42, where the picture stops: -94 moves the frame 17% as much as from the default to -3; 680, where
    // the picture stops: the line stands past the corner of the frame, and 1 360 moves the frame 3% as much as the
    // default to 680 does (1080p stills)
    ringOffset: curved(spoken(spec('Line Offset', -42, 680, 0.05, times(2), 'Line\'s place off the shadow, in widths', { gate: ['ringEnabled'] }), 'Ring Line Offset'), 3),
    // Ends: 0.02, where the picture stops: under 0.025 it draws as 0.025 does (0.0125 too); 768, where the picture
    // stops: the bell has spread the ring's light over the whole frame, and 1 536 moves the frame 12% as much as
    // the default to 768 does (1080p stills)
    ringSoftness: curved(spoken(spec('Line Softness', 0.02, 768, 0.01, share(0), 'Bell of the line, as a share of its width', { gate: ['ringEnabled'] }), 'Ring Line Softness'), 4),
    // Ends: 0.005, where the picture stops: a reach under a pixel of the default hole draws no narrower glow, and
    // 0.0025 moves the frame 10% as much as the default to 0.005 does; 16, where the picture stops: the glow
    // spreads past the default hole's frame, and 32 moves the frame 14% as much as the default to 16 does (1080p
    // stills)
    ringGlowCore: curved(spoken(spec('Glow Core', 0.005, 16, 0.005, radii(3), 'Reach of the tight glow, in hole radii', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Core Reach'), 3),
    // Ends: 0, none: no core to the glow; 31, ten times its white point (3.09..3.15, the default scene)
    ringGlowCoreShare: curved(spoken(spec('Core Strength', 0, 31, 0.01, share(0), 'Share of Glow in the tight core', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Core Strength'), 4),
    // Ends: 0.005, where the picture stops: 0.0025 moves the frame 2% as much as the default to 0.005 does; 16,
    // where the picture stops: the glow spreads past the default hole's frame, and 32 moves the frame 14% as much
    // as the default to 16 does (1080p stills)
    ringGlowSkirt: curved(spoken(spec('Glow Skirt', 0.005, 16, 0.005, radii(3), 'Reach of the wide glow, in hole radii', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Skirt Reach'), 3),
    // Ends: 0, none: no skirt to the glow; 28, ten times its white point (2.82..2.87, the default scene)
    ringGlowSkirtShare: curved(spoken(spec('Skirt Strength', 0, 28, 0.01, share(0), 'Share of Glow in the wide skirt', { gate: ['ringEnabled', 'ringGlow'] }), 'Ring Glow Skirt Strength'), 5),
    // Ends: 0, none: a captured particle leaves no light; 10, where the picture stops: the light infall leaves
    // saturates, and 20 moves the frame 6% as much as the default to 10 does (1080p stills)
    ringFeedCapture: curved(spoken(spec('Capture Light', 0, 10, 0.05, plain(2), 'Light a captured particle leaves', { gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Capture Light'), 2),
    // Ends: 0, none: only the captured light the ring; 0.128, where the picture stops: the ring keeps its energy
    // in a byte, which skimming fills, and 0.256 moves the ring 12% as much as the default to 0.128 does (1080p
    // stills of the default scene, read round the ring)
    ringFeedSkim: curved(spoken(spec('Skim Light', 0, 0.128, 0.0001, perFrame(4), 'Light a passing particle adds a frame', { gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Skim Light'), 5),
    // Ends: 0.2, none: at the real Event Horizon a particle that near is taken before it can skim, at every spin
    // (noReturn: 0.385 radii without spin, 0.208 at the fastest; scripts/laws/ends.mjs); 12, where the picture
    // stops: 24 moves the frame 9% as much as the default to 12 does (a 1080p still of the ring lit by skimming
    // alone: Base Light 0, Capture Light 0, Skim Light 0.005)
    ringFeedReach: curved(spoken(spec('Skim Reach', 0.2, 12, 0.05, radii(2), 'How near a passer lights it, in radii', { gate: ['ringEnabled', 'ringFeedEnabled'] }), 'Ring Skim Reach'), 2),
    // Ends: 0, none: a star taken leaves no flare; 192, where the picture stops: the ring's energy fills, and 384
    // moves the ring 24% as much as the default to 192 does (1080p stills of 128 stars on orbits of Eccentricity
    // 0.97, read round the ring)
    ringStarFlare: curved(spoken(spec('Star Flare', 0, 192, 0.5, plain(1), 'Light a captured star leaves', { gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare'), 3),
    // Ends: 0, a point: the flare stays where the star went in; 2, where the picture stops: a side of the flare
    // stands atan(this) round the ring from the middle, 63° at 2, and 4 turns it 12.5° more, 24% of the 52° the
    // default to 2 turns it (scripts/laws/ends.mjs)
    ringStarSpread: spoken(spec('Flare Spread', 0, 2, 0.01, rad(2), 'How far round a star\'s flare spreads', { gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare Spread'),
    // Ends: 0, its own range: a single point of light where the star went in; 16, where the picture stops: the
    // ring's energy fills, and 32 moves the ring 24.9% as much as the default to 16 does (1080p stills of 128
    // stars on orbits of Eccentricity 0.97, read round the ring)
    ringStarSides: curved(spoken(spec('Flare Sides', 0, 16, 0.05, times(2), 'Light in each side of a flare, × middle', { gate: ['ringEnabled', 'orbitCount'] }), 'Ring Star Flare Sides'), 3),
    ringFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its light the ring shows', { gate: ['ringEnabled'] }), 'Ring Formed'),
    // Ends: 0, none: the flows leave the ring as it was; 8, where the picture stops: the ring's energy fills, and
    // 16 moves the ring 17% as much as the default to 8 does (1080p stills of Flow A falling in to 0.2 radii, read
    // round the ring)
    flowRingFeed: curved(spoken(spec('Flow Light', 0, 8, 0.05, times(2), 'Light a flow falling in leaves in the ring', { gate: ['ringEnabled', 'ringFeedEnabled', anyFlow] }), 'Ring Flow Light'), 2),
    flowRingFlicker: spoken(spec('Flow Flicker', 0, 1, 0.01, share(0), 'How unevenly a flow\'s light is spread', { gate: ['ringEnabled', 'ringFeedEnabled', anyFlow] }), 'Ring Flow Flicker')
  }),
  ...within('lensing', {
    // Ends: 0, no lens; 30, precision: a camera 3 000 Schwarzschild radii out, past which the graphics card's
    // floats no longer trace a hole that does not spin cleanly
    // Ends: 0, nature's: a lens moves light and keeps its surface brightness; 10, where the picture stops: 20
    // moves the frame 17% as much as the default to 5 does
    lensingAbsorption: curved(spec('Light Absorption', 0, 10, 0.05, plain(2), 'Dark zone around the shadow; 0 = none', { real: 0, gate: ['lensingEnabled'] }), 4),
    lensingFormed: spoken(spec('Formed', 0, 1, 0.01, share(0), 'Share of its strength the lens has', { gate: ['lensingEnabled'] }), 'Lens Formed'),
    threeDImage: spoken(spec('Ray Image', 0, 1, 0.01, share(0), 'Matter seen where a hole\'s rays show it', { real: 1, gate: ['lensingEnabled'] }), 'Lens Ray Image')
  }),
  ...within('orbiting-stars', {
    // Ends: 0, none; 128, frame time: the main thread steps every star each frame (MAX_ORBITERS)
    orbitCount: spoken(spec('Count', 0, MAX_ORBITERS, 1, count, 'Stars in orbit around the hole; 0 = none'), 'Orbiting Star Count'),
    // Ends: 0.25, nature's: the first step of the slider's grid outside the last stable orbit of a star going
    // round with a hole of the top spin (Spin 0.998: 0.618 Schwarzschild radii, 0.24 radii; 1.15 radii, 3
    // Schwarzschild radii, round a hole that does not spin), inside which no star circles; 1 100, the frame's
    // reach
    orbitSize: curved(spec('Orbit Size', 0.25, FRAME_REACH, 0.05, radii(1), 'Mean orbit radius, in hole radii', { gate: ['orbitCount'] }), 3),
    // Ends: 0, circles; 0.99, nature's: a bound orbit's eccentricity is under one, and at one the orbit is a
    // parabola that never comes back
    orbitEccentricity: spec('Eccentricity', 0, 0.99, 0.01, plain(2), '0 = circles · higher: longer ellipses', { gate: ['orbitCount'] }),
    // Ends: ±1, nature's (E52): past it the stars' time outruns the world's light, and a star moves Orbit Speed
    // times its own speed against it: at 1 the closest stars reach 0.49 c (a pass at 2.1 r_s, or 0.54 r_s round
    // Spin 0.998) and one the flight pushed 0.70 c, so they pass light from 1.4 on, 70 c where the slider reached
    // 100; and a torn star's debris, handed the star's own speed, moves on the world's clock
    orbitSpeed: curved(spec('Orbit Speed', -1, 1, 0.01, times(2), 'Stars\' time × real, ≤ 1; sign: direction', { real: 1, gate: ['orbitCount'] }), 2),
    // Ends: 0, the star alone; 120, frame time and memory: every lit piece of every star's trace is kept and
    // drawn each frame (LONGEST_TRACE)
    orbitTrail: curved(spoken(spec('Trail', 0, LONGEST_TRACE, 0.5, seconds(1), 'Seconds an orbit\'s trace stays lit', { gate: ['orbitCount'] }), 'Orbit Trail'), 2),
    // Ends: 0.5, where the picture stops: 0.125 moves the frame 11% as much as the default to 0.5 does; 2 400, the
    // frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the card
    // stamps eight stars and their traces this wide at both their images in 13.5 ms (bench.mjs passes at
    // 1080p, read back on an RTX 3070; docs/frame_cost.md)
    orbitStarSize: curved(spoken(spec('Star Size', 0.5, 2400, 0.5, px(1), 'Width of a star and its trace', { gate: ['orbitCount'] }), 'Orbiting Star Size'), 4),
    // Ends: 0, hidden: the stars orbit unseen; 4, where the picture stops: 8 moves the frame 5% as much as the
    // default to 4 does (a 1080p still)
    orbitBrightness: curved(spoken(spec('Brightness', 0, 4, 0.01, times(2), 'Light of the stars and their traces', { gate: ['orbitCount'] }), 'Orbiting Star Brightness'), 2),
    // Ends: 0, one size; 1.9, its own range: sizes from 5% to 195% of Orbit Size, short of 2, where the least
    // would be none
    orbitSizeSpread: spoken(spec('Size Spread', 0, 1.9, 0.05, plain(2), 'How much the orbits differ in size', { gate: ['orbitCount'] }), 'Orbit Size Spread'),
    orbitEccentricitySpread: spoken(spec('Shape Spread', 0, 1, 0.05, share(0), 'How much the orbits differ in stretch', { gate: ['orbitCount'] }), 'Orbit Shape Spread'),
    // Ends: 0°, the equator; 90°, its own range: tilts up to across it
    orbitInclination: spoken(spec('Inclination', 0, 90, 1, deg(0), 'Widest tilt of an orbit off the equator', { gate: ['orbitCount'] }), 'Orbit Inclination'),
    orbitTiltSky: spoken(spec('Tilt Spread', 0, 1, 0.01, share(0), '0 = even in angle · 1 = as the sky gives', { gate: ['orbitCount'] }), 'Orbit Tilt Spread'),
    orbitNodeSpread: spoken(spec('Node Spread', 0, 360, 1, deg(0), 'Arc of the equator orbits tip about', { gate: ['orbitCount'] }), 'Orbit Node Spread'),
    orbitRetrograde: spoken(spec('Retrograde', 0, 1, 0.01, share(0), 'Share of stars going round the other way', { gate: ['orbitCount'] }), 'Orbit Retrograde'),
    // Ends: 0.55, nature's: the nearest a horizon takes (leastCapture and noReturn in units.ts), that of the
    // top spin (Spin 0.998: 0.539 Schwarzschild radii; 1.001 round a hole that does not spin), the first
    // step of the slider's grid outside it; 2 900, where the picture stops: past the widest orbit (Orbit
    // Size's top, 2 860 Schwarzschild radii) every orbit is held off
    orbitClosest: curved(spoken(spec('Closest Pass', 0.55, 2900, 0.05, rs(2), 'Nearest a new orbit dips; shadow 2.6 rs', { gate: ['orbitCount'] }), 'Orbit Closest Pass'), 4),
    // Ends: 0, its own range: a distance's least, and like every radius inside the horizon it replaces every
    // star at once; 11 000, where the picture stops: past the widest orbit's far turning point (Orbit Size's
    // top at its spread and eccentricity, 10 900) no star is replaced
    orbitEscape: curved(spoken(spec('Escape Radius', 0, 11000, 5, rs(0), 'A star this far out is replaced', { gate: ['orbitCount'] }), 'Orbit Escape Radius'), 4),
    // Ends: 0, at once; 3 600, the longest film: a fade past an hour never ends in one
    orbitFadeIn: curved(spoken(spec('Fade In', 0, LONGEST_FILM, 0.05, seconds(2), 'Seconds a new star takes to light up', { gate: ['orbitCount'] }), 'Orbit Fade In'), 5),
    // Ends: 0, never; 21 400, where the picture stops for the default star: its r_t (0.134 r_s, Star Radius and
    // Star Mass) that many times over lies past the widest orbit (2 860 Schwarzschild radii), and every star is
    // torn as it is born
    orbitTidal: curved(spoken(spec('Tidal Radius', 0, 21400, 0.01, times(2), 'Where stars tear, × their r_t; 1 = real', { real: 1, gate: ['orbitCount'] }), 'Orbit Tidal Radius'), 5),
    // Ends: -4.3, where the picture stops: at Tidal Radius 1 the lightest star (Star Mass's end, 10^-11.7) this
    // small is torn 0.40 Schwarzschild radii out at most, inside the nearest horizon there is (0.539, the top
    // spin's), and swallowed whole; 3.46, where the picture stops: a star as wide as the widest orbit (2 860
    // Schwarzschild radii) is torn wherever it is born, its r_t never less than its radius
    orbitStarRadius: said(spoken(spec('Star Radius', -4.3, 3.46, 0.01, rsPower, 'A star\'s radius, 10^x of the hole\'s rs', { gate: ['orbitCount', 'orbitTidal'] }), 'Orbiting Star Radius'), rsSaid),
    // Ends: -11.7, nature's: a red dwarf of 0.08 Suns round the heaviest hole known (TON 618, some 4e10 Suns);
    // 0, nature's: a star as heavy as the hole, past which its r_t lies inside it and the hole falls into the
    // star rather than tear it
    orbitStarMass: said(spoken(spec('Star Mass', -11.7, 0, 0.01, massPower, 'A star\'s mass, 10^x of the hole\'s', { gate: ['orbitCount', 'orbitTidal'] }), 'Orbiting Star Mass'), massSaid),
    // Ends: 0, a star of even density; 4.9, its own range: at 5 a polytrope has no surface (STAR_INDEX_MOST)
    orbitStarIndex: spoken(spec('Star Index', 0, STAR_INDEX_MOST, 0.1, plain(1), 'How its mass gathers in: 0 even, 3 the Sun', { gate: ['orbitCount', 'orbitTidal'] }), 'Orbiting Star Polytropic Index'),
    // Ends: 0, none; 100%, its own range: the whole field
    orbitTidalShare: spoken(spec('Debris Share', 0, 1, 0.005, share(1), 'Share of particles a torn star becomes', { gate: ['orbitCount', 'orbitTidal'] }), 'Orbit Debris Share'),
    // Ends: 0, none: every piece keeps the star's own energy; 200, where the picture stops: past (M_hole /
    // M_star)^(1/3) times nature's spread (194 for the default star) the spread outgrows the energy a star on a
    // parabola moves with at r_t, and the pieces it slows most stand still
    orbitTidalSpread: curved(spoken(spec('Debris Spread', 0, 200, 0.01, times(2), 'Spread of the debris\'s energy; 1 = real', { real: 1, gate: ['orbitCount', 'orbitTidal', 'orbitTidalShare'] }), 'Orbit Debris Spread'), 4)
  }),
  ...within('flows', {
    ...FLOW_SPECS,
    ...FLOW_SHARED_SPECS,
    flowTrace: spec('Traced Disc', 0, 1, 0.01, share(0), 'Equator flows seen along light paths', { gate: ['flowA|flowB|flowC', 'lensingEnabled'] }),
    flowTraceHide: spec('Disc Hides', 0, 1, 0.01, share(0), 'How much the disc hides behind it', { gate: ['flowTrace'] }),
    // Ends: 0, none: no shift of light by its speed; 4, where the picture stops: the side going away is dark, and
    // 8 moves the frame 24.6% as much as the default to 4 does (1080p stills of the Traced Disc preset)
    flowTraceDoppler: spec('Disc Doppler', 0, 4, 0.01, times(2), 'Beaming and redshift; 1 = nature', { real: 1, gate: ['flowA|flowB|flowC'] }),
    // Ends: 0, none: no tint; 8, where the picture stops: 16 moves the frame 23% as much as the default to 8 does
    // (1080p stills of the Traced Disc preset)
    flowTraceTint: curved(spec('Disc Tint', 0, 8, 0.05, times(2), 'Colour turned per doubling of the shift', { real: 'none', gate: ['flowA|flowB|flowC', '!flowTraceHeat'] }), 2),
    flowTraceHeat: spec('Disc Heat', 0, 1, 0.01, share(0), 'Outer disc redder, dimmer; 100% = real', { real: 1, gate: ['flowA|flowB|flowC'] })
  }),
  ...within('supernova', {
    // Ends: 0, none; 3 600, the longest film: no film runs the clock past an hour
    blast: curved(spec('Blast Clock', 0, LONGEST_FILM, 0.01, seconds(2), 'Seconds since the explosion; 0 = none'), 4),
    star: spoken(spec('Star', 0, 1, 0.01, share(0), 'The star before it explodes; 0 = none'), 'Progenitor Star'),
    blastBirth: spoken(spec('Births Field', 0, 1, 1, onOff, 'On: the field shows behind the front'), 'Blast Births Field'),
    // Ends: 0, none; 14, ten times its white point (1.43..1.46, the star on, 2 s in)
    starPeakGlow: curved(spoken(spec('Peak Glow', 0, 14, 0.05, times(2), 'Star brightness just before it explodes', { gate: ['star'] }), 'Star Peak Glow'), 2),
    // Ends: 0, a pixel: the renderer draws the glow no narrower than half a device pixel; 1.1, the frame's
    // reach: the corner of a 16:9 frame is 1.02 short sides from its middle
    starRadiusStart: curved(spoken(spec('Size at Start', 0, 1.1, 0.001, share(1), 'Glow radius at start, % of short side', { gate: ['star'] }), 'Star Size at Start'), 3),
    // Ends: 0, none: the glow keeps its size; 1.1, the frame's reach: the corner of a 16:9 frame is 1.02 short
    // sides from its middle
    starRadiusGrowth: curved(spoken(spec('Size Growth', 0, 1.1, 0.001, share(1), 'Glow growth to the blast, % of short side', { gate: ['star'] }), 'Star Size Growth'), 3),
    // Ends: 0, its own range: the star is at its peak glow the moment it appears (any charge to the 0 is 1); 6,
    // where the picture stops: the star stays dark until its last moments, and 12 moves the frame 6% as much as
    // the default to 6 does (a 1080p still)
    starChargeEase: spoken(spec('Brightening Curve', 0, 6, 0.1, plain(1), 'Higher: dim for longer, then flares up', { gate: ['star'] }), 'Star Brightening Curve'),
    // Ends: 0.005, where the picture stops: a rise within a 60 Hz frame is a step; 3 600, the longest film
    glareRise: curved(spoken(spec('Rise', 0.005, LONGEST_FILM, 0.005, seconds(3), 'Time from the explosion to peak glare', { gate: ['blast'] }), 'Glare Rise'), 5),
    // Ends: 0, none; 40, where the picture stops: 80 moves the frame 23% as much as the default to 20 does
    glarePeak: curved(spoken(spec('Peak', 0, 40, 0.1, times(1), 'Peak brightness of the explosion', { gate: ['blast'] }), 'Glare Peak'), 2),
    // Ends: 0.003, where the picture stops: the glare is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    glareDecay: curved(spoken(spec('Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the glare lingers longer', { gate: ['blast'] }), 'Glare Decay'), 5),
    // Ends: 0, a pixel: the renderer draws the halo no narrower than half a device pixel; 1.1, the frame's
    // reach: the corner of a 16:9 frame is 1.02 short sides from its middle
    glareRadius: curved(spoken(spec('Radius', 0, 1.1, 0.001, share(1), 'Halo radius, % of short side', { gate: ['blast'] }), 'Glare Radius'), 3),
    // Ends: 0, none: the camera keeps its exposure; 2, where the picture stops: 4 moves the frame 23% as much
    // as the default to 2 does (a 1080p still)
    exposureDip: spec('Exposure Dip', 0, 2, 0.01, times(2), 'How much the scene darkens under the glare', { gate: ['blast'] }),
    // A multiple of the time the world's light takes, 1 the real thing. Ends: 0.01, where the picture stops:
    // light that runs the frame's diagonal (2.04 short sides at 16:9) within a 60 Hz frame is everywhere at once;
    // 4 320, the longest film: light then takes its 3 600 s to run a short side
    lightCrossTime: curved(spoken(spec('Crossing', 0.01, LONGEST_FILM * LIGHT_SPEED, 0.01, times(2), 'Higher: slower light; 1 = nature\'s', { real: 1, gate: ['blast'] }), 'Light Crossing'), 5),
    // Ends: 0, none; 17, ten times its white point (1.71..1.74, the default supernova at Blast Clock 0.5)
    lightPower: curved(spoken(spec('Brightness', 0, 17, 0.1, times(1), 'Light front brightness on dust', { gate: ['blast'] }), 'Front Brightness'), 2),
    // Ends: 0.003, where the picture stops: the front's light is under a 255th by the next 60 Hz frame; 3 600,
    // the longest film
    lightPowerDecay: curved(spoken(spec('Fade', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the light front fades slower', { gate: ['blast'] }), 'Front Fade'), 5),
    // Ends: 0, a pixel: the renderer draws the front no thinner than a device pixel; 1.1, the frame's reach:
    // the corner of a 16:9 frame is 1.02 short sides from its middle
    lightWidth: curved(spoken(spec('Width', 0, 1.1, 0.001, share(1), 'Front thickness, % of short side', { gate: ['blast'] }), 'Front Width'), 3),
    lightDustContrast: spoken(spec('Needs Dust', 0, 1, 0.01, share(0), '0 = even ring · 1 = only where dust is', { gate: ['blast'] }), 'Front Needs Dust'),
    // Ends: 0.01, precision: the step above none, under which the matter's push is spent where it starts and the
    // fronts' shares of the reach divide by none; 3, where the picture stops: the fronts have run out of the
    // frame by then, and 6 moves the frame 18% as much as the default to 3 does (a 1080p still at Blast Clock 0.5)
    lightReach: spoken(spec('Reach', 0.01, 3, 0.01, times(2), 'Where the push fades, × farthest corner', { gate: ['blast'] }), 'Front Reach'),
    // Ends: 0, none; 43, ten times its white point (4.22..4.31, the default supernova at Blast Clock 0.5)
    echoPower: curved(spoken(spec('Brightness', 0, 43, 0.05, times(2), 'Dust glow after the light front passes', { gate: ['blast'] }), 'Echo Brightness'), 3),
    // Ends: 0.003, where the picture stops: the echo is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    echoPowerDecay: curved(spoken(spec('Fade', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the whole echo fades slower', { gate: ['blast', 'echoPower'] }), 'Echo Fade'), 5),
    // Ends: 0.003, where the picture stops: struck dust is dark by the next 60 Hz frame; 3 600, the longest
    // film
    echoDecay: curved(spoken(spec('Afterglow', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: dust glows longer, in a wider band', { gate: ['blast', 'echoPower'] }), 'Echo Afterglow'), 5),
    echoFloor: spoken(spec('Stays Lit', 0, 1, 0.01, share(0), 'Glow the dust keeps after the flash', { gate: ['blast', 'echoPower'] }), 'Echo Stays Lit'),
    // Ends: 0, none; 30, ten times its white point (2.98..3.04, the default supernova at Blast Clock 0.6)
    dustShock: curved(spec('Matter Lights Dust', 0, 30, 0.05, times(2), 'Dust flare where the matter front hits', { gate: ['blast'] }), 3),
    // Ends: 1, a pixel: the renderer reads the noise in cells of a CSS pixel at the least; 2 400, the frame's
    // reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle
    dustScale: curved(spoken(spec('Scale', 1, 2400, 1, px(0), 'Size of the dust structures', { gate: ['blast'] }), 'Dust Scale'), 3),
    dustThreshold: spoken(spec('Sparseness', 0, 1, 0.01, share(0), 'Higher: fewer, thinner wisps', { gate: ['blast'] }), 'Dust Sparseness'),
    dustSweep: spec('Matter Clears Dust', 0, 1, 0.01, share(0), 'How fully the matter wipes out the dust', { gate: ['blast'] }),
    // Where the dust lies is the scene's choice, which nature gives no value: real 'none'. Ends: -190, where the
    // picture stops: dust 190 radii behind the blast is lit once light has run 380 radii, 25 s at Light Crossing 1,
    // the echo's whole life at the defaults; 190 in front, where the picture stops: seen from a camera farther
    // off (889 radii at Size 0.1% on a 16:9 frame), dust that far before the blast is lit 10 radii to its side
    // within two 60 Hz frames, R^2 = (ct)^2 + 2 ct z. Dust nearer than the camera stands (11 radii round the
    // default hole) lies behind it and is not seen
    dustDepth: spoken(spec('Depth', -190, 190, 0.5, radii(1), 'Dust sheet\'s place: + toward the camera', { real: 'none', gate: ['blast'] }), 'Dust Depth'),
    // Ends: 0, still: the dust stays in place; 2 400, the frame's reach: the corner of a 4K screen at a pixel
    // ratio of 1 is 2 203 px from its middle
    dustBlow: curved(spec('Blast Pushes Dust', 0, 2400, 5, px(0), 'How far the blast pushes the dust', { gate: ['blast'] }), 3),
    // Ends: 0, still; 2 590, nature's: dust is matter and drifts slower than light, 1.2 short sides a second
    // (LIGHT_SPEED), 2 592 px a second across the 2 160 px short side of a 4K screen at a pixel ratio of 1
    dustDrift: curved(spoken(spec('Drift Speed', 0, 2590, 1, pxPerSecond(0), 'How fast the dust drifts on its own', { gate: ['blast'] }), 'Dust Drift Speed'), 3),
    // Ends: 0.05, where the picture stops: 0.025 moves the frame 8% as much as the default to 0.05 does; 12, where
    // the picture stops: 24 moves the frame 17% as much as the default to 12 does (1080p stills at Blast Clock
    // 0.5)
    echoHoldThin: spoken(spec('Thin Haze Hold', 0.05, 12, 0.05, times(2), 'Thin haze holds light this × Afterglow', { gate: ['blast', 'echoPower'] }), 'Echo Thin Haze Hold'),
    // Ends: 0.05, where the picture stops: 0.025 moves the frame 2% as much as the default to 0.05 does; 12, where
    // the picture stops: 24 moves the frame 17% as much as the default to 12 does (1080p stills at Blast Clock
    // 0.5)
    echoHoldThick: spoken(spec('Thick Cloud Hold', 0.05, 12, 0.05, times(2), 'Thick cloud holds light this × Afterglow', { gate: ['blast', 'echoPower'] }), 'Echo Thick Cloud Hold'),
    // Ends: 0, the glow swells over Least Swell alone; 2, where the picture stops: 4 moves the frame 14% as much
    // as the default to 2 does (1080p stills at Blast Clock 0.5)
    echoSwell: spoken(spec('Swell', 0, 2, 0.01, times(2), 'Time the glow takes to rise, × Afterglow', { gate: ['blast', 'echoPower'] }), 'Echo Swell'),
    // Ends: 0.005, where the picture stops: a rise within a 60 Hz frame is a step; 3 600, the longest film
    echoSwellMin: curved(spoken(spec('Least Swell', 0.005, LONGEST_FILM, 0.005, seconds(3), 'Shortest time the glow takes to rise', { gate: ['blast', 'echoPower'] }), 'Echo Least Swell'), 5),
    // Ends: 0.05, where the picture stops: 0.025 moves the frame 14% as much as the default to 0.05 does, and the
    // glow's falloff divides by it; 4, where the picture stops: 8 moves the frame 11% as much as the default to 4
    // does (1080p stills at Blast Clock 0.5)
    echoReach: spoken(spec('Dims Over', 0.05, 4, 0.05, share(0), 'Half as bright this far out, % of width', { gate: ['blast', 'echoPower'] }), 'Echo Dims Over'),
    // Ends: 0.01, where the picture stops: a push within a 60 Hz frame is a jump; 3 600, the longest film
    dustBlowTime: curved(spoken(spec('Push Time', 0.01, LONGEST_FILM, 0.01, seconds(2), 'Higher: the blast pushes the dust longer', { gate: ['blast', 'dustBlow'] }), 'Dust Push Time'), 5),
    dustDriftAngle: spoken(spec('Drift Direction', 0, 360, 1, deg(0), '0° = right · 90° = up · 180° = left', { gate: ['blast', 'dustDrift'] }), 'Dust Drift Direction'),
    // Ends: -1 and 1, its own range: the band in which the matter front sweeps the dust, from all of it swept
    // (-1 width) to none (1 width; Matter Clears Dust's smoothstep)
    dustShockOffset: spoken(spec('Flare Place', -1, 1, 0.05, times(2), 'Flare ahead of the front, in its widths', { gate: ['blast', 'dustShock'] }), 'Matter Flare Place'),
    // Ends: 0, its own range: no band, the flare lights all the dust evenly; 20, where the picture stops: 40 moves
    // the frame 19% as much as the default to 20 does (1080p stills at Blast Clock 0.5)
    dustShockSharpness: spoken(spec('Flare Sharpness', 0, 20, 0.1, plain(1), 'Higher: a thinner flare at the front', { gate: ['blast', 'dustShock'] }), 'Matter Flare Sharpness'),
    dustShockTint: spoken(spec('Flare Tint', 0, 1, 0.01, share(0), '0 = dust color · 1 = light front color', { gate: ['blast', 'dustShock'] }), 'Matter Flare Tint'),
    // Ends: 1, its own range: the first layer (with none there is no cloud: the noise is divided by the layers'
    // total); 6, frame time: the noise's loop runs six layers at most, a read of noise each for every pixel of
    // dust
    dustLayers: spoken(spec('Noise Layers', 1, 6, 0.05, plain(2), 'Higher: finer detail on the clouds', { gate: ['blast'] }), 'Dust Noise Layers'),
    // Ends: 1, its own range: each layer as fine as the one before (the renderer holds it there); 14.8, a pixel:
    // the finest of Noise Layers' three has cells Cloud Size / this^2 across, under a pixel past 14.8 at the
    // default Cloud Size (220 px; scripts/laws/ends.mjs)
    dustFineness: curved(spoken(spec('Layer Fineness', 1, 14.8, 0.05, times(2), 'How much finer each noise layer is', { gate: ['blast'] }), 'Dust Layer Fineness'), 2),
    dustRoughness: spoken(spec('Roughness', 0, 1, 0.01, share(0), 'Higher: grittier clouds, more fine grain', { gate: ['blast'] }), 'Dust Roughness'),
    // Ends: 0, none: plain clouds; 41.55, a pixel: past it the curl carries two neighbouring pixels a whole cell
    // of the finest layer apart where its noise is steepest (1.5 a cell), at the defaults (Cloud Size 220 px, Curl
    // Size 0.8, Layer Fineness 2.1, three layers), and the wisps break into grain (scripts/laws/ends.mjs)
    dustWarp: curved(spoken(spec('Curl', 0, 41.55, 0.05, plain(2), 'Higher: clouds drawn into curled wisps', { gate: ['blast'] }), 'Dust Curl'), 2),
    // Ends: 0, its own range: the curling noise read at no fineness is one value, the clouds shift whole; 220, a
    // pixel: the curl's cells are Cloud Size / this across, under a pixel past 220 at the default Cloud Size (220
    // px; scripts/laws/ends.mjs)
    dustWarpScale: curved(spoken(spec('Curl Size', 0, 220, 0.05, times(2), 'Lower: wider curls; higher: tighter', { gate: ['blast', 'dustWarp'] }), 'Dust Curl Size'), 4),
    // Ends: 0.01, where the picture stops: 0.005 moves the frame 2% as much as the default to 0.01 does, and
    // smoothstep needs its two edges apart; 1, where the picture stops: 2 moves the frame 2% as much as the
    // default to 1 does (1080p stills at Blast Clock 0.5)
    dustEdge: spoken(spec('Cloud Edges', 0.01, 1, 0.01, plain(2), 'Higher: softer cloud edges', { gate: ['blast'] }), 'Dust Cloud Edges'),
    dustContrast: spoken(spec('Cloud Contrast', 0, 1, 0.01, share(0), 'Higher: thick clouds outshine thin ones', { gate: ['blast'] }), 'Dust Cloud Contrast'),
    dustGrain: spoken(spec('Grain', 0, 1, 0.01, share(0), 'Fine grain over the clouds', { gate: ['blast'] }), 'Dust Grain'),
    // Ends: 0, its own range: the grain is one value over all the dust, so there is none; 23.75, a pixel: the
    // grain is read at the finest layer's place, its cells Cloud Size / (Layer Fineness^layers × this) across,
    // under a pixel past 23.75 at the defaults (220 px, 2.1, 3; scripts/laws/ends.mjs)
    dustGrainSize: curved(spoken(spec('Grain Size', 0, 23.75, 0.05, times(2), 'Higher: finer grain', { gate: ['blast', 'dustGrain'] }), 'Dust Grain Size'), 2),
    // Ends: 0.05, precision: the graphics card leaves 0 to the power 0 undefined, so the step above none; 8, where
    // the picture stops: 16 moves the frame 5% as much as the default to 8 does (1080p stills at Blast Clock 0.5)
    echoTintEase: spoken(spec('Cooling Curve', 0.05, 8, 0.05, plain(2), 'Higher: struck dust takes its color sooner', { gate: ['blast', 'echoPower'] }), 'Echo Cooling Curve'),
    // Ends: 0, still: the matter stays at the blast and bears no field; 0.99, nature's: matter is slower than
    // light, the step under c
    matterSpeed: spoken(spec('Speed', 0, 0.99, 0.01, lightSpeeds(2), 'Matter speed; 1 c = speed of light', { gate: ['blast'] }), 'Matter Speed'),
    // Ends: 0, none; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from
    // its middle
    waveRefraction: curved(spoken(spec('Refraction', 0, 2400, 1, px(0), 'How much the matter front bends the view', { gate: ['blast'] }), 'Matter Refraction'), 3),
    // Ends: 0, a pixel: the renderer draws the band no narrower than a device pixel; 1.1, the frame's reach:
    // the corner of a 16:9 frame is 1.02 short sides from its middle
    waveWidth: curved(spoken(spec('Front Width', 0, 1.1, 0.005, share(1), 'Band width, % of short side', { gate: ['blast'] }), 'Matter Front Width'), 3),
    // Ends: 0, none; 199, Base Speed's top: at the burst's peak it takes the default flight (1.5) to 300, the
    // fastest Base Speed flies (scripts/laws/ends.mjs)
    burstPeak: curved(spoken(spec('Speed', 0, 199, 0.1, times(1), 'Extra particle speed after the explosion', { gate: ['blast'] }), 'Burst Speed'), 3),
    // Ends: 0.1, precision: the step above none, since at 0 the burst would never end (0 to the power 0 is 1);
    // 11.9, where the picture stops: 23.7 draws as 11.9 does
    burstCurve: curved(spoken(spec('Falloff', 0.1, 11.9, 0.1, plain(1), 'Higher: the burst slows down sooner', { gate: ['blast', 'burstPeak'] }), 'Burst Falloff'), 2),
    // Ends: 1, a pixel: the step's fade divides by it and keeps a CSS pixel at the least; 2 400, the frame's
    // reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle
    revealFeather: curved(spoken(spec('Softness', 1, 2400, 1, px(0), 'Soft edge where new particles appear', { gate: ['blast', 'blastBirth'] }), 'Birth Softness'), 3),
    // Ends: 0, at once; 3 600, the longest film
    remnantAt: curved(spoken(spec('Starts Fading', 0, LONGEST_FILM, 0.05, seconds(2), 'Seconds after the blast it starts to dim', { gate: ['blast'] }), 'Core Starts Fading'), 5),
    // Ends: 0.003, where the picture stops: the core is dark by the next 60 Hz frame; 3 600, the longest film
    remnantDecay: curved(spoken(spec('Fade', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the core dims slower', { gate: ['blast'] }), 'Core Fade'), 5),
    // Ends: 0.01, where the picture stops: a reddening within a 60 Hz frame is a jump; 3 600, the longest film
    redshiftDuration: curved(spec('Redshift Duration', 0.01, LONGEST_FILM, 0.01, seconds(2), 'Time for the core to go from white to red', { gate: ['blast'] }), 5),
    // Ends: 0, a pixel: the renderer draws the glow no narrower than half a device pixel; 1.1, the frame's
    // reach: the corner of a 16:9 frame is 1.02 short sides from its middle
    remnantRadius: curved(spoken(spec('Size', 0, 1.1, 0.001, share(1), 'Core glow radius, % of short side', { gate: ['blast'] }), 'Core Size'), 3),
    remnantEmberAt: spoken(spec('Ember At', 0, 1, 0.01, share(0), 'Share of the redshift it is the ember at', { gate: ['blast'] }), 'Core Ember At'),
    remnantWhiteness: spoken(spec('Ember Whiteness', 0, 1, 0.01, share(0), 'Flash color left in the ember', { gate: ['blast'] }), 'Core Ember Whiteness'),
    // Ends: 0, black; 230, ten times its full point, where a channel of its brightest place fills (22.3..22.9, the
    // hole not yet formed, at Blast Clock 0.95): its colour, the Ember Color squared, holds a sixty-eighth as much
    // blue as red, and turns white only through the knee, past 320
    remnantDeep: curved(spoken(spec('Deep Red', 0, 230, 0.01, times(2), 'Brightness of the last, deep color', { gate: ['blast'] }), 'Core Deep Red'), 5),
    remnantDim: spoken(spec('Dims By', 0, 1, 0.01, share(0), 'Glow lost by the end of the redshift', { gate: ['blast'] }), 'Core Dims By'),
    // Ends: 0, none; 55, Zoom's top: the punch takes a frame at Zoom 1 to 56, the most the camera zooms
    cameraKick: curved(spec('Zoom Punch', 0, 55, 0.01, times(2), 'Instant zoom-in at the blast; 0 = none', { gate: ['blast'] }), 3),
    // Ends: 0, none; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from
    // its middle
    shakeAmount: curved(spec('Shake', 0, 2400, 0.5, px(1), 'Camera jolt from the blast; 0 = none', { gate: ['blast'] }), 3),
    // Ends: 0.003, where the picture stops: the jolt is gone by the next 60 Hz frame; 3 600, the longest film
    shakeDecay: curved(spec('Shake Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the shake lasts longer', { gate: ['blast', 'shakeAmount'] }), 5),
    // Ends: 0.003, where the picture stops: the punch is gone by the next 60 Hz frame; 3 600, the longest film
    cameraKickDecay: curved(spec('Punch Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the zoom punch lasts longer', { gate: ['blast', 'cameraKick'] }), 5),
    // Ends: 0, still: the tremor's clock stops; 2.25, the frame rate: the fast tremor, 83.1 radians a second at
    // 1, reaches half a turn in a 60 Hz frame (188.5 radians a second) at 2.27
    shakeRate: spec('Shake Rate', 0, 2.25, 0.05, times(2), 'Higher: a faster, finer tremor', { gate: ['blast', 'shakeAmount'] }),
    // Ends: 0, none: a clean buzz; 8, where the picture stops: 16 moves the frame 23% as much as the default to
    // 2 does
    shakeSecond: curved(spec('Shake Undertone', 0, 8, 0.01, times(2), 'Weight of the slower second tremor', { gate: ['blast', 'shakeAmount'] }), 3),
    // Ends: 0, still: the undertone's clock stops; 1.77, the frame rate: the undertone, 47.3 radians a second
    // at 1, times Shake Rate's top (2.25) turns half a turn in a 60 Hz frame (188.5 radians a second) at 1.771
    shakeSecondRate: spec('Undertone Rate', 0, 1.77, 0.01, times(2), 'Speed of the slower tremor, × its own', { gate: ['blast', 'shakeAmount', 'shakeSecond'] }),
    // Ends: 0, sideways only; 2 400, the frame's reach: at a Shake of a pixel, the least that moves the frame, the
    // up-down jolt (this × Shake) is 2 400 px, past the corner of a 4K screen at a pixel ratio of 1
    // (scripts/laws/ends.mjs)
    shakeVertical: curved(spec('Shake Up-Down', 0, 2400, 0.01, times(2), 'Up-down shake, × the sideways shake', { gate: ['blast', 'shakeAmount'] }), 4)
  }),
  ...within('ringdown', {
    // Ends: 0, a quiet hole; 3 600, the longest film: no film runs the clock past an hour
    ringing: curved(spoken(spec('Clock', 0, LONGEST_FILM, 0.01, seconds(2), 'Seconds since the horizon rang; 0 = none'), 'Ringdown Clock'), 4),
    // Ends: 0, none; 0.1, where the law holds: the oval is the first order of the squash (composite_shader.ts),
    // which holds there to within 1% of the radius, the second order being the squash squared
    ringdownAmplitude: spec('Wobble Size', 0, 0.1, 0.005, share(1), 'Oval squash, % of shadow radius', { gate: ['ringing|companionSize', 'blackHoleSize'] }),
    // A multiple of the hole's own tones, which follow its spin (ring_modes.ts): 1 is each tone nature's.
    // Ends: 0.01, precision: the step above none, at which nothing swings and the wave's shader divides by
    // none; 2.57, the frame rate: in the default scene the fastest tone, m = 2 of a hole of Spin 0.998, rings
    // 11.64 times a second at 1 by the world's light, and at 2.57 nearly reaches half a cycle in a 60 Hz frame
    ringdownPitch: spec('Wobble Pitch', 0.01, 2.57, 0.01, times(2), 'Higher: faster wobble, closer ripples', { real: 1, gate: ['ringing', 'blackHoleSize'] }),
    // A multiple of how long each of the hole's own tones rings: 1 is nature's. Ends: 0, none: the wobble
    // dies the moment it is struck; 25 000, the longest film: in the default scene a hole without spin, whose
    // tones fade soonest, fades by e in 0.144 s at 1, and rings for an hour at 25 000
    ringdownLength: curved(spec('Wobble Length', 0, 25000, 0.1, times(1), 'Higher: the wobble rings longer', { real: 1, gate: ['ringing', 'blackHoleSize'] }), 5),
    // Ends: 0, steady: the ring keeps its light; 1 000, ten times its white point (102..104, the ring at Ringdown
    // Clock 0.1)
    ringFlicker: curved(spec('Ring Flicker', 0, 1000, 0.1, times(1), 'How much the ring flickers with the wobble', { gate: ['ringing|companionSize', 'ringEnabled', 'blackHoleSize'] }), 5)
  }),
  ...within('title', {
    title: spec('Title', 0, 1, 0.01, share(0), 'How far the title has arrived; 0 = none'),
    titleLeave: spoken(spec('Leaving', 0, 1, 0.01, share(0), 'How far the title has left; 1 = gone', { gate: ['title'] }), 'Title Leaving'),
    titleFont: spoken(choice('Font', TITLE_FONT_NAMES, 'The face the words are set in', { gate: ['title'] }), 'Title Font'),
    titleUppercase: spoken(spec('Uppercase', 0, 1, 1, onOff, 'On: the words are set in capitals', { gate: ['title'] }), 'Title Uppercase'),
    // Ends: -1.1 and 1.1, the frame's reach: in short sides, past the corner of a 16:9 frame (1.02) and the top
    // of an upright one (0.89 at 9:16), where the words are held inside the screen (keepInside in scene.ts)
    titleOffset: spoken(spec('Position', -1.1, 1.1, 0.01, share(0), 'Title height; negative = above center', { gate: ['title'] }), 'Title Position'),
    titleSize: spoken(spec('Size', 0, 1, 0.01, share(0), 'Longest line, as % of screen width', { gate: ['title'] }), 'Title Size'),
    // Ends: 100 and 900, where the picture stops: the faces' weight axes end there (Geist Mono's runs 100 to
    // 900, Unbounded's 200 to 900, Orbitron has 400 alone), and a weight past them draws the nearest
    titleWeight: spoken(spec('Weight', 100, 900, 10, plain(0), 'Stroke weight of the letters', { gate: ['title'] }), 'Title Weight'),
    // Ends: 0, none: the face's own spacing; 1.2, where the picture stops: the title keeps its width, so wider
    // spacing only shrinks the letters toward dots, and 2.4 moves the frame 15% as much as the default to 1.2
    // does (a 1080p still)
    titleTracking: spoken(spec('Letter Spacing', 0, 1.2, 0.01, em(2), 'Space between letters', { gate: ['title'] }), 'Title Letter Spacing'),
    // Ends: 0, none; 9.7, ten times its white point (0.965..0.979, the title faded in, 2 s in)
    titleGlow: curved(spoken(spec('Glow', 0, 9.7, 0.05, times(2), 'Letter brightness after the flash cools', { gate: ['title'] }), 'Title Glow'), 2),
    // Ends: 0, none; 100, ten times its white point (10.1..10.2, the flash alone, Glow 0, at Blast Clock 1.5)
    titleFlash: curved(spoken(spec('Flash', 0, 100, 0.1, times(1), 'Flash where the light hits the letters', { gate: ['title'] }), 'Title Flash'), 4),
    // Ends: 0.003, where the picture stops: the flash is under a 255th by the next 60 Hz frame; 3 600, the
    // longest film
    titleCooling: curved(spoken(spec('Cooling', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: the flash cools slower', { gate: ['title'] }), 'Title Cooling'), 5),
    titleDust: spoken(spec('Dust Texture', 0, 1, 0.01, share(0), '0 = solid letters · 1 = grains of dust', { gate: ['title'] }), 'Title Dust Texture'),
    // Ends: 0, none; 1.72, where the picture stops: at the default Size and Widest Line the longest line is
    // 1 400 px on a 4K screen, and 2.72 times that spans it less Edge Margin (3 808 px); past it the words are
    // held inside
    titlePush: curved(spoken(spec('Push-In', 0, 1.72, 0.01, share(0), 'How much larger the title is drawn', { gate: ['title'] }), 'Title Push-In'), 3),
    // Ends: 0, none; 16, ten times its white point (1.57..1.60, the title faded in, 2 s in)
    titleHalo: curved(spoken(spec('Halo', 0, 16, 0.05, times(2), 'Brightness of the glow around the letters', { gate: ['title'] }), 'Title Halo'), 3),
    // Ends: 1, a pixel: a glow reaching under one CSS pixel is the letters themselves; 190, memory: the title's
    // sprite is at most 4 096 px a side (MAX_BITMAP_SIZE), and a wider glow (Halo Streak 3, a pixel ratio of 2)
    // draws the letters coarser
    titleHaloRadius: curved(spoken(spec('Halo Size', 1, 190, 1, px(0), 'How far the glow reaches', { gate: ['title', 'titleHalo'] }), 'Title Halo Size'), 2),
    // Ends: 1, where the picture stops: the drawing takes no less (title_draw.ts), a round glow; 57, memory: the
    // title's sprite is at most 4 096 px a side (MAX_BITMAP_SIZE), and a longer streak (Halo Size 10, a pixel
    // ratio of 2) draws the letters coarser, as Halo Size's top does (scripts/laws/ends.mjs)
    titleStreak: curved(spoken(spec('Halo Streak', 1, 57, 0.1, times(1), 'Higher: the glow stretches out sideways', { gate: ['title', 'titleHalo'] }), 'Title Halo Streak'), 2),
    // Ends: 0, none; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from
    // its middle. The split is read as a share of the title's half-width, its glow's room included, and the shader
    // holds it at that half, where red is read at the title's centre and blue at twice its size
    // (composite_show.ts): past 646.5 px the default title in a 1080p frame no longer changes (779.5 at 4K)
    titleFringe: curved(spoken(spec('Color Fringe', 0, 2400, 0.1, px(1), 'Red and blue edges on the letters', { gate: ['title'] }), 'Title Color Fringe'), 4),
    // Ends: 1, an even pace, nature's least: a fall from rest only gathers speed; 5, where the picture stops: 10
    // moves the frame 4% as much as the default to 5 does (a 1080p still halfway through the fall)
    titleFallEase: spoken(spec('Fall Acceleration', 1, 5, 0.05, plain(2), 'Higher: hangs, then rushes; Falls in only', { gate: ['title'] }), 'Title Fall Acceleration'),
    // Ends: 0, none: the dust winks out where it stands; 2 400, the frame's reach: dust pulled past the corner
    // of a 4K screen from its middle (2 203 px)
    titleDrift: curved(spoken(spec('Dust Pull', 0, 2400, 5, px(0), 'How far the hole pulls the falling dust', { gate: ['title'] }), 'Title Dust Pull'), 2),
    // Ends: 0, none: the dust falls straight; 6 687.3, precision: it draws its pattern anew at every doubling,
    // and past it the fastest speck turns by over 4 096 radians at the knob's unit (Orbital Force 40, gravity 1,
    // every part winding as the pivot), where the last bit of a 32-bit turn moves dust at the frame's reach
    // more than half a pixel (scripts/laws/ends.mjs)
    titleSwirl: curved(spoken(spec('Dust Swirl', 0, 6687.3, 0.05, times(2), 'How much the dust swirls around the hole', { gate: ['title', 'orbitalStrength'] }), 'Title Dust Swirl'), 4),
    titleRedshift: spoken(spec('Dust Redshift', 0, 1, 0.01, share(0), 'How much the dust reddens as it falls', { gate: ['title'] }), 'Title Dust Redshift'),
    titleGrain: spoken(spec('Dissolve Grain', 0, 1, 0.01, share(0), '0 = whole · 1 = specks; Falls in only', { gate: ['title'] }), 'Title Dissolve Grain'),
    // Ends: 1, where the picture stops: the renderer takes no less, the whole title sliding alike; 5, where the
    // picture stops: 10 moves the frame 2% as much as the default to 5 does (a 1080p still halfway through the
    // fall)
    titleTidal: spoken(spec('Near End First', 1, 5, 0.05, plain(2), 'Higher: the near end is taken first', { gate: ['title'] }), 'Title Near End First'),
    titleSpiral: spoken(spec('Spiral Tightness', 0, 1, 0.01, share(0), 'Higher: tighter spiral; needs Dust Swirl', { gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Tightness'),
    titleSpread: spoken(spec('Speck Speed Spread', 0, 1, 0.01, share(0), 'Specks\' speed spread; needs Dissolve Grain', { gate: ['title', 'titleGrain'] }), 'Title Speck Speed Spread'),
    titleStream: spoken(spec('Speck Streams', 0, 1, 0.01, share(0), 'Patchy speck motion; needs Dissolve Grain', { gate: ['title', 'titleGrain'] }), 'Title Speck Streams'),
    titleOrder: spoken(spec('Vanish Order', 0, 1, 0.01, share(0), '0 = random · 1 = outward from the hole', { gate: ['title', 'titleGrain'] }), 'Title Vanish Order'),
    // Ends: 0, none; 22, ten times its white point (2.15..2.18, the title falling into the hole, at Leaving 0.6)
    titleTrail: curved(spoken(spec('Trail', 0, 22, 0.01, times(2), 'Brightness of the letters\' streak', { gate: ['title'] }), 'Title Trail'), 3),
    // Ends: 0, none: an even light; 120, ten times its white point (11.8..11.9, the title falling into the hole,
    // at Leaving 0.6)
    titleHeat: curved(spoken(spec('Infall Heat', 0, 120, 0.05, times(2), 'How much the title brightens as it falls', { gate: ['title'] }), 'Title Infall Heat'), 4),
    titleEntrance: spoken(choice('Arrives', TITLE_ENTRANCES, 'How the title appears', { gate: ['title'] }), 'Title Arrives'),
    titleExit: spoken(choice('Leaves', TITLE_EXITS, 'How the title leaves', { gate: ['title'] }), 'Title Leaves'),
    // Ends: 0.8, memory: the sprite gives each line its spacing and the whole 0.4 em more (title_draw.ts), and
    // a line's letters with their ascent and descent take some 1.2 em, so a closer spacing cuts them; 12, where
    // the picture stops: the two lines of the default title stand past the frame's top and bottom, and 24
    // moves nothing more (a 1080p still)
    titleLineHeight: spoken(spec('Line Spacing', 0.8, 12, 0.05, em(2), 'Distance between the lines of the title', { gate: ['title'] }), 'Title Line Spacing'),
    // Ends: 0, none: no width, no words; 3 840, the frame's reach: Size takes at most the screen's width, and a
    // 4K frame's long side is 3 840 px, so a cap past it never binds
    titleMaxWidth: spoken(spec('Widest Line', 0, 3840, 10, px(0), 'Cap on the longest line\'s width', { gate: ['title'] }), 'Title Widest Line'),
    // Ends: 0, none: the words may touch the edges; 1 920, where the picture stops: the words keep inside the
    // screen's width less twice it, and at half a 4K frame's (3 840 px) nothing of them is left
    titleMargin: curved(spoken(spec('Edge Margin', 0, 1920, 1, px(0), 'Room kept from screen edges and bars', { gate: ['title'] }), 'Title Edge Margin'), 3),
    titleInOversize: spoken(spec('Fade-In Oversize', 0, 1, 0.01, share(0), 'Extra size it settles from; Fades in', { gate: ['title'] }), 'Title Fade-In Oversize'),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 15 moves the
    // frame 20% as much as the default to 8 does (a 1080p still)
    titleInEase: spoken(spec('Fade-In Curve', 1, 8, 0.1, plain(1), 'Higher: appears fast, settles longer', { gate: ['title'] }), 'Title Fade-In Curve'),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 15 moves the
    // frame 9% as much as the default to 8 does (a 1080p still)
    titleRiseEase: spoken(spec('Gathering Curve', 1, 8, 0.1, plain(1), 'Higher: rushes in, then eases; dust, hole', { gate: ['title'] }), 'Title Gathering Curve'),
    // Ends: 0, none: it keeps its size; 800, where the picture stops: by the middle of its leaving the title has
    // grown past the frame, and 1 600 moves the frame 23% as much as the default to 800 does, where 1 440 moved it
    // 36% as much as the default to 720 (1080p stills at Leave 0.5 of a fly-past)
    titleFlyGrowth: curved(spoken(spec('Fly-Past Growth', 0, 800, 0.5, times(1), 'Sizes it gains by the end; Flies past', { gate: ['title'] }), 'Title Fly-Past Growth'), 3),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 16 moves the
    // frame 23% as much as the default to 8 does (a 1080p still halfway past the camera)
    titleFlyEase: spoken(spec('Fly-Past Curve', 1, 8, 0.1, plain(1), 'Higher: hangs, then rushes; Flies past', { gate: ['title'] }), 'Title Fly-Past Curve'),
    titleOutGrowth: spoken(spec('Fade-Out Growth', 0, 1, 0.01, share(0), 'Size it gains as it goes; Fades out', { gate: ['title'] }), 'Title Fade-Out Growth'),
    // Ends: 1, an even pace: below it the curve bends the other way; 8, where the picture stops: 16 moves the
    // frame 3% as much as the default to 8 does (a 1080p still halfway through the fade)
    titleOutEase: spoken(spec('Fade-Out Curve', 1, 8, 0.1, plain(1), 'Higher: holds, then goes; Fades out', { gate: ['title'] }), 'Title Fade-Out Curve'),
    // Ends: 1, its own range: the default hole, whose pull Dust Pull is set for; 50, where the picture stops:
    // Gravity reaches 50 and Orbital Force 1 000 (25 times 40), so a limit past 50 never binds
    titlePullLimit: curved(spoken(spec('Strongest Hole', 1, 50, 0.5, times(1), 'Most a stronger hole counts, × default', { gate: ['title'] }), 'Title Strongest Hole'), 2),
    // Ends: 0.5, a pixel: one device pixel at the top pixel ratio, 2 (MAX_PIXEL_RATIO); 3 840, the frame's
    // reach: a speck as wide as a 4K frame's long side holds the whole frame, which then falls as one
    titleSpeckSize: curved(spoken(spec('Speck Size', 0.5, 3840, 0.5, px(1), 'Size of a grain of the title\'s dust', { gate: ['title'] }), 'Title Speck Size'), 5),
    // Ends: 1, a pixel: a current under one CSS pixel wide draws no finer; 3 840, the frame's reach: a 4K
    // frame's long side, past which the whole frame lies in one cell of the currents' noise
    titleCurrentSize: curved(spoken(spec('Stream Width', 1, 3840, 1, px(0), 'Width of the currents specks move in', { gate: ['title'] }), 'Title Stream Width'), 4),
    // Ends: 0 and 1, its own range: a share of the speed inside the reach, from standing still to the same
    // speed
    titleBeyondSpeed: spoken(spec('Far Dust Speed', 0, 1, 0.01, plain(2), 'Fall speed of dust beyond Gravity Reach', { gate: ['title'] }), 'Title Far Dust Speed'),
    // Ends: 0.01, precision: the step above none, since smoothstep's two edges must differ (a speck goes at
    // once); 1, its own range: the whole of Leaving
    titleWink: spoken(spec('Wink Out', 0.01, 1, 0.01, share(0), 'Share of the fall a speck takes to vanish', { gate: ['title'] }), 'Title Wink Out'),
    // Ends: 0, its own range: the pivot at the hole, so every part winds the least (Spiral Outer Turn); 1.1,
    // the frame's reach: in frame heights, past the corner of a 16:9 frame (1.02)
    titleSpiralRadius: spoken(spec('Spiral Pivot', 0, 1.1, 0.01, share(0), 'Distance that turns as set, % of height', { gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Pivot'),
    // Ends: 0, none: the far part does not wind; 1, its own range: the turn Dust Swirl sets, the pivot's, which
    // the far part winds no more than
    titleSpiralMin: spoken(spec('Spiral Outer Turn', 0, 1, 0.05, times(2), 'Least the far part winds round', { gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Outer Turn'),
    // Ends: 1, its own range: the turn Dust Swirl sets, the pivot's, which the near part winds no less than; 6,
    // where the picture stops: 12 moves the frame 22% as much as the default to 6 does (a 1080p still of the title
    // over the hole, Position 0, falling in at Leaving 0.6 under Orbital Force 40)
    titleSpiralMax: spoken(spec('Spiral Inner Turn', 1, 6, 0.1, times(1), 'Most the near part winds round', { gate: ['title', 'titleSwirl', 'orbitalStrength'] }), 'Title Spiral Inner Turn'),
    // Ends: 1, a pixel: a tongue under one CSS pixel draws no finer; 3 840, the frame's reach: a 4K frame's
    // long side, past which the whole frame lies in one cell of the tongues' noise
    titleBurnGrain: curved(spoken(spec('Burn Tongues', 1, 3840, 1, px(0), 'Size of the fire edge\'s large tongues', { gate: ['title'] }), 'Title Burn Tongues'), 4),
    // Ends: 1, a pixel: a tooth under one CSS pixel draws no finer; 3 840, the frame's reach: a 4K frame's long
    // side, past which the whole frame lies in one cell of the teeth's noise
    titleBurnFine: curved(spoken(spec('Burn Teeth', 1, 3840, 0.5, px(1), 'Size of the fire edge\'s small teeth', { gate: ['title'] }), 'Title Burn Teeth'), 5),
    titleBurnEnds: spoken(spec('Burn From Ends', 0, 1, 0.01, share(0), '0 = all over at once · 1 = ends inward', { gate: ['title'] }), 'Title Burn From Ends'),
    // Ends: 0, no glow: the edge ahead of the fire goes dark; 75, ten times its white point (7.40..7.51, the title
    // burning away, at Leaving 0.3)
    titleBurnRim: curved(spoken(spec('Burn Rim', 0, 75, 0.1, times(1), 'Glow of the burning edge, × Ember Color', { gate: ['title'] }), 'Title Burn Rim'), 3),
    // Ends: 0.01, precision: the step above none, since smoothstep's two edges must differ (a thin line); 1,
    // its own range: the fuel's whole range (0 to 1), so the rim spans all that is left
    titleBurnRimWidth: curved(spoken(spec('Burn Rim Width', 0.01, 1, 0.01, plain(2), 'Higher: a wider glowing edge', { gate: ['title'] }), 'Title Burn Rim Width'), 2),
    titleFallFadeAt: spoken(spec('Fall Dims From', 0, 1, 0.01, share(0), 'Share of the fall when it starts to dim', { gate: ['title'] }), 'Title Fall Dims From'),
    titleFlyFadeAt: spoken(spec('Fly-Past Dims From', 0, 1, 0.01, share(0), 'Share of the flight when it starts to dim', { gate: ['title'] }), 'Title Fly-Past Dims From'),
    titleRiseLitBy: spoken(spec('Gathering Lit By', 0, 1, 0.01, share(0), 'Share of the arrival by which it is lit', { gate: ['title'] }), 'Title Gathering Lit By'),
    // Ends: 0, none: every current the same speed; 6, where the picture stops: 12 moves the frame 24% as much as
    // the default to 6 does (a 1080p still halfway through the fall)
    titleCurrentContrast: spoken(spec('Stream Contrast', 0, 6, 0.1, times(1), 'Higher: streams differ more in speed', { gate: ['title'] }), 'Title Stream Contrast'),
    // Ends: 0.01, precision: the step above none, since the distance divides; 1.1, the frame's reach: in frame
    // heights, past the corner of a 16:9 frame (1.02)
    titleOrderReach: spoken(spec('Vanish Order Reach', 0.01, 1.1, 0.01, share(0), 'Distance the order spans, % of height', { gate: ['title'] }), 'Title Vanish Order Reach'),
    // Ends: 0, none: the dust is cut off at the horizon; 1 099, the frame's reach: at the real Event Horizon
    // (1) the fade then ends 1 100 radii out, past the corner of a 16:9 frame round the smallest hole
    titleCaptureEdge: curved(spoken(spec('Horizon Edge', 0, 1099, 0.01, share(0), 'Width dust fades over at the horizon', { gate: ['title'] }), 'Title Horizon Edge'), 5),
    // Ends: 0.05, precision: the step above none, since smoothstep's two edges must differ (a sharp line); 4,
    // where the picture stops: 8 moves the frame 17% as much as the default to 4 does at Gravity Reach 3 and 7% at
    // 5 (1080p stills of the title falling in)
    titleReachFade: spoken(spec('Reach Fade', 0.05, 4, 0.05, times(2), 'Width the pull fades over, × reach', { gate: ['title'] }), 'Title Reach Fade'),
    // Ends: 0.5, a pixel: one device pixel at the top pixel ratio, 2 (MAX_PIXEL_RATIO); 3 840, the frame's
    // reach: a 4K frame's long side, past which the whole frame lies in one cell of the clumps' noise
    titleDustSize: curved(spoken(spec('Dust Clump Size', 0.5, 3840, 0.1, px(1), 'Size of the clumps in Dust Texture', { gate: ['title', 'titleDust'] }), 'Title Dust Clump Size'), 5),
    titleDustClumps: spoken(spec('Dust Clumping', 0, 1, 0.01, share(0), '0 = each speck alone · 1 = soft clumps', { gate: ['title', 'titleDust'] }), 'Title Dust Clumping'),
    // Ends: 0 and 1, its own range: the grain the cut lies on runs from 0 to 1, and at 1 every grain is empty
    titleDustLow: spoken(spec('Dust Gaps', 0, 1, 0.01, plain(2), 'Higher: more of the letters left empty', { gate: ['title', 'titleDust'] }), 'Title Dust Gaps'),
    // Ends: 0 and 1, its own range: the grain the cut lies on runs from 0 to 1 (the renderer keeps it above
    // Dust Gaps)
    titleDustHigh: spoken(spec('Dust Solid', 0, 1, 0.01, plain(2), 'Lower: more of the letters fully lit', { gate: ['title', 'titleDust'] }), 'Title Dust Solid'),
    titleBurnMix: spoken(spec('Burn Tongue Share', 0, 1, 0.01, share(0), '0 = only small teeth · 1 = only tongues', { gate: ['title'] }), 'Title Burn Tongue Share'),
    // Ends: 0.005, precision: the step above none, since smoothstep's two edges must differ (a sharp cut);
    // 0.15, its own range: the fire runs to 1.15 of the fuel (composite_show.ts), so a softer edge leaves
    // letters standing as Leaving ends
    titleBurnEdge: spoken(spec('Burn Edge', 0.005, 0.15, 0.005, plain(3), 'Higher: a softer edge where it burns', { gate: ['title'] }), 'Title Burn Edge'),
    // Ends: 0, none; 8, frame time: the composite pass reads the sprite once a copy at every pixel of the
    // falling title, in a loop of 8
    titleTrailCopies: spoken(spec('Trail Copies', 0, 8, 1, count, 'Fainter copies the falling letters leave', { gate: ['title', 'titleTrail'] }), 'Title Trail Copies'),
    titleTrailLag: curved(spoken(spec('Trail Spacing', 0, 1, 0.01, share(0), 'How far each copy lags, % of the fall', { gate: ['title', 'titleTrail'] }), 'Title Trail Spacing'), 2)
  }),
  ...within('space-grid', {
    // Ends: 2 and 40, what the grid's four levels of decades are laid to cover (composite_grid.ts): past them a
    // level's lines no longer meet the next's
    gridCell: curved(spoken(spec('Spacing', 2, 40, 0.5, percent(1), 'Cell of the sheet and the lensed grid', { gate: ['gridSheet|gridSky'] }), 'Grid Spacing'), 2),
    gridSheet: spoken(spec('Sheet', 0, 1, 0.01, share(0), 'Curved sheet under the hole; 0 = off'), 'Sheet Brightness'),
    // Ends: 0, its own range: straight down the well, the camera at rest itself; 90, its own range: a quarter
    // turn, the camera in the hole's equator looking along the sheet, past which it stands beneath the sheet
    gridTilt: spec('Sheet Tilt', 0, 90, 1, deg(0), '0° = from above · higher: from the side', { mode: 'flat' }),
    // The well is laid only while something stands on the sheet (advance, where it lays the sheet)
    // A multiple of nature's depth: 1 is Flamm's paraboloid at Well Shape 1 and Well Width 1, round a spin Kerr's
    // equator (sheet_kerr.ts). The well of slowed
    // time has no length in nature, and 1 draws it TIME_WELL (space_grid.ts), 2.5 of the hole's radii, deep at
    // the shadow's edge: the scene's unit. Ends: 0, flat; 440, the frame's reach: the well of time 1 100 radii
    // deep, and past 1 020 it runs past the corner of every frame round the smallest hole; the well of space,
    // 8.1 radii deep at 1 round the default hole on a 1080p frame, leaves the frame sooner
    gridDepth: curved(spec('Well Depth', 0, 440, 0.01, times(2), '1 = the real well (Shape 1) · 0 = flat', {
      real: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines']
    }), 3),
    // Ends: 0, its own range: the square cells; 112, memory: the sheet's buffer holds 112 lines each side of
    // the hole (GRID_LINES_PER_SIDE), a ring each
    gridRings: spoken(spec('Rings', 0, GRID_LINES_PER_SIDE, 1, count, 'Rings at equal steps of depth; 0 = squares', { gate: ['gridSheet'] }), 'Sheet Rings'),
    gridRide: spoken(spec('Particles on Sheet', 0, 1, 0.01, share(0), 'Share of the field living on the sheet'), 'Particles on Sheet'),
    // Ends: 0, none: born at rest, matter falls straight down the well along a spoke; 6, where the picture
    // stops: 12 moves the frame 23% as much as the default to 1.5 does
    gridRideOrbit: curved(spoken(spec('Sheet Orbit', 0, 6, 0.01, share(0), 'Birth speed round the hole; 0 = falls in', { gate: ['gridRide'] }), 'Sheet Orbit'), 2),
    // Ends: 2, where the picture stops: the disc reaches at least 1.5 times its inner edge, the last stable
    // orbit at 1.15 radii, so 1.73 radii, and the step below (1.5) is born the same; 1 100, the frame's reach:
    // matter born past 1 020 radii stands outside every frame round the smallest hole
    gridRideReach: curved(spoken(spec('Disc Reach', 2, 1100, 0.5, radii(1), 'How far out it is born, in hole radii', { gate: ['gridRide'] }), 'Sheet Disc Reach'), 3),
    // Ends: 0, none: the rings alone; 224, memory: the sheet's buffer holds 112 lines through the hole
    // (GRID_LINES_PER_SIDE), each drawn as two spokes
    gridSpokes: spoken(spec('Spokes', 0, 224, 2, count, 'Lines out from the hole, drawn with Rings', { gate: ['gridSheet', 'gridRings'] }), 'Sheet Spokes'),
    gridLattice: spoken(spec('Lattice', 0, 1, 0.01, share(0), 'Lattice of space around the hole; 0 = off'), 'Lattice Brightness'),
    // Ends: 0.25, where the picture stops: 0.125 moves the frame 5% as much as the default to 0.5 does; 1 100,
    // the frame's reach: a cell past 1 020 radii puts every line but those of the hole's own cell outside every
    // frame round the smallest hole
    gridLatticeCell: curved(spec('Lattice Spacing', 0.25, 1100, 0.05, radii(1), 'Lattice cell, in hole radii', { gate: ['gridLattice'] }), 4),
    // Ends: 0, none: straight lines; 120, where the picture stops: 240 moves the frame 18% as much as the
    // default to 30 does
    gridLatticeWarp: curved(spec('Lattice Pull', 0, 120, 0.1, plain(1), 'How far nodes are drawn in; 0 = straight', { gate: ['gridLattice'] }), 4),
    gridSky: spoken(spec('Lensed Grid', 0, 1, 0.01, share(0), 'Flat grid seen through the lens; 0 = off'), 'Lensed Grid Brightness'),
    // Ends: 0, none: the grid flat; 130, precision: past it the composite's search for the node a pixel shows
    // (GRID_PULL_STEPS halvings and a straight line across the last) misses it by over half a pixel near the
    // default hole (0.48 px at 130, 0.53 at 140, 1.6 at 320 in a 1080p frame; scripts/laws/ends.mjs)
    gridSkyPull: curved(spoken(spec('Grid Pull', 0, 130, 0.1, plain(1), 'Grid drawn in toward the hole; 0 = flat', { real: 'none', gate: ['gridSky'] }), 'Lensed Grid Pull'), 2),
    gridHorizon: spoken(spec('Horizon Grid', 0, 1, 0.01, share(0), 'Grid on the horizon itself; 0 = off'), 'Horizon Grid Brightness'),
    // Ends: 2, its own range: the fewest cells from pole to pole with a latitude between them, the equator; 70,
    // where the picture stops: 138 moves the frame 13% as much as the default to 36 does
    gridHorizonCells: curved(spoken(spec('Horizon Cells', 2, 70, 1, count, 'Cells from pole to pole', { gate: ['gridHorizon'] }), 'Horizon Grid Cells'), 3),
    // A multiple of the hole's own time, 1 the real thing: 77.9 M a second round the default hole (Black Hole
    // Size 8%), 6.11 round the largest (102%). Ends: 0, still; 66, the frame rate: from 65.7 the largest hole's
    // horizon at the fastest spin (0.998, 0.469 radians a unit of its time) turns half a turn in a 60 Hz frame,
    // as every smaller one's does sooner, past which a meridian reads backward. The default, 0.2, is the fastest
    // pace at which the default grid still reads at every spin: its 30° meridians turn at most a quarter of their
    // spacing in a 60 Hz frame at spin 0.998 round the default hole, 7.0° of nature's 34.9°
    gridHorizonPace: curved(spoken(spec('Horizon Pace', 0, 66, 0.001, times(3), 'Horizon\'s turn × nature\'s; 0 = still', { real: 1, gate: ['gridHorizon'] }), 'Horizon Grid Pace'), 3),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: wider than a 4K frame is from its middle to its corner at a pixel ratio of 1
    // (2 203 px)
    gridHorizonLine: curved(spoken(spec('Horizon Grid Line', 0.25, 2400, 0.05, px(2), 'Width of the horizon grid\'s lines', { gate: ['gridHorizon'] }), 'Horizon Grid Line Width'), 4),
    gridHorizonHaze: spoken(spec('Horizon Haze', 0, 1, 0.01, share(0), 'Light of lines too dense to draw', { gate: ['gridHorizon'] }), 'Horizon Grid Haze'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: wider than a 4K frame is from its middle to its corner at a pixel ratio of 1
    // (2 203 px)
    gridSkyLine: curved(spoken(spec('Lensed Grid Line', 0.25, 2400, 0.05, px(2), 'Width of the lensed grid\'s lines', { gate: ['gridSky'] }), 'Lensed Grid Line Width'), 4),
    // Ends: 1, a pixel: a cell under a pixel holds no line of its own, so the haze begins no later; 2 400, the
    // frame's reach: past it every pulled cell of a 4K frame at a pixel ratio of 1 is haze, its corner 2 203 px
    // from its middle
    gridSkyHaze: curved(spoken(spec('Pull Haze From', 1, 2400, 0.5, px(1), 'Pulled cell size where lines turn to haze', { gate: ['gridSky', 'gridSkyPull'] }), 'Lensed Grid Pull Haze From'), 3),
    // Ends: 0.05, where the picture stops: the turn to haze spans 5% of Pull Haze From, 0.3 px at its default
    // 6, and a shorter one is as abrupt; 0.95, where the picture stops: the haze is whole from a twentieth of
    // Pull Haze From, 0.3 px at its default, under a pixel, where no line is drawn
    gridSkyHazeSpan: spoken(spec('Pull Haze Span', 0.05, 0.95, 0.01, share(0), 'Higher: lines fade into haze more slowly', { gate: ['gridSky', 'gridSkyPull'] }), 'Lensed Grid Pull Haze Span'),
    gridSkySphere: spoken(spec('Grid on Sphere', 0, 1, 0.01, share(0), 'Lensed grid on a box (0) or a sphere (1)', { gate: ['gridSky'] }), 'Lensed Grid on Sphere'),
    // Ends: 0, its own range: the lines widen with the sky; 1, its own range: the power of the screen's
    // strongest stretch, along the way to the middle (1 + m²), past which a line thins more than the sky
    // stretches it any way
    gridSkySlant: spoken(spec('Grid Slant', 0, 1, 0.01, plain(2), 'How lines keep their width at the edges', { gate: ['gridSky'] }), 'Lensed Grid Slant'),
    gridSkyDecades: spoken(spec('Grid Decades', 0, 1, 0.01, share(0), 'Lines at every power of ten of the cell', { gate: ['gridSky'] }), 'Lensed Grid Decades'),
    // Ends: 0, its own range: the grid at Grid Spacing; 68, the frame's own: Frame Size's top (10^28 m) drives
    // it to 67.6 (film_powers.ts), and past it the ruler would stand for more than the observable universe
    gridSkyZoom: spoken(spec('Grid Zoom', 0, 68, 0.001, plain(3), 'Powers of ten the lensed grid shrank by', { gate: ['gridSky'] }), 'Lensed Grid Zoom'),
    // Ends: 1, a pixel: a cell under a pixel holds no line of its own, so the haze begins no later; 2 400, the
    // frame's reach: no cell of a 4K frame at a pixel ratio of 1 is larger than its middle to its corner (2 203
    // px)
    gridHorizonHazeFrom: curved(spoken(spec('Horizon Haze From', 1, 2400, 0.1, px(1), 'Cell size where lines start to haze', { gate: ['gridHorizon'] }), 'Horizon Grid Haze From'), 4),
    // Ends: 0, its own range: the haze whole only where a cell shrinks to nothing; 2 400, the frame's reach: as
    // Horizon Haze From's, which holds it below
    gridHorizonHazeTo: curved(spoken(spec('Horizon Haze Full', 0, 2400, 0.1, px(1), 'Cell size where the haze is whole', { gate: ['gridHorizon'] }), 'Horizon Grid Haze Full'), 4),
    // Ends: 0, its own range: twice Horizon Cells, square at the equator; 72, where the picture stops: 144
    // moves the frame 12% as much as the default to 72 does (a 1080p still)
    gridHorizonCellsAround: spoken(spec('Horizon Cells Around', 0, 72, 1, count, 'Cells round the equator; 0 = square', { words: value => value > 0 ? undefined : 'square', gate: ['gridHorizon'] }), 'Horizon Grid Cells Around'),
    gridHorizonShift: spoken(spec('Horizon Shift', 0, 1, 0.01, share(0), 'Lines blue/red by the horizon\'s turn', { gate: ['gridHorizon', 'blackHoleSpin|companionSize'] }), 'Horizon Grid Shift'),
    gridHorizonCompanion: spoken(spec('Second Hole Grid', 0, 1, 0.01, share(0), 'Horizon grid on the second hole too', { gate: ['gridHorizon', 'companionSize'] }), 'Horizon Grid on Second Hole'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 454, frame time: past it the sheet's pass alone takes longer than a 60 Hz frame (16.7 ms), 15.8 ms at 448 px
    // and 20.1 at 480 (bench.mjs passes at 1080p, read back on an RTX 3070; docs/frame_cost.md)
    gridLine: curved(spoken(spec('Sheet Line', 0.25, 454, 0.05, px(2), 'Width of the sheet\'s lines', { gate: ['gridSheet'] }), 'Sheet Line Width'), 3),
    // Ends: 1, its own range: no widening, every line held to Sheet Line or thinner; 12, where the picture stops:
    // 24 moves the frame 6% as much as the default to 12 does, and nothing past 24 (1080p stills of the sheet seen
    // from Orbit Angle 80°; at 88° and Elevation 0° it stops at 6)
    gridLineNear: curved(spoken(spec('Near Line', 1, 12, 0.1, times(1), 'Most the lines widen near the camera', { gate: ['gridSheet'] }), 'Sheet Near Line Width'), 2),
    // Ends: 0.1, where the picture stops: at the default Size the shadow's clearing (1.04 radii) reaches 0.05
    // long sides, within which a sheet is all cleared; 25.2, where the picture stops: the sheet ends at its
    // 112th line (GRID_LINES_PER_SIDE) whatever its span, 112 cells of the largest Spacing (40% of the short
    // side), 25.2 long sides of a 16:9 frame
    gridSpan: curved(spoken(spec('Sheet Span', 0.1, 25.2, 0.1, times(1), 'How far the sheet reaches, in long sides', { gate: ['gridSheet'] }), 'Sheet Span'), 2),
    // Ends: 0.01, precision: at 0 the fade's two ends meet and smoothstep divides by nothing, so the step above
    // none; 1, its own range: faded all the way from the hole
    gridFade: spoken(spec('Sheet Edge Fade', 0.01, 1, 0.01, share(0), 'Share of the span the sheet fades over', { gate: ['gridSheet'] }), 'Sheet Edge Fade'),
    // Ends: 0, none: the lines cross the shadow; 1 100, the frame's reach: the clearing is drawn round the
    // shadow on the screen, and past 1 020 radii it clears every frame round the smallest hole
    gridClearing: curved(spoken(spec('Hole Clearing', 0, 1100, 0.01, radii(2), 'Lines gone this near a hole, in radii', { gate: ['gridSheet'] }), 'Sheet Hole Clearing'), 4),
    // Ends: 0, its own range: whole from the middle, held no nearer than Hole Clearing; 1 100, the frame's
    // reach: as Hole Clearing's
    gridClearingEdge: curved(spoken(spec('Clearing Edge', 0, 1100, 0.01, radii(2), 'Lines whole this far from a hole, radii', { gate: ['gridSheet'] }), 'Sheet Clearing Edge'), 4),
    // A diagram's height: the sheet stands this × h R / 2 off itself where a wave's strain is h, R the shadow's
    // radius (sheetWave in sheet_glsl.ts). Ends: 0, still: the sheet does not ripple; 174.5, the frame's reach:
    // the crest two equal holes send as they touch, at the default Waves, stands 13.76 px × this off the sheet at
    // the shadow's edge in a 1080p frame, 2 400 px at 174.5, past the corner of a 4K screen at a pixel ratio of 1
    // (scripts/laws/ends.mjs)
    gridWaveLift: curved(spoken(spec('Wave Lift', 0, 174.5, 0.5, times(1), 'Height of a wave on the sheet', { real: 'none', gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines', 'companionSize|ringing'] }), 'Sheet Wave Lift'), 2),
    gridWaveOrbit: spoken(spec('Wave Turn', 0, 1, 0.05, share(0), '0 = with the wells · 1 = with the orbit', { gate: ['companionSize', 'gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Wave Turn'),
    // Ends: 0, its own range: only what runs in the plane itself rides; 1 100, the frame's reach: a slab past
    // 1 020 radii takes flows from outside every frame round the smallest hole
    gridRideDepth: curved(spoken(spec('Ride Depth', 0, 1100, 0.1, radii(1), 'Slab that rides the sheet, in hole radii', { gate: ['gridRide'] }), 'Sheet Ride Depth'), 3),
    gridRingSpacing: spoken(spec('Ring Spacing', 0, 1, 0.01, share(0), '0 = equal steps of depth · 1 = equal radii', { gate: ['gridSheet', 'gridRings'] }), 'Sheet Ring Spacing'),
    gridLift: spoken(spec('Sheet Lift', 0, 1, 0.01, share(0), 'Share of the well the sheet is lifted by', { gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Lift'),
    // Ends: 0 and 1, its own range. 1 is nature's: the well of curved space, Flamm's paraboloid or round a spin
    // Kerr's equator, is the surface the hole's space makes, where the well of slowed time has no length in nature
    gridWellShape: spoken(spec('Well Shape', 0, 1, 0.01, share(0), '0 = slowed time · 1 = curved space', { real: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Well Shape'),
    // Ends: 1, nature's: the real well, its wall vertical at the shadow's edge; a narrower one would stand its
    // throat inside the shadow; 1 100, the frame's reach: the throat stands this many radii out, and past 1 020
    // outside every frame round the smallest hole
    gridWellWidth: curved(spoken(spec('Well Width', 1, 1100, 0.05, times(2), '1 = the real well · higher: wider bowl', { real: 1, gate: ['gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Well Width'), 4),
    gridWell2Bottom: spoken(spec('Second Well Reach', 0, 1, 0.01, share(0), 'Second well reaches its hole · 0 = own', { gate: ['companionSize', 'gridSheet|gridRide|gridFrontPhotons|gridBeams|lightPath|lightPathStraight|spinAxisLine|dragRings|fieldLines'] }), 'Sheet Second Well Reach'),
    gridLensed: spoken(spec('Sheet Through Lens', 0, 1, 0.01, share(0), 'Sheet behind the holes seen through lens', { gate: ['gridSheet'] }), 'Sheet Through Lens'),
    // Ends: 0.01, precision: at 0 the fade's two ends meet and smoothstep divides by nothing, so the step above
    // none; 1, its own range: faded over the whole slab
    gridRideSoft: spoken(spec('Ride Edge', 0.01, 1, 0.01, share(0), 'Share of the slab the ride fades over', { gate: ['gridRide'] }), 'Sheet Ride Edge'),
    // Ends: 0, none: only the near side rides; 27.5, the frame's reach: the far side reaches Ride Depth times
    // this, 1 100 radii at the default Ride Depth (40)
    gridRideFar: curved(spoken(spec('Ride Far Side', 0, 27.5, 0.05, times(2), 'Slab past the sheet, × Ride Depth', { gate: ['gridRide'] }), 'Sheet Ride Far Side'), 2),
    gridRideWave: spoken(spec('Ride the Waves', 0, 1, 0.01, share(0), 'Share of the sheet\'s waves riders follow', { gate: ['gridRide'] }), 'Sheet Ride the Waves'),
    gridRideCut: spoken(spec('Ride Near Cut', 0, 1, 0.01, share(0), 'Share cut at the near plane; rest dropped', { gate: ['gridRide'] }), 'Sheet Ride Near Cut'),
    // Ends: 0, none: every line alike; 58, ten times its white point (5.70..5.80, the sheet on)
    gridThroatGlow: curved(spoken(spec('Throat Glow', 0, 58, 0.05, times(2), 'Lines brighter down the well; 0 = even', { gate: ['gridSheet'] }), 'Sheet Throat Glow'), 3),
    // Ends: 0.05, precision: at 0 the glow would be the slowing to the power 0, which a graphics card leaves
    // undefined where nothing is slowed, so the step above none; 8, where the picture stops: 15.75 moves the
    // frame 3% as much as the default to 8 does (a 1080p still)
    gridThroatCurve: curved(spoken(spec('Throat Curve', 0.05, 8, 0.05, plain(2), 'Higher: glow only at the very bottom', { gate: ['gridSheet', 'gridThroatGlow'] }), 'Sheet Throat Curve'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 12, where the picture stops: 23.75 moves the frame 23% as much as the default to 12 does (a 1080p still)
    gridLatticeLine: curved(spoken(spec('Lattice Line', 0.25, 12, 0.05, px(2), 'Width of the lattice\'s lines', { gate: ['gridLattice'] }), 'Lattice Line Width'), 2),
    // Ends: 0, none; 8, where the picture stops: 16 draws as 8 does (a 1080p still)
    gridLatticeGain: spoken(spec('Lattice Gain', 0, 8, 0.05, times(2), 'Lattice brightness, × the grids\' color', { gate: ['gridLattice'] }), 'Lattice Gain'),
    // Ends: 0.1, precision: at 0 the ball's fade has no width and smoothstep divides by nothing, so the step
    // above none; 12, memory: the lattice's buffer holds 12 lines each side of the hole
    // (LATTICE_LINES_PER_SIDE)
    gridLatticeReach: spoken(spec('Lattice Reach', 0.1, LATTICE_LINES_PER_SIDE, 0.1, cells(1), 'How far the lattice reaches, in cells', { gate: ['gridLattice'] }), 'Lattice Reach'),
    // Ends: 0.01, precision: at 0 the fade's two ends meet and smoothstep divides by nothing, so the step above
    // none; 1, its own range: faded all the way from the hole
    gridLatticeFade: spoken(spec('Lattice Edge Fade', 0.01, 1, 0.01, share(0), 'Share of its reach the lattice fades over', { gate: ['gridLattice'] }), 'Lattice Edge Fade'),
    // Ends: 0.05, precision: at 0 the fade's two ends meet at the camera and smoothstep divides by nothing, so
    // the step above none; 2, where the picture stops: 3.95 moves the frame 21% as much as the default to 2
    // does (a 1080p still)
    gridLatticeNear: curved(spoken(spec('Lattice Near Fade', 0.05, 2, 0.05, share(0), 'Lines fade this near the camera', { gate: ['gridLattice'] }), 'Lattice Near Fade'), 2),
    gridLatticeFar: spoken(spec('Lattice Far Dim', 0, 1, 0.01, share(0), 'Light kept by lines far behind the hole', { gate: ['gridLattice'] }), 'Lattice Far Dim'),
    // Ends: 0, its own range: lines fade all the way to the camera; 0.95, precision: at 1 the fade's two ends
    // meet and smoothstep divides by nothing, so the step below whole
    gridLatticeNearEdge: spoken(spec('Lattice Near Edge', 0, 0.95, 0.05, share(0), 'Share of the near fade where lines end', { gate: ['gridLattice'] }), 'Lattice Near Edge'),
    // Ends: 0.01, precision: a cell of nothing divides by nothing where the lines are counted (latticeAnchor),
    // so the step above none; 1.1, the frame's reach: a unit past the corner of a 16:9 frame (1.02 short sides)
    gridLatticeUnit: curved(spoken(spec('Lattice Unit, No Hole', 0.01, 1.1, 0.01, share(0), 'Cell unit with no hole, of the short side', { gate: ['!blackHoleSize|!blackHoleFormed'] }), 'Lattice Unit Without Hole'), 2)
  }),
  ...within('sheet-light', {
    // Ends: 0, none: the sheet unlit; 33, ten times its white point (3.27..3.33, the sheet on)
    gridLight: curved(spoken(spec('Sheet Light', 0, 33, 0.05, times(2), 'Holes\' light on the sheet\'s lines; 0 = off', { gate: ['gridSheet'] }), 'Sheet Light'), 3),
    // Ends: 0.05, where the picture stops: the sheet comes no nearer a hole than its throat's rim, a well
    // radius off, where a reach under 0.063 sheds under a 255th of Sheet Light 1; 1 100, the frame's reach:
    // past 1 020 radii the light falls to half outside every frame round the smallest hole
    gridLightReach: curved(spoken(spec('Light Reach', 0.05, 1100, 0.05, radii(2), 'Light falls to half here, in radii', { gate: ['gridSheet', 'gridLight'] }), 'Sheet Light Reach'), 3),
    // Ends: 0, none: nothing solved or drawn; 8, where the picture stops: 16 moves the frame 22% as much as the
    // default to 8 does
    gridFront: curved(spoken(spec('Light Front', 0, 8, 0.05, times(2), 'Flash over the sheet\'s lines; 0 = none', { gate: ['gridSheet'] }), 'Sheet Light Front'), 2),
    // Ends: ±1 100, the frame's reach: a flash past 1 020 radii goes off outside every frame round the smallest
    // hole. Its light bends by nature's law all the way: the photons' table holds Front Run from any flash
    // here (LONGEST_RUN), and Light Front's field is solved for it (light_front.ts)
    gridFrontX: spoken(spec('Front Place X', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Where the flash is, right of the well', { gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Place X'),
    // Ends: ±1 100, the frame's reach: as Front Place X's
    gridFrontY: spoken(spec('Front Place Y', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Where the flash is, away from the camera', { gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Place Y'),
    // Ends: 0, its own range: the flash has not gone off; 2 600, the frame's reach: from a flash at the corner
    // of its place (1 100 radii along each way, 1 556 out) the light has crossed the far corner of every frame
    // round the smallest hole (1 020 radii past the hole), with its delay; the photons' table holds it
    // (LONGEST_RUN, photons.ts)
    gridFrontRun: curved(spoken(spec('Front Run', 0, LONGEST_RUN, 0.05, radii(2), 'How far the flash has run, in radii', { gate: ['gridFront|gridFrontPhotons'] }), 'Sheet Front Run'), 3),
    // Ends: 0.25, precision: the band is read at the ends of a line's pieces (192 a line), a quarter radius
    // apart where it passes the hole at the default Span, and a narrower band falls between them; 2 200, the
    // frame's reach: a band longer than any frame is across, corner to corner (2 040 radii round the smallest
    // hole)
    gridFrontWidth: curved(spoken(spec('Front Width', 0.25, 2200, 0.05, radii(2), 'Width of the lit band, in radii', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Width'), 4),
    gridFrontLead: spoken(spec('Front Lead', 0, 1, 0.01, share(0), 'Share of the band rising at its front', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Lead'),
    // Ends: 0, none: nothing traced or drawn; 8, where the picture stops: 16 moves the frame 20% as much as the
    // default to 8 does (a 1080p still)
    gridFrontPhotons: curved(spoken(spec('Photons', 0, 8, 0.05, times(2), 'Light of the flash as photons; 0 = none', { gate: ['blackHoleSize'] }), 'Sheet Light Front Photons'), 2),
    // Ends: 0, none: nothing laid or drawn; 21, ten times its white point (2.09..2.13, the beams run 6 radii out)
    gridBeams: curved(spoken(spec('Sheet Beams', 0, 21, 0.05, times(2), 'Two beams along the dented sheet; 0 = none', { gate: ['blackHoleSize', 'gridBeamRun'] }), 'Sheet Beams'), 2),
    // Ends: ±1 100, the frame's reach: beams set off past 1 020 radii start outside every frame round the
    // smallest hole; the beams' table holds Beam Run from any start here (LONGEST_RUN, photons.ts)
    gridBeamX: spoken(spec('Beam Start', -FRAME_REACH, FRAME_REACH, 0.1, radii(1), 'Where both beams start, right of the well', { gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Start'),
    // Ends: 0, its own range: along the line through the well's middle, into the throat; 1 100, the frame's
    // reach: a lane past 1 020 radii runs outside every frame round the smallest hole
    gridBeamNear: curved(spoken(spec('Beam Near', 0, 1100, 0.05, radii(2), 'How close the near beam passes the well', { gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Near'), 4),
    // Ends: 0, its own range: along the line through the well's middle, into the throat; 1 100, the frame's
    // reach: a lane past 1 020 radii runs outside every frame round the smallest hole
    gridBeamFar: curved(spoken(spec('Beam Far', 0, 1100, 0.1, radii(1), 'How far the far beam passes the well', { gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Far'), 3),
    // Ends: 0, its own range: not yet set off; 2 200, the frame's reach: from a start at the end of its place
    // (1 100 radii out) the beams have crossed the far corner of every frame round the smallest hole (1 020
    // radii past the hole), with what the well adds to the near one's way
    gridBeamRun: curved(spoken(spec('Beam Run', 0, 2200, 0.05, radii(2), 'How far both beams have run, in radii', { gate: ['gridBeams'] }), 'Sheet Beam Run'), 3),
    // Ends: 0, none: the beam alone; 32, precision: the trail is drawn in 32 straight pieces (PHOTON_PIECES), a
    // radius each at most here, short beside the few radii the near beam's dip spans
    gridBeamTrail: curved(spoken(spec('Beam Trail', 0, 32, 0.05, radii(2), 'Trail behind each beam, in radii', { gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Trail'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here; 2
    // 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the
    // card draws six beams this wide in 0.3 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    gridBeamWidth: curved(spoken(spec('Beam Width', 0.25, 2400, 0.05, px(2), 'Width of a beam\'s stroke', { gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Width'), 4),
    // Ends: 0, its own range: gone the moment the throat takes it; 2 200, the frame's reach: past the longest
    // run (Beam Run's 2 200) a beam never fades out
    gridBeamFade: curved(spoken(spec('Beam Fade', 0, 2200, 0.05, radii(2), 'Run a beam at the throat fades over', { gate: ['gridBeams', 'gridBeamRun'] }), 'Sheet Beam Fade'), 4),
    // Ends: 64, a step of the count (Photons 0 is none); 4 096, memory and frame time: the table is 8.5 MB at the
    // most photons, traced on the main thread at about 0.05 ms a photon, 0.2 s a trace
    gridPhotonCount: curved(spoken(spec('Photon Count', 64, MAX_PHOTONS, 64, count, 'How many photons the flash sends', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Count'), 2),
    // Ends: 0, none: the photon alone; 32, precision: the trail is drawn in 32 straight pieces (PHOTON_PIECES),
    // a radius each at most here, which follow a ray passing two radii off within a pixel at the default Size
    gridPhotonTrail: curved(spoken(spec('Photon Trail', 0, 32, 0.05, radii(2), 'Trail behind each photon, in radii', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Trail'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 460, frame time: past it the photons' pass alone takes longer than a 60 Hz frame (16.7 ms), 15.8 ms at 448
    // px and 18.1 at 480, at Front Run 12 (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    gridPhotonWidth: curved(spoken(spec('Photon Width', 0.25, 460, 0.05, px(2), 'Width of a photon\'s stroke', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Width'), 3),
    // Ends: 0, its own range: gone the moment the hole takes it; 2 600, the frame's reach: past the longest run
    // (Front Run's 2 600) a taken photon never fades out
    gridPhotonFade: curved(spoken(spec('Photon Fade', 0, LONGEST_RUN, 0.05, radii(2), 'Run a fallen photon fades over', { gate: ['gridFrontPhotons'] }), 'Sheet Photon Fade'), 4),
    gridFrontGhost: spoken(spec('Front Ghost', 0, 1, 0.01, share(0), 'Ring where the light would be with no hole', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Ghost'),
    // Ends: 1, its own range: the one flash; 10 401, where the picture stops: a flash goes off each Pulse Gap
    // of run, so no more than Front Run over Pulse Gap, and the first, have gone off: 2 600 over 0.25 at their
    // ends
    gridFrontPulses: curved(spoken(spec('Front Pulses', 1, 10401, 1, count, 'Flashes one after another; 1 = one', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Pulses'), 4),
    // Ends: 0.25, precision: as Front Width's, the train is read at the ends of a line's pieces, a quarter
    // radius apart where it passes the hole; 2 200, the frame's reach: a gap longer than any frame is across
    // (2 040 radii round the smallest hole) leaves one front in it
    gridFrontPulseGap: curved(spoken(spec('Front Pulse Gap', 0.25, 2200, 0.05, radii(2), 'Run between the flashes, in radii', { gate: ['gridSheet', 'gridFront'] }), 'Sheet Front Pulse Gap'), 4),
    // Ends: 1, nature's: the hole's own field for light, which the code holds it no weaker than; 153, where the
    // picture stops: 305 moves Light Front's frame 5% as much as the default to 20 does. One medium for all the
    // light on the sheet (LightMedium, light_front.ts): Light Front, Photons and Light Path, whose picture stops
    // sooner, near 50 (scripts/laws/ends.mjs)
    gridFrontStrength: curved(spoken(spec('Light Strength', 1, 153, 0.05, times(2), 'Hole\'s pull on light, × the real one', { real: 1, gate: ['gridFront|gridFrontPhotons|lightPath'] }), 'Sheet Light Strength'), 5),
    // Ends: 0, its own range: no zone, the hole's field reaching everywhere; 1 100, the frame's reach: a zone
    // past 1 020 radii ends outside every frame round the smallest hole (a dash of its circle is a row of a
    // photon table on a clock that reaches the dash, field_ring.ts)
    gridFrontField: curved(spoken(spec('Light Field', 0, FRAME_REACH, 0.1, radii(1), 'Where the field for light ends; 0 = none', { gate: ['gridFront|gridFrontPhotons|lightPath|gridFrontFieldLine'] }), 'Sheet Light Field'), 3),
    gridFrontFieldEven: spoken(spec('Light Field Even', 0, 1, 0.01, share(0), 'Slowing even across the field; 0 = hole\'s', { gate: ['gridFront|gridFrontPhotons|lightPath', 'gridFrontField'] }), 'Sheet Light Field Even'),
    // Ends: 0, none; 4, where the picture stops: 8 moves the frame 14% as much as the default to 4 does (a
    // 1080p still)
    gridFrontFieldLine: curved(spoken(spec('Light Field Line', 0, 4, 0.05, times(2), 'Dashed circle at the field\'s edge; 0 = off', { gate: ['gridFrontField'] }), 'Sheet Light Field Line'), 2),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 1 733, frame time: past it the field's dashed circles alone take longer than a 60 Hz frame (16.7 ms), 15.4
    // ms at 1 600 px and 23.4 at 2 400, at Light Field 6 (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    gridFrontFieldWidth: curved(spoken(spec('Field Line Width', 0.25, 1733, 0.05, px(2), 'Width of the field\'s dashed circle', { gate: ['gridFrontField', 'gridFrontFieldLine'] }), 'Sheet Light Field Line Width'), 4)
  }),
  ...within('sheet-marks', {
    // Ends: 0, none: nothing traced or drawn; 8, where the picture stops: 16 moves the frame 13% as much as the
    // default to 8 does (a 1080p still)
    lightPath: curved(spec('Light Path', 0, 8, 0.05, times(2), 'Traced light, source to observer; 0 = none', { gate: ['blackHoleSize'] }), 2),
    lightPathRun: spec('Path Drawn', 0, 1, 0.005, share(1), 'Share of the light\'s trip drawn; 1 = all', { gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }),
    // Ends: ±1 100, the frame's reach: a source past 1 020 radii stands outside every frame round the smallest
    // hole. The path's 256 points crowd where the light passes the hole, however far apart its ends (MARK_POINTS,
    // traceLightPath), so its bend is drawn as finely from here as from near
    lightPathSourceX: spoken(spec('Source X', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Light\'s source, right of the well', { gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Source X'),
    // Ends: ±1 100, the frame's reach: as Source X's
    lightPathSourceY: spoken(spec('Source Y', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Light\'s source, away from the camera', { gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Source Y'),
    // Ends: ±1 100, the frame's reach: as Source X's, for where the light ends
    lightPathObserverX: spoken(spec('Observer X', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Where the light ends, right of the well', { gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Observer X'),
    // Ends: ±1 100, the frame's reach: as Observer X's
    lightPathObserverY: spoken(spec('Observer Y', -FRAME_REACH, FRAME_REACH, 0.01, radii(2), 'Where it ends, away from the camera', { gate: ['lightPath|lightPathStraight', 'blackHoleSize'] }), 'Light Path Observer Y'),
    // Ends: 0, none; 8, where the picture stops: 16 moves the frame 9% as much as the default to 8 does (a
    // 1080p still)
    lightPathStraight: curved(spec('Straight Path', 0, 8, 0.05, times(2), 'Its way with no body; 0 = none', { gate: ['blackHoleSize'] }), 2),
    // Ends: -1 and 1, its own range: the two ways round the body, right and left
    lightPathSide: spoken(spec('Path Side', -1, 1, 2, plain(0), 'Side of the body the light passes', { words: value => value > 0 ? 'left' : 'right', gate: ['lightPath', 'blackHoleSize'] }), 'Light Path Side'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here; 2
    // 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the
    // card draws the path this wide in 3.5 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    lightPathWidth: curved(spoken(spec('Path Width', 0.25, 2400, 0.05, px(2), 'Width of the light path\'s stroke', { gate: ['lightPath', 'blackHoleSize'] }), 'Light Path Width'), 4),
    // Ends: 0, none: no arrowhead; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2
    // 203 px from its middle, and the card draws barbs this long in no time its clock can tell (bench.mjs passes;
    // docs/frame_cost.md)
    lightPathArrow: curved(spoken(spec('Path Arrow', 0, 2400, 0.5, px(1), 'Arrowhead at the light\'s head; 0 = none', { gate: ['lightPath', 'blackHoleSize'] }), 'Light Path Arrow'), 4),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here; 2
    // 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and the
    // card draws the straight path this wide in 2.7 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    lightPathStraightWidth: curved(spoken(spec('Straight Width', 0.25, 2400, 0.05, px(2), 'Width of the straight path\'s stroke', { gate: ['lightPathStraight', 'blackHoleSize'] }), 'Straight Path Width'), 4),
    // Ends: 0, its own range: solid; 1 100, the frame's reach: a dash and its gap past 1 020 radii are longer
    // than every frame round the smallest hole is from its middle to its corner
    lightPathDash: curved(spoken(spec('Straight Dash', 0, 1100, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { gate: ['lightPathStraight', 'blackHoleSize'] }), 'Straight Path Dash'), 4),
    // Ends: 0, none; 4, where the picture stops: 8 moves the frame 17% as much as the default to 4 does (a
    // 1080p still)
    spinAxisLine: curved(spec('Spin Axis Line', 0, 4, 0.05, times(2), 'The spin\'s axis and turn; 0 = none', { gate: ['blackHoleSize'] }), 2),
    // Ends: 1, where the picture stops: the axis starts at the body's outline, the shadow's radius, and is held
    // no shorter (max with the body); 1 100, the frame's reach: past 1 020 radii its end stands outside every
    // frame round the smallest hole
    spinAxisLength: curved(spoken(spec('Axis Length', 1, 1100, 0.01, radii(2), 'How far past the centre, in radii', { gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Length'), 3),
    // Ends: 0, none: no arrow; 1 100, the frame's reach: an arrow past 1 020 radii round the axis stands
    // outside every frame round the smallest hole
    spinAxisTurn: curved(spoken(spec('Turn Arrow', 0, 1100, 0.01, radii(2), 'Arrow round the axis, radius; 0 = none', { gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Turn Arrow'), 4),
    // Ends: ±1 100, the frame's reach: an arrow past 1 020 radii up the axis stands outside every frame round
    // the smallest hole
    spinAxisTurnAt: curved(spoken(spec('Turn Arrow Height', -1100, 1100, 0.01, radii(2), 'Arrow\'s height up the axis, in radii', { gate: ['spinAxisLine', 'spinAxisTurn', 'blackHoleSize'] }), 'Spin Axis Turn Arrow Height'), 3),
    // Ends: 0.01, precision: at 0 the arc has no length and its head no way to point, so the step above none;
    // 1, its own range: a whole turn
    spinAxisTurnArc: spoken(spec('Turn Arrow Arc', 0.01, 1, 0.01, share(0), 'Share of a turn the arrow spans', { gate: ['spinAxisLine', 'spinAxisTurn', 'blackHoleSize'] }), 'Spin Axis Turn Arrow Arc'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and
    // the card draws the axis and its arrows this wide in 13.1 ms (bench.mjs passes at 1080p, read back on an RTX
    // 3070; docs/frame_cost.md)
    spinAxisWidth: curved(spoken(spec('Axis Width', 0.25, 2400, 0.05, px(2), 'Width of the axis and its arrow', { gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Width'), 4),
    // Ends: 0, its own range: solid; 1 100, the frame's reach: a dash and its gap past 1 020 radii are longer
    // than every frame round the smallest hole is from its middle to its corner
    spinAxisDash: curved(spoken(spec('Axis Dash', 0, 1100, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { gate: ['spinAxisLine', 'blackHoleSize'] }), 'Spin Axis Dash'), 4),
    // Ends: 0, none: no arrowhead; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2
    // 203 px from its middle, and the card draws barbs this long in no time its clock can tell (bench.mjs passes;
    // docs/frame_cost.md)
    spinAxisHead: curved(spoken(spec('Turn Arrow Head', 0, 2400, 0.5, px(1), 'Head of the turn arrow; 0 = none', { gate: ['spinAxisLine', 'spinAxisTurn', 'blackHoleSize'] }), 'Spin Axis Turn Arrow Head'), 4),
    // Ends: 0, none; 4, where the picture stops: 8 moves the frame 23% as much as the default to 4 does
    dragRings: curved(spec('Drag Rings', 0, 4, 0.05, times(2), 'Rings frame dragging turns; 0 = none', { gate: ['blackHoleSize'] }), 2),
    // Ends: 1, its own range: one ring; 6, memory: the marks' table holds a row a ring (MAX_DRAG_RINGS)
    dragRingCount: spoken(spec('Ring Count', 1, 6, 1, count, 'How many rings round the body', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Count'),
    // Ends: 1, where the picture stops: the throat's rim, inside which the sheet has no place and a ring is
    // held to the photon sphere (sheetDistance); 1 100, the frame's reach: a ring past 1 020 radii stands
    // outside every frame round the smallest hole
    dragRingInner: curved(spoken(spec('Ring Radius', 1, 1100, 0.05, radii(2), 'First ring, in the well\'s radii', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Radius'), 4),
    // Ends: 1, its own range: every ring on the first; 4, the frame's reach: the sixth ring (MAX_DRAG_RINGS) of
    // a first at its least, 1 radius, stands 4^5 = 1 024 radii out, past the corner of every frame round the
    // smallest hole (1 020)
    dragRingGap: curved(spoken(spec('Ring Gap', 1, 4, 0.01, times(2), 'Each next ring this many times out', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Gap'), 2),
    // Ends: 0, still; 943, the frame rate: at the default Size and Ring Radius with the fastest spin (0.998)
    // the first ring turns 0.2 radians a second, and here half a turn in a 60 Hz frame (188.5 radians a
    // second), past which its arcs read backward
    dragRingPace: curved(spoken(spec('Ring Pace', 0, 943, 0.01, times(2), 'Turn rate, × the drag\'s own; 1 = real', { real: 1, gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Pace'), 3),
    // Ends: 1, its own range: one arc; 6, memory: a ring's arcs are copies of one draw, six at most
    // (MAX_RING_ARCS)
    dragRingArcs: spoken(spec('Ring Arcs', 1, 6, 1, count, 'Arrowed arcs on each ring', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Arcs'),
    dragRingArc: spoken(spec('Ring Arc', 0, 1, 0.01, share(0), 'Share of its slot each arc spans', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Arc'),
    // Ends: 0.25, a pixel: under a CSS pixel a line draws no thinner, only dimmer, a quarter of its light here;
    // 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2 203 px from its middle, and
    // the card draws six rings' arcs this wide in 9.7 ms (bench.mjs passes at 1080p, read back on an RTX 3070;
    // docs/frame_cost.md)
    dragRingWidth: curved(spoken(spec('Ring Width', 0.25, 2400, 0.05, px(2), 'Width of the rings\' arcs', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Width'), 4),
    // Ends: 0, none: no arrowhead; 2 400, the frame's reach: the corner of a 4K screen at a pixel ratio of 1 is 2
    // 203 px from its middle, and the card draws barbs this long in no time its clock can tell (bench.mjs passes;
    // docs/frame_cost.md)
    dragRingHead: curved(spoken(spec('Ring Head', 0, 2400, 0.5, px(1), 'Arrowhead on each arc; 0 = none', { gate: ['dragRings', 'blackHoleSize'] }), 'Drag Ring Head'), 4),
    fieldLines: curved(spec('Field Lines', 0, 4, 0.05, times(2), 'The magnetic field\'s lines; 0 = none', { gate: ['magnet|neutronStar', 'blackHoleSize'] }), 2),
    fieldKind: spoken(choice('Field Kind', FIELD_KINDS, 'Jets\' field or a star\'s dipole', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar', 'blackHoleSize'] }), 'Field Line Kind'),
    fieldLineFeet: spoken(spec('Line Feet', 1, 4, 1, count, 'Rings of feet; for a dipole, its shells', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar', 'blackHoleSize'] }), 'Field Line Feet'),
    fieldLineCount: spoken(spec('Line Count', 1, 12, 1, count, 'Lines round the axis from each foot', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar', 'blackHoleSize'] }), 'Field Line Count'),
    fieldLineLength: curved(spoken(spec('Line Length', 1, 200, 0.5, radii(1), 'How far the lines reach, in radii', { gate: ['fieldLines|neutronLoopLight', 'magnet|neutronStar', 'blackHoleSize'] }), 'Field Line Length'), 2),
    fieldLinePace: curved(spoken(spec('Line Pace', 0, 1, 0.001, times(3), 'Turn rate, × the lines\' own; 1 = real', { real: 1, gate: ['fieldLines', 'magnet', 'blackHoleSize'] }), 'Field Line Pace'), 3),
    fieldLineTwist: spoken(spec('Line Twist', 0, 1, 0.01, share(0), 'Winding of the lines; 100% = real', { real: 1, gate: ['fieldLines', 'magnet', 'blackHoleSize'] }), 'Field Line Twist'),
    fieldLineWidth: curved(spoken(spec('Line Width', 0.25, 12, 0.05, px(2), 'Width of the field lines\' stroke', { gate: ['fieldLines', 'magnet|neutronStar', 'blackHoleSize'] }), 'Field Line Width'), 2),
    fieldLineDash: curved(spoken(spec('Line Dash', 0, 4, 0.01, radii(2), 'Its dash and gap, in radii; 0 = solid', { gate: ['fieldLines', 'magnet|neutronStar', 'blackHoleSize'] }), 'Field Line Dash'), 2)
  }),
  ...within('stars', {
    // Ends: 0, none; 29, ten times its white point (2.87..2.91, the default scene)
    starsBrightness: curved(spoken(spec('Brightness', 0, 29, 0.05, times(2), 'Brightness of the background stars', { gate: ['skyLight'] }), 'Star Brightness'), 3),
    starDensity: spoken(spec('Density', 0, 1, 0.01, share(0), 'Share of grid cells that hold a star', { gate: ['starsBrightness', 'skyLight'] }), 'Star Density'),
    // Ends: 1, a pixel: a cell a CSS pixel across, the least the renderer draws (max(starCell, 1)); 2 400, the
    // frame's reach: cells past the corner of a 4K screen (2 203 px from its middle), where a face of the sky,
    // a quarter turn, is one cell from 1.05 sky radii
    starCell: curved(spoken(spec('Spacing', 1, 2400, 1, px(0), 'Grid cell size; smaller packs stars closer', { gate: ['starsBrightness', 'skyLight'] }), 'Star Spacing'), 3),
    // Ends: 0.5, a pixel: half a CSS pixel is a device pixel at the largest pixel ratio (2), and narrower draws
    // no thinner, only dimmer; 2 400, the frame's reach: a star past the corner of a 4K screen (2 203 px from
    // its middle) is wider than every picture
    starsSize: curved(spoken(spec('Size', 0.5, 2400, 0.05, px(2), 'Width of a star\'s point of light', { gate: ['starsBrightness', 'skyLight'] }), 'Star Size'), 5),
    // Ends: 0, steady; 0.5, its own range: a star's swing reaches none at its bottom (1 - 2 × 50%), and past it
    // its light would go below none
    starsTwinkle: spoken(spec('Twinkle', 0, 0.5, 0.01, share(0), 'Share of a star\'s light that flickers', { gate: ['starsBrightness', 'skyLight'] }), 'Star Twinkle'),
    // Ends: 0, still: each star held where its swing stands; 37.7, the frame rate: the brightest star swings at
    // 5 radians a second times this, here 188.5, half a swing in a 60 Hz frame, past which it reads backward
    starsTwinkleSpeed: curved(spoken(spec('Twinkle Speed', 0, 37.7, 0.1, times(1), 'How fast the stars flicker; 0 = still', { gate: ['starsBrightness', 'starsTwinkle', 'skyLight'] }), 'Star Twinkle Speed'), 2),
    starsFaintest: spoken(spec('Faintest', 0, 1, 0.01, share(0), 'Faintest star, share of the brightest', { gate: ['starsBrightness', 'skyLight'] }), 'Faintest Star'),
    starsPlacement: spoken(spec('Placement', 0, 1, 0.01, share(0), 'Share of its cell a star may stand in', { gate: ['starsBrightness', 'skyLight'] }), 'Star Placement'),
    // Ends: 1, its own range: a star or none to a cell, as Density draws; 4, frame time: the composite shader's
    // loop stops at STARS_PER_CELL, each star of a cell its own work at every pixel
    starsPerCell: spoken(spec('Per Cell', 1, 4, 1, count, 'Most stars a cell of the grid holds', { gate: ['starsBrightness', 'skyLight'] }), 'Stars per Cell'),
    // Ends: 0, its own range: a star's own cell alone; 2, frame time: the composite shader's loop stops at
    // STAR_RINGS, 25 cells read at every pixel (9 at 1)
    starsNeighbors: spoken(spec('Neighbors', 0, 2, 1, count, 'Higher: wide stars are not cut off', { gate: ['starsBrightness', 'skyLight'] }), 'Star Neighbors'),
    starsCellWarp: spoken(spec('Cell Warp', 0, 1, 0.01, share(0), 'Cells of equal angles (1) or lengths', { gate: ['starsBrightness', 'skyLight'] }), 'Star Cell Warp'),
    starsSkyEven: spoken(spec('Even Sky', 0, 1, 0.01, share(0), 'Star chance follows sky a cell covers', { gate: ['starsBrightness', 'skyLight'] }), 'Star Even Sky'),
    skyCenter: spec('Sky Center', 0, 1, 0.01, share(0), 'Sky centred on screen (0) or field (1)'),
    // Ends: 0, the frame's own focal length, half its long side; 24 960, a pixel: the stars stand Star Spacing
    // apart on the sphere (26 px), which the frame shows the focal length / this as wide, under a CSS pixel past
    // 24 960 in a 1080p frame (focal 960 px), where the stars run into an even grain (scripts/laws/ends.mjs)
    skySize: curved(spec('Sky Size', 0, 24960, 10, px(0), 'Sphere radius; 0 = the focal length', { words: value => value > 0 ? undefined : 'focal', gate: ['starsBrightness|nebula|cosmicWeb|plasma|gridSky'] }), 3),
    skyLight: spec('Sky Light', 0, 1, 0.01, share(0), 'Share of the sky\'s light let through'),
    // Ends: 0, none; 61, ten times its white point (6.03..6.14, the default supernova at Blast Clock 0.4)
    starFlare: curved(spoken(spec('Flare', 0, 61, 0.1, times(1), 'Star flash as the light front passes', { gate: ['starsBrightness', 'blast', 'skyLight'] }), 'Stars Flare'), 3),
    // Ends: 0.003, where the picture stops: the flare falls under a 255th of itself by the next 60 Hz frame;
    // 3 600, the longest film
    starFlareDecay: curved(spoken(spec('Flare Decay', 0.003, LONGEST_FILM, 0.001, seconds(2), 'Higher: stars stay flared longer', { gate: ['starsBrightness', 'blast', 'starFlare', 'skyLight'] }), 'Stars Flare Decay'), 5)
  }),
  ...within('nebula', {
    // Ends: 0, off; 76, ten times its white point (7.57..7.71, the default scene)
    nebula: curved(spoken(spec('Brightness', 0, 76, 0.01, times(2), 'Glowing clouds behind the stars; 0 = off', { gate: ['skyLight'] }), 'Nebula Brightness'), 2),
    // Ends: 1, a pixel: a cloud a CSS pixel across is a new value at every pixel, the least the renderer draws
    // (max(nebulaScale, 1)); 2 400, the frame's reach: a cloud past the corner of a 4K screen (2 203 px from
    // its middle) is wider than every picture
    nebulaScale: curved(spoken(spec('Cloud Size', 1, 2400, 1, px(0), 'Size of the nebula\'s clouds', { gate: ['nebula', 'skyLight'] }), 'Nebula Cloud Size'), 3),
    nebulaSparseness: spoken(spec('Sparseness', 0, 1, 0.01, share(0), 'Higher: fewer, thinner clouds', { gate: ['nebula', 'skyLight'] }), 'Nebula Sparseness'),
    // Ends: 0.01, precision: the step above none, since a cloud's rise is divided by it (smoothstep); 1, where
    // the picture stops: 1.98 moves the frame 2% as much as the default to 1 does (a 1080p still)
    nebulaEdge: spoken(spec('Cloud Edges', 0.01, 1, 0.01, plain(2), 'Higher: softer cloud edges', { gate: ['nebula', 'skyLight'] }), 'Nebula Cloud Edges'),
    // Ends: 0, none: round blotches; 35.8, a pixel: past it the curl carries two neighbouring pixels a whole cell
    // of the finest layer apart where its noise is steepest (1.74 a cell), at the defaults (Cloud Size 220 px,
    // Curl Size 0.8, Layer Scale 2.1, Detail 3), and the wisps break into grain (scripts/laws/ends.mjs)
    nebulaWarp: curved(spoken(spec('Curl', 0, 35.8, 0.05, plain(2), 'Higher: clouds curl into wisps', { gate: ['nebula', 'skyLight'] }), 'Nebula Curl'), 2),
    nebulaContrast: spoken(spec('Cloud Contrast', 0, 1, 0.01, share(0), 'Higher: thick clouds outshine haze', { gate: ['nebula', 'skyLight'] }), 'Nebula Cloud Contrast'),
    nebulaGrain: spoken(spec('Grain', 0, 1, 0.01, share(0), 'Fine grain over the clouds', { gate: ['nebula', 'skyLight'] }), 'Nebula Grain'),
    // Ends: 0, still; 72 000, the frame rate: half the largest cloud (Cloud Size's 2 400 px) in a 60 Hz frame,
    // past which no cloud's drift reads as one
    nebulaDrift: curved(spoken(spec('Drift Speed', 0, 72000, 0.5, pxPerSecond(1), 'How fast the clouds drift; 0 = still', { gate: ['nebula', 'skyLight'] }), 'Nebula Drift Speed'), 5),
    nebulaDriftAngle: spoken(spec('Drift Direction', -180, 180, 1, deg(0), 'Drift way; 0° = right · 90° = up', { gate: ['nebula', 'nebulaDrift', 'skyLight'] }), 'Nebula Drift Direction'),
    // Ends: 0, a pixel: patches a CSS pixel across, the least the renderer draws (max(Patch × Cloud Size, 1)),
    // the colour turning pixel by pixel; 20, where the picture stops: 39.5 draws as 20 does (a 1080p still)
    nebulaPatch: curved(spoken(spec('Patch Size', 0, 20, 0.1, times(1), 'Second color patches, in clouds across', { gate: ['nebula', 'skyLight'] }), 'Nebula Patch Size'), 2),
    nebulaPatchShare: spoken(spec('Patch Share', 0, 1, 0.01, share(0), 'Share of sky in the second color', { gate: ['nebula', 'skyLight'] }), 'Nebula Patch Share'),
    // Ends: 0.01, precision: the step above none, since the turn is divided by it (smoothstep); 1, its own
    // range: the turn spans the patches' whole noise, 0 to 1, and wider no patch is wholly either colour
    nebulaPatchSoftness: spoken(spec('Patch Softness', 0.01, 1, 0.01, plain(2), 'Higher: softer turn between colors', { gate: ['nebula', 'skyLight'] }), 'Nebula Patch Softness'),
    nebulaCore: spoken(spec('Core Glow', 0, 1, 0.01, share(0), 'Thickest clouds turn Core Color; 0 = off', { gate: ['nebula', 'skyLight'] }), 'Nebula Core Glow'),
    // Ends: 0, its own range: from the thinnest cloud; 0.99, precision: the core colour's ramp runs from here
    // to the thickest cloud, 1, and a ramp of no width divides by none: the step below 1
    nebulaCoreFrom: spoken(spec('Core From', 0, 0.99, 0.01, share(0), 'Cloud thickness the core color starts at', { gate: ['nebula', 'nebulaCore', 'skyLight'] }), 'Nebula Core From'),
    nebulaDriftFollow: spoken(spec('Drift Follows Camera', 0, 1, 0.01, share(0), '3D: drift on screen (1) or in space (0)', { gate: ['nebula', 'nebulaDrift', 'skyLight'], mode: '3d' }), 'Nebula Drift Follows Camera'),
    // Ends: 1, its own range: one layer, the first; 8, frame time: the composite shader's loop stops at
    // NEBULA_LAYERS, each layer a noise more at every pixel
    nebulaDetail: spoken(spec('Detail', 1, 8, 0.1, plain(1), 'Layers of noise the clouds are made of', { gate: ['nebula', 'skyLight'] }), 'Nebula Detail'),
    // Ends: 1, its own range: each layer as fine as the one before (the renderer keeps 1.01); 14.8, a pixel: the
    // finest of Detail's three layers has cells Cloud Size / this^2 across, under a pixel past 14.8 at the default
    // Cloud Size (220 px; scripts/laws/ends.mjs)
    nebulaLacunarity: curved(spoken(spec('Layer Scale', 1, 14.8, 0.05, times(2), 'Each layer this many times finer', { gate: ['nebula', 'skyLight'] }), 'Nebula Layer Scale'), 2),
    // Ends: 0 and 1, its own range: a share of the light of the layer before, none of it to all of it
    nebulaRoughness: spoken(spec('Roughness', 0, 1, 0.01, share(0), 'Higher: fine layers show more', { gate: ['nebula', 'skyLight'] }), 'Nebula Roughness'),
    // Ends: 0, its own range: the curling noise as coarse as it goes, one shift of the whole sky (the renderer
    // keeps a hundredth); 220, a pixel: the curl's cells are Cloud Size / this across, under a pixel past 220 at
    // the default Cloud Size (220 px; scripts/laws/ends.mjs)
    nebulaCurlSize: curved(spoken(spec('Curl Size', 0, 220, 0.05, times(2), 'Higher: finer, tighter curls', { gate: ['nebula', 'nebulaWarp', 'skyLight'] }), 'Nebula Curl Size'), 4),
    // Ends: 0, its own range: the grain as coarse as it goes, near one value across the sky (the renderer keeps a
    // hundredth); 23.75, a pixel: the grain is read at the finest layer's place, its cells Cloud Size / (Layer
    // Scale^Detail × this) across, under a pixel past 23.75 at the defaults (220 px, 2.1, 3;
    // scripts/laws/ends.mjs)
    nebulaGrainSize: curved(spoken(spec('Grain Size', 0, 23.75, 0.05, times(2), 'Higher: finer grain', { gate: ['nebula', 'nebulaGrain', 'skyLight'] }), 'Nebula Grain Size'), 2)
  }),
  ...within('web', {
    // Ends: 0, off; 1.6, ten times its white point (0.153..0.157, the default scene)
    cosmicWeb: curved(spoken(spec('Brightness', 0, 1.6, 0.01, times(2), 'The cosmic web of galaxies; 0 = off', { gate: ['skyLight'] }), 'Cosmic Web Brightness'), 2),
    // Ends: 0.05, where the picture stops: a void under 3 px is drawn as the web's even glow, and 0.05% of the
    // largest frame's short side (3 840 px) is 1.9 px; 2 000, nature's: a void's 50 megaparsecs (VOID in
    // film_powers.ts) over a frame 2.5 Mpc high, a group of galaxies' size, in which a frame shows galaxies and
    // not the web
    cosmicWebCell: curved(spoken(spec('Void Size', 0.05, 2000, 0.01, percent(2), 'A void\'s width, % of the short side', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Void Size'), 3),
    // Ends: 0.005, precision: the step above none, since a wall's bell is divided by it; 1.185, where the
    // picture stops: 2.365 moves the frame 16% as much as the default to 0.3 does
    cosmicWebWidth: curved(spoken(spec('Filament Width', 0.005, 1.185, 0.005, share(1), 'Filaments\' half width, share of a void', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Filament Width'), 3),
    // Ends: 1, its own range: one galaxy place across a void, the first (the renderer holds it there); 216,
    // where the picture stops: at the defaults a void is 324 px (30% of a 1080p frame's short side), and places
    // 1.5 px apart or nearer, from 216 across, are drawn as the light they share
    cosmicWebGalaxies: curved(spoken(spec('Galaxies', 1, 216, 1, count, 'Galaxy places across one void', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Galaxies'), 2),
    // Ends: 0, none: a galaxy of no width holds no light (the web's light per area goes as its square); 0.5,
    // its own range: a galaxy's radius half the gap, its light reaching its neighbour's place, and a point
    // reads its own place alone, so wider is cut square
    cosmicWebSize: spoken(spec('Galaxy Size', 0, 0.5, 0.01, share(0), 'A galaxy\'s width, share of the gap', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Galaxy Size'),
    // Ends: 0, none: the web everywhere; 400, where the picture stops: 800 draws as 400 does (a 1080p still)
    cosmicWebHole: curved(spoken(spec('Clear Middle', 0, 400, 0.1, percent(1), 'Web faded round the middle, % short side', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Clear Middle'), 3),
    // Ends: 0 and 1, its own range: a share of the places where the web's density is 1, none of them to all
    cosmicWebFill: spoken(spec('Fill', 0, 1, 0.01, share(0), 'Share of galaxy places that hold one', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Fill'),
    // Ends: 0, none: the walls alone, a foam of even filaments; 6.2, ten times its full point, a brightness's top
    // read for a density: it sets how many galaxies stand in the knots, not how bright each is, so it turns
    // nothing white. At 0.62 the densest knot of the default web holds a galaxy at every place (Fill 0.42 times
    // its density there, 0.6 + this + Void Galaxies 0.03, times 1.9, the superclusters' most at Contrast 1,
    // reaches 1: webDensity in composite_sky.ts), and past ten times that only more of the web round the knots
    // fills, each doubling up to 1 024 moving the frame half to three quarters as much as the default to it
    // does (1080p stills)
    cosmicWebClusters: spoken(spec('Cluster Light', 0, 6.2, 0.05, times(2), 'Galaxies where three filaments meet', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Cluster Light'),
    // Ends: 0, none: empty voids; 4, where the picture stops: 8 moves the frame 13% as much as the default to 4
    // does (a 1080p still)
    cosmicWebVoids: curved(spoken(spec('Void Galaxies', 0, 4, 0.005, share(1), 'Galaxies inside the voids; 0 = empty', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Void Galaxies'), 3),
    // Ends: 1, its own range: a supercluster's cell no smaller than a void (the renderer holds it there); 80, the
    // frame's reach: at the default Void Size (30 px) a supercluster's cell is 2 400 px across, past the corner of
    // a 4K screen at a pixel ratio of 1 (scripts/laws/ends.mjs)
    cosmicWebSuper: curved(spoken(spec('Size', 1, 80, 0.1, times(1), 'A supercluster\'s cell, in voids across', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Supercluster Size'), 3),
    cosmicWebSuperContrast: spoken(spec('Contrast', 0, 1, 0.01, share(0), 'Rich filaments against bare; 0 = alike', { gate: ['cosmicWeb', 'skyLight'] }), 'Cosmic Web Supercluster Contrast')
  }),
  ...within('plasma', {
    // Ends: 0, off; 3, where the picture stops: 6 draws as 3 does (a 1080p still)
    plasma: spoken(spec('Brightness', 0, 3, 0.01, times(2), 'The young universe\'s glowing wall; 0 = off', { gate: ['skyLight'] }), 'Plasma Brightness'),
    // Ends: 0, its own range: no wall, the plasma fills the frame as it filled the universe before its light
    // was let go; 400, the frame's reach: past the farthest corner a 16:9 frame has from a sky's centre
    // anywhere on it (2.04 short sides), where only a lens shows the wall
    plasmaRadius: curved(spoken(spec('Last Scattering', 0, 400, 0.1, percent(1), 'Radius of the plasma\'s wall, % short side', { gate: ['plasma', 'skyLight'] }), 'Plasma Last Scattering'), 3),
    // Ends: 0, none: hottest at the wall, a sharp rim; 100, where the picture stops: 200 moves the frame 11% as
    // much as the default to 100 does (a 1080p still)
    plasmaDepth: curved(spoken(spec('Depth', 0, 100, 0.1, percent(1), 'How far past the wall it is hottest', { gate: ['plasma', 'skyLight'] }), 'Plasma Depth'), 3),
    // Ends: 1, a pixel: a mottle a CSS pixel across, the least the renderer draws (max(plasmaGrain, 1)); 2 400,
    // the frame's reach: a mottle past the corner of a 4K screen (2 203 px from its middle) is wider than every
    // picture
    plasmaGrain: curved(spoken(spec('Mottle Size', 1, 2400, 1, px(0), 'Size of the plasma\'s mottles', { gate: ['plasma', 'skyLight'] }), 'Plasma Mottle Size'), 4),
    plasmaMottle: spoken(spec('Mottling', 0, 1, 0.01, share(0), 'Mottles\' share of the plasma\'s light', { gate: ['plasma', 'skyLight'] }), 'Plasma Mottling'),
    // Ends: 0, still, as the background we see is; 30, the frame rate: half a mottle's own size in a 60 Hz
    // frame, past which they flicker instead of changing
    plasmaBoil: curved(spoken(spec('Boil', 0, 30, 0.01, perSecond(2), 'How fast the mottles change', { gate: ['plasma', 'skyLight'] }), 'Plasma Boil'), 3),
    plasmaWall: spoken(spec('Wall Light', 0, 1, 0.01, share(0), 'Light at the wall, share of the hottest', { gate: ['plasma', 'skyLight'] }), 'Plasma Wall Light')
  }),
  ...within('bloom', {
    // Ends: 0, off: the frame goes straight to the screen; 11, ten times its white point (1.13..1.15, its halo,
    // the default scene)
    bloom: curved(spoken(spec('Bloom', 0, 11, 0.01, times(2), 'Glow round bright things; 0 = off'), 'Bloom Strength'), 2),
    // Levels of light, 1 the light of white before the film's knee (F35). Ends: 0, nature's: a lens scatters all
    // the light, a convolution of it; 4, past the light Highlight Knee's default shows within half an 8-bit step
    // of white (3.3): a threshold above it takes only light the frame shows as flat white
    bloomThreshold: curved(spoken(spec('Threshold', 0, 4, 0.01, plain(2), 'Light the glow starts at; 1 = white', { gate: ['bloom'] }), 'Bloom Threshold'), 2),
    // Ends: 0, its own range: a hard cut; 4, Threshold's range: an edge as wide as every threshold
    bloomKnee: curved(spoken(spec('Knee', 0, 4, 0.01, plain(2), 'Softness of the threshold\'s edge, in light', { gate: ['bloom'] }), 'Bloom Knee'), 2),
    // Ends: 0, where the picture stops: the halo is one halving at the least, which every reach under 4 device
    // pixels draws (0.0019 of a 4K frame's height); 0.5, where the picture stops: from 2^9 device pixels, 0.47
    // of a 1080p frame's height, the halo has all eight halvings (BLOOM_LEVELS, where the smallest level is a
    // few pixels high) and widens no more
    bloomReach: curved(spoken(spec('Reach', 0, 0.5, 0.005, share(1), 'How far the halo spreads, share of height', { gate: ['bloom'] }), 'Bloom Reach'), 2),
    // Ends: 0, its own range: the narrowest blur alone; 3, where the picture stops: 6 moves the frame 15% as much
    // as the default to 3 does (a 1080p still)
    bloomTail: spoken(spec('Tail', 0, 3, 0.01, plain(2), 'Light of the wide halo; lower: tighter', { gate: ['bloom'] }), 'Bloom Tail')
  }),
  ...within('grade', {
    // A stop doubles the light (F35). Ends: -21.5 and 21.5, where the picture stops: from 21.47 stops down the
    // light Highlight Knee's default shows within half an 8-bit step of white (3.32) is under half an 8-bit step
    // (1.1e-6 of white's light), and from 21.47 up the faintest light it shows at 0 is full white
    gradeExposure: curved(spoken(spec('Exposure', -21.5, 21.5, 0.05, stops, 'Whole frame\'s light, in stops; 0 = as is'), 'Grade Exposure'), 2),
    // Ends: 0.01, precision: the step above a power of none, which leaves black undefined (pow(0, 0)): every
    // light but black flattened to the pivot; 7.97, where the picture stops: 15.93 moves the frame 20% as much
    // as the default to 2 does
    gradeContrast: curved(spoken(spec('Contrast', 0.01, 7.97, 0.01, times(2), 'Higher: darks darker, lights lighter'), 'Grade Contrast'), 2),
    // Ends: 0, its own range: black and white, no colour kept; 16, where the picture stops: 32 moves the frame 21%
    // as much as the default to 16 does (a 1080p still)
    gradeSaturation: curved(spoken(spec('Saturation', 0, 16, 0.01, share(0), 'Colour kept; 0% = black and white'), 'Grade Saturation'), 2),
    // Ends: 1 700, the black body's table: Kim's fit of its colour (blackBody, grade.ts) holds from 1 667 K and
    // clamps there, within a step of 50; 25 000, where the picture stops: the fit ends and clamps there, and
    // hotter a black body's white moves under 4% of the slider's span (CIE x 0.252 against 0.240 at infinite
    // heat and 0.561 at 1 700)
    gradeTemperature: curved(spoken(spec('Temperature', 1700, 25000, 50, kelvin(0), 'White as a body this hot; lower: warmer'), 'Grade Temperature'), 2),
    // A level of light, 1 white's (F35). Ends: 0.001, precision: the step above none, since the light is divided
    // by it; 1, its own range: full white
    gradePivot: curved(spoken(spec('Contrast Pivot', 0.001, 1, 0.001, share(1), 'Light that Contrast leaves in place'), 'Grade Contrast Pivot'), 2)
  }),
  ...within('film', {
    // Ends: 0, none; 2 400, the frame's reach: past the corner of a 4K screen (2 203 px from its middle) a
    // corner's red is taken from beyond the frame's middle and its blue from outside the frame
    lensFringe: curved(spec('Lens Fringe', 0, 2400, 0.1, px(1), 'Red and blue edges toward the corners'), 5),
    vignette: spec('Vignette', 0, 1, 0.01, share(0), 'How much the frame corners darken'),
    // Ends: 0, none; 1, its own range: a grain whose swing is all of the frame's light, half of white either
    // way
    filmGrain: spoken(spec('Grain', 0, 1, 0.005, share(1), 'Flickering grain over the frame; 0 = none'), 'Film Grain'),
    // Ends: 0, none; 0.5, its own range: bars of half the screen each meet in the middle
    letterbox: spec('Letterbox', 0, 0.5, 0.005, share(1), 'Bar height top and bottom, % of screen'),
    // Ends: 0, its own range: a power of none, the whole frame split as far as its corners (the renderer keeps
    // a hundredth); 6, where the picture stops: 11.75 moves the frame 9% as much as the default to 6 does (a
    // 1080p still)
    lensFringeEase: spec('Fringe Curve', 0, 6, 0.05, plain(2), 'Higher: fringes only near the corners', { gate: ['lensFringe'] }),
    // Ends: 0, its own range: the frame's middle; 1.42, where the picture stops: the corner is the root of 2
    // (1.414) half sizes from the middle, and a vignette that starts past it darkens nothing
    vignetteStart: spec('Vignette Start', 0, 1.42, 0.01, times(2), 'Darkening starts here; 1 = frame edge', { gate: ['vignette'] }),
    // Ends: 0, its own range: the frame's middle (an End at or before Start is a hard edge at Start); 27, where
    // the picture stops: at the default Start (0.45) the corner darkens by under a 255th past it
    vignetteEnd: curved(spec('Vignette End', 0, 27, 0.01, times(2), 'Darkest here; 1.41 = frame corner', { gate: ['vignette'] }), 3),
    // Ends: 0, its own range: every light rolled off, none left as it is; 0.99, precision: the room above the
    // knee, 1 - Knee, divides the roll-off, a step at the least
    filmKnee: spec('Highlight Knee', 0, 0.99, 0.01, share(0), 'Highlights roll off above this level')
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
  // The settings it needs to act, read as a slider's gate is
  gate?: readonly string[]
}

type ColorDraft = Omit<SimulationColorSpec, 'category'>

// The full explanation of each is SIMULATION_COLOR_DESCRIPTIONS in setting_descriptions.ts
const color = (label: string, hint: string, spokenName?: string, gate?: readonly string[]): ColorDraft =>
  gate === undefined ? { label, hint, spokenName } : { label, hint, spokenName, gate }

// Gives a run of colours the category of the panel their rows stand in
const tinted = <Key extends string>(category: SettingsCategoryId, specs: Record<Key, ColorDraft>) =>
  Object.fromEntries(Object.entries<ColorDraft>(specs).map(([key, draft]) => [key, { ...draft, category }])) as Record<Key, SimulationColorSpec>

const FLOW_COLOR_SPECS = Object.fromEntries(FLOW_KEYS.map(keys => [
  keys.color,
  color('Color', 'Color of the flow\'s particles', `Flow ${keys.slot} Color`, [keys.brightness])
])) as Record<FlowColorKey, ColorDraft>

export const SIMULATION_COLOR_SPECS = {
  ...tinted('lighting', {
    flightTintAhead: color('Flight Tint Ahead', 'Color a fast flight turns the middle'),
    flightTintEdge: color('Flight Tint Edges', 'Color a fast flight turns the edges', 'Flight Tint at the Edges'),
    flightTintBehind: color('Flight Tint Behind', 'Color behind the flight, in 3D', 'Flight Tint Behind the Flight')
  }),
  ...tinted('black-hole', {
    whiteHoleColor: color('White Hole Color', 'Light of a white hole\'s surface', 'White Hole Surface Color', ['whiteHole', 'blackHoleSize'])
  }),
  ...tinted('planet', {
    planetHazeColor: color('Air Color', 'Colour of the air at the planet\'s rim', 'Planet Air Color', ['planet', 'blackHoleSize', 'planetHaze'])
  }),
  ...tinted('photon-ring', {
    ringColor: color('Color', 'Color of the photon ring', 'Ring Color', ['ringEnabled']),
    ringColorApproaching: color('Approaching Side', 'Tint of the side coming toward you', 'Ring Approaching Side Color'),
    ringColorReceding: color('Receding Side', 'Tint of the side moving away', 'Ring Receding Side Color')
  }),
  ...tinted('flows', {
    ...FLOW_COLOR_SPECS
  }),
  ...tinted('supernova', {
    colorFlash: color('Flash Color', 'Color of the star and the explosion', undefined, ['blast|star']),
    colorLight: color('Color', 'Color of the light front', 'Light Color', ['blast']),
    colorDust: color('Color', 'Color of the glowing dust', 'Dust Color', ['blast']),
    colorEmber: color('Ember Color', 'Color of the cooling core and falling dust', undefined, ['blast'])
  }),
  ...tinted('title', {
    colorTitle: color('Color', 'Color of the lit letters', 'Title Color', ['title'])
  }),
  ...tinted('space-grid', {
    gridColor: color('Grid Color', 'Color of the sheet, lattice and grid lines', undefined, ['gridSheet|gridSky|gridLattice|gridHorizon'])
  }),
  ...tinted('sheet-light', {
    gridLightColor: color('Sheet Light Color', 'Color of the holes\' light on the sheet', undefined, ['gridSheet', 'gridLight']),
    gridFrontColor: color('Light Front Color', 'Color of the flash running over the sheet', 'Sheet Light Front Color', ['gridSheet', 'gridFront']),
    gridFrontGhostColor: color('Ghost Color', 'Color of the ring with no hole', 'Sheet Front Ghost Color', ['gridSheet', 'gridFront', 'gridFrontGhost']),
    gridFrontFieldColor: color('Field Line Color', 'Color of the field\'s dashed circle', 'Sheet Light Field Line Color', ['gridFrontField', 'gridFrontFieldLine']),
    gridBeamColor: color('Beam Color', 'Color of the two beams along the sheet', 'Sheet Beam Color', ['gridBeams', 'gridBeamRun']),
    gridPhotonColor: color('Photon Color', 'Color of the flash\'s photons', 'Sheet Photon Color', ['gridFrontPhotons'])
  }),
  ...tinted('sheet-marks', {
    lightPathColor: color('Light Path Color', 'Color of the traced path of light', undefined, ['lightPath', 'blackHoleSize']),
    lightPathStraightColor: color('Straight Path Color', 'Color of its straight twin', undefined, ['lightPathStraight', 'blackHoleSize']),
    spinAxisColor: color('Spin Axis Color', 'Color of the spin\'s axis and turn arrow', undefined, ['spinAxisLine', 'blackHoleSize']),
    dragRingColor: color('Drag Ring Color', 'Color of the frame-dragging rings', undefined, ['dragRings', 'blackHoleSize']),
    fieldLineColor: color('Field Line Color', 'Color of the magnetic field\'s lines', undefined, ['fieldLines', 'magnet|neutronStar', 'blackHoleSize'])
  }),
  ...tinted('stars', {
    starsColorWarm: color('Warm Tint', 'Color of the warmest background stars', 'Star Warm Tint', ['starsBrightness', 'skyLight']),
    starsColorCool: color('Cool Tint', 'Color of the coolest background stars', 'Star Cool Tint', ['starsBrightness', 'skyLight'])
  }),
  ...tinted('nebula', {
    nebulaColor: color('Color', 'Main color of the nebula', 'Nebula Color', ['nebula', 'skyLight']),
    nebulaColorDeep: color('Second Color', 'Color of the nebula\'s other patches', 'Nebula Second Color', ['nebula', 'skyLight']),
    nebulaColorCore: color('Core Color', 'Color of the thickest clouds', 'Nebula Core Color', ['nebula', 'skyLight', 'nebulaCore'])
  }),
  ...tinted('web', {
    cosmicWebColor: color('Web Color', 'Colour of the cosmic web\'s galaxies', 'Cosmic Web Color', ['cosmicWeb', 'skyLight'])
  }),
  ...tinted('plasma', {
    plasmaColor: color('Wall Color', 'The plasma at its wall', 'Plasma Wall Color', ['plasma', 'skyLight']),
    plasmaHotColor: color('Hot Color', 'The plasma where it is hottest', 'Plasma Hot Color', ['plasma', 'skyLight'])
  }),
  ...tinted('bloom', {
    bloomColor: color('Color', 'Tint of the glow round bright things', 'Bloom Color', ['bloom'])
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
  // The settings it needs to act, read as a slider's gate is
  gate?: readonly string[]
}

// The full explanation of each is SIMULATION_SHAPE_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_SHAPE_SPECS = {
  shapeA: { label: 'Shape A', hint: 'Words, path:… or image:…; empty = field', category: 'shape', gate: ['fieldEnabled', 'shape'] },
  shapeB: { label: 'Shape B', hint: 'The shape a morph goes to; empty = field', category: 'shape', gate: ['fieldEnabled', 'shape', 'shapeMorph'] }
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
  // The settings it needs to act, read as a slider's gate is
  gate?: readonly string[]
}

// The full explanation of each is SIMULATION_TEXT_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_TEXT_SPECS = {
  titleText: { label: 'Words', hint: 'The title\'s words; Shift+Enter: new line', maxLength: TITLE_TEXT_MAX_LENGTH, category: 'title', gate: ['title'] }
} satisfies Record<string, SimulationTextSpec>

export type SimulationTextKey = keyof typeof SIMULATION_TEXT_SPECS

// The switches: each takes true or false and cuts at a key's second. What each does is told under its key in
// SIMULATION_SWITCH_DESCRIPTIONS (setting_descriptions.ts)
export const SIMULATION_SWITCH_KEYS = ['fieldEnabled', 'blackHoleFollowing', 'ringEnabled', 'ringFeedEnabled', 'lensingEnabled', 'threeD', 'fpsCounter'] as const
export type SimulationSwitchKey = typeof SIMULATION_SWITCH_KEYS[number]

// The settings that are neither a spec's nor a switch, as describe tells them (the background's red tells its
// green and blue as well). What each is is told under its key in SIMULATION_PLAIN_DESCRIPTIONS
export const SIMULATION_PLAIN_KEYS = ['colorPalette', 'backgroundR', 'frameRateCap'] as const
export type SimulationPlainKey = typeof SIMULATION_PLAIN_KEYS[number]

// The category of each setting that has no spec above: the switches, the particles' palette, the background
// and the frame rate's cap
export const PLAIN_SETTING_CATEGORIES: Record<string, SettingsCategoryId> = {
  fieldEnabled: 'particles',
  colorPalette: 'particles',
  blackHoleFollowing: 'black-hole',
  ringEnabled: 'photon-ring',
  ringFeedEnabled: 'photon-ring',
  lensingEnabled: 'lensing',
  threeD: 'three-d',
  backgroundR: 'stars',
  backgroundG: 'stars',
  backgroundB: 'stars',
  frameRateCap: 'playback',
  fpsCounter: 'playback'
}

// The gate of each switch that has one, read as a slider's gate is
export const PLAIN_SETTING_GATES: Record<string, readonly string[]> = {
  ringFeedEnabled: ['ringEnabled']
}
