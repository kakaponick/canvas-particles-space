import { Bookmark, ListRestart, type LucideIcon } from 'lucide-react'
import { SETTINGS_CATEGORIES } from '../../lib/settings_categories'
import { BENCH_CARD, CHANGED_CARD, type CardId } from '../../store/workspace_store'

// What each card of the deck is: its name, its icon, and whether it holds a category's rows, which stand in
// columns, or a list, which is one

export interface Sort {
  title: string
  icon: LucideIcon
  category: boolean
}

export function sortOf (id: CardId): Sort {
  if (id === CHANGED_CARD) return { title: 'Changed', icon: ListRestart, category: false }
  if (id === BENCH_CARD) return { title: 'Bench', icon: Bookmark, category: false }
  const category = SETTINGS_CATEGORIES.find(entry => entry.id === id)
  return { title: category?.title ?? id, icon: category?.icon ?? Bookmark, category: true }
}

// A card a stored deck names that this version still has
export const isCard = (id: CardId) => id === CHANGED_CARD || id === BENCH_CARD || SETTINGS_CATEGORIES.some(entry => entry.id === id)
