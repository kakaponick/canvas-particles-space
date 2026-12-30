// What the mouse, a finger and the keys do on the scene and in the deck, as the card of them lists it
// (deck/controls_list.tsx): by what is done, each once, with every way to do it beside it, and which of them a press on
// the row does. The film player has a list of its own (film_player.tsx)
import type { InteractionsUsed } from '../store/scene_pointer_store'
import { capital, type Stead } from './stead_words'

// What one press does whole, with no hand on the scene: the card calls what the key calls (controls_list.tsx)
export type Press = 'front' | 'side' | 'top' | 'back' | 'left' | 'below' | 'reset' | 'previous' | 'next' | 'descent' | 'switch' | 'frame' | 'centre' |
  'play' | 'hole' | 'edge' | 'sky' | 'start' | 'undo' | 'redo' | 'compare' | 'hide' | 'bench'

// One of the few presses a row holds: the word of the row that is pressed, its whole name, and its key
export interface Aim {
  word: string
  name: string
  press: Press
  keys: string
}

export interface ControlRow {
  does: string
  // What it does in full, for one who hears the row without the one over it, where `does` goes on from that ('… finer')
  said?: string
  // The ways to do it, each written as key_ways.ts reads it
  mouse?: readonly string[]
  keys?: readonly string[]
  // What a finger does instead: on a touch screen it is all the row says, and a row that has neither it nor a press is
  // left out
  touch?: readonly string[]
  // The gesture as the scene marks it (markUsed): the card marks the row of the one made last
  act?: keyof InteractionsUsed
  // What a press on the row does; or, for a row of a few acts, on each of its words
  press?: Press
  aims?: readonly Aim[]
}

export interface ControlGroup {
  group: string
  id?: typeof STEAD_GROUP
  // What the group waits for, beside its name
  note?: string
  rows: readonly ControlRow[]
}

// What the scene is in, which decides what the hand does there
export interface ControlState {
  following: boolean
  descending: boolean
  trackpad: boolean
  mouseLook: boolean
  // Single-key Shortcuts: off, the page's own keys do nothing and are not listed
  keys: boolean
  // Under 48rem (use_narrow.ts), where some buttons stand behind another
  narrow: boolean
  // What stands at the hole's place, as the hand takes it and by its name, and what a turn of the camera does there
  // (stead_words.ts)
  stead: Stead
  // The axis its handle lays is a planet's own, not a spin's
  leans: boolean
  name: string
  turn: string
  // What a hand moves here: its axis, its Depth, the flight's speed, a second hole (the gates of their settings)
  aims: boolean
  rides: boolean
  flies: boolean
  paired: boolean
  // The particles are on, so the hand can place where they start
  starts: boolean
}

// The group of what stands at the hole's place goes by its name, so the card tells it by this
export const STEAD_GROUP = 'stead'

const ARROWS = ['←', '↑', '↓', '→'] as const

const VIEW = ({ trackpad, mouseLook, narrow, turn, flies, starts }: ControlState): ControlGroup => ({
  group: 'The view',
  rows: [
    { does: capital(turn), mouse: ['(drag)'], keys: ARROWS, touch: ['(swipe)'], act: 'orbit' },
    ...(mouseLook ? [
      { does: 'Take or free the mouse', mouse: ['(click)'], act: 'lookFree' } as const,
      { does: 'Mouse Look Pace', mouse: ['(hold and wheel)'], act: 'lookPace' } as const
    ] : []),
    { does: 'Zoom', mouse: [trackpad ? '(pinch)' : '(wheel)'], keys: ['+', '−'], touch: ['(pinch)'], act: 'zoom' },
    { does: 'Zoom in on a point', mouse: ['(double-click)'], touch: ['(double-tap)'], act: 'point' },
    { does: 'Slide', mouse: [trackpad ? '(two fingers)' : '(right-drag or Shift-drag)'], keys: ['I', 'J', 'K', 'L'], touch: ['(two fingers)'], act: 'pan' },
    { does: 'Roll', touch: ['(twist two fingers)'] },
    {
      does: 'From the front, side, top',
      keys: ['1', '3', '7'],
      act: 'views',
      aims: [
        { word: 'front', name: 'Look from the front', press: 'front', keys: '1' },
        { word: 'side', name: 'Look from the side', press: 'side', keys: '3' },
        { word: 'top', name: 'Look from the top', press: 'top', keys: '7' }
      ]
    },
    {
      does: '… back, left, below',
      keys: ['Shift', '1', '3', '7'],
      act: 'opposite',
      aims: [
        { word: 'back', name: 'Look from the back', press: 'back', keys: 'Shift+1' },
        { word: 'left', name: 'Look from the left', press: 'left', keys: 'Shift+3' },
        { word: 'below', name: 'Look from below', press: 'below', keys: 'Shift+7' }
      ]
    },
    { does: 'Reset view', mouse: ['(middle-click)'], keys: ['Home'], touch: [narrow ? '(the double arrow, then the house)' : '(the house button)'], act: 'reset', press: 'reset' },
    { does: 'Previous view', keys: ['Backspace'], act: 'previous', press: 'previous' },
    { does: 'Next view', keys: ['Shift', 'Backspace'], act: 'next', press: 'next' },
    { does: 'A finer step', keys: ['Shift', '(a key above)'] },
    ...(flies ? [{ does: 'Flight speed', mouse: ['Shift', '(wheel)'], keys: ['PgUp', 'PgDn'], act: 'scroll' } as const] : []),
    ...(starts ? [{ does: 'Place where particles start', mouse: ['(drag its disc)'], touch: ['(drag its disc)'], act: 'start', press: 'start' } as const] : []),
    { does: 'Go down into the hole', keys: ['G'], act: 'descent', press: 'descent' }
  ]
})

// What a hand does on it, where it can be taken: the Earth and a cluster cannot
const ON_STEAD = ({ leans, name, aims, rides, paired }: ControlState): readonly ControlRow[] => [
  { does: 'Move it', mouse: ['(drag)'], keys: ['W', 'A', 'S', 'D'], touch: ['(drag)'], act: 'drag' },
  { does: '… along one line', said: `Move the ${name} along one line`, mouse: ['Shift', '(drag)'], act: 'dragLine' },
  { does: '… with no snap to the middle', said: `Move the ${name} with no snap to the middle`, mouse: ['Alt', '(drag)'], act: 'dragFree' },
  { does: 'Size it', mouse: ['(drag its edge)'], keys: ['[', ']'], act: 'size' },
  { does: '… from anywhere on it', said: `Size the ${name} from anywhere on it`, mouse: ['Alt', '(wheel)'], act: 'sizeWheel' },
  ...(aims ? [{ does: leans ? 'Lean its axis' : 'Aim its spin', mouse: ['(drag the axis tip)'], touch: ['(tap it, drag the tip)'], act: 'handle' } as const] : []),
  ...(rides ? [{ does: 'Set its Depth', mouse: ['(drag the knob)'], touch: ['(tap it, drag the knob)'], act: 'depth' } as const] : []),
  ...(paired ? [{ does: 'Place the second hole', mouse: ['(drag it)'], touch: ['(drag it)'], act: 'second' } as const] : [])
]

const HOLE = (state: ControlState): ControlGroup => ({
  group: `The ${state.name}`,
  id: STEAD_GROUP,
  note: state.stead && state.following ? 'anchor it to drag it' : undefined,
  rows: [
    { does: state.following ? 'Anchor it' : 'Let it follow the pointer', mouse: ['(click)'], keys: ['Enter'], act: 'click', press: 'switch' },
    { does: 'Frame it', mouse: ['(double-click)'], keys: ['F'], touch: ['(double-tap)'], act: 'frame', press: 'frame' },
    ...(state.stead ? ON_STEAD(state) : []),
    { does: 'Move it to the middle', keys: ['C'], act: 'centre', press: 'centre' }
  ]
})

const DESCENT: ControlGroup = {
  group: 'Down in the hole',
  rows: [
    { does: 'Go down or up', mouse: ['(wheel)'], keys: ['+', '−'], touch: ['(pinch)'], act: 'descend' },
    { does: 'Go by itself, or stop', keys: ['Space'], act: 'play', press: 'play' },
    { does: 'Look round', mouse: ['(drag)'], keys: ARROWS, touch: ['(swipe)'], act: 'gaze' },
    {
      does: 'Look at the hole, its edge, the sky',
      keys: ['1', '3', '7'],
      act: 'look',
      aims: [
        { word: 'hole', name: 'Look at the hole', press: 'hole', keys: '1' },
        { word: 'edge', name: 'Look at the edge of the dark', press: 'edge', keys: '3' },
        { word: 'sky', name: 'Look at the sky', press: 'sky', keys: '7' }
      ]
    },
    { does: 'Leave the descent', keys: ['G'], act: 'descent', press: 'descent' }
  ]
}

const SETTING: ControlGroup = {
  group: 'A setting',
  rows: [
    { does: 'What it does', mouse: ['(right-click)'], keys: ['Shift', 'F10'], touch: ['(press and hold)'] },
    { does: 'Change it', mouse: ['(drag)'], keys: ['←', '→'], touch: ['(drag sideways)'] },
    { does: '… finer', said: 'Change a setting finer', mouse: ['Shift', '(drag)'], keys: ['Shift', '←', '→'] },
    { does: '… with the wheel', said: 'Change a setting with the wheel', mouse: ['(click it, then wheel)'] },
    { does: '… by a tenth of its range', said: 'Change a setting by a tenth of its range', keys: ['PgUp', 'PgDn'] },
    { does: 'Lowest, highest', keys: ['Home', 'End'] },
    { does: 'Type a value', mouse: ['(click its number)'], keys: ['Enter'], touch: ['(tap its number)'] },
    { does: 'Reset it', mouse: ['(double-click)'], keys: ['Delete'], touch: ['(press and hold, then Reset)'] },
    { does: 'Loop it, or change its loop', mouse: ['(click its loop sign)'], keys: ['R'], touch: ['(press and hold, then Loop)'] },
    { does: 'Switch a category in its menu', keys: ['Space'] }
  ]
}

const PAGE = ({ keys, narrow }: ControlState): ControlGroup => {
  // A key alone, which the hand's Single-key Shortcuts turns off
  const alone = (key: string) => keys ? [key] : undefined
  const button = (arrow: string) => [narrow ? '(the menu in the bar)' : `(the ${arrow} arrow in the bar)`]
  return {
    group: 'Everywhere',
    rows: [
      { does: 'Find a setting or a command', keys: alone('/') },
      { does: 'Undo', mouse: ['(mouse 4)'], keys: ['Ctrl', 'Z'], touch: button('back'), act: 'undo', press: 'undo' },
      { does: 'Redo', mouse: ['(mouse 5)'], keys: ['Ctrl', 'Shift', 'Z'], touch: button('forward'), act: 'redo', press: 'redo' },
      { does: 'The scene\'s menu', mouse: ['(right-click)'], keys: ['Shift', 'F10'], touch: ['(press and hold)'], act: 'menu' },
      { does: 'Compare with the preset', keys: alone('\\'), act: 'compare', press: 'compare' },
      { does: 'Hide the interface', keys: alone('H'), act: 'hide', press: 'hide' },
      { does: 'Show the Bench alone', keys: keys ? ['Shift', 'H'] : undefined, press: 'bench' },
      { does: 'Close a card, else open the menu', keys: ['Esc'] },
      { does: 'Cancel a drag', mouse: ['(right-click)'], keys: ['Esc'] },
      { does: 'This card', keys: alone('?') }
    ]
  }
}

/** The groups as the scene stands: down in the hole the hand moves neither the view nor the hole */
export const controlGroups = (state: ControlState): ControlGroup[] =>
  [...(state.descending ? [DESCENT] : [VIEW(state), HOLE(state)]), SETTING, PAGE(state)]

/** The ways a row lists for this hand: a finger's alone on a touch screen, else the mouse's and the keys' */
export const waysOf = (row: ControlRow, touch: boolean): readonly (readonly string[])[] =>
  (touch ? [row.touch] : [row.mouse, row.keys]).filter(way => way !== undefined)

/** Whether the row is this hand's: it has a way of its own to do it, or a press on the row does it */
export const isListed = (row: ControlRow, touch: boolean) => row.press !== undefined || row.aims !== undefined || waysOf(row, touch).length > 0

// How many rows the card lists at its longest, its settings among them, for the columns that keep it short
// (deck/card.tsx), which it sets before the list has come
export const CONTROL_ROWS = 53
