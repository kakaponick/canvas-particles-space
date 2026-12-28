import type { LoadedFilm } from '../lib/film_live'

// The frame of the timeline's dock, which stands as tall as its lanes: drawn by the dock (film_timeline.tsx) and, while
// its chunk comes, by what holds its place (film_player.tsx), so the picture gives it its room once

/** As tall as what it holds, up to a cap, past which its lanes scroll. A lane's name, value and + take `--names` of its width, enough on a wide screen for the longest names */
export const DOCK = '[--names:13rem] xl:[--names:17rem] flex max-h-[min(38vh,320px)] shrink-0 flex-col border-t border-rule-strong bg-surface text-label text-ink max-md:min-h-0 max-md:shrink'

/** The header: two rows of one height, side by side where the dock is wide enough, and a line under them, as tall with a key picked as with none. Over the lanes, for the list of its field */
export const DOCK_HEADER = 'relative z-10 shrink-0 border-b border-rule-strong px-2 py-1 [container-type:inline-size]'
export const DOCK_ROWS = 'flex flex-col gap-x-4 gap-y-1 pb-0.5 [@container(min-width:66rem)]:flex-row'
export const DOCK_ROW = 'flex h-6 min-w-0 items-center gap-2 [@media(pointer:coarse)]:h-11'
export const DOCK_LINE = 'flex h-4 items-center gap-1.5 text-micro [@container(max-width:34rem)]:h-8'
/** Its words: one line, and two on a phone, whose finger reads no title for the rest */
export const DOCK_WORDS = 'min-w-0 truncate [@container(max-width:34rem)]:line-clamp-2 [@container(max-width:34rem)]:whitespace-normal'

/** What scrolls: the lanes up and down, and their time along once it is zoomed. The bar along its foot keeps its place while there is nowhere to scroll, so a zoom moves nothing; what takes the focus comes clear of the names and the ruler */
export const DOCK_LANES = 'relative min-h-0 flex-auto overflow-x-scroll overflow-y-auto overscroll-contain [container-type:inline-size] scroll-pl-[calc(var(--names)+0.75rem)] scroll-pr-3 scroll-pt-6 [@media(pointer:coarse)]:scroll-pt-11'
/** At least the ruler and two lanes tall */
export const DOCK_LEAST = 'min-h-[4.5rem] [@media(pointer:coarse)]:min-h-[8.25rem]'
/** The rows' heights: the ruler's and a lane's, and a stretch's */
export const DOCK_LANE = 'h-6 [@media(pointer:coarse)]:h-11'
export const DOCK_SPAN = 'h-6'

/** How many lanes and rows of stretches the dock will draw for a film, read off its plan with nothing of the planner */
export function dockRows (film: Pick<LoadedFilm, 'source' | 'plan'> | null) {
  const plan = film?.plan
  if (!film || !plan) return { lanes: 0, spans: 0 }
  const paces = (['speed', 'fade'] as const).filter(id => plan[id] || typeof film.source[id] === 'object').length
  return {
    lanes: paces + plan.tracks.filter(track => track.target === 'settings').length,
    spans: [plan.shots, plan.captions.filter(caption => !caption.subtitle), plan.speech].filter(spans => spans.length > 0).length
  }
}
