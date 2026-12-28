// Plays a reel (reel.ts): a player beside the film's, which draws nothing itself. For each
// frame of the reel it has the clip that stands there draw its own frame and copies it onto one canvas, mixing two clips through a dissolve and laying black over a fade. The encoder,
// the upload in pieces, the sound and the contact sheet are the film renderer's own (film_render.ts).
import { clamp, fail } from './agent_values'
import {
  DEFAULT_SHEET_FRAMES, MAX_SHEET_FRAMES, PROGRAMS_POLL_MS, breathe, checkCancelled, createFilmPlayer, createSheet, exclusively,
  framesAt, progress, readQuality, sheetLayout, stillSecond, stillSize, type PreviewOptions, type RenderOptions
} from './film_render'
import { drawVideo, type FilmCopy, type ToldFilm } from './film_render'
import type { CopyTold } from './render_copy'
import type { BytesOut } from './state_file'
import { planReel, type ReelClip, type ReelPlan } from './reel'
import { note, type PlanNote } from './plan_notes'
import type { Scene } from './scene'
import { tilesTold, watchTiles, type TileNumbers } from './film_watch'

// Hidden frames a clip is stepped through between two breaths of the page, on its way to the first one shown
const STEPS_PER_BREATH = 120

export interface ReelOptions {
  // Never hold two scenes: every dissolve is played through black
  oneScene?: boolean
  // Whether the clips measure what crowds their words (crowded): a preview and a render tell it, the film mode does not
  measure?: boolean
  // Hears each frame of the reel a clip moves on to without showing it on its way to a later one, the clip's
  // count of frames drawn already past it, so a copy taken there (save) goes on from it (the film mode keeps
  // copies there, as it does along a film's seek)
  stepped?: (frame: number) => void
  // Settings the viewer has taken over already, whose programs each clip waits for with its own (createFilmPlayer)
  opened?: Record<string, unknown>
  // Whether the reel is still waited for, asked while a clip's player is made (createFilmPlayer)
  awaited?: () => boolean
}

// What a reel needs of a clip's player: the canvas its frames land on, and a way to draw frame `index` of the
// clip's own film or, with `show` false, only to move on to it
interface ClipPlayer {
  canvas: HTMLCanvasElement
  draw: (index: number, show: boolean, alone?: boolean) => unknown
  dispose: () => void
  // A film clip's camera turned by the viewer, and whether it has one to turn (film_render.ts)
  setLook: (yaw: number, pitch: number, zoom: number) => void
  looks: () => boolean
  zooms: () => boolean
  holds: () => boolean
  // The viewer's tilt of a phone (film_render.ts)
  setTilt: (x: number, y: number) => void
  // The least size of a subtitle's letters, in the canvas's pixels (film_render.ts)
  setSubtitleFloor: (pixels: number) => void
  // Settings the viewer took over, what of them the clip can be drawn with while the driver makes the programs the rest
  // open, and the film's own values for a panel (film_render.ts)
  prepares: (values: Record<string, unknown>) => { now: Record<string, unknown>, left: number }
  setOverrides: (values: Record<string, unknown>) => void
  filmValues: (keys: readonly string[]) => Record<string, unknown>
  // The star system its last frame left (film_render.ts)
  system: () => Scene['system']
  // What crowded a film clip's words on the frames it drew, its seconds moved on by `shift` (film_captions.ts)
  crowded: (shift: number) => string[]
  // The particles its last frame left, and the calls its contexts refused (film_render.ts)
  field: () => TileNumbers['field']
  refused: () => string[]
  // A looping film clip at its last frame draws its first next, which follows it (film_render.ts)
  wraps: () => boolean
  // A film clip's copies of itself to seek back to, and the one a looping clip's new round began from (film_render.ts)
  save: (into: FilmCopy | null) => FilmCopy | null
  load: (copy: FilmCopy) => boolean
  drop: (copy: FilmCopy) => void
  round: () => FilmCopy | null
  // The clip's player told for a render's copy, and put where such a copy stood (film_render.ts)
  tell: (out: BytesOut, light?: boolean) => CopyTold | null
  goOn: (told: ToldFilm, bytes: Uint8Array) => boolean
  // Whether the card is done with all it was handed until now, asked until it is (cardMark)
  mark: () => () => boolean
  // How many frames back from one of its own frames light as bright as a given light still shows in it, and
  // the brightest light its trails hold now (film_render.ts)
  fadeFrames: (index: number, brightest?: number) => number
  brightest: () => number | null
}

// The reel as one frame left it, for the film mode to seek back to (film_live.ts): taken only while one film
// clip is open, its player and that player's copy, and the next frame each clip's player draws
export interface ReelCopy {
  clip: number
  player: ClipPlayer
  copy: FilmCopy
  next: number[]
}

// The reel as a file of a render's copy tells it: the one clip open and its player, the next frame each clip's player draws,
// the dissolves played through black, and what crowded the words of the clips gone by
interface ToldReel {
  clip: number
  film: ToldFilm
  next: number[]
  through: boolean[]
  notes: PlanNote[]
  crowds: string[][]
}

// A scene only goes forward, so every frame before the one shown is stepped
async function makePlayer (clip: ReelClip, pixel: number, images: Record<string, string> | undefined, measure: boolean, opened: Record<string, unknown>, awaited?: () => boolean, goesOn = false): Promise<ClipPlayer> {
  const player = await createFilmPlayer(clip.plan, pixel, images, Infinity, measure, opened, awaited, goesOn)
  return { canvas: player.canvas, draw: (index, show, alone) => player.drawFrame(index, show, alone), dispose: player.dispose, field: player.field, refused: player.refused, setLook: player.setLook, looks: player.looks, zooms: player.zooms, holds: player.holds, setTilt: player.setTilt, setSubtitleFloor: player.setSubtitleFloor, prepares: player.prepares, setOverrides: player.setOverrides, filmValues: player.filmValues, system: player.system, crowded: player.crowded, wraps: player.wraps, save: player.save, load: player.load, drop: player.drop, round: player.round, tell: player.tell, goOn: player.goOn, mark: player.mark, fadeFrames: player.fadeFrames, brightest: player.brightest }
}

// The reel's player at `pixel` video pixels a film pixel. `first` is the first frame of the reel that will
// be asked for: its clip's player is made now, and its canvas gives the reel's canvas its size. `goesOn`: the reel is to go
// on from a render's copy (its goOn), whose clip is then the first made
export async function createReelPlayer (plan: ReelPlan, pixel: number, options: ReelOptions & { images?: Record<string, string> }, first: number, goesOn = false) {
  const { clips } = plan
  const notes: PlanNote[] = []
  const players: (ClipPlayer | null)[] = clips.map(() => null)
  // The next frame of its own film each clip's player draws
  const next = clips.map(() => 0)
  // The dissolves that are played through black: all of them when one scene at a time was asked for, and
  // any whose second scene could not be made
  const through = clips.map(clip => clip.transition === 'dissolve' && (options.oneScene ?? plan.oneScene))

  // The viewer's turn of the camera, given to every film clip, those opened later too
  const look = { yaw: 0, pitch: 0, zoom: 1 }
  const tilt = { x: 0, y: 0 }
  let subtitleFloor = 0
  let overrides: Record<string, unknown> = {}
  // The clip the last frame drawn was of
  let current = 0
  const open = async (index: number, resumes = false) => {
    let made = players[index]
    if (!made) {
      made = await makePlayer(clips[index], pixel, options.images, options.measure ?? true, { ...options.opened, ...overrides }, options.awaited, resumes)
      // Settings taken over while it was made may open more programs
      while (made.prepares(overrides).left > 0) await new Promise(resolve => setTimeout(resolve, PROGRAMS_POLL_MS))
      players[index] = made
    }
    made.setLook(look.yaw, look.pitch, look.zoom)
    made.setTilt(tilt.x, tilt.y)
    made.setSubtitleFloor(subtitleFloor)
    made.setOverrides(overrides)
    return made
  }
  // What crowded each clip's words, in the reel's seconds, kept as its player goes
  const crowds: string[][] = clips.map(() => [])
  const crowdOf = (index: number) => {
    const clip = clips[index]
    const found = players[index]?.crowded((clip.start - clip.fromFrame) / plan.fps)
    if (found) crowds[index] = found.map(line => `clips[${index}]: ${line}`)
  }
  const crowded = () => {
    clips.forEach((_, index) => crowdOf(index))
    return crowds.flat()
  }
  const close = (index: number) => {
    crowdOf(index)
    players[index]?.dispose()
    players[index] = null
  }
  const dispose = () => clips.forEach((_, index) => close(index))
  // The newest clip that has started by frame `frame` of the reel
  const clipAt = (frame: number) => {
    let index = 0
    while (index + 1 < clips.length && clips[index + 1].start <= frame) index++
    return index
  }

  const canvas = document.createElement('canvas')
  const size = ({ canvas: { width, height } }: ClipPlayer) => {
    canvas.width = width
    canvas.height = height
  }
  // One that goes on opens the copy's clip, which goOn names
  if (!goesOn) size(await open(clipAt(first)))
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) {
    dispose()
    fail('A 2D canvas is not available')
  }

  // A reel that is one looping film shown whole goes round as that film does: at its last frame its first is
  // drawn next by the clip's own player, which hands over to the scene that carries on from the last
  // (createFilmPlayer's wrap), instead of a new player stepping the warm-up again at the seam
  const wraps = () => plan.loops && next[0] === clips[0].count && (players[0]?.wraps() ?? false)

  // Has clip `index` draw the frame `own` of the stretch it shows, and returns its canvas
  const frameOf = async (index: number, own: number) => {
    const clip = clips[index]
    const player = await open(index)
    const frame = clip.fromFrame + own
    if (frame === 0 && index === 0 && wraps()) {
      await player.draw(0, true)
      next[0] = 1
      return player.canvas
    }
    if (frame < next[index]) fail(`Frames are drawn in order: clip ${index + 1} is past its frame ${frame}`)
    for (let hidden = next[index]; hidden < frame; hidden++) {
      player.draw(hidden, false)
      next[index] = hidden + 1
      options.stepped?.(clip.start + hidden - clip.fromFrame)
      if (hidden % STEPS_PER_BREATH === 0) {
        checkCancelled()
        await breathe()
      }
    }
    await player.draw(frame, true)
    next[index] = frame + 1
    return player.canvas
  }
  const copy = (source: HTMLCanvasElement, share = 1) => {
    ctx.globalAlpha = share
    // A tile of a contact sheet may come a pixel apart between two kinds of clip; a render never does
    if (source.width === canvas.width && source.height === canvas.height) ctx.drawImage(source, 0, 0)
    else ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    ctx.globalAlpha = 1
  }
  const darken = (share: number) => {
    if (share <= 0) return
    ctx.globalAlpha = Math.min(share, 1)
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.globalAlpha = 1
  }
  // The two halves of a way through black, `frames` long, between two clips: the frames that darken the
  // clip before, and the rest, which lift off the clip that arrives
  const split = (frames: number, shared: boolean) => shared ? Math.floor(frames / 2) : 0

  // Draws frame `frame` of the reel onto the canvas. Frames are asked for in rising order
  const drawFrame = async (frame: number) => {
    clips.forEach((clip, index) => { if (players[index] && clip.start + clip.count <= frame) close(index) })
    const index = clipAt(frame)
    current = index
    const clip = clips[index]
    const own = frame - clip.start
    const before = index > 0 ? clips[index - 1] : null

    if (before && clip.transition === 'dissolve' && own < clip.arrival) {
      const leaving = before.count - clip.arrival + own
      // The frame of the clip before, once it is drawn: a scene draws a frame once
      let old: HTMLCanvasElement | null = null
      if (!through[index]) {
        old = await frameOf(index - 1, leaving)
        try {
          await open(index)
        } catch (error) {
          // No room for a second scene beside the first: this dissolve goes through black instead
          through[index] = true
          notes.push(note('reel', `clips[${index}]`, `clips[${index}]: the second scene of its dissolve could not be made (${error instanceof Error ? error.message : String(error)}), so it is played through black`))
        }
        if (!through[index]) {
          copy(old)
          copy(await frameOf(index, own), (own + 1) / (clip.arrival + 1))
          return
        }
      }
      const half = split(clip.arrival, true)
      if (own < half) {
        copy(old ?? await frameOf(index - 1, leaving))
        darken((own + 1) / half)
      } else {
        close(index - 1)
        copy(await frameOf(index, own))
        darken(1 - (own - half + 1) / (clip.arrival - half + 1))
      }
      return
    }

    copy(await frameOf(index, own))
    // Out of black as it arrives, and into black as the next one is about to
    if (clip.transition === 'black') {
      const half = split(clip.arrival, before !== null)
      if (own < clip.arrival - half) darken(1 - (own + 1) / (clip.arrival - half + 1))
    }
    const after = clips[index + 1]
    if (after && after.transition === 'black') {
      const half = split(after.arrival, true)
      const into = own - (clip.count - half)
      if (into >= 0) darken((into + 1) / half)
    }
  }

  const setLook = (yaw: number, pitch: number, zoom = 1) => {
    look.yaw = yaw
    look.pitch = pitch
    look.zoom = zoom
    for (const player of players) player?.setLook(yaw, pitch, zoom)
  }
  const looks = () => players[current]?.looks() ?? false
  const zooms = () => players[current]?.zooms() ?? false
  const holds = () => players[current]?.holds() ?? false
  const setTilt = (x: number, y: number) => {
    tilt.x = x
    tilt.y = y
    for (const player of players) player?.setTilt(x, y)
  }
  const setSubtitleFloor = (pixels: number) => {
    subtitleFloor = pixels
    for (const player of players) player?.setSubtitleFloor(pixels)
  }
  // What of `values` every clip open can be drawn with now, and the programs still to be made for the rest
  const prepares = (values: Record<string, unknown>) => {
    let now = values
    let left = 0
    for (const player of players) {
      const its = player?.prepares(now)
      if (!its) continue
      now = its.now
      left += its.left
    }
    return { now, left }
  }
  const setOverrides = (values: Record<string, unknown>) => {
    overrides = values
    for (const player of players) player?.setOverrides(values)
  }
  // Null before a clip is open, and the panel keeps what it shows
  const filmValues = (keys: readonly string[]) => players[current]?.filmValues(keys) ?? null
  const system = () => players[current]?.system() ?? null

  // A copy of the reel as its last frame left it, while one film clip alone is open; null otherwise
  const openCount = () => players.filter(player => player !== null).length
  const save = (into: ReelCopy | null = null): ReelCopy | null => {
    const player = players[current]
    if (!player || openCount() !== 1) return null
    const copy = player.save(into && into.player === player ? into.copy : null)
    if (!copy) return null
    return { clip: current, player, copy, next: [...next] }
  }
  // Puts a copy back while its clip's player is still the one open; the players opened since are let go, and
  // open anew where a frame needs them, as they first did. False when the copy's player is gone
  const load = (copy: ReelCopy) => {
    if (players[copy.clip] !== copy.player || !copy.player.load(copy.copy)) return false
    players.forEach((player, index) => { if (player && index !== copy.clip) close(index) })
    next.splice(0, next.length, ...copy.next)
    current = copy.clip
    return true
  }
  const drop = (copy: ReelCopy) => {
    if (players[copy.clip] === copy.player) copy.player.drop(copy.copy)
  }
  // Moves on to frame `frame`, the one after the last drawn, without showing it: only within the stretch where
  // the clip of the last frame drawn plays alone, with `alone` its matter only. False anywhere else
  const step = (frame: number, alone = false) => {
    const clip = clips[current]
    const player = players[current]
    const own = frame - clip.start
    const after = clips[current + 1]
    if (!player || own < 0 || own >= clip.count || (after && frame >= after.start) || openCount() !== 1) return false
    if (current > 0 && clip.transition === 'dissolve' && own < clip.arrival) return false
    if (clip.fromFrame + own !== next[current]) return false
    player.draw(next[current], false, alone)
    next[current]++
    return true
  }
  // How many frames back from frame `frame` of the reel light (as bright as `brightest`, or the most the trails
  // hold) still shows in it, by the clip of the last frame drawn, and the brightest light that clip's trails
  // hold
  const fadeFrames = (frame: number, brightest?: number) => {
    const clip = clips[current]
    return players[current]?.fadeFrames(clip.fromFrame + frame - clip.start, brightest) ?? 0
  }
  const brightest = () => players[current]?.brightest() ?? null
  // The open clip's card asked as a film's is (cardMark); done where none is open
  const mark = () => players[current]?.mark() ?? (() => true)
  // The copy a reel of one looping film began its new round from, once
  const round = (): ReelCopy | null => {
    const player = players[0]
    const copy = player?.round()
    if (!player || !copy) return null
    const before = [...next]
    before[0] = 0
    return { clip: 0, player, copy, next: before }
  }

  // The reel told for a file as a film's player is (createFilmPlayer's tell), while one film clip alone is open
  const tell = (out: BytesOut, light = true): CopyTold | null => {
    const player = players[current]
    if (!player || openCount() !== 1) return null
    const copy = player.tell(out, light)
    if (!copy) return null
    return { told: { clip: current, film: copy.told as ToldFilm, next: [...next], through: [...through], notes: [...notes], crowds: crowds.map(each => [...each]) } satisfies ToldReel, come: copy.come }
  }
  const goOn = async (told: ToldReel, bytes: Uint8Array) => {
    const player = await open(told.clip, true)
    size(player)
    if (!player.goOn(told.film, bytes)) return false
    current = told.clip
    next.splice(0, next.length, ...told.next)
    through.splice(0, through.length, ...told.through)
    notes.push(...told.notes)
    told.crowds.forEach((each, index) => { crowds[index] = each })
    return true
  }

  const field = () => players[current]?.field() ?? null
  const refused = () => players.flatMap(player => player?.refused() ?? [])

  return { canvas, drawFrame, dispose, notes, crowded, field, refused, setLook, looks, zooms, holds, setTilt, setSubtitleFloor, prepares, setOverrides, filmValues, system, wraps, save, load, drop, tell, goOn, step, round, mark, fadeFrames, brightest }
}

// The reel's player as a render steps it: a frame no one sees is only stepped where one clip plays alone
export async function createReelDrawer (plan: ReelPlan, options: ReelOptions & { images?: Record<string, string> }, first: number, goesOn = false) {
  const player = await createReelPlayer(plan, plan.scale, options, first, goesOn)
  return { ...player, drawFrame: (frame: number, show = true, alone = false) => (!show && player.step(frame, alone)) || player.drawFrame(frame) }
}

// Draws the whole reel into an mp4
export async function renderReel (source: unknown, options: RenderOptions & ReelOptions = {}) {
  const plan = planReel(source)
  readQuality(options)

  return exclusively(plan.frames, async () => {
    const parts = plan.clips.map((clip, index) => ({ name: clip.name, from: clip.start, to: plan.clips[index + 1]?.start ?? plan.frames }))
    const { blob, player, summary } = await drawVideo(plan, parts, options, (goesOn, first) => createReelDrawer(plan, options, first, goesOn))
    return { blob, summary: { ...summary, clips: plan.clips.length, notes: [...plan.notes, ...player.notes], crowded: player.crowded() } }
  })
}

// Draws frames of the reel side by side on one picture. With no seconds asked for it is the reel's
// storyboard, a frame from the middle of each clip with its name; every frame is the one the render makes.
// A still is one frame with nothing on it (`stillSecond`)
export async function previewReel (source: unknown, options: PreviewOptions & ReelOptions = {}) {
  const plan = planReel(source)
  const count = clamp(Math.round(options.frames ?? DEFAULT_SHEET_FRAMES), 1, MAX_SHEET_FRAMES)
  const still = stillSecond(options)
  const at = still ?? (Array.isArray(options.at) && options.at.length > 0 ? options.at : null)
  const board = at === null && options.frames === undefined && plan.clips.length > 1
  const wanted = at
    ? at.slice(0, MAX_SHEET_FRAMES).map(Number)
    : board
      ? plan.clips.slice(0, MAX_SHEET_FRAMES).map(clip => (clip.start + clip.count / 2) / plan.fps)
      : Array.from({ length: count }, (_, index) => (index + 0.5) / count * plan.duration)
  const indices = framesAt(wanted, plan.fps, plan.frames)
  const { columns, rows, tileWidth } = still
    ? { columns: 1, rows: 1, tileWidth: plan.width * plan.scale }
    : sheetLayout(indices.length, plan.width / plan.height, plan.width * plan.scale)
  const last = indices[indices.length - 1]

  return exclusively(last + 1, async () => {
    const player = await createReelPlayer(plan, tileWidth / plan.width, options, indices[0])
    try {
      const size = still ? stillSize(options, player.canvas.width, player.canvas.height) : player.canvas
      const sheet = createSheet(size.width, size.height, columns, rows, still !== null)
      const tellTile = watchTiles(player.canvas, player.refused)
      const tiles: TileNumbers[] = []
      progress.phase = 'rendering'
      for (let slot = 0; slot < indices.length; slot++) {
        checkCancelled()
        const frame = indices[slot]
        await player.drawFrame(frame)
        const second = frame / plan.fps
        // On a storyboard a frame is the middle of a clip, and carries that clip's name
        const owner = board ? plan.clips.find(clip => framesAt([(clip.start + clip.count / 2) / plan.fps], plan.fps, plan.frames)[0] === frame) : undefined
        sheet.place(slot, player.canvas, `${second.toFixed(1)}s${owner ? '  ' + owner.name : ''}`)
        tiles.push(tellTile(frame, second, player.field()).tile)
        progress.frame = frame + 1
        await breathe()
      }
      return {
        ...sheet.finish(),
        times: indices.map(index => Number((index / plan.fps).toFixed(2))),
        columns,
        film: { duration: plan.duration, fps: plan.fps, frames: plan.frames, width: plan.width * plan.scale, height: plan.height * plan.scale },
        timeline: plan.timeline,
        notes: [...plan.notes, ...player.notes],
        // Words crowded on the frames drawn, by each clip's own check
        crowded: player.crowded(),
        tiles,
        picture: tilesTold(tiles)
      }
    } finally {
      player.dispose()
    }
  })
}
