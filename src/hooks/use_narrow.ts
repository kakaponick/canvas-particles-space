import { useEffect, useState } from 'react'

// Below this width a panel is a sheet along the bottom of the screen: Tailwind's md
export const NARROW = '(max-width: 767px)'

export function useNarrow () {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches)
  useEffect(() => {
    const query = window.matchMedia(NARROW)
    const update = () => setNarrow(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return narrow
}
