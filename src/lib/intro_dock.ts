import { useIntroDebugStore } from '../store/intro_debug_store'

// The intro debugger opens and closes from one place: its button in the scene toolbar (control_panel.tsx),
// which never moves or hides. Alt+Shift+D does the same from the keyboard, and Escape closes the dock from
// inside it
export const INTRO_DOCK_ID = 'intro-debugger'

export function isInDock (target: EventTarget | null) {
  return target instanceof Element && target.closest('[data-intro-dock]') !== null
}

export function focusIntroToggle () {
  document.querySelector<HTMLElement>('[data-intro-toggle]')?.focus({ preventScroll: true })
}

// The page-wide open and close: it has modifiers, so it works from a text field too. Matched by the physical
// key, since Option+Shift+D types a character on a Mac and leaves `key` useless
export function isToggleShortcut (event: KeyboardEvent) {
  return event.code === 'KeyD' && event.altKey && event.shiftKey && !event.ctrlKey && !event.metaKey
}

// How many frames the focus waits for the dock, whose chunk may still be on its way the first time it opens
const FOCUS_WAIT_FRAMES = 120

// Opening hands the focus to the dock, so a screen reader announces it and Tab goes on into its controls;
// closing it with the focus inside hands the focus back to the toggle (IntroDebugger does that on unmount)
export function toggleIntroDebugger () {
  const debug = useIntroDebugStore.getState()
  if (debug.open) {
    debug.setOpen(false)
    return
  }
  debug.setOpen(true)
  let frames = FOCUS_WAIT_FRAMES
  const focusDock = () => {
    const dock = document.getElementById(INTRO_DOCK_ID)
    if (dock) dock.focus({ preventScroll: true })
    else if (--frames > 0 && useIntroDebugStore.getState().open) requestAnimationFrame(focusDock)
  }
  requestAnimationFrame(focusDock)
}

export function closeIntroDebugger () {
  useIntroDebugStore.getState().setOpen(false)
}
