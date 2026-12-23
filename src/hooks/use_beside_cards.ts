import { useLayoutEffect, type RefObject } from 'react'
import { useWorkspace } from '../store/workspace_store'

// The room between what stands over the scene's lower right corner and a card it stands beside, CSS pixels
const NAV_GAP = 12

/**
 * A card that floats over the place of what stands at the scene's lower right would hide it: it then stands beside the
 * card, on its left, as it stands beside a stack docked at the right (`--nav-shift`). Measured when the deck or the window
 * changes, never a frame, and written to the element's own style; a narrow screen's stands where it is
 */
export function useBesideCards (ref: RefObject<HTMLElement | null>, shown: boolean) {
  useLayoutEffect(() => {
    const nav = ref.current
    if (!shown || !nav) return
    const place = () => {
      const now = nav.getBoundingClientRect()
      const shift = parseFloat(nav.style.getPropertyValue('--nav-shift')) || 0
      // Where it stands with no card in its way
      const home = { left: now.left + shift, right: now.right + shift, top: now.top, bottom: now.bottom }
      let edge = Infinity
      if (window.innerWidth >= 768) {
        for (const card of document.querySelectorAll('[data-card]')) {
          if (card.closest('[data-stack]')) continue
          const rect = card.getBoundingClientRect()
          if (rect.width > 0 && rect.left < home.right && rect.right > home.left && rect.top < home.bottom && rect.bottom > home.top) edge = Math.min(edge, rect.left)
        }
      }
      const next = edge === Infinity ? 0 : Math.max(0, home.right - (edge - NAV_GAP))
      // With no room left of the card it stays, and the card's own close is the way to it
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
    // The deck draws its change first. One measure for however many changes a frame holds, and none for
    // a card on its way under the pointer, which changes no place till it is let go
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
