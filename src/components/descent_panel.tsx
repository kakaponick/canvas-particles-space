import { useLayoutEffect, useRef, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Pause, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useBesideCards } from '../hooks/use_beside_cards'
import { descentDepth, descentEnd, descentLeast, isDescending } from '../lib/descent_camera'
import { watchCancel } from '../lib/drag_cancel'
import { SIMULATION_SETTING_SPECS } from '../lib/simulation_specs'
import { PHOTON_SPHERE } from '../lib/units'
import { atLast, hoversLast, leaveDescent, playDescent, sendDescent, setFreeFall, stepDescent, stopDescent } from '../store/descent_hand'
import { useFilmStore } from '../store/film_store'
import { useParticleStore, type ParticleState } from '../store/particle_store'
import { useScenePointerStore } from '../store/scene_pointer_store'
import { byHand } from '../store/setting_history'
import { useWorkspace } from '../store/workspace_store'

// The descent's own controls, in place of the view's (scene_nav.tsx): the depth, a gauge of the way down to the view's
// end, how it goes, the way out. Where it looks is a drag's, the keys' and the menu's: the camera keeps the sky in the
// frame by itself (descent_hand.ts). What the hand moves each frame is written from the store straight to the elements,
// and renders nothing

const BUTTON = cn(
  'flex h-8 items-center justify-center gap-1.5 px-2 text-label text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground',
  'focus-visible:-outline-offset-2 aria-checked:bg-muted aria-checked:text-foreground aria-checked:shadow-[inset_0_-2px_0_0_theme(colors.foreground)]',
  'forced-colors:aria-checked:[forced-color-adjust:none] forced-colors:aria-checked:bg-[Highlight] forced-colors:aria-checked:text-[HighlightText]',
  'max-md:h-11 [@media(pointer:coarse)]:h-11'
)
const ICON = 'h-4 w-4 shrink-0'

/** Schwarzschild radii */
const horizonOf = (state: ParticleState) => 0.5 * (1 + Math.sqrt(1 - state.blackHoleSpin ** 2))

function placeOf (state: ParticleState, end: number) {
  const { cameraFall: distance, cameraFallFree: free } = state
  if (distance <= end) return free > 0.5 ? 'Too deep to be drawn' : 'Too deep to hover'
  if (distance < horizonOf(state)) return 'Inside the horizon'
  if (hoversLast(state)) return 'Lowest place to hover'
  if (state.blackHoleSpin <= 0 && distance < 1.05) return 'Just above the horizon'
  if (state.blackHoleSpin <= 0 && distance < PHOTON_SPHERE) return 'Under the photon sphere'
  return 'Above the horizon'
}

// As its slider writes it, with the digits that still tell it from where hovering ends
function distanceSaid (state: ParticleState, end: number) {
  const said = SIMULATION_SETTING_SPECS.cameraFall.format(state.cameraFall)
  const left = state.cameraFall - end
  if (state.cameraFallFree > 0.5 || left <= 0 || left >= 0.01) return said
  return said.replace(/[\d.]+/, state.cameraFall.toFixed(Math.min(Math.ceil(-Math.log10(left)) + 1, 7)))
}

// The way down as the picture changes along it (descentDepth), 0 the farthest and 1 the view's end
function scaleOf (state: ParticleState) {
  const end = descentEnd(state)
  const top = descentDepth(SIMULATION_SETTING_SPECS.cameraFall.max, end)
  const foot = descentDepth(descentLeast(end, state.cameraFallFree > 0.5), end)
  return { end, top, foot, at: (distance: number) => Math.min(Math.max((top - descentDepth(distance, end)) / (top - foot), 0), 1) }
}

function Gauge () {
  const track = useRef<HTMLDivElement>(null)
  const thumb = useRef<HTMLDivElement>(null)
  const passed = useRef<HTMLDivElement>(null)
  const horizon = useRef<HTMLDivElement>(null)
  const inside = useRef<HTMLDivElement>(null)
  const name = useRef<HTMLSpanElement>(null)
  const photons = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const write = (state: ParticleState) => {
      if (!isDescending(state) || !track.current) return
      const scale = scaleOf(state)
      const share = (value: number) => `${(100 * value).toFixed(2)}%`
      const at = scale.at(state.cameraFall)
      const edge = scale.at(horizonOf(state))
      if (thumb.current) thumb.current.style.left = share(at)
      if (passed.current) passed.current.style.width = share(at)
      if (horizon.current) horizon.current.style.left = share(edge)
      if (inside.current) inside.current.style.left = share(edge)
      if (photons.current) {
        photons.current.style.left = share(scale.at(PHOTON_SPHERE))
        photons.current.hidden = state.blackHoleSpin > 0
      }
      // Beside a hole that spins hovering ends above the horizon
      if (name.current) name.current.textContent = scale.end > horizonOf(state) + 1e-3 ? 'Hovering ends' : 'Horizon'
      track.current.setAttribute('aria-valuenow', (100 * at).toFixed(1))
      track.current.setAttribute('aria-valuetext', `${distanceSaid(state, scale.end)}, ${placeOf(state, scale.end)}`)
    }
    write(useParticleStore.getState())
    return useParticleStore.subscribe(write)
  }, [])

  const send = (event: ReactPointerEvent<HTMLDivElement>, held: boolean) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const { top, foot } = scaleOf(useParticleStore.getState())
    sendDescent(top + (foot - top) * Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1), held)
  }
  const handleKeys = (event: ReactKeyboardEvent) => {
    const { top, foot } = scaleOf(useParticleStore.getState())
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') stepDescent(1, event.shiftKey)
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') stepDescent(-1, event.shiftKey)
    else if (event.key === 'Home') sendDescent(top)
    else if (event.key === 'End') sendDescent(foot)
    else return
    event.preventDefault()
  }
  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label="How deep"
      aria-valuemin={0}
      aria-valuemax={100}
      title="Drag to go down or up"
      onPointerDown={(event) => {
        if (event.button !== 0) return
        const rail = event.currentTarget
        const { pointerId } = event
        rail.setPointerCapture(pointerId)
        const { cameraFall } = useParticleStore.getState()
        watchCancel(() => {
          if (rail.hasPointerCapture(pointerId)) rail.releasePointerCapture(pointerId)
          stopDescent()
          byHand(() => useParticleStore.setState({ cameraFall }))
        })
        send(event, false)
      }}
      onPointerMove={(event) => { if (event.currentTarget.hasPointerCapture(event.pointerId)) send(event, true) }}
      onKeyDown={handleKeys}
      className="relative mx-3 h-9 cursor-ew-resize touch-none select-none max-md:h-11 [@media(pointer:coarse)]:h-11"
    >
      <div className="absolute inset-x-0 top-3 h-px bg-subtle-foreground" />
      <div ref={inside} className="absolute right-0 top-[11px] h-[3px] bg-subtle-foreground" />
      <div ref={passed} className="absolute left-0 top-3 h-px bg-primary" />
      <div ref={photons} title="The photon sphere" className="absolute top-2 h-[9px] w-px bg-subtle-foreground" />
      <div ref={horizon} className="absolute top-1.5 h-[13px] w-px bg-muted-foreground">
        <span ref={name} className="absolute right-0 top-[15px] whitespace-nowrap pr-1 text-micro text-subtle-foreground" />
      </div>
      <div ref={thumb} className="absolute top-1 h-[17px] w-[5px] -translate-x-1/2 bg-primary" />
    </div>
  )
}

function Readout () {
  const distance = useRef<HTMLSpanElement>(null)
  const place = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const write = (state: ParticleState) => {
      if (!isDescending(state)) return
      const end = descentEnd(state)
      if (distance.current) distance.current.textContent = distanceSaid(state, end)
      const words = placeOf(state, end)
      if (place.current && place.current.textContent !== words) place.current.textContent = words
    }
    write(useParticleStore.getState())
    return useParticleStore.subscribe(write)
  }, [])
  return (
    <p aria-hidden="true" className="flex min-w-0 flex-1 flex-col pl-3 leading-tight">
      <span ref={distance} className="font-mono text-data font-medium tabular-nums text-foreground" />
      <span ref={place} className="truncate text-micro text-muted-foreground" />
    </p>
  )
}

function Press ({ label, title, keys, onPress, children, className }: { label?: string, title: string, keys?: string, onPress: () => void, children: ReactNode, className?: string }) {
  return (
    <button type="button" aria-label={label} aria-keyshortcuts={keys} title={title} onClick={onPress} className={cn(BUTTON, className)}>
      {children}
    </button>
  )
}

const WAYS = [
  { free: false, label: 'Hover', title: 'Lowered as on a rope: the sky closes to a point overhead, and nothing hovers inside' },
  { free: true, label: 'Free fall', title: 'Let go from far away: through the horizon and on inside' }
] as const

function DescentPanel () {
  const descending = useParticleStore(isDescending)
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const hidden = useWorkspace(state => state.hidden)
  const free = useParticleStore(state => state.cameraFallFree > 0.5)
  const plays = useScenePointerStore(state => state.descentPlays)
  // At the view's end the way left is up, but where hovering ends it is on inside
  const falls = useParticleStore(hoversLast)
  const atEnd = useParticleStore(atLast) && !falls
  const ref = useRef<HTMLDivElement>(null)
  const shown = descending && openingOver && !filmInScene && !hidden
  useBesideCards(ref, shown)
  if (!shown) return null

  const handleWays = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return
    event.preventDefault()
    setFreeFall(!free)
    event.currentTarget.querySelector<HTMLElement>('[aria-checked="false"]')?.focus()
  }
  return (
    <div
      ref={ref}
      role="group"
      aria-label="The descent into the hole"
      data-scene-nav=""
      className="fixed bottom-3 right-[calc(var(--dock-right,0px)_+_0.75rem_+_var(--nav-shift,0px))] z-30 w-72 border border-input bg-background/85 forced-colors:bg-[Canvas]
        max-md:inset-x-2 max-md:bottom-2 max-md:w-auto"
    >
      <div className="flex items-center border-b border-input py-0.5">
        <Readout />
        <Press title="Leave the descent, back to the view it began from (G)" keys="G" onPress={leaveDescent}>
          <X aria-hidden="true" className={ICON} strokeWidth={1.75} />
          Leave
        </Press>
      </div>
      <Gauge />
      <div className="flex border-t border-input">
        <Press title={plays !== 0 ? 'Stop here (Space)' : atEnd ? 'The camera goes back up by itself (Space)' : falls ? 'Nothing hovers lower: let go, through the horizon and on inside (Space)' : 'The camera goes down by itself (Space)'} keys="Space" onPress={playDescent} className="flex-1 border-r border-input text-foreground">
          {plays !== 0
            ? <Pause aria-hidden="true" className={ICON} strokeWidth={1.75} />
            : atEnd ? <ArrowUp aria-hidden="true" className={ICON} strokeWidth={1.75} /> : <ArrowDown aria-hidden="true" className={ICON} strokeWidth={1.75} />}
          {plays !== 0 ? 'Stop' : atEnd ? 'Go up' : falls ? 'Fall inside' : 'Go down'}
        </Press>
        <div role="radiogroup" aria-label="How it goes down" onKeyDown={handleWays} className="flex">
          {WAYS.map(way => (
            <button
              key={way.label}
              type="button"
              role="radio"
              aria-checked={free === way.free}
              tabIndex={free === way.free ? 0 : -1}
              title={way.title}
              onClick={() => setFreeFall(way.free)}
              className={BUTTON}
            >
              {way.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default DescentPanel
