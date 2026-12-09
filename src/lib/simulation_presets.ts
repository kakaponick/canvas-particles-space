// Named snapshots of the simulation settings. A preset holds what shapes the scene, the black hole's
// resting place and whether it follows the cursor included; runtime state and per-device choices
// (pause, frame rate cap) stay out of it.
import type { ParticleColor, ParticleState } from '../store/particle_store'
import { FLOW_SETTING_KEYS } from './flows'
import { isShapeKey, isShapeText, shapeOrField } from './shape_spec'
import { TITLE_TEXT_MAX_LENGTH } from './title_life'

export const SIMULATION_SETTING_KEYS = [
  'numParticles', 'fieldEnabled', 'baseSpeed', 'flightDirection', 'expansion', 'expansionRedshift', 'frameMetres', 'scaleFlight', 'speedVariance', 'farZ', 'trailIntensity', 'lightEnergy',
  'particleSize', 'particleSizeMin', 'particleSizeSpread', 'particleLightSpread', 'gravityRedshift', 'spawnRadius', 'fieldAtHole', 'blackHoleDepth', 'scrollSpeedStep',
  'baseBrightness', 'depthFade', 'minOpacity', 'maxOpacity', 'pulseIntensity', 'pulseSpeedMultiplier',
  'flightTintAhead', 'flightTintEdge', 'flightTintBehind', 'flightTintGradient', 'flightTintLimit', 'flightTintFrom', 'flightTintFull',
  'starsBrightness', 'starDensity', 'starCell', 'cosmicWeb', 'cosmicWebCell', 'cosmicWebWidth', 'cosmicWebGalaxies', 'cosmicWebSize', 'cosmicWebHole', 'cosmicWebFill', 'cosmicWebClusters', 'cosmicWebVoids', 'cosmicWebSuper', 'cosmicWebSuperContrast', 'cosmicWebColor', 'plasma', 'plasmaRadius', 'plasmaDepth', 'plasmaGrain', 'plasmaMottle', 'plasmaBoil', 'plasmaWall', 'plasmaColor', 'plasmaHotColor', 'nebula', 'nebulaColor', 'nebulaColorDeep', 'nebulaColorCore',
  'nebulaScale', 'nebulaSparseness', 'nebulaEdge', 'nebulaWarp', 'nebulaContrast', 'nebulaGrain', 'nebulaDrift', 'nebulaDriftAngle', 'nebulaPatch', 'nebulaPatchShare', 'nebulaPatchSoftness', 'nebulaCore', 'nebulaCoreFrom',
  'nebulaDriftFollow', 'nebulaDetail', 'nebulaLacunarity', 'nebulaRoughness', 'nebulaCurlSize', 'nebulaGrainSize',
  'starsSize', 'starsColorWarm', 'starsColorCool', 'starsTwinkle', 'starsTwinkleSpeed', 'starsFaintest',
  'starsPlacement', 'starsPerCell', 'starsNeighbors', 'starsCellWarp', 'starsSkyEven', 'skyCenter', 'skySize', 
  'blackHoleSize', 'horizonScale', 'blackHoleSpin', 'spinTilt', 'spinAxis', 'frameDrag', 'frameDragFalloff', 'magnet', 'jetLoading', 'jetShape', 'jetLength', 'gravityReach', 'gravityStrength', 'gravityFalloff', 'orbitalStrength', 'orbitalSpinFollow', 'orbitalSpinFollowCurve', 'gravityInertia', 'gravityRelativity', 'gravityFarClock', 'followFrequency', 'followDamping',
  'fieldOrbit', 'fieldOrbitRadius', 'fieldOrbitSpread', 'fieldOrbitThick', 'fieldOrbitScatter', 'fieldOrbitSecond', 'fieldViscosity', 'fieldCollisions', 'fieldPressure', 'fieldOrbitHeat',
  'particleDoppler', 'particleBeam', 'particleDopplerTint',
  'blackHoleFollowing', 'blackHoleX', 'blackHoleY', 'cameraZoom', 'cameraX', 'cameraY', 'cameraPair', 'cameraCutZoom', 'cameraCutShift',
  'threeD', 'cameraYaw', 'cameraPitch', 'cameraSpin', 'cameraFloat', 'cameraBank', 'cameraFloatRate', 'cameraBankLag', 'cameraBankMax', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch',
  'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'threeDEndFade', 'threeDFrontDepth', 'threeDFrontCurve', 'threeDImage',
  'threeDImageReach', 'threeDFrontReach', 'threeDFrontReachBare', 'threeDFrontLetGo', 'threeDFrontWaves', 'threeDNearest', 'cameraCutTurn',
  'companionSize', 'companionDistance', 'companionInspiral', 'companionSpeed', 'companionWaves', 'companionTilt', 'companionNode', 'companionClosest', 'companionSpin', 'companionOval', 'companionHandover',
  'companionOwnSpin', 'companionSpinTilt', 'companionSpinAxis', 'companionPrecession', 'companionRingFeed', 'companionRingSides', 'companionLensCore',
  'companionLensDepth', 'companionHideDepth', 'companionWaveLens', 'loneTilt', 'loneNode',
  'ringEnabled', 'ringFeedEnabled', 'ringBrightness', 'ringGlow', 'ringWidth', 'ringDoppler', 'ringSide', 'ringSpinFollow', 'ringBase', 'ringFeed', 'ringAfterglow', 'ringFlowSpeed',
  'ringColor', 'ringColorApproaching', 'ringColorReceding', 'ringWidthMin', 'ringOffset', 'ringSoftness', 'ringGlowCore', 'ringGlowCoreShare', 'ringGlowSkirt', 'ringGlowSkirtShare',
  'ringFeedCapture', 'ringFeedSkim', 'ringFeedReach', 'ringStarFlare', 'ringStarSpread', 'ringStarSides',
  'lensingEnabled', 'lensingRadius', 'lensingFromCamera', 'lensingAbsorption',
  'gridCell', 'gridSheet', 'gridTilt', 'gridDepth', 'gridRings', 'gridSpokes', 'gridRide', 'gridRideOrbit', 'gridRideReach', 'gridRideDepth', 'gridSky', 'gridSkyPull', 'gridColor', 'gridLattice', 'gridLatticeCell', 'gridLatticeWarp',
  'gridSpan', 'gridFade', 'gridWaveLift', 'gridWaveOrbit', 'gridLine', 'gridLineNear', 'gridClearing', 'gridClearingEdge', 'gridSkyLine', 'gridSkyHaze', 'gridSkyHazeSpan', 'gridSkySphere', 'gridSkySlant', 'gridSkyDecades', 'gridSkyZoom',
  'gridRingSpacing', 'gridRideWave', 'gridLensed', 'gridRideSoft', 'gridRideFar', 'gridRideCut', 'gridWell2Bottom', 'gridLift', 'gridWellWidth', 'gridWellShape', 'neutronSurface', 'neutronBend', 'neutronStar', 'neutronHeat', 'neutronCaps', 'neutronTilt', 'neutronSpot', 'neutronSpotSize', 'neutronDoppler', 'neutronField', 'neutronTwist', 'neutronLoopLight', 'neutronLoopWidth', 'neutronTurn', 'neutronShade',
  'gridThroatGlow', 'gridThroatCurve', 'gridLight', 'gridLightReach', 'gridLightColor',
  'gridFront', 'gridFrontX', 'gridFrontY', 'gridFrontRun', 'gridFrontWidth', 'gridFrontLead', 'gridFrontGhost', 'gridFrontPulses', 'gridFrontPulseGap', 'gridFrontStrength', 'gridFrontField', 'gridFrontFieldEven', 'gridFrontFieldLine', 'gridFrontFieldWidth', 'gridFrontFieldColor', 'gridFrontGhostColor', 'gridFrontColor',
  'gridFrontPhotons', 'gridPhotonCount', 'gridPhotonTrail', 'gridPhotonWidth', 'gridPhotonFade', 'gridPhotonColor',
  'gridBeams', 'gridBeamX', 'gridBeamNear', 'gridBeamFar', 'gridBeamRun', 'gridBeamTrail', 'gridBeamWidth', 'gridBeamFade', 'gridBeamColor',
  'lightPath', 'lightPathRun', 'lightPathSourceX', 'lightPathSourceY', 'lightPathObserverX', 'lightPathObserverY', 'lightPathStraight', 'lightPathSide',
  'lightPathStrength', 'lightPathWidth', 'lightPathArrow', 'lightPathStraightWidth', 'lightPathDash', 'lightPathColor', 'lightPathStraightColor',
  'spinAxisLine', 'spinAxisLength', 'spinAxisTurn', 'spinAxisTurnAt', 'spinAxisTurnArc', 'spinAxisWidth', 'spinAxisDash', 'spinAxisHead', 'spinAxisColor',
  'dragRings', 'dragRingCount', 'dragRingInner', 'dragRingGap', 'dragRingPace', 'dragRingArcs', 'dragRingArc', 'dragRingWidth', 'dragRingHead', 'dragRingColor',
  'fieldLines', 'fieldKind', 'fieldLineFeet', 'fieldLineCount', 'fieldLineLength', 'fieldLinePace', 'fieldLineTwist', 'fieldLineWidth', 'fieldLineDash', 'fieldLineColor',
  'bloom', 'bloomThreshold', 'bloomKnee', 'bloomReach', 'bloomTail', 'bloomColor',
  'gradeExposure', 'gradeContrast', 'gradePivot', 'gradeSaturation', 'gradeTemperature', 'gradeTint', 'gradeShadows',
  'gridHorizon', 'gridHorizonCells', 'gridHorizonPace', 'gridHorizonLine', 'gridHorizonHaze',
  'gridHorizonHazeFrom', 'gridHorizonHazeTo', 'gridHorizonCellsAround', 'gridHorizonShift', 'gridHorizonCompanion', 'whiteHole', 'whiteHoleColor',
  'planet', 'planetSurface', 'planetMass', 'planetLatitude', 'planetLongitude', 'planetRoll', 'planetSpin', 'planetSunX', 'planetSunY', 'planetNight', 'planetHaze', 'planetHazeColor', 'planetParallax',
  'shape', 'shapeShare', 'shapeReach', 'shapeA', 'shapeB', 'shapeMorph', 'shapeStagger', 'shapeShuffle', 'shapeX', 'shapeY', 'shapeSize', 'shapeTurn', 'shapeGather', 'shapeBounce', 'shapeCore', 'shapeSpread', 'shapeStir', 'shapeStirRate', 'shapeStirSpread', 'shapeStirRateSpread', 'shapeStirClockwise', 'shapeDepth', 'shapeFace',
  'gridLatticeLine', 'gridLatticeGain', 'gridLatticeReach', 'gridLatticeFade', 'gridLatticeNear', 'gridLatticeFar', 'gridLatticeNearEdge', 'gridLatticeUnit',
  'orbitCount', 'orbitSize', 'orbitEccentricity', 'orbitSpeed', 'orbitTrail', 'orbitStarSize', 'orbitBrightness',
  'orbitDrag', 'orbitSizeSpread', 'orbitEccentricitySpread', 'orbitInclination', 'orbitTiltSky', 'orbitNodeSpread', 'orbitRetrograde', 'orbitClosest', 'orbitEscape', 'orbitFadeIn', 'orbitTidal', 'orbitTidalShare', 'orbitTidalSpread',
  ...FLOW_SETTING_KEYS, 'flowTrace', 'flowTraceHide', 'flowTraceDoppler', 'flowTraceBeam', 'flowTraceTint', 'flowTraceHeat',
  'blast', 'star', 'starPeakGlow', 'starRadiusStart', 'starRadiusGrowth', 'colorFlash', 'glarePeak', 'glareRise', 'glareDecay', 'glareRadius', 'exposureDip', 'lightPower',
  'lightCrossTime', 'lightPowerDecay', 'lightWidth', 'lightDustContrast', 'colorLight', 'echoPower', 'echoPowerDecay', 'echoDecay', 'echoFloor', 'colorDust', 'dustScale', 'dustThreshold',
  'dustShock', 'dustBlow', 'dustDrift', 'dustSweep', 'matterSpeed', 'waveRefraction', 'waveWidth', 'burstPeak', 'burstCurve', 'blastBirth', 'revealFeather', 'remnantAt',
  'remnantDecay', 'redshiftDuration', 'remnantRadius', 'colorEmber', 'cameraKick', 'shakeAmount', 'shakeDecay', 'starChargeEase', 'lightReach', 'echoHoldThin', 'echoHoldThick', 'echoSwell',
  'echoSwellMin', 'echoReach', 'echoTintEase', 'dustBlowTime', 'dustDriftAngle', 'dustShockOffset', 'dustShockSharpness', 'dustShockTint', 'dustLayers', 'dustFineness', 'dustRoughness', 'dustWarp',
  'dustWarpScale', 'dustEdge', 'dustContrast', 'dustGrain', 'dustGrainSize', 'remnantEmberAt', 'remnantWhiteness', 'remnantDeep', 'remnantDim', 'cameraKickDecay', 'shakeRate', 'shakeSecond',
  'shakeSecondRate', 'shakeVertical', 'ringing', 'ringdownAmplitude', 'ringdownPitch', 'ringdownLength', 'ringFlicker', 'gravityWaveGain', 'titleText', 'titleFont', 'titleUppercase', 'title',
  'titleLeave', 'titleEntrance', 'titleExit', 'titleOffset', 'titleSize', 'titleWeight', 'titleTracking', 'colorTitle', 'titleGlow', 'titleFlash', 'titleCooling', 'titleDust',
  'titlePush', 'titleHalo', 'titleHaloRadius', 'titleStreak', 'titleFringe', 'titleGrain', 'titleFallEase', 'titleDrift', 'titleTidal', 'titleSwirl', 'titleSpiral', 'titleSpread',
  'titleStream', 'titleOrder', 'titleTrail', 'titleHeat', 'titleRedshift', 'titleLineHeight', 'titleMaxWidth', 'titleMargin', 'titleInOversize', 'titleInEase', 'titleRiseEase', 'titleRiseLitBy',
  'titleFlyGrowth', 'titleFlyEase', 'titleFlyFadeAt', 'titleOutGrowth', 'titleOutEase', 'titleFallFadeAt', 'titlePullLimit', 'titleSpeckSize', 'titleCurrentSize', 'titleCurrentContrast', 'titleBeyondSpeed', 'titleWink',
  'titleOrderReach', 'titleCaptureEdge', 'titleReachFade', 'titleSpiralRadius', 'titleSpiralMin', 'titleSpiralMax', 'titleBurnGrain', 'titleBurnFine', 'titleBurnEnds', 'titleBurnRim', 'titleBurnRimWidth', 'titleBurnMix',
  'titleBurnEdge', 'titleDustSize', 'titleDustClumps', 'titleDustLow', 'titleDustHigh', 'titleTrailCopies', 'titleTrailLag', 'letterbox', 'vignette', 'filmGrain', 'lensFringe', 'vignetteStart',
  'vignetteEnd', 'lensFringeEase', 'filmKnee', 'starFlare', 'starFlareDecay', 'skyLight', 'blackHoleFormed', 'lensingFormed', 'ringFormed',
  'colorPalette', 'backgroundR', 'backgroundG', 'backgroundB'
] as const satisfies readonly (keyof ParticleState)[]

type SimulationSettingKey = typeof SIMULATION_SETTING_KEYS[number]

export type SimulationSettings = Pick<ParticleState, SimulationSettingKey>

export interface SimulationPreset {
  id: string
  name: string
  // What a built-in preset is, shown on the pointer over its name
  description?: string
  // The heading a built-in preset stands under in the Presets pane (PRESET_GROUPS in preset_scenes.ts); a
  // preset saved in the browser has none
  group?: string
  settings: SimulationSettings
}

export const PRESET_NAME_MAX_LENGTH = 32
// The top of the Event Horizon slider (simulation_specs.ts)
export const HORIZON_SCALE_MAX = 2700

// The settings as they are, sharing the palette, so a subscriber sees a change only when one happened
export function selectSimulationSettings (source: SimulationSettings): SimulationSettings {
  const settings = {} as Record<SimulationSettingKey, unknown>
  for (const key of SIMULATION_SETTING_KEYS) settings[key] = source[key]
  return settings as unknown as SimulationSettings
}

// An independent copy, safe to keep in a preset
export function pickSimulationSettings (source: SimulationSettings): SimulationSettings {
  return { ...selectSimulationSettings(source), colorPalette: source.colorPalette.map(color => ({ ...color })) }
}

function samePalette (a: ParticleColor[], b: ParticleColor[]) {
  return a.length === b.length && a.every((color, index) => {
    const other = b[index]
    return color.r === other.r && color.g === other.g && color.b === other.b &&
      color.enabled === other.enabled && color.percent === other.percent
  })
}

function sameSetting (key: SimulationSettingKey, a: SimulationSettings, b: SimulationSettings) {
  return key === 'colorPalette' ? samePalette(a.colorPalette, b.colorPalette) : a[key] === b[key]
}

export function sameSimulationSettings (a: SimulationSettings, b: SimulationSettings) {
  return SIMULATION_SETTING_KEYS.every(key => sameSetting(key, a, b))
}

// Only the settings that differ from the defaults
export function changedSimulationSettings (current: SimulationSettings, defaults: SimulationSettings) {
  const changed: Record<string, unknown> = {}
  for (const key of SIMULATION_SETTING_KEYS) {
    if (!sameSetting(key, current, defaults)) changed[key] = current[key]
  }
  return changed
}

export function normalizePresetName (name: string) {
  return name.trim().replace(/\s+/g, ' ').slice(0, PRESET_NAME_MAX_LENGTH)
}

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

// A colour setting is kept as '#rrggbb'
export const isHexColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)

function readPalette (value: unknown): ParticleColor[] | null {
  if (!Array.isArray(value) || value.length === 0) return null
  const palette: ParticleColor[] = []
  for (const entry of value as Partial<ParticleColor>[]) {
    if (!entry || !isNumber(entry.r) || !isNumber(entry.g) || !isNumber(entry.b) || !isNumber(entry.percent) || typeof entry.enabled !== 'boolean') return null
    palette.push({ r: entry.r, g: entry.g, b: entry.b, enabled: entry.enabled, percent: entry.percent })
  }
  return palette
}

// The settings whose unit changed on 09.12.2026 (D1 of docs/physics_plan.md), each with what a value saved
// before then is multiplied by and the digits it is kept to: the flight's, from scene units a 60 Hz frame into c
// (33.75 of them a c at 16:9 and the default depth); Light Crossing, from seconds for light to run the blast's
// reach into a multiple of light's own time (16:9, the hole in the middle, the default reach of 1.15); Horizon
// Pace, from the hole's M a second into a multiple of its real pace (77.9 M a second round the default hole)
const SAVED_UNITS: Readonly<Record<string, readonly [number, number]>> = {
  baseSpeed: [1 / 33.75, 3],
  scaleFlight: [1 / 33.75, 3],
  scrollSpeedStep: [1 / 33.75, 3],
  flightTintFrom: [1 / 33.75, 3],
  flightTintFull: [1 / 33.75, 3],
  lightCrossTime: [1.2 / (1.15 * Math.hypot(8 / 9, 0.5)), 2],
  gridHorizonPace: [0.08 / (Math.sqrt(27) * 1.2), 3]
}

// A stored value is used only if it has the right type; anything missing or broken falls back to the
// default, so a preset saved by an older version still opens. `savedBefore` says it was saved before the units
// of SAVED_UNITS changed, whose values are then written in the new ones
export function readSimulationSettings (stored: Record<string, unknown>, defaults: SimulationSettings, savedBefore = false): SimulationSettings {
  const settings = pickSimulationSettings(defaults) as unknown as Record<string, unknown>
  for (const key of SIMULATION_SETTING_KEYS) {
    const value = stored[key]
    if (key === 'colorPalette') settings[key] = readPalette(value) ?? settings[key]
    // The strings among the settings are colours, the shapes of the field as written and the title's words
    else if (typeof value === 'string') {
      if (isShapeKey(key)) {
        if (isShapeText(value)) settings[key] = shapeOrField(value)
      } else if (key === 'titleText') {
        settings[key] = value.slice(0, TITLE_TEXT_MAX_LENGTH)
      } else if (typeof defaults[key] === 'string' && isHexColor(value)) settings[key] = value.toLowerCase()
    } else if (typeof value === typeof defaults[key] && (typeof value !== 'number' || Number.isFinite(value))) {
      // An old or hand-edited save may hold a fractional count
      settings[key] = key === 'numParticles' ? Math.round(value as number) : value
    }
  }
  // Event Horizon used to be a share of the screen (eventHorizon, in %); it is now a multiple of the black
  // hole's size, on the slider's step and within its range
  if (stored.horizonScale === undefined && isNumber(stored.eventHorizon)) {
    const size = isNumber(stored.blackHoleSize) ? stored.blackHoleSize : defaults.blackHoleSize
    if (size > 0) settings.horizonScale = Math.min(Math.round(stored.eventHorizon / size * 20) / 20, HORIZON_SCALE_MAX)
  }
  if (savedBefore) {
    for (const [key, [times, digits]] of Object.entries(SAVED_UNITS)) {
      const value = stored[key]
      if (isNumber(value)) settings[key] = Number((value * times).toFixed(digits))
    }
  }
  return settings as unknown as SimulationSettings
}

// Reads the saved presets; a corrupt entry is skipped and the rest survive
export function parseSimulationPresets (json: string | null, defaults: SimulationSettings, savedBefore = false): SimulationPreset[] {
  if (!json) return []
  let stored: unknown
  try {
    stored = JSON.parse(json)
  } catch {
    return []
  }
  if (!Array.isArray(stored)) return []

  const presets: SimulationPreset[] = []
  const seen = new Set<string>()
  for (const entry of stored as Partial<SimulationPreset>[]) {
    if (!entry || typeof entry.id !== 'string' || typeof entry.name !== 'string' || typeof entry.settings !== 'object' || entry.settings === null) continue
    const name = normalizePresetName(entry.name)
    const nameKey = name.toLowerCase()
    if (!name || seen.has(nameKey) || seen.has(entry.id)) continue
    seen.add(nameKey)
    seen.add(entry.id)
    presets.push({ id: entry.id, name, settings: readSimulationSettings(entry.settings as unknown as Record<string, unknown>, defaults, savedBefore) })
  }
  return presets
}
