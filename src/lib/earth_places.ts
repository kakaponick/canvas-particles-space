// The maps the scene's Earth wears over each place of EARTH_PLACES (earth.ts), and the photographs that tell of its light there.
// They are the films' own (films/pictures/, whose scripts say how each was made): NASA's Blue Marble and the days its satellites saw
// the places, and photographs the space station's crew took of them. Credit: NASA; NASA/JSC, Earth Science and Remote Sensing Unit.
import type { GlobePhotoPlace } from './globe_photo'

const URLS = import.meta.glob<string>([
  '/films/pictures/{earth_map,earth_near,earth_colour,nile_ground,nile_clouds,nile_heights,nile_light,pacific_ground,pacific_clouds,pacific_heights,pacific_light,sunset_light}.jpg',
  '/films/pictures/{nile_water,pacific_water}.png', '/films/it_wakes/earth_night.jpg'
], { query: '?url', import: 'default', eager: true })

/** Where a picture is read from */
export const addressOf = (name: string) => URLS[`/films/${name}`]

type Box = readonly [number, number, number, number]
/** A picture and the longest side the live page keeps of it, texels: a film's render takes it whole */
export interface PlacePicture {
  name: string
  live: number
}
/** A photograph of the place: its light over the globe's own (globe_photo.ts), from where it was taken, and the sun over that
 *  place then, the compass's direction and the height over the horizon */
export interface PlacePhoto extends GlobePhotoPlace {
  picture: PlacePicture
  sun: readonly [number, number]
  /** For one that tells colour alone, which holds from any side and under any sun: how much of it is laid where no other photograph is */
  colour?: number
  /** For one of the Earth's edge alone, mirrored along it: the degrees off its middle it is mirrored at, as `edge` of its file in films/pictures/photos/ */
  round?: number
  /** Between which places across its picture it tells anything, halves of its width from its middle, where that is not all of it */
  tells?: readonly [number, number]
  /** Read off a globe that wore no clouds, so what it tells holds the photograph's: over clouds of the globe's own it would light them twice, and is not laid */
  bare?: true
}
export interface EarthPlace {
  map: PlacePicture
  ground: { picture: PlacePicture, box: Box }
  lights?: PlacePicture
  water?: { picture: PlacePicture, box: Box }
  clouds?: { picture: PlacePicture, heights: PlacePicture, box: Box }
  photos: readonly PlacePhoto[]
}

const NILE: Box = [12, 14, 46, 46]
const PACIFIC: Box = [-172, 36.5, -138, 64.5]
const MAP = 'pictures/earth_map.jpg'
// The camera and the sun of the photograph the sands' colour is read off: EPIC's, on DSCOVR
const SANDS = { latitude: 11.7, longitude: 14.25, height: 1490814, angle: 0.655929, down: 90, heading: 0, turn: 0, sun: [158, 83.1] } as const

/** In the order of EARTH_PLACES */
export const PLACES: readonly EarthPlace[] = [
  {
    map: { name: MAP, live: 8192 },
    ground: { picture: { name: 'pictures/earth_near.jpg', live: 4096 }, box: [-21, -8, 70, 75] },
    lights: { name: 'it_wakes/earth_night.jpg', live: 4096 },
    photos: [{
      picture: { name: 'pictures/earth_colour.jpg', live: 2048 }, ...SANDS, colour: 1
    }]
  },
  {
    map: { name: MAP, live: 4096 },
    ground: { picture: { name: 'pictures/nile_ground.jpg', live: 8192 }, box: NILE },
    water: { picture: { name: 'pictures/nile_water.png', live: 4096 }, box: NILE },
    clouds: { picture: { name: 'pictures/nile_clouds.jpg', live: 8192 }, heights: { name: 'pictures/nile_heights.jpg', live: 2048 }, box: NILE },
    photos: [{
      // ISS064-E-53173
      picture: { name: 'pictures/nile_light.jpg', live: 4908 }, latitude: 25.764039, longitude: 28.510426, height: 422.1871, angle: 50.59787, down: 39.27671, heading: 30.36972, turn: -11.89363,
      sun: [169.321, 69.392], bare: true
    }, {
      // Half of it: whole, it lays the sands' yellow over the clouds that stand above them that day
      picture: { name: 'pictures/earth_colour.jpg', live: 2048 }, ...SANDS, colour: 0.5
    }]
  },
  {
    map: { name: MAP, live: 4096 },
    ground: { picture: { name: 'pictures/pacific_ground.jpg', live: 4096 }, box: PACIFIC },
    water: { picture: { name: 'pictures/pacific_water.png', live: 4096 }, box: PACIFIC },
    clouds: { picture: { name: 'pictures/pacific_clouds.jpg', live: 9216 }, heights: { name: 'pictures/pacific_heights.jpg', live: 2304 }, box: [-172, 36.5, -133.75, 64.5] },
    photos: [
      {
        // ISS064-E-2941
        picture: { name: 'pictures/pacific_light.jpg', live: 5568 }, latitude: 47.6946, longitude: -167.1826, height: 419.04, angle: 68.757, down: 22.051, heading: 65.5, turn: 1.369, sun: [114.9, 2.39], tells: [-0.36, 1]
      },
      {
        // ISS061-E-123466
        picture: { name: 'pictures/sunset_light.jpg', live: 5568 }, latitude: 47.61, longitude: -166.44, height: 419, angle: 5.70893, down: 19.0734, heading: 90, turn: 0.3696, sun: [90, -21.2], round: 4.1
      }
    ]
  }
]
