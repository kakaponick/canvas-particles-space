// A film read without drawing it: what check, describe and the guide answer. The page's window.space answers with
// these (scene_api.ts), and so does the film server from Node, with no browser (mcp/film_reader.mjs bundles this
// module), so nothing here, or in what it imports, may need a page.
import { BUILT_IN_PRESETS, DEFAULT_PRESET, usePresetStore } from '../store/preset_store'
import { describeSettings, type DescribeQuery } from './describe_settings'
import { filmPictures, planFilm } from './film'
import { FRACTAL_SCRIPT_GUIDE, writeFilm, writeFractal } from './film_script'
import { FRACTAL_GUIDE, planFractal } from './fractal'
import { isReel, planReel } from './reel'
import type { PlanNote } from './plan_notes'
import { stepGatesOf } from './step_gates'

export { filmGuide } from './film_guide'
export { writeFilm, writeFractal }

// A film as it was given: the object itself, or what a script writes, with what the script had to adjust
interface Read { film: unknown, notes: PlanNote[] }
const readWith = (write: typeof writeFilm) => (source: unknown, input?: unknown): Read => {
  if (typeof source !== 'string') return { film: source, notes: [] }
  const written = write(source, input)
  return { film: written.film, notes: written.notes }
}
export const readFilm = readWith(writeFilm)
export const readFractal = readWith(writeFractal)

const frameOf = (plan: { duration: number, fps: number, frames: number, width: number, height: number, scale: number }) => ({
  duration: plan.duration,
  fps: plan.fps,
  frames: plan.frames,
  width: plan.width * plan.scale,
  height: plan.height * plan.scale
})

// What a reel will be, without drawing it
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

// What the film will be, without drawing it: its frame, its length and what was adjusted. A description with clips
// is a reel: several films in one video (reel.ts)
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
    // What happens when, one line each, in the order it happens
    timeline: plan.timeline,
    // The pictures it draws, its "powers" ones and its shapes' included, which a film server hands the page
    // by their paths
    pictures: filmPictures(plan),
    notes: [...read.notes, ...plan.notes],
    // The sliders its settings gave that were moved onto their sliders, and the settings it sets or moves that
    // change nothing in it (its gate shut throughout), each told among the notes too
    clamped: plan.clamped,
    inert: plan.inert
  }
}

// The variant of the field's step a film's settings take (step_gates.ts), its tracks left aside: films of one variant
// share the programs a card compiles for minutes (scripts/fuzz.mjs)
export const stepVariantOf = (film: unknown) => stepGatesOf(planFilm(film).settings)

// A fractal film's plan, what its script adjusted told first
export function planOfFractal (source: unknown, input?: unknown) {
  const read = readFractal(source, input)
  const plan = planFractal(read.film)
  plan.notes.unshift(...read.notes)
  return plan
}

export function checkFractal (source: unknown, input?: unknown) {
  const plan = planOfFractal(source, input)
  return {
    ...frameOf(plan),
    target: plan.target,
    bits: plan.bits,
    shots: plan.shots.map(shot => shot.name),
    tracks: plan.tracks.map(track => track.key),
    captions: plan.captions.length,
    timeline: plan.timeline,
    notes: plan.notes
  }
}

export const fractalGuide = () => `${FRACTAL_GUIDE}\n\n${FRACTAL_SCRIPT_GUIDE}`

// What a preset sets apart from the Default preset, so a preset reads as the knobs it turns
function presetChanges (settings: object): Record<string, unknown> {
  const base = DEFAULT_PRESET.settings as unknown as Record<string, unknown>
  return Object.fromEntries(Object.entries(settings).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key])))
}

// Every preset with the settings it sets apart from Default, the user's own after the built-in ones
export const listPresets = () => [...BUILT_IN_PRESETS, ...usePresetStore.getState().presets].map(({ id, name, description, settings }) =>
  ({ id, name, ...(description ? { description } : {}), sets: presetChanges(settings) }))

// The settings as a film starts from them: the defaults, whatever a page is set to
export function describeDefaults (query?: string | DescribeQuery) {
  const defaults = DEFAULT_PRESET.settings as unknown as Record<string, unknown>
  return describeSettings(query, defaults, defaults)
}
