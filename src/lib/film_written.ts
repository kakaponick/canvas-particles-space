// How a film's JSON holds a setting's value: what a keyframe is written with (film_timeline.ts), and the start a film gets
// from the settings moved over it (film_session.ts). Nothing of the planner is reached from here
import { SLIDERS, SYSTEMS, clamp, type Patch } from './agent_values'
import type { Standing } from './film_steps'

/** A star system's one text as a film's JSON holds it: the list itself, as a film's author writes it */
export const systemInFilm = (written: string): unknown => JSON.parse(written || '[]')

/** A setting's value as a film's JSON writes it: a number inside its slider's range, a choice by its name, a star system as its list */
export function writtenValue (key: string, value: unknown): unknown {
  const slider = SLIDERS[key]
  if (key in SYSTEMS && typeof value === 'string') return systemInFilm(value)
  if (typeof value !== 'number') return value
  if (slider?.options) return slider.options[value] ?? value
  const [min, max] = slider ? [slider.min, slider.max] : [0, 255]
  return +clamp(value, min, max).toFixed(6)
}

/**
 * The film with the viewer's settings written into it, for a video or a file of what is on the screen: each becomes the
 * film's own starting value and its track, if it had one, goes; in a reel, in each of its film clips. Null with nothing changed
 */
export function bakedSource (kind: 'film' | 'reel', { source, overrides }: Standing): Patch | null {
  if (Object.keys(overrides).length === 0) return null
  const copy = JSON.parse(JSON.stringify(source)) as Patch
  const moved = Object.fromEntries(Object.entries(overrides).map(([key, value]) => [key, writtenValue(key, value)]))
  const bake = (part: Patch) => {
    part.settings = { ...(part.settings as Patch | undefined ?? {}), ...moved }
    const tracks = part.tracks as Patch | undefined
    if (tracks) for (const key of Object.keys(overrides)) delete tracks[key]
  }
  if (kind === 'film') bake(copy)
  else for (const clip of (copy.clips as Patch[] | undefined) ?? []) if (typeof clip.film === 'object' && clip.film !== null) bake(clip.film as Patch)
  return copy
}

/** A film as its file writes it */
export const filmJson = (source: Patch) => JSON.stringify(source, null, 2) + '\n'

/** A film in hand: its JSON as it was read and the text that came of, its JSON in one line as it was opened, and whether it is nowhere but in Recent (made from the scene, or changed here before) */
export interface FilmInHand {
  kind: 'film' | 'reel'
  source: Patch
  text: string
  opened: string
  own: boolean
}

/** What Recent holds of a film in hand that stands so: its text, the settings moved over it in it; null where it is as it was opened and stands elsewhere */
export function keptText ({ kind, source, text, opened, own }: FilmInHand, stands: Standing) {
  const baked = bakedSource(kind, stands)
  if (baked) return filmJson(baked)
  if (!own && JSON.stringify(stands.source) === opened) return null
  return stands.source === source ? text : filmJson(stands.source)
}
