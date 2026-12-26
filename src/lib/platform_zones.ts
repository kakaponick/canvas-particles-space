// What vertical video platforms lay over a film: their buttons, a post's name and caption, their header. A film made
// for them ("platforms") keeps its words out: its subtitles stand in the middle they all leave free, and a caption
// drawn under one is told as the frames are drawn (film_captions.ts).
//
// No platform publishes a map for ordinary posts, and the guides that measure the apps disagree by 100 px and more
// (November 2026). These zones are the larger organic measurements on a 1080 x 1920 frame (vidova.ai, creatora.be),
// short of the ad specs (toolswebpro.com, reap.video: Meta's Reels ads 269 px top and 672 bottom, TikTok's In-Feed ads
// 240 and 660, Google's vertical ads 288 and 672), which keep room for a call to action an ordinary post has not.
// Shares of the frame.

export interface PlatformZone {
  // What lies there, in the words a note says it with
  what: string
  left: number
  top: number
  right: number
  bottom: number
}

export interface Platform {
  name: string
  zones: PlatformZone[]
}

export const PLATFORMS = {
  reels: {
    name: 'Instagram Reels',
    zones: [
      { what: 'header', left: 0, top: 0, right: 1, bottom: 220 / 1920 },
      { what: 'buttons', left: 950 / 1080, top: 0.48, right: 1, bottom: 1 },
      { what: 'name, caption and sound', left: 0, top: 1 - 430 / 1920, right: 1, bottom: 1 }
    ]
  },
  tiktok: {
    name: 'TikTok',
    zones: [
      { what: 'header', left: 0, top: 0, right: 1, bottom: 150 / 1920 },
      { what: 'buttons', left: 940 / 1080, top: 0.4, right: 1, bottom: 1 },
      { what: 'name, caption and sound', left: 0, top: 1 - 484 / 1920, right: 1, bottom: 1 }
    ]
  },
  shorts: {
    name: 'YouTube Shorts',
    zones: [
      { what: 'search and menu', left: 0, top: 0, right: 1, bottom: 180 / 1920 },
      { what: 'buttons', left: 930 / 1080, top: 0.45, right: 1, bottom: 1 },
      { what: 'title, channel and Subscribe', left: 0, top: 1 - 420 / 1920, right: 1, bottom: 1 }
    ]
  }
} satisfies Record<string, Platform>

export type PlatformName = keyof typeof PLATFORMS
export const PLATFORM_NAMES = Object.keys(PLATFORMS) as PlatformName[]

// The frame the zones are measured on, width over height
const SCREEN_ASPECT = 9 / 16

/**
 * A platform's zones on a `width` by `height` frame, in shares of it. Another shape is shown whole in the 9:16 screen,
 * as large as fits, centred between bars (square or wide letterboxed, taller pillarboxed): a zone is carried from the
 * screen onto the picture and cut at its edges, and one on a bar alone is not over the film.
 */
export function zonesOnFrame (name: PlatformName, width: number, height: number): PlatformZone[] {
  const aspect = width / height
  // The picture inside the screen, in shares of the screen
  const shownWidth = Math.min(1, aspect / SCREEN_ASPECT)
  const shownHeight = Math.min(1, SCREEN_ASPECT / aspect)
  const startX = (1 - shownWidth) / 2
  const startY = (1 - shownHeight) / 2
  const onFrame = (share: number, start: number, shown: number) => Math.min(Math.max((share - start) / shown, 0), 1)
  const zones: PlatformZone[] = []
  for (const zone of PLATFORMS[name].zones) {
    const placed = {
      what: zone.what,
      left: onFrame(zone.left, startX, shownWidth),
      top: onFrame(zone.top, startY, shownHeight),
      right: onFrame(zone.right, startX, shownWidth),
      bottom: onFrame(zone.bottom, startY, shownHeight)
    }
    if (placed.right > placed.left && placed.bottom > placed.top) zones.push(placed)
  }
  return zones
}

/**
 * The middle all of `platforms` leave free on a frame, in shares of it: below their headers, above their captions,
 * inside their buttons where those reach down beside it. `side`: the share from either edge a block centred on the
 * frame keeps clear of.
 */
export function freeMiddle (platforms: readonly PlatformName[], width = 1080, height = 1920) {
  let top = 0
  let bottom = 1
  let side = 0
  for (const name of platforms) {
    for (const zone of zonesOnFrame(name, width, height)) {
      if (zone.left <= 0 && zone.right >= 1) {
        if (zone.top <= 0) top = Math.max(top, zone.bottom)
        else bottom = Math.min(bottom, zone.top)
      } else {
        side = Math.max(side, zone.left <= 0 ? zone.right : 1 - zone.left)
      }
    }
  }
  return { top, bottom, side }
}
