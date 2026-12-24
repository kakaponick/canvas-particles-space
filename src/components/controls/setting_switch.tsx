import { memo } from 'react'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { defaultOf, shiftBetween } from '../../store/setting_changes'
import { PLAIN_SETTING_NAMES, type SimulationSwitchKey } from '../../lib/simulation_specs'
import { SettingsRow, SettingsSwitch } from './settings_section'

// The one-line hint of each switch, as its row shows it wherever it stands: in its category and on the Bench
const SWITCH_HINTS: Record<SimulationSwitchKey, string> = {
  fieldEnabled: 'The field of particles that flies at you',
  blackHoleFollowing: 'Hole tracks the cursor; a click toggles it',
  cameraFollowing: 'Camera circles the hole after the cursor',
  ringEnabled: 'The thin ring of light round the shadow',
  ringFeedEnabled: 'Infalling particles light up the ring',
  lensingEnabled: 'How the hole bends the light behind it',
  fpsCounter: 'Shows the frame rate at the top right',
  antialiasing: 'SMAA: smooths stepped edges; softens stars'
}

// A row bound to one switch, as SettingSlider is to a number: switching it re-renders this row and no other
// (a click on the scene switches Follow Cursor). On its default it carries no mark; off it, the mark of the
// way it went, on or off
const SettingSwitch = memo(function SettingSwitch ({ field }: { field: SimulationSwitchKey }) {
  const on = useParticleStore(state => state[field])
  const initial = defaultOf(field) as boolean
  const set = (next: boolean) => useParticleStore.setState({ [field]: next } as Partial<ParticleState>)

  return (
    <SettingsRow
      label={PLAIN_SETTING_NAMES[field]}
      help={SWITCH_HINTS[field]}
      settingKey={field}
      shift={shiftBetween(on, initial)}
      resetTo={initial ? 'on' : 'off'}
      onReset={() => set(initial)}
      valueText={on ? 'on' : 'off'}
      onPaste={(text) => {
        const word = text.trim().toLowerCase()
        const next = ['on', 'yes', 'true', '1'].includes(word) ? true : ['off', 'no', 'false', '0'].includes(word) ? false : null
        if (next !== null) set(next)
        return next !== null
      }}
    >
      {(describedBy) => <SettingsSwitch on={on} onToggle={() => set(!on)} label={PLAIN_SETTING_NAMES[field]} describedBy={describedBy} />}
    </SettingsRow>
  )
})

export default SettingSwitch
