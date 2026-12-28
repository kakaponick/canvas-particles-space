import { useMemo } from 'react'
import { create } from 'zustand'
import type { RowBack } from '../components/controls/row_back'
import { loadFilmSession } from '../lib/mode_chunks'
import { rgbToHex } from '../lib/utils'
import { useFilmStore, type FilmEntry } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { DEFAULT_PRESET_ID, activePresetOf, usePresetStore } from '../store/preset_store'
import { BACKGROUND_ROW, changesFrom, changesIn, changesOf, changesTaken, isOfFilm, settingsOfRow, shiftOf, takenFromFilm, type Changes } from '../store/setting_changes'
import { written } from '../store/setting_history'

// What was changed, as the deck counts it and puts it back: from the defaults, or, while a film is on show,
// from that film. The marks of the rows measure from the defaults in both

/** A count of what was changed (setting_changes.ts); its reader is drawn again only when the count is another */
export function useChanges (count: (changes: Changes) => number) {
  const taken = useFilmStore(takenFromFilm)
  return useParticleStore(state => count(taken === null ? changesOf(state) : changesTaken(taken)))
}

/** A count of what was changed from the preset in use, whose name the bar begins with; from the film over a film */
export function useChangesFrom (count: (changes: Changes) => number) {
  const taken = useFilmStore(takenFromFilm)
  const settings = usePresetStore(state => activePresetOf(state).settings)
  return useParticleStore(state => count(taken === null ? changesFrom(state, settings) : changesTaken(taken)))
}

/** How many rows were taken over from the film in hand: the count of the deck's Changed, where a colour of three settings is one */
export const useTakenRows = () => useFilmStore(state => changesTaken(state.changed.join()).total)

// What a film is called and what it sets are the film session's to say, whose chunk is asked for as films first open, so
// they are here before the deck stands for one and no row is drawn twice for them; null until they have come. A film is
// called here by the name it was opened under, whatever its changed copy is kept as: the settings are counted from it
interface FilmFacts {
  titleOf: (entry: FilmEntry, kept?: string | null) => string
  // The film's own value of a setting; undefined for one it moves
  ownOf: (key: string) => unknown
}
const useFilmFacts = create<{ of: FilmFacts | null }>(() => ({ of: null }))
let asked = false
useFilmStore.subscribe(({ open }) => {
  if (asked || !open) return
  asked = true
  loadFilmSession().then(
    ({ titleOf, filmOwn }) => useFilmFacts.setState({ of: { titleOf, ownOf: filmOwn } }),
    () => { asked = false }
  )
})

const filmTitle = (entry: FilmEntry | null, facts: FilmFacts | null) => (entry && facts?.titleOf(entry)) ?? 'the film'

/** The film on show, by its title; null while the deck is the scene's own */
export function useFilmTitle () {
  const entry = useFilmStore(state => state.open ? state.entry : null)
  const facts = useFilmFacts(state => state.of)
  return entry && filmTitle(entry, facts)
}

/** What the film on show is called now, its changed copy by the name it is kept under; '' until the films' chunk has come */
export function useFilmInHand () {
  const entry = useFilmStore(state => state.open ? state.entry : null)
  const kept = useFilmStore(state => state.kept)
  const facts = useFilmFacts(state => state.of)
  return (entry && facts?.titleOf(entry, kept)) ?? 'Film'
}

const NONE_SET: Changes = { total: 0, byCategory: {}, device: {}, view: 0 }

/** What useChangesFrom counts from, in words after a count, and what that sets apart from the defaults itself: nothing to say of a film */
export function useCountedFrom (): { from: string, name: string | null, sets: Changes } {
  const film = useFilmTitle()
  const preset = usePresetStore(activePresetOf)
  if (film !== null) return { from: `changed from ${film}`, name: film, sets: NONE_SET }
  if (preset.id === DEFAULT_PRESET_ID) return { from: 'not at the default', name: null, sets: NONE_SET }
  return { from: `changed from ${preset.name}`, name: preset.name, sets: changesIn(preset.settings) }
}

/** A name in the possessive: Kerr's, Breath's; a film's own values are "Breath's own" */
export const its = (name: string) => `${name}${/s$/i.test(name) ? '\'' : '\'s'}`

/** Gives rows taken over from the film back to it, as one step of the film's */
export function giveRowsBack (rows: readonly string[]) {
  void loadFilmSession().then(({ giveBackToFilm }) => giveBackToFilm(rows.flatMap(settingsOfRow)))
}

/** A row's value among these settings, as the row writes it; '' for what no line holds (the palette) */
export function rowWritten (key: string, values: Readonly<Record<string, unknown>>) {
  if (key !== BACKGROUND_ROW) return written(key, values[key])
  const [r, g, b] = settingsOfRow(key).map(channel => Number(values[channel]))
  return rgbToHex(r, g, b).toUpperCase()
}

const NO_WAY = () => {}

/**
 * A row's way back while the deck stands for a film: to the film's own value, there once the row is taken over; null for a
 * row that is no film's, and while the deck is the scene's
 */
export function useFilmBack (key: string | undefined): RowBack | null {
  const stands = useFilmStore((state) => {
    if (key === undefined || !state.open || !isOfFilm(key)) return ''
    if (settingsOfRow(key).some(setting => state.changed.includes(setting))) return 'taken'
    // On its default and on the film's own at once a row has no way back by either, and is not drawn again as the deck
    // comes to stand for the film: every row of every card stands on the page, and all of them drawn take a quarter of a second
    return shiftOf(key, useParticleStore.getState()) === null ? '' : 'own'
  })
  const entry = useFilmStore(state => stands === '' ? null : state.entry)
  // Another film, or this one changed on its timeline, may set another value
  const plan = useFilmStore(state => stands === '' ? null : state.facts)
  const facts = useFilmFacts(state => stands === '' ? null : state.of)
  return useMemo(() => {
    if (key === undefined || stands === '') return null
    const title = filmTitle(entry, facts)
    const settings = settingsOfRow(key)
    const own = Object.fromEntries(settings.map(setting => [setting, facts?.ownOf(setting)]))
    const moves = facts !== null && plan !== null && settings.some(setting => own[setting] === undefined)
    // On the film's own there is nowhere to go back to. What the film moves passes its default on the way: the row says no default for it
    if (stands === 'own') return { shown: false, to: '', onReset: NO_WAY, was: moves ? null : undefined }
    const value = facts === null || plan === null || moves ? '' : rowWritten(key, own)
    return {
      shown: true,
      to: `${its(title)} ${value || 'own'}`,
      onReset: () => giveRowsBack([key]),
      was: value === '' ? null : { name: title, value }
    }
  }, [key, stands, entry, plan, facts])
}
