import { useContext, type ReactNode } from 'react'
import { TextSearch } from 'lucide-react'
import { searchWords, useSettingsNav } from '../../store/settings_nav_store'
import { SettingsScopeContext } from './settings_scope'

// What the search found in a name, as one string so a row's selector compares a string and the name
// re-renders only when what it marks changes: "start-end" spans joined by commas, then "|h" when a word of
// the search is in the row's hint and nowhere in its name or the names of its category and group, so the
// row says that its hint is why it is there
function marked (query: string, text: string, hint: string, scope: string) {
  const lower = text.toLowerCase()
  const words = searchWords(query)
  const spans: [number, number][] = []
  for (const word of words) {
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
  const named = `${lower} ${scope.toLowerCase()}`
  const byHint = hint !== '' && words.some(word => !named.includes(word) && hint.toLowerCase().includes(word))
  return merged.map(([start, end]) => `${start}-${end}`).join(',') + (byHint ? '|h' : '')
}

interface SearchLabelProps {
  text: string
  // The row's hint, which the search reads but the panel does not show
  hint?: string
  // A heading over rows (a category's or a group's name), marked whether or not it sits inside a scope
  heading?: boolean
}

// A name with what the search found in it marked, so every result says why it is there: in its own name,
// in the heading of its group or category, or, by a small search mark after the name, in its hint, which
// its context menu shows. Outside the Settings panel, and in a block the search answers as a whole, the name
// as it is
export function SearchLabel ({ text, hint = '', heading = false }: SearchLabelProps) {
  const scope = useContext(SettingsScopeContext)
  const active = heading || (scope !== null && !scope.owned)
  const found = useSettingsNav(state => (active && state.query.trim() !== '' ? marked(state.query, text, hint, scope?.text ?? '') : ''))
  if (!found) return <>{text}</>
  const [spans, flag] = found.split('|')
  const parts: ReactNode[] = []
  let at = 0
  for (const span of spans ? spans.split(',') : []) {
    const [start, end] = span.split('-').map(Number)
    if (start > at) parts.push(text.slice(at, start))
    parts.push(<mark key={start} className="bg-transparent text-inherit underline decoration-[1.5px] underline-offset-2">{text.slice(start, end)}</mark>)
    at = end
  }
  if (at < text.length) parts.push(text.slice(at))
  return (
    <>
      {parts}
      {flag === 'h' && !heading && <TextSearch aria-hidden="true" data-hint-match="" className="ml-1.5 inline h-3 w-3 align-[-1px] text-ink-2" strokeWidth={2} />}
    </>
  )
}
