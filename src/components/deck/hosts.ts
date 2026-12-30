import { SIMULATION_SETTING_SPECS, readGate, type GatePart } from '../../lib/simulation_specs'
import { faceName } from '../../lib/system_words'
import { categoryOf } from '../../store/setting_changes'
import { useWorkspace } from '../../store/workspace_store'
import { allStand } from './turns'

// Each category's rows are built once, with the page, into an element that stands in no document until a card takes it
// in, and is given back: opening a category builds nothing while the scene runs, and its rows keep their state wherever
// the card goes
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

// The first time a browser draws a kind of content, and Chrome again the first time it draws a change of a part of what
// stands, it builds a pipeline: 0.13 s for a plain rectangle inside the changed part's bounds, 0.03 for text there, in
// the browser's graphics process, which the scene's frames wait for. In a fresh profile the first search held the
// frames up for 0.1 to 0.16 s (headless Chrome, 1440 wide). So a few lines as the search writes them are drawn as the
// page loads, too faint to see, and their ground changed twice: the first search then costs 0.01 to 0.03 s
const DRAWN_CHANGED_EVERY_MS = 700
const DRAWN_CHANGES = 2
// In the look of the search's list
const SEARCH_LINES = '<div class="flex h-7 items-center gap-3 bg-accent px-2 text-label text-accent-foreground"><span class="min-w-0 flex-1 truncate"><span class="underline decoration-[1.5px] underline-offset-2">Sp</span>in</span><span class="font-mono text-data tabular-nums">0.000</span><span class="text-micro">Black Hole</span></div>' +
  '<div class="flex h-7 items-center gap-3 px-3 text-label text-foreground"><span class="min-w-0 flex-1 truncate"><span class="underline decoration-[1.5px] underline-offset-2">Sp</span>ace Grid</span><span class="text-micro text-muted-foreground">Category</span></div>'
export function drawChangeOnce () {
  // A deck that opens with its cards draws and changes them itself
  if (document.querySelector('[data-card]')) return
  const box = document.createElement('div')
  box.setAttribute('aria-hidden', 'true')
  box.inert = true
  // Over all the page holds, the opening's ground too: a covered thing is not drawn at all
  box.className = 'scroll-quiet border border-input bg-card'
  box.style.cssText = 'position:fixed;left:0;top:var(--bar);width:19rem;max-height:60vh;overflow-y:auto;opacity:0.004;pointer-events:none;z-index:99'
  box.innerHTML = SEARCH_LINES
  document.body.appendChild(box)
  // The ground of a part changes: a change of the whole the browser would draw as new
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

// A group that goes on at the top of the next column (index.css, .pane-columns) says its name there again: its first
// row there is marked with the name, which the stylesheet writes over it, and the column is made to break there, so the
// mark stays on the row it was measured for.
// - A mark moves the columns' breaks: a pass reads every row before it marks any, so it lays the card out once; a pass
//   to each break of columns
// - standsAs is what the breaks follow from, read off no layout. While it stands the marks are right (the host keeps
//   them while no card shows it) and nothing is read: the card comes back with the one layout its drawing takes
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
  if (columns < 2) return
  const groups: { name: string, rows: HTMLElement[] }[] = []
  host.querySelectorAll<HTMLElement>('[data-settings-group]').forEach((group) => {
    const name = group.querySelector(':scope > [data-group-head] [data-group-name]')?.textContent?.trim()
    // The rows a column never cuts (.row), wherever in the group they stand; a group inside it names its own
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

// A setting the palette can find
export interface Found {
  key: string
  // `label`: the short name its row shows inside its category (Spin, of Black Hole Spin)
  name: string
  label: string
  hint: string
  group: string
  category: string
  // Of its category's Fine Tuning, which a search puts after the others
  fine: boolean
}

let index: Found[] | null = null

// Read off the rows once they stand: a row's name, its hint and its group have no other home
export function settingIndex () {
  if (index) return index
  const found: Found[] = []
  for (const [category, host] of hosts) {
    host.querySelectorAll<HTMLElement>('[data-setting-key]').forEach((row) => {
      const key = row.dataset.settingKey
      if (!key || row.dataset.headSwitch !== undefined) return
      // A block of rows (SettingsBlock) says its name and its hint itself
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
  // Not kept before the categories are all built (turns.ts): a search asked then finds them later
  if (found.length > 0 && allStand()) index = found
  return found
}

// As its row says it; a category's own switch is named by its category
export function nameOfSetting (key: string) {
  const row = settingIndex().find(found => found.key === key)
  if (row) return row.name
  const category = categoryOf(key)
  const head = category ? hostOf(category).querySelector<HTMLElement>(`[data-head-switch][data-setting-key="${CSS.escape(key)}"]`) : null
  return head?.dataset.hintLabel ?? key
}

// Where a part of a gate's entry must stand, as its row writes it: 'on', 'off', 'below 100%'
export const standOf = ({ key, on, below, face }: GatePart) => {
  if (face !== undefined) return `with a ${faceName(face)}`
  if (below === undefined) return on ? 'on' : 'off'
  const spec = (SIMULATION_SETTING_SPECS as Record<string, { format: (value: number) => string } | undefined>)[key]
  return `below ${spec?.format(below) ?? below}`
}

// What a setting held back waits for: 'Spin or Second Black Hole', 'Trace Heat off', 'Ray Image below 100%'
export const waitsFor = (entry: string) => readGate(entry).map(part => {
  if (part.face !== undefined) return `a ${faceName(part.face)} in ${nameOfSetting(part.key)}`
  const stand = standOf(part)
  return stand === 'on' ? nameOfSetting(part.key) : `${nameOfSetting(part.key)} ${stand}`
}).join(' or ')

// Opens the setting's card, unfolds the groups round its row, brings it into view and gives its control the focus, so
// the arrows move it at once. `from` gets the focus back when Escape puts the card away; `then` is handed the row once it stands
export function revealSetting (key: string, x?: number, from?: HTMLElement | null, then?: (row: HTMLElement) => void) {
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
      then?.(row)
    })
  }))
}

/** The focus goes to the palette, its words picked to type over, and it offers what was moved last, as a press on the field has it */
export function askPalette () {
  const palette = document.querySelector<HTMLInputElement>('[data-palette]')
  palette?.focus()
  palette?.select()
  palette?.click()
}
