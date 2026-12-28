// A second view of the scene: another camera on the matter the first one's frame has moved, shown in a window of its picture (a
// film's "inset", film_inset.ts). Here is how fine its picture is, and how its own numbers are brought to the first view's.
//
// - The second view is the whole picture of the same CSS pixels at fewer device pixels, and the window shows its middle: every
//   length of the scene is counted in the picture's CSS pixels, so the matter, the holes and the lens are the same numbers for
//   both, and a stroke is as fine in the window as in a picture shown that small.
// - Every setting but the camera's (INSET_KEYS of film_inset.ts) is one for both, and the title and the letterbox are the first view's alone.

/** Device pixels of the second view's picture for each of the screen's: as many as its window's longer share takes */
export const secondScale = ({ width, height }: { width: number, height: number }) => Math.max(width, height)

const isPlain = (value: object) => Object.getPrototypeOf(value) === Object.prototype

/**
 * Brings the numbers of `to` to those of `from`, a graph of one shape: plain objects, arrays and typed arrays are written in
 * place all the way down, so what holds one of them goes on holding it, and anything else, and what `shared` names, is handed
 * over as it is.
 */
export function matchState (to: object, from: object, shared: ReadonlySet<unknown>) {
  const target = to as Record<string, unknown>
  const source = from as Record<string, unknown>
  for (const key in source) target[key] = matched(target[key], source[key], shared)
}
function matched (now: unknown, value: unknown, shared: ReadonlySet<unknown>): unknown {
  if (value === null || typeof value !== 'object' || value === now || shared.has(value)) return value
  if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
    const typed = value as Float64Array
    const held = now as Float64Array | null
    if (!held || held.constructor !== typed.constructor || held.length !== typed.length) return typed.slice()
    held.set(typed)
    return held
  }
  if (Array.isArray(value)) {
    const held: unknown[] = Array.isArray(now) ? now : []
    held.length = value.length
    for (let index = 0; index < value.length; index++) held[index] = matched(held[index], value[index], shared)
    return held
  }
  if (!isPlain(value)) return value
  const held = now !== null && typeof now === 'object' && isPlain(now) ? now : {}
  matchState(held, value, shared)
  return held
}
