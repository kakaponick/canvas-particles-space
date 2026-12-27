// Plays a film in the page's own scene: each frame writes its tracks into the scene's settings and draws its graphics,
// captions and fade over it, and the camera can still be turned. The film's own frame, size and pace are the film
// mode's (film_live.ts); here captions stand in shares of the page. Opened by window.space.film.live, or ?live=<film>
// in the address, which starts that library film again after every reload.
import { applyTracks, filmFade, filmPictures, filmShapes, planFilm, type FilmPlan } from './film'
import { writeFilm } from './film_script'
import { libraryPicture, libraryText, resolveLibraryFilm } from './film_library'
import { drawCaptions, loadCaptionFonts } from './film_captions'
import { drawGraphics, drawnLive, loadGraphicImages, type FilmImages } from './film_graphics'
import { FILMED_KEYS, NO_CURSOR, SETTING_KEYS, SLIDERS, clamp, fail, parseSettings, type Patch } from './agent_values'
import { createCameraRates } from './camera_motion'
import { layCameraPace } from './film_play'
import { openingControl } from './opening'
import { sceneHooks } from './scene_hooks'
import type { Scene } from './scene'
import { useParticleStore } from '../store/particle_store'
import { useFilmStore } from '../store/film_store'

export interface SceneFilmOptions {
  // The film's second to start from
  from?: number
  // Default true
  loop?: boolean
  // What a script reads as input (a voice's seconds), as for film.check
  input?: unknown
}

const LIVE_PARAM = 'live'

interface Playing {
  plan: FilmPlan
  // The plan with the page's width and height, set in place each frame: no object made per frame
  view: FilmPlan
  images: FilmImages
  // Keys written each frame; the rest, once at every start
  moving: string[]
  loop: boolean
  // performance.now() at the film's second 0
  zero: number
  second: number
  ended: boolean
  overlay: HTMLCanvasElement
  // CSS pixels, as last drawn
  width: number
  height: number
  // The scene's settings before the film, put back by stop
  before: Patch
}

let playing: Playing | null = null
const pace = createCameraRates()

function settingsOf (plan: FilmPlan, keys: readonly string[]): Patch {
  const settings = plan.settings as unknown as Patch
  const patch: Patch = {}
  for (const key of keys) if (key in settings) patch[key] = settings[key]
  return patch
}

function write (patch: Patch) {
  const { next } = parseSettings(patch, SETTING_KEYS)
  // Clamped to the slider's range, not snapped to its step: the step is for a hand, and a track moves as smoothly as in
  // the render
  for (const [key, value] of Object.entries(patch)) {
    const slider = SLIDERS[key]
    if (slider && typeof value === 'number') next[key] = clamp(value, slider.min, slider.max)
  }
  useParticleStore.setState(next)
}

function startAt (state: Playing, second: number) {
  applyTracks(state.plan, second, state.width, state.height)
  write({ ...settingsOf(state.plan, FILMED_KEYS), ...NO_CURSOR })
  state.zero = performance.now() - second * 1000
  state.second = second
  state.ended = false
}

// Runs before the scene reads its settings
function before () {
  const state = playing
  if (!state || state.ended) return
  let second = (performance.now() - state.zero) / 1000
  if (second > state.plan.duration) {
    if (!state.loop) {
      state.ended = true
      return
    }
    startAt(state, 0)
    second = 0
  }
  state.second = second
  applyTracks(state.plan, second, state.width, state.height)
  write(settingsOf(state.plan, state.moving))
  // (the page's scene runs at its own pace)
  layCameraPace(pace, state.plan, second, 1)
  sceneHooks.cameraPace = pace
}

// Runs once the frame is drawn
function after (scene: Scene) {
  const state = playing
  if (!state) return
  const { overlay, plan, view } = state
  state.width = scene.width
  state.height = scene.height
  const ratio = scene.pixelRatio
  const width = Math.round(scene.width * ratio)
  const height = Math.round(scene.height * ratio)
  if (overlay.width !== width || overlay.height !== height) {
    overlay.width = width
    overlay.height = height
  }
  const ctx = overlay.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, width, height)
  view.width = scene.width
  view.height = scene.height
  const dark = plan.fade ? filmFade(plan, state.second) : 0
  if (dark > 0) {
    ctx.globalAlpha = dark
    ctx.fillStyle = '#000000'
    ctx.fillRect(0, 0, width, height)
    ctx.globalAlpha = 1
  }
  drawGraphics(ctx, view, state.second, scene.frame.composite, ratio, state.images, scene.frame.grid, null, null, scene.frame.marks)
  if (plan.captions.length > 0) drawCaptions(ctx, view, state.second, scene.frame.composite, ratio, scene.frame.grid, null, scene.frame.marks, false)
}

function makeOverlay () {
  const overlay = document.createElement('canvas')
  overlay.setAttribute('aria-hidden', 'true')
  overlay.dataset.filmInScene = ''
  // Over the scene's canvas, under the toolbar and the panels
  Object.assign(overlay.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '1' })
  document.body.append(overlay)
  return overlay
}

// `source`: a film (an object, or its JSON or script as a string) or a library film's name
export async function playInScene (source: unknown, options: SceneFilmOptions = {}) {
  let film = source
  const path = typeof source === 'string' ? resolveLibraryFilm(source.trim()) : null
  if (path !== null) {
    const text = await libraryText(path)
    film = text !== null && path.endsWith('.json') ? JSON.parse(text) : text
  }
  if (typeof film === 'string') film = writeFilm(film, options.input ?? {}).film
  if (typeof film === 'object' && film !== null && 'clips' in film) fail('A reel plays in the film mode; play its clips here one by one')
  const plan = planFilm(film)
  const pictures = await libraryPictures(plan)
  const [images] = await Promise.all([loadGraphicImages(plan, pictures), loadCaptionFonts(plan), sceneHooks.makeShapes?.([...filmShapes(plan).keys()], pictures)])
  openingControl.skip?.()
  const before = playing?.before ?? getSettings()
  stopInScene({ keep: true })
  const moving = [...new Set([...plan.tracks.filter(track => track.target === 'settings').map(track => track.key), ...(plan.powers?.moves ?? [])])]
  playing = {
    plan, view: { ...plan, graphics: drawnLive(plan.graphics) }, images, moving, loop: options.loop ?? true, zero: 0, second: 0, ended: false, overlay: makeOverlay(),
    width: window.innerWidth, height: window.innerHeight, before
  }
  // Before startAt writes the settings, so the page says nothing of the hole the film anchors
  useFilmStore.setState({ inScene: true })
  startAt(playing, Math.max(0, Math.min(options.from ?? 0, plan.duration)))
  sceneHooks.before = beforeFrame
  sceneHooks.after = afterFrame
  return { duration: plan.duration, moving, notes: plan.notes }
}

// A deployed page serves no file of films/ by its path: a library film's pictures come by their bundled addresses
async function libraryPictures (plan: FilmPlan) {
  const urls: Record<string, string> = {}
  await Promise.all(filmPictures(plan).map(async src => {
    if (/^(?:data|blob|https?):/i.test(src)) return
    const url = await libraryPicture(src)
    if (url) urls[src] = url
  }))
  return urls
}

// The hooks this module put in, so a stop takes out only its own
const beforeFrame = () => before()
const afterFrame = (scene: Scene) => after(scene)

function getSettings (): Patch {
  const state = useParticleStore.getState() as unknown as Patch
  return Object.fromEntries(SETTING_KEYS.map(key => [key, state[key]]))
}

// `keep`: the film's settings stay; else those from before it come back
export function stopInScene (options: { keep?: boolean } = {}) {
  const state = playing
  if (!state) return { stopped: false }
  playing = null
  if (sceneHooks.before === beforeFrame) sceneHooks.before = null
  if (sceneHooks.after === afterFrame) sceneHooks.after = null
  if (sceneHooks.cameraPace === pace) sceneHooks.cameraPace = null
  state.overlay.remove()
  useFilmStore.setState({ inScene: false })
  if (!options.keep) useParticleStore.setState(state.before as never)
  return { stopped: true, kept: Boolean(options.keep) }
}

export function sceneFilmTime () {
  return playing ? { second: +playing.second.toFixed(2), duration: playing.plan.duration, running: !playing.ended } : null
}

export function playFromAddress () {
  const name = new URL(window.location.href).searchParams.get(LIVE_PARAM)
  if (!name) return
  const file = resolveLibraryFilm(name)
  if (!file) {
    console.warn(`?live=${name}: the library has no such film`)
    return
  }
  void playInScene(file).catch(error => console.warn(`?live=${name}:`, error))
}
