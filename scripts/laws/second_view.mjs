// A second view of one matter (src/lib/second_view.ts, scene.ts) and the film's inset that asks for it (film_inset.ts): the matter
// and the first view are the numbers they are with no second one, a scene with none makes nothing for it, an inset has a camera
// of its own and nothing else, and its programs are built before the film begins. What each view draws is the card's to tell:
// `node scripts/lab.mjs views`.
import { sceneOf, standIn } from './stand_in.mjs'

export default function secondView ({ law }, m) {
  const { planFilm, applyTracks } = m.film
  const { INSET_KEYS, insetInput, layInset } = m.film_inset
  const { createFilmSteps, filmInput } = m.film_play
  const { filmPrograms } = m.film_programs
  const { settingsPrograms } = m.scene_programs
  const { matchState, secondScale } = m.second_view

  // Every number of a graph, in its own order, each object once
  const numbers = value => {
    const met = new Set()
    const out = []
    const walk = one => {
      if (typeof one === 'number') out.push(one)
      else if (ArrayBuffer.isView(one) && !(one instanceof DataView)) out.push(...one)
      else if (one && typeof one === 'object' && !met.has(one)) {
        met.add(one)
        for (const key in one) walk(one[key])
      }
    }
    walk(value)
    return out
  }
  const apart = (a, b) => a.length === b.length ? a.filter((value, i) => !Object.is(value, b[i])).length : NaN

  const TOP = { cameraPitch: 80, cameraYaw: -30, cameraZoom: 1.4 }
  const FLIGHT = {
    earthFlight: 1, earthHeight: 400, earthTime: 100, fieldEnabled: false, starSystem: [
      { name: 'Earth', face: 'earth', mass: 1e-6, radius: 0.5, closest: 9 }, { name: 'Moon', mass: 1e-8, radius: 0.2, closest: 12, phase: 20 }, { name: 'Sun', mass: 1e-3, radius: 1, closest: 30, heat: 5800 }
    ]
  }
  const SCENES = [
    ['the defaults, the camera swaying', { cameraFloat: 3, cameraSpin: 40 }],
    ['a pair that turns, a blast between the two', { companionSize: 0.7, companionSpeed: 1, companionTilt: 60, blast: 2 }],
    ['a sheet with matter, photons and beams, a spin and stars', { gridSheet: 0.6, gridRide: 0.5, gridFrontPhotons: 1, gridBeams: 1, blackHoleSpin: 0.9, orbitCount: 6 }],
    ['a star system with a neutron star', { starSystem: [{ name: 'Dead', face: 'neutron', stead: 'main', radius: 1.35 }, { name: 'Star', mass: 0.3, radius: 0.8, closest: 13, heat: 5800 }] }],
    ['a flight round the real Earth on its orbit, a moon and a sun by it', FLIGHT]
  ].map(([what, settings]) => [what, { numParticles: 200, ...settings, ...settings.starSystem && { starSystem: m.star_system.starSystemText(settings.starSystem) } }])
  const MADE = ['texImage2D', 'texImage3D', 'texStorage2D', 'texStorage3D', 'bufferData', 'linkProgram']
  // A scene of 24 frames, its second view on from frame 6 to 14 where it has one: the numbers of the first's frame at each, and
  // the calls of the last
  const run = (settings, seconded) => {
    const calls = []
    const { scene, input } = sceneOf(m, settings, { width: 640, height: 360, calls })
    const second = { ...input, settings: { ...input.settings, ...TOP }, x: 0.8, y: 0.2, width: 0.34, height: 0.34, drawn: true, shown: true }
    const frames = []
    const made = []
    for (let frame = 0; frame < 24; frame++) {
      input.second = seconded && frame >= 6 && frame < 14 ? second : null
      calls.length = 0
      scene.advance(1 / 60, input)
      frames.push(numbers(scene.frame))
      made.push(calls.filter(([name]) => MADE.includes(name)).length)
    }
    return { frames, made, last: calls.map(([name]) => name).join(' ') }
  }

  law('A second view changes no number of the matter or of the first view, as it begins, while it stands and after it has gone, and a frame after it asks the card for what a scene that never had one does', SCENES, (t, [what, settings]) => {
    const alone = run(settings, false)
    const beside = run(settings, true)
    t.above(`${what}: numbers of a frame held`, alone.frames[0].length, 1000)
    t.is('numbers apart over 24 frames', alone.frames.reduce((sum, frame, i) => sum + apart(frame, beside.frames[i]), 0), 0)
    t.is('textures, buffers and programs made in frames 16 to 24, with none and with one gone', `${alone.made.slice(15).join('')} ${beside.made.slice(15).join('')}`, `${'0'.repeat(9)} ${'0'.repeat(9)}`)
    t.above('made as it begins', beside.made[6], alone.made[6])
    t.is('the calls of the last frame are the same', alone.last === beside.last, true)
  })

  law('Beside a flight round the real Earth a second view of the first\'s own camera goes with the Earth\'s row too: it tells the card nothing of the bodies the first does not, and another camera\'s does', t => {
    const settings = { ...FLIGHT, starSystem: m.star_system.starSystemText(FLIGHT.starSystem) }
    // What the last of 20 frames told of the bodies, each number once
    const told = camera => {
      const calls = []
      const { scene, input } = sceneOf(m, settings, { width: 640, height: 360, calls })
      input.second = camera && { ...input, settings: { ...input.settings, ...camera }, x: 0.5, y: 0.5, width: 1, height: 1, drawn: true, shown: true }
      const out = new Set()
      calls.push = ([name, args]) => {
        if (/^uniform/.test(name) && /^u_body/.test(args[0]?.name)) out.add([name, args[0].name, ...args.slice(1).map(value => ArrayBuffer.isView(value) ? value.join() : value)].join(' '))
        return 0
      }
      for (let frame = 0; frame < 20; frame++) {
        out.clear()
        scene.advance(1 / 60, input)
      }
      return out
    }
    const alone = told(null)
    const more = camera => [...told(camera)].filter(one => !alone.has(one)).length
    t.above('numbers of the bodies a frame tells', alone.size, 4)
    t.is('more of them with the first\'s own camera beside it', more({}), 0)
    t.above('and with one that looks elsewhere', more({ cameraLookYaw: 5 }), 0)
  })

  law('A view\'s numbers brought to another\'s are written in place, what is shared handed over, so what held them goes on holding them', t => {
    const shared = { table: 1 }
    const from = { time: 2, place: new Float64Array([1, 2]), list: [{ x: 3 }], shared, none: null }
    const place = new Float64Array(2)
    const row = { x: 0 }
    const to = { time: 0, place, list: [row], shared: { table: 0 }, none: 4 }
    matchState(to, from, new Set([shared]))
    t.is('the numbers', JSON.stringify([to.time, [...to.place], to.list, to.none]), JSON.stringify([2, [1, 2], [{ x: 3 }], null]))
    t.is('the typed array and the row are the ones there were', to.place === place && to.list[0] === row, true)
    t.is('what is shared is the other\'s own', to.shared === shared, true)
    t.is('the other\'s array stays its own', to.place !== from.place, true)
    t.is('device pixels of a view for each of the screen\'s, a window of 0.2 by 0.5', secondScale({ width: 0.2, height: 0.5 }), 0.5)
  })

  const filmOf = (inset, more = {}) => ({ duration: 6, fps: 30, width: 1600, height: 900, warmup: 0, settings: { numParticles: 200, companionSize: 0.7 }, inset, ...more })
  const refusal = source => {
    try {
      planFilm(source)
    } catch (error) {
      return error.message
    }
    return ''
  }

  law('An inset is a window with a camera of its own: a third of the frame in the upper right where it says nothing, the film\'s settings and tracks but for its camera\'s, and any other setting of its own is refused by name', t => {
    const { inset } = planFilm(filmOf({}))
    t.is('its sides', `${inset.width} by ${inset.height}`, '0.34 by 0.34')
    t.near('its margin above, a share of the short side', inset.y - inset.height / 2, 0.03, 1e-12)
    t.near('and to the right, as many pixels', (1 - inset.x - inset.width / 2) * 1600, 0.03 * 900, 1e-9)
    t.is('keys that are not the camera\'s', INSET_KEYS.filter(key => !key.startsWith('camera')).join(', ') || 'none', 'none')
    for (const [part, given] of [['settings', { blackHoleSize: 3 }], ['tracks', { gravityStrength: [[0, 1], [1, 2]] }]]) {
      const key = Object.keys(given)[0]
      t.is(`${key} of its ${part}: refused by its name`, refusal(filmOf({ [part]: given })).includes(`inset.${part}.${key}`), true)
    }
    t.is('a film with no inset asks for no second view', filmInput(planFilm(filmOf(undefined))).second, null)

    // The film's tracks move both, its camera's only the first where the inset has the key
    const plan = planFilm(filmOf({ from: 2, to: 5, settings: { cameraPitch: 80 }, tracks: { cameraZoom: [[0, 1], [6, 2.5]] } },
      { tracks: { cameraPitch: [[0, 0], [6, 60]], cameraYaw: [[0, 0], [6, 60]], companionDistance: [[0, 4], [6, 10]] } }))
    const second = insetInput(plan, { x: 0, y: 0 })
    const at = time => {
      applyTracks(plan, time)
      layInset(second, plan, time)
      return second
    }
    const half = at(3).settings
    t.is('its pitch at 3 s, its own', half.cameraPitch, 80)
    t.is('its yaw, the film\'s track', half.cameraYaw, plan.settings.cameraYaw)
    t.is('the pair\'s distance, the film\'s', half.companionDistance, plan.settings.companionDistance)
    t.near('its zoom, its own track', half.cameraZoom, 1.75, 0.011)
    t.is('shown before, in and after its seconds', [1.9, 2, 4.9, 5].map(time => at(time).shown).join(' '), 'false true true false')
    t.is('drawn before it is shown, so its trails are whole', at(1.9).drawn, true)
    t.is('and not after', at(5).drawn, false)
  })

  law('A film waits for the programs its inset\'s camera takes: one that falls into the hole, one in motion and one that a blast comes to half way, and no frame hands the driver one', [
    ['a camera that falls', filmOf({ tracks: { cameraFall: [[0, 0], [1, 0], [1.2, 4]] } }, { duration: 2, settings: { numParticles: 200 } })],
    ['a camera in motion over a traced disc', filmOf({ settings: { cameraPitch: 70, cameraOwnSpeed: 1 } }, { duration: 2, settings: { numParticles: 200, flowA: 1, flowTrace: 1 } })],
    ['a blast seen twice', filmOf({ from: 1, settings: TOP }, { duration: 2, tracks: { blast: [[0, 0], [1, 0], [1.2, 2]] } })]
  ], (t, [what, source]) => {
    const plan = planFilm(source)
    const programs = filmPrograms(plan)
    const calls = []
    applyTracks(plan, 0)
    const input = filmInput(plan)
    const scene = m.scene.createScene(standIn(640, 360, calls), 1, input)
    scene.resize(640, 360, 1, true)
    scene.ready(true)
    scene.expect(programs)
    scene.waiting()
    const steps = createFilmSteps(plan, input, time => applyTracks(plan, time))
    steps.start(scene)
    const late = []
    let drawn = 0
    for (let index = 0; index < plan.frames; index++) {
      calls.length = 0
      steps.frame(scene, index)
      if (calls.some(([name]) => name === 'linkProgram')) late.push(`${(index / plan.fps).toFixed(2)} (${calls.filter(([name]) => name === 'linkProgram').length})`)
      if (calls.some(([name]) => name === 'blitFramebuffer')) drawn++
    }
    t.is(`${what}: the seconds a program was started at`, late.join(', ') || 'none', 'none')
    t.above('frames its window was laid in', drawn, 20)
    t.is('the programs of the film\'s own first settings are among them', settingsPrograms(plan.settings, false).variants.every(variant => programs.variants.includes(variant)), true)
  })
}
