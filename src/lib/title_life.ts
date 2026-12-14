// The title's life, read off two numbers: Title (`title`), how far it has arrived, and Leaving
// (`titleLeave`), how far it has left, each in the way its choice sets (Arrives, Leaves). Nothing here keeps
// time: a film moves the two along tracks, and the same values draw the same title.
// Where the title stands in a frame, round the camera's zoom, and what its dust takes of the hole's pull, is
// layTitle, which a stage of advance (scene.ts) calls.
import type { SimulationSettings } from './simulation_presets'
import { TITLE_FONTS, type TitleFontKey, type TitleSprite, type TitleStyle } from './title_sprite'

export const TITLE_ENTRANCES = ['Lit by the light front', 'Fades in', 'Gathers from dust', 'Comes out of the black hole'] as const
export const TITLE_EXITS = ['Falls into the black hole', 'Flies past the camera', 'Burns away', 'Fades out'] as const

// The faces a title is set in, in the order Font counts them
export const TITLE_FONT_KEYS = Object.keys(TITLE_FONTS) as TitleFontKey[]
export const TITLE_FONT_NAMES: readonly string[] = TITLE_FONT_KEYS.map(key => TITLE_FONTS[key].family)

// The most letters a title holds
export const TITLE_TEXT_MAX_LENGTH = 1000

// What the title's words are drawn from: read when they are drawn, before the first frame of a film or when
// its words change, so a track on one of them moves nothing
export const TITLE_DRAWN_KEYS = [
  'titleFont', 'titleUppercase', 'titleSize', 'titleMaxWidth', 'titleLineHeight', 'titleWeight', 'titleTracking', 'titleHalo', 'titleHaloRadius', 'titleStreak'
] as const satisfies readonly (keyof SimulationSettings)[]

// The look the title's words are drawn in, from the settings, with words of its own when given
export function titleStyleOf (state: SimulationSettings, text = state.titleText): TitleStyle {
  return {
    text,
    font: TITLE_FONT_KEYS[Math.round(state.titleFont)] ?? TITLE_FONT_KEYS[0],
    uppercase: state.titleUppercase >= 0.5,
    weight: state.titleWeight,
    tracking: state.titleTracking,
    size: state.titleSize,
    maxWidth: state.titleMaxWidth,
    lineHeight: state.titleLineHeight,
    // No glow, no blur to draw
    haloRadius: state.titleHalo > 0 ? state.titleHaloRadius : 0,
    haloStreak: state.titleStreak
  }
}

export interface TitleLife {
  alpha: number
  // 1 while the light front decides which letters are lit; 0 shows the whole title
  reveal: number
  // 0..1 progress of the letters crumbling away
  dissolve: number
  // 0..1 how far the title has been drawn towards the hole, eased
  fall: number
  // 1 = the dissolving title breaks into specks, 0 = it moves as one image
  grain: number
  // 0..1 progress of the title burning away
  burn: number
  // Extra size of a title flying past the camera; 1 leaves it as it is
  fly: number
}

export function createTitleLife (): TitleLife {
  return { alpha: 0, reveal: 1, dissolve: 0, fall: 0, grain: 1, burn: 0, fly: 1 }
}

const progress = (t: number, start: number, duration: number) => Math.min(Math.max((t - start) / Math.max(duration, 0.0001), 0), 1)
const smoothstep = (x: number) => x * x * (3 - 2 * x)
// Fast at first and settling, the harder the higher the power; 1 is an even pace
const easeOut = (x: number, n: number) => 1 - Math.pow(1 - x, n)

export function sampleTitle (state: SimulationSettings, life: TitleLife) {
  const arrived = Math.min(Math.max(state.title, 0), 1)
  const leaving = Math.min(Math.max(state.titleLeave, 0), 1)
  const entrance = Math.round(state.titleEntrance)
  const exit = Math.round(state.titleExit)
  life.dissolve = 0
  life.fall = 0
  life.grain = state.titleGrain
  life.burn = 0
  life.fly = 1
  life.reveal = entrance === 0 ? 1 : 0
  if (arrived <= 0) {
    life.alpha = 0
    return life
  }
  // Lit by the light front, the title stands as dark dust and Title is how much of it there is. Nothing
  // else arrives at a constant rate: arrivals rush in and settle, departures hang and then go. Gathering
  // from dust and coming out of the hole are the fall into the hole played backwards
  let alpha = arrived
  if (entrance === 1) {
    // Fading in, the title also settles back from slightly too large
    const settled = easeOut(arrived, state.titleInEase)
    alpha = settled
    life.fly = 1 + state.titleInOversize * (1 - settled)
  } else if (entrance >= 2) {
    alpha = 1
    if (arrived < 1) {
      // Fast out of the hole, slow into place
      life.dissolve = 1 - arrived
      life.fall = Math.pow(1 - arrived, state.titleRiseEase)
      life.grain = entrance === 2 ? 1 : 0
      alpha = easeOut(Math.min(arrived / state.titleRiseLitBy, 1), state.titleRiseLitEase)
    }
  }
  if (leaving > 0) {
    if (exit === 0) {
      // It hangs for a moment, then goes faster and faster
      life.dissolve = leaving
      life.fall = Math.pow(leaving, state.titleFallEase)
      life.grain = state.titleGrain
      alpha *= 1 - smoothstep(progress(leaving, state.titleFallFadeAt, 1 - state.titleFallFadeAt))
    } else if (exit === 1) {
      const rush = Math.pow(leaving, state.titleFlyEase)
      life.fly = 1 + state.titleFlyGrowth * rush
      alpha *= 1 - smoothstep(progress(leaving, state.titleFlyFadeAt, 1 - state.titleFlyFadeAt))
    } else if (exit === 2) {
      life.burn = smoothstep(leaving)
      if (leaving >= 1) alpha = 0
    } else {
      // Fading out, it drifts a little towards the camera
      const gone = Math.pow(leaving, state.titleOutEase)
      alpha *= 1 - gone
      life.fly = 1 + state.titleOutGrowth * gone
    }
  }
  life.alpha = alpha
  return life
}

// The crumbling title follows the black hole's gravity: at these settings the dust travels Dust Pull and
// turns by this many radians at Dust Swirl 1
const TITLE_REFERENCE_GRAVITY = 1
// The Orbital Force at which Dust Swirl 1 turns the dust by TITLE_SWIRL_RADIANS, the knob's unit; at nature's
// 0, the default, the dust falls straight
const TITLE_REFERENCE_ORBIT = 40
const TITLE_SWIRL_RADIANS = 0.35

// What the composite is handed of the title (TitleSettings of particle_renderer.ts holds it)
export interface TitleLaid {
  alpha: number
  x: number
  y: number
  reveal: number
  dissolve: number
  pull: number
  swirl: number
  reach: number
  capture: number
  scale: number
  grain: number
  burn: number
  fall: number
}

function keepInside (center: number, half: number, inset: number, size: number) {
  const low = inset + half
  const high = size - inset - half
  return low > high ? size / 2 : Math.min(Math.max(center, low), high)
}

// The title's layout in a frame, a stage of advance (scene.ts) calls it: where its words stand, in CSS pixels,
// round the point the camera's zoom leaves where it is, and what its dust takes of the black hole's pull. The
// words never leave the frame: whatever the title's position, its size, the screen's shape, the camera's zoom
// and the letterbox bars, they stay clear of the bars and the screen's edges. A title flying past the camera is
// the one exception, it is meant to outgrow the screen. Numbers alone are handed, so a frame allocates nothing
export function layTitle (
  title: TitleLaid, life: TitleLife, sprite: TitleSprite | null, state: SimulationSettings,
  viewportWidth: number, viewportHeight: number, shortSide: number, centerX: number, centerY: number,
  cameraZoom: number, zoomX: number, zoomY: number,
  horizon: number, gravity: number, orbitalStrength: number, gravityReach: number, captureRadius: number, holeScale: number
) {
  title.alpha = sprite ? life.alpha : 0
  let titleScale = 1 + state.titlePush
  let titleX = centerX
  let titleY = centerY + state.titleOffset * shortSide
  if (sprite && sprite.textWidth > 0) {
    const widest = Math.max(viewportWidth - 2 * state.titleMargin, 1) / (sprite.textWidth * cameraZoom)
    titleScale = Math.min(titleScale, widest)
    const bar = state.letterbox * viewportHeight
    const halfWidth = sprite.textWidth * 0.5 * titleScale * cameraZoom
    const halfHeight = sprite.textHeight * 0.5 * titleScale * cameraZoom
    titleX = zoomX + (keepInside(zoomX + (titleX - zoomX) * cameraZoom, halfWidth, state.titleMargin, viewportWidth) - zoomX) / cameraZoom
    titleY = zoomY + (keepInside(zoomY + (titleY - zoomY) * cameraZoom, halfHeight, bar + state.titleMargin, viewportHeight) - zoomY) / cameraZoom
  }
  title.x = titleX
  title.y = titleY
  title.reveal = life.reveal
  title.dissolve = life.dissolve
  // The crumbling dust follows the black hole's own settings: no hole, no pull
  const pullLimit = state.titlePullLimit
  title.pull = horizon > 0 ? Math.min(Math.max(gravity / TITLE_REFERENCE_GRAVITY, -pullLimit), pullLimit) : 0
  title.swirl = title.pull * Math.min(Math.max(orbitalStrength / TITLE_REFERENCE_ORBIT, -pullLimit), pullLimit) *
    TITLE_SWIRL_RADIANS * state.titleSwirl
  title.reach = gravityReach * holeScale
  title.capture = captureRadius * holeScale
  title.scale = titleScale * life.fly
  title.grain = life.grain
  title.burn = life.burn
  title.fall = life.fall
}
