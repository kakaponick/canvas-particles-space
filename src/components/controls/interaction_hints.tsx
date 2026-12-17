import { useEffect, useState } from 'react'
import { useScenePointerStore } from '../../store/scene_pointer_store'
import { useParticleStore } from '../../store/particle_store'
import { useFilmStore } from '../../store/film_store'
import { useSceneWaits } from '../../hooks/use_scene_waits'

// How long the line says the viewer's switch of the hole, ms
const SWITCH_SHOWN_MS = 2000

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

// Bottom line of hints: while a hand carries the hole, how to let it go or take it back; while the mouse
// rests on a hole it can pick up, what it can do with it; the scene's keys while it holds the keyboard's focus;
// otherwise the gestures the visitor has not tried yet (scene_pointer_store.ts). A film playing in the scene
// has its words where these stand, so they fade out while it plays and keep what the visitor has tried for
// after it; and they give way to the line that tells what the scene waits for while it waits
// (scene_waits.tsx): they leave at once and come back once that line has faded, as the two stand in one place
function InteractionHints () {
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const waits = useSceneWaits()
  const waiting = waits.settling || waits.names.length > 0
  const threeD = useParticleStore(state => state.threeD)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const used = useScenePointerStore(state => state.used)
  const overHole = useScenePointerStore(state => state.overHole)
  const carrying = useScenePointerStore(state => state.carrying)
  const keyboard = useSceneKeyboardFocus()

  const orbit = threeD && !used.orbit && (isTouchScreen ? 'Swipe to circle the hole' : 'Drag to circle the hole')
  const hints = isTouchScreen
    // In 3D a swipe turns the camera instead of changing the speed
    ? [orbit, !used.drag && 'Drag the hole', !threeD && !used.scroll && 'Swipe to change speed', !used.zoom && 'Pinch to zoom',
      !used.centre && 'Double-tap to center']
    // A mouse picks up an anchored black hole alone: a following one is already under it
    : [
      orbit,
      following && !used.move && 'Move to bend light',
      following && !used.click && 'Click to anchor',
      !following && !used.drag && 'Drag the hole',
      !following && !used.centre && 'Double-click to center',
      !used.scroll && 'Scroll to change speed',
      !used.zoom && 'Ctrl + scroll to zoom'
    ]
  const keys = [
    threeD ? 'Arrows circle the hole' : 'Arrows pan when zoomed',
    '+ − zoom',
    'W A S D move the hole',
    following ? 'Enter anchors' : 'Enter follows',
    'C centers',
    'Page Up / Down speed',
    'Home resets'
  ]
  // The hand on the hole speaks before the keys: a mouse resting on it is about to use it
  const phrases = carrying
    ? (isTouchScreen ? ['Lift to drop'] : ['Release to drop', 'Esc puts it back'])
    : overHole
      ? ['Drag to move the hole', 'Click to follow', 'Double-click to center']
      : keyboard
        ? keys
        : hints.filter((hint): hint is string => Boolean(hint))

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

  const shown = openingOver && !filmInScene && !waiting
  const said = following ? 'Black hole follows the cursor' : 'Black hole anchored'
  return (
    <>
      <div
        className={`fixed bottom-20 sm:bottom-8 left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex w-[min(84vw,calc(100vw_-_var(--dock-left)_-_var(--dock-right)_-_2rem),40rem)] flex-wrap justify-center gap-x-5
          scene-words text-label leading-6 text-ink
          pointer-events-none transition-opacity ease-out ${waiting ? 'opacity-0 duration-200' : shown && !confirming && phrases.length > 0 ? 'opacity-100 duration-700 delay-500' : 'opacity-0 duration-700'}`}
      >
        {/* A line breaks between phrases, never inside one, and the gap alone parts them, so no separator is
            left hanging at the end of a line */}
        {phrases.map(phrase => <span key={phrase} className="whitespace-nowrap">{phrase}</span>)}
      </div>
      {/* The switch confirmed where the hints stand, so nothing over the scene overlaps it: the hole's own
          place moves, and the toolbar and the panel's sheet hold the top and the foot. Its state is its mark's
          form: filled while the hole follows, hollow while it is anchored */}
      <p
        aria-hidden="true"
        className={`fixed bottom-20 sm:bottom-8 left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex max-w-[84vw] items-center gap-2 whitespace-nowrap rounded-sm border border-rule-strong bg-carbon/85 px-3 py-1
          text-label leading-6 text-ink pointer-events-none transition-opacity duration-300 ${shown && confirming ? 'opacity-100' : 'opacity-0'}`}
      >
        <span className={`h-2 w-2 rounded-full border border-ink ${following ? 'bg-ink' : 'bg-transparent'}`} />
        {said}
      </p>
      <p role="status" className="sr-only">{confirming ? said.toLowerCase() : ''}</p>
    </>
  )
}

export default InteractionHints
