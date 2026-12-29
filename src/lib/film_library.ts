// The repository's films (films/, one folder each: films/README.md), bundled with the page for the film mode.
// - each file is a chunk of its own, fetched when opened, so a visitor who opens none downloads none
// - of meta.json the page holds title, kind, file and when the film was created, which the build reads (FILM_TIMES);
//   the rest comes when the film mode opens
// - pictures come by address
// - a file a film or a reel names (films/<film>/clips/01_down.js) is found by its path, as the film server finds it in
//   the repository

import FILM_TIMES from 'virtual:film-times'

// Twin of filmFiles (scripts/films.mjs). The narration's takes (films/voice) and the renders are not played
const TEXTS = import.meta.glob<string>([
  '/films/*.{json,js}',
  '/films/*/*.{json,js}',
  '/films/*/{clips,voices,posters}/*.{json,js}',
  '/films/*/takes/*/*.{json,js}',
  '!/films/**/meta.json',
  '!/films/voice/**',
  '!/films/out/**'
], { query: '?raw', import: 'default' })
const PICTURES = import.meta.glob<string>([
  '/films/**/*.{png,jpg,jpeg,webp,gif,avif,svg,f32}',
  '!/films/voice/**',
  '!/films/**/out/**'
], { query: '?url', import: 'default' })
// Named imports keep the rest of each meta.json out of the page; loadLibraryDetails brings the whole
const TITLES = import.meta.glob<string>('/films/*/meta.json', { eager: true, import: 'title' })
const KINDS = import.meta.glob<LibraryKind>('/films/*/meta.json', { eager: true, import: 'kind' })
const FILES = import.meta.glob<string>('/films/*/meta.json', { eager: true, import: 'film' })

export type LibraryKind = 'film' | 'reel'

// One line per sitting of work (films/README.md)
export interface MadeLine {
  model: string
  agent?: string
  at: string
  did: string
  commits?: number
  last?: string
}

// From a film's meta.json
export interface FilmDetails {
  about: string
  made: MadeLine[]
}

// A film's other playable file: a reel's clip, another voice's reel, a poster, a take
export interface LibraryPart {
  // In films/
  path: string
  // What the list shows: "clips/01_down"
  label: string
}

export interface LibraryFilm {
  // The folder's name, or a scratch film's file without extension: what the address calls it
  name: string
  title: string
  kind: LibraryKind | null
  // The path in films/ of the film's own file
  path: string
  parts: LibraryPart[]
}

// How files given beside a film are matched: "films/opening/opening.json" is opening.json
export const baseName = (path: string) => path.trim().replace(/\\/g, '/').split('/').pop()?.toLowerCase() ?? ''

// A path as the library keys it, from films/ on, in lower case: "films/opening/opening.json", "/films/opening/opening.json"
// and "opening/opening.json" are one file
const keyOf = (path: string) => path.trim().replace(/\\/g, '/').replace(/^(?:.*\/)?films\//, '').replace(/^\/+/, '').toLowerCase()

const byKey = <T>(files: Record<string, T>) => new Map(Object.entries(files).map(([path, value]) => [keyOf(path), value]))
const texts = byKey(TEXTS)
const pictures = byKey(PICTURES)

// For a film that names a part by its last name alone
function byBaseName<T> (files: Map<string, T>, name: string) {
  const base = baseName(name)
  const found = [...files.keys()].filter(key => baseName(key) === base)
  return found.length === 1 ? found[0] : null
}

const withoutExtension = (path: string) => path.replace(/\.(json|js)$/i, '')

// The folder a meta.json path is of: "dead_stars", "fourth_dimension/takes/b"
const folderOf = (path: string) => keyOf(path).replace(/\/meta\.json$/, '')
const byFolder = <T>(files: Record<string, T>) => new Map(Object.entries(files).map(([path, value]) => [folderOf(path), value]))
const titles = byFolder(TITLES)
const kinds = byFolder(KINDS)
const folderNames = [...byFolder(FILES).keys()]
// A folder's own file, by the folder's name
const entries = new Map(Object.entries(FILES).map(([path, file]) => [folderOf(path), `${folderOf(path)}/${file}`.toLowerCase()]))

// Where a title files on the shelf: "The Fourth Dimension" under F, "A reel" under R
export const shelfKey = (title: string) => title.replace(/^(?:the|an?)\s+/i, '').toLowerCase()

function libraryFilms (): LibraryFilm[] {
  const films: LibraryFilm[] = folderNames.map(folder => {
    const own = entries.get(folder) ?? ''
    const parts = [...texts.keys()]
      .filter(key => key.startsWith(`${folder}/`) && key !== own)
      .map(key => ({ path: key, label: withoutExtension(key.slice(folder.length + 1)) }))
    return { name: folder, title: titles.get(folder) ?? folder, kind: kinds.get(folder) ?? null, path: own, parts }
  })
  for (const key of texts.keys()) {
    if (key.includes('/')) continue
    films.push({ name: withoutExtension(key), title: key, kind: null, path: key, parts: [] })
  }
  // FILM_TIMES: a folder's meta.json "created", a scratch film's file date
  const time = (film: LibraryFilm) => (film.path.includes('/') ? FILM_TIMES.films[film.name] : FILM_TIMES.scratch[film.path]) ?? -Infinity
  return films.sort((a, b) => (time(b) - time(a) || 0) ||
    shelfKey(a.title).localeCompare(shelfKey(b.title)) || a.name.localeCompare(b.name))
}

interface MetaRead {
  about?: unknown
  made?: unknown
}

// Every meta.json by folder; null until their chunk has come
let metas: Map<string, MetaRead> | null = null
let metasComing: Promise<void> | null = null

// Brings every meta.json; the film mode calls it as it opens, so a chosen film's card has its line and its makers
export function loadLibraryDetails () {
  metasComing ??= import('./film_library_details').then(({ META_TEXTS }) => {
    metas = new Map()
    for (const [path, text] of Object.entries(META_TEXTS)) {
      try {
        metas.set(folderOf(path), JSON.parse(text) as MetaRead)
      } catch {
        // A meta.json that is not JSON tells nothing; films.mjs check names it
      }
    }
  })
  return metasComing
}

// Once loadLibraryDetails has come: a film with no line has none, not one still coming
export const libraryDetailsCame = () => metas !== null

// About and makers of the film a path in films/ is of, a take's own makers for a take's file; null for a loose file or
// before loadLibraryDetails
export function libraryDetails (path: string): FilmDetails | null {
  const key = keyOf(path)
  if (!metas || !key.includes('/')) return null
  const folder = key.split('/')[0]
  const take = /^[^/]+\/takes\/([^/]+)\//.exec(key)?.[1]
  const own = metas.get(folder)
  if (!own) return null
  const made = ((take ? metas.get(`${folder}/takes/${take}`) : null) ?? own).made
  return {
    about: typeof own.about === 'string' ? own.about : '',
    made: Array.isArray(made) ? made.filter((line): line is MadeLine => typeof line?.model === 'string') : []
  }
}

export const LIBRARY: readonly LibraryFilm[] = libraryFilms()

// `name`: a path ("films/opening/opening.json", "opening/opening"), a film's folder ("opening") or a file's last name
// only one file has; null when none
export function resolveLibraryFilm (name: string): string | null {
  const key = keyOf(name).replace(/\/+$/, '')
  if (key === '') return null
  for (const candidate of [key, `${key}.js`, `${key}.json`]) if (texts.has(candidate)) return candidate
  const own = entries.get(key)
  if (own && texts.has(own)) return own
  return byBaseName(texts, key)
}

export function libraryFilmOf (path: string): LibraryFilm | null {
  const key = keyOf(path)
  if (!key.includes('/')) return null
  const folder = key.split('/')[0]
  return LIBRARY.find(film => film.name === folder) ?? null
}

export function addressName (path: string) {
  const key = keyOf(path)
  const folder = key.split('/')[0]
  return entries.get(folder) === key ? folder : withoutExtension(key)
}

export async function libraryText (name: string): Promise<string | null> {
  const key = resolveLibraryFilm(name)
  const load = key ? texts.get(key) : undefined
  return load ? await load() : null
}

// The address of a picture in the library, or null
export async function libraryPicture (name: string): Promise<string | null> {
  const key = keyOf(name)
  const load = pictures.get(key) ?? pictures.get(byBaseName(pictures, key) ?? '')
  return load ? await load() : null
}
