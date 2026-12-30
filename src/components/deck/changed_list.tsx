import { useContext, useEffect, useId, useMemo, useRef, type ReactNode } from 'react'
import { create } from 'zustand'
import { cn, rgbToHex } from '@/lib/utils'
import { giveRowsBack, its, useFilmBack, useFilmTitle } from '../../hooks/use_changes'
import { NOTHING_LISTED, listedWith, type Listing, type Part } from '../../lib/changed_rows'
import { SETTINGS_CATEGORIES, settingsCategory } from '../../lib/settings_categories'
import { PLAIN_SETTING_NAMES, type SettingsCategoryId } from '../../lib/simulation_specs'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import { DEFAULT_PRESET_ID, activePresetOf, usePresetStore } from '../../store/preset_store'
import { PALETTE_ROW, categoryOf, changedKeys, changesOf, isOfDevice, isOfFilm, resetRows, rowKindOf, rowsTaken, takenFromFilm } from '../../store/setting_changes'
import { recordAs } from '../../store/setting_history'
import { CHANGED_CARD, cardShown, useWorkspace } from '../../store/workspace_store'
import { RowBackContext, resetMarks, useRowBack } from '../controls/row_back'
import { RowGrip, RowReset } from '../controls/row_parts'
import { ResetAll } from '../controls/settings_section'
import { BenchRow } from './bench'
import { CategoryHead } from './category_head'
import { hostOf, revealSetting } from './hosts'
import { LINK, NO_WAY, WHOLE_NAMES, presetOrigin, type Origin } from './list_ways'

// The Changed card: every setting that stands off its default, under the name of its category, which opens that category's
// card and puts its rows back, each row the setting's own control with its way back. With another preset than Default in
// use, or while the deck stands for a film, it is two lists: what was changed from that preset or film, whose resets go
// back to it, and what it sets apart itself, whose resets go to the defaults, until one is moved: then its way back is to
// the preset or the film too. The marks go on saying above or below the default in both. What is kept on this device, in
// no preset, stands last, with a reset of its own. A row the card showed stays where it was listed, put back or not, until
// the card is closed, so a reset takes no row from under the pointer

const keysOf = (text: string) => text ? text.split(',') : []

// The rows shown since the card opened, each in the part it was first listed in, and what parts them. Kept
// here and not by the card, which is built anew as it is pinned, docked or put away with the deck; closed, it forgets
const useListed = create<Listing>(() => NOTHING_LISTED)
useWorkspace.subscribe((state, previous) => {
  if (cardShown(previous, CHANGED_CARD) && !cardShown(state, CHANGED_CARD)) useListed.setState(NOTHING_LISTED)
})

const filmOrigin = (name: string): Origin => ({ name, values: `${its(name)} own`, give: giveRowsBack })

// The most colours of a palette its row shows; how many more there are is written after them
const SWATCHES = 8

const PALETTE_HINT = 'The colors the particles are drawn in'

// The palette, a block of rows in its category and one line here: its name goes to them, its colours are the value,
// which its menu copies as their hex codes
function PaletteRow ({ changed }: { changed: boolean }) {
  const colors = useParticleStore(state => state.colorPalette).filter(color => color.enabled)
  const name = PLAIN_SETTING_NAMES[PALETTE_ROW] ?? PALETTE_ROW
  const count = `${colors.length} ${colors.length === 1 ? 'color' : 'colors'}`
  const hintId = useId()
  const rowRef = useRef<HTMLDivElement>(null)
  const back = useRowBack(PALETTE_ROW)
  const given = useContext(RowBackContext)
  // The listeners are attached once and read the way back from here
  const way = useRef(back)
  way.current = back

  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const handleReset = () => { if (way.current) way.current.onReset(); else resetRows({ key: PALETTE_ROW }) }
    const handleCopy = (event: Event) => {
      const used = useParticleStore.getState().colorPalette.filter(color => color.enabled)
      ;(event as CustomEvent<{ text: string }>).detail.text = used.map(color => rgbToHex(color.r, color.g, color.b).toUpperCase()).join(', ')
    }
    row.addEventListener('hint-reset', handleReset)
    row.addEventListener('hint-copy', handleCopy)
    return () => {
      row.removeEventListener('hint-reset', handleReset)
      row.removeEventListener('hint-copy', handleCopy)
    }
  }, [])

  return (
    <div
      ref={rowRef}
      data-changed={changed ? 'moved' : undefined}
      data-hint={PALETTE_HINT}
      data-hint-label={name}
      {...resetMarks(given ?? back, changed ? 'its default' : undefined)}
      data-hint-value={count}
      className="row"
    >
      <RowGrip name={name} />
      <p id={hintId} hidden>{PALETTE_HINT}</p>
      <button
        type="button"
        aria-describedby={hintId}
        aria-label={`${name}, ${count} in use: open the ${settingsCategory('particles').title} card`}
        title={`Open the ${settingsCategory('particles').title} card`}
        onClick={event => revealSetting(PALETTE_ROW, undefined, event.currentTarget)}
        className="group flex h-[1.625rem] min-w-0 items-center gap-1 border-b border-border px-0.5 text-left focus-visible:-outline-offset-2 max-md:[@media(pointer:coarse)]:h-11"
      >
        <span className={cn('min-w-0 flex-1 truncate text-label text-foreground', LINK)}>{name}</span>
        {colors.slice(0, SWATCHES).map((color, index) => (
          <span key={index} className="h-3.5 w-3.5 shrink-0 border border-foreground/40 forced-colors:[forced-color-adjust:none]" style={{ backgroundColor: rgbToHex(color.r, color.g, color.b) }} />
        ))}
        {colors.length > SWATCHES && <span className="pl-0.5 font-mono text-micro tabular-nums text-muted-foreground">{`+${colors.length - SWATCHES}`}</span>}
      </button>
      <RowReset shown={changed} name={name} to="its default" onReset={() => resetRows({ key: PALETTE_ROW })} only />
    </div>
  )
}

interface OriginRowProps {
  settingKey: string
  part: Part
  origin: Origin
  // It stands off the origin's value now
  away: boolean
  children: ReactNode
}

// The way back of a row where the settings were changed from a preset or a film: off its value, to that value, in
// whichever part the row was listed. On it, a row of what was changed has none left, and a row of what a preset sets
// has its own, to the default
function OriginRow ({ settingKey, part, origin, away, children }: OriginRowProps) {
  const film = useFilmBack(settingKey)
  const back = useMemo(() => away ? origin.back?.(settingKey) ?? null : part === 'changed' ? NO_WAY : null, [settingKey, part, origin, away])
  return <RowBackContext.Provider value={film ?? back}>{children}</RowBackContext.Provider>
}

// What the marks measure and what their forms and colours mean, said once over the list that is made of them
function Legend () {
  return (
    <div className="min-w-0 flex-1 text-micro text-muted-foreground">
      <p>Compared with the default</p>
      <p className="flex items-center gap-3">
        <span className="flex items-center gap-1.5"><span aria-hidden="true" data-shift="up" className="row-pip [--shift:theme(colors.up)]" />above</span>
        <span className="flex items-center gap-1.5"><span aria-hidden="true" data-shift="down" className="row-pip [--shift:theme(colors.down)]" />below</span>
        <span title="Another color, shape, text or star system, which has no above or below" className="flex items-center gap-1.5"><span aria-hidden="true" data-shift="moved" className="row-pip [--shift:theme(colors.foreground)]" />other</span>
      </p>
    </div>
  )
}

// The rows of a list by their categories, in the categories' order, each category's in the order its card has them, read off
// its rows as they stand (hosts.ts)
function byCategory (keys: readonly string[]) {
  return SETTINGS_CATEGORIES.flatMap(({ id }) => {
    const own = keys.filter(key => categoryOf(key) === id)
    if (own.length === 0) return []
    const card = [...hostOf(id).querySelectorAll<HTMLElement>('[data-setting-key]')].map(row => row.dataset.settingKey)
    return [{ id, keys: own.sort((a, b) => card.indexOf(a) - card.indexOf(b)) }]
  })
}

// How the reset over a category's rows goes: where to, and by what
interface GroupReset {
  to?: string
  // The rows it puts back: those listed that are not back yet
  keys: ReadonlySet<string>
  give: (keys: readonly string[], title: string) => void
}

const toDefaults = (keys: readonly string[], what: string) => recordAs(`the reset of ${what}`, () => resetRows({ keys }))

interface RowsProps {
  part: Part
  // The rows listed in it
  keys: readonly string[]
  // The rows off their defaults
  off: ReadonlySet<string>
  // What they were changed from, where it is not the defaults, and the rows off its values
  origin?: Origin
  away?: ReadonlySet<string>
  // Left out where the part is one category, whose reset stands over it
  reset?: GroupReset
  // A category's name stands a level under the heading over it: the card's, or its part's
  heading: 'h3' | 'h4'
}

function Rows ({ part, keys, off, origin, away, reset, heading: Heading }: RowsProps) {
  return byCategory(keys).map(({ id, keys: rows }) => (
    <div key={id} data-changed-category={id}>
      <CategoryHead id={id} Heading={Heading} reset={reset && rows.length > 1 && <CategoryReset id={id} rows={rows} reset={reset} />} />
      {rows.map((key) => {
        const row = rowKindOf(key) ? <BenchRow settingKey={key} away="changed" /> : <PaletteRow changed={off.has(key)} />
        return (
          <div key={key} className={WHOLE_NAMES}>
            {origin ? <OriginRow settingKey={key} part={part} origin={origin} away={away?.has(key) ?? false}>{row}</OriginRow> : row}
          </div>
        )
      })}
    </div>
  ))
}

// The way back of a category's rows alone, over them: of two or more, since one row's own reset stands right under it and
// does the same. It says how many, in words no row's reset has, and stands clear of the first
function CategoryReset ({ id, rows, reset }: { id: SettingsCategoryId, rows: readonly string[], reset: GroupReset }) {
  const { title } = settingsCategory(id)
  const moved = rows.filter(key => reset.keys.has(key))
  return <ResetAll count={moved.length} of={title} to={reset.to} onReset={() => reset.give(moved, title)} />
}

// One of the lists, under its name and its reset
function PartOf ({ name, reset, children }: { name: string, reset: ReactNode, children: ReactNode }) {
  return (
    <section aria-label={name} className="mt-4 border-t border-input first:mt-0 first:border-t-0">
      <div className="flex min-h-9 items-center gap-2 py-1 pl-[1.625rem] pr-1.5">
        {/* A long name takes a second line: a name cut would not say which preset or film it is */}
        <h3 className="min-w-0 flex-1 break-words font-heading text-label font-medium leading-4 text-foreground">{name}</h3>
        {reset}
      </div>
      {children}
    </section>
  )
}

function Note ({ className, children }: { className: string, children: string }) {
  return <p className={cn('pl-[1.625rem] pr-3 text-micro leading-4 text-subtle-foreground', className)}>{children}</p>
}

function ChangedList () {
  const preset = usePresetStore(activePresetOf)
  const film = useFilmTitle()
  const taken = useFilmStore(takenFromFilm)
  const origin = useMemo(() => film !== null ? filmOrigin(film) : preset.id === DEFAULT_PRESET_ID ? undefined : presetOrigin(preset), [film, preset])
  // The switches that hand something to the cursor and the device's settings are the page's, and no film's
  const all = keysOf(useParticleStore(changedKeys)).filter(key => film === null || isOfFilm(key))
  const device = all.filter(isOfDevice)
  const off = all.filter(key => !isOfDevice(key))
  const changed = keysOf(useParticleStore(state => taken !== null ? rowsTaken(taken) : changedKeys(state, origin && preset.settings))).filter(key => !isOfDevice(key))
  // Where the camera stands is no change of the setup: it is counted apart, and said in one line with its way back. A
  // film's camera is the film's, and one taken over from it is listed with the rest
  const view = useParticleStore(state => taken !== null ? 0 : changesOf(state).view)
  const isChanged = new Set(changed)
  const isOff = new Set(all)
  // What the preset or the film sets apart and nobody has moved since
  const set = off.filter(key => !isChanged.has(key))

  // Over a film a category goes back to the film in both lists, as its rows do
  const fromOrigin: GroupReset | undefined = origin && { to: origin.values, keys: isChanged, give: origin.give }

  const kept = useListed()
  const listing = listedWith(kept, film !== null ? `film ${film}` : preset.id, { changed, set, device })
  useEffect(() => { if (listing !== kept) useListed.setState(listing) }, [listing, kept])
  const listed = Object.entries(listing.rows)
  const rowsOf = (part: Part) => listed.filter(([, of]) => of === part).map(([key]) => key)
  const some = all.length > 0 || (film !== null && changed.length > 0)

  if (listed.length === 0 && !origin) {
    return (
      <div>
        <Note className="py-3">
          {view > 0
            ? 'Every setting but the camera\'s is at its default. Change one and it is listed here, with its reset.'
            : 'Every setting is at its default. Change one and it is listed here, with its reset.'}
        </Note>
        <ViewLine count={view} />
      </div>
    )
  }
  return (
    <div>
      {listed.length > 0 && (
        <div data-changed-head="" className="sticky top-[var(--card-head-top)] z-[5] flex h-[var(--settings-head)] items-center gap-2 border-b border-input bg-card pl-[1.625rem] pr-1.5">
          {some
            ? <Legend />
            // Every mark is gone with what it marked: said, so the rows that stand on are not taken for changes
            : <p className="min-w-0 flex-1 text-micro text-muted-foreground">Every setting listed here is back at its default</p>}
          {!origin && some && <ResetAll count={off.length} onReset={() => toDefaults(off, 'every category')} />}
        </div>
      )}
      <div className="pb-2">
        {origin
          ? (
            <>
              <PartOf name={`Changed from ${origin.name}`} reset={<ResetAll count={changed.length} to={origin.values} onReset={() => origin.give(changed)} />}>
                {rowsOf('changed').length > 0
                  ? <Rows part="changed" keys={rowsOf('changed')} off={isOff} origin={origin} away={isChanged} reset={fromOrigin} heading="h4" />
                  : (
                    <Note className="pb-1">
                      {changed.length === 0
                        ? 'Nothing yet. A setting you change is listed here.'
                        : `${changed.length === 1 ? 'The setting you changed keeps its place' : `The ${changed.length} settings you changed keep their places`} in the list below.`}
                    </Note>
                  )}
              </PartOf>
              {rowsOf('set').length > 0 && (
                <PartOf
                  name={`Set by ${origin.name}`}
                  reset={<ResetAll count={set.length} of={origin.name} spelt onReset={() => toDefaults(set, `what ${origin.name} sets`)} />}
                >
                  <Rows part="set" keys={rowsOf('set')} off={isOff} origin={origin} away={isChanged} reset={film === null ? { keys: new Set(set), give: toDefaults } : fromOrigin} heading="h4" />
                </PartOf>
              )}
            </>
          )
          : <Rows part="changed" keys={rowsOf('changed')} off={isOff} reset={{ keys: isOff, give: toDefaults }} heading="h3" />}
        {rowsOf('device').length > 0 && (
          <PartOf name="On this device, in no preset" reset={<ResetAll count={device.length} of="this device" onReset={() => toDefaults(device, 'the settings of this device')} />}>
            <Rows part="device" keys={rowsOf('device')} off={isOff} heading="h4" />
          </PartOf>
        )}
      </div>
      <ViewLine count={view} />
    </div>
  )
}

// How many of the camera's settings stand off their defaults, with their way back
function ViewLine ({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <div data-changed-view="" className="flex min-h-9 items-center gap-2 border-t border-input py-1 pl-[1.625rem] pr-1.5">
      <p className="min-w-0 flex-1 text-micro leading-4 text-muted-foreground">
        {count === 1 ? '1 camera setting is off its default, not listed' : `${count} camera settings are off their defaults, not listed`}
      </p>
      <ResetAll count={count} of="the camera" onReset={() => recordAs('the reset of the camera', () => resetRows('view'))} />
    </div>
  )
}

export default ChangedList
