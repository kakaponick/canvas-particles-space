import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { STEAD_GROUP, controlGroups, isListed, waysOf, type Aim, type ControlRow, type Press } from '../../lib/controls_help'
import { planetAtCentre } from '../../lib/hole_handles'
import { NOTHING_PLACED, placeMoves, placedOf, steadOf, turnWords, whyNoHole } from '../../lib/stead_words'
import { cameraAtHome } from '../../lib/camera_keys'
import { isDescending } from '../../lib/descent_camera'
import { sayWay } from '../../lib/key_ways'
import { useNarrow } from '../../hooks/use_narrow'
import { usePresetInUse } from '../../hooks/use_preset_in_use'
import { enterDescent, hasHole, leaveDescent, lookInDescent, playDescent } from '../../store/descent_hand'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import { activePresetOf, usePresetStore } from '../../store/preset_store'
import { sayOverScene, sceneHand, togglePlacing, useScenePointerStore } from '../../store/scene_pointer_store'
import { compare, useHistory, viewAgain, viewBack } from '../../store/setting_history'
import { useActs } from '../../store/setting_inert'
import { useTimelineStore } from '../../store/timeline_store'
import { COARSE, HAND, HAND_PACE, showDeck, toggleBenchAlone, useWorkspace, type Hand } from '../../store/workspace_store'
import { ResetAll, SettingsRow, SettingsSwitch } from '../controls/settings_section'
import { Keys } from '../controls/shortcut_list'
import SliderControl from '../controls/slider_control'
import { stepBack, stepOn } from './commands'

// The card of the scene's controls (the question mark, the bar's menu, the scene's menu): what the hand can
// do, by what it does, with the gesture and the key beside it, and under it the hand's own settings, how fast
// the camera answers and which way. It stands beside the scene, which stays the hand's: a gesture is tried with
// the list in sight, and the row of the one made last is marked. What one press does whole (a view, a step taken back)
// the row does on a press, its name underlined; what takes the hand (a drag, a wheel) is a line. It lists what holds as
// the scene stands (the descent's own controls down there, a trackpad's gestures for a trackpad, a finger's on a touch
// screen). A chunk of its own, fetched when it is first opened

const pace = (value: number) => `${value.toFixed(2)}×`

// The paces of the hand and its switches: what each is called, and what it does in one line. Mouse Look and its pace
// stand in the Camera card, by the two angles they turn (settings_body.tsx)
type Pace = 'orbit' | 'zoom' | 'look' | 'descent'
const PACES: readonly { key: Pace, label: string, hint: string }[] = [
  { key: 'orbit', label: 'Turn Pace', hint: 'How far a drag turns the camera' },
  { key: 'zoom', label: 'Zoom Pace', hint: 'How far the wheel or a pinch zooms' },
  { key: 'look', label: 'Descent Look Pace', hint: 'How fast the camera turns to what you pick' },
  { key: 'descent', label: 'Descent Pace', hint: 'How fast the camera goes down by itself' }
]
// `desk`: of the wheel, the trackpad or the keyboard, which a touch screen has none of
const ALL_SWITCHES: readonly { key: Exclude<keyof Hand, Pace | 'mouse' | 'mouseLook'>, label: string, hint: string, desk?: boolean }[] = [
  { key: 'invertOrbit', label: 'Invert Vertical Drag', hint: 'A drag up tips the camera down' },
  { key: 'invertZoom', label: 'Invert Zoom', hint: 'The wheel away from you zooms out', desk: true },
  { key: 'trackpad', label: 'Trackpad', hint: 'Two fingers slide the view; a pinch zooms', desk: true },
  { key: 'glide', label: 'Glide', hint: 'The camera runs on a little after a drag' },
  { key: 'keys', label: 'Single-key Shortcuts', hint: 'Off: / ? H and \\ do nothing', desk: true }
]
const SWITCHES = ALL_SWITCHES.filter(({ desk }) => !COARSE || !desk)
const HAND_ROWS: readonly (keyof Hand)[] = [...PACES, ...SWITCHES].map(({ key }) => key)

const sceneCanvas = () => document.querySelector<HTMLCanvasElement>('canvas[role="application"]')

// What a press does: what the act's key calls, which says over the scene what was done and marks its row (markUsed)
const PRESSES: Record<Press, () => void> = {
  front: () => sceneHand.lookFrom?.('front'),
  side: () => sceneHand.lookFrom?.('right'),
  top: () => sceneHand.lookFrom?.('top'),
  back: () => sceneHand.lookFrom?.('back'),
  left: () => sceneHand.lookFrom?.('left'),
  below: () => sceneHand.lookFrom?.('bottom'),
  reset: () => sceneHand.resetView?.(),
  previous: viewBack,
  next: viewAgain,
  descent: () => isDescending(useParticleStore.getState()) ? leaveDescent() : enterDescent(),
  switch: () => sceneHand.switchHole?.(),
  frame: () => sceneHand.frameHole?.(),
  centre: () => sceneHand.centreHole?.(),
  play: playDescent,
  hole: () => lookInDescent('hole'),
  edge: () => lookInDescent('edge'),
  sky: () => lookInDescent('sky'),
  start: togglePlacing,
  undo: stepBack,
  redo: stepOn,
  compare,
  // The card goes with the interface, and the focus it held to the scene
  hide: () => showDeck('none'),
  bench: toggleBenchAlone
}

const FILMED = 'A film has the scene: close Films to work it by hand'

// Why a press does nothing as the scene stands, by the press; nothing where it does something
function useIdle (): (press: Press) => string | undefined {
  // A film stands over the scene, or plays in it: the settings are the film's
  const filming = useFilmStore(state => state.open || state.inScene)
  // With films open a step back is the film's own, and works there (stepBack)
  const filmed = useFilmStore(state => state.open)
  const filmUndos = useTimelineStore(state => state.history.length > 0)
  const filmRedos = useTimelineStore(state => state.ahead.length > 0)
  const { name, changed } = usePresetInUse()
  const comparing = useHistory(state => state.comparing !== null)
  const benchEmpty = useWorkspace(state => state.pinned.length === 0)
  const pageUndos = useHistory(state => state.undos > 0)
  const pageRedos = useHistory(state => state.redos > 0)
  const undos = filmed ? filmUndos : pageUndos
  const redos = filmed ? filmRedos : pageRedos
  const views = useHistory(state => state.views > 0)
  const viewsAhead = useHistory(state => state.viewsAhead > 0)
  const home = usePresetStore(state => activePresetOf(state).settings)
  const atHome = useParticleStore(state => cameraAtHome(state, home))
  const drawn = useParticleStore(state => steadOf(state) !== '')
  const standing = useParticleStore(placedOf)
  const placed = useParticleStore(placeMoves)
  const why = useParticleStore(whyNoHole)
  const enterable = useParticleStore(state => isDescending(state) || hasHole(state))
  const centred = useParticleStore(state => !state.blackHoleFollowing && state.blackHoleX === 0.5 && state.blackHoleY === 0.5)
  const idle: Partial<Record<Press, string | false>> = {
    reset: atHome && `The camera is where the preset ${name} has it`,
    previous: !views && 'No view before this one',
    next: !viewsAhead && 'No view after this one',
    descent: !enterable && `No black hole to go down to: ${why}`,
    frame: !drawn && `No hole to frame: ${why}`,
    switch: !placed && NOTHING_PLACED,
    centre: !placed ? NOTHING_PLACED : centred && `The ${standing} is in the middle already`,
    bench: benchEmpty && 'The Bench is empty: put a setting on it first',
    undo: !undos && 'Nothing to undo',
    redo: !redos && 'Nothing to redo',
    compare: !comparing && !changed && `Nothing to compare: these are ${name}'s settings`
  }
  return press => filming && !(filmed && (press === 'undo' || press === 'redo')) ? FILMED : idle[press] || undefined
}

// Whether the scene has the keyboard's focus, which its own keys wait for
function useSceneFocus () {
  const [focused, setFocused] = useState(() => document.activeElement === sceneCanvas())
  useLayoutEffect(() => {
    const sync = () => setFocused(document.activeElement === sceneCanvas())
    sync()
    window.addEventListener('focusin', sync)
    window.addEventListener('focusout', sync)
    return () => {
      window.removeEventListener('focusin', sync)
      window.removeEventListener('focusout', sync)
    }
  }, [])
  return focused
}

const UNDERLINED = 'underline decoration-subtle-foreground decoration-1 underline-offset-[3px]'

// How the card is used, over its rows: what a press does, and what the keys wait for
function Lead () {
  const focused = useSceneFocus()
  const covered = useFilmStore(state => state.open || state.inScene)
  return (
    <div data-controls-lead="" className="sticky top-[var(--card-head-top)] z-[5] -mb-px flex h-[var(--settings-head)] items-center border-b border-input bg-card pl-[1.625rem] pr-3">
      <p className="settings-note text-micro text-muted-foreground">
        {covered
          ? FILMED
          : COARSE
            ? 'Tap an underlined act, or use its gesture on the scene. Your last act is marked.'
            : focused
              ? 'Press an underlined act, or use its gesture or key on the scene. Your last act is marked.'
              : (
                <>
                  Press an underlined act. For the scene&apos;s keys,{' '}
                  <button type="button" onClick={() => sceneCanvas()?.focus({ preventScroll: true })} className={`${UNDERLINED} relative before:absolute before:-inset-y-1 before:inset-x-0 before:content-[''] hover:text-foreground focus-visible:-outline-offset-1`}>go to the scene</button>
                  {' '}first. Your last act is marked.
                </>
              )}
      </p>
    </div>
  )
}

// A group in the look of a category's (SettingsGroup), whole in its column and never folded
function Group ({ name, note, here = false, reset, children }: { name: string, note?: string, here?: boolean, reset?: ReactNode, children: ReactNode }) {
  return (
    <section aria-label={name} className="relative mt-4 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-input before:content-[''] first:mt-0">
      <div className={`flex h-7 items-center justify-between gap-3 pl-[1.625rem] ${reset ? 'pr-1.5' : 'pr-3'}`}>
        <h3 className="truncate font-heading text-label font-medium text-foreground">{name}</h3>
        {reset ?? <span className="shrink-0 text-micro text-muted-foreground">{here ? 'under the pointer' : note}</span>}
      </div>
      {children}
    </section>
  )
}

interface PressButtonProps {
  press: Press
  // Its whole name, where the words it shows are a part of it
  name?: string
  // Its gesture and its key, said after its name
  ways: string
  idle: string | undefined
  keys?: string
  onPress: (press: Press) => void
  className?: string
  children: ReactNode
}

// An act done by a press: underlined, as the aims of the scene's menu are. One with nothing to do stays in its place,
// dim, says why in its tip and to a screen reader, and when it is pressed
function PressButton ({ press, name, ways, idle, keys, onPress, className, children }: PressButtonProps) {
  return (
    <button
      type="button"
      data-press={press}
      aria-label={name}
      aria-disabled={idle !== undefined || undefined}
      aria-description={[ways, idle].filter(Boolean).join('. ') || undefined}
      aria-keyshortcuts={keys}
      title={idle}
      onClick={() => idle === undefined ? onPress(press) : sayOverScene(idle)}
      className={`${UNDERLINED} text-left aria-disabled:cursor-default aria-disabled:text-subtle-foreground aria-disabled:decoration-input ${className ?? ''}`}
    >
      {children}
    </button>
  )
}

// The words of a row of a few acts, each act's own word a button in its place
function aimed (does: string, aims: readonly Aim[]) {
  const parts: (string | Aim)[] = []
  let rest = does
  for (const aim of aims) {
    const at = rest.indexOf(aim.word)
    parts.push(rest.slice(0, at), aim)
    rest = rest.slice(at + aim.word.length)
  }
  return [...parts, rest].filter(part => part !== '')
}

// The words of a row that goes on from the one over it ("… finer"): the ellipsis is the eye's, and one who hears the row is
// told the whole
const goesOn = ({ does, said }: ControlRow) => said === undefined ? does : <><span aria-hidden="true">{does}</span><span className="sr-only">{said}</span></>

function Row ({ row, last, idleOf, onPress }: { row: ControlRow, last: boolean, idleOf: (press: Press) => string | undefined, onPress: (press: Press) => void }) {
  const ways = waysOf(row, COARSE)
  const { press, aims } = row
  return (
    <div
      data-control-last={last ? '' : undefined}
      // A row that is pressed is a finger's height where a finger presses it
      className={`relative grid min-h-[1.625rem] grid-cols-[1.5rem_minmax(0,1fr)_auto] items-center pr-3 data-[control-last]:bg-muted
        ${press || aims ? 'max-md:min-h-11 [@media(pointer:coarse)]:min-h-11' : ''} ${press && idleOf(press) === undefined ? 'hover:bg-foreground/[0.05]' : ''}`}
    >
      <span aria-hidden="true" className="flex justify-center">{last && <span className="h-[0.3125rem] w-[0.3125rem] bg-primary" />}</span>
      <dt className={`px-0.5 text-label leading-4 text-foreground ${aims ? '' : 'py-0.5'}`}>
        {press
          ? (
            <PressButton
              press={press}
              ways={ways.map(way => sayWay(way)).join(', ')}
              idle={idleOf(press)}
              onPress={onPress}
              // The press is the whole row's, and so is the focus's ring
              className="before:absolute before:inset-0 before:content-[''] focus-visible:outline-none focus-visible:before:outline focus-visible:before:outline-2 focus-visible:before:-outline-offset-2 focus-visible:before:outline-ring"
            >
              {row.does}
            </PressButton>
          )
          : aims
            ? aimed(row.does, aims).map((part, place) => typeof part === 'string'
              // Each button says its act whole: the ellipsis before them is the eye's
              ? <span key={place} aria-hidden={part.startsWith('…') || undefined}>{part}</span>
              : (
                <PressButton
                  key={part.press}
                  press={part.press}
                  name={part.name}
                  ways=""
                  keys={part.keys}
                  idle={idleOf(part.press)}
                  onPress={onPress}
                  className="-mx-0.5 h-[1.625rem] min-w-6 px-0.5 hover:bg-hover focus-visible:-outline-offset-2 max-md:h-11 [@media(pointer:coarse)]:-mx-1 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:px-1.5"
                >
                  {part.word}
                </PressButton>
              ))
            : goesOn(row)}
        {last && <span className="sr-only">, your last act</span>}
      </dt>
      {/* The press on a pressed row's gesture and key is the row's */}
      <dd className={`flex max-w-[13rem] flex-wrap items-center justify-end gap-x-2.5 gap-y-0.5 pl-3 ${press ? 'pointer-events-none' : ''}`}>
        {ways.map(way => <Keys key={way.join(' ')} keys={way} />)}
      </dd>
    </div>
  )
}

function HandSettings () {
  const hand = useWorkspace(state => state.hand)
  const { setHand } = useWorkspace.getState()
  const moved = HAND_ROWS.filter(key => hand[key] !== HAND[key])
  // The hand's settings are the deck's, and no step of the settings' history holds them
  const reset = <ResetAll count={moved.length} of="the controls" step={false} onReset={() => setHand(Object.fromEntries(moved.map(key => [key, HAND[key]])))} />
  return (
    <Group name="Control settings" reset={reset}>
      {PACES.map(({ key, label, hint }) => (
        <SliderControl
          key={key}
          id={`hand-${key}`}
          label={label}
          value={hand[key]}
          min={HAND_PACE.min}
          max={HAND_PACE.max}
          step={HAND_PACE.step}
          curve="log"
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
  const keys = useWorkspace(state => state.hand.keys)
  const doing = useScenePointerStore(state => state.doing)
  const onHole = useScenePointerStore(state => state.overHole || state.overEdge || state.handle !== '' || state.second)
  const stead = useParticleStore(steadOf)
  const leans = useParticleStore(planetAtCentre)
  const name = useParticleStore(placedOf)
  const turn = useParticleStore(turnWords)
  const aims = useActs(leans ? 'planetRoll' : 'spinTilt')
  const rides = useActs('blackHoleDepth')
  const flies = useActs('baseSpeed')
  const paired = useActs('companionDistance')
  const starts = useActs('spawnX')
  const idleOf = useIdle()
  const listRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrow()
  const groups = controlGroups({ following, descending, trackpad, mouseLook, keys, narrow, stead, leans, name, turn, aims, rides, flies, paired, starts })
    .map(entry => ({ ...entry, rows: entry.rows.filter(row => isListed(row, COARSE)) }))
    .filter(entry => entry.rows.length > 0)

  // The way down and the way out are one key's, in two groups that take each other's place: the focus goes from the row
  // that was pressed to the one that came for it
  const crossing = useRef(false)
  useLayoutEffect(() => {
    if (crossing.current) listRef.current?.querySelector<HTMLElement>('[data-press="descent"]')?.focus()
    crossing.current = false
  }, [descending])
  // A card in one column is longer than the screen: the row of the last act comes into sight, as the card opens and as
  // another act is made
  useEffect(() => {
    listRef.current?.querySelector('[data-control-last]')?.scrollIntoView({ block: 'nearest' })
  }, [doing])
  const press = (what: Press) => {
    crossing.current = what === 'descent'
    PRESSES[what]()
  }

  return (
    <div ref={listRef} data-controls-list="">
      <Lead />
      <div className="pane-columns pb-2">
        {groups.map(({ group, id, note, rows }) => (
          <Group key={id ?? group} name={group} note={COARSE ? undefined : note} here={id === STEAD_GROUP && onHole}>
            <dl>
              {rows.map(row => <Row key={row.press ?? row.does} row={row} last={row.act !== undefined && row.act === doing} idleOf={idleOf} onPress={press} />)}
            </dl>
          </Group>
        ))}
        <HandSettings />
      </div>
    </div>
  )
}

export default ControlsList
