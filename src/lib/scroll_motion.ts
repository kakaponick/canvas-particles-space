// How everything the wheel moves goes, over the scene, over a film and in the panels: as Lenis scrolls a page
// (github.com/darkroomengineering/lenis, its `lerp` at 0.1). The wheel moves a goal, and every frame covers the same
// share of the way left to it by the clock, whatever the frame rate, so the notches of a wheel run into one motion

// Times a second the way left falls e times: Lenis's tenth of a 60 Hz frame
export const SCROLL_RATE = 6
// The longest tick a frame counts, s: after a stall nothing leaps
const TICK_MOST = 0.05
// A way left shorter than this is covered whole, CSS pixels: less than a pixel of any screen
const PIXELS_THERE = 0.05
// A line of a wheel that counts in lines, three of them a notch, which other wheels count as 100 pixels
const LINE_PIXELS = 33

/**
 * The wheel's turn in CSS pixels, across and down. Its mode is read before its deltas: asked the other way round,
 * Firefox counts in pixels by a line height it takes from the page
 */
export function wheelTurn (event: WheelEvent) {
  const { deltaMode } = event
  const unit = deltaMode === WheelEvent.DOM_DELTA_LINE ? LINE_PIXELS : deltaMode === WheelEvent.DOM_DELTA_PAGE ? window.innerHeight : 1
  return { x: event.deltaX * unit, y: event.deltaY * unit }
}

/** The seconds a frame at `now` counts since `was`, both by the page's clock, ms */
export const tickSeconds = (now: number, was: number) => Math.min(Math.max(now - was, 0) / 1000, TICK_MOST)

/** The share of the way left that a motion covers in `seconds` */
export const scrollShare = (seconds: number, rate = SCROLL_RATE) => -Math.expm1(-rate * seconds)

/** What of `left` CSS pixels a frame covers, all of them once they are too few to see */
export const scrolledBy = (left: number, seconds: number) => Math.abs(left) < PIXELS_THERE ? left : left * scrollShare(seconds)

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export interface Scroller {
  /** The wheel turned by so many pixels across and down, `at` its event's time: at once under reduced motion */
  turn: (x: number, y: number, at: number) => void
  stop: () => void
  moving: () => boolean
}

/** A motion made of the wheel's pixels: `move` is handed each frame's share of them, and says false where it goes no further, which drops the rest */
export function createScroller (move: (x: number, y: number) => boolean): Scroller {
  let leftX = 0
  let leftY = 0
  let frame = 0
  let tickAt = 0
  const stop = () => {
    if (frame) cancelAnimationFrame(frame)
    frame = 0
    leftX = 0
    leftY = 0
  }
  const tick = (now: number) => {
    const seconds = tickSeconds(now, tickAt)
    tickAt = Math.max(now, tickAt)
    const x = scrolledBy(leftX, seconds)
    const y = scrolledBy(leftY, seconds)
    leftX -= x
    leftY -= y
    if ((x !== 0 || y !== 0) && !move(x, y) || leftX === 0 && leftY === 0) stop()
    else frame = requestAnimationFrame(tick)
  }
  return {
    turn: (x, y, at) => {
      if (reducedMotion()) {
        stop()
        move(x, y)
        return
      }
      leftX += x
      leftY += y
      if (frame) return
      tickAt = at
      frame = requestAnimationFrame(tick)
    },
    stop,
    moving: () => frame !== 0
  }
}
