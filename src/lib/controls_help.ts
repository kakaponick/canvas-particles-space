// What the mouse, a finger and the keys do on the scene and in the deck, as the sheet of them lists it
// (controls_sheet.tsx): the one list of the page's own gestures, beside the film player's of its own
import type { ShortcutGroup } from '../components/controls/shortcut_list'

export const MOUSE_HELP: readonly ShortcutGroup[] = [
  {
    group: 'The view, with the mouse',
    keys: [
      { keys: ['(drag)'], does: 'Circle the camera round the hole' },
      { keys: ['(click)'], does: 'With Mouse Look on: the mouse turns the camera until Esc' },
      { keys: ['(right-drag)', '(middle-drag)'], does: 'Slide the view; so does Shift with a drag off the hole' },
      { keys: ['(drag past the edge)'], does: 'The drag goes on past the window\'s edge until you let go' },
      { keys: ['(wheel)'], does: 'Zoom toward the pointer; past the whole picture the camera backs away' },
      { keys: ['(wheel sideways)'], does: 'Slide the view; with Trackpad on, two fingers slide it and a pinch zooms' },
      { keys: ['(double-click)'], does: 'Zoom in on that point; on the hole, frame it' },
      { keys: ['(middle-click)'], does: 'Put the view back where the preset has it' },
      { keys: ['(right-click)'], does: 'The scene\'s menu' },
      { keys: ['Shift', '(wheel)'], does: 'Change the flight\'s speed' }
    ]
  },
  {
    group: 'The hole, with the mouse',
    keys: [
      { keys: ['(click)'], does: 'Anchor the hole, or let it follow the pointer' },
      { keys: ['(drag the hole)'], does: 'Move an anchored hole. Shift: along one line; Alt: no snap to the middle' },
      { keys: ['(drag its edge)'], does: 'Size an anchored hole; so does Alt with the wheel' },
      { keys: ['(drag the axis\'s tip)'], does: 'Aim its spin: the direction sets Spin Axis, the length Spin Tilt' },
      { keys: ['(drag the knob beside it)'], does: 'Set its Depth, from the field\'s near end to its far end' },
      { keys: ['(drag the second hole)'], does: 'Set its Distance and Orbit Phase' }
    ]
  },
  {
    group: 'Down in the hole',
    keys: [
      { keys: ['(wheel)'], does: 'Go down to the hole and back up; so does a pinch' },
      { keys: ['(drag)'], does: 'Look round, the sky under the pointer; so does a swipe' },
      { keys: ['(right-click)'], does: 'The descent\'s menu' }
    ]
  },
  {
    group: 'Touch',
    keys: [
      { keys: ['(swipe)'], does: 'Circle the camera round the hole' },
      { keys: ['(two fingers)'], does: 'Pinch to zoom, drag to slide a zoomed picture, twist to roll it' },
      { keys: ['(double-tap)'], does: 'Zoom in on that point; on the hole, frame it' },
      { keys: ['(drag the hole)'], does: 'Move it; the second hole too' },
      { keys: ['(tap the hole)'], does: 'Show the handles of its spin and its Depth' },
      { keys: ['(press and hold)'], does: 'The scene\'s menu; on a setting, what it does' }
    ]
  }
]

export const KEY_HELP: readonly ShortcutGroup[] = [
  {
    group: 'Anywhere',
    keys: [
      { keys: ['/'], does: 'Find a setting, a category, a preset or a command' },
      { keys: ['Ctrl', 'Z'], does: 'Undo the last change' },
      { keys: ['Ctrl', 'Shift', 'Z'], does: 'Redo it; so does Ctrl with Y' },
      { keys: ['\\'], does: 'Show the preset as it was saved, and your settings again' },
      { keys: ['H'], does: 'Hide the interface, and show it' },
      { keys: ['?'], does: 'Show this list' },
      { keys: ['Esc'], does: 'Close the open card or menu; take back a drag' }
    ]
  },
  {
    group: 'A setting\'s row',
    keys: [
      { keys: ['(drag)'], does: 'Change the value; with Shift, ten times finer' },
      { keys: ['(click)', '(wheel)'], does: 'Click a row and the wheel changes its value; with Shift, any row' },
      { keys: ['(click the number)', 'Enter'], does: 'Type the value; so does a digit' },
      { keys: ['←', '→'], does: 'Move it by a hundredth of its range; with Shift, by one step' },
      { keys: ['Page Up', 'Page Down'], does: 'Move it by a tenth of its range; with Shift, by ten steps' },
      { keys: ['(double-click)', 'Delete'], does: 'Back to its default' },
      { keys: ['Home', 'End'], does: 'Go to the ends of its range' },
      { keys: ['(right-click)'], does: 'Its menu: what it does, copy, paste, the Bench; so does Shift with F10' }
    ]
  },
  {
    group: 'The view, with the scene in focus',
    keys: [
      { keys: ['←', '→', '↑', '↓'], does: 'Circle the camera round the hole' },
      { keys: ['+', '−'], does: 'Zoom in or out' },
      { keys: ['I', 'J', 'K', 'L'], does: 'Slide the view' },
      { keys: ['F'], does: 'Frame the hole' },
      { keys: ['1', '3', '7'], does: 'See it from the front, the side, the top; with Shift, the other side' },
      { keys: ['Home'], does: 'Put the view back where the preset has it' },
      { keys: ['Backspace'], does: 'Previous view; with Shift, the next' },
      { keys: ['Shift'], does: 'With any of these: a finer step' }
    ]
  },
  {
    group: 'Down in the hole, with the scene in focus',
    keys: [
      { keys: ['G'], does: 'Go down into the hole, and leave it' },
      { keys: ['+', '−'], does: 'Go down or up' },
      { keys: ['Space'], does: 'Let the camera go by itself, or stop it' },
      { keys: ['←', '→', '↑', '↓'], does: 'Look round' },
      { keys: ['1', '3', '7'], does: 'Look at the hole, at the edge of its dark, at the sky' }
    ]
  },
  {
    group: 'The hole and the flight, with the scene in focus',
    keys: [
      { keys: ['W', 'A', 'S', 'D'], does: 'Move the hole' },
      { keys: ['[', ']'], does: 'Size it' },
      { keys: ['Enter'], does: 'Anchor it, or let it follow the pointer; so does Space' },
      { keys: ['C'], does: 'Put it in the middle' },
      { keys: ['Page Up', 'Page Down'], does: 'The flight\'s speed' },
      { keys: ['Shift', 'F10'], does: 'The scene\'s menu' }
    ]
  }
]
