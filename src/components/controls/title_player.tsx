import { useLayoutEffect, useRef } from 'react'
import { Play, Repeat, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { readRound, roundWords } from '../../lib/loop_words'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import {
  TITLE_SECONDS, playTitle, repeatTitle, setTitleTime, stopTitle, titleSeen, useTitleRun, watchTitle, wholeRun, type TitleTimes
} from '../../store/title_run_store'
import SliderControl from './slider_control'

// The title's animation as the hand plays it (title_run_store.ts): one press runs the words in, lets them stand and takes them
// out, on a strip cut by the seconds each part takes; the ways and the seconds stand in the rows under it

const inSeconds = (value: number) => value.toFixed(value < 10 ? 2 : 1)
const secondsWords = (value: number) => roundWords(Number(value.toFixed(2)))

const PARTS: readonly { part: keyof TitleTimes, name: string, hint: string }[] = [
  { part: 'arrive', name: 'In', hint: 'How long the words take to arrive' },
  { part: 'stand', name: 'Stands', hint: 'How long the words stand before they go' },
  { part: 'leave', name: 'Out', hint: 'How long the words take to leave' }
]

// Where the run is, on the strip and in seconds: written straight to the elements as a frame is drawn, never through React
function Strip ({ times }: { times: TitleTimes }) {
  const head = useRef<HTMLSpanElement>(null)
  const whole = wholeRun(times)
  useLayoutEffect(() => {
    const draw = () => { if (head.current) head.current.style.transform = `scaleX(${Math.min(titleSeen.at / whole, 1).toFixed(4)})` }
    draw()
    return watchTitle(draw)
  }, [whole])
  return (
    <div aria-hidden="true" className="mt-2">
      <div className="relative h-1 overflow-hidden bg-input">
        <span ref={head} className="absolute inset-0 origin-left bg-foreground" style={{ transform: 'scaleX(0)' }} />
        {[times.arrive, times.arrive + times.stand].map((at, index) => (
          <span key={index} className="absolute inset-y-0 w-0.5 bg-card" style={{ left: `${at / whole * 100}%` }} />
        ))}
      </div>
      <div className="mt-1 flex text-micro leading-4 text-muted-foreground">
        {PARTS.map(({ part, name }) => (
          <span key={part} className="min-w-0 overflow-hidden text-clip whitespace-nowrap" style={{ width: `${times[part] / whole * 100}%` }}>{name}</span>
        ))}
      </div>
    </div>
  )
}

function Clock ({ whole }: { whole: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    let written = ''
    const write = () => {
      const text = inSeconds(Math.min(titleSeen.at, whole))
      if (ref.current && text !== written) ref.current.textContent = written = text
    }
    write()
    return watchTitle(write)
  }, [whole])
  return (
    <span aria-hidden="true" className="ml-auto whitespace-nowrap font-mono text-data tabular-nums text-muted-foreground">
      <span ref={ref} className="text-foreground" /> / {secondsWords(whole)}
    </span>
  )
}

export function TitlePlayer () {
  const playing = useTitleRun(state => state.playing)
  const again = useTitleRun(state => state.again)
  const times = useTitleRun(state => state.times)
  const film = useFilmStore(state => state.open)
  // Standing still, words the light front lights wait in the dark for a blast
  const dark = useParticleStore(state => Math.round(state.titleEntrance) === 0 && state.blast === 0)
  return (
    <div data-title-player="" className="break-inside-avoid px-[1.625rem] pb-1 pt-1">
      <div className="flex items-center gap-1.5">
        <Button
          className="w-[4.75rem]"
          variant={playing ? 'outline' : 'default'}
          aria-disabled={film || undefined}
          title={film ? 'A film plays its title by its timeline' : playing ? 'Back to the scene as its settings have it' : 'The words arrive, stand and leave'}
          onClick={() => { if (playing) stopTitle(); else playTitle() }}
        >
          {playing ? <Square aria-hidden="true" className="fill-current" /> : <Play aria-hidden="true" />}
          {playing ? 'Stop' : 'Play'}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-pressed={again}
          aria-label="Repeat the title"
          title={again ? 'Plays over and over' : 'Plays once'}
          onClick={() => repeatTitle(!again)}
          className={cn(again && 'bg-muted text-foreground')}
        >
          <Repeat aria-hidden="true" />
        </Button>
        <Clock whole={wholeRun(times)} />
      </div>
      <Strip times={times} />
      <p role="status" className="mt-1 min-h-4 truncate text-micro leading-4 text-muted-foreground">
        {film ? 'A film plays its title by its timeline.' : dark && !playing ? 'Dark until a blast lights it. Play sets one off.' : ''}
      </p>
    </div>
  )
}

export function TitleTime ({ of: part, label, spoken }: { of: keyof TitleTimes, label: string, spoken: string }) {
  const value = useTitleRun(state => state.times[part])
  return (
    <SliderControl
      id={`title-${part}`}
      label={label}
      ariaLabel={spoken}
      description={PARTS.find(one => one.part === part)?.hint}
      value={value}
      min={TITLE_SECONDS.min}
      max={TITLE_SECONDS.max}
      step={TITLE_SECONDS.step}
      curve="log"
      formatValue={secondsWords}
      readValue={readRound}
      entryText={secondsWords}
      onChange={seconds => setTitleTime(part, seconds)}
    />
  )
}
