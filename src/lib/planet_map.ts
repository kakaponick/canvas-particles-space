// A planet in the black hole's stead (Planet above 0): where its map lives and how the page reads it. How the
// scene turns it each frame is planet_turn.ts.
// The map is an equirectangular picture, longitude -180..180 from its left edge to
// its right and latitude 90..-90 from its top to its bottom, as maps of the Earth are published: NASA's Blue
// Marble with its clouds, in public/maps, so the page, a film and the film server (which serves the built
// page) all read it at the same address. The scene reads no network: the page reads the map the first time
// a planet is shown, and a film's render before its first frame, and each hands it over (scene.setPlanetMap),
// as the title's sprite is handed over. The composite pass draws the ball (planetBody in composite_bodies.ts).

import { readPicture } from './picture'

// The Earth's map, at the address of the built page
export const PLANET_MAP_URL = `${import.meta.env.BASE_URL}maps/earth.jpg`

let reading: Promise<ImageBitmap> | null = null

/** Reads the planet's map once for the page's life; a failed read is tried again at the next call. */
export function readPlanetMap (): Promise<ImageBitmap> {
  if (!reading) {
    reading = readPicture(PLANET_MAP_URL)
      .catch(error => {
        reading = null
        throw error
      })
  }
  return reading
}
