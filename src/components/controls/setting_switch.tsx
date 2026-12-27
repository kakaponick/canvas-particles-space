import { memo } from 'react'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { defaultOf, shiftBetween } from '../../store/setting_changes'
import { useIdleInFilm } from '../../store/setting_inert'
import { PLAIN_SETTING_NAMES, type SimulationSwitchKey } from '../../lib/simulation_specs'
import { SettingsRow, SettingsSwitch } from './settings_section'

const SWITCH_HINTS: Record<SimulationSwitchKey, string> = {
  fieldEnabled: 'The field of particles that flies at you',
  blackHoleFollowing: 'Hole follows the pointer; click to switch',
  ringEnabled: 'The thin ring of light round the shadow',
  ringFeedEnabled: 'Infalling particles light up the ring',
  lensingEnabled: 'How the hole bends the light behind it',
  fpsCounter: 'Shows the frame rate at the top right',
  antialiasing: 'SMAA: smooths stepped edges; softens stars',
  cameraTrails: 'OFF: a moving camera draws no tails',
  settleField: 'OFF: no wait; the field settles live'
}

// Bound to one switch: switching it re-renders this row and no other (a click on the scene switches Follow Pointer).
// Off its default it carries the mark of the way it went, on or off
const SettingSwitch = memo(function SettingSwitch ({ field }: { field: SimulationSwitchKey }) {
  const on = useParticleStore(state => state[field])
  const initial = defaultOf(field) as boolean
  const idle = useIdleInFilm(field)
  const set = (next: boolean) => useParticleStore.setState({ [field]: next } as Partial<ParticleState>)

  return (
    <SettingsRow
      label={PLAIN_SETTING_NAMES[field]}
      help={SWITCH_HINTS[field]}
      settingKey={field}
      idle={idle}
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
