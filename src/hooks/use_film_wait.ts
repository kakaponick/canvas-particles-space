import { useEffect, useState } from 'react'
import { filmWait, filmWaitWords } from '../lib/film_wait'
import { namesTold, settingName } from '../lib/setting_names'

/** How often a line reads how far a film's wait has come, in ms: the driver's programs made, the field's past carried through */
export const WAIT_READ_MS = 250

/**
 * What a film waits for while the driver makes its programs (film_wait.ts): what is prepared, the film or the settings
 * that opened them, and how far that has come; null while nothing is waited for
 */
export function useFilmWait () {
  const [told, setTold] = useState<{ what: string, words: string } | null>(null)
  useEffect(() => {
    const read = () => {
      const wait = filmWait()
      const words = wait ? filmWaitWords(wait, performance.now()) : ''
      const what = wait && wait.keys.length > 0 ? namesTold(wait.keys.map(settingName)) : 'the film'
      setTold(old => old?.what === what && old.words === words ? old : words ? { what, words } : null)
    }
    read()
    const timer = window.setInterval(read, WAIT_READ_MS)
    return () => window.clearInterval(timer)
  }, [])
  return told
}
