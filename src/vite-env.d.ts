/// <reference types="vite/client" />

// When each film of films/ was created, in milliseconds (filmTimes in vite.config.ts): a film folder's by its
// name, a scratch film's by its file's name, both in lower case
declare module 'virtual:film-times' {
  const times: { films: Record<string, number>, scratch: Record<string, number> }
  export default times
}

// How long each film of films/ runs, in seconds, and a reel's scenes, by its folder's name in lower case (filmLengths in
// vite.config.ts); a film that does not plan has none
declare module 'virtual:film-lengths' {
  export const lengths: Record<string, number | undefined>
  export const scenes: Record<string, { name: string, start: number }[] | undefined>
}

// The page's opening as planned when the page is built (openingFilm in vite.config.ts): what
// src/lib/opening.ts plays
declare module 'virtual:opening' {
  const opening: import('./lib/opening').OpeningPlan
  export default opening
}
