import { memo, useCallback } from 'react'
import { ChevronDown } from 'lucide-react'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { DEFAULT_PRESET } from '../../store/preset_store'
import { shiftBetween } from '../../store/setting_changes'
import { useIdle } from '../../store/setting_inert'
import { entryText, typedValue } from '../../lib/setting_entry'
import { SIMULATION_SETTING_SPECS, unitNote, type SimulationSettingSpec, type SimulationSliderKey } from '../../lib/simulation_specs'
import { PopMenu } from './pop_menu'
import { rowName, type Away } from './row_name'
import { SettingsRow, SettingsSwitch } from './settings_section'
import SliderControl from './slider_control'

type NumberSetter = {
  [Key in keyof ParticleState]: Key extends `set${string}`
    ? ParticleState[Key] extends (value: number) => void ? Key : never
    : never
}[keyof ParticleState]

interface SettingSliderProps {
  field: SimulationSliderKey
  // Only for a setting that does more than store its value (the hole's place also stops it following the
  // cursor); a slider without one sets its field
  setter?: NumberSetter
  // Where the row stands away from its category, each place a row of its own with its own id and its own name
  // (row_name.ts)
  away?: Away
}

const AWAY_ID = { bench: 'pinned', changed: 'changed' } as const

// The settings whose slider does more than store its value, wherever the slider stands
const SETTERS: Partial<Record<SimulationSliderKey, NumberSetter>> = { blackHoleX: 'setBlackHoleX', blackHoleY: 'setBlackHoleY' }

const defaults = DEFAULT_PRESET.settings as Partial<Record<SimulationSliderKey, number>>
const specOf = (field: SimulationSliderKey) => SIMULATION_SETTING_SPECS[field] as SimulationSettingSpec

// A number bound to one setting and how it is written: changing the setting re-renders its row and no other
function useNumber ({ field, setter = SETTERS[field], away }: SettingSliderProps) {
  const value = useParticleStore(state => state[field])
  const ownSetter = useParticleStore(state => (setter ? state[setter] : null))
  const setField = useCallback((next: number) => useParticleStore.setState({ [field]: next } as Partial<ParticleState>), [field])
  const spec = specOf(field)
  return { value, onChange: ownSetter ?? setField, spec, name: rowName(field, spec, away), initial: defaults[field] }
}

// How many letters a choice's name, its default and its value may have together on a row of one column
const WAS_LETTERS = 27

// A number that is one of a few named options (the spec's `options`): the row names the one chosen and opens
// the list of them all, so every option is read before one is taken, which a slider's track never showed
const ChoiceRow = memo(function ChoiceRow (props: SettingSliderProps) {
  const { value, onChange, spec, name, initial } = useNumber(props)
  const options = spec.options ?? []
  const chosen = Math.round(value)
  const now = spec.format(value)
  const was = initial === undefined ? '' : spec.format(initial)
  // Two long options do not stand side by side on one row: the default is then named by the reset alone
  const wasFits = name.length + was.length + now.length <= WAS_LETTERS
  return (
    <SettingsRow
      label={name}
      help={spec.hint}
      settingKey={props.field}
      shift={initial === undefined ? null : shiftBetween(value, initial)}
      resetTo={was}
      wasFits={wasFits}
      onReset={initial === undefined ? undefined : () => onChange(initial)}
      valueText={now}
      onPaste={(text) => {
        const next = typedValue(spec, text)
        if (next !== null) onChange(next)
        return next !== null
      }}
    >
      {() => (
        <PopMenu
          label={`${spec.spokenName ?? spec.label}: ${spec.format(value)}`}
          items={options.map((option, index) => ({ label: option, checked: index === chosen, onSelect: () => onChange(index) }))}
          className="h-full w-auto max-w-[11.5rem] justify-end gap-1 rounded-none px-1 text-foreground max-md:[@media(pointer:coarse)]:w-auto"
        >
          <span className="row-value truncate font-mono text-data font-medium">{now.replace('the black hole', 'the hole')}</span>
          <ChevronDown aria-hidden="true" className="h-3 w-3 shrink-0 text-subtle-foreground" />
        </PopMenu>
      )}
    </SettingsRow>
  )
})

// A number that is a switch kept as 0 or 1, so a film can key it (the unit `switch`): the row is the switch
const ToggleRow = memo(function ToggleRow (props: SettingSliderProps) {
  const { value, onChange, spec, name, initial } = useNumber(props)
  const on = value >= 0.5
  return (
    <SettingsRow
      label={name}
      help={spec.hint}
      settingKey={props.field}
      shift={initial === undefined ? null : shiftBetween(value, initial)}
      resetTo={initial === undefined ? '' : spec.format(initial)}
      onReset={initial === undefined ? undefined : () => onChange(initial)}
      valueText={spec.format(value)}
      onPaste={(text) => {
        const next = typedValue(spec, text)
        if (next !== null) onChange(next >= 0.5 ? 1 : 0)
        return next !== null
      }}
    >
      {(describedBy) => <SettingsSwitch on={on} onToggle={() => onChange(on ? 0 : 1)} label={spec.spokenName ?? spec.label} describedBy={describedBy} />}
    </SettingsRow>
  )
})

// A slider bound to one setting. Its name, range, format and one-line hint come from the settings registry,
// which the agent API reads too; the default it notches, marks itself off, writes beside a value that left
// it and returns to on Delete comes from the Default preset; what is typed into its number is read as its
// unit writes it (setting_entry.ts)
const SliderRow = memo(function SliderRow (props: SettingSliderProps) {
  const { field, away } = props
  const { value, onChange, spec, name, initial } = useNumber(props)
  const { min, max, step, format, speak, hint, spokenName, curve } = spec
  const idle = useIdle(field)
  const readValue = useCallback((text: string) => typedValue(spec, text), [spec])
  const fieldText = useCallback((next: number) => entryText(spec, next), [spec])

  return (
    <SliderControl
      // A setting may stand in its category, on the Bench and in Changed at once: each row's slider has its own id
      id={`${away ? AWAY_ID[away] : 'setting'}-${field}`}
      label={name}
      ariaLabel={spokenName}
      min={min}
      max={max}
      step={step}
      curve={curve}
      whole={spec.unit === 'count'}
      formatValue={format}
      speakValue={speak}
      description={hint}
      unitNote={unitNote(spec.unit)}
      resetValue={initial}
      settingKey={field}
      idle={idle}
      value={value}
      onChange={onChange}
      readValue={readValue}
      entryText={fieldText}
    />
  )
})

// The row of a setting that is a number, in the control its spec calls for: a list for a choice between
// named options, a switch for a number that is one, an axis for any other
function SettingSlider (props: SettingSliderProps) {
  const spec = specOf(props.field)
  if (spec.options) return <ChoiceRow {...props} />
  if (spec.unit === 'switch') return <ToggleRow {...props} />
  return <SliderRow {...props} />
}

export default memo(SettingSlider)
