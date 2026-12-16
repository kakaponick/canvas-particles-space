// The step's variants (src/lib/step_gates.ts): a scene takes the step's text with each law whose gate its settings
// leave off taken out, so every number that law's text reads to run must be 0 in the step that scene is handed, or
// the variant draws other bytes than the whole text. Held for the page's defaults, every preset and a scene that
// turns each gate on alone, after frames enough for a pair to move and a shape to form.
import { sceneOf } from './stand_in.mjs'

export default function gates ({ law }, m) {
  const { STEP_PAIR, STEP_GROW, STEP_SPIN, STEP_SHEET, STEP_SHAPE, GATE_ZEROS, stepGatesOf, stepGatesWanted } = m.step_gates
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

  law('A gate a scene\'s settings leave off keeps every number its law\'s text reads at 0 in the step, frame after frame, so the step\'s variant without that text draws what the whole text draws; and the step takes the gates its settings turn on', t => {
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    for (const [what, sets] of SCENES) {
      const { scene, input } = sceneOf(m, sets)
      const gates = stepGatesWanted(input.settings)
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
}
