import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface ToggleButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  // On or off for a toggle; left out for a plain action, which then announces no pressed state
  active?: boolean
}

// The shell's quiet button: an outline that takes the ink while its option is on, or a plain outlined action
// without `active`. Forced colours drop the fill, so there an option that is on takes the system's highlight
const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(function ToggleButton ({ active, className, type = 'button', ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      aria-pressed={active}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-sm border text-label font-medium transition-colors duration-100',
        'disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
        active
          ? 'border-ink bg-ink text-carbon hover:bg-ink/90 focus-visible:outline-carbon focus-visible:-outline-offset-[3px] forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:forced-color-adjust-none'
          : 'border-rule-strong bg-transparent text-ink-2 hover:border-ink-2 hover:bg-ink/10 hover:text-ink',
        className
      )}
      {...props}
    />
  )
})

export default ToggleButton
