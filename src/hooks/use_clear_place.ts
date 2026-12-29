import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { barPx, useWorkspace } from '../store/workspace_store'

// The line's room from its region's sides and from what it moves clear of, and the narrowest it is put in
// beside a card, or the view's controls on a phone, before it goes past it instead, CSS pixels
const SIDE_ROOM = 16
const CLEAR_ROOM = 12
const NARROWEST = 200
// The nearest the line's plate comes to the window's edge, CSS pixels
const EDGE_ROOM = 8
// How long a card takes to come in (card-in, index.css), ms: the place is measured again once it stands
const CARD_IN_MS = 200

// Where a line has its place, CSS pixels of the window
export interface ClearRegion {
  // The sides it stands between, in the middle of them while nothing is in its way
  left: number
  right: number
  // How far from the window's edge it stands, the foot or the top (`edge`)
  off: number
  // The place its own left and its own edge are counted from: 0 where it is fixed to the window
  from: { left: number, off: number }
}

export interface ClearOptions {
  region: (line: HTMLElement) => ClearRegion | null
  edge?: 'bottom' | 'top'
  // What it may not stand under: a constant selector
  clearOf?: string
  // What stands in the same place and moves with it, found anew each time
  also?: string
  // How much farther from the edge one of the elements stands
  raised?: (element: HTMLElement) => number
  // Its region takes another size with this element
  watch?: RefObject<HTMLElement | null>
  // The cards may be others once this is
  key?: string
}

/**
 * The place of a line of words over the picture, clear of the cards: in the middle of its region, by the window's foot
 * or top, unless a card stands there (a peek, a floating card, a phone's sheet) or the view's controls do: then on the
 * free side of them, the side that holds the middle or else the wider, and where neither has room for it, past them.
 * Written to the elements' own style, and measured when the deck changes, the window does or the line's words do, never
 * a frame; the first element is the line, the rest stand where it stands
 */
export function useClearPlace (refs: readonly RefObject<HTMLElement | null>[], { region, edge = 'bottom', clearOf = '[data-card]', also, raised, watch, key = '' }: ClearOptions) {
  const place = useRef(() => {})
  place.current = () => {
    const line = refs[0].current
    if (!line) return
    const width = window.innerWidth
    const height = window.innerHeight
    const within = region(line)
    if (!within) {
      for (const { current } of refs) if (current) current.style.left = current.style[edge] = current.style.maxWidth = ''
      return
    }
    const { left, right, from } = within
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const natural = Math.min(0.84 * width, right - left - 2 * SIDE_ROOM, 40 * rem)
    const middle = (left + right) / 2
    // What stands in the line's place may be taller than the line
    const lineHeight = Math.max(...refs.map(({ current }) => current?.offsetHeight ?? 0))
    // Its widest phrase with the plate's own padding
    const style = getComputedStyle(line)
    let widest = 0
    for (const phrase of line.children) if (getComputedStyle(phrase).whiteSpace === 'nowrap') widest = Math.max(widest, (phrase as HTMLElement).offsetWidth)
    widest += (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
    // Each by how far its near and its far side stand from the edge
    const obstacles: { left: number, right: number, near: number, far: number }[] = []
    for (const element of document.querySelectorAll(clearOf)) {
      if (element.closest('[data-stack]')) continue
      const box = element.getBoundingClientRect()
      if (box.width === 0 || box.height === 0) continue
      obstacles.push({ left: box.left, right: box.right, ...(edge === 'bottom' ? { near: height - box.bottom, far: height - box.top } : { near: box.top, far: box.bottom }) })
    }
    let off = within.off
    let spot: { centre: number, width: number } | null = null
    let moved = false
    for (let round = 0; round < 4 && !spot; round++) {
      const hits = obstacles.filter(box => box.far > off - CLEAR_ROOM && box.near < off + lineHeight + CLEAR_ROOM &&
        box.right > left + SIDE_ROOM && box.left < right - SIDE_ROOM)
      if (hits.length === 0) {
        spot = { centre: middle, width: natural }
        break
      }
      moved = true
      let spans: [number, number][] = [[left + SIDE_ROOM, right - SIDE_ROOM]]
      for (const box of hits) {
        spans = spans.flatMap(([start, end]): [number, number][] => {
          const cutFrom = box.left - CLEAR_ROOM
          const cutTo = box.right + CLEAR_ROOM
          if (cutTo <= start || cutFrom >= end) return [[start, end]]
          return [[start, Math.min(end, cutFrom)], [Math.max(start, cutTo), end]].filter(([a, b]) => b > a) as [number, number][]
        })
      }
      // A place beside them holds the line's widest phrase whole, which never breaks: narrower, the phrase
      // would run out of the plate and under the card (large text)
      const roomy = spans.filter(([start, end]) => end - start >= Math.max(Math.min(NARROWEST, natural), widest))
      const past = Math.max(...hits.map(box => box.far)) + CLEAR_ROOM
      // Past them it may be out of the window or under the bar: then it is folded into the widest place there is
      const seen = past + lineHeight <= height - (edge === 'bottom' ? barPx(rem) : 0)
      const span = roomy.find(([start, end]) => start <= middle && middle <= end) ?? (seen ? roomy : spans).sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0]
      if (span) {
        const spanWidth = Math.min(span[1] - span[0], natural)
        const centre = Math.min(Math.max(middle, span[0] + spanWidth / 2), span[1] - spanWidth / 2)
        spot = { centre: Math.max(centre, EDGE_ROOM + spanWidth / 2), width: spanWidth }
        break
      }
      off = past
    }
    const elements = refs.map(ref => ref.current)
    for (const element of [...elements, also ? document.querySelector<HTMLElement>(also) : null]) {
      if (!element) continue
      // Unmoved, the line keeps the place its classes give it
      element.style.left = moved && spot ? `${Math.round(spot.centre - from.left)}px` : ''
      element.style[edge] = moved ? `${Math.round(off - from.off + (raised?.(element) ?? 0))}px` : ''
      // The place is the most the line takes: its plate stays as wide as its words
      if (elements.includes(element)) element.style.maxWidth = moved && spot ? `${Math.round(spot.width)}px` : ''
    }
  }
  // After every drawing of the line: its words may have changed its height
  useLayoutEffect(() => place.current())
  useEffect(() => {
    let timer = 0
    const again = () => {
      place.current()
      window.clearTimeout(timer)
      timer = window.setTimeout(() => place.current(), CARD_IN_MS)
    }
    // At the next frame: a place written while sizes are told may give the line another size, which is told again
    let asked = 0
    const soon = () => {
      cancelAnimationFrame(asked)
      asked = requestAnimationFrame(() => place.current())
    }
    const cards = new ResizeObserver(soon)
    const watchCards = () => {
      cards.disconnect()
      for (const element of document.querySelectorAll(clearOf)) cards.observe(element)
    }
    // The deck draws its change first
    const drawn = () => requestAnimationFrame(() => {
      watchCards()
      again()
    })
    const unsubscribe = useWorkspace.subscribe(drawn)
    const own = new ResizeObserver(soon)
    if (refs[0].current) own.observe(refs[0].current)
    if (watch?.current) own.observe(watch.current)
    window.addEventListener('resize', again)
    watchCards()
    const first = drawn()
    return () => {
      unsubscribe()
      cancelAnimationFrame(first)
      cancelAnimationFrame(asked)
      cards.disconnect()
      own.disconnect()
      window.clearTimeout(timer)
      window.removeEventListener('resize', again)
    }
  }, [refs, clearOf, watch, key])
}
