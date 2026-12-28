// A film walked and not drawn: its matter is stepped to the frames its parts begin at (film_parts.ts), and a copy of the scene is
// left at each (render_copy.ts), from which another card draws that part.
// - A frame of it is the step's two programs, the matter's and the picture's (SceneInput.matterAlone). The picture's draws
//   nothing, but the light times it finds are where its next solve begins: left out, the first frames of a part would find
//   them from nothing, and not to the last bit.
// - It draws strokes only where the copies are to hold the trails, in a film whose light never goes out.
import { fail } from './agent_values'
import { planFilm } from './film'
import { FRAMES_PER_BREATH, breathe, checkCancelled, createFilmPlayer, exclusively, progress, type Drawn, type RenderOptions } from './film_render'
import { planReel } from './reel'
import { createReelDrawer } from './reel_render'
import { createKeeper } from './render_copy'

export interface WalkOptions extends Pick<RenderOptions, 'images' | 'keeps'> {
  // The frames that come next after each copy
  at: number[]
  // Whether the copies hold the trails
  light?: boolean
}

async function walk (options: WalkOptions, make: () => Promise<Drawn>) {
  const started = performance.now()
  const at = [...new Set(options.at)].sort((a, b) => a - b)
  if (!options.keeps || at.length === 0 || !(at[0] > 0)) fail('A walk takes the frames its copies are left at, each past the first, and where they go')
  const player = await make()
  const ready = performance.now()
  try {
    const light = options.light === true
    const keeper = createKeeper({ url: options.keeps, apart: 1, at }, out => {
      const told = player.tell(out, light)
      if (!told) throw new Error('two scenes are drawn at once there, and no copy is taken')
      return { ...told, watch: null }
    })
    progress.phase = 'rendering'
    for (let index = 0; index < at[at.length - 1]; index++) {
      checkCancelled()
      await player.drawFrame(index, false, !light)
      await keeper.drawn(index)
      if (keeper.kept.wrong) fail(`No copy came of the walk by its frame ${index + 1}: ${keeper.kept.wrong}`)
      progress.frame = index + 1
      if (index % FRAMES_PER_BREATH === 0) await breathe()
    }
    await keeper.rest()
    if (keeper.kept.wrong) fail(`The walk's last copy did not come: ${keeper.kept.wrong}`)
    const { copies, megabytes, held } = keeper.kept
    return {
      frames: at[at.length - 1], copies, copyMegabytes: megabytes, copyHeldMs: held,
      readySeconds: Number(((ready - started) / 1000).toFixed(1)), walkSeconds: Number(((performance.now() - started) / 1000).toFixed(1))
    }
  } finally {
    player.dispose()
  }
}

/** Walks a film, leaving its copies where `options` say */
export function walkFilm (source: unknown, options: WalkOptions) {
  const plan = planFilm(source)
  return exclusively(plan.frames, () => walk(options, () => createFilmPlayer(plan, plan.scale, options.images)))
}

/** The same of a reel, which is walked where one clip plays alone and drawn where two do */
export function walkReel (source: unknown, options: WalkOptions) {
  const plan = planReel(source)
  return exclusively(plan.frames, () => walk(options, () => createReelDrawer(plan, options, 0)))
}
