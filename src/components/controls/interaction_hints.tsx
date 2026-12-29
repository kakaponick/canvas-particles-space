import { useEffect, useRef, useState } from 'react'
import { markUsed, useScenePointerStore } from '../../store/scene_pointer_store'
import { useParticleStore } from '../../store/particle_store'
import { useFilmStore } from '../../store/film_store'
import { useActs } from '../../store/setting_inert'
import { toggleControls, useWorkspace } from '../../store/workspace_store'
import { isDescending } from '../../lib/descent_camera'
import { sayWay } from '../../lib/key_ways'
import { planetAtCentre } from '../../lib/hole_handles'
import { capital, fullNameOf, placedOf, steadOf, turnWords } from '../../lib/stead_words'
import { useClearPlace } from '../../hooks/use_clear_place'
import { useNarrow } from '../../hooks/use_narrow'
import { useSceneWaits } from '../../hooks/use_scene_waits'
import { CONTROLS_TITLE } from '../deck/cards'

// How long the line says the viewer's switch of the hole, ms; a value the hand moved, and a word from
// elsewhere, say how long themselves (scene_pointer_store.ts)
const SWITCH_SHOWN_MS = 2000
// The gap between the line of a wait and what is said over it while the scene waits, CSS pixels
const OVER_WAIT = 12
// What follows a said line is a value (a number, a colour, a name) or a note in words, such as the way back:
// three words or more are a note, set as the line is and not as a number
const isNote = (text: string) => text.split(/\s+/).filter(word => /^[A-Za-z+;',.]+$/.test(word)).length >= 3
// The gestures not tried yet that the line names at once, so they and the way to the sheet stand on one line
// of the plate at a desktop's widths: the rest come as these retire
const HINTS_AT_ONCE = 3
const SIZING = `${sayWay(['Alt'])} + scroll`

const isTouchScreen = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

// Whether the scene holds the keyboard's focus: a Tab landed on it, or a key was pressed on it after a click
function useSceneKeyboardFocus () {
  const [focused, setFocused] = useState(false)
  useEffect(() => {
    const sync = () => {
      const active = document.activeElement
      setFocused(active instanceof HTMLCanvasElement && active.matches(':focus-visible'))
    }
    window.addEventListener('focusin', sync)
    window.addEventListener('focusout', sync)
    window.addEventListener('keyup', sync)
    return () => {
      window.removeEventListener('focusin', sync)
      window.removeEventListener('focusout', sync)
      window.removeEventListener('keyup', sync)
    }
  }, [])
  return focused
}

// The deck counts as found once a card is opened from it or the palette takes the focus: its hint retires
function useDeckFound () {
  useEffect(() => {
    const unsubscribe = useWorkspace.subscribe((state, previous) => {
      if ((state.peek && state.peek !== previous.peek) || (state.list && state.list !== previous.list) || state.open.length > previous.open.length) markUsed('deck')
    })
    const handleFocus = (event: FocusEvent) => {
      if (event.target instanceof Element && event.target.matches('[data-palette]')) markUsed('deck')
    }
    window.addEventListener('focusin', handleFocus)
    return () => {
      unsubscribe()
      window.removeEventListener('focusin', handleFocus)
    }
  }, [])
}

// The scene's foot, between the stacks: the hints and what is said in their place stand clear of the cards and of the
// view's controls there (use_clear_place.ts)
function sceneFoot () {
  const width = window.innerWidth
  let left = 0
  let right = width
  for (const stack of document.querySelectorAll('[data-stack]')) {
    const box = stack.getBoundingClientRect()
    if (box.width === 0) continue
    if (box.left < width / 2) left = Math.max(left, box.right)
    else right = Math.min(right, box.left)
  }
  return { left, right, off: width >= 640 ? 32 : 80, from: { left: 0, off: 0 } }
}
// The line of a wait (scene_waits.tsx) stands where the hints stand, and a word said while the scene waits stands above
// it (data-raised), whether it is one line or two
const raised = (element: HTMLElement) => element.dataset.raised !== undefined
  ? (document.querySelector<HTMLElement>('[data-scene-waits]')?.offsetHeight ?? 0) + OVER_WAIT
  : 0
const FOOT = { region: sceneFoot, clearOf: '[data-card], [data-scene-nav]', also: '[data-scene-waits]', raised }

// Bottom line of hints: while a hand carries the hole, how to let it go or take it back; while the mouse
// rests on a hole it can pick up or on its rim, what it can do there; the scene's keys while it holds the
// keyboard's focus; otherwise the gestures the visitor has not tried yet (scene_pointer_store.ts, kept with
// the browser), three at once, after the deck's own line until the deck is found, and last the way to the
// sheet of every control, there while a hint or the keys are: once every hint has retired nothing stands over
// the picture, and the bar's menu and the ? key open the sheet. A film playing in the scene has its words
// where these stand, so they fade out while it plays; and they give way to the line that tells what the scene
// waits for while it waits (scene_waits.tsx): they leave at once and come back once that line has faded, as
// the two stand in one place. A card over their place sends them clear of it (useClearPlace). While Mouse Look has
// the mouse its own two stand there, till each is used
function InteractionHints () {
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const waits = useSceneWaits()
  const waiting = waits.settling || waits.waiting
  const hidden = useWorkspace(state => state.hidden)
  const narrow = useNarrow()
  // A card stands: on a narrow screen it is the sheet along the foot
  const carded = useWorkspace(state => state.peek !== null || state.list !== null || state.open.length > 0)
  const following = useParticleStore(state => state.blackHoleFollowing)
  const used = useScenePointerStore(state => state.used)
  const overHole = useScenePointerStore(state => state.overHole)
  const overEdge = useScenePointerStore(state => state.overEdge)
  const carrying = useScenePointerStore(state => state.carrying)
  const second = useScenePointerStore(state => state.second)
  const handle = useScenePointerStore(state => state.handle)
  const handling = useScenePointerStore(state => state.handling)
  // The disc the flight begins in stands over the scene to be placed
  const placing = useScenePointerStore(state => state.placing && state.start)
  // Mouse Look: a click on the scene gives the camera the mouse, and does nothing else
  const mouseLook = useWorkspace(state => state.hand.mouseLook) && !isTouchScreen
  const looking = useScenePointerStore(state => state.looking)
  const keyboard = useSceneKeyboardFocus()
  const descending = useParticleStore(isDescending)
  // What stands at the hole's place: what a turn of the camera does there, its name, and whether a hand can take it
  const turn = useParticleStore(turnWords)
  const name = useParticleStore(placedOf)
  const fullName = useParticleStore(fullNameOf)
  const stead = useParticleStore(steadOf)
  const planet = useParticleStore(planetAtCentre)
  // What a hand moves here: a handle, the flight (the gates of their settings)
  const aims = useActs(planet ? 'planetRoll' : 'spinTilt')
  const rides = useActs('blackHoleDepth')
  const flies = useActs('baseSpeed')
  const handled = (stead !== '' || planet) && (aims || rides)
  useDeckFound()

  const deck = !used.deck && (isTouchScreen ? 'Settings are in the bar above' : '/ finds anything here')
  const look = mouseLook && 'Click the scene to look round'
  const orbit = !used.orbit && `${isTouchScreen ? 'Swipe' : 'Drag'} to ${turn}`
  // The camera goes down into the hole: the hand does other things there
  const hints = descending
    ? [
      look,
      !used.descend && (isTouchScreen ? 'Pinch open to go down' : 'Scroll up to go down'),
      !used.gaze && (isTouchScreen ? 'Swipe to look round' : 'Drag to look round')
    ]
    : isTouchScreen
      ? [deck, orbit, stead && !used.drag && `Drag the ${name}`, !used.zoom && 'Pinch to zoom', !used.pan && 'Two fingers slide the view',
        !used.frame && 'Double-tap to zoom in', !used.menu && 'Press and hold for the menu', handled && !used.handle && `Tap the ${name} for its handles`]
    // A mouse picks up an anchored black hole alone: a following one is already under it
      : [
        look,
        deck,
        orbit,
        !used.zoom && 'Scroll to zoom',
        !used.pan && 'Right-drag to slide the view',
        stead && following && !used.move && `Move the pointer to move the ${name}`,
        stead && following && !used.click && !mouseLook && `Click to anchor the ${name}`,
        stead && !following && !used.drag && `Drag the ${name}`,
        stead && !following && !used.size && 'Drag its rim to size it',
        handled && !following && !used.handle && `Rest on the ${name} for its handles`,
        !used.frame && !mouseLook && 'Double-click to zoom in',
        !used.menu && 'Right-click for the menu',
        flies && !used.scroll && 'Shift + scroll for speed'
      ]
  // The keys most used on the focused scene; the sheet, a key away, lists them all
  const keys = descending ? ['+ − go down and up', 'Space lets the camera go down', 'Arrows look round', 'G leaves the descent'] : [
    `Arrows ${turn}`,
    '+ − zoom',
    ...(stead ? [`F frames the ${name}`, following ? `Enter anchors the ${name}` : `Enter lets the ${name} follow`] : []),
    'Home resets the view'
  ]
  // The hand on the hole speaks before the keys: a mouse resting on it is about to use it
  const phrases = looking
    ? [!used.lookFree && 'Click to free the mouse', !used.lookPace && 'Hold and scroll to turn faster or slower'].filter((hint): hint is string => Boolean(hint))
    : handling
      ? (isTouchScreen ? ['Lift to set it'] : ['Release to set it', 'Esc or right-click puts it back'])
      : handle === 'axis'
        ? planet ? ['Drag the tip to lean the planet\'s axis', 'Its length is Facing Latitude'] : ['Drag the tip to lay the spin\'s axis', 'Its length is Spin Tilt']
        : handle === 'depth'
          ? [`Drag the knob for the ${name}'s depth`]
          : handle === 'start'
            ? ['Drag to move where particles start', 'Shift keeps to one line']
            : handle === 'spread'
              ? ['Drag the rim to widen the start']
              : placing
                ? ['Drag the ring\'s middle to move the start', 'Its rim to widen it', isTouchScreen ? 'Tap beside it when done' : 'Click beside it when done']
                : carrying
                  ? (isTouchScreen ? ['Lift to drop'] : ['Release to drop', 'Esc or right-click puts it back'])
                  : second
                    ? ['Drag to place the second hole']
                    : overEdge
                      ? [`Drag the rim to size the ${name}`, `${SIZING} sizes it too`]
                      : overHole
                        ? [`Drag to move the ${name}`, `Its rim or ${SIZING} sizes it`, ...(mouseLook ? ['Click to look round'] : ['Click to let it follow', 'Double-click to frame it'])]
                        : keyboard
                          ? look ? [look, ...keys] : keys
                          : hints.filter((hint): hint is string => Boolean(hint)).slice(0, HINTS_AT_ONCE)
  // What the pointer is on, or the hand holds: its words come at once, where the idle hints come slowly
  const pointed = carrying || overHole || overEdge || handle !== '' || handling || second || placing
  // The way to every control ends the line while the line has a hint or the keys to end, a button for a
  // finger, which has no question mark
  const sheet = !pointed && !looking && (keyboard || hints.some(Boolean))

  // The viewer's own switch of the hole on the scene (a click, Enter), said in this line in
  // place of the hints for a moment: never a preset, saved settings or a film, which switch it with no word
  const switched = useScenePointerStore(state => state.switched)
  const [confirming, setConfirming] = useState(false)
  useEffect(() => {
    if (switched === 0) return
    setConfirming(true)
    const timer = window.setTimeout(() => setConfirming(false), SWITCH_SHOWN_MS)
    return () => window.clearTimeout(timer)
  }, [switched])

  // A value the hand moved that the picture does not show as a number (the zoom, the speed, the hole's size),
  // said the same way, and for as long as the hand keeps moving it
  const said = useScenePointerStore(state => state.said)
  const saidValue = useScenePointerStore(state => state.saidValue)
  const saidValues = useScenePointerStore(state => state.saidValues)
  const told = useScenePointerStore(state => state.told)
  const spoken = useScenePointerStore(state => state.spoken)
  const [saying, setSaying] = useState(false)
  useEffect(() => {
    if (told === 0) return
    setSaying(true)
    const timer = window.setTimeout(() => setSaying(false), useScenePointerStore.getState().saidFor)
    return () => window.clearTimeout(timer)
  }, [told])

  // What was said last stays through its fade
  const spokeOfHole = useRef(false)
  if (saying) spokeOfHole.current = false
  else if (confirming) spokeOfHole.current = true

  const lineRef = useRef<HTMLDivElement>(null)
  const sayRef = useRef<HTMLParagraphElement>(null)
  const [refs] = useState(() => [lineRef, sayRef] as const)
  // The view's controls come and go with these, and a thing that came since is watched for its size
  useClearPlace(refs, { ...FOOT, key: [openingOver, filmInScene, hidden, descending].join() })

  // The line of hints leaves with the deck put away, which is for judging the picture with nothing over it,
  // and on a narrow screen while a card stands: there is no room for both over the hole. A word said (a step
  // taken back, a value moved) still shows, over the line of a wait where the scene waits
  const sayable = openingOver && !filmInScene
  const shown = sayable && !waiting && !hidden && !(narrow && carded)
  const lineShown = shown && !confirming && !saying && (phrases.length > 0 || sheet)
  const holeSaid = `${capital(fullName)} ${following ? 'follows the pointer' : 'anchored'}`
  return (
    <>
      <div
        ref={lineRef}
        data-scene-hints=""
        aria-hidden={lineShown ? undefined : true}
        // On a plate of the ground, as the controls over the scene are, so its words hold over the brightest
        // picture; the plate is as wide as its words. It gives way at once to what is said in its place, so
        // the two never show through one another, and leaves slowly otherwise
        className={`fixed bottom-20 sm:bottom-8 left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex w-max max-w-[min(84vw,calc(100vw_-_var(--dock-left)_-_var(--dock-right)_-_2rem),40rem)] flex-wrap justify-center gap-x-5
          rounded-sm bg-background/75 px-3 py-0.5 forced-colors:bg-[Canvas] text-label leading-6 text-foreground
          pointer-events-none transition-opacity ease-out ${waiting ? 'opacity-0 duration-200' : lineShown ? (pointed ? 'opacity-100 duration-150' : 'opacity-100 duration-700 delay-500') : confirming || saying ? 'opacity-0 duration-100' : 'opacity-0 duration-700'}`}
      >
        {/* A line breaks between phrases, never inside one, and the gap alone parts them, so no separator is
            left hanging at the end of a line */}
        {phrases.map(phrase => <span key={phrase} className="whitespace-nowrap">{phrase}</span>)}
        {sheet && (
          <button
            type="button"
            tabIndex={lineShown ? undefined : -1}
            aria-keyshortcuts="?"
            onClick={event => toggleControls(event.currentTarget)}
            // A finger's target reaches past the words
            className={`relative whitespace-nowrap text-foreground underline decoration-subtle-foreground decoration-1 underline-offset-[3px] transition-colors duration-100 hover:decoration-foreground
              [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-x-2 [@media(pointer:coarse)]:before:-inset-y-2.5 [@media(pointer:coarse)]:before:content-[''] ${lineShown ? 'pointer-events-auto' : ''}`}
          >
            {isTouchScreen ? CONTROLS_TITLE : `? for ${CONTROLS_TITLE.toLowerCase()}`}
          </button>
        )}
      </div>
      {/* The switch confirmed, or a moved value said, where the hints stand, so nothing over the scene overlaps
          it: the hole's own place moves, and the bar and the sheet hold the top and the foot. The hole's state
          is its mark's form: filled while the hole follows, hollow while it is anchored. Each setting the hand
          moves is a column, its name over its number, however many there are: the gap alone parts them, and a
          number that gains a digit moves nothing, as its column has the room. Words longer than a narrow screen go
          on under themselves */}
      <p
        ref={sayRef}
        aria-hidden="true"
        data-raised={waiting ? '' : undefined}
        className={`fixed ${waiting ? 'bottom-[8.75rem] sm:bottom-[4.75rem]' : 'bottom-20 sm:bottom-8'} left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex w-max max-w-[min(84vw,calc(100vw_-_var(--dock-left)_-_var(--dock-right)_-_2rem))] flex-wrap items-center justify-center ${spokeOfHole.current ? 'gap-x-2' : saidValues.length > 0 ? 'gap-x-6' : 'gap-x-3'} break-words text-center rounded-sm border border-input bg-background/85 px-3 py-1
          text-label leading-6 text-foreground pointer-events-none transition-opacity ${sayable && (confirming || saying) ? 'opacity-100 duration-100' : 'opacity-0 duration-300'}`}
      >
        {spokeOfHole.current && <span className={`h-2 w-2 rounded-full border border-foreground ${following ? 'bg-primary' : 'bg-transparent'}`} />}
        {/* What the hand moves now speaks over the switch it made before */}
        {spokeOfHole.current || saidValues.length === 0
          ? <span className="min-w-0">{spokeOfHole.current ? holeSaid : said}</span>
          : saidValues.map(([name, value]) => (
            <span key={name} className="flex flex-col whitespace-nowrap text-left">
              <span className="leading-4 text-muted-foreground">{name}</span>
              <span className="min-w-[6ch] font-mono text-title font-medium leading-5 tabular-nums">{value}</span>
            </span>
          ))}
        {!spokeOfHole.current && saidValue !== '' && (isNote(saidValue)
          ? <span className="text-muted-foreground">{saidValue}</span>
          : <span className="font-mono text-data font-medium tabular-nums">{saidValue}</span>)}
      </p>
      {/* A value the hand moved is the pointer's own word; the keys tell a screen reader theirs (the scene's status) */}
      <p role="status" className="sr-only">{saying && spoken ? `${said} ${saidValue}` : confirming ? holeSaid.toLowerCase() : ''}</p>
    </>
  )
}

export default InteractionHints
