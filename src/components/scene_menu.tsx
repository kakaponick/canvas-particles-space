import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { Anchor, ArrowDownToDot, ClipboardPaste, Copy, Crosshair, Eye, Focus, Keyboard, Link2, MapPin, MousePointer2, PanelTop, LogOut, Pause, Play, Repeat, RotateCcw, SlidersHorizontal, Sparkle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { placeMenu, useOutsidePress } from '../hooks/use_menu'
import { MENU, MENU_ITEM, MENU_KEYS } from '@/components/ui/looks'
import { markUsed, sayOverScene, sceneHand, useScenePointerStore, type ViewSide } from '../store/scene_pointer_store'
import { useParticleStore } from '../store/particle_store'
import { activePresetOf, usePresetStore } from '../store/preset_store'
import { askBody } from '../store/system_open'
import { copySetupLink } from '../store/setup_share'
import { BENCH_EMPTY, INTRO_CARD, MOTION_CARD, toggleControls, useWorkspace, type CardId } from '../store/workspace_store'
import { cameraAtHome } from '../lib/camera_keys'
import { isDescending } from '../lib/descent_camera'
import { bodyInStead } from '../lib/star_system'
import { placeMoves, placedOf, steadOf, type Stead } from '../lib/stead_words'
import { copyView, pasteView } from '../store/camera_motion_store'
import { enterDescent, hasHole, leaveDescent, lookInDescent, playDescent, setFreeFall } from '../store/descent_hand'
import { CONTROLS_TITLE, INTRO_TITLE, MOTION_TITLE } from './deck/cards'

// Gap between the menu and the point it opens at
const OFFSET = 4

const ITEM = MENU_ITEM

const CHOICE = 'flex h-full flex-1 cursor-default items-center gap-1.5 whitespace-nowrap px-2 text-label enabled:hover:bg-accent aria-disabled:hover:bg-transparent focus-visible:bg-accent focus-visible:outline-1 focus-visible:-outline-offset-1'

interface Item {
  label: string
  icon: ReactNode
  // The key that does the same on the focused scene; a letter, a digit or a sign does it in the open menu too
  keys?: string
  run: () => void
}
// One act with a few aims, side by side in one line: the side the view is looked from, what of a copied view is laid;
// `idle` says why one cannot be had now
interface Choice {
  label: string
  icon: ReactNode
  choices: readonly { word: string, name: string, keys?: string, idle?: string, run: () => void }[]
}
// Items that belong together, a rule between one run and the next
type Run = readonly (Item | Choice)[]

const sceneCanvas = () => document.querySelector<HTMLCanvasElement>('canvas[role="application"]')
// How long after a finger lifts a mouse's press outside the menu moves no focus: the press a browser makes
// of the lift comes at once, ms
const KEEPS_FOCUS_MS = 700

const lookFrom = (side: ViewSide) => {
  markUsed('views')
  sceneHand.lookFrom?.(side)
}
const frameHole = () => {
  markUsed('frame')
  sceneHand.frameHole?.()
}

// The card that holds what stands at the hole's place
const STEAD_CARDS: Record<Exclude<Stead, ''>, { name: string, card: CardId }> = {
  hole: { name: 'Black Hole', card: 'black-hole' }, body: { name: 'Star System', card: 'star-system' }
}

// The scene's own menu: what a right-click on the scene opens, and Shift+F10 on the focused scene (the
// canvas asks for it, particle_canvas.tsx). Its first run is what is done to what it was asked on, the hole or
// that point of the scene; the runs under it are the same everywhere: the view and the motion, the clipboard, the
// cards. So a hole that follows the pointer, and is under every press that rests, hides none of them. Each item
// names the key that does the same. One menu for the page, in the look of a row's menu (hint_menu.tsx)
function SceneMenu () {
  const menu = useScenePointerStore(state => state.menu)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const paused = useParticleStore(state => state.isPaused)
  const hidden = useWorkspace(state => state.hidden)
  const benchEmpty = useWorkspace(state => state.pinned.length === 0)
  const home = usePresetStore(state => activePresetOf(state).settings)
  const away = useParticleStore(state => !cameraAtHome(state, home))
  const descending = useParticleStore(isDescending)
  const enterable = useParticleStore(hasHole)
  const stead = useParticleStore(steadOf)
  const name = useParticleStore(placedOf)
  const placed = useParticleStore(placeMoves)
  const steadCard = STEAD_CARDS[stead || 'hole']
  const free = useParticleStore(state => state.cameraFallFree > 0.5)
  const falling = useScenePointerStore(state => state.descentPlays !== 0)
  const [position, setPosition] = useState<{ left: number, top: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Kept inside the window: over the point when there is no room below, beside it where there is none either way, so the hole it
  // was asked on stays in sight
  useLayoutEffect(() => {
    const element = menuRef.current
    if (!menu || !element) {
      setPosition(null)
      return
    }
    const { width, height } = element.getBoundingClientRect()
    setPosition(placeMenu({ x: menu.x, under: menu.y + OFFSET, over: menu.y - OFFSET }, width, height))
  }, [menu])

  // The focus goes in once the menu is drawn at its place: on its first item for the keyboard, which asked
  // for it, on the menu itself for a pointer, which is on its way to an item
  useLayoutEffect(() => {
    if (!position || !menu) return
    const first = menu.byKey ? menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]') : null
    ;(first ?? menuRef.current)?.focus({ preventScroll: true })
  }, [position, menu])

  // A press elsewhere on the deck, a wheel, a resize or Escape closes it. A press on the scene is the
  // canvas's to answer: it closes the menu and does nothing else
  useOutsidePress(menu !== null, target => target instanceof HTMLCanvasElement || Boolean(menuRef.current?.contains(target)), () => useScenePointerStore.setState({ menu: null }))
  useEffect(() => {
    if (!menu) return
    const close = () => useScenePointerStore.setState({ menu: null })
    // On the window in the capture phase, ahead of the card that would close on the same key
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      close()
      sceneCanvas()?.focus({ preventScroll: true })
    }
    // A finger's long press opens the menu while the finger is still down; as it lifts, the browser sends the
    // mouse's press it makes of a touch to the scene, which would take the focus and so close the menu. For
    // a moment after a finger lifts, a mouse's press outside the menu moves no focus
    let liftedAt = -Infinity
    // Where the menu opened over the finger that asked for it, that finger's lift is no tap on the item there:
    // a click counts once a finger has come down on the menu as it stands
    let held = menu.byTouch
    const noteTouch = () => { held = false }
    const dropLift = (event: MouseEvent) => {
      if (!held || !menuRef.current?.contains(event.target as Node)) return
      held = false
      event.preventDefault()
      event.stopPropagation()
    }
    const noteLift = () => { liftedAt = performance.now() }
    const keepFocus = (event: MouseEvent) => {
      if (performance.now() - liftedAt < KEEPS_FOCUS_MS && !menuRef.current?.contains(event.target as Node)) event.preventDefault()
    }
    document.addEventListener('touchend', noteLift, true)
    document.addEventListener('touchcancel', noteLift, true)
    document.addEventListener('mousedown', keepFocus, true)
    document.addEventListener('touchstart', noteTouch, { capture: true, passive: true })
    document.addEventListener('click', dropLift, true)
    window.addEventListener('keydown', handleKeyDown, true)
    // The wheel over the menu scrolls it, where the window is lower than it is
    const handleWheel = (event: WheelEvent) => { if (!menuRef.current?.contains(event.target as Node)) close() }
    window.addEventListener('wheel', handleWheel, { capture: true, passive: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('touchend', noteLift, true)
      document.removeEventListener('touchcancel', noteLift, true)
      document.removeEventListener('mousedown', keepFocus, true)
      document.removeEventListener('touchstart', noteTouch, { capture: true })
      document.removeEventListener('click', dropLift, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('wheel', handleWheel, { capture: true })
      window.removeEventListener('resize', close)
    }
  }, [menu])

  if (!menu) return null

  // An item done: the menu goes, and the focus it held returns to the scene it came from
  const done = (action: () => void, refocus = true) => () => {
    useScenePointerStore.setState({ menu: null })
    action()
    if (refocus) sceneCanvas()?.focus({ preventScroll: true })
  }
  const open = (card: CardId) => done(() => {
    // The Star System card opens on the row of the body that stands there
    // A card asked for over a deck put away brings the deck
    if (useWorkspace.getState().hidden) useWorkspace.getState().setHidden(false)
    if (card === 'star-system') askBody(bodyInStead(useParticleStore.getState().starSystem, 'main')?.name ?? '')
    useWorkspace.getState().show(card, menu.x)
  }, false)
  const down: Item[] = enterable ? [{ label: 'Go down into the hole', icon: <ArrowDownToDot />, keys: 'G', run: done(enterDescent) }] : []
  const frame: Item[] = stead ? [{ label: `Frame the ${name}`, icon: <Focus />, keys: 'F', run: done(frameHole) }] : []
  const target: Run = descending
    ? [
      { label: 'Leave the descent', icon: <LogOut />, keys: 'G', run: done(leaveDescent) },
      { label: falling ? 'Stop here' : 'Go by itself', icon: falling ? <Pause /> : <Play />, keys: 'Space', run: done(playDescent) },
      { label: free ? 'Hover' : 'Free fall', icon: <ArrowDownToDot />, run: done(() => setFreeFall(!free)) }
    ]
    : menu.onHole
      ? [
        following
          ? { label: `Anchor the ${name} here`, icon: <Anchor />, keys: 'Enter', run: done(() => sceneHand.switchHole?.()) }
          : { label: `Let the ${name} follow the pointer`, icon: <MousePointer2 />, keys: 'Enter', run: done(() => sceneHand.switchHole?.()) },
        ...frame,
        { label: `Center the ${name}`, icon: <Crosshair />, keys: 'C', run: done(() => sceneHand.centreHole?.()) },
        ...down,
        { label: `${steadCard.name} settings`, icon: <SlidersHorizontal />, run: open(steadCard.card) }
      ]
      : [
        ...(placed ? [{ label: `Put the ${name} here`, icon: <MapPin />, run: done(() => sceneHand.putHole?.(menu.x, menu.y)) }] : []),
        ...frame,
        ...down
      ]
  const look: Choice = descending
    ? {
      label: 'Look at',
      icon: <Eye />,
      choices: [
        { word: 'hole', name: 'Look at the hole', keys: '1', run: done(() => lookInDescent('hole')) },
        { word: 'edge', name: 'Look at the edge of the dark', keys: '3', run: done(() => lookInDescent('edge')) },
        { word: 'sky', name: 'Look at the sky', keys: '7', run: done(() => lookInDescent('sky')) }
      ]
    }
    : {
      label: 'Look from',
      icon: <Eye />,
      choices: [
        { word: 'front', name: 'Look from the front', keys: '1', run: done(() => lookFrom('front')) },
        { word: 'side', name: 'Look from the side', keys: '3', run: done(() => lookFrom('right')) },
        { word: 'top', name: 'Look from the top', keys: '7', run: done(() => lookFrom('top')) }
      ]
    }
  // With the deck put away the way back to it leads, for a mouse has no other in sight
  const back: Item[] = hidden ? [{ label: 'Show the interface', icon: <PanelTop />, keys: 'H', run: done(() => useWorkspace.getState().setHidden(false)) }] : []
  const runs: Run[] = [
    back,
    target,
    [
      look,
      ...(away && !descending ? [{ label: 'Reset view', icon: <RotateCcw />, keys: 'Home', run: done(() => sceneHand.resetView?.()) }] : []),
      ...(descending ? [] : [{ label: paused ? 'Resume the motion' : 'Pause the motion', icon: paused ? <Play /> : <Pause />, run: done(() => useParticleStore.getState().togglePause()) },
        { label: MOTION_TITLE, icon: <Repeat />, run: open(MOTION_CARD) },
        { label: INTRO_TITLE, icon: <Sparkle />, run: open(INTRO_CARD) }])
    ],
    [
      { label: 'Copy the view', icon: <Copy />, run: done(() => copyView()) },
      {
        label: 'Copy with',
        icon: <PanelTop />,
        choices: [
          { word: 'Bench only', name: 'Copy the view to open with your Bench as the only panel', idle: benchEmpty ? 'The Bench is empty: put a setting on it first' : undefined, run: benchEmpty ? () => sayOverScene(...BENCH_EMPTY) : done(() => copyView('bench')) },
          { word: 'no interface', name: 'Copy the view to open as a clean picture, with no interface', run: done(() => copyView('none')) }
        ]
      },
      {
        label: 'Paste',
        icon: <ClipboardPaste />,
        choices: [
          { word: 'view', name: 'Paste the view copied, whole: its scene, camera, motion and moment', run: done(() => pasteView()) },
          { word: 'camera only', name: 'Paste the copied view\'s camera and its motion over this scene', run: done(() => pasteView(true)) }
        ]
      },
      { label: 'Copy link', icon: <Link2 />, run: done(copySetupLink) }
    ],
    [
      { label: 'Camera settings', icon: <SlidersHorizontal />, run: open('camera') },
      { label: CONTROLS_TITLE, icon: <Keyboard />, keys: '?', run: done(() => toggleControls(sceneCanvas()), false) }
    ]
  ]
  // The keys the menu shows, as they do on the scene; Enter, Space and Home are a menu's own
  const byKey = new Map<string, () => void>()
  for (const item of runs.flat()) {
    for (const { keys, run } of 'choices' in item ? item.choices : [item]) if (keys?.length === 1) byKey.set(keys.toLowerCase(), run)
  }

  const handleKeys = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }
    const run = event.ctrlKey || event.altKey || event.metaKey ? undefined : byKey.get(event.key.toLowerCase())
    if (run) {
      event.preventDefault()
      event.stopPropagation()
      run()
      return
    }
    // The aims of one line stand side by side: left and right go along them as down and up do
    const move = moves[event.key] ?? (document.activeElement?.closest('[data-choices]') ? { ArrowRight: 1, ArrowLeft: -1 }[event.key] : undefined)
    if (move === undefined) return
    event.preventDefault()
    const entries = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]')]
    if (entries.length === 0) return
    const index = entries.indexOf(document.activeElement as HTMLElement)
    const next = move === Infinity ? entries.length - 1 : move === -Infinity ? 0 : index < 0 ? (move > 0 ? 0 : entries.length - 1) : (index + move + entries.length) % entries.length
    entries[next].focus()
  }

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={menu.onHole ? steadCard.name : 'Scene'}
      tabIndex={-1}
      onKeyDown={handleKeys}
      // The scene's menu is the scene's alone: the browser's opens neither over it
      onContextMenu={event => event.preventDefault()}
      // Tab away closes it, as it would any menu
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) useScenePointerStore.setState({ menu: null })
      }}
      className={`fixed z-[70] overflow-y-auto [scrollbar-width:thin] max-h-[calc(100dvh-16px)] w-max min-w-[13rem] max-w-[min(20rem,calc(100vw-16px))] ${MENU} outline-none`}
      // Drawn at its place once measured, so it never flashes at the wrong spot
      style={position ? { left: position.left, top: position.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      {runs.filter(run => run.length > 0).map((run, index) => (
        <div key={index} role="group" className="-mx-1 border-t border-border p-1 first:border-t-0 first:pt-0 last:pb-0">
          {run.map(item => 'choices' in item
            ? (
              <div key={item.label} role="group" aria-label={item.label} data-choices="" className="flex h-7 items-center gap-2 pl-2 text-label text-foreground [@media(pointer:coarse)]:h-11">
                <span aria-hidden="true" className="flex shrink-0 text-muted-foreground [&>svg]:h-3.5 [&>svg]:w-3.5">{item.icon}</span>
                {/* One width on every such line, so their choices start on one edge and share all the rest of it */}
                <span aria-hidden="true" className="w-[4.75rem] shrink-0">{item.label}</span>
                {item.choices.map(choice => (
                  <button key={choice.word} type="button" role="menuitem" tabIndex={-1} aria-label={choice.name} title={choice.idle ?? (choice.keys ? undefined : choice.name)} aria-disabled={choice.idle ? true : undefined} aria-keyshortcuts={choice.keys} onClick={choice.run} className={CHOICE}>
                    <span className={choice.idle ? 'text-subtle-foreground' : 'underline decoration-subtle-foreground decoration-1 underline-offset-[3px]'}>{choice.word}</span>
                    {choice.keys && <kbd aria-hidden="true" className="font-sans text-micro text-muted-foreground [@media(pointer:coarse)]:hidden">{choice.keys}</kbd>}
                  </button>
                ))}
              </div>
            )
            : (
              <button key={item.label} type="button" role="menuitem" tabIndex={-1} aria-keyshortcuts={item.keys} onClick={item.run} className={ITEM}>
                <span aria-hidden="true" className="flex shrink-0 text-muted-foreground [&>svg]:h-3.5 [&>svg]:w-3.5">{item.icon}</span>
                <span className="min-w-0 flex-1 truncate">{item.label}</span>
                {item.keys && <kbd aria-hidden="true" className={cn(MENU_KEYS, '[@media(pointer:coarse)]:hidden')}>{item.keys}</kbd>}
              </button>
            ))}
        </div>
      ))}
    </div>
  )
}

export default SceneMenu
