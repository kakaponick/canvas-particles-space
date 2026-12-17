import { useEffect } from 'react'
import { Analytics } from '@vercel/analytics/react'
import ParticleCanvas from './components/particle_canvas'
import Workspace from './components/workspace'
import InteractionHints from './components/controls/interaction_hints'
import SceneWaits from './components/controls/scene_waits'
import SceneMenu from './components/scene_menu'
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
      <InteractionHints />
      <SceneWaits />
      <SceneMenu />
    </>
  )
}

function App () {
  useEffect(prefetchModes, [])
  return (
    <div className="min-h-screen">
      <Analytics />
      <ParticleCanvas />
      <SceneOverlays />
      <FilmMode />
      <FilmDrop />
      <Workspace />
    </div>
  )
}

export default App

