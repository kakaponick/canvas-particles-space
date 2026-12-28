// A film's track and its value at a second. Apart from the planner (film.ts), which is large, so the page's opening
// (opening.ts) moves its tracks from the first script without it.
import { betweenSystems } from './star_system'

export const EASES = ['ease', 'linear', 'in', 'out', 'hold'] as const
export type Ease = typeof EASES[number]

export interface FilmTrack {
  key: string
  // 'speed': the film's pace; 'fade': the dark laid over its picture; 'caption': a caption's or a shape's own numbers
  target: 'settings' | 'speed' | 'fade' | 'caption'
  // A colour moves channel by channel
  color: boolean
  // A switch: 0 or 1, flips at a key's second instead of moving towards it
  toggle: boolean
  // shapeA, shapeB as written: values index this list, switched as a toggle
  words?: string[]
  // A choice (titleEntrance): values index the setting's options, switched as a toggle
  choice?: boolean
  times: number[]
  values: number[]
  // How the value arrives at each key from the one before
  eases: Ease[]
  // A camera key's glide: its speed at each key, units a second (glideSlopes). Absent for other keys, whose "ease"
  // starts and ends each move at rest
  slopes?: number[]
  // Seconds: after its last key the track plays its last `every` seconds again and again to the film's end; absent, it
  // holds the last value
  every?: number
}

export function easeShare (share: number, ease: Ease) {
  if (ease === 'linear') return share
  if (ease === 'in') return share * share
  if (ease === 'out') return 1 - (1 - share) * (1 - share)
  if (ease === 'hold') return share < 1 ? 0 : 1
  return share * share * (3 - 2 * share)
}

function mixColor (from: number, to: number, share: number) {
  const channel = (shift: number) => Math.round((from >> shift & 255) + ((to >> shift & 255) - (from >> shift & 255)) * share)
  return (channel(16) << 16) | (channel(8) << 8) | channel(0)
}

// The second from which two tracks of one key differ: Infinity if they are the same, 0 if they differ from the film's
// first second on. A key changes the way to it from the key before, and a track holds its first value until its first
// key, so a first key that only moved leaves the seconds before it alone
export function tracksPart (before: FilmTrack, after: FilmTrack) {
  if (before.toggle !== after.toggle || before.color !== after.color || before.choice !== after.choice || before.every !== after.every || (before.words === undefined) !== (after.words === undefined)) return 0
  const held = (track: FilmTrack, index: number) => track.words ? track.words[track.values[index]] : track.values[index]
  const shared = Math.min(before.times.length, after.times.length)
  for (let index = 0; index < shared; index++) {
    if (before.times[index] === after.times[index] && held(before, index) === held(after, index) && before.eases[index] === after.eases[index] && before.slopes?.[index] === after.slopes?.[index]) continue
    if (index > 0) return before.times[index - 1]
    return held(before, 0) === held(after, 0) ? Math.min(before.times[0], after.times[0]) : 0
  }
  return before.times.length === after.times.length ? Infinity : before.times[shared - 1]
}

// Seconds to either side a track's pace is read over
const PACE_SPAN = 1 / 480

/**
 * How fast a track moves at a second, units a second: the slower of the way it came by and the way it goes on, so a jump (a
 * cut) is no pace; at the film's first second, the way it goes on.
 */
export function trackRate (track: FilmTrack, time: number) {
  if (track.toggle) return 0
  const now = trackValue(track, time)
  const ahead = (trackValue(track, time + PACE_SPAN) - now) / PACE_SPAN
  if (time < PACE_SPAN) return ahead
  const behind = (now - trackValue(track, time - PACE_SPAN)) / PACE_SPAN
  return Math.abs(ahead) < Math.abs(behind) ? ahead : behind
}

/** The text a track of words holds at a second: the one last switched to, or for a list of bodies the list on its way to the next (betweenSystems). */
export function trackText (track: FilmTrack, time: number): string {
  const words = track.words ?? []
  const now = words[trackValue(track, time)] ?? ''
  if (track.key !== 'starSystem' || now === '') return now
  const { times, values, eases, every } = track
  const last = times.length - 1
  if (every !== undefined && time > times[last]) time = times[last] - every + (time - times[last]) % every
  if (time <= times[0] || time >= times[last]) return now
  const next = keyAfter(times, time)
  if (eases[next] === 'hold' || values[next] === values[next - 1]) return now
  return betweenSystems(now, words[values[next]], easeShare((time - times[next - 1]) / Math.max(times[next] - times[next - 1], 1e-9), eases[next])) ?? now
}

// The first key at or after a time between the first and the last: films of an hour carry tracks of hundreds of thousands of keys
function keyAfter (times: readonly number[], time: number) {
  let low = 1
  let high = times.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (times[middle] < time) low = middle + 1
    else high = middle
  }
  return low
}

export function trackValue (track: FilmTrack, time: number) {
  const { times, values, eases, every } = track
  const last = times.length - 1
  if (every !== undefined && time > times[last]) time = times[last] - every + (time - times[last]) % every
  if (time <= times[0]) return values[0]
  if (time >= times[last]) return values[last]
  const next = keyAfter(times, time)
  if (track.toggle) return time < times[next] ? values[next - 1] : values[next]
  const span = times[next] - times[next - 1]
  const along = span > 0 ? (time - times[next - 1]) / span : 1
  // A camera's "ease": a cubic Hermite at the speeds it passes the two keys; rest to rest, the quintic with zero
  // acceleration at both ends too, so it neither jolts away nor lands with a bump
  if (track.slopes && eases[next] === 'ease') {
    const from = values[next - 1]
    const to = values[next]
    const leave = track.slopes[next - 1] * span
    const arrive = track.slopes[next] * span
    if (leave === 0 && arrive === 0) return from + (to - from) * along * along * along * (along * (6 * along - 15) + 10)
    const square = along * along
    const cube = square * along
    return (2 * cube - 3 * square + 1) * from + (cube - 2 * square + along) * leave + (3 * square - 2 * cube) * to + (cube - square) * arrive
  }
  const share = easeShare(along, eases[next])
  return track.color
    ? mixColor(values[next - 1], values[next], share)
    : values[next - 1] + (values[next] - values[next - 1]) * share
}
