import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { Anchor, Crosshair, MapPin, MousePointer2, Pause, Play, Rotate3d, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { sceneHand, useScenePointerStore } from '../store/scene_pointer_store'
import { useParticleStore } from '../store/particle_store'
import { activePresetOf, usePresetStore } from '../store/preset_store'
import { useWorkspace, type CardId } from '../store/workspace_store'
import { cameraAtHome } from '../lib/camera_keys'

// Gap between the menu and the point it opens at, and the menu's margin from the window's edges
const OFFSET = 4
const EDGE = 8

const ITEM = `flex h-8 w-full items-center gap-2 px-3 text-left text-label text-ink/90 transition-colors duration-100
  hover:bg-ink/10 hover:text-ink focus-visible:bg-ink/10 focus-visible:text-ink focus-visible:outline-none
  [@media(pointer:coarse)]:h-11`

interface Item {
  label: string
  icon: ReactNode
  // The key that does the same on the focused scene
  keys?: string
  run: () => void
}

const sceneCanvas = () => document.querySelector<HTMLCanvasElement>('canvas[role="application"]')

// The scene's own menu: what a right-click on the scene opens, and Shift+F10 on the focused scene (the
// canvas asks for it, particle_canvas.tsx). On the hole it holds what is done to the hole, elsewhere what is
// done from that point and to the view; each item names the key that does the same. One menu for the page,
// in the look of a row's menu (hint_menu.tsx)
function SceneMenu () {
  const menu = useScenePointerStore(state => state.menu)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const threeD = useParticleStore(state => state.threeD)
  const paused = useParticleStore(state => state.isPaused)
  const home = usePresetStore(state => activePresetOf(state).settings)
  const away = useParticleStore(state => !cameraAtHome(state, home))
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
      if (menu.byKey) sceneCanvas()?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('wheel', close, { capture: true, passive: true })
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('wheel', close, { capture: true })
      window.removeEventListener('resize', close)
    }
  }, [menu])

  if (!menu) return null

  // An item done: the menu goes, and the keyboard's focus returns to the scene it came from
  const done = (action: () => void, refocus = true) => () => {
    useScenePointerStore.setState({ menu: null })
    action()
    if (refocus && menu.byKey) sceneCanvas()?.focus({ preventScroll: true })
  }
  const open = (card: CardId) => done(() => useWorkspace.getState().show(card, Math.max(menu.x, EDGE)), false)
  const items: Item[] = menu.onHole
    ? [
      following
        ? { label: 'Anchor it here', icon: <Anchor />, keys: 'Enter', run: done(() => sceneHand.switchHole?.()) }
        : { label: 'Follow the pointer', icon: <MousePointer2 />, keys: 'Enter', run: done(() => sceneHand.switchHole?.()) },
      { label: 'Center it', icon: <Crosshair />, keys: 'C', run: done(() => sceneHand.centreHole?.()) },
      { label: 'Black Hole settings', icon: <SlidersHorizontal />, run: open('black-hole') }
    ]
    : [
      { label: 'Put the hole here', icon: <MapPin />, run: done(() => sceneHand.putHole?.(menu.x, menu.y)) },
      ...(away ? [{ label: 'Reset view', icon: <RotateCcw />, keys: 'Home', run: done(() => sceneHand.resetView?.()) }] : []),
      { label: threeD ? 'Turn 3D View off' : 'Turn 3D View on', icon: <Rotate3d />, run: done(() => useParticleStore.setState({ threeD: !threeD })) },
      { label: paused ? 'Resume the motion' : 'Pause the motion', icon: paused ? <Play /> : <Pause />, run: done(() => useParticleStore.getState().togglePause()) },
      { label: threeD ? '3D View settings' : 'Camera settings', icon: <SlidersHorizontal />, run: open(threeD ? 'three-d' : 'camera') }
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
