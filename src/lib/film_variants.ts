// One film drawn several times over with a few of its settings changed, on one sheet: the sweep that picks a value.
// Every variant is a film of its own (its warm-up, its field grown from the film's seed), so a look that grows is
// grown for each, where a track that steps a knob would grow one step's field out of the last.
import { breathe, checkCancelled, createFilmPlayer, createSheet, exclusively, framesAt, progress, sheetLayout, MAX_SHEET_FRAMES, type PreviewOptions } from './film_render'
import { fail } from './agent_values'
import { isObject, planFilm } from './film'
import { tilesTold, watchTiles, type TileCells, type TileNumbers } from './film_watch'
import { noteIn, type PlanNote } from './plan_notes'

export const MAX_VARIANTS = 12
const FRAMES_PER_BREATH = 24
// What a variant changes beside the film's settings: where they start from, and the field's seed
const FILM_KEYS = ['preset', 'seed']

export interface VariantsOptions { variants?: unknown }

// A variant's name on the sheet and in its lines: what it changes
const nameOf = (patch: Record<string, unknown>) => {
  const words = Object.entries(patch).map(([key, value]) => `${key} ${typeof value === 'string' ? value : JSON.stringify(value)}`)
  return words.length > 0 ? words.join(', ') : 'as written'
}

function readVariants (film: unknown, variants: unknown) {
  if (!Array.isArray(variants) || variants.length < 2 || variants.length > MAX_VARIANTS) {
    fail(`variants takes 2 to ${MAX_VARIANTS} objects, each the settings one variant changes: [{ "gravityInertia": 0 }, { "gravityInertia": 0.9 }]`)
  }
  if (!isObject(film)) fail('A film is an object: { duration, fps, size, settings, tracks, captions }. See film.guide()')
  const tracks = isObject(film.tracks) ? film.tracks : {}
  const problems: string[] = []
  const read = variants.flatMap((patch: unknown, index) => {
    try {
      if (!isObject(patch)) return fail('a variant is an object of settings')
      const moved = Object.keys(patch).filter(key => key in tracks)
      if (moved.length > 0) fail(`the film moves ${moved.join(', ')} along a track, which wins over a setting: take the track out of the film first`)
      const own = Object.fromEntries(Object.entries(patch).filter(([key]) => FILM_KEYS.includes(key)))
      const settings = Object.fromEntries(Object.entries(patch).filter(([key]) => !FILM_KEYS.includes(key)))
      return [{ name: nameOf(patch), plan: planFilm({ ...film, ...own, settings: { ...(isObject(film.settings) ? film.settings : {}), ...settings } }) }]
    } catch (error) {
      problems.push(`variants[${index}]: ${error instanceof Error ? error.message : String(error)}`)
      return []
    }
  })
  if (problems.length > 0) fail(problems.join('\n'))
  return read
}

// Draws the film once for each variant, a row of the sheet to a variant where several seconds are asked for (`at`;
// the film's middle when left out)
export async function previewVariants (film: unknown, variants: unknown, options: PreviewOptions) {
  if (options.still) fail('A still is one frame of one film; leave out "still" to draw variants')
  const read = readVariants(film, variants)
  const { plan: frame } = read[0]
  const wanted = Array.isArray(options.at) && options.at.length > 0 ? options.at.map(Number) : [frame.duration / 2]
  const indices = framesAt(wanted, frame.fps, frame.frames)
  const count = read.length * indices.length
  if (count > MAX_SHEET_FRAMES) fail(`${read.length} variants at ${indices.length} seconds are ${count} frames; a sheet holds ${MAX_SHEET_FRAMES}`)
  const { columns, rows, tileWidth } = sheetLayout(count, frame.width / frame.height, frame.width * frame.scale, indices.length > 1 ? indices.length : undefined)
  const last = indices[indices.length - 1]

  return exclusively((last + 1) * read.length, async () => {
    let sheet: ReturnType<typeof createSheet> | null = null
    const tiles: TileNumbers[] = []
    const names: string[] = []
    const crowded: string[] = []
    // The first variant's frames, which the others are told against
    const firsts: TileCells[] = []
    for (const [row, { name, plan }] of read.entries()) {
      const player = await createFilmPlayer(plan, tileWidth / plan.width, options.images, last)
      try {
        const tile = player.canvas
        sheet ??= createSheet(tile.width, tile.height, columns, rows)
        const tellTile = watchTiles(tile, player.refused)
        progress.phase = 'rendering'
        let slot = 0
        for (let index = 0; index <= last; index++) {
          checkCancelled()
          const shown = index === indices[slot]
          player.drawFrame(index, shown)
          if (shown) {
            const second = index / plan.fps
            const { tile: numbers, cells } = tellTile(index, second, player.field(), firsts[slot])
            if (row === 0) firsts.push(cells)
            tiles.push(row === 0 ? { ...numbers, changed: null } : numbers)
            names.push(name)
            sheet.place(row * indices.length + slot, tile, `${name}${indices.length > 1 ? `  ${second.toFixed(1)}s` : ''}`)
            slot++
          }
          progress.frame = row * (last + 1) + index + 1
          if (index % FRAMES_PER_BREATH === 0) await breathe()
        }
        crowded.push(...player.crowded().map(line => `${name}: ${line}`))
      } finally {
        player.dispose()
      }
    }
    if (!sheet) return fail('No variant was drawn')
    return {
      ...sheet.finish(),
      times: indices.map(index => Number((index / frame.fps).toFixed(2))),
      columns,
      film: { duration: frame.duration, fps: frame.fps, frames: frame.frames, width: frame.width * frame.scale, height: frame.height * frame.scale },
      variants: read.map(({ name }) => name),
      timeline: frame.timeline,
      notes: notesOf(read),
      crowded,
      tiles,
      picture: tilesTold(tiles, names)
    }
  })
}

// What every variant's plan says is said once, and the rest under the variant it is of
function notesOf (read: { name: string, plan: { notes: PlanNote[] } }[]) {
  const everywhere = (told: PlanNote) => read.every(({ plan }) => plan.notes.some(other => other.message === told.message))
  return read.flatMap(({ name, plan }, index) => plan.notes.flatMap(told =>
    everywhere(told) ? (index === 0 ? [told] : []) : [noteIn(name, told)]))
}
