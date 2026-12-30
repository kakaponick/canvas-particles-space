import { useEffect, useLayoutEffect, useRef } from 'react'
import { Eye } from 'lucide-react'
import { NO_SCENE } from '../lib/no_scene'
import SettingsBody from './settings_body'
import { cn, isTextEntry } from '@/lib/utils'
import { useNarrow } from '../hooks/use_narrow'
import { BENCH_CARD, COLUMN_REM, toggleBenchAlone, toggleControls, useWorkspace, type CardId, type Carried, sheetCard } from '../store/workspace_store'
import { useSheetYields } from '../hooks/use_timeline_shown'
import { useFilmStore } from '../store/film_store'
import { openMainMenu } from '../store/main_menu_store'
import { compare, putAgain, takeBack } from '../store/setting_history'
import HintMenu from './controls/hint_menu'
import MainMenu from './deck/main_menu'
import LoopEditor from './controls/loop_editor'
import Bar from './deck/bar'
import Card from './deck/card'
import { isCard } from './deck/cards'
import { stepBack, stepOn } from './deck/commands'
import { askPalette, drawChangeOnce } from './deck/hosts'
import Tips from './deck/tips'
import { buildAll, buildInTurns } from './deck/turns'

// The deck over the scene: one bar along the top that everything is opened from (deck/bar.tsx), and the cards
// it opens (deck/card.tsx), each as large as what it holds. A card kept open floats where its user put it or
// stands in the stack along an edge; the one opened last and not kept stands under the bar. The settings
// themselves are built here once, with the page, each category into an element a card takes in
// (deck/hosts.ts), so nothing a user opens builds anything while the scene runs. A film plays under the same bar and
// between the same cards, on a stage of its own (mode_shell.tsx)

// The cards docked along one edge, one under another, as tall together as they are and no taller; past the
// window's height the stack scrolls. The one a card is carried out of stands over the other and over the floating
// cards, so the card in the hand does too; it then draws the mark of its own edge (DockMark), under that card
function Stack ({ side, ids, carried }: { side: 'left' | 'right', ids: readonly CardId[], carried: Carried | null }) {
  const ref = useRef<HTMLDivElement>(null)
  const held = carried?.id ?? null
  const holds = held !== null && ids.includes(held)
  // The room a rolled card left under the rows (workspace_store) goes when the stack's cards change
  const order = ids.join()
  useLayoutEffect(() => {
    if (ref.current) ref.current.style.paddingBottom = ''
  }, [order])
  if (ids.length === 0) return null
  // A card carried off leaves no edge behind while it is the stack's only one
  const standing = ids.some(id => id !== held)
  return (
    <div
      ref={ref}
      data-stack={side}
      style={{ width: `${COLUMN_REM}rem` }}
      className={cn(
        'scroll-quiet fixed top-[var(--bar)] flex flex-col max-h-[calc(100dvh-var(--bar))] max-w-[100vw] border-input',
        holds ? 'z-[65]' : 'z-50',
        side === 'left' ? 'left-0' : 'right-0',
        standing && cn('bg-card', side === 'left' ? 'border-b border-r' : 'border-b border-l')
      )}
    >
      {/* Before the cards, so the last of them stays the last child */}
      {holds && carried && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[58]">
          <DockMark side={side} carried={carried} />
        </div>
      )}
      {ids.map(id => <Card key={id} id={id} mode="stack" />)}
    </div>
  )
}

// Where a carried card docks at one edge: the column it would join, as an outline, filled once the pointer has
// reached that edge, with a line at the place it would take among the cards there
function DockMark ({ side, carried }: { side: 'left' | 'right', carried: Carried }) {
  return (
    <>
      <div
        style={{ width: `${COLUMN_REM}rem` }}
        className={cn(
          'absolute top-[var(--bar)] h-28 border border-t-0 border-dashed transition-colors duration-100',
          side === 'left' ? 'left-0' : 'right-0',
          carried.zone === side ? 'border-foreground bg-muted' : 'border-ring'
        )}
      >
        <span className={cn('absolute bottom-2 whitespace-nowrap bg-background px-1.5 py-0.5 text-micro font-medium', side === 'left' ? 'left-2' : 'right-2', carried.zone === side ? 'text-foreground' : 'text-muted-foreground')}>
          {side === 'left' ? 'Dock left' : 'Dock right'}
        </span>
      </div>
      {carried.zone === side && (
        <span style={{ top: carried.line - 1, width: `${COLUMN_REM}rem` }} className={cn('absolute h-0.5 bg-primary', side === 'left' ? 'left-0' : 'right-0')} />
      )}
    </>
  )
}

// The marks of both edges, but the one a stack draws for itself
function Landing ({ carried, drawn }: { carried: Carried, drawn: 'left' | 'right' | null }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[58]">
      {(['left', 'right'] as const).filter(side => side !== drawn).map(side => <DockMark key={side} side={side} carried={carried} />)}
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
      className="deck-back fixed right-2 top-2 z-[60] flex h-8 items-center gap-1.5 border border-input bg-background/85 px-2.5 text-label text-muted-foreground opacity-0
        transition-opacity duration-200 hover:text-foreground hover:opacity-100 focus-visible:opacity-100 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:opacity-80"
    >
      <Eye aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
      Show the interface
      <kbd aria-hidden="true" className="border border-input px-1 font-mono text-micro text-subtle-foreground [@media(pointer:coarse)]:hidden">H</kbd>
    </button>
  )
}

// Whether the deck shows a card, whose rows it then needs
function cardStands () {
  const { open, peek, list } = useWorkspace.getState()
  return open.length > 0 || peek !== null || list !== null
}

function Workspace () {
  const open = useWorkspace(state => state.open)
  const places = useWorkspace(state => state.places)
  const peek = useWorkspace(state => state.peek?.id ?? null)
  const list = useWorkspace(state => state.list?.id ?? null)
  const carried = useWorkspace(state => state.carried)
  const hidden = useWorkspace(state => state.hidden)
  const filming = useFilmStore(state => state.open)
  const narrow = useNarrow()
  const yields = useSheetYields()
  const sheetSize = useWorkspace(state => state.sheet)
  // The deck is put away only over the scene itself: a film has its own full screen
  const away = hidden && !filming
  // With the Bench alone left it stands where it stood in the whole deck
  const alone = useWorkspace(state => state.benchAlone) && away

  const kept = open.filter(id => isCard(id) && (!alone || id === BENCH_CARD))
  const left = kept.filter(id => places[id]?.dock === 'left')
  const right = kept.filter(id => places[id]?.dock === 'right')
  const floating = kept.filter(id => places[id]?.dock === 'float')
  const held = carried?.id ?? null

  // How far the stacks reach in from each side, for what centres on the scene they leave free (index.css,
  // --dock-left and --dock-right), and where the film's stage stands (film_player.tsx)
  const bare = away && !alone
  const reachLeft = !narrow && !bare && left.some(id => id !== held) ? COLUMN_REM : 0
  const reachRight = !narrow && !bare && right.some(id => id !== held) ? COLUMN_REM : 0
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--dock-left', `${reachLeft}rem`)
    root.setProperty('--dock-right', `${reachRight}rem`)
  }, [reachLeft, reachRight])

  // The keys of the page itself. Ctrl+Z takes the last step on the settings back and Ctrl+Shift+Z or Ctrl+Y
  // puts it again (setting_history.ts), by the keys' places whatever the layout; a text field keeps its own
  // undo, and a film on show its timeline's. Escape with the focus on no text puts the peek away, or brings
  // back a deck put away; with neither it opens the main menu, but over a film, whose player it is the way out of.
  // A key alone does the rest, and can be turned off (the hand's Single-key Shortcuts):
  // the slash goes to the palette, the question mark opens the card of the controls and puts it away, H puts the deck away
  // and brings it back, with Shift all but the Bench, the backslash shows the preset in use beside what was made of it. Over a film the slash alone is
  // the page's, and the rest are the player's
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const films = useFilmStore.getState()
      if ((event.ctrlKey || event.metaKey) && !event.altKey && (event.code === 'KeyZ' || event.code === 'KeyY')) {
        if (event.defaultPrevented || isTextEntry(event.target)) return
        event.preventDefault()
        if (event.code === 'KeyY' || event.shiftKey) putAgain()
        else takeBack()
        return
      }
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey || isTextEntry(event.target)) return
      const workspace = useWorkspace.getState()
      if (event.key === 'Escape' && !event.shiftKey) {
        if (workspace.hidden && !films.open) workspace.setHidden(false)
        else if (!workspace.closePeek() && !films.open) {
          event.preventDefault()
          openMainMenu(true)
        }
        return
      }
      // Over a film the deck is never put away, nothing is compared, and the question mark is the player's own list
      if (!workspace.hand.keys || (films.open && event.key !== '/')) return
      if (event.key === '/') {
        event.preventDefault()
        askPalette()
      } else if (event.key === '?') {
        event.preventDefault()
        toggleControls()
      } else if (event.code === 'KeyH') {
        event.preventDefault()
        if (event.shiftKey) toggleBenchAlone()
        else workspace.setHidden(!workspace.hidden)
      } else if (event.code === 'Backslash' && !event.shiftKey) {
        event.preventDefault()
        compare()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // The mouse's side buttons, back and forward (4 and 5), take a step back and on wherever the pointer is, the film's while one is on
  // show, in place of the browser's own Back, which would leave the page. In a text field they go over what was typed. Heard as the
  // mouse's own events, since a button pressed while another is held brings no pointer's press
  useEffect(() => {
    const isSide = (event: MouseEvent) => event.button === 3 || event.button === 4
    const press = (event: MouseEvent) => {
      if (!isSide(event)) return
      event.preventDefault()
      // A drag under way is the hand's: no step goes from under it
      if ((event.buttons & 7) !== 0) return
      const back = event.button === 3
      if (isTextEntry(document.activeElement)) document.execCommand(back ? 'undo' : 'redo')
      else if (back) stepBack()
      else stepOn()
    }
    const hold = (event: MouseEvent) => { if (isSide(event)) event.preventDefault() }
    window.addEventListener('mousedown', press, true)
    window.addEventListener('mouseup', hold, true)
    window.addEventListener('auxclick', hold, true)
    return () => {
      window.removeEventListener('mousedown', press, true)
      window.removeEventListener('mouseup', hold, true)
      window.removeEventListener('auxclick', hold, true)
    }
  }, [])

  // Every category's rows, some nine hundred, are built once, a part of a category at a time (deck/turns.ts): the bar stands while
  // they come. A card that stands or is asked for meanwhile has them at once
  useLayoutEffect(() => {
    if (NO_SCENE || cardStands()) buildAll()
    const stop = buildInTurns()
    const leave = useWorkspace.subscribe(() => { if (cardStands()) buildAll() })
    return () => {
      stop()
      leave()
    }
  }, [])
  // A film's timeline names its lanes by their rows
  useEffect(() => { if (filming) buildAll() }, [filming])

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
  const sheet = useWorkspace(state => sheetCard({ ...state, open: state.open.filter(isCard) }))
  // The timeline of a film, opened after it, has its place there
  const sheeted = !narrow || bare || yields ? null : alone ? BENCH_CARD : sheet
  // How far that card reaches up from the screen's foot, where a film's stage ends (film_player.tsx): its header alone, or
  // as far as it stands under the hole; a taller one lies over the stage
  useEffect(() => {
    document.documentElement.style.setProperty('--sheet-foot', sheeted === null ? '0px' : sheetSize === 'low' ? 'calc(2.75rem + 1px)' : '46dvh')
  }, [sheeted, sheetSize])

  return (
    <>
      <SettingsBody />
      <Tips />
      {away ? <ShowDeck /> : <Bar />}
      {/* The stage of a film is narrower than the window: what it leaves beside a stack is the film's black, not the
          scene */}
      {filming && <div aria-hidden="true" className="fixed inset-0 z-[39] bg-black" />}
      {!narrow && !bare && (
        <>
          <Stack side="left" ids={left} carried={held !== null && left.includes(held) ? carried : null} />
          <Stack side="right" ids={right} carried={held !== null && right.includes(held) ? carried : null} />
          {/* The floating cards share one layer, and stand in it in the order their user last pressed them */}
          <div className={cn('pointer-events-none fixed inset-0 [&>*]:pointer-events-auto', held && floating.includes(held) ? 'z-[65]' : 'z-50')}>
            {floating.map(id => <Card key={id} id={id} mode="float" />)}
          </div>
          {peek && !alone && !kept.includes(peek) && <Card key={peek} id={peek} mode="peek" />}
          {list && (!alone || list === BENCH_CARD) && !kept.includes(list) && <Card key={list} id={list} mode="peek" />}
          {alone && list !== BENCH_CARD && !kept.includes(BENCH_CARD) && <Card key={BENCH_CARD} id={BENCH_CARD} mode="peek" />}
          {carried && <Landing carried={carried} drawn={held !== null && left.includes(held) ? 'left' : held !== null && right.includes(held) ? 'right' : null} />}
        </>
      )}
      {sheeted && <Card key={sheeted} id={sheeted} mode="sheet" />}
      {/* The hint behind a right-click, Shift+F10 or a long press, for every card */}
      <HintMenu />
      <LoopEditor />
      <MainMenu />
    </>
  )
}

export default Workspace
