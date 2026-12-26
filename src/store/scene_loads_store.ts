import { create } from 'zustand'

// What the scene has asked for the first time a setting showed it and is still waiting for (particle_canvas.tsx).
// Written when a wait starts or ends, never per frame
interface SceneLoadsState {
  // What it loads (a planet's map, a magnetosphere's table, the merger's tables, a shape's places), each by the
  // words the page shows it under (scene_waits.tsx), counted, so two asks of one kind end with the second
  loads: Record<string, number>
  // How many parts of the picture wait for the driver to compile their programs. The page shows no such count
  // (a part is nothing a viewer knows): it names the setting that asked (setting_pending.ts)
  preparing: number
}

export const useSceneLoadsStore = create<SceneLoadsState>()(() => ({ loads: {}, preparing: 0 }))

/** Whether the scene waits for anything a setting asked for */
export const sceneWaits = ({ loads, preparing }: SceneLoadsState) => preparing > 0 || Object.keys(loads).length > 0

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

// How many parts still compile, which the page finds by asking
export function holdPreparing (parts: number) {
  if (useSceneLoadsStore.getState().preparing !== parts) useSceneLoadsStore.setState({ preparing: parts })
}
