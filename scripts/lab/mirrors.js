// The mirrors on the graphics card: each row of scripts/mirrors/rows.mjs, whose header gives a row's
// shape, with its GLSL side cut out of its program's text and run on the card (glsl.js), where `pnpm test`
// reads it in Node. The page side of `node scripts/lab.mjs mirrors`, whose header says how to read what it
// prints.
import * as base_speed from '../../src/lib/base_speed'
import * as black_body from '../../src/lib/black_body'
import * as disc_heat from '../../src/lib/disc_heat'
import * as disc_kerr from '../../src/lib/disc_kerr'
import * as disc_trace from '../../src/lib/disc_trace'
import * as composite_shader from '../../src/lib/composite_shader'
import * as falling_camera from '../../src/lib/falling_camera'
import * as falling_spin from '../../src/lib/falling_spin'
import * as galaxy from '../../src/lib/galaxy'
import * as galaxy_crowd from '../../src/lib/galaxy_crowd'
import * as galaxies_meet from '../../src/lib/galaxies_meet'
import * as galaxies_meet_shaders from '../../src/lib/galaxies_meet_shaders'
import * as galaxy_shaders from '../../src/lib/galaxy_shaders'
import * as gas_light from '../../src/lib/gas_light'
import * as field_step from '../../src/lib/field_step'
import * as kerr_orbit from '../../src/lib/kerr_orbit'
import * as kerr_shadow from '../../src/lib/kerr_shadow'
import * as kerr_trace from '../../src/lib/kerr_trace'
import * as lens_trace from '../../src/lib/lens_trace'
import * as blast from '../../src/lib/blast'
import * as blast_echo from '../../src/lib/blast_echo'
import * as blast_echo_moving from '../../src/lib/blast_echo_moving'
import * as pair_light_field from '../../src/lib/pair_light_field'
import * as camera_pose from '../../src/lib/camera_pose'
import * as companion from '../../src/lib/companion'
import * as light_front from '../../src/lib/light_front'
import * as flows from '../../src/lib/flows'
import * as light_time from '../../src/lib/light_time'
import * as line_shaders from '../../src/lib/line_shaders'
import * as magnetosphere from '../../src/lib/magnetosphere'
import * as magnetosphere_table from '../../src/lib/magnetosphere_table'
import * as marks_program from '../../src/lib/marks_program'
import * as merger_ring from '../../src/lib/merger_ring'
import * as pair_clock from '../../src/lib/pair_clock'
import * as pair_metric from '../../src/lib/pair_metric'
import * as particle_simulation from '../../src/lib/particle_simulation'
import * as orbit_age from '../../src/lib/orbit_age'
import * as orbiters from '../../src/lib/orbiters'
import * as photon_program from '../../src/lib/photon_program'
import * as photons from '../../src/lib/photons'
import * as ray_image from '../../src/lib/ray_image'
import * as camera_motion from '../../src/lib/camera_motion'
import * as camera_wave from '../../src/lib/camera_wave'
import * as ring_modes from '../../src/lib/ring_modes'
import * as sheet_kerr from '../../src/lib/sheet_kerr'
import * as sheet_marks from '../../src/lib/sheet_marks'
import * as shift_light from '../../src/lib/shift_light'
import * as space_grid from '../../src/lib/space_grid'
import * as star_surface from '../../src/lib/star_surface'
import * as pulsar_beam from '../../src/lib/pulsar_beam'
import * as star_system from '../../src/lib/star_system'
import * as neutron_shaders from '../../src/lib/neutron_shaders'
import * as step_laws from '../../src/lib/step_laws'
import * as step_system_rows from '../../src/lib/step_system_rows'
import * as system_lens from '../../src/lib/system_lens'
import * as system_shaders from '../../src/lib/system_shaders'
import * as system_motion from '../../src/lib/system_motion'
import * as supernova from '../../src/lib/supernova'
import * as supernova_knots from '../../src/lib/supernova_knots'
import * as donor from '../../src/lib/donor'
import * as donor_glsl from '../../src/lib/donor_glsl'
import * as sun from '../../src/lib/sun'
import * as sun_corona from '../../src/lib/sun_corona'
import * as step_kerr from '../../src/lib/step_kerr'
import * as tidal_debris from '../../src/lib/tidal_debris'
import * as units from '../../src/lib/units'
import * as webgl_shaders from '../../src/lib/webgl_shaders'
import * as particle_store from '../../src/store/particle_store'
import { gapsOf, mirrorRows, shaderTexts } from '../mirrors/rows.mjs'
import { floatProgram } from './glsl'

// The scene's modules the rows read, each under its own name, as scripts/laws.mjs hands them to a law
const m = { particle_store, galaxy_crowd, system_shaders, neutron_shaders, supernova, supernova_knots, donor, donor_glsl, sun, sun_corona, base_speed, black_body, blast, blast_echo, blast_echo_moving, pair_light_field, camera_pose, camera_motion, camera_wave, companion, composite_shader, disc_heat, disc_kerr, disc_trace, falling_camera, falling_spin, field_step, flows, galaxies_meet, galaxies_meet_shaders, galaxy, galaxy_shaders, gas_light, kerr_orbit, kerr_shadow, kerr_trace, lens_trace, light_front, light_time, line_shaders, magnetosphere, magnetosphere_table, marks_program, merger_ring, orbit_age, orbiters, pair_clock, pair_metric, particle_simulation, photon_program, photons, pulsar_beam, ray_image, ring_modes, sheet_kerr, sheet_marks, shift_light, space_grid, star_surface, star_system, step_kerr, step_laws, step_system_rows, system_lens, system_motion, tidal_debris, units, webgl_shaders }

// The rows and the shaders' texts, laid once a page
let laid = null
const lay = () => (laid ??= { rows: mirrorRows(m), sources: shaderTexts(m) })

/** The names of the rows named, each once, in the rows' order: all of them when none is named */
export function mirrorNames (names = []) {
  const { rows } = lay()
  const unknown = names.filter(name => !rows.some(row => row.name === name))
  if (unknown.length > 0) throw new Error(`no mirror is named ${unknown.join(', ')}: there are ${rows.map(row => row.name).join(', ')}`)
  return [...new Set(rows.map(row => row.name))].filter(name => names.length === 0 || names.includes(name))
}

/**
 * Runs the rows named (all of them when none is) on the card of `gl` and returns for each what it found:
 * its name, law, tolerance and wait, how many inputs and numbers, how many numbers are over the tolerance,
 * and its `widest` gaps, each with the expression, the input and the two numbers. A row that could not be
 * run (a side that did not build, sides of different lengths) says why in `failed`. With `texts`, each
 * GLSL side's program as it was built.
 */
export function mirrors (gl, names = [], { texts = false, widest = 5 } = {}) {
  const { rows, sources } = lay()
  return rows.filter(row => names.length === 0 || names.includes(row.name)).map(row => {
    const told = {
      name: row.name, law: row.law, tolerance: row.tolerance, waits: row.waits ?? null,
      sides: row.sides.map(side => `${side.of} ${side.function}`), inputs: row.inputs.length
    }
    const made = []
    try {
      const inputs = Object.keys(row.inputs[0])
      // A side as a function of an input: the shader's function on the card, or the TypeScript one itself
      const sides = row.sides.map(side => {
        if (!side.glsl) return side.run
        const program = floatProgram(gl, sources[side.of], { function: side.function, inputs, run: side.run, gives: side.gives })
        made.push(program)
        if (!side.uniforms) return program.read
        // The uniforms the row hands the function for each input, a sampler's table among them
        return input => {
          for (const [name, given] of Object.entries(side.uniforms(input))) program.uniform(name, given)
          return program.read(input)
        }
      })
      const gaps = gapsOf(row, sides)
      told.numbers = gaps.length
      told.over = gaps.filter(one => !(one.gap <= row.tolerance)).length
      // What is no number (a side gave NaN or an infinity) goes over as its name, which JSON has no word for
      const said = value => (Number.isFinite(value) ? value : String(value))
      told.widest = gaps.slice(0, Math.max(1, widest)).map(one => ({ ...one, gap: said(one.gap), values: [...one.values].map(said) }))
      if (texts) told.texts = made.map(program => program.text)
    } catch (error) {
      told.failed = String(error.message ?? error)
    }
    for (const program of made) program.dispose()
    return told
  })
}
