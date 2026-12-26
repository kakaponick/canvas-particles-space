import { create } from 'zustand'

// Why a shape of the field the page was asked for could not be made, by the shape as written, for the panel's row that
// holds it (setting_shape.tsx); particle_canvas.tsx writes it when a table cannot be made and takes it out when one is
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
