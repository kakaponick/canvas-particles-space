// Paints the scene's Earth (earth.ts) on a canvas of its own, by the globe's laws a film draws by (globe_draw.ts): its sixteen maps
// take every unit a shader may read, so it has a WebGL context beside the scene's. A chunk of its own, fetched the first time the
// Earth is shown or before a film's first frame, and handed to the scene (scene.setEarth); earth_pass.ts asks it for pictures.
//
// - A picture may take far longer than a frame, for a ray goes through the clouds' volume step by step: so it is painted a strip at
//   a time, as many pixels a call as the caller gives it, and the canvas keeps what is done.
// - The page never waits for it: its programs are asked about before they are taken, and the maps, some hundred million texels, are
//   read by a worker (earth_reader.ts) and go to the card a strip a frame. A film's render has them all sent and a picture painted whole.
import { fail } from './agent_values'
import { EARTH_CLOUDS, type EarthFrame, type EarthView } from './earth'
import { addressOf, PLACES, type EarthPlace, type PlacePhoto, type PlacePicture } from './earth_places'
import { askCompiled } from './gl_program'
import { dressGlobe, finishGlobe, globeBuilt, type GlobeGl, type GlobeMaps, type GlobePrint, startGlobe } from './globe_draw'
import { dropClouds } from './globe_clouds_lay'
import { photoView } from './globe_photo'
import { placeAxes } from './globe_view'
import type { MapTold, ReaderAsked } from './earth_reader'

/** What earth_pass.ts asks of whoever paints the Earth */
export interface EarthPainter {
  readonly canvas: HTMLCanvasElement
  /** The place whose maps it wears, -1 none yet */
  readonly place: number
  /** The card took its context away: another is to be made */
  readonly lost: boolean
  /** Whether a picture can be begun; where `whole`, it waits for the programs there and then */
  ready: (whole: boolean) => boolean
  /** Begins a picture `wide` by `tall` device pixels in the canvas's lower left corner, as `view` sees the Earth through a lens of
   *  `lens`, the tangent of half its height, its middle `asideX` to the right and `asideY` up of the lens's axis, tangents; gives the
   *  picture's number */
  begin: (frame: EarthFrame, view: EarthView, lens: number, asideX: number, asideY: number, wide: number, tall: number) => number
  /** Paints so many pixels more of the picture of that number: 1 it is done, 0 there is more of it, -1 another scene of the page, a
   *  film over it, has begun one on it since */
  paint: (picture: number, pixels: number) => number
  /** Has the canvas hold pictures so large */
  resize: (wide: number, tall: number) => void
}

// Texels sent to the card a call: 8 MB, which a frame has room for
const SENT_A_CALL = 1 << 21
// How fine a ray goes through the clouds (GlobeClouds), by EARTH_CLOUDS
const FINE = [0, 0.5, 1, 2] as const
// The wind the maps of the water tell, m/s where they are full: Wind is a multiple of it
const WIND_TOLD = 25
// The clouds' shadows are laid anew once the sun has gone so far, a fraction of its own disc, which blurs them by as much: radians
const SHADE_TURN = 0.2 * Math.PI / 180
// A photograph's light holds near its place and for its sun, and gives way to the globe's own from the first of these to the second:
// kilometres from where it was taken, and the sine of the angle between the two suns. One of colour alone comes in after it, from
// the second to the third, for a globe wears one at a time. Read off the Nile and the Pacific as the camera flies on
// (docs/scene/earth.md)
const PHOTO_NEAR = [60, 200, 330] as const
const PHOTO_SUN = [0.02, 0.1, 0.15] as const

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

// Where a photograph was taken, kilometres from the Earth's middle, and its sun, on the world
function photoStands (photo: PlacePhoto) {
  const { turn, eye } = photoView(photo, 1, 1)
  const [east, north, up] = placeAxes(photo.latitude, photo.longitude)
  const [azimuth, height] = photo.sun.map(angle => angle * Math.PI / 180)
  return {
    at: [0, 1, 2].map(k => turn[k] * eye[0] + turn[3 + k] * eye[1] + turn[6 + k] * eye[2]),
    sun: [0, 1, 2].map(k => Math.cos(height) * (Math.cos(azimuth) * north[k] + Math.sin(azimuth) * east[k]) + Math.sin(height) * up[k])
  }
}

interface Worn {
  index: number
  place: EarthPlace
  // The pictures by name: the card has them, and what tells them apart here is their size
  pictures: Map<string, ImageBitmap>
  textures: Map<string, WebGLTexture>
  photos: { photo: PlacePhoto, stands: ReturnType<typeof photoStands> }[]
}

/** Paints nothing until `wear` has been called and its maps have come. `full`: maps whole, for a film's render */
export function createEarthPainter (full: boolean): EarthPainter & { wear: (place: number) => Promise<void>, drop: () => void } {
  const canvas = document.createElement('canvas')
  const { gl, builds } = startGlobe(canvas, true)
  const parallel = askCompiled(gl)
  let globe: GlobeGl | null = null
  let worn: Worn | null = null
  // Whether the globe has been told of the maps worn
  let known = false
  // The textures of the maps worn or on their way, and what ends the reading of these
  let textures: WebGLTexture[] = []
  let stop: (() => void) | null = null
  // The pictures begun so far, and the rows done of the last
  let begun = 0
  let painted = 0
  const size = { wide: 0, tall: 0 }
  // The sun the shadows were last laid by, on the world
  let shadedBy: number[] = []

  const picturesOf = (place: EarthPlace): PlacePicture[] => [
    place.map, place.ground.picture, ...(place.lights ? [place.lights] : []), ...(place.water ? [place.water.picture] : []),
    ...(place.clouds ? [place.clouds.picture, place.clouds.heights] : []), ...place.photos.map(photo => photo.picture)
  ]

  // Lets the maps worn go, and those on their way: the pictures painted of them stand with the scene
  function takeOff () {
    stop?.()
    stop = null
    const laid = worn?.place.clouds && worn.pictures.get(worn.place.clouds.heights.name)
    if (globe?.clouds && laid) dropClouds(gl, globe.clouds, laid)
    for (const texture of textures) gl.deleteTexture(texture)
    textures = []
    worn = null
    known = false
    shadedBy = []
    begun++
  }

  /** Has a place's maps worn in the last one's stead, once all are on the card; the last call wins, and ends the ones before */
  async function wear (index: number) {
    takeOff()
    const place = PLACES[index] ?? fail(`the Earth has no place ${index}`)
    const read = picturesOf(place)
    const reader = new Worker(new URL('./earth_reader.ts', import.meta.url), { type: 'module' })
    const pictures: Worn['pictures'] = new Map()
    const held: Worn['textures'] = new Map()
    const isWater = (map: number) => read[map].name === place.water?.picture.name
    const isGround = (map: number) => read[map].name === place.ground.picture.name
    const isWorld = (map: number) => read[map] === place.map || read[map] === place.lights
    const ask = (asked: ReaderAsked) => reader.postMessage(asked)
    // The page sends the card a strip a frame at most
    const next = full ? () => ask('next') : () => requestAnimationFrame(() => ask('next'))
    try {
      await new Promise<void>((resolve, reject) => {
        stop = () => reject(new Error('another place\'s maps are asked for'))
        reader.onerror = event => reject(new Error(`the Earth's maps cannot be read (${event.message})`))
        reader.onmessage = ({ data: told }: MessageEvent<MapTold>) => {
          if (told.kind === 'done') resolve()
          else if (told.kind === 'wrong') reject(new Error(told.words))
          else if (told.kind === 'size') {
            const { map, width, height } = told
            pictures.set(read[map].name, { width, height } as unknown as ImageBitmap)
            held.set(read[map].name, startMap(width, height, isGround(map), isWater(map), isWorld(map)))
          } else {
            const { map, from, rows, data } = told
            const { name } = read[map]
            const { width, height } = pictures.get(name) as ImageBitmap
            sendRows(held.get(name) as WebGLTexture, isGround(map), isWater(map), width, height, from, rows, data)
            next()
          }
        }
        ask({ maps: read.map(({ name, live }, map) => ({ url: new URL(addressOf(name), document.baseURI).href, most: full ? Infinity : live, two: isWater(map) })), texels: SENT_A_CALL })
      })
    } finally {
      reader.terminate()
    }
    stop = null
    worn = { index, place, pictures, textures: held, photos: place.photos.map(photo => ({ photo, stands: photoStands(photo) })) }
  }

  function startMap (width: number, height: number, layered: boolean, two: boolean, wraps: boolean) {
    const texture = gl.createTexture()
    textures.push(texture)
    const target = layered ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D
    const levels = Math.floor(Math.log2(Math.max(width, height))) + 1
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(target, texture)
    if (layered) gl.texStorage3D(target, levels, gl.RGBA8, width, height, 1)
    else gl.texStorage2D(target, levels, two ? gl.RG8 : gl.RGBA8, width, height)
    // The whole world's maps join across the far meridian
    gl.texParameteri(target, gl.TEXTURE_WRAP_S, wraps ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
    if (anisotropy) gl.texParameterf(target, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    return texture
  }

  // Sends a map's rows from `from` on, and with its last the smaller levels
  function sendRows (texture: WebGLTexture, layered: boolean, two: boolean, width: number, height: number, from: number, rows: number, data: Uint8Array) {
    const target = layered ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D
    const format = two ? gl.RG : gl.RGBA
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(target, texture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    if (layered) gl.texSubImage3D(target, 0, 0, from, 0, width, rows, 1, format, gl.UNSIGNED_BYTE, data)
    else gl.texSubImage2D(target, 0, 0, from, width, rows, format, gl.UNSIGNED_BYTE, data)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    if (from + rows >= height) gl.generateMipmap(target)
  }

  function ready (whole: boolean) {
    if (!worn || gl.isContextLost()) return false
    if (!globe) {
      if (!whole && !globeBuilt(gl, builds, parallel)) return false
      globe = finishGlobe(canvas, gl, builds)
    }
    if (!known) {
      for (const [name, texture] of worn.textures) {
        const picture = worn.pictures.get(name) as ImageBitmap
        if (name === worn.place.ground.picture.name) globe.near.set(picture, [{ of: [picture, null], texture }])
        else globe.maps.set(picture, texture)
      }
      known = true
    }
    return true
  }

  // The photograph whose place and sun lie nearest the camera's, and how much of its light holds here
  function photoFor (view: EarthView, share: number): GlobeMaps['photo'] {
    if (!worn || share <= 0) return null
    const { turn, eye, sun } = view
    const onWorld = (v: Float64Array, k: number) => turn[3 * k] * v[0] + turn[3 * k + 1] * v[1] + turn[3 * k + 2] * v[2]
    const asides = worn.photos.map(({ stands }) => ({
      away: Math.hypot(...[0, 1, 2].map(k => onWorld(eye, k) - stands.at[k])),
      parted: Math.hypot(...[0, 1, 2].map(k => onWorld(sun, k) - stands.sun[k]))
    }))
    const near = (at: number, from: 0 | 1) => (1 - smooth(PHOTO_NEAR[from], PHOTO_NEAR[from + 1], asides[at].away)) * (1 - smooth(PHOTO_SUN[from], PHOTO_SUN[from + 1], asides[at].parted))
    const { photos, pictures } = worn
    const others = photos.reduce((most, { photo }, at) => photo.colour ? most : Math.max(most, near(at, 1)), 0)
    let best: GlobeMaps['photo'] = null
    for (let at = 0; at < photos.length; at++) {
      const { photo } = photos[at]
      const holds = photo.colour ? photo.colour * (1 - others) : near(at, 0)
      const picture = pictures.get(photo.picture.name)
      if (picture && holds > 0 && holds * share > (best?.share ?? 0)) best = { ...photo, picture, share: holds * share }
    }
    return best
  }

  function mapsFor (frame: EarthFrame, view: EarthView): GlobeMaps {
    const { place, pictures } = worn as Worn
    const { look } = frame
    const of = (picture: PlacePicture) => pictures.get(picture.name) as ImageBitmap
    const fine = FINE[Math.min(Math.max(Math.round(look.earthClouds), 0), EARTH_CLOUDS.length - 1)]
    return {
      picture: of(place.map),
      lights: place.lights ? of(place.lights) : null,
      near: [{ picture: of(place.ground.picture), water: null, box: place.ground.box }],
      clouds: place.clouds && fine > 0 ? { picture: of(place.clouds.picture), heights: of(place.clouds.heights), box: place.clouds.box, detail: 1, fine } : null,
      sea: place.water && look.earthWind > 0 ? { picture: of(place.water.picture), box: place.water.box, wind: WIND_TOLD * look.earthWind } : null,
      photo: photoFor(view, look.earthPhoto)
    }
  }

  function begin (frame: EarthFrame, view: EarthView, lens: number, asideX: number, asideY: number, wide: number, tall: number) {
    begun++
    if (!globe) return begun
    const { look } = frame
    const { turn, eye, sun } = view
    const print: GlobePrint = {
      night: look.earthNight, air: look.earthAir, ozone: look.earthOzone, exposure: look.earthExposure, white: look.earthWhite, contrast: look.earthContrast,
      saturation: look.earthColor, clear: look.earthClear
    }
    const onWorld = [0, 1, 2].map(k => turn[3 * k] * sun[0] + turn[3 * k + 1] * sun[1] + turn[3 * k + 2] * sun[2])
    if (full || shadedBy.length === 0 || Math.hypot(...onWorld.map((side, k) => side - shadedBy[k])) > SHADE_TURN) shadedBy = onWorld
    gl.disable(gl.SCISSOR_TEST)
    const unit = tall / 2 / lens
    dressGlobe(globe, mapsFor(frame, view), print, { turn: [...turn], sun: [sun[0], sun[1], sun[2]], eye: [eye[0], eye[1], eye[2]] }, look.earthFalloff,
      { wide, tall, unit, x: wide / 2 - asideX * unit, y: tall / 2 + asideY * unit }, shadedBy)
    size.wide = wide
    size.tall = tall
    painted = 0
    gl.enable(gl.SCISSOR_TEST)
    return begun
  }

  // From the top down, whole rows
  function paint (picture: number, pixels: number) {
    const { wide, tall } = size
    if (picture !== begun) return -1
    if (painted >= tall) return 1
    const rows = Math.min(Math.max(Math.ceil(pixels / wide), 1), tall - painted)
    gl.scissor(0, tall - painted - rows, wide, rows)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.flush()
    painted += rows
    return painted >= tall ? 1 : 0
  }

  return {
    canvas,
    get place () { return worn?.index ?? -1 },
    get lost () { return gl.isContextLost() },
    ready,
    begin,
    paint,
    resize (wide, tall) {
      if (canvas.width === wide && canvas.height === tall) return
      canvas.width = wide
      canvas.height = tall
      begun++
    },
    wear,
    // Lets the card have its memory back
    drop () {
      takeOff()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}
