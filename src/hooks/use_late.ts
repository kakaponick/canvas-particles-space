import { useEffect, useState } from 'react'

// A wait is shown once it has lasted this long, ms: one that ends sooner (a chunk already fetched, a planner's
// quick answer) would only blink. As the film player's SEEK_BADGE_DELAY_MS
export const PENDING_DELAY_MS = 300

// True once `on` has held for `delay` ms, false as soon as it does not
export function useLate (on: boolean, delay = PENDING_DELAY_MS) {
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!on) {
      setLate(false)
      return
    }
    const timer = window.setTimeout(() => setLate(true), delay)
    return () => window.clearTimeout(timer)
  }, [on, delay])
  return on && late
}
