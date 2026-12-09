import { useEffect, useRef, useState } from 'react'
import { usePastStore } from '../../store/past_store'
import { PAST_HEAD, pastLeftWords, pastWords } from '../../lib/past_pace'

// How long a screen reader's last word on a past ("settled") stays before the status is emptied, ms
const SETTLED_SPOKEN_MS = 5000

// The one line the page shows while the field's newborn are carried through their past and the scene stands
// still (scene.settle; docs/scene.md, "The field is born as the stream"): what it is doing, how much is left
// and how long that takes at the pace so far. It stands where the hints do, which give way to it, and fades
// out once the past is through. A narrow screen breaks it between what it is doing and how much is left,
// never inside either. A screen reader hears it when it comes, at each quarter of the past and when the field
// has settled, not at every change
function FieldPast () {
  const left = usePastStore(state => state.left)
  const seconds = usePastStore(state => state.seconds)
  const shown = left > 0
  // The words stay through the fade once the past is through
  const words = useRef('')
  if (shown) words.current = pastLeftWords(left, seconds)
  const [spoken, setSpoken] = useState('')
  // The quarter of the past last spoken, 4 its first; 0 while none is told
  const quarter = useRef(0)

  useEffect(() => {
    if (shown) {
      const now = Math.ceil(left * 4)
      if (now !== quarter.current) {
        quarter.current = now
        setSpoken(pastWords(left, seconds, true))
      }
      return
    }
    if (quarter.current === 0) return
    quarter.current = 0
    setSpoken('The field has settled')
    const timer = window.setTimeout(() => setSpoken(''), SETTLED_SPOKEN_MS)
    return () => window.clearTimeout(timer)
  }, [shown, left, seconds])

  return (
    <>
      <p
        aria-hidden="true"
        className={`fixed bottom-20 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 w-max max-w-[84vw] text-center
          font-orbitron text-[11px] uppercase leading-relaxed tracking-[1px] tabular-nums text-neon-cyan
          pointer-events-none transition-opacity duration-500 ease-out ${shown ? 'opacity-100' : 'opacity-0'}`}
        style={{ textShadow: '0 0 10px #00ffff' }}
      >
        <span className="whitespace-nowrap">{PAST_HEAD}:</span> <span className="whitespace-nowrap">{words.current}</span>
      </p>
      <p role="status" className="sr-only">{spoken}</p>
    </>
  )
}

export default FieldPast
