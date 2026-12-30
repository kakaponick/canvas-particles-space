// A film read without drawing it: check, describe and the guide, for window.space (scene_api.ts) and for the film
// server in Node (mcp/film_reader.mjs bundles this module). So nothing here, or in what it imports, may need a page.
import { BUILT_IN_PRESETS, DEFAULT_PRESET, usePresetStore } from '../store/preset_store'
import { describeSettings, type DescribeQuery } from './describe_settings'
import { filmPictures, planFilm } from './film'
import { cutFilm, type WalkCost } from './film_parts'
import { writeFilm } from './film_script'
import { isReel, planReel } from './reel'
import type { PlanNote } from './plan_notes'
import { stepGatesOf } from './step_gates'

export { filmGuide } from './film_guide'
export { writeFilm }

export function readFilm (source: unknown, input?: unknown): { film: unknown, notes: PlanNote[] } {
  if (typeof source !== 'string') return { film: source, notes: [] }
  const written = writeFilm(source, input)
  return { film: written.film, notes: written.notes }
}

const frameOf = (plan: { duration: number, fps: number, frames: number, width: number, height: number, scale: number }) => ({
  duration: plan.duration,
  fps: plan.fps,
  frames: plan.frames,
  width: plan.width * plan.scale,
  height: plan.height * plan.scale
})

function checkReel (source: unknown) {
  const plan = planReel(source)
  return {
    ...frameOf(plan),
    clips: plan.clips.map(clip => clip.name),
    // Seconds of it drawn from two scenes at once
    twoScenes: plan.overlap,
    oneScene: plan.oneScene,
    timeline: plan.timeline,
    notes: plan.notes
  }
}

// A description with clips is a reel, several films in one video (reel.ts)
export function checkFilm (source: unknown, input?: unknown) {
  if (isReel(source)) return checkReel(source)
  const read = readFilm(source, input)
  const plan = planFilm(read.film)
  return {
    ...frameOf(plan),
    seed: plan.seed,
    shots: plan.shots.map(shot => shot.name),
    tracks: plan.tracks.map(track => track.key),
    captions: plan.captions.length,
    // What of the scene its keys hang on, each with its second
    events: plan.events,
    timeline: plan.timeline,
    // A film server hands these to the page by their paths; "powers" and shapes' pictures included
    pictures: filmPictures(plan),
    notes: [...read.notes, ...plan.notes],
    // `clamped`: settings given outside their sliders and moved onto them; `inert`: settings it sets or moves that
    // change nothing (their gate shut throughout). Both are told among the notes too
    clamped: plan.clamped,
    inert: plan.inert
  }
}

/**
 * A film or a reel by its scenes, for its card (scripts/film_card.mjs): each scene's stretch in the film's seconds and
 * the words on its picture, a line of the narration once with its subtitles left out. A film that is no reel is one scene
 */
export function tellScenes (source: unknown) {
  const plan = isReel(source) ? planReel(source) : planFilm(source)
  const clips = 'clips' in plan ? plan.clips : [{ plan, name: '', start: 0, fromFrame: 0, count: plan.frames }]
  return {
    ...frameOf(plan),
    scenes: clips.map(({ plan: own, name, start, fromFrame, count }) => {
      const from = fromFrame / plan.fps
      const to = (fromFrame + count) / plan.fps
      const moved = start / plan.fps - from
      const within = <T extends { from: number, to: number, text: string }>(words: T[]) => words
        .filter(one => one.to > from && one.from < to)
        .map(one => ({ at: Math.max(one.from, from) + moved, text: one.text.replace(/\s+/g, ' ').trim() }))
      return {
        name,
        start: start / plan.fps,
        end: (start + count) / plan.fps,
        shots: own.shots.filter(shot => shot.to > from && shot.from < to).map(shot => ({ at: Math.max(shot.from, from) + moved, text: shot.name })),
        says: within(own.speech),
        captions: within(own.captions.filter(caption => !caption.subtitle))
      }
    })
  }
}

/** A film without cuts, or a reel's stretch between two, in parts for as many cards (film_parts.ts); a script comes as its JSON */
export const filmParts = (source: unknown, count: number, cost: WalkCost) => cutFilm(isReel(source) ? planReel(source) : planFilm(source), count, cost)

// The variant of the field's step a film's settings take (step_gates.ts), its tracks left aside: films of one variant
// share the programs a card compiles for minutes (scripts/fuzz.mjs)
export const stepVariantOf = (film: unknown) => stepGatesOf(planFilm(film).settings)

// Only what differs from the Default preset, so a preset reads as the knobs it turns
function presetChanges (settings: object): Record<string, unknown> {
  const base = DEFAULT_PRESET.settings as unknown as Record<string, unknown>
  return Object.fromEntries(Object.entries(settings).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key])))
}

export const listPresets = () => [...BUILT_IN_PRESETS, ...usePresetStore.getState().presets].map(({ id, name, description, settings }) =>
  ({ id, name, ...(description ? { description } : {}), sets: presetChanges(settings) }))

// From the defaults, as a film starts, whatever a page is set to
export function describeDefaults (query?: string | DescribeQuery) {
  const defaults = DEFAULT_PRESET.settings as unknown as Record<string, unknown>
  return describeSettings(query, defaults, defaults)
}
