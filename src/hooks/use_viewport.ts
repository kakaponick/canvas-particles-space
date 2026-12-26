import { useSyncExternalStore } from 'react'

// Window size and a rem, CSS pixels, for layout done in script (a card's place, the bar's fit). A reader redraws on a
// window resize, page zoom or text size change, never else
let probe: HTMLElement | null = null

const remNow = () => probe?.getBoundingClientRect().width || parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
const read = () => `${window.innerWidth},${window.innerHeight},${remNow()}`

function subscribe (changed: () => void) {
  // A hidden 1rem element: its resize is the only word of a change of the rem
  if (!probe) {
    probe = document.createElement('div')
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1rem;height:0;visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
  }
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
