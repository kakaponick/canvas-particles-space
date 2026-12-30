// The tables of the hole's light every scene needs (ray_image.ts, light_time.ts), worked out off the main thread, where
// they held the page for over a second as it opened. Several run side by side, each named by its part and their
// number, "0/4": it sends that part of the light's times, the first the ray's image too, and ends (tables_aside.ts).
// A built page keeps the numbers in the browser under this script's own name, which a change of the laws changes: the
// next visit reads them
import { lightTimePart, LIGHT_TIME_CHANNELS, LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT } from './light_time'
import { rayImageTable, RAY_IMAGE_CHANNELS, RAY_IMAGE_ROWS, RAY_IMAGE_SIDE } from './ray_image'

const KEPT = 'light-tables'
const [part, parts] = self.name.split('/').map(Number)
const raysLength = part === 0 ? RAY_IMAGE_ROWS * RAY_IMAGE_SIDE * RAY_IMAGE_CHANNELS : 0
const wholeLength = raysLength + LIGHT_TIME_HEIGHT * LIGHT_TIME_COLUMNS * LIGHT_TIME_CHANNELS
const address = `${self.location.pathname}?part=${self.name}`

// With no store (a private window may refuse one) or nothing whole in it, null
async function readKept () {
  if (!import.meta.env.PROD) return null
  try {
    const answer = await (await caches.open(KEPT)).match(address)
    const numbers = answer ? new Float32Array(await answer.arrayBuffer()) : null
    return numbers && numbers.length === wholeLength ? numbers : null
  } catch {
    return null
  }
}

async function keep (numbers: Float32Array<ArrayBuffer>) {
  if (!import.meta.env.PROD) return
  try {
    const store = await caches.open(KEPT)
    for (const { url } of await store.keys()) if (new URL(url).pathname !== self.location.pathname) await store.delete(url)
    await store.put(address, new Response(numbers))
  } catch {
    // The next visit works them out again
  }
}

function make () {
  const times = lightTimePart(part, parts)
  const numbers = new Float32Array(wholeLength)
  if (raysLength > 0) numbers.set(rayImageTable())
  numbers.set(times, raysLength)
  return numbers
}

const kept = await readKept()
const numbers = kept ?? make()
self.postMessage({ rays: raysLength > 0 ? numbers.slice(0, raysLength) : null, times: numbers.slice(raysLength) })
if (!kept) await keep(numbers)
self.postMessage(null)
