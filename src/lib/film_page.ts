// What the page holds of the film mode before the mode's chunk loads (mode_shell.tsx)

export const FILMS_PANEL_ID = 'films-panel'

// ?film=<name> opens that film of the library as the page starts (film_session.ts)
export const FILM_PARAM = 'film'
export const opensOnFilm = () => new URLSearchParams(window.location.search).has(FILM_PARAM)

// Set while the mode is open: the toolbar's full screen button (workspace.tsx) takes it, so full screen from anywhere
// shows the film
let filmStage: HTMLElement | null = null
export const setFilmStage = (stage: HTMLElement | null) => { filmStage = stage }
export const fullscreenTarget = () => filmStage ?? document.documentElement
