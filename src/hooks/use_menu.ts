import { useEffect, useRef } from 'react'

// What every menu of the page does alike under a pointer: where it stands against the point it was asked at, and what the press that
// puts it away does (docs/ux_deck.md, "Menus under a pointer")

/** A menu's margin from the window's edges */
export const EDGE = 8
// How far beside its point a menu stands that fits neither under nor over it: clear of the pointer
const BESIDE = 24

interface Point {
  x: number
  // Where the menu begins under its point, and where it ends over it
  under: number
  over: number
}

/** Where a menu of this size stands: under its point, over it where there is no room, else beside it, on it only in a window too small for
 * all three */
export function placeMenu ({ x, under, over }: Point, width: number, height: number) {
  const [right, foot] = [window.innerWidth - EDGE, window.innerHeight - EDGE]
  const left = Math.max(EDGE, Math.min(x, right - width))
  if (under + height <= foot) return { left, top: under }
  if (over - height >= EDGE) return { left, top: over - height }
  const top = Math.max(EDGE, Math.min(over, foot - height))
  if (x + BESIDE + width <= right) return { left: x + BESIDE, top }
  return { left: x - BESIDE - width >= EDGE ? x - BESIDE - width : left, top }
}

// What the press that puts a menu away still works: the way to another menu, and the bar, which goes from tool to tool by one press
const WORKS = '[aria-haspopup="menu"], [data-row-grip], [data-deck-bar] button, [data-deck-bar] input'
// A finger's click comes this long after its lift at the latest, ms
const CLICK_COMES_MS = 400
// A second click this soon makes a double click of the two, and the first was the menu's, ms
const DOUBLE_MS = 600

// Keeps a press from all that lies under it, its click too. The press itself is over by now for every listener on the window
function spend (event: PointerEvent) {
  event.preventDefault()
  event.stopPropagation()
  let timer = 0
  const drop = (late: Event) => {
    late.preventDefault()
    late.stopPropagation()
    if (late.type === 'click') end()
  }
  const lift = () => { timer = window.setTimeout(end, CLICK_COMES_MS) }
  const kinds = ['mousedown', 'mouseup', 'click'] as const
  const end = () => {
    window.clearTimeout(timer)
    for (const kind of kinds) window.removeEventListener(kind, drop, true)
    window.removeEventListener('pointerup', lift, true)
    window.removeEventListener('pointercancel', end, true)
    window.removeEventListener('pointerdown', end, true)
  }
  for (const kind of kinds) window.addEventListener(kind, drop, true)
  window.addEventListener('pointerup', lift, true)
  window.addEventListener('pointercancel', end, true)
  window.addEventListener('dblclick', drop, true)
  window.setTimeout(() => window.removeEventListener('dblclick', drop, true), DOUBLE_MS)
  // The next press is its own, whatever became of this one
  window.setTimeout(() => window.addEventListener('pointerdown', end, true))
}

/**
 * Closes a menu by a press outside it. The main button's press does that alone and works nothing under it (`spent`: the focus may go
 * back to where the menu was opened from), but where it goes to another menu or along the bar; another button's goes on, so a right
 * click on another row opens that row's menu at once
 */
export function useOutsidePress (open: boolean, holds: (target: Node) => boolean, close: (spent: boolean) => void) {
  const live = useRef({ holds, close })
  live.current = { holds, close }
  useEffect(() => {
    if (!open) return
    const press = (event: PointerEvent) => {
      const target = event.target as Node
      if (live.current.holds(target)) return
      const spent = event.button === 0 && !(target instanceof Element && target.closest(WORKS))
      if (spent) spend(event)
      live.current.close(spent)
    }
    document.addEventListener('pointerdown', press, true)
    return () => document.removeEventListener('pointerdown', press, true)
  }, [open])
}
