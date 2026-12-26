// Keep: what the hand made of the film at the second on screen, the camera's turn and the settings moved in
// Simulation, written into the film as keyframes at that second (keepAt in film_timeline.ts), so the picture that was
// turned to is where the film's camera arrives. Its button stands in the timeline's header, and in the transport
// while the timeline is closed (film_keep_button.tsx); its key is the player's
import { SAVING_HOLDS, sayOverFilm, useFilmStore } from '../store/film_store'
import { written } from '../store/setting_history'
import { takesBack } from '../store/undo_words'
import { trackValue } from './film_track'
import { editFilm, handNow } from './film_session'
import { clock } from './film_ui'
import { namesTold, settingName } from './setting_names'
import { SIMULATION_SETTING_SPECS } from './simulation_specs'
import type { Patch } from './agent_values'
import type { FilmPlan } from './film'
import type { Kept, TimelineLane } from './film_timeline'

/** Why nothing can be kept now, and what would let it; empty where Keep works */
export function keepBlocked ({ keeps, playing, saving }: { keeps: readonly string[], playing: boolean, saving: boolean }) {
  if (saving) return SAVING_HOLDS
  if (keeps.length === 0) return 'Nothing to keep: drag the picture to turn it, or move a setting in Simulation'
  if (playing) return 'Pause the film first: Keep makes keyframes at the second on screen'
  return ''
}

const LEFT_OUT: Record<Kept['left'][number]['why'], string> = {
  made: 'is moved by the film itself',
  repeats: 'repeats, and the timeline does not change a repeating lane',
  still: 'cannot change during a film: keep it at 0:00'
}

/**
 * What the film has of the hand's as it stands, and what Keep would make of it: a turn is in no film until it is kept,
 * while a setting moved in Simulation stands in it from its first second to its last, in the place of its lane
 */
export function keepWords (lanes: readonly TimelineLane[], keyframesOf: (lane: TimelineLane) => number) {
  const hand = handNow()
  if (!hand) return ''
  const at = clock(hand.time, true)
  const moved = Object.keys(hand.settings)
  const taken = lanes.filter(lane => moved.includes(lane.id))
  const keys = taken.reduce((sum, lane) => sum + keyframesOf(lane), 0)
  const value = moved.length === 1 ? written(moved[0], hand.settings[moved[0]]) : ''
  const place = keys === 0 ? '' : `, in place of ${moved.length === 1 ? 'its ' : ''}${keys === 1 ? `${moved.length === 1 ? '' : 'a '}keyframe` : `${keys} keyframes`}`
  const parts = []
  if (hand.turned.length > 0) parts.push(`Not in the film yet: the new ${namesTold(hand.turned.map(settingName))}.`)
  if (moved.length > 0) {
    parts.push(`${namesTold(moved.map(settingName))} ${value ? `is ${value}` : moved.length === 1 ? 'is set' : 'are set'} for the whole film${place}.`)
  }
  // A lane the film makes by itself and one that repeats take no key
  const laneOf = (key: string) => lanes.find(lane => lane.id === key)
  const keepable = [...new Set([...hand.turned, ...moved])].filter((key) => {
    const lane = laneOf(key)
    return !lane || (lane.editable && lane.track.every === undefined)
  })
  if (keepable.length > 0) {
    // At the film's first second a setting with no lane becomes the film's own from its start, which is no keyframe
    const starts = hand.time < 0.5 / hand.plan.fps && !keepable.some(laneOf)
    parts.push(`Keep makes ${keepable.length === 1 ? 'it' : 'each'} ${starts ? 'the film\'s own' : `a keyframe at ${at}`}`)
  }
  return parts.join(' ')
}

// The place of a lane's key at a second in a film's JSON: the nearest
function keyAt (film: Patch, key: string, second: number) {
  const keys = (film.tracks as Record<string, [number, unknown][] | undefined> | undefined)?.[key] ?? []
  return keys.reduce((nearest, [time], index) => Math.abs(time - second) < Math.abs(keys[nearest][0] - second) ? index : nearest, 0)
}

// The film's own value of a setting at a second, before what the hand did to it
const filmValue = (plan: FilmPlan, key: string, time: number) => {
  const track = plan.tracks.find(entry => entry.target === 'settings' && entry.key === key)
  return track ? trackValue(track, time) : Number((plan.settings as unknown as Record<string, unknown>)[key])
}
// Finer than a frame shows, and short in the film's file
const rounded = (value: number) => +value.toFixed(4)

/**
 * Keeps what the hand made at the second on screen and says over the picture what was kept, or why nothing was. The
 * hand is read as its turn comes, so a key nudged just before is in the film it is kept on. `only` keeps one setting
 * and leaves its new key picked
 */
export async function keepHere (only?: string) {
  // The planner is already here with the film
  const { keepAt } = await import('./film_timeline')
  const { keeps, playing, saving } = useFilmStore.getState()
  // A reel is told apart first: nothing turned or moved in it would ever be kept
  const blocked = handNow() ? keepBlocked({ keeps, playing, saving: saving !== null }) : ''
  if (blocked || !handNow()) {
    sayOverFilm(blocked || 'A reel has no keyframes', blocked ? '' : 'Open one of its clips to change it')
    return
  }
  let kept = ''
  let out = ''
  const taken = await new Promise<boolean | null>(resolve => editFilm('the keep', (source, plan) => {
    const hand = handNow()
    // A press just before this one has kept it all
    if (!hand || (hand.turned.length === 0 && Object.keys(hand.settings).length === 0)) return null
    const { time, settings, turned, look } = hand
    const stands = (key: string) => typeof settings[key] === 'number' ? settings[key] : filmValue(plan, key, time)
    const values = { ...settings }
    if (turned.includes('cameraYaw')) values.cameraYaw = rounded(stands('cameraYaw') + look.yaw)
    if (turned.includes('cameraPitch')) values.cameraPitch = rounded(stands('cameraPitch') + look.pitch)
    if (turned.includes('cameraZoom')) {
      // As the player draws the hand's zoom (track in film_render.ts)
      const { min, max } = SIMULATION_SETTING_SPECS.cameraZoom
      const own = stands('cameraZoom')
      values.cameraZoom = rounded(Math.max(min, Math.min(1, own), Math.min(max, own * look.zoom)))
    }
    const made = keepAt(source, only === undefined ? values : only in values ? { [only]: values[only] } : {}, time, plan)
    out = made.left.map(({ key, why }) => `${settingName(key)} ${LEFT_OUT[why]}`).join('; ')
    if (made.kept.length === 0) return null
    kept = `${namesTold(made.kept.map(settingName))} at ${clock(time, true)}`
    const has = (key: string) => turned.includes(key) && made.kept.includes(key)
    return {
      next: made.next,
      label: `the keep of ${kept}`,
      picks: only === undefined ? [] : [{ lane: only, index: keyAt(made.next, only, time) }],
      written: {
        settings: Object.fromEntries(Object.entries(settings).filter(([key]) => made.kept.includes(key))),
        look: { yaw: has('cameraYaw') ? look.yaw : 0, pitch: has('cameraPitch') ? look.pitch : 0, zoom: has('cameraZoom') ? look.zoom : 1 }
      }
    }
  }, resolve))
  if (taken) sayOverFilm(`Kept ${kept}`, out || takesBack())
  else if (taken === null && out) sayOverFilm('Nothing was kept', out)
}
