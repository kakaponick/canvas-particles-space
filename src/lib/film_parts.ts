// A film without cuts shared among several cards: where its parts begin, and at which frame each takes up the matter.
// - One render walks the film (film_walk.ts): it steps the matter alone, some times faster than a frame is drawn, and leaves a
//   copy of the scene ahead of each part. A part goes on from its copy (docs/film_rules/resume.md), draws unseen the frames
//   that lay the trails again, and then its own.
// - A part begins on a key frame of the whole film's video, so the parts joined as they were encoded are cut as one video is.
// - A later part waits for the walk to come to it, so it is the shorter: all are to end at one moment.
// Read in Node (film_reading.ts), so nothing here needs a page.
import { applyTracks, filmSpeed, loopTime, type FilmPlan } from './film'
import { loopFrames } from './film_play'
import { TRAIL_MOST, trailRate } from './particle_renderer'
import type { ReelPlan } from './reel'
import { REFERENCE_FPS } from './units'

const KEY_FRAME_SECONDS = 2
/** Frames between two key frames of the video of a film at `fps` */
export const keyFramesApart = (fps: number) => Math.max(1, Math.round(KEY_FRAME_SECONDS * fps))

// The e-folds of fade after which the brightest light the trails can hold rounds to nothing in a half float, whose least step
// is 2^-24, with the halving the trails may owe at the copy (OWED_MOST of particle_renderer.ts)
const GONE = Math.log(TRAIL_MOST * 2 ** 25) + Math.LN2

/** What a frame costs where only its matter is stepped, and where it is drawn and not shown, as shares of one drawn whole; `lag`: how many frames a card draws while a copy goes over and its part's page starts */
export interface WalkCost {
  walk: number
  unseen: number
  lag: number
}

/** A part of a film: its frames from `from` up to `to`, and the frame that comes next after the copy it goes on from; 0: it has none and begins at the first */
export interface Part {
  from: number
  to: number
  copy: number
}

export interface PartsPlan {
  parts: Part[]
  // Whether the copies are to hold the trails, which the walk then draws: light that never goes out is laid by no run-up
  light: boolean
  frames: number
  fps: number
}

// A film as a reel of one clip
type Clip = Pick<ReelPlan['clips'][number], 'plan' | 'fromFrame' | 'count' | 'start' | 'transition' | 'arrival'>
const clipsOf = (plan: FilmPlan | ReelPlan): readonly Clip[] =>
  'clips' in plan ? plan.clips : [{ plan, fromFrame: 0, count: plan.frames, start: 0, transition: 'cut', arrival: 0 }]

// Whether a copy can be taken once frame `index` is drawn: one scene alone is open (tell in film_render.ts and reel_render.ts)
function standsAlone (clips: readonly Clip[], index: number) {
  return clips.every(({ plan, fromFrame, count, start, transition, arrival }, at) => {
    if (at > 0 && transition === 'dissolve' && index >= start && index < start + arrival) return false
    return plan.loop <= 0 || index < start || index >= start + count || index - start + fromFrame < loopFrames(plan).warmFrom
  })
}

// The frame from which on light is to be laid for frame `index` to have all the light it shows: past it every trail has gone out
function lightFrom (clip: Clip, index: number) {
  const { plan, start, fromFrame } = clip
  let owed = GONE
  let at = index
  for (; at > start && owed > 0; at--) {
    const time = loopTime(plan, (at - start + fromFrame) / plan.fps)
    applyTracks(plan, time)
    owed -= trailRate(Math.min(Math.max(Number(plan.settings.trailIntensity) || 0, 0), 1)) * REFERENCE_FPS / plan.fps * filmSpeed(plan, time)
  }
  return at
}

// The parts' first frames, all to end at one moment: part k begins once the walk is at its copy, and has drawn its run-up
function cut (frames: number, count: number, apart: number, cost: WalkCost, copyOf: (from: number) => number) {
  const begins = (from: number) => {
    if (from === 0) return 0
    const copy = copyOf(from)
    return cost.walk * copy + cost.lag + cost.unseen * (from - copy)
  }
  // The first frames of the parts that end by `until`, a frame drawn being the unit of time; null where they do not reach the end
  const by = (until: number) => {
    const firsts: number[] = []
    let from = 0
    while (firsts.length < count) {
      const next = from + Math.floor((until - begins(from)) / apart) * apart
      if (next <= from) return null
      firsts.push(from)
      if (next >= frames) return firsts
      from = next
    }
    return null
  }
  let short = 0
  let long = Math.ceil(frames / apart) * apart
  let best = [0]
  while (long - short > 1) {
    const middle = (short + long) / 2
    const firsts = by(middle)
    if (firsts) {
      best = firsts
      long = middle
    } else short = middle
  }
  return best
}

/** `plan` in `count` parts at most, fewer where another would end no sooner */
export function cutFilm (plan: FilmPlan | ReelPlan, count: number, cost: WalkCost): PartsPlan {
  const clips = clipsOf(plan)
  const { frames, fps } = plan
  const apart = keyFramesApart(fps)
  const alone = (frame: number) => {
    while (frame > 0 && !standsAlone(clips, frame - 1)) frame--
    return frame
  }
  const found = new Map<number, number>()
  const copyOf = (from: number) => {
    let copy = found.get(from)
    if (copy === undefined) {
      // In a dissolve both clips' trails are seen
      const seen = clips.filter(({ start, count: length }) => from >= start && from < start + length)
      copy = alone(Math.min(from, ...seen.map(clip => lightFrom(clip, from))))
      found.set(from, copy)
    }
    return copy
  }
  const partsBy = (of: WalkCost, copies: (from: number) => number) => {
    const firsts = cut(frames, count, apart, of, copies)
    return firsts.map((from, at) => ({ from, to: firsts[at + 1] ?? frames, copy: from === 0 ? 0 : copies(from) }))
  }
  const parts = partsBy(cost, copyOf)
  const laid = parts.reduce((sum, { from, copy }) => sum + from - copy, 0)
  const last = parts[parts.length - 1]
  if (laid <= last.copy || parts.length === 1) return { parts, light: false, frames, fps }
  // The run-ups together are longer than the walk: it draws the trails itself, and the copies hold them
  return { parts: partsBy({ ...cost, walk: cost.unseen }, alone), light: true, frames, fps }
}
