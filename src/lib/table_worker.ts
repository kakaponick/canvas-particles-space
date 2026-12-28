// The tables of the hole's light every scene needs (ray_image.ts, light_time.ts), worked out off the main thread, where
// they held the page for over a second as it opened. Started by tables_aside.ts, it sends both and ends
import { lightTimeTable } from './light_time'
import { rayImageTable } from './ray_image'

const [rays, times] = [rayImageTable(), lightTimeTable()]
self.postMessage({ rays, times }, { transfer: [rays.buffer, times.buffer] })
