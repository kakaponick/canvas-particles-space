// How far the newborn's past has come (scene.past, scene.pastSpan; docs/scene.md, "The field is born as the
// stream") and how long the rest will take at the pace so far, in words: for the line the page shows while it
// runs (scene_waits.tsx) and for a film's render, which tells it (film_render.ts). It reads no clock: whoever
// follows a past hands it the time

export interface PastPace {
  // The past followed, by its steps in all, and when it was first seen with how many of them left
  span: number
  since: number
  sinceLeft: number
  // The share of its steps still to run, 0 while none runs, and the seconds they will take at the pace so far,
  // null until the pace is known
  left: number
  seconds: number | null
}

// The pace is read over this long a stretch at least, ms: the first slices are sized as they go
// (field_feedback.ts), so a shorter one reads them slower than the past runs
const PACE_FROM_MS = 1000

export function createPastPace (): PastPace {
  return { span: 0, since: 0, sinceLeft: 0, left: 0, seconds: null }
}

/**
 * Moves `pace` on to a past of `span` steps with `left` of them still to run at `now`, in ms; `left` 0 when
 * none runs. A past begun anew, or another that follows it, is followed from where it is first seen.
 */
export function followPast (pace: PastPace, left: number, span: number, now: number) {
  if (!(left > 0) || !(span > 0)) {
    pace.span = 0
    pace.left = 0
    pace.seconds = null
    return pace
  }
  if (span !== pace.span || left > pace.sinceLeft) {
    pace.span = span
    pace.since = now
    pace.sinceLeft = left
    pace.seconds = null
  }
  pace.left = Math.min(left / span, 1)
  const done = pace.sinceLeft - left
  const lasted = now - pace.since
  if (lasted >= PACE_FROM_MS && done > 0) pace.seconds = left * lasted / done / 1000
  return pace
}

const DAY = 86400
const YEAR = 365.25 * DAY
// The units a span is told in, each from the length where it gives two of itself (a minute and a half is
// "2 min"): its length in seconds, how the line writes it and how a screen reader hears it
const SPAN_UNITS: readonly (readonly [number, string, string])[] = [
  [60, 'min', 'minute'], [3600, 'h', 'hour'], [DAY, 'days', 'day'], [YEAR / 12, 'months', 'month'], [YEAR, 'years', 'year']
]
// Past this many years a span is told as over them: a past the Pull Falloff's far end gives runs for
// thousands of millions of them (docs/scene.md, "The field is born as the stream")
const SPAN_YEARS_MOST = 1000

// A span of seconds in the largest unit that keeps it a whole number of at least two, or one; written out in
// full for a screen reader (`spoken`)
function spanWords (seconds: number, spoken: boolean) {
  if (seconds >= SPAN_YEARS_MOST * YEAR) return `over ${SPAN_YEARS_MOST} years`
  let [length, unit, word] = [1, 's', 'second']
  for (const [next, nextUnit, nextWord] of SPAN_UNITS) if (seconds >= 1.5 * next) [length, unit, word] = [next, nextUnit, nextWord]
  const count = Math.max(Math.round(seconds / length), 1)
  return `about ${count} ${spoken ? `${word}${count === 1 ? '' : 's'}` : unit}`
}

// What the scene is doing while the past runs, the head of its line
export const PAST_HEAD = 'Settling the field'

/**
 * How much of the past is left, the tail of its line: a share `left` of its steps (99% at most: by the time it
 * is told some has run), and the `seconds` that takes at the pace so far when that is known; `spoken` writes
 * its units out for a screen reader.
 */
export function pastLeftWords (left: number, seconds: number | null, spoken = false) {
  const share = `${Math.min(Math.max(Math.round(left * 100), 1), 99)}% left`
  return seconds === null ? share : `${share}, ${spanWords(seconds, spoken)}`
}

// The whole line, 45 characters at most: "Settling the field: 62% left, about 8 s"
export function pastWords (left: number, seconds: number | null, spoken = false) {
  return `${PAST_HEAD}: ${pastLeftWords(left, seconds, spoken)}`
}
