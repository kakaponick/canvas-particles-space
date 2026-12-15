import { create } from 'zustand'

// What the scene has asked for the first time a setting showed it and is still waiting for (particle_canvas.tsx):
// a planet's map, a magnetosphere's table, the merger's tables, the jets' tables, a shape's places, and the
// programs of a part the driver still compiles. Each by the words the page shows it under (scene_loads.tsx),
// counted, so two asks of one kind end with the second. Written when an ask starts or ends, never per frame
interface SceneLoadsState {
  loads: Record<string, number>
}

export const useSceneLoadsStore = create<SceneLoadsState>()(() => ({ loads: {} }))

// Starts a wait under `what`; the function it gives ends it, once however often it is called
export function startSceneLoad (what: string) {
  useSceneLoadsStore.setState(state => ({ loads: { ...state.loads, [what]: (state.loads[what] ?? 0) + 1 } }))
  let ended = false
  return () => {
    if (ended) return
    ended = true
    useSceneLoadsStore.setState(state => {
      const { [what]: count = 0, ...rest } = state.loads
      return { loads: count > 1 ? { ...rest, [what]: count - 1 } : rest }
    })
  }
}

// Holds a wait under `what` while `on` is true: for one the page finds by asking (the programs compiling)
let held: Record<string, (() => void) | undefined> = {}
export function holdSceneLoad (what: string, on: boolean) {
  if (on && !held[what]) held[what] = startSceneLoad(what)
  else if (!on && held[what]) {
    held[what]!()
    held = { ...held, [what]: undefined }
  }
}
