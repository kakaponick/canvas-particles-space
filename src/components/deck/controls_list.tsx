import type { ReactNode } from 'react'
import { controlGroups, waysOf } from '../../lib/controls_help'
import { isDescending } from '../../lib/descent_camera'
import { useParticleStore } from '../../store/particle_store'
import { useScenePointerStore } from '../../store/scene_pointer_store'
import { COARSE, HAND, HAND_PACE, useWorkspace, type Hand } from '../../store/workspace_store'
import { SettingsRow, SettingsSwitch } from '../controls/settings_section'
import { Keys } from '../controls/shortcut_list'
import SliderControl from '../controls/slider_control'

// The card of the scene's controls (the question mark, the bar's button, the scene's menu): what the hand can
// do, by what it does, with the gesture and the key beside it, and under it the hand's own settings, how fast
// the camera answers and which way. It stands beside the scene, which stays the hand's: a gesture is tried with
// the list in sight, and the row of the one made last is marked. It lists what holds as the scene stands (the
// descent's own controls down there, a trackpad's gestures for a trackpad, a finger's on a touch screen). A chunk
// of its own, fetched when it is first opened

const pace = (value: number) => `${value.toFixed(2)}×`

// The paces of the hand and its switches: what each is called, and what it does in one line. Mouse Look and its pace
// stand in the Camera card, by the two angles they turn (settings_body.tsx)
type Pace = 'orbit' | 'zoom' | 'look' | 'descent'
const PACES: readonly { key: Pace, label: string, hint: string }[] = [
  { key: 'orbit', label: 'Turn Pace', hint: 'How far a drag turns the camera' },
  { key: 'zoom', label: 'Zoom Pace', hint: 'How far the wheel or a pinch zooms' },
  { key: 'look', label: 'Descent Look Pace', hint: 'How fast the camera turns in the descent' },
  { key: 'descent', label: 'Descent Pace', hint: 'How fast the camera goes down by itself' }
]
const SWITCHES: readonly { key: Exclude<keyof Hand, Pace | 'mouse' | 'mouseLook'>, label: string, hint: string }[] = [
  { key: 'invertOrbit', label: 'Invert Vertical Drag', hint: 'A drag up tips the camera down' },
  { key: 'invertZoom', label: 'Invert Zoom', hint: 'The wheel away from you zooms out' },
  { key: 'trackpad', label: 'Trackpad', hint: 'Two fingers slide the view; a pinch zooms' },
  { key: 'glide', label: 'Glide', hint: 'The camera runs on a little after a drag' },
  { key: 'keys', label: 'Single-key Shortcuts', hint: 'Off: / ? H and \\ work only on the scene' }
]

// A group in the look of a category's (SettingsGroup), whole in its column and never folded
function Group ({ name, note, here = false, children }: { name: string, note?: string, here?: boolean, children: ReactNode }) {
  return (
    <section aria-label={name} className="relative mt-4 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-rule-strong before:content-[''] first:mt-0">
      <h3 className="flex h-7 items-center justify-between gap-3 pl-[1.625rem] pr-3">
        <span className="truncate text-label font-semibold text-ink">{name}</span>
        <span className="shrink-0 text-micro text-ink-2">{here ? 'under the pointer' : note}</span>
      </h3>
      {children}
    </section>
  )
}

function HandSettings () {
  const hand = useWorkspace(state => state.hand)
  const { setHand } = useWorkspace.getState()
  return (
    <Group name="Settings of the controls">
      {PACES.map(({ key, label, hint }) => (
        <SliderControl
          key={key}
          id={`hand-${key}`}
          label={label}
          value={hand[key]}
          min={HAND_PACE.min}
          max={HAND_PACE.max}
          step={HAND_PACE.step}
          formatValue={pace}
          resetValue={HAND[key]}
          description={hint}
          onChange={value => setHand({ [key]: value })}
        />
      ))}
      {SWITCHES.map(({ key, label, hint }) => (
        <SettingsRow
          key={key}
          label={label}
          help={hint}
          shift={hand[key] === HAND[key] ? null : hand[key] ? 'up' : 'down'}
          resetTo={HAND[key] ? 'on' : 'off'}
          onReset={() => setHand({ [key]: HAND[key] })}
          valueText={hand[key] ? 'on' : 'off'}
        >
          {describedBy => <SettingsSwitch on={hand[key]} onToggle={() => setHand({ [key]: !hand[key] })} label={label} describedBy={describedBy} />}
        </SettingsRow>
      ))}
    </Group>
  )
}

function ControlsList () {
  const following = useParticleStore(state => state.blackHoleFollowing)
  const descending = useParticleStore(isDescending)
  const trackpad = useWorkspace(state => state.hand.trackpad)
  const mouseLook = useWorkspace(state => state.hand.mouseLook)
  const doing = useScenePointerStore(state => state.doing)
  const onHole = useScenePointerStore(state => state.overHole || state.overEdge || state.handle !== '' || state.second)
  const groups = controlGroups({ following, descending, trackpad, mouseLook })
    .map(entry => ({ ...entry, rows: entry.rows.filter(row => waysOf(row, COARSE).length > 0) }))
    .filter(entry => entry.rows.length > 0)

  return (
    <div data-controls-list="">
      <p className="sticky top-0 z-[5] -mb-px flex h-7 items-center border-b border-rule-strong bg-surface pl-[1.625rem] pr-3 text-micro text-ink-2">
        <span className="truncate">Try them on the scene: your last gesture is marked</span>
      </p>
      <div className="pane-columns pb-2">
        {groups.map(({ group, note, rows }) => (
          <Group key={group} name={group} note={COARSE ? undefined : note} here={group === 'The hole' && onHole}>
            <dl>
              {rows.map((row) => {
                const last = row.act !== undefined && row.act === doing
                return (
                  <div
                    key={row.does}
                    data-control-last={last ? '' : undefined}
                    className="grid min-h-[1.625rem] grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center pr-3 data-[control-last]:bg-ink/10"
                  >
                    <span aria-hidden="true" className="flex justify-center">{last && <span className="h-[0.3125rem] w-[0.3125rem] bg-ink" />}</span>
                    <dt className="px-0.5 py-0.5 text-label leading-4 text-ink">
                      {row.does}
                      {last && <span className="sr-only">, your last gesture</span>}
                    </dt>
                    <dd className="flex max-w-[13rem] flex-wrap items-center justify-end gap-x-2.5 gap-y-0.5 pl-3">
                      {waysOf(row, COARSE).map(way => <Keys key={way.join(' ')} keys={way} />)}
                    </dd>
                  </div>
                )
              })}
            </dl>
          </Group>
        ))}
        <HandSettings />
      </div>
    </div>
  )
}

export default ControlsList
