import { DiamondPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useFilmStore } from '../store/film_store'
import { withKeys } from '../store/undo_words'
import { useTimelineShown } from '../hooks/use_timeline_shown'
import { keepBlocked, keepHere } from '../lib/film_keep'
import { clock } from '../lib/film_ui'
import { namesTold, settingName } from '../lib/setting_names'

// Keep, the one press that makes keyframes of what the hand did to the film (film_keep.ts). It says the second it
// writes at on its face, in a width that holds the longest film's, and what it keeps in its name and its title

const FACE = 'h-6 shrink-0 gap-1.5 rounded-sm border-rule-strong bg-transparent px-2 text-label font-medium text-ink hover:border-ink-2 hover:bg-ink/10 hover:text-ink ' +
  'focus-visible:border-ink aria-disabled:border-rule aria-disabled:text-ink-3 aria-disabled:hover:bg-transparent'

function useKeep () {
  const keeps = useFilmStore(state => state.keeps)
  const playing = useFilmStore(state => state.playing)
  const saving = useFilmStore(state => state.saving !== null)
  const blocked = keepBlocked({ keeps, playing, saving })
  // The second changes a few times a second while the film plays, when nothing can be kept
  const second = useFilmStore(state => clock(state.seekTo ?? state.time, true))
  // The film's last second is the longest its button has to write
  const longest = useFilmStore(state => clock(state.facts?.duration ?? 0, true))
  return { blocked, second, longest, names: namesTold(keeps.map(settingName)) }
}

function KeepButton ({ blocked, second, longest, names, describedBy, className, wordClass }: ReturnType<typeof useKeep> & { describedBy?: string, className?: string, wordClass?: string }) {
  return (
    <Button
      variant="outline"
      data-film-keep=""
      aria-disabled={blocked !== '' || undefined}
      aria-label={blocked ? `Keep at ${second}` : `Keep ${names} at ${second}`}
      aria-describedby={describedBy}
      aria-keyshortcuts="I"
      title={blocked || withKeys(`Keep ${names} at ${second}, as keyframes`, 'I')}
      onClick={(event) => {
        const row = event.currentTarget.parentElement
        // The transport's button goes with what it kept: the focus, where it stood on it, goes to the way to the keyframes
        void keepHere().then(() => {
          if (document.activeElement !== document.body) return
          const next = row?.querySelector<HTMLElement>('[aria-label="Timeline"]') ?? row?.querySelector<HTMLElement>('[data-film-play]')
          next?.focus({ preventScroll: true })
        })
      }}
      className={cn(FACE, className)}
    >
      <DiamondPlus aria-hidden="true" />
      <span className={wordClass}>Keep at</span>
      <span className="text-left font-mono text-data tabular-nums" style={{ minWidth: `${longest.length}ch` }}>{second}</span>
    </Button>
  )
}

/** In the timeline's header: always there, dim while there is nothing to keep, with why in the line that `describedBy` names */
export function DockKeep ({ describedBy }: { describedBy: string }) {
  return <KeepButton {...useKeep()} describedBy={describedBy} wordClass="[@container(max-width:28rem)]:hidden" className="[@media(pointer:coarse)]:h-11" />
}

/** In the transport while no timeline stands under it: there while the film stands with something to keep, in the room before the pace, where it moves nothing */
export function TransportKeep ({ fullscreen }: { fullscreen: boolean }) {
  const inTimeline = useTimelineShown(fullscreen)
  const keep = useKeep()
  if (inTimeline || keep.blocked !== '') return null
  return <KeepButton {...keep} wordClass="[@container(max-width:40rem)]:hidden" className="h-9 [@media(pointer:coarse)]:h-11" />
}
