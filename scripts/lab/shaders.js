// Every program the scene hands the driver, built and asked how it went: the page side of
// `node scripts/lab.mjs shaders`. It names no program itself. It calls startRendererPrograms, makes the
// renderer and calls its prepare, as the page does, again until it says every program is started (its second
// stage waits for the driver to finish the first), and watches what they link: a program that joins either
// is built here without a line of this file. A program's seconds run from its own link.
import { createParticleRenderer, startFlowCutProgram, startFlowMapProgram, startFlowProgram, startRendererPrograms } from '../../src/lib/particle_renderer'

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
 * lines of the source its words name. `note` says what could not be reached when a program failed.
 */
export async function shaders (gl) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  // What is linked from here on, with its shaders, which finishProgram would throw away once it has asked
  const linked = []
  const link = gl.linkProgram.bind(gl)
  gl.linkProgram = program => {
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
      seconds: entry.seconds, said, link: (gl.getProgramInfoLog(entry.program) ?? '').trim()
    }
  }

  // The renderer's own, each by its name in what startRendererPrograms returns
  // and the flows' three, which the renderer starts on its first flow (startFlowProgram, startFlowMapProgram, startFlowCutProgram)
  const built = { ...startRendererPrograms(gl), flow: startFlowProgram(gl), flowMap: startFlowMapProgram(gl), flowCut: startFlowCutProgram(gl) }
  const missing = []
  const name = (programs, prefix) => {
    for (const [key, build] of Object.entries(programs)) {
      if (build === null) missing.push(prefix + key)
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
  await finished(linked.slice(own))
  programs.push(...linked.slice(own).map(told))
  return { programs, note: '' }
}
