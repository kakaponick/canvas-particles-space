import { memo, useMemo, useRef, useState, type DragEvent as ReactDragEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Bookmark } from 'lucide-react'
import { useFilmBack } from '../../hooks/use_changes'
import { placed, runsOf } from '../../lib/deck_merge'
import { useFilmStore } from '../../store/film_store'
import { DEFAULT_PRESET_ID, activePresetOf, usePresetStore } from '../../store/preset_store'
import { useParticleStore } from '../../store/particle_store'
import { VIEW_KEYS, categoryOf, changedKeys, isOfDevice, rowKindOf } from '../../store/setting_changes'
import { SETTING_DRAG_TYPE, benchOff, lastBench, ownBench, useWorkspace } from '../../store/workspace_store'
import type { SimulationColorKey, SimulationShapeKey, SimulationSliderKey, SimulationSwitchKey, SimulationSystemKey, SettingsCategoryId, SimulationTextKey } from '../../lib/simulation_specs'
import { settingName } from '../../lib/setting_names'
import { useBenchName } from '../../hooks/use_bench_name'
import { recordBench } from '../../store/setting_history'
import { RowBackContext } from '../controls/row_back'
import type { Away } from '../controls/row_name'
import BackgroundControl from '../controls/background_control'
import LoopsRow from '../controls/loops_row'
import { FrameRateSlider } from '../controls/frame_rate_control'
import RenderScaleControl from '../controls/render_scale_control'
import SettingSlider from '../controls/setting_slider'
import SettingColor from '../controls/setting_color'
import SettingShape, { SettingText } from '../controls/setting_shape'
import SettingSwitch from '../controls/setting_switch'
import { SettingSystem } from '../controls/setting_system'
import { CategoryHead } from './category_head'
import { NO_WAY, WHOLE_NAMES, presetOrigin, type Origin } from './list_ways'

// The Bench: the settings of the task at hand, out of whatever categories they live in, in one short list under those
// categories' names. Every preset has a Bench of its own (startBenches of workspace_store.ts), named in the card's
// header: it comes with the settings the preset's look is made of (preset_bench.ts), and its user makes it theirs. A
// setting comes here carried by its row's grip, dropped on the list or on the bar's button, or by Add to Bench in its
// row's menu; here its row is carried the same way to another place in the list, and its menu moves it and takes it off.
// Each row is the setting's own control, so the Bench and the category show one value, and its way back is to the preset

// One setting away from its category, on the Bench or in Changed, as the control its kind takes, named by where it
// stands (row_name.ts)
export const BenchRow = memo(function BenchRow ({ settingKey, away = 'bench' }: { settingKey: string, away?: Away }) {
  const kind = rowKindOf(settingKey)
  return (
    <div data-bench-row={settingKey}>
      {kind === 'slider' && <SettingSlider field={settingKey as SimulationSliderKey} away={away} />}
      {kind === 'color' && <SettingColor field={settingKey as SimulationColorKey} away={away} />}
      {kind === 'shape' && <SettingShape field={settingKey as SimulationShapeKey} />}
      {kind === 'system' && <SettingSystem field={settingKey as SimulationSystemKey} away={away} />}
      {kind === 'text' && <SettingText field={settingKey as SimulationTextKey} />}
      {kind === 'switch' && <SettingSwitch field={settingKey as SimulationSwitchKey} />}
      {kind === 'background' && <BackgroundControl />}
      {kind === 'loops' && <LoopsRow />}
      {kind === 'frameRate' && <FrameRateSlider away={away} />}
      {kind === 'renderScale' && <RenderScaleControl away={away} />}
    </div>
  )
})

const carriesSetting = (event: ReactDragEvent) => event.dataTransfer.types.includes(SETTING_DRAG_TYPE)

// Where a carried row would be put among the pinned: before the first row whose middle lies under the pointer, the end otherwise
function indexAt (list: HTMLElement, clientY: number) {
  const rows = [...list.querySelectorAll<HTMLElement>('[data-bench-row]')]
  const index = rows.findIndex((row) => {
    const { top, height } = row.getBoundingClientRect()
    return clientY < top + height / 2
  })
  return index < 0 ? rows.length : index
}

// How far down the list the line stands that shows where the carried row lands, which its category has a say in
// (placed): over the row or the category it comes before, under the last one otherwise
function lineAt (list: HTMLElement, clientY: number) {
  const { pinned, carrying } = useWorkspace.getState()
  if (carrying === null) return null
  const next = placed(pinned, carrying, indexAt(list, clientY), categoryOf)
  const own = categoryOf(carrying)
  const order = (keys: readonly string[]) => runsOf(keys, categoryOf).map(({ category }) => category)
  const ordered = order(next)
  const at = next.indexOf(carrying)
  const edge = (element: Element | null | undefined, side: 'top' | 'bottom') =>
    element ? element.getBoundingClientRect()[side] - list.getBoundingClientRect().top + list.scrollTop : null
  const row = (key: string) => list.querySelector(`[data-bench-row="${key}"]`)
  // Its category stands there already and stays in its place: a line between its rows
  if (order(pinned).join() === ordered.join()) {
    return categoryOf(next[at + 1] ?? '') === own ? edge(row(next[at + 1]), 'top') : edge(row(next[at - 1]), 'bottom')
  }
  const after = ordered[ordered.indexOf(own) + 1]
  return after ? edge(list.querySelector(`[data-category-head="${after}"]`), 'top') : edge([...list.querySelectorAll('[data-bench-row]')].pop(), 'bottom')
}

// A row of the Bench is measured from the preset in use: off its value, its way back is to that; a film's is its own. Where
// the camera stands and what is kept on this device are no preset's, and go back to their defaults
function PresetRow ({ settingKey, origin, moved, children }: { settingKey: string, origin: Origin | undefined, moved: boolean, children: ReactNode }) {
  const film = useFilmBack(settingKey)
  const back = useMemo(() => !origin || VIEW_KEYS.has(settingKey) || isOfDevice(settingKey) ? null : moved ? origin.back?.(settingKey) ?? null : NO_WAY, [settingKey, origin, moved])
  return <RowBackContext.Provider value={film ?? back}>{children}</RowBackContext.Provider>
}

// The rows under their categories
function BenchRows ({ pinned }: { pinned: readonly string[] }) {
  const preset = usePresetStore(activePresetOf)
  const film = useFilmStore(state => state.open)
  const origin = useMemo(() => film || preset.id === DEFAULT_PRESET_ID ? undefined : presetOrigin(preset), [film, preset])
  const moved = useParticleStore(state => changedKeys(state, preset.settings)).split(',')
  return runsOf(pinned, categoryOf).map(({ category, rows }) => (
    <div key={category}>
      <CategoryHead id={category as SettingsCategoryId} Heading="h3" />
      <div className={WHOLE_NAMES}>
        {rows.map(key => (
          <PresetRow key={key} settingKey={key} origin={origin} moved={moved.includes(key)}>
            <BenchRow settingKey={key} />
          </PresetRow>
        ))}
      </div>
    </div>
  ))
}

// Puts the Bench the preset comes with back, whose rows then take the focus the button held
function OwnBench () {
  const name = useBenchName()
  const count = useWorkspace(state => ownBench(state.benchOf).length)
  return (
    <Button
      variant="outline"
      title={`Back to the ${count} ${count === 1 ? 'setting' : 'settings'} ${name} comes with, in their order; no value changes`}
      onClick={(event) => {
        focusRows(event.currentTarget)
        recordBench('the reset of the Bench', () => useWorkspace.getState().resetBench())
      }}
      className="max-w-full shrink gap-0 text-micro max-md:[@media(pointer:coarse)]:h-11"
    >
      Reset Bench
    </Button>
  )
}

// The first control of the list takes the focus once the rows stand
function focusRows (button: HTMLElement) {
  const list = button.closest('[data-bench]')
  requestAnimationFrame(() => list?.querySelector<HTMLElement>('[data-bench-row] :is(button, input, [tabindex="0"]):not([tabindex="-1"])')?.focus({ preventScroll: true }))
}

// Brings the settings of the Bench touched last to an empty one, whose rows then take the focus the button held
function TakeBench () {
  const benches = useWorkspace(state => state.benches)
  const benchOf = useWorkspace(state => state.benchOf)
  const from = lastBench({ benches, benchOf })
  if (!from) return null
  const count = benches[from.id].length
  return (
    <Button
      variant="outline"
      title={`Puts its ${count} ${count === 1 ? 'setting' : 'settings'} on this Bench; no value changes`}
      onClick={(event) => {
        focusRows(event.currentTarget)
        useWorkspace.getState().layBench(benches[from.id])
      }}
      className="max-w-full shrink gap-0 text-micro max-md:[@media(pointer:coarse)]:h-11"
    >
      <span className="truncate">{`Copy the Bench of ${from.name}`}</span>
      <span aria-hidden="true" className="ml-1.5 shrink-0 font-mono tabular-nums">{count}</span>
    </Button>
  )
}

function Bench () {
  const pinned = useWorkspace(state => state.pinned)
  const carrying = useWorkspace(state => state.carrying !== null)
  // The deck a setting is dragged from is put away
  const alone = useWorkspace(state => state.benchAlone)
  const off = useWorkspace(benchOff)
  const listRef = useRef<HTMLDivElement>(null)
  // Where the carried row would land, as the line's place down the list; null while none is over it
  const [line, setLine] = useState<number | null>(null)

  return (
    <div
      ref={listRef}
      data-bench=""
      onDragOver={(event) => {
        if (!carriesSetting(event) || !listRef.current) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setLine(lineAt(listRef.current, event.clientY))
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setLine(null)
      }}
      onDrop={(event) => {
        const key = event.dataTransfer.getData(SETTING_DRAG_TYPE)
        setLine(null)
        if (!key || !listRef.current) return
        event.preventDefault()
        const index = indexAt(listRef.current, event.clientY)
        recordBench(`${settingName(key)} on the Bench`, () => useWorkspace.getState().pin(key, index))
      }}
      className="relative pb-2 pt-1 max-md:pb-6"
    >
      {pinned.length === 0
        ? (
          // An empty Bench says how a setting comes to it
          <div className={`mx-4 flex flex-col items-center gap-2 border border-dashed px-4 py-6 text-center transition-colors duration-100 ${carrying ? 'border-ring bg-muted' : 'border-input'}`}>
            <Bookmark aria-hidden="true" className="h-4 w-4 text-subtle-foreground" strokeWidth={1.75} />
            <p className="text-label text-foreground">No settings here yet</p>
            {alone && <Button variant="outline" onClick={() => useWorkspace.getState().setHidden(false)} className="text-micro max-md:[@media(pointer:coarse)]:h-11">Show interface</Button>}
            <p hidden={alone} className="text-micro leading-4 text-subtle-foreground">
              <span className="[@media(pointer:coarse)]:hidden">Drag a setting here by the grip at the start of its row, or right-click it and choose Add to Bench.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Press and hold a setting and choose Add to Bench.</span>
            </p>
            {off ? <OwnBench /> : <TakeBench />}
          </div>
        )
        : <BenchRows pinned={pinned} />}
      {pinned.length > 0 && off && <div className="flex px-[1.625rem] pt-3"><OwnBench /></div>}
      {/* Where the carried row lands: a line over the list, which moves no row */}
      {line !== null && pinned.length > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-0.5 -translate-y-px bg-primary" style={{ top: line }} />}
    </div>
  )
}

export default memo(Bench)
