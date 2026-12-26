// A planet in the black hole's stead (Planet above 0): where its map lives and how the page reads it. planet_turn.ts
// turns it each frame; the composite pass draws the ball (planetBody, composite_planet.ts).
// - the map: equirectangular, longitude -180..180 left to right, latitude 90..-90 top to bottom: NASA's Blue Marble
//   with its clouds, in public/maps, at one address for the page, a film and the film server (which serves the built
//   page)
// - the scene reads no network: the page reads the map the first time a planet is shown, a film's render before its
//   first frame, and each hands it to scene.setPlanetMap, as the title's sprite is handed over

import { readPicture } from './picture'

export const PLANET_MAP_URL = `${import.meta.env.BASE_URL}maps/earth.jpg`

let reading: Promise<ImageBitmap> | null = null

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
