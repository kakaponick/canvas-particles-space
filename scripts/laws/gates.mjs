// The step's variants (src/lib/step_gates.ts): a scene takes the step's text with each law whose gate its settings
// leave off taken out, so every number that law's text reads to run must be 0 in the step that scene is handed, or
// the variant draws other than the whole text. Held for the page's defaults, every preset and a scene that
// turns each gate on alone, after frames enough for a pair to move and a shape to form.
import { sceneOf } from './stand_in.mjs'

// A card for the shape's census, which draws nothing: every program links, and one is asked for its numbers by
// name, a program made here without the shape's text answering none (the driver's word for a uniform it left out)
function censusCard () {
  const answers = { getProgramParameter: () => true, getUniformLocation: (program, name) => (program.shapeless ? null : name) }
  return new Proxy(answers, { get: (held, name) => held[name] ?? (/^[A-Z]/.test(String(name)) ? 0 : () => ({})) })
}

export default function gates ({ law }, m) {
  const { STEP_PAIR, STEP_GROW, STEP_SPIN, STEP_SHEET, STEP_SHAPE, GATE_ZEROS, stepGatesOf } = m.step_gates
  const { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers } = m.field_step

  // The scenes: the defaults, each preset's, and each gate turned on alone
  const SCENES = [
    ['the defaults', {}],
    ...m.preset_scenes.SCENE_PRESETS.map(preset => [`the preset ${preset.name}`, preset.sets]),
    ['a second hole', { companionSize: 1 }],
    ['Expansion 1', { expansion: 1 }],
    ['Expansion -1', { expansion: -1 }],
    ['Spin 0.9', { blackHoleSpin: 0.9 }],
    ['Particles on Sheet 0.5', { gridRide: 0.5 }]
  ]
  // What each gate's text reads to run, by the numbers the step is handed (StepSettings, its numbers' slots)
  const READ = [
    [STEP_PAIR, 'a second hole', (step, numbers) => [['companionRadius', numbers[STEP_SLOTS.companionRadius]]]],
    [STEP_GROW, 'a growing space', (step, numbers) => GATE_ZEROS[STEP_GROW].map(name => [name, numbers[STEP_SLOTS[name]]])],
    [STEP_SPIN, 'a spin', (step, numbers) => GATE_ZEROS[STEP_SPIN].map(name => [name, numbers[STEP_SLOTS[name]]])],
    [STEP_SHEET, 'the sheet', step => [['ride', step.ride]]],
    [STEP_SHAPE, 'a shape', step => [['shapeHeld', step.shapeHeld]]]
  ]

  law('A scene takes its variant of the step from its settings alone: the same settings take the same gates whatever the seed and whatever the scene ran before, so a film or a seed run again steps with the same text', t => {
    const every = { companionSize: 1, expansion: 1, blackHoleSpin: 0.9, gridRide: 0.5, shape: 1, shapeShare: 0.6 }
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
        fillStepNumbers(numbers, step, 400, 0)
        for (const [gate, law, read] of READ) {
          if ((gates & gate) !== 0) continue
          for (const [name, value] of read(step, numbers)) t.is(`${what}, frame ${frame + 1}, ${law} off: ${name}`, value, 0)
        }
      }
    }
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
}
