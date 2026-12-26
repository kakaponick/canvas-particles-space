import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { markUsed, useScenePointerStore } from '../../store/scene_pointer_store'
import { useParticleStore } from '../../store/particle_store'
import { useFilmStore } from '../../store/film_store'
import { toggleControls, useWorkspace } from '../../store/workspace_store'
import { isDescending } from '../../lib/descent_camera'
import { useNarrow } from '../../hooks/use_narrow'
import { useSceneWaits } from '../../hooks/use_scene_waits'

// How long the line says the viewer's switch of the hole, ms; a value the hand moved, and a word from
// elsewhere, say how long themselves (scene_pointer_store.ts)
const SWITCH_SHOWN_MS = 2000
// How far over the line of a wait a word said while the scene waits stands, CSS pixels
const RAISED = 44
// What follows a said line is a value (a number, a colour, a name) or a note in words, such as the way back:
// three words or more are a note, set as the line is and not as a number
const isNote = (text: string) => text.split(/\s+/).filter(word => /^[A-Za-z+;',.]+$/.test(word)).length >= 3
// The gestures not tried yet that the line names at once, so they and the way to the sheet stand on one line
// of the plate at a desktop's widths: the rest come as these retire
const HINTS_AT_ONCE = 3
// The line's room from the free frame's sides and from what it moves clear of, and the narrowest it is put in
// beside a card before it goes above it instead, CSS pixels
const SIDE_ROOM = 16
const CLEAR_ROOM = 12
const NARROWEST = 240
// The nearest the line's plate comes to the window's edge, CSS pixels
const EDGE_ROOM = 8
// How long a card takes to come in (card-in, index.css), ms: the place is measured again once it stands
const CARD_IN_MS = 200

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

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

// The line's place: at the scene's foot, centred on what the stacks leave free, unless a card stands there (a
// peek, a floating card, a phone's sheet) or the view's controls do: then on the free side of them, the side
// that holds the middle or else the wider, and where neither has room for it, above them. Written to the
// elements' own style, and measured when the deck changes, the window does or the line's words do, never a
// frame; the first element is the line, the rest stand where it stands
function useClearPlace (refs: readonly RefObject<HTMLElement | null>[]) {
  const place = useRef(() => {})
  place.current = () => {
    const line = refs[0].current
    if (!line) return
    const width = window.innerWidth
    const height = window.innerHeight
    let left = 0
    let right = width
    for (const stack of document.querySelectorAll('[data-stack]')) {
      const rect = stack.getBoundingClientRect()
      if (rect.width === 0) continue
      if (rect.left < width / 2) left = Math.max(left, rect.right)
      else right = Math.min(right, rect.left)
    }
    const natural = Math.min(0.84 * width, right - left - 2 * SIDE_ROOM, 40 * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16))
    const middle = (left + right) / 2
    const lineHeight = line.offsetHeight
    // Its widest phrase with the plate's own padding
    const style = getComputedStyle(line)
    let widest = 0
    for (const phrase of line.children) widest = Math.max(widest, (phrase as HTMLElement).offsetWidth)
    widest += (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0)
    const obstacles: Box[] = []
    for (const element of document.querySelectorAll('[data-card], [data-scene-nav]')) {
      if (element.closest('[data-stack]')) continue
      const rect = element.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) obstacles.push(rect)
    }
    let bottom = width >= 640 ? 32 : 80
    let spot: { centre: number, width: number } | null = null
    let moved = false
    for (let round = 0; round < 4 && !spot; round++) {
      const top = height - bottom - lineHeight
      const hits = obstacles.filter(box => box.top < height - bottom + CLEAR_ROOM && box.bottom > top - CLEAR_ROOM &&
        box.right > left + SIDE_ROOM && box.left < right - SIDE_ROOM)
      if (hits.length === 0) {
        spot = { centre: middle, width: natural }
        break
      }
      moved = true
      let spans: [number, number][] = [[left + SIDE_ROOM, right - SIDE_ROOM]]
      for (const box of hits) {
        spans = spans.flatMap(([from, to]): [number, number][] => {
          const cutFrom = box.left - CLEAR_ROOM
          const cutTo = box.right + CLEAR_ROOM
          if (cutTo <= from || cutFrom >= to) return [[from, to]]
          return [[from, Math.min(to, cutFrom)], [Math.max(from, cutTo), to]].filter(([a, b]) => b > a) as [number, number][]
        })
      }
      // A place beside them holds the line's widest phrase whole, which never breaks: narrower, the phrase
      // would run out of the plate and under the card (large text)
      const roomy = spans.filter(([from, to]) => to - from >= Math.max(Math.min(NARROWEST, natural), widest))
      const span = roomy.find(([from, to]) => from <= middle && middle <= to) ?? roomy.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0]))[0]
      if (span) {
        const spanWidth = Math.min(span[1] - span[0], natural)
        const centre = Math.min(Math.max(middle, span[0] + spanWidth / 2), span[1] - spanWidth / 2)
        spot = { centre: Math.max(centre, EDGE_ROOM + spanWidth / 2), width: spanWidth }
        break
      }
      bottom = height - Math.min(...hits.map(box => box.top)) + CLEAR_ROOM
    }
    // The line of a wait (scene_waits.tsx) stands where the hints stand, and a word said while the scene
    // waits stands a line above it (data-raised)
    const placed = [...refs.map(ref => ref.current), document.querySelector<HTMLElement>('[data-scene-waits]')]
    for (const [index, element] of placed.entries()) {
      if (!element) continue
      // Unmoved, the line keeps the place its classes give it
      element.style.left = moved && spot ? `${Math.round(spot.centre)}px` : ''
      element.style.bottom = moved ? `${Math.round(bottom + (element.dataset.raised !== undefined ? RAISED : 0))}px` : ''
      // The place is the most the line takes: its plate stays as wide as its words
      if (index === 0) element.style.maxWidth = moved && spot ? `${Math.round(spot.width)}px` : ''
    }
  }
  // After every drawing of the line: its words may have changed its height
  useLayoutEffect(() => place.current())
  useEffect(() => {
    let timer = 0
    const again = () => {
      place.current()
      window.clearTimeout(timer)
      timer = window.setTimeout(() => place.current(), CARD_IN_MS)
    }
    const cards = new ResizeObserver(() => place.current())
    const watchCards = () => {
      cards.disconnect()
      for (const element of document.querySelectorAll('[data-card], [data-scene-nav]')) cards.observe(element)
    }
    const unsubscribe = useWorkspace.subscribe(() => {
      // The deck draws its change first
      requestAnimationFrame(() => {
        watchCards()
        again()
      })
    })
    const line = refs[0].current
    const own = new ResizeObserver(() => place.current())
    if (line) own.observe(line)
    window.addEventListener('resize', again)
    watchCards()
    return () => {
      unsubscribe()
      cards.disconnect()
      own.disconnect()
      window.clearTimeout(timer)
      window.removeEventListener('resize', again)
    }
  }, [refs])
}

// Bottom line of hints: while a hand carries the hole, how to let it go or take it back; while the mouse
// rests on a hole it can pick up or on its rim, what it can do there; the scene's keys while it holds the
// keyboard's focus; otherwise the gestures the visitor has not tried yet (scene_pointer_store.ts, kept with
// the browser), three at once, after the deck's own line until the deck is found, and last the way to the
// sheet of every control, there while a hint or the keys are: once every hint has retired nothing stands over
// the picture, and the bar's ? and the key open the sheet. A film playing in the scene has its words
// where these stand, so they fade out while it plays; and they give way to the line that tells what the scene
// waits for while it waits (scene_waits.tsx): they leave at once and come back once that line has faded, as
// the two stand in one place. A card over their place sends them clear of it (useClearPlace). While Mouse Look has
// the mouse nothing stands there: the browser says itself how to free it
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
  // Mouse Look: a click on the scene gives the camera the mouse, and does nothing else
  const mouseLook = useWorkspace(state => state.hand.mouseLook) && !isTouchScreen
  const looking = useScenePointerStore(state => state.looking)
  const keyboard = useSceneKeyboardFocus()
  const descending = useParticleStore(isDescending)
  useDeckFound()

  const deck = !used.deck && (isTouchScreen ? 'Settings are in the bar above' : '/ finds any setting')
  const look = mouseLook && 'Click the scene to look round'
  const orbit = !used.orbit && (isTouchScreen ? 'Swipe to circle the hole' : 'Drag to circle the hole')
  // The camera goes down into the hole: the hand does other things there
  const hints = descending
    ? [
      look,
      !used.descend && (isTouchScreen ? 'Pinch open to go down' : 'Scroll up to go down'),
      !used.gaze && (isTouchScreen ? 'Swipe to look round' : 'Drag to look round')
    ]
    : isTouchScreen
      ? [deck, orbit, !used.drag && 'Drag the hole', !used.zoom && 'Pinch to zoom', !used.pan && 'Two fingers slide the view',
        !used.frame && 'Double-tap to zoom in', !used.menu && 'Press and hold for the menu', !used.handle && 'Tap the hole for its handles']
    // A mouse picks up an anchored black hole alone: a following one is already under it
      : [
        look,
        deck,
        orbit,
        !used.zoom && 'Scroll to zoom',
        !used.pan && 'Right-drag to slide the view',
        following && !used.move && 'Move the pointer to move the hole',
        following && !used.click && !mouseLook && 'Click to anchor the hole',
        !following && !used.drag && 'Drag the hole',
        !following && !used.size && 'Drag its rim to size it',
        !following && !used.handle && 'Rest on the hole for its handles',
        !used.frame && !mouseLook && 'Double-click to zoom in',
        !used.menu && 'Right-click for the menu',
        !used.scroll && 'Shift + scroll for speed'
      ]
  // The keys most used on the focused scene; the sheet, a key away, lists them all
  const keys = descending ? ['+ − go down and up', 'Space lets the camera go down', 'Arrows look round', 'G leaves the descent'] : [
    'Arrows circle the hole',
    '+ − zoom',
    'F frames the hole',
    following ? 'Enter anchors the hole' : 'Enter lets the hole follow',
    'Home resets the view'
  ]
  // The hand on the hole speaks before the keys: a mouse resting on it is about to use it
  const phrases = handling
    ? (isTouchScreen ? ['Lift to set it'] : ['Release to set it', 'Esc puts it back'])
    : handle === 'axis'
      ? ['Drag the tip to lay the spin\'s axis', 'Its length is Spin Tilt']
      : handle === 'depth'
        ? ['Drag the knob for the hole\'s depth']
        : carrying
          ? (isTouchScreen ? ['Lift to drop'] : ['Release to drop', 'Esc puts it back'])
          : second
            ? ['Drag to place the second hole']
            : overEdge
              ? ['Drag the rim to size the hole', 'Alt + scroll sizes it too']
              : overHole
                ? ['Drag to move the hole', 'Its rim or Alt + scroll sizes it', ...(mouseLook ? ['Click to look round'] : ['Click to let it follow', 'Double-click to frame it'])]
                : keyboard
                  ? look ? [look, ...keys] : keys
                  : hints.filter((hint): hint is string => Boolean(hint)).slice(0, HINTS_AT_ONCE)
  // What the pointer is on, or the hand holds: its words come at once, where the idle hints come slowly
  const pointed = carrying || overHole || overEdge || handle !== '' || handling || second
  // The way to every control ends the line while the line has a hint or the keys to end, a button for a
  // finger, which has no question mark
  const sheet = !pointed && (keyboard || hints.some(Boolean))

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
  useClearPlace(refs)

  // The line of hints leaves with the deck put away, which is for judging the picture with nothing over it,
  // and on a narrow screen while a card stands: there is no room for both over the hole. A word said (a step
  // taken back, a value moved) still shows, over the line of a wait where the scene waits
  const sayable = openingOver && !filmInScene
  const shown = sayable && !waiting && !hidden && !(narrow && carded)
  const lineShown = shown && !looking && !confirming && !saying && (phrases.length > 0 || sheet)
  const holeSaid = following ? 'Black hole follows the pointer' : 'Black hole anchored'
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
          rounded-sm bg-carbon/75 px-3 py-0.5 forced-colors:bg-[Canvas] text-label leading-6 text-ink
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
            className={`relative whitespace-nowrap text-ink underline decoration-ink-3 decoration-1 underline-offset-[3px] transition-colors duration-100 hover:decoration-ink
              [@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-x-2 [@media(pointer:coarse)]:before:-inset-y-2.5 [@media(pointer:coarse)]:before:content-[''] ${lineShown ? 'pointer-events-auto' : ''}`}
          >
            {isTouchScreen ? 'Mouse, touch and keys' : '? for mouse and keys'}
          </button>
        )}
      </div>
      {/* The switch confirmed, or a moved value said, where the hints stand, so nothing over the scene overlaps
          it: the hole's own place moves, and the bar and the sheet hold the top and the foot. The hole's state
          is its mark's form: filled while the hole follows, hollow while it is anchored; a value has no mark
          and is set as every number is */}
      <p
        ref={sayRef}
        aria-hidden="true"
        data-raised={waiting ? '' : undefined}
        className={`fixed ${waiting ? 'bottom-32 sm:bottom-[4.75rem]' : 'bottom-20 sm:bottom-8'} left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex max-w-[84vw] items-center gap-2 whitespace-nowrap rounded-sm border border-rule-strong bg-carbon/85 px-3 py-1
          text-label leading-6 text-ink pointer-events-none transition-opacity ${sayable && (confirming || saying) ? 'opacity-100 duration-100' : 'opacity-0 duration-300'}`}
      >
        {spokeOfHole.current && <span className={`h-2 w-2 rounded-full border border-ink ${following ? 'bg-ink' : 'bg-transparent'}`} />}
        {/* What the hand moves now speaks over the switch it made before */}
        {spokeOfHole.current ? holeSaid : said}
        {!spokeOfHole.current && saidValue !== '' && (isNote(saidValue)
          ? <span className="text-ink-2">{saidValue}</span>
          : <span className="font-mono text-data font-medium tabular-nums">{saidValue}</span>)}
      </p>
      {/* A value the hand moved is the pointer's own word; the keys tell a screen reader theirs (the scene's status) */}
      <p role="status" className="sr-only">{saying && spoken ? `${said} ${saidValue}` : confirming ? holeSaid.toLowerCase() : ''}</p>
    </>
  )
}

export default InteractionHints
