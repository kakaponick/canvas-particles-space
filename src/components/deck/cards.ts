import { Bookmark, CircleHelp, Clapperboard, ListRestart, Sparkle, Repeat, type LucideIcon } from 'lucide-react'
import { SETTINGS_CATEGORIES } from '../../lib/settings_categories'
import { BENCH_CARD, CHANGED_CARD, COARSE, CONTROLS_CARD, FILMS_CARD, INTRO_CARD, MOTION_CARD, isListCard, type CardId } from '../../store/workspace_store'

// What each card of the deck is: its name, its icon, and whether it holds a category's rows; and whether what
// it holds stands in columns, as a category's rows and the controls do

export interface Sort {
  title: string
  icon: LucideIcon
  category: boolean
  columns: boolean
}

/** The card of controls by what it lists for this hand, wherever it is named */
export const CONTROLS_TITLE = COARSE ? 'Touch gestures' : 'Mouse and keys'

export const MOTION_TITLE = 'Camera Motion'
export const INTRO_TITLE = 'Intro'

export function sortOf (id: CardId): Sort {
  if (id === CHANGED_CARD) return { title: 'Changed', icon: ListRestart, category: false, columns: false }
  if (id === BENCH_CARD) return { title: 'Bench', icon: Bookmark, category: false, columns: false }
  if (id === CONTROLS_CARD) return { title: CONTROLS_TITLE, icon: CircleHelp, category: false, columns: true }
  if (id === FILMS_CARD) return { title: 'Films', icon: Clapperboard, category: false, columns: false }
  if (id === MOTION_CARD) return { title: MOTION_TITLE, icon: Repeat, category: false, columns: false }
  if (id === INTRO_CARD) return { title: INTRO_TITLE, icon: Sparkle, category: false, columns: false }
  const category = SETTINGS_CATEGORIES.find(entry => entry.id === id)
  return { title: category?.title ?? id, icon: category?.icon ?? Bookmark, category: true, columns: true }
}

// A card a stored deck names that this version still has
export const isCard = (id: CardId) => isListCard(id) || SETTINGS_CATEGORIES.some(entry => entry.id === id)
