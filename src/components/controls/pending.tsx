import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLate } from '../../hooks/use_late'

// The page's turning ring, as the film player's badges draw it; still where reduced motion is asked for
export function Spinner ({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden="true" className={cn('h-3.5 w-3.5 shrink-0 animate-spin text-neon-cyan motion-reduce:animate-none', className)} />
}

// What stands in a mode's place while its chunk comes (mode_shell.tsx): the mode's black ground at once, so
// the scene does not show through for the moment it takes, and the ring with what comes once it has taken a
// while (useLate). Nothing once the mode is closed, though its chunk still comes
export function ModeLoading ({ shown, label }: { shown: boolean, label: string }) {
  const late = useLate(shown)
  if (!shown) return null
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black">
      {late && (
        <p className="flex items-center gap-2 font-orbitron text-[11px] uppercase tracking-[1px] text-neon-cyan">
          <Spinner className="h-4 w-4" />
          <span role="status">{label}</span>
        </p>
      )}
    </div>
  )
}
