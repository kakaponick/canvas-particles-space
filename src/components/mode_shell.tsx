import { Suspense, lazy, useEffect, useState } from 'react'
import { Clapperboard, Orbit } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFilmStore } from '../store/film_store'
import { useFractalStore } from '../store/fractal_store'
import { useWgmStore } from '../store/wgm_store'
import { useIntroDebugStore } from '../store/intro_debug_store'
import { FILMS_PANEL_ID, FILM_PARAM } from '../lib/film_page'
import { isToggleShortcut, toggleIntroDebugger } from '../lib/intro_dock'
import { loadFilmMode, loadFilmSession, loadFractalMode, loadWgmMode, loadIntroDebugger } from '../lib/mode_chunks'

// What of the film and Mandelbrot modes and the intro debugger the page holds from the start: the toolbar's
// Films button, the drop that opens a film, the intro debugger's key, and the places they stand in. The modes
// and the dock themselves (film_mode.tsx with its player, library and session, fractal_mode.tsx,
// intro_debugger.tsx with its tracks) are chunks of their own (mode_chunks.ts), fetched in idle time once the
// page is up and mounted the first time they open, so the page's first script carries none of them

const IntroDebuggerChunk = lazy(loadIntroDebugger)
const FilmModeChunk = lazy(loadFilmMode)
const FilmNoteChunk = lazy(() => loadFilmMode().then(module => ({ default: module.FilmSettingsNote })))
const FractalModeChunk = lazy(loadFractalMode)
const WgmModeChunk = lazy(loadWgmMode)

// True from the first time `open` is, and from then on, so a mode keeps its state and its closing
function useOpenedOnce (open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}

export function FilmMode () {
  const opened = useOpenedOnce(useFilmStore(state => state.open))
  if (!opened) return null
  return <Suspense fallback={null}><FilmModeChunk /></Suspense>
}

export function FractalMode () {
  const opened = useOpenedOnce(useFractalStore(state => state.open))
  if (!opened) return null
  return <Suspense fallback={null}><FractalModeChunk /></Suspense>
}

// Over the Settings panel while it stands for the film (film_mode.tsx); the film mode is open then, so its
// chunk is already here
export function WgmMode () {
  const opened = useOpenedOnce(useWgmStore(state => state.open))
  if (!opened) return null
  return <Suspense fallback={null}><WgmModeChunk /></Suspense>
}

export function FilmSettingsNote () {
  const shown = useFilmStore(state => state.open && state.tweaking)
  if (!shown) return null
  return <Suspense fallback={null}><FilmNoteChunk /></Suspense>
}

// The intro debugger's dock. Until it first opens, Alt+Shift+D is answered here; from then on the dock answers it
export function IntroDebugger () {
  const opened = useOpenedOnce(useIntroDebugStore(state => state.open))
  useEffect(() => {
    if (opened) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isToggleShortcut(event)) return
      event.preventDefault()
      if (!event.repeat) toggleIntroDebugger()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [opened])
  if (!opened) return null
  return <Suspense fallback={null}><IntroDebuggerChunk /></Suspense>
}

// The toolbar button, the one place the mode opens and closes. While Settings stands for the film the
// films panel is not shown, so the button is not lit and brings the panel back. A leaf: opening the mode
// re-renders this button and nothing else of the toolbar
export function FilmToggle ({ className }: { className: string }) {
  const open = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const setOpen = useFilmStore(state => state.setOpen)
  const setTweaking = useFilmStore(state => state.setTweaking)
  const shown = open && !tweaking
  return (
    <Button
      variant="outline"
      size="icon"
      data-films-toggle=""
      aria-label="Films"
      aria-expanded={shown}
      aria-controls={shown ? FILMS_PANEL_ID : undefined}
      title={shown ? 'Close films' : open ? 'Back to the films' : 'Films'}
      onClick={() => { if (open && tweaking) setTweaking(false); else setOpen(!open) }}
      className={className}
    >
      <Clapperboard aria-hidden="true" className="h-4 w-4" />
    </Button>
  )
}

export function WgmToggle ({ className }: { className: string }) {
  const open = useWgmStore(state => state.open)
  const setOpen = useWgmStore(state => state.setOpen)
  const setFractalOpen = useFractalStore(state => state.setOpen)
  const setFilmOpen = useFilmStore(state => state.setOpen)
  const toggle = () => {
    const next = !open
    if (next) { setFractalOpen(false); setFilmOpen(false) }
    setOpen(next)
  }
  return (
    <Button variant="outline" size="icon" data-wgm-toggle="" aria-label="Optical lab" aria-expanded={open}
      title={open ? 'Close optical lab' : 'Optical lab'} onClick={toggle} className={className}>
      <Orbit aria-hidden="true" className="h-4 w-4" />
    </Button>
  )
}

// A film dropped anywhere on the page opens in the mode. Always mounted, and it opens the film the
// address names when the page starts with one
export function FilmDrop () {
  const [over, setOver] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).has(FILM_PARAM)) void loadFilmSession().then(({ openFromAddress }) => openFromAddress())
    // dragenter and dragleave fire for every element crossed; the count says whether the drag is still over the page
    let depth = 0
    const carriesFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false
    const enter = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      depth++
      setOver(true)
    }
    const leave = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) setOver(false)
    }
    const overPage = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
    }
    const drop = (event: DragEvent) => {
      if (!carriesFiles(event)) return
      event.preventDefault()
      depth = 0
      setOver(false)
      const files = [...(event.dataTransfer?.files ?? [])]
      if (files.length > 0) void loadFilmSession().then(({ openFiles }) => openFiles(files))
    }
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', overPage)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', overPage)
      window.removeEventListener('drop', drop)
    }
  }, [])

  if (!over) return null
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-3 z-[80] flex items-center justify-center border-2 border-dashed border-neon-cyan bg-[rgba(10,10,15,0.96)]">
      <p className="font-orbitron text-sm tracking-[1px] text-neon-cyan">DROP TO PLAY THE FILM</p>
    </div>
  )
}
