import { Suspense, lazy, useEffect, useState } from 'react'
import { Clapperboard } from 'lucide-react'
import { SAVING_HOLDS, useFilmStore } from '../store/film_store'
import { FILMS_PANEL_ID, FILM_PARAM } from '../lib/film_page'
import { loadFilmMode, loadFilmSession } from '../lib/mode_chunks'
import { ModeLoading, Spinner } from './controls/pending'

// What of the film mode the page holds from the start: the toolbar's Films button, the drop that opens a
// film, and the place the mode stands in. The mode itself (film_mode.tsx with its player, library and
// session) is a chunk of its own (mode_chunks.ts), fetched in idle time once the page is up and mounted the
// first time it opens, so the page's first script carries none of it

const FilmModeChunk = lazy(loadFilmMode)
const FilmNoteChunk = lazy(() => loadFilmMode().then(module => ({ default: module.FilmSettingsNote })))

// True from the first time `open` is, and from then on, so the mode keeps its state and its closing
function useOpenedOnce (open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}

// The mode opened before its chunk has come says so in its place (ModeLoading): the button is lit at once
export function FilmMode () {
  const open = useFilmStore(state => state.open)
  const opened = useOpenedOnce(open)
  if (!opened) return null
  return <Suspense fallback={<ModeLoading shown={open} label="Loading films" />}><FilmModeChunk /></Suspense>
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
export function FilmToggle ({ className, named = false }: { className: string, named?: boolean }) {
  const open = useFilmStore(state => state.open)
  const tweaking = useFilmStore(state => state.tweaking)
  const setOpen = useFilmStore(state => state.setOpen)
  const setTweaking = useFilmStore(state => state.setTweaking)
  const shown = open && !tweaking
  return (
    <button
      type="button"
      data-films-toggle=""
      data-roving=""
      tabIndex={-1}
      // Its name is what a press does now, as its title says it
      aria-label={shown ? 'Close films' : open ? 'Back to the films' : 'Films'}
      aria-expanded={shown}
      aria-controls={shown ? FILMS_PANEL_ID : undefined}
      title={shown ? 'Close films, back to the scene' : open ? 'Back to the films' : 'Films'}
      onClick={() => { if (open && tweaking) setTweaking(false); else setOpen(!open) }}
      className={className}
    >
      <Clapperboard aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      {/* With the films on show it is the way back to the scene, and says so in words */}
      {(named || shown) && <span className="max-md:hidden">{shown ? 'Close films' : 'Films'}</span>}
    </button>
  )
}

// A film dropped anywhere on the page opens in the mode. Always mounted, and it opens the film the
// address names when the page starts with one. Once dropped, the frame stays, saying the film opens, until
// the session's chunk has come and taken the files (openFiles, which opens the mode and says the rest)
export function FilmDrop () {
  const [over, setOver] = useState(false)
  const [taking, setTaking] = useState(false)
  const saving = useFilmStore(state => state.saving !== null)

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
      // A drop over a video being saved is refused there, with the reason
      setTaking(useFilmStore.getState().saving === null)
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
    <div className="pointer-events-none fixed inset-3 z-[80] flex items-center justify-center rounded-sm border border-dashed border-ink bg-carbon/95">
      {over
        ? <p aria-hidden="true" className="text-title font-semibold text-ink">{saving ? SAVING_HOLDS : 'Drop to play the film'}</p>
        : (
          <p className="flex items-center gap-2 text-title font-semibold text-ink">
            <Spinner className="h-4 w-4" />
            <span role="status">Opening the film</span>
          </p>
        )}
    </div>
  )
}
