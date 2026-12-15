import { Suspense, lazy, useEffect, useState } from 'react'
import { Clapperboard } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFilmStore } from '../store/film_store'
import { useFractalStore } from '../store/fractal_store'
import { FILMS_PANEL_ID, FILM_PARAM } from '../lib/film_page'
import { loadFilmMode, loadFilmSession, loadFractalMode } from '../lib/mode_chunks'
import { ModeLoading, Spinner } from './controls/pending'

// What of the film and Mandelbrot modes the page holds from the start: the toolbar's Films button, the drop
// that opens a film, and the places they stand in. The modes themselves (film_mode.tsx with its player,
// library and session, fractal_mode.tsx) are chunks of their own (mode_chunks.ts), fetched in idle time once
// the page is up and mounted the first time they open, so the page's first script carries none of them

const FilmModeChunk = lazy(loadFilmMode)
const FilmNoteChunk = lazy(() => loadFilmMode().then(module => ({ default: module.FilmSettingsNote })))
const FractalModeChunk = lazy(loadFractalMode)

// True from the first time `open` is, and from then on, so a mode keeps its state and its closing
function useOpenedOnce (open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}

// A mode opened before its chunk has come says so in its place (ModeLoading): the button is lit at once
export function FilmMode () {
  const open = useFilmStore(state => state.open)
  const opened = useOpenedOnce(open)
  if (!opened) return null
  return <Suspense fallback={<ModeLoading shown={open} label="Loading films" />}><FilmModeChunk /></Suspense>
}

export function FractalMode () {
  const open = useFractalStore(state => state.open)
  const opened = useOpenedOnce(open)
  if (!opened) return null
  return <Suspense fallback={<ModeLoading shown={open} label="Loading the Mandelbrot set" />}><FractalModeChunk /></Suspense>
}

// Over the Settings panel while it stands for the film (film_mode.tsx); the film mode is open then, so its
// chunk is already here
export function FilmSettingsNote () {
  const shown = useFilmStore(state => state.open && state.tweaking)
  if (!shown) return null
  return <Suspense fallback={null}><FilmNoteChunk /></Suspense>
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

// A film dropped anywhere on the page opens in the mode. Always mounted, and it opens the film the
// address names when the page starts with one. Once dropped, the frame stays, saying the film opens, until
// the session's chunk has come and taken the files (openFiles, which opens the mode and says the rest)
export function FilmDrop () {
  const [over, setOver] = useState(false)
  const [taking, setTaking] = useState(false)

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
      if (files.length === 0) return
      setTaking(true)
      void loadFilmSession()
        .then(({ openFiles }) => { void openFiles(files) })
        .finally(() => setTaking(false))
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

  if (!over && !taking) return null
  return (
    <div className="pointer-events-none fixed inset-3 z-[80] flex items-center justify-center border-2 border-dashed border-neon-cyan bg-[rgba(10,10,15,0.96)]">
      {over
        ? <p aria-hidden="true" className="font-orbitron text-sm tracking-[1px] text-neon-cyan">DROP TO PLAY THE FILM</p>
        : (
          <p className="flex items-center gap-2 font-orbitron text-sm tracking-[1px] text-neon-cyan">
            <Spinner className="h-4 w-4" />
            <span role="status">OPENING THE FILM</span>
          </p>
        )}
    </div>
  )
}
