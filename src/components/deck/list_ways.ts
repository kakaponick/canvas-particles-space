import { cn } from '@/lib/utils'
import { its, rowWritten } from '../../hooks/use_changes'
import { settingName } from '../../lib/setting_names'
import type { SimulationPreset } from '../../lib/simulation_presets'
import { resetRows } from '../../store/setting_changes'
import { recordAs } from '../../store/setting_history'
import type { RowBack } from '../controls/row_back'

// What the lists of settings out of many categories share (the Bench, bench.tsx, and Changed, changed_list.tsx): the way back
// of a row to the preset in use, and the look of a row named away from its card

// What the settings were changed from, where it is not the defaults: the preset in use, or the film the deck stands for
export interface Origin {
  name: string
  // Its values, as the reset of them all says where it goes
  values: string
  // The way back to it for one row off it; a film's is the row's own wherever it stands (useFilmBack)
  back?: (key: string) => RowBack
  // Puts rows back on its values, as one step
  give: (keys: readonly string[]) => void
}

export const presetOrigin = ({ name, settings }: Readonly<SimulationPreset>): Origin => ({
  name,
  values: name,
  back: (key) => {
    const value = rowWritten(key, settings as unknown as Record<string, unknown>)
    return { shown: true, to: `${its(name)} ${value || 'own'}`, onReset: () => recordAs(`the reset of ${settingName(key)}`, () => resetRows({ key }, settings)), was: value === '' ? null : { name, value } }
  },
  give: keys => recordAs(`the reset to ${name}`, () => resetRows({ keys }, settings))
})

// A row on the value it is measured from has no way back
export const NO_WAY: RowBack = { shown: false, to: '', onReset: () => {} }

export const LINK = 'underline decoration-input underline-offset-2 group-hover:decoration-foreground'

// The name of a slider and of a choice stands whole here, where it is named in full and no category's card is by to read it
// in: beside a long one it is not written before the value where that came from (its reset's tip says it, and a slider's
// notch shows its default). The value and what stands before it (RowWas) are laid from the right, and what finds no
// room on the line falls to a second one, which is not shown. A looped row's Stop and number never do: its name is cut
// for them, and nothing of the line is clipped, so both are pressed over the row's height
export const WHOLE_NAMES = cn(
  '[&_.axis_[data-row-name]+span]:h-4 [&_.axis_[data-row-name]+span]:min-w-min [&_.axis_[data-row-name]+span]:flex-1 [&_.axis_[data-row-name]+span]:flex-row-reverse',
  '[&_.axis_[data-row-name]+span]:flex-wrap [&_.axis_[data-row-name]+span]:overflow-hidden [&_.axis_[data-row-value]]:-order-1',
  '[&_.axis_[data-row-name]+span:has([data-loop-stop])]:flex-nowrap [&_.axis_[data-row-name]+span:has([data-loop-stop])]:overflow-visible',
  '[&_[data-row-name]+div:has([aria-haspopup])]:min-w-min [&_[data-row-name]+div:has([aria-haspopup])]:flex-1 [&_[data-row-name]+div:has([aria-haspopup])]:flex-row-reverse',
  '[&_[data-row-name]+div:has([aria-haspopup])]:flex-wrap [&_[data-row-name]+div:has([aria-haspopup])]:content-start [&_[data-row-name]+div:has([aria-haspopup])]:overflow-hidden',
  '[&_[aria-haspopup]]:-order-1 [&_[aria-haspopup]:focus-visible]:-outline-offset-2',
  // It takes no width from the name for what it would show
  '[&_[data-row-default]]:shrink [&_[data-row-default]]:flex-wrap',
  // A colour's stands whole too: beside it the preset's or the film's own is cut first, and its swatch stays
  '[&_label:has([type=color])]:gap-1.5 [&_label:has([type=color])>[data-row-name]]:flex-none [&_label:has([type=color])>[data-row-name]]:mr-auto [&_label:has([type=color])>[data-row-default]]:mr-0',
  '[&_label:has([type=color])>[data-row-default]]:shrink-[99] [&_label:has([type=color])>[data-row-default]]:flex-nowrap'
)
