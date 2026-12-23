import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import ParticleCanvas from './components/particle_canvas'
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
import { useFilmStore } from './store/film_store'

// What is drawn over the particle scene to talk about it; the film mode stands in front of the scene and
// has none of it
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

// The page's parts as a screen reader lists them: the scene is its main part, under the page's one heading,
// and the deck's bar its banner (deck/bar.tsx). The scene comes first in the page, so the first Tab offers
// the way past it to the settings, in sight only while it holds the focus
function App () {
  useEffect(prefetchModes, [])
  return (
    <div className="min-h-screen">
      <Analytics />
      <a
        href="#settings"
        onClick={(event) => {
          event.preventDefault()
          document.querySelector<HTMLElement>('[data-palette]')?.focus()
        }}
        className="fixed left-2 top-2 z-[80] -translate-y-16 border border-ink bg-carbon px-3 py-2 text-label text-ink focus-visible:translate-y-0"
      >
        Skip to the settings
      </a>
      <main aria-labelledby="page-heading">
        <h1 id="page-heading" className="sr-only">Black hole particle scene</h1>
        <ParticleCanvas />
        <SceneOverlays />
      </main>
      <FilmMode />
      <FilmDrop />
      <Workspace />
    </div>
  )
}

export default App

