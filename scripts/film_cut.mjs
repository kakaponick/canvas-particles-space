// A film without cuts in parts for several cards (src/lib/film_parts.ts), as scripts/pod_film.mjs sends them and
// scripts/parts_check.mjs holds them, and the words of space.mjs that draw them (docs/film_rules/parts.md).
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createReader } from '../mcp/film_reader.mjs'
import { startFilms } from './film_client.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const SPACE = '.claude/skills/space-scene/scripts/space.mjs'
// What a frame costs with its matter alone stepped, and drawn unseen, as shares of one drawn and encoded (RTX A4000, 24 000 particles,
// a light scene at 720p and m87 at 1080p: 0.5 and 1.2 ms walked, 2.4 and 2.2 unseen, 7.5 and 15 drawn), and the frames a card draws
// while a copy goes over. A film of other shares has parts that end apart, by no more than the walk's own seconds
const COST = { walk: 0.08, unseen: 0.3, lag: 100 }

/** The parts of `film`, a film or a reel as its JSON, for `count` cards: { parts: [{ from, to, copy }], light, frames, fps } */
export async function cutFilm (film, count) {
  const films = startFilms(ROOT)
  try {
    return await films.parts({ film, count, cost: COST })
  } finally {
    await films.close()
  }
}
/** The JSON a film's script comes to */
export async function writtenFilm (script) {
  const reader = createReader(ROOT)
  try {
    return (await reader.ask('writeFilm', script)).film
  } finally {
    reader.close()
  }
}
export const newCopies = () => crypto.randomBytes(12).toString('hex')

/** The words after `node` that walk the film of file `source` to its parts' copies; null where no part asks one */
export function walkWords (source, { parts, light }, copies) {
  const at = [...new Set(parts.map(part => part.copy).filter(copy => copy > 0))]
  return at.length > 0 ? [SPACE, 'walk', source, '--copies', copies, '--at', at.join(','), ...(light ? ['--light'] : [])] : null
}
/** and those that draw one part of it into `out` */
export const partWords = (source, out, quality, { from, to, copy }, copies) =>
  [SPACE, 'render', source, out, quality, '--part', `${from}-${to}`, ...(copy > 0 ? ['--copy', String(copy), '--copies', copies] : [])]
