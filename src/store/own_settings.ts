// While the scene shows the preset in use beside the viewer's settings (compare of setting_history.ts) the
// store holds the preset's. Whatever reads the store to keep it or pass it on (a preset saved, a link, a
// file) asks for the viewer's own first, which ends the comparison. A module of its own, which imports
// nothing: the stores that ask stand under the history that answers
let ender: (() => void) | null = null

/** Names what ends a comparison (setting_history.ts, once) */
export function endsComparisonWith (end: () => void) {
  ender = end
}

/** The viewer's own settings are the store's again, where a comparison had put a preset's there */
export function ownSettings () {
  ender?.()
}
