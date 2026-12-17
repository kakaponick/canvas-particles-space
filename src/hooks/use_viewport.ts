import { useSyncExternalStore } from 'react'

// The window's size and the size of a rem, CSS pixels, for what is laid out by them in script (a card's
// place, the bar's fit). They change with a resize of the window, a zoom of the page and a change of the
// text's size; whoever reads them is drawn again when one does, and at no other time
let probe: HTMLElement | null = null

const remNow = () => probe?.getBoundingClientRect().width || parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
const read = () => `${window.innerWidth},${window.innerHeight},${remNow()}`

function subscribe (changed: () => void) {
  // A rem wide, out of sight: its width is the rem's own, and its resize the only word of a change of it
  if (!probe) {
    probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1rem;height:0;visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
  }
  // Each reader is told, and is drawn again only where what it reads is another text than it had
  const watch = new ResizeObserver(changed)
  watch.observe(probe)
  window.addEventListener('resize', changed)
  return () => {
    watch.disconnect()
    window.removeEventListener('resize', changed)
  }
}

export interface Viewport {
  width: number
  height: number
  rem: number
}

export function useViewport (): Viewport {
  const [width, height, rem] = useSyncExternalStore(subscribe, read).split(',').map(Number)
  return { width, height, rem }
}
