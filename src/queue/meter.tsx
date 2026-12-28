import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

// How great a figure is, before it is read: its share of a whole, or of the greatest beside it. `parts` go in order, each of
// its own colour; what is left is the track
export function Meter ({ parts, className }: { parts: { share: number, fill: string }[], className?: string }) {
  return (
    <span aria-hidden className={cn('flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-foreground/8', className)}>
      {parts.map(({ share, fill }) => share > 0 && <span key={fill} className={cn('h-full min-w-0.5', fill)} style={{ width: `${Math.min(1, share) * 100}%` }} />)}
    </span>
  )
}
// A figure of a table with its meter, on the column of its kind; without `share` the figure alone. `width` is the figure's own,
// so the meters of a column are of one length and are read against each other. `head` is the column's name for who hears the
// page: a row is one button, which a cell of a table cannot stand in. With nothing to tell it is a dash
export function Figure ({ head, share, fill = 'bg-busy', width, children, className }: { head: string, share?: number, fill?: string, width?: string, children?: ReactNode, className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5 whitespace-nowrap tabular-nums', !children && 'max-sm:hidden', className)}>
      <span className="sr-only">, {head}: </span>
      {share !== undefined && <Meter className="hidden flex-1 sm:flex" parts={[{ share, fill }]} />}
      <span className={cn('sm:ml-auto sm:text-right', width, !children && 'text-muted-foreground')}>{children || '—'}</span>
    </span>
  )
}
