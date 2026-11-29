import { useContext, type ReactNode } from 'react'
import { searchWords, useSettingsNav } from '../../store/settings_nav_store'
import { SettingsScopeContext } from './settings_scope'

// Where the words of a search fall in a row's name, as "start-end" spans joined by commas, so the row's
// selector compares a string and its name re-renders only when what it marks changes
function marked (query: string, text: string) {
  const lower = text.toLowerCase()
  const spans: [number, number][] = []
  for (const word of searchWords(query)) {
    const start = lower.indexOf(word)
    if (start >= 0) spans.push([start, start + word.length])
  }
  spans.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const span of spans) {
    const last = merged[merged.length - 1]
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1])
    else merged.push(span)
  }
  return merged.map(([start, end]) => `${start}-${end}`).join(',')
}

// A row's name with what the search found in it marked, so a result says why it is there. Outside the
// Settings panel, and in a block the search answers as a whole, the name as it is
export function SearchLabel ({ text }: { text: string }) {
  const scope = useContext(SettingsScopeContext)
  const spans = useSettingsNav(state => (scope && !scope.owned ? marked(state.query, text) : ''))
  if (!spans) return <>{text}</>
  const parts: ReactNode[] = []
  let at = 0
  for (const span of spans.split(',')) {
    const [start, end] = span.split('-').map(Number)
    if (start > at) parts.push(text.slice(at, start))
    parts.push(<mark key={start} className="bg-neon-cyan/30 text-text-light">{text.slice(start, end)}</mark>)
    at = end
  }
  if (at < text.length) parts.push(text.slice(at))
  return <>{parts}</>
}
