/// <reference types="vite/client" />

// When each film of films/ was created, in milliseconds (filmTimes in vite.config.ts): a film folder's by its
// name, a scratch film's by its file's name, both in lower case
declare module 'virtual:film-times' {
  const times: { films: Record<string, number>, scratch: Record<string, number> }
  export default times
}
