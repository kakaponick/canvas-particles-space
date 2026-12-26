import { useId, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface NameFieldProps {
  // The name that stands, which the field opens with, picked
  name: string
  // Why a typed name cannot be taken; empty where it can
  problemOf: (typed: string) => string
  onTake: (typed: string) => void
  // `focus`: what the field stood in takes the focus the field held
  onLeave: (focus: boolean) => void
}

/**
 * A name being typed over, in the name's place: a preset's, a film's. Enter or leaving takes it, Escape keeps the old
 * one; one that cannot be taken says why under the field, over what stands there, and leaving drops it. What holds the
 * field is `relative`
 */
function NameField ({ name, problemOf, onTake, onLeave }: NameFieldProps) {
  const [typed, setTyped] = useState(name)
  const [asked, setAsked] = useState(false)
  const why = problemOf(typed)
  const said = asked || typed.trim() !== '' ? why : ''
  const whyId = useId()
  const line = useRef<HTMLParagraphElement>(null)
  // A field taken out of the page loses the focus once more
  const over = useRef(false)
  useLayoutEffect(() => { if (said) line.current?.scrollIntoView({ block: 'nearest' }) }, [said])
  const leave = (take: boolean, focus: boolean) => {
    if (over.current) return
    over.current = true
    onLeave(focus)
    if (take && typed !== name) onTake(typed)
  }
  return (
    <>
      <input
        type="text"
        autoFocus
        data-name-field=""
        value={typed}
        onChange={event => setTyped(event.target.value)}
        onFocus={event => event.target.select()}
        onBlur={() => leave(why === '', false)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' && event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          if (event.key === 'Enter' && why) setAsked(true)
          else leave(event.key === 'Enter', true)
        }}
        data-escape-cancels=""
        aria-label={`New name of ${name}`}
        aria-invalid={said !== ''}
        aria-describedby={whyId}
        className={cn('h-full min-w-0 flex-1 border bg-carbon px-1.5 text-label text-ink focus-visible:-outline-offset-1', said ? 'border-danger focus-visible:outline-danger' : 'border-ink')}
      />
      {/* Over the row under it, as a tip stands, so no row moves */}
      <p id={whyId} ref={line} role="alert" className={cn('absolute right-0 top-full z-[3] border border-danger bg-raised px-2 py-0.5 text-micro text-danger', !said && 'hidden')}>{said}</p>
    </>
  )
}

export default NameField
