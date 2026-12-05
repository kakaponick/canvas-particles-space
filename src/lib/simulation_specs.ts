// Name, range, step, display format and hint of every numeric simulation setting, and name and hint of every
// colour setting. The Settings panel builds its sliders and colour rows from here, and the agent API
// (scene_api.ts) validates settings with it; what each setting means, at length, is in
// setting_descriptions.ts, which only the agent API loads.
import { BASE_SPEED_MAX, BASE_SPEED_MIN, BASE_SPEED_STEP } from './base_speed'
import { HORIZON_SCALE_MAX } from './simulation_presets'
import { GRID_LINES_PER_SIDE } from './space_grid'
import { LATTICE_LINES_PER_SIDE } from './space_lattice'
import { FLOW_CAPACITY, FLOW_KEYS, FLOW_METRES_OFF, METRES_HIGHEST, METRES_LOWEST, type FlowColorKey, type FlowSharedKey, type FlowSliderKey } from './flows'
import { LONGEST_TRACE, MAX_ORBITERS } from './orbiters'
import { MAX_PHOTONS } from './photons'

export interface SimulationSettingSpec {
  label: string
  min: number
  max: number
  step: number
  // The value as the panel shows it and a screen reader says it, with its unit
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
}

// The full explanation of each is SIMULATION_SETTING_DESCRIPTIONS in setting_descriptions.ts
const spec = (label: string, min: number, max: number, step: number, format: (value: number) => string, hint: string): SimulationSettingSpec =>
  ({ label, min, max, step, format, hint })

// Gives a spec the name screen readers use; it contains the visible label, so voice control finds it too
const spoken = (setting: SimulationSettingSpec, spokenName: string): SimulationSettingSpec => ({ ...setting, spokenName })

// Gives a spec the panel's curve (SimulationSettingSpec.curve), for a range of an order of magnitude or more
const curved = (setting: SimulationSettingSpec, curve: number): SimulationSettingSpec => ({ ...setting, curve })

const fixed = (digits: number, unit = '') => (value: number) => `${value.toFixed(digits)}${unit}`
const count = (value: number) => Math.round(value).toLocaleString('en-US')
const percentOfOne = (value: number) => `${Math.round(value * 100)}%`
// Stops of exposure, with the sign: each is a doubling of the light
const stops = (value: number) => `${value > 0 ? '+' : ''}${value.toFixed(2)} EV`
const percentOfOneFine = (value: number) => `${(value * 100).toFixed(1)}%`
const degrees = (value: number) => `${Math.round(value * 180 / Math.PI)}°`
// A length given as the power of ten of metres it is, shown with a caret and said in words
const metres = (value: number) => `10^${value.toFixed(2)} m`
const metresSaid = (value: number) => `10 to the ${+value.toFixed(2)} metres`
const flowMetres = (value: number) => value <= FLOW_METRES_OFF ? 'off' : metres(value)
const flowMetresSaid = (value: number) => value <= FLOW_METRES_OFF ? 'off' : metresSaid(value)
// Gives a spec the words a screen reader says its value in (SimulationSettingSpec.speak)
const said = (setting: SimulationSettingSpec, speak: (value: number) => string): SimulationSettingSpec => ({ ...setting, speak })
// Base Speed's way: toward the camera, away, or a share of either
const direction = (value: number) => value === 1 ? 'toward you' : value === -1 ? 'away' : `${Math.round(value * 100)}%`

// The settings of the flows (flows.ts): the same ones for each slot, told once
const FLOW_SPECS = Object.fromEntries(FLOW_KEYS.flatMap(keys => {
  const name = `Flow ${keys.slot}`
  return [
    [keys.brightness, spec(name, 0, 6, 0.01, fixed(2, '×'), 'Matter sent round the hole; 0 = off')],
    [keys.count, curved(spoken(spec('Count', 0, FLOW_CAPACITY, 100, count, 'How many particles the flow holds'), `${name} Count`), 2)],
    [keys.from, curved(spoken(spec('From', 0.2, 200, 0.1, fixed(1, '×'), 'Radius matter appears at, in hole radii'), `${name} From`), 3)],
    [keys.to, curved(spoken(spec('To', 0, 200, 0.1, fixed(1, '×'), 'Radius it leaves at; same as From = ring'), `${name} To`), 3)],
    [keys.spread, curved(spoken(spec('Spread', 0, 200, 0.1, fixed(1, '×'), 'Width of the band it starts in, in radii'), `${name} Spread`), 3)],
    [keys.swirl, spoken(spec('Swirl', -5, 5, 0.01, fixed(2, ' /s'), 'Turns a second at one radius; sign = way'), `${name} Swirl`)],
    [keys.life, curved(spoken(spec('Life', 0.2, 120, 0.1, fixed(1, ' s'), 'Seconds a particle takes from From to To'), `${name} Life`), 3)],
    [keys.trail, curved(spoken(spec('Trail', 0, 10, 0.01, fixed(2, ' s'), 'Seconds of path drawn behind a particle'), `${name} Trail`), 2)],
    [keys.size, curved(spoken(spec('Size', 0.3, 20, 0.1, fixed(1, ' px'), 'Width of a stroke of the flow'), `${name} Size`), 2)],
    [keys.pair, spoken(spec('Around', -1, 1, 0.01, fixed(2), 'It circles: -1 main, 0 centre, 1 second'), `${name} Around`)],
    [keys.tilt, spoken(spec('Tilt', 0, 180, 1, fixed(0, '°'), 'Tips it out of the equator; 90° = polar'), `${name} Tilt`)],
    [keys.node, spoken(spec('Node', -180, 180, 1, fixed(0, '°'), 'Side that tips up; 0° = right'), `${name} Node`)],
    [keys.thick, spoken(spec('Thickness', 0, 0.5, 0.01, percentOfOne, 'Disc\'s half height, share of radius'), `${name} Thickness`)],
    [keys.fall, spoken(spec('Fall Power', 0.25, 4, 0.05, fixed(2), 'Power of the radius that runs evenly'), `${name} Fall Power`)],
    [keys.falloff, spoken(spec('Turn Falloff', 0, 3, 0.05, fixed(2), 'Turn rate falls as radius to -this'), `${name} Turn Falloff`)],
    [keys.face, spoken(spec('Face Camera', 0, 1, 0.01, percentOfOne, 'Turns it to face the camera; 0 = equator'), `${name} Face Camera`)],
    [keys.flare, spoken(spec('Flare', -1, 3, 0.05, fixed(2), 'Height grows as radius^this; 1 = even'), `${name} Flare`)],
    [keys.bell, spoken(spec('Bell', 0, 1, 0.01, percentOfOne, 'Heights crowd the middle; 0 = to the edge'), `${name} Bell`)],
    [keys.arms, spoken(spec('Arms', 0, 8, 1, fixed(0), 'Spiral arms it is born on; 0 = none'), `${name} Arms`)],
    [keys.armWidth, spoken(spec('Arm Width', 0, 1, 0.01, percentOfOne, 'Arm\'s share of the gap between arms'), `${name} Arm Width`)],
    [keys.armPitch, spoken(spec('Arm Pitch', 2, 90, 0.5, fixed(1, '°'), 'Arms\' angle to the circle; 90 = spokes'), `${name} Arm Pitch`)],
    [keys.metres, said(spoken(spec('Metres', METRES_LOWEST, METRES_HIGHEST, 0.01, flowMetres, 'One radius in metres; off at the lowest'), `${name} Metres`), flowMetresSaid)]
  ]
})) as Record<FlowSliderKey, SimulationSettingSpec>

// The settings all three flows share (flows.ts)
const FLOW_SHARED_SPECS: Record<FlowSharedKey, SimulationSettingSpec> = {
  flowPairPlane: spoken(spec('Pair Plane', 0, 1, 0.01, percentOfOne, 'Round a pair: lie in its orbit\'s plane'), 'Flow Pair Plane'),
  flowLiftPower: spoken(spec('Height Power', 0, 4, 0.05, fixed(2), 'Higher: more particles near the middle'), 'Flow Height Power'),
  flowPhaseSpread: spoken(spec('Phase Spread', 0, 1, 0.01, percentOfOne, 'Share of a turn orbit tips are spread on'), 'Flow Phase Spread'),
  flowLiftRenew: spoken(spec('Redraw Each Life', 0, 1, 1, value => value >= 0.5 ? 'on' : 'off', 'On: a new height and phase each life'), 'Flow Redraw Each Life'),
  flowFadeIn: spoken(spec('Fade In', 0, 0.5, 0.01, percentOfOne, 'Share of a life a particle takes to appear'), 'Flow Fade In'),
  flowFadeOut: spoken(spec('Fade Out', 0, 0.5, 0.01, percentOfOne, 'Share of a life it takes to leave'), 'Flow Fade Out'),
  flowDimmest: spoken(spec('Dimmest', 0, 1, 0.01, percentOfOne, 'Least brightness a particle has; 1 = even'), 'Flow Dimmest'),
  flowTrailFade: spoken(spec('Trail Fade', 0, 6, 0.05, fixed(2), 'Higher: trails fade sooner behind'), 'Flow Trail Fade'),
  flowNearFade: spoken(spec('Near Fade', 0.01, 2, 0.01, percentOfOne, '3D: fades nearer than this of hole\'s dist'), 'Flow Near Fade'),
  flowNearGone: spoken(spec('Near Gone', 0.01, 1, 0.01, percentOfOne, '3D: gone nearer than this of hole\'s dist'), 'Flow Near Gone'),
  flowSeed: spoken(spec('Seed', 0, 999, 1, fixed(0), 'Which set of particles; 0 = the usual one'), 'Flow Seed'),
  flowRingFeed: spoken(spec('Flow Light', 0, 5, 0.05, fixed(2, '×'), 'Light a flow falling in leaves in the ring'), 'Ring Flow Light'),
  flowRingFlicker: spoken(spec('Flow Flicker', 0, 1, 0.01, percentOfOne, 'How unevenly a flow\'s light is spread'), 'Ring Flow Flicker'),
  flowGravity: spoken(spec('Gravity Pace', 0, 1, 0.01, percentOfOne, 'Share of the pace gravity sets; 0 = Swirl'), 'Flow Gravity Pace'),
  flowArmTurn: spoken(spec('Arm Turn', -180, 180, 1, fixed(0, '°'), 'Where the first spiral arm starts'), 'Flow Arm Turn')
}

export const SIMULATION_SETTING_SPECS = {
  numParticles: curved(spoken(spec('Count', 500, 200000, 500, count, 'How many particles fly at once'), 'Particle Count'), 3),
  farZ: curved(spec('Field Depth', 500, 50000, 500, count, 'How deep the field reaches, in scene units'), 3),
  baseSpeed: curved(spec('Base Speed', BASE_SPEED_MIN, BASE_SPEED_MAX, BASE_SPEED_STEP, fixed(2), 'How fast the field flies'), 3),
  flightDirection: spoken(spec('Direction', -1, 1, 0.01, direction, 'Way it flies: 1 toward you, -1 away'), 'Flight Direction'),
  frameMetres: said(spoken(spec('Frame Size', METRES_LOWEST, METRES_HIGHEST, 0.001, metres, 'Frame\'s short side, in metres'), 'Frame Size in Metres'), metresSaid),
  scaleFlight: curved(spec('Scale Flight', 0, 20, 0.05, fixed(2), 'Flies as fast as Frame Size moves; 0 = off'), 2),
  scrollSpeedStep: curved(spec('Scroll Speed Step', 0, 10, 0.1, fixed(1), 'Speed change per wheel notch; 0 = off'), 2),
  speedVariance: curved(spec('Speed Variance', 0, 3, 0.05, fixed(2), 'Spread of speeds between particles'), 2),
  trailIntensity: curved(spec('Trail Fade', 0, 1, 0.01, fixed(2), 'Higher: shorter trails'), 2),
  particleSize: curved(spoken(spec('Size', 0.3, 50, 0.1, fixed(1, ' px'), 'Width of the nearest particles'), 'Particle Size'), 3),
  particleSizeMin: curved(spoken(spec('Min Size', 0, 50, 0.05, fixed(2, ' px'), 'Width of the farthest particles'), 'Particle Min Size'), 3),
  particleSizeSpread: spoken(spec('Size Spread', 0, 2, 0.01, fixed(2), 'How much the particles differ in width'), 'Particle Size Spread'),
  spawnRadius: curved(spec('Spawn Radius', 50, 5000, 50, count, 'Birth disc radius, in scene units'), 3),
  fieldAtHole: spec('Field at Hole', 0, 1, 0.01, percentOfOne, 'Field centred on the hole; 0 = the frame'),
  baseBrightness: curved(spec('Base Brightness', 0, 10, 0.1, fixed(1, '×'), 'Multiplies every particle\'s brightness'), 2),
  speedGlow: curved(spec('Speed Glow', 0, 20, 0.05, fixed(2), 'Higher: only fast particles glow'), 2),
  speedGlowKnee: curved(spoken(spec('Glow Knee', 0.01, 20, 0.01, fixed(2, ' px'), 'Speed the brightness curve bends at'), 'Speed Glow Knee'), 3),
  gravityRedshift: curved(spoken(spec('Redshift', 0, 3, 0.01, fixed(2, '×'), 'Light lost leaving the well; 1 = nature'), 'Gravitational Redshift'), 2),
  particleDoppler: spoken(spec('Doppler', 0, 3, 0.01, fixed(2, '×'), 'Light shifted by its speed; 1 = nature'), 'Particle Doppler'),
  particleBeam: spoken(spec('Beaming', 0, 6, 0.05, fixed(2), 'Brightness as this power of the shift'), 'Particle Beaming'),
  particleDopplerTint: spoken(spec('Doppler Tint', 0, 4, 0.05, fixed(2, '×'), 'Colour turned per doubling of the shift'), 'Particle Doppler Tint'),
  particleLightSpread: curved(spoken(spec('Light Spread', 0, 3, 0.01, fixed(2), 'How much the particles differ in light'), 'Particle Light Spread'), 2),
  depthFade: spec('Depth Fade', -3, 6, 0.05, fixed(2), 'Higher: far particles fade more'),
  minOpacity: spec('Min Opacity', 0, 1, 0.01, percentOfOne, 'Floor for far, faint particles'),
  maxOpacity: spec('Max Opacity', 0, 1, 0.01, percentOfOne, 'Ceiling for near, bright particles'),
  pulseIntensity: curved(spec('Pulse Intensity', 0, 10, 0.05, fixed(2), 'Strength of the brightness pulse'), 2),
  pulseSpeedMultiplier: curved(spec('Pulse Speed', 0, 40, 0.1, fixed(1, '×'), 'Pulse rate; 0 = no pulse'), 2),
  flightTintGradient: curved(spec('Flight Tint Gradient', 0, 10, 0.05, fixed(2), 'Higher: red begins nearer the centre'), 2),
  flightTintLimit: spec('Flight Tint Limit', 0, 1, 0.01, percentOfOne, 'Most of a color the tint replaces'),
  flightTintFrom: curved(spec('Flight Tint From', 0, 200, 0.1, fixed(1), 'Flight speed where the tint begins'), 3),
  flightTintFull: curved(spec('Flight Tint Full', 0, 200, 0.1, fixed(1), 'Flight speed where the tint is whole'), 3),
  starsBrightness: curved(spoken(spec('Brightness', 0, 10, 0.05, fixed(2, '×'), 'Brightness of the background stars'), 'Star Brightness'), 2),
  starDensity: spoken(spec('Density', 0, 1, 0.01, percentOfOne, 'Share of grid cells that hold a star'), 'Star Density'),
  starCell: curved(spoken(spec('Spacing', 4, 200, 1, fixed(0, ' px'), 'Grid cell size; smaller packs stars closer'), 'Star Spacing'), 2),
  cosmicWeb: spoken(spec('Brightness', 0, 3, 0.01, fixed(2, '×'), 'The cosmic web of galaxies; 0 = off'), 'Cosmic Web Brightness'),
  cosmicWebCell: curved(spoken(spec('Void Size', 0.05, 2000, 0.01, fixed(2, '%'), 'A void\'s width, % of the short side'), 'Cosmic Web Void Size'), 3),
  cosmicWebWidth: spoken(spec('Filament Width', 0.01, 0.3, 0.005, percentOfOne, 'Filaments\' half width, share of a void'), 'Cosmic Web Filament Width'),
  cosmicWebGalaxies: curved(spoken(spec('Galaxies', 4, 120, 1, fixed(0), 'Galaxy places across one void'), 'Cosmic Web Galaxies'), 2),
  cosmicWebSize: spoken(spec('Galaxy Size', 0.02, 0.5, 0.01, percentOfOne, 'A galaxy\'s width, share of the gap'), 'Cosmic Web Galaxy Size'),
  cosmicWebHole: curved(spoken(spec('Clear Middle', 0, 400, 0.1, fixed(1, '%'), 'Web faded round the middle, % short side'), 'Cosmic Web Clear Middle'), 3),
  cosmicWebFill: spoken(spec('Fill', 0.05, 1, 0.01, percentOfOne, 'Share of galaxy places that hold one'), 'Cosmic Web Fill'),
  cosmicWebClusters: curved(spoken(spec('Cluster Light', 0, 8, 0.05, fixed(2, '×'), 'Galaxies where three filaments meet'), 'Cosmic Web Cluster Light'), 2),
  cosmicWebVoids: curved(spoken(spec('Void Galaxies', 0, 0.5, 0.005, percentOfOneFine, 'Galaxies inside the voids; 0 = empty'), 'Cosmic Web Void Galaxies'), 2),
  cosmicWebSuper: curved(spoken(spec('Size', 1, 12, 0.1, fixed(1, '×'), 'A supercluster\'s cell, in voids across'), 'Cosmic Web Supercluster Size'), 2),
  cosmicWebSuperContrast: spoken(spec('Contrast', 0, 1, 0.01, percentOfOne, 'Rich filaments against bare; 0 = alike'), 'Cosmic Web Supercluster Contrast'),
  plasma: spoken(spec('Brightness', 0, 3, 0.01, fixed(2, '×'), 'The young universe\'s glowing wall; 0 = off'), 'Plasma Brightness'),
  plasmaRadius: curved(spoken(spec('Last Scattering', 0, 400, 0.1, fixed(1, '%'), 'Radius of the plasma\'s wall, % short side'), 'Plasma Last Scattering'), 3),
  plasmaDepth: curved(spoken(spec('Depth', 0, 100, 0.1, fixed(1, '%'), 'How far past the wall it is hottest'), 'Plasma Depth'), 3),
  plasmaGrain: curved(spoken(spec('Mottle Size', 2, 400, 1, fixed(0, ' px'), 'Size of the plasma\'s mottles'), 'Plasma Mottle Size'), 3),
  plasmaMottle: spoken(spec('Mottling', 0, 1, 0.01, percentOfOne, 'Mottles\' share of the plasma\'s light'), 'Plasma Mottling'),
  plasmaBoil: spoken(spec('Boil', 0, 3, 0.01, fixed(2, ' /s'), 'How fast the mottles change'), 'Plasma Boil'),
  plasmaWall: spoken(spec('Wall Light', 0, 1, 0.01, percentOfOne, 'Light at the wall, share of the hottest'), 'Plasma Wall Light'),
  nebula: spoken(spec('Brightness', 0, 3, 0.01, fixed(2, '×'), 'Glowing clouds behind the stars; 0 = off'), 'Nebula Brightness'),
  nebulaScale: curved(spoken(spec('Cloud Size', 20, 2000, 1, fixed(0, ' px'), 'Size of the nebula\'s clouds'), 'Nebula Cloud Size'), 3),
  nebulaSparseness: spoken(spec('Sparseness', 0, 0.95, 0.01, percentOfOne, 'Higher: fewer, thinner clouds'), 'Nebula Sparseness'),
  nebulaEdge: spoken(spec('Cloud Edges', 0.02, 1, 0.01, fixed(2), 'Higher: softer cloud edges'), 'Nebula Cloud Edges'),
  nebulaWarp: curved(spoken(spec('Curl', 0, 15, 0.05, fixed(2), 'Higher: clouds curl into wisps'), 'Nebula Curl'), 2),
  nebulaContrast: spoken(spec('Cloud Contrast', 0, 1, 0.01, percentOfOne, 'Higher: thick clouds outshine haze'), 'Nebula Cloud Contrast'),
  nebulaGrain: spoken(spec('Grain', 0, 1, 0.01, percentOfOne, 'Fine grain over the clouds'), 'Nebula Grain'),
  nebulaDrift: curved(spoken(spec('Drift Speed', 0, 200, 0.5, fixed(1, ' px/s'), 'How fast the clouds drift; 0 = still'), 'Nebula Drift Speed'), 2),
  nebulaDriftAngle: spoken(spec('Drift Direction', -180, 180, 1, fixed(0, '°'), 'Drift way; 0° = right · 90° = up'), 'Nebula Drift Direction'),
  nebulaPatch: curved(spoken(spec('Patch Size', 0.5, 20, 0.1, fixed(1, '×'), 'Second color patches, in clouds across'), 'Nebula Patch Size'), 2),
  nebulaPatchShare: spoken(spec('Patch Share', 0, 1, 0.01, percentOfOne, 'Share of sky in the second color'), 'Nebula Patch Share'),
  nebulaPatchSoftness: spoken(spec('Patch Softness', 0.02, 1, 0.01, fixed(2), 'Higher: softer turn between colors'), 'Nebula Patch Softness'),
  nebulaCore: spoken(spec('Core Glow', 0, 1, 0.01, percentOfOne, 'Thickest clouds turn Core Color; 0 = off'), 'Nebula Core Glow'),
  nebulaCoreFrom: spoken(spec('Core From', 0, 0.99, 0.01, percentOfOne, 'Cloud thickness the core color starts at'), 'Nebula Core From'),
  nebulaDriftFollow: spoken(spec('Drift Follows Camera', 0, 1, 0.01, percentOfOne, '3D: drift on screen (1) or in space (0)'), 'Nebula Drift Follows Camera'),
  nebulaDetail: spoken(spec('Detail', 1, 8, 0.1, fixed(1), 'Layers of noise the clouds are made of'), 'Nebula Detail'),
  nebulaLacunarity: spoken(spec('Layer Scale', 1.2, 4, 0.05, fixed(2, '×'), 'Each layer this many times finer'), 'Nebula Layer Scale'),
  nebulaRoughness: spoken(spec('Roughness', 0.1, 0.9, 0.01, percentOfOne, 'Higher: fine layers show more'), 'Nebula Roughness'),
  nebulaCurlSize: curved(spoken(spec('Curl Size', 0.1, 4, 0.05, fixed(2, '×'), 'Higher: finer, tighter curls'), 'Nebula Curl Size'), 2),
  nebulaGrainSize: curved(spoken(spec('Grain Size', 0.2, 8, 0.05, fixed(2, '×'), 'Higher: finer grain'), 'Nebula Grain Size'), 2),
  starsSize: curved(spoken(spec('Size', 0.5, 48, 0.05, fixed(2, ' px'), 'Width of a star\'s point of light'), 'Star Size'), 3),
  starsTwinkle: spoken(spec('Twinkle', 0, 0.5, 0.01, percentOfOne, 'Share of a star\'s light that flickers'), 'Star Twinkle'),
  starsTwinkleSpeed: curved(spoken(spec('Twinkle Speed', 0, 20, 0.1, fixed(1, '×'), 'How fast the stars flicker; 0 = still'), 'Star Twinkle Speed'), 2),
  starsFaintest: spoken(spec('Faintest', 0, 1, 0.01, percentOfOne, 'Faintest star, share of the brightest'), 'Faintest Star'),
  starsPlacement: spoken(spec('Placement', 0, 1, 0.01, percentOfOne, 'Share of its cell a star may stand in'), 'Star Placement'),
  starsPerCell: spoken(spec('Per Cell', 1, 4, 1, count, 'Most stars a cell of the grid holds'), 'Stars per Cell'),
  starsNeighbors: spoken(spec('Neighbors', 0, 2, 1, count, 'Higher: wide stars are not cut off'), 'Star Neighbors'),
  starsCellWarp: spoken(spec('Cell Warp', 0, 1, 0.01, percentOfOne, '3D: cells of equal angles (1) or lengths'), 'Star Cell Warp'),
  starsSkyEven: spoken(spec('Even Sky', 0, 1, 0.01, percentOfOne, '3D: star chance follows sky a cell covers'), 'Star Even Sky'),
  skyCenter: spec('Sky Center', 0, 1, 0.01, percentOfOne, 'Sky centred on screen (0) or field (1)'),
  skySize: spec('Sky Size', 0, 4000, 10, value => value > 0 ? `${value.toFixed(0)} px` : 'focal', 'Sphere radius; 0 = the focal length'),
  skyEaseBend: spec('Ease Bend', 0, 1, 0.01, percentOfOne, 'Flat sky turns with the camera as 3D eases'),
  skyParallax: spoken(spec('Tilt Parallax', 0, 0.3, 0.005, percentOfOneFine, 'How far the sky slides as a phone tilts'), 'Sky Tilt Parallax'),
  blackHoleSize: curved(spoken(spec('Size', 0, 60, 0.1, fixed(1, '%'), 'Shadow radius, % of short side; 0 = none'), 'Black Hole Size'), 2),
  horizonScale: curved(spec('Event Horizon', 0, HORIZON_SCALE_MAX, 0.05, fixed(2, '×'), 'Radius of no return; 1 = real, 0 = none'), 3),
  blackHoleSpin: spoken(spec('Spin', 0, 0.998, 0.002, fixed(3), 'How fast the hole turns; 0 = not at all'), 'Black Hole Spin'),
  spinTilt: spec('Spin Tilt', 0, 180, 1, fixed(0, '°'), '0° = axis at you · 90° = seen side-on'),
  spinAxis: spec('Spin Axis', -180, 180, 1, fixed(0, '°'), 'Axis direction on screen; 0° = up'),
  frameDrag: curved(spec('Frame Drag', 0, 40, 0.1, fixed(1, '×'), 'How hard spin swirls particles; 1 = real'), 2),
  frameDragSweep: curved(spec('Drag Sweep', 0, 20, 0.1, fixed(1, '×'), 'Sweep of side-on spin; 1 = as the swirl'), 2),
  frameDragFalloff: spec('Drag Falloff', 0, 3, 0.05, fixed(2, '×'), 'Extra powers the drag fades by; 0 = real'),
  expansion: spec('Expansion', -1, 1, 0.01, fixed(2, '/s'), 'Share of its size space grows a second'),
  expansionRedshift: spec('Far Redshift', 0, 10, 0.05, fixed(2), 'Redshift z at the far end of the field'),
  magnet: curved(spec('Magnetic Field', 0, 100, 0.5, fixed(1, '×'), 'How hard the field holds gas to its lines'), 2),
  magnetReach: curved(spec('Field Reach', 0.5, 10, 0.05, fixed(2, '×'), 'How far out the field stands, hole radii'), 2),
  magnetLever: spec('Field Lever', 1, 10, 0.1, fixed(1, '×'), 'Higher: faster jets'),
  magnetShape: spec('Field Shape', 0.25, 1.5, 0.05, fixed(2), 'Higher: narrower jets'),
  magnetHeight: curved(spec('Field Height', 0, 0.5, 0.005, percentOfOne, 'Lower: more of the disc goes to the jets'), 2),
  jetLength: spec('Jet Length', 2, 200, 1, fixed(0, '×'), 'How far a jet flies, in hole radii'),
  frameDragSight: spec('Drag Along Sight', 0, 4, 0.05, fixed(2, '×'), 'Side-on spin pushes particles in depth'),
  gravityReach: curved(spec('Gravity Reach', 0, 200, 0.5, fixed(1, '×'), 'How far gravity reaches, in hole radii'), 3),
  blackHoleDepth: spoken(spec('Depth', 0, 100, 1, fixed(0, '%'), 'Where the hole sits, % of Field Depth'), 'Black Hole Depth'),
  gravityDepth: spec('Gravity Layer', 1, 100, 1, fixed(0, '%'), 'Pulled layer thickness, % of Field Depth'),
  gravityStrength: spec('Gravity', -20, 50, 0.5, fixed(1), 'Pull, × the stars\' gravity; below 0 pushes'),
  gravityFalloff: spec('Pull Falloff', 0, 4, 0.05, fixed(2), 'Power the pull fades by; 2 = Newton'),
  gravityDepthBell: spec('Layer Softness', 0, 8, 0.1, fixed(1), 'Fade of the pulled layer; 0 = hard edge'),
  orbitalStrength: spec('Orbital Force', -1000, 1000, 5, fixed(0), 'Swirl around the hole; sign sets direction'),
  orbitalSpinFollow: spec('Swirl Follows Spin', 0, 1, 0.01, percentOfOne, '3D: swirl turns about the spin\'s axis'),
  orbitalSpinFollowCurve: spec('Follow Curve', 0, 4, 0.05, fixed(2), 'Higher: only fast spins turn the swirl'),
  gravityInertia: spec('Inertia', 0, 1, 0.01, fixed(2), 'Speed kept from gravity; 0 = none'),
  gravityRelativity: spec('Relativity', 0, 1, 0.01, percentOfOne, 'Relativity\'s term in orbits; 100% = real'),
  gravityFarClock: spec('Far Clock', 0, 1, 0.01, percentOfOne, 'Time as a far camera sees it; 100% = real'),
  fieldOrbit: spec('Orbit Birth', 0, 1, 0.01, percentOfOne, 'Share of particles born in orbit'),
  fieldOrbitRadius: curved(spec('Orbit Radius', 1, 40, 0.1, fixed(1, '×'), 'Middle of the orbit band, in hole radii'), 2),
  fieldOrbitSpread: curved(spec('Orbit Spread', 0, 40, 0.1, fixed(1, '×'), 'Width of the orbit band, in hole radii'), 2),
  fieldOrbitThick: spec('Orbit Thickness', 0, 1, 0.01, percentOfOne, 'Height off the equator, share of radius'),
  fieldOrbitScatter: spec('Orbit Scatter', 0, 0.5, 0.01, percentOfOne, 'Spread of speeds round a circular orbit'),
  fieldOrbitSecond: spec('Around Second', 0, 1, 0.01, percentOfOne, 'Share of orbit matter round the 2nd hole'),
  fieldViscosity: curved(spec('Viscosity', 0, 0.2, 0.001, fixed(3), 'Higher: orbit matter spirals in sooner'), 2),
  fieldOrbitHeat: spec('Orbit Heat', 0, 1, 0.01, percentOfOne, 'Outer orbits redder, dimmer; 100% = real'),
  followFrequency: curved(spec('Follow Stiffness', 0.1, 60, 0.1, fixed(1, ' rad/s'), 'Lower: the hole trails the cursor more'), 2),
  followDamping: spec('Follow Damping', 0.05, 3, 0.05, fixed(2, '×'), 'Below 1: the hole swings past its place'),
  blackHoleX: spec('Position X', 0, 1, 0.01, percentOfOne, 'Anchor, left to right; turns Follow off'),
  blackHoleY: spec('Position Y', 0, 1, 0.01, percentOfOne, 'Anchor, top to bottom; turns Follow off'),
  ringBrightness: curved(spoken(spec('Brightness', 0, 20, 0.05, fixed(2, '×'), 'Brightness of the photon ring'), 'Ring Brightness'), 2),
  ringGlow: curved(spoken(spec('Glow', 0, 6, 0.05, fixed(2, '×'), 'Soft light around the ring; 0 = none'), 'Ring Glow'), 2),
  ringWidth: curved(spoken(spec('Thickness', 0, 0.5, 0.001, percentOfOneFine, 'Added width, % of hole radius; 0 = finest'), 'Ring Thickness'), 2),
  ringDoppler: spec('Doppler Contrast', 0, 1, 0.01, fixed(2), 'Contrast of the bright and dim sides'),
  ringSide: spec('Bright Side', 0, 6.28, 0.05, degrees, 'Bright side\'s direction; 0° = right'),
  ringSpinFollow: spoken(spec('Follow Spin', 0, 1, 0.01, percentOfOne, 'Bright side follows the spin as seen'), 'Ring Follow Spin'),
  ringBase: spec('Base Light', 0, 3, 0.01, fixed(2), 'Ring glow with nothing falling in'),
  ringFeed: curved(spec('Infall Strength', 0, 10, 0.01, fixed(2), 'How brightly infall lights the ring'), 2),
  ringAfterglow: curved(spec('Afterglow', 0.05, 30, 0.05, fixed(2, ' s'), 'How long infall light lingers'), 3),
  ringFlowSpeed: spec('Patch Speed', -30, 30, 0.1, fixed(2, ' rad/s'), 'Bright patches\' speed; sign sets direction'),
  ringWidthMin: curved(spoken(spec('Finest Line', 0.5, 20, 0.1, fixed(1, ' px'), 'Width of the line at Thickness 0'), 'Ring Finest Line'), 2),
  ringOffset: spoken(spec('Line Offset', -3, 10, 0.05, fixed(2, '×'), 'Line\'s place off the shadow, in widths'), 'Ring Line Offset'),
  ringSoftness: curved(spoken(spec('Line Softness', 0.1, 3, 0.05, fixed(2, '×'), 'Bell of the line, as a share of its width'), 'Ring Line Softness'), 2),
  ringGlowCore: curved(spoken(spec('Glow Core', 0.005, 1, 0.005, fixed(3, '×'), 'Reach of the tight glow, in hole radii'), 'Ring Glow Core Reach'), 3),
  ringGlowCoreShare: curved(spoken(spec('Core Strength', 0, 3, 0.01, fixed(2), 'Share of Glow in the tight core'), 'Ring Glow Core Strength'), 2),
  ringGlowSkirt: curved(spoken(spec('Glow Skirt', 0.005, 1, 0.005, fixed(3, '×'), 'Reach of the wide glow, in hole radii'), 'Ring Glow Skirt Reach'), 3),
  ringGlowSkirtShare: curved(spoken(spec('Skirt Strength', 0, 3, 0.01, fixed(2), 'Share of Glow in the wide skirt'), 'Ring Glow Skirt Strength'), 2),
  ringFeedCapture: curved(spoken(spec('Capture Light', 0, 10, 0.05, fixed(2), 'Light a captured particle leaves'), 'Ring Capture Light'), 2),
  ringFeedSkim: curved(spoken(spec('Skim Light', 0, 0.05, 0.0001, fixed(4), 'Light a passing particle adds a frame'), 'Ring Skim Light'), 3),
  ringFeedReach: curved(spoken(spec('Skim Reach', 1, 10, 0.05, fixed(2, '×'), 'How near a passer lights it, in radii'), 'Ring Skim Reach'), 2),
  ringStarFlare: curved(spoken(spec('Star Flare', 0, 100, 0.5, fixed(1), 'Light a captured star leaves'), 'Ring Star Flare'), 2),
  ringStarSpread: spoken(spec('Flare Spread', 0, 1.5, 0.01, fixed(2, ' rad'), 'How far round a star\'s flare spreads'), 'Ring Star Flare Spread'),
  ringStarSides: spoken(spec('Flare Sides', 0, 2, 0.05, fixed(2, '×'), 'Light in each side of a flare, × middle'), 'Ring Star Flare Sides'),
  lensingRadius: curved(spec('Einstein Radius', 0, 30, 0.05, fixed(2, '×'), 'Lens ring size, in hole radii; 0 = no lens'), 2),
  lensingFromCamera: spoken(spec('From Camera', 0, 1, 0.01, percentOfOne, 'Lens seen from where the camera stands'), 'Lens From Camera'),
  lensingReach: spoken(spec('Reach', 0, 1, 0.05, fixed(2), '0 = compact bubble · 1 = whole sky bends'), 'Lens Reach'),
  lensingBubble: curved(spoken(spec('Bubble', 0.25, 4, 0.05, fixed(2), 'Higher: tighter bubble, more rings inside'), 'Lens Bubble'), 2),
  lensingRotation: spec('Twist', -10, 10, 0.05, fixed(2), 'Swirl of the sky; sign sets direction'),
  lensingTwistLimit: curved(spec('Twist Limit', 0, 64, 0.5, fixed(1, '×'), 'How tightly the swirl winds inward'), 2),
  lensingFalloff: spec('Falloff', 0.5, 4, 0.1, fixed(1), '2 = realistic · higher widens the lens'),
  lensingPivot: spec('Falloff Pivot', 1, 300, 1, fixed(0, '%'), 'No-effect distance, % of short side'),
  lensingMaxBend: curved(spec('Fold Limit', 1, 256, 1, fixed(0), 'Higher: more nested rings in the lens'), 2),
  lensingCore: spec('Core', 0, 2, 0.05, fixed(2, '×'), 'Higher: more detail inside the ring'),
  lensingAbsorption: curved(spec('Light Absorption', 0, 5, 0.05, fixed(2), 'Dark zone around the shadow; 0 = none'), 2),
  companionSize: curved(spoken(spec('Size', 0, 4, 0.01, fixed(2, '×'), 'Second hole, in main hole radii; 0 = none'), 'Second Black Hole Size'), 2),
  companionDistance: curved(spoken(spec('Distance', 0, 100, 0.1, fixed(1, '×'), 'Gap between the two, in hole radii'), 'Second Black Hole Distance'), 2),
  companionInspiral: curved(spoken(spec('Inspiral', 0, 200, 0.1, fixed(1, '×'), 'Waves close the gap; 1 = real · 0 = off'), 'Pair Inspiral'), 3),
  companionSpeed: spoken(spec('Orbit Speed', -5, 5, 0.05, fixed(2, '×'), 'Rate of the pair\'s time; sign: direction'), 'Pair Orbit Speed'),
  companionWaves: curved(spoken(spec('Waves', 0, 43, 0.05, fixed(2, '×'), 'Strain of the pair\'s waves; 1 = real'), 'Gravitational Wave Strength'), 2),
  companionTilt: spoken(spec('Orbit Tilt', 0, 180, 1, fixed(0, '°'), '0° = faces the camera · 90° = edge-on'), 'Pair Orbit Tilt'),
  companionNode: spoken(spec('Tilt Toward', -180, 180, 1, fixed(0, '°'), 'Edge tipped away; 0° = top · 90° = left'), 'Pair Orbit Tilt Toward'),
  companionClosest: spoken(spec('Orbit Floor', 0.1, 2, 0.05, fixed(2, '×'), 'Pair turns no faster inside, × touching'), 'Pair Orbit Floor'),
  companionSpin: curved(spoken(spec('Merger Spin', 0, 6, 0.05, fixed(2, '×'), 'Spin a merger leaves; 1 = real'), 'Merger Spin'), 2),
  companionOval: curved(spoken(spec('Merger Oval', 0, 20, 0.1, fixed(1, '×'), 'Oval a merger leaves, × the opening\'s'), 'Merger Oval'), 2),
  companionHandover: curved(spoken(spec('Wave Handover', 0.01, 4, 0.01, fixed(2), 'Wobbles the ringing takes to take over'), 'Merger Wave Handover'), 3),
  companionOwnSpin: spoken(spec('Own Spin', 0, 0.998, 0.002, fixed(3), 'How fast the second hole turns; 0 = not'), 'Second Black Hole Spin'),
  companionSpinTilt: spoken(spec('Own Spin Tilt', 0, 180, 1, fixed(0, '°'), '0° = axis at you · 90° = seen side-on'), 'Second Black Hole Spin Tilt'),
  companionSpinAxis: spoken(spec('Own Spin Axis', -180, 180, 1, fixed(0, '°'), 'Its axis on screen; 0° = up'), 'Second Black Hole Spin Axis'),
  companionPrecession: curved(spoken(spec('Precession', 0, 100, 0.5, fixed(1, '×'), 'Spins turn the orbit\'s plane, × real'), 'Pair Precession'), 3),
  companionRingFeed: spoken(spec('Ring Feed', 0, 3, 0.05, fixed(2, '×'), 'Its ring lit by infall, × the main ring\'s'), 'Second Black Hole Ring Feed'),
  companionRingSides: spoken(spec('Ring Sides', 0, 5, 0.05, fixed(2, '×'), 'Its ring\'s bright side, × the main ring\'s'), 'Second Black Hole Ring Sides'),
  companionLensCore: spoken(spec('Lens Core', 0.05, 2, 0.05, fixed(2, '×'), 'Its lens softens inside, × its shadow'), 'Second Black Hole Lens Core'),
  companionLensStyle: spoken(spec('Lens Style', 0, 1, 0.05, fixed(2), '0 = point mass · 1 = the stylized lens'), 'Second Black Hole Lens Style'),
  companionLensDepth: curved(spoken(spec('Lens Through', 0, 20, 0.1, fixed(1, '×'), 'Far hole bent by the near one, × real'), 'Pair Lens Through'), 2),
  companionHideDepth: curved(spoken(spec('Hide Depth', 0.05, 10, 0.05, fixed(2, '×'), 'Depth gap where a shadow hides the ring'), 'Pair Hide Depth'), 3),
  companionWaveLens: curved(spoken(spec('Wave Through', 0, 20, 0.1, fixed(1, '×'), 'Waves bent by the nearer hole, × real'), 'Pair Wave Through Lens'), 2),
  companionFlatDepth: spoken(spec('Flat Depth', 0, 1, 0.05, fixed(2), 'Flat mode: nearer hole drawn larger'), 'Pair Flat Depth'),
  loneTilt: spoken(spec('Lone Ring Tilt', 0, 180, 1, fixed(0, '°'), 'Plane a hole alone rings in; 0° = facing'), 'Lone Hole Ring Tilt'),
  loneNode: spoken(spec('Lone Ring Toward', -180, 180, 1, fixed(0, '°'), 'Edge tipped away; 0° = top · 90° = left'), 'Lone Hole Ring Tilt Toward'),
  cameraZoom: curved(spoken(spec('Zoom', 0.5, 32, 0.05, fixed(2, '×'), 'Above 1 = closer · below 1 = wider'), 'Camera Zoom'), 3),
  cameraX: spoken(spec('Pan X', -60, 60, 0.1, fixed(1, '×'), 'Camera right of the hole, in radii'), 'Camera Pan X'),
  cameraY: spoken(spec('Pan Y', -60, 60, 0.1, fixed(1, '×'), 'Camera above the hole, in radii'), 'Camera Pan Y'),
  cameraPair: spoken(spec('Pan in Pair', -1, 1, 0.01, percentOfOne, '-100% main · 0 centre · 100% second'), 'Camera Pan in a Pair'),
  cameraCutZoom: curved(spoken(spec('Cut at Zoom', 0, 4, 0.01, percentOfOne, 'Zoom jump in a frame that cuts the trails'), 'Camera Cut at Zoom'), 3),
  cameraCutShift: curved(spoken(spec('Cut at Move', 0, 4000, 5, fixed(0, ' px'), 'Pan jump in a frame that cuts the trails'), 'Camera Cut at Move'), 3),
  cameraYaw: spoken(spec('Orbit Angle', -180, 180, 1, fixed(0, '°'), 'Around the hole; drag or arrows turn it'), 'Camera Orbit Angle'),
  cameraPitch: spoken(spec('Elevation', -89, 89, 1, fixed(0, '°'), 'Higher: seen more from above'), 'Camera Elevation'),
  cameraSpin: spoken(spec('Auto Orbit', -60, 60, 1, fixed(0, ' °/s'), 'Camera circles the hole; 0 = still'), 'Camera Auto Orbit'),
  cameraFloat: spoken(spec('Hand Float', 0, 3, 0.05, fixed(2, '°'), 'Camera sways as if held by hand'), 'Camera Hand Float'),
  cameraBank: spoken(spec('Bank', 0, 0.5, 0.01, fixed(2, '°/(°/s)'), 'Camera leans into its swings'), 'Camera Bank'),
  cameraFloatRate: curved(spoken(spec('Float Pace', 0, 5, 0.05, fixed(2, '×'), 'How fast the hand sways; 1 = a slow hand'), 'Camera Hand Float Pace'), 2),
  cameraBankLag: curved(spoken(spec('Bank Lag', 0, 3, 0.05, fixed(2, ' s'), 'Seconds the lean trails the swing by'), 'Camera Bank Lag'), 2),
  cameraBankMax: curved(spoken(spec('Bank Limit', 0, 360, 1, fixed(0, ' °/s'), 'Fastest swing the camera leans into'), 'Camera Bank Limit'), 2),
  cameraRoll: spoken(spec('Roll', -180, 180, 1, fixed(0, '°'), 'Tilt of the picture; + = anticlockwise'), 'Camera Roll'),
  cameraLookYaw: spoken(spec('Look Aside', -180, 180, 1, fixed(0, '°'), 'Camera looks right of the hole; − = left'), 'Camera Look Aside'),
  cameraLookPitch: spoken(spec('Look Up', -89, 89, 1, fixed(0, '°'), 'Camera looks above the hole; − = below'), 'Camera Look Up'),
  cameraMoveRight: spoken(spec('Move Right', -100, 100, 0.1, fixed(1, '×'), 'Camera moves right, in hole radii'), 'Camera Move Right'),
  cameraMoveUp: spoken(spec('Move Up', -100, 100, 0.1, fixed(1, '×'), 'Camera moves up, in hole radii'), 'Camera Move Up'),
  cameraMoveIn: spoken(spec('Move In', -100, 100, 0.1, fixed(1, '×'), 'Camera moves toward the hole, in radii'), 'Camera Move In'),
  threeDEndFade: spoken(spec('Column Ends', 0, 0.5, 0.01, percentOfOne, 'Fade at the column\'s ends, % of depth'), '3D Column End Fade'),
  threeDFrontDepth: curved(spoken(spec('Front Depth', 0, 20, 0.1, fixed(1, '×'), 'Depth the lens takes over, in hole radii'), '3D Front Depth'), 2),
  threeDFrontCurve: curved(spoken(spec('Front Curve', 0.2, 5, 0.05, fixed(2, '×'), 'Higher: the lens takes the band later'), '3D Front Curve'), 2),
  threeDImage: spoken(spec('Ray Image', 0, 1, 0.01, percentOfOne, 'Matter seen where a hole\'s rays show it'), '3D Ray Image'),
  threeDImageReach: curved(spoken(spec('Image Reach', 0, 20, 0.1, fixed(1, '×'), 'How far from a hole, in its radii'), '3D Image Reach'), 2),
  threeDFrontReach: spoken(spec('Front Reach', 0, 8, 0.1, fixed(1, '×'), 'Nearer hole takes, in Einstein rings'), '3D Front Reach'),
  threeDFrontReachBare: spoken(spec('Bare Reach', 0, 8, 0.1, fixed(1, '×'), 'Least reach, in shadow radii'), '3D Bare Reach'),
  threeDFrontLetGo: spoken(spec('Front Let Go', 1.05, 6, 0.05, fixed(2, '×'), 'Higher: the reach fades out slower'), '3D Front Let Go'),
  threeDFrontAdd: spoken(spec('Front Add', 0, 1, 0.01, percentOfOne, 'Light in front added, not the brighter'), '3D Front Add'),
  threeDFrontWaves: spoken(spec('Front Waves', 0, 1, 0.01, percentOfOne, 'Waves move what is in front too'), '3D Front Waves'),
  threeDEase: curved(spoken(spec('3D Ease', 0, 20, 0.1, fixed(1, ' s'), 'Seconds to swing into and out of 3D'), '3D Ease Time'), 2),
  threeDNearest: curved(spoken(spec('Nearest Pivot', 0.01, 1, 0.01, percentOfOne, 'Nearest the 3D camera circles, % of depth'), '3D Nearest Pivot'), 2),
  cameraCutTurn: spoken(spec('Cut at Turn', 0, 3.15, 0.01, fixed(2, ' rad'), '3D: turn in a frame that cuts the trails'), 'Camera Cut at Turn'),
  gridCell: curved(spoken(spec('Spacing', 2, 40, 0.5, fixed(1, '%'), 'Cell of the sheet and the lensed grid'), 'Grid Spacing'), 2),
  gridSheet: spoken(spec('Sheet', 0, 1, 0.01, percentOfOne, 'Curved sheet under the hole; 0 = off'), 'Sheet Brightness'),
  gridTilt: spec('Sheet Tilt', 0, 85, 1, fixed(0, '°'), '0° = from above · higher: from the side'),
  gridDepth: spec('Well Depth', 0, 12, 0.1, fixed(1, '×'), 'Depth of the dent, in hole radii; 0 = flat'),
  gridRings: spoken(spec('Rings', 0, GRID_LINES_PER_SIDE, 1, count, 'Rings at equal steps of depth; 0 = squares'), 'Sheet Rings'),
  gridRide: spoken(spec('Particles on Sheet', 0, 1, 0.01, percentOfOne, 'Share of the field living on the sheet'), 'Particles on Sheet'),
  gridRideOrbit: spoken(spec('Sheet Orbit', 0, 1.5, 0.01, percentOfOne, 'Birth speed round the hole; 0 = falls in'), 'Sheet Orbit'),
  gridSpokes: spoken(spec('Spokes', 0, 64, 2, count, 'Lines out from the hole, drawn with Rings'), 'Sheet Spokes'),
  gridLattice: spoken(spec('Lattice', 0, 1, 0.01, percentOfOne, 'Lattice of space around the hole; 0 = off'), 'Lattice Brightness'),
  gridLatticeCell: curved(spec('Lattice Spacing', 0.5, 20, 0.1, fixed(1, '×'), 'Lattice cell, in hole radii'), 2),
  gridLatticeWarp: curved(spec('Lattice Pull', 0, 30, 0.1, fixed(1), 'How far nodes are drawn in; 0 = straight'), 2),
  gridSky: spoken(spec('Lensed Grid', 0, 1, 0.01, percentOfOne, 'Flat grid seen through the lens; 0 = off'), 'Lensed Grid Brightness'),
  gridSkyPull: spoken(spec('Grid Pull', 0, 20, 0.1, fixed(1), 'Grid drawn in toward the hole; 0 = flat'), 'Lensed Grid Pull'),
  gridHorizon: spoken(spec('Horizon Grid', 0, 1, 0.01, percentOfOne, 'Grid on the horizon itself; 0 = off'), 'Horizon Grid Brightness'),
  gridHorizonCells: curved(spoken(spec('Horizon Cells', 2, 36, 1, count, 'Cells from pole to pole'), 'Horizon Grid Cells'), 2),
  gridHorizonPace: curved(spoken(spec('Horizon Pace', 0, 20, 0.1, fixed(1, ' M/s'), 'Hole\'s time a second; 0 = still'), 'Horizon Grid Pace'), 2),
  gridHorizonLine: curved(spoken(spec('Horizon Grid Line', 0.25, 6, 0.05, fixed(2, ' px'), 'Width of the horizon grid\'s lines'), 'Horizon Grid Line Width'), 2),
  gridHorizonHaze: spoken(spec('Horizon Haze', 0, 1, 0.01, percentOfOne, 'Light of lines too dense to draw'), 'Horizon Grid Haze'),
  gridSkyLine: curved(spoken(spec('Lensed Grid Line', 0.25, 20, 0.05, fixed(2, ' px'), 'Width of the lensed grid\'s lines'), 'Lensed Grid Line Width'), 2),
  gridSkyHaze: curved(spoken(spec('Pull Haze From', 1, 200, 0.5, fixed(1, ' px'), 'Pulled cell size where lines turn to haze'), 'Lensed Grid Pull Haze From'), 3),
  gridSkyHazeSpan: spoken(spec('Pull Haze Span', 0.05, 0.95, 0.01, percentOfOne, 'Higher: lines fade into haze more slowly'), 'Lensed Grid Pull Haze Span'),
  gridSkySphere: spoken(spec('Grid on Sphere', 0, 1, 0.01, percentOfOne, 'Lensed grid on a box (0) or a sphere (1)'), 'Lensed Grid on Sphere'),
  gridSkySlant: spoken(spec('Grid Slant', 0, 2, 0.01, fixed(2), 'How lines keep their width at the edges'), 'Lensed Grid Slant'),
  gridSkyDecades: spoken(spec('Grid Decades', 0, 1, 0.01, percentOfOne, 'Lines at every power of ten of the cell'), 'Lensed Grid Decades'),
  gridSkyZoom: spoken(spec('Grid Zoom', 0, 100, 0.001, fixed(3), 'Powers of ten the lensed grid shrank by'), 'Lensed Grid Zoom'),
  gridHorizonHazeFrom: curved(spoken(spec('Horizon Haze From', 0.5, 40, 0.1, fixed(1, ' px'), 'Cell size where lines start to haze'), 'Horizon Grid Haze From'), 2),
  gridHorizonHazeTo: curved(spoken(spec('Horizon Haze Full', 0.1, 40, 0.1, fixed(1, ' px'), 'Cell size where the haze is whole'), 'Horizon Grid Haze Full'), 3),
  gridHorizonCellsAround: spoken(spec('Horizon Cells Around', 0, 72, 1, value => value > 0 ? count(value) : 'square', 'Cells round the equator; 0 = square'), 'Horizon Grid Cells Around'),
  gridHorizonShift: spoken(spec('Horizon Shift', 0, 1, 0.01, percentOfOne, 'Lines blue/red by the horizon\'s turn'), 'Horizon Grid Shift'),
  gridHorizonCompanion: spoken(spec('Second Hole Grid', 0, 1, 0.01, percentOfOne, 'Horizon grid on the second hole too'), 'Horizon Grid on Second Hole'),
  whiteHole: spoken(spec('White Hole', 0, 1, 0.01, percentOfOne, 'Shadow lit as a white hole; 0 = black'), 'White Hole Share'),
  // A planet in the hole's stead (planet_map.ts)
  planet: spec('Planet', 0, 2, 0.01, percentOfOne, 'Mapped world in the hole\'s stead; 0 = none'),
  planetSurface: curved(spoken(spec('Planet Surface', 1, 200, 0.01, fixed(2, '×'), 'Radius in hole radii; larger = weaker lens'), 'Planet Surface'), 3),
  planetLatitude: spoken(spec('Facing Latitude', -90, 90, 0.1, fixed(1, '°'), 'Latitude at its middle; + = north to you'), 'Planet Facing Latitude'),
  planetLongitude: spoken(spec('Facing Longitude', -180, 180, 0.1, fixed(1, '°'), 'Longitude at its middle; + = east'), 'Planet Facing Longitude'),
  planetRoll: spoken(spec('Roll', -180, 180, 0.5, fixed(1, '°'), 'North turned on screen; + = to the left'), 'Planet Roll'),
  planetSpin: spec('Planet Spin', -30, 30, 0.05, fixed(2, ' °/s'), 'Degrees a second; + = the Earth\'s way'),
  planetSunX: spoken(spec('Sun Across', -2, 2, 0.01, fixed(2), 'Sun to the right, its radii; 1 = at limb'), 'Planet Sun Across'),
  planetSunY: spoken(spec('Sun Up', -2, 2, 0.01, fixed(2), 'Sun upward, its radii; 2 = behind it'), 'Planet Sun Up'),
  planetNight: spoken(spec('Night Light', 0, 1, 0.01, percentOfOne, 'Light its night side keeps'), 'Planet Night Light'),
  planetHaze: spoken(spec('Air', 0, 1, 0.01, percentOfOne, 'Air seen at its rim; 0 = none'), 'Planet Air'),
  planetParallax: spoken(spec('Tilt Parallax', 0, 60, 1, fixed(0, '°'), 'Swing round it at a phone\'s full tilt'), 'Planet Tilt Parallax'),
  // A shape the field gathers into (shape_spec.ts, field_step.ts)
  shape: spec('Shape', 0, 1, 0.01, percentOfOne, 'Gathers its share of the field; 0 = none'),
  shapeShare: spoken(spec('Share', 0, 1, 0.01, percentOfOne, 'Share of the field round it it takes'), 'Shape Share'),
  shapeReach: curved(spoken(spec('Reach', 0.02, 4, 0.01, percentOfOne, 'How far round it particles are taken from'), 'Shape Reach'), 2),
  shapeMorph: spoken(spec('Morph', 0, 1, 0.01, percentOfOne, 'From shape A (0%) to shape B (100%)'), 'Shape Morph'),
  shapeStagger: spoken(spec('Stagger', 0, 1, 0.01, percentOfOne, 'Higher: particles leave one after another'), 'Shape Stagger'),
  shapeShuffle: spoken(spec('Shuffle', 0, 1, 0.01, percentOfOne, 'Higher: a morph swarms; lower: melts'), 'Shape Shuffle'),
  shapeX: spoken(spec('Across', 0, 1, 0.005, percentOfOne, 'Middle across the frame; 50% = centre'), 'Shape Across'),
  shapeY: spoken(spec('Down', 0, 1, 0.005, percentOfOne, 'Middle down the frame; 50% = centre'), 'Shape Down'),
  shapeSize: curved(spoken(spec('Size', 0.02, 3, 0.005, percentOfOne, 'Its height as a share of the frame\'s'), 'Shape Size'), 2),
  shapeTurn: spoken(spec('Turn', -180, 180, 0.5, fixed(1, '°'), 'Turns it on the screen; + = clockwise'), 'Shape Turn'),
  shapeGather: curved(spoken(spec('Gather', 0.05, 20, 0.05, fixed(2, ' s'), 'Seconds a particle takes to settle'), 'Shape Gather'), 2),
  shapeBounce: spoken(spec('Bounce', 0, 0.95, 0.01, percentOfOne, 'How far particles run past their place'), 'Shape Bounce'),
  shapeCore: curved(spoken(spec('Core', 0.02, 3, 0.01, percentOfOne, 'Lower: farther particles fall in later'), 'Shape Core'), 2),
  shapeSpread: curved(spoken(spec('Spread', 0, 0.3, 0.001, percentOfOneFine, 'Scatter round each place, of its height'), 'Shape Spread'), 2),
  shapeStir: curved(spoken(spec('Stir', 0, 0.1, 0.001, percentOfOneFine, 'Circle each particle runs, of its height'), 'Shape Stir'), 2),
  shapeStirRate: curved(spoken(spec('Stir Rate', 0, 10, 0.05, fixed(2, ' /s'), 'Turns a second; higher: a brighter shape'), 'Shape Stir Rate'), 2),
  shapeStirSpread: spoken(spec('Stir Spread', 0, 1, 0.01, percentOfOne, 'How unlike one another the circles are'), 'Shape Stir Spread'),
  shapeStirRateSpread: spoken(spec('Rate Spread', 0, 1, 0.01, percentOfOne, 'How unlike one another their paces are'), 'Shape Stir Rate Spread'),
  shapeStirClockwise: spoken(spec('Clockwise', 0, 1, 0.01, percentOfOne, 'Share circling clockwise; 50% = mixed'), 'Shape Stir Clockwise'),
  shapeDepth: spoken(spec('Depth', 0.1, 3, 0.01, fixed(2, '×'), 'Nearer at lower; 1 = at the hole\'s depth'), 'Shape Depth'),
  shapeFace: spoken(spec('Face Camera', 0, 1, 0.01, percentOfOne, '3D: turns it to face the camera'), 'Shape Face Camera'),
  gridLine: curved(spoken(spec('Sheet Line', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the sheet\'s lines'), 'Sheet Line Width'), 2),
  gridLineNear: curved(spoken(spec('Near Line', 1, 20, 0.1, fixed(1, '×'), 'Most the lines widen near the camera'), 'Sheet Near Line Width'), 2),
  gridDistance: curved(spoken(spec('Sheet Camera', 0.3, 12, 0.1, fixed(1, '×'), 'Sheet camera\'s distance, in long sides'), 'Sheet Camera Distance'), 2),
  gridNear: spoken(spec('Sheet Near Cut', 0.02, 0.95, 0.01, percentOfOne, 'Sheet cut off this near its camera'), 'Sheet Near Cut'),
  gridSpan: curved(spoken(spec('Sheet Span', 0.2, 8, 0.1, fixed(1, '×'), 'How far the sheet reaches, in long sides'), 'Sheet Span'), 2),
  gridFade: spoken(spec('Sheet Edge Fade', 0.01, 1, 0.01, percentOfOne, 'Share of the span the sheet fades over'), 'Sheet Edge Fade'),
  gridClearing: spoken(spec('Hole Clearing', 0, 5, 0.01, fixed(2, '×'), 'Lines gone this near a hole, in radii'), 'Sheet Hole Clearing'),
  gridClearingEdge: spoken(spec('Clearing Edge', 0, 10, 0.01, fixed(2, '×'), 'Lines whole this far from a hole, radii'), 'Sheet Clearing Edge'),
  gridWaveLift: curved(spoken(spec('Wave Lift', 0, 40, 0.5, fixed(1, '×'), 'Height of a wave on the sheet, × the sky\'s'), 'Sheet Wave Lift'), 2),
  gridWaveOrbit: spoken(spec('Wave Turn', 0, 1, 0.05, fixed(2), '0 = with the wells · 1 = with the orbit'), 'Sheet Wave Turn'),
  gridRideDepth: curved(spoken(spec('Ride Depth', 0.1, 400, 0.1, fixed(1, '×'), 'Slab that rides the sheet, in hole radii'), 'Sheet Ride Depth'), 3),
  gridRingSpacing: spoken(spec('Ring Spacing', 0, 1, 0.01, percentOfOne, '0 = equal steps of depth · 1 = equal radii'), 'Sheet Ring Spacing'),
  gridLift: spoken(spec('Sheet Lift', 0, 1, 0.01, percentOfOne, 'Share of the well the sheet is lifted by'), 'Sheet Lift'),
  neutronStar: spoken(spec('Neutron Star', 0, 2, 0.01, percentOfOne, 'Star drawn in the hole\'s stead; 0 = none'), 'Neutron Star'),
  neutronGlow: spoken(spec('Glow Reach', 0, 3, 0.01, fixed(2, '×'), 'How far the star\'s glow reaches, radii'), 'Neutron Star Glow Reach'),
  neutronGlowLight: spoken(spec('Glow Light', 0, 3, 0.01, fixed(2, '×'), 'Brightness of the star\'s glow'), 'Neutron Star Glow Light'),
  neutronTurn: spoken(spec('Star Turn', -2, 2, 0.01, fixed(2, '/s'), 'Turns a second; sign: which way'), 'Neutron Star Turn'),
  neutronVeins: spoken(spec('Veins', 0.5, 12, 0.1, fixed(1), 'Veins across the star; higher: finer'), 'Neutron Star Veins'),
  neutronVeinSharp: spoken(spec('Vein Thinness', 1, 30, 0.5, fixed(1), 'Higher: thinner, sharper veins'), 'Neutron Star Vein Thinness'),
  neutronVeinLight: spoken(spec('Vein Light', 0, 4, 0.05, fixed(2, '×'), 'Brightness of the veins'), 'Neutron Star Vein Light'),
  neutronWarp: spoken(spec('Vein Wander', 0, 3, 0.05, fixed(2), 'Higher: veins branch and wander more'), 'Neutron Star Vein Wander'),
  neutronLayers: spoken(spec('Vein Layers', 1, 6, 1, count, 'Layers of veins; higher: finer branches'), 'Neutron Star Vein Layers'),
  neutronBranch: spoken(spec('Branching', 0, 6, 0.05, fixed(2), 'Higher: fine veins keep near coarse ones'), 'Neutron Star Branching'),
  neutronCore: spoken(spec('Hot Core', 0, 2, 0.01, percentOfOne, 'Brightest veins turn to the core colour'), 'Neutron Star Hot Core'),
  neutronStir: spoken(spec('Turbulence', 0, 1, 0.01, percentOfOne, 'Plasma stirred between the veins'), 'Neutron Star Turbulence'),
  neutronFlow: spoken(spec('Plasma Flow', 0, 3, 0.01, fixed(2, '/s'), 'How fast the plasma flows; 0 = still'), 'Neutron Star Plasma Flow'),
  neutronCross: spoken(spec('Flow Cross', 0, 1, 0.01, percentOfOne, 'Layers flow against each other'), 'Neutron Star Flow Cross'),
  neutronLimb: spoken(spec('Limb Light', 0, 3, 0.05, fixed(2, '×'), 'Light at the star\'s rim'), 'Neutron Star Limb Light'),
  neutronShade: spoken(spec('Face Shade', 0, 1, 0.01, percentOfOne, 'Plasma darker toward the rim'), 'Neutron Star Face Shade'),
  neutronSurface: spoken(spec('Star Surface', 0, 6, 0.05, fixed(2, '×'), 'Star in place of the hole, radii; 0 = hole'), 'Star Surface'),
  gridWellShape: spoken(spec('Well Shape', 0, 1, 0.01, percentOfOne, '0 = slowed time · 1 = curved space'), 'Sheet Well Shape'),
  gridWellWidth: curved(spoken(spec('Well Width', 0.5, 8, 0.05, fixed(2, '×'), '1 = the real well · higher: wider bowl'), 'Well Width'), 2),
  gridWell2Bottom: spoken(spec('Second Well Reach', 0, 1, 0.01, percentOfOne, 'Second well reaches its hole · 0 = own'), 'Sheet Second Well Reach'),
  gridLensed: spoken(spec('Sheet Through Lens', 0, 1, 0.01, percentOfOne, 'Sheet behind the holes seen through lens'), 'Sheet Through Lens'),
  gridEaseTurn: spoken(spec('Sheet Ease Turn', 0, 1, 0.01, percentOfOne, '1 = sheet turns into 3D · 0 = slides'), 'Sheet Ease Turn'),
  gridRideStretch: spoken(spec('Ride Keeps Light', 0, 1, 0.01, percentOfOne, 'Stretched stroke keeps its light; 1 = full'), 'Sheet Ride Keeps Light'),
  gridRideSoft: spoken(spec('Ride Edge', 0.01, 1, 0.01, percentOfOne, 'Share of the slab the ride fades over'), 'Sheet Ride Edge'),
  gridRideFar: spoken(spec('Ride Far Side', 0, 4, 0.05, fixed(2, '×'), 'Slab past the sheet, × Ride Depth'), 'Sheet Ride Far Side'),
  gridRideWave: spoken(spec('Ride the Waves', 0, 1, 0.01, percentOfOne, 'Share of the sheet\'s waves riders follow'), 'Sheet Ride the Waves'),
  gridRideCut: spoken(spec('Ride Near Cut', 0, 1, 0.01, percentOfOne, 'Share cut at the near plane; rest dropped'), 'Sheet Ride Near Cut'),
  gridThroatGlow: curved(spoken(spec('Throat Glow', 0, 8, 0.05, fixed(2, '×'), 'Lines brighter down the well; 0 = even'), 'Sheet Throat Glow'), 2),
  gridThroatCurve: curved(spoken(spec('Throat Curve', 0.25, 8, 0.05, fixed(2), 'Higher: glow only at the very bottom'), 'Sheet Throat Curve'), 2),
  gridLight: curved(spoken(spec('Sheet Light', 0, 8, 0.05, fixed(2, '×'), 'Holes\' light on the sheet\'s lines; 0 = off'), 'Sheet Light'), 2),
  gridLightReach: curved(spoken(spec('Light Reach', 0.25, 40, 0.05, fixed(2, '×'), 'Light falls to half here, in radii'), 'Sheet Light Reach'), 2),
  gridFront: curved(spoken(spec('Light Front', 0, 8, 0.05, fixed(2, '×'), 'Flash over the sheet\'s lines; 0 = none'), 'Sheet Light Front'), 2),
  gridFrontX: spoken(spec('Front Place X', -60, 60, 0.1, fixed(1, ' r'), 'Where the flash is, right of the well'), 'Sheet Front Place X'),
  gridFrontY: spoken(spec('Front Place Y', -60, 60, 0.1, fixed(1, ' r'), 'Where the flash is, away from the camera'), 'Sheet Front Place Y'),
  gridFrontRun: curved(spoken(spec('Front Run', 0, 120, 0.05, fixed(2, ' r'), 'How far the flash has run, in radii'), 'Sheet Front Run'), 2),
  gridFrontWidth: curved(spoken(spec('Front Width', 0.1, 20, 0.05, fixed(2, ' r'), 'Width of the lit band, in radii'), 'Sheet Front Width'), 2),
  gridFrontLead: spoken(spec('Front Lead', 0, 1, 0.01, percentOfOne, 'Share of the band rising at its front'), 'Sheet Front Lead'),
  gridFrontPhotons: curved(spoken(spec('Photons', 0, 8, 0.05, fixed(2, '×'), 'Light of the flash as photons; 0 = none'), 'Sheet Light Front Photons'), 2),
  gridBeams: curved(spoken(spec('Sheet Beams', 0, 8, 0.05, fixed(2, '×'), 'Two beams along the dented sheet; 0 = none'), 'Sheet Beams'), 2),
  gridBeamX: spoken(spec('Beam Start', -60, 60, 0.1, fixed(1, ' r'), 'Where both beams start, right of the well'), 'Sheet Beam Start'),
  gridBeamNear: spoken(spec('Beam Near', 0, 20, 0.05, fixed(2, ' r'), 'How close the near beam passes the well'), 'Sheet Beam Near'),
  gridBeamFar: spoken(spec('Beam Far', 0, 60, 0.1, fixed(1, ' r'), 'How far the far beam passes the well'), 'Sheet Beam Far'),
  gridBeamRun: curved(spoken(spec('Beam Run', 0, 60, 0.05, fixed(2, ' r'), 'How far both beams have run, in radii'), 'Sheet Beam Run'), 2),
  gridBeamTrail: curved(spoken(spec('Beam Trail', 0, 30, 0.05, fixed(2, ' r'), 'Trail behind each beam, in radii'), 'Sheet Beam Trail'), 2),
  gridBeamWidth: curved(spoken(spec('Beam Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of a beam\'s stroke'), 'Sheet Beam Width'), 2),
  gridBeamFade: curved(spoken(spec('Beam Fade', 0.05, 20, 0.05, fixed(2, ' r'), 'Run a beam at the throat fades over'), 'Sheet Beam Fade'), 2),
  gridPhotonCount: curved(spoken(spec('Photon Count', 64, MAX_PHOTONS, 64, count, 'How many photons the flash sends'), 'Sheet Photon Count'), 2),
  gridPhotonTrail: curved(spoken(spec('Photon Trail', 0, 30, 0.05, fixed(2, ' r'), 'Trail behind each photon, in radii'), 'Sheet Photon Trail'), 2),
  gridPhotonWidth: curved(spoken(spec('Photon Width', 0.25, 8, 0.05, fixed(2, ' px'), 'Width of a photon\'s stroke'), 'Sheet Photon Width'), 2),
  gridPhotonFade: curved(spoken(spec('Photon Fade', 0.05, 20, 0.05, fixed(2, ' r'), 'Run a fallen photon fades over'), 'Sheet Photon Fade'), 2),
  gridFrontGhost: spoken(spec('Front Ghost', 0, 1, 0.01, percentOfOne, 'Ring where the light would be with no hole'), 'Sheet Front Ghost'),
  gridFrontPulses: spoken(spec('Front Pulses', 1, 16, 1, count, 'Flashes one after another; 1 = one'), 'Sheet Front Pulses'),
  gridFrontPulseGap: curved(spoken(spec('Front Pulse Gap', 0.2, 20, 0.05, fixed(2, ' r'), 'Run between the flashes, in radii'), 'Sheet Front Pulse Gap'), 2),
  gridFrontStrength: curved(spoken(spec('Front Strength', 1, 20, 0.05, fixed(2, '×'), 'Hole\'s pull on light, × the real one'), 'Sheet Front Strength'), 2),
  gridFrontField: spoken(spec('Front Field', 0, 30, 0.1, fixed(1, ' r'), 'Where the field for light ends; 0 = none'), 'Sheet Front Field'),
  gridFrontFieldEven: spoken(spec('Front Field Even', 0, 1, 0.01, percentOfOne, 'Slowing even across the field; 0 = hole\'s'), 'Sheet Front Field Even'),
  gridFrontFieldLine: curved(spoken(spec('Front Field Line', 0, 4, 0.05, fixed(2, '×'), 'Dashed circle at the field\'s edge; 0 = off'), 'Sheet Front Field Line'), 2),
  gridFrontFieldWidth: curved(spoken(spec('Field Line Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the field\'s dashed circle'), 'Sheet Front Field Line Width'), 2),
  // Sheet Marks (sheet_marks.ts): the traced path of light and its straight twin, the spin's axis, the drag's rings
  lightPath: curved(spec('Light Path', 0, 8, 0.05, fixed(2, '×'), 'Traced light, source to observer; 0 = none'), 2),
  lightPathRun: spec('Path Drawn', 0, 1, 0.005, percentOfOne, 'Share of the light\'s trip drawn; 1 = all'),
  lightPathSourceX: spoken(spec('Source X', -60, 60, 0.01, fixed(1, ' r'), 'Light\'s source, right of the well'), 'Light Path Source X'),
  lightPathSourceY: spoken(spec('Source Y', -60, 60, 0.01, fixed(1, ' r'), 'Light\'s source, away from the camera'), 'Light Path Source Y'),
  lightPathObserverX: spoken(spec('Observer X', -60, 60, 0.01, fixed(1, ' r'), 'Where the light ends, right of the well'), 'Light Path Observer X'),
  lightPathObserverY: spoken(spec('Observer Y', -60, 60, 0.01, fixed(1, ' r'), 'Where it ends, away from the camera'), 'Light Path Observer Y'),
  lightPathStraight: curved(spec('Straight Path', 0, 8, 0.05, fixed(2, '×'), 'Its way with no body; 0 = none'), 2),
  lightPathSide: spoken(spec('Path Side', -1, 1, 2, value => value > 0 ? 'left' : 'right', 'Side of the body the light passes'), 'Light Path Side'),
  lightPathStrength: curved(spoken(spec('Path Field', 1, 20, 0.05, fixed(2, '×'), 'Pull on the light, × the real one'), 'Light Path Field'), 2),
  lightPathWidth: curved(spoken(spec('Path Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the light path\'s stroke'), 'Light Path Width'), 2),
  lightPathArrow: curved(spoken(spec('Path Arrow', 0, 40, 0.5, fixed(1, ' px'), 'Arrowhead at the light\'s head; 0 = none'), 'Light Path Arrow'), 2),
  lightPathStraightWidth: curved(spoken(spec('Straight Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the straight path\'s stroke'), 'Straight Path Width'), 2),
  lightPathDash: curved(spoken(spec('Straight Dash', 0, 4, 0.01, fixed(2, ' r'), 'Its dash and gap, in radii; 0 = solid'), 'Straight Path Dash'), 2),
  spinAxisLine: curved(spec('Spin Axis Line', 0, 4, 0.05, fixed(2, '×'), 'The spin\'s axis and turn; 0 = none'), 2),
  spinAxisLength: curved(spoken(spec('Axis Length', 0.5, 30, 0.01, fixed(2, ' r'), 'How far past the centre, in radii'), 'Spin Axis Length'), 2),
  spinAxisTurn: curved(spoken(spec('Turn Arrow', 0, 10, 0.01, fixed(2, ' r'), 'Arrow round the axis, radius; 0 = none'), 'Spin Axis Turn Arrow'), 2),
  spinAxisTurnAt: spoken(spec('Turn Arrow Height', -30, 30, 0.01, fixed(2, ' r'), 'Arrow\'s height up the axis, in radii'), 'Spin Axis Turn Arrow Height'),
  spinAxisTurnArc: spoken(spec('Turn Arrow Arc', 0.05, 1, 0.01, percentOfOne, 'Share of a turn the arrow spans'), 'Spin Axis Turn Arrow Arc'),
  spinAxisWidth: curved(spoken(spec('Axis Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the axis and its arrow'), 'Spin Axis Width'), 2),
  spinAxisDash: curved(spoken(spec('Axis Dash', 0, 4, 0.01, fixed(2, ' r'), 'Its dash and gap, in radii; 0 = solid'), 'Spin Axis Dash'), 2),
  spinAxisHead: curved(spoken(spec('Turn Arrow Head', 0, 40, 0.5, fixed(1, ' px'), 'Head of the turn arrow; 0 = none'), 'Spin Axis Turn Arrow Head'), 2),
  dragRings: curved(spec('Drag Rings', 0, 4, 0.05, fixed(2, '×'), 'Rings frame dragging turns; 0 = none'), 2),
  dragRingCount: spoken(spec('Ring Count', 1, 6, 1, count, 'How many rings round the body'), 'Drag Ring Count'),
  dragRingInner: curved(spoken(spec('Ring Radius', 1, 30, 0.05, fixed(2, ' r'), 'First ring, in the well\'s radii'), 'Drag Ring Radius'), 2),
  dragRingGap: curved(spoken(spec('Ring Gap', 1.05, 4, 0.01, fixed(2, '×'), 'Each next ring this many times out'), 'Drag Ring Gap'), 2),
  dragRingPace: curved(spoken(spec('Ring Pace', 0, 10000, 0.01, fixed(2, '×'), 'Turn rate, × the drag\'s own; 1 = real'), 'Drag Ring Pace'), 3),
  dragRingArcs: spoken(spec('Ring Arcs', 1, 6, 1, count, 'Arrowed arcs on each ring'), 'Drag Ring Arcs'),
  dragRingArc: spoken(spec('Ring Arc', 0.05, 1, 0.01, percentOfOne, 'Share of its slot each arc spans'), 'Drag Ring Arc'),
  dragRingWidth: curved(spoken(spec('Ring Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the rings\' arcs'), 'Drag Ring Width'), 2),
  dragRingHead: curved(spoken(spec('Ring Head', 0, 40, 0.5, fixed(1, ' px'), 'Arrowhead on each arc; 0 = none'), 'Drag Ring Head'), 2),
  fieldLines: curved(spec('Field Lines', 0, 4, 0.05, fixed(2, '×'), 'The magnetic field\'s lines; 0 = none'), 2),
  fieldLineFeet: spoken(spec('Line Feet', 1, 4, 1, count, 'Rings of feet the lines rise from'), 'Field Line Feet'),
  fieldLineCount: spoken(spec('Line Count', 1, 12, 1, count, 'Lines round the axis from each foot'), 'Field Line Count'),
  fieldLineLength: curved(spoken(spec('Line Length', 1, 200, 0.5, fixed(1, ' r'), 'How far the lines reach, in radii'), 'Field Line Length'), 2),
  fieldLinePace: curved(spoken(spec('Line Pace', 0, 1, 0.001, fixed(3, '×'), 'Turn rate, × the lines\' own; 1 = real'), 'Field Line Pace'), 3),
  fieldLineTwist: spoken(spec('Line Twist', 0, 1, 0.01, percentOfOne, 'Winding past the lever; 100% = real'), 'Field Line Twist'),
  fieldLineWidth: curved(spoken(spec('Line Width', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the field lines\' stroke'), 'Field Line Width'), 2),
  fieldLineDash: curved(spoken(spec('Line Dash', 0, 4, 0.01, fixed(2, ' r'), 'Its dash and gap, in radii; 0 = solid'), 'Field Line Dash'), 2),
  gridLatticeLine: curved(spoken(spec('Lattice Line', 0.25, 12, 0.05, fixed(2, ' px'), 'Width of the lattice\'s lines'), 'Lattice Line Width'), 2),
  gridLatticeGain: spoken(spec('Lattice Gain', 0, 8, 0.05, fixed(2, '×'), 'Lattice brightness, × the grids\' color'), 'Lattice Gain'),
  gridLatticeReach: spoken(spec('Lattice Reach', 1, LATTICE_LINES_PER_SIDE, 0.1, fixed(1, ' cells'), 'How far the lattice reaches, in cells'), 'Lattice Reach'),
  gridLatticeFade: spoken(spec('Lattice Edge Fade', 0.01, 1, 0.01, percentOfOne, 'Share of its reach the lattice fades over'), 'Lattice Edge Fade'),
  gridLatticeNear: curved(spoken(spec('Lattice Near Fade', 0.05, 2, 0.05, fixed(2, '×'), 'Lines fade this near the camera'), 'Lattice Near Fade'), 2),
  gridLatticeFar: spoken(spec('Lattice Far Dim', 0, 1, 0.01, percentOfOne, 'Light kept by lines far behind the hole'), 'Lattice Far Dim'),
  gridLatticeNearEdge: spoken(spec('Lattice Near Edge', 0, 0.95, 0.05, percentOfOne, 'Share of the near fade where lines end'), 'Lattice Near Edge'),
  gridLatticeUnit: curved(spoken(spec('Lattice Unit, No Hole', 0.01, 0.5, 0.01, percentOfOne, 'Cell unit with no hole, of the short side'), 'Lattice Unit Without Hole'), 2),
  orbitCount: spoken(spec('Count', 0, MAX_ORBITERS, 1, count, 'Stars in orbit around the hole; 0 = none'), 'Orbiting Star Count'),
  orbitSize: curved(spec('Orbit Size', 1.5, 40, 0.1, fixed(1, '×'), 'Mean orbit radius, in hole radii'), 2),
  orbitEccentricity: spec('Eccentricity', 0, 0.95, 0.01, fixed(2), '0 = circles · higher: longer ellipses'),
  orbitSpeed: spec('Orbit Speed', -5, 5, 0.05, fixed(2, '×'), 'Rate of the orbits\' time; sign: direction'),
  orbitTrail: curved(spoken(spec('Trail', 0, LONGEST_TRACE, 0.5, fixed(1, ' s'), 'Seconds an orbit\'s trace stays lit'), 'Orbit Trail'), 2),
  orbitStarSize: curved(spoken(spec('Star Size', 0.5, 20, 0.5, fixed(1, ' px'), 'Width of a star and its trace'), 'Orbiting Star Size'), 2),
  orbitBrightness: curved(spoken(spec('Brightness', 0, 4, 0.01, fixed(2, '×'), 'Light of the stars and their traces'), 'Orbiting Star Brightness'), 2),
  orbitDrag: curved(spoken(spec('Spin Drag', 0, 30, 0.1, fixed(1, '×'), 'How hard spin swings orbits; 1 = real'), 'Orbit Spin Drag'), 2),
  orbitSizeSpread: spoken(spec('Size Spread', 0, 1.9, 0.05, fixed(2), 'How much the orbits differ in size'), 'Orbit Size Spread'),
  orbitEccentricitySpread: spoken(spec('Shape Spread', 0, 1, 0.05, fixed(2), 'How much the orbits differ in stretch'), 'Orbit Shape Spread'),
  orbitInclination: spoken(spec('Inclination', 0, 90, 1, fixed(0, '°'), 'Widest tilt of an orbit off the equator'), 'Orbit Inclination'),
  orbitTiltSky: spoken(spec('Tilt Spread', 0, 1, 0.01, fixed(2), '0 = even in angle · 1 = as the sky gives'), 'Orbit Tilt Spread'),
  orbitNodeSpread: spoken(spec('Node Spread', 0, 360, 1, fixed(0, '°'), 'Arc of the equator orbits tip about'), 'Orbit Node Spread'),
  orbitRetrograde: spoken(spec('Retrograde', 0, 1, 0.01, fixed(2), 'Share of stars going round the other way'), 'Orbit Retrograde'),
  orbitClosest: curved(spoken(spec('Closest Pass', 1.2, 100, 0.05, fixed(2, ' rs'), 'Nearest a new orbit dips; shadow 2.6 rs'), 'Orbit Closest Pass'), 3),
  orbitEscape: curved(spoken(spec('Escape Radius', 5, 2000, 5, fixed(0, ' rs'), 'A star this far out is replaced'), 'Orbit Escape Radius'), 3),
  orbitFadeIn: curved(spoken(spec('Fade In', 0, 10, 0.05, fixed(2, ' s'), 'Seconds a new star takes to light up'), 'Orbit Fade In'), 2),
  orbitTidal: curved(spoken(spec('Tidal Radius', 0, 100, 0.5, fixed(1, ' rs'), 'Stars torn apart inside this; 0 = never'), 'Orbit Tidal Radius'), 2),
  orbitTidalShare: spoken(spec('Debris Share', 0, 0.5, 0.005, percentOfOneFine, 'Share of particles a torn star becomes'), 'Orbit Debris Share'),
  orbitTidalSpread: spoken(spec('Debris Spread', 0, 1, 0.01, percentOfOne, 'Spread of the debris\'s speeds'), 'Orbit Debris Spread'),
  ...FLOW_SPECS,
  ...FLOW_SHARED_SPECS,
  flowTrace: spec('Traced Disc', 0, 1, 0.01, percentOfOne, 'Equator flows seen along light paths'),
  flowTraceHide: spec('Disc Hides', 0, 1, 0.01, percentOfOne, 'How much the disc hides behind it'),
  flowTraceDoppler: curved(spec('Disc Doppler', 0, 6, 0.01, fixed(2, '×'), 'Beaming and redshift; 1 = nature'), 2),
  flowTraceBeam: spec('Disc Beaming', 0, 6, 0.05, fixed(2), 'Brightness as this power of the shift'),
  flowTraceTint: spec('Disc Tint', 0, 4, 0.05, fixed(2, '×'), 'Colour turned per doubling of the shift'),
  flowTraceHeat: spec('Disc Heat', 0, 1, 0.01, percentOfOne, 'Outer disc redder, dimmer; 100% = real'),
  bloom: curved(spoken(spec('Bloom', 0, 12, 0.01, fixed(2, '×'), 'Glow round bright things; 0 = off'), 'Bloom Strength'), 2),
  bloomThreshold: spoken(spec('Threshold', 0, 1, 0.01, percentOfOne, 'Brightness the glow starts at; lower: more'), 'Bloom Threshold'),
  bloomKnee: spoken(spec('Knee', 0, 1, 0.01, percentOfOne, 'Softness of the threshold\'s edge'), 'Bloom Knee'),
  bloomReach: curved(spoken(spec('Reach', 0.005, 0.5, 0.005, percentOfOneFine, 'How far the halo spreads, share of height'), 'Bloom Reach'), 2),
  bloomTail: spoken(spec('Tail', 0, 1.5, 0.01, fixed(2), 'Light of the wide halo; lower: tighter'), 'Bloom Tail'),
  gradeExposure: spoken(spec('Exposure', -4, 4, 0.05, stops, 'Whole frame\'s light, in stops; 0 = as is'), 'Grade Exposure'),
  gradeContrast: spoken(spec('Contrast', 0.5, 2, 0.01, fixed(2, '×'), 'Higher: darks darker, lights lighter'), 'Grade Contrast'),
  gradeSaturation: spoken(spec('Saturation', 0, 2, 0.01, percentOfOne, 'Colour kept; 0% = black and white'), 'Grade Saturation'),
  gradeTemperature: curved(spoken(spec('Temperature', 2000, 15000, 50, fixed(0, ' K'), 'White as a body this hot; lower: warmer'), 'Grade Temperature'), 2),
  gradePivot: spoken(spec('Contrast Pivot', 0.02, 1, 0.01, percentOfOne, 'Level that Contrast leaves in place'), 'Grade Contrast Pivot')
} satisfies Record<string, SimulationSettingSpec>

export type SimulationSliderKey = keyof typeof SIMULATION_SETTING_SPECS

// A colour setting. It is kept in the store as '#rrggbb' (its default is the store's own), edited with a
// colour picker (SettingColor), set through the agent API as that string and moved channel by channel
// along a film's track. A new one is a string field in the store, its key in SIMULATION_SETTING_KEYS, a
// spec here and a SettingColor row in the panel; the scene reads it with readSceneColor (scene_color.ts)
export interface SimulationColorSpec {
  label: string
  // In the row's context menu (at most 42 characters)
  hint: string
  spokenName?: string
}

// The full explanation of each is SIMULATION_COLOR_DESCRIPTIONS in setting_descriptions.ts
const color = (label: string, hint: string, spokenName?: string): SimulationColorSpec =>
  ({ label, hint, spokenName })

const FLOW_COLOR_SPECS = Object.fromEntries(FLOW_KEYS.map(keys => [
  keys.color,
  color('Color', 'Color of the flow\'s particles', `Flow ${keys.slot} Color`)
])) as Record<FlowColorKey, SimulationColorSpec>

export const SIMULATION_COLOR_SPECS = {
  flightTintAhead: color('Flight Tint Ahead', 'Color a fast flight turns the middle'),
  flightTintEdge: color('Flight Tint Edges', 'Color a fast flight turns the edges',
    'Flight Tint at the Edges'),
  flightTintBehind: color('Flight Tint Behind', 'Color behind the flight, in 3D',
    'Flight Tint Behind the Flight'),
  ringColor: color('Color', 'Color of the photon ring', 'Ring Color'),
  ringColorApproaching: color('Approaching Side', 'Tint of the side coming toward you',
    'Ring Approaching Side Color'),
  ringColorReceding: color('Receding Side', 'Tint of the side moving away',
    'Ring Receding Side Color'),
  nebulaColor: color('Color', 'Main color of the nebula', 'Nebula Color'),
  nebulaColorDeep: color('Second Color', 'Color of the nebula\'s other patches', 'Nebula Second Color'),
  nebulaColorCore: color('Core Color', 'Color of the thickest clouds', 'Nebula Core Color'),
  gridLightColor: color('Sheet Light Color', 'Color of the holes\' light on the sheet'),
  gridFrontColor: color('Light Front Color', 'Color of the flash running over the sheet',
    'Sheet Light Front Color'),
  gridFrontGhostColor: color('Ghost Color', 'Color of the ring with no hole', 'Sheet Front Ghost Color'),
  gridFrontFieldColor: color('Field Line Color', 'Color of the field\'s dashed circle', 'Sheet Front Field Line Color'),
  gridBeamColor: color('Beam Color', 'Color of the two beams along the sheet',
    'Sheet Beam Color'),
  gridPhotonColor: color('Photon Color', 'Color of the flash\'s photons',
    'Sheet Photon Color'),
  // Sheet Marks (sheet_marks.ts)
  lightPathColor: color('Light Path Color', 'Color of the traced path of light'),
  lightPathStraightColor: color('Straight Path Color', 'Color of its straight twin'),
  spinAxisColor: color('Spin Axis Color', 'Color of the spin\'s axis and turn arrow'),
  dragRingColor: color('Drag Ring Color', 'Color of the frame-dragging rings'),
  fieldLineColor: color('Field Line Color', 'Color of the magnetic field\'s lines'),
  neutronColor: color('Star Color', 'Color of the neutron star\'s plasma', 'Neutron Star Color'),
  neutronCoreColor: color('Core Color', 'Color of the veins\' white-hot middles', 'Neutron Star Core Color'),
  neutronVeinColor: color('Vein Color', 'Color of its veins, limb and glow', 'Neutron Star Vein Color'),
  whiteHoleColor: color('White Hole Color', 'Light of a white hole\'s surface', 'White Hole Surface Color'),
  planetHazeColor: color('Air Color', 'Colour of the air at the planet\'s rim', 'Planet Air Color'),
  cosmicWebColor: color('Web Color', 'Colour of the cosmic web\'s galaxies', 'Cosmic Web Color'),
  plasmaColor: color('Wall Color', 'The plasma at its wall', 'Plasma Wall Color'),
  plasmaHotColor: color('Hot Color', 'The plasma where it is hottest', 'Plasma Hot Color'),
  gridColor: color('Grid Color', 'Color of the sheet, lattice and grid lines'),
  starsColorWarm: color('Warm Tint', 'Color of the warmest background stars',
    'Star Warm Tint'),
  starsColorCool: color('Cool Tint', 'Color of the coolest background stars',
    'Star Cool Tint'),
  bloomColor: color('Color', 'Tint of the glow round bright things', 'Bloom Color'),
  gradeTint: color('Tint', 'Colour the frame\'s light is multiplied by', 'Grade Tint'),
  gradeShadows: color('Shadows', 'Colour that black is lifted to', 'Grade Shadows'),
  ...FLOW_COLOR_SPECS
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
}

// The full explanation of each is SIMULATION_SHAPE_DESCRIPTIONS in setting_descriptions.ts
export const SIMULATION_SHAPE_SPECS = {
  shapeA: { label: 'Shape A', hint: 'Words, path:… or image:…; empty = field' },
  shapeB: { label: 'Shape B', hint: 'The shape a morph goes to; empty = field' }
} satisfies Record<string, SimulationShapeSpec>

export type SimulationShapeKey = keyof typeof SIMULATION_SHAPE_SPECS

// The settings only the stylized lens reads; the ray traced lens, the default, leaves them alone
export const STYLIZED_LENS_KEYS = [
  'lensingReach', 'lensingBubble', 'lensingFalloff', 'lensingPivot', 'lensingRotation', 'lensingTwistLimit', 'lensingMaxBend', 'lensingCore'
] as const satisfies readonly SimulationSliderKey[]
