// The narration's words cut into subtitles: pieces of a line a viewer takes in at a glance, a few lines of a
// few dozen letters at most, broken where speech breaks (a sentence's end, a comma, a pause) and never after a
// word that leans on the next one. A film's subtitles (planSubtitles in film.ts) and the SRT and VTT the
// narration's script writes (scripts/voice.mjs) are both cut here, so the two break a line at the same words.
// It imports nothing and uses only types Node strips, so voice.mjs imports this very file.

// A word as it is said: its text as the line writes it, and the seconds it starts and ends at
export interface SpokenWord {
  text: string
  start: number
  end: number
}

// A subtitle: its lines as they are shown, the words it holds, and the seconds it is on the screen
export interface SubtitleChunk {
  lines: string[]
  words: SpokenWord[]
  from: number
  to: number
}

export interface ChunkRoom {
  // Letters a line may hold, and lines a subtitle may take
  chars: number
  lines: number
}

// How a subtitle meets the voice: it comes this much before its first word, stays this much after its last
// one when silence follows, bridges a silence shorter than `bridge` to the next one so the words do not
// blink off and on, and stays on at least `least` seconds while the next one leaves room
export interface ChunkTiming {
  lead: number
  hold: number
  bridge: number
  least: number
}

export const CHUNK_TIMING: ChunkTiming = { lead: 0.1, hold: 0.5, bridge: 0.8, least: 0.8 }
// The room the platforms' own subtitles keep to: two lines of 42 letters (the broadcasters' rule)
export const PLATFORM_ROOM: ChunkRoom = { chars: 42, lines: 2 }

// Signs that close a sentence or a clause, with the quotes and brackets that may follow them
const SENTENCE_END = /[.!?…]["'»”’)\]]*$/
const CLAUSE_END = /[,;:]["'»”’)\]]*$|^[—–-]$/
// Words a subtitle or a line should not end on, since they lean on the word after them (prepositions,
// conjunctions, articles, a negation, a word of degree: "так | сильно"), unless a sign closes them ("Это так."),
// and words it should not start with, since they lean on the one before
const LEANS_ON_NEXT = new Set([
  'a', 'an', 'the', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'with', 'from', 'into', 'onto', 'and', 'or', 'but', 'nor', 'as',
  'if', 'that', 'than', 'not', 'no', 'my', 'your', 'our', 'their', 'his', 'her', 'its', 'this', 'these', 'those',
  'so', 'very', 'too', 'such', 'more', 'most', 'less',
  'в', 'во', 'на', 'и', 'а', 'но', 'или', 'к', 'ко', 'с', 'со', 'у', 'о', 'об', 'обо', 'от', 'до', 'по', 'за', 'из', 'изо',
  'при', 'для', 'без', 'над', 'под', 'про', 'через', 'не', 'ни', 'что', 'чтобы', 'как', 'если', 'когда', 'где', 'мой',
  'твой', 'свой', 'наш', 'ваш', 'моя', 'твоя', 'своя', 'мою', 'твою', 'свою', 'это', 'этот', 'эта', 'эти',
  'так', 'такой', 'такая', 'такое', 'такие', 'очень', 'слишком', 'совсем', 'самый', 'самая', 'самое', 'самые', 'более', 'менее'
])
const LEANS_ON_LAST = new Set(['же', 'ж', 'бы', 'б', 'ли', 'ль', 'то'])
// A word a sign of a sentence's or a clause's end closes leans on nothing after it
const CLOSED = /[.!?…,;:]["'»”’)\]]*$/
const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}'-]+/gu, '')
const width = (words: SpokenWord[], from: number, to: number) => {
  let letters = to - from - 1
  for (let at = from; at < to; at++) letters += Array.from(words[at].text).length
  return letters
}

// What a break after word `at` costs: nothing at a sentence's end or the line's end, little at a clause's end
// or in a pause of the voice, much after a word that leans on the next one or before one that leans back
function breakCost (words: SpokenWord[], at: number) {
  if (at === words.length - 1) return 0
  const word = words[at].text
  const next = words[at + 1]
  let cost = SENTENCE_END.test(word) ? 0 : CLAUSE_END.test(word) ? 1 : 3
  const pause = next.start - words[at].end
  if (pause > 0.25) cost = Math.max(0, cost - Math.min(1.5, (pause - 0.25) * 4))
  if (LEANS_ON_NEXT.has(bare(word)) && !CLOSED.test(word)) cost += 4
  if (LEANS_ON_LAST.has(bare(next.text)) || /^[,.;:!?…)]/.test(next.text)) cost += 4
  return cost
}

// The lines a run of words is shown in: one when it fits, else the break that evens the lines out at the
// cheapest place. Null when it cannot fit the room (one word wider than a line still goes alone)
function layLines (words: SpokenWord[], from: number, to: number, room: ChunkRoom): number[] | null {
  if (width(words, from, to) <= room.chars || to - from === 1) return [from]
  if (room.lines < 2) return null
  let best: number[] | null = null
  let bestCost = Infinity
  // Each place a first line may end at, the rest laid the same way in one line fewer
  for (let cut = from + 1; cut < to; cut++) {
    const first = width(words, from, cut)
    if (first > room.chars && cut - from > 1) break
    const rest = layLines(words, cut, to, { chars: room.chars, lines: room.lines - 1 })
    if (!rest) continue
    const lengths = [first, ...rest.map((start, index) => width(words, start, rest[index + 1] ?? to))]
    const spread = Math.max(...lengths) - Math.min(...lengths)
    const cost = spread / room.chars * 4 + breakCost(words, cut - 1) * 1.5
    if (cost < bestCost) {
      bestCost = cost
      best = [from, ...rest]
    }
  }
  return best
}

/**
 * Cuts one spoken line into subtitles that fit the room, choosing the breaks that cost least over the whole
 * line: a subtitle that ends mid-thought, one too short to read or too long to hold still, and each subtitle
 * itself all cost something. Times are left to `timeChunks`.
 */
export function chunkSpeech (words: SpokenWord[], room: ChunkRoom): SubtitleChunk[] {
  const count = words.length
  if (count === 0) return []
  const best = new Float64Array(count + 1).fill(Infinity)
  const from = new Int32Array(count + 1).fill(-1)
  const laid: (number[] | null)[] = new Array(count + 1).fill(null)
  best[0] = 0
  for (let end = 1; end <= count; end++) {
    for (let start = end - 1; start >= 0; start--) {
      if (best[start] === Infinity) continue
      const lines = layLines(words, start, end, room)
      // A longer run fits no better
      if (!lines) break
      const seconds = words[end - 1].end - words[start].start
      const whole = start === 0 && end === count
      let cost = 2 + breakCost(words, end - 1) * 2
      if (!whole && seconds < 0.9) cost += (0.9 - seconds) * 5
      if (seconds > 5) cost += (seconds - 5) * 2
      if (end - start < 3 && !whole && !SENTENCE_END.test(words[end - 1].text)) cost += 1.5
      if (best[start] + cost < best[end]) {
        best[end] = best[start] + cost
        from[end] = start
        laid[end] = lines
      }
    }
  }
  const chunks: SubtitleChunk[] = []
  for (let end = count; end > 0; end = from[end]) {
    const start = from[end]
    const lines = laid[end] ?? [start]
    chunks.unshift({
      lines: lines.map((first, index) => words.slice(first, lines[index + 1] ?? end).map(word => word.text).join(' ')),
      words: words.slice(start, end),
      from: words[start].start,
      to: words[end - 1].end
    })
  }
  return chunks
}

/**
 * Sets when each of a film's subtitles is on the screen, in the order they are said: a little before its
 * first word, until the next one when the silence between them is short, else a little after its last word,
 * and never over the next one.
 */
export function timeChunks (chunks: SubtitleChunk[], timing: ChunkTiming = CHUNK_TIMING): SubtitleChunk[] {
  const sorted = [...chunks].sort((a, b) => a.words[0].start - b.words[0].start)
  let before = -Infinity
  sorted.forEach((chunk, index) => {
    const first = chunk.words[0].start
    const last = chunk.words[chunk.words.length - 1].end
    const next = sorted[index + 1]
    const nextFrom = next ? Math.max(next.words[0].start - timing.lead, last) : Infinity
    chunk.from = Math.max(0, before, first - timing.lead)
    chunk.to = nextFrom - last < timing.bridge ? nextFrom : Math.min(nextFrom, Math.max(last + timing.hold, chunk.from + timing.least))
    if (chunk.to <= chunk.from) chunk.to = chunk.from + 0.04
    before = chunk.to
  })
  return sorted
}

// A second as subtitle files write it: hours, minutes, seconds and milliseconds, the last after a comma in SRT
// and a point in VTT
function clock (seconds: number, point: string) {
  const total = Math.max(0, Math.round(seconds * 1000))
  const pad = (value: number, digits: number) => String(value).padStart(digits, '0')
  return `${pad(Math.floor(total / 3600000), 2)}:${pad(Math.floor(total / 60000) % 60, 2)}:${pad(Math.floor(total / 1000) % 60, 2)}${point}${pad(total % 1000, 3)}`
}

// The subtitles as an SubRip file, which every platform takes
export const writeSrt = (chunks: SubtitleChunk[]) =>
  chunks.map((chunk, index) => `${index + 1}\n${clock(chunk.from, ',')} --> ${clock(chunk.to, ',')}\n${chunk.lines.join('\n')}\n`).join('\n')

// The subtitles as a WebVTT file, the web's own, whose cue text reads &, < and > as its own marks
const vttText = (line: string) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const writeVtt = (chunks: SubtitleChunk[]) =>
  'WEBVTT\n\n' + chunks.map(chunk => `${clock(chunk.from, '.')} --> ${clock(chunk.to, '.')}\n${chunk.lines.map(vttText).join('\n')}\n`).join('\n')
