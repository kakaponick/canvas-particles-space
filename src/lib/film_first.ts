// What waits for the film a page opens on (?film=). The film plays in front of the page's scene, and Direct3D's compiler
// takes seconds to half a minute over each scene's programs, on the processor both share: compiled beside the film's own,
// for a picture nobody sees, the scene's held the film back by some seven seconds on a first visit, and by a second where
// the browser's cache has them all. So the scene's go to the driver once nobody watches the film: it is closed, has ended,
// or does not open. While it plays they stay out of its way, since taking a program over stops every frame on the card
// for tens of milliseconds.
import { useFilmStore } from '../store/film_store'
import { opensOnFilm } from './film_page'
import { loadFilmSession } from './mode_chunks'

/** Runs `start` once: now on a page that opens on no film, else when that film is out of the way. Returns what calls it off */
export function afterFilm (start: () => void) {
  if (!opensOnFilm()) {
    start()
    return () => {}
  }
  let waits = true
  let seen = false
  const begin = () => {
    if (!waits) return
    waits = false
    stop()
    start()
  }
  const stop = useFilmStore.subscribe(({ open, ended, status, unopened }) => {
    seen ||= open
    if ((seen && !open) || ended || status === 'failed' || unopened !== null) begin()
  })
  // The address may name no film of the library, or the mode's chunk not come
  loadFilmSession().then(({ namedInAddress }) => { if (namedInAddress() === null) begin() }, begin)
  return () => {
    waits = false
    stop()
  }
}
