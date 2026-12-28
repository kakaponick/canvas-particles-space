import { Suspense, lazy, useEffect, useState } from 'react'
import { isTextEntry } from '@/lib/utils'
import { SAVING_HOLDS, useFilmStore } from '../store/film_store'
import { FILMS_CARD, cardShown, useWorkspace } from '../store/workspace_store'
import { opensOnFilm } from '../lib/film_page'
import { loadFilmMode, loadFilmSession } from '../lib/mode_chunks'
import { ModeLoading, Spinner } from './controls/pending'

// What of the films the page holds from the start: the drop and the paste that open one, and the place a film on show
// stands in. The stage with its player (film_mode.tsx) and the films' card (films_card.tsx) are chunks of their own
// (mode_chunks.ts), fetched in idle time once the page is up and mounted the first time each opens, so the page's first
// script carries none of them

const FilmModeChunk = lazy(loadFilmMode)

// True from the first time `open` is, and from then on, so the mode keeps its state and its closing
function useOpenedOnce (open: boolean) {
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  return opened || open
}

// A film opened before the chunk has come says so in its place (ModeLoading)
export function FilmMode () {
  const open = useFilmStore(state => state.open)
  const opened = useOpenedOnce(open)
  if (!opened) return null
  return <Suspense fallback={<ModeLoading shown={open} label="Loading the player" />}><FilmModeChunk /></Suspense>
}

// A film dropped anywhere on the page opens, and one pasted while the films' card or a film is on show; anything else
// pasted then is said to be none. Always mounted, and it opens the film the address names when the page starts with one. Once dropped, the frame stays, saying the film opens, until
// the session's chunk has come and taken the files (openFiles, which shows the film and says the rest)
export function FilmDrop () {
  const [over, setOver] = useState(false)
  const [taking, setTaking] = useState(false)
  const saving = useFilmStore(state => state.saving !== null)

  useEffect(() => {
    if (opensOnFilm()) void loadFilmSession().then(({ openFromAddress }) => openFromAddress())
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
    const paste = (event: ClipboardEvent) => {
      if (event.defaultPrevented || isTextEntry(event.target) || !event.clipboardData) return
      if (!useFilmStore.getState().open && !cardShown(useWorkspace.getState(), FILMS_CARD)) return
      const files = [...event.clipboardData.files]
      const text = event.clipboardData.getData('text/plain')
      if (files.length === 0 && text.trim() === '') return
      event.preventDefault()
      void loadFilmSession().then(({ openPasted }) => openPasted(files, text))
    }
    window.addEventListener('paste', paste)
    window.addEventListener('dragenter', enter)
    window.addEventListener('dragleave', leave)
    window.addEventListener('dragover', overPage)
    window.addEventListener('drop', drop)
    return () => {
      window.removeEventListener('paste', paste)
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('dragover', overPage)
      window.removeEventListener('drop', drop)
    }
  }, [])

  if (!over && !taking) return null
  return (
    <div className="pointer-events-none fixed inset-3 z-[80] flex items-center justify-center rounded-sm border border-dashed border-foreground bg-background/95">
      {over
        ? <p aria-hidden="true" className="font-heading text-title font-medium text-foreground">{saving ? SAVING_HOLDS : 'Drop to play the film'}</p>
        : (
          <p className="flex items-center gap-2 font-heading text-title font-medium text-foreground">
            <Spinner className="h-4 w-4" />
            <span role="status">Opening the film</span>
          </p>
        )}
    </div>
  )
}
