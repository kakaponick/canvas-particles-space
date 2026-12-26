import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { KEY_HELP, MOUSE_HELP } from '../lib/controls_help'
import { HAND, HAND_PACE, useWorkspace, type Hand } from '../store/workspace_store'
import { SettingsRow, SettingsSwitch } from './controls/settings_section'
import { ShortcutGroups } from './controls/shortcut_list'
import SliderControl from './controls/slider_control'

// The sheet of the scene's controls (the question mark, the bar's button, the deck's menu): everything the
// mouse, a finger and the keys do, in one list, and under it the hand's own settings, how fast the camera
// answers and which way. It is a chunk of its own, fetched when it is first opened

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

function HandSettings () {
  const hand = useWorkspace(state => state.hand)
  const { setHand } = useWorkspace.getState()
  return (
    <section aria-labelledby="hand-heading" className="flex flex-col gap-1.5">
      <h3 id="hand-heading" className="text-micro font-semibold text-ink-2">Settings of the controls</h3>
      <div className="grid gap-x-6 sm:grid-cols-2">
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
      </div>
    </section>
  )
}

function ControlsSheet () {
  const open = useWorkspace(state => state.controls)
  const { setControls } = useWorkspace.getState()
  return (
    <Dialog.Root open={open} onOpenChange={setControls}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[80] bg-black/70" />
        <Dialog.Content
          data-controls-sheet=""
          className="fixed left-1/2 top-1/2 z-[80] flex max-h-[calc(100dvh-2rem)] w-[min(64rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col border border-rule-strong bg-raised outline-none"
        >
          <div className="flex shrink-0 items-start gap-3 border-b border-rule-strong px-5 py-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Dialog.Title className="text-title font-semibold text-ink">Mouse, touch and keys</Dialog.Title>
              <Dialog.Description className="text-label text-ink-2">
                Right-click a setting to see what it does. Films has shortcuts of its own, under its ? button.
              </Dialog.Description>
            </div>
            <Dialog.Close aria-label="Close" title="Close (Esc)" className="flex h-8 w-8 shrink-0 items-center justify-center text-ink-2 transition-colors duration-100 hover:bg-ink/10 hover:text-ink">
              <X aria-hidden="true" className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div className="scroll-quiet flex min-h-0 flex-col gap-5 px-5 py-4">
            <div className="gap-x-8 [column-width:22rem] [&>section]:mb-5">
              <ShortcutGroups groups={MOUSE_HELP} />
              <ShortcutGroups groups={KEY_HELP} />
            </div>
            <HandSettings />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default ControlsSheet
