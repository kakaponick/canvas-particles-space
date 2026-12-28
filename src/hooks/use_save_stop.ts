import { useEffect, useRef, useState } from 'react'
import { useFilmStore } from '../store/film_store'
import { cancelVideo } from '../lib/film_session'
import { useArmed } from './use_armed'

/**
 * The way to stop a video being saved, armed in place (use_armed.ts): asked for by its Cancel, or by going back to the
 * scene over it, which asks here before it ends minutes of work. The save is shown in one place at a time, the film's card or,
 * where that is out of sight, the stage, and each draws the buttons by film_save_stop.tsx. `kept` runs once the save is
 * kept by its button, which goes then
 */
export function useSaveStop (kept: () => void) {
  const closeAsks = useFilmStore(state => state.closeAsks)
  const [closing, setClosing] = useState(false)
  const { armed, arm, pressed, second, leave } = useArmed('the video being saved', () => {
    if (closing) useFilmStore.getState().closeFilms()
    void cancelVideo()
  })
  const { onBlur: disarm, ...stop } = second

  // One asked before this place came to show the save was asked elsewhere
  const answered = useRef(closeAsks)
  useEffect(() => {
    if (closeAsks === answered.current) return
    answered.current = closeAsks
    setClosing(true)
    arm()
  }, [closeAsks, arm])

  return {
    armed,
    // What was asked, once armed: to leave the film, or the save alone to stop
    closing,
    pressed,
    stop,
    leave,
    disarm,
    ask: () => {
      setClosing(false)
      arm()
    },
    keep: () => {
      disarm()
      kept()
    }
  }
}

export type SaveStop = ReturnType<typeof useSaveStop>
