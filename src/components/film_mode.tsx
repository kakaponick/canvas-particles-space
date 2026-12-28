import { useEffect, useState } from 'react'
import { useTakenRows } from '../hooks/use_changes'
import { cancelVideo, mirrorFilmSettings, startFilmSettings, stopFilmSettings } from '../lib/film_session'
import { pictureOnShow } from '../lib/film_page'
import { useFilmStore } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { CONTROLS_CARD, FILMS_CARD, INTRO_CARD, MOTION_CARD, useWorkspace } from '../store/workspace_store'
import { Stage } from './film_player'

// A film on show where the scene stands, under the same bar and between the same cards: the stage and its transport are
// film_player.tsx, the library and what is done to the film a card of the deck (films_card.tsx), what they do
// film_session.ts; the engine loads with the first film. mode_shell.tsx loads this chunk the first time a film is
// opened

// The deck shows settings: a card of them stands unrolled, or the hand or the focus is on the bar, whose menus and
// palette read them. Only then are the film's own written there (mirrorFilmSettings)
function useSettingsInSight () {
  const carded = useWorkspace(state => {
    const shows = (id: string) => id !== FILMS_CARD && id !== CONTROLS_CARD && id !== MOTION_CARD && id !== INTRO_CARD
    return (state.peek !== null && shows(state.peek.id)) || (state.list !== null && shows(state.list.id)) || state.open.some(id => shows(id) && !state.places[id]?.rolled)
  })
  const [barred, setBarred] = useState(false)
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>('[data-deck-bar]')
    if (!bar) return
    const come = () => setBarred(true)
    // The menu a press left open stands with the focus in the bar
    const go = () => setBarred(bar.matches(':hover') || bar.contains(document.activeElement))
    const leave = () => requestAnimationFrame(go)
    bar.addEventListener('pointerenter', come)
    bar.addEventListener('focusin', come)
    bar.addEventListener('pointerleave', leave)
    bar.addEventListener('focusout', leave)
    go()
    return () => {
      bar.removeEventListener('pointerenter', come)
      bar.removeEventListener('focusin', come)
      bar.removeEventListener('pointerleave', leave)
      bar.removeEventListener('focusout', leave)
    }
  }, [])
  return carded || barred
}

// A setting taken over from the film, or all of them given back, said to a screen reader as it changes
function TakenSaid () {
  const changed = useTakenRows()
  return (
    <span role="status" className="sr-only">
      {changed > 0 ? `${changed} ${changed === 1 ? 'setting' : 'settings'} changed from the film` : ''}
    </span>
  )
}

function OnShow () {
  // The particle scene rests while a film stands in its place, and comes back as it was
  useEffect(() => {
    const wasPaused = useParticleStore.getState().isPaused
    useParticleStore.setState({ isPaused: true })
    startFilmSettings()
    // The stage leaves and takes the film with it (attachStage)
    return () => {
      stopFilmSettings()
      useParticleStore.setState({ isPaused: wasPaused })
      // A video still being saved goes with it, which has asked (useSaveStop)
      void cancelVideo()
      // The focus the stage held goes to the scene that took its place
      if (!document.activeElement || document.activeElement === document.body) pictureOnShow()?.focus({ preventScroll: true })
    }
  }, [])

  const inSight = useSettingsInSight()
  useEffect(() => {
    mirrorFilmSettings(inSight)
    return () => mirrorFilmSettings(false)
  }, [inSight])

  return (
    <>
      <Stage />
      <TakenSaid />
    </>
  )
}

function FilmMode () {
  const open = useFilmStore(state => state.open)
  return open ? <OnShow /> : null
}

export default FilmMode
