import { create } from 'zustand'
import { SETTINGS_CATEGORIES } from '../lib/settings_categories'

// Where the Settings panel stands: the category on show and what is searched. A store of its own, apart from
// the particle store, so a keystroke in the search wakes the rows and not the scene's loop
interface SettingsNavState {
  // The category on show, a SettingsSection's id
  category: string
  // What the search field holds; while it holds a word, the panel shows every row it finds instead of a
  // category
  query: string
  // What the search finds, counted after the rows have answered it (SettingsPane): how many rows, and
  // the categories they are in, for the rail
  found: number
  foundIn: readonly string[]
  // How many of the rows found were found only by what they do (their hint), which their names mark
  byHint: number
  // The list of categories is open, on a narrow screen where it stands for the rail
  picking: boolean
  // The rail names every category beside its icon; folded, it shows the icons alone
  railOpen: boolean
  show: (category: string) => void
  search: (query: string) => void
  setFound: (found: number, foundIn: readonly string[], byHint: number) => void
  setPicking: (picking: boolean) => void
  toggleRail: () => void
}

const STORAGE_KEY = 'settings-category-v1'
const RAIL_KEY = 'settings-rail-open-v1'

function readRailOpen () {
  try {
    return window.localStorage.getItem(RAIL_KEY) !== 'false'
  } catch {
    return true
  }
}
export const FIRST_CATEGORY = 'black-hole'

function readCategory () {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    // A category a later version renamed or took out opens the first one
    return SETTINGS_CATEGORIES.some(category => category.id === stored) ? stored as string : FIRST_CATEGORY
  } catch {
    return FIRST_CATEGORY
  }
}

export const useSettingsNav = create<SettingsNavState>(set => ({
  category: typeof window === 'undefined' ? FIRST_CATEGORY : readCategory(),
  query: '',
  found: 0,
  foundIn: [],
  byHint: 0,
  picking: false,
  railOpen: typeof window === 'undefined' ? true : readRailOpen(),
  // Showing a category ends a search: the rail is the way out of the results as well as between categories
  show: (category) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, category)
    } catch {
      // Storage blocked: the panel opens on the first category after a reload
    }
    set({ category, query: '', picking: false })
  },
  search: (query) => set({ query }),
  setFound: (found, foundIn, byHint) => set({ found, foundIn, byHint }),
  setPicking: (picking) => set({ picking }),
  toggleRail: () => set(state => {
    try {
      window.localStorage.setItem(RAIL_KEY, String(!state.railOpen))
    } catch {
      // Storage blocked: the rail opens named after a reload
    }
    return { railOpen: !state.railOpen }
  })
}))

// The words of a search, lower case; empty while nothing is searched
export function searchWords (query: string) {
  return query.toLowerCase().split(/\s+/).filter(Boolean)
}

// A row is found when every word of the search is somewhere in its text: its name, its hint and the names
// of the category and group it is in, so "planet" finds the planet's rows and "glow ring" the ring's glow
export function rowFound (query: string, text: string) {
  const words = searchWords(query)
  if (words.length === 0) return true
  const haystack = text.toLowerCase()
  return words.every(word => haystack.includes(word))
}
