import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'
import { MENU, MENU_ITEM, MENU_KEYS } from '@/components/ui/looks'
import { cn } from '@/lib/utils'
import { placeMenu, useOutsidePress } from '../../hooks/use_menu'
import { isLetter } from '../../lib/key_ways'
import { keysOrTouch } from '../../store/undo_words'

export interface MenuItem {
  label: string
  onSelect: () => void
  // The key that does the same, at the item's right end; none is written for a finger
  keys?: string
  // One of a set of which one holds: it is checked while it does
  checked?: boolean
  disabled?: boolean
  // Why it cannot act now: it is dim, still reached, and says so in its title; pressed, `onSelect` says it where the
  // surface speaks
  blocked?: string
  // Cannot be taken back
  danger?: boolean
  // A rule over it, where a new run of items starts
  rule?: boolean
}

interface PopMenuProps {
  // What the button opens, for its name
  label: string
  items: readonly MenuItem[]
  children: ReactNode
  className?: string
  // One of a run of controls that share a Tab stop (a toolbar): the arrows reach it, Tab passes the run
  roving?: boolean
  // What the menu belongs to: a right click on it, or the Menu key inside it, opens the same menu at that place
  around?: RefObject<HTMLElement>
  // The items of a right click on `around`, by what it fell on; `items` where it gives none. The focus then goes back to
  // the button it fell on, if it fell on one
  itemsAt?: (event: MouseEvent) => readonly MenuItem[] | undefined
  // The arrows go along the list `around` is a row of, and open no menu
  arrowsPass?: boolean
}

// The items the keys reach
const REACHED = '[role^="menuitem"]:not([data-off])'
// Gap between the button and its menu
const OFFSET = 4

// A button that opens a short menu under it, by a press or by the arrows down and up, which go to its first item and
// its last: the arrows move through its items, Home and End go to its ends, Enter takes one, Escape or a press outside
// closes it and the focus goes back to the button. The menu is
// drawn over the page at its place, clear of whatever would cut it
export function PopMenu ({ label, items, children, className, roving, around, itemsAt, arrowsPass = false }: PopMenuProps) {
  const [open, setOpen] = useState(false)
  // Where a right click asked for it; under its button else
  const [at, setAt] = useState<{ x: number, y: number, items?: readonly MenuItem[] } | null>(null)
  const [position, setPosition] = useState<{ left: number, top: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  // Opened by the keyboard, which goes on in it from its first item, or its last
  const byKey = useRef(false)
  const openedAt = useRef<DOMRect | null>(null)
  // What the focus goes back to: its button; for a right click what held it before, or the button its own items were asked on
  const askedFrom = useRef<Element | null>(null)
  const askItems = useRef(itemsAt)
  askItems.current = itemsAt

  const close = (restore: boolean) => {
    setOpen(false)
    const from = askedFrom.current
    if (restore && from instanceof HTMLElement && from.isConnected && from !== document.body) from.focus({ preventScroll: true })
  }

  useOutsidePress(open, target => Boolean(menuRef.current?.contains(target) || buttonRef.current?.contains(target)), close)

  // Under the button's right end, kept inside the window: over it when there is no room below, beside a right click's point
  useLayoutEffect(() => {
    const button = buttonRef.current
    const menu = menuRef.current
    if (!open || !button || !menu) {
      setPosition(null)
      return
    }
    const anchor = at ? new DOMRect(at.x, at.y) : button.getBoundingClientRect()
    const { width, height } = menu.getBoundingClientRect()
    openedAt.current = button.getBoundingClientRect()
    setPosition(placeMenu({ x: at ? at.x : anchor.right - width, under: anchor.bottom + OFFSET, over: anchor.top - OFFSET }, width, height))
  }, [open, at])

  useEffect(() => {
    const element = around?.current
    if (!element) return
    const ask = (event: MouseEvent) => {
      event.preventDefault()
      byKey.current = event.button !== 2
      const own = askItems.current?.(event)
      const asked = own && event.target instanceof Element ? event.target.closest('button') : null
      askedFrom.current = asked ?? (byKey.current ? buttonRef.current : document.activeElement)
      setAt({ x: event.clientX, y: event.clientY, items: own })
      setOpen(true)
    }
    // The right button's press moves no focus to what lies under it: the keys after the menu would then work that
    const press = (event: MouseEvent) => { if (event.button === 2) event.preventDefault() }
    element.addEventListener('mousedown', press)
    element.addEventListener('contextmenu', ask)
    return () => {
      element.removeEventListener('mousedown', press)
      element.removeEventListener('contextmenu', ask)
    }
  }, [around])

  // The focus goes in once the menu is drawn at its place: to its first item for the keyboard, to its last where the arrow up
  // opened it, and to the menu itself for a pointer, which is on its way to an item
  const fromFoot = useRef(false)
  useLayoutEffect(() => {
    if (!position) return
    if (!byKey.current) {
      menuRef.current?.focus({ preventScroll: true })
      return
    }
    const entries = [...(menuRef.current?.querySelectorAll<HTMLElement>(REACHED) ?? [])]
    entries[fromFoot.current ? entries.length - 1 : 0]?.focus({ preventScroll: !fromFoot.current })
    fromFoot.current = false
  }, [position])

  useEffect(() => {
    if (!open) return
    // A right click elsewhere, its own button's row among it, opens what it opens there, in this one's place
    const handleContextMenu = (event: MouseEvent) => { if (!menuRef.current?.contains(event.target as Node)) close(false) }
    // The button went on with its card's scroll, and the menu would lie by another row
    const handleScroll = (event: Event) => {
      if (!(event.target instanceof Node) || !event.target.contains(buttonRef.current)) return
      const [now, then] = [buttonRef.current?.getBoundingClientRect(), openedAt.current]
      if (!now || !then || Math.abs(now.top - then.top) > 1 || Math.abs(now.left - then.left) > 1) close(false)
    }
    // On the window in the capture phase, ahead of the panel that would close on the same key
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    const handleResize = () => close(false)
    document.addEventListener('contextmenu', handleContextMenu, true)
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true })
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, true)
      document.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [open])

  const shown = at?.items ?? items
  // A menu of choices keeps a column for the check
  const checks = shown.some(item => item.checked !== undefined)

  const handleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    // Tab goes on from the button, either way: the menu itself stands at the page's end
    if (event.key === 'Tab') {
      close(true)
      return
    }
    const moves: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }
    const move = moves[event.key]
    const letter = isLetter(event)
    if (move === undefined && !letter) return
    event.preventDefault()
    const entries = [...event.currentTarget.querySelectorAll<HTMLElement>(REACHED)]
    if (entries.length === 0) return
    const at = entries.indexOf(document.activeElement as HTMLElement)
    // A letter goes to the next item that starts with it, and never past the menu to the page's keys
    if (letter) {
      const typed = event.key.toLowerCase()
      ;[...entries.slice(at + 1), ...entries.slice(0, at + 1)].find(entry => entry.textContent?.trim().toLowerCase().startsWith(typed))?.focus()
      return
    }
    const next = move === Infinity ? entries.length - 1 : move === -Infinity ? 0 : at < 0 ? (move > 0 ? 0 : entries.length - 1) : (at + move + entries.length) % entries.length
    entries[next].focus()
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        data-roving={roving ? '' : undefined}
        tabIndex={roving ? -1 : undefined}
        // Open, the menu is what it says, and the browser's tip would lie over its first items
        title={open ? undefined : label}
        onClick={(event) => {
          byKey.current = event.detail === 0
          askedFrom.current = event.currentTarget
          setAt(null)
          setOpen(!open)
        }}
        onKeyDown={(event) => {
          // The arrows of a row that has the menu (`around`) go along its list
          if (arrowsPass || open || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return
          event.preventDefault()
          event.stopPropagation()
          fromFoot.current = event.key === 'ArrowUp'
          byKey.current = true
          askedFrom.current = event.currentTarget
          setAt(null)
          setOpen(true)
        }}
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground max-md:[@media(pointer:coarse)]:h-11 max-md:[@media(pointer:coarse)]:w-11',
          className
        )}
      >
        {children}
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          id={menuId}
          role="menu"
          aria-label={label}
          tabIndex={-1}
          onKeyDown={handleKeys}
          // So does the focus gone to anything else on the page
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null) && event.relatedTarget !== buttonRef.current) setOpen(false)
          }}
          className={`scroll-quiet fixed z-[70] max-h-[calc(100dvh-1rem)] w-max min-w-44 max-w-[calc(100vw-1rem)] [scrollbar-gutter:auto] ${MENU} outline-none`}
          // Drawn at its place once measured, so it never flashes at the wrong spot
          style={position ? { left: position.left, top: position.top } : { left: 0, top: 0, visibility: 'hidden' }}
        >
          {shown.map(item => (
            <div key={item.label} className={item.rule ? '-mx-1 mt-1 border-t border-border px-1 pt-1' : undefined}>
              <button
                type="button"
                role={item.checked === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={item.checked}
                aria-disabled={item.disabled || item.blocked !== undefined || undefined}
                data-off={item.disabled ? '' : undefined}
                title={item.blocked}
                tabIndex={-1}
                onClick={() => {
                  if (item.disabled) return
                  close(true)
                  item.onSelect()
                }}
                className={cn(
                  // One line where the window has the room, two in large text on a phone
                  MENU_ITEM, checks && 'pl-1.5 pr-4', 'data-[off]:pointer-events-none',
                  item.disabled || item.blocked !== undefined ? 'text-subtle-foreground' : item.danger && 'text-destructive-text hover:bg-destructive/20 focus-visible:bg-destructive/20'
                )}
              >
                {checks && <span aria-hidden="true" className="flex w-4 shrink-0 justify-center">{item.checked && <Check className="h-3.5 w-3.5" strokeWidth={2.25} />}</span>}
                <span className="min-w-0">{item.label}</span>
                {item.keys && keysOrTouch(item.keys, '') && <kbd className={MENU_KEYS}>{item.keys}</kbd>}
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  )
}
