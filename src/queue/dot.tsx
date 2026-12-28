import { cn } from '@/lib/utils'

// The page's one sign of a state: a dot beside plain words. Blue computes at this moment and beats; red asks for the
// reader, or is a command that failed; grey is an agent at work without computing; yellow is a pod that stands and costs; a
// ring waits, or is free, and costs nothing
const LOOKS = { now: 'bg-busy', bad: 'bg-destructive', error: 'bg-destructive', warn: 'bg-destructive', note: 'bg-idle', quiet: 'bg-muted-foreground/60', off: 'border border-muted-foreground bg-transparent' }
export type Tone = keyof typeof LOOKS
export function Dot ({ tone }: { tone: Tone }) {
  return (
    <span aria-hidden className="relative inline-flex size-2 shrink-0">
      {tone === 'now' && <span className="absolute size-full rounded-full bg-busy opacity-60 motion-safe:animate-ping" />}
      <span className={cn('relative size-full rounded-full', LOOKS[tone])} />
    </span>
  )
}
