import { cn } from '@/lib/utils'

// The page's one sign of a state: a dot beside plain words. Amber computes at this moment and beats; red asks for the
// reader, or is a command that failed; grey is an agent at work without computing; white is a pod that stands and costs; a ring waits, or is free, and costs nothing
const LOOKS = { now: 'bg-now', bad: 'bg-destructive', error: 'bg-destructive', warn: 'bg-destructive', note: 'bg-foreground', quiet: 'bg-muted-foreground/60', off: 'border border-muted-foreground bg-transparent' }
export type Tone = keyof typeof LOOKS
export function Dot ({ tone, large = false }: { tone: Tone, large?: boolean }) {
  return (
    <span aria-hidden className={cn('relative inline-flex shrink-0', large ? 'size-2.5' : 'size-1.5')}>
      {tone === 'now' && <span className="absolute size-full rounded-full bg-now opacity-60 motion-safe:animate-ping" />}
      <span className={cn('relative size-full rounded-full', LOOKS[tone])} />
    </span>
  )
}
