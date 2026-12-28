import { useFilmStore } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'
import { NARROW, useNarrow } from './use_narrow'

// Where the film's timeline has a place under its player, and what gives way to it (film_player.tsx, workspace.tsx)

/**
 * The timeline has room under the player: not in full screen, where the film has the screen, nor on a narrow screen with
 * a reel, which has no lanes to show for the card's place
 */
export function useTimelineFits (fullscreen: boolean) {
  const reel = useFilmStore(state => state.facts?.kind === 'reel')
  const narrow = useNarrow()
  return !fullscreen && !(narrow && reel)
}

/** Why the timeline has no place now, with what would give it one, for the key that opens it, whose button is not there then; null where it has */
export function timelineUnfit (fullscreen: boolean): [why: string, next: string] | null {
  const { entry, facts } = useFilmStore.getState()
  if (!entry) return ['No film is open', 'The timeline shows a film\'s keyframes']
  if (fullscreen) return ['The timeline does not show in full screen', 'F leaves full screen']
  if (!window.matchMedia(NARROW).matches) return null
  return facts?.kind === 'reel' ? ['A reel has no timeline', 'Open one of its clips'] : null
}

/** The timeline is open and stands under the player */
export function useTimelineShown (fullscreen: boolean) {
  const open = useTimelineStore(state => state.open)
  const fits = useTimelineFits(fullscreen)
  return open && fits
}

/** On a narrow screen the open timeline has the place of the deck's one card, so the picture keeps its own: the one opened last of the two shows */
export function useSheetYields () {
  const shown = useTimelineShown(false)
  const narrow = useNarrow()
  const film = useFilmStore(state => state.open && state.entry !== null)
  return shown && narrow && film
}

/** The same, asked once: the foot of a narrow screen is the timeline's now */
export function timelineHasFoot () {
  const { open, entry, facts } = useFilmStore.getState()
  return useTimelineStore.getState().open && open && entry !== null && facts?.kind !== 'reel' && window.matchMedia(NARROW).matches
}
