// The deck's lists, the rules alone: two tabs' decks as one, and the order of a Bench.
//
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

// ---- The order of a Bench: its settings stand by their categories, each category once, its rows together, the categories in
// the order their first setting came. `of` names a setting's category

type CategoryOf = (key: string) => string | null

/** The settings by their categories, each run with its category; the order in it, and of the categories, as they came */
export function runsOf (keys: readonly string[], of: CategoryOf) {
  const runs = new Map<string | null, string[]>()
  for (const key of keys) {
    const run = runs.get(of(key))
    if (run) run.push(key)
    else runs.set(of(key), [key])
  }
  return [...runs].map(([category, rows]) => ({ category, rows }))
}

export const grouped = (keys: readonly string[], of: CategoryOf): readonly string[] => runsOf(keys, of).flatMap(({ rows }) => rows)

/**
 * The list with a setting put before the row that stands at `at`, the setting itself still counted among them; with no
 * place named it goes last in its category, and stays where it is if it stands there already. Put outside its category's
 * rows it takes the nearest end of them, or, carried over another category, takes its own category there
 */
export function placed (keys: readonly string[], key: string, at: number | undefined, of: CategoryOf): readonly string[] {
  const held = keys.indexOf(key)
  if (at === undefined) return held >= 0 ? keys : grouped([...keys, key], of)
  const rest = keys.filter(entry => entry !== key)
  const index = Math.min(Math.max(held >= 0 && held < at ? at - 1 : at, 0), rest.length)
  return grouped([...rest.slice(0, index), key, ...rest.slice(index)], of)
}

/** One step up (-1) or down (1): past the next row of its category, and from the end of its category's rows the whole category past the next one */
export function stepped (keys: readonly string[], key: string, by: -1 | 1, of: CategoryOf): readonly string[] {
  const at = keys.indexOf(key)
  const to = at + by
  if (at < 0 || to < 0 || to >= keys.length) return keys
  if (of(keys[to]) === of(key)) {
    const next = [...keys]
    next[at] = keys[to]
    next[to] = key
    return next
  }
  const runs = runsOf(keys, of)
  const own = runs.findIndex(({ category }) => category === of(key))
  const [run] = runs.splice(own, 1)
  runs.splice(own + by, 0, run)
  return runs.flatMap(({ rows }) => rows)
}
