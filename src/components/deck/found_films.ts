import { filmNameOf } from '../../lib/film_recent'
import type { Sought } from '../../lib/word_match'
import { loadFilmLibrary, loadFilmSession } from '../../lib/mode_chunks'
import { useFilmStore } from '../../store/film_store'

// The films the palette finds (deck/bar.tsx): the library's by their titles, folders, lines and the names of their parts,
// and the ones opened here before. The library is a chunk of its own, asked for as the palette first takes the focus, so
// the page's first script carries none of it; until it has come the palette finds the rest

export interface FoundFilm {
  kind: 'film'
  // A path of films/, or the name it stands under in Recent
  path: string
  name: string
  description: string
  recent: boolean
}

type Library = Awaited<ReturnType<typeof loadFilmLibrary>>
let library: Library | null = null
let asked: Promise<void> | null = null

/** Asks for the library, once; another try after one that did not come */
export function bringFilms () {
  asked ??= loadFilmLibrary().then(
    (module) => {
      library = module
      void module.loadLibraryDetails()
    },
    () => { asked = null }
  )
}

export function soughtFilms (): Sought<FoundFilm>[] {
  const recent = useFilmStore.getState().recent.map(({ name }): Sought<FoundFilm> => ({
    item: { kind: 'film', path: name, name: filmNameOf(name), description: 'Opened here before', recent: true }, names: [filmNameOf(name)], around: 'film', lean: 0.3
  }))
  if (!library) return recent
  const { LIBRARY, libraryDetails } = library
  return [
    ...recent,
    ...LIBRARY.map(({ path, name, title, parts }): Sought<FoundFilm> => {
      const about = libraryDetails(path)?.about ?? ''
      return {
        item: { kind: 'film', path, name: title, description: about, recent: false },
        // A hand types е for ё
        names: [title, title.replace(/ё/g, 'е').replace(/Ё/g, 'Е'), name.replace(/_/g, ' ')],
        around: 'film',
        far: [about, ...parts.map(part => part.label.replace(/[/_]/g, ' '))].join(' '),
        lean: 0.35
      }
    })
  ]
}

/** Puts a found film on show; one that is in hand goes on where it was left */
export function openFound ({ path, recent }: FoundFilm) {
  void loadFilmSession().then(({ openFilm, openLibraryFilm, resumeFilm }) => {
    if (!recent) return openLibraryFilm(path)
    const { entry, kept, recent: films } = useFilmStore.getState()
    const film = films.find(({ name }) => name === path)
    if (!film || ((kept ?? entry?.name) === path && resumeFilm())) return
    return openFilm({ name: film.name, text: film.text, origin: 'file', from: film.from })
  })
}
