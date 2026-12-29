import { memo, useRef, useState, type DragEvent as ReactDragEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Bookmark } from 'lucide-react'
import { rowKindOf } from '../../store/setting_changes'
import { SETTING_DRAG_TYPE, lastBench, useWorkspace } from '../../store/workspace_store'
import type { SimulationColorKey, SimulationShapeKey, SimulationSliderKey, SimulationSwitchKey, SimulationSystemKey, SimulationTextKey } from '../../lib/simulation_specs'
import { settingName } from '../../lib/setting_names'
import { recordBench } from '../../store/setting_history'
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

// The Bench: the settings of the task at hand, out of whatever categories they live in, in one short list
// their user made. A setting comes here carried by its row's grip, dropped on the list or on the bar's
// button, or by Add to the Bench in its row's menu; here its row is carried the same way to another place in the list,
// and its menu moves it and takes it off. Each row is the setting's own control, so the Bench and the
// category show one value. Every preset has a Bench of its own (startBenches of workspace_store.ts), named in
// the card's header; an empty one offers the settings of the Bench touched last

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

// Where a carried row would land among the pinned: before the first row whose middle lies under the
// pointer, the end otherwise; and how far down the list that is, for the line that shows it
function landing (list: HTMLElement, clientY: number) {
  const rows = [...list.querySelectorAll<HTMLElement>('[data-bench-row]')]
  const box = list.getBoundingClientRect()
  for (const [index, row] of rows.entries()) {
    const rect = row.getBoundingClientRect()
    if (clientY < rect.top + rect.height / 2) return { index, top: rect.top - box.top + list.scrollTop }
  }
  const last = rows[rows.length - 1]?.getBoundingClientRect()
  return { index: rows.length, top: last ? last.bottom - box.top + list.scrollTop : 8 }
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
        const list = event.currentTarget.closest('[data-bench]')
        useWorkspace.getState().layBench(benches[from.id])
        requestAnimationFrame(() => list?.querySelector<HTMLElement>('[data-bench-row] :is(button, input, [tabindex="0"]):not([tabindex="-1"])')?.focus({ preventScroll: true }))
      }}
      className="max-w-full shrink gap-0 text-micro max-md:h-11"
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
        const { top } = landing(listRef.current, event.clientY)
        setLine(top)
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setLine(null)
      }}
      onDrop={(event) => {
        const key = event.dataTransfer.getData(SETTING_DRAG_TYPE)
        setLine(null)
        if (!key || !listRef.current) return
        event.preventDefault()
        const { index } = landing(listRef.current, event.clientY)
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
            {alone && <Button variant="outline" onClick={() => useWorkspace.getState().setHidden(false)} className="text-micro max-md:h-11">Show the interface</Button>}
            <p hidden={alone} className="text-micro leading-4 text-subtle-foreground">
              <span className="[@media(pointer:coarse)]:hidden">Drag a setting here by the grip at the start of its row, or right-click it and choose Add to the Bench.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Press and hold a setting and choose Add to the Bench.</span>
            </p>
            <TakeBench />
          </div>
        )
        : pinned.map(key => <BenchRow key={key} settingKey={key} />)}
      {/* Where the carried row lands: a line over the list, which moves no row */}
      {line !== null && pinned.length > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-0.5 -translate-y-px bg-primary" style={{ top: line }} />}
    </div>
  )
}

export default memo(Bench)
