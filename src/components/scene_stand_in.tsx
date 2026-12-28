import { useEffect } from 'react'
import { useParticleStore } from '../store/particle_store'

// What stands in the scene's place on a page with none (no_scene.ts): its element, which takes the focus and the keys'
// first Tab as the scene does, and the word that the opening is over, which the hints and the panels wait for
function SceneStandIn () {
  useEffect(() => { useParticleStore.getState().setOpeningOver(true) }, [])
  return <canvas role="application" aria-label="No scene" tabIndex={0} className="fixed left-0 top-0 h-full w-full bg-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ring" />
}

export default SceneStandIn
