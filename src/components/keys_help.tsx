import { useParticleStore } from '../store/particle_store'
import { cameraKeysHelp } from '../lib/camera_keys'
import { fullNameOf, steadOf, turnWords } from '../lib/stead_words'

// What the keys do on the focused scene, for a screen reader: it names what stands there, and is drawn again as that
// changes, apart from the canvas
function KeysHelp ({ id }: { id: string }) {
  const turn = useParticleStore(turnWords)
  const name = useParticleStore(fullNameOf)
  const framed = useParticleStore(state => steadOf(state) !== '')
  return <p id={id} className="sr-only">{cameraKeysHelp(turn, name, framed)}</p>
}

export default KeysHelp
