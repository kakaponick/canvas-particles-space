import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { Anchor, ArrowDownToDot, ArrowRightFromLine, ArrowUpFromLine, ClipboardPaste, Copy, Crosshair, Focus, Keyboard, Link2, MapPin, MousePointer2, LogOut, Pause, Play, RotateCcw, SlidersHorizontal, SquareDot } from 'lucide-react'
import { markUsed, sayOverScene, sceneHand, useScenePointerStore, type ViewSide } from '../store/scene_pointer_store'
import { useParticleStore } from '../store/particle_store'
import { activePresetOf, usePresetStore } from '../store/preset_store'
import { recordAs } from '../store/setting_history'
import { copySetupLink } from '../store/setup_share'
import { useWorkspace, type CardId } from '../store/workspace_store'
import { cameraAtHome } from '../lib/camera_keys'
import { isDescending } from '../lib/descent_camera'
import { readView, viewText } from '../lib/view_clip'
import { enterDescent, hasHole, leaveDescent, lookInDescent, playDescent, setFreeFall } from '../store/descent_hand'

// Gap between the menu and the point it opens at, and the menu's margin from the window's edges
const OFFSET = 4
const EDGE = 8

const ITEM = `flex h-8 w-full items-center gap-2 px-3 text-left text-label text-ink/90 transition-colors duration-100
  hover:bg-ink/10 hover:text-ink focus-visible:bg-ink/10 focus-visible:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink
  [@media(pointer:coarse)]:h-11`

interface Item {
  label: string
  icon: ReactNode
  // The key that does the same on the focused scene
  keys?: string
  run: () => void
}

const sceneCanvas = () => document.querySelector<HTMLCanvasElement>('canvas[role="application"]')
// How long after a finger lifts a mouse's press outside the menu moves no focus: the press a browser makes
// of the lift comes at once, ms
const KEEPS_FOCUS_MS = 700

const NOT_COPIED = 'Not copied: the browser blocks the clipboard'
const NOT_PASTED = 'Not pasted: the browser blocks the clipboard'

// The camera's settings put on the clipboard as text (view_clip.ts), and a view read back from it as one step
// of the history, so Ctrl+Z takes the whole of it back; a text that holds no view changes nothing and says so
function copyView () {
  navigator.clipboard.writeText(viewText(useParticleStore.getState())).then(() => sayOverScene('View copied'), () => sayOverScene(NOT_COPIED))
}
function pasteView () {
  navigator.clipboard.readText().then((text) => {
    const view = readView(text)
    if (!view) {
      sayOverScene('The clipboard holds no view', text.trim().slice(0, 24))
      return
    }
    recordAs('Paste a view', () => useParticleStore.setState(view))
    sayOverScene('View pasted')
  }, () => sayOverScene(NOT_PASTED))
}

const lookFrom = (side: ViewSide) => {
  markUsed('views')
  sceneHand.lookFrom?.(side)
}
const frameHole = () => {
  markUsed('frame')
  sceneHand.frameHole?.()
}

// The scene's own menu: what a right-click on the scene opens, and Shift+F10 on the focused scene (the
// canvas asks for it, particle_canvas.tsx). On the hole it holds what is done to the hole, elsewhere what is
// done from that point and to the view, the most wanted first; each item names the key that does the same.
// One menu for the page, in the look of a row's menu (hint_menu.tsx)
function SceneMenu () {
  const menu = useScenePointerStore(state => state.menu)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const paused = useParticleStore(state => state.isPaused)
  const home = usePresetStore(state => activePresetOf(state).settings)
  const away = useParticleStore(state => !cameraAtHome(state, home))
  const descending = useParticleStore(isDescending)
  const enterable = useParticleStore(hasHole)
  const free = useParticleStore(state => state.cameraFallFree > 0.5)
  const falling = useScenePointerStore(state => state.descentPlays !== 0)
  const [position, setPosition] = useState<{ left: number, top: number } | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Kept inside the window: flipped above the point when there is no room below
  useLayoutEffect(() => {
    const element = menuRef.current
    if (!menu || !element) {
      setPosition(null)
      return
    }
    const { width, height } = element.getBoundingClientRect()
    const left = Math.max(EDGE, Math.min(menu.x, window.innerWidth - width - EDGE))
    const below = menu.y + OFFSET + height <= window.innerHeight - EDGE
    setPosition({ left, top: below ? menu.y + OFFSET : Math.max(EDGE, menu.y - OFFSET - height) })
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
  useEffect(() => {
    if (!menu) return
    const close = () => useScenePointerStore.setState({ menu: null })
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof HTMLCanvasElement || menuRef.current?.contains(event.target as Node)) return
      close()
    }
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
    const noteLift = () => { liftedAt = performance.now() }
    const keepFocus = (event: MouseEvent) => {
      if (performance.now() - liftedAt < KEEPS_FOCUS_MS && !menuRef.current?.contains(event.target as Node)) event.preventDefault()
    }
    document.addEventListener('touchend', noteLift, true)
    document.addEventListener('touchcancel', noteLift, true)
    document.addEventListener('mousedown', keepFocus, true)
    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('wheel', close, { capture: true, passive: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('touchend', noteLift, true)
      document.removeEventListener('touchcancel', noteLift, true)
      document.removeEventListener('mousedown', keepFocus, true)
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('wheel', close, { capture: true })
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
  const open = (card: CardId) => done(() => useWorkspace.getState().show(card, Math.max(menu.x, EDGE)), false)
  const down: Item[] = enterable ? [{ label: 'Go down into the hole', icon: <ArrowDownToDot />, keys: 'G', run: done(enterDescent) }] : []
  const shared: Item[] = [
    { label: 'Copy the view', icon: <Copy />, run: done(copyView) },
    { label: 'Paste a view', icon: <ClipboardPaste />, run: done(pasteView) },
    { label: 'Copy a link to this view and its settings', icon: <Link2 />, run: done(copySetupLink) },
    { label: 'Camera settings', icon: <SlidersHorizontal />, run: open('camera') },
    { label: 'Mouse, touch and keys', icon: <Keyboard />, keys: '?', run: done(() => useWorkspace.getState().setControls(true), false) }
  ]
  const items: Item[] = descending
    ? [
      { label: 'Leave the descent', icon: <LogOut />, keys: 'G', run: done(leaveDescent) },
      { label: falling ? 'Stop here' : 'Go by itself', icon: falling ? <Pause /> : <Play />, keys: 'Space', run: done(playDescent) },
      { label: free ? 'Hover' : 'Free fall', icon: <ArrowDownToDot />, run: done(() => setFreeFall(!free)) },
      { label: 'Look at the hole', icon: <SquareDot />, keys: '1', run: done(() => lookInDescent('hole')) },
      { label: 'Look at the edge of the dark', icon: <ArrowRightFromLine />, keys: '3', run: done(() => lookInDescent('edge')) },
      { label: 'Look at the sky', icon: <ArrowUpFromLine />, keys: '7', run: done(() => lookInDescent('sky')) },
      ...shared
    ]
    : menu.onHole
      ? [
        following
          ? { label: 'Anchor it here', icon: <Anchor />, keys: 'Enter', run: done(() => sceneHand.switchHole?.()) }
          : { label: 'Follow the pointer', icon: <MousePointer2 />, keys: 'Enter', run: done(() => sceneHand.switchHole?.()) },
        { label: 'Frame it', icon: <Focus />, keys: 'F', run: done(frameHole) },
        { label: 'Center it', icon: <Crosshair />, keys: 'C', run: done(() => sceneHand.centreHole?.()) },
        ...down,
        { label: 'Black Hole settings', icon: <SlidersHorizontal />, run: open('black-hole') }
      ]
      : [
        { label: 'Put the hole here', icon: <MapPin />, run: done(() => sceneHand.putHole?.(menu.x, menu.y)) },
        { label: 'Frame the hole', icon: <Focus />, keys: 'F', run: done(frameHole) },
        ...(away ? [{ label: 'Reset view', icon: <RotateCcw />, keys: 'Home', run: done(() => sceneHand.resetView?.()) }] : []),
        ...down,
        { label: 'Look from the front', icon: <SquareDot />, keys: '1', run: done(() => lookFrom('front')) },
        { label: 'Look from the side', icon: <ArrowRightFromLine />, keys: '3', run: done(() => lookFrom('right')) },
        { label: 'Look from the top', icon: <ArrowUpFromLine />, keys: '7', run: done(() => lookFrom('top')) },
        { label: paused ? 'Resume the motion' : 'Pause the motion', icon: paused ? <Play /> : <Pause />, run: done(() => useParticleStore.getState().togglePause()) },
        ...shared
      ]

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

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={menu.onHole ? 'Black Hole' : 'Scene'}
      tabIndex={-1}
      onKeyDown={handleKeys}
      // The scene's menu is the scene's alone: the browser's opens neither over it
      onContextMenu={event => event.preventDefault()}
      // Tab away closes it, as it would any menu
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) useScenePointerStore.setState({ menu: null })
      }}
      className="fixed z-[70] w-max min-w-[13rem] max-w-[min(20rem,calc(100vw-16px))] rounded-sm border border-rule-strong bg-raised py-1 outline-none"
      // Drawn at its place once measured, so it never flashes at the wrong spot
      style={position ? { left: position.left, top: position.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      <p aria-hidden="true" className="px-3 pb-1 pt-1 text-micro text-ink-3">{menu.onHole ? 'Black Hole' : 'Scene'}</p>
      {items.map(item => (
        <button key={item.label} type="button" role="menuitem" tabIndex={-1} aria-keyshortcuts={item.keys} onClick={item.run} className={ITEM}>
          <span aria-hidden="true" className="flex shrink-0 text-ink-3 [&>svg]:h-3.5 [&>svg]:w-3.5">{item.icon}</span>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          {item.keys && <kbd aria-hidden="true" className="pl-4 font-mono text-micro text-ink-3 [@media(pointer:coarse)]:hidden">{item.keys}</kbd>}
        </button>
      ))}
    </div>
  )
}

export default SceneMenu
