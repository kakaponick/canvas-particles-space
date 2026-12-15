// The scene for AI agents (and the console): window.space describes, reads and changes every simulation
// setting. It wraps the store the animation loop already reads, so it adds nothing to the frame; the UI
// and saved settings follow every change by themselves. Values are checked against the same registry the
// Settings panel is built from.
//
// Loaded in development, and on any build with ?agent in the address. An agent reaches it through a browser
// tool that evaluates scripts in the page (the chrome-devtools MCP server in .mcp.json), and takes
// screenshots with that tool.
import { useParticleStore, type ParticleColor, type ParticleState } from '../store/particle_store'
import { BUILT_IN_PRESETS, DEFAULT_PRESET, usePresetStore } from '../store/preset_store'
import { ALL_SETTING_KEYS, SETTING_KEYS, fail, findPreset, parseSettings, pickKeys, type Patch } from './agent_values'
import { describeSettings, type DescribeQuery } from './describe_settings'
import { inertIn } from './setting_gates'
import { openingControl } from './opening'
import { FILM_GUIDE, filmPictures, planFilm } from './film'
import { FRACTAL_SCRIPT_GUIDE, SCRIPT_GUIDE, writeFilm, writeFractal } from './film_script'
import { playFromAddress, playInScene, sceneFilmTime, stopInScene, type SceneFilmOptions } from './film_in_scene'
import { sceneHooks } from './scene_hooks'
import { REFERENCE_FPS } from './units'
import { cancelFilm, filmProgress, previewFilm, renderFilm, type PreviewOptions, type RenderOptions } from './film_render'
import { FRACTAL_GUIDE } from './fractal'
import { checkFractal, previewFractal, renderFractal } from './fractal_render'
import { REEL_GUIDE, isReel } from './reel'
import { checkReel, previewReel, renderReel, type ReelOptions } from './reel_render'
import type { PlanNote } from './plan_notes'

const HELP = `window.space: the scene for agents. Every call returns plain JSON-safe data; errors are thrown with a reason.
  describe(query?)         simulation settings: sliders (a choice lists its options), switches, colours, shapes,
                           texts. A slider has key, label, value, default, min, max, step, unit (the answer's "units"
                           says what each counts), category (its pane of the Settings panel), hint, description, and
                           where they are known: real (nature's value; "none" for a stand-in that has none), gate
                           (the settings that must be on for it to act: "a|b" either, "!a" off) and mode ("3d" or
                           "flat", the one mode it acts in). With no query it is every setting, over 100 000 tokens:
                           ask for a part with { category: 'black-hole', keys: ['frameDrag'], text: 'ring',
                           fields: ['key', 'unit', 'real', 'default'] }, any of them; a word alone is { text }
  get(keys?) / set(patch) / reset(keys?)    read, change in one batch, back to defaults. set answers { applied,
                           clamped: [{ key, asked, set, why }] for a value moved onto its slider (why 'range' or
                           'step'), inert: [{ key, because }] for a setting that changes nothing as the scene
                           stands, its gate or its mode shut ('needs ringing', '3D off only') }
  pause() / play()         freeze or run the whole scene
  preset.list() / preset.apply(name)        simulation presets, each with the settings it sets apart from Default
  opening.replay() / opening.skip() / opening.time()
                           the page's opening is a film (films/opening) played over the page's own settings:
                           play it again from its first second, hand the scene back to the settings at once,
                           or read its second (null once it is over)
  readout()                fps, particles, pause state, whether the opening is over, and past: the steps of the
                           newborn's past still to run, which the scene waits for before the field moves (a
                           new field, a grown one); 0 once it is through, as it is before a measure; and
                           compiling: the parts the last frame left out while their shaders compile (a cold
                           page draws a part it is first set to seconds later), or before the first frame the
                           scene's own shaders still compiling (minutes on a cold page); 0 before a measure
  measure({ from?, to?, light? })  the scene's state in numbers, as its last frame left it. Lengths round the hole are in
                           Schwarzschild radii (r_s) of the main hole and speeds in the speed of light, so GM is 1/2:
                           world   shadow and rs, the shadow's radius and r_s in CSS pixels; gm, c^2 r_s / 2; light,
                                   pixels a second, the one speed of light everything keeps time by
                           pair    size (0: no second hole), gap, phase, omega, merged, growth, spin
                           stars   each star's distance, speed, energy and momentum per mass, and the turning
                                   points of its orbit, nearest and farthest (null where it has none)
                           field   particles, steps and past (as readout's); kinds, how many are the flight, in orbit, debris, on the
                                   sheet, on a line of the magnetic field, in a shape; distances, for each kind
                                   its counts in 32 bins by the logarithm from "from" to "to" r_s (1 to 10 000)
                                   with those nearer and farther; momentum, the angular momentum of matter in
                                   orbit about the swirl's axis, summed
                           light   only when asked, light: true (the whole frame) or [x, y, width, height] in
                                   device pixels from the top left: the particles' trails' mean light there, in
                                   linear light, each colour alike, behind the holes and in front of them
                           It reads the field back from the graphics card, so ask between frames, not every frame
  frames(n)                wait for n drawn frames, e.g. after a change and before a screenshot
  step(n, { rate?, seed? })  steps the scene n frames of 1 / rate seconds (60 unless given) and draws the last,
                           the page paused first so its own loop steps nothing between: a measure at a frame rate
                           the page does not keep. With seed, from the field made anew under it
  film.guide()             how to write a film: the scene as a 1-3600 s video on a timeline: keyframes for every
                           setting, a supernova, a ringdown and a title on clocks a track moves, slow motion,
                           captions; as one JSON object, or as a script that plays the film forward
  film.check(film) / film.preview(film, { at?, frames? }) / film.render(film, { quality?, audio?, download? })
                           what the film will be with its timeline line by line (check: its notes, each { code,
                           key, message }, clamped and inert as set() gives them, read over the whole film),
                           a contact sheet of its frames
                           (base64 JPEG), the mp4 itself. A film is the JSON object or a script as a string;
                           what a script reads as input goes beside the other options, or second into check.
                           An object with "clips" is a reel: several films and fractal films, each a clip, cut,
                           faded through black or dissolved into one video (the guide's last part)
  film.script(source, input?)   the JSON a script writes, with the seconds it marked
  film.progress() / film.cancel()
                           how far a preview or render is: its phase and frame, and before its first frame the
                           newborn's past its field is carried through (past and pastSteps, its steps left and in
                           all; pastWords, how much is left and how long it takes at the pace so far)
  film.live(film, { from?, loop?, input? }) / film.liveStop({ keep? }) / film.liveTime()
                           plays a film inside this page's own scene, its tracks written into the settings each
                           frame and its graphics and captions drawn over it, looping; the film, its script, or
                           the name of a film in films/ (no pace). ?live=<film> in the address plays it on load and
                           again after every reload. Stop puts back the settings from before unless keep
  fractal.guide() / fractal.check(film) / fractal.preview(film, { at?, frames? }) / fractal.render(film, { quality?, audio?, download? })
                           a zoom into the Mandelbrot set as a video, as deep as asked, on a timeline of its own
                           (tracks, fade, captions, shots); the JSON object or a script, as for a film
  fractal.script(source, input?)   the JSON a fractal script writes
Colours take '#rrggbb'; choices take an option index or its name.`

// A film as it was given: the object itself, or what a script writes, with what the script had to adjust
function readFilm (source: unknown, input?: unknown): { film: unknown, notes: PlanNote[] } {
  if (typeof source !== 'string') return { film: source, notes: [] }
  const written = writeFilm(source, input)
  return { film: written.film, notes: written.notes }
}

// What a preset sets apart from the Default preset, so a preset reads as the knobs it turns
function presetChanges (settings: object): Record<string, unknown> {
  const base = DEFAULT_PRESET.settings as unknown as Record<string, unknown>
  return Object.fromEntries(Object.entries(settings).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(base[key])))
}

// Simulation settings

// Every setting as it stands, or the part asked for (describe_settings.ts)
function describe (query?: string | DescribeQuery) {
  return describeSettings(
    query,
    useParticleStore.getState() as unknown as Record<string, unknown>,
    DEFAULT_PRESET.settings as unknown as Record<string, unknown>
  )
}

function getSettings (keys?: string | string[]) {
  const state = useParticleStore.getState() as unknown as Record<string, unknown>
  return Object.fromEntries(pickKeys(keys, ALL_SETTING_KEYS).map(key => [key, state[key]]))
}

// Checks every value first and applies them all in one store update, so the scene and the panel see one change.
// What it answers: the keys applied, the sliders' values it moved onto their sliders, and the settings of the
// patch that change nothing in the scene as it now stands, each with what it waits for (setting_gates.ts)
function setSettings (patch: Patch) {
  const { next, clamped } = parseSettings(patch, ALL_SETTING_KEYS)
  useParticleStore.setState(next)
  const state = useParticleStore.getState() as unknown as Record<string, unknown>
  const applied = Object.keys(next)
  return { applied, clamped, inert: inertIn(applied, key => state[key]) }
}

function resetSettings (keys?: string | string[]) {
  const defaults = DEFAULT_PRESET.settings as unknown as Patch
  const list = pickKeys(keys, SETTING_KEYS)
  const patch = Object.fromEntries(list.map(key => [key, key === 'colorPalette'
    ? (defaults.colorPalette as ParticleColor[]).map(color => ({ ...color }))
    : defaults[key]]))
  useParticleStore.setState(patch as Partial<ParticleState>)
  return { reset: list }
}

function waitFrames (count = 1, timeoutMs = 3000) {
  if (document.hidden) return Promise.reject(new Error('The tab is hidden, so no frames are drawn'))
  return new Promise<number>((resolve, reject) => {
    let left = Math.max(1, Math.round(count))
    const timer = setTimeout(() => reject(new Error('Frames stopped arriving: the tab was hidden')), timeoutMs + left * 100)
    const tick = () => {
      left -= 1
      if (left > 0) requestAnimationFrame(tick)
      else {
        clearTimeout(timer)
        resolve(count)
      }
    }
    requestAnimationFrame(tick)
  })
}

export const sceneApi = {
  version: 1,
  help: () => HELP,
  describe,
  get: getSettings,
  set: setSettings,
  reset: resetSettings,
  pause: () => {
    useParticleStore.setState({ isPaused: true })
    return { paused: true }
  },
  play: () => {
    useParticleStore.setState({ isPaused: false })
    return { paused: false }
  },
  preset: {
    list: () => {
      const { presets, activeId } = usePresetStore.getState()
      return {
        active: activeId,
        presets: [...BUILT_IN_PRESETS, ...presets].map(({ id, name, description, settings }) =>
          ({ id, name, ...(description ? { description } : {}), sets: presetChanges(settings) }))
      }
    },
    apply: (name: string) => {
      const { presets, applyPreset } = usePresetStore.getState()
      const preset = findPreset([...BUILT_IN_PRESETS, ...presets], name)
      applyPreset(preset.id)
      return { applied: preset.name }
    }
  },
  // The page's opening (opening.ts): the film films/opening over the page's own settings
  opening: {
    replay: () => {
      if (!openingControl.replay) fail('The scene is not up yet')
      openingControl.replay()
      return { replaying: true }
    },
    skip: () => {
      openingControl.skip?.()
      return { skipped: true }
    },
    time: () => openingControl.time?.() ?? null
  },
  readout: () => {
    const state = useParticleStore.getState()
    return {
      fps: state.measuredFps,
      particles: state.fieldEnabled ? state.numParticles : 0,
      paused: state.isPaused,
      openingOver: state.openingOver,
      past: sceneHooks.past?.() ?? 0,
      compiling: sceneHooks.compiling?.() ?? 0,
      hidden: document.hidden
    }
  },
  // The scene's state in numbers (scene_measure.ts), asked for between frames: the field's records are read
  // back from the graphics card for it
  measure: (span?: { from?: number, to?: number, light?: true | readonly number[] }) => {
    if (!sceneHooks.measure) fail('The scene is not up yet')
    const from = span?.from
    const to = span?.to
    if (from !== undefined && !(from > 0)) fail('measure: "from" is a distance in Schwarzschild radii, above 0')
    if (to !== undefined && !(to > (from ?? 1))) fail(`measure: "to" is a distance in Schwarzschild radii, above "from" (${from ?? 1})`)
    const light = span?.light
    if (light !== undefined && light !== true && !(Array.isArray(light) && light.length === 4 && light.every(value => Number.isFinite(value)) && light[2] > 0 && light[3] > 0)) {
      fail('measure: "light" is true (the whole frame) or [x, y, width, height] in device pixels from the top left')
    }
    const patch: [number, number, number, number] | undefined = light === undefined ? undefined
      : light === true ? [0, 0, Infinity, Infinity] : [light[0], light[1], light[2], light[3]]
    return sceneHooks.measure(from, to, patch)
  },
  frames: waitFrames,
  // The scene stepped by the page itself at a fixed frame rate, the page paused first (scene_hooks.ts)
  step: (count: number, options?: { rate?: number, seed?: number }) => {
    if (!sceneHooks.step) fail('The scene is not up yet')
    const rate = options?.rate ?? REFERENCE_FPS
    if (!(Number.isInteger(count) && count > 0)) fail('step: the count is a whole number of steps, above 0')
    if (!(rate >= 10 && rate <= 1000)) fail('step: "rate" is frames a second, from 10 to 1000')
    const seed = options?.seed
    if (seed !== undefined && !Number.isInteger(seed)) fail('step: "seed" is a whole number')
    return { steps: sceneHooks.step(count, 1 / rate, seed), rate }
  },
  film: {
    guide: () => `${FILM_GUIDE}\n\n${SCRIPT_GUIDE}\n\n${REEL_GUIDE}`,
    // The film a script writes: the JSON the other calls take, and the seconds the script marked
    script: (source: unknown, input?: unknown) => writeFilm(source, input),
    // What the film will be, without drawing it: its frame, its length and what was adjusted
    check: (film: unknown, input?: unknown) => {
      // A description with clips is a reel: several films in one video (reel.ts)
      if (isReel(film)) return checkReel(film)
      const read = readFilm(film, input)
      const plan = planFilm(read.film)
      return {
        duration: plan.duration,
        fps: plan.fps,
        frames: plan.frames,
        width: plan.width * plan.scale,
        height: plan.height * plan.scale,
        seed: plan.seed,
        shots: plan.shots.map(shot => shot.name),
        tracks: plan.tracks.map(track => track.key),
        captions: plan.captions.length,
        // What happens when, one line each, in the order it happens
        timeline: plan.timeline,
        // The pictures it draws, its "powers" ones and its shapes' included, which a film server hands the page
        // by their paths
        pictures: filmPictures(plan),
        notes: [...read.notes, ...plan.notes],
        // The sliders its settings gave that were moved onto their sliders, and the settings it sets or moves that
        // change nothing in it (its gate or mode shut throughout), each told among the notes too
        clamped: plan.clamped,
        inert: plan.inert
      }
    },
    preview: async (film: unknown, options?: PreviewOptions & ReelOptions & { input?: unknown }) => {
      if (isReel(film)) return previewReel(film, options)
      const read = readFilm(film, options?.input)
      const sheet = await previewFilm(read.film, options)
      return { ...sheet, notes: [...read.notes, ...sheet.notes] }
    },
    render: async (film: unknown, options?: RenderOptions & ReelOptions & { input?: unknown }) => {
      if (isReel(film)) return (await renderReel(film, options)).summary
      const read = readFilm(film, options?.input)
      const { summary } = await renderFilm(read.film, options)
      return { ...summary, notes: [...read.notes, ...summary.notes] }
    },
    progress: filmProgress,
    cancel: cancelFilm,
    // The film played inside this page's scene rather than on the film mode's stage (film_in_scene.ts)
    live: (film: unknown, options?: SceneFilmOptions) => playInScene(film, options),
    liveStop: (options?: { keep?: boolean }) => stopInScene(options),
    liveTime: sceneFilmTime
  },
  fractal: {
    guide: () => `${FRACTAL_GUIDE}\n\n${FRACTAL_SCRIPT_GUIDE}`,
    script: (source: unknown, input?: unknown) => writeFractal(source, input),
    check: (film: unknown, input?: unknown) => checkFractal(film, input),
    preview: async (film: unknown, options?: PreviewOptions & { input?: unknown }) => previewFractal(film, options),
    render: async (film: unknown, options?: RenderOptions & { input?: unknown }) => (await renderFractal(film, options)).summary,
    progress: filmProgress,
    cancel: cancelFilm
  }
}

export type SceneApi = typeof sceneApi

declare global {
  interface Window {
    space?: SceneApi
  }
}

export function installSceneApi () {
  window.space = sceneApi
  playFromAddress()
  return sceneApi
}
