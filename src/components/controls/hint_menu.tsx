import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDown, ArrowUp, BookmarkMinus, BookmarkPlus, BookOpen, ClipboardPaste, Copy, LocateFixed, Repeat, RotateCcw } from 'lucide-react'
import { MENU, MENU_ITEM, MENU_KEYS } from '@/components/ui/looks'
import { useOutsidePress, placeMenu, EDGE } from '../../hooks/use_menu'
import { cn, isTextEntry } from '../../lib/utils'
import { sayOverScene } from '../../store/scene_pointer_store'
import { bringsBack } from '../../store/undo_words'
import { BACKGROUND_ROW, categoryOf, rowKindOf } from '../../store/setting_changes'
import { lent, recordAs, recordBench } from '../../store/setting_history'
import { useParticleStore } from '../../store/particle_store'
import { useWorkspace } from '../../store/workspace_store'
import { canLoop, openLoop } from '../../store/loop_store'
import { loopOf, loopSeen, loopSpec } from '../../lib/knob_loops'
import { settingName } from '../../lib/setting_names'
import { settingsCategory } from '../../lib/settings_categories'
import { lifeOf, settingLife } from '../../lib/life_size'
import { SIMULATION_SETTING_SPECS, readGate, realAt, type SimulationSettingSpec } from '../../lib/simulation_specs'
import { faceName } from '../../lib/system_words'
import { nameOfSetting, revealSetting } from '../deck/hosts'

// A control that has a hint carries it on its row:
//   data-hint         the one-line hint
//   data-hint-label   the control's full name, the menu's title
//   data-hint-reset   its default, formatted, when it can go back to one: the menu says it, and while the row
//                     stands off it (data-changed) offers Reset, which sends the row a `hint-reset` event
//   data-hint-off     it stands off what its Reset goes to, where that is a preset's value or a film's (row_back.ts)
//   data-hint-value   its value as the row writes it, which Copy puts on the clipboard: Copy sends the row a
//                     `hint-copy` event with that text, and a row whose value is written otherwise away from the page
//                     (a list of bodies) puts its own in its place
//   data-hint-copy    what Copy is called, where the value's own words would not say it
//   data-hint-paste   it takes a pasted text as its value: Paste sends the row a `hint-paste` event with the
//                     clipboard's text, and the row marks the event taken where the text was a value, or says `why` it
//                     was none where it can
//   data-hint-unit    what its unit counts, where the unit's sign does not say (simulation_specs.ts, unitNote)
//   data-hint-life    what the value of a body's field is in life; a setting's is worked out as the menu opens (life_size.ts)
//   data-setting-key  the setting it sets, when it can be pinned to the Bench
//   data-inert        the entry of its gate that holds it back while it changes nothing (setting_inert.ts)
//   data-part         the field of a star system's body it sets, where it sets no setting of its own (row_parts.tsx)
//   data-idle         why such a row changes nothing now, in words
// The panels draw no hint lines: the hint sits here, a click on the row's grip, a right-click, Shift+F10 or
// a long press away, and
// screen readers read the same text from the control's aria-describedby. More about it stands at the end of the name's line, off the
// way to the items, and brings the setting's full explanation (setting_descriptions.ts), which is fetched when asked
// for and never before. The items come in runs, a rule between them: for a row that changes nothing as the scene
// stands, the way to each setting it waits for; the value put back, copied, pasted, led round by a loop; the Bench, with what the
// keyboard does to a row there in place of a drag (Move up, Move down, Take off). A value is said once: the
// default by Reset, the row's own by Copy

// A finger held this long without moving opens the menu, as a right-click would
const LONG_PRESS_MS = 500
const LONG_PRESS_SLOP = 8
// Gap between the menu and the point or row it opens from
const OFFSET = 4
// The least height the full explanation is read in; with less room under it the menu goes up by what lacks
const MORE_LEAST = 160
// The gap over it (mt-2)
const MORE_GAP = 8
// How wide the menu grows for it, where the window has the room at its right
const MORE_REM = 20

interface OpenMenu {
  source: HTMLElement
  label: string
  hint: string
  // The default as the row writes it, and whether the row stands off it
  reset: string | undefined
  changed: boolean
  // The value as the row writes it, and whether the row takes a pasted one
  value: string | undefined
  pastes: boolean
  // What the value's unit counts, where its sign alone does not say
  unit: string | undefined
  // What the value is in life, and nature's value where the hole's mass fixes it
  life: string | undefined
  real: string | undefined
  // What holds the setting back, as its gate writes it: 'lensingEnabled', '!a', 'a|b', 'a<1'
  inert: string | undefined
  // The field of a body the row sets, and why it changes nothing now
  part: string | undefined
  idle: string | undefined
  // The setting the row sets, where it can be pinned, and whether the row stands on the Bench
  settingKey: string | undefined
  onBench: boolean
  // Outside its category: on the Bench or in the list of what was changed
  listed: boolean
  x: number
  y: number
  // The point is a row's bottom-left corner (keyboard), not a pointer; the menu may flip above the row
  anchorTop: number
  // Asked for by the keyboard, which goes on in it from its first item
  byKey: boolean
  returnFocus: HTMLElement | null
}

// What the scene has a setting at now where a loop leads it, which is the number its row shows; undefined where none does
const ledTo = (key: string | undefined) => key === undefined || loopOf(useParticleStore.getState().loops, key) === null ? undefined : loopSeen[key]

// What a setting's value is in life at the hole's mass, and nature's value of one that mass fixes
function lifeOfSetting (key: string | undefined, led: number | undefined) {
  const spec = key === undefined ? undefined : (SIMULATION_SETTING_SPECS as Record<string, SimulationSettingSpec>)[key]
  if (key === undefined || !spec || spec.unit === 'suns') return {}
  const state = useParticleStore.getState()
  const life = lifeOf(state)
  return {
    life: settingLife(key, spec.unit, led ?? (state as unknown as Record<string, number>)[key], life),
    real: spec.realBy ? spec.format(realAt(spec, life.suns) as number) : undefined
  }
}

function readRow (row: HTMLElement) {
  const key = row.dataset.settingKey
  const led = ledTo(key)
  const { life, real } = lifeOfSetting(key, led)
  return {
    label: row.dataset.hintLabel ?? '',
    hint: row.dataset.hint ?? '',
    reset: row.dataset.hintReset,
    changed: row.dataset.changed !== undefined || row.dataset.hintOff !== undefined,
    // Of a row a loop leads, the number that stood in it as the menu was asked for
    value: led === undefined || key === undefined ? row.dataset.hintValue : loopSpec(key)?.format(led),
    pastes: row.dataset.hintPaste !== undefined,
    unit: row.dataset.hintUnit,
    life: row.dataset.hintLife ?? life,
    real,
    inert: row.dataset.inert,
    part: row.dataset.part,
    idle: row.dataset.idle,
    settingKey: key !== undefined && rowKindOf(key) !== null ? key : undefined,
    onBench: row.closest('[data-bench]') !== null,
    listed: row.closest('[data-settings-category]') === null
  }
}

const ITEM = MENU_ITEM

// A long explanation in paragraphs of two or three sentences, cut where a sentence ends
const PARAGRAPH = 220
function paragraphs (text: string) {
  const made: string[] = []
  for (const sentence of text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/)) {
    const last = made.length - 1
    if (last >= 0 && made[last].length < PARAGRAPH) made[last] += ` ${sentence}`
    else made.push(sentence)
  }
  return made
}

// The one context menu of the page, mounted once: it reads the row it opens on, so no row builds a menu
// of its own and opening it costs one render
// The full explanation of a setting by its key, or of a body's field by partKey: every kind's, fetched together the first
// time one is asked for
let explanations: Promise<Record<string, string>> | null = null
const partKey = (part: string) => `body ${part}`
const explain = (key: string) => {
  explanations ??= import('../../lib/setting_descriptions').then(texts => ({
    ...texts.SIMULATION_SETTING_DESCRIPTIONS, ...texts.SIMULATION_COLOR_DESCRIPTIONS, ...texts.SIMULATION_SHAPE_DESCRIPTIONS,
    ...texts.SIMULATION_SYSTEM_DESCRIPTIONS, ...texts.SIMULATION_TEXT_DESCRIPTIONS, ...texts.SIMULATION_SWITCH_DESCRIPTIONS, ...texts.SIMULATION_PLAIN_DESCRIPTIONS,
    ...Object.fromEntries(Object.entries(texts.SYSTEM_FIELD_DESCRIPTIONS).map(([part, text]) => [partKey(part), text]))
  } as Record<string, string>))
  return explanations.then(texts => texts[key] ?? '')
}

function HintMenu () {
  const [menu, setMenu] = useState<OpenMenu | null>(null)
  // The full explanation, once asked for: the text, or the wait for it
  const [more, setMore] = useState<string | null>(null)
  // Where it stands, and while the full explanation is read the width it keeps and the height left for that text
  const [position, setPosition] = useState<{ left: number, top: number, width?: number, room?: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const pinned = useWorkspace(state => state.pinned)
  const hintId = 'hint-menu-text'
  const waitsId = 'hint-menu-waits'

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
      setMore(null)
      setMenu({
        source: row,
        ...readRow(row),
        x: inside ? x : rect.left,
        y: inside ? y + OFFSET : rect.bottom + OFFSET,
        anchorTop: inside ? y - OFFSET : rect.top - OFFSET,
        byKey: !fromPointer,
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
      // On any menu of the page the browser's own would lie over it; it copies words picked in an explanation
      if (event.target instanceof Element && event.target.closest('[role="menu"]')) {
        if (document.getSelection()?.isCollapsed ?? true) event.preventDefault()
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
    // and, before that click, press the row with the mouse a browser plays after a touch: the press would
    // take the focus from the menu the long press opened, which closes as its focus leaves
    const handleMouseDown = (event: MouseEvent) => {
      // The right button's press moves no focus to the switch or the button it lands on, which the keys after the menu would then work
      if (event.button === 2 && !isTextEntry(event.target) && rowAt(event.target)?.dataset.hint) event.preventDefault()
      if (event.timeStamp > suppressClickUntil) return
      event.preventDefault()
      event.stopPropagation()
    }

    document.addEventListener('contextmenu', handleContextMenu)
    document.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true })
    document.addEventListener('pointermove', handlePointerMove, { capture: true, passive: true })
    document.addEventListener('pointerup', handlePointerEnd, { capture: true, passive: true })
    document.addEventListener('pointercancel', handlePointerEnd, { capture: true, passive: true })
    document.addEventListener('scroll', cancelPress, { capture: true, passive: true })
    document.addEventListener('click', handleClick, true)
    document.addEventListener('mousedown', handleMouseDown, true)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true)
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

  // Kept inside the window: over the point or row when there is no room below, beside it where there is none either way
  useLayoutEffect(() => {
    const element = menuRef.current
    if (!menu || !element) {
      setPosition(null)
      return
    }
    const { width, height } = element.getBoundingClientRect()
    setPosition(placeMenu({ x: menu.x, under: menu.y, over: menu.anchorTop }, width, height))
  }, [menu])

  // The row it is open on says so for as long as it is (index.css): the pointer has left it, and the menu covers its neighbours
  useEffect(() => {
    const row = menu?.source
    if (!row) return
    row.dataset.menuOpen = ''
    return () => { delete row.dataset.menuOpen }
  }, [menu])

  // The focus goes in once the menu is drawn at its place: until then it is hidden, and a hidden element
  // refuses the focus, which would leave its items out of the keyboard's reach. To its first item for the keyboard, and to
  // the menu itself for a pointer, which is on its way to an item: one lit ahead of it would read as the one about to be done
  const placed = position !== null
  useLayoutEffect(() => {
    if (!placed) return
    if (!menu?.byKey) menuRef.current?.focus({ preventScroll: true })
    else (menuRef.current?.querySelector<HTMLElement>('[role="group"] [role="menuitem"]') ?? menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]') ?? menuRef.current)?.focus({ preventScroll: true })
  }, [placed, menu])

  // Any press outside, a scroll, a resize or Escape closes it
  const close = (restore: boolean) => {
    setMenu(null)
    if (restore && menu?.returnFocus?.isConnected) menu.returnFocus.focus({ preventScroll: true })
  }
  const closing = useRef(close)
  closing.current = close
  useOutsidePress(menu !== null, target => menuRef.current?.contains(target) ?? false, close)
  useEffect(() => {
    if (!menu) return
    const close = (restore: boolean) => closing.current(restore)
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
    window.addEventListener('keydown', handleKeyDown, true)
    document.addEventListener('scroll', handleScroll, { capture: true, passive: true })
    window.addEventListener('resize', handleResize)
    return () => {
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
  const { pin, stepPin, unpin } = useWorkspace.getState()
  // `idle` says why an item that keeps its place has nothing to do now
  interface Item { label: string, icon: ReactNode, keys?: string, idle?: string, run: () => void }
  const value = menu.value
  // What the row waits for, how its value is put back, copied and pasted, and the Bench: a run each
  const waits: Item[] = []
  const values: Item[] = []
  const items: Item[] = []
  // The row's own slider takes the keys, not one of the rows under it (a star system's bodies)
  const slides = menu.source.querySelector('[role=slider]')?.closest('[data-hint]') === menu.source
  // The way back is offered only where there is somewhere to go back from
  if (menu.reset !== undefined && menu.changed) {
    values.push({ label: `Reset to ${menu.reset}`, icon: <RotateCcw />, keys: slides ? 'Delete' : undefined, run: done(() => menu.source.dispatchEvent(new CustomEvent('hint-reset'))) })
  }
  if (value !== undefined) {
    values.push({
      label: menu.source.dataset.hintCopy ?? `Copy ${value}`,
      icon: <Copy />,
      run: done(() => {
        const detail = { text: value }
        menu.source.dispatchEvent(new CustomEvent('hint-copy', { detail }))
        navigator.clipboard.writeText(detail.text).then(() => sayOverScene('Copied', value), () => sayOverScene('Not copied: the browser blocks the clipboard'))
      })
    })
  }
  if (menu.pastes) {
    values.push({
      label: 'Paste a value',
      icon: <ClipboardPaste />,
      run: done(() => {
        const { source, label } = menu
        navigator.clipboard.readText().then((text) => {
          const detail: { text: string, taken?: boolean, why?: string } = { text }
          recordAs(`Paste into ${label}`, () => source.dispatchEvent(new CustomEvent('hint-paste', { detail })))
          // Once the row is drawn with the value it took
          if (detail.taken) requestAnimationFrame(() => sayOverScene(label, source.dataset.hintValue ?? ''))
          else if (detail.why) sayOverScene('Not pasted', detail.why, 6000)
          else sayOverScene(`The clipboard holds no value for ${label}`, text.trim().slice(0, 24))
        }, () => sayOverScene('Not pasted: the browser blocks the clipboard'))
      })
    })
  }
  // A slider to be led round by itself. One that is has in its row, in sight, what ends the loop and what opens its editor (loop_parts.tsx)
  if (canLoop(key) && loopOf(useParticleStore.getState().loops, key) === null) {
    values.push({ label: 'Loop', icon: <Repeat />, keys: slides ? 'R' : undefined, run: done(() => openLoop(key, menu.source), false) })
  }
  // The way to what a row held back waits for: its row, shown in its card
  if (menu.inert !== undefined) {
    for (const { key: needed, on, below, face } of readGate(menu.inert)) {
      waits.push({ label: `${nameOfSetting(needed)}${face !== undefined ? `, to add a ${faceName(face)}` : below !== undefined ? ', to lower it' : on ? '' : ', to turn it off'}`, icon: <LocateFixed />, run: done(() => revealSetting(needed), false) })
    }
  }
  if (key !== undefined) {
    // Each a step of its own, so one taken back later lays the Bench as it stood just before it
    const move = (by: -1 | 1) => recordBench(`the move of ${settingName(key)} on the Bench`, () => stepPin(key, by))
    if (at < 0) items.push({ label: 'Add to the Bench', icon: <BookmarkPlus />, run: done(() => recordBench(`${settingName(key)} on the Bench`, () => pin(key))) })
    if (menu.onBench) {
      // The menu stays, so a row goes any way up by presses on one spot; both stand on every row, or one would lie where the other did
      items.push({ label: 'Move up', icon: <ArrowUp />, idle: at <= 0 ? 'It is the first on the Bench' : undefined, run: () => move(-1) })
      items.push({ label: 'Move down', icon: <ArrowDown />, idle: at >= pinned.length - 1 ? 'It is the last on the Bench' : undefined, run: () => move(1) })
    }
    const category = categoryOf(key)
    // Where the row stands away from its category: on the Bench, or in a list out of every category
    if (category && menu.listed) {
      items.push({ label: `Show in ${settingsCategory(category).title}`, icon: <LocateFixed />, run: done(() => revealSetting(key), false) })
    }
    if (at >= 0) items.push({ label: 'Take off the Bench', icon: <BookmarkMinus />, run: done(() => {
      recordBench(`the removal of ${settingName(key)} from the Bench`, () => unpin(key))
      sayOverScene(`${settingName(key)} is off the Bench`, lent() ? '' : bringsBack())
    }, !menu.onBench) })
  }
  // Asked for, the full explanation takes the hint's place and the menu stays open on it
  // (the background is three settings of the scene, and its hint says it all)
  const explained = key === BACKGROUND_ROW ? undefined : key ?? menu.source.dataset.settingKey ?? (menu.part === undefined ? undefined : partKey(menu.part))
  const explainIt = () => {
    if (explained === undefined) return
    // The item goes as the text comes: the focus moves to the menu first, so it is not lost with it
    const box = menuRef.current
    box?.focus({ preventScroll: true })
    // The menu stays where the hand has it, and the text takes the room left under it
    if (box) {
      const { left, top, width, height } = box.getBoundingClientRect()
      const room = window.innerHeight - EDGE - top - height - MORE_GAP
      const wide = MORE_REM * parseFloat(getComputedStyle(document.documentElement).fontSize)
      setPosition({ left, top: Math.max(EDGE, top - Math.max(0, MORE_LEAST - room)), width: Math.max(width, Math.min(wide, window.innerWidth - EDGE - left)), room: Math.max(room, MORE_LEAST) })
    }
    setMore('')
    explain(explained).then(text => setMore(text || 'Nothing more is written about it.'), () => setMore('The explanation did not load. Open this menu again to retry.'))
  }
  const runs = [waits, values, items].filter(run => run.length > 0)

  const handleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }
    const move = moves[event.key]
    if (move === undefined) return
    event.preventDefault()
    const entries = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    if (entries.length === 0) return
    const index = entries.indexOf(document.activeElement as HTMLElement)
    const next = move === Infinity ? entries.length - 1 : move === -Infinity ? 0 : index < 0 ? (move > 0 ? 0 : entries.length - 1) : (index + move + entries.length) % entries.length
    entries[next].focus()
  }

  return createPortal(
    <div
      ref={menuRef}
      role="menu"
      aria-label={menu.label}
      aria-describedby={menu.inert === undefined ? hintId : `${hintId} ${waitsId}`}
      tabIndex={-1}
      onKeyDown={handleKeys}
      // Tab away closes it, as it would any menu
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setMenu(null)
      }}
      className={`fixed z-[70] overflow-y-auto [scrollbar-width:thin] max-h-[calc(100dvh-16px)] w-max max-w-[min(20rem,calc(100vw-16px))] ${MENU} outline-none`} // ui-rules: the box itself is no stop, its items show their focus
      // Drawn at its place once measured, so it never flashes at the wrong spot
      style={position ? { left: position.left, top: position.top, width: position.width } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      <div className="px-2 pb-1.5 pt-1">
        <div className="flex items-center justify-between gap-4">
          <p className="font-heading text-label font-medium text-foreground">{menu.label}</p>
          {explained !== undefined && more === null && (
            <button type="button" role="menuitem" tabIndex={-1} onClick={explainIt} className="relative -my-1 -mr-2 [@media(pointer:coarse)]:-my-3 flex min-h-6 shrink-0 cursor-default items-center gap-1.5 px-2 text-micro text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:bg-accent focus-visible:text-foreground focus-visible:outline-1 focus-visible:-outline-offset-1 max-md:min-h-11 [@media(pointer:coarse)]:min-h-11">
              <BookOpen aria-hidden="true" className="h-3 w-3" />
              More about it
            </button>
          )}
        </div>
        <div id={hintId}>
          <p className="mt-0.5 text-label leading-5 text-muted-foreground">{menu.hint}</p>
          {menu.unit !== undefined && <p className="text-label leading-5 text-muted-foreground">{menu.unit}</p>}
          {menu.life !== undefined && <p className="text-label leading-5 text-foreground">{`${menu.value} here is ${menu.life}`}</p>}
          {menu.real !== undefined && <p className="text-label leading-5 text-muted-foreground">{`A star like the Sun: ${menu.real}`}</p>}
          {menu.reset !== undefined && !menu.changed && <p className="text-label leading-5 text-muted-foreground">At its default</p>}
          {menu.idle !== undefined && <p className="text-label leading-5 text-foreground">Changes nothing now: {menu.idle}</p>}
        </div>
        {/* The full explanation, where it was asked for: it scrolls inside the menu, which keeps its place */}
        {more !== null && (
          <div role="status" style={{ maxHeight: position?.room }} className="scroll-quiet mt-2 flex select-text flex-col gap-2 whitespace-pre-line border-t border-border pt-2 text-label leading-5 text-foreground">
            {more === '' ? 'Loading\u2026' : paragraphs(more).map((part, index) => <p key={index}>{part}</p>)}
          </div>
        )}
      </div>
      {runs.map((run, index) => (
        <div key={index} role="group" aria-labelledby={run === waits ? waitsId : undefined} className="-mx-1 border-t border-border p-1 last:pb-0">
          {run === waits && (
            <p id={waitsId} className="px-2 py-1 text-label leading-5 text-foreground">
              {`Changes nothing now. It waits for${waits.length > 1 ? ' one of these' : ''}:`}
            </p>
          )}
          {run.map(item => (
            <button key={item.label} type="button" role="menuitem" tabIndex={-1} aria-keyshortcuts={item.keys} aria-disabled={item.idle !== undefined || undefined} title={item.idle} onClick={item.idle === undefined ? item.run : undefined} className={cn(ITEM, item.idle !== undefined && 'text-subtle-foreground')}>
              <span aria-hidden="true" className="flex shrink-0 text-muted-foreground [&>svg]:h-3.5 [&>svg]:w-3.5">{item.icon}</span>
              <span className="min-w-0 flex-1">{item.label}</span>
              {item.keys && <kbd aria-hidden="true" className={cn(MENU_KEYS, '[@media(pointer:coarse)]:hidden')}>{item.keys}</kbd>}
            </button>
          ))}
        </div>
      ))}
    </div>,
    document.body
  )
}

export default HintMenu
