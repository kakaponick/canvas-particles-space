// Draws each close pair's neighbour and its gas (donor.ts, donor_glsl.ts). One that feeds what stands at the centre goes into the
// bodies' layers (body_layer.ts), past the body fed and before it; one that feeds a body of the list goes over the list's own layer
// (system_pass.ts), up to the nearest body on each ray. The rays are bent here (donor_glsl.ts), so the composite reads both straight

import { LAID, LEFT, NEVER, type BodyCamera, type BodyPass } from './body_layer'
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put4, rowUniforms, setUniform3f } from './gl_uniforms'
import { DONOR_ROWS, donorFragment } from './donor_glsl'
import type { DonorLaid } from './donor'
import { GAS_STEP, GAS_CELL, NECK, NOTHING } from './donor_gas'
import { createGasPass, dropGasPrograms, gasProgramsLeft, startGasPrograms, type GasCopy, type GasPrograms } from './donor_gas_pass'
import { SYSTEM_MOST } from './star_system'
import { motionBluer } from './camera_motion'
import { shiftLight } from './shift_light'
import { SYSTEM_NEAR, type SystemFrame } from './system_light'
import type { StepSettings } from './particle_simulation'
import { SUPERNOVA_VERTEX, SUPERNOVA_VOLUME, supernovaVolumeFragment } from './supernova_glsl'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

export interface DonorPrograms {
  volume: ProgramBuild | null
  march: ProgramBuild | null
  gas: GasPrograms
}

export function startDonorPrograms (gl: WebGL2RenderingContext): DonorPrograms {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return { volume: startProgram(gl, SUPERNOVA_VERTEX, supernovaVolumeFragment, quad), march: startProgram(gl, SUPERNOVA_VERTEX, donorFragment, quad), gas: startGasPrograms(gl) }
}

/** null where a program does not build. `builds`: startDonorPrograms' */
function createDonorPass (gl: WebGL2RenderingContext, builds = startDonorPrograms(gl)) {
  const volumeProgram = finishProgram(gl, builds.volume)
  const marchProgram = finishProgram(gl, builds.march)
  const gas = createGasPass(gl, builds.gas)
  if (!volumeProgram || !marchProgram || !gas) {
    gas?.dispose()
    gl.deleteProgram(volumeProgram)
    gl.deleteProgram(marchProgram)
    return null
  }
  // Turbulence for the gas and the neighbour's face, laid once; coarser levels for what is seen small
  const volume = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.donor)
  gl.bindTexture(gl.TEXTURE_3D, volume)
  gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(SUPERNOVA_VOLUME), gl.RGBA8, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
  const volumeBuffer = gl.createFramebuffer()
  gl.disable(gl.BLEND)
  gl.bindFramebuffer(gl.FRAMEBUFFER, volumeBuffer)
  gl.viewport(0, 0, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.useProgram(volumeProgram)
  gl.uniform1f(gl.getUniformLocation(volumeProgram, 'u_salt'), 0)
  const slice = gl.getUniformLocation(volumeProgram, 'u_slice')
  for (let i = 0; i < SUPERNOVA_VOLUME; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, volume, 0, i)
    gl.uniform1f(slice, i)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }
  gl.generateMipmap(gl.TEXTURE_3D)
  gl.deleteProgram(volumeProgram)
  gl.enable(gl.BLEND)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(volumeBuffer)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

  const u = {
    ...rowUniforms(gl, marchProgram, DONOR_ROWS),
    eye: getUniform(gl, marchProgram, 'u_dnEye'),
    right: getUniform(gl, marchProgram, 'u_dnRight'),
    down: getUniform(gl, marchProgram, 'u_dnDown'),
    ahead: getUniform(gl, marchProgram, 'u_dnAhead')
  }
  gl.useProgram(marchProgram)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_dnVolume'), VOLUME_UNITS.donor)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_dnGasMap'), ARRAY_UNITS.gasLook)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_systemDepth'), ARRAY_UNITS.systemDepth)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_systemSide'), ARRAY_UNITS.systemSide)

  // Lays a pair over what the bound layers hold. `shared`: the light's time to the pivot, which the bodies' depth is counted by, and
  // `climb` what the camera's climb out of the holes' wells makes of light
  function draw (laid: DonorLaid, view: BodyCamera, shared: number, climb: number) {
    const { frame, look, light, turn, magnet, fed, apart } = laid
    gl.useProgram(marchProgram)
    // The camera from the body fed, by the pair's axes
    const x = -fed[0]
    const y = -fed[1]
    const z = -fed[2]
    put4(gl, u.dnView, 'axis.x', view.axisX, 'axis.y', view.axisY, 'focal', view.focal, 'height', view.height)
    setUniform3f(gl, u.eye, x * turn[0] + y * turn[1] + z * turn[2], x * turn[3] + y * turn[4] + z * turn[5], x * turn[6] + y * turn[7] + z * turn[8])
    put4(gl, u.dnLaid, 'side', laid.side, 'near', SYSTEM_NEAR * shared / apart, 'climb', climb, 'reach', laid.reach)
    put2(gl, u.dnBody, 'well', laid.well, 'bend', laid.bend)
    put2(gl, u.dnTip, 'skin', laid.gas.skin, 'over', 0.07 * frame.first)
    put4(gl, u.dnPair, 'share', frame.share, 'first', frame.first, 'level', laid.level, 'pole', frame.pole)
    put4(gl, u.dnStar, 'light', light, 'kelvin', laid.kelvin, 'heated', look.donorHeated, 'spots', look.donorSpots)
    // (the pair's own speed is the root of both masses over its length, half a Schwarzschild radius a mass)
    put4(gl, u.dnDisc, 'inner', laid.inner, 'light', look.donorDisc * light, 'last', NECK * frame.first * Math.exp(-laid.gas.rings * GAS_CELL), 'speed', Math.sqrt(0.5 * laid.well / (1 - frame.share)))
    put4(gl, u.dnGas, 'kelvin', look.donorDiscHeat, 'clock', laid.clock, 'none', Math.log2(laid.gas.deep * NOTHING), 'since', laid.gas.run * GAS_STEP % 2)
    put4(gl, u.dnFall,
      'pole.x', magnet[0] * turn[0] + magnet[1] * turn[1] + magnet[2] * turn[2],
      'pole.y', magnet[0] * turn[3] + magnet[1] * turn[4] + magnet[2] * turn[5],
      'pole.z', magnet[0] * turn[6] + magnet[1] * turn[7] + magnet[2] * turn[8], 'light', laid.fall * light * laid.held)
    setUniform3f(gl, u.right, turn[0], turn[3], turn[6])
    setUniform3f(gl, u.down, turn[1], turn[4], turn[7])
    setUniform3f(gl, u.ahead, turn[2], turn[5], turn[8])
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }

  function dispose () {
    gl.deleteProgram(marchProgram)
    gl.deleteTexture(volume)
    gas?.dispose()
  }

  return { draw, dispose, gas }
}

/** The neighbours and their gas as the renderer holds them (bodies.ts), made by the first frame that shows one */
export function createDonorBody (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): BodyPass<{ system: SystemFrame, step: StepSettings }> {
  let builds: DonorPrograms | null = null
  let pass: ReturnType<typeof createDonorPass> = null
  let failed = false
  // The frame's pairs, the farthest first by the neighbours' own faces
  const order = new Uint8Array(SYSTEM_MOST)
  const nearest = new Float64Array(SYSTEM_MOST)
  const start = () => { if (!builds && !pass && !failed) builds = startDonorPrograms(gl) }
  const waiting = () => {
    let left = 0
    if (!builds) return left
    for (const build of [builds.volume, builds.march]) if (!programDone(gl, build, parallel)) left++
    return left + gasProgramsLeft(gl, builds.gas, parallel)
  }
  function ready (whole: boolean) {
    if (failed) return NEVER
    if (pass) return 0
    const started = !builds
    start()
    if (!builds || (!whole && (started || waiting() > 0))) return LEFT
    pass = createDonorPass(gl, builds)
    builds = null
    failed = !pass
    return failed ? NEVER : 0
  }
  return {
    starts: { donor: start },
    waiting,
    stands: (_, camera) => ready(camera.whole),
    // The gas runs on with every step of the scene, drawn or not
    step ({ system: { donors } }, whole) {
      if (ready(whole) === 0) pass?.gas.step(donors.each, donors.count, whole)
    },
    save (into) {
      const was = into as GasCopy | null
      // One put back before the programs stood is still what there is
      if (pass) return pass.gas.save(was)
      return was
    },
    load (copy) {
      if (pass) pass.gas.load(copy as GasCopy | null)
      else if (copy && ready(true) === 0) (pass as ReturnType<typeof createDonorPass>)?.gas.load(copy as GasCopy)
    },
    drop (copy) { pass?.gas.drop(copy as GasCopy | null) },
    // The neighbour's own face: where it stands nearer than the centre it goes before what is there, else under it. Of several the
    // nearest that feeds the centre
    nearest ({ system }) {
      const { donors, unit } = system
      let least = Infinity
      for (let k = 0; k < donors.count; k++) {
        const { turn, fed, apart, frame, side } = donors.each[k]
        const away = (Math.hypot(fed[0] + turn[0], fed[1] + turn[1], fed[2] + turn[2]) - 1 + frame.first) * apart * unit
        let slot = k
        for (; slot > 0 && nearest[slot - 1] < away; slot--) {
          nearest[slot] = nearest[slot - 1]
          order[slot] = order[slot - 1]
        }
        nearest[slot] = away
        order[slot] = k
        if (side === 0) least = Math.min(least, away)
      }
      return least === Infinity ? nearest[donors.count - 1] : least
    },
    draw ({ system, step }, camera, layers) {
      if (!pass) return LEFT
      const { donors } = system
      let over = false
      for (let k = 0; k < donors.count; k++) {
        const laid = donors.each[order[k]]
        if (laid.side !== 0) {
          over = true
          continue
        }
        pass.gas.show(laid, camera.whole)
        gl.viewport(0, 0, camera.width, camera.height)
        layers.open(0)
        pass.draw(laid, camera, system.shared, 1)
      }
      if (over) {
        for (let k = 0; k < donors.count; k++) {
          const laid = donors.each[order[k]]
          if (laid.side === 0) continue
          pass.gas.show(laid, camera.whole)
          gl.viewport(0, 0, camera.width, camera.height)
          if (!layers.openSystem()) break
          // The list's layer is not brightened by the camera's motion (camera_motion.ts), so the pair takes it here, whole
          const [x, y, z] = laid.fed
          const far = Math.sqrt(x * x + y * y + z * z)
          const bluer = system.motion[3] > 0 ? motionBluer(system.motion, x / far, y / far, z / far) : 0
          pass.draw(laid, camera, system.shared, shiftLight(step.cameraClimb + bluer, step.particleBeam))
        }
      }
      layers.close()
      return LAID
    },
    dispose () {
      pass?.dispose()
      if (!builds) return
      for (const build of [builds.volume, builds.march]) dropProgram(gl, build)
      dropGasPrograms(gl, builds.gas)
    }
  }
}
