import { settingsCategory } from '../../lib/settings_categories'
import { categoryOf } from '../../store/setting_changes'

// Where a row stands away from its category: on the Bench, or in the Changed card
export type Away = 'bench' | 'changed'

/**
 * What a setting's row is called where it stands. In its category, its label, the group's name over it. Away from it the
 * group is gone, and two settings of one label could not be told apart: its spoken name, without the category's said again
 * before it, since both lists have that over their rows
 */
export function rowName (key: string, { label, spokenName = label }: { label: string, spokenName?: string }, away?: Away) {
  const category = away ? categoryOf(key) : null
  if (!away || category === null) return away ? spokenName : label
  const over = `${settingsCategory(category).title} `
  return spokenName.startsWith(over) ? spokenName.slice(over.length) : spokenName
}
