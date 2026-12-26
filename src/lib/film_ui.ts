// What the film mode's panel (film_mode.tsx) and its player (film_player.tsx) share beside their components
import type { FilmSaving, SaveEnd } from '../store/film_store'
import type { FilmSource } from './film_recent'
import { libraryTitle, openFiles } from './film_session'

// A button of the mode that cannot act now: dim in its own place under the pointer too, and pressed it says why, as its
// title does (aria-disabled, never disabled)
export const BLOCKED = 'aria-disabled:cursor-default aria-disabled:text-ink-3 aria-disabled:hover:bg-transparent aria-disabled:hover:text-ink-3'

const ACCEPT ='.json,.js,.png,.jpg,.jpeg,.webp,.gif,.avif,.f32,.m4a,.mp3,.wav,.ogg,.opus,.aac,.flac,.webm'

// m:ss, the way a player shows time; with tenths, m:ss.t, where a seek or a frame step must read
export function clock (seconds: number, tenths = false) {
  if (tenths) {
    const at = Math.max(0, Math.floor(seconds * 10)) / 10
    return `${Math.floor(at / 60)}:${(at % 60).toFixed(1).padStart(4, '0')}`
  }
  const whole = Math.max(0, Math.floor(seconds))
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** Where a film from outside the library came from, in the words of its row in Recent and of its card */
export function sourceWords (from: FilmSource | undefined, name: string, changed: boolean) {
  // Kept there before a film said so itself
  if (!from) return changed ? 'Changed here' : 'Opened here before'
  if (from.origin === 'scene') return 'Made from the scene'
  if (from.origin === 'paste') return changed ? 'Pasted, then changed' : 'Pasted'
  if (from.origin === 'library') return `${changed ? 'Changed from' : 'From'} ${libraryTitle(from.name)}`
  return changed ? `Changed from ${from.name}` : from.name === name ? 'Opened from a file' : `Opened from ${from.name}`
}

// One hidden picker for the page, so every Open button and the empty stage open the same dialog
let picker: HTMLInputElement | null = null
export function pickFiles () {
  if (!picker) {
    picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = ACCEPT
    picker.multiple = true
    picker.addEventListener('change', () => {
      const files = [...(picker?.files ?? [])]
      if (picker) picker.value = ''
      if (files.length > 0) void openFiles(files)
    })
  }
  picker.click()
}

// The speed menu is open: Escape closes it before the panel (film_mode.tsx asks)
let menuHoldsEscape = false
export const playerHoldsEscape = () => menuHoldsEscape
export const setMenuHoldsEscape = (holds: boolean) => { menuHoldsEscape = holds }

// A save's guess at its time left needs this much behind it first: a share of the frames and some seconds
const GUESS_AFTER_SHARE = 0.03
const GUESS_AFTER_MS = 3000

// How much of its frames a save has made, in percent
export const saveShare = (saving: FilmSaving) =>
  saving.phase === 'preparing' ? 0 : saving.phase === 'finishing' ? 100 : Math.round(saving.frame / Math.max(1, saving.frames) * 100)

// What a save of the video is doing, in the 45 characters its line holds: making ready (the field's past while it
// runs, which says it by itself), its share of the frames with the time left, or finishing the file
export function saveWords (saving: FilmSaving) {
  if (saving.phase === 'preparing') return saving.pastWords || 'Preparing the film'
  if (saving.phase === 'finishing') return 'Finishing the video'
  const left = saveLeft(saving)
  return `${saveShare(saving)}% made${left && ` · ${left}`}`
}

// What the armed button beside it ends: the save alone, or the save with the films closed over it
export function stopWords (saving: FilmSaving, closing: boolean) {
  const at = saving.phase === 'preparing' ? '' : ` at ${saveShare(saving)}%`
  return closing ? `Closing Films stops the video${at}: no file is made` : `Stopping${at || ' now'} leaves no video`
}

// Why a save failed, by what the engine or the browser said, as a cause a person can act on and what to do about it: the
// two whole in the 57 characters the card's line holds. Anything else is said in the engine's own first line
const SAVE_FAILURES: readonly (readonly [RegExp, string, string])[] = [
  [/already being drawn/i, 'the page is making a video', 'Wait for it to end'],
  [/encode the audio/i, 'its sound did not encode', 'Open the film alone'],
  [/^The audio/i, 'unreadable sound', 'Open it with another sound'],
  [/cannot encode/i, 'the frame is too large', 'Make the film smaller'],
  [/WebGL/i, 'the graphics card stopped', 'Reload the page'],
  [/allocation|out of memory|array length/i, 'out of memory', 'Choose a lower video quality'],
  [/dynamically imported|module script|failed to fetch/i, 'video encoder missing', 'Check your connection']
]

// How a save ended, for its line and for the stage
export function saveEndWords (end: SaveEnd) {
  if (end.how === 'saved') return `Saved ${end.name}`
  if (end.how === 'stopped') return 'Saving stopped: no video was made'
  const known = SAVE_FAILURES.find(([said]) => said.test(end.why))
  const [, cause, next] = known ?? [null, end.why.split('\n')[0].replace(/[.\s]+$/, ''), 'Press Save MP4 again']
  return `Not saved: ${cause}. ${next}`
}

// How long a save of the video has left, from its pace so far: "about 2 min left", or '' while too early
export function saveLeft (saving: FilmSaving) {
  if (saving.phase !== 'rendering') return ''
  const spent = performance.now() - saving.startedAt
  const share = saving.frames > 0 ? saving.frame / saving.frames : 0
  if (share < GUESS_AFTER_SHARE || spent < GUESS_AFTER_MS) return ''
  const left = spent / share * (1 - share) / 1000
  return left >= 90 ? `about ${Math.round(left / 60)} min left` : `about ${Math.max(5, Math.round(left / 5) * 5)} s left`
}
