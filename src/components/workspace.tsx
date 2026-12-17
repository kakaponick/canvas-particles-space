import { useEffect } from 'react'
import SettingsBody from './settings_body'
import { cn, isTextEntry } from '@/lib/utils'
import { useNarrow } from '../hooks/use_narrow'
import { COLUMN_REM, useWorkspace, type CardId, type Carried } from '../store/workspace_store'
import { useFilmStore } from '../store/film_store'
import HintMenu from './controls/hint_menu'
import Bar from './deck/bar'
import Card from './deck/card'
import { isCard } from './deck/cards'

// The deck over the scene: one bar along the top that everything is opened from (deck/bar.tsx), and the cards
// it opens (deck/card.tsx), each as large as what it holds. A card kept open floats where its user put it or
// stands in the stack along an edge; the one opened last and not kept stands under the bar. The settings
// themselves are built here once, with the page, each category into an element a card takes in
// (deck/hosts.ts), so nothing a user opens builds anything while the scene runs. The film mode's own panel and
// stage are mode_shell.tsx's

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
        'scroll-quiet fixed top-[var(--bar)] z-50 max-h-[calc(100dvh-var(--bar))] border-rule-strong bg-surface',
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

function Workspace () {
  const open = useWorkspace(state => state.open)
  const places = useWorkspace(state => state.places)
  const peek = useWorkspace(state => state.peek?.id ?? null)
  const carried = useWorkspace(state => state.carried)
  const filming = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const narrow = useNarrow()
  // With a film on show the deck is the film's only while it stands for the film's settings
  const whole = !filming || tweaking

  const kept = open.filter(isCard)
  const left = kept.filter(id => places[id]?.dock === 'left')
  const right = kept.filter(id => places[id]?.dock === 'right')
  const floating = kept.filter(id => places[id]?.dock === 'float')
  const held = carried?.id ?? null

  // How far the stacks reach in from each side, for what centres on the scene they leave free (index.css,
  // --dock-left and --dock-right), and where the film's stage stands (film_player.tsx)
  const reachLeft = whole && !narrow && left.some(id => id !== held) ? COLUMN_REM : 0
  const reachRight = whole && !narrow && right.some(id => id !== held) ? COLUMN_REM : 0
  useEffect(() => {
    const root = document.documentElement.style
    root.setProperty('--dock-left', `${reachLeft}rem`)
    root.setProperty('--dock-right', `${reachRight}rem`)
    root.setProperty('--stage-left', filming && !tweaking ? '340px' : `${reachLeft}rem`)
    root.setProperty('--stage-top', filming && tweaking ? 'var(--bar)' : '0px')
  }, [reachLeft, reachRight, filming, tweaking])

  // A slash from anywhere goes to the palette; while the films panel is open the slash is the film library's.
  // Escape with the focus on no text puts the peek away
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey || isTextEntry(event.target)) return
      if (event.key === '/') {
        const films = useFilmStore.getState()
        if (films.open && !films.tweaking) return
        const palette = document.querySelector<HTMLInputElement>('[data-palette]')
        if (!palette) return
        event.preventDefault()
        palette.focus()
        palette.select()
      } else if (event.key === 'Escape' && !event.shiftKey) {
        useWorkspace.getState().closePeek()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // On a narrow screen there is room for one card: the peek, or the one kept last
  const sheet = peek ?? kept[kept.length - 1] ?? null

  return (
    <>
      <SettingsBody />
      <Bar whole={whole} />
      {/* While the deck stands for a film the stage is narrower than the window: what it leaves beside a stack is
          the film's black, not the scene */}
      {filming && tweaking && <div aria-hidden="true" className="fixed inset-0 z-[39] bg-black" />}
      {whole && !narrow && (
        <>
          <Stack side="left" ids={left} held={held} />
          <Stack side="right" ids={right} held={held} />
          {floating.map(id => <Card key={id} id={id} mode="float" />)}
          {peek && !kept.includes(peek) && <Card key={peek} id={peek} mode="peek" />}
          {carried && <Landing carried={carried} />}
        </>
      )}
      {whole && narrow && sheet && <Card key={sheet} id={sheet} mode="sheet" />}
      {/* The hint behind a right-click, Shift+F10 or a long press, for every card */}
      <HintMenu />
    </>
  )
}

export default Workspace
