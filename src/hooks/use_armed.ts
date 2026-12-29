import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'

// How far the pointer goes from the armed button, past the nearest it came, before the act is dropped, px: armed from a menu, it has yet
// to come to the button, and going to it is no leaving
const GONE_PX = 48
// A press this soon after the arming is the first one's double, ms: it does nothing
const DOUBLE_MS = 400

/** How the button that acts looks, wherever it is armed; its size is its place's */
export const ARMED_BUTTON = 'flex items-center justify-center bg-destructive/30 text-micro font-medium text-foreground transition-colors duration-100 hover:bg-destructive/40 focus-visible:-outline-offset-2 focus-visible:outline-destructive'

/**
 * An act that no step brings back after a reload, armed in place: the first press puts a second button where
 * the pressed one stood, its label the verb again, on a `destructive` ground, and the press on that one acts. The second button takes the focus, and
 * takes neither the first press's double nor a key held down since. Escape, the focus or the pointer leaving
 * it, and a change of what it names (`names`) put the first button back; Escape and the pointer give it the
 * focus again.
 *
 *   const { armed, arm, pressed, second, leave } = useArmed(film.id, () => remove(film.id))
 *   <li onPointerLeave={leave}>
 *     {armed ? <button {...second}>Remove</button> : <button ref={pressed} onClick={arm}>...</button>}
 */
export function useArmed (names: string, act: (event: MouseEvent<HTMLButtonElement>) => void) {
  const [armed, setArmed] = useState(false)
  // The button that arms, and the one that acts
  const pressed = useRef<HTMLButtonElement>(null)
  const acting = useRef<HTMLButtonElement>(null)
  const armedAt = useRef(0)
  const giveBack = useRef(false)

  // The buttons are put in each other's place in one commit, so the focus passes between them and never falls
  // to the page. The list they stand in is not scrolled for it
  useLayoutEffect(() => {
    if (armed) acting.current?.focus({ preventScroll: true })
    else if (giveBack.current) pressed.current?.focus({ preventScroll: true })
    giveBack.current = false
  }, [armed])
  useEffect(() => {
    giveBack.current = acting.current !== null && acting.current === document.activeElement
    setArmed(false)
  }, [names])

  const disarm = () => {
    giveBack.current = true
    setArmed(false)
  }
  useEffect(() => {
    if (!armed) return
    let nearest = Infinity
    const move = (event: globalThis.PointerEvent) => {
      const box = acting.current?.getBoundingClientRect()
      if (!box || event.pointerType === 'touch' || acting.current?.matches(':focus-visible')) return
      const far = Math.hypot(Math.max(box.left - event.clientX, 0, event.clientX - box.right), Math.max(box.top - event.clientY, 0, event.clientY - box.bottom))
      nearest = Math.min(nearest, far)
      if (far > nearest + GONE_PX) disarm()
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [armed])

  return {
    armed,
    pressed,
    arm: () => {
      armedAt.current = performance.now()
      setArmed(true)
    },
    // Goes on what holds the button, a row or the button's own place
    leave: (event: PointerEvent<HTMLElement>) => {
      // A finger leaves with every lift, before the press it made is told; and the keyboard's button is the
      // keyboard's to leave
      if (!armed || event.pointerType === 'touch' || acting.current?.matches(':focus-visible')) return
      disarm()
    },
    second: {
      ref: acting,
      type: 'button' as const,
      // Escape is this button's before it is a card's or a panel's
      'data-escape-cancels': '',
      onClick: (event: MouseEvent<HTMLButtonElement>) => {
        // The press by the hand's own time: a page at work (a video being drawn) may hear it late
        if (event.timeStamp - armedAt.current < DOUBLE_MS) return
        setArmed(false)
        act(event)
      },
      onBlur: () => setArmed(false),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault()
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        disarm()
      }
    }
  }
}
