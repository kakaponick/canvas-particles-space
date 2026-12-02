// The chunks of the page's modes and of the intro debugger's dock, loaded the first time they open
// (mode_shell.tsx) and fetched in idle time once the page is up, so the first open does not wait for the
// network. The page's first script carries none of them

// How long after the page starts the chunks are fetched, past the opening's first seconds
const PREFETCH_DELAY_MS = 4000
const PREFETCH_IDLE_TIMEOUT_MS = 4000

export const loadFilmMode = () => import('../components/film_mode')
export const loadFractalMode = () => import('../components/fractal_mode')
export const loadWgmMode = () => import('../components/wgm_mode')
export const loadIntroDebugger = () => import('../components/controls/intro_debugger')
export const loadFilmSession = () => import('./film_session')

// Starts the wait that fetches every chunk; returns what cancels it
export function prefetchModes () {
  let idle = 0
  const fetchAll = () => {
    void loadIntroDebugger()
    void loadFilmMode()
    void loadFractalMode()
    void loadWgmMode()
  }
  const timer = window.setTimeout(() => {
    // Safari has no idle callback
    if (typeof window.requestIdleCallback === 'function') idle = window.requestIdleCallback(fetchAll, { timeout: PREFETCH_IDLE_TIMEOUT_MS })
    else fetchAll()
  }, PREFETCH_DELAY_MS)
  return () => {
    window.clearTimeout(timer)
    if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle)
  }
}
