// While the scene shows the preset in use beside the viewer's settings (compare of setting_history.ts) the store holds
// the preset's. Whatever reads the store to keep it or pass it on (a preset saved, a link, a file) asks for the
// viewer's own first, which ends the comparison. Imports nothing: the stores that ask stand under the history that
// answers
let ender: (() => void) | null = null

/** Names what ends a comparison (setting_history.ts, once) */
export function endsComparisonWith (end: () => void) {
  ender = end
}

/** Ends a comparison: the store holds the viewer's own settings again */
export function ownSettings () {
  ender?.()
}
