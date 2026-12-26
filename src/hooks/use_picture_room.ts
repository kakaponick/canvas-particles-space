import { useLayoutEffect, type RefObject } from 'react'
import { filmSource } from '../lib/film_session'
import { useFilmStore } from '../store/film_store'

// The picture's margin in its frame, and over it where the fitted picture would come under the bar's end, in px
const MARGIN = 12
const UNDER_BAR = 60
// The least distance the picture keeps from the bar's end, in px
const CLEAR = 8

// Whether a picture of this shape, fitted into the frame with the plain margin, would come under the bar's end. One of
// no shape of its own (a film that takes the stage's, or none read yet) fills the frame
function comesUnder (frame: DOMRect, bar: DOMRect, shape: number | null) {
  const room = { width: frame.width - 2 * MARGIN, height: frame.height - 2 * MARGIN }
  if (room.width <= 0 || room.height <= 0) return true
  const width = shape === null ? room.width : Math.min(room.width, room.height * shape)
  const height = shape === null ? room.height : width / shape
  const right = frame.left + (frame.width + width) / 2
  const top = frame.top + (frame.height - height) / 2
  return right > bar.left - CLEAR && top < bar.bottom + CLEAR
}

/**
 * Gives the film's picture the whole of its frame, and keeps it from under the bar's end (the Close films button), which
 * lies over the stage's corner: the frame's `--picture-top` is its margin at the top, larger only where the two would
 * meet. Written before the frame is painted, as the frame or the bar takes another size
 */
export function usePictureRoom (frame: RefObject<HTMLElement>) {
  const facts = useFilmStore(state => state.facts)
  useLayoutEffect(() => {
    const element = frame.current
    const bar = document.querySelector('[data-deck-bar]')
    if (!element || !bar) return
    const shape = facts && filmSource()?.source.fitScreen !== true ? facts.width / facts.height : null
    const place = () => {
      const under = comesUnder(element.getBoundingClientRect(), bar.getBoundingClientRect(), shape)
      element.style.setProperty('--picture-top', `${under ? UNDER_BAR : MARGIN}px`)
    }
    place()
    const watch = new ResizeObserver(place)
    watch.observe(element, { box: 'border-box' })
    watch.observe(bar, { box: 'border-box' })
    return () => watch.disconnect()
  }, [facts, frame])
}
