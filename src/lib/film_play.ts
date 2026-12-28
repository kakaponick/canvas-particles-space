// How a film steps its scene: what the scene is drawn from, where it starts, its warm-up and each frame's steps, with the
// seconds a step holds of the scene and of the film. Apart from the player (film_render.ts), which draws on a page's
// canvas, so Node steps a film's frames as a render steps them (scripts/laws/film.mjs).
import { CAMERA_RATE_KEYS, createCameraRates, type CameraRates } from './camera_motion'
import { filmSpeed, loopTime, type FilmPlan } from './film'
import { insetFilm, insetInput, layInset } from './film_inset'
import { trackRate } from './film_track'
import type { Scene, SceneInput } from './scene'
import { REFERENCE_FPS } from './units'

/** What a film's scenes are drawn from: the plan's own settings, which its tracks move in place, the hole at its key */
export function filmInput (plan: FilmPlan): SceneInput {
  // The viewer's tilt of a phone in the film mode (setTilt); a render has none, and every frame is its own
  const tilt = { x: 0, y: 0 }
  return { settings: plan.settings, reducedMotion: false, tilt, filmed: true, cameraPace: createCameraRates(), unsettled: !plan.settle, second: insetInput(plan, tilt) }
}

// Warm-up steps a looping film's second scene takes for each frame of the film before the blend, where the
// film has room for them; a shorter film crowds them into the frames it has
const LOOP_WARM_PER_FRAME = 1

/**
 * Where a looping film's second scene works: `lead`, the frames of the blend its end dissolves into its start over (0: it does
 * not loop), `warmSteps`, the steps of the warm-up, `blendFrom`, the blend's first frame, and `warmFrom`, the frame the second
 * scene's warm-up begins at, from which on the film is two scenes
 */
export function loopFrames (plan: FilmPlan) {
  const lead = plan.loop > 0 ? Math.max(1, Math.min(plan.frames - 1, Math.round(plan.loop * plan.fps))) : 0
  const warmSteps = Math.round(plan.warmup * REFERENCE_FPS)
  const blendFrom = plan.frames - lead
  return { lead, warmSteps, blendFrom, warmFrom: Math.max(0, blendFrom - Math.ceil(warmSteps / LOOP_WARM_PER_FRAME)) }
}

/** What a film steps: a whole scene, or its motion alone (createSceneMotion), which film_events.ts asks for the events */
export type Stepped = Pick<Scene, 'reseed' | 'time' | 'restart' | 'advance'>

/**
 * Lays how fast the keys of `plan` move its camera at second `time` of the film into `pace`, a second of the scene: by their
 * own curves, so a film's first frame and one after a cut or a seek have it as every other. `speed`: the seconds of the scene in
 * one of the film's; none, and the camera is seen at rest.
 */
export function layCameraPace (pace: CameraRates, plan: FilmPlan, time: number, speed = filmSpeed(plan, time)) {
  for (const key of CAMERA_RATE_KEYS) {
    const track = plan.tracks.find(track => track.target === 'settings' && track.key === key)
    pace[key] = track && speed > 0 ? trackRate(track, time) / speed : 0
  }
}

export type FilmSteps = ReturnType<typeof createFilmSteps>

/**
 * The steps of `plan` on any scene of it, whose tracks `track` moves to a second of the film. A player starts a scene,
 * takes the warm-up's steps, a looping film's lead-in (the frames from -`lead` on) and then the frames in order.
 */
export function createFilmSteps (plan: FilmPlan, input: SceneInput, track: (time: number) => void) {
  // A looping film's first frame is the step after a lead-in of `lead` frames stepped as the film's last frames are,
  // after a warm-up at the film's own last seconds
  const loops = plan.loop > 0
  const { lead, warmSteps } = loopFrames(plan)
  // The film's second a looping film's warm-up starts at, a little more than a lead-in before second 0
  const warmStart = -(lead + 1) / plan.fps - warmSteps / REFERENCE_FPS
  // Motion is stepped at about the page's 60 Hz whatever the film's frame rate, so gravity and trails
  // behave as they do live (at 60 and 30 frames a second a step is 1/60 s; one at 24 or 25 would ask for that step
  // there too, some of them drawing no picture); only the last step of a frame is shown, and the tracks move at every step
  const steps = Math.max(1, Math.round(REFERENCE_FPS / plan.fps))
  const dt = 1 / (plan.fps * steps)
  // The camera's pace is read with its keys (Speed Seen)
  const step = (target: Stepped, seconds: number, show: boolean, filmSeconds: number, time: number) => {
    const at = loopTime(plan, time)
    if (input.cameraPace) layCameraPace(input.cameraPace, plan, at)
    // and the inset's camera with the settings of that second
    const { second } = input
    const seen = second ? insetFilm(plan) : null
    if (second && seen) {
      layInset(second, plan, at)
      if (second.cameraPace) layCameraPace(second.cameraPace, seen, at)
    }
    target.advance(seconds, input, show, filmSeconds)
  }

  // The same start for the same seed, whatever was drawn while the scene was made: the seed, the hole at rest
  const start = (target: Stepped) => {
    if (loops) track(warmStart + 1 / REFERENCE_FPS)
    target.reseed(plan.seed)
    target.time = 0
    target.restart(input)
  }

  // The tracks of a film that does not loop stand at second 0 meanwhile, and it runs at the pace the film opens at, so the
  // camera leans into Auto Orbit's turn from the first frame as it goes on to
  const warmStep = (target: Stepped, index: number) => {
    const time = loops ? warmStart + (index + 1) / REFERENCE_FPS : 0
    if (loops) track(time)
    step(target, 1 / REFERENCE_FPS, false, 1 / REFERENCE_FPS / (loops ? 1 : filmSpeed(plan, 0)), time)
  }

  // Steps `target` on to frame `index` of the film, as every frame is stepped; a looping film's lead-in steps
  // its frames before 0 so
  const frame = (target: Stepped, index: number, show: boolean) => {
    const time = index / plan.fps
    // Scene seconds this frame holds: the film's speed bends the scene's time, never the film's own
    const pace = plan.speed ? filmSpeed(plan, loopTime(plan, time)) / plan.fps : 0
    if ((index === 0 && !loops) || (plan.speed && pace === 0)) {
      // The first frame is the film at second 0: nothing has moved yet, unless the film loops and its first
      // frame follows its last. A still frame moves nothing either
      step(target, 0, show, 0, time)
      return
    }
    // With a speed, still stepped at about 60 Hz of the scene's time: slow motion takes finer steps,
    // time-lapse more of them. The tracks move at every step, each at its own second of the film: moved
    // once a frame, a fast one (a turning camera) jumps at the frame's first step and stands still for the
    // rest, and the strokes zigzag
    const count = plan.speed ? Math.max(1, Math.round(pace * REFERENCE_FPS)) : steps
    const seconds = plan.speed ? pace / count : dt
    for (let part = 1; part <= count; part++) {
      const at = (index - 1 + part / count) / plan.fps
      if (count > 1) track(at)
      step(target, seconds, show && part === count, 1 / (plan.fps * count), at)
    }
  }

  return { lead, warmSteps, start, warmStep, frame }
}
