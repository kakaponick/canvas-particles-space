import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, ArrowUp, LocateFixed, Pin, PinOff, RotateCcw } from 'lucide-react'
import { isTextEntry } from '../../lib/utils'
import { categoryOf, rowKindOf } from '../../store/setting_changes'
import { useWorkspace } from '../../store/workspace_store'
import { settingsCategory } from '../../lib/settings_categories'
import { readGate } from '../../lib/simulation_specs'
import { nameOfSetting, revealSetting } from '../deck/hosts'

// A control that has a hint carries it on its row:
//   data-hint         the one-line hint
//   data-hint-label   the control's full name, the menu's title
//   data-hint-reset   its default, formatted, when it can go back to one; the menu's Reset sends the row
//                     a `hint-reset` event
//   data-setting-key  the setting it sets, when it can be pinned to the Bench
//   data-inert        the entry of its gate that holds it back while it changes nothing (setting_inert.ts)
// The panels draw no hint lines: the hint sits here, a right-click, Shift+F10 or a long press away, and
// screen readers read the same text from the control's aria-describedby. A row that changes nothing as the
// scene stands says under its hint what it waits for, with the way to each such setting. Under them stand
// what the keyboard does to a row in place of a drag: Pin, and on the Bench Move up, Move down and Unpin

// A finger held this long without moving opens the menu, as a right-click would
const LONG_PRESS_MS = 500
const LONG_PRESS_SLOP = 8
// Gap between the menu and the point or row it opens from, and the menu's margin from the window's edges
const OFFSET = 4
const EDGE = 8

interface OpenMenu {
  source: HTMLElement
  label: string
  hint: string
  reset: string | undefined
  // What holds the setting back, as its gate writes it: 'threeD', '!threeD', 'a|b'
  inert: string | undefined
  // The setting the row sets, where it can be pinned, and whether the row stands on the Bench
  settingKey: string | undefined
  onBench: boolean
  // Outside its category: on the Bench or in the list of what was changed
  listed: boolean
  x: number
  y: number
  // The point is a row's bottom-left corner (keyboard), not a pointer; the menu may flip above the row
  anchorTop: number
  returnFocus: HTMLElement | null
}

function readRow (row: HTMLElement) {
  const key = row.dataset.settingKey
  return {
    label: row.dataset.hintLabel ?? '',
    hint: row.dataset.hint ?? '',
    reset: row.dataset.hintReset,
    inert: row.dataset.inert,
    settingKey: key !== undefined && rowKindOf(key) !== null ? key : undefined,
    onBench: row.closest('[data-bench]') !== null,
    listed: row.closest('[data-settings-category]') === null
  }
}

// What a setting held back waits for, in the names its rows carry: 'Spin or Second Black Hole', '3D View off'
const waitsFor = (entry: string) =>
  readGate(entry).map(({ key, on }) => on ? nameOfSetting(key) : `${nameOfSetting(key)} off`).join(' or ')

const ITEM = `flex h-8 w-full items-center gap-2 px-3 text-left text-label text-ink/90 transition-colors duration-100
  hover:bg-ink/10 hover:text-ink focus-visible:bg-ink/10 focus-visible:text-ink focus-visible:outline-none`

// The one context menu of the page, mounted once: it reads the row it opens on, so no row builds a menu
// of its own and opening it costs one render
function HintMenu () {
  const [menu, setMenu] = useState<OpenMenu | null>(null)
  const [position, setPosition] = useState<{ left: number, top: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const pinned = useWorkspace(state => state.pinned)
  const hintId = 'hint-menu-text'

  useEffect(() => {
    // When a long press opened the menu, the native menu and the click that follow it belong to it too
    let pressOpenedAt = -Infinity
    let pressPointer = -1
    let suppressClickUntil = -Infinity
    let press: { id: number, x: number, y: number, timer: number } | null = null

    const open = (row: HTMLElement, x: number, y: number, fromPointer: boolean) => {
      const rect = row.getBoundingClientRect()
      const inside = fromPointer && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom
      const active = document.activeElement
      setMenu({
        source: row,
        ...readRow(row),
        x: inside ? x : rect.left,
        y: inside ? y + OFFSET : rect.bottom + OFFSET,
        anchorTop: inside ? y - OFFSET : rect.top - OFFSET,
        returnFocus: active instanceof HTMLElement && active !== document.body ? active : null
      })
    }

    const rowAt = (target: EventTarget | null) =>
      target instanceof Element ? target.closest<HTMLElement>('[data-hint]') : null

    const handleContextMenu = (event: MouseEvent) => {
      if (event.timeStamp - pressOpenedAt < 1000) {
        event.preventDefault()
        return
      }
      const row = rowAt(event.target)
      if (!row?.dataset.hint) return
      // Shift+F10 and the Menu key fire with no pointer, at the focused control or at 0,0
      const pointed = event.button === 2 || event.clientX !== 0 || event.clientY !== 0
      // A right-click in a text field is its own menu's, to cut, copy and paste; the keys still open the hint
      if (pointed && isTextEntry(event.target)) return
      event.preventDefault()
      // A browser that opens its own menu on a long press got there first; the timer stands down
      cancelPress()
      open(row, event.clientX, event.clientY, pointed)
    }

    const cancelPress = () => {
      if (!press) return
      window.clearTimeout(press.timer)
      press = null
    }

    // Capture phase: a slider stops the touches it handles from bubbling past it
    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return
      cancelPress()
      // A long press in a text field is the browser's, to select and paste
      if (isTextEntry(event.target)) return
      const row = rowAt(event.target)
      if (!row?.dataset.hint) return
      const { clientX: x, clientY: y } = event
      press = {
        id: event.pointerId,
        x,
        y,
        timer: window.setTimeout(() => {
          press = null
          pressOpenedAt = performance.now()
          pressPointer = event.pointerId
          open(row, x, y, true)
        }, LONG_PRESS_MS)
      }
    }
    const handlePointerMove = (event: PointerEvent) => {
      if (press?.id !== event.pointerId) return
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > LONG_PRESS_SLOP) cancelPress()
    }
    const handlePointerEnd = (event: PointerEvent) => {
      if (press?.id === event.pointerId) cancelPress()
      // The finger that held the press lifts: the click it makes next is not a tap
      if (event.pointerId === pressPointer) {
        pressPointer = -1
        suppressClickUntil = event.timeStamp + 400
      }
    }
    // The finger lifted after a long press would click the row's control (a switch, a swatch)
    const handleClick = (event: MouseEvent) => {
      if (event.timeStamp > suppressClickUntil) return
      event.preventDefault()
      event.stopPropagation()
      suppressClickUntil = -Infinity
    }

    document.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true })
    document.addEventListener('pointermove', handlePointerMove, { capture: true, passive: true })
    document.addEventListener('pointerup', handlePointerEnd, { capture: true, passive: true })
    document.addEventListener('pointercancel', handlePointerEnd, { capture: true, passive: true })
    document.addEventListener('scroll', cancelPress, { capture: true, passive: true })
    document.addEventListener('click', handleClick, true)
    return () => {
      cancelPress()
      document.removeEventListener('contextmenu', handleContextMenu)
      document.removeEventListener('pointerdown', handlePointerDown, { capture: true })
      document.removeEventListener('pointermove', handlePointerMove, { capture: true })
      document.removeEventListener('pointerup', handlePointerEnd, { capture: true })
      document.removeEventListener('pointercancel', handlePointerEnd, { capture: true })
      document.removeEventListener('scroll', cancelPress, { capture: true })
      document.removeEventListener('click', handleClick, true)
    }
  }, [])

  // Kept inside the window: flipped above the point or row when there is no room below
  useLayoutEffect(() => {
    const element = menuRef.current
    if (!menu || !element) {
      setPosition(null)
      return
    }
    const { width, height } = element.getBoundingClientRect()
    const left = Math.max(EDGE, Math.min(menu.x, window.innerWidth - width - EDGE))
    const below = menu.y + height <= window.innerHeight - EDGE
    const top = below ? menu.y : Math.max(EDGE, menu.anchorTop - height)
    setPosition({ left, top })
  }, [menu])

  // The focus goes in once the menu is drawn at its place: until then it is hidden, and a hidden element
  // refuses the focus, which would leave its items out of the keyboard's reach
  useLayoutEffect(() => {
    if (position) (menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]') ?? menuRef.current)?.focus({ preventScroll: true })
  }, [position])

  // Any press outside, a scroll, a resize or Escape closes it
  useEffect(() => {
    if (!menu) return
    const close = (restore: boolean) => {
      setMenu(null)
      if (restore && menu.returnFocus?.isConnected) menu.returnFocus.focus({ preventScroll: true })
    }
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) close(false)
    }
    // On the window in the capture phase, ahead of the panel that would close on the same key
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      // Escape here closes the menu, not the panel behind it
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
    const handleScroll = (event: Event) => {
      if (!menuRef.current?.contains(event.target as Node)) close(false)
    }
    const handleResize = () => close(false)
    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true })
    window.addEventListener('resize', handleResize)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      document.removeEventListener('scroll', handleScroll, { capture: true })
      window.removeEventListener('resize', handleResize)
    }
  }, [menu])

  if (!menu) return null

  // An item done: the menu goes, and the focus returns to where it came from while that is still there
  const done = (action: () => void, refocus = true) => () => {
    action()
    setMenu(null)
    if (refocus && menu.returnFocus?.isConnected) menu.returnFocus.focus({ preventScroll: true })
  }
  const key = menu.settingKey
  const at = key === undefined ? -1 : pinned.indexOf(key)
  const { pin, unpin } = useWorkspace.getState()
  const items: { label: string, icon: ReactNode, run: () => void }[] = []
  if (menu.reset !== undefined) {
    items.push({ label: `Reset to ${menu.reset}`, icon: <RotateCcw />, run: done(() => menu.source.dispatchEvent(new CustomEvent('hint-reset'))) })
  }
  // The way to what a row held back waits for: its row, shown in its card
  if (menu.inert !== undefined) {
    for (const { key: needed } of readGate(menu.inert)) {
      items.push({ label: `Go to ${nameOfSetting(needed)}`, icon: <LocateFixed />, run: done(() => revealSetting(needed), false) })
    }
  }
  if (key !== undefined) {
    if (at < 0) items.push({ label: 'Pin to the Bench', icon: <Pin />, run: done(() => pin(key)) })
    if (menu.onBench) {
      if (at > 0) items.push({ label: 'Move up', icon: <ArrowUp />, run: done(() => pin(key, at - 1), false) })
      if (at >= 0 && at < pinned.length - 1) items.push({ label: 'Move down', icon: <ArrowDown />, run: done(() => pin(key, at + 2), false) })
    }
    const category = categoryOf(key)
    // Where the row stands away from its category: on the Bench, or in a list out of every category
    if (category && menu.listed) {
      items.push({ label: `Show in ${settingsCategory(category).title}`, icon: <LocateFixed />, run: done(() => revealSetting(key), false) })
    }
    if (at >= 0) items.push({ label: 'Unpin from the Bench', icon: <PinOff />, run: done(() => unpin(key), !menu.onBench) })
  }

  const handleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }
    const move = moves[event.key]
    if (move === undefined) return
    event.preventDefault()
    const entries = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    if (entries.length === 0) return
    const index = entries.indexOf(document.activeElement as HTMLElement)
    const next = move === Infinity ? entries.length - 1 : move === -Infinity ? 0 : (index + move + entries.length) % entries.length
    entries[next].focus()
  }

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={menu.label}
      aria-describedby={hintId}
      tabIndex={-1}
      onKeyDown={handleKeys}
      // Tab away closes it, as it would any menu
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMenu(null)
      }}
      className="fixed z-[70] w-max max-w-[min(20rem,calc(100vw-16px))] rounded-sm border border-rule-strong bg-raised outline-none"
      // Drawn at its place once measured, so it never flashes at the wrong spot
      style={position ? { left: position.left, top: position.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      <div className="px-3 pb-2 pt-2">
        <p className="text-label font-semibold text-ink">{menu.label}</p>
        <div id={hintId}>
          <p className="mt-0.5 text-label leading-5 text-ink-2">{menu.hint}</p>
          {menu.inert !== undefined && <p className="text-label leading-5 text-ink">Changes nothing now: waits for {waitsFor(menu.inert)}</p>}
        </div>
      </div>
      {items.length > 0 && (
        <div className="border-t border-rule py-1">
          {items.map(item => (
            <button key={item.label} type="button" role="menuitem" tabIndex={-1} onClick={item.run} className={ITEM}>
              <span aria-hidden="true" className="flex shrink-0 text-ink-3 [&>svg]:h-3.5 [&>svg]:w-3.5">{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body
  )
}

export default HintMenu
