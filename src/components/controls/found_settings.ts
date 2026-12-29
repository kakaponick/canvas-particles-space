import { settingsCategory } from '../../lib/settings_categories'
import type { SimulationPlainKey, SimulationShapeKey, SimulationSliderKey, SimulationSwitchKey, SimulationSystemKey, SimulationTextKey } from '../../lib/simulation_specs'
import type { Sought } from '../../lib/word_match'
import type { Found } from '../deck/hosts'

// A setting as the lists that find one know it, its row read by hosts.ts: the palette's and the timeline's

/** Where a setting lives, its category and its group, as a line of a list says it */
export const placeOf = (row: Pick<Found, 'category' | 'group' | 'name'>) =>
  `${settingsCategory(row.category).title}${row.group && row.group !== row.name ? ` · ${row.group}` : ''}`

// A setting by the key its row carries: the background's three numbers have one row
type RowKey = SimulationSliderKey | SimulationSwitchKey | SimulationShapeKey | SimulationSystemKey | SimulationTextKey |
  Exclude<SimulationPlainKey, 'backgroundR'> | 'background'

// What a newcomer calls a setting, where neither its name nor its hint says that word or another setting's says it
// first. Small letters; a word may stand under two settings that both do it
const OTHER_WORDS: Partial<Record<RowKey, readonly string[]>> = {
  // The page and the picture's fineness
  frameRateCap: ['frame cap', 'vsync', 'battery'],
  fpsCounter: ['frame rate', 'framerate', 'frames per second', 'performance'],
  renderScale: ['resolution', 'supersampling', 'quality', 'sharpness', 'sharpen', 'pixels', 'performance', '4k'],
  antialiasing: ['smooth edges', 'smoothing', 'jagged edges', 'jaggies', 'msaa', 'fxaa'],
  // The camera
  cameraYaw: ['rotate', 'rotation', 'rotate camera', 'turn camera', 'yaw'],
  cameraPitch: ['tilt', 'tilt camera', 'pitch', 'camera height', 'camera angle', 'view from above'],
  cameraRoll: ['dutch angle', 'rotate picture'],
  cameraSpin: ['auto rotate', 'autorotate', 'rotation speed', 'turntable'],
  cameraZoom: ['fov', 'field of view', 'distance', 'camera distance', 'closer', 'further', 'wide angle'],
  cameraMoveIn: ['dolly', 'approach', 'get closer'],
  cameraFloat: ['handheld', 'camera shake', 'wobble'],
  // The field
  numParticles: ['number of particles', 'amount', 'amount of particles', 'dots', 'points'],
  farZ: ['view distance', 'draw distance'],
  spawnX: ['origin', 'source', 'emitter', 'start position', 'start coordinates', 'impact parameter'],
  spawnY: ['origin', 'source', 'emitter', 'start position', 'start coordinates'],
  baseSpeed: ['speed', 'pace', 'velocity', 'slow motion', 'slow down', 'slower', 'faster', 'time scale', 'time speed'],
  flightDirection: ['reverse', 'backward', 'backwards', 'rewind'],
  particleSize: ['dot size', 'point size'],
  trailIntensity: ['trail length', 'length', 'tails', 'streaks', 'motion blur', 'blur'],
  loops: ['loop', 'animate', 'animation', 'oscillate', 'automate', 'lfo', 'repeat'],
  colorPalette: ['color scheme', 'theme', 'hue', 'particle color'],
  baseBrightness: ['particle brightness', 'luminosity'],
  depthFade: ['fog'],
  maxOpacity: ['transparency', 'alpha'],
  pulseIntensity: ['blink', 'flicker', 'throb'],
  // The hole, its light and what goes round it
  blackHoleSize: ['shadow', 'hole radius', 'black hole radius'],
  blackHoleSpin: ['hole rotation', 'rotate hole'],
  blackHoleFollowing: ['cursor', 'follow mouse', 'follow cursor'],
  gravityStrength: ['pull', 'attraction', 'suction'],
  gravityFarClock: ['time dilation'],
  ringBrightness: ['photon sphere', 'light ring'],
  threeDImage: ['light bending', 'distortion'],
  companionSize: ['two black holes'],
  starSystem: ['solar system'],
  flowA: ['accretion disc', 'accretion disk', 'disc', 'disk'],
  blast: ['explosion', 'explode'],
  lightCrossTime: ['speed of light', 'light speed'],
  gridSheet: ['spacetime', 'space time', 'curvature', 'mesh'],
  // Words and pictures
  titleText: ['text', 'caption', 'lettering', 'animated text', 'headline'],
  shapeA: ['logo', 'image', 'svg'],
  // The sky and the picture as a whole
  background: ['sky color', 'backdrop'],
  starCount: ['number of stars', 'amount of stars'],
  starsTwinkle: ['sparkle', 'shimmer'],
  bloom: ['blur', 'soft focus', 'neon', 'shine'],
  gradeExposure: ['gamma', 'lighter', 'brighter', 'darker'],
  gradeTemperature: ['white balance', 'warmth', 'cold'],
  gradeSaturation: ['grayscale', 'greyscale', 'monochrome', 'black and white', 'vibrance', 'vivid'],
  letterbox: ['bars', 'black bars', 'widescreen', 'cinematic', 'aspect ratio'],
  vignette: ['dark edges'],
  filmGrain: ['noise'],
  lensFringe: ['chromatic aberration', 'rgb split']
}

// What each row is found by, written once in the small letters it is compared in: a letter typed looks through every
// row while the scene runs
const textsOf = new WeakMap<Found, Pick<Sought<never>, 'names' | 'also' | 'around' | 'far'>>()
function textsOfRow (row: Found) {
  let texts = textsOf.get(row)
  if (!texts) {
    const also = OTHER_WORDS[row.key as RowKey]
    texts = {
      names: [row.name.toLowerCase(), row.label.toLowerCase()],
      also,
      around: [settingsCategory(row.category).title, row.group, ...also ?? []].join(' ').toLowerCase(),
      far: row.hint.toLowerCase()
    }
    textsOf.set(row, texts)
  }
  return texts
}

/** A setting to be found by its full name or the short one its row shows, by what else it is called, by where it lives and by its hint */
export function soughtSetting<T> (item: T, row: Found, lean = 0): Sought<T> {
  const { names, also, around, far } = textsOfRow(row)
  // A setting of Fine Tuning after the ones that set the effect
  return { item, names, also, around, far, lean: (row.fine ? 0.5 : 0) + lean }
}
