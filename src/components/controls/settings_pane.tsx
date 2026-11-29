import { forwardRef, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { Search, TextSearch, X } from 'lucide-react'
import { useSettingsNav } from '../../store/settings_nav_store'
import { SETTINGS_PANE_WIDTH } from '../../lib/settings_width'

export const SETTINGS_PANE_ID = 'settings-pane'

// What the search found, counted from the rows themselves once they have answered it: the rows on show and
// the categories they lie in, for the rail and the count beside the field
function countFound (pane: HTMLElement) {
  const rows = pane.querySelectorAll<HTMLElement>('[data-setting-row]:not([hidden])')
  const categories = new Set<string>()
  rows.forEach(row => {
    const category = row.closest<HTMLElement>('[data-settings-category]')?.dataset.settingsCategory
    if (category) categories.add(category)
  })
  return { found: rows.length, foundIn: [...categories], byHint: pane.querySelectorAll('[data-setting-row]:not([hidden]) [data-hint-match]').length }
}

// The scrolling side of the panel: one category, or while the field holds a search, every row it finds
// under the names of their categories. Each category keeps its own place in the scroll, so going back to one
// finds it where it was left, and the results start at their top
export function SettingsPane ({ children }: { children: ReactNode }) {
  const paneRef = useRef<HTMLDivElement>(null)
  const searching = useSettingsNav(state => state.query.trim() !== '')

  useEffect(() => {
    const places = new Map<string, number>()
    let frame = 0
    const unsubscribe = useSettingsNav.subscribe((state, before) => {
      const pane = paneRef.current
      if (!pane) return
      const wasSearching = before.query.trim() !== ''
      const isSearching = state.query.trim() !== ''
      if (!wasSearching) places.set(before.category, pane.scrollTop)
      if (isSearching && state.query !== before.query) {
        // The rows answer the search as they render; they are counted once they have
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          const { found, foundIn, byHint } = countFound(pane)
          useSettingsNav.getState().setFound(found, foundIn, byHint)
        })
      }
      if (isSearching && !wasSearching) pane.scrollTop = 0
      if (!isSearching && (wasSearching || state.category !== before.category)) {
        pane.scrollTop = places.get(state.category) ?? 0
      }
    })
    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
    }
  }, [])

  // While the narrow screen's list of categories covers the pane, the pane is out of reach, so Tab stays in
  // the list instead of landing on rows hidden under it
  useEffect(() => {
    const follow = (picking: boolean) => { if (paneRef.current) paneRef.current.inert = picking }
    follow(useSettingsNav.getState().picking)
    return useSettingsNav.subscribe((state, before) => { if (state.picking !== before.picking) follow(state.picking) })
  }, [])

  return (
    <div
      ref={paneRef}
      id={SETTINGS_PANE_ID}
      data-settings-searching={searching ? '' : undefined}
      // As wide as its widest row (settings_width.ts) beside the rail; the whole sheet on a narrow screen. The
      // scroll padding keeps a row reached by Shift+Tab clear of the bars stuck over the rows: the category's
      // and Fine Tuning's
      style={{ '--pane-width': SETTINGS_PANE_WIDTH } as CSSProperties}
      className="relative min-h-0 min-w-0 scroll-pt-20 overflow-y-auto overscroll-contain bg-bg-dark md:w-[var(--pane-width)] md:shrink max-md:flex-1"
    >
      {searching && <SearchSummary />}
      {children}
      <SearchEmpty />
    </div>
  )
}

// How much the search found, over its results; the rail dims the categories it found nothing in
function SearchSummary () {
  const found = useSettingsNav(state => state.found)
  const places = useSettingsNav(state => state.foundIn.length)
  const byHint = useSettingsNav(state => state.byHint)
  if (found === 0) return null
  return (
    <p className="border-b border-neon-cyan/15 px-6 py-2 font-mono text-[0.6875rem] leading-4 text-text-light/70">
      {found} found in {places} {places === 1 ? 'category' : 'categories'}
      {/* What the mark after a name means, where any row carries it */}
      {byHint > 0 && (
        <>
          {' · '}
          <TextSearch aria-hidden="true" className="inline h-3 w-3 align-[-1px] text-neon-cyan/80" strokeWidth={2} />
          {` ${byHint} by what ${byHint === 1 ? 'it does' : 'they do'}`}
        </>
      )}
    </p>
  )
}

// Said when the search finds nothing; shown by index.css only then, since the rows answer it themselves
function SearchEmpty () {
  const query = useSettingsNav(state => state.query.trim())
  return (
    <div data-settings-empty="" className="hidden px-6 py-10 text-center font-mono text-xs leading-5 text-text-light/80">
      <p>No setting matches <span className="text-neon-cyan">“{query}”</span>.</p>
      <p className="mt-2 text-text-light/70">Search by a name or what it does, such as glow, spin or trail.</p>
    </div>
  )
}

// Rows the keyboard can land on in the results, in order
const ROW_CONTROL = '[data-setting-row]:not([hidden]) :is([role="slider"], [role="switch"], input, textarea, button)'

// The search over every setting, in the panel's header: it finds a row by its name, what it does, and the
// names of its category and group. Escape empties it, and empty, leaves it; Enter or Down goes to the first
// row found
export const SettingsSearch = forwardRef<HTMLInputElement>(function SettingsSearch (_, ref) {
  const query = useSettingsNav(state => state.query)
  const found = useSettingsNav(state => state.found)
  const search = useSettingsNav(state => state.search)
  const searching = query.trim() !== ''

  return (
    <div role="search" className="relative min-w-0 flex-1">
      <Search aria-hidden="true" className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-text-light/70" />
      <input
        ref={ref}
        type="search"
        value={query}
        placeholder="Find a setting"
        aria-label="Find a setting"
        aria-controls={SETTINGS_PANE_ID}
        aria-keyshortcuts="/"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="search"
        onChange={(event) => search(event.target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return
          if (event.key === 'Escape') {
            event.preventDefault()
            if (query !== '') search('')
            else event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus()
          } else if ((event.key === 'Enter' || event.key === 'ArrowDown') && searching) {
            const first = document.getElementById(SETTINGS_PANE_ID)?.querySelector<HTMLElement>(ROW_CONTROL)
            if (first) {
              event.preventDefault()
              first.focus()
            }
          }
        }}
        className="h-8 w-full border border-transparent bg-text-light/[0.06] pl-7 pr-9 max-md:h-11 max-md:pr-12 font-mono text-xs text-text-light [outline:none] transition-colors duration-150
          placeholder:text-text-light/60 hover:bg-text-light/[0.09] focus-visible:border-neon-cyan
          [&::-webkit-search-cancel-button]:appearance-none"
      />
      <div className="absolute inset-y-0 right-1 flex items-center gap-1">
        {searching
          ? (
            <>
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => search('')}
                className="flex h-6 w-6 items-center justify-center text-text-light/70 max-md:h-11 max-md:w-11 transition-colors duration-150 hover:text-neon-cyan
                  focus-visible:outline focus-visible:outline-1 focus-visible:outline-neon-cyan"
              >
                <X aria-hidden="true" className="h-3.5 w-3.5" />
              </button>
            </>
          )
          : <kbd aria-hidden="true" className="mr-1 max-md:hidden border border-text-light/30 px-1 font-mono text-[0.625rem] leading-4 text-text-light/70">/</kbd>}
      </div>
      <SearchStatus searching={searching} found={found} />
    </div>
  )
})

// The count for screen readers, said a moment after typing stops rather than at every key
function SearchStatus ({ searching, found }: { searching: boolean, found: number }) {
  const statusRef = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const status = statusRef.current
    if (!status) return
    const timer = window.setTimeout(() => {
      status.textContent = searching ? (found === 0 ? 'No setting found' : `${found} ${found === 1 ? 'setting' : 'settings'} found`) : ''
    }, 500)
    return () => window.clearTimeout(timer)
  }, [searching, found])
  return <p ref={statusRef} id="settings-search-status" role="status" className="sr-only" />
}
