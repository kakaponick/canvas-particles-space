// window.space, the scene for AI agents and the console: it describes, reads and changes every simulation setting. It
// wraps the store the animation loop already reads, so it adds nothing to the frame, and the UI and saved settings
// follow every change. Values are checked against the registry the Settings panel is built from.
//
// Loaded in development, and on any build with ?agent in the address. An agent reaches it through a browser tool that
// evaluates scripts in the page and takes screenshots (the chrome-devtools MCP server in .mcp.json).
import { useParticleStore, type ParticleColor, type ParticleState } from '../store/particle_store'
import { BUILT_IN_PRESETS, DEFAULT_PRESET, usePresetStore } from '../store/preset_store'
import { ALL_SETTING_KEYS, SETTING_KEYS, fail, findPreset, parseSettings, pickKeys, type Patch } from './agent_values'
import { describeSettings, type DescribeQuery } from './describe_settings'
import { formulaFault, formulaLeap, readLoops } from './knob_loops'
import { inertIn } from './setting_gates'
import { openingControl } from './opening'
import { checkFilm, filmGuide, listPresets, readFilm, writeFilm } from './film_reading'
import { previewVariants, type VariantsOptions } from './film_variants'
import { playFromAddress, playInScene, sceneFilmTime, stopInScene, type SceneFilmOptions } from './film_in_scene'
import { sceneHooks } from './scene_hooks'
import { REFERENCE_FPS } from './units'
import { walkFilm, walkReel, type WalkOptions } from './film_walk'
import { cancelFilm, filmProgress, previewFilm, renderFilm, type PreviewOptions, type RenderOptions } from './film_render'
import { cardName } from './render_copy'
import { isReel } from './reel'
import { isViewObject, readView } from './view_clip'
import { layView } from '../store/camera_motion_store'
import { previewReel, renderReel, type ReelOptions } from './reel_render'

const HELP = `window.space: the scene for agents. Every call returns plain JSON-safe data; errors are thrown with a reason.
  describe(query?)         simulation settings: sliders (a choice lists its options), switches, colours, shapes,
                           texts. A slider has key, label, value, default, min, max, step, unit (the answer's "units"
                           says what each counts), category (its pane of the Settings panel), hint, description, and
                           where they are known: real (nature's value; "none" for a stand-in that has none), gate
                           (the settings that must be on for it to act: "a|b" either, "!a" off). With no query it
                           is every setting, over 100 000 tokens:
                           ask for a part with { category: 'black-hole', keys: ['frameDrag'], text: 'ring',
                           fields: ['key', 'unit', 'real', 'default'] }, any of them; a word alone is { text }
  get(keys?) / set(patch) / reset(keys?)    read, change in one batch, back to defaults. set answers { applied,
                           clamped: [{ key, asked, set, why }] for a value moved onto its slider (why 'range' or
                           'step'), inert: [{ key, because }] for a setting that changes nothing as the scene
                           stands, its gate shut ('needs ringing'), and loops: the same for a loop's
                           formula that leaves its slider or leaps once a round }; a view copied from the scene's menu
                           ("Copy the view") is taken whole: its preset, changes, camera, loops, seed and moment,
                           and the interface it opens with ("interface": "none" or "bench", with its "bench" keys)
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
                           life    what those are in life by blackHoleMass, or by the neutron star or the Earth in the
                                   hole's place (of): suns, rsKm, shadowKm, crossing (seconds light takes over
                                   r_s), pace (seconds of life in one of the scene's); a body of the star system
                                   has its suns, radiusKm and distanceKm
                           pair    size (0: no second hole), gap, phase, omega, merged, growth, spin
                           stars   each star's distance, speed, energy and momentum per mass, and the turning
                                   points of its orbit, nearest and farthest (null where it has none)
                           field   particles, steps and past (as readout's); start, where the camera shows the disc
                                   the flight begins in: its middle x, y and its radius, CSS pixels; kinds, how many are the flight, in orbit, debris, on the
                                   sheet, in a shape; distances, for each kind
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
  film.guide(topic?)       how to write a film: the scene as a 1-3600 s video on a timeline: keyframes for every
                           setting, a supernova, a ringdown and a title on clocks a track moves, slow motion,
                           captions; as one JSON object, or as a script that plays the film forward. The first page
                           names its topics ('tracks', 'captions', 'recipes', ...); 'all' is the whole of it
  film.check(film) / film.preview(film, { at?, frames?, variants? }) / film.render(film, { quality?, audio?, download? })
                           what the film will be with its timeline line by line (check: its notes, each { code,
                           key, message }, clamped and inert as set() gives them, read over the whole film),
                           a contact sheet of its frames (base64 JPEG) with each told in numbers (picture, tiles: its
                           light, what of it is black, what changed, its particles), one row of frames for each
                           patch of settings in variants, the mp4 itself with where it is black, still, uneven. A
                           film is the JSON object or a script as a string; what a script reads as input goes beside
                           the other options, or second into check. An object with "clips" is a reel: several films,
                           each a clip, cut, faded through black or dissolved into one video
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
Colours take '#rrggbb'; choices take an option index or its name.`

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
// `inert`: the patch's settings that change nothing in the scene as it stands, each with what it waits for
// (setting_gates.ts)
function setSettings (patch: Patch) {
  // A view copied from the scene's menu: its scene, camera, motion and moment, laid as a paste there lays them
  if (isViewObject(patch)) {
    const read = readView(JSON.stringify(patch))
    if (!read) fail('This copied view has a camera setting that is no number')
    return { applied: Object.keys(patch), clamped: [], inert: [], view: layView(read).said }
  }
  const { next, clamped } = parseSettings(patch, ALL_SETTING_KEYS)
  useParticleStore.setState(next)
  const state = useParticleStore.getState() as unknown as Record<string, unknown>
  const applied = Object.keys(next)
  // What a formula does that its writer may not have meant, of the loops this patch set or moved the start of
  const loops = readLoops(state.loops as string).flatMap((loop) => {
    if (!applied.includes('loops') && !applied.includes(loop.key)) return []
    const from = state[loop.key] as number
    const because = formulaFault(loop, from) ?? formulaLeap(loop, from)
    return because ? [{ key: loop.key, because }] : []
  })
  return { applied, clamped, inert: inertIn(applied, key => state[key]), ...(loops.length > 0 ? { loops } : {}) }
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
      return { active: usePresetStore.getState().activeId, presets: listPresets() }
    },
    apply: (name: string) => {
      const { presets, applyPreset } = usePresetStore.getState()
      const preset = findPreset([...BUILT_IN_PRESETS, ...presets], name)
      applyPreset(preset.id)
      return { applied: preset.name }
    }
  },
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
    guide: filmGuide,
    script: (source: unknown, input?: unknown) => writeFilm(source, input),
    check: checkFilm,
    preview: async (film: unknown, options?: PreviewOptions & ReelOptions & VariantsOptions & { input?: unknown }) => {
      if (isReel(film)) {
        if (options?.variants) fail('variants are drawn of a film, not of a reel: give one of its clips')
        return previewReel(film, options)
      }
      const read = readFilm(film, options?.input)
      if (options?.variants) {
        const sheet = await previewVariants(read.film, options.variants, options)
        return { ...sheet, notes: [...read.notes, ...sheet.notes] }
      }
      const sheet = await previewFilm(read.film, options)
      return { ...sheet, notes: [...read.notes, ...sheet.notes] }
    },
    render: async (film: unknown, options?: RenderOptions & ReelOptions & { input?: unknown }) => {
      if (isReel(film)) return (await renderReel(film, options)).summary
      const read = readFilm(film, options?.input)
      const { summary } = await renderFilm(read.film, options)
      return { ...summary, notes: [...read.notes, ...summary.notes] }
    },
    // For the film server alone, which cuts a film over pods (film_walk.ts)
    walk: (film: unknown, options: WalkOptions & { input?: unknown }) => isReel(film) ? walkReel(film, options) : walkFilm(readFilm(film, options.input).film, options),
    progress: filmProgress,
    card: cardName,
    cancel: cancelFilm,
    live: (film: unknown, options?: SceneFilmOptions) => playInScene(film, options),
    liveStop: (options?: { keep?: boolean }) => stopInScene(options),
    liveTime: sceneFilmTime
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
