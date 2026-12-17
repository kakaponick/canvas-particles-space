import { Suspense, lazy, useEffect } from 'react'
import { Eye } from 'lucide-react'
import SettingsBody from './settings_body'
import { cn, isTextEntry } from '@/lib/utils'
import { useNarrow } from '../hooks/use_narrow'
import { COLUMN_REM, useWorkspace, type CardId, type Carried } from '../store/workspace_store'
import { useFilmStore } from '../store/film_store'
import { compare, putAgain, takeBack } from '../store/setting_history'
import HintMenu from './controls/hint_menu'
import Bar from './deck/bar'
import Card from './deck/card'
import { isCard } from './deck/cards'
import { drawChangeOnce } from './deck/hosts'
import Tips from './deck/tips'

// The deck over the scene: one bar along the top that everything is opened from (deck/bar.tsx), and the cards
// it opens (deck/card.tsx), each as large as what it holds. A card kept open floats where its user put it or
// stands in the stack along an edge; the one opened last and not kept stands under the bar. The settings
// themselves are built here once, with the page, each category into an element a card takes in
// (deck/hosts.ts), so nothing a user opens builds anything while the scene runs. The film mode's own panel and
// stage are mode_shell.tsx's

// The sheet of the mouse, the keys and the hand's settings: a chunk of its own, fetched when first opened
const ControlsSheet = lazy(() => import('./controls_sheet'))

// The cards docked along one edge, one under another, as tall together as they are and no taller; past the
// window's height the stack scrolls
function Stack ({ side, ids, held }: { side: 'left' | 'right', ids: readonly CardId[], held: CardId | null }) {
  if (ids.length === 0) return null
  // A card carried off leaves no edge behind while it is the stack's only one
  const standing = ids.some(id => id !== held)
  return (
    <div
      data-stack={side}
      style={{ width: `${COLUMN_REM}rem` }}
      className={cn(
        'scroll-quiet fixed top-[var(--bar)] z-50 max-h-[calc(100dvh-var(--bar))] max-w-[100vw] border-rule-strong bg-surface',
        side === 'left' ? 'left-0' : 'right-0',
        standing && (side === 'left' ? 'border-b border-r' : 'border-b border-l')
      )}
    >
      {ids.map(id => <Card key={id} id={id} mode="stack" />)}
    </div>
  )
}

// Where a carried card docks: the column it would join at each edge, as an outline, filled at the edge the
// pointer has reached, with a line at the place it would take among the cards there
function Landing ({ carried }: { carried: Carried }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[58]">
      {(['left', 'right'] as const).map(side => (
        <div
          key={side}
          style={{ width: `${COLUMN_REM}rem` }}
          className={cn(
            'absolute top-[var(--bar)] h-28 border border-t-0 border-dashed transition-colors duration-100',
            side === 'left' ? 'left-0' : 'right-0',
            carried.zone === side ? 'border-ink bg-ink/15' : 'border-ink-3'
          )}
        >
          <span className={cn('absolute bottom-2 whitespace-nowrap bg-carbon px-1.5 py-0.5 text-micro font-medium', side === 'left' ? 'left-2' : 'right-2', carried.zone === side ? 'text-ink' : 'text-ink-2')}>
            {side === 'left' ? 'Dock left' : 'Dock right'}
          </span>
        </div>
      ))}
      {carried.zone && (
        <span style={{ top: carried.line - 1, width: `${COLUMN_REM}rem` }} className={cn('absolute h-0.5 bg-ink', carried.zone === 'left' ? 'left-0' : 'right-0')} />
      )}
    </div>
  )
}

// The way back to a deck put away (H): in sight for a moment as the deck goes, then only under the pointer or
// the keyboard's focus, so the picture is judged with nothing over it
function ShowDeck () {
  return (
    <button
      type="button"
      data-show-deck=""
      aria-keyshortcuts="H"
      onClick={() => useWorkspace.getState().setHidden(false)}
      className="deck-back fixed right-2 top-2 z-[60] flex h-8 items-center gap-1.5 border border-rule-strong bg-carbon/85 px-2.5 text-label text-ink-2 opacity-0
        transition-opacity duration-200 hover:text-ink hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:opacity-80"
    >
      <Eye aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
      Show the interface
      <kbd aria-hidden="true" className="border border-rule-strong px-1 font-mono text-micro text-ink-3 [@media(pointer:coarse)]:hidden">H</kbd>
    </button>
  )
}

function Workspace () {
  const open = useWorkspace(state => state.open)
  const places = useWorkspace(state => state.places)
  const peek = useWorkspace(state => state.peek?.id ?? null)
  const list = useWorkspace(state => state.list?.id ?? null)
  const latest = useWorkspace(state => state.latest)
  const carried = useWorkspace(state => state.carried)
  const hidden = useWorkspace(state => state.hidden)
  const controls = useWorkspace(state => state.controls)
  const filming = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const narrow = useNarrow()
  // With a film on show the deck is the film's only while it stands for the film's settings
  const whole = !filming || tweaking
  // The deck is put away only over the scene itself: a film has its own full screen
  const away = hidden && !filming

  const kept = open.filter(isCard)
  const left = kept.filter(id => places[id]?.dock === 'left')
  const right = kept.filter(id => places[id]?.dock === 'right')
  const floating = kept.filter(id => places[id]?.dock === 'float')
  const held = carried?.id ?? null

  // How far the stacks reach in from each side, for what centres on the scene they leave free (index.css,
  // --dock-left and --dock-right), and where the film's stage stands (film_player.tsx)
  const reachLeft = whole && !narrow && !away && left.some(id => id !== held) ? COLUMN_REM : 0
  const reachRight = whole && !narrow && !away && right.some(id => id !== held) ? COLUMN_REM : 0
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--dock-left', `${reachLeft}rem`)
    root.setProperty('--dock-right', `${reachRight}rem`)
    root.setProperty('--stage-left', filming && !tweaking ? '340px' : `${reachLeft}rem`)
    root.setProperty('--stage-top', filming && tweaking ? 'var(--bar)' : '0px')
  }, [reachLeft, reachRight, filming, tweaking])

  // The keys of the page itself. Ctrl+Z takes the last step on the settings back and Ctrl+Shift+Z or Ctrl+Y
  // puts it again (setting_history.ts), by the keys' places whatever the layout; a text field keeps its own
  // undo, and a film on show its timeline's. Escape with the focus on no text puts the peek away, or brings
  // back a deck put away. A key alone does the rest, and can be turned off (the hand's Single-key Shortcuts):
  // the slash goes to the palette, the question mark opens the sheet of the controls, H puts the deck away
  // and brings it back, the backslash shows the preset in use beside what was made of it. While the films
  // panel is open those keys are the film mode's
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const films = useFilmStore.getState()
      const filmsOwn = films.open && !films.tweaking
      if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.code === 'KeyZ' || event.code === 'KeyY')) {
        if (event.defaultPrevented || isTextEntry(event.target) || filmsOwn) return
        event.preventDefault()
        if (event.code === 'KeyY' || event.shiftKey) putAgain()
        else takeBack()
        return
      }
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey || isTextEntry(event.target)) return
      const workspace = useWorkspace.getState()
      if (event.key === 'Escape' && !event.shiftKey) {
        if (workspace.hidden) workspace.setHidden(false)
        else workspace.closePeek()
        return
      }
      if (filmsOwn || !workspace.hand.keys || workspace.controls) return
      if (event.key === '/') {
        const palette = document.querySelector<HTMLInputElement>('[data-palette]')
        if (!palette) return
        event.preventDefault()
        palette.focus()
        palette.select()
      } else if (event.key === '?') {
        event.preventDefault()
        workspace.setControls(true)
      } else if (event.code === 'KeyH' && !event.shiftKey) {
        event.preventDefault()
        workspace.setHidden(!workspace.hidden)
      } else if (event.code === 'Backslash' && !event.shiftKey) {
        event.preventDefault()
        compare()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // What the browser builds the first time a part of the deck changes, paid as the page loads
  // (deck/hosts.ts), when it has nothing else to do
  useEffect(() => {
    const draw = drawChangeOnce
    // Safari has no idle callback
    if (typeof window.requestIdleCallback !== 'function') {
      const timer = window.setTimeout(draw, 300)
      return () => window.clearTimeout(timer)
    }
    const idle = window.requestIdleCallback(draw, { timeout: 2000 })
    return () => window.cancelIdleCallback(idle)
  }, [])

  // On a narrow screen there is room for one card: the peek opened last, or the card kept last
  const sheet = (latest === 'list' ? list ?? peek : peek ?? list) ?? kept[kept.length - 1] ?? null

  return (
    <>
      <SettingsBody />
      <Tips />
      {away ? <ShowDeck /> : <Bar whole={whole} />}
      {/* While the deck stands for a film the stage is narrower than the window: what it leaves beside a stack is
          the film's black, not the scene */}
      {filming && tweaking && <div aria-hidden="true" className="fixed inset-0 z-[39] bg-black" />}
      {whole && !narrow && !away && (
        <>
          <Stack side="left" ids={left} held={held} />
          <Stack side="right" ids={right} held={held} />
          {/* The floating cards share one layer, and stand in it in the order their user last pressed them */}
          <div className={cn('pointer-events-none fixed inset-0 [&>*]:pointer-events-auto', held && floating.includes(held) ? 'z-[65]' : 'z-50')}>
            {floating.map(id => <Card key={id} id={id} mode="float" />)}
          </div>
          {peek && !kept.includes(peek) && <Card key={peek} id={peek} mode="peek" />}
          {list && !kept.includes(list) && <Card key={list} id={list} mode="peek" />}
          {carried && <Landing carried={carried} />}
        </>
      )}
      {whole && narrow && !away && sheet && <Card key={sheet} id={sheet} mode="sheet" />}
      {/* The hint behind a right-click, Shift+F10 or a long press, for every card */}
      <HintMenu />
      {controls && <Suspense fallback={null}><ControlsSheet /></Suspense>}
    </>
  )
}

export default Workspace
