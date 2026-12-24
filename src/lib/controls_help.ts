// What the mouse, a finger and the keys do on the scene and in the deck, as the sheet of them lists it
// (controls_sheet.tsx): the one list of the page's own gestures, beside the film player's of its own
import type { ShortcutGroup } from '../components/controls/shortcut_list'

export const MOUSE_HELP: readonly ShortcutGroup[] = [
  {
    group: 'The view, with the mouse',
    keys: [
      { keys: ['(drag)'], does: 'Circle the camera round the hole' },
      { keys: ['(move)'], does: 'With Camera Follows Cursor on: take the camera to the cursor\'s side of the hole' },
      { keys: ['(right-drag)', '(middle-drag)'], does: 'Slide the view; so does Shift with a drag off the hole' },
      { keys: ['(drag past the edge)'], does: 'A turn, a slide or a carried hole goes on, the pointer held till the lift' },
      { keys: ['(wheel)'], does: 'Zoom toward the pointer; back past the whole picture, as far as Move In goes' },
      { keys: ['(wheel sideways)'], does: 'Slide the view; with Trackpad on, two fingers slide it and a pinch zooms' },
      { keys: ['(double-click)'], does: 'Zoom in on that point; on the hole, frame it' },
      { keys: ['(middle-click)'], does: 'Put the view back where the preset has it' },
      { keys: ['(right-click)'], does: 'The scene\'s menu' },
      { keys: ['Shift', '(wheel)'], does: 'The flight\'s speed' }
    ]
  },
  {
    group: 'The hole, with the mouse',
    keys: [
      { keys: ['(click)'], does: 'Set a following hole down; pick an anchored one up' },
      { keys: ['(drag the hole)'], does: 'Move an anchored one; with Shift, along one line; it holds on to the middle, but with Alt' },
      { keys: ['(drag its edge)'], does: 'Size an anchored one; so does Alt with the wheel' },
      { keys: ['(drag the axis\'s tip)'], does: 'Its spin\'s axis: Spin Axis by the tip\'s way, Spin Tilt by its length' },
      { keys: ['(drag the knob beside it)'], does: 'Its Depth, from the field\'s near end to its far' },
      { keys: ['(drag the second hole)'], does: 'Carry it round the pair\'s centre: Distance and Orbit Phase' }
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
    group: 'A finger',
    keys: [
      { keys: ['(swipe)'], does: 'Circle the camera round the hole' },
      { keys: ['(two fingers)'], does: 'Pinch to zoom, carry to slide a zoomed picture, twist to roll it' },
      { keys: ['(double-tap)'], does: 'Zoom in on that point; on the hole, frame it' },
      { keys: ['(drag the hole)'], does: 'Move it; the second hole too' },
      { keys: ['(tap the hole)'], does: 'Show its handles: drag the axis\'s tip, or the knob of its Depth' },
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
      { keys: ['\\'], does: 'Compare with the preset in use, and back' },
      { keys: ['H'], does: 'Hide the interface, and show it' },
      { keys: ['?'], does: 'This sheet' },
      { keys: ['Esc'], does: 'Close the open card or menu; take back a drag' }
    ]
  },
  {
    group: 'A setting\'s row',
    keys: [
      { keys: ['(drag)'], does: 'Carry the value from where it stands; with Shift, a tenth as fast' },
      { keys: ['(click)', '(wheel)'], does: 'Turn the value of the row clicked; with Shift, of any row' },
      { keys: ['(click the number)'], does: 'Type the value' },
      { keys: ['←', '→'], does: 'A hundredth of its range, a step at least; with Shift, one step' },
      { keys: ['Page Up', 'Page Down'], does: 'A tenth of its range; with Shift, ten steps' },
      { keys: ['(double-click)'], does: 'Back to its default' },
      { keys: ['Home', 'End'], does: 'The ends of its range' },
      { keys: ['Enter'], does: 'Type the value; so does a digit' },
      { keys: ['Delete'], does: 'Back to its default' },
      { keys: ['(right-click)'], does: 'What it does, copy, paste, the Bench; so does Shift with F10' }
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
      { keys: ['Backspace'], does: 'Back to the view before; with Shift, forward again' },
      { keys: ['Shift'], does: 'With any of these: a finer step' }
    ]
  },
  {
    group: 'Down in the hole, with the scene in focus',
    keys: [
      { keys: ['G'], does: 'Go down into the hole, and leave it' },
      { keys: ['+', '−'], does: 'Go down or up' },
      { keys: ['Space'], does: 'Go by itself, and stop' },
      { keys: ['←', '→', '↑', '↓'], does: 'Look round' },
      { keys: ['1', '3', '7'], does: 'Look at the hole, the edge of its dark, the sky' }
    ]
  },
  {
    group: 'The hole and the flight, with the scene in focus',
    keys: [
      { keys: ['W', 'A', 'S', 'D'], does: 'Move the hole' },
      { keys: ['[', ']'], does: 'Size it' },
      { keys: ['Enter'], does: 'Set it down, or let it follow the pointer; so does Space' },
      { keys: ['C'], does: 'Put it in the middle' },
      { keys: ['Page Up', 'Page Down'], does: 'The flight\'s speed' },
      { keys: ['Shift', 'F10'], does: 'The scene\'s menu' }
    ]
  }
]
