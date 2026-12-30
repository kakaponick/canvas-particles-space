// The step's variants (src/lib/step_gates.ts): a scene takes the step's text with each law whose gate its settings
// leave off taken out, so every number that law's text reads to run must be 0 in the step that scene is handed, or
// the variant draws other than the whole text. Held for the page's defaults, every preset and a scene that
// turns each gate on alone, after frames enough for a pair to move and a shape to form.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { sceneOf, standIn, realEarth } from './stand_in.mjs'

// A card for the shape's census, which draws nothing: every program links, and one is asked for its numbers by
// name, a program made here without the shape's text answering none (the driver's word for a uniform it left out)
function censusCard () {
  const answers = { getProgramParameter: () => true, getUniformLocation: (program, name) => (program.shapeless ? null : name) }
  return new Proxy(answers, { get: (held, name) => held[name] ?? (/^[A-Z]/.test(String(name)) ? 0 : () => ({})) })
}

export default function gates ({ law }, m) {
  const { STEP_PAIR, STEP_GROW, STEP_SPIN, STEP_SHEET, STEP_SHAPE, STEP_SYSTEM, STEP_STREAM, STEP_EARTH, STEP_BALL, STEP_DRIFT, GATE_ZEROS, STEP_NONE, stepGatesOf } = m.step_gates
  const { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers } = m.field_step

  const LIST = m.star_system.starSystemText([{ name: 'Companion', mass: 0.5, closest: 9 }, { name: 'Planet', closest: 5 }])
  // The scenes: the defaults, each preset's, and each gate turned on alone
  const SCENES = [
    ['the defaults', {}],
    ...m.preset_scenes.SCENE_PRESETS.map(preset => [`the preset ${preset.name}`, preset.sets]),
    ['a second hole', { companionSize: 1 }],
    ['Expansion 1', { expansion: 1 }],
    ['Expansion -1', { expansion: -1 }],
    ['Spin 0.9', { blackHoleSpin: 0.9 }],
    ['Particles on Sheet 0.5', { gridRide: 0.5 }],
    ['a star system', { starSystem: LIST }],
    ['Orbital Force -40', { orbitalStrength: -40 }],
    ['Inertia 0', { gravityInertia: 0 }],
    ['the Earth', realEarth(m)],
    ['the Earth beside a hole, seen by the scene\'s own camera', { starSystem: m.star_system.starSystemText([{ name: 'Earth', face: 'earth', closest: 9, tilt: 60 }]), earthFlight: 0 }],
    ['a star seen near', { starSystem: m.star_system.starSystemText([{ name: 'Sun', face: 'sun' }]) }],
    ['a star before its blast', { supernova: 1, star: 1 }],
    ['a spinning pair and the sheet with no field', { fieldEnabled: false, companionSize: 1, blackHoleSpin: 0.9, gridRide: 0.5 }]
  ]
  // What each gate's text reads to run, by the numbers the step is handed (StepSettings, its numbers' slots)
  const READ = [
    [STEP_PAIR, 'a second hole', (step, numbers) => ['companionRadius', 'companionSeen'].map(name => [name, numbers[STEP_SLOTS[name]]])],
    [STEP_GROW, 'a growing space', (step, numbers) => GATE_ZEROS[STEP_GROW].map(name => [name, numbers[STEP_SLOTS[name]]])],
    [STEP_SPIN, 'a spin', (step, numbers) => GATE_ZEROS[STEP_SPIN].map(name => [name, numbers[STEP_SLOTS[name]]])],
    [STEP_STREAM, 'the stream', (step, numbers) => [['orbitalStrength', numbers[STEP_SLOTS.orbitalStrength]]]],
    [STEP_SHEET, 'the sheet', step => [['ride', step.ride]]],
    [STEP_SHAPE, 'a shape', step => [['shapeHeld', step.shapeHeld]]],
    [STEP_SYSTEM, 'a star system', step => [['systemBodies', step.systemBodies], ['the largest of its numbers', step.system.head.reduce((most, value) => Math.max(most, Math.abs(value)), 0)]]],
    [STEP_EARTH, 'the Earth', step => [['the way to its sun', Math.hypot(...step.ball.slice(4, 7))]]],
    [STEP_BALL, 'a ball at the centre', step => [['its radius', step.ball[3]]]],
    [STEP_DRIFT, 'matter that keeps no speed', step => [['1 at Inertia 0', step.gravityInertia > 0 ? 0 : 1]]]
  ]

  law('A scene takes its variant of the step from its settings alone: the same settings take the same gates whatever the seed and whatever the scene ran before, so a film or a seed run again steps with the same text', t => {
    const every = { companionSize: 1, expansion: 1, blackHoleSpin: 0.9, gridRide: 0.5, shape: 1, shapeShare: 0.6, starSystem: LIST, orbitalStrength: 40 }
    for (const [what, sets] of SCENES) {
      const fresh = sceneOf(m, sets)
      fresh.scene.reseed(7)
      fresh.scene.advance(1 / 60, fresh.input)
      const before = sceneOf(m, every)
      for (let frame = 0; frame < 3; frame++) before.scene.advance(1 / 60, before.input)
      before.input.settings = { ...m.particle_store.useParticleStore.getState(), ...sets }
      before.scene.advance(1 / 60, before.input)
      t.is(`${what}: the gates of a scene reseeded`, fresh.scene.frame.step.gates, stepGatesOf(fresh.input.settings))
      t.is(`${what}: the gates of a scene that ran every gate on before`, before.scene.frame.step.gates, fresh.scene.frame.step.gates)
    }
  })

  law('A scene with no field hands the driver no step of one: a field turned on has its step built then, the scene goes on without it till the driver has it, and its newborn come after', t => {
    const { FIELD_VARYINGS } = m.field_step
    const gl = standIn(640, 360)
    const steps = []
    let made = false
    const card = new Proxy(gl, {
      get: (_, key) => key === 'transformFeedbackVaryings' ? (program, names) => { if (names.length === FIELD_VARYINGS.length) steps.push(program) }
        : key === 'getProgramParameter' ? program => made || !steps.includes(program) : gl[key]
    })
    const state = { ...m.particle_store.useParticleStore.getState(), numParticles: 200 }
    const input = { settings: { ...state, fieldEnabled: false }, reducedMotion: false, tilt: { x: 0, y: 0 } }
    const scene = m.scene.createScene(card, 1, input)
    scene.resize(640, 360, 1, true)
    scene.placeHole(input)
    t.is('the scene is up with no step', scene.ready(), true)
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    t.is('steps built with no field', steps.length, 0)
    input.settings = { ...state, fieldEnabled: true }
    t.is('steps of the past the scene waits for while its step compiles', scene.past(input.settings), 0)
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    t.is('steps built once it is on', steps.length, 1)
    t.is('parts told as compiling', scene.compiling(), 1)
    made = true
    t.above('steps of its past once the driver has it', scene.past(input.settings), 0)
    while (scene.settle(input) > 0);
    scene.advance(1 / 60, input)
    t.is('parts told as compiling then', scene.compiling(), 0)
    t.is('and its particles', scene.measure().field.particles, 200)
  })

  law('A gate a scene\'s settings leave off keeps every number its law\'s text reads at 0 in the step, frame after frame, so the step\'s variant without that text draws what the whole text draws; and the step takes the gates its settings turn on', t => {
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    for (const [what, sets] of SCENES) {
      const { scene, input } = sceneOf(m, sets)
      const gates = stepGatesOf(input.settings)
      for (let frame = 0; frame < 90; frame++) {
        scene.advance(1 / 60, input)
        if (frame % 30 !== 29) continue
        const step = scene.frame.step
        t.is(`${what}, frame ${frame + 1}: the gates the step takes`, step.gates, stepGatesOf(input.settings))
        // With no field the step moves nothing, whatever its numbers, and no variant is built for it
        if (!input.settings.fieldEnabled) {
          t.is(`${what}, frame ${frame + 1}: the gates of a scene with no field`, gates, STEP_NONE)
          t.is(`${what}, frame ${frame + 1}: the particles its step moves`, scene.frame.fieldCount, 0)
          continue
        }
        fillStepNumbers(numbers, step, 400, 0)
        for (const [gate, law, read] of READ) {
          if ((gates & gate) !== 0) continue
          for (const [name, value] of read(step, numbers)) t.is(`${what}, frame ${frame + 1}, ${law} off: ${name}`, value, 0)
        }
      }
    }
  })

  // A second view, a render that goes on and a seek ask for the matter alone (docs/render.md, "The step is two programs"):
  // what the first program reads of a camera would move the matter with it
  law('The step\'s first program knows no camera: whatever laws its variant holds, a frame\'s step or the past\'s, its text names no pose, no picture, no lens and no ray, but the eye a shape is laid for, a number of the shape\'s own, in the variants that hold a shape; and the second program reads the camera and moves nothing', t => {
    const { matterStepSource, pictureStepSource } = m.field_step
    const { STEP_ALL } = m.step_gates
    const bare = text => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
    const named = (text, words) => [...new Set([...bare(text).matchAll(/[A-Za-z_]\w*/g)].map(([name]) => name).filter(name => words.test(name)))].sort().join(' ')
    // (u_ride_lensed is a component of the row that says what share of the field lives on the sheet)
    const CAMERA = /pose(?!\d)|camera|picture|image|lens(?!ed$)|eye|ray|front(?!$|.*Front)|opacity|stroke|segment|lightLeft/i
    const alone = [0, STEP_PAIR, STEP_PAIR | STEP_SPIN, STEP_GROW, STEP_SPIN, STEP_SHEET, STEP_SYSTEM, STEP_STREAM, STEP_EARTH | STEP_BALL, STEP_BALL, STEP_DRIFT, STEP_ALL & ~STEP_SHAPE]
    for (const gates of alone) for (const past of [false, true]) t.is(`gates ${gates}${past ? ', the past\'s' : ''}: what its text names of a camera`, named(matterStepSource(past, gates), CAMERA).replace(/s_blastFront|transpose/g, '').trim(), '')
    for (const gates of [STEP_SHAPE, STEP_ALL]) t.is(`gates ${gates}, a shape: what its text names of a camera`, named(matterStepSource(false, gates), CAMERA).replace(/s_blastFront|transpose/g, '').trim().replace(/ +/g, ' '), 'u_shapeEye u_shapeEyeFrom')
    const picture = bare(pictureStepSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL))
    t.is('the picture\'s program reads the pose', /\bu_pose\b/.test(picture) && /\bu_poseFrom\b/.test(picture), true)
    t.is('and writes no part of the matter\'s record', m.field_step.FIELD_VARYINGS.filter(name => new RegExp(`\\b${name}\\b`).test(picture)).join(' '), '')
  })

  // A draw of the past takes many steps and a frame's step one, so a variable of the text that a step writes tells the next
  // step of the draw what a step alone never hears: expandedFrom so gave a body that space had stopped carrying the other
  // half of its last carry until the draw ended
  law('Nothing but the record passes from one step of a past\'s draw to the next: each variable of the text that a step writes is given its value anew as the step begins, or is read only under one that is', t => {
    const text = m.field_step.matterStepSource(true, m.step_gates.STEP_ALL).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
    // The text from `from` to the end of its block, the blocks within it left out
    const flat = from => {
      let depth = 0
      let kept = ''
      for (let at = from; at < text.length && depth >= 0; at++) {
        if (text[at] === '}') depth--
        if (depth === 0) kept += text[at]
        if (text[at] === '{') depth++
      }
      return kept
    }
    const block = head => {
      const at = text.search(head)
      if (at < 0) throw new Error(`the past's text has no ${head}`)
      return flat(text.indexOf('{', at) + 1)
    }
    const begins = `${block(/for \(; pastTaken </)}\n${block(/void stepSpace \(/)}`
    // What a step's record holds, main's count of the steps, and what is read only while another is above 0
    const KEPT = ['place', 'drift', 'look', 'age', 'pastTaken']
    const UNDER = { grownCapture: 'grownFrame', grownTop: 'grownFrame', grownHoles: 'grownPair' }
    const writes = (where, name) => new RegExp(`^\\s*${name}(\\.\\w+|\\[[^\\]]*\\])? *[-+*/]?=(?!=)`, 'm').test(where)
    const variables = [...flat(0).matchAll(/^\s*(?:float|bool|uint|int|vec\d) (\w+)(?:\[\d+\])?(?= *[=;])/gm)].map(([, name]) => name)
    const written = variables.filter(name => text.split(/[;{}]/).some(said => writes(said, name)))
    t.above('the variables a step writes', written.length, KEPT.length)
    t.is('those a step takes over from the step before it', written.filter(name => !KEPT.includes(name) && !begins.split(/[;{}]/).some(said => writes(said, UNDER[name] ?? name))).join(' '), '')
  })

  // The page steps with the last variant while the driver compiles the shape's (frameFor in field_feedback.ts)
  law('A shape turned on while the page still steps with a variant without its text claims in the first step its own variant takes, as one turned on under that variant does, and once', t => {
    const card = censusCard()
    const build = () => ({ program: {}, vertex: {}, fragment: {} })
    const claimsOver = programs => {
      const census = m.shape_census.createShapeCensus(card, { census: build(), rows: build(), tally: build() })
      const targets = { without: census.ready({ shapeless: true }), own: census.ready({}) }
      census.use({ ...m.step_shape.createShapeStep(), held: 0.6, share: 0.6 })
      return programs.map(name => census.send(targets[name])).join(' ')
    }
    t.is('claims, step by step, under its own variant from the first', claimsOver(['own', 'own', 'own']), 'true false false')
    t.is('claims after two steps of a variant without it', claimsOver(['without', 'without', 'own', 'own']), 'false false true false')
  })

  // A zoom that hands the places out again says itself which particle goes where, so its file's order is the particles'
  law('A file of places in space keeps its own order when it is asked to, and is laid along the curve when it is not', t => {
    const written = Float32Array.from({ length: 300 }, (_, i) => Math.fround(Math.sin(i * 12.9898) * 0.5))
    const kept = m.shape_spread.placesOf(written.buffer, true)
    t.is('places out of their order in a file read as ordered', written.reduce((sum, value, i) => sum + (kept.points[i] === value ? 0 : 1), 0), 0)
    const laid = m.shape_spread.placesOf(written.buffer)
    const lines = points => Array.from({ length: 100 }, (_, i) => points.slice(i * 3, i * 3 + 3).join(' '))
    t.is('the same places without it, in another order', `${lines(laid.points).sort().join() === lines(written).sort().join()} ${lines(laid.points).join() === lines(written).join()}`, 'true false')
    t.is('what a shape\'s text says of its file', ['points:a/b.f32#ordered', 'points:a/b.f32'].map(text => { const { src, ordered } = m.shape_spec.readShapeSpec(text); return `${src} ${ordered}` }).join(', '), 'a/b.f32 true, a/b.f32 false')
  })

  // A map of a catalogue shows every star of it: a place handed out by chance within its bin, as a drawn shape's is,
  // leaves 37% of the places empty and doubles others. The step's own text is run (placeRank in step_claim.ts, and the
  // claim that keeps the rank), on a card's 32-bit floats, from the particle to the row of the place it reads
  law('A shape of places in space hands each out by the particle\'s number: as many particles as places fill every one, fewer have one each all over the shape, more share them out evenly', t => {
    const step = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const cut = cutFunction(step, 'placeRank', ['claimPlace', 'rankOf']).text
    const run = readGlsl(`uniform int u_id;\n${cut.replaceAll('gl_VertexID', 'u_id')}`, CARD)
    const numbers = new Float32Array(m.step_shape.SHAPE_FLOATS)
    const handed = (field, count) => {
      const table = { points: new Float32Array(0), count, cell: 0, aspect: 1 }
      m.step_shape.fillShape(numbers, { ...m.step_shape.createShapeStep(), held: 1, share: 1, field, a: table }, 0, 0)
      const held = new Uint32Array(count)
      let empty = 0
      let longest = 0
      for (let id = 0; id < field; id++) {
        const [place] = run({ at: 0 }, 'vec3 kept = vec3(at); claimPlace(kept, placeRank());', [`float(int(rankOf(kept) * ${count}.0))`], { u_shape: numbers, u_id: id })
        held[place]++
      }
      for (const many of held) {
        empty = many > 0 ? 0 : empty + 1
        longest = Math.max(longest, empty)
      }
      return { filled: held.reduce((sum, many) => sum + (many > 0 ? 1 : 0), 0), least: held.reduce((a, b) => Math.min(a, b)), most: held.reduce((a, b) => Math.max(a, b)), longest }
    }
    const full = handed(65536, 65536)
    t.is('65 536 particles over 65 536 places: places filled, the most particles in one', `${full.filled} ${full.most}`, '65536 1')
    const short = handed(65500, 65536)
    t.is('65 500 over 65 536: places filled, the most in one', `${short.filled} ${short.most}`, '65500 1')
    const few = handed(24000, 65536)
    t.is('24 000 over 65 536: places filled, the most in one, the longest empty run along the curve', `${few.filled} ${few.most} ${few.longest}`, '24000 1 2')
    const many = handed(190000, 65536)
    t.is('190 000 over 65 536: the least and the most in a place', `${many.least} ${many.most}`, '2 3')
  })

  // A map of real places is worth its catalogue only if each particle stands where the catalogue says (placesOf in
  // shape_spread.ts keeps the places and orders them alone), as large as the frame's metres make it (layShape)
  law('A shape of places in space holds its file\'s places as they are, a cell of 0 round each, and stands so many metres high in a frame Frame Size wide', t => {
    const places = [[0.5, -0.25, 3], [-0.125, 0.0625, -2], [0.001, 0.002, 0.0005], [-0.5, 0.5, 0]]
    const table = m.shape_spread.placesOf(new Float32Array(places.flat()).buffer)
    const listed = rows => rows.map(row => row.map(value => value.toFixed(6)).join(' ')).sort().join('; ')
    t.is('the places the table holds', listed(places.map((_, i) => [...table.points.slice(3 * i, 3 * i + 3)])), listed(places))
    t.is('how many, and the cell round each', `${table.count} ${table.cell}`, '4 0')
    const shape = m.step_shape.createShapeStep()
    const state = { ...m.particle_store.useParticleStore.getState(), shapeSize: 0.5, frameMetres: 21, shapeMetres: 22 }
    m.step_shape.layShape(shape, state, table, null, 1080, 1920, 0, 1 / 60)
    t.near('ten short sides high where its metres are ten of the frame\'s', shape.scale, 10800, 1e-6)
    m.step_shape.layShape(shape, { ...state, shapeMetres: m.flows.FLOW_METRES_OFF }, table, null, 1080, 1920, 0, 1 / 60)
    t.near('Size of the frame\'s height with Metres off', shape.scale, 960, 1e-6)
  })
}
