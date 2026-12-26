import { FILM_SEEK_LONG_STEP, FILM_SEEK_STEP, seekFilm, seekFilmBy, stepFilm } from './film_session'

// Keys that seek, as a video player's: the seconds or frames each moves by, beside Home and End
export type SeekKey = { by: number } | { to: 'start' | 'end' } | { frames: number }

/** The keys of what stands for the film's time as a slider: the player's seek bar and the timeline's ruler */
export const SLIDER_SEEK_KEYS: Record<string, SeekKey> = {
  ArrowLeft: { by: -FILM_SEEK_STEP },
  ArrowDown: { by: -FILM_SEEK_STEP },
  ArrowRight: { by: FILM_SEEK_STEP },
  ArrowUp: { by: FILM_SEEK_STEP },
  PageDown: { by: -FILM_SEEK_LONG_STEP },
  PageUp: { by: FILM_SEEK_LONG_STEP },
  Home: { to: 'start' },
  End: { to: 'end' },
  ',': { frames: -1 },
  '.': { frames: 1 }
}

/** Goes where a key seeks to in a film of this many seconds */
export function seekWith (key: SeekKey, duration: number) {
  if ('by' in key) seekFilmBy(key.by)
  else if ('to' in key) seekFilm(key.to === 'start' ? 0 : duration)
  else stepFilm(key.frames)
}
