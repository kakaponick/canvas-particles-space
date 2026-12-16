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

  const orbit = threeD && !used.orbit && (isTouchScreen ? 'SWIPE TO CIRCLE THE HOLE' : 'DRAG TO CIRCLE THE HOLE')
  const hints = isTouchScreen
    // In 3D a swipe turns the camera instead of changing the speed
    ? [orbit, !used.drag && 'DRAG THE HOLE', !threeD && !used.scroll && 'SWIPE TO CHANGE SPEED', !used.zoom && 'PINCH TO ZOOM',
      !used.centre && 'DOUBLE-TAP TO CENTER']
    // A mouse picks up an anchored black hole alone: a following one is already under it
    : [
      orbit,
      following && !used.move && 'MOVE TO BEND LIGHT',
      following && !used.click && 'CLICK TO ANCHOR',
      !following && !used.drag && 'DRAG THE HOLE',
      !following && !used.centre && 'DOUBLE-CLICK TO CENTER',
      !used.scroll && 'SCROLL TO CHANGE SPEED',
      !used.zoom && 'CTRL + SCROLL TO ZOOM'
    ]
  const keys = [
    threeD ? 'ARROWS CIRCLE THE HOLE' : 'ARROWS PAN WHEN ZOOMED',
    '+ − ZOOM',
    'W A S D MOVE THE HOLE',
    following ? 'ENTER ANCHORS' : 'ENTER FOLLOWS',
    'C CENTERS',
    'PAGE UP / DOWN SPEED',
    'HOME RESETS'
  ]
  // The hand on the hole speaks before the keys: a mouse resting on it is about to use it
  const phrases = carrying
    ? (isTouchScreen ? ['LIFT TO DROP'] : ['RELEASE TO DROP', 'ESC PUTS IT BACK'])
    : overHole
      ? ['DRAG TO MOVE THE HOLE', 'CLICK TO FOLLOW', 'DOUBLE-CLICK TO CENTER']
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
  const said = following ? 'BLACK HOLE FOLLOWS THE CURSOR' : 'BLACK HOLE ANCHORED'
  return (
    <>
      <div
        className={`interaction-hints fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 flex w-[min(84vw,640px)] flex-wrap justify-center gap-x-5
          font-orbitron text-[11px] leading-relaxed text-neon-cyan tracking-[1px]
          pointer-events-none transition-opacity ease-out ${waiting ? 'opacity-0 duration-200' : shown && !confirming && phrases.length > 0 ? 'opacity-100 duration-700 delay-500' : 'opacity-0 duration-700'}`}
        style={{ textShadow: '0 0 10px #00ffff' }}
      >
        {/* A line breaks between phrases, never inside one, and the gap alone parts them, so no separator is
            left hanging at the end of a line */}
        {phrases.map(phrase => <span key={phrase} className="whitespace-nowrap">{phrase}</span>)}
      </div>
      {/* The switch confirmed where the hints stand, in the colour of its state, so nothing over the scene
          overlaps it: the hole's own place moves, and the toolbar and the panel's sheet hold the top and the foot */}
      <p
        aria-hidden="true"
        className={`interaction-hints fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 max-w-[84vw] whitespace-nowrap border bg-black/70 px-3 py-1
          font-orbitron text-[11px] leading-relaxed tracking-[1px] pointer-events-none transition-opacity duration-300
          ${following ? 'border-neon-cyan text-neon-cyan' : 'border-neon-magenta text-neon-magenta'} ${shown && confirming ? 'opacity-100' : 'opacity-0'}`}
        style={{ textShadow: following ? '0 0 8px #00ffff' : '0 0 8px #ff00ff' }}
      >
        {said}
      </p>
      <p role="status" className="sr-only">{confirming ? said.toLowerCase() : ''}</p>
    </>
  )
}

export default InteractionHints
