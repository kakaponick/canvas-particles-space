import { useLayoutEffect, useRef, useState, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { Anchor, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsDown, ChevronsUp, Focus, History, House, Minus, MousePointer2, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { markUsed, sceneHand, type ViewSide } from '../store/scene_pointer_store'
import { useParticleStore } from '../store/particle_store'
import { useFilmStore } from '../store/film_store'
import { activePresetOf, usePresetStore } from '../store/preset_store'
import { useHistory, viewBack } from '../store/setting_history'
import { useWorkspace } from '../store/workspace_store'
import { cameraAtHome } from '../lib/camera_keys'
import { cameraPose, POSE_SLOTS } from '../lib/camera_pose'
import { SIMULATION_SETTING_SPECS } from '../lib/simulation_specs'
import { DEGREE } from '../lib/units'

// The view's controls drawn over the scene, at the foot of its right side clear of the docked stack (a
// phone's: a column under the bar, clear of the sheet): what a drag, the wheel and the keys do to the camera,
// for a single pointer, a finger and the keyboard alike. Over them the gizmo: the scene's three axes as the
// camera sees them, each end a way to look from that side, the whole of it a place to turn the camera from.
// Under it 3D View and the hole's following, the zoom, the hole framed and the camera brought home. One Tab
// stop, the arrows along it; nothing in it moves or changes size when a state changes

type Settings = ReturnType<typeof useParticleStore.getState>

// A press on a plus or a minus zooms by this factor
const ZOOM_FACTOR = 1.5
// A press on a step turns the camera by this many degrees
const TURN_STEP = 15
// A drag on the gizmo turns the camera by this many degrees a CSS pixel: its few pixels across carry a turn
// the scene's own drag takes three times the pixels for (ORBIT_DEGREES_PER_PIXEL of particle_canvas.tsx)
const GIZMO_DEGREES_PER_PIXEL = 1
// A press is a click until it moves this far, CSS pixels; a finger a little further (docs/ux_scene.md)
const SLOP = 4
const FINGER_SLOP = 10
// Half an end's target, CSS pixels: an end stands this far and a little more inside the gizmo's edge
const END_HALF = 12
// The room between the cluster and a card it stands beside, CSS pixels
const NAV_GAP = 12
// An end drawn this close behind a nearer one, CSS pixels, has its letter under the nearer end's disc and
// goes: half a target's width. A lettered end's disc is 16 px, so farther off than this the nearer disc
// stops short of the letter behind it and both read, as at the view the scene opens in, where the right
// end stands 15 px from the front one
const END_CLEAR = END_HALF

// The six ends of the gizmo: the side each looks from, the direction it stands in from the hole in the scene's
// own axes (x right, y down, z away from the camera at rest), and the key on the focused scene that does the
// same. The three a key alone gives carry the axes' letters, right-handed with y up: X to the right, Y up, Z
// toward the camera at rest, so the front is Z. Their opposites, Shift with the key, are smaller and hollow
interface End {
  side: ViewSide
  letter: string
  x: number
  y: number
  z: number
  keys: string
  shown: string
}
const ENDS: readonly End[] = [
  { side: 'front', letter: 'Z', x: 0, y: 0, z: -1, keys: '1', shown: '1' },
  { side: 'right', letter: 'X', x: 1, y: 0, z: 0, keys: '3', shown: '3' },
  { side: 'top', letter: 'Y', x: 0, y: -1, z: 0, keys: '7', shown: '7' },
  { side: 'back', letter: '', x: 0, y: 0, z: 1, keys: 'Shift+1', shown: 'Shift+1' },
  { side: 'left', letter: '', x: -1, y: 0, z: 0, keys: 'Shift+3', shown: 'Shift+3' },
  { side: 'bottom', letter: '', x: 0, y: 1, z: 0, keys: 'Shift+7', shown: 'Shift+7' }
]
const MAIN_ENDS = 3
// What a gizmo's end tells the cluster as it steps out of sight or back
const COVER_EVENT = 'nav-cover'

// One Tab stop for the cluster, the arrows along it whichever way they point, Home and End to its ends: the
// control last in focus keeps the stop, the first one until then. Each control of the run carries data-roving
function useRoving (ref: RefObject<HTMLElement | null>) {
  const last = useRef<HTMLElement | null>(null)
  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>('[data-roving]') ?? [])].filter(item => item.getClientRects().length > 0 && item.dataset.covered === undefined)
  const settle = () => {
    const run = items()
    const stop = last.current && run.includes(last.current) ? last.current : run[0]
    for (const item of run) item.tabIndex = item === stop ? 0 : -1
  }
  useLayoutEffect(settle)
  // A gizmo's end stepped out of sight or back (the gizmo draws outside React): the stop is set again, and
  // the focus an end held as it stepped out goes to the first control that shows
  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return
    const handle = (event: Event) => {
      const end = event.target as HTMLElement
      const held = end.dataset.covered !== undefined && end === document.activeElement
      if (held) last.current = null
      settle()
      if (held) items()[0]?.focus({ preventScroll: true })
    }
    root.addEventListener(COVER_EVENT, handle)
    return () => root.removeEventListener(COVER_EVENT, handle)
  })
  return {
    onFocusCapture: (event: ReactFocusEvent) => {
      const item = (event.target as Element).closest<HTMLElement>('[data-roving]')
      if (!item || !ref.current?.contains(item)) return
      last.current = item
      settle()
    },
    onKeyDown: (event: ReactKeyboardEvent) => {
      const ways: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }
      const way = ways[event.key]
      const target = (event.target as Element).closest<HTMLElement>('[data-roving]')
      if (way === undefined || !target || event.altKey || event.ctrlKey || event.metaKey) return
      const run = items()
      const at = run.indexOf(target)
      if (at < 0) return
      event.preventDefault()
      run[way === Infinity ? run.length - 1 : way === -Infinity ? 0 : (at + way + run.length) % run.length].focus()
    }
  }
}

// 3D View comes on before a turn: the gizmo and its steps turn the 3D camera, which waits for it
function turn (yaw: number, pitch: number, eased = true) {
  if (!useParticleStore.getState().threeD) useParticleStore.setState({ threeD: true })
  sceneHand.turnBy?.(yaw, pitch, eased)
}

function lookFrom (side: ViewSide) {
  markUsed('views')
  sceneHand.lookFrom?.(side)
}

// The axes of the scene as the camera's turn shows them (cameraPose, with no move: the gizmo turns, it never
// slides), written straight to the elements whenever a turn of the camera changes, never through React: each
// end where its direction falls across and down the screen, the nearer over the farther and the farther
// dimmer, and a line from the hole to each lettered end. With 3D off the gizmo shows the turn 3D View would
// take, dimmed, and a press on it turns 3D on. A drag on it turns the camera by the pointer's movement
function Gizmo ({ flat }: { flat: boolean }) {
  const tileRef = useRef<HTMLDivElement>(null)
  const endRefs = useRef<(HTMLButtonElement | null)[]>([])
  const lineRefs = useRef<(SVGLineElement | null)[]>([])
  const press = useRef<{ id: number, lastX: number, lastY: number, fromX: number, fromY: number, slop: number, dragging: boolean } | null>(null)

  useLayoutEffect(() => {
    const tile = tileRef.current
    if (!tile) return
    const pose = new Float64Array(POSE_SLOTS)
    // Where each end was last drawn and how far toward the camera, to tell the ones another stands over
    const drawnX = new Float64Array(ENDS.length)
    const drawnY = new Float64Array(ENDS.length)
    const drawnToward = new Float64Array(ENDS.length)
    const draw = (state: Settings) => {
      const half = tile.clientWidth / 2
      const reach = half - END_HALF - 3
      cameraPose(state.cameraYaw * DEGREE, state.cameraPitch * DEGREE, state.cameraRoll * DEGREE, state.cameraLookYaw * DEGREE, state.cameraLookPitch * DEGREE, 0, 0, 0, 0, pose)
      for (let index = 0; index < ENDS.length; index++) {
        const { x, y, z } = ENDS[index]
        const across = (pose[0] * x + pose[1] * y + pose[2] * z) * reach
        const down = (pose[3] * x + pose[4] * y + pose[5] * z) * reach
        // How far the end stands toward the camera, -1 to 1
        const toward = -(pose[6] * x + pose[7] * y + pose[8] * z)
        drawnX[index] = across
        drawnY[index] = down
        drawnToward[index] = toward
        const end = endRefs.current[index]
        if (end) {
          end.style.transform = `translate(${across.toFixed(1)}px, ${down.toFixed(1)}px)`
          end.style.zIndex = String(Math.round(20 + 10 * toward))
          end.style.opacity = (0.6 + 0.4 * (toward + 1) / 2).toFixed(2)
        }
        const line = lineRefs.current[index]
        if (line) {
          line.x2.baseVal.value = half + across
          line.y2.baseVal.value = half + down
        }
      }
      // An end another stands over, nearer the camera and closer than a target is wide, steps out: two
      // targets never share a place, and its side stays on its key and in the scene's menu
      for (let index = 0; index < ENDS.length; index++) {
        let covered = false
        for (let other = 0; other < ENDS.length && !covered; other++) {
          covered = other !== index && drawnToward[other] > drawnToward[index] &&
            Math.hypot(drawnX[other] - drawnX[index], drawnY[other] - drawnY[index]) < END_CLEAR
        }
        const end = endRefs.current[index]
        if (end && (end.dataset.covered !== undefined) !== covered) {
          if (covered) end.dataset.covered = ''
          else delete end.dataset.covered
          // The cluster's one Tab stop, and the focus if this end held it, go to an end that shows
          // (SceneNav hears it): only as an end steps out or back, never a frame
          end.dispatchEvent(new CustomEvent(COVER_EVENT, { bubbles: true }))
        }
      }
    }
    draw(useParticleStore.getState())
    const resized = new ResizeObserver(() => draw(useParticleStore.getState()))
    resized.observe(tile)
    const unsubscribe = useParticleStore.subscribe((state, previous) => {
      if (state.cameraYaw !== previous.cameraYaw || state.cameraPitch !== previous.cameraPitch || state.cameraRoll !== previous.cameraRoll ||
        state.cameraLookYaw !== previous.cameraLookYaw || state.cameraLookPitch !== previous.cameraLookPitch) draw(state)
    })
    return () => {
      resized.disconnect()
      unsubscribe()
    }
  }, [])

  // A press is a click until it moves past the slop: on an end the end's own click looks from its side, on
  // the ground it turns 3D on. Past the slop it is a drag, captured by the gizmo, which then clicks nothing
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    press.current = {
      id: event.pointerId, lastX: event.clientX, lastY: event.clientY, fromX: event.clientX, fromY: event.clientY,
      slop: event.pointerType === 'touch' ? FINGER_SLOP : SLOP, dragging: false
    }
  }
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const held = press.current
    if (!held || held.id !== event.pointerId) return
    if (!held.dragging) {
      if (Math.hypot(event.clientX - held.fromX, event.clientY - held.fromY) < held.slop) return
      held.dragging = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    // Each move at once: the camera follows the pointer, and the press makes the drag one step
    turn((event.clientX - held.lastX) * GIZMO_DEGREES_PER_PIXEL, (event.clientY - held.lastY) * GIZMO_DEGREES_PER_PIXEL, false)
    held.lastX = event.clientX
    held.lastY = event.clientY
  }
  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const held = press.current
    press.current = null
    if (!held || held.id !== event.pointerId || held.dragging) return
    if (!(event.target as Element).closest('[data-gizmo-end]') && !useParticleStore.getState().threeD) useParticleStore.setState({ threeD: true })
  }

  return (
    <div
      ref={tileRef}
      data-gizmo=""
      data-flat={flat ? '' : undefined}
      title={flat ? '3D View is off: a press turns it on, a drag turns the camera' : 'Drag to turn the camera; an end looks from its side'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { press.current = null }}
      onLostPointerCapture={() => { press.current = null }}
      className="nav-gizmo relative cursor-grab touch-none select-none border border-rule-strong bg-carbon/85 active:cursor-grabbing"
    >
      <svg aria-hidden="true" className="nav-gizmo-art pointer-events-none absolute inset-0 size-full overflow-visible">
        {ENDS.slice(0, MAIN_ENDS).map((end, index) => (
          <line key={end.side} ref={(line) => { lineRefs.current[index] = line }} x1="50%" y1="50%" x2="50%" y2="50%" className="nav-gizmo-line" />
        ))}
        <circle cx="50%" cy="50%" r="2" className="nav-gizmo-hole" />
      </svg>
      {ENDS.map((end, index) => {
        const main = index < MAIN_ENDS
        return (
          <button
            key={end.side}
            ref={(button) => { endRefs.current[index] = button }}
            type="button"
            data-roving=""
            data-gizmo-end={end.side}
            aria-label={`Look from the ${end.side}`}
            aria-keyshortcuts={end.keys}
            title={`Look from the ${end.side} (${end.shown})`}
            onClick={() => lookFrom(end.side)}
            className="nav-end group/end absolute left-1/2 top-1/2 -ml-3 -mt-3 flex size-6 items-center justify-center rounded-full focus-visible:outline-offset-0"
          >
            {main
              ? (
                <span aria-hidden="true" className="nav-end-main flex size-4 items-center justify-center rounded-full bg-ink-2 text-[0.625rem] font-bold leading-none text-carbon transition-colors duration-100 group-hover/end:bg-ink">
                  {end.letter}
                </span>
              )
              : <span aria-hidden="true" className="nav-end-far size-3 rounded-full border-[1.5px] border-ink-2 bg-carbon transition-colors duration-100 group-hover/end:border-ink group-hover/end:bg-ink/40" />}
          </button>
        )
      })}
    </div>
  )
}

const BUTTON = cn(
  'relative flex size-8 items-center justify-center text-ink-2 transition-colors duration-100 hover:bg-ink/10 hover:text-ink',
  'focus-visible:-outline-offset-2 aria-pressed:bg-ink/15 aria-pressed:text-ink aria-disabled:cursor-default aria-disabled:text-ink-3 aria-disabled:hover:bg-transparent',
  // Forced colours would paint the pressed ground and keep the system's own ink on it: the pressed state takes
  // the pair the system gives a selection, so its face still reads
  'forced-colors:aria-pressed:[forced-color-adjust:none] forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText] forced-colors:aria-disabled:text-[GrayText]',
  'max-md:size-11 [@media(pointer:coarse)]:size-11'
)
const ICON = 'h-4 w-4'

interface NavButtonProps {
  label: string
  title: string
  keys?: string
  pressed?: boolean
  disabled?: boolean
  onPress: () => void
  className?: string
  children: ReactNode
}

function NavButton ({ label, title, keys, pressed, disabled, onPress, className, children }: NavButtonProps) {
  return (
    <button
      type="button"
      data-roving=""
      aria-label={label}
      aria-keyshortcuts={keys}
      aria-pressed={pressed}
      aria-disabled={disabled || undefined}
      title={title}
      onClick={() => { if (!disabled) onPress() }}
      className={cn(BUTTON, className)}
    >
      {children}
    </button>
  )
}

// A step of the turn round the gizmo: a finger and the keyboard turn the camera without a drag. Under a mouse
// it shows while the cluster is hovered or holds the focus, its place kept the while (index.css)
function Step ({ area, label, title, keys, yaw, pitch, children }: { area: string, label: string, title: string, keys: string, yaw: number, pitch: number, children: ReactNode }) {
  return (
    <button
      type="button"
      data-roving=""
      data-nav-step={area}
      aria-label={label}
      aria-keyshortcuts={keys}
      title={title}
      onClick={() => turn(yaw, pitch)}
      style={{ gridArea: area }}
      className="nav-step flex size-6 items-center justify-center place-self-center border border-rule-strong bg-carbon/85 text-ink-2 transition-colors duration-100 hover:text-ink focus-visible:outline-offset-0
        max-md:size-11 [@media(pointer:coarse)]:size-11"
    >
      {children}
    </button>
  )
}

// The zoom's factor beside the plus and the minus while it is not 1, written from the store straight to the
// element, so a wheel's zoom renders nothing of React's; its place is kept whether or not it shows
function ZoomFactor () {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const write = (zoom: number) => {
      element.textContent = SIMULATION_SETTING_SPECS.cameraZoom.format(zoom)
      element.style.visibility = zoom === 1 ? 'hidden' : ''
    }
    write(useParticleStore.getState().cameraZoom)
    return useParticleStore.subscribe((state, previous) => {
      if (state.cameraZoom !== previous.cameraZoom) write(state.cameraZoom)
    })
  }, [])
  return <span ref={ref} aria-hidden="true" className="pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-carbon/75 px-1.5 font-mono text-data font-medium tabular-nums text-ink forced-colors:bg-[Canvas]" />
}

function SceneNav () {
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const hidden = useWorkspace(state => state.hidden)
  const threeD = useParticleStore(state => state.threeD)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const home = usePresetStore(state => activePresetOf(state).settings)
  const atHome = useParticleStore(state => cameraAtHome(state, home))
  const views = useHistory(state => state.views)
  const ref = useRef<HTMLDivElement>(null)
  const roving = useRoving(ref)
  // On a narrow screen the cluster is the gizmo and the two states until it is asked for the rest (index.css):
  // the picture is small there, and a finger turns, zooms and slides it by itself
  const [more, setMore] = useState(false)
  // The cluster stays out of a film's way while one plays in the scene, and leaves with the deck put away
  const shown = openingOver && !filmInScene && !hidden
  // A card that floats over the cluster's own place would hide it: the cluster then stands beside the card,
  // on its left, as it stands beside a stack docked at the right. Measured when the deck or the window
  // changes, never a frame, and written to its own style; a narrow screen's column has its place under the bar
  useLayoutEffect(() => {
    const nav = ref.current
    if (!shown || !nav) return
    const place = () => {
      const now = nav.getBoundingClientRect()
      const shift = parseFloat(nav.style.getPropertyValue('--nav-shift')) || 0
      // Where it stands with no card in its way
      const home = { left: now.left + shift, right: now.right + shift, top: now.top, bottom: now.bottom }
      let edge = Infinity
      if (window.innerWidth >= 768) {
        for (const card of document.querySelectorAll('[data-card]')) {
          if (card.closest('[data-stack]')) continue
          const rect = card.getBoundingClientRect()
          if (rect.width > 0 && rect.left < home.right && rect.right > home.left && rect.top < home.bottom && rect.bottom > home.top) edge = Math.min(edge, rect.left)
        }
      }
      const next = edge === Infinity ? 0 : Math.max(0, home.right - (edge - NAV_GAP))
      // With no room left of the card it stays, and the card's own close is the way to it
      const fits = home.left - next >= NAV_GAP
      nav.style.setProperty('--nav-shift', `${fits ? Math.round(next) : 0}px`)
    }
    place()
    const cards = new ResizeObserver(place)
    const watch = () => {
      cards.disconnect()
      for (const card of document.querySelectorAll('[data-card]')) cards.observe(card)
    }
    watch()
    // The deck draws its change first. One measure for however many changes a frame holds, and none for
    // a card on its way under the pointer, which changes no place till it is let go
    let asked = 0
    const unsubscribe = useWorkspace.subscribe((state, previous) => {
      if (asked !== 0 || (state.open === previous.open && state.places === previous.places && state.peek === previous.peek && state.list === previous.list)) return
      asked = requestAnimationFrame(() => {
        asked = 0
        watch()
        place()
      })
    })
    window.addEventListener('resize', place)
    return () => {
      cancelAnimationFrame(asked)
      cards.disconnect()
      unsubscribe()
      window.removeEventListener('resize', place)
    }
  }, [shown])
  if (!shown) return null

  return (
    <div
      ref={ref}
      role="toolbar"
      aria-label="The camera and the hole"
      aria-orientation="vertical"
      data-scene-nav=""
      data-flat={threeD ? undefined : ''}
      data-more={more ? '' : undefined}
      onFocusCapture={roving.onFocusCapture}
      onKeyDown={roving.onKeyDown}
      className="fixed bottom-3 right-[calc(var(--dock-right,0px)_+_0.75rem_+_var(--nav-shift,0px))] z-30 flex flex-col items-center gap-1
        max-md:bottom-auto max-md:right-2 max-md:top-[calc(var(--bar)_+_0.5rem)] max-md:items-end max-md:gap-2"
    >
      <div className="nav-turn">
        <div style={{ gridArea: 'gizmo' }} className="flex">
          <Gizmo flat={!threeD} />
        </div>
        <Step area="up" label="Turn up" title={`Turn the camera ${TURN_STEP}° up, to see more from above (↑)`} keys="ArrowUp" yaw={0} pitch={TURN_STEP}>
          <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Step>
        <Step area="left" label="Turn left" title={`Turn the camera ${TURN_STEP}° left round the hole (←)`} keys="ArrowLeft" yaw={-TURN_STEP} pitch={0}>
          <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Step>
        <Step area="right" label="Turn right" title={`Turn the camera ${TURN_STEP}° right round the hole (→)`} keys="ArrowRight" yaw={TURN_STEP} pitch={0}>
          <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Step>
        <Step area="down" label="Turn down" title={`Turn the camera ${TURN_STEP}° down, to see more from below (↓)`} keys="ArrowDown" yaw={0} pitch={-TURN_STEP}>
          <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
        </Step>
      </div>
      <div className="nav-strip border border-rule-strong bg-carbon/85">
        <div className="nav-group">
          <NavButton
            label="3D View"
            title={threeD ? '3D View on: a drag circles the hole. Press for the flat view' : '3D View off: a drag slides a zoomed picture. Press to circle the hole'}
            pressed={threeD}
            onPress={() => useParticleStore.setState({ threeD: !threeD })}
            className="text-label font-semibold"
          >
            3D
          </NavButton>
          <NavButton
            label="Hole follows the pointer"
            title={following ? 'The hole follows the pointer. Press to anchor it where it is (Enter)' : 'The hole is anchored. Press to let it follow the pointer (Enter)'}
            keys="Enter"
            pressed={following}
            onPress={() => sceneHand.switchHole?.()}
          >
            {following
              ? <MousePointer2 aria-hidden="true" className={ICON} strokeWidth={1.75} />
              : <Anchor aria-hidden="true" className={ICON} strokeWidth={1.75} />}
          </NavButton>
        </div>
        <div className="nav-group relative">
          <ZoomFactor />
          <NavButton label="Zoom in" title="Zoom in (+)" keys="+" onPress={() => sceneHand.zoomBy?.(ZOOM_FACTOR)}>
            <Plus aria-hidden="true" className={ICON} strokeWidth={1.75} />
          </NavButton>
          <NavButton label="Zoom out" title="Zoom out (−)" keys="-" onPress={() => sceneHand.zoomBy?.(1 / ZOOM_FACTOR)}>
            <Minus aria-hidden="true" className={ICON} strokeWidth={1.75} />
          </NavButton>
        </div>
        <div className="nav-group">
          <NavButton
            label="Frame the hole"
            title="Frame the hole: bring it to the middle at a size that shows what is round it (F)"
            keys="F"
            onPress={() => {
              markUsed('frame')
              sceneHand.frameHole?.()
            }}
          >
            <Focus aria-hidden="true" className={ICON} strokeWidth={1.75} />
          </NavButton>
          <NavButton
            label="Previous view"
            title={views > 0 ? 'Back to the view before this one (Backspace)' : 'No view before this one (Backspace)'}
            keys="Backspace"
            disabled={views === 0}
            onPress={() => { viewBack() }}
          >
            <History aria-hidden="true" className={ICON} strokeWidth={1.75} />
          </NavButton>
          <NavButton
            label="Reset view"
            title={atHome ? 'The camera is where the preset has it (Home)' : 'Put the camera back where the preset has it (Home)'}
            keys="Home"
            disabled={atHome}
            onPress={() => sceneHand.resetView?.()}
          >
            <House aria-hidden="true" className={ICON} strokeWidth={1.75} />
          </NavButton>
        </div>
        <button
          type="button"
          data-roving=""
          aria-expanded={more}
          aria-label={more ? 'Fewer controls of the camera' : 'More controls of the camera'}
          title={more ? 'Fold the steps, the zoom and the views away' : 'The steps of a turn, the zoom, framing the hole and the views before'}
          onClick={() => setMore(!more)}
          className="nav-more h-11 w-full items-center justify-center border-t border-rule-strong text-ink-2"
        >
          {more
            ? <ChevronsUp aria-hidden="true" className={ICON} strokeWidth={1.75} />
            : <ChevronsDown aria-hidden="true" className={ICON} strokeWidth={1.75} />}
        </button>
      </div>
    </div>
  )
}

export default SceneNav
