// A copy of a graph of plain numbers, taken at one moment and put back later in place: what a scene and a film player
// hold on the main thread when a film keeps a frame to seek to (film_live.ts).
// - Plain objects, arrays and typed arrays are copied all the way down; anything else (a class, a Map, a WebGL object,
//   a canvas, a function) and every object named in `byReference` is kept by reference, so what is compared by identity
//   (a palette, a shape's places, a title) comes back as the very object it was.
// - An object reached twice is copied once and comes back once: two names for one array stay one array.
// - Putting back writes every object, array and typed array in place, as the object it was when copied: code that holds
//   one keeps holding it.

export const OBJECT = 0
export const ARRAY = 1
export const TYPED = 2
export const SAME = 3

export type TypedArray = Float32Array | Float64Array | Int32Array | Uint32Array | Uint8Array | Int8Array | Uint16Array | Int16Array | Uint8ClampedArray

interface ObjectCopy { kind: typeof OBJECT, of: Record<string, unknown>, keys: string[], values: unknown[] }
interface ArrayCopy { kind: typeof ARRAY, of: unknown[], values: unknown[] }
interface TypedCopy { kind: typeof TYPED, of: TypedArray, copy: TypedArray }
interface SameCopy { kind: typeof SAME, of: unknown }
type Copy = ObjectCopy | ArrayCopy | TypedCopy | SameCopy

// A copy of a graph, with the bytes its typed arrays take
export interface StateCopy {
  roots: Copy[]
  bytes: number
}

const isPlain = (value: object) => {
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

export function copyState (roots: readonly object[], byReference: ReadonlySet<unknown> = new Set()): StateCopy {
  const seen = new Map<object, Copy>()
  let bytes = 0
  const copy = (value: unknown): unknown => {
    if (value === null || typeof value !== 'object') return typeof value === 'function' ? { kind: SAME, of: value } : value
    const met = seen.get(value)
    if (met) return met
    let made: Copy
    if (byReference.has(value)) {
      made = { kind: SAME, of: value }
      seen.set(value, made)
    } else if (ArrayBuffer.isView(value) && !(value instanceof DataView)) {
      const typed = value as TypedArray
      made = { kind: TYPED, of: typed, copy: typed.slice() }
      bytes += typed.byteLength
      seen.set(value, made)
    } else if (Array.isArray(value)) {
      const values: unknown[] = []
      made = { kind: ARRAY, of: value, values }
      seen.set(value, made)
      for (const item of value) values.push(copy(item))
    } else if (isPlain(value)) {
      const of = value as Record<string, unknown>
      const keys = Object.keys(of)
      const values: unknown[] = []
      made = { kind: OBJECT, of, keys, values }
      seen.set(value, made)
      for (const key of keys) values.push(copy(of[key]))
    } else {
      made = { kind: SAME, of: value }
      seen.set(value, made)
    }
    return made
  }
  return { roots: roots.map(root => copy(root) as Copy), bytes }
}

const isCopy = (value: unknown): value is Copy => typeof value === 'object' && value !== null && 'kind' in value && 'of' in value

// Writes the graph back; a key added to one of its objects since is taken away
export function putState (state: StateCopy) {
  const done = new Set<Copy>()
  const put = (value: unknown): unknown => {
    if (!isCopy(value)) return value
    if (value.kind === SAME || done.has(value)) return value.of
    done.add(value)
    if (value.kind === TYPED) {
      value.of.set(value.copy as never)
    } else if (value.kind === ARRAY) {
      value.of.length = value.values.length
      for (let index = 0; index < value.values.length; index++) value.of[index] = put(value.values[index])
    } else {
      const of = value.of
      const now = Object.keys(of)
      if (now.length !== value.keys.length) {
        const kept = new Set(value.keys)
        for (const key of now) if (!kept.has(key)) delete of[key]
      }
      for (let index = 0; index < value.keys.length; index++) of[value.keys[index]] = put(value.values[index])
    }
    return value.of
  }
  for (const root of state.roots) put(root)
}
