import { useFilmStore } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'
import { NARROW, useNarrow } from './use_narrow'

// Where the film's timeline has a place under its player, and what gives way to it (film_player.tsx, film_mode.tsx)

/**
 * The timeline has room under the player: not in full screen, where the film has the screen, nor on a narrow screen while
 * the deck stands for the film, whose cards take the screen's foot there, or with a reel, which has no lanes to show for
 * the library's place
 */
export function useTimelineFits (fullscreen: boolean) {
  const elsewhere = useFilmStore(state => state.tweaking || state.facts?.kind === 'reel')
  const narrow = useNarrow()
  return !fullscreen && !(narrow && elsewhere)
}

/** Why the timeline has no place now, with what would give it one, for the key that opens it, whose button is not there then; null where it has */
export function timelineUnfit (fullscreen: boolean): [why: string, next: string] | null {
  const { entry, tweaking, facts } = useFilmStore.getState()
  if (!entry) return ['No film is open', 'The timeline shows a film\'s keyframes']
  if (fullscreen) return ['The timeline does not show in full screen', 'F leaves full screen']
  if (!window.matchMedia(NARROW).matches) return null
  if (tweaking) return ['There is no room for the timeline beside the settings', 'Go back to Films first']
  return facts?.kind === 'reel' ? ['A reel has no timeline', 'Open one of its clips'] : null
}

/** The timeline is open and stands under the player */
export function useTimelineShown (fullscreen: boolean) {
  const open = useTimelineStore(state => state.open)
  const fits = useTimelineFits(fullscreen)
  return open && fits
}

/** On a narrow screen the open timeline has the place of the films panel's strip, the film's card with it, so the picture keeps its own */
export function useStripYields () {
  const shown = useTimelineShown(false)
  const narrow = useNarrow()
  const film = useFilmStore(state => state.entry !== null)
  return shown && narrow && film
}
