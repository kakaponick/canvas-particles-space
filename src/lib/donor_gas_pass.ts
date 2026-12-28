// Keeps the gas of each neighbour star that feeds a body on the card and steps it (the equations: donor_gas.ts, their programs:
// donor_gas_glsl.ts). What the march draws of it (donor_pass.ts) is a texture of its own, laid once a frame.
//
// - A pair first shown has fed its body for Fed For turns: that time is run on a grid of a quarter of the cells, then of a half, then
//   on the finest (SETTLES), before a film's first frame; the page runs it over some seconds of frames and shows the disc fill.
// - From then on the steps are the frame's (GasLaid's `run`), so a film's gas is the same at every frame however it came there.
//   A page's frame that owes more than PAGE_STEPS lets the rest go.
// - The gas is state: a copy of the scene takes it (save, load), as it does the field.

import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { put4, rowUniforms } from './gl_uniforms'
import { copyPixels, copyTarget, dropTarget, type CopyTarget } from './field_feedback'
import { GAS_CELL, GAS_RINGS, GAS_ROUND, GAS_STEP, NECK, NECK_RINGS, NOTHING, SETTLES } from './donor_gas'
import { GAS_ROWS, gasFinerFragment, gasLookFragment, gasStepFragment, gasTurnFragment } from './donor_gas_glsl'
import type { DonorLaid } from './donor'
import { SUPERNOVA_VERTEX } from './supernova_glsl'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'

const FINEST = SETTLES.length - 1
// The steps a frame of the page takes at the most, of a coarse grid and of the finest
const PAGE_SETTLES = 500
const PAGE_STEPS = 60
// The steps handed to the card at once: a longer list holds up every other program of the computer
const AT_ONCE = 400

export interface GasPrograms {
  step: ProgramBuild | null
  turn: ProgramBuild | null
  finer: ProgramBuild | null
  look: ProgramBuild | null
}

export function startGasPrograms (gl: WebGL2RenderingContext): GasPrograms {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  const start = (fragment: string) => startProgram(gl, SUPERNOVA_VERTEX, fragment, quad)
  return { step: start(gasStepFragment), turn: start(gasTurnFragment), finer: start(gasFinerFragment), look: start(gasLookFragment) }
}
export const gasProgramsLeft = (gl: WebGL2RenderingContext, builds: GasPrograms, parallel: KHR_parallel_shader_compile | null) =>
  Object.values(builds).filter(build => !programDone(gl, build as ProgramBuild | null, parallel)).length
export const dropGasPrograms = (gl: WebGL2RenderingContext, builds: GasPrograms) => { for (const build of Object.values(builds)) dropProgram(gl, build as ProgramBuild | null) }

// How far a pair's gas has come: the grid it is on, the steps left there, the frame's steps it has taken, the turns it was asked
// to have fed, the time it has run; `on` while its pair is shown
interface GasAt { on: boolean, level: number, left: number, done: number, fed: number, time: number }

/** The gas of the pairs, copied: each one's grid as it stands and how far it had come */
export interface GasCopy { pairs: { body: number, at: GasAt, gas: CopyTarget }[] }

interface Target { texture: WebGLTexture | null, framebuffer: WebGLFramebuffer | null }
interface Kept {
  at: GasAt
  // Of each grid two, read and written by turns; the first holds the gas
  grids: (Target[] | null)[]
  look: Target
  looked: boolean
}

export type GasPass = NonNullable<ReturnType<typeof createGasPass>>

export function createGasPass (gl: WebGL2RenderingContext, builds: GasPrograms) {
  const made = [builds.step, builds.turn, builds.finer, builds.look].map(build => finishProgram(gl, build))
  if (made.some(program => !program)) {
    for (const program of made) gl.deleteProgram(program)
    return null
  }
  const programs = made as WebGLProgram[]
  const [step, turn, finer, look] = programs.map(program => {
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_gsGasMap'), ARRAY_UNITS.gasSolved)
    return { program, u: rowUniforms(gl, program, GAS_ROWS) }
  })
  type Program = typeof step
  const pairs = new Map<number, Kept>()

  function target (round: number, layers: number, format: number, unit: number): Target {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, layers > 1 ? 1 + Math.log2(round) : 1, format, round, round * GAS_RINGS / GAS_ROUND, layers)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, layers > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, layers > 1 ? gl.LINEAR : gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, layers > 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    for (let layer = 0; layer < layers; layer++) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + layer, texture, 0, layer)
    if (layers > 1) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    return { texture, framebuffer }
  }
  const empty = new Float32Array([NOTHING, 0, 0, 1e-4])
  function clear ({ framebuffer }: Target) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.clearBufferfv(gl.COLOR, 0, empty)
  }
  function grid (kept: Kept, level: number) {
    const { round } = SETTLES[level]
    return kept.grids[level] ??= [target(round, 1, gl.RGBA32F, ARRAY_UNITS.gasSolved), target(round, 1, gl.RGBA32F, ARRAY_UNITS.gasSolved)]
  }
  function keptOf (body: number) {
    let kept = pairs.get(body)
    if (!kept) {
      kept = { at: { on: false, level: 0, left: 0, done: 0, fed: 0, time: 0 }, grids: SETTLES.map(() => null), look: target(GAS_ROUND, 2, gl.RGBA16F, ARRAY_UNITS.gasLook), looked: false }
      pairs.set(body, kept)
    }
    return kept
  }

  const coarser = (level: number) => GAS_ROUND / SETTLES[level].round
  // The finest grid alone reaches past the first point
  const ringsOf = (rings: number, level: number) => level === FINEST ? rings : (rings - NECK_RINGS) / coarser(level)
  function send ({ program, u }: Program, { frame, well, gas }: DonorLaid, level: number, time: number, out = 0) {
    const by = coarser(level)
    gl.useProgram(program)
    put4(gl, u.gsGrid, 'round', SETTLES[level].round, 'rings', ringsOf(gas.rings, level), 'cell', GAS_CELL * by, 'first', level === FINEST ? NECK * frame.first : frame.first)
    put4(gl, u.gsPair, 'share', frame.share, 'well', well, 'step', GAS_STEP * by, 'drag', gas.drag)
    put4(gl, u.gsGas, 'cool', gas.cool, 'deep', gas.deep, 'feed', gas.feed, 'rim', gas.rim)
    put4(gl, u.gsEdge, 'neck', gas.neck, 'coldest', gas.coldest, 'stirred', gas.stirred, 'time', time)
    put4(gl, u.gsTip, 'level', frame.levels[frame.levels.length - 1], 'air', level === FINEST ? 1 : 0, 'out', out, 'sound', SETTLES[level].sound)
  }

  function run (kept: Kept, laid: DonorLaid, level: number, count: number) {
    if (count <= 0) return
    const two = grid(kept, level)
    const { round } = SETTLES[level]
    const { gas } = laid
    send(step, laid, level, kept.at.time)
    send(turn, laid, level, 0)
    gl.viewport(0, 0, round, ringsOf(laid.gas.rings, level))
    for (let k = 0; k < count; k++) {
      for (const { program, u } of [step, turn]) {
        gl.useProgram(program)
        if (u === step.u) put4(gl, u.gsEdge, 'neck', gas.neck, 'coldest', gas.coldest, 'stirred', gas.stirred, 'time', kept.at.time)
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, two[0].texture)
        gl.bindFramebuffer(gl.FRAMEBUFFER, two[1].framebuffer)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
        two.reverse()
      }
      kept.at.time += GAS_STEP * coarser(level)
      if (k % AT_ONCE === AT_ONCE - 1) gl.flush()
    }
  }

  const steps = (turns: number, level: number) => Math.round(turns * 2 * Math.PI / (GAS_STEP * coarser(level)))

  function begin (kept: Kept, fed: number) {
    const last = SETTLES.reduce((sum, { turns }) => sum + turns, 0)
    const { at } = kept
    at.on = true
    at.fed = fed
    at.done = at.time = 0
    // Less than the finer grids take is run on the finest alone
    at.level = fed > last ? 0 : FINEST
    at.left = steps(fed > last ? fed - last : fed, at.level)
    for (const one of grid(kept, at.level)) clear(one)
  }

  // Runs a pair's gas on to the frame; `whole` leaves nothing for later
  function advance (laid: DonorLaid, whole: boolean) {
    gl.disable(gl.BLEND)
    const kept = keptOf(laid.body)
    const { at } = kept
    if (!at.on || laid.gas.run < at.done || laid.gas.fed !== at.fed) begin(kept, laid.gas.fed)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.gasSolved)
    let may = whole ? Infinity : PAGE_SETTLES
    while (at.left > 0 && may > 0) {
      const count = Math.min(at.left, may)
      run(kept, laid, at.level, count)
      at.left -= count
      may -= count
      if (at.left > 0 || at.level === FINEST) continue
      const from = grid(kept, at.level)[0]
      const into = grid(kept, at.level + 1)
      for (const one of into) clear(one)
      send(finer, laid, at.level, 0, at.level + 1 === FINEST ? NECK_RINGS : 0)
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.gasSolved)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, from.texture)
      gl.bindFramebuffer(gl.FRAMEBUFFER, into[0].framebuffer)
      gl.viewport(0, 0, SETTLES[at.level + 1].round, ringsOf(laid.gas.rings, at.level + 1))
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      at.level++
      at.left = steps(SETTLES[at.level].turns, at.level)
    }
    if (at.left === 0) {
      const owed = laid.gas.run - at.done
      run(kept, laid, FINEST, whole ? owed : Math.min(owed, PAGE_STEPS))
    }
    at.done = laid.gas.run
    kept.looked = false
  }

  return {
    /** Runs the gas of the frame's pairs on by its steps */
    step (laid: readonly DonorLaid[], count: number, whole: boolean) {
      for (let k = 0; k < count; k++) advance(laid[k], whole)
      for (const [body, { at }] of pairs) {
        let shown = false
        for (let k = 0; k < count; k++) if (laid[k].body === body) shown = true
        if (!shown) at.on = false
      }
      gl.enable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    },
    /** Lays what the march reads of a pair's gas and binds it on its unit; `whole`: a film's first frame, which no step came before,
     *  shows what the pair had fed by then */
    show (laid: DonorLaid, whole: boolean) {
      const kept = keptOf(laid.body)
      if (!kept.at.on || (whole && kept.at.left > 0)) advance(laid, whole)
      if (!kept.looked) {
        kept.looked = true
        const { level } = kept.at
        gl.disable(gl.BLEND)
        send(look, laid, level, 0, level === FINEST ? 0 : NECK_RINGS)
        gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.gasSolved)
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, grid(kept, level)[0].texture)
        gl.bindFramebuffer(gl.FRAMEBUFFER, kept.look.framebuffer)
        gl.viewport(0, 0, GAS_ROUND, GAS_RINGS)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
        gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.gasLook)
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, kept.look.texture)
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
      }
      gl.enable(gl.BLEND)
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.gasLook)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, kept.look.texture)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    },
    save (into: GasCopy | null): GasCopy {
      const was = into?.pairs ?? []
      const copy: GasCopy = { pairs: [] }
      for (const [body, kept] of pairs) {
        if (!kept.at.on) continue
        const { round } = SETTLES[kept.at.level]
        const tall = round * GAS_RINGS / GAS_ROUND
        const gas = copyTarget(gl, was[copy.pairs.length]?.gas ?? null, round, tall, gl.RGBA32F)
        copyPixels(gl, grid(kept, kept.at.level)[0].framebuffer, gas.framebuffer, round, tall)
        copy.pairs.push({ body, at: { ...kept.at }, gas })
      }
      for (const { gas } of was.slice(copy.pairs.length)) dropTarget(gl, gas)
      return copy
    },
    load (copy: GasCopy | null) {
      for (const kept of pairs.values()) kept.at.on = kept.looked = false
      for (const { body, at, gas } of copy?.pairs ?? []) {
        const kept = keptOf(body)
        Object.assign(kept.at, at)
        const two = grid(kept, at.level)
        clear(two[1])
        copyPixels(gl, gas.framebuffer, two[0].framebuffer, gas.width, gas.height)
      }
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    },
    drop (copy: GasCopy | null) { for (const { gas } of copy?.pairs ?? []) dropTarget(gl, gas) },
    dispose () {
      for (const { grids, look: shown } of pairs.values()) {
        for (const { texture, framebuffer } of [...grids.flatMap(two => two ?? []), shown]) {
          gl.deleteFramebuffer(framebuffer)
          gl.deleteTexture(texture)
        }
      }
      pairs.clear()
      for (const program of programs) gl.deleteProgram(program)
    }
  }
}
