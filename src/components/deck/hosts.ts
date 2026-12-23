import { readGate } from '../../lib/simulation_specs'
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

// A browser builds what it draws a kind of content with the first time it meets the kind, and Chrome builds
// it again the first time it draws a change of a part of what stands (a trace of the page: a pipeline for a
// plain rectangle inside the changed part's bounds, and one for text there, 0.13 and 0.03 s in the browser's
// graphics process, which the scene's frames wait for). In a profile that had never drawn the deck the first
// search held the frames up for 0.1 to 0.16 s, once (a fresh headless Chrome, 1440 wide). So a few lines as
// the search writes them are drawn once as the page loads, too faint to see, and their ground changed twice:
// the browser pays before the scene is handed over, and the first search costs 0.01 to 0.03 s
const DRAWN_CHANGED_EVERY_MS = 700
const DRAWN_CHANGES = 2
// What the search's list is made of: a line it stands on, a mark under what was typed, a value, a place
const SEARCH_LINES = '<div class="flex h-7 items-center gap-3 bg-ink px-3 text-label text-carbon"><span class="min-w-0 flex-1 truncate"><span class="underline decoration-[1.5px] underline-offset-2">Sp</span>in</span><span class="font-mono text-data tabular-nums">0.000</span><span class="text-micro">Black Hole</span></div>' +
  '<div class="flex h-7 items-center gap-3 px-3 text-label text-ink"><span class="min-w-0 flex-1 truncate"><span class="underline decoration-[1.5px] underline-offset-2">Sp</span>ace Grid</span><span class="text-micro text-ink-2">Category</span></div>'
export function drawChangeOnce () {
  // A deck that opens with its cards draws and changes them itself
  if (document.querySelector('[data-card]')) return
  const box = document.createElement('div')
  box.setAttribute('aria-hidden', 'true')
  box.inert = true
  // On a list's ground and in its scrolling, over all the page holds, the opening's ground too: what stands
  // under another thing is not drawn at all
  box.className = 'scroll-quiet border border-rule-strong bg-surface'
  box.style.cssText = 'position:fixed;left:0;top:var(--bar);width:19rem;max-height:60vh;overflow-y:auto;opacity:0.004;pointer-events:none;z-index:99'
  box.innerHTML = SEARCH_LINES
  document.body.appendChild(box)
  // The ground of its lines is what changes: a part of what was drawn, which the browser draws again as a
  // change (a change of the whole it would draw as new)
  let changes = 0
  const change = () => {
    if (changes < DRAWN_CHANGES) {
      (box.firstElementChild as HTMLElement).style.backgroundColor = changes % 2 === 0 ? 'rgb(255 255 255 / 0.98)' : ''
      changes++
      window.setTimeout(change, DRAWN_CHANGED_EVERY_MS)
    } else box.remove()
  }
  window.setTimeout(change, DRAWN_CHANGED_EVERY_MS)
}

// A group that goes on at the top of the next column (index.css, .pane-columns) says its name there again:
// the first of its rows in that column is marked with the name, which the stylesheet writes over it, and
// the column is made to break there, so the mark stays on the row it was measured for. Read off the rows as
// they are laid out, when a card's columns, its folds or its rows change; a pass to each break of columns.
// In a pass every row is read before any is marked, so a pass lays the card out once: a mark moves the
// columns' breaks, and a row read after one lays it out again.
// What the breaks follow from is read off no layout: the card's columns, the text's size, the rows that
// stand, the groups folded away. While that stands as it did when the rows were last marked (the host keeps
// its marks while no card shows it), they are right as they are and nothing is read: the card comes back
// with the one layout its drawing takes
const CONTINUED_PASSES = 3
const standsAs = (host: HTMLElement, columns: number) => [
  columns,
  getComputedStyle(document.documentElement).fontSize,
  host.querySelectorAll('.row').length,
  ...[...host.querySelectorAll<HTMLElement>('[data-folded]')].map(group => group.dataset.foldPath)
].join('|')
export function markContinued (host: HTMLElement, columns: number) {
  const stands = standsAs(host, columns)
  if (host.dataset.continuedFor === stands) return
  host.dataset.continuedFor = stands
  host.querySelectorAll<HTMLElement>('[data-continued]').forEach((row) => { delete row.dataset.continued })
  // One column has no next one
  if (columns < 2) return
  const groups: { name: string, rows: HTMLElement[] }[] = []
  host.querySelectorAll<HTMLElement>('[data-settings-group]').forEach((group) => {
    const name = group.querySelector(':scope > [data-group-head] [data-group-name]')?.textContent?.trim()
    // Its own rows, the ones a column never cuts (.row), wherever in the group they stand; a group inside
    // it names its own
    const rows = [...(group.querySelector(':scope > [data-group-rows]')?.querySelectorAll<HTMLElement>('.row') ?? [])]
      .filter(row => row.closest('[data-settings-group]') === group)
    if (name && rows.length >= 2) groups.push({ name, rows })
  })
  for (let pass = 0; pass < CONTINUED_PASSES; pass++) {
    const lefts = groups.map(group => group.rows.map(row => row.getBoundingClientRect().left))
    let marked = false
    groups.forEach(({ name, rows }, at) => {
      let column = lefts[at][0]
      rows.forEach((row, index) => {
        const left = lefts[at][index]
        if (left > column + 1 && row.dataset.continued === undefined) {
          row.dataset.continued = `${name}, continued`
          marked = true
        }
        column = left
      })
    })
    if (!marked) return
  }
}

// A setting the palette can find: its row as its category shows it
export interface Found {
  key: string
  // Its full name, and the short one its row shows inside its category (Spin, of Black Hole Spin)
  name: string
  label: string
  hint: string
  group: string
  category: string
  // Among its category's Fine Tuning: the settings rarely moved, which a search puts after the others
  fine: boolean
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
      found.push({
        key,
        name: name.trim(),
        label: (block ?? row.querySelector('[data-row-name]')?.textContent ?? name).trim(),
        hint: row.dataset.blockHint ?? row.dataset.hint ?? '',
        group: group.trim(),
        category,
        fine: row.closest('[data-settings-fine]') !== null
      })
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

// What a setting held back waits for, in the names its rows carry: 'Spin or Second Black Hole', 'Trace Heat off'
export const waitsFor = (entry: string) =>
  readGate(entry).map(({ key, on }) => on ? nameOfSetting(key) : `${nameOfSetting(key)} off`).join(' or ')

// Shows a setting's row in its category's card: the card opened if it is not, the groups round the row
// unfolded, the row brought into view and its control given the focus, so the arrows move it at once.
// `from` is what asked, which gets the focus back when Escape puts the card away
export function revealSetting (key: string, x?: number, from?: HTMLElement | null) {
  const category = categoryOf(key)
  if (!category) return
  useWorkspace.getState().show(category, x, from)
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
