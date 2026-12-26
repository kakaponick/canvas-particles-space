import { settingsCategory } from '../../lib/settings_categories'
import type { Sought } from '../../lib/word_match'
import type { Found } from '../deck/hosts'

// A setting as the lists that find one know it, its row read by hosts.ts: the palette's and the timeline's

/** Where a setting lives, its category and its group, as a line of a list says it */
export const placeOf = (row: Pick<Found, 'category' | 'group' | 'name'>) =>
  `${settingsCategory(row.category).title}${row.group && row.group !== row.name ? ` · ${row.group}` : ''}`

/** A setting to be found by its full name or the short one its row shows, by where it lives and by its hint */
export const soughtSetting = <T>(item: T, row: Found, lean = 0): Sought<T> => ({
  item,
  names: [row.name, row.label],
  around: `${settingsCategory(row.category).title} ${row.group}`,
  far: row.hint,
  // A setting of Fine Tuning after the ones that set the effect
  lean: (row.fine ? 0.5 : 0) + lean
})
