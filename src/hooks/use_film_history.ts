import { useEffect } from 'react'
import { isTextEntry } from '@/lib/utils'
import { redoStep, undoStep } from '../lib/film_session'
import { useFilmStore } from '../store/film_store'

// A text field keeps its own undo while something typed in it is not entered yet: the timeline's fields say so
// themselves (EntryField in film_key_editor.tsx), the field a lane is found by has typing while it is not empty
const typesIn = (target: EventTarget | null) =>
  isTextEntry(target) && target instanceof HTMLElement && !target.matches('[data-film-entry]:not([data-typing])') &&
  !(target instanceof HTMLInputElement && target.matches('[data-lane-field]') && target.value === '')

/**
 * Ctrl+Z while films are open: the last step made on the film taken back, and by Ctrl+Shift+Z or Ctrl+Y put again,
 * wherever the focus is, the timeline open or closed and in the film's Simulation too. Heard on the way down, since the
 * page's own keys (workspace.tsx) listen on the window as well and have nothing to take back while the settings are a
 * film's
 */
export function useFilmHistory () {
  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || (event.code !== 'KeyZ' && event.code !== 'KeyY')) return
      if (!useFilmStore.getState().open || typesIn(event.target)) return
      event.preventDefault()
      event.stopPropagation()
      if (event.code === 'KeyY' || event.shiftKey) redoStep()
      else undoStep()
    }
    window.addEventListener('keydown', keyDown, true)
    return () => window.removeEventListener('keydown', keyDown, true)
  }, [])
}
