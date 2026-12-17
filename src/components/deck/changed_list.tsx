import { useRef } from 'react'
import { SETTINGS_CATEGORIES } from '../../lib/settings_categories'
import { useParticleStore } from '../../store/particle_store'
import { changedKeys, categoryOf, changesOf, resetRows, rowKindOf, rowOrder } from '../../store/setting_changes'
import { recordAs } from '../../store/setting_history'
import { ResetAll } from '../controls/settings_section'
import { RowReset } from '../controls/row_parts'
import { BenchRow } from './bench'
import { revealSetting } from './hosts'

// The Changed card: every setting that stands off its default, under the name of its category, each the
// setting's own control with its way back. A row the list showed stays in it, back on its default or not,
// until the card is closed, so a reset takes no row from under the pointer

// The rows that are more than one control: named here, shown in their category, reset as a whole
const LOOSE: Record<string, string> = { colorPalette: 'Color Palette', background: 'Background Color', frameRateCap: 'FPS Limit' }

const CATEGORY_ORDER = new Map(SETTINGS_CATEGORIES.map((category, index) => [category.id as string, index]))

function LooseRow ({ settingKey, changed }: { settingKey: string, changed: boolean }) {
  const name = LOOSE[settingKey] ?? settingKey
  return (
    <div data-changed={changed ? 'moved' : undefined} className="row">
      <span aria-hidden="true" className="flex items-center justify-center"><span className="row-pip" /></span>
      <button type="button" onClick={() => revealSetting(settingKey)} className="truncate px-0.5 text-left text-label text-ink/90 underline decoration-rule-strong underline-offset-2 hover:text-ink hover:decoration-ink">
        {name}
      </button>
      <RowReset shown={changed} name={name} to="its default" onReset={() => resetRows({ key: settingKey })} />
    </div>
  )
}

// What a mark's form and colour mean, said once over the list that is made of them
function Legend () {
  return (
    <span className="flex min-w-0 flex-1 items-center gap-3 truncate text-micro text-ink-3">
      <span className="flex items-center gap-1.5"><span aria-hidden="true" data-shift="up" className="row-pip [--shift:theme(colors.up)]" />above</span>
      <span className="flex items-center gap-1.5"><span aria-hidden="true" data-shift="down" className="row-pip [--shift:theme(colors.down)]" />below</span>
      <span className="flex items-center gap-1.5"><span aria-hidden="true" className="row-pip [--shift:theme(colors.ink)]" />changed</span>
    </span>
  )
}

function ChangedList () {
  const keys = useParticleStore(changedKeys)
  const now = keys ? keys.split(',') : []
  // Every row shown since the card opened
  const shown = useRef(new Set<string>())
  for (const key of now) shown.current.add(key)
  const rows = [...shown.current].sort((a, b) =>
    (CATEGORY_ORDER.get(categoryOf(a) ?? '') ?? 0) - (CATEGORY_ORDER.get(categoryOf(b) ?? '') ?? 0) || rowOrder(a) - rowOrder(b))
  const changed = new Set(now)
  // Where the camera stands is no change of the setup: it is counted apart, and said in one line
  const view = useParticleStore(state => changesOf(state).view)

  return (
    <div>
      <div className="sticky top-0 z-[5] flex h-7 items-center gap-2 border-b border-rule bg-surface pl-3 pr-1.5">
        <Legend />
        <ResetAll count={now.length} what="every category" onReset={() => recordAs('the reset of every category', () => resetRows('all'))} />
      </div>
      {rows.length === 0
        ? <p className="px-3 py-3 text-micro leading-4 text-ink-3">Every setting stands on its default. Move one and it is listed here, with the way back.</p>
        : (
          <div className="pb-2">
            {rows.map((key, index) => {
              const category = categoryOf(key)
              const opens = index === 0 || categoryOf(rows[index - 1]) !== category
              return (
                <div key={key}>
                  {opens && (
                    <h3 className="flex h-6 items-end pl-6 text-micro font-medium text-ink-2">
                      {SETTINGS_CATEGORIES.find(entry => entry.id === category)?.title}
                    </h3>
                  )}
                  {rowKindOf(key) ? <BenchRow settingKey={key} away="changed" /> : <LooseRow settingKey={key} changed={changed.has(key)} />}
                </div>
              )
            })}
          </div>
        )}
      {view > 0 && (
        <p data-changed-view="" className="truncate border-t border-rule px-3 py-2 text-micro leading-4 text-ink-2">
          {`${view} camera ${view === 1 ? 'setting' : 'settings'} off, not listed · Home resets ${view === 1 ? 'it' : 'them'}`}
        </p>
      )}
    </div>
  )
}

export default ChangedList
