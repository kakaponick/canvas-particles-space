// The deck of two tabs of one browser as one: each writes what it changed since the two last stood alike (`base`), over
// what the other has written since. The rules alone: workspace_store.ts reads the browser's storage and writes it

export type Benches = Readonly<Record<string, readonly string[]>>

interface Deck {
  // The kept cards and where each stands: one arrangement, which is one tab's or the other's
  open: readonly string[]
  places: object
  benches: Benches
  folded: readonly string[]
  hand: object
  nav: object
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)

// A part one tab alone changed is that tab's whole, its order too; one that both changed is put together
function either<Part> (base: Part, own: Part, stored: Part, both: () => Part): Part {
  if (same(own, base)) return stored
  return same(stored, base) ? own : both()
}

/** The Benches of two tabs: one this tab wrote or took away is its own and stands last, as the one touched last does; the rest are as they are stored */
export const mergedBenches = (base: Benches, own: Benches, stored: Benches): Benches => either(base, own, stored, () => ({
  ...Object.fromEntries(Object.entries(stored).filter(([id]) => same(own[id], base[id]))),
  ...Object.fromEntries(Object.entries(own).filter(([id]) => !same(own[id], base[id])))
}))

export function mergedDeck<Own extends Deck> (base: Own, own: Own, stored: Own): Own {
  const arranged = same([own.open, own.places], [base.open, base.places]) ? stored : own
  const mine = Object.entries(own.hand).filter(([key, value]) => !same(value, (base.hand as Record<string, unknown>)[key]))
  return {
    ...own,
    open: arranged.open,
    places: arranged.places,
    benches: mergedBenches(base.benches, own.benches, stored.benches),
    folded: either(base.folded, own.folded, stored.folded, () => [
      ...stored.folded.filter(id => own.folded.includes(id) || !base.folded.includes(id)),
      ...own.folded.filter(id => !base.folded.includes(id) && !stored.folded.includes(id))
    ]),
    hand: { ...stored.hand, ...Object.fromEntries(mine) },
    nav: either(base.nav, own.nav, stored.nav, () => own.nav)
  }
}
