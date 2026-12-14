// The shapes' places a scene is handed (setShape of scene.ts), by what was written, made by the page or a film
// before the shape shows (shape_table.ts): the scene reads no font and no image. What each slot (Shape A, Shape B)
// last showed is the scene's state, carried in a copy of it; the tables themselves are kept by reference.
import type { ShapeTable } from './shape_spec'

// The shapes' places the scene keeps at most, half a megabyte each, beside the two a film or the page shows
export const SHAPE_LIBRARY = 24

export interface ShapeLibrary {
  // The places by what was written, the oldest first; null for a text that is no shape, which is the field
  tables: Map<string, ShapeTable | null>
  // What each slot last showed
  shown: [ShapeTable | null, ShapeTable | null]
  // What was written of those kept for the scene's life (a film's, made before its first frame and never again)
  kept: Set<string>
}

export function createShapeLibrary (): ShapeLibrary {
  return { tables: new Map(), shown: [null, null], kept: new Set() }
}

// Takes the places of a shape as it is written. The oldest go first, never one a slot shows or one kept: half a
// megabyte of places each
export function keepShape (library: ShapeLibrary, written: string, table: ShapeTable | null, kept: boolean) {
  const { tables, shown } = library
  tables.delete(written)
  tables.set(written, table)
  if (kept) library.kept.add(written)
  for (const [key, held] of tables) {
    if (tables.size <= SHAPE_LIBRARY) break
    if (held !== shown[0] && held !== shown[1] && !library.kept.has(key)) tables.delete(key)
  }
}

// Whether the library has the places of a shape as it is written (none for no shape)
export function hasShape (library: ShapeLibrary, written: string) {
  return written.length === 0 || library.tables.has(written)
}

// The places a slot shows for what is written in it: none for no shape, the slot's last while the page still
// makes the new one
export function shapeFor (library: ShapeLibrary, slot: 0 | 1, written: string) {
  const { tables, shown } = library
  if (written.length === 0) shown[slot] = null
  else {
    const table = tables.get(written)
    if (table !== undefined) shown[slot] = table
  }
  return shown[slot]
}
