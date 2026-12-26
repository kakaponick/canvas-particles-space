import { useLayoutEffect, useRef, type FocusEvent, type KeyboardEvent } from 'react'

interface OneStopOptions {
  // What the up and down arrows go along: the headings, which fold, and each row's own button. Constant selectors, all
  stops: string
  // A row, and the buttons beside its own
  row: string
  acts: string
  // The row in use, `aria-current` on its own button: another one is the stop again
  current: string | undefined
  // Whether the arrows to the side go into a row's acts from here; left out, always. Where they do not, or there is
  // nowhere to go, the key is the page's
  sideways?: (target: Element) => boolean
  // What the up arrow goes to from the first
  above?: () => HTMLElement | null
}

/**
 * A list as one Tab stop. The stop is what held the focus last in it, else the row in use, else the first; the up and
 * down arrows, Home and End move it, the right arrow goes on into a row's acts and the left one back. It is written to
 * the rows themselves, whose buttons are drawn with a `tabIndex` of -1
 */
export function useOneStop ({ stops, row: rows, acts, current, sideways, above }: OneStopOptions) {
  const list = useRef<HTMLDivElement>(null)
  const stop = useRef<Element | null>(null)
  const settle = () => {
    const all = [...list.current?.querySelectorAll<HTMLElement>(stops) ?? []]
    if (!stop.current || !all.includes(stop.current as HTMLElement)) {
      stop.current = all.find(entry => entry.getAttribute('aria-current')) ?? all[0] ?? null
      // Its group is folded away: the group's name stands for it
      if (stop.current?.closest('[data-folded]')) stop.current = stop.current.closest('[data-folded]')?.querySelector('[data-group-head] > button') ?? stop.current
    }
    for (const entry of all) entry.tabIndex = entry === stop.current ? 0 : -1
  }
  useLayoutEffect(() => { stop.current = null }, [current])
  useLayoutEffect(settle)

  const ownOf = (target: Element) => {
    const row = target.closest(rows)
    return { row, own: row ? row.querySelector<HTMLElement>(stops) : target.closest<HTMLElement>(stops) }
  }
  const onFocus = (event: FocusEvent) => {
    const { own } = ownOf(event.target)
    if (!own || own === stop.current) return
    stop.current = own
    settle()
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.target instanceof HTMLInputElement) return
    const target = event.target as Element
    const { row, own } = ownOf(target)
    if (!own) return
    let next: HTMLElement | null | undefined
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      if (sideways && !sideways(target)) return
      const along = row ? [own, ...row.querySelectorAll<HTMLElement>(acts)] : [own]
      next = along[along.indexOf(target.closest('button') ?? own) + (event.key === 'ArrowRight' ? 1 : -1)]
      if (sideways && !next) return
    } else {
      const all = [...list.current?.querySelectorAll<HTMLElement>(stops) ?? []].filter(entry => entry.getClientRects().length > 0)
      const at = all.indexOf(own)
      if (event.key === 'ArrowDown') next = all[at + 1]
      else if (event.key === 'ArrowUp') next = all[at - 1] ?? above?.()
      else if (event.key === 'Home') next = all[0]
      else if (event.key === 'End') next = all[all.length - 1]
      else return
    }
    event.preventDefault()
    next?.focus()
  }
  return { ref: list, onFocus, onKeyDown }
}
