import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** Mira's key cap */
export function Kbd ({ className, ...props }: ComponentProps<'kbd'>) {
  return <kbd className={cn('inline-flex h-5 min-w-5 items-center justify-center bg-muted px-1 font-sans text-micro font-medium text-muted-foreground forced-colors:border', className)} {...props} />
}
