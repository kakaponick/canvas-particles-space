import { Component, Suspense, lazy, useState, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { useLate } from '../../hooks/use_late'
import NotLoaded from '../controls/not_loaded'
import { Spinner } from '../controls/pending'

const LINE = 'flex min-h-9 items-center gap-2 pl-[1.625rem] pr-1.5 text-micro text-muted-foreground'

function Loading ({ label }: { label: string }) {
  const late = useLate(true)
  return <p role="status" className={LINE}>{late && <><Spinner />{label}</>}</p>
}

interface BoundaryProps {
  failed: ReactNode
  onFail: () => void
  children: ReactNode
}

// Holds what a part throws, so a chunk that does not come takes down its own card and never the page with its scene
class Boundary extends Component<BoundaryProps, { down: boolean }> {
  state = { down: false }

  static getDerivedStateFromError () {
    return { down: true }
  }

  componentDidCatch () {
    this.props.onFail()
  }

  render () {
    return this.state.down ? this.props.failed : this.props.children
  }
}

type Load = () => Promise<{ default: ComponentType }>

// The parts asked for, by what fetches each: a part that has come stands at once wherever its card goes. One that
// failed keeps its failure, so it leaves here, and the next try asks anew
const parts = new Map<Load, LazyExoticComponent<ComponentType>>()
function partOf (load: Load) {
  const part = parts.get(load) ?? lazy(load)
  parts.set(load, part)
  return part
}

interface LatePartProps {
  // What fetches the part, one function for as long as the page stands
  load: Load
  // What the line says while it comes, and the part's name, for the line that says it did not
  loading: string
  what: string
}

// A part of a card that is a chunk of its own, fetched when it is first shown. A line says what is loading once that
// takes a while, and what did not load, with the way to try again (not_loaded.tsx)
function LatePart ({ load, loading, what }: LatePartProps) {
  const [tries, setTries] = useState(0)
  const Part = partOf(load)
  return (
    <Boundary
      key={tries}
      onFail={() => { parts.delete(load) }}
      failed={
        <div className={LINE}>
          <NotLoaded
            what={what}
            again={tries > 0}
            onTry={() => {
              // The button goes with the line; the focus stays in the card
              document.activeElement?.closest<HTMLElement>('[data-card]')?.focus({ preventScroll: true })
              setTries(tries + 1)
            }}
            wordsClass="flex-1 py-1 leading-4"
            buttonClass="text-micro max-md:[@media(pointer:coarse)]:h-11"
          />
        </div>
      }
    >
      <Suspense fallback={<Loading label={loading} />}><Part /></Suspense>
    </Boundary>
  )
}

export default LatePart
