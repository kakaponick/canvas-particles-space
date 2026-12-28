/**
 * The page with no scene, in development alone (?noscene, scripts/ui_page.mjs): the panels are the same and stand in a
 * second, no program compiles and nothing is drawn. A build has no such address
 */
export const NO_SCENE = import.meta.env.DEV && new URLSearchParams(window.location.search).has('noscene')
