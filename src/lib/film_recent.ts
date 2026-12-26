// What Recent keeps of the films opened and changed here, how the lists of two tabs are one, and what a film there may be
// called. The rules alone: film_store.ts reads the browser's storage and writes it
import { freeName, hasName } from './preset_names'
import { isStill } from './scene_still'
import { cleanPresetName } from './simulation_presets'

/** The longest text of a film kept, in characters */
export const RECENT_LONGEST = 200_000
// Films only opened, from a file or pasted, kept to open again
const RECENT_OPENED = 6
// What all of them may come to, in characters: twelve of the longest with their pictures, and half of what a browser
// gives a site, the rest being for the settings, the presets and their pictures
const RECENT_ROOM = 2_600_000
/** The longest name of a film, in letters: a line of the panel, and well under what a disk takes */
export const FILM_NAME_LONGEST = 60

const ORIGINS = ['library', 'file', 'paste', 'scene'] as const
/** Where a film came from before it was changed here: how, and the name it had there (a library film's path in films/) */
export interface FilmSource {
  origin: typeof ORIGINS[number]
  name: string
}

/** A film opened before, under the name it is opened by. One changed here is nowhere else, so it stays while one that was only opened can go in its place */
export interface RecentFilm {
  name: string
  text: string
  changed?: boolean
  from?: FilmSource
  // How long it runs, in seconds, and a still of it (scene_still.ts)
  length?: number
  still?: string
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

// A film as the browser holds it, with what it says of itself where that can be read; null for what is no film
function filmOf (stored: unknown): RecentFilm | null {
  if (!isObject(stored) || typeof stored.name !== 'string' || typeof stored.text !== 'string') return null
  const { name, text, changed, from, length, still } = stored
  const origin = isObject(from) && typeof from.name === 'string' ? ORIGINS.find(known => known === from.origin) : undefined
  return {
    name,
    text,
    ...(changed === true ? { changed } : {}),
    ...(origin && isObject(from) ? { from: { origin, name: String(from.name) } } : {}),
    ...(typeof length === 'number' && length > 0 ? { length } : {}),
    ...(isStill(still) ? { still } : {})
  }
}

// Changed or made here, or pasted: gone from Recent it is gone, unless its user kept its file
const isNowhereElse = ({ changed, from }: RecentFilm) => changed === true || from?.origin === 'paste' || from?.origin === 'scene'

// A name counts for nothing, so a film given a longer one costs none its place
const sizeOf = ({ text, still = '' }: RecentFilm) => text.length + still.length

// The films that stay, and those that go for want of room, the first to go first: past six the oldest only opened, and
// past the room of all of them the oldest only opened, then the oldest changed
function fitted (films: readonly RecentFilm[]) {
  const stay = [...films]
  const gone: RecentFilm[] = []
  let size = stay.reduce((sum, film) => sum + sizeOf(film), 0)
  let opened = stay.filter(film => !film.changed).length
  while (opened > RECENT_OPENED || size > RECENT_ROOM) {
    const oldestOpened = stay.map(film => !film.changed).lastIndexOf(true)
    const [film] = stay.splice(oldestOpened < 0 ? stay.length - 1 : oldestOpened, 1)
    if (!film.changed) opened--
    size -= sizeOf(film)
    gone.push(film)
  }
  return { stay, gone }
}

/** The list as the browser holds it; what is no film in it is left out */
export const recentOf = (stored: unknown): RecentFilm[] =>
  Array.isArray(stored) ? fitted(stored.map(filmOf).filter(film => film !== null)).stay : []

// Two lists as one, the first list's films first and in the place of the second's by the same name
const joined = (first: readonly RecentFilm[], second: readonly RecentFilm[]) =>
  [...first, ...second.filter(film => !first.some(entry => entry.name === film.name))]

/** The browser's list, which another tab may have written since, with the films of this tab its storage has not taken (`own`): a preference written down never takes a film away */
export const recentMerged = (stored: readonly RecentFilm[], own: readonly RecentFilm[]): RecentFilm[] => fitted(joined(own, stored)).stay

/** Recent with this film first, one entry a name, and those that had to leave for it and are nowhere else. A film only opened is `refused` where the changed ones fill the room, so opening a film never costs one of them */
export function recentWith (before: readonly RecentFilm[], film: RecentFilm): { recent: RecentFilm[], left: string[], refused: boolean } {
  // The length and the picture it had stand for it until it has others, not those of another film by its name
  const known = before.find(entry => entry.name === film.name && (film.changed === true || entry.text === film.text))
  const { stay, gone } = fitted(joined([{ ...(known?.still ? { still: known.still } : {}), ...(known?.length ? { length: known.length } : {}), ...film }], before))
  if (gone.some(({ name }) => name === film.name)) return { recent: [...before], left: [], refused: true }
  return { recent: stay, left: gone.filter(isNowhereElse).map(({ name }) => name), refused: false }
}

/** Recent with a still of the film called `name`; as it was where the still would cost a film its place */
export function recentPictured (before: readonly RecentFilm[], name: string, still: string): RecentFilm[] {
  const pictured = before.map(film => film.name === name ? { ...film, still } : film)
  return fitted(pictured).gone.length === 0 ? pictured : [...before]
}

// ---- What a film is called

const KIND = /\.(json|m?js)$/i
// What Windows, and so a file sent to one, takes in no name
const NOT_IN_A_FILE = /[\\/:*?"<>|]/
// The end of a changed film's name, as it is made here and as it was before
const EDITED = /[- ]edited( \d+)?$/i

/** The name of a film from its file's, or its path's: with no folder and no kind, its letters as they stand */
export const filmNameOf = (file: string) => (file.trim().replace(/\\/g, '/').split('/').pop() ?? '').replace(KIND, '')

/** A name as it was typed, with the spaces round it and a file's kind off */
export const cleanFilmName = (typed: string) => cleanPresetName(cleanPresetName(typed).replace(KIND, ''))

/** What a changed film is called after the title of the one it was changed from, with room for a number at its end (freeName) */
export function editedName (title: string) {
  const base = [...cleanFilmName(title.replace(new RegExp(NOT_IN_A_FILE, 'g'), ' ')).replace(EDITED, '')]
  return `${base.slice(0, FILM_NAME_LONGEST - ' edited 99'.length).join('').trimEnd()} edited`
}

/**
 * The name a film comes into Recent under: its own, or the first number free where a film there that is nowhere else has
 * it. One that came so before, by its text, is the one that stands there
 */
export function nameAsItComes (recent: readonly RecentFilm[], { name, text }: Pick<RecentFilm, 'name' | 'text'>) {
  const own = filmNameOf(name)
  const kept = recent.filter(isNowhereElse)
  const same = recent.find(film => film.text === text && film.name === name) ??
    kept.find(film => film.text === text && hasName([own], filmNameOf(film.name).replace(/ \d{1,2}$/, '')))
  if (same) return same.name
  return hasName(kept.map(film => filmNameOf(film.name)), own)
    ? `${freeName(recent.map(film => filmNameOf(film.name)), own, FILM_NAME_LONGEST)}${KIND.exec(name)?.[0] ?? '.json'}`
    : name
}

/** Why a film cannot take this name; empty where it can. `taken` are the names of the others in Recent */
export function filmNameProblem (typed: string, taken: readonly string[]) {
  const name = cleanFilmName(typed)
  const letters = [...name].length
  const barred = NOT_IN_A_FILE.exec(name)
  if (name === '') return 'Type a name first'
  if (barred) return `A film's name cannot hold ${barred[0]}`
  if (letters > FILM_NAME_LONGEST) return `${FILM_NAME_LONGEST} letters at most: this has ${letters}`
  return hasName(taken, name) ? 'Another film in Recent has this name: type another' : ''
}
