/// <reference types="vite/client" />

// When each film of films/ came to be, by its name: [the day it was made, when it was created on disk in
// milliseconds] (filmAges in vite.config.ts)
declare module 'virtual:film-ages' {
  const ages: Record<string, [string, number]>
  export default ages
}

