import type { SimulationSwitchKey } from '../../lib/simulation_specs'
import { categoryOf } from '../../store/setting_changes'
import { useWorkspace } from '../../store/workspace_store'

// Where each category's rows live. Every category is built once, with the page, into an element of its own
// that stands in no document until a card shows it: a card takes the element in and gives it back, so opening
// a category builds nothing while the scene runs, and its rows keep their state wherever the card goes
const hosts = new Map<string, HTMLDivElement>()

export function hostOf (id: string) {
  let host = hosts.get(id)
  if (!host) {
    host = document.createElement('div')
    host.dataset.categoryHost = id
    hosts.set(id, host)
  }
  return host
}

// The switch a category is turned on and off by, as its section names it (settings_body.tsx), for the bar's
// menus, which show it beside the category's name
const switches = new Map<string, SimulationSwitchKey>()

export function noteSwitch (id: string, field: SimulationSwitchKey | undefined) {
  if (field) switches.set(id, field)
}

export const switchOf = (id: string) => switches.get(id)

// A setting the palette can find: its row as its category shows it
export interface Found {
  key: string
  name: string
  hint: string
  group: string
  category: string
}

let index: Found[] | null = null

// Every row of every category, read off the rows themselves once they stand: the name a row shows, its hint
// and the group it is in have no other home than the row
export function settingIndex () {
  if (index) return index
  const found: Found[] = []
  for (const [category, host] of hosts) {
    host.querySelectorAll<HTMLElement>('[data-setting-key]').forEach((row) => {
      const key = row.dataset.settingKey
      if (!key || row.dataset.headSwitch !== undefined) return
      // A setting that is a block of rows (SettingsBlock) says its name and its hint itself
      const block = row.dataset.blockName
      const control = block === undefined ? row.querySelector('[role="slider"], [role="switch"], input, textarea') : null
      const name = block ?? row.dataset.hintLabel ?? control?.getAttribute('aria-label') ?? row.querySelector('[data-row-name]')?.textContent ?? ''
      if (!name) return
      const group = row.closest('[data-settings-group]')?.querySelector('[data-group-name]')?.textContent ?? ''
      found.push({ key, name: name.trim(), hint: row.dataset.blockHint ?? row.dataset.hint ?? '', group: group.trim(), category })
    })
  }
  // Kept only once the categories are built, so a search asked before them finds them later
  if (found.length > 0) index = found
  return found
}

// A setting's name as its row says it; a category's own switch is named by its category
export function nameOfSetting (key: string) {
  const row = settingIndex().find(found => found.key === key)
  if (row) return row.name
  const category = categoryOf(key)
  const head = category ? hostOf(category).querySelector<HTMLElement>(`[data-head-switch][data-setting-key="${CSS.escape(key)}"]`) : null
  return head?.dataset.hintLabel ?? key
}

// Shows a setting's row in its category's card: the card opened if it is not, the groups round the row
// unfolded, the row brought into view and its control given the focus, so the arrows move it at once
export function revealSetting (key: string, x?: number) {
  const category = categoryOf(key)
  if (!category) return
  useWorkspace.getState().show(category, x)
  // Once the card has taken the category in
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const row = hostOf(category).querySelector<HTMLElement>(`[data-setting-key="${CSS.escape(key)}"]`)
    if (!row) return
    const { folded, toggleFold } = useWorkspace.getState()
    for (let group = row.closest<HTMLElement>('[data-fold-path]'); group; group = group.parentElement?.closest<HTMLElement>('[data-fold-path]') ?? null) {
      const path = group.dataset.foldPath
      if (path && folded.includes(path)) toggleFold(path)
    }
    requestAnimationFrame(() => {
      row.scrollIntoView({ block: 'center' })
      row.querySelector<HTMLElement>('[role="slider"], [role="switch"], input, textarea, button:not([tabindex="-1"])')?.focus({ preventScroll: true })
      row.dataset.shown = ''
      window.setTimeout(() => { delete row.dataset.shown }, 1600)
    })
  }))
}
