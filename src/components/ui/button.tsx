import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Mira's button (shadcn, preset b3ESkHaFec), written for Tailwind 3, with what the shell adds: the four sizes of its type, a
// finger's height under a finger, and a button that cannot act now dim in its place, still in reach (`aria-disabled`)
const buttonVariants = cva(
  'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap border border-transparent bg-clip-padding text-label font-medium transition-colors duration-100 focus-visible:border-ring disabled:pointer-events-none disabled:opacity-50 aria-disabled:cursor-default aria-disabled:text-subtle-foreground aria-disabled:hover:text-subtle-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/80 aria-disabled:bg-muted aria-disabled:hover:bg-muted',
        outline: 'border-border bg-input-fill text-foreground hover:bg-input aria-expanded:bg-muted aria-disabled:hover:bg-input-fill',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
        ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground aria-disabled:hover:bg-transparent',
        destructive: 'bg-destructive/20 text-destructive hover:bg-destructive/30 focus-visible:border-destructive/40 focus-visible:outline-destructive'
      },
      size: {
        default: 'h-7 gap-1.5 px-2 [@media(pointer:coarse)]:h-11 [&_svg]:size-3.5',
        xs: 'h-5 gap-1 px-1.5 text-micro [@media(pointer:coarse)]:h-11 [&_svg]:size-3',
        sm: 'h-6 gap-1.5 px-2 [@media(pointer:coarse)]:h-11 [&_svg]:size-3.5',
        lg: 'h-9 gap-1.5 px-2.5 [@media(pointer:coarse)]:h-11 [&_svg]:size-4',
        icon: 'size-7 [@media(pointer:coarse)]:size-11 [&_svg]:size-4',
        'icon-sm': 'size-6 [@media(pointer:coarse)]:size-11 [&_svg]:size-3.5',
        'icon-lg': 'size-9 [@media(pointer:coarse)]:size-11 [&_svg]:size-4'
      }
    },
    defaultVariants: { variant: 'default', size: 'default' }
  }
)

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button ({ className, variant, size, asChild = false, type = 'button', ...props }, ref) {
  const Comp = asChild ? Slot : 'button'
  return <Comp ref={ref} type={asChild ? undefined : type} data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />
})

export { Button, buttonVariants }
export type { ButtonProps }
