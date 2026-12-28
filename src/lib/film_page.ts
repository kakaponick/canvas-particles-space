// What the page holds of the films before their chunks load (mode_shell.tsx)

// ?film=<name> opens that film of the library as the page starts (film_session.ts)
export const FILM_PARAM = 'film'
export const opensOnFilm = () => new URLSearchParams(window.location.search).has(FILM_PARAM)

// Set while a film is on show: the bar's full screen button takes it, so full screen from anywhere shows the film
let filmStage: HTMLElement | null = null
export const setFilmStage = (stage: HTMLElement | null) => { filmStage = stage }
export const fullscreenTarget = () => filmStage ?? document.documentElement

/** Where the focus goes with nowhere better to be: the picture on show, the scene's or a film's, whose keys work from there; never the page's start */
export const pictureOnShow = () => filmStage ?? document.querySelector<HTMLElement>('canvas[role="application"]')
