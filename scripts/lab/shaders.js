// Every program the scene hands the driver, built and asked how it went: the page side of
// `node scripts/lab.mjs shaders`. It names no program itself. It calls startRendererPrograms, makes the
// renderer and calls its prepare, as the page does, again until it says every program is started (its second
// stage waits for the driver to finish the first), then its waiting, as a film's render does, and watches what they link: a program that joins either
// is built here without a line of this file. A program's seconds run from its own link.
import { TELESCOPE_VARIANT } from '../../src/lib/composite_shader'
import { PROGRAM_PARTS, VARIANT_ORDER, createParticleRenderer, startFlowCutProgram, startFlowMapProgram, startFlowProgram, startRendererPrograms } from '../../src/lib/particle_renderer'
import { startMeetPrograms } from '../../src/lib/galaxies_meet_pass'
import { startClusterPrograms } from '../../src/lib/star_cluster_pass'
import { startSupernovaPrograms } from '../../src/lib/supernova_pass'
import { startSteadyPrograms } from '../../src/lib/steady_trails'
import { startSunPrograms } from '../../src/lib/sun_pass'
import { STEP_ALL, STEP_SYSTEM } from '../../src/lib/step_gates'
import { startSystemPrograms } from '../../src/lib/system_pass'
import { programKey } from './program_key.js'

// The function that asked for a program, read off the stack: the one above startProgram, which is how a
// program started outside startRendererPrograms gets a name here (startPhotonProgram, prepare)
function asker () {
  const frames = (new Error().stack ?? '').split('\n').map(line => /^\s*at (?:async )?(?:new )?(?:Object\.)?([\w$]+) /.exec(line)?.[1])
  const start = frames.indexOf('startProgram')
  return (start >= 0 && frames[start + 1]) || 'a caller it does not name'
}

// The lines of a shader's text a driver's log names ("ERROR: 0:812: ..."), each once
function namedLines (log, source) {
  const lines = source.split('\n')
  const named = new Set([...log.matchAll(/^(?:ERROR|WARNING): \d+:(\d+)/gm)].map(match => Number(match[1])))
  return [...named].filter(line => line >= 1 && line <= lines.length).map(line => ({ line, text: lines[line - 1].trim() }))
}

/**
 * Builds the renderer's programs and those its prepare starts, cold, and returns for each its name, whether
 * it linked, the seconds the driver took and what the driver said of its shaders and its link, with the
 * lines of the source its words name. `note` says what could not be reached when a program failed. A program whose
 * key is among `known` was built from the same texts before: the driver is not handed it, the renderer is told it
 * stands, and it is counted in `stood`.
 */
export async function shaders (gl, known = []) {
  // A driver that cannot be asked how far it is (a pod's, with no KHR_parallel_shader_compile) has a program done when
  // it answers for it. It is given the asking here, answered so: without it the renderer's waiting starts none of the
  // large programs, and the composite's variants went unbuilt and unnamed
  if (!gl.getExtension('KHR_parallel_shader_compile')) {
    const DONE = 0x91B1
    const extension = gl.getExtension.bind(gl)
    const asked = gl.getProgramParameter.bind(gl)
    gl.getExtension = name => name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: DONE } : extension(name)
    gl.getProgramParameter = (program, what) => what === DONE || asked(program, what)
  }
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  // What is linked from here on, with its shaders, which finishProgram would throw away once it has asked
  const linked = []
  const link = gl.linkProgram.bind(gl)
  const standing = new Set(known)
  const stood = new Set()
  // What was set on each program before its link, and the shaders compiled only as a program that moved takes them
  const set = new Map()
  const note = (program, given) => set.set(program, [...set.get(program) ?? [], given])
  const wrap = (name, does) => {
    const own = gl[name].bind(gl)
    gl[name] = (...given) => does(own, ...given)
  }
  wrap('bindAttribLocation', (own, program, place, name) => { note(program, [place, name]); own(program, place, name) })
  wrap('transformFeedbackVaryings', (own, program, names, mode) => { note(program, [...names]); own(program, names, mode) })
  const compile = gl.compileShader.bind(gl)
  gl.compileShader = () => {}
  wrap('getProgramParameter', (own, program, what) => stood.has(program) || own(program, what))
  wrap('getUniformLocation', (own, program, name) => stood.has(program) ? null : own(program, name))
  wrap('getAttribLocation', (own, program, name) => stood.has(program) ? -1 : own(program, name))
  wrap('useProgram', (own, program) => { if (!stood.has(program)) own(program) })
  gl.linkProgram = program => {
    const parts = gl.getAttachedShaders(program) ?? []
    if (standing.has(programKey(parts.map(shader => gl.getShaderSource(shader)), set.get(program) ?? []))) {
      stood.add(program)
      return
    }
    parts.forEach(compile)
    linked.push({ program, shaders: gl.getAttachedShaders(program) ?? [], asker: asker(), began: performance.now() })
    link(program)
  }
  gl.detachShader = () => {}
  gl.deleteShader = () => {}
  gl.deleteProgram = () => {}

  // Waits for the driver, which compiles on threads of its own, and notes when each program was done
  function look (entries) {
    let waiting = 0
    for (const entry of entries) {
      if (entry.seconds !== undefined) continue
      if (!parallel || gl.getProgramParameter(entry.program, parallel.COMPLETION_STATUS_KHR)) entry.seconds = (performance.now() - entry.began) / 1000
      else waiting++
    }
    return waiting
  }
  const pause = () => new Promise(resolve => setTimeout(resolve, 50))
  async function finished (entries) {
    while (look(entries) > 0) await pause()
  }

  // How many samplers a program reads: Direct3D takes 16 to a fragment shader, and a driver by Vulkan takes more and says nothing
  function samplersOf (program) {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return 0
    let many = 0
    for (let index = 0; index < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); index++) {
      const { type, size } = gl.getActiveUniform(program, index)
      if (SAMPLERS.some(name => gl[name] === type)) many += size
    }
    return many
  }
  const SAMPLERS = ['SAMPLER_2D', 'SAMPLER_3D', 'SAMPLER_CUBE', 'SAMPLER_2D_ARRAY', 'INT_SAMPLER_2D', 'UNSIGNED_INT_SAMPLER_2D', 'UNSIGNED_INT_SAMPLER_2D_ARRAY']

  function told (entry) {
    const said = []
    for (const shader of entry.shaders) {
      const log = (gl.getShaderInfoLog(shader) ?? '').trim()
      const compiled = Boolean(gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      if (compiled && log === '') continue
      const stage = gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? 'vertex' : 'fragment'
      said.push({ stage, compiled, log, lines: namedLines(log, gl.getShaderSource(shader) ?? '') })
    }
    // What its fragment shader is built with, which tells two programs of one text apart
    const fragment = entry.shaders.find(shader => gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER)
    const defines = [...(fragment ? gl.getShaderSource(fragment) ?? '' : '').matchAll(/^#define (\w+)$/gm)].map(match => match[1])
    return {
      name: entry.name + (defines.length > 0 ? ` with ${defines.join(', ')}` : ''),
      linked: Boolean(gl.getProgramParameter(entry.program, gl.LINK_STATUS)),
      // One of GLSL ES 1.00 has gl_FragCoord in half a float's bits (startProgram of gl_program.ts)
      old: entry.shaders.some(shader => !(gl.getShaderSource(shader) ?? '').startsWith('#version 300 es')),
      samplers: samplersOf(entry.program),
      seconds: entry.seconds, said, link: (gl.getProgramInfoLog(entry.program) ?? '').trim()
    }
  }

  // The renderer's own, each by its name in what startRendererPrograms returns
  // and those it starts on the first frame that asks for them: the flows' three (startFlowProgram, startFlowMapProgram,
  // startFlowCutProgram), a supernova's, a near star's, a star cluster's, a star system's and the trails' drawn anew
  const built = { ...startRendererPrograms(gl), flow: startFlowProgram(gl), flowMap: startFlowMapProgram(gl), flowCut: startFlowCutProgram(gl), supernova: startSupernovaPrograms(gl), sun: startSunPrograms(gl), cluster: startClusterPrograms(gl), meet: startMeetPrograms(gl), system: startSystemPrograms(gl), steady: startSteadyPrograms(gl) }
  const missing = []
  const name = (programs, prefix) => {
    for (const [key, build] of Object.entries(programs)) {
      if (build === null) missing.push(prefix + key)
      else if (stood.has(build.program)) continue
      else if (build.program) linked.find(entry => entry.program === build.program).name = prefix + key
      else name(build, `${prefix}${key}.`)
    }
  }
  name(built, '')
  for (const entry of linked) entry.name ??= `startRendererPrograms: ${entry.asker}`
  await finished(linked)
  const programs = linked.map(told)
  for (const lost of missing) programs.push({ name: lost, linked: false, seconds: 0, said: [], link: 'WebGL could not make its shaders or its program' })
  if (programs.some(program => !program.linked)) {
    return { programs, note: 'the renderer cannot be made without them, so the programs its prepare starts were not built' }
  }

  // Those the renderer builds when an effect first turns on, which its prepare starts ahead of time
  const own = linked.length
  const renderer = createParticleRenderer(gl, built)
  if (!renderer) return { programs, note: 'every program linked and createParticleRenderer still gave no renderer, so the programs its prepare starts were not built' }
  for (const entry of linked.slice(own)) entry.name = `createParticleRenderer: ${entry.asker}`
  const made = linked.length
  // Asked as the page asks it, each program it starts named by the stage that started it
  for (let stage = 0; ;) {
    const before = linked.length
    const done = renderer.prepare()
    if (linked.length > before) stage++
    for (const entry of linked.slice(before)) {
      const by = ['prepare', 'startVariant'].includes(entry.asker) ? '' : `: ${entry.asker}`
      entry.name = `prepare, stage ${stage}${by}`
    }
    if (done) break
    look(linked.slice(made))
    await pause()
  }
  // Those a render starts before its first frame and the page with the first frame that wants them (the composite's
  // variants with the traced disc, an echo, and the pair's tables), every part there is, and the variants with a
  // telescope's sky beside nothing, each other part by itself and the most at once
  renderer.expect({ parts: Object.keys(PROGRAM_PARTS), variants: [...VARIANT_ORDER, ...[0, 1, 4, 13, 16, 32, 36, 45].map(parts => TELESCOPE_VARIANT + parts)], steps: [], pasts: [] })
  const prepared = linked.length
  while (renderer.waiting() > 0) {
    look(linked.slice(made))
    await pause()
  }
  for (const entry of linked.slice(prepared)) entry.name = `waiting: ${entry.asker}`
  // and the field's step as a film's frames ask it (expect), with none of its gates, with each alone and with a star
  // system's beside each other: a law's text that reads what another's gate takes out builds in the whole step above and
  // in none of these
  const alone = [...Array(Math.round(Math.log2(STEP_ALL + 1))).keys()].map(bit => 1 << bit)
  for (const gates of new Set([0, ...alone, ...alone.map(gate => gate | STEP_SYSTEM)])) {
    const before = linked.length
    renderer.expect({ parts: [], variants: [], steps: [gates], pasts: [gates] })
    while (renderer.waiting() > 0) {
      look(linked.slice(made))
      await pause()
    }
    for (const entry of linked.slice(before)) entry.name = `the step with gates ${gates} (step_gates.ts)`
  }
  await finished(linked.slice(own))
  programs.push(...linked.slice(own).map(told))
  return { programs, note: '', stood: stood.size }
}
