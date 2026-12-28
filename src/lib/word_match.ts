// How well a thing answers what a hand types to find it: the deck's palette (deck/bar.tsx) and the field a film's
// timeline takes a lane from (film_timeline.tsx) look through their lists by it.

// Whether two words are one slip of the hand apart: a letter missed, added, mistyped or swapped with its
// neighbour
function oneSlip (a: string, b: string) {
  // The first letter is the one a hand gets right
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

// How well a text answers one word of what was typed: its start best, a word's start next, inside one after
// that, and last a word of five letters or more one slip away from the start of one of its words (a shorter
// one is a slip away from too much); -1 where it does not
function fit (text: string, word: string) {
  const at = text.indexOf(word)
  if (at >= 0) return at === 0 ? 0 : text[at - 1] === ' ' ? 1 : 2
  if (word.length < 5) return -1
  for (const part of text.split(' ')) {
    for (const length of [word.length - 1, word.length, word.length + 1]) {
      if (length <= part.length && oneSlip(part.slice(0, length), word)) return 3
    }
  }
  return -1
}

// The words that join the others and find nothing themselves: what lacks one still answers, unless nothing else is typed
const JOINING = new Set(['of', 'the', 'a', 'an'])
// What lacking one costs: more than any way of holding it in the name, so Flow A stays before Flow B for "flow a"
const JOINING_LACKED = 4

// What was typed, as it is compared
interface Typed {
  words: readonly string[]
  whole: string
  // The whole of it without the joining words
  told: string
  // Whether a word may be lacking
  spare: (word: string) => boolean
}

function readTyped (query: string): Typed | null {
  const whole = query.trim().toLowerCase().replace(/\s+/g, ' ')
  if (whole === '') return null
  const words = whole.split(' ')
  const telling = words.filter(word => !JOINING.has(word))
  return telling.length === 0
    ? { words, whole, told: whole, spare: () => false }
    : { words, whole, told: telling.join(' '), spare: word => JOINING.has(word) }
}

// A name against every word typed: the sum of how each fits; null where a word fits neither the name nor the texts
// round it. The less, the better
function scoreOf ({ words, spare }: Typed, name: string, around: string, far: string) {
  let score = 0
  for (const word of words) {
    const inName = fit(name, word)
    if (inName >= 0) score += inName
    else if (spare(word)) score += JOINING_LACKED
    // Where it lives answers too, a slip of the hand forgiven there as in its name
    else if (around !== '' && fit(around, word) >= 0) score += fit(around, word) === 3 ? 5 : 4
    else if (far !== '' && far.includes(word)) score += 6
    else return null
  }
  return score
}

// What a thing gains where the whole of what was typed is its full name, and where it is a short name or another word
// for it, or any of its names but for the joining words: many things share a short name, and there the lean says which
// of them comes first
const NAMED_WHOLE = 3
const CALLED_WHOLE = 0.2

// A text as it is compared: small letters, ё as the е most hands type for it, a letter and its mark as one
const plain = (text: string) => text.normalize('NFC').toLowerCase().replace(/ё/g, 'е')

/** Whether every word typed stands somewhere in these texts, in any order: for a list that stays in its own order and is only made shorter. True for no word */
export function holdsWords (typed: string, texts: readonly string[]) {
  const held = plain(texts.join('\n'))
  return plain(typed).split(/\s+/).every(word => held.includes(word))
}

/** A thing to be found: its names, the full one first (the best of them answers), what else it is called, where it lives, and what is said of it */
export interface Sought<T> {
  item: T
  names: readonly string[]
  // Other words for it, small letters: typed whole each answers as a short name does. `around` holds them too, for one
  // typed in part
  also?: readonly string[]
  around?: string
  far?: string
  // Added to its score: under 1, it only parts those that answer alike
  lean?: number
}

/** The things that answer every word typed, the best first; of two alike the one of the shorter name. None for no word */
export function rankByWords<T> (query: string, rows: Iterable<Sought<T>>): T[] {
  const typed = readTyped(query)
  if (!typed) return []
  const isWhole = (text: string) => text === typed.whole || text === typed.told
  const scored: { item: T, score: number }[] = []
  for (const { item, names, also, around = '', far = '', lean = 0 } of rows) {
    const near = around.toLowerCase()
    const said = far.toLowerCase()
    let best = also?.some(isWhole) ? -CALLED_WHOLE : Infinity
    for (let at = 0; at < names.length; at++) {
      // A short name that is the full one again
      if (at > 0 && names[at] === names[0]) continue
      const name = names[at].toLowerCase()
      const score = scoreOf(typed, name, near, said)
      if (score !== null) best = Math.min(best, score - (at === 0 && name === typed.whole ? NAMED_WHOLE : isWhole(name) ? CALLED_WHOLE : 0))
    }
    if (best < Infinity) scored.push({ item, score: best + lean + names[0].length / 100 })
  }
  return scored.sort((a, b) => a.score - b.score).map(entry => entry.item)
}
