import { flushSync } from 'react-dom'
import { useLayoutEffect, useRef, useState, type FocusEvent as ReactFocusEvent, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { Anchor, ArrowDownToDot, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, ChevronsDown, ChevronsUp, Focus, GripVertical, History, House, Minus, MousePointer2, Plus, Repeat } from 'lucide-react'
import { cn } from '@/lib/utils'
import { markUsed, sceneHand, type ViewSide } from '../store/scene_pointer_store'
import { useParticleStore } from '../store/particle_store'
import { useFilmStore } from '../store/film_store'
import { activePresetOf, usePresetStore } from '../store/preset_store'
import { byHand, useHistory, viewBack } from '../store/setting_history'
import { CLEAR_SHARE, COLUMN_REM, MOTION_CARD, NAV_GLIDE_MS, cardShown, useWorkspace, type NavPlace } from '../store/workspace_store'
import { cameraLoops } from '../lib/camera_loops'
import { hasHole, enterDescent } from '../store/descent_hand'
import { useBesideCards } from '../hooks/use_beside_cards'
import { isDescending } from '../lib/descent_camera'
import { uprightAt } from '../lib/camera_hand'
import { watchCancel } from '../lib/drag_cancel'
import { cameraAtHome } from '../lib/camera_keys'
import { cameraPose, POSE_SLOTS } from '../lib/camera_pose'
import { SIMULATION_SETTING_SPECS } from '../lib/simulation_specs'
import { NOTHING_PLACED, capital, circledOf, fliesRound, placeMoves, placedOf, steadOf, whyNoHole } from '../lib/stead_words'
import { DEGREE } from '../lib/units'
import { reducedMotion } from '../lib/scroll_motion'
import { loopSeen, watchLoops } from '../lib/knob_loops'

// The view's controls over the scene: what a drag, the wheel and the keys do to the camera, for a single pointer, a
// finger and the keyboard alike.
// - At the foot of its right side, clear of the docked stack; on a phone a column at an edge, the left one's foot until
//   its grip is dragged elsewhere, clear of the sheet
// - Top to bottom: the gizmo (the scene's axes as the camera sees them; an end looks from that side, a drag anywhere on
//   it turns the camera), the hole's following, the zoom, the hole framed, the camera brought home
// - Nothing moves or changes size when a state changes

type Settings = ReturnType<typeof useParticleStore.getState>

// Per press of a plus or a minus
const ZOOM_FACTOR = 1.5
// Degrees per press of a turn step
const TURN_STEP = 15
// Degrees per CSS pixel of drag: the gizmo is a few pixels across, so some three times the rate of the scene's own drag
// (ORBIT_DEGREES_PER_PIXEL of particle_canvas.tsx)
const GIZMO_DEGREES_PER_PIXEL = 1
// A press is a click until it moves this far, CSS pixels; a finger a little further (docs/ux_scene.md)
const SLOP = 4
const FINGER_SLOP = 10
// Half an end's target, CSS pixels
const END_HALF = 12
// The nearest a drag brings the controls to a screen's side, where they come to stand (left-2, right-2)
const NAV_EDGE = 8
// CSS pixels, half a target's width: an end this close behind a nearer one goes, its letter being under that one's 16
// px disc. Farther off both read, as in the opening view, the right end 15 px from the front one
const END_CLEAR = END_HALF

// The gizmo's six ends: the side looked from, its direction from the hole in the scene's axes (x right, y down, z away
// from the camera at rest), its key on the focused scene. The three on a plain key carry the axes' letters,
// right-handed with y up: X right, Y up, Z toward the resting camera, so the front is Z. Their opposites, Shift with
// the key, are smaller and hollow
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
// A gizmo's end stepped out of sight or back, told to useRoving
const COVER_EVENT = 'nav-cover'

// One Tab stop over the data-roving controls: any arrow steps along them, Home and End jump to the ends; the control
// last focused keeps the stop, the first until then
function useRoving (ref: RefObject<HTMLElement | null>) {
  const last = useRef<HTMLElement | null>(null)
  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>('[data-roving]') ?? [])].filter(item => item.getClientRects().length > 0 && item.dataset.covered === undefined)
  const settle = () => {
    const run = items()
    const stop = last.current && run.includes(last.current) ? last.current : run[0]
    for (const item of run) item.tabIndex = item === stop ? 0 : -1
  }
  useLayoutEffect(settle)
  // The gizmo draws outside React, so an end's step out or back sets the stop again; focus held by an end as it was
  // covered goes to the first control that shows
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

const turn = (yaw: number, pitch: number, eased = true) => sceneHand.turnBy?.(yaw, pitch, eased)

// A finger's press is captured by what it lands on, a mark inside the control, whose loss of it to the control as a drag
// begins is heard here too and ends nothing
const isOwn = (event: ReactPointerEvent) => event.target === event.currentTarget

// What a turn of the camera writes, which a drag taken back gives back
const viewNow = () => {
  const { cameraYaw, cameraPitch, cameraMoveRight, cameraMoveUp, cameraMoveIn, cameraSpin, loops } = useParticleStore.getState()
  return { cameraYaw, cameraPitch, cameraMoveRight, cameraMoveUp, cameraMoveIn, cameraSpin, loops }
}

function lookFrom (side: ViewSide) {
  markUsed('views')
  sceneHand.lookFrom?.(side)
}

// Where the card of the camera's motion is asked to stand: left of the cluster, 12 px off, so the button that opened
// it stays under the pointer and closes it. Where that lies across the hole's clearance, left of the hole: a card
// moves one asked across it to its asker's side (deck/card.tsx), which is over the cluster
function besideCluster (cluster: HTMLElement) {
  const width = COLUMN_REM * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)
  const beside = cluster.getBoundingClientRect().left - 12 - width
  const middle = window.innerWidth / 2
  const clear = CLEAR_SHARE * Math.min(window.innerWidth, window.innerHeight)
  return beside >= middle + clear ? beside : Math.min(beside, middle - clear - width)
}

// Carries the controls over a narrow screen by their grip: they follow the pointer inside the free frame, and let go they
// go to the nearer edge at the height they were left at. A press alone sends them to the other edge, for one who cannot
// drag. Written straight to the element, a render only as they are let go
function useCarry (ref: RefObject<HTMLDivElement | null>) {
  const held = useRef<{ id: number, fromX: number, fromY: number, slop: number, dragging: boolean, startX: number, startY: number, home: DOMRect, frame: DOMRect } | null>(null)
  // The click that ends a drag presses nothing
  const dragged = useRef(false)
  const glide = useRef<Animation | null>(null)

  // Chrome takes a finger's quick drag for a flick of the page, touch-action none or not, and the next tap for the one
  // that stops it, which clicks nothing: a drag the page keeps to itself is no flick
  const grip = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const keep = (event: TouchEvent) => { if (event.cancelable) event.preventDefault() }
    const button = grip.current
    button?.addEventListener('touchmove', keep, { passive: false })
    return () => button?.removeEventListener('touchmove', keep)
  })

  // From where the controls are seen to where they now stand
  const glideFrom = (from: DOMRect) => {
    const nav = ref.current
    if (!nav) return
    nav.style.translate = ''
    glide.current?.cancel()
    if (reducedMotion()) return
    const to = nav.getBoundingClientRect()
    glide.current = nav.animate([{ translate: `${from.left - to.left}px ${from.top - to.top}px` }, { translate: '0px 0px' }], { duration: NAV_GLIDE_MS, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' })
  }
  const stand = (place: NavPlace) => {
    const from = ref.current?.getBoundingClientRect()
    flushSync(() => useWorkspace.getState().setNav(place))
    if (from) glideFrom(from)
  }
  const letBack = () => {
    const was = held.current
    held.current = null
    if (was?.dragging && ref.current) glideFrom(ref.current.getBoundingClientRect())
  }

  return {
    ref: grip,
    onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => {
      dragged.current = false
      const nav = ref.current
      const frame = nav?.parentElement?.getBoundingClientRect()
      if (event.button !== 0 || !nav || !frame) return
      // Caught on its way, it is taken from where it is seen
      const seen = nav.getBoundingClientRect()
      glide.current?.cancel()
      const home = nav.getBoundingClientRect()
      const [startX, startY] = [seen.left - home.left, seen.top - home.top]
      nav.style.translate = `${startX}px ${startY}px`
      held.current = {
        id: event.pointerId, fromX: event.clientX, fromY: event.clientY, slop: event.pointerType === 'touch' ? FINGER_SLOP : SLOP,
        dragging: false, startX, startY, home, frame
      }
    },
    onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => {
      const now = held.current
      const nav = ref.current
      if (!now || !nav || now.id !== event.pointerId || event.buttons === 0) return
      const [movedX, movedY] = [event.clientX - now.fromX, event.clientY - now.fromY]
      if (!now.dragging) {
        if (Math.hypot(movedX, movedY) < now.slop) return
        now.dragging = dragged.current = true
        event.currentTarget.setPointerCapture(event.pointerId)
        watchCancel(letBack)
      }
      const { home, frame } = now
      const x = Math.min(Math.max(home.left + now.startX + movedX, NAV_EDGE), window.innerWidth - NAV_EDGE - home.width)
      const y = Math.max(Math.min(home.top + now.startY + movedY, frame.bottom - home.height), frame.top)
      nav.style.translate = `${x - home.left}px ${y - home.top}px`
    },
    onPointerUp: () => {
      const now = held.current
      held.current = null
      const nav = ref.current
      if (!now || !nav) return
      if (!now.dragging) {
        if (now.startX !== 0 || now.startY !== 0) glideFrom(nav.getBoundingClientRect())
        return
      }
      const seen = nav.getBoundingClientRect()
      const room = now.frame.height - seen.height
      stand({
        side: seen.left + seen.width / 2 < window.innerWidth / 2 ? 'left' : 'right',
        at: room > 0 ? Math.min(Math.max((seen.top - now.frame.top) / room, 0), 1) : useWorkspace.getState().nav.at
      })
    },
    onPointerCancel: letBack,
    onLostPointerCapture: (event: ReactPointerEvent) => { if (isOwn(event)) letBack() },
    onClick: () => {
      if (dragged.current) {
        dragged.current = false
        return
      }
      const { side, at } = useWorkspace.getState().nav
      stand({ side: side === 'left' ? 'right' : 'left', at })
    }
  }
}

type LedAngle = 'cameraYaw' | 'cameraPitch' | 'cameraRoll' | 'cameraLookYaw' | 'cameraLookPitch'

// The scene's axes as the camera's turn shows them (cameraPose with no move: the gizmo turns, never slides), written
// straight to the elements when a turn changes, never through React
function Gizmo () {
  const tileRef = useRef<HTMLDivElement>(null)
  const endRefs = useRef<(HTMLButtonElement | null)[]>([])
  const lineRefs = useRef<(SVGLineElement | null)[]>([])
  const press = useRef<{ id: number, lastX: number, lastY: number, fromX: number, fromY: number, slop: number, dragging: boolean, across: number } | null>(null)

  useLayoutEffect(() => {
    const tile = tileRef.current
    if (!tile) return
    const pose = new Float64Array(POSE_SLOTS)
    const drawnX = new Float64Array(ENDS.length)
    const drawnY = new Float64Array(ENDS.length)
    const drawnToward = new Float64Array(ENDS.length)
    const draw = (state: Settings) => {
      const half = tile.clientWidth / 2
      const reach = half - END_HALF - 3
      const led = (key: LedAngle) => (loopSeen[key] ?? state[key]) * DEGREE
      cameraPose(led('cameraYaw'), led('cameraPitch'), led('cameraRoll'), led('cameraLookYaw'), led('cameraLookPitch'), 0, 0, 0, 0, pose)
      for (let index = 0; index < ENDS.length; index++) {
        const { x, y, z } = ENDS[index]
        const across = (pose[0] * x + pose[1] * y + pose[2] * z) * reach
        const down = (pose[3] * x + pose[4] * y + pose[5] * z) * reach
        // -1 to 1, toward the camera
        const toward = -(pose[6] * x + pose[7] * y + pose[8] * z)
        drawnX[index] = across
        drawnY[index] = down
        drawnToward[index] = toward
        const end = endRefs.current[index]
        if (end) {
          end.style.transform = `translate(${across.toFixed(1)}px, ${down.toFixed(1)}px)`
          end.style.zIndex = String(Math.round(20 + 10 * toward))
          end.style.opacity = (0.75 + 0.25 * (toward + 1) / 2).toFixed(2)
        }
        const line = lineRefs.current[index]
        if (line) {
          line.x2.baseVal.value = half + across
          line.y2.baseVal.value = half + down
        }
      }
      // A covered end steps out; its side stays on its key and in the scene's menu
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
    // A loop leads the camera with no write to the store
    const unwatch = watchLoops(() => draw(useParticleStore.getState()))
    return () => {
      resized.disconnect()
      unsubscribe()
      unwatch()
    }
  }, [])

  // Past the slop the gizmo captures the pointer, so the drag clicks nothing; under it an end's own click looks from
  // its side
  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    press.current = {
      id: event.pointerId, lastX: event.clientX, lastY: event.clientY, fromX: event.clientX, fromY: event.clientY,
      slop: event.pointerType === 'touch' ? FINGER_SLOP : SLOP, dragging: false,
      across: uprightAt(useParticleStore.getState().cameraPitch)
    }
  }
  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const held = press.current
    if (!held || held.id !== event.pointerId) return
    if (!held.dragging) {
      if (Math.hypot(event.clientX - held.fromX, event.clientY - held.fromY) < held.slop) return
      held.dragging = true
      event.currentTarget.setPointerCapture(event.pointerId)
      const from = viewNow()
      watchCancel(() => {
        press.current = null
        byHand(() => useParticleStore.setState(from))
      })
    }
    // Not eased, so the camera follows the pointer; the drag is one history step
    turn((event.clientX - held.lastX) * GIZMO_DEGREES_PER_PIXEL * held.across, (event.clientY - held.lastY) * GIZMO_DEGREES_PER_PIXEL, false)
    held.lastX = event.clientX
    held.lastY = event.clientY
  }

  return (
    <div
      ref={tileRef}
      data-gizmo=""
      title="Drag to turn the camera; an end looks from its side"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={() => { press.current = null }}
      onPointerCancel={() => { press.current = null }}
      onLostPointerCapture={(event) => { if (isOwn(event)) press.current = null }}
      className="nav-gizmo relative cursor-grab touch-none select-none border border-input bg-background/85 active:cursor-grabbing"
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
                <span aria-hidden="true" className="nav-end-main flex size-4 items-center justify-center rounded-full bg-muted-foreground text-[0.625rem] font-bold leading-none text-background transition-colors duration-100 group-hover/end:bg-primary">
                  {end.letter}
                </span>
              )
              : <span aria-hidden="true" className="nav-end-far size-3 rounded-full border-[1.5px] border-muted-foreground bg-background transition-colors duration-100 group-hover/end:border-foreground group-hover/end:bg-foreground/40" />}
          </button>
        )
      })}
    </div>
  )
}

const BUTTON = cn(
  'relative flex size-8 items-center justify-center text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground',
  'focus-visible:-outline-offset-2 aria-pressed:bg-muted aria-pressed:text-foreground aria-pressed:shadow-[inset_0_-2px_0_0_theme(colors.foreground)] aria-expanded:bg-muted aria-expanded:text-foreground aria-expanded:shadow-[inset_0_-2px_0_0_theme(colors.foreground)] aria-disabled:cursor-default aria-disabled:text-subtle-foreground aria-disabled:hover:bg-transparent',
  // Forced colours would keep the system's ink on a painted pressed ground: pressed takes the selection's pair, so its
  // face reads
  'forced-colors:aria-pressed:[forced-color-adjust:none] forced-colors:aria-pressed:bg-[Highlight] forced-colors:aria-pressed:text-[HighlightText] forced-colors:aria-disabled:text-[GrayText]',
  'max-md:size-11 [@media(pointer:coarse)]:size-11'
)
const ICON = 'h-4 w-4'

interface NavButtonProps {
  label: string
  title: string
  keys?: string
  pressed?: boolean
  // It opens a card, and whether that stands
  expanded?: boolean
  disabled?: boolean
  onPress: (button: HTMLButtonElement) => void
  children: ReactNode
}

function NavButton ({ label, title, keys, pressed, expanded, disabled, onPress, children }: NavButtonProps) {
  return (
    <button
      type="button"
      data-roving=""
      aria-label={label}
      aria-keyshortcuts={keys}
      aria-pressed={pressed}
      aria-expanded={expanded}
      aria-disabled={disabled || undefined}
      title={title}
      onClick={(event) => { if (!disabled) onPress(event.currentTarget) }}
      className={BUTTON}
    >
      {children}
    </button>
  )
}

// A step of the turn, for a finger and the keyboard, which turn without a drag. Under a mouse it shows only while the
// cluster is hovered or focused, its place kept (index.css)
function Step ({ area, label, title, keys, yaw, pitch, children }: { area: string, label: string, title: string, keys: string, yaw: number, pitch: number, children: ReactNode }) {
  return (
    <button
      type="button"
      data-roving=""
      data-nav-step={area}
      aria-label={label}
      aria-keyshortcuts={keys}
      title={title}
      onClick={() => turn(yaw * uprightAt(useParticleStore.getState().cameraPitch), pitch)}
      style={{ gridArea: area }}
      className="nav-step flex size-6 items-center justify-center place-self-center border border-input bg-background/85 text-muted-foreground transition-colors duration-100 hover:text-foreground focus-visible:outline-offset-0
        max-md:size-11 [@media(pointer:coarse)]:size-11"
    >
      {children}
    </button>
  )
}

// The zoom's factor while not 1, written straight to the element so a wheel's zoom renders no React; its place is kept
// while hidden
function ZoomFactor ({ side }: { side: NavPlace['side'] }) {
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
  return <span ref={ref} aria-hidden="true" className={cn('pointer-events-none absolute right-full top-1/2 mr-2 -translate-y-1/2 whitespace-nowrap rounded-sm bg-background/75 px-1.5 font-mono text-data font-medium tabular-nums text-foreground forced-colors:bg-[Canvas]', side === 'left' && 'max-md:left-full max-md:right-auto max-md:ml-2 max-md:mr-0')} />
}

function SceneNav () {
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const hidden = useWorkspace(state => state.hidden)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const home = usePresetStore(state => activePresetOf(state).settings)
  const atHome = useParticleStore(state => cameraAtHome(state, home))
  const views = useHistory(state => state.views)
  const moves = useParticleStore(state => cameraLoops(state.loops).length)
  const motion = useWorkspace(state => cardShown(state, MOTION_CARD))
  const ref = useRef<HTMLDivElement>(null)
  const roving = useRoving(ref)
  // On a narrow screen only the gizmo and the hole's following until more is asked (index.css): the picture is small,
  // and a finger turns, zooms and slides it anyway
  const [more, setMore] = useState(false)
  const { side, at } = useWorkspace(state => state.nav)
  const carry = useCarry(ref)
  // While the camera goes down into the hole, descent_panel.tsx takes its place
  const descending = useParticleStore(isDescending)
  const enterable = useParticleStore(hasHole)
  // What the buttons name (stead_words.ts)
  const stead = useParticleStore(steadOf)
  const name = useParticleStore(placedOf)
  const why = useParticleStore(whyNoHole)
  const placed = useParticleStore(placeMoves)
  const round = useParticleStore(state => circledOf(state) && ` round the ${circledOf(state)}`)
  // Over the Earth a step is as much of the frame at any zoom, no count of degrees
  const step = useParticleStore(fliesRound) ? '' : ` ${TURN_STEP}°`
  const shown = openingOver && !filmInScene && !hidden && !descending
  useBesideCards(ref, shown)
  if (!shown) return null

  // On a narrow screen the free frame, from the bar to the foot or the sheet, holds the controls at an edge: the room over
  // them and the room under them share what they leave, so they stay inside it folded or not
  return (
    <div
      className={cn('contents max-md:pointer-events-none max-md:fixed max-md:bottom-[calc(var(--sheet-foot)_+_0.5rem)] max-md:top-[calc(var(--bar)_+_0.5rem)] max-md:z-30 max-md:flex max-md:flex-col',
        side === 'left' ? 'max-md:left-2' : 'max-md:right-2')}
    >
      <span aria-hidden="true" className="hidden max-md:block" style={{ flexGrow: at }} />
      <div
        ref={ref}
        role="toolbar"
        aria-label={`The camera and the ${name}`}
        aria-orientation="vertical"
        data-scene-nav=""
        data-more={more ? '' : undefined}
        onFocusCapture={roving.onFocusCapture}
        onKeyDown={roving.onKeyDown}
        className="nav-cluster fixed bottom-3 right-[calc(var(--dock-right,0px)_+_0.75rem_+_var(--nav-shift,0px))] z-30 flex flex-col items-center gap-1
        max-md:static max-md:shrink-0 max-md:gap-2"
      >
        <div className="nav-turn">
          <div style={{ gridArea: 'gizmo' }} className="flex">
            <Gizmo />
          </div>
          <Step area="up" label="Turn up" title={`Turn the camera${step} up${step || round ? ', to see more from above' : ''} (↑)`} keys="ArrowUp" yaw={0} pitch={TURN_STEP}>
            <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Step>
          <Step area="left" label="Turn left" title={`Turn the camera${step} left${round} (←)`} keys="ArrowLeft" yaw={-TURN_STEP} pitch={0}>
            <ChevronLeft aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Step>
          <Step area="right" label="Turn right" title={`Turn the camera${step} right${round} (→)`} keys="ArrowRight" yaw={TURN_STEP} pitch={0}>
            <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Step>
          <Step area="down" label="Turn down" title={`Turn the camera${step} down${step || round ? ', to see more from below' : ''} (↓)`} keys="ArrowDown" yaw={0} pitch={-TURN_STEP}>
            <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          </Step>
        </div>
        <div className="nav-strip border border-input bg-background/85">
          <div className="nav-group">
            <NavButton
              label={`${capital(name)} follows the pointer`}
              title={!placed ? NOTHING_PLACED : following ? `The ${name} follows the pointer. Press to anchor it where it is (Enter)` : `The ${name} is anchored. Press to let it follow the pointer (Enter)`}
              keys="Enter"
              pressed={following}
              disabled={!placed}
              onPress={() => sceneHand.switchHole?.()}
            >
              {following
                ? <MousePointer2 aria-hidden="true" className={ICON} strokeWidth={1.75} />
                : <Anchor aria-hidden="true" className={ICON} strokeWidth={1.75} />}
            </NavButton>
          </div>
          <div className="nav-group relative">
            <ZoomFactor side={side} />
            <NavButton label="Zoom in" title="Zoom in (+)" keys="+" onPress={() => sceneHand.zoomBy?.(ZOOM_FACTOR)}>
              <Plus aria-hidden="true" className={ICON} strokeWidth={1.75} />
            </NavButton>
            <NavButton label="Zoom out" title="Zoom out (−)" keys="-" onPress={() => sceneHand.zoomBy?.(1 / ZOOM_FACTOR)}>
              <Minus aria-hidden="true" className={ICON} strokeWidth={1.75} />
            </NavButton>
          </div>
          <div className="nav-group">
            <NavButton
              label={`Frame the ${name}`}
              title={stead ? `Frame the ${name}: bring it to the middle at a size that shows what is round it (F)` : `No hole to frame: ${why}`}
              keys="F"
              disabled={!stead}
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
          <div className="nav-group">
            <NavButton
              label={moves > 0 ? 'Camera motion, moving' : 'Camera motion'}
              title={moves > 0 ? 'The camera moves by itself: its pace, its ways, and Stop' : 'Make the camera move by itself: between two views, or round and round'}
              expanded={motion}
              onPress={button => useWorkspace.getState().toggle(MOTION_CARD, besideCluster(ref.current!), button)}
            >
              <Repeat aria-hidden="true" className={ICON} strokeWidth={1.75} />
              {moves > 0 && <span aria-hidden="true" className="absolute right-[calc(50%-0.875rem)] top-1.5 size-1.5 bg-primary forced-colors:bg-[CanvasText]" />}
            </NavButton>
            <NavButton
              label="Descend into the hole"
              title={enterable ? 'Descend into the hole and see the sky from there (G)' : `No black hole to descend into: ${why}`}
              keys="G"
              disabled={!enterable}
              onPress={enterDescent}
            >
              <ArrowDownToDot aria-hidden="true" className={ICON} strokeWidth={1.75} />
            </NavButton>
          </div>
          <div className="nav-foot border-t border-input text-muted-foreground">
            <button
              type="button"
              data-roving=""
              aria-label="Move the controls of the camera"
              title="Drag this grip to move them along the left or right edge of the screen; tap it to switch edges"
              {...carry}
              className="flex h-11 flex-1 cursor-grab touch-none select-none items-center justify-center border-r border-input active:cursor-grabbing"
            >
              <GripVertical aria-hidden="true" className={ICON} strokeWidth={1.75} />
            </button>
            <button
              type="button"
              data-roving=""
              aria-expanded={more}
              aria-label={more ? 'Fewer controls of the camera' : 'More controls of the camera'}
              title={more ? 'Fold the steps, the zoom and the views away' : `The steps of a turn, the zoom, framing the ${name} and the views before`}
              onClick={() => setMore(!more)}
              className="flex h-11 flex-1 items-center justify-center"
            >
              {more
                ? <ChevronsUp aria-hidden="true" className={ICON} strokeWidth={1.75} />
                : <ChevronsDown aria-hidden="true" className={ICON} strokeWidth={1.75} />}
            </button>
          </div>
        </div>
      </div>
      <span aria-hidden="true" className="hidden max-md:block" style={{ flexGrow: 1 - at }} />
    </div>
  )
}

export default SceneNav
