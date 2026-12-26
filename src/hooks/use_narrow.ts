import { useEffect, useState } from 'react'

// Below Tailwind's md a panel is a sheet along the bottom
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
