import { useEffect, useState } from 'react'
import { useInteractionHints } from '../../hooks/use_interaction_hints'
import { useParticleStore } from '../../store/particle_store'
import { useFilmStore } from '../../store/film_store'
import { useSceneWaits } from '../../hooks/use_scene_waits'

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

// Bottom line of hints: the scene's keys while it holds the keyboard's focus, otherwise the interactions
// the visitor has not tried yet. A film playing in the scene has its words where these stand, so they fade
// out while it plays and keep what the visitor has tried for after it; and they give way to the line that
// tells what the scene waits for while it waits (scene_waits.tsx): they leave at once and come back once that
// line has faded, as the two stand in one place
function InteractionHints () {
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const waits = useSceneWaits()
  const waiting = waits.settling || waits.names.length > 0
  const threeD = useParticleStore(state => state.threeD)
  const used = useInteractionHints()
  const keyboard = useSceneKeyboardFocus()

  const orbit = threeD && !used.orbit && (isTouchScreen ? 'SWIPE TO CIRCLE THE HOLE' : 'DRAG TO CIRCLE THE HOLE')
  const hints = isTouchScreen
    // In 3D a swipe turns the camera instead of changing the speed
    ? [orbit, !used.drag && 'DRAG THE HOLE', !threeD && !used.scroll && 'SWIPE TO CHANGE SPEED']
    // Only an anchored black hole can be dragged, so those hints wait for the first click
    : [
      orbit,
      !used.move && 'MOVE TO BEND LIGHT',
      !used.click && 'CLICK TO ANCHOR',
      used.click && !used.drag && 'DRAG THE HOLE',
      used.click && !used.drag && 'DOUBLE-CLICK TO CENTER',
      !used.scroll && 'SCROLL TO CHANGE SPEED'
    ]
  const keys = threeD
    ? ['ARROWS CIRCLE THE HOLE', '+ − ZOOM', 'HOME RESETS']
    : ['+ − ZOOM', 'ARROWS PAN WHEN ZOOMED', 'HOME RESETS']
  const phrases = keyboard ? keys : hints.filter((hint): hint is string => Boolean(hint))

  return (
    <div
      className={`interaction-hints fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 flex w-[min(84vw,640px)] flex-wrap justify-center gap-x-5
        font-orbitron text-[11px] leading-relaxed text-neon-cyan tracking-[1px]
        pointer-events-none transition-opacity ease-out ${waiting ? 'opacity-0 duration-200' : openingOver && !filmInScene && phrases.length > 0 ? 'opacity-100 duration-700 delay-500' : 'opacity-0 duration-700'}`}
      style={{ textShadow: '0 0 10px #00ffff' }}
    >
      {/* A line breaks between phrases, never inside one, and the gap alone parts them, so no separator is
          left hanging at the end of a line */}
      {phrases.map(phrase => <span key={phrase} className="whitespace-nowrap">{phrase}</span>)}
    </div>
  )
}

export default InteractionHints
