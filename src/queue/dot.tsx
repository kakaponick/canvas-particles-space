import { cn } from '@/lib/utils'

// The page's one sign of a state: a dot beside plain words. Teal computes on a pod at this moment, blue on this computer; red asks for the
// reader, or is a command that failed; grey is an agent at work without computing; yellow is a pod that stands and costs; a
// ring waits, or is free, and costs nothing. None of them beats: a page open for hours would have the card draw for it alone
const LOOKS = { now: 'bg-busy', own: 'bg-own', bad: 'bg-destructive', error: 'bg-destructive', warn: 'bg-destructive', note: 'bg-idle', quiet: 'bg-muted-foreground/60', off: 'border border-muted-foreground bg-transparent' }
export type Tone = keyof typeof LOOKS
export function Dot ({ tone }: { tone: Tone }) {
  return <span aria-hidden className={cn('inline-flex size-2 shrink-0 rounded-full', LOOKS[tone])} />
}
