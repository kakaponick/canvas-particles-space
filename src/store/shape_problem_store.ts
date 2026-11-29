import { create } from 'zustand'

// What went wrong making a shape of the field the page was asked for (particle_canvas.tsx writes it when a
// table cannot be made, and takes it out when one is), by the shape as written, for the panel's row that
// holds that shape (setting_shape.tsx)
interface ShapeProblemState {
  problems: Record<string, string>
}

export const useShapeProblemStore = create<ShapeProblemState>()(() => ({ problems: {} }))

export function setShapeProblem (written: string, problem: string | null) {
  const { problems } = useShapeProblemStore.getState()
  if ((problems[written] ?? null) === problem) return
  const next = { ...problems }
  if (problem === null) delete next[written]
  else next[written] = problem
  useShapeProblemStore.setState({ problems: next })
}
