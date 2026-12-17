import { memo, useRef, useState, type DragEvent as ReactDragEvent } from 'react'
import { Pin } from 'lucide-react'
import { rowKindOf } from '../../store/setting_changes'
import { SETTING_DRAG_TYPE, useWorkspace } from '../../store/workspace_store'
import type { SimulationColorKey, SimulationShapeKey, SimulationSliderKey, SimulationSwitchKey, SimulationTextKey } from '../../lib/simulation_specs'
import SettingSlider from '../controls/setting_slider'
import SettingColor from '../controls/setting_color'
import SettingShape, { SettingText } from '../controls/setting_shape'
import SettingSwitch from '../controls/setting_switch'

// The Bench: the settings of the task at hand, out of whatever categories they live in, in one short list
// their user made. A setting comes here carried by its row's grip, dropped on the list or on the bar's
// button, or by Pin in its row's menu; here its row is carried the same way to another place in the list,
// and its menu moves it and takes it off. Each row is the setting's own control, so the Bench and the
// category show one value

// One pinned setting, as the control its kind takes, named in full since its category is not round it
export const BenchRow = memo(function BenchRow ({ settingKey }: { settingKey: string }) {
  const kind = rowKindOf(settingKey)
  return (
    <div data-bench-row={settingKey}>
      {kind === 'slider' && <SettingSlider field={settingKey as SimulationSliderKey} full />}
      {kind === 'color' && <SettingColor field={settingKey as SimulationColorKey} full />}
      {kind === 'shape' && <SettingShape field={settingKey as SimulationShapeKey} />}
      {kind === 'text' && <SettingText field={settingKey as SimulationTextKey} />}
      {kind === 'switch' && <SettingSwitch field={settingKey as SimulationSwitchKey} />}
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

export function BenchCount () {
  const count = useWorkspace(state => state.pinned.length)
  return <span className="font-mono text-micro tabular-nums text-ink-2">{count}</span>
}

function Bench () {
  const pinned = useWorkspace(state => state.pinned)
  const carrying = useWorkspace(state => state.carrying !== null)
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
        useWorkspace.getState().pin(key, landing(listRef.current, event.clientY).index)
      }}
      className="relative pb-2 pt-1 max-md:pb-6"
    >
      {pinned.length === 0
        ? (
          // An empty Bench says how a setting comes to it
          <div className={`mx-4 flex flex-col items-center gap-2 border border-dashed px-4 py-6 text-center transition-colors duration-100 ${carrying ? 'border-ink bg-ink/10' : 'border-rule-strong'}`}>
            <Pin aria-hidden="true" className="h-4 w-4 text-ink-3" strokeWidth={1.75} />
            <p className="text-label text-ink">Nothing pinned yet</p>
            <p className="text-micro leading-4 text-ink-3">
              <span className="[@media(pointer:coarse)]:hidden">Drag a setting here by the grip at the start of its row, or right-click it and choose Pin to the Bench.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Press and hold a setting and choose Pin to the Bench.</span>
            </p>
          </div>
        )
        : (
          <>
            {pinned.map(key => <BenchRow key={key} settingKey={key} />)}
            <p className="px-4 pt-3 text-micro leading-4 text-ink-3">
              <span className="[@media(pointer:coarse)]:hidden">Drag a row by the grip at its start to reorder; right-click it to unpin.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Press and hold a row to move or unpin it.</span>
            </p>
          </>
        )}
      {/* Where the carried row lands: a line over the list, which moves no row */}
      {line !== null && pinned.length > 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 h-0.5 -translate-y-px bg-ink" style={{ top: line }} />}
    </div>
  )
}

export default memo(Bench)
