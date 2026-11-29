import { createContext, useContext } from 'react'
import { rowFound, useSettingsNav } from '../../store/settings_nav_store'

// Where a row of the Settings panel sits, for the search: the names of its category and group, which a
// search finds it by along with its own name. Outside the panel (the intro debugger's sliders) there is no
// scope, and a row is never hidden. Inside a block the search answers as a whole (SettingsSearchable), the
// block's rows leave it to the block
export interface SettingsScope {
  text: string
  owned: boolean
}

export const SettingsScopeContext = createContext<SettingsScope | null>(null)

// Whether the search leaves a row on show. Each row asks the store for this one answer, so a keystroke
// re-renders only the rows it hides or brings back
export function useRowFound (label: string, hint = '') {
  const scope = useContext(SettingsScopeContext)
  const text = scope && !scope.owned ? `${scope.text} ${label} ${hint}` : null
  return useSettingsNav(state => text === null || rowFound(state.query, text))
}

// The attributes a row carries for the search: the mark the panel counts it by and hides empty groups by
// (index.css), and the hidden attribute while the search passes it over. Outside the panel, nothing
export function useRowSearch (label: string, hint = '') {
  const scope = useContext(SettingsScopeContext)
  const found = useRowFound(label, hint)
  if (!scope || scope.owned) return {}
  return { 'data-setting-row': '', hidden: !found }
}
