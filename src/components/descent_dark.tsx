import { useEffect, useState } from 'react'
import { isDescending } from '../lib/descent_camera'
import { descentSight, type DescentSight } from '../lib/descent_look'
import { leaveDescent, lightSky, lookInDescent, rescueDescent } from '../store/descent_hand'
import { useFilmStore } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { useWorkspace } from '../store/workspace_store'

// A descent's frame with nothing but black in it says why, in the middle of the black, with the ways out as buttons: the
// settings can put the camera where no light comes to it (a slider, a pasted view, a look into the hole), and a black
// screen alone looks like a broken page

// How long the settings rest before the frame is judged, ms: a look passing over the dark is no black frame, and the
// frame's points are asked once a move, not once a frame
const JUDGED_AFTER_MS = 250

const BUTTON = 'flex h-8 items-center border border-rule-strong bg-carbon px-3 text-label text-ink transition-colors duration-100 hover:bg-ink hover:text-carbon max-md:h-11 [@media(pointer:coarse)]:h-11'

interface Words {
  why: string
  more: string
  ways: readonly { label: string, run: () => void }[]
}
const LEAVE = { label: 'Leave the descent', run: leaveDescent }
const WORDS: Record<Exclude<DescentSight, 'sky'>, Words> = {
  hovers: {
    why: 'Nothing can hover this deep',
    more: 'No light reaches a camera held here, so the frame is black.',
    ways: [{ label: 'Free fall instead', run: () => rescueDescent(true) }, { label: 'Rise to where it can hover', run: () => rescueDescent(false) }, LEAVE]
  },
  inner: {
    why: 'Nothing is drawn this deep',
    more: 'The picture ends at the second horizon of a spinning hole.',
    ways: [{ label: 'Rise back into view', run: () => rescueDescent(false) }, LEAVE]
  },
  unlit: {
    why: 'Nothing lights the sky',
    more: 'A descent shows the sky alone, and its stars and clouds are off.',
    ways: [{ label: 'Turn on the Nebula', run: lightSky }, LEAVE]
  },
  dark: {
    why: 'The hole fills the view',
    more: 'The sky is out of the frame.',
    ways: [{ label: 'Look at its edge', run: () => lookInDescent('edge') }, { label: 'Look at the sky', run: () => lookInDescent('sky') }, LEAVE]
  }
}

function DescentDark () {
  const [sight, setSight] = useState<DescentSight>('sky')
  const openingOver = useParticleStore(state => state.openingOver)
  const filmInScene = useFilmStore(state => state.inScene)
  const hidden = useWorkspace(state => state.hidden)
  useEffect(() => {
    let timer = 0
    const judge = () => {
      timer = 0
      const state = useParticleStore.getState()
      setSight(isDescending(state) ? descentSight(state, window.innerWidth, window.innerHeight) : 'sky')
    }
    const later = () => {
      if (timer === 0) timer = window.setTimeout(judge, JUDGED_AFTER_MS)
    }
    judge()
    const unsubscribe = useParticleStore.subscribe((state, previous) => {
      if (isDescending(state) || isDescending(previous)) later()
    })
    window.addEventListener('resize', later)
    return () => {
      window.clearTimeout(timer)
      unsubscribe()
      window.removeEventListener('resize', later)
    }
  }, [])
  const words = sight === 'sky' || !openingOver || filmInScene || hidden ? null : WORDS[sight]
  return (
    <div role="status" className="pointer-events-none fixed inset-0 z-20 flex items-center justify-center pl-[var(--dock-left,0px)] pr-[var(--dock-right,0px)]">
      {words && (
        <div className="flex max-w-[min(28rem,calc(100vw-2rem))] flex-col items-center gap-1 text-center">
          <p className="text-label font-medium text-ink">{words.why}</p>
          <p className="text-label text-ink-2">{words.more}</p>
          <div className="pointer-events-auto mt-3 flex flex-wrap justify-center gap-2">
            {words.ways.map(way => <button key={way.label} type="button" onClick={way.run} className={BUTTON}>{way.label}</button>)}
          </div>
        </div>
      )}
    </div>
  )
}

export default DescentDark
