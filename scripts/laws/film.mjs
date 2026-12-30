// A film as it is told and as it is played: what its planner reads and refuses (src/lib/film.ts, film_powers.ts), and the
// steps a render and the film mode take its scene through (src/lib/film_play.ts), here on the stand-in for the graphics
// card.
import { sceneOf } from './stand_in.mjs'

export default function film ({ law }, m) {
  const { DEGREE, REFERENCE_FPS } = m.units
  const { applyTracks, loopTime, planFilm, trackValue } = m.film
  const { createFilmSteps, filmInput } = m.film_play
  const WIDTH = 1920
  const HEIGHT = 1080
  // No field, and a camera at rest, through which the composite draws the hole where it stands
  const STILL = { fieldEnabled: false, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0 }
  const filmOf = (tracks, { settings, ...more } = {}) => ({ duration: 3, fps: 60, size: '1080p', settings: { ...STILL, ...settings }, tracks, ...more })

  // A film on a scene of its own as its player has it before the first frame: started, warmed, led in. `draw` takes it
  // to the next frame
  function playerOf (source) {
    const plan = planFilm(source)
    const track = time => applyTracks(plan, loopTime(plan, time))
    track(0)
    const { scene, input } = sceneOf(m, plan.settings, { width: plan.width, height: plan.height })
    Object.assign(input, filmInput(plan))
    const steps = createFilmSteps(plan, input, track)
    steps.start(scene)
    for (let step = 0; step < steps.warmSteps; step++) steps.warmStep(scene, step)
    for (let index = -steps.lead; index < 0; index++) steps.frame(scene, index, false)
    const draw = index => {
      track(index / plan.fps)
      steps.frame(scene, index, true)
    }
    return { plan, scene, draw }
  }

  // The hole as the last frame has it: where it is drawn and how far it moves across in a 60 Hz frame, as the field's
  // step reads it, both CSS pixels
  const drawn = { x: 0, y: 0, radius: 0 }
  function holeOf (scene) {
    const { step } = scene.frame
    scene.seeHole(drawn)
    return { x: drawn.x, y: drawn.y, speed: step.holeVelX * step.focal / step.holeDepth }
  }

  law('In a film the hole stands at its key in every frame, within 1e-6 px: the frame a cut comes in, through a glide, at 30 frames a second, slowed, sped up, through a still frame, round a loop and from a copy. The field\'s step reads a cut as no motion and a glide at its own speed, a hole moved while the scene stood still as put there; on the page the same jump of Position X goes by the spring', t => {
    const CUT = { blackHoleX: [[0, 0.5], [1, 0.3, 'hold']], blackHoleY: [[0, 0.5], [1, 0.62, 'hold']] }
    const GLIDE = { blackHoleX: [[0, 0.45], [0.5, 0.45], [2.5, 0.55]], blackHoleY: [[0, 0.5], [3, 0.46, 'linear']] }
    const STOPPED = [[0, 1], [1, 0, 'hold'], [2, 1, 'hold']]
    const FILMS = [
      ['a cut', filmOf(CUT)],
      ['a cut in slow motion', filmOf(CUT, { speed: 0.3 })],
      ['a glide', filmOf(GLIDE)],
      ['a glide at 30 frames a second', filmOf(GLIDE, { fps: 30 })],
      ['a glide in slow motion', filmOf(GLIDE, { speed: 0.3 })],
      ['a glide in time lapse', filmOf(GLIDE, { speed: 3 })],
      ['a glide through a still frame', filmOf(GLIDE, { speed: STOPPED })],
      ['a loop', filmOf({ blackHoleX: [[0, 0.3], [1.5, 0.7], [3, 0.3]] }, { loop: 1 })]
    ]
    for (const [how, source] of FILMS) {
      const { plan, scene, draw } = playerOf(source)
      let off = 0
      for (let index = 0; index < plan.frames; index++) {
        draw(index)
        const hole = holeOf(scene)
        off = Math.max(off, Math.hypot(hole.x - plan.settings.blackHoleX * WIDTH, hole.y - plan.settings.blackHoleY * HEIGHT))
      }
      t.near(`${how}: the farthest the hole is drawn off its key, px`, off, 0, 1e-6)
    }

    // The speed the step reads, frame by frame
    const speeds = (source, frames) => {
      const { plan, scene, draw } = playerOf(source)
      const across = plan.tracks.find(track => track.key === 'blackHoleX')
      const read = []
      for (let index = 0; index < frames; index++) {
        draw(index)
        read.push(holeOf(scene).speed)
      }
      return { read, moved: index => (trackValue(across, index / plan.fps) - trackValue(across, (index - 1) / plan.fps)) * WIDTH }
    }
    const cut = speeds(filmOf(CUT), 63)
    t.is('a cut, px a frame: in its frame', cut.read[60], 0)
    t.is('and in the next', cut.read[61], 0)
    for (const speed of [1, 0.3]) {
      const glide = speeds(filmOf(GLIDE, { speed }), 100)
      t.within(`a glide in a film at speed ${speed}, half way, px a 60 Hz frame of the scene`, glide.read[90], glide.moved(90) / speed, 1e-9)
    }
    const stopped = speeds(filmOf({ blackHoleX: [[0, 0.5], [3, 0.51, 'linear']] }, { speed: STOPPED }), 124)
    t.is('moved through a still second, px a frame: in the first frame the scene goes on', stopped.read[120], 0)
    t.within('and in the next', stopped.read[121], stopped.moved(121), 1e-9)

    // A copy taken before the cut, as a seek takes one
    const { scene, draw } = playerOf(filmOf(CUT))
    for (let index = 0; index <= 50; index++) draw(index)
    const copy = scene.save()
    const on = () => {
      const read = []
      for (let index = 51; index <= 70; index++) {
        draw(index)
        read.push(Object.values(holeOf(scene)).join(' '))
      }
      return read.join(', ')
    }
    const played = on()
    scene.load(copy)
    t.is('sought from a copy taken before the cut, the holes of the frames round it', on() === played, true)

    const page = sceneOf(m, { ...STILL, blackHoleFollowing: false })
    page.scene.advance(1 / REFERENCE_FPS, page.input)
    page.input.settings.blackHoleX = 0.3
    page.scene.advance(1 / REFERENCE_FPS, page.input)
    const way = 0.2 * WIDTH
    const root = page.input.settings.followFrequency / REFERENCE_FPS
    t.within('on the page, how far the jump has gone in its first frame, px, by the spring of Follow Stiffness', WIDTH / 2 - holeOf(page.scene).x, way * (1 - (1 + root) * Math.exp(-root)), 1e-9)
  })

  law('The camera leans by its swing a second of the film: keyed round the hole at 20 degrees a second under Bank 0.2, its lean comes to 4 degrees over Bank Lag, the same at every frame of a film at its own pace, slowed to 0.3 and 0.1 and sped up to 2.5, within 1e-6 degrees; a still frame keeps the lean it stopped at; and Auto Orbit, which turns by the scene\'s seconds, leans a film slowed to 0.3 by 0.3 of it from its first frame on', t => {
    const SWING = 20
    const SETTINGS = { cameraBank: 0.2, cameraBankLag: 0.4 }
    const ROUND = { cameraYaw: [[0, 0], [3, 3 * SWING, 'linear']] }
    const leanOf = scene => scene.frame.step.cameraRoll / DEGREE
    for (const speed of [1, 0.3, 0.1, 2.5]) {
      const { plan, scene, draw } = playerOf(filmOf(ROUND, { speed, settings: SETTINGS }))
      let off = 0
      for (let index = 0; index < plan.frames; index++) {
        draw(index)
        const lean = -SETTINGS.cameraBank * SWING * Math.expm1(-index / plan.fps / SETTINGS.cameraBankLag)
        off = Math.max(off, Math.abs(leanOf(scene) - lean))
      }
      t.near(`at speed ${speed}, the farthest its lean is off, degrees`, off, 0, 1e-6)
    }

    const stopped = playerOf(filmOf(ROUND, { speed: [[0, 1], [1, 0, 'hold'], [2, 1, 'hold']], settings: SETTINGS }))
    for (let index = 0; index < 60; index++) stopped.draw(index)
    const held = leanOf(stopped.scene)
    for (let index = 60; index < 120; index++) stopped.draw(index)
    t.is('through a still second the lean stands, degrees', leanOf(stopped.scene), held)

    const orbiting = playerOf(filmOf({}, { speed: 0.3, settings: { ...SETTINGS, cameraSpin: SWING } }))
    for (const [index, when] of [[1, 'its first frame that moves'], [60, 'a second on']]) {
      for (let at = index === 1 ? 0 : 2; at <= index; at++) orbiting.draw(at)
      t.near(`Auto Orbit at speed 0.3, ${when}, degrees`, leanOf(orbiting.scene), SETTINGS.cameraBank * SWING * 0.3, 1e-4)
    }
  })

  law('A key outside its film is refused with its place and the seconds, as a script that plays longer than it says is: past the end on a setting, the speed, the fade, a caption\'s and a shape\'s number, the powers\' keys and a number a script gives, and before second 0. A track that repeats may run past the end, and a key within half a frame of the end stands at it', t => {
    const LATE = [[0, 1], [4, 1], [12, 0.5]]
    const refusal = source => {
      try {
        planFilm(source)
      } catch (error) {
        return error.message
      }
      return ''
    }
    const holds = (what, message, words) => t.is(`${what}: refused by ${words.join(', ')}`, words.filter(word => !message.includes(word)).join(', ') || 'all of them', 'all of them')
    holds('a setting', refusal({ duration: 10, tracks: { particleSize: LATE } }), ['tracks.particleSize[2]', '12 s', '10 s'])
    holds('a setting of a film that names no duration', refusal({ tracks: { particleSize: LATE } }), ['tracks.particleSize[2]', '12 s', '10 s'])
    holds('the speed', refusal({ duration: 10, speed: LATE }), ['speed[2]', '12 s', '10 s'])
    holds('the fade', refusal({ duration: 10, fade: LATE }), ['fade[2]', '12 s', '10 s'])
    holds('a caption\'s number', refusal({ duration: 10, captions: [{ text: '#{n:1}', from: 0, to: 5, values: { n: LATE } }] }), ['captions[0].values.n[2]', '12 s', '10 s'])
    holds('a shape\'s number', refusal({ duration: 10, graphics: [{ kind: 'circle', center: [0.5, 0.5], radius: 'r', values: { r: LATE } }] }), ['graphics[0].values.r[2]', '12 s', '10 s'])
    holds('the powers\' keys', refusal({ duration: 10, powers: { keys: [[0, 7], [12, 21]] } }), ['powers.keys[1]', '12 s', '10 s'])
    holds('two keys past it, told by the farthest', refusal({ duration: 10, tracks: { particleSize: [[0, 1], [11, 2], [14.5, 1]] } }), ['tracks.particleSize[1]', '11 s', '14.5 s', '10 s'])
    holds('before second 0', refusal({ duration: 10, tracks: { particleSize: [[-2, 1], [4, 2]] } }), ['tracks.particleSize[0]', '-2 s'])
    const { film: written } = m.film_script.writeFilm('draw({ kind: "circle", center: [0.5, 0.5], radius: "r", values: { r: [[0, 1], [9, 2]] } }, 4)\nwait(4)')
    holds('a number a script gives', refusal(written), ['graphics[0].values.r[1]', '9 s', '4 s'])

    const round = planFilm({ duration: 10, tracks: { particleSize: { keys: [[0, 1], [4, 2], [12, 1]], every: 12 } } }).tracks[0]
    t.is('a track that repeats keeps its key past the end', round.times[2], 12)
    // A frame of 30 a second: 33.65 s are 1010 of them, 33.6667 s, where the film mode's timeline puts a key at the end
    const near = planFilm({ duration: 33.65, fps: 30, tracks: { particleSize: [[0, 1], [33.6667, 2]] } }).tracks[0]
    t.is('a key at the film\'s last whole frame stands at its end', near.times[1], 33.65)
    holds('and one a frame past it is', refusal({ duration: 33.65, fps: 30, tracks: { particleSize: [[0, 1], [33.7, 2]] } }), ['tracks.particleSize[1]', '33.7 s', '33.65 s'])
  })

  // Red where loopTracks lays a round's seam elsewhere than loopValue wraps, eases a swing as a camera's key, or misses a
  // power of ten: the page and a film of the same preset would then move apart
  law('A slider\'s loop goes in a film as on the page: a swing, a start over, a circle each way, a swing over a circle\'s seam, a zoom and a range of powers of ten, at every second of three rounds, a round of a hundredth of a second among them, a formula that turns twice a round, trembles or leaps, and a setting the film moves itself is left to it', t => {
    const { loopSpec, loopValue, loopsText, readLoops } = m.knob_loops
    const loops = [
      { key: 'cameraPitch', way: 'round', seconds: 7 }, { key: 'cameraYaw', way: 'back', seconds: 5 }, { key: 'cameraRoll', way: 'swing', to: -120, seconds: 6 },
      { key: 'bloom', way: 'again', to: 3, seconds: 4 }, { key: 'blackHoleMass', way: 'swing', to: 1e6, seconds: 8 },
      { key: 'cameraLookYaw', way: 'swing', to: 200, seconds: 9 }, { key: 'cameraZoom', way: 'swing', to: 20, seconds: 6 },
      { key: 'lensFringe', way: 'swing', to: 154, seconds: 0.01 },
      { key: 'cameraFallLook', formula: 'from - 720 * u + 30 * sin(turn)', seconds: 11 }, { key: 'cameraMoveRight', formula: 'from + 2 * noise(9, 4) + path(0, 1, -2)', seconds: 10 },
      { key: 'cameraMoveUp', formula: 'u < 0.37 ? 1.5 : u % 0.23', seconds: 5 }
    ]
    const own = { cameraPitch: 94, cameraYaw: -109, cameraRoll: 30, bloom: 1, blackHoleMass: 10, cameraLookYaw: 150, cameraZoom: 2, lensFringe: 111 }
    const plan = planFilm({ duration: 24, settings: { ...own, loops } })
    t.is('every round is as long as asked', readLoops(loopsText(loops)).map(loop => loop.seconds).join(), loops.map(loop => loop.seconds).join())
    t.is('the plan leads nothing twice', plan.settings.loops, '')
    for (const loop of readLoops(loopsText(loops))) {
      const spec = loopSpec(loop.key)
      const track = plan.tracks.find(each => each.key === loop.key)
      const drawn = spec.curve === 'log' || loop.key === 'cameraZoom'
      const circled = loop.key === 'cameraLookYaw' || loop.key === 'cameraFallLook'
      for (let second = 0.13; second < 24; second += 0.37) {
        const page = loopValue(loop, spec, plan.settings[loop.key], second / loop.seconds % 1)
        const film = m.film_track.trackValue(track, second)
        // Between two of the keys a curved way is drawn through a track goes evenly: 0.24% off at the most here
        const at = `${loop.key} at ${second.toFixed(2)} s`
        // Two sides of a circle's seam are one direction
        if (circled) t.near(at, ((film - page) % 360 + 540) % 360 - 180, 0, 0.01)
        else if (loop.formula) t.near(at, film, page, 0.002)
        else t.near(at, drawn ? film / page : film, drawn ? 1 : page, drawn ? 0.003 : 1e-6)
      }
    }
    const led = planFilm({ duration: 10, settings: { loops: [loops[0]] }, tracks: { cameraPitch: [[0, 0], [10, 50]] } })
    t.is('the film\'s own track stands', led.tracks.filter(track => track.key === 'cameraPitch').map(track => track.values[1]).join(), '50')
  })

  // Red where a sign binds otherwise than arithmetic has it, a word's round does not close, what is no formula is let through, or a
  // script's loop leaves another value behind it than its last round came to
  law('A loop\'s formula is arithmetic: its signs bind as written by hand, its words close their round, what cannot be read is refused by its letter, and a script\'s loop() plays its rounds and hands the value on', t => {
    const { formulaFault, formulaLeap, formulaLike, loopSpec, loopValue, loopsText } = m.knob_loops
    const { readFormula } = m.loop_formula
    const TURN = 2 * Math.PI
    const right = [
      ['2 + 3 * 4 - 6 / 2', () => 11], ['-2 ^ 2 + 2 ^ -1', () => -3.5], ['2 ^ 3 ^ 2', () => 512], ['-1 % 3', () => 2], ['1 < 2 ? u > 0.5 ? 7 : 8 : 9', u => u > 0.5 ? 7 : 8],
      ['from + 40 * sin(turn) - cos(3 * turn)', (u, from) => from + 40 * Math.sin(TURN * u) - Math.cos(3 * TURN * u)], ['mix(from, 10, ease(u))', (u, from) => from + (10 - from) * u * u * (3 - 2 * u)],
      ['clamp(9 * u, 2, 5) + max(1, u, 3)', u => Math.min(Math.max(9 * u, 2), 5) + 3], ['keys(0, 1, 0.5, 3, 1, 1)', u => 1 + 2 * (v => v * v * (3 - 2 * v))(1 - Math.abs(2 * u - 1))]
    ]
    for (const [text, value] of right) for (const u of [0, 0.21, 0.5, 0.83]) t.near(`${text} at ${u}`, readFormula(text)(u, -7), value(u, -7), 1e-12)
    for (const text of ['noise(7)', 'noise(12, 3)', 'path(1, 5, -2, 0.5)']) {
      const formula = readFormula(text)
      t.near(`${text} closes`, formula(1 - 1e-9, 0), formula(0, 0), 1e-6)
      let step = 0
      for (let index = 1; index <= 2000; index++) step = Math.max(step, Math.abs(formula(index / 2000, 0) - formula((index - 1) / 2000, 0)))
      t.below(`${text} goes on with no leap`, step, 0.03)
    }
    t.near('a path passes its third place', readFormula('path(1, 5, -2, 0.5)')(0.5, 0), -2, 1e-12)
    const refused = (text) => {
      try {
        loopsText([{ key: 'cameraRoll', formula: text, seconds: 5 }])
        return 'taken'
      } catch (error) {
        return error.message
      }
    }
    for (const [text, says] of [['', 'empty'], ['from +', 'at its end'], ['sin(u', '")"'], ['alert(1)', '"alert"'], ['constructor', '"constructor"'], ['u.x', 'letter 2'], ['2 u', 'letter 3'], ['mix(1, 2)', 'mix() takes'], ['keys(0, 1, 2, 3, 4)', 'pairs']]) {
      t.is(`"${text}" is refused with ${says}`, refused(text).includes(says), true)
    }
    for (const loop of [{ key: 'cameraRoll', way: 'swing', to: 70, seconds: 5 }, { key: 'cameraYaw', way: 'back', seconds: 5 }, { key: 'cameraZoom', way: 'swing', to: 9, seconds: 5 }, { key: 'bloom', way: 'again', to: 2, seconds: 5 }]) {
      const spec = loopSpec(loop.key)
      const like = { ...loop, way: 'formula', formula: formulaLike(loop, spec) }
      for (const u of [0, 0.3, 0.77]) t.near(`the formula of a ${loop.way} of ${loop.key} at ${u}`, loopValue(like, spec, 1.5, u), loopValue(loop, spec, 1.5, u), 1e-9)
    }
    const roll = formula => ({ key: 'cameraRoll', way: 'formula', formula, seconds: 5 })
    t.is('a closed round is told nothing', [formulaFault(roll('from + 720 * u'), 170), formulaLeap(roll('from + 720 * u'), 170)].join(), ',')
    t.is('one that leaps is told', formulaLeap(roll('from + 90 * u'), 0)?.includes('leaps'), true)
    t.is('and one with no number', formulaFault(roll('1 / (u - 0.5)'), 0)?.includes('no number at u = 0.5'), true)
    t.is('and one past its slider', formulaFault({ key: 'cameraZoom', way: 'formula', formula: 'from - 5 * u', seconds: 5 }, 1)?.includes('is held'), true)

    const { film } = m.film_script.writeFilm("film({ settings: { cameraRoll: 10, cameraYaw: 0, cameraPitch: 0 } })\nwait(1)\nconst lap = loop({ cameraRoll: (u, from) => from + 360 * u, cameraYaw: 'from + 30 * sin(turn)' }, 2, 3)\nloop({ cameraPitch: 'from + 720 * u' }, 4)\nwait(lap)\nto({ cameraRoll: 40 }, 1)", {})
    const plan = planFilm(film)
    const at = (key, second) => trackValue(plan.tracks.find(track => track.key === key), second)
    t.is('an angle over its seam is told as no leap', plan.notes.filter(({ code }) => code === 'jump' || code === 'round').length, 0)
    const told = text => m.film_script.writeFilm(`wait(1)\nloop({ cameraRoll: '${text}' }, 2, 2)\nwait(4)`, {}).notes.map(({ message }) => message).join()
    t.is('a loop begun away from its value is told', told('from + 30 * cos(turn)').includes('leaps there at 1 s'), true)
    t.is('and one that leaps between its rounds', told('from + 30 * u').includes('leaps once a round'), true)
    t.is('and one that does neither is not', told('from + 30 * sin(turn) + 360 * u'), '')
    t.near('the film lasts as long as its rounds and the move after them', plan.duration, 8, 1e-9)
    t.near('a turn, half a round in', at('cameraRoll', 4), -170, 0.01)
    t.near('the turn ends where it began', at('cameraRoll', 7), 10, 1e-6)
    t.near('and the move goes on from there', at('cameraRoll', 8), 40, 1e-6)
    t.near('a sway, a quarter of its second round in', at('cameraYaw', 3.5), 30, 0.01)
    t.near('a loop with no count goes on to the film\'s end', at('cameraPitch', 7.5), ((6.5 / 4 * 720) % 360 + 540) % 360 - 180, 0.05)
  })

  law('A film\'s own value of a setting "powers" moves is the film\'s, set or on a track, key by key: its own web\'s and plasma\'s strength, hole, cell, wall and depth stand at every second, and every other key goes as in a film that gives none', t => {
    const OWN = { cosmicWeb: 0.4, cosmicWebHole: 12, cosmicWebCell: 7, plasma: 0.5, plasmaRadius: 33, plasmaDepth: 3, gridSky: 0.6, gridSkyZoom: 2 }
    const KEYS = Object.keys(OWN)
    const film = more => planFilm({ duration: 4, powers: { keys: [[0, 25], [4, 27.3]] }, ...more })
    const at = (plan, second) => {
      applyTracks(plan, second)
      return KEYS.map(key => plan.settings[key])
    }
    const bare = [0.5, 2, 3.5].map(second => [second, at(film({}), second)])
    for (const key of KEYS) {
      for (const [how, plan] of [['set', film({ settings: { [key]: OWN[key] } })], ['on a track', film({ tracks: { [key]: [[0, OWN[key]]] } })]]) {
        const strange = bare.flatMap(([second, alone]) => at(plan, second).flatMap((value, index) => {
          const law = KEYS[index] === key ? OWN[key] : alone[index]
          return value === law ? [] : [`${KEYS[index]} ${value} at ${second} s, not ${law}`]
        }))
        t.is(`${key} ${how}: what else than that is moved`, strange.join('; ') || 'nothing', 'nothing')
      }
    }
  })

  law('A film\'s timeline tells shapes alike as one line, with their count and the seconds they stand, once they are more than three with no gap between them: a loop\'s swarm of lines never buries the captions beside it, and one drawn again later is told again', t => {
    const line = (from, to) => ({ kind: 'line', points: [[0.1, 0.1], [0.2, 0.2]], from, to })
    const told = shapes => planFilm(filmOf({}, { duration: 9, graphics: shapes })).timeline.filter(one => one.includes('draws')).join('; ')
    const swarm = Array.from({ length: 200 }, (_, index) => line(1 + index / 100, 1.5 + index / 100))
    t.is('200 lines, each begun as the last still stands', told(swarm), '1-3.49 s  draws 200 times a line on the frame')
    t.is('the same and four more after a gap', told([...swarm, ...[6, 6, 6, 6].map(from => line(from, 7))]), '1-3.49 s  draws 200 times a line on the frame; 6-7 s  draws 4 times a line on the frame')
    t.is('three', told([1, 1, 1].map(from => line(from, 2))), Array(3).fill('1-2 s  draws a line through 2 places on the frame').join('; '))
  })
}
