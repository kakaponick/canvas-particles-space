// The events a film hangs its keys on (src/lib/film_events.ts): the run of the main thread's motion alone that finds them
// is the scene's own, each event comes where its law has it, and a film that names one that never comes is refused.
import { sceneOf } from './stand_in.mjs'

export default function filmEvents ({ law }, m) {
  const { applyTracks, loopTime, planFilm } = m.film
  const { createFilmSteps, filmInput } = m.film_play
  const { createSceneMotion } = m.scene
  const { writeFilm } = m.film_script
  const { SHADOW_RADII } = m.units
  const { facedRadius } = m.system_light
  const FRAME = 1 / 60
  // The slack of a second written with four digits, just past the step that has the event
  const DIGIT = 1.02e-4

  const STILL = { fieldEnabled: false, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0 }
  const filmOf = (settings, more = {}) => ({ duration: 12, fps: 60, width: 640, height: 360, warmup: 0, settings: { ...STILL, ...settings }, ...more })
  // Two equal holes that close in a few seconds
  const PAIR = { blackHoleSize: 6, companionSize: 1, companionDistance: 3, companionInspiral: 40 }
  // A star on a long ellipse through its tidal radius: films/flyby/flyby.js
  const TORN = {
    blackHoleSize: 2, orbitCount: 1, orbitSize: 30, orbitEccentricity: 0.92, orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitClosest: 4,
    orbitTidal: 1, orbitStarRadius: -0.63, orbitStarMass: -6, orbitStarIndex: 3
  }
  // A planet of no weight on a circle about a star, edge on to the camera, with no hole
  const PLANET = [{ name: 'Sun', mass: 1, radius: 1, heat: 5800 }, { name: 'Planet', mass: 0, radius: 0.3, closest: 6, tilt: 90, phase: 0 }]
  const TRANSIT = { blackHoleSize: 0, starSystem: PLANET, systemSpeed: 1 }

  const refusal = source => {
    try {
      planFilm(source)
    } catch (error) {
      return error.message
    }
    return ''
  }
  const holds = (t, what, message, words) => t.is(`${what}: refused by ${words.join(', ')}`, words.filter(word => !message.includes(word)).join(', ') || 'all of them', 'all of them')

  // A film stepped as its player steps it, on `target`; `each` is told every frame drawn
  function stepped (plan, target, input, each) {
    const track = time => applyTracks(plan, loopTime(plan, time))
    track(0)
    const steps = createFilmSteps(plan, input, track)
    steps.start(target)
    for (let step = 0; step < steps.warmSteps; step++) steps.warmStep(target, step)
    for (let index = -steps.lead; index < 0; index++) {
      track(index / plan.fps)
      steps.frame(target, index, false)
    }
    for (let index = 0; index < plan.frames; index++) {
      track(index / plan.fps)
      steps.frame(target, index, true)
      each(index)
    }
  }

  const SCENES = [
    ['a pair that merges beside stars, its hole kicked', filmOf({ ...PAIR, blackHoleSpin: 0.6, companionOwnSpin: 0.5, companionSpinTilt: 70, orbitCount: 3, orbitSize: 14 }, { duration: 3 })],
    ['a star torn as the camera swings, in slow motion', filmOf({ ...TORN, orbitCount: 4, orbitSizeSpread: 0.3, cameraBank: 0.2 }, { duration: 3, warmup: 2, speed: [[0, 3], [1, 0.4], [2, 2]], tracks: { cameraYaw: [[0, 0], [3, 50]], baseSpeed: [[0, 1], [2, 0]] } })],
    ['a star system round a spinning hole, a list laid half way', filmOf({ blackHoleSize: 6, blackHoleSpin: 0.8, orbitCount: 2 }, {
      duration: 3, tracks: {
        cameraZoom: [[0, 1], [3, 2]], starSystem: [[0, [{ name: 'A', mass: 0.3, radius: 0.8, closest: 9, heat: 5000 }, { name: 'B', mass: 0.01, radius: 0.3, closest: 14, tilt: 60 }]], [1.5, PLANET]]
      }
    })],
    ['a looping film with no hole', filmOf(TRANSIT, { duration: 3, loop: 1 })]
  ]
  law('The motion a film\'s events are found by is the whole scene\'s, number for number: the pair, the stars, a star system and where the camera sees its bodies, at every frame of a film with a field, a warm-up, a pace and moving tracks', SCENES, (t, [how, source]) => {
    const numbers = ({ gap, phase, since }, row, stars, tears, system, bodies) => {
      const image = bodies.images[0]
      return [
        gap, phase, since, tears, ...row.subarray(0, stars * m.orbiters.STRETCH_FLOATS),
        ...system.place.subarray(0, 3 * system.count), ...system.taken.subarray(0, system.count),
        ...[...image.order.subarray(0, image.count)].flatMap(i => [i, ...image.place[i]])
      ].join(' ')
    }
    const whole = planFilm({ ...source, settings: { ...source.settings, fieldEnabled: true, numParticles: 50 } })
    applyTracks(whole, loopTime(whole, 0))
    const { scene, input } = sceneOf(m, whole.settings, { width: whole.width, height: whole.height, unsettled: true })
    Object.assign(input, filmInput(whole), { unsettled: true })
    const ofScene = []
    stepped(whole, scene, input, () => ofScene.push(numbers(scene.measure().pair, scene.frame.orbitRow, scene.frame.orbitCount, scene.frame.step.burstSeed, scene.system, scene.frame.system)))

    const alone = planFilm(source)
    const motion = createSceneMotion(alone.seed, filmInput(alone), alone.width, alone.height, { stars: true, seen: true })
    let parts = 0
    let first = -1
    stepped(alone, motion, filmInput(alone), index => {
      if (numbers(motion.pair, motion.orbiters.row, motion.orbiters.count, motion.step.burstSeed, motion.system, motion.bodies) === ofScene[index]) return
      parts++
      if (first < 0) first = index
    })
    t.is(`${how}: frames of ${whole.frames} whose numbers part${first < 0 ? '' : `, the first ${first}`}`, parts, 0)
    t.above('numbers a frame holds', ofScene[whole.frames - 1].split(' ').length, 4)
  })

  law('A key hung on the merger moves with Inspiral: it stands half a second past the step the pair\'s own waves bring the two together in, twice the Inspiral brings them together in half the time, and what is hung beside it on a caption, a shot and the pace moves with it', t => {
    const hung = after => ({ event: 'merger', after })
    const at = inspiral => {
      const film = filmOf({ ...PAIR, companionInspiral: inspiral }, {
        tracks: { cameraZoom: [[0, 1], [hung(0.5), 1, 'hold'], [hung(1.5), 3]] }, speed: [[0, 1], [hung(0), 0.2, 'hold']],
        captions: [{ text: 'One', from: hung(0.25), to: hung(2.25) }], shots: [{ name: 'after', from: hung(0) }]
      })
      const plan = planFilm(film)
      const { scene, input } = sceneOf(m, plan.settings, { width: 640, height: 360 })
      // The scene's own second of it, within the step
      let met = 0
      for (let step = 1; met === 0; step++) {
        scene.advance(FRAME, input)
        const { since } = scene.measure().pair
        if (since >= 0) met = step * FRAME - since
      }
      const [event] = plan.events
      const zoom = plan.tracks.find(track => track.key === 'cameraZoom').times
      t.near(`Inspiral ${inspiral}: the event past the moment the two are one, s`, event.at - met, FRAME / 2, FRAME / 2 + DIGIT)
      t.near('the key half a second past it', zoom[1] - event.at, 0.5, 1e-9)
      t.near('the next, a second on', zoom[2] - event.at, 1.5, 1e-9)
      t.near('the pace that slows there', plan.speed.times[1] - event.at, 0, 1e-9)
      t.near('the caption', plan.captions[0].from - event.at, 0.25, 1e-9)
      t.near('the shot', plan.shots[0].from - event.at, 0, 1e-9)
      // The film mode's timeline takes it in plain seconds, the same film
      const plain = planFilm(m.film_events.plainFilm(film, plan.events))
      t.is('in plain seconds, its tracks, captions and shots', JSON.stringify([plain.tracks, plain.speed, plain.captions, plain.shots]) === JSON.stringify([plan.tracks, plan.speed, plan.captions, plan.shots]), true)
      return met
    }
    const slow = at(1)
    t.within('Inspiral twice as strong, how many times sooner', slow / at(2), 2, 0.02)
  })

  law('A star\'s tear, a body taken, a passage and an eclipse come where the scene has them: the tear the first step past the tidal radius, the passage at the orbit\'s Closest, a planet\'s transit as long as its way across the star takes', t => {
    const torn = planFilm(filmOf(TORN, { speed: 4, duration: 30, events: [{ event: 'torn' }] }))
    const [tear] = torn.events
    // Played on the scene: the star's distance the step before it was torn and after
    const { scene, input } = sceneOf(m, torn.settings, { width: 640, height: 360 })
    Object.assign(input, filmInput(torn))
    const tidal = m.tidal_debris.tidalRadius(1, 10 ** TORN.orbitStarRadius, 10 ** TORN.orbitStarMass, 1)
    let last = Infinity
    let first = 0
    let before = 0
    stepped(torn, scene, input, index => {
      if (first === 0 && scene.frame.step.burstSeed > 0) {
        first = index
        before = last
      }
      // (it flies from the first frame that holds time)
      last = scene.measure().stars[0]?.distance ?? Infinity
    })
    t.near('the tear, past the end of the scene\'s frame that has it, s', tear.at - first / 60, 0.5 * DIGIT, 0.5 * DIGIT)
    t.above('the frame before, the star stands outside its tidal radius, r_s', before, tidal)

    const passing = [{ name: 'Sun', mass: 1, radius: 0.5, heat: 5800 }, { name: 'Comet', mass: 0, radius: 0.05, closest: 5, eccentricity: 1.5, phase: -90 }]
    const pass = planFilm(filmOf({ blackHoleSize: 0, starSystem: passing }, { speed: 4, duration: 40, events: [{ event: 'closest', of: ['Comet', 'Sun'] }] }))
    t.near('a comet passes the Sun at its Closest, hole radii', Number(/([\d.]+) hole radii/.exec(pass.events[0].told)[1]), 5, 0.02)

    const FALL = [{ name: 'Sun', mass: 1, radius: 1, heat: 5800 }, { name: 'Moon', mass: 0, radius: 0.2, closest: 0.5, eccentricity: 0.9, phase: 180 }]
    const fall = planFilm(filmOf({ blackHoleSize: 0, starSystem: FALL }, { speed: 4, duration: 40, events: [{ event: 'taken' }] }))
    t.is('a moon whose orbit goes into the Sun', fall.events[0].told, 'Moon is taken by Sun')

    const transit = planFilm(filmOf(TRANSIT, { speed: 0.5, duration: 45, events: ['eclipse', 'eclipseEnd'].map(event => ({ event, of: ['Planet', 'Sun'] })) }))
    const [begins, ends] = transit.events
    t.is('the two in their order', `${begins.event} ${ends.event}`, 'eclipse eclipseEnd')
    // The round's length by Kepler's law, G M a half: 2 pi sqrt(a^3 / (G M)) r_s / c, and light's way in a second
    const system = transitScene(transit)
    const a = 6 * SHADOW_RADII
    const round = 2 * Math.PI * Math.sqrt(a ** 3 / 0.5) / system.pace
    // Seen from D off, the discs touch where the planet stands aside of the line by the sum of the two radii at its own depth
    const near = system.away - a
    // (a star of the hole's mass bends the light of its own face, which is seen the wider: facedRadius)
    const half = Math.asin((0.3 * SHADOW_RADII + facedRadius(SHADOW_RADII, 1) * near / system.away) / a)
    t.within('the transit, s, by the planet\'s round and the two radii', ends.at - begins.at, round * half / Math.PI, 0.03)
  })
  // How much of the system's time, r_s / c, a second of the film holds, and how far the camera stands from it, r_s
  function transitScene (plan) {
    const { scene, input } = sceneOf(m, plan.settings, { width: 640, height: 360 })
    Object.assign(input, filmInput(plan))
    scene.advance(0, input)
    const { system } = scene.frame
    return { pace: 0.5 * plan.settings.systemSpeed * scene.measure().world.light / system.unit, away: Math.hypot(...system.images[0].place[0].subarray(0, 3)) }
  }

  law('A film that names an event that never comes is refused and told how near it came, one that names a body there is not is told the bodies, and a mistake elsewhere is told with it', t => {
    const with1 = (settings, event, more) => refusal(filmOf(settings, { duration: 2, events: [event], ...more }))
    holds(t, 'no second hole', with1({}, { event: 'merger' }), ['merger never comes', 'companionSize is 0'])
    holds(t, 'a pair that never closes', with1({ ...PAIR, companionInspiral: 0 }, { event: 'merger' }), ['no nearer than 3 hole radii', 'companionInspiral is 0'])
    holds(t, 'a star that stays outside', with1({ ...TORN, orbitEccentricity: 0 }, { event: 'torn' }), ['torn never comes', 'of its tidal radius'])
    holds(t, 'stars that are points', with1({ ...TORN, orbitTidal: 0 }, { event: 'torn' }), ['orbitTidal is 0'])
    holds(t, 'a body nothing takes', with1(TRANSIT, { event: 'taken', of: 'Planet' }), ['taken of "Planet" never comes', 'Planet from Sun'])
    holds(t, 'two that go round on a circle', with1(TRANSIT, { event: 'closest', of: ['Planet', 'Moon'] }), ['no "Moon"', 'Sun, Planet'])
    holds(t, 'a planet seen from above', with1({ ...TRANSIT, starSystem: [PLANET[0], { ...PLANET[1], tilt: 0 }] }, { event: 'eclipse', of: ['Planet', 'Sun'] }), ['eclipse of "Planet" and "Sun" never comes'])
    holds(t, 'an event of another name', with1({}, { event: 'crash' }), ['no event is named "crash"', 'merger, torn'])
    holds(t, 'a mistake beside it', with1({}, { event: 'merger' }, { captions: [{ text: '' }] }), ['merger never comes', 'captions[0].text'])
  })

  law('A key may not move the event it hangs on: a move of Inspiral that ends at the merger is refused with both seconds, the same value held till then stands, a key at the event itself takes the star it tore out only after the tear, and so stands a key hung before it that moves the camera alone', t => {
    const keyed = keys => filmOf(PAIR, { tracks: { companionInspiral: keys } })
    holds(t, 'a move towards it', refusal(keyed([[0, 40], [{ event: 'merger' }, 10]])), ['merger moves by the very keys hung on it', 'hold'])
    const held = planFilm(keyed([[0, 40], [{ event: 'merger' }, 10, 'hold']]))
    t.is('held till then', held.events.length, 1)
    // A star taken out the moment it is torn was still there to be torn
    const gone = planFilm(filmOf(TORN, { speed: 4, duration: 30, tracks: { orbitCount: [[0, 1], [{ event: 'torn' }, 0, 'hold']] } }))
    t.is('no star from its tear on: the tear', gone.events[0].told, 'the tides tear a star apart')
    // A camera that comes in before it moves nothing of it
    const before = planFilm(filmOf(PAIR, { tracks: { cameraZoom: [[0, 1], [{ event: 'merger', after: -0.1 }, 2]] } }))
    t.near('a key a tenth of a second before it', before.events[0].at - before.tracks[0].times[1], 0.1, 1e-9)
  })

  law('A script hears the same second: at(event) gives it, at(event, after, play) plays there, wait(event) plays on to it; its film is held to that second, one whose bodies move after it was read is refused, and a mark of the event\'s name is the script\'s own', t => {
    const HEAD = `film(${JSON.stringify({ fps: 60, width: 640, height: 360, warmup: 0, settings: { ...STILL, ...PAIR } })})\n`
    const { film, marks } = writeFilm(`${HEAD}wait(0.5)
      const second = at('merger')
      at('merger', 0.5, () => { mark('half'); set({ cameraZoom: 2 }) })
      wait('merger', 1)
      mark('here')
      at(second, () => mark('there'))
      wait(1)`)
    const plan = planFilm(film)
    const [event] = plan.events
    t.is('the second at() gives', marks.there, event.at)
    t.near('what is played half a second after', marks.half - event.at, 0.5, 1e-9)
    t.near('its key', plan.tracks.find(track => track.key === 'cameraZoom').times.at(-1) - event.at, 0.5, 1e-9)
    t.near('where a wait for it plays on from', marks.here - event.at, 1, 1e-9)
    holds(t, 'the pair moved after', refusal(writeFilm(`${HEAD}at('merger')\nset({ companionInspiral: 20 })\nwait(12)`).film), ['written for merger at', 'before the at()'])
    let said = ''
    try {
      writeFilm(`${HEAD}wait(9)\nwait('merger')`)
    } catch (error) {
      said = error.message
    }
    holds(t, 'a wait for one gone by', said, ['line', 'merger comes at', 'played to 9 s'])
    const own = writeFilm(`${HEAD}wait(1)\nmark('merger')\nwait(1)\nat('merger', () => mark('own'))`)
    t.is('a mark named so', own.marks.own, 1)
  })
}
