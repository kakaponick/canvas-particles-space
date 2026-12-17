import { useEffect, useRef, useState } from 'react'
import { PAST_HEAD, pastLeftWords, pastWords } from '../../lib/past_pace'
import { useSceneWaits } from '../../hooks/use_scene_waits'
import { Spinner } from './pending'

// How long a screen reader's last word on a past ("settled") stays before the status is emptied, ms
const SETTLED_SPOKEN_MS = 5000

// The one line the page shows over the scene while it waits, where the hints stand, in their look, after the
// page's turning ring: how far the field's past is, with what is left and how long that takes at the pace so
// far, and what the scene loads, each on a line of its own; it fades out once nothing is waited for. A narrow
// screen breaks the past's line between what it is doing and how much is left, never inside either. A screen
// reader hears the past when it comes, at each quarter and when the scene is ready, not at every change,
// and what loads as it starts
function SceneWaits () {
  const { left, seconds, settling, names, parts } = useSceneWaits()
  const loading = names.length > 0
  const shown = settling || loading
  // The words stay through the fade once the wait is through
  const past = useRef('')
  const loads = useRef('')
  if (settling) past.current = pastLeftWords(left, seconds)
  else if (shown) past.current = ''
  // A wait that counts its parts is being built, and says how many are still to come; the rest are loaded.
  // A screen reader hears what is waited for as it starts, never each part's count
  const loaded = names.filter(name => !(parts[name] > 0))
  const built = names.filter(name => parts[name] > 0)
  const loadedWords = loaded.length > 0 ? [`Loading ${loaded.join(', ')}`] : []
  if (loading) {
    loads.current = [...loadedWords.map(words => `${words}…`), ...built.map(name => `Building ${name}: ${parts[name]} ${parts[name] === 1 ? 'part' : 'parts'} left`)].join(' · ')
  } else if (shown) loads.current = ''
  const heard = [...loadedWords, ...built.map(name => `Building ${name}`)].join(', ')
  const [spoken, setSpoken] = useState('')
  // The quarter of the past last spoken, 4 its first; 0 while none is told
  const quarter = useRef(0)

  useEffect(() => {
    if (settling) {
      const now = Math.ceil(left * 4)
      if (now !== quarter.current) {
        quarter.current = now
        setSpoken(pastWords(left, seconds, true))
      }
      return
    }
    if (quarter.current === 0) return
    quarter.current = 0
    setSpoken('The scene is ready')
    const timer = window.setTimeout(() => setSpoken(''), SETTLED_SPOKEN_MS)
    return () => window.clearTimeout(timer)
  }, [settling, left, seconds])

  return (
    <>
      <div
        aria-hidden="true"
        data-scene-waits=""
        className={`fixed bottom-20 sm:bottom-8 left-[calc(50%_+_(var(--dock-left)_-_var(--dock-right))_/_2)] -translate-x-1/2 z-30 flex w-max max-w-[84vw] items-start justify-center gap-2
          rounded-sm bg-carbon/75 px-3 py-0.5 forced-colors:bg-[Canvas] text-label leading-6 tabular-nums text-ink
          pointer-events-none transition-opacity duration-500 ease-out ${shown ? 'opacity-100 delay-200' : 'opacity-0'}`}
      >
        <Spinner className="mt-[5px] h-3.5 w-3.5" />
        <div className="text-center">
          {past.current && (
            <p><span className="whitespace-nowrap">{PAST_HEAD}:</span> <span className="whitespace-nowrap">{past.current}</span></p>
          )}
          {loads.current && <p>{loads.current}</p>}
        </div>
      </div>
      <p role="status" className="sr-only">{spoken}</p>
      <p role="status" className="sr-only">{heard}</p>
    </>
  )
}

export default SceneWaits
