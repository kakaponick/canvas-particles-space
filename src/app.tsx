import { Fragment, StrictMode, useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import ParticleCanvas from './components/particle_canvas'
import SceneStandIn from './components/scene_stand_in'
import Workspace from './components/workspace'
import InteractionHints from './components/controls/interaction_hints'
import SceneWaits from './components/controls/scene_waits'
import SceneMenu from './components/scene_menu'
import SceneMarks from './components/scene_marks'
import SceneNav from './components/scene_nav'
import DescentPanel from './components/descent_panel'
import DescentDark from './components/descent_dark'
import { FilmDrop, FilmMode } from './components/mode_shell'
import { prefetchModes } from './lib/mode_chunks'
import { NO_SCENE } from './lib/no_scene'
import { useFilmStore } from './store/film_store'

// React's own check of the panels in development, which mounts each twice; a page with no scene is made to stand at once
const Checked = NO_SCENE ? Fragment : StrictMode

// What talks about the scene, drawn over it; the film mode stands in front of the scene and has none of it
function SceneOverlays () {
  const film = useFilmStore(state => state.open)
  if (film) return null
  return (
    <>
      <SceneMarks />
      <DescentDark />
      <SceneNav />
      <DescentPanel />
      <InteractionHints />
      <SceneWaits />
      <SceneMenu />
    </>
  )
}

// For a screen reader the scene is the page's main part, under its one heading, and the deck's bar its banner
// (deck/bar.tsx). The scene comes first, so the first Tab offers the way past it to the settings, in sight only while
// it holds the focus. In development React mounts all but the scene twice (StrictMode): twice, the scene hands the driver
// every program again, and the page stood still for some six seconds
function App () {
  // A page with no scene is one check's, over in seconds: the modes come as they are asked for
  useEffect(() => NO_SCENE ? undefined : prefetchModes(), [])
  return (
    <div className="min-h-screen">
      <Analytics />
      <a
        href="#settings"
        onClick={(event) => {
          event.preventDefault()
          document.querySelector<HTMLElement>('[data-palette]')?.focus()
        }}
        className="fixed left-2 top-2 z-[80] -translate-y-16 border border-foreground bg-background px-3 py-2 text-label text-foreground focus-visible:translate-y-0"
      >
        Skip to the settings
      </a>
      <main aria-labelledby="page-heading">
        <h1 id="page-heading" className="sr-only">Black hole particle scene</h1>
        {NO_SCENE ? <SceneStandIn /> : <ParticleCanvas />}
        <Checked><SceneOverlays /></Checked>
      </main>
      <Checked>
        <FilmMode />
        <FilmDrop />
        <Workspace />
      </Checked>
    </div>
  )
}

export default App

