// What the mouse, a finger and the keys do on the scene and in the deck, as the card of them lists it
// (deck/controls_list.tsx): by what is done, each once, with every way to do it beside it. The film player has a
// list of its own (film_player.tsx)
import type { InteractionsUsed } from '../store/scene_pointer_store'

export interface ControlRow {
  does: string
  // The ways to do it, each drawn as a key, a word in parentheses said as it is ('(drag)')
  mouse?: readonly string[]
  keys?: readonly string[]
  // What a finger does instead: on a touch screen it is all the row says, and a row without it is left out
  touch?: readonly string[]
  // The gesture as the scene marks it (markUsed): the card marks the row of the one made last
  act?: keyof InteractionsUsed
}

export interface ControlGroup {
  group: string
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
}

const VIEW = ({ trackpad, mouseLook }: ControlState): ControlGroup => ({
  group: 'The view',
  rows: [
    { does: 'Circle the hole', mouse: ['(drag)'], keys: ['← ↑ ↓ →'], touch: ['(swipe)'], act: 'orbit' },
    ...(mouseLook ? [{ does: 'Look with the mouse, till Esc', mouse: ['(click)'] }] : []),
    { does: 'Zoom', mouse: [trackpad ? '(pinch)' : '(wheel)'], keys: ['+', '−'], touch: ['(pinch)'], act: 'zoom' },
    { does: 'Zoom in on a point', mouse: ['(double-click)'], touch: ['(double-tap)'] },
    { does: 'Slide', mouse: [trackpad ? '(two fingers)' : '(right-drag or Shift-drag)'], keys: ['I J K L'], touch: ['(two fingers)'], act: 'pan' },
    { does: 'Roll', touch: ['(twist two fingers)'] },
    { does: 'From the front, side, top', keys: ['1', '3', '7'], act: 'views' },
    { does: '… opposite side', keys: ['Shift', '1', '3', '7'] },
    { does: 'Reset view', mouse: ['(middle-click)'], keys: ['Home'] },
    { does: 'Previous view', keys: ['Backspace'] },
    { does: 'Next view', keys: ['Shift', 'Backspace'] },
    { does: 'A finer step', keys: ['Shift', '(with a key above)'] },
    { does: 'Flight speed', mouse: ['Shift', '(wheel)'], keys: ['PgUp', 'PgDn'], act: 'scroll' },
    { does: 'Go down into the hole', keys: ['G'] }
  ]
})

const HOLE = ({ following }: ControlState): ControlGroup => ({
  group: 'The hole',
  note: following ? 'anchor it to drag it' : undefined,
  rows: [
    { does: following ? 'Anchor it' : 'Let it follow the pointer', mouse: ['(click)'], keys: ['Enter'], act: 'click' },
    { does: 'Frame it', mouse: ['(double-click)'], keys: ['F'], touch: ['(double-tap)'], act: 'frame' },
    { does: 'Move it', mouse: ['(drag)'], keys: ['W A S D'], touch: ['(drag)'], act: 'drag' },
    { does: '… along one line', mouse: ['Shift', '(drag)'] },
    { does: '… with no snap to the middle', mouse: ['Alt', '(drag)'] },
    { does: 'Size it', mouse: ['(drag its edge)'], keys: ['[', ']'], act: 'size' },
    { does: '… from anywhere on it', mouse: ['Alt', '(wheel)'] },
    { does: 'Move it to the middle', keys: ['C'], act: 'centre' },
    { does: 'Aim its spin', mouse: ['(drag the axis tip)'], touch: ['(tap it, drag the tip)'], act: 'handle' },
    { does: 'Set its Depth', mouse: ['(drag the knob)'], touch: ['(tap it, drag the knob)'] },
    { does: 'Place the second hole', mouse: ['(drag it)'], touch: ['(drag it)'] }
  ]
})

const DESCENT: ControlGroup = {
  group: 'Down in the hole',
  rows: [
    { does: 'Go down or up', mouse: ['(wheel)'], keys: ['+', '−'], touch: ['(pinch)'], act: 'descend' },
    { does: 'Go by itself, or stop', keys: ['Space'] },
    { does: 'Look round', mouse: ['(drag)'], keys: ['← ↑ ↓ →'], touch: ['(swipe)'], act: 'gaze' },
    { does: 'Look at the hole, its edge, the sky', keys: ['1', '3', '7'] },
    { does: 'Leave the descent', keys: ['G'] }
  ]
}

const SETTING: ControlGroup = {
  group: 'A setting',
  rows: [
    { does: 'What it does', mouse: ['(right-click)'], keys: ['Shift', 'F10'], touch: ['(press and hold)'] },
    { does: 'Change it', mouse: ['(drag)'], keys: ['←', '→'], touch: ['(drag sideways)'] },
    { does: '… finer', mouse: ['Shift', '(drag)'], keys: ['Shift', '← →'] },
    { does: '… with the wheel', mouse: ['(click it, then wheel)'] },
    { does: '… by a tenth of its range', keys: ['PgUp', 'PgDn'] },
    { does: 'Lowest, highest', keys: ['Home', 'End'] },
    { does: 'Type a value', mouse: ['(click its number)'], keys: ['Enter'], touch: ['(tap its number)'] },
    { does: 'Reset it', mouse: ['(double-click)'], keys: ['Delete'] }
  ]
}

const PAGE: ControlGroup = {
  group: 'Everywhere',
  rows: [
    { does: 'Find a setting or a command', keys: ['/'] },
    { does: 'Undo', keys: ['Ctrl', 'Z'] },
    { does: 'Redo', keys: ['Ctrl', 'Shift', 'Z'] },
    { does: 'The scene\'s menu', mouse: ['(right-click)'], keys: ['Shift', 'F10'], touch: ['(press and hold)'], act: 'menu' },
    { does: 'Compare with the preset', keys: ['\\'] },
    { does: 'Hide the interface', keys: ['H'] },
    { does: 'Close a card, take back a drag', keys: ['Esc'] },
    { does: 'This card', keys: ['?'] }
  ]
}

/** The groups as the scene stands: down in the hole the hand moves neither the view nor the hole */
export const controlGroups = (state: ControlState): ControlGroup[] =>
  [...(state.descending ? [DESCENT] : [VIEW(state), HOLE(state)]), SETTING, PAGE]

/** The ways a row lists for this hand: a finger's alone on a touch screen, else the mouse's and the keys' */
export const waysOf = (row: ControlRow, touch: boolean): readonly (readonly string[])[] =>
  (touch ? [row.touch] : [row.mouse, row.keys]).filter(way => way !== undefined)

// How many rows the card lists at its longest, its settings among them, for the columns that keep it short
// (deck/card.tsx), which it sets before the list has come
export const CONTROL_ROWS = 50
