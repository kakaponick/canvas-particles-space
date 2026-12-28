import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useLate } from '../../hooks/use_late'

// As the film player's badges draw it
export function Spinner ({ className }: { className?: string }) {
  return <LoaderCircle aria-hidden="true" className={cn('h-3.5 w-3.5 shrink-0 animate-spin text-foreground motion-reduce:animate-none', className)} />
}

// Stands in a mode's place while its chunk comes (mode_shell.tsx): the mode's black ground at once, so the scene does
// not show through, the ring only once the chunk has taken a while (useLate)
export function ModeLoading ({ shown, label }: { shown: boolean, label: string }) {
  const late = useLate(shown)
  if (!shown) return null
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black">
      {late && (
        <p className="flex items-center gap-2 text-label text-foreground">
          <Spinner className="h-4 w-4" />
          <span role="status">{label}</span>
        </p>
      )}
    </div>
  )
}
