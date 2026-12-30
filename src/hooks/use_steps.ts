import { useFilmStore } from '../store/film_store'
import { stepName, useHistory } from '../store/setting_history'
import { useTimelineStore } from '../store/timeline_store'

// The step that would be taken back (stepBack), by its name, and the one that would be put again. While a film is on
// show they are the film's own, as Ctrl+Z is there (use_film_history.ts), and none of the page's is offered
export function useSteps () {
  const page = useHistory(state => state.last)
  const pageNext = useHistory(state => state.next)
  const ofFilm = useFilmStore(state => state.open)
  const filmStep = useTimelineStore(state => state.history[state.history.length - 1]?.label ?? '')
  const filmNext = useTimelineStore(state => state.ahead[state.ahead.length - 1]?.label ?? '')
  return ofFilm
    ? { last: filmStep, next: filmNext }
    : { last: page ? stepName(page) : '', next: pageNext ? stepName(pageNext) : '' }
}
