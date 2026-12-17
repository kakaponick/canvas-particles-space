import { useEffect, useState } from 'react'

// How many of the scene's programs the driver has finished, and of how many (scene.programsCount)
export interface ProgramsCount {
  done: number
  total: number
}

// The elapsed time is shown once the wait has lasted this long, s: a warm load is through before it
const ELAPSED_AFTER_S = 3
// and the note on when the wait comes back, once it has lasted this long, s
const NOTE_AFTER_S = 12
// The fade-out's length, ms: as index.html's .scene-loading transition
const FADE_MS = 600

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

// The line the page shows until the scene's first frame, in the place and look of index.html's (.scene-loading),
// which the page shows before its script runs and which this one takes over: while the driver compiles the
// scene's programs, how many are done and how long the page has waited since it opened. A cold compile of the
// field's step takes minutes on some cards (docs/step_cost.md). The programs' texts are built from constants, so
// the browser's own cache of compiled programs serves a later visit, until an update changes a shader's text:
// the note says that much and no more, in words no wider than what a card keeps clear round the frame's middle
// (CLEAR_SHARE, workspace_store.ts), so a card opened meanwhile cuts none of it. It fades out once the renderer is made (`count` null) and is then gone. A
// screen reader hears that the scene loads and that it is ready, not each count
function SceneLoading ({ count }: { count: ProgramsCount | null }) {
  const shown = count !== null
  const [gone, setGone] = useState(false)
  // Whole seconds since the page opened (performance.now's origin is the navigation's)
  const [seconds, setSeconds] = useState(() => Math.floor(performance.now() / 1000))

  useEffect(() => {
    if (!shown) {
      const timer = window.setTimeout(() => setGone(true), FADE_MS)
      return () => window.clearTimeout(timer)
    }
    const timer = window.setInterval(() => setSeconds(Math.floor(performance.now() / 1000)), 1000)
    return () => window.clearInterval(timer)
  }, [shown])

  if (gone) return null
  const parts = []
  if (count && count.total > 0) parts.push(`part ${count.done} of ${count.total}`)
  if (seconds >= ELAPSED_AFTER_S) parts.push(clock(seconds))
  return (
    <div className="scene-loading" data-done={shown ? undefined : ''}>
      <div className="scene-loading-ring" aria-hidden="true" />
      <div aria-hidden="true">
        <p className="scene-loading-head">Building the scene</p>
        {/* Three lines from the first, as index.html's, so the ring never moves as one fills */}
        <p className="scene-loading-more">{parts.join(' · ') || ' '}</p>
        <p className="scene-loading-more">{seconds >= NOTE_AFTER_S ? 'Only on a first visit' : ' '}</p>
      </div>
      <p role="status" className="sr-only">{shown ? 'Loading the scene' : 'The scene is ready'}</p>
    </div>
  )
}

export default SceneLoading
