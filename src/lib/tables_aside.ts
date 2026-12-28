import { expectLightTime, layLightTime } from './light_time'
import { layRayImage } from './ray_image'

/**
 * Has a worker make the tables of the hole's light while the page opens (table_worker.ts); called once, before the scene
 * is made, which waits for them (lightTimeComing). With no worker, or one that fails, the scene works them out itself
 */
export function startTables () {
  let worker: Worker
  try {
    worker = new Worker(new URL('./table_worker.ts', import.meta.url), { type: 'module' })
  } catch {
    return
  }
  expectLightTime(true)
  const end = () => {
    expectLightTime(false)
    worker.terminate()
  }
  worker.onmessage = ({ data }: MessageEvent<{ rays: Float32Array, times: Float32Array }>) => {
    layRayImage(data.rays)
    layLightTime(data.times)
    end()
  }
  worker.onerror = end
}
