// How long each film of films/ runs and the scenes of its reels, planned as the page is built (filmLengths in
// vite.config.ts): what the films' card (films_card.tsx) and the palette (deck/found_films.ts) say of a film nobody has
// opened. By the folder's name in lower case, as film_library.ts names a film
import { lengths, scenes } from 'virtual:film-lengths'

/** A scene of a reel: a clip by its name, and the second of the reel it starts at */
export interface FilmScene {
  name: string
  start: number
}

/** Seconds; none for a film that does not plan */
export const LENGTHS = lengths
/** None for a film, or a reel of one clip */
export const SCENES: Record<string, FilmScene[] | undefined> = scenes
