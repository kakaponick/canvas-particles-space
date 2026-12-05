// Every tunable number of the opening, with its range, for the intro debugger.
// Times are seconds from page load unless a label says otherwise; sizes marked "share" are
// fractions of the viewport's short side.

// The dust drifts down and to the left along a 3-4-5 triangle, as it did before its direction was a
// parameter: this angle's cosine and sine are the -0.8 and -0.6 the shader held
const DUST_DRIFT_DEGREES = Math.atan2(-0.6, -0.8) * 180 / Math.PI + 360

export const DEFAULT_INTRO_PARAMS = {
  // Progenitor star
  starChargeStart: 0.1,
  collapseAt: 0.6,
  starPeakGlow: 1.4,
  starRadiusStart: 0.004,
  starRadiusGrowth: 0.01,
  starChargeEase: 2,
  // Glare of the explosion in the camera
  glareRise: 0.04,
  glarePeak: 6,
  glareDecay: 0.2,
  glareRadius: 0.025,
  exposureDip: 0.35,
  // Light front
  lightCrossTime: 0.8,
  lightPower: 3,
  lightPowerDecay: 1.2,
  lightWidth: 0.008,
  lightDustContrast: 0.94,
  lightReach: 1.15,
  // Dust lit by the light front
  echoPower: 0.9,
  echoPowerDecay: 3.5,
  echoDecay: 0.3,
  echoFloor: 0.35,
  dustShock: 1.2,
  dustScale: 220,
  dustThreshold: 0.55,
  dustSweep: 1,
  dustBlow: 90,
  dustDrift: 10,
  // How the dust holds, gains and loses that light, and how it moves
  echoHoldThin: 0.4,
  echoHoldThick: 1.8,
  echoSwell: 0.15,
  echoSwellMin: 0.02,
  echoReach: 0.5,
  dustBlowTime: 1.2,
  dustDriftAngle: DUST_DRIFT_DEGREES,
  dustShockOffset: 0.6,
  dustShockSharpness: 3,
  dustShockTint: 0.5,
  // The noise the dust's clouds are made of, and how struck dust cools to its own colour
  dustLayers: 3,
  dustFineness: 2.1,
  dustRoughness: 0.5,
  dustWarp: 0.9,
  dustWarpScale: 0.8,
  dustEdge: 0.22,
  dustContrast: 0.55,
  dustGrain: 0.3,
  dustGrainSize: 1.7,
  echoTintEase: 2,
  // Ejected matter, which births the particle field
  matterSpeed: 0.4,
  waveRefraction: 24,
  waveWidth: 0.06,
  burstPeak: 5,
  burstCurve: 2,
  revealFeather: 80,
  // Static background stars
  starsInitial: 0.35,
  starsFadeIn: 1.5,
  starFlare: 3,
  starFlareDecay: 0.18,
  starsFadeSmooth: 1,
  // Collapsing core
  remnantAt: 1,
  remnantDecay: 0.35,
  redshiftDuration: 0.7,
  remnantRadius: 0.012,
  // The colours it passes through as it reddens
  remnantEmberAt: 0.5,
  remnantWhiteness: 0.25,
  remnantDeep: 0.6,
  remnantDim: 0.7,
  // Shadow of the newborn black hole
  horizonAt: 1.3,
  horizonGrowth: 0.45,
  horizonEase: 3,
  lensDuration: 0.95,
  ringDelay: 0.1,
  ringFadeIn: 0.5,
  lensSmooth: 1,
  ringSmooth: 1,
  // Ringdown: the new shadow wobbles as an oval; pitch and length are multiples of what a real black
  // hole of the same size rings at, so a bigger hole rings lower and longer
  ringdownAmplitude: 0.035,
  ringdownPitch: 0.28,
  ringdownLength: 5.1,
  ringFlicker: 2,
  // Gravitational wave: the ringdown's wobble carried outward at the speed of light
  gravityWaveGain: 5.5,
  // Title, written in dust that the light front lights up
  titleOffset: -0.3,
  titleSize: 0.6,
  titleWeight: 500,
  titleTracking: 0.08,
  titleGlow: 0.9,
  titleFlash: 1.2,
  titleCooling: 0.45,
  titleDust: 0.45,
  titlePush: 0.05,
  titleHalo: 0.5,
  titleHaloRadius: 10,
  titleStreak: 3,
  titleFringe: 1.5,
  dissolveAt: 2.9,
  dissolveDuration: 2.4,
  titleFallEase: 2,
  titleDrift: 160,
  titleSwirl: 1,
  titleRedshift: 0.7,
  titleGrain: 1,
  // How the black hole takes the title
  titleTidal: 2,
  titleSpiral: 1,
  titleSpread: 0.75,
  titleStream: 0.5,
  titleOrder: 0.3,
  titleTrail: 0.8,
  titleHeat: 1.6,
  // How the title arrives and leaves; each is the index of an option in its spec
  titleEntrance: 0,
  titleInAt: 0.6,
  titleInDuration: 1,
  titleExit: 0,
  // The title's setting, read when its words are drawn
  titleLineHeight: 1.3,
  titleMaxWidth: 1400,
  titleMargin: 16,
  // The shape of each way it arrives and leaves
  titlePushEase: 2,
  titleInOversize: 0.12,
  titleInEase: 4,
  titleRiseEase: 3,
  titleFlyGrowth: 9,
  titleFlyEase: 4,
  titleOutGrowth: 0.06,
  titleOutEase: 3,
  // Its dust as it falls, its winding round the hole and its burning
  titlePullLimit: 4,
  titleSpeckSize: 2,
  titleCurrentSize: 11,
  titleBeyondSpeed: 0.15,
  titleWink: 0.15,
  titleSpiralRadius: 0.3,
  titleSpiralMin: 0.4,
  titleSpiralMax: 3,
  titleBurnGrain: 18,
  titleBurnFine: 5,
  titleBurnEnds: 0.45,
  titleBurnRim: 2.5,
  titleBurnRimWidth: 0.1,
  // When it dims as it leaves and is lit as it gathers, and the finer shape of its dust and of the fire
  titleFallFadeAt: 0.6,
  titleFlyFadeAt: 0.55,
  titleRiseLitBy: 0.4,
  titleCurrentContrast: 1.8,
  titleOrderReach: 0.6,
  titleCaptureEdge: 0.25,
  titleReachFade: 1,
  titleDustSize: 2.4,
  titleDustClumps: 0.55,
  titleDustLow: 0.15,
  titleDustHigh: 0.8,
  titleBurnMix: 0.6,
  titleBurnEdge: 0.06,
  // The streak behind the falling letters: its copies and how far each lags the one before
  titleTrailCopies: 3,
  titleTrailLag: 0.13,
  // Black hole motion and the end of the intro
  releaseAt: 5.4,
  introEnd: 5.8,
  centerHoldFrequency: 12,
  originAtHole: 1,
  turnSmooth: 1,
  // Colours, as 0xRRGGBB
  colorFlash: 0xfff7eb,
  colorLight: 0xdbebff,
  colorDust: 0xffd6a8,
  colorTitle: 0xffe6c7,
  colorEmber: 0xff5c1f,
  // Camera and film; all of it is gone by the end of the intro
  cameraZoom: 1,
  cameraSettle: 3,
  cameraKick: 0,
  shakeAmount: 0,
  shakeDecay: 0.5,
  lensFringe: 0,
  vignette: 0,
  filmGrain: 0,
  letterbox: 0,
  filmHold: 0,
  // The shape of the camera's moves and of the film look
  cameraCreep: 0.1,
  cameraSettleEase: 4,
  cameraKickDecay: 0.16,
  shakeRate: 1,
  shakeSecond: 0.6,
  shakeSecondRate: 1,
  shakeVertical: 1,
  lensFringeEase: 1,
  filmSmooth: 1,
  vignetteStart: 0.45,
  vignetteEnd: 1.45,
  filmKnee: 0.8
}

export const TITLE_ENTRANCES = ['Lit by the light front', 'Fades in', 'Gathers from dust', 'Comes out of the black hole'] as const
export const TITLE_EXITS = ['Falls into the black hole', 'Flies past the camera', 'Burns away', 'Fades out'] as const

export type IntroParams = typeof DEFAULT_INTRO_PARAMS
export type IntroParamKey = keyof IntroParams

// What the title's words are drawn from: read when they are drawn, before the first frame of a film or for
// a cue, so a track on one of them moves nothing
export const TITLE_DRAWN_KEYS: readonly IntroParamKey[] = [
  'titleSize', 'titleMaxWidth', 'titleLineHeight', 'titleWeight', 'titleTracking', 'titleHaloRadius', 'titleStreak'
]

// 'share' is shown as a percentage; 'em' is a multiple of the title's font size
export type ParamUnit = 's' | 'Hz' | 'rad/s' | 'px' | 'px/s' | 'em' | '×' | 'share' | 'rad' | '°' | 'c' | ''

export interface IntroParamSpec {
  key: IntroParamKey
  label: string
  min: number
  max: number
  step: number
  unit: ParamUnit
  // One line under the control in the debugger, at most 42 characters
  hint: string
  // The full name where the short visible label leans on its track ("Brightness" under Light Front): the
  // slider's name for screen readers and the label the agent API shows. It contains the visible label
  spokenName?: string
  // A colour is stored as 0xRRGGBB and edited with a colour picker
  color?: boolean
  // A choice is stored as the index of one of these and edited with a list
  options?: readonly string[]
}

// The full explanation of each is INTRO_PARAM_DESCRIPTIONS in setting_descriptions.ts, which only the agent API loads
const p = (key: IntroParamKey, label: string, min: number, max: number, step: number, unit: ParamUnit, hint: string): IntroParamSpec =>
  ({ key, label, min, max, step, unit, hint })

const color = (key: IntroParamKey, label: string, hint: string): IntroParamSpec =>
  ({ key, label, min: 0, max: 0xffffff, step: 1, unit: '', hint, color: true })

const choice = (key: IntroParamKey, label: string, options: readonly string[], hint: string): IntroParamSpec =>
  ({ key, label, min: 0, max: options.length - 1, step: 1, unit: '', hint, options })

const spoken = (spec: IntroParamSpec, spokenName: string): IntroParamSpec => ({ ...spec, spokenName })

// The name of a parameter out of its track's context
export const introParamName = (spec: IntroParamSpec) => spec.spokenName ?? spec.label

export const colorToCss = (value: number) => `#${Math.round(value).toString(16).padStart(6, '0')}`
export const cssToColor = (css: string) => Number.parseInt(css.slice(1), 16) || 0

// Range, unit and hint of every tunable number, keyed by parameter
export const INTRO_PARAM_SPECS = Object.fromEntries([
  spoken(p('starChargeStart', 'Appears', 0, 3, 0.05, 's', 'When the star starts to brighten'), 'Star Appears'),
  p('collapseAt', 'Explosion', 0.1, 4, 0.05, 's', 'When the star explodes'),
  spoken(p('starPeakGlow', 'Peak Glow', 0, 5, 0.05, '×', 'Star brightness just before it explodes'), 'Star Peak Glow'),
  spoken(p('starRadiusStart', 'Size at Start', 0, 0.05, 0.001, 'share', 'Glow radius at start, % of short side'), 'Star Size at Start'),
  spoken(p('starRadiusGrowth', 'Size Growth', 0, 0.05, 0.001, 'share', 'Glow growth to the blast, % of short side'), 'Star Size Growth'),
  spoken(p('glareRise', 'Rise', 0.005, 0.5, 0.005, 's', 'Time from the explosion to peak glare'), 'Glare Rise'),
  spoken(p('glarePeak', 'Peak', 0, 20, 0.1, '×', 'Peak brightness of the explosion'), 'Glare Peak'),
  spoken(p('glareDecay', 'Decay', 0.02, 2, 0.01, 's', 'Higher: the glare lingers longer'), 'Glare Decay'),
  spoken(p('glareRadius', 'Radius', 0.002, 0.2, 0.001, 'share', 'Halo radius, % of short side'), 'Glare Radius'),
  p('exposureDip', 'Exposure Dip', 0, 2, 0.01, '×', 'How much the scene darkens under the glare'),
  spoken(p('lightCrossTime', 'Crossing', 0.2, 4, 0.05, 's', 'Seconds for light to cross the screen'), 'Light Crossing'),
  spoken(p('lightPower', 'Brightness', 0, 8, 0.1, '×', 'Light front brightness on dust'), 'Front Brightness'),
  spoken(p('lightPowerDecay', 'Fade', 0.1, 5, 0.05, 's', 'Higher: the light front fades slower'), 'Front Fade'),
  spoken(p('lightWidth', 'Width', 0.001, 0.05, 0.001, 'share', 'Front thickness, % of short side'), 'Front Width'),
  spoken(p('lightDustContrast', 'Needs Dust', 0, 1, 0.01, '', '0 = even ring · 1 = only where dust is'), 'Front Needs Dust'),
  spoken(p('echoPower', 'Brightness', 0, 4, 0.05, '×', 'Dust glow after the light front passes'), 'Echo Brightness'),
  spoken(p('echoPowerDecay', 'Fade', 0.1, 6, 0.05, 's', 'Higher: the whole echo fades slower'), 'Echo Fade'),
  spoken(p('echoDecay', 'Afterglow', 0.02, 2, 0.01, 's', 'Higher: dust glows longer, in a wider band'), 'Echo Afterglow'),
  spoken(p('dustScale', 'Scale', 40, 800, 5, 'px', 'Size of the dust structures'), 'Dust Scale'),
  spoken(p('dustThreshold', 'Sparseness', 0, 0.95, 0.01, '', 'Higher: fewer, thinner wisps'), 'Dust Sparseness'),
  spoken(p('echoFloor', 'Stays Lit', 0, 1, 0.01, '', 'Glow the dust keeps after the flash'), 'Echo Stays Lit'),
  p('dustShock', 'Matter Lights Dust', 0, 5, 0.05, '×', 'Dust flare where the matter front hits'),
  p('dustBlow', 'Blast Pushes Dust', 0, 600, 5, 'px', 'How far the blast pushes the dust'),
  spoken(p('dustDrift', 'Drift Speed', 0, 80, 1, 'px/s', 'How fast the dust drifts on its own'), 'Dust Drift Speed'),
  p('dustSweep', 'Matter Clears Dust', 0, 1, 0.01, '', 'How fully the matter wipes out the dust'),
  spoken(p('matterSpeed', 'Speed', 0.05, 0.95, 0.01, 'c', 'Matter speed; 1 c = speed of light'), 'Matter Speed'),
  spoken(p('waveRefraction', 'Refraction', 0, 80, 1, 'px', 'How much the matter front bends the view'), 'Matter Refraction'),
  spoken(p('waveWidth', 'Front Width', 0.01, 0.3, 0.005, 'share', 'Band width, % of short side'), 'Matter Front Width'),
  spoken(p('burstPeak', 'Speed', 0, 15, 0.1, '×', 'Extra particle speed after the explosion'), 'Burst Speed'),
  spoken(p('burstCurve', 'Falloff', 0.5, 6, 0.1, '', 'Higher: the burst slows down sooner'), 'Burst Falloff'),
  spoken(p('revealFeather', 'Softness', 1, 400, 1, 'px', 'Soft edge where new particles appear'), 'Birth Softness'),
  spoken(p('starsInitial', 'At Start', 0, 1, 0.01, '', 'Background star brightness at page load'), 'Stars at Start'),
  spoken(p('starsFadeIn', 'Fade In', 0, 5, 0.05, 's', 'Time for stars to reach full brightness'), 'Stars Fade In'),
  spoken(p('starFlare', 'Flare', 0, 10, 0.1, '×', 'Star flash as the light front passes'), 'Stars Flare'),
  spoken(p('remnantAt', 'Starts Fading', 0.1, 5, 0.05, 's', 'When the hot core starts to dim'), 'Core Starts Fading'),
  spoken(p('remnantDecay', 'Fade', 0.05, 3, 0.01, 's', 'Higher: the core dims slower'), 'Core Fade'),
  p('redshiftDuration', 'Redshift Duration', 0.05, 3, 0.05, 's', 'Time for the core to go from white to red'),
  spoken(p('remnantRadius', 'Size', 0.002, 0.08, 0.001, 'share', 'Core glow radius, % of short side'), 'Core Size'),
  spoken(p('horizonAt', 'Forms', 0.1, 6, 0.05, 's', 'When the shadow starts to grow'), 'Shadow Forms'),
  spoken(p('horizonGrowth', 'Growth', 0.02, 3, 0.01, 's', 'Time for the shadow to reach full size'), 'Shadow Growth'),
  spoken(p('lensDuration', 'Build-Up', 0.05, 4, 0.05, 's', 'Time for the lens to reach full strength'), 'Lens Build-Up'),
  spoken(p('ringDelay', 'Delay', 0, 2, 0.05, 's', 'Wait before the photon ring appears'), 'Ring Delay'),
  spoken(p('ringFadeIn', 'Fade In', 0.02, 3, 0.02, 's', 'Time for the photon ring to fully brighten'), 'Ring Fade In'),
  p('ringdownAmplitude', 'Wobble Size', 0, 0.3, 0.005, 'share', 'Oval squash, % of shadow radius'),
  p('ringdownPitch', 'Wobble Pitch', 0.05, 2, 0.01, '×', 'Higher: faster wobble, closer ripples'),
  p('ringdownLength', 'Wobble Length', 0.5, 30, 0.1, '×', 'Higher: the wobble rings longer'),
  p('ringFlicker', 'Ring Flicker', 0, 10, 0.1, '×', 'How much the ring flickers with the wobble'),
  spoken(p('gravityWaveGain', 'Strength', 0, 30, 0.1, '×', 'Warp of the sky by the gravitational wave'), 'Wave Strength'),
  p('titleOffset', 'Position', -0.5, 0.5, 0.01, 'share', 'Title height; negative = above center'),
  p('titleSize', 'Size', 0.2, 0.95, 0.01, 'share', 'Longest line, as % of screen width'),
  p('titleWeight', 'Weight', 100, 900, 10, '', 'Stroke weight of the letters'),
  p('titleTracking', 'Letter Spacing', 0, 0.6, 0.01, 'em', 'Space between letters'),
  p('titleGlow', 'Glow', 0, 3, 0.05, '×', 'Letter brightness after the flash cools'),
  p('titleFlash', 'Flash', 0, 8, 0.1, '×', 'Flash where the light hits the letters'),
  p('titleCooling', 'Cooling', 0.05, 3, 0.05, 's', 'Higher: the flash cools slower'),
  p('titleDust', 'Dust Texture', 0, 1, 0.01, '', '0 = solid letters · 1 = grains of dust'),
  p('titlePush', 'Camera Push-In', 0, 0.4, 0.01, '', 'Slow growth of the title; 0 = still'),
  p('titleHalo', 'Halo', 0, 3, 0.05, '×', 'Brightness of the glow around the letters'),
  p('titleHaloRadius', 'Halo Size', 1, 60, 1, 'px', 'How far the glow reaches'),
  p('titleStreak', 'Halo Streak', 1, 8, 0.1, '×', 'Higher: the glow stretches out sideways'),
  p('titleFringe', 'Color Fringe', 0, 12, 0.1, 'px', 'Red and blue edges on the letters'),
  p('dissolveAt', 'Leaves At', 0, 10, 0.05, 's', 'When the title starts to leave'),
  p('dissolveDuration', 'Leaving Duration', 0.1, 5, 0.05, 's', 'Time for the title to leave completely'),
  p('titleGrain', 'Dissolve Grain', 0, 1, 0.01, '', '0 = whole · 1 = specks; Falls in only'),
  p('titleFallEase', 'Fall Acceleration', 1, 5, 0.05, '', 'Higher: hangs, then rushes; Falls in only'),
  p('titleTidal', 'Near End First', 1, 5, 0.05, '', 'Higher: the near end is taken first'),
  p('titleSpiral', 'Spiral Tightness', 0, 1, 0.01, '', 'Higher: tighter spiral; needs Dust Swirl'),
  p('titleSpread', 'Speck Speed Spread', 0, 1, 0.01, '', 'Specks\' speed spread; needs Dissolve Grain'),
  p('titleStream', 'Speck Streams', 0, 1, 0.01, '', 'Patchy speck motion; needs Dissolve Grain'),
  p('titleOrder', 'Vanish Order', 0, 1, 0.01, '', '0 = random · 1 = outward from the hole'),
  p('titleTrail', 'Trail', 0, 1.2, 0.01, '×', 'Brightness of the letters\' streak'),
  p('titleHeat', 'Infall Heat', 0, 5, 0.05, '×', 'How much the title brightens as it falls'),
  p('titleDrift', 'Dust Pull', 0, 3000, 5, 'px', 'How far the hole pulls the falling dust'),
  p('titleSwirl', 'Dust Swirl', 0, 4, 0.05, '×', 'How much the dust swirls around the hole'),
  p('titleRedshift', 'Dust Redshift', 0, 1, 0.01, '', 'How much the dust reddens as it falls'),
  p('releaseAt', 'Release to Cursor', 0, 12, 0.05, 's', 'When the hole starts following the cursor'),
  p('introEnd', 'Intro Ends', 0.5, 12, 0.05, 's', 'When the intro ends and hints appear'),
  p('turnSmooth', 'Turn Curve', 0, 3, 0.05, '', '0 even · 1 smooth · 3 near a cut'),
  p('centerHoldFrequency', 'Hold Stiffness', 1, 40, 0.5, 'rad/s', 'How firmly the hole is held in place'),
  p('originAtHole', 'Start at Hole', 0, 1, 0.05, '', '0 = screen center · 1 = at the black hole'),
  choice('titleEntrance', 'Arrives', TITLE_ENTRANCES, 'How the title appears'),
  p('titleInAt', 'Arrives At', 0, 10, 0.05, 's', 'Arrival start; ignored if lit by the front'),
  p('titleInDuration', 'Arrival Duration', 0.05, 5, 0.05, 's', 'Arrival time; ignored if lit by the front'),
  choice('titleExit', 'Leaves', TITLE_EXITS, 'How the title leaves'),
  color('colorFlash', 'Flash Color', 'Color of the star and the explosion'),
  spoken(color('colorLight', 'Color', 'Color of the light front'), 'Light Color'),
  spoken(color('colorDust', 'Color', 'Color of the glowing dust'), 'Dust Color'),
  spoken(color('colorTitle', 'Color', 'Color of the lit letters'), 'Title Color'),
  color('colorEmber', 'Ember Color', 'Color of the cooling core and falling dust'),
  p('cameraZoom', 'Zoom at Start', 0.5, 2.5, 0.01, '×', 'Above 1 = starts close · below 1 = wide'),
  p('cameraSettle', 'Zoom Settles', 0.1, 12, 0.05, 's', 'Time for the zoom to settle back to 1'),
  p('cameraKick', 'Zoom Punch', 0, 0.5, 0.01, '×', 'Instant zoom-in at the blast; 0 = none'),
  p('shakeAmount', 'Shake', 0, 60, 0.5, 'px', 'Camera jolt from the blast; 0 = none'),
  p('shakeDecay', 'Shake Decay', 0.05, 3, 0.05, 's', 'Higher: the shake lasts longer'),
  p('lensFringe', 'Lens Fringe', 0, 20, 0.1, 'px', 'Red and blue edges toward the corners'),
  p('vignette', 'Vignette', 0, 1, 0.01, '', 'How much the frame corners darken'),
  spoken(p('filmGrain', 'Grain', 0, 0.5, 0.005, '', 'Flickering grain over the frame; 0 = none'), 'Film Grain'),
  p('letterbox', 'Letterbox', 0, 0.3, 0.005, 'share', 'Bar height top and bottom, % of screen'),
  p('filmHold', 'Keep After Intro', 0, 1, 0.01, 'share', 'Film look kept after the intro; 0 = none'),
  // The numbers that shape an effect rather than set it: each track's Fine Tuning group. Every default is
  // the constant the code held before, so an opening that leaves them alone is drawn as it was
  spoken(p('starChargeEase', 'Brightening Curve', 0.2, 6, 0.1, '', 'Higher: dim for longer, then flares up'), 'Star Brightening Curve'),
  spoken(p('lightReach', 'Reach', 0.5, 3, 0.01, '×', 'Fronts\' run, × the farthest corner'), 'Front Reach'),
  spoken(p('echoHoldThin', 'Thin Haze Hold', 0.05, 3, 0.05, '×', 'Thin haze holds light this × Afterglow'), 'Echo Thin Haze Hold'),
  spoken(p('echoHoldThick', 'Thick Cloud Hold', 0.05, 6, 0.05, '×', 'Thick cloud holds light this × Afterglow'), 'Echo Thick Cloud Hold'),
  spoken(p('echoSwell', 'Swell', 0, 2, 0.01, '×', 'Time the glow takes to rise, × Afterglow'), 'Echo Swell'),
  spoken(p('echoSwellMin', 'Least Swell', 0.005, 0.5, 0.005, 's', 'Shortest time the glow takes to rise'), 'Echo Least Swell'),
  spoken(p('echoReach', 'Dims Over', 0.05, 4, 0.05, 'share', 'Half as bright this far out, % of width'), 'Echo Dims Over'),
  spoken(p('dustBlowTime', 'Push Time', 0.05, 6, 0.05, 's', 'Higher: the blast pushes the dust longer'), 'Dust Push Time'),
  spoken(p('dustDriftAngle', 'Drift Direction', 0, 360, 1, '°', '0° = right · 90° = up · 180° = left'), 'Dust Drift Direction'),
  spoken(p('dustShockOffset', 'Flare Place', -2, 3, 0.05, '×', 'Flare ahead of the front, in its widths'), 'Matter Flare Place'),
  spoken(p('dustShockSharpness', 'Flare Sharpness', 0.2, 20, 0.1, '', 'Higher: a thinner flare at the front'), 'Matter Flare Sharpness'),
  spoken(p('dustShockTint', 'Flare Tint', 0, 1, 0.01, '', '0 = dust color · 1 = light front color'), 'Matter Flare Tint'),
  spoken(p('dustLayers', 'Noise Layers', 1, 6, 0.05, '', 'Higher: finer detail on the clouds'), 'Dust Noise Layers'),
  spoken(p('dustFineness', 'Layer Fineness', 1.2, 4, 0.05, '×', 'How much finer each noise layer is'), 'Dust Layer Fineness'),
  spoken(p('dustRoughness', 'Roughness', 0.1, 0.9, 0.01, '', 'Higher: grittier clouds, more fine grain'), 'Dust Roughness'),
  spoken(p('dustWarp', 'Curl', 0, 3, 0.05, '', 'Higher: clouds drawn into curled wisps'), 'Dust Curl'),
  spoken(p('dustWarpScale', 'Curl Size', 0.1, 3, 0.05, '×', 'Lower: wider curls; higher: tighter'), 'Dust Curl Size'),
  spoken(p('dustEdge', 'Cloud Edges', 0.02, 1, 0.01, '', 'Higher: softer cloud edges'), 'Dust Cloud Edges'),
  spoken(p('dustContrast', 'Cloud Contrast', 0, 1, 0.01, '', 'Higher: thick clouds outshine thin ones'), 'Dust Cloud Contrast'),
  spoken(p('dustGrain', 'Grain', 0, 1, 0.01, '', 'Fine grain over the clouds'), 'Dust Grain'),
  spoken(p('dustGrainSize', 'Grain Size', 0.2, 8, 0.05, '×', 'Higher: finer grain'), 'Dust Grain Size'),
  spoken(p('echoTintEase', 'Cooling Curve', 0.25, 8, 0.05, '', 'Higher: struck dust takes its color sooner'), 'Echo Cooling Curve'),
  spoken(p('starsFadeSmooth', 'Fade-In Curve', 0, 3, 0.05, '', '0 even · 1 smooth · 3 near a cut'), 'Stars Fade-In Curve'),
  spoken(p('starFlareDecay', 'Flare Decay', 0.02, 3, 0.01, 's', 'Higher: stars stay flared longer'), 'Stars Flare Decay'),
  spoken(p('remnantEmberAt', 'Ember At', 0.05, 0.95, 0.01, 'share', 'Share of the redshift it is the ember at'), 'Core Ember At'),
  spoken(p('remnantWhiteness', 'Ember Whiteness', 0, 1, 0.01, '', 'Flash color left in the ember'), 'Core Ember Whiteness'),
  spoken(p('remnantDeep', 'Deep Red', 0, 2, 0.01, '×', 'Brightness of the last, deep color'), 'Core Deep Red'),
  spoken(p('remnantDim', 'Dims By', 0, 1, 0.01, 'share', 'Glow lost by the end of the redshift'), 'Core Dims By'),
  spoken(p('horizonEase', 'Growth Curve', 1, 8, 0.1, '', 'Higher: grows fast, then settles longer'), 'Shadow Growth Curve'),
  spoken(p('lensSmooth', 'Build-Up Curve', 0, 3, 0.05, '', '0 even · 1 smooth · 3 near a cut'), 'Lens Build-Up Curve'),
  spoken(p('ringSmooth', 'Fade-In Curve', 0, 3, 0.05, '', '0 even · 1 smooth · 3 near a cut'), 'Ring Fade-In Curve'),
  p('titleLineHeight', 'Line Spacing', 0.8, 3, 0.05, 'em', 'Distance between the lines of the title'),
  p('titleMaxWidth', 'Widest Line', 200, 4000, 10, 'px', 'Cap on the longest line\'s width'),
  p('titleMargin', 'Edge Margin', 0, 200, 1, 'px', 'Room kept from screen edges and bars'),
  p('titlePushEase', 'Push-In Curve', 1, 6, 0.1, '', 'Higher: more of the push right at first'),
  p('titleInOversize', 'Fade-In Oversize', 0, 1, 0.01, 'share', 'Extra size it settles from; Fades in'),
  p('titleInEase', 'Fade-In Curve', 1, 8, 0.1, '', 'Higher: appears fast, settles longer'),
  p('titleRiseEase', 'Gathering Curve', 1, 8, 0.1, '', 'Higher: rushes in, then eases; dust, hole'),
  p('titleFlyGrowth', 'Fly-Past Growth', 0, 40, 0.5, '×', 'Sizes it gains by the end; Flies past'),
  p('titleFlyEase', 'Fly-Past Curve', 1, 8, 0.1, '', 'Higher: hangs, then rushes; Flies past'),
  p('titleOutGrowth', 'Fade-Out Growth', 0, 1, 0.01, 'share', 'Size it gains as it goes; Fades out'),
  p('titleOutEase', 'Fade-Out Curve', 1, 8, 0.1, '', 'Higher: holds, then goes; Fades out'),
  p('titlePullLimit', 'Strongest Hole', 1, 20, 0.5, '×', 'Most a stronger hole counts, × default'),
  p('titleSpeckSize', 'Speck Size', 0.5, 12, 0.5, 'px', 'Size of a grain of the title\'s dust'),
  p('titleCurrentSize', 'Stream Width', 2, 80, 1, 'px', 'Width of the currents specks move in'),
  p('titleBeyondSpeed', 'Far Dust Speed', 0, 1, 0.01, '', 'Fall speed of dust beyond Gravity Reach'),
  p('titleWink', 'Wink Out', 0.01, 1, 0.01, 'share', 'Share of the fall a speck takes to vanish'),
  p('titleSpiralRadius', 'Spiral Pivot', 0.05, 1, 0.01, 'share', 'Distance that turns as set, % of height'),
  p('titleSpiralMin', 'Spiral Outer Turn', 0, 1, 0.05, '×', 'Least the far part winds round'),
  p('titleSpiralMax', 'Spiral Inner Turn', 1, 12, 0.1, '×', 'Most the near part winds round'),
  p('titleBurnGrain', 'Burn Tongues', 2, 120, 1, 'px', 'Size of the fire edge\'s large tongues'),
  p('titleBurnFine', 'Burn Teeth', 1, 40, 0.5, 'px', 'Size of the fire edge\'s small teeth'),
  p('titleBurnEnds', 'Burn From Ends', 0, 1, 0.01, '', '0 = all over at once · 1 = ends inward'),
  p('titleBurnRim', 'Burn Rim', 0, 8, 0.1, '×', 'Glow of the burning edge, × Ember Color'),
  p('titleBurnRimWidth', 'Burn Rim Width', 0.01, 0.5, 0.01, '', 'Higher: a wider glowing edge'),
  p('titleFallFadeAt', 'Fall Dims From', 0, 0.95, 0.01, 'share', 'Share of the fall when it starts to dim'),
  p('titleFlyFadeAt', 'Fly-Past Dims From', 0, 0.95, 0.01, 'share', 'Share of the flight when it starts to dim'),
  p('titleRiseLitBy', 'Gathering Lit By', 0.05, 1, 0.01, 'share', 'Share of the arrival by which it is lit'),
  p('titleCurrentContrast', 'Stream Contrast', 0, 6, 0.1, '×', 'Higher: streams differ more in speed'),
  p('titleOrderReach', 'Vanish Order Reach', 0.05, 2, 0.01, 'share', 'Distance the order spans, % of height'),
  p('titleCaptureEdge', 'Horizon Edge', 0, 2, 0.01, 'share', 'Width dust fades over at the horizon'),
  p('titleReachFade', 'Reach Fade', 0.05, 4, 0.05, '×', 'Width the pull fades over, × reach'),
  p('titleDustSize', 'Dust Clump Size', 0.5, 40, 0.1, 'px', 'Size of the clumps in Dust Texture'),
  p('titleDustClumps', 'Dust Clumping', 0, 1, 0.01, '', '0 = each speck alone · 1 = soft clumps'),
  p('titleDustLow', 'Dust Gaps', 0, 0.95, 0.01, '', 'Higher: more of the letters left empty'),
  p('titleDustHigh', 'Dust Solid', 0.05, 1.5, 0.01, '', 'Lower: more of the letters fully lit'),
  p('titleBurnMix', 'Burn Tongue Share', 0, 1, 0.01, '', '0 = only small teeth · 1 = only tongues'),
  p('titleBurnEdge', 'Burn Edge', 0.005, 0.15, 0.005, '', 'Higher: a softer edge where it burns'),
  p('titleTrailCopies', 'Trail Copies', 0, 8, 1, '', 'Fainter copies the falling letters leave'),
  p('titleTrailLag', 'Trail Spacing', 0.01, 0.5, 0.01, 'share', 'How far each copy lags, % of the fall'),
  p('cameraCreep', 'Creep Before Blast', 0, 1, 0.01, 'share', 'Share of the zoom done before the blast'),
  p('cameraSettleEase', 'Settle Curve', 1, 8, 0.1, '', 'Higher: more thrown at once, slower end'),
  p('cameraKickDecay', 'Punch Decay', 0.02, 2, 0.01, 's', 'Higher: the zoom punch lasts longer'),
  p('shakeRate', 'Shake Rate', 0.1, 4, 0.05, '×', 'Higher: a faster, finer tremor'),
  p('shakeSecond', 'Shake Undertone', 0, 2, 0.01, '×', 'Weight of the slower second tremor'),
  p('shakeSecondRate', 'Undertone Rate', 0.1, 3, 0.01, '×', 'Speed of the slower tremor, × its own'),
  p('shakeVertical', 'Shake Up-Down', 0, 3, 0.01, '×', 'Up-down shake, × the sideways shake'),
  p('lensFringeEase', 'Fringe Curve', 0.25, 6, 0.05, '', 'Higher: fringes only near the corners'),
  p('filmSmooth', 'Film Lift Curve', 0, 3, 0.05, '', '0 even · 1 smooth · 3 near a cut'),
  p('vignetteStart', 'Vignette Start', 0, 2, 0.01, '×', 'Darkening starts here; 1 = frame edge'),
  p('vignetteEnd', 'Vignette End', 0.1, 3, 0.01, '×', 'Darkest here; 1.41 = frame corner'),
  p('filmKnee', 'Highlight Knee', 0.3, 0.99, 0.01, '', 'Highlights roll off above this level')
].map(spec => [spec.key, spec])) as Record<IntroParamKey, IntroParamSpec>

// A real black hole's strongest ringdown tone (the l = 2 mode of a non-spinning hole): with its shadow
// radius R and the speed of light c, it wobbles at 0.309 c / R and its wobble fades by e in 2.163 R / c
export const RINGDOWN_PHYSICAL_FREQUENCY = 0.30902
export const RINGDOWN_PHYSICAL_DECAY = 2.1634

// The screen the old absolute ringdown values were tuned on: 1920 × 1080, the explosion in the middle,
// the default black hole size of 8% of the short side
const REFERENCE_REACH = Math.hypot(960, 540) * 1.15
const REFERENCE_SHADOW = 86.4
// Distance from the hole at which the old Wave Strength in pixels is matched
const REFERENCE_WAVE_DISTANCE = 300

// Saves from before the ringdown followed the black hole's size held it in Hz and seconds, and the wave in
// pixels; they become the multiples that look the same on the reference screen
export function migrateIntroParams (stored: Record<string, unknown>): Record<string, unknown> {
  const number = (key: string, fallback: number) => {
    const value = stored[key]
    return typeof value === 'number' && Number.isFinite(value) ? value : fallback
  }
  const migrated = { ...stored }
  const lightSpeed = REFERENCE_REACH / Math.max(number('lightCrossTime', DEFAULT_INTRO_PARAMS.lightCrossTime), 0.01)
  if (typeof stored.ringdownFrequency === 'number' && migrated.ringdownPitch === undefined) {
    migrated.ringdownPitch = stored.ringdownFrequency / (RINGDOWN_PHYSICAL_FREQUENCY * lightSpeed / REFERENCE_SHADOW)
  }
  if (typeof stored.ringdownDecay === 'number' && migrated.ringdownLength === undefined) {
    migrated.ringdownLength = stored.ringdownDecay * lightSpeed / (RINGDOWN_PHYSICAL_DECAY * REFERENCE_SHADOW)
  }
  if (typeof stored.gravityWaveAmplitude === 'number' && migrated.gravityWaveGain === undefined) {
    const wobble = Math.max(number('ringdownAmplitude', DEFAULT_INTRO_PARAMS.ringdownAmplitude), 0.001)
    migrated.gravityWaveGain = stored.gravityWaveAmplitude /
      (wobble * REFERENCE_SHADOW * Math.sqrt(REFERENCE_SHADOW / REFERENCE_WAVE_DISTANCE))
  }
  // A converted value lands inside the new range, as a slider would hold it
  for (const key of ['ringdownPitch', 'ringdownLength', 'gravityWaveGain'] as const) {
    const value = migrated[key]
    if (typeof value === 'number' && Number.isFinite(value)) {
      migrated[key] = Math.min(Math.max(value, INTRO_PARAM_SPECS[key].min), INTRO_PARAM_SPECS[key].max)
    }
  }
  return migrated
}

export function formatParam (value: number, spec: IntroParamSpec) {
  if (spec.color) return colorToCss(value)
  if (spec.options) return spec.options[Math.round(value)] ?? spec.options[0]
  const decimals = Math.max(0, Math.min(3, Math.ceil(-Math.log10(spec.step))))
  const number = value.toFixed(decimals)
  switch (spec.unit) {
  case '': return number
  case 'share': return `${(value * 100).toFixed(Math.max(decimals - 2, 1))}%`
  case '×': return `${number}×`
  case '°': return `${number}°`
  // A no-break space, so a wrapped description never leaves the unit alone on a line
  default: return `${number}\u00a0${spec.unit}`
  }
}
