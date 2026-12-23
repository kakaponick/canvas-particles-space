// The wheel in whatever scrolls on the page (a card, a stack, a menu, the sheet of controls, the film library), carried
// as it is over the scene (scroll_motion.ts). One listener for all of them: a new list that scrolls asks for nothing. A
// finger, the keys and the bar itself scroll as the browser has them, and so does everything under reduced motion
import { reducedMotion, scrolledBy, tickSeconds, wheelTurn } from './scroll_motion'

interface Run {
  // Where the list stands, finer than the browser keeps it, where it is going, and where the browser put it last
  at: number
  to: number
  put: number
}

const runs = new Map<HTMLElement, Run>()
let frame = 0
let tickAt = 0
// Another hand on the list (its bar, a key, a row brought into sight) has moved it by more than the browser's rounding
const ROUNDING = 1

const roomOf = (list: HTMLElement) => list.scrollHeight - list.clientHeight

function tick (now: number) {
  frame = 0
  const seconds = tickSeconds(now, tickAt)
  tickAt = Math.max(now, tickAt)
  for (const [list, run] of runs) {
    if (!list.isConnected || Math.abs(list.scrollTop - run.put) > ROUNDING) {
      runs.delete(list)
      continue
    }
    run.at += scrolledBy(run.to - run.at, seconds)
    list.scrollTop = run.at
    run.put = list.scrollTop
    if (run.at === run.to) runs.delete(list)
  }
  if (runs.size > 0) frame = requestAnimationFrame(tick)
}

// The list the wheel turns, from what is under the pointer outward: the first with a way left to go, or one that lets
// nothing past it, or one still on its way to its end
function listUnder (event: WheelEvent, down: number) {
  for (const part of event.composedPath()) {
    if (!(part instanceof HTMLElement)) continue
    const room = roomOf(part)
    if (room < 1) continue
    const { overflowY, overscrollBehaviorY } = getComputedStyle(part)
    if (overflowY !== 'auto' && overflowY !== 'scroll') continue
    const run = runs.get(part)
    if (run || overscrollBehaviorY !== 'auto' || (down < 0 ? part.scrollTop > 0 : part.scrollTop < room - ROUNDING)) return part
  }
  return null
}

function handleWheel (event: WheelEvent) {
  // Ctrl is the browser's zoom, Shift its scroll across
  if (event.defaultPrevented || !event.cancelable || event.ctrlKey || event.shiftKey || reducedMotion()) return
  const { x, y } = wheelTurn(event)
  if (y === 0 || Math.abs(x) > Math.abs(y)) return
  const list = listUnder(event, y)
  if (!list) return
  event.preventDefault()
  let run = runs.get(list)
  if (!run) {
    run = { at: list.scrollTop, to: list.scrollTop, put: list.scrollTop }
    runs.set(list, run)
  }
  run.to = Math.min(Math.max(run.to + y, 0), roomOf(list))
  if (frame) return
  tickAt = event.timeStamp
  frame = requestAnimationFrame(tick)
}

/** Every list of the page scrolls by the wheel as the scene does */
export function startPanelScroll () {
  window.addEventListener('wheel', handleWheel, { passive: false })
  // A press takes hold of the list where it stands
  window.addEventListener('pointerdown', () => runs.clear(), { capture: true, passive: true })
}
