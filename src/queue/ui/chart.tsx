import * as React from "react"
import { cn } from "@/lib/utils"
import * as TooltipPrimitive from "@radix-ui/react-tooltip"

// The looks of shadcn's chart, its tooltip and its legend, without Recharts: the timeline draws itself

function ChartTooltipContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="chart-tooltip-content"
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn(
          "pointer-events-none z-50 grid max-h-(--radix-tooltip-content-available-height) min-w-32 items-start gap-1.5 overflow-hidden rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs/relaxed shadow-xl",
          className
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  )
}

function ChartLegendContent({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="chart-legend-content"
      className={cn("flex items-center justify-center gap-4 pt-3", className)}
      {...props}
    />
  )
}

// A mark is as the chart draws it, so its size is the caller's; `h-2 w-2` is shadcn's own
function ChartLegendItem({
  mark,
  children,
}: { mark?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={cn("size-2 shrink-0 rounded-[2px]", mark)} />
      {children}
    </div>
  )
}

export { ChartTooltipContent, ChartLegendContent, ChartLegendItem }
