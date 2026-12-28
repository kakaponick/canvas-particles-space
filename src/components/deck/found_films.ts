import { filmNameOf } from '../../lib/film_recent'
import type { Sought } from '../../lib/word_match'
import { loadFilmLibrary, loadFilmScenes, loadFilmSession } from '../../lib/mode_chunks'
import { useFilmStore } from '../../store/film_store'

// The films the palette finds (deck/bar.tsx): the library's by their titles, folders, lines and the names of their parts,
// the scenes of its reels by theirs, and the ones opened here before. The library is a chunk of its own, asked for as the palette first takes the focus, so
// the page's first script carries none of it; until it has come the palette finds the rest

export interface FoundFilm {
  kind: 'film'
  // A path of films/, or the name it stands under in Recent
  path: string
  name: string
  description: string
  recent: boolean
  // A scene of the reel at `path`: the second it starts at, and the reel's title
  scene?: { start: number, of: string }
}

type Library = Awaited<ReturnType<typeof loadFilmLibrary>>
let library: Library | null = null
let scenes: Awaited<ReturnType<typeof loadFilmScenes>>['SCENES'] = {}
let asked: Promise<void> | null = null

/** Asks for the library, once; another try after one that did not come */
export function bringFilms () {
  asked ??= Promise.all([loadFilmLibrary(), loadFilmScenes()]).then(
    ([module, { SCENES }]) => {
      library = module
      scenes = SCENES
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
    }),
    // By its own name first, and by its reel's
    ...LIBRARY.flatMap(({ path, name, title }) => (scenes[name] ?? []).map((scene): Sought<FoundFilm> => ({
      item: { kind: 'film', path, name: scene.name, description: `Scene of ${title}`, recent: false, scene: { start: scene.start, of: title } },
      names: [scene.name, scene.name.replace(/ё/g, 'е').replace(/Ё/g, 'Е')],
      around: `scene ${title}`,
      lean: 0.45
    })))
  ]
}

/** Puts a found film on show, a scene at its second; one that is in hand goes on where it was left */
export function openFound ({ path, recent, scene }: FoundFilm) {
  void loadFilmSession().then(({ openFilm, openLibraryFilm, openLibraryScene, resumeFilm }) => {
    if (scene) return openLibraryScene(path, scene.start)
    if (!recent) return openLibraryFilm(path)
    const { entry, kept, recent: films } = useFilmStore.getState()
    const film = films.find(({ name }) => name === path)
    if (!film || ((kept ?? entry?.name) === path && resumeFilm())) return
    return openFilm({ name: film.name, text: film.text, origin: 'file', from: film.from })
  })
}
