// Has the Earth painted (earth_painter.ts) for the page and a film's render: a chunk of its own, fetched the first time the Earth
// is shown, or before a film's first frame, and handed to the scene (scene.setEarth) once it wears the maps of the place shown, as
// a planet's map is. The scene reads no network, and the page's first script carries none of it.
import type { EarthPainter } from './earth_painter'
import type { SimulationSettings } from './simulation_presets'
import { flownEarth } from './star_system'

/** Whoever paints the Earth, to be let go by whoever had it made */
export type EarthHeld = Awaited<ReturnType<typeof readEarth>>

/** Has a painter made that wears the maps of `place`. `full`: maps whole, for a film's render */
export async function readEarth (place: number, full: boolean) {
  const { createEarthPainter } = await import('./earth_painter')
  const painter = createEarthPainter(full)
  try {
    await painter.wear(place)
  } catch (error) {
    painter.drop()
    throw error
  }
  return painter
}

// How long the page keeps the maps of an Earth no longer shown: they are half a gigabyte or more of the card's memory
const KEPT_MS = 20000

/**
 * The page's Earth: one painter, which wears the maps of whichever place is shown. `give` takes it to the scene; `loading` starts a
 * wait the page shows and gives what ends it.
 */
export function createEarthLoad (give: (painter: EarthPainter) => void, loading: () => () => void) {
  let painter: EarthHeld | null = null
  let asked = -1
  let offSince = -1
  let disposed = false

  function drop () {
    painter?.drop()
    painter = null
    asked = -1
    offSince = -1
  }

  async function wear (place: number) {
    const loaded = loading()
    try {
      if (painter) await painter.wear(place)
      else {
        const made = await readEarth(place, false)
        // Turned to another place, off or away meanwhile, which asks for its own
        if (disposed || painter || asked !== place) {
          made.drop()
          return
        }
        painter = made
      }
      if (!disposed && painter && asked === place) give(painter)
    } catch {
      // Maps that cannot be read leave the sky empty: asking every frame would flood the network
    } finally {
      loaded()
    }
  }

  return {
    /** Each frame of the page */
    follow (state: SimulationSettings, now: number) {
      if (flownEarth(state) < 0) {
        if (asked < 0) return
        if (offSince < 0) offSince = now
        else if (now - offSince > KEPT_MS) drop()
        return
      }
      offSince = -1
      if (painter?.lost) drop()
      const place = Math.round(state.earthPlace)
      if (place === asked) return
      asked = place
      void wear(place)
    },
    dispose () {
      disposed = true
      drop()
    }
  }
}
