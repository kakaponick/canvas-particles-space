import { useId } from 'react'
import { Move, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { sayOverScene, sceneHand, togglePlacing, useScenePointerStore } from '../../store/scene_pointer_store'
import { useWhyNoStart } from '../../store/start_place'

// Where the flight begins, by the hand: Place on scene stands its disc over the picture to be dragged
// (particle_canvas.tsx), and Refill starts there what already flies too, which otherwise goes on from where it
// was born. One that cannot act now keeps its place, dim, and says why
function StartControls () {
  const placing = useScenePointerStore(state => state.placing)
  const unplaced = useWhyNoStart()
  const unfilled = useWhyNoStart(true)
  const placeId = useId()
  const fillId = useId()
  const on = placing && unplaced === undefined

  return (
    <div data-start-controls="" className="flex break-inside-avoid flex-wrap gap-1.5 px-[1.625rem] pb-1 pt-2">
      <Button
        variant={on ? 'default' : 'outline'}
        aria-pressed={on}
        aria-disabled={unplaced !== undefined || undefined}
        aria-describedby={placeId}
        title={unplaced ?? 'Drag the start on the scene itself'}
        onClick={() => { if (unplaced === undefined) togglePlacing(); else sayOverScene(unplaced) }}
      >
        <Move aria-hidden="true" />
        Place on scene
      </Button>
      <p id={placeId} hidden>{unplaced ?? 'Shows the start on the scene to drag. With the scene focused, W, A, S and D move it, the square brackets size it, Escape ends it'}</p>
      <Button
        variant="outline"
        aria-disabled={unfilled !== undefined || undefined}
        aria-describedby={fillId}
        title={unfilled ?? 'Start the particles already flying here too'}
        onClick={() => { if (unfilled === undefined) sceneHand.fillField?.(); else sayOverScene(unfilled) }}
      >
        <RotateCw aria-hidden="true" />
        Refill
      </Button>
      <p id={fillId} hidden>{unfilled ?? 'Makes the field anew, all of it flown from this start'}</p>
    </div>
  )
}

export default StartControls
