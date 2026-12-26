import type { FilmPlan } from '../lib/film'
import { onFrame, type TimelineLane } from '../lib/film_timeline'
import { useFilmStore } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'

/**
 * The second on screen where the picked lane has one key and that stands at another: a value set there is a new key, at
 * which the lane arrives. Null elsewhere, and while the key is in the hand
 */
export function useAway (lane: TimelineLane | undefined, plan: FilmPlan) {
  const held = useTimelineStore(state => lane !== undefined && state.held !== null && state.held.picks.some(pick => pick.lane === lane.id))
  return useFilmStore((state) => {
    if (held || !lane?.editable || lane.track.times.length !== 1) return null
    const at = state.seekTo ?? state.time
    return Math.abs(at - lane.track.times[0]) > 0.5 / plan.fps ? onFrame(at, plan) : null
  })
}
