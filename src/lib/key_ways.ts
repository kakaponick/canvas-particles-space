// How a way to do a thing is written, for the card of controls and the film player's list of keys: what is held down is
// joined to what it is held for by a plus, and keys any of which does it are parted by a slash. A way is a row of names:
// '…' between two keys stands for the ones between, and a word in parentheses is a gesture, said as it is ('(drag)')

export interface WayPart {
  // A key's cap; a gesture's words; or what joins the part before to the one after
  kind: 'key' | 'words' | 'join'
  text: string
}

/** Whether the keyboard is a Mac's, whose keys do the same under other names */
export const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
const HELD = new Set(['Shift', 'Ctrl', 'Alt'])
const MAC_NAMES: Readonly<Record<string, string>> = { Ctrl: 'Cmd', Alt: 'Option' }

const partOf = (name: string, mac: boolean): WayPart => name === '…'
  ? { kind: 'join', text: name }
  : name.startsWith('(') ? { kind: 'words', text: name.slice(1, -1) } : { kind: 'key', text: mac ? MAC_NAMES[name] ?? name : name }

/** The parts of a way as they are drawn */
export function wayParts (way: readonly string[], mac = MAC): WayPart[] {
  return way.flatMap((name, index) => {
    const before = way[index - 1]
    const part = partOf(name, mac)
    if (before === undefined || before === '…' || name === '…') return [part]
    return [{ kind: 'join', text: HELD.has(before) ? '+' : '/' }, part]
  })
}

/** Who is told a way, and what they have in sight: a finger has no keys, and finds the button for it */
export interface Hand {
  touch: boolean
  // The bar has room for no Undo, and keeps it in its last menu
  narrow: boolean
  // The page's bar is on show; or a film with its timeline, which has an Undo of its own where the bar has none; or a film alone in full screen
  over: 'scene' | 'timeline' | 'film'
}

/** What takes the last step back, as the subject of "brings it back" */
export function undoWay ({ touch, narrow, over }: Hand, mac = MAC) {
  if (!touch) return sayWay(['Ctrl', 'Z'], mac)
  if (over === 'film') return 'Undo out of full screen'
  return narrow && over === 'scene' ? 'Undo in the \u2026 menu' : 'Undo'
}

/** A way as it is said aloud */
export function sayWay (way: readonly string[], mac = MAC) {
  const parts = wayParts(way, mac)
  const last = parts.map(part => part.text).lastIndexOf('/')
  return parts.map(({ kind, text }, index) => {
    if (kind !== 'join' || text === '+') return text
    return text === '…' ? ' to ' : index === last ? ' or ' : ', '
  }).join('')
}

/** A letter typed alone, which an open menu takes for its items */
export const isLetter = ({ key, ctrlKey, altKey, metaKey }: { key: string, ctrlKey: boolean, altKey: boolean, metaKey: boolean }) => /^\p{L}$/u.test(key) && !ctrlKey && !altKey && !metaKey
