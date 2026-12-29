// What the timeline's dock does to the film (film_timeline.tsx, film_key_editor.tsx): each act on a lane's keys as a
// named step, made on the film as it stands when its turn comes (film_session.ts), with the keys it leaves picked
import { sayOverFilm, useFilmStore } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'
import { bringsBack, keysOrTouch, takesBack } from '../store/undo_words'
import type { Patch } from './agent_values'
import { keepHere } from './film_keep'
import { dropEdits, editFilm, filmSource, gatherEdit, pauseFilm, togglePlaying } from './film_session'
import type { Ended, TimelinePick } from './film_steps'
import {
  addKey, addLane, changeKey, clipText, copyKeys, keyAfter, keyStanding, laneName, moveKey, moveKeys, pasteKeys, readTimeline, removeKeys, removeLane, secondText,
  type KeyClip, type TimelineLane
} from './film_timeline'
import { trackValue, type Ease } from './film_track'
import { clock } from './film_ui'
import { sayWay } from './key_ways'

/** Why a lane's keys cannot be changed, and where they can */
export const MADE = 'The film makes this lane by itself: the lane can be changed in the film\'s file, not here'

/** The second a new key goes to: the one the playhead stands at, or is on its way to */
export const playheadAt = () => {
  const { seekTo, time } = useFilmStore.getState()
  return seekTo ?? time
}

/** Says why an act on a lane the film makes by itself does nothing */
export const refuseMade = () => useTimelineStore.getState().setProblem(MADE)

/** Keys as a step or a line names them: "Camera Zoom's keyframe", "3 keyframes" */
const keysNamed = (picks: readonly TimelinePick[]) => picks.length === 1 ? `${laneName(picks[0].lane)}'s keyframe` : countOfKeys(picks.length)
export const countOfKeys = (count: number) => `${count} ${count === 1 ? 'keyframe' : 'keyframes'}`

// A change that leaves the keys it was made to picked, wherever they then stand
const leaving = (source: Patch, next: Patch, picks: readonly TimelinePick[]) =>
  ({ next, picks: picks.map(({ lane, index }) => ({ lane, index: keyAfter(source, next, lane, index) })) })

export const changeKeyOf = (lane: TimelineLane, index: number, value: unknown, ended?: Ended) =>
  editFilm(`the new value of ${lane.name}'s keyframe`, source => leaving(source, changeKey(source, lane.id, index, { value }), [{ lane: lane.id, index }]), ended)

export const changeArrivalOf = (lane: TimelineLane, index: number, ease: Ease) =>
  editFilm(`the new way of arriving at ${lane.name}'s keyframe`, source => leaving(source, changeKey(source, lane.id, index, { ease }), [{ lane: lane.id, index }]))

export const moveKeyOf = (lane: TimelineLane, index: number, time: number, ended?: Ended) =>
  editFilm(`the move of ${lane.name}'s keyframe`, (source, plan) => leaving(source, moveKey(source, lane.id, index, time, plan), [{ lane: lane.id, index }]), ended)

/** Takes keys out, together; the focus they leave goes to the lane's next key, or to what stands nearest */
export const removeKeysOf = (picks: readonly TimelinePick[]) =>
  editFilm(`the removal of ${keysNamed(picks)}`, source => ({ next: removeKeys(source, picks), picks: [] }), (taken) => {
    if (!taken) return
    if (picks.length > 1) sayOverFilm(`Removed ${countOfKeys(picks.length)}`, bringsBack(picks.length))
    const last = picks[picks.length - 1]
    requestAnimationFrame(() => focusNear(last.lane, last.index))
  })

/** Takes a lane out with every key it has; its setting is the film's own from then on */
export const removeLaneOf = (lane: TimelineLane) =>
  editFilm(`the removal of ${lane.name}'s lane`, source => ({ next: removeLane(source, lane.id), picks: [] }), (taken) => {
    if (!taken) return
    sayOverFilm(`Removed ${lane.name}'s lane`, bringsBack(1))
    requestAnimationFrame(() => focusNear(lane.id, 0))
  })

/** The picked keys as the clipboard's text, said over the picture; null, with the reason said, where none can be copied */
export function copyPicked () {
  const { picks } = useTimelineStore.getState()
  const film = filmSource()
  if (picks.length === 0 || !film) return null
  const clip = copyKeys(film.source, picks)
  if (Object.keys(clip).length > 0) useTimelineStore.setState({ copied: clip })
  const count = Object.values(clip).reduce((sum, keys) => sum + keys.length, 0)
  if (count === 0) {
    refuseMade()
    return null
  }
  sayOverFilm(`Copied ${countOfKeys(count)}`, `${keysOrTouch(sayWay(['Ctrl', 'V']), 'Paste')} puts ${count === 1 ? 'it' : 'them'} at the playhead`)
  return clipText(clip)
}

export const COPY_KEYS = sayWay(['Ctrl', 'C'])

/** The picked keys copied by a button or a menu. The page holds them for its own Paste where the browser keeps its clipboard */
export function copyPicks () {
  const text = copyPicked()
  if (text !== null) navigator.clipboard.writeText(text).catch(() => sayOverFilm('Copied for this page alone: the browser blocks the clipboard', 'Paste, beside Redo, puts the keyframes at the playhead'))
}

/** Puts copied keys at the playhead, on the lanes they came from. The film stands still for it, as for a new key */
export function pasteCopied (clip: KeyClip) {
  pauseFilm()
  const time = playheadAt()
  const count = Object.values(clip).reduce((sum, keys) => sum + keys.length, 0)
  let put = 0
  let out = ''
  editFilm(`the paste of ${countOfKeys(count)}`, (source, plan) => {
    const { next, picks, late, made } = pasteKeys(source, clip, time, plan)
    put = picks.length
    out = [late > 0 && `${late} left out past the film's end`, made.length > 0 && `none on ${made.map(laneName).join(', ')}, which the film moves by itself`].filter(Boolean).join('; ')
    return { next, picks, label: `the paste of ${countOfKeys(put)}` }
  }, (taken) => {
    if (!taken) return
    sayOverFilm(`Pasted ${countOfKeys(put)} at ${clock(time, true)}`, out || takesBack(put))
    requestAnimationFrame(focusPicked)
  })
}

/**
 * A key at a second with the value the lane has there, or `value` as a film's JSON writes it. What the hand has made of
 * that lane's setting and not kept yet is its value there, as Keep writes it (film_keep.ts). Where a key stands on that
 * frame already, that one is picked. The film stands still for it: one made while it plays would land where the playback
 * had got to
 */
export function addKeyOf (lane: TimelineLane, time: number, value?: unknown, ended?: Ended) {
  pauseFilm()
  if (value === undefined && useFilmStore.getState().keeps.includes(lane.id)) {
    void keepHere(lane.id)
    return
  }
  let standing: number | null = null
  editFilm(`the new keyframe of ${lane.name}`, (source, plan) => {
    const stands = readTimeline(source, plan).lanes.find(entry => entry.id === lane.id)
    if (!stands) return null
    const made = addKey(source, stands, time, trackValue(stands.track, time), plan)
    if (!made) {
      standing = keyStanding(stands, time, plan)
      if (standing === null) throw new Error(`No keyframe added at ${secondText(time, plan.fps)}, where ${lane.name} goes past 180°: add it a frame earlier or later`)
      return null
    }
    return leaving(made.next, value === undefined ? made.next : changeKey(made.next, lane.id, made.index, { value }), [{ lane: lane.id, index: made.index }])
  }, (taken) => {
    if (standing !== null) useTimelineStore.getState().pick([{ lane: lane.id, index: standing }])
    ended?.(taken)
  })
}

/** A lane with its first key at the playhead, which takes the focus the field it was found in let go */
export const addLaneOf = (id: string, name: string) => {
  const time = playheadAt()
  editFilm(`the new lane of ${name}`, (source, plan) => ({ next: addLane(source, id, time, plan), picks: [{ lane: id, index: 0 }] }), () => {
    requestAnimationFrame(() => focusNear(id, 0))
  })
}

// ---- The keys in the hand: a drag or the arrows show where they would stand, and the film has them once they are let go

/** Holds keys by so many seconds from where they stand */
export const holdKeys = (picks: readonly TimelinePick[], by: number) => useTimelineStore.getState().hold({ picks, by })

/** Writes the held keys into the film where they are held; they are shown there until the film has them */
export function releaseKeys () {
  const { held, hold } = useTimelineStore.getState()
  if (!held) return
  editFilm(`the move of ${keysNamed(held.picks)}`, (source, plan) => leaving(source, moveKeys(source, held.picks, held.by, plan), held.picks), () => {
    if (useTimelineStore.getState().held === held) hold(null)
  })
}

/** One move of keys by the arrows, written once the hand pauses */
export function nudgeKeys (picks: readonly TimelinePick[], by: number) {
  holdKeys(picks, by)
  gatherEdit(`keys ${picks.map(({ lane, index }) => `${lane} ${index}`).join()}`, releaseKeys)
}

/** The held keys put back where the film has them */
export function dropKeys () {
  dropEdits()
  useTimelineStore.getState().hold(null)
}

/** Plays or pauses, as the player's Space and K do */
export function playHere () {
  const { status, waiting, saving } = useFilmStore.getState()
  if (status === 'ready' && !waiting && !saving) togglePlaying()
}

// ---- The focus in the dock

const dockNow = () => document.querySelector<HTMLElement>('section[aria-label="Timeline"]')
const rowIn = (dock: HTMLElement | null, lane: string) => dock?.querySelector<HTMLElement>(`[data-lane="${CSS.escape(lane)}"]`)

/** Gives the focus to something of the lanes and scrolls it into sight, clear of the names and the ruler */
export function reach (element: HTMLElement | null | undefined) {
  if (!element) return
  element.focus({ preventScroll: true })
  if (element.closest('[data-lanes]')) element.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

// The dock's own under 48rem, the bar's where the dock has none
const undoInSight = () => [...document.querySelectorAll<HTMLElement>('[data-film-undo], [data-undo]')].find(button => button.offsetParent !== null)

/** Puts the focus on a lane's key, the last where it has fewer, else on the lane's button for a new one, else on Undo; not where it already stands on something */
export function focusNear (lane: string, index: number) {
  if (document.activeElement && document.activeElement !== document.body) return
  const dock = dockNow()
  const row = rowIn(dock, lane)
  const keys = [...row?.querySelectorAll<HTMLElement>('[data-key]') ?? []]
  reach(keys.find(key => Number(key.dataset.key) >= index) ?? keys[keys.length - 1] ?? row?.querySelector<HTMLElement>('[data-add-key]') ?? undoInSight())
}

/** Puts the focus on the key picked last, so the keyboard goes on from what a press just made */
export function focusPicked () {
  const { picks } = useTimelineStore.getState()
  const last = picks[picks.length - 1]
  if (last) reach(rowIn(dockNow(), last.lane)?.querySelector<HTMLElement>(`[data-key="${last.index}"]`))
}
