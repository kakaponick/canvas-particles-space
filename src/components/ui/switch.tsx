import { cn } from '@/lib/utils'

// Mira's switch as a drawing, 28 by 16 px: the button round it is the place's own (a row's, a menu's line), as large as that
// place, and says its state. The state is form: filled with its knob at the right, or a dim track with it at the left. It takes
// the pointer from a parent of the group `switch`
export function SwitchMark ({ on }: { on: boolean }) {
  return (
    <span
      className={cn(
        'relative block h-4 w-7 shrink-0 rounded-full border border-transparent transition-colors duration-150 motion-reduce:transition-none forced-colors:border-[ButtonText]',
        on ? 'bg-primary forced-colors:bg-[Highlight]' : 'bg-input group-hover/switch:bg-ring'
      )}
    >
      <span
        className={cn(
          'absolute top-0 size-3.5 rounded-full transition-[left] duration-150 motion-reduce:transition-none forced-colors:bg-[ButtonText]',
          on ? 'left-3 bg-primary-foreground' : 'left-0 bg-foreground'
        )}
      />
    </span>
  )
}
