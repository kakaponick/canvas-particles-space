// A render that stopped goes on from a file of its scene in another browser (src/lib/copy_file.ts), where all the file
// leaves out stands as a scene just made has it. So what a step leaves for a later one and the copy does not take shows
// here: two scenes of one film, the second made anew and handed the first's numbers as a file holds them, are stepped on
// side by side, and every number they hand the renderer is held to be the same. What the card keeps is `lab.mjs resume`'s.
import { sceneOf } from './stand_in.mjs'

export default function resume ({ law }, m) {
  const { planFilm, applyTracks } = m.film
  const { createFilmSteps, filmInput } = m.film_play
  const { tellState, layState } = m.state_file
  const { copyState, putState } = m.state_copy

  const FPS = 30
  const filmOf = (settings, { tracks, preset, inset, at = 20, on = 12 } = {}) => ({
    at,
    on,
    film: {
      duration: (at + on + 1) / FPS, fps: FPS, width: 640, height: 360, seed: 1, settle: false,
      settings: { numParticles: 200, ...settings }, ...(preset ? { preset } : {}), ...(tracks ? { tracks } : {}), ...(inset ? { inset } : {})
    }
  })
  // The particles' records go up as they are born; the palette is a sampler
  const UNREAD = new Set(['field', 'palette', 'step.palette'])
  const compare = (mine, theirs, path, wrong) => {
    if (Object.is(mine, theirs) || typeof mine === 'function' || UNREAD.has(path)) return
    if (mine === null || theirs === null || typeof mine !== 'object' || typeof theirs !== 'object') {
      wrong.push(`${path} ${mine} for ${theirs}`)
    } else if (ArrayBuffer.isView(mine)) {
      if (mine.length !== theirs.length) wrong.push(`${path}, ${mine.length} long for ${theirs.length}`)
      for (let k = 0; k < mine.length; k++) if (!Object.is(mine[k], theirs[k])) wrong.push(`${path}.${k} ${mine[k]} for ${theirs[k]}`)
    } else {
      for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)])) compare(mine[key], theirs[key], path ? `${path}.${key}` : key, wrong)
    }
  }
  const made = source => {
    const plan = planFilm(source)
    applyTracks(plan, 0)
    const { scene } = sceneOf(m, plan.settings, { width: 640, height: 360, unsettled: true })
    const input = filmInput(plan)
    const steps = createFilmSteps(plan, input, time => applyTracks(plan, time))
    steps.start(scene)
    return { scene, input, frame: index => { applyTracks(plan, index / plan.fps); steps.frame(scene, index, true) } }
  }
  const carried = (state, names) => {
    const out = { pieces: [], size: 0 }
    const tree = JSON.parse(JSON.stringify(tellState(state, out, names)))
    const bytes = new Uint8Array(out.size)
    let from = 0
    for (const piece of out.pieces) {
      bytes.set(piece, from)
      from += piece.byteLength
    }
    return [tree, bytes]
  }
  // The numbers the second scene hands the renderer otherwise than the first, at the first frame after the copy that has any
  const parted = ({ film, at, on }) => {
    const first = made(film)
    for (let index = 0; index < at; index++) first.frame(index)
    const left = first.scene.save()
    const file = carried(left.numbers, first.scene.names)
    const second = made(film)
    if (left.second) second.scene.openSecond(second.input)
    const mine = second.scene.save()
    mine.numbers = layState(...file, mine.numbers, second.scene.names)
    const back = second.scene.load(mine)
    const wrong = []
    for (let index = at; index < at + on && wrong.length === 0; index++) {
      first.frame(index)
      second.frame(index)
      compare(first.scene.frame, second.scene.frame, '', wrong)
      if (left.second) compare(left.second.frame, mine.second.frame, 'second', wrong)
      if (wrong.length > 0) wrong.push(`at frame ${index - at + 1} after the copy`)
    }
    return { back, wrong }
  }

  const half = (key, on) => ({ [key]: [[0, 0], [0.5, 0], [0.7, on]] })
  const STAR = [{ name: 'Star', mass: 0.3, radius: 0.8, closest: 13, heat: 5800 }, { name: 'World', mass: 0.001, radius: 0.3, closest: 5, tilt: 80, phase: 120 }]
  const FILMS = [
    ['the defaults', filmOf({})],
    ...(process.env.RESUME_ALL ? ['Nature', 'Schwarzschild', 'Kerr', 'White Hole', ...m.preset_scenes.SCENE_PRESETS.map(preset => preset.name)] : ['Merger', 'Supernova', 'Whole Earth']).map(name => [`the preset ${name}`, filmOf({}, { preset: name })]),
    ['a shape the field holds', filmOf({ blackHoleX: 0.84, blackHoleY: 0.72, blackHoleSize: 5, gravityReach: 5, shape: 1, shapeShare: 0.6, shapeSize: 0.45, shapeA: 'O' })],
    ['a star torn after the copy', filmOf({}, { preset: 'Tidal Disruption', at: 30, on: 60 })],
    ['a second hole that comes and turns', filmOf({ companionDistance: 12 }, { tracks: half('companionSize', 0.6) })],
    ['two holes that merge before the copy', filmOf({ companionSize: 0.8, companionDistance: 3 }, { at: 90 })],
    ['a star system', filmOf({ starSystem: STAR, orbitCount: 3 })],
    ['a star seen near, a world before it, a neutron star and its neighbour', filmOf({ neutronBeam: 1, starSystem: [{ name: 'Dead', face: 'neutron', stead: 'main', radius: 1.35 }, { name: 'Neighbour', face: 'donor', mass: 0.7, radius: 9, closest: 20, heat: 4100 }, { name: 'Earth', face: 'planet', closest: 60 }, { name: 'Sun', face: 'sun', mass: 0.0001, radius: 2, closest: 90 }] })],
    ['a pair with a second camera on it in an inset', filmOf({ companionSize: 0.7, orbitCount: 3 }, { inset: { at: [0.8, 0.2], size: 0.3, settings: { cameraPitch: 80, cameraSpin: 30 } } })],
    ['every mark of the sheet', filmOf({ blackHoleSpin: 0.9, lightPath: 1, spinAxisLine: 1, dragRings: 1, gridBeams: 1, gridFront: 1, gridFrontPhotons: 1 }, { preset: 'Gravity Well' })],
    ['the field grown half way, its colours drawn', filmOf({}, { tracks: { numParticles: [[0, 200], [0.5, 200], [1, 900]] } })],
    ['a camera that turns, leans and shakes', filmOf({ cameraBank: 1 }, { tracks: { cameraYaw: [[0, 0], [1, 100]], blast: [[0, 0], [1, 1.5]] } })]
  ]

  law('A scene just made and handed the numbers a render left in its file goes on as the scene that left them: every number of every frame after is the same, over the defaults, every preset and what a film turns on', FILMS, (t, [what, source]) => {
    const { back, wrong } = parted(source)
    t.is(`${what}: the copy fits`, back, true)
    t.is(`${what}: numbers that part`, wrong.length > 3 ? `${wrong.slice(0, 3).join('; ')} and ${wrong.length - 3} more` : wrong.join('; ') || 'none', 'none')
  })

  // A copied view's moment (scene_moment.ts): the text goes to a scene of another seed that has run on its own, in a window twice as
  // large, started again as the page starts it. Red where a clock of the main thread is missing from `clocksOf`
  const settled = settings => {
    const { scene, input } = sceneOf(m, { numParticles: 200, blackHoleFollowing: false, ...settings }, { width: 640, height: 360, unsettled: true })
    return { scene, input }
  }
  const go = ({ scene, input }, steps) => { for (let step = 0; step < steps; step++) scene.advance(1 / 60, input) }
  const presetOf = name => m.preset_scenes.SCENE_PRESETS.find(({ name: own }) => own === name)?.sets ?? {}
  const MOMENTS = [
    ['the camera, a planet, a neutron star and the sheet on their clocks', { cameraSpin: 20, neutronTurn: 1, planetSpin: 30, blackHoleSpin: 0.9, dragRings: 1, shakeRate: 2 }],
    ['a nebula that drifts, in a window as large', { nebula: 1, nebulaDrift: 5, cameraYaw: 30 }, 45, 1],
    ['two holes that close in', { companionSize: 0.7, companionDistance: 6, companionInspiral: 1, blackHoleSpin: 0.6 }],
    ['two holes that have become one', { companionSize: 0.8, companionDistance: 3, companionInspiral: 1 }, 90],
    ['stars round a hole that spins', { orbitCount: 12, blackHoleSpin: 0.7 }],
    ['a star system and stars', { starSystem: m.star_system.starSystemText([{ name: 'Star', closest: 12, mass: 0.05, radius: 1 }]), orbitCount: 3 }],
    ...['Spiral Galaxy', 'Globular Cluster', 'Sun', 'Planetary System'].map(name => [`the preset ${name}`, presetOf(name)])
  ]
  law('A scene started again at the moment a copied view tells goes on as the one it was copied from, in a window twice as large: every clock, body and star of the main thread, after another second', MOMENTS, (t, [what, asked, before = 45, times = 2]) => {
    // The nebula drifts in pixels a second, the page's own by default: a wider window turns it slower
    const settings = times === 1 ? asked : { ...asked, nebulaDrift: 0 }
    const first = settled(settings)
    go(first, before)
    const words = JSON.stringify(first.scene.tellMoment())
    const moment = m.scene_moment.readMoment(JSON.parse(words))
    const other = settled(settings)
    other.scene.reseed(99)
    other.scene.resize(640 * times, 360 * times, 1, true)
    go(other, 7)
    other.scene.reseed(moment.seed)
    other.scene.restart(other.input)
    t.is(`${what}: laid`, other.scene.layMoment(moment, other.input), true)
    t.is(`${what}: told again, the same words`, JSON.stringify(other.scene.tellMoment()) === words, true)
    go(first, 60)
    go(other, 60)
    let most = 0
    let where = ''
    const part = (one, two, path) => {
      if ((one ?? 0) !== null && typeof (one ?? 0) === 'number' && typeof (two ?? 0) === 'number') {
        const apart = Math.abs((one ?? 0) - (two ?? 0)) / Math.max(Math.abs(one ?? 0), 1)
        if (apart > most) [most, where] = [apart, path]
      } else if (one && two && typeof one === 'object') for (const key of new Set([...Object.keys(one), ...Object.keys(two)])) part(one[key], two[key], `${path}.${key}`)
      else if ((one ?? null) !== (two ?? null)) [most, where] = [Infinity, path]
    }
    part(first.scene.tellMoment(), other.scene.tellMoment(), '')
    // Nine digits of the text, grown by a second of orbits
    t.below(`${what}: the most a number is apart${where && `, ${where}`}`, most, 1e-5)
    const broken = { ...moment, own: { ...moment.own, time: 'soon' } }
    t.is(`${what}: a moment of another shape is refused`, other.scene.layMoment(broken, other.input), false)
  })

  law('A copy told as a file comes back in place: an object reached twice is one, two that were one at the start part, a number JSON has no word for keeps itself, and what nothing names is refused by its place', t => {
    const shared = { x: 1 }
    const first = { a: shared, b: shared, list: [NaN, -0, Infinity, undefined, null, 'word'], typed: Float32Array.of(1.5, -2), grown: new Float64Array(5).fill(7) }
    const start = { x: 0 }
    const second = { a: start, b: { x: 9 }, list: [], typed: new Float32Array(2), grown: new Float64Array(2), stray: 1 }
    const { typed } = second
    const carry = (from, to) => putState(layState(...carried(copyState([from])), copyState([to])))
    carry(first, second)
    t.is('one object stays one, in the place of the first', second.a === second.b && second.a === start && start.x === 1, true)
    t.is('the list', second.list.map(item => Object.is(item, -0) ? '-0' : String(item)).join(), 'NaN,-0,Infinity,undefined,null,word')
    t.is('the typed array is the one that stood there', second.typed === typed && typed.join() === '1.5,-2', true)
    t.is('one that grew', second.grown.join(), '7,7,7,7,7')
    t.is('a key the file has not', 'stray' in second, false)
    const parting = { a: start, b: start }
    carry({ a: { x: 1 }, b: { x: 2 } }, parting)
    t.is('two that were one', `${parting.a.x} ${parting.b.x}`, '1 2')
    // A part of the scene told inside another part first
    const table = Float64Array.of(3, 4)
    const own = new Float64Array(2)
    const reads = { table: new Float64Array(2) }
    putState(layState(...carried(copyState([{ table }, table])), copyState([reads, own])))
    t.is('a part told inside another comes back as itself', reads.table === own && own.join() === '3,4', true)
    let refused = ''
    try { carry({ deep: [new Map()] }, {}) } catch (error) { refused = error.message }
    t.is('a Map, by its place', refused.includes('#0.deep[0] (Map)'), true)
  })
}
