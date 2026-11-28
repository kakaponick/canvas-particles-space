// What the page holds of the film mode before the mode's chunk loads (mode_shell.tsx): the address that opens
// a film as the page starts, and the stage the toolbar's full screen button takes while the mode is open

export const FILMS_PANEL_ID = 'films-panel'

// ?film=<name> opens that film of the library as the page starts (film_session.ts)
export const FILM_PARAM = 'film'

// The stage while the mode is open: the toolbar's full screen button (control_panel.tsx) takes it then, so
// full screen from anywhere shows the film
let filmStage: HTMLElement | null = null
export const setFilmStage = (stage: HTMLElement | null) => { filmStage = stage }
export const fullscreenTarget = () => filmStage ?? document.documentElement
