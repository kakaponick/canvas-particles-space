import { useEffect, useState } from 'react'

// Under Tailwind's md a panel is a sheet along the bottom. Written as Tailwind writes max-md, so script and style turn at
// the same width, whatever the browser's font size makes of it
export const NARROW = 'not all and (min-width: 48rem)'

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
