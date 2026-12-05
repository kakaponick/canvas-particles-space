// A film's track and the value it has at a second: keyframes with the way each is arrived at. Apart from the
// planner (film.ts), which is large, so the page's opening (opening.ts) moves its tracks from the first
// script without it.
export const EASES = ['ease', 'linear', 'in', 'out', 'hold'] as const
export type Ease = typeof EASES[number]

export interface FilmTrack {
  key: string
  // What the key belongs to: the scene's settings, the film's own pace, the dark laid over its picture, or
  // a caption's or a shape's own numbers
  target: 'settings' | 'speed' | 'fade' | 'caption'
  // A colour moves channel by channel
  color: boolean
  // A switch: its values are 0 and 1, and it flips at a key's second instead of moving towards it
  toggle: boolean
  // A shape of the field as written (shapeA, shapeB): its values are places in this list, and it switches at
  // a key's second as a switch flips
  words?: string[]
  // A choice (titleEntrance): its values are places in the setting's list of options, and it switches at a
  // key's second as a switch flips
  choice?: boolean
  times: number[]
  values: number[]
  // How the value arrives at each key from the one before
  eases: Ease[]
  // A camera's key glides: the speed it passes each key at, in units a second (glideSlopes); absent for
  // every other key, whose "ease" starts and ends each move at rest
  slopes?: number[]
  // A track that repeats: after its last key it plays its last `every` seconds again and again, to the
  // film's end (trackValue folds the time); absent for a track that holds its last value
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

export function trackValue (track: FilmTrack, time: number) {
  const { times, values, eases, every } = track
  const last = times.length - 1
  // After its last key a repeating track plays its round again: the time folds back into the round's
  // seconds, the round's own start where a round ends
  if (every !== undefined && time > times[last]) time = times[last] - every + (time - times[last]) % every
  if (time <= times[0]) return values[0]
  if (time >= times[last]) return values[last]
  // The first key at or after the time: films of an hour carry tracks of hundreds of thousands of keys
  let low = 1
  let high = last
  while (low < high) {
    const middle = (low + high) >> 1
    if (times[middle] < time) low = middle + 1
    else high = middle
  }
  const next = low
  if (track.toggle) return time < times[next] ? values[next - 1] : values[next]
  const span = times[next] - times[next - 1]
  const along = span > 0 ? (time - times[next - 1]) / span : 1
  // A camera's "ease": a cubic through the two keys at the speeds it passes them, or, from rest to rest,
  // the quintic whose acceleration is 0 at both ends too, so the move neither jolts away nor lands with a bump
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
