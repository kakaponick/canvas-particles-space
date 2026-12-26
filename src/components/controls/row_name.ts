import { settingsCategory } from '../../lib/settings_categories'
import { categoryOf } from '../../store/setting_changes'

// Where a row stands away from its category: on the Bench, or in the Changed card
export type Away = 'bench' | 'changed'

/**
 * What a setting's row is called where it stands. In its category, its label, the group's name over it. Away from it the
 * group is gone, and two settings of one label could not be told apart: the name in full, its spoken one, on the Bench; in
 * Changed, which has the category's name over its rows, without that name said again before it
 */
export function rowName (key: string, { label, spokenName = label }: { label: string, spokenName?: string }, away?: Away) {
  if (!away) return label
  const category = away === 'changed' ? categoryOf(key) : null
  const over = category === null ? '' : `${settingsCategory(category).title} `
  return over !== '' && spokenName.startsWith(over) ? spokenName.slice(over.length) : spokenName
}
