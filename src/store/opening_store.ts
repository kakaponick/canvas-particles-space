// What the viewer has the page's opening do (opening.ts), kept with the browser: whether it plays at a load, which of its parts, its
// words and its pace. The Intro card (deck/intro_card.tsx) sets it; no preset, link or film carries it
import { create } from 'zustand'
import { openingControl, type OpeningChoice } from '../lib/opening'
import { TITLE_TEXT_MAX_LENGTH } from '../lib/title_life'
import { useFilmStore } from './film_store'
import { useParticleStore } from './particle_store'

// The ends of its pace: 0.01, a second of it in a hundred, slower than which a 60 Hz frame moves nothing a pixel; 1 000, the
// whole 31 s of it in two frames
export const OPENING_PACE = { min: 0.01, max: 1000 } as const
/** The opening as the page comes with it */
export const OPENING_FIRST: Readonly<OpeningChoice> = { plays: true, star: true, hole: true, rings: true, words: false, text: 'Experience\nthe speed of light', pace: 1 }

/** Each choice by its row's name, for the card, the undo and what is said over the scene */
export const INTRO_NAMES: Record<keyof OpeningChoice, string> = { plays: 'Play on Load', pace: 'Speed', star: 'Star Explodes', hole: 'Hole Forms', rings: 'Hole Rings', words: 'Words', text: 'Text' }
export const paceWords = (pace: number) => `${pace.toFixed(2)}\u00d7`

const STORAGE_KEY = 'opening-v1'

function read (): OpeningChoice {
  const choice = { ...OPENING_FIRST }
  try {
    const kept = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>
    for (const key of ['plays', 'star', 'hole', 'rings', 'words'] as const) {
      const value = kept[key]
      if (typeof value === 'boolean') choice[key] = value
    }
    if (typeof kept.text === 'string') choice.text = kept.text.slice(0, TITLE_TEXT_MAX_LENGTH)
    if (typeof kept.pace === 'number' && kept.pace >= OPENING_PACE.min && kept.pace <= OPENING_PACE.max) choice.pace = kept.pace
  } catch {
    // No storage, or a broken text: the opening as it comes
  }
  return choice
}

export const useOpeningChoice = create<OpeningChoice>(() => read())

export function chooseOpening (patch: Partial<OpeningChoice>) {
  useOpeningChoice.setState(patch)
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(useOpeningChoice.getState()))
  } catch {
    // Kept for this visit alone
  }
}

/** Plays the opening from its first second; a paused scene goes on, since nothing moves in it */
export function playOpening () {
  if (useFilmStore.getState().open) return
  const { isPaused, togglePause } = useParticleStore.getState()
  if (isPaused) togglePause()
  openingControl.replay?.()
}
