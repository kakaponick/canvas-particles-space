// Which programs a film waits for before its first frame (src/lib/film_programs.ts). Direct3D's compiler takes some
// twenty seconds over each variant of the composite, one after another, so a program named for nothing is a film that
// comes that much later, and one left out holds the page still in the middle of it. Held on the scene itself, run on the
// stand-in for the card: the film's list is handed to it, every program of the list built, and the film's frames played,
// where every program handed to the driver from then on is one the list missed.
import { sceneOf, standIn } from './stand_in.mjs'

export default function filmPrograms ({ law }, m) {
  const { filmPrograms, programsLacking, layableNow } = m.film_programs
  const { settingsPrograms } = m.scene_programs
  const { PROGRAM_PARTS, filmProgramsTotal } = m.particle_renderer
  const { planFilm, applyTracks } = m.film

  const FPS = 30
  const filmOf = (settings = {}, tracks = undefined, preset = undefined) =>
    ({ duration: 2, fps: FPS, width: 640, height: 360, seed: 1, settings: { numParticles: 200, ...settings }, ...(preset ? { preset } : {}), ...(tracks ? { tracks } : {}) })
  const partsOf = programs => Object.keys(PROGRAM_PARTS).filter(name => programs.parts.includes(name))
  const text = values => values.join(', ') || 'none'

  // A film's scene, handed its list and every program of it built, then its frames: the programs its wait started, and
  // those a frame handed the driver after it, by the second it was drawn at
  const played = source => {
    const plan = planFilm(source)
    const programs = filmPrograms(plan)
    applyTracks(plan, 0)
    const calls = []
    const { scene, input } = sceneOf(m, plan.settings, { width: 640, height: 360, calls, unsettled: !plan.settle })
    const linked = () => calls.filter(([name]) => name === 'linkProgram').length
    input.settings = plan.settings
    scene.expect(programs)
    const told = scene.programs()
    scene.waiting()
    // with those of the film's first settings, handed over as the scene was made: its composite's, and its step's past
    const first = settingsPrograms(plan.settings, !plan.settle)
    const started = linked() + first.variants.length + first.pasts.length
    const late = []
    for (let index = 0; index < plan.frames; index++) {
      calls.length = 0
      applyTracks(plan, index / plan.fps)
      scene.advance(index === 0 ? 0 : 1 / plan.fps, input)
      if (linked() > 0) late.push(`${linked()} at ${(index / plan.fps).toFixed(2)} s`)
    }
    return { programs, started, told, late }
  }

  // The scenes a film may be made of: the defaults, each preset, and films that turn an effect on on the way
  const half = (key, on) => ({ [key]: [[0, 0], [1, 0], [1.2, on]] })
  const STAR = [{ name: 'Star', mass: 0.3, radius: 0.8, closest: 13, heat: 5800 }]
  // A neutron star in the hole's stead
  const DEAD_BODY = { name: 'Dead', face: 'neutron', stead: 'main', radius: 1.35 }
  const DEAD = { starSystem: [DEAD_BODY] }
  // A neighbour star that feeds the hole, and one that feeds the dead one in its place
  const FEEDS = { name: 'Neighbour', face: 'donor', mass: 0.7, radius: 9, closest: 20, heat: 4100 }
  const FED = { starSystem: [DEAD_BODY, FEEDS] }
  // The Blast Clock from before the blast past the age at which the reverse shock is through the ejecta: every part of a
  // supernova comes on, the haze goes out again
  const AGES = { blast: [[0, 0], [2, 16]] }
  // A star seen near, and the same behind a body that covers all of it
  const NEAR = { name: 'Sun', face: 'sun', mass: 0.0001, radius: 2, closest: 13 }
  const COVERED = { blackHoleSize: 0, gridLatticeUnit: 0.01, cameraYaw: 0, cameraPitch: 0, starSystem: [NEAR, { name: 'Moon', mass: 0, radius: 1.2, closest: 44.4, tilt: 90, phase: 90 }] }
  // A neutron star far out on a pair's orbit and a star before its blast at the pair's centre
  const APART = { ...DEAD, supernova: 1, star: 1, companionSize: 1, companionDistance: 60 }
  const REAL_EARTH = { name: 'Earth', face: 'earth', mass: 0.00052, radius: 1 }
  const FILMS = [
    ['the defaults', filmOf()],
    ...['Nature', 'Schwarzschild', 'Kerr', 'White Hole', ...m.preset_scenes.SCENE_PRESETS.map(preset => preset.name)].map(name => [`the preset ${name}`, filmOf({}, undefined, name)]),
    ['a neutron star half way', filmOf({}, { starSystem: [[0, []], [1, []], [1.2, [DEAD_BODY]]] })],
    ['its beams half way', filmOf(DEAD, half('neutronBeam', 1))],
    ['a neutron star beside a hole', filmOf({ starSystem: [{ name: 'Far', face: 'neutron', closest: 13, mass: 0.3, radius: 0.5 }] })],
    ['a neighbour star half way', filmOf({}, { starSystem: [[0, []], [1, [FEEDS]]] })],
    ['a neutron star fed by a neighbour, a traced disc and a mapped planet on an orbit', filmOf({ starSystem: [DEAD_BODY, FEEDS, { name: 'Earth', face: 'planet', closest: 60 }], neutronBeam: 1, flowA: 1, flowTrace: 1 })],
    ['a neighbour star that feeds a body of its list', filmOf({ blackHoleSize: 0, starSystem: [...STAR, FEEDS] })],
    ['a neighbour star that feeds a body far from the hole', filmOf({ starSystem: [{ ...STAR[0], closest: 90 }, { ...FEEDS, closest: 5, round: 'Star' }] })],
    ['a star seen near half way', filmOf({}, { starSystem: [[0, []], [1, []], [1.2, [NEAR]]] })],
    ['its corona laid bare', filmOf(COVERED)],
    ['the far ultraviolet half way', filmOf({ starSystem: [NEAR] }, half('sunSeen', 1))],
    ['the Earth half way', filmOf({ blackHoleSize: 0 }, { starSystem: [[0, []], [1, []], [1.2, [REAL_EARTH]]] })],
    ['two of them half way, a hole beside them', filmOf({}, { starSystem: [[0, []], [1, []], [1.2, [{ ...REAL_EARTH, closest: 40 }, { ...REAL_EARTH, name: 'Other', closest: 90 }]]] })],
    ['the Earth before the scene\'s own camera', filmOf({ blackHoleSize: 0, starSystem: [REAL_EARTH, { name: 'Sun', closest: 90, radius: 1, heat: 5772 }], earthFlight: 0 })],
    ['a galaxy half way', filmOf({}, half('galaxy', 1))],
    ['a star cluster half way', filmOf({}, half('cluster', 1))],
    ['two galaxies that meet, half way', filmOf({}, half('meet', 1))],
    ['the traced disc half way', filmOf({ flowA: 1 }, half('flowTrace', 1))],
    ['a blast half way', filmOf({}, half('blast', 2))],
    ['a blast round a second hole half way', filmOf({ companionSize: 0.5 }, half('blast', 2))],
    ['a supernova half way', filmOf({ supernova: 1 }, half('blast', 2))],
    ['a supernova whose clock runs from the star to an old shock', filmOf({ supernova: 1, star: 1 }, AGES)],
    ['the same with dust the flash lights, under a telescope\'s sky', filmOf({ supernova: 1, star: 1, dustVolume: 1, starTelescope: 1 }, AGES)],
    ['a blast in thin gas that grows dense half way, the haze lit by it',filmOf({ supernova: 1, blast: 8 }, { supernovaGas: [[0, 0.01], [1, 0.01], [1.2, 3000]] })],
    ['the haze between the shocks lit half way', filmOf({ supernova: 1, blast: 8, supernovaHaze: 0 }, half('supernovaHaze', 1))],
    ['dust in space alone', filmOf({ dustVolume: 1 })],
    ['dust in space half way', filmOf({}, half('dustVolume', 1))],
    ['a fall into the hole half way', filmOf({}, half('cameraFall', 4))],
    ['a second hole half way', filmOf({}, half('companionSize', 0.6))],
    ['stars in orbit round a spin half way', filmOf({ orbitCount: 4 }, half('blackHoleSpin', 0.9))],
    ['photons, beams, the field\'s ring and a path of light half way', filmOf({}, { ...half('gridFrontPhotons', 1), ...half('gridBeams', 1), ...half('lightPath', 1) })],
    ['a star system come half way and gone after', filmOf({}, { starSystem: [[0, []], [1, STAR], [1.5, []]] })],
    ['a star system seen by a falling camera', filmOf({ starSystem: STAR, cameraFall: 4 })],
    // The heavy body holds the hole behind the camera, then swings it out before it
    ['a neutron star a heavy body carries past the camera, under a telescope\'s sky', filmOf({
      starTelescope: 1, blackHoleSize: 6, starSystem: [DEAD_BODY, { name: 'Heavy', mass: 100, radius: 0.5, closest: 30, tilt: 90, phase: 0, heat: 5800 }]
    })],
    // Space that shrinks past its horizon shows no hole, and what stands at the centre all the same
    ['a neutron star fed by a neighbour in a space that shrinks', filmOf({ ...FED, expansion: -2 })],
    ['a neutron star behind a star before its blast in a space that shrinks faster', filmOf({ ...DEAD, supernova: 1, star: 1, expansion: -8 })],
    ['a neutron star in a supernova in a space that shrinks', filmOf({ ...DEAD, supernova: 1, blast: 2, expansion: -2 })],
    ['a neutron star fed by a neighbour in a space that shrinks, under a telescope\'s sky', filmOf({ starTelescope: 1, ...FED, expansion: -2 })],
    ['a neutron star fed by a neighbour as space begins to shrink half way', filmOf({ ...FED }, half('expansion', -8))],
    // A second hole, or a heavy body, carries the first off the centre: either may stand before the camera without the other
    ['a neutron star a second hole carries past the camera, a star before its blast between the two', filmOf(APART)],
    ['the same under a telescope\'s sky', filmOf({ ...APART, starTelescope: 1 })],
    ['a neutron star before a camera that has the star between the two behind it', filmOf({ ...APART, cameraYaw: 90, cameraLookYaw: 100 })],
    ['the same with a telescope\'s sky', filmOf({ ...APART, cameraYaw: 90, cameraLookYaw: 100, starTelescope: 1 })],
    // A hole that has not formed is none
    ['a neutron star whose hole forms half way', filmOf({ ...DEAD, starTelescope: 1, supernova: 1, star: 1, blackHoleFormed: 0 }, half('blackHoleFormed', 1))]
  ]

  law('Every program a frame of a film is drawn with is built before its first frame: for the defaults, every preset and a film that turns an effect on half way, no frame hands the driver a program', FILMS, (t, [what, source]) => {
    const { late } = played(source)
    t.is(`${what}: programs a frame started`, late.join('; ') || 'none', 'none')
  })

  law('The film of the default scene waits for no program of an effect it has not: none of the supernova\'s, the neighbour star\'s, the echo\'s, the flows\', the sun\'s, the Earth\'s, the cluster\'s, the galaxy\'s and a star system\'s, and no variant of the composite', t => {
    const programs = filmPrograms(planFilm(filmOf()))
    const NOT = ['supernova', 'donor', 'echoTable', 'echoSheet', 'flows', 'disc', 'sun', 'earth', 'cluster', 'galaxy', 'meet', 'system']
    t.is('parts it has not', text(partsOf(programs).filter(name => NOT.includes(name))), 'none')
    t.is('variants of the composite', text([...programs.variants]), 'none')
    t.is('variants of the step', programs.steps.length, 1)
    t.is('the step\'s variant with a star system\'s bodies', programs.steps.some(gates => (gates & m.step_gates.STEP_SYSTEM) !== 0), false)
  })

  law('A film whose "settle" is false waits for the step of its frames and for none of a past, which a film that says nothing waits for in every variant its frames take, and the one is another film to the other\'s player', t => {
    const orbits = filmOf({}, { orbitalStrength: [[0, 0], [1, 0], [1.2, 40]], blackHoleSpin: [[0, 0], [1, 0], [1.2, 0.9]] })
    const settled = filmPrograms(planFilm(orbits))
    const born = filmPrograms(planFilm({ ...orbits, settle: false }))
    t.above('the step\'s variants its frames take', settled.steps.length, 1)
    t.is('the past\'s, with nothing said', text(settled.pasts), text(settled.steps))
    t.is('the step\'s variants with "settle" false', text(born.steps), text(settled.steps))
    t.is('the past\'s', text(born.pasts), 'none')
    t.is('whether the first lacks a program of the second', programsLacking(born, settled), false)
    t.is('and the second one of the first', programsLacking(settled, born), true)
  })

  // 33 lays the disc beside the layers, 32 the layers alone, 1 the disc; 0, neither, every scene has
  law('A film waits for the traced disc\'s variant of the composite where the hole is in sight, and a neutron star asks for no variant: its face and its beams are programs of the star system\'s own', t => {
    const variants = settings => text([...filmPrograms(planFilm(filmOf(settings))).variants].sort((a, b) => a - b))
    t.is('a neutron star\'s', variants(DEAD), 'none')
    t.is('with its beams', variants({ ...DEAD, neutronBeam: 1 }), 'none')
    t.is('beside a near star', variants({ neutronBeam: 1, starSystem: [DEAD_BODY, NEAR] }), 'none')
    const parts = settings => text(partsOf(filmPrograms(planFilm(filmOf(settings)))).filter(name => ['system', 'neutron', 'pulsar', 'sun'].includes(name)))
    t.is('its parts', parts(DEAD), 'system, neutron')
    t.is('with its beams', parts({ ...DEAD, neutronBeam: 1 }), 'system, neutron, pulsar')
    t.is('a star\'s of the same list, the beams asked for', parts({ starSystem: STAR, neutronBeam: 1 }), 'system')
    t.is('a near star\'s', parts({ starSystem: [NEAR] }), 'system, sun')
    t.is('no list, the beams asked for', parts({ neutronBeam: 1 }), 'none')
  })

  law('A film waits for what its tracks and the viewer\'s settings open and no more: an effect on by a track names its programs alone, one the viewer turns on over the film joins them, and one the viewer turns off leaves them', t => {
    const plain = filmPrograms(planFilm(filmOf()))
    const fed = { starSystem: [[0, []], [1, [FEEDS]]] }
    const plan = planFilm(filmOf({}, fed))
    const added = programs => text(partsOf(programs).filter(name => !plain.parts.includes(name)))
    t.is('a neighbour star by a track', added(filmPrograms(plan)), 'donor, system')
    t.is('the composite\'s variants with it', text([...filmPrograms(plan).variants]), '32')
    t.is('and a galaxy by the viewer', added(filmPrograms(plan, { galaxy: 1 })), 'galaxy, donor, system')
    t.is('the neighbour turned off by the viewer', added(filmPrograms(plan, { starSystem: '' })), 'none')
    const system = planFilm(filmOf({}, { starSystem: [[0, []], [1, STAR]] }))
    t.is('a star system by a track', added(filmPrograms(system)), 'system')
    t.is('and one with a mapped planet', added(filmPrograms(planFilm(filmOf({}, { starSystem: [[0, []], [1, [{ name: 'Earth', face: 'planet' }]]] })))), 'system, planet')
    t.is('the composite\'s variants with it', text([...filmPrograms(system).variants]), 'none')
    t.is('the step\'s variants with it, before it comes and with its bodies', text(filmPrograms(system).steps.map(gates => gates & m.step_gates.STEP_SYSTEM)), '0, 32')
    t.is('the system taken away by the viewer', added(filmPrograms(system, { starSystem: '' })), 'none')
    // The planner's own settings are left as they were: the film mode's timeline reads them
    t.is('the plan\'s neighbour star after it was read', plan.settings.starSystem, planFilm(filmOf({}, fed)).settings.starSystem)
  })

  // At the defaults (10 suns, 1e51 erg, 20 atoms a cm^3) the shocks' own time is 1061 years, and the clock's days are
  // 13.2 (e^(clock / 1.1) - 1): 189 days at 3, too young for either; 52 years at 8, a twentieth of that time, where the
  // reverse shock heats the ejecta; 75 000 years at 16, long past it, where only an old shock's waves are left
  law('A film with a supernova waits for the parts its frames draw and no other: the star, the fireball and the needles are the first, the haze joins while the ejecta between the shocks are hot, an old shock its waves, and the dust in space its volumes', [
    ['the star before the blast', filmOf({ supernova: 1, star: 1 }), 'supernova'],
    ['a young blast', filmOf({ supernova: 1, blast: 3 }), 'supernova'],
    ['a remnant of half a century', filmOf({ supernova: 1, blast: 8 }), 'supernova, supernovaHaze'],
    ['the same without its haze', filmOf({ supernova: 1, blast: 8, supernovaHaze: 0 }), 'supernova'],
    ['an old remnant', filmOf({ supernova: 1, blast: 16 }), 'supernova, supernovaThreads'],
    ['the same without its shock\'s light', filmOf({ supernova: 1, blast: 16, supernovaSheets: 0 }), 'supernova'],
    ['the clock run through them all', filmOf({ supernova: 1, star: 1 }, AGES), 'supernova, supernovaHaze, supernovaThreads'],
    ['the preset Supernova Remnant', filmOf({}, undefined, 'Supernova Remnant'), 'supernova, supernovaHaze'],
    ['dust in space alone', filmOf({ dustVolume: 1 }), 'supernova, supernovaDust'],
    ['a blast of the flat sheet\'s kind', filmOf({ blast: 8 }), 'none'],
    ['a camera that falls into the hole', filmOf({ supernova: 1, blast: 8, dustVolume: 1, cameraFall: 4 }), 'none']
  ], (t, [what, source, parts]) => {
    t.is(`${what}: the supernova's parts`, text(partsOf(filmPrograms(planFilm(source))).filter(name => name.startsWith('supernova'))), parts)
  })

  law('A part of a supernova the viewer opens over the film is handed to the driver by the asking, before the frame that draws it, though the passes of the blast stand', t => {
    const plan = planFilm(filmOf({ supernova: 1, blast: 3 }))
    const calls = []
    const { scene, input } = sceneOf(m, plan.settings, { width: 640, height: 360, calls })
    const linkedBy = act => {
      calls.length = 0
      act()
      return calls.filter(([name]) => name === 'linkProgram').length
    }
    scene.expect(filmPrograms(plan))
    scene.waiting()
    scene.advance(0, input)
    scene.expect(filmPrograms(plan, { blast: 16, dustVolume: 1 }))
    // An old shock's two programs and the dust's four
    t.is('programs handed over by the asking', linkedBy(() => scene.waiting()), 6)
    input.settings = { ...input.settings, blast: 16, dustVolume: 1 }
    t.is('and by the frame that draws them', linkedBy(() => scene.advance(1 / FPS, input)), 0)
  })

  law('The count a wait is told by is the count of programs the driver is handed: for the defaults, one that leaves out the field\'s past, a film of everything and a supernova', [
    ['the defaults', filmOf()],
    ['the defaults, "settle" false', { ...filmOf(), settle: false }],
    ['a supernova', filmOf({ supernova: 1, blast: 2 })],
    ['the preset Supernova Remnant', filmOf({}, undefined, 'Supernova Remnant')],
    ['a supernova whose clock runs from the star to an old shock', filmOf({ supernova: 1, star: 1, dustVolume: 1 }, AGES)],
    ['dust in space alone', filmOf({ dustVolume: 1 })],
    ['a star system',filmOf({ starSystem: STAR })],
    ['a film of much', filmOf({ starSystem: [...STAR, FEEDS, { ...NEAR, closest: 30 }, { name: 'Earth', face: 'earth', closest: 60 }], galaxy: 1, cluster: 1, flowA: 1, flowTrace: 1, companionSize: 0.5, blast: 2, orbitCount: 3, blackHoleSpin: 0.9, gridFrontPhotons: 1, gridBeams: 1, lightPath: 1, nebula: 1 })]
  ], (t, [what, source]) => {
    const { programs, started, told } = played(source)
    t.is(`${what}: programs its list is counted as`, filmProgramsTotal(programs, programs.steps[0]), started)
    t.is(`${what}: the programs told as made on a card that has them all`, told.done, told.total)
  })

  // Chrome keeps on the disk a program whose context had not asked for KHR_parallel_shader_compile when it was linked, and
  // in its memory alone one linked after (askCompiled of gl_program.ts)
  law('A scene links its first programs before it asks whether any is compiled, and one it starts later is linked in a context beside first, in its own only once the driver there has it, or at once where a frame waits for it', t => {
    const { startProgram, finishProgram, programDone, askCompiled, linkAsideBy } = m.webgl_shaders
    const told = []
    const context = name => {
      const gl = standIn(640, 360)
      return new Proxy(gl, {
        get: (_, key) => key === 'getExtension' ? asked => { if (/parallel/.test(asked)) told.push(`${name} asks`); return {} }
          : key === 'linkProgram' ? () => { told.push(`${name} links`) } : gl[key]
      })
    }
    const own = context('own')
    const plan = planFilm(filmOf())
    const input = { settings: plan.settings, reducedMotion: false, tilt: { x: 0, y: 0 } }
    const scene = m.scene.createScene(own, 1, input)
    scene.expect({ parts: [], variants: [1, 32], steps: [0], pasts: [0] })
    t.is('asks before the first programs are linked', told.filter(word => word === 'own asks').length, 0)
    scene.programs()
    t.is('and once their wait begins', told.includes('own asks'), true)
    const side = context('beside')
    const linked = []
    linkAsideBy((start, done) => { start(side); linked.push(done) })
    try {
      const start = () => startProgram(own, 'void main () {}', 'void main () {}', {})
      told.length = 0
      const later = start()
      t.is('a later program', text(told), 'beside links')
      t.is('is compiled', programDone(own, later, askCompiled(own)), false)
      told.length = 0
      linked[0]()
      t.is('once the context beside has it', text(told), 'own links')
      t.is('is compiled then', programDone(own, later, askCompiled(own)), true)
      const waited = start()
      told.length = 0
      finishProgram(own, waited)
      t.is('one a frame waits for', text(told), 'own links')
      linked[1]()
      t.is('is linked in its own context', told.length, 1)
    } finally {
      linkAsideBy(null)
    }
  })

  law('A scene told to start later (a page that opens on a film, whose own programs would hold the film back) hands the driver nothing till it begins, whatever is asked of it, and then what a scene of those settings does, once', t => {
    const count = later => {
      const linked = []
      const card = standIn(640, 360)
      const gl = new Proxy(card, { get: (_, key) => key === 'linkProgram' ? program => { linked.push(program) } : card[key] })
      const input = { settings: planFilm(filmOf({ blackHoleSpin: 0.9 })).settings, reducedMotion: false, tilt: { x: 0, y: 0 } }
      const scene = m.scene.createScene(gl, 1, input, later)
      return { scene, input, linked }
    }
    const { scene, input, linked } = count(true)
    t.is('it is ready', scene.ready(), false)
    scene.compiling()
    scene.drawIdle()
    t.is('its past, programs asked for', scene.past(input.settings), 0)
    t.is('programs handed over before', linked.length, 0)
    scene.begin(input)
    t.is('and as it begins, those a scene that starts at once hands over', linked.length, count(false).linked.length)
    const begun = linked.length
    scene.begin(input)
    t.is('and as it is told so again', linked.length, begun)
    t.is('it is ready then', scene.ready(), true)
  })

  // A film left meanwhile goes once the driver is done with what it was handed (makeFilmScene of film_render.ts): gone
  // sooner, its programs would be thrown away under the compiler
  law('A scene is handed the variants of its first settings with its own programs, and a film those its later frames take as soon as it says which; it counts every one before its renderer is made, and hands over none of its effects\' yet', t => {
    const made = new Set()
    const handed = []
    const card = standIn(640, 360, null, null)
    const gl = new Proxy(card, {
      get: (_, key) => key === 'linkProgram' ? program => { handed.push(program) } : key === 'getProgramParameter' ? program => made.has(program) : card[key]
    })
    // A blast's layers and its echo from the first frame, a spinning hole and its field from the second second
    const plan = planFilm(filmOf({ supernova: 1, blast: 2, fieldEnabled: false }, { blackHoleSpin: [[0, 0], [1, 0], [1.2, 0.9]], fieldEnabled: [[0, false], [1, true]] }))
    const first = settingsPrograms(plan.settings)
    const scene = m.scene.createScene(gl, 1, { settings: plan.settings, reducedMotion: false, tilt: { x: 0, y: 0 } })
    const own = handed.length - first.variants.length
    t.is('the variants of its first settings', text([...first.variants].sort((a, b) => a - b)), '32, 36')
    t.is('programs handed over with a scene of nothing', own, (() => {
      const count = []
      const bare = new Proxy(card, { get: (_, key) => key === 'linkProgram' ? program => { count.push(program) } : card[key] })
      m.scene.createScene(bare, 1, { settings: { ...planFilm(filmOf()).settings, fieldEnabled: false }, reducedMotion: false, tilt: { x: 0, y: 0 } })
      return count.length
    })())
    const programs = filmPrograms(plan)
    scene.expect(programs)
    // (each variant of the step is two programs, the matter's and the picture's, beside its newborn's past's one)
    const more = programs.variants.length + 2 * programs.steps.length + programs.pasts.length
    t.is('programs of the film beside the scene\'s own', handed.length - own, more)
    t.is('the variants its spin brings among them', programs.variants.filter(variant => variant >= 128).length, 2)
    t.is('programs it waits for', scene.waiting(), handed.length)
    for (const program of handed.slice(0, own)) made.add(program)
    const left = scene.waiting()
    for (const program of handed) made.add(program)
    t.is('and once the first are made', left, more)
    t.is('and once all are', scene.waiting(), 0)
    t.is('programs handed to the driver by the asking', handed.length - own, more)
  })

  law('Kerr\'s rays, half the slots of the composite, are compiled by the scenes drawn by them alone: a spinning hole, a second one, whose merger leaves a spin, and a horizon\'s grid', [
    ['the defaults', {}, 'none'],
    ['a spin', { blackHoleSpin: 0.9 }, '128'],
    // (384 the light followed round both of a pair, PAIR_VARIANT, with them; 128 stands in until its pass is there)
    ['a second hole', { companionSize: 1 }, '128, 384'],
    ['a horizon\'s grid', { gridHorizon: 1 }, '128'],
    ['a spin with no hole', { blackHoleSpin: 0.9, blackHoleSize: 0 }, 'none'],
    ['a spin under a camera that falls into the hole', { blackHoleSpin: 0.9, cameraFall: 4 }, '16']
  ], (t, [what, settings, variants]) => {
    t.is(`${what}: variants of the composite`, text([...settingsPrograms(planFilm(filmOf(settings)).settings).variants].sort((a, b) => a - b)), variants)
  })

  law('A setting the viewer moves waits for its programs by itself: those that need none are laid at once, and the one that does stands as it stood until they are there', t => {
    const plan = planFilm(filmOf())
    const built = filmPrograms(plan)
    const lay = (values, laid = {}) => JSON.stringify(layableNow(plan, values, laid, built))
    const fed = m.star_system.starSystemText([FEEDS])
    t.is('a brightness beside a neighbour star turned on', lay({ starsBrightness: 2, starSystem: fed }), JSON.stringify({ starsBrightness: 2 }))
    const brighter = m.star_system.starSystemText([{ ...FEEDS, light: 2 }])
    t.is('a neighbour star made brighter while it stands', JSON.stringify(layableNow(plan, { starSystem: brighter }, { starSystem: fed }, filmPrograms(plan, { starSystem: fed }))), JSON.stringify({ starSystem: brighter }))
    const system = m.star_system.starSystemText(STAR)
    t.is('a brightness beside a star system given', lay({ starsBrightness: 2, starSystem: system }), JSON.stringify({ starsBrightness: 2 }))
    const heavier = m.star_system.starSystemText([{ ...STAR[0], mass: 0.5 }])
    t.is('a body made heavier while its system stands', JSON.stringify(layableNow(plan, { starSystem: heavier }, { starSystem: system }, filmPrograms(plan, { starSystem: system }))), JSON.stringify({ starSystem: heavier }))
    // The clock tells with the star's mass, its energy and its gas together whether the shock is old
    const blown = planFilm(filmOf({ supernova: 1, blast: 3 }))
    const young = filmPrograms(blown)
    t.is('a blast\'s clock moved while it is young', JSON.stringify(layableNow(blown, { blast: 4, starsBrightness: 2 }, { blast: 3 }, young)), JSON.stringify({ blast: 4, starsBrightness: 2 }))
    t.is('and moved on to an old shock, beside a brightness', JSON.stringify(layableNow(blown, { blast: 16, starsBrightness: 2 }, { blast: 4 }, young)), JSON.stringify({ blast: 4, starsBrightness: 2 }))
    t.is('parts the old shock adds', text(partsOf(filmPrograms(blown, { blast: 16 })).filter(name => !young.parts.includes(name))), 'supernovaThreads')
    t.is('programs a neighbour star lacks', programsLacking(filmPrograms(plan, { starSystem: fed }), built), true)
    t.is('programs a brightness lacks', programsLacking(filmPrograms(plan, { starsBrightness: 2 }), built), false)
  })
}
