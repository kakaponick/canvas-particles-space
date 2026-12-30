import { ClipboardPaste, Copy, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CAMERA_LOOP_KEYS, cameraLoops, longestRound, type CameraLoopKey } from '../../lib/camera_loops'
import { LOOP_SECONDS, loopOf, loopsText } from '../../lib/knob_loops'
import { loopWords, readRound, roundWords } from '../../lib/loop_words'
import { namesTold, settingName } from '../../lib/setting_names'
import { SIMULATION_SETTING_SPECS } from '../../lib/simulation_specs'
import { copyView, dropFlight, flightReady, fly, markFlight, paceCamera, pasteView, stopCamera, toggleCameraLoop, useFlight } from '../../store/camera_motion_store'
import { useFilmStore } from '../../store/film_store'
import { pressLoop, useLoopEditor } from '../../store/loop_store'
import { useParticleStore } from '../../store/particle_store'
import { sayOverScene } from '../../store/scene_pointer_store'
import { useWorkspace } from '../../store/workspace_store'
import { SettingsRow, SettingsSwitch } from '../controls/settings_section'
import SliderControl from '../controls/slider_control'

// The Camera Motion card (the button over the scene, the scene's menu, the palette): the camera made to move by itself. The pace
// of all that moves stands first, being what a hand goes back to; then a flight there and back between two views it sets; then
// each parameter of the camera with its own switch, a press on its words opening its loop (loop_editor.tsx); and the view, with
// its scene and its motion, copied to be passed on. The scene stays the hand's beside it. Every line keeps its slot whatever
// moves, so nothing in the card shifts. A chunk of its own, fetched when it is first opened

const HEAD = 'px-[1.625rem] pb-1 pt-3 font-heading text-label font-medium text-foreground'
const NOTE = 'min-h-8 text-micro leading-4 text-muted-foreground'
const nameOf = (key: string) => (SIMULATION_SETTING_SPECS as Record<string, { label: string }>)[key].label

// What moves now, in a line, and the one press that ends it all
function Moving () {
  const text = useParticleStore(state => state.loops)
  const paused = useParticleStore(state => state.isPaused)
  const loops = cameraLoops(text)
  const still = loops.length === 0
  return (
    <div className="flex h-[var(--settings-head)] items-center gap-2 border-b border-input pl-[1.625rem] pr-3">
      <p role="status" className="line-clamp-2 min-w-0 flex-1 text-micro leading-4 text-muted-foreground">
        {still ? 'The camera stands still' : `${paused ? 'Held by the pause' : 'Moving'}: ${namesTold(loops.map(loop => nameOf(loop.key)))}`}
      </p>
      <Button
        variant="outline"
        size="sm"
        aria-disabled={still || undefined}
        title={still ? 'Nothing moves the camera' : 'Stop the camera where it is now'}
        onClick={() => { if (stopCamera()) sayOverScene('The camera stands still') }}
      >
        <Square aria-hidden="true" className="fill-current" strokeWidth={2} />
        Stop
      </Button>
    </div>
  )
}

// A flight's two views, each set by standing there: first the one, then, once the hand has taken the camera away, the other.
// The two buttons share one slot, and the note says the step
function Flight () {
  const from = useFlight(state => state.from)
  const ready = useParticleStore(state => flightReady(state, from))
  return (
    <section aria-label="Between two views">
      <h3 className={HEAD}>Between two views</h3>
      <div className="px-[1.625rem]">
        <p role="status" className={NOTE}>
          {from === null
            ? 'Set the first view on the scene, then mark it.'
            : ready
              ? 'This is the second view. Move on, or fly.'
              : 'Marked. Now move the camera to the second view.'}
        </p>
        <div className="mt-1.5 flex gap-1.5">
          {from === null
            ? <Button variant="outline" className="flex-1" title="The camera will fly between this view and the next one you set" onClick={markFlight}>Mark this view</Button>
            : (
              <>
                <Button
                  className="flex-1"
                  aria-disabled={!ready || undefined}
                  title={ready ? 'Back and forth between the two views, starting from the one on the screen' : 'The camera has not moved from the first view yet'}
                  onClick={() => { if (ready) fly() }}
                >
                  Fly between views
                </Button>
                <Button variant="ghost" title="Forget the first view" onClick={dropFlight}>Cancel</Button>
              </>
            )}
        </div>
      </div>
    </section>
  )
}

// The length of a round of all that moves: loops of several lengths keep their proportion, so what goes together still does
function Pace () {
  const text = useParticleStore(state => state.loops)
  const loops = cameraLoops(text)
  const longest = longestRound(loops)
  const apart = loops.some(loop => loop.seconds !== longest)
  return (
    <div className="pt-2">
      <SliderControl
        id="camera-round"
        // With nothing moving it has no value to copy and a pasted one would pace nothing: no menu. While it has one it names no
        // field of a body, so its menu offers no explanation that is not written
        part={loops.length === 0 ? 'cameraRound' : undefined}
        description={loops.length === 0 ? undefined : apart ? 'The longest of the rounds; the others keep their proportion to it' : 'How long one round of the motion takes'}
        label={apart ? 'Longest round' : 'One round'}
        idle={loops.length === 0 ? 'nothing moves the camera' : undefined}
        value={longest || LOOP_SECONDS.min}
        min={LOOP_SECONDS.min}
        max={LOOP_SECONDS.max}
        step={LOOP_SECONDS.step}
        curve="log"
        formatValue={value => loops.length === 0 ? '\u2013' : roundWords(value)}
        readValue={readRound}
        entryText={roundWords}
        onChange={(seconds) => { if (loops.length > 0) paceCamera(seconds) }}
      />
    </div>
  )
}

function Parameter ({ of: key }: { of: CameraLoopKey }) {
  const loop = useParticleStore(state => loopOf(state.loops, key))
  const name = nameOf(key)
  // The editor under this card's row, and not under the setting's own on another card
  const open = useLoopEditor(state => state.open !== null && state.open.key === key && state.open.row.closest('[data-motion-card]') !== null)
  return (
    <SettingsRow
      label={name}
      spokenLabel={settingName(key)}
      help="Whether it moves by itself, in rounds"
      valueText={loop ? loopWords(loop) : undefined}
      copyLabel="Copy the loop"
      onCopy={() => loop ? loopsText([loop]) : ''}
    >
      {describedBy => (
        <>
          {loop && (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              title={`${settingName(key)}: ${loopWords(loop)}. Press to change it`}
              onClick={(event) => {
                const row = event.currentTarget.closest<HTMLElement>('.row')
                if (row) pressLoop(key, row)
              }}
              className="flex h-full max-w-[7.75rem] items-center truncate px-1 font-mono text-data tabular-nums text-muted-foreground underline decoration-subtle-foreground decoration-1 underline-offset-[3px] hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground focus-visible:-outline-offset-2"
            >
              {shortWords(loop.way, loop.to === undefined ? '' : SIMULATION_SETTING_SPECS[key].format(loop.to))}
            </button>
          )}
          <SettingsSwitch on={loop !== null} onToggle={() => toggleCameraLoop(key, loop === null)} label={`${settingName(key)} moves by itself`} describedBy={describedBy} />
        </>
      )}
    </SettingsRow>
  )
}

const shortWords = (way: string, to: string) => way === 'round' ? 'circle up' : way === 'back' ? 'circle down' : way === 'formula' ? 'formula' : way === 'swing' ? `to ${to} and back` : `to ${to} one way`

// The same copy, opening where it is pasted with less over the scene: each a press of its own, no setting to leave on
function CopyWith () {
  const empty = useWorkspace(state => state.pinned.length === 0)
  return (
    <div role="group" aria-label="Copy view with" className="mt-1.5 flex items-center gap-1.5">
      <span aria-hidden="true" className="shrink-0 text-micro text-muted-foreground">Copy with</span>
      <Button
        variant="outline"
        className="min-w-0 flex-1"
        aria-disabled={empty || undefined}
        title={empty ? 'The Bench is empty: put a setting on it first' : 'It opens with your Bench as the only panel'}
        onClick={() => copyView('bench')}
      >
        Bench only
      </Button>
      <Button variant="outline" className="min-w-0 flex-1" title="It opens as a clean picture; H brings the interface back" onClick={() => copyView('none')}>No interface</Button>
    </div>
  )
}

function MotionCard () {
  // A film moves the camera by its own timeline
  const film = useFilmStore(state => state.open || state.inScene)
  if (film) return <p className="px-[1.625rem] py-3 text-label leading-5 text-muted-foreground">A film moves the camera by its timeline. Close it to move the scene&rsquo;s own.</p>
  return (
    <div data-motion-card="">
      <Moving />
      <Pace />
      <Flight />
      <section aria-label="One by one">
        <h3 className={HEAD}>One by one</h3>
        {CAMERA_LOOP_KEYS.map(key => <Parameter key={key} of={key} />)}
      </section>
      <section aria-label="Share" className="px-[1.625rem] pb-3 pt-3">
        <p className={NOTE}>A copied view is the whole scene as it stands: settings, camera, motion and this moment.</p>
        <div className="mt-1.5 flex gap-1.5">
          <Button variant="outline" className="flex-1" onClick={() => copyView()}><Copy aria-hidden="true" />Copy view</Button>
          <Button variant="outline" className="flex-1" title="Lay the view the clipboard holds" onClick={() => pasteView()}><ClipboardPaste aria-hidden="true" />Paste view</Button>
        </div>
        <CopyWith />
      </section>
    </div>
  )
}

export default MotionCard
