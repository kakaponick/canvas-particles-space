import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ARMED_BUTTON } from '../hooks/use_armed'
import type { SaveStop } from '../hooks/use_save_stop'

// As wide for each of its words, so the button that stops the save stands where the one that asked did
const STOP_WIDTH = 'w-28 shrink-0 px-1'

interface SaveStopButtonsProps {
  save: SaveStop
  // The element that says what the armed button ends
  describedBy: string
  // A button's look in the place the save is shown
  className: string
}

/** The ways out of a video being saved: Cancel, and once it is pressed or the scene is asked back, the button that stops the save beside the one that keeps it */
function SaveStopButtons ({ save, describedBy, className }: SaveStopButtonsProps) {
  const { armed, closing, pressed, stop, leave, disarm, ask, keep } = save
  const group = useRef<HTMLDivElement>(null)
  // Asked by the bar's way back to the scene, the question may stand below what a short panel shows
  useEffect(() => { if (armed) group.current?.scrollIntoView({ block: 'nearest' }) }, [armed])
  return (
    <div
      ref={group}
      onPointerLeave={leave}
      onBlur={(event) => { if (armed && !event.currentTarget.contains(event.relatedTarget)) disarm() }}
      className="flex shrink-0 gap-1"
    >
      {armed
        ? (
          <>
            <Button
              variant="outline"
              data-save-keep=""
              // Escape is this button's too before it is the panel's
              data-escape-cancels=""
              onClick={keep}
              onKeyDown={(event) => {
                if (event.key !== 'Escape') return
                event.preventDefault()
                event.stopPropagation()
                keep()
              }}
              className={className}
            >
              Keep saving
            </Button>
            <Button
              {...stop}
              variant="outline"
              data-save-stop=""
              aria-describedby={describedBy}
              // The armed look, in the size of the button beside it, whose edge and ring are a bordered button's
              className={cn(className, ARMED_BUTTON, STOP_WIDTH, 'border-danger text-label hover:border-danger hover:text-danger focus-visible:ring-danger')}
            >
              {closing ? 'Stop and leave' : 'Stop saving'}
            </Button>
          </>
        )
        : (
          <Button ref={pressed} variant="outline" data-save-cancel="" aria-label="Cancel saving the video" onClick={ask} className={cn(className, STOP_WIDTH)}>
            <X aria-hidden="true" />
            Cancel
          </Button>
        )}
    </div>
  )
}

export default SaveStopButtons
