import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'

// The name of a control drawn as a mark alone, for the keyboard and for a finger: a mouse reads a control's
// `title` by resting on it, and neither of those can. So the same words stand beside the control while it
// holds the keyboard's focus, and for a moment after a finger's long press, which then presses nothing. One
// element for the page, mounted once; it reads the control it is shown for, so no control builds a tip

// The marks of a film's timeline, whose titles name them; their names say which keyframe or lane they act on as well
const DOCK_MARK = '[data-dock-mark]'
// The controls that are marks: the bar's tools, a card's own buttons, a preset row's acts, the cluster over the scene,
// the timeline's
const TIPPED = `[data-deck-bar] button[title], [data-card] > header button[title], [data-preset-acts] button[title], [data-scene-nav] button[title], ${DOCK_MARK}`
const LONG_PRESS_MS = 500
const LONG_PRESS_SLOP = 8
// How long a finger's tip stays after the finger lifts, ms
const SHOWN_AFTER_PRESS_MS = 1800
// How long after a long press lifts the click it makes is taken for the lift's, ms
const SWALLOWED_FOR_MS = 400
const GAP = 6
// What a tip is read from: a press of the control it stands beside may change them
const SAID = { attributeFilter: ['title', 'aria-label', 'aria-expanded'] }

interface Tip {
  text: string
  // The control's box, which the tip stands under, or over where the window ends under it
  left: number
  right: number
  top: number
  bottom: number
  // The sides of the menu the control is an item of: the tip stands beside the menu, level with the item,
  // so it covers no item the arrows go to next
  menu: { left: number, right: number } | null
}

// A control's name, where it shows none, and what its title says of it: 'Changed' over 'What stands off its
// default'. A count the name carries for a screen reader (', 3 settings') is left to the control's own mark
const tipOf = (control: Element): Tip | null => {
  // A control whose menu stands open under it: the menu is what it says
  if (control.getAttribute('aria-expanded') === 'true' && control.getAttribute('aria-haspopup') !== null) return null
  const title = control.getAttribute('title') ?? ''
  const named = (control.textContent ?? '').trim() === '' && !control.matches(DOCK_MARK) ? (control.getAttribute('aria-label') ?? '').split(/[,:.]/)[0].trim() : ''
  // One of the two may say the other already ('Enter fullscreen', 'Fullscreen'): the longer alone
  const [name, said] = [named.toLowerCase(), title.toLowerCase()]
  const text = !named || said.includes(name) ? title : name.includes(said) ? named : `${named}\n${title}`
  if (!text) return null
  const { left, right, top, bottom } = control.getBoundingClientRect()
  const menu = control.closest('[role="menu"]')?.getBoundingClientRect()
  return { text, left, right, top, bottom, menu: menu ? { left: menu.left, right: menu.right } : null }
}

function Tips () {
  const [tip, setTip] = useState<Tip | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  // The tip found a place in the window, and is seen
  const drawn = useRef(false)

  useEffect(() => {
    let press: { x: number, y: number, timer: number } | null = null
    // The press was a long one, till a moment after its lift
    let long = false
    // It showed a tip: the click that ends it is not a press of the control
    let swallow = false
    // Where it was pressed: a control carried from there leaves its tip
    let from = { x: 0, y: 0 }
    let leaving = 0
    // Awake only while a tip shows: what its control says changes under it (Undo's step taken back), and it is read again
    const watch = new MutationObserver(([{ target }]) => { show(target as Element) })
    const hide = () => {
      window.clearTimeout(leaving)
      watch.disconnect()
      setTip(null)
    }
    // Whether the tip is seen: a control may have nothing to say, or its tip no room
    const show = (control: Element) => {
      flushSync(() => setTip(tipOf(control)))
      if (drawn.current) watch.observe(control, SAID)
      else hide()
      return drawn.current
    }
    const endPress = () => {
      if (press) window.clearTimeout(press.timer)
      press = null
    }
    let asked = 0
    const handleFocus = (event: FocusEvent) => {
      // The lift of a long press gives its control the focus before the click: the press's tip stays
      if (swallow) return
      const target = event.target as Element | null
      const control = target?.closest?.(TIPPED)
      window.cancelAnimationFrame(asked)
      hide()
      // The keyboard's focus alone: a pressed control needs no name said. Read a frame on, once what the
      // key did stands (a menu opened under the control, the focus gone on into it)
      if (control && target?.matches(':focus-visible')) {
        asked = window.requestAnimationFrame(() => { if (document.activeElement === target) show(control) })
      }
    }
    const handleBlur = () => { if (!swallow) hide() }
    const handlePointerDown = (event: PointerEvent) => {
      long = false
      swallow = false
      endPress()
      hide()
      if (event.pointerType !== 'touch') return
      const control = (event.target as Element).closest(TIPPED)
      if (!control) return
      press = {
        x: event.clientX,
        y: event.clientY,
        timer: window.setTimeout(() => {
          press = null
          long = true
          from = { x: event.clientX, y: event.clientY }
          // With no tip to read the press is a press, however long
          swallow = show(control)
        }, LONG_PRESS_MS)
      }
    }
    const handlePointerMove = (event: PointerEvent) => {
      if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > LONG_PRESS_SLOP) endPress()
      if (long && swallow && Math.hypot(event.clientX - from.x, event.clientY - from.y) > LONG_PRESS_SLOP) hide()
    }
    const handlePointerUp = () => {
      endPress()
      if (!long) return
      if (swallow) leaving = window.setTimeout(hide, SHOWN_AFTER_PRESS_MS)
      // The click a browser makes of the lift comes at once or not at all: a later one is a press of its own
      window.setTimeout(() => {
        long = false
        swallow = false
      }, SWALLOWED_FOR_MS)
    }
    const handleClick = (event: MouseEvent) => {
      if (!swallow) return
      swallow = false
      event.preventDefault()
      event.stopPropagation()
    }
    // A finger's long press on a control asks the browser for its own menu, which has nothing for a button; and a mark of
    // the timeline stands on a lane, whose menu would open over what the press asked for
    const handleContextMenu = (event: MouseEvent) => {
      const control = press || long ? (event.target as Element).closest(TIPPED) : null
      if (!control) return
      event.preventDefault()
      if (control.matches(DOCK_MARK)) event.stopPropagation()
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      swallow = false
      if (event.key === 'Escape') hide()
    }
    document.addEventListener('focusin', handleFocus)
    document.addEventListener('focusout', handleBlur)
    document.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true })
    document.addEventListener('pointermove', handlePointerMove, { capture: true, passive: true })
    document.addEventListener('pointerup', handlePointerUp, { capture: true })
    document.addEventListener('pointercancel', handlePointerUp, { capture: true })
    document.addEventListener('click', handleClick, { capture: true })
    document.addEventListener('contextmenu', handleContextMenu, { capture: true })
    document.addEventListener('keydown', handleKeyDown)
    window.addEventListener('resize', hide)
    // Its control may move under it
    document.addEventListener('scroll', hide, { capture: true, passive: true })
    return () => {
      document.removeEventListener('scroll', hide, { capture: true })
      window.cancelAnimationFrame(asked)
      endPress()
      window.clearTimeout(leaving)
      watch.disconnect()
      document.removeEventListener('focusin', handleFocus)
      document.removeEventListener('focusout', handleBlur)
      document.removeEventListener('pointerdown', handlePointerDown, { capture: true })
      document.removeEventListener('pointermove', handlePointerMove, { capture: true })
      document.removeEventListener('pointerup', handlePointerUp, { capture: true })
      document.removeEventListener('pointercancel', handlePointerUp, { capture: true })
      document.removeEventListener('click', handleClick, { capture: true })
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true })
      document.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('resize', hide)
    }
  }, [])

  // Under its control and inside the window: placed once it is measured, before it is painted
  useLayoutEffect(() => {
    const element = ref.current
    drawn.current = false
    if (!element || !tip) return
    // Measured from the window's edge: where the last words stood, longer ones would be folded to the room right of there
    element.style.left = '0'
    const { width, height } = element.getBoundingClientRect()
    if (tip.menu) {
      // Beside the menu, on the side that has the room; with none on either (a menu as wide as the screen)
      // no tip at all, since any place for it is over an item
      const right = tip.menu.right + GAP + width <= window.innerWidth - GAP
      if (!right && tip.menu.left - GAP - width < GAP) return
      element.style.left = `${Math.round(right ? tip.menu.right + GAP : tip.menu.left - GAP - width)}px`
      element.style.top = `${Math.round(Math.min(Math.max(tip.top, GAP), window.innerHeight - height - GAP))}px`
      element.style.visibility = 'visible'
      drawn.current = true
      return
    }
    const middle = (tip.left + tip.right) / 2
    const left = Math.min(Math.max(middle - width / 2, GAP), window.innerWidth - width - GAP)
    const under = tip.bottom + GAP + height <= window.innerHeight - GAP
    element.style.left = `${Math.round(left)}px`
    element.style.top = `${Math.round(under ? tip.bottom + GAP : tip.top - GAP - height)}px`
    element.style.visibility = 'visible'
    drawn.current = true
  }, [tip])

  if (!tip) return null
  return createPortal(
    <div
      ref={ref}
      // The eye's: a screen reader has the control's name and its title already
      aria-hidden="true"
      data-tip=""
      style={{ visibility: 'hidden' }}
      className="pointer-events-none fixed left-0 top-0 z-[90] max-w-[min(18rem,calc(100vw-0.75rem))] whitespace-pre-line bg-foreground px-2 py-1 text-micro font-medium leading-4 text-background forced-colors:border forced-colors:border-[CanvasText]"
    >
      {tip.text}
    </div>,
    document.body
  )
}

export default Tips
