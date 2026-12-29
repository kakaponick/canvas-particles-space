// A drag of the panels taken back while it runs, one way for all of them: Escape, or the right button pressed while the left still
// holds. The scene's own gestures end by the same two (particle_canvas.tsx, cancelByKey)

// After the last button is up a system may still ask for the right button's menu, ms
const MENU_LATE_MS = 150

let watching = 0
/** Whether a drag is under way that Escape would take back, for what else hears Escape first */
export const isDragHeld = () => watching > 0

/** Keeps every menu shut until all the buttons are up: the right one was pressed to take a drag back, and asks for none */
export function hushMenu () {
  const hush = (event: MouseEvent) => {
    event.preventDefault()
    event.stopImmediatePropagation()
  }
  // A pointer lifts once, with its last button
  const lift = () => {
    window.removeEventListener('pointerup', lift, true)
    window.setTimeout(() => window.removeEventListener('contextmenu', hush, true), MENU_LATE_MS)
  }
  window.addEventListener('contextmenu', hush, true)
  window.addEventListener('pointerup', lift, true)
}

/** Call as a drag begins: `cancel` puts back what it moved, once. It stops listening by itself as the pointer lifts or is lost */
export function watchCancel (cancel: () => void) {
  watching++
  const stop = () => {
    watching--
    window.removeEventListener('keydown', key, true)
    window.removeEventListener('pointermove', press, true)
    window.removeEventListener('pointerup', stop, true)
    window.removeEventListener('pointercancel', stop, true)
    // Not in the capture phase, where every field that loses the focus is heard
    window.removeEventListener('blur', stop)
  }
  const take = (event: Event) => {
    event.preventDefault()
    event.stopImmediatePropagation()
    stop()
    cancel()
  }
  const key = (event: KeyboardEvent) => { if (event.key === 'Escape') take(event) }
  // A button pressed while another is held comes as a move of the pointer that names it. The mouse's own event does not come where
  // the first press was kept from the browser, as a slider's is
  const press = (event: PointerEvent) => {
    if (event.button !== 2 || (event.buttons & 2) === 0) return
    hushMenu()
    take(event)
  }
  window.addEventListener('keydown', key, true)
  window.addEventListener('pointermove', press, true)
  window.addEventListener('pointerup', stop, true)
  window.addEventListener('pointercancel', stop, true)
  window.addEventListener('blur', stop)
}
