import { memo } from 'react'
import { ChevronRight } from 'lucide-react'
import { readStarSystem, type SystemFace } from '../../lib/star_system'
import { faceName, standsWords } from '../../lib/system_words'
import { useParticleStore } from '../../store/particle_store'
import { askBody } from '../../store/system_open'
import { revealSetting } from '../deck/hosts'

// The bodies of the star system a card's look is worn by, at the head of that card: a line each, by its name and where it stands,
// which leads to its own row in Star System, where its place, its mass and its size are set. The look is one for all of them
export const FacedBodies = memo(function FacedBodies ({ face }: { face: SystemFace }) {
  const written = useParticleStore(state => state.starSystem)
  const bodies = readStarSystem(written).filter(body => body.face === face)
  if (bodies.length === 0) return <p className="px-[1.625rem] py-1.5 text-micro leading-4 text-subtle-foreground">{`No ${faceName(face)} in the scene. The switch above adds one.`}</p>
  return (
    <ul aria-label={`Each ${faceName(face)}`}>
      {bodies.map(body => (
        <li key={body.name} className="row">
          <span aria-hidden="true" />
          <button
            type="button"
            title={`${body.name}, ${standsWords(body)}\nShows its place, mass and size in Star System`}
            aria-label={`${body.name}, ${standsWords(body)}: show its place, mass and size in Star System`}
            onClick={(event) => {
              askBody(body.name)
              revealSetting('starSystem', undefined, event.currentTarget)
            }}
            className="flex h-[1.625rem] min-w-0 items-center justify-between gap-3 border-b border-border px-0.5 text-left transition-colors duration-100 hover:bg-foreground/[0.05] max-md:[@media(pointer:coarse)]:h-11"
          >
            <span className="min-w-0 truncate text-label text-foreground">{body.name}</span>
            <span className="flex shrink-0 items-center gap-1 font-mono text-data text-muted-foreground">
              {standsWords(body)}
              <ChevronRight aria-hidden="true" className="h-3 w-3 text-subtle-foreground" />
            </span>
          </button>
          <span aria-hidden="true" />
        </li>
      ))}
    </ul>
  )
})
