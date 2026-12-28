import { cn } from '@/lib/utils'

// The page's one sign of a state: a dot beside plain words. Amber computes at this moment and beats; red is out of reach or
// went wrong; white asks for the reader; grey is at work without computing, a ring is nothing at all
const LOOKS = { now: 'bg-now', bad: 'bg-destructive-text', error: 'bg-destructive-text', warn: 'bg-foreground', quiet: 'bg-muted-foreground/60', off: 'border border-muted-foreground bg-transparent' }
export type Tone = keyof typeof LOOKS
export function Dot ({ tone, large = false }: { tone: Tone, large?: boolean }) {
  return (
    <span aria-hidden className={cn('relative inline-flex shrink-0', large ? 'size-3' : 'size-2')}>
      {tone === 'now' && <span className="absolute size-full rounded-full bg-now opacity-60 motion-safe:animate-ping" />}
      <span className={cn('relative size-full rounded-full', LOOKS[tone])} />
    </span>
  )
}
