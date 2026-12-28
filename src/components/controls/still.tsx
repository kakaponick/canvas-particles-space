import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface StillProps {
  // Where the picture is, a file of the site or a data address; none leaves the plate
  address?: string
  // The frame's size with its hairline, CSS pixels at the page's own text size: it grows with the text
  width: number
  height: number
  // What the plate says while there is no picture
  children?: ReactNode
  // A list's stills are read as they come near the window; one that stands alone, at once
  loading?: 'lazy' | 'eager'
  className?: string
}

// A small picture of what a row or a strip names, in a frame of its own size: one that has not come yet, or cannot
// be read, leaves the plate and moves nothing. It is the eye's alone: the row says in words what it shows
function Still ({ address, width, height, children, loading = 'lazy', className }: StillProps) {
  const [failed, setFailed] = useState<string | undefined>(undefined)
  const shown = address !== undefined && address !== failed
  return (
    <span
      aria-hidden="true"
      style={{ width: `${width / 16}rem`, height: `${height / 16}rem` }}
      className={cn('flex shrink-0 items-center justify-center overflow-hidden border border-input bg-background text-center text-micro text-subtle-foreground', className)}
    >
      {shown
        // A picture of its own for each address, so the last one never stands beside the next one's name
        ? <img key={address} loading={loading} decoding="async" src={address} alt="" width={width} height={height} draggable={false} onError={() => setFailed(address)} className="h-full w-full object-cover" />
        : children}
    </span>
  )
}

export default Still
