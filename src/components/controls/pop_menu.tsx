import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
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
}

// The items the keys reach
const REACHED = '[role^="menuitem"]:not([data-off])'
// Gap between the button and its menu, and the menu's margin from the window's edges
const OFFSET = 4
const EDGE = 8

// A button that opens a short menu under it: the arrows move through its items, Home and End go to its ends,
// Enter takes one, Escape or a press outside closes it and the focus goes back to the button. The menu is
// drawn over the page at its place, clear of whatever would cut it
export function PopMenu ({ label, items, children, className, roving, around }: PopMenuProps) {
  const [open, setOpen] = useState(false)
  // Where a right click asked for it; under its button else
  const [at, setAt] = useState<{ x: number, y: number } | null>(null)
  const [position, setPosition] = useState<{ left: number, top: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const close = (restore: boolean) => {
    setOpen(false)
    if (restore) buttonRef.current?.focus({ preventScroll: true })
  }

  // Under the button's right end, kept inside the window: above it when there is no room below
  useLayoutEffect(() => {
    const button = buttonRef.current
    const menu = menuRef.current
    if (!open || !button || !menu) {
      setPosition(null)
      return
    }
    const anchor = at ? new DOMRect(at.x, at.y) : button.getBoundingClientRect()
    const { width, height } = menu.getBoundingClientRect()
    const left = Math.max(EDGE, Math.min(at ? at.x : anchor.right - width, window.innerWidth - width - EDGE))
    const below = anchor.bottom + OFFSET + height <= window.innerHeight - EDGE
    setPosition({ left, top: below ? anchor.bottom + OFFSET : Math.max(EDGE, anchor.top - OFFSET - height) })
  }, [open, at])

  useEffect(() => {
    const element = around?.current
    if (!element) return
    const ask = (event: MouseEvent) => {
      event.preventDefault()
      setAt({ x: event.clientX, y: event.clientY })
      setOpen(true)
    }
    element.addEventListener('contextmenu', ask)
    return () => element.removeEventListener('contextmenu', ask)
  }, [around])

  // The focus goes in once the menu is drawn at its place
  useLayoutEffect(() => {
    if (position) menuRef.current?.querySelector<HTMLElement>(REACHED)?.focus({ preventScroll: true })
  }, [position])

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !buttonRef.current?.contains(target)) close(false)
    }
    // On the window in the capture phase, ahead of the panel that would close on the same key
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    const handleResize = () => close(false)
    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [open])

  // A menu of choices keeps a column for the check
  const checks = items.some(item => item.checked !== undefined)

  const handleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }
    const move = moves[event.key]
    if (move === undefined) return
    event.preventDefault()
    const entries = [...event.currentTarget.querySelectorAll<HTMLElement>(REACHED)]
    if (entries.length === 0) return
    const at = entries.indexOf(document.activeElement as HTMLElement)
    const next = move === Infinity ? entries.length - 1 : move === -Infinity ? 0 : (at + move + entries.length) % entries.length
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
        title={label}
        onClick={() => { setAt(null); setOpen(!open) }}
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-sm text-ink-2 transition-colors duration-100 hover:bg-ink/10 hover:text-ink aria-expanded:bg-ink/15 aria-expanded:text-ink max-md:h-11 max-md:w-11',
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
          onKeyDown={handleKeys}
          // Tab away closes it, as it would any menu
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null) && event.relatedTarget !== buttonRef.current) setOpen(false)
          }}
          className="fixed z-[70] min-w-44 rounded-sm border border-rule-strong bg-raised py-1"
          // Drawn at its place once measured, so it never flashes at the wrong spot
          style={position ? { left: position.left, top: position.top } : { left: 0, top: 0, visibility: 'hidden' }}
        >
          {items.map(item => (
            <div key={item.label} className={item.rule ? 'mt-1 border-t border-rule pt-1' : undefined}>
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
                  'flex h-7 w-full items-center gap-2 whitespace-nowrap text-left text-label transition-colors duration-100 max-md:h-11',
                  checks ? 'pl-2 pr-4' : 'px-3',
                  'hover:bg-ink/10 focus-visible:bg-ink/10 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink data-[off]:pointer-events-none',
                  item.disabled || item.blocked !== undefined ? 'cursor-default text-ink-3' : item.danger ? 'text-danger' : 'text-ink/90 hover:text-ink focus-visible:text-ink'
                )}
              >
                {checks && <span aria-hidden="true" className="flex w-4 shrink-0 justify-center">{item.checked && <Check className="h-3.5 w-3.5" strokeWidth={2.25} />}</span>}
                {item.label}
                {item.keys && keysOrTouch(item.keys, '') && <kbd className="ml-auto pl-4 font-mono text-micro text-ink-2">{item.keys}</kbd>}
              </button>
            </div>
          ))}
        </div>,
        document.body
      )}
    </>
  )
}
