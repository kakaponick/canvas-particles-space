import { useContext, useLayoutEffect, useRef, type DragEvent as ReactDragEvent } from 'react'
import { GripVertical, RotateCcw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { loopSpec } from '../../lib/knob_loops'
import { SETTING_DRAG_TYPE, useWorkspace } from '../../store/workspace_store'
import { waitsFor } from '../deck/hosts'
import { useAllStand } from '../deck/turns'
import { RowBackContext, type RowBack } from './row_back'

// The cells every row of a panel shares (index.css, .row): the mark and grip that lead it, and its way back
// to the default at its end. Both keep their place whether or not they show, so a row holds still as its
// setting leaves its default and comes back

// What a row adds that sets no setting of its own but a part of one, a field of a star system's body: the part by its
// key, which the row's menu explains (hint_menu.tsx), and, while it changes nothing, why, in words that end the
// sentence "It changes nothing now": its name is dim for it (index.css)
export interface RowPart {
  part?: string
  idle?: string
}

interface RowGripProps {
  // The setting the row sets; a row with none (a colour of the palette, a body's field) is carried nowhere
  settingKey?: string
  // What the drag is called while it is carried
  name: string
  // The row has a menu (hint_menu.tsx)
  menu?: boolean
  // It sets no setting the Bench takes by a drag, whatever its key: the switch of a category's head
  still?: boolean
  className?: string
}

// What the grip's tip says: what a drag of it does where the row stands, and what its menu holds
function gripTitle (key: string | undefined, onBench: boolean) {
  if (!key) return 'Click for the row\'s menu'
  const loop = loopSpec(key) ? 'loop, ' : ''
  return onBench
    ? `Drag to move; click for the row's menu: move, take off, ${loop}copy`
    : `Drag to the Bench; click for the row's menu: ${loop}copy, reset`
}

// The leading cell: the mark of a setting off its default, and, while the pointer is on its row or the focus
// in it, the grip in the mark's colour (index.css): a press opens the row's menu, in plain sight what a right click and
// Shift+F10 open too, and a setting's row is carried by it to the Bench and between its rows. A row with neither a
// setting nor a menu is only marked
export function RowGrip ({ settingKey, name, menu = true, still = false, className }: RowGripProps) {
  const carried = still ? undefined : settingKey
  if (!carried && !menu) {
    return <span aria-hidden="true" className="flex items-center justify-center"><span className="row-pip" /></span>
  }
  const start = (event: ReactDragEvent<HTMLSpanElement>) => {
    if (!carried) return
    event.dataTransfer.setData(SETTING_DRAG_TYPE, carried)
    event.dataTransfer.setData('text/plain', name)
    event.dataTransfer.effectAllowed = 'copyMove'
    const row = event.currentTarget.closest<HTMLElement>('[data-setting-key]')
    if (row) event.dataTransfer.setDragImage(row, 8, 13)
    useWorkspace.getState().setCarrying(carried)
  }
  return (
    <span
      aria-hidden="true"
      draggable={carried !== undefined}
      data-row-grip=""
      title={gripTitle(carried, false)}
      // Where it stands is told by the rows round it (deck/bench.tsx), read as the pointer comes
      onPointerEnter={(event) => { event.currentTarget.title = gripTitle(carried, event.currentTarget.closest('[data-bench]') !== null) }}
      onClick={(event) => {
        const at = event.currentTarget.getBoundingClientRect()
        event.currentTarget.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: at.left, clientY: at.bottom }))
      }}
      onDragStart={carried ? start : undefined}
      onDragEnd={carried ? () => useWorkspace.getState().setCarrying(null) : undefined}
      className={cn('relative flex items-center justify-center max-md:[@media(pointer:coarse)]:pointer-events-none', carried ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer', className)}
    >
      <span className="row-pip" />
      <GripVertical className="row-grip absolute h-3.5 w-3.5" strokeWidth={1.75} />
    </span>
  )
}

// What a row that changes nothing as the scene stands adds to its control's description, for one who hears
// the row and cannot see it dim: what it waits for, by name. Written once the rows stand, since a name is
// read off its row (deck/hosts.ts)
export function WaitsFor ({ entry }: { entry: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const allStand = useAllStand()
  useLayoutEffect(() => {
    if (ref.current && allStand) ref.current.textContent = `. It changes nothing now: it waits for ${waitsFor(entry)}`
  }, [entry, allStand])
  return <span ref={ref} />
}

interface RowWasProps {
  // Off its default
  shown: boolean
  // The default as the row writes it, or a colour's hex, which `swatch` draws
  value: string
  swatch?: boolean
  // The value the row stands at, as it writes it: one that is written alike is not told from it
  now?: string
  // The row's way back where it is not to the default (useRowBack)
  back: RowBack | null
}

// Where a row off its default came from, written before where it stands, with the arrow from one to the other: a
// slider's number, a switch's side, a colour's swatch. Where the row is measured from something else (`back`) it is that
// one's value under its name, with no arrow: the mark still measures from the default. One element, so what finds no
// room for a part of it shows none of it
export function RowWas ({ shown, value, swatch = false, now, back }: RowWasProps) {
  const from = back?.was
  if (from === null || (from === undefined && !shown)) return null
  const stood = from?.value ?? value
  if (stood === '' || stood === now) return null
  return (
    <span aria-hidden="true" data-row-default="" className={cn('flex shrink-0 items-baseline gap-1.5 font-mono text-micro text-subtle-foreground', from && 'mr-1')}>
      {/* Cut letter by letter, so the name asks for no width where the row's own name needs it */}
      {from && <span className="line-clamp-1 max-w-[5rem] break-all font-sans">{from.name}</span>}
      {swatch
        ? <span title={`${from ? from.name : 'Default'} ${stood}`} className="h-3.5 w-3.5 shrink-0 self-center border border-foreground/40 forced-colors:[forced-color-adjust:none]" style={{ backgroundColor: stood }} />
        : <span className="whitespace-nowrap">{stood}</span>}
      {!from && <span>{'\u2192'}</span>}
    </span>
  )
}

interface RowResetProps {
  // Off its default: the way back shows
  shown: boolean
  // The row's name and its default as it is written, for the button's own name
  name: string
  to: string
  onReset: () => void
  // The row has no key and no menu that does it (a row that only names its setting)
  only?: boolean
  // The row's way back where it is not to the default (useRowBack); left out, the one its list gives it
  back?: RowBack | null
}

// The closing cell: one press back to the default, there only while the setting is off it, or to what the row is measured
// from in its place (`back`). The keyboard has Delete on the control and Reset in its menu, so this one is the pointer's
// and takes no Tab stop, but where it is the only way back, and in a list of what was changed, which is read reset by reset
export function RowReset ({ name, only = false, back, ...own }: RowResetProps) {
  const given = useContext(RowBackContext)
  const { shown, to, onReset } = back ?? given ?? own
  const stops = only || given !== null
  if (!shown) return <span aria-hidden="true" />
  return (
    <button
      type="button"
      tabIndex={stops ? 0 : -1}
      aria-label={`Reset ${name} to ${to}`}
      title={`Reset to ${to}`}
      onClick={(event) => {
        // The button goes with what it put back: the focus it held passes to the row's control
        if (stops) event.currentTarget.closest('.row')?.querySelector<HTMLElement>(':is([role="slider"], button, input, textarea):not([tabindex="-1"])')?.focus({ preventScroll: true })
        onReset()
      }}
      // A finger's target is the row's height, from the card's edge into the gap before the value: past the edge it would
      // give the card a sideways scroll
      className="relative flex items-center justify-center text-subtle-foreground transition-colors duration-100 hover:text-foreground focus-visible:-outline-offset-2
        [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:inset-y-0 [@media(pointer:coarse)]:before:-left-3 [@media(pointer:coarse)]:before:right-0 [@media(pointer:coarse)]:before:content-['']"
    >
      <RotateCcw aria-hidden="true" className="h-3 w-3" strokeWidth={2} />
    </button>
  )
}
