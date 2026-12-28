// The chunks of the page's modes, loaded the first time they open
// (mode_shell.tsx) and fetched in idle time once the page is up, so the first open does not wait for the
// network, and the editor of the star system's list, built in idle time too (controls/setting_system.tsx). The
// page's first script carries none of them

// How long after the page starts the chunks are fetched, past the opening's first seconds
const PREFETCH_DELAY_MS = 4000
const PREFETCH_IDLE_TIMEOUT_MS = 4000

export const loadFilmMode = () => import('../components/film_mode')
export const loadFilmsCard = () => import('../components/films_card')
// What the palette finds of the library (deck/found_films.ts)
export const loadFilmLibrary = () => import('./film_library')
export const loadFilmScenes = () => import('./film_scenes')
export const loadFilmSession = () => import('./film_session')
// The film mode's timeline: a dock of its own, fetched in idle time with the modes
export const loadFilmTimeline = () => import('../components/film_timeline')
export const loadSystemEditor = () => import('../components/system_editor')

// Runs what can wait once the page has been up a while and has nothing else to do; returns what cancels it
export function whenIdle (run: () => void) {
  let idle = 0
  const timer = window.setTimeout(() => {
    // Safari has no idle callback
    if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(run, { timeout: PREFETCH_IDLE_TIMEOUT_MS })
    else run()
  }, PREFETCH_DELAY_MS)
  return () => {
    window.clearTimeout(timer)
    if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle)
  }
}

// Starts the wait that fetches every mode's chunk; returns what cancels it
export const prefetchModes = () => whenIdle(() => {
  void loadFilmMode()
  void loadFilmsCard()
  void loadFilmTimeline()
})
