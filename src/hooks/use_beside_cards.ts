import { useLayoutEffect, type RefObject } from 'react'
import { useWorkspace } from '../store/workspace_store'
import { NARROW } from './use_narrow'

// CSS pixels between a card and what moves beside it
const NAV_GAP = 12

/**
 * A floating card would hide what stands at the scene's lower right, which moves to the card's left instead
 * (--nav-shift, as beside a stack docked at the right). Measured when the deck or window changes, never each frame,
 * written to the element's style; on a narrow screen it stays put
 */
export function useBesideCards (ref: RefObject<HTMLElement | null>, shown: boolean) {
  useLayoutEffect(() => {
    const nav = ref.current
    if (!shown || !nav) return
    const place = () => {
      const now = nav.getBoundingClientRect()
      const shift = parseFloat(nav.style.getPropertyValue('--nav-shift')) || 0
      const home = { left: now.left + shift, right: now.right + shift, top: now.top, bottom: now.bottom }
      let edge = Infinity
      if (!window.matchMedia(NARROW).matches) {
        for (const card of document.querySelectorAll('[data-card]')) {
          if (card.closest('[data-stack]')) continue
          const rect = card.getBoundingClientRect()
          if (rect.width > 0 && rect.left < home.right && rect.right > home.left && rect.top < home.bottom && rect.bottom > home.top) edge = Math.min(edge, rect.left)
        }
      }
      const next = edge === Infinity ? 0 : Math.max(0, home.right - (edge - NAV_GAP))
      // No room left of the card: it stays, and the card's own close uncovers it
      const fits = home.left - next >= NAV_GAP
      nav.style.setProperty('--nav-shift', `${fits ? Math.round(next) : 0}px`)
    }
    place()
    const cards = new ResizeObserver(place)
    const watch = () => {
      cards.disconnect()
      for (const card of document.querySelectorAll('[data-card]')) cards.observe(card)
    }
    watch()
    // After the deck has drawn its change, one measure however many changes a frame holds. A card being dragged changes
    // no place till let go
    let asked = 0
    const unsubscribe = useWorkspace.subscribe((state, previous) => {
      if (asked !== 0 || (state.open === previous.open && state.places === previous.places && state.peek === previous.peek && state.list === previous.list)) return
      asked = requestAnimationFrame(() => {
        asked = 0
        watch()
        place()
      })
    })
    window.addEventListener('resize', place)
    return () => {
      cancelAnimationFrame(asked)
      cards.disconnect()
      unsubscribe()
      window.removeEventListener('resize', place)
    }
  }, [ref, shown])
}
