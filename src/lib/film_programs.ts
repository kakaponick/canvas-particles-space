// Which programs a film's frames are drawn with, told before its first frame from its settings, every key its tracks open
// and what the viewer has taken over: the film waits for these and starts no other (scene.expect). What one frame's
// settings open is scene_programs.ts; here it is asked over all of a film's frames.
//
// scripts/laws/film_programs.mjs plays films on the scene itself and holds that no frame takes a program that is not
// named; one that did would build it there and then (drawWhole), late and never less than whole.
import { applyTracks, type FilmPlan } from './film'
import { insetFilm } from './film_inset'
import { PROGRAM_PARTS, type FilmPrograms, type ProgramPart } from './particle_renderer'
import { BLAST_KEYS, KEYS, OPENERS, addPrograms, answerOf, blastOpens, opensOf, type Settings } from './scene_programs'

// Frames of a film that turn on the same: their digits of OPENERS, the different blasts they lay and the parts those open
interface FilmOpens { opens: string, rows: number[][], blast: string }

// The different answers a film's frames give, each once: one where no track moves a key they hang on. A plan's settings are
// its film's own, which its tracks write as it plays, so they are laid into a copy
function filmOpens (plan: FilmPlan): FilmOpens[] {
  const scan = { ...plan, settings: { ...plan.settings } }
  const found = new Map<string, Map<string, number[]>>()
  const read = () => {
    const opens = opensOf(scan.settings)
    const rows = found.get(opens) ?? new Map<string, number[]>()
    found.set(opens, rows)
    const row = BLAST_KEYS.map(key => scan.settings[key])
    rows.set(row.join(), row)
  }
  applyTracks(scan, 0)
  read()
  if (plan.powers || plan.tracks.some(track => track.key in OPENERS || (BLAST_KEYS as readonly string[]).includes(track.key))) {
    for (let index = 1; index < plan.frames; index++) {
      applyTracks(scan, index / plan.fps)
      read()
    }
  }
  return [...found].map(([opens, blasts]) => {
    const rows = [...blasts.values()]
    return { opens, rows, blast: blastOpens(plan.settings, rows, {}) }
  })
}
// A film's answers hold while its tracks do; the player asks for them at each setting the viewer moves (layableNow)
const opensKept = new WeakMap<FilmPlan['tracks'], FilmOpens[]>()
const opensOfFilm = (plan: FilmPlan) => {
  const kept = opensKept.get(plan.tracks) ?? filmOpens(plan)
  opensKept.set(plan.tracks, kept)
  return kept
}

/** The programs the film of `plan` is drawn with, its inset's camera's among them, `over` the settings the viewer has taken over from it */
export function filmPrograms (plan: FilmPlan, over: Settings = {}): FilmPrograms {
  const inset = insetFilm(plan)
  return inset ? programsWith(viewPrograms(plan, over), viewPrograms(inset, over)) : viewPrograms(plan, over)
}

function viewPrograms (plan: FilmPlan, over: Settings): FilmPrograms {
  const parts = new Set<ProgramPart>()
  const variants = new Set<number>()
  const steps = new Set<number>()
  const seen = new Set<string>()
  const taken = KEYS.map(key => key in over ? answerOf(key, over[key]) : null)
  const blastTaken = BLAST_KEYS.some(key => key in over)
  let orbits = false
  let spins = false
  for (const own of opensOfFilm(plan)) {
    let opens = ''
    for (let index = 0; index < KEYS.length; index++) opens += taken[index] ?? own.opens[index]
    const blast = blastTaken ? blastOpens(plan.settings, own.rows, over) : own.blast
    if (seen.has(opens + blast)) continue
    seen.add(opens + blast)
    addPrograms(opens, blast, parts, variants, steps)
    const is = (key: string) => opens[KEYS.indexOf(key)] !== '0'
    orbits ||= is('orbitCount')
    spins ||= is('blackHoleSpin') || is('companionSize')
  }
  // A stretch flown round a spin is drawn by its own frame until its light is out, after the spin is gone too, and what
  // two holes leave spins
  if (orbits && spins) parts.add('orbitFramed')
  const order = Object.keys(PROGRAM_PARTS)
  return { parts: [...parts].sort((a, b) => order.indexOf(a) - order.indexOf(b)), variants: [...variants], steps: [...steps], pasts: plan.settle ? [...steps] : [] }
}

/** Whether `wanted` takes a program that `built` has not */
export const programsLacking = (wanted: FilmPrograms, built: FilmPrograms) =>
  wanted.parts.some(part => !built.parts.includes(part)) || wanted.variants.some(variant => !built.variants.includes(variant)) ||
  wanted.steps.some(gates => !built.steps.includes(gates)) || wanted.pasts.some(gates => !built.pasts.includes(gates))

/** The programs of both */
export const programsWith = (some: FilmPrograms, more: FilmPrograms): FilmPrograms => ({
  parts: [...new Set([...some.parts, ...more.parts])],
  variants: [...new Set([...some.variants, ...more.variants])],
  steps: [...new Set([...some.steps, ...more.steps])],
  pasts: [...new Set([...some.pasts, ...more.pasts])]
})

/**
 * What of the settings the viewer takes over, `values`, can be laid on the film now, over the `laid` that are: every
 * one that opens no program, and the rest as they stand. All of them where `built` has the programs they take together
 */
export function layableNow (plan: FilmPlan, values: Settings, laid: Settings, built: FilmPrograms): Record<string, unknown> {
  if (!programsLacking(filmPrograms(plan, values), built)) return { ...values }
  const now: Record<string, unknown> = { ...values }
  const hold = (key: string) => {
    if (key in laid) now[key] = laid[key]
    else delete now[key]
  }
  for (const key of KEYS) {
    if (key in values && key in laid && OPENERS[key](values[key]) === OPENERS[key](laid[key])) continue
    hold(key)
  }
  // A blast's numbers open its parts together, none of them by itself
  if (programsLacking(filmPrograms(plan, now), built)) BLAST_KEYS.forEach(hold)
  return now
}
