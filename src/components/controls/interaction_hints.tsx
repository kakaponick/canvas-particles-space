import { useEffect, useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { sceneHand, useScenePointerStore } from '../../store/scene_pointer_store'
import { useParticleStore } from '../../store/particle_store'
import { useFilmStore } from '../../store/film_store'
import { activePresetOf, usePresetStore } from '../../store/preset_store'
import { useSceneWaits } from '../../hooks/use_scene_waits'
import { cameraAtHome } from '../../lib/camera_keys'
import { SIMULATION_SETTING_SPECS } from '../../lib/simulation_specs'

// How long the line says the viewer's switch of the hole, and a value the hand moved, ms
const SWITCH_SHOWN_MS = 2000
const SAID_SHOWN_MS = 1200
// The gestures not tried yet that the line names at once: the rest come as these retire
const HINTS_AT_ONCE = 5

const isTouchScreen = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

// Whether the scene holds the keyboard's focus: a Tab landed on it, or a key was pressed on it after a click
function useSceneKeyboardFocus () {
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    const sync = () => {
      const active = document.activeElement
      setFocused(active instanceof HTMLCanvasElement && active.matches(':focus-visible'))
    }
    window.addEventListener('focusin', sync)
    window.addEventListener('focusout', sync)
    window.addEventListener('keyup', sync)
    return () => {
      window.removeEventListener('focusin', sync)
      window.removeEventListener('focusout', sync)
      window.removeEventListener('keyup', sync)
    }
  }, [])
  return focused
}

// The way back for a camera that has left where Home puts it, the camera of the preset in use, there only
// while it has: the pointer's twin of
// Home, beside the middle button's click and the scene's menu. With the camera zoomed in it says how far
function ViewReset () {
  const home = usePresetStore(state => activePresetOf(state).settings)
  const away = useParticleStore(state => !cameraAtHome(state, home))
  const zoom = useParticleStore(state => state.cameraZoom)
  if (!away) return null
  return (
    <button
      type="button"
      onClick={() => sceneHand.resetView?.()}
      title="Put the camera back where the preset has it: Home, or a click of the middle button"
      className="fixed bottom-3 right-[calc(var(--dock-right,0px)_+_0.75rem)] z-30 flex h-7 items-center gap-1.5 rounded-sm border border-rule-strong bg-carbon/85 px-2
        text-label text-ink-2 transition-colors duration-100 hover:border-ink-2 hover:text-ink
        max-md:bottom-auto max-md:top-[calc(var(--bar)_+_0.5rem)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:px-3"
    >
      <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
      Reset view
      {zoom > 1 && <span className="font-mono text-data font-medium tabular-nums text-ink">{SIMULATION_SETTING_SPECS.cameraZoom.format(zoom)}</span>}
    </button>
  )
}

// Bottom line of hints: while a hand carries the hole, how to let it go or take it back; while the mouse
// rests on a hole it can pick up, what it can do with it; the scene's keys while it holds the keyboard's focus;
// otherwise the gestures the visitor has not tried yet (scene_pointer_store.ts), a few at once. A film playing
// in the scene has its words where these stand, so they fade out while it plays and keep what the visitor has
// tried for after it; and they give way to the line that tells what the scene waits for while it waits
// (scene_waits.tsx): they leave at once and come back once that line has faded, as the two stand in one place
function InteractionHints () {
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const waits = useSceneWaits()
  const waiting = waits.settling || waits.names.length > 0
  const threeD = useParticleStore(state => state.threeD)
  const following = useParticleStore(state => state.blackHoleFollowing)
  // A slide of the view has somewhere to go: the 3D camera always, the camera at rest once it is zoomed in
  const slides = useParticleStore(state => state.threeD || state.cameraZoom > 1)
  const used = useScenePointerStore(state => state.used)
  const overHole = useScenePointerStore(state => state.overHole)
  const carrying = useScenePointerStore(state => state.carrying)
  const keyboard = useSceneKeyboardFocus()

  const orbit = threeD && !used.orbit && (isTouchScreen ? 'Swipe to circle the hole' : 'Drag to circle the hole')
  const hints = isTouchScreen
    // In 3D a swipe turns the camera instead of changing the speed
    ? [orbit, !used.drag && 'Drag the hole', !threeD && !used.scroll && 'Swipe to change speed', !used.zoom && 'Pinch to zoom',
      !used.pan && 'Two fingers slide the view', !used.centre && 'Double-tap to center']
    // A mouse picks up an anchored black hole alone: a following one is already under it
    : [
      orbit,
      !used.zoom && 'Scroll to zoom',
      slides && !used.pan && 'Right-drag to slide the view',
      following && !used.move && 'Move to bend light',
      following && !used.click && 'Click to anchor',
      !following && !used.drag && 'Drag the hole',
      !used.menu && 'Right-click for the menu',
      !used.scroll && 'Shift + scroll for speed',
      !following && !used.centre && 'Double-click to center'
    ]
  const keys = [
    threeD ? 'Arrows circle the hole' : 'Arrows pan when zoomed',
    '+ − zoom',
    'I J K L slide the view',
    'W A S D move the hole',
    '[ ] size it',
    following ? 'Enter anchors' : 'Enter follows',
    'C centers',
    'Page Up / Down speed',
    'Home resets'
  ]
  // The hand on the hole speaks before the keys: a mouse resting on it is about to use it
  const phrases = carrying
    ? (isTouchScreen ? ['Lift to drop'] : ['Release to drop', 'Esc puts it back'])
    : overHole
      ? ['Drag to move the hole', 'Click to pick it up', 'Double-click to center', 'Alt + scroll to size it']
      : keyboard
        ? keys
        : hints.filter((hint): hint is string => Boolean(hint)).slice(0, HINTS_AT_ONCE)

  // The viewer's own switch of the hole on the scene (a click, Enter, a double click), said in this line in
  // place of the hints for a moment: never a preset, saved settings or a film, which switch it with no word
  const switched = useScenePointerStore(state => state.switched)
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (switched === 0) return
    setConfirming(true)
    const timer = window.setTimeout(() => setConfirming(false), SWITCH_SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [switched])

  // A value the hand moved that the picture does not show as a number (the zoom, the speed, the hole's size),
  // said the same way, and for as long as the hand keeps moving it
  const said = useScenePointerStore(state => state.said)
  const saidValue = useScenePointerStore(state => state.saidValue)
  const told = useScenePointerStore(state => state.told)
  const [saying, setSaying] = useState(false)
  useEffect(() => {
    if (told === 0) return
    setSaying(true)
    const timer = window.setTimeout(() => setSaying(false), SAID_SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [told])

  const shown = openingOver && !filmInScene && !waiting
  const holeSaid = following ? 'Black hole follows the cursor' : 'Black hole anchored'
  return (
    <>
      <div
        className={`fixed bottom-20 sm:bottom-8 left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex w-[min(84vw,calc(100vw_-_var(--dock-left)_-_var(--dock-right)_-_2rem),40rem)] flex-wrap justify-center gap-x-5
          scene-words text-label leading-6 text-ink
          pointer-events-none transition-opacity ease-out ${waiting ? 'opacity-0 duration-200' : shown && !confirming && !saying && phrases.length > 0 ? 'opacity-100 duration-700 delay-500' : 'opacity-0 duration-700'}`}
      >
        {/* A line breaks between phrases, never inside one, and the gap alone parts them, so no separator is
            left hanging at the end of a line */}
        {phrases.map(phrase => <span key={phrase} className="whitespace-nowrap">{phrase}</span>)}
      </div>
      {/* The switch confirmed, or a moved value said, where the hints stand, so nothing over the scene overlaps
          it: the hole's own place moves, and the bar and the sheet hold the top and the foot. The hole's state
          is its mark's form: filled while the hole follows, hollow while it is anchored; a value has no mark
          and is set as every number is */}
      <p
        aria-hidden="true"
        className={`fixed bottom-20 sm:bottom-8 left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex max-w-[84vw] items-center gap-2 whitespace-nowrap rounded-sm border border-rule-strong bg-carbon/85 px-3 py-1
          text-label leading-6 text-ink pointer-events-none transition-opacity ${shown && (confirming || saying) ? 'opacity-100 duration-100' : 'opacity-0 duration-300'}`}
      >
        {!saying && <span className={`h-2 w-2 rounded-full border border-ink ${following ? 'bg-ink' : 'bg-transparent'}`} />}
        {/* What the hand moves now speaks over the switch it made before */}
        {saying ? said : holeSaid}
        {saying && saidValue !== '' && <span className="font-mono text-data font-medium tabular-nums">{saidValue}</span>}
      </p>
      {/* A value the hand moved is the pointer's own word; the keys tell a screen reader theirs (the scene's status) */}
      <p role="status" className="sr-only">{confirming ? holeSaid.toLowerCase() : ''}</p>
      {/* The way back stands while the scene waits too: it shares no place with the line that says so */}
      {openingOver && !filmInScene && <ViewReset />}
    </>
  )
}

export default InteractionHints
