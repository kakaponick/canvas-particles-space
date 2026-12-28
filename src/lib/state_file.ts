// A copy of the scene's numbers (state_copy.ts) as it goes to a file and comes back in another browser. The copy names
// the objects it was taken of; a file cannot, so here it is a tree of its numbers and words, its typed arrays laid one
// after another beside it. Laid over a copy of the same graph taken where it comes back (a scene just made of the same
// film), it gives a copy that putState puts back in place:
// - Every object, array and typed array comes back as the one that stands at its place there; one that place does not hold
//   is made. An object reached twice is told once and comes back once.
// - What a copy keeps by reference is no number. A function is the code's: the one that stands there stays. An object
//   somebody handed the scene goes by the name `names` gives it and is asked for by it. A typed array kept by reference
//   comes back as long as it was, its numbers left out. Anything else would come back as it was at the start and no one
//   would know, so telling it fails and names its place.
import { ARRAY, OBJECT, SAME, TYPED, type StateCopy, type TypedArray } from './state_copy'

/** What of a graph goes by a name: whoever tells it, and whoever lays it, hand the same names for the same things */
export interface StateNames {
  nameOf: (value: unknown) => string | null
  named: (name: string) => unknown
}
export const NO_NAMES: StateNames = { nameOf: () => null, named: () => undefined }

// A value of the tree as JSON holds it: a number, a word, yes, no or null as they are, and the rest a list led by its kind:
// ['n', a number JSON has no word for], ['u'] undefined, ['o', its number, keys, values], ['a', its number, values],
// ['t', its number, its class, where its bytes begin, how many items], ['r', its number, its class, items] a typed array kept
// by reference, ['h', its number, its name] a thing handed over, ['f'] a function, ['i', the number of one told already]
export type StateNode = number | string | boolean | null | [string, ...unknown[]]
export type StateTree = StateNode[]

/** Bytes laid one after another, each piece from a multiple of eight */
export interface BytesOut { pieces: Uint8Array[], size: number }

export function layBytes (out: BytesOut, bytes: Uint8Array) {
  const at = out.size
  const gap = -bytes.byteLength & 7
  out.pieces.push(bytes)
  if (gap > 0) out.pieces.push(new Uint8Array(gap))
  out.size += bytes.byteLength + gap
  return at
}

const TYPED_ARRAYS = { Float32Array, Float64Array, Int32Array, Uint32Array, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint8ClampedArray }
type TypedName = keyof typeof TYPED_ARRAYS
const typedName = (value: object) => value.constructor.name as TypedName

type Copy = StateCopy['roots'][number]
const isCopy = (value: unknown): value is Copy => typeof value === 'object' && value !== null

export function tellState (state: StateCopy, out: BytesOut, names: StateNames = NO_NAMES): StateTree {
  const told = new Map<unknown, number>()
  const unnamed: string[] = []
  const tell = (value: unknown, path: string): StateNode => {
    if (value === undefined) return ['u']
    if (typeof value === 'number') return Number.isFinite(value) && !Object.is(value, -0) ? value : ['n', Object.is(value, -0) ? '-0' : String(value)]
    if (!isCopy(value)) return value as StateNode
    if (value.kind === SAME && typeof value.of === 'function') return ['f']
    const met = told.get(value)
    if (met !== undefined) return ['i', met]
    const number = told.size
    told.set(value, number)
    if (value.kind === OBJECT) return ['o', number, value.keys, value.values.map((item, at) => tell(item, `${path}.${value.keys[at]}`))]
    if (value.kind === ARRAY) return ['a', number, value.values.map((item, at) => tell(item, `${path}[${at}]`))]
    if (value.kind === TYPED) {
      const { copy } = value
      return ['t', number, typedName(copy), layBytes(out, new Uint8Array(copy.buffer, copy.byteOffset, copy.byteLength)), copy.length]
    }
    const name = names.nameOf(value.of)
    if (name !== null) return ['h', number, name]
    if (ArrayBuffer.isView(value.of) && !(value.of instanceof DataView)) return ['r', number, typedName(value.of), (value.of as TypedArray).length]
    unnamed.push(`${path} (${(value.of as object).constructor?.name ?? 'an object'})`)
    return null
  }
  const tree = state.roots.map((root, at) => tell(root, `#${at}`))
  if (unnamed.length > 0) throw new Error(`a copy of the scene cannot go to a file: nothing names ${unnamed.join(', ')}`)
  return tree
}

/** The copy a tree tells, of the graph `mine` is a copy of; `bytes` the bytes its typed arrays were laid in */
export function layState (tree: StateTree, bytes: Uint8Array, mine: StateCopy, names: StateNames = NO_NAMES): StateCopy {
  const laid = new Map<number, Copy>()
  // The objects given to one of the tree's already: two that were one at the start and are two in the file part here
  const taken = new Set<unknown>()
  let size = 0
  // A root told inside another comes back as the root itself, which the scene's code holds by its name
  const rooted = new Map<number, Copy>()
  tree.forEach((node, at) => { if (Array.isArray(node) && node[0] === 'i') rooted.set(node[1] as number, mine.roots[at]) })
  const free = <T extends object>(value: T | null, make: () => T) => {
    const of = value && !taken.has(value) ? value : make()
    taken.add(of)
    return of
  }
  const lay = (node: StateNode, held: unknown): unknown => {
    if (!Array.isArray(node)) return node
    const [kind, number] = node as [string, number]
    const here = rooted.get(number) ?? (isCopy(held) ? held : null)
    if (kind === 'n') return Number(node[1])
    if (kind === 'u') return undefined
    if (kind === 'i') return laid.get(number)
    if (kind === 'f') {
      if (here?.kind !== SAME || typeof here.of !== 'function') throw new Error('the file of a copy holds a function this scene has none for')
      return here
    }
    let made: Copy
    if (kind === 'o') {
      const [, , keys, values] = node as ['o', number, string[], StateNode[]]
      const mineHere = here?.kind === OBJECT ? here : null
      made = { kind: OBJECT, of: free(mineHere?.of ?? null, () => ({})), keys, values: [] }
      laid.set(number, made)
      for (let at = 0; at < keys.length; at++) made.values.push(lay(values[at], mineHere?.values[mineHere.keys.indexOf(keys[at])]))
    } else if (kind === 'a') {
      const [, , values] = node as ['a', number, StateNode[]]
      const mineHere = here?.kind === ARRAY ? here : null
      made = { kind: ARRAY, of: free(mineHere?.of ?? null, () => []), values: [] }
      laid.set(number, made)
      for (let at = 0; at < values.length; at++) made.values.push(lay(values[at], mineHere?.values[at]))
    } else if (kind === 't') {
      const [, , name, from, length] = node as ['t', number, TypedName, number, number]
      const Typed = TYPED_ARRAYS[name]
      const mineHere = here?.kind === TYPED && typedName(here.of) === name && here.of.length === length ? here.of : null
      const copy = new Typed(bytes.slice(from, from + length * Typed.BYTES_PER_ELEMENT).buffer) as TypedArray
      made = { kind: TYPED, of: free(mineHere, () => new Typed(length) as TypedArray), copy }
      size += copy.byteLength
      laid.set(number, made)
    } else if (kind === 'r') {
      const [, , name, length] = node as ['r', number, TypedName, number]
      const held = here?.kind === SAME && ArrayBuffer.isView(here.of) && (here.of as TypedArray).length === length ? here.of as TypedArray : null
      made = { kind: SAME, of: free(held, () => new TYPED_ARRAYS[name](length) as TypedArray) }
      laid.set(number, made)
    } else {
      const name = node[2] as string
      const of = names.named(name)
      if (of === undefined) throw new Error(`the file of a copy asks for ${name}, which this scene was not handed`)
      made = { kind: SAME, of }
      laid.set(number, made)
    }
    return made
  }
  return { roots: tree.map((node, at) => lay(node, mine.roots[at]) as Copy), bytes: size }
}
