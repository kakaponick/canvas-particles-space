// A film without cuts drawn by several cards (docs/film_rules/parts.md): where it is cut (src/lib/film_parts.ts), and what a
// frame that steps its matter alone leaves for the ones after it (SceneInput.matterAlone). What the card keeps of such a walk
// is scripts/parts_check.mjs's, by the bytes of the frames.
import { sceneOf } from './stand_in.mjs'

export default function filmParts ({ law }, m) {
  const { planFilm, applyTracks } = m.film
  const { planReel } = m.reel
  const { createFilmSteps, filmInput, loopFrames } = m.film_play
  const { cutFilm, keyFramesApart } = m.film_parts
  const { TRAIL_MOST, trailRate } = m.particle_renderer

  const COST = { walk: 0.08, unseen: 0.3, lag: 100 }
  const filmOf = (settings = {}, more = {}) => planFilm({ duration: 60, fps: 60, size: '720p', settings, ...more })
  const reelOf = clips => planReel({ fps: 60, size: '720p', clips })
  const clip = (duration, seconds) => ({ film: { duration, fps: 60, size: '720p', settings: {} }, ...(seconds ? { transition: { kind: 'dissolve', seconds } } : {}) })

  const CUTS = [
    ['a minute at the defaults', filmOf(), {}],
    ['one at 30 frames a second', filmOf({}, { fps: 30 }), {}],
    ['one in slow motion', filmOf({}, { speed: [[0, 1], [20, 0.25], [50, 1]] }), {}],
    ['one whose trails grow long', filmOf({}, { tracks: { trailIntensity: [[0, 0.3], [60, 0.02]] } }), {}],
    ['a looping one', filmOf({}, { loop: 4 }), {}],
    ['a reel that dissolves twice', reelOf([clip(20), clip(25, 2), clip(20, 1.5)]), {}],
    ['one whose light never goes out', filmOf({ trailIntensity: 0 }), { light: true }]
  ]
  law('A film in parts is every frame of it once, each part from a key frame of the whole video, its copy taken where one scene alone is open and as far before it as the brightest light takes to leave the trails, unless the copy holds them', CUTS, (t, [what, plan, { light = false }]) => {
    const { parts, light: held } = cutFilm(plan, 6, COST)
    t.is(`${what}: more parts than one`, parts.length > 1, true)
    t.is(`${what}: the copies hold the trails`, held, light)
    t.is(`${what}: the first frame, and no copy before it`, `${parts[0].from} ${parts[0].copy}`, '0 0')
    t.is(`${what}: the last`, parts.at(-1).to, plan.frames)
    t.is(`${what}: parts that do not meet`, parts.slice(1).filter(({ from }, k) => from !== parts[k].to).length, 0)
    t.is(`${what}: parts off a key frame`, parts.filter(({ from }) => from % keyFramesApart(plan.fps) !== 0).length, 0)
    const clips = plan.clips ?? [{ plan, start: 0, fromFrame: 0, count: plan.frames, arrival: 0 }]
    // Two scenes are open while a clip arrives by a dissolve, and from the frame a looping film's second begins its work
    const two = frame => clips.some(({ plan: own, start, fromFrame, count, arrival }, k) =>
      (k > 0 && frame >= start && frame < start + arrival) || (own.loop > 0 && frame >= start && frame < start + count && frame - start + fromFrame >= loopFrames(own).warmFrom))
    t.is(`${what}: copies with two scenes open`, parts.filter(({ copy }) => copy > 0 && two(copy - 1)).length, 0)
    if (held) return
    for (const { from, copy } of parts.slice(1)) {
      const seen = clips.filter(({ start, count }) => from >= start && from < start + count)
      for (const { plan: own, start, fromFrame } of seen) {
        let folds = 0
        for (let index = Math.max(copy, start) + 1; index <= from; index++) {
          const time = (index - start + fromFrame) / own.fps
          applyTracks(own, time)
          folds += trailRate(own.settings.trailIntensity) * 60 / own.fps * m.film.filmSpeed(own, time)
        }
        // Half the least step of a half float, or the clip's own first frame, before which it has laid no light
        t.is(`${what}: at ${from}, light laid before ${copy} still shows`, copy > start && TRAIL_MOST * Math.exp(-folds) > 2 ** -25, false)
      }
    }
  })

  law('The parts end together: with the walk\'s own pace told, the first waits for no other and no later one ends past it by more than a key frame\'s stretch', t => {
    const plan = filmOf()
    for (const count of [2, 3, 6]) {
      const { parts } = cutFilm(plan, count, COST)
      const ends = parts.map(({ from, to, copy }) => (from > 0 ? COST.walk * copy + COST.lag + COST.unseen * (from - copy) : 0) + to - from)
      t.near(`of ${count} parts, the frames between the last to end and the first part's end`, Math.max(...ends) - ends[0], 0, keyFramesApart(plan.fps))
    }
  })

  // What only a frame that draws lays, and the next that draws lays anew: which layers hold light, and the echo's table
  const LAID = new Set(['lit', 'flowsLaid', 'orbitsShown', 'sheetLaid', 'frontLinesShown', 'frontSides', 'frontLeft', 'echoBent', 'echoMovingOn', 'matterAlone'])
  const compare = (mine, theirs, path, wrong, met) => {
    if (Object.is(mine, theirs) || typeof mine === 'function') return
    if (mine === null || theirs === null || typeof mine !== 'object' || typeof theirs !== 'object') {
      wrong.push(`${path} ${mine} for ${theirs}`)
      return
    }
    if (met.has(mine)) return
    met.add(mine)
    if ('kind' in mine && 'of' in mine) {
      if (mine.copy) compare(mine.copy, theirs.copy, path, wrong, met)
      else if (mine.values) mine.values.forEach((value, k) => { if (!LAID.has(mine.keys?.[k])) compare(value, theirs.values[k], `${path}.${mine.keys?.[k] ?? k}`, wrong, met) })
      return
    }
    for (const key of Object.keys(mine)) compare(mine[key], theirs[key], `${path}.${key}`, wrong, met)
  }
  const STAR = [{ name: 'Star', mass: 0.3, radius: 0.8, closest: 13, heat: 5800 }, { name: 'World', mass: 0.001, radius: 0.3, closest: 5, tilt: 80, phase: 120 }]
  const WALKS = [
    ['the defaults', {}, {}],
    ['stars in orbit about a hole that feeds its ring', { orbitCount: 6, ringAfterglow: 0.8 }, { preset: 'Accretion Ring' }],
    ['a star torn', {}, { preset: 'Tidal Disruption' }],
    ['a star system', { starSystem: STAR, orbitCount: 3 }, {}],
    ['a pair with a second camera on it', { companionSize: 0.7, orbitCount: 3 }, { inset: { at: [0.8, 0.2], size: 0.3, settings: { cameraPitch: 80 } } }]
  ]
  law('A frame that steps the matter alone draws no stroke, and leaves every number a drawn one leaves but those of the layers it did not draw: the scene\'s, and the renderer\'s own', WALKS, (t, [what, settings, more]) => {
    const FRAMES = 40
    const after = alone => {
      const plan = planFilm({ duration: 2, fps: 30, width: 640, height: 360, seed: 1, settle: false, ...more, settings: { numParticles: 200, ...settings } })
      applyTracks(plan, 0)
      const calls = []
      const { scene } = sceneOf(m, plan.settings, { width: 640, height: 360, unsettled: true, calls })
      const input = filmInput(plan)
      const steps = createFilmSteps(plan, input, time => applyTracks(plan, time))
      steps.start(scene)
      for (let index = 0; index < FRAMES; index++) {
        applyTracks(plan, index / plan.fps)
        input.matterAlone = alone
        if (index === FRAMES - 1) calls.length = 0
        steps.frame(scene, index, false)
      }
      const strokes = calls.filter(([name]) => name === 'drawArraysInstanced').length
      const { numbers, gpu } = scene.save()
      return { strokes, numbers: numbers.roots, own: gpu.own.roots, second: gpu.second?.own.roots ?? null }
    }
    const [walked, drawn] = [after(true), after(false)]
    t.is(`${what}: a drawn frame lays strokes`, drawn.strokes > 0, true)
    t.is(`${what}: strokes of a walked one`, walked.strokes, 0)
    const wrong = []
    for (const key of ['numbers', 'own', 'second']) compare(walked[key], drawn[key], key, wrong, new Set())
    t.is(`${what}: numbers that part`, wrong.length > 3 ? `${wrong.slice(0, 3).join('; ')} and ${wrong.length - 3} more` : wrong.join('; ') || 'none', 'none')
  })
}
