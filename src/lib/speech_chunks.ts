// The narration's words cut into subtitles: a few short lines a viewer takes in at a glance, broken where speech breaks
// (a sentence's end, a comma, a pause), seldom after a word that leans on the next.
// - A film's subtitles (planSubtitles in film.ts) and the narration script's SRT and VTT (scripts/voice.mjs) are both
//   cut here, so both break at the same words.
// - It imports nothing and uses only types Node strips, so voice.mjs imports this very file.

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

// How a subtitle meets the voice: lead, before its first word; hold, after its last when silence follows; bridge, a
// shorter silence to the next is bridged so the words do not blink; least, seconds on screen at least, while the next
// leaves room
export interface ChunkTiming {
  lead: number
  hold: number
  bridge: number
  least: number
}

export const CHUNK_TIMING: ChunkTiming = { lead: 0.1, hold: 0.5, bridge: 0.8, least: 0.8 }
// The room the platforms' own subtitles keep to: two lines of 42 letters (the broadcasters' rule)
export const PLATFORM_ROOM: ChunkRoom = { chars: 42, lines: 2 }

const SENTENCE_END = /[.!?…]["'»”’)\]]*$/
const CLAUSE_END = /[,;:]["'»”’)\]]*$|^[—–-]$/
// Words not to end a subtitle or a line on, since they lean on the next (prepositions, conjunctions, articles, a
// negation, a word of degree: "так | сильно"), unless a sign closes them ("Это так."); and words not to start one with,
// since they lean on the previous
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
const CLOSED = /[.!?…,;:]["'»”’)\]]*$/
const bare = (word: string) => word.toLowerCase().replace(/[^\p{L}\p{N}'-]+/gu, '')
const width = (words: SpokenWord[], from: number, to: number) => {
  let letters = to - from - 1
  for (let at = from; at < to; at++) letters += Array.from(words[at].text).length
  return letters
}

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

// A run of words' lines, as their first words' indices: one when it fits, else the cheapest break that evens them. Null
// when it cannot fit the room (one word wider than a line still goes alone)
function layLines (words: SpokenWord[], from: number, to: number, room: ChunkRoom): number[] | null {
  if (width(words, from, to) <= room.chars || to - from === 1) return [from]
  if (room.lines < 2) return null
  let best: number[] | null = null
  let bestCost = Infinity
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
 * Cuts one spoken line into subtitles that fit the room, at the least cost over the whole line: ending mid-thought, too
 * short to read, too long to hold still, and each subtitle itself all cost. Times are left to `timeChunks`.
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

/** Sets when each subtitle is on the screen, by ChunkTiming, in the order said, never over the next one. */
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

// Time as subtitle files write it: milliseconds after a comma in SRT, a point in VTT
function clock (seconds: number, point: string) {
  const total = Math.max(0, Math.round(seconds * 1000))
  const pad = (value: number, digits: number) => String(value).padStart(digits, '0')
  return `${pad(Math.floor(total / 3600000), 2)}:${pad(Math.floor(total / 60000) % 60, 2)}:${pad(Math.floor(total / 1000) % 60, 2)}${point}${pad(total % 1000, 3)}`
}

// SubRip, which every platform takes
export const writeSrt = (chunks: SubtitleChunk[]) =>
  chunks.map((chunk, index) => `${index + 1}\n${clock(chunk.from, ',')} --> ${clock(chunk.to, ',')}\n${chunk.lines.join('\n')}\n`).join('\n')

// WebVTT, whose cue text reads &, < and > as marks of its own
const vttText = (line: string) => line.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const writeVtt = (chunks: SubtitleChunk[]) =>
  'WEBVTT\n\n' + chunks.map(chunk => `${clock(chunk.from, '.')} --> ${clock(chunk.to, '.')}\n${chunk.lines.map(vttText).join('\n')}\n`).join('\n')
