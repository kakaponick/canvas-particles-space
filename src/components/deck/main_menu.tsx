import { useId, useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Bookmark, Columns2, Copy, Download, EyeOff, Keyboard, PanelsTopLeft, Pause, Play, Redo2, RotateCcw, Save, Sparkle, Undo2, Upload, X, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Kbd } from '@/components/ui/kbd'
import { MENU, MENU_ITEM, MENU_KEYS } from '@/components/ui/looks'
import { useNarrow } from '../../hooks/use_narrow'
import { usePresetInUse, changedFrom } from '../../hooks/use_preset_in_use'
import { useSteps } from '../../hooks/use_steps'
import { isLetter } from '../../lib/key_ways'
import { useFilmStore } from '../../store/film_store'
import { closeMainMenu, useMainMenu } from '../../store/main_menu_store'
import { useOpeningChoice } from '../../store/opening_store'
import { useParticleStore } from '../../store/particle_store'
import { DEFAULT_PRESET } from '../../store/preset_store'
import { useHistory } from '../../store/setting_history'
import { REDO_KEYS, UNDO_KEYS, keysOrTouch } from '../../store/undo_words'
import { INTRO_CARD, toggleControls, useWorkspace } from '../../store/workspace_store'
import { CONTROLS_TITLE, INTRO_TITLE } from './cards'
import { COMMANDS } from './commands'

// The main menu: what is done to the whole scene and to the page itself, which no family of settings in the bar holds. It
// stands in the middle over the dimmed scene, which goes on under it. An item keeps its place: one with nothing to do is dim
// and says why, so the hand learns where each is. What the bar has a button for (the presets, the films, undo, full screen) is
// not repeated, but where a narrow bar has let it go

interface Entry {
  label: string
  icon: LucideIcon
  keys?: string
  // How it stands, where that is not as the page comes
  state?: string
  // Why it does nothing now
  idle?: string
  run: () => void
}

const command = (label: string) => {
  const found = COMMANDS.find(entry => entry.label === label)
  return { keys: found?.keys, run: () => found?.run() }
}
const FILMED = 'A film is on show'
const menuButton = () => document.querySelector<HTMLElement>('[data-main-menu-button]')

function useEntries (): { name: string, entries: Entry[] }[] {
  const narrow = useNarrow()
  const film = useFilmStore(state => state.open)
  const filmed = film ? FILMED : undefined
  const paused = useParticleStore(state => state.isPaused)
  const moved = useParticleStore(state => changedFrom(state, DEFAULT_PRESET.settings))
  const { name, changed } = usePresetInUse()
  const comparing = useHistory(state => state.comparing !== null)
  const { last, next } = useSteps()
  const plays = useOpeningChoice(state => state.plays)
  const benchEmpty = useWorkspace(state => state.pinned.length === 0)
  const noCard = useWorkspace(state => state.open.length === 0 && state.peek === null && state.list === null)
  const putAway = useWorkspace(state => state.cardsBefore !== null)
  return [
    {
      name: 'Scene',
      entries: [
        ...(narrow
          ? [
            { label: last ? `Undo ${last}` : 'Undo', icon: Undo2, keys: UNDO_KEYS, idle: last ? undefined : 'Nothing to undo', run: command('Undo').run },
            { label: next ? `Redo ${next}` : 'Redo', icon: Redo2, keys: REDO_KEYS, idle: next ? undefined : 'Nothing to redo', run: command('Redo').run }
          ]
          : []),
        { label: paused ? 'Resume the motion' : 'Pause the motion', icon: paused ? Play : Pause, idle: filmed, run: command('Pause or resume the motion').run },
        { label: 'Save as a preset', icon: Save, run: command('Save as a preset').run },
        { label: 'Copy link', icon: Copy, run: command('Copy a link to these settings').run },
        { label: 'Save to a file', icon: Download, run: command('Save the settings to a file').run },
        { label: 'Load from a file', icon: Upload, run: command('Load settings from a file').run },
        comparing
          ? { label: 'Bring your settings back', icon: Columns2, ...command('Bring your settings back') }
          : { label: `Compare with ${name}`, icon: Columns2, idle: filmed ?? (changed ? undefined : `Nothing is changed from ${name}`), ...command('Compare with the preset in use') },
        { label: 'Reset all settings', icon: RotateCcw, idle: moved || film ? undefined : 'Every setting is on its default', run: command('Reset every setting to its default').run }
      ]
    },
    {
      name: 'Interface',
      entries: [
        { label: INTRO_TITLE, icon: Sparkle, state: plays ? undefined : 'Off', idle: filmed, run: () => useWorkspace.getState().show(INTRO_CARD, undefined, menuButton()) },
        { label: CONTROLS_TITLE, icon: Keyboard, keys: '?', idle: filmed, run: () => toggleControls(menuButton()) },
        { label: 'Hide the interface', icon: EyeOff, idle: filmed, ...command('Hide the interface') },
        { label: 'Show the Bench alone', icon: Bookmark, idle: filmed ?? (benchEmpty ? 'The Bench is empty' : undefined), ...command('Show the Bench alone') },
        noCard && putAway
          ? { label: 'Put the cards back', icon: PanelsTopLeft, run: command('Put the cards back').run }
          : { label: 'Close every card', icon: PanelsTopLeft, idle: noCard ? 'No card is open' : undefined, run: command('Close every card').run }
      ]
    }
  ]
}

function MenuPanel () {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const groups = useEntries()
  const byKey = useMainMenu(state => state.byKey)

  // The browser's own modal: what lies under it takes no focus and no press, and its close, which has to come before the dialog
  // leaves the page, gives the focus back to what held it
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    const first = byKey ? dialog.querySelector<HTMLElement>('[role="menuitem"]:not([aria-disabled])') : null
    ;(first ?? dialog.querySelector<HTMLElement>('[role="menu"]'))?.focus()
    return () => dialog.close()
  }, [byKey])

  const take = (entry: Entry) => {
    if (entry.idle) return
    // The dialog gives the focus back before the act, which may put it elsewhere
    ref.current?.close()
    closeMainMenu()
    entry.run()
  }

  const handleKeys = (event: ReactKeyboardEvent<HTMLDialogElement>) => {
    // No key goes past the menu to the page's own
    event.stopPropagation()
    if (event.key === 'Escape' || event.key === 'Tab') {
      event.preventDefault()
      // The press that opened the menu may still be held
      if (!event.repeat) closeMainMenu()
      return
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const all = groups.flatMap(group => group.entries)
    // The keys it shows do in it what they do on the page: a sign as it is typed, a letter with its Shift
    const pressed = event.key.length === 1 && isLetter(event) ? `${event.shiftKey ? 'Shift+' : ''}${event.key.toUpperCase()}` : event.key
    const named = all.find(entry => entry.keys === pressed)
    if (named) {
      event.preventDefault()
      take(named)
      return
    }
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    const at = items.indexOf(document.activeElement as HTMLElement)
    const moves: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at < 0 ? items.length - 1 : at - 1, Home: 0, End: items.length - 1 }
    if (event.key in moves) {
      event.preventDefault()
      items[(moves[event.key] + items.length) % items.length].focus()
    } else if (isLetter(event)) {
      const typed = event.key.toLowerCase()
      ;[...items.slice(at + 1), ...items.slice(0, at + 1)].find(item => item.dataset.name?.toLowerCase().startsWith(typed))?.focus()
    }
  }

  return (
    <dialog
      ref={ref}
      data-main-menu=""
      aria-labelledby={titleId}
      onKeyDown={handleKeys}
      onCancel={(event) => { event.preventDefault(); closeMainMenu() }}
      // A press on the dimmed scene, which is the dialog's own ground outside its box
      onPointerDown={(event) => { if (event.target === event.currentTarget) closeMainMenu() }}
      // ui-rules: the dialog itself takes no focus, its items do and show it
      className={cn('card-in m-auto max-h-[calc(100dvh-1rem)] w-[21rem] max-w-[calc(100vw-1rem)] overflow-y-auto [scrollbar-width:thin] outline-none backdrop:bg-black/70', MENU, 'p-0')}
    >
      <div className="p-1">
        <div className="flex h-9 items-center justify-between pl-2 pr-0.5">
          <h2 id={titleId} className="font-heading text-title font-medium">Menu</h2>
          <button type="button" tabIndex={-1} aria-label="Close the menu" onClick={closeMainMenu} className="flex h-7 min-w-7 items-center justify-center text-muted-foreground transition-colors duration-100 hover:text-foreground [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11">
            <Kbd aria-hidden="true" className="[@media(pointer:coarse)]:hidden">Esc</Kbd>
            <X aria-hidden="true" className="hidden h-4 w-4 [@media(pointer:coarse)]:block" strokeWidth={1.75} />
          </button>
        </div>
        <div role="menu" aria-labelledby={titleId} tabIndex={-1} className="outline-none">
          {groups.map(({ name, entries }) => (
            <div key={name} role="group" aria-label={name} className="-mx-1 border-t border-border px-1 pb-1 pt-1 last:pb-0">
              <p aria-hidden="true" className="px-2 pb-0.5 pt-1 text-micro text-muted-foreground">{name}</p>
              {entries.map(entry => (
                <button
                  key={entry.label}
                  type="button"
                  role="menuitem"
                  tabIndex={-1}
                  data-name={entry.label}
                  title={entry.idle}
                  aria-disabled={entry.idle ? true : undefined}
                  aria-description={entry.idle}
                  aria-keyshortcuts={entry.keys?.length === 1 ? entry.keys : undefined}
                  onClick={() => take(entry)}
                  className={cn(MENU_ITEM, 'h-8', entry.idle && 'text-subtle-foreground')}
                >
                  <entry.icon aria-hidden="true" className={cn('h-4 w-4 shrink-0', entry.idle ? 'text-subtle-foreground' : 'text-muted-foreground')} strokeWidth={1.75} />
                  <span className="min-w-0 truncate">{entry.label}</span>
                  {entry.state && <span className="ml-auto shrink-0 text-muted-foreground">{entry.state}</span>}
                  {entry.keys && keysOrTouch(entry.keys, '') && <kbd aria-hidden="true" className={cn(MENU_KEYS, 'shrink-0')}>{entry.keys}</kbd>}
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
    </dialog>
  )
}

/** The main menu while it is asked for */
export default function MainMenu () {
  return useMainMenu(state => state.open) ? <MenuPanel /> : null
}
