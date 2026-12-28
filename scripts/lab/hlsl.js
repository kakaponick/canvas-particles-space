// ANGLE's HLSL of every program the scene hands the driver: the page side of `node scripts/lab.mjs hlsl`.
// lab.mjs bundles this file once a tree, `scene` aliased to that tree's src/lib/particle_renderer.ts, so a
// commit's programs and this checkout's are read by the same code. It calls startRendererPrograms, makes the
// renderer and calls its prepare, as the page does (lab/shaders.js), and keeps every shader they hand the
// driver with the program it was linked into, by the same names `lab.mjs shaders` prints.
//
// Nothing is linked: ANGLE writes a shader's HLSL when it compiles it, and Direct3D's compiler, the seconds
// and the processor a cold link takes, runs at the link alone. So linkProgram is kept from the driver and the
// renderer is told every program linked; it asks an unlinked program's uniforms and gets nulls, which its
// setters take. What WEBGL_debug_shaders hands back is the HLSL before the link fills its placeholders (the
// attributes, the outputs), which lab/hlsl_compile.mjs fills.
import * as scene from 'scene'

const { createParticleRenderer, startRendererPrograms } = scene

// The function that asked for a program, read off the stack: the one above startProgram, or the next with a start in its name
// where that one has none (a list's programs, startSunPrograms)
function asker () {
  const frames = (new Error().stack ?? '').split('\n').map(line => /^\s*at (?:async )?(?:new )?(?:Object\.)?([\w$]+) /.exec(line)?.[1])
  const start = frames.indexOf('startProgram')
  return (start >= 0 && (frames[start + 1] || frames.slice(start + 1).find(name => /^start/.test(name ?? '')))) || 'a caller it does not name'
}

/**
 * Every program's name (the field's step of the variant `gates` names, step_gates.ts, its whole text when none),
 * and for each of its shaders its stage, whether it compiled, the driver's log and
 * ANGLE's HLSL; `note` says what could not be reached.
 */
export function translate (gates) {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) throw new Error('this browser gives no WebGL2 context')
  const debug = gl.getExtension('WEBGL_debug_shaders')
  if (!debug) throw new Error('this browser gives no WEBGL_debug_shaders: it was started without --enable-privileged-webgl-extensions')
  const linked = []
  gl.linkProgram = program => {
    linked.push({ program, shaders: gl.getAttachedShaders(program) ?? [], asker: asker() })
  }
  const parameter = gl.getProgramParameter.bind(gl)
  const parallel = gl.getExtension('KHR_parallel_shader_compile')
  gl.getProgramParameter = (program, name) => (name === gl.LINK_STATUS || name === parallel?.COMPLETION_STATUS_KHR) ? true : parameter(program, name)
  gl.detachShader = () => {}
  gl.deleteShader = () => {}
  gl.deleteProgram = () => {}

  const told = entry => {
    const fragment = entry.shaders.find(shader => gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER)
    const defines = [...(fragment ? gl.getShaderSource(fragment) ?? '' : '').matchAll(/^#define (\w+)$/gm)].map(match => match[1])
    return {
      name: entry.name + (defines.length > 0 ? ` with ${defines.join(', ')}` : ''),
      shaders: entry.shaders.map(shader => {
        const compiled = Boolean(gl.getShaderParameter(shader, gl.COMPILE_STATUS))
        return {
          stage: gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.VERTEX_SHADER ? 'vertex' : 'fragment',
          compiled,
          log: (gl.getShaderInfoLog(shader) ?? '').trim(),
          hlsl: compiled ? debug.getTranslatedShaderSource(shader) : ''
        }
      })
    }
  }

  // A program prepare starts itself is named by a word only its fragment shader holds, as pass_timer.js names its
  // pass: the still pair's echo table and the moving pair's sheet table read "prepare" and "prepare #2" (F37)
  const OWN = [['echo table', /u_echoTableShape/], ['echo sheet table', /u_sheetNormal/]]
  const ownName = entry => {
    const source = entry.shaders.map(shader => gl.getShaderSource(shader) ?? '').join('\n')
    const found = OWN.find(([, word]) => word.test(source))
    return found ? `: ${found[0]}` : ''
  }

  // and the flows' own, which the renderer starts on its first flow (startFlowProgram and its kin); a tree from before them
  // starts the flows' among its own. The trails' drawn anew (steady_trails.ts) are in no film's list, so they stand here too
  const built = { ...startRendererPrograms(gl, gates), ...(scene.startFlowProgram ? { flow: scene.startFlowProgram(gl) } : {}), ...(scene.startFlowMapProgram ? { flowMap: scene.startFlowMapProgram(gl) } : {}), ...(scene.startFlowCutProgram ? { flowCut: scene.startFlowCutProgram(gl) } : {}), ...(scene.startSteadyPrograms ? { steady: scene.startSteadyPrograms(gl) } : {}) }
  const name = (programs, prefix) => {
    for (const [key, build] of Object.entries(programs)) {
      if (build === null) continue
      if (build.program) {
        const entry = linked.find(one => one.program === build.program)
        if (entry) entry.name = prefix + key
      } else {
        name(build, `${prefix}${key}.`)
      }
    }
  }
  name(built, '')
  for (const entry of linked) entry.name ??= `startRendererPrograms: ${entry.asker}`
  const own = linked.length
  let note = ''
  try {
    const renderer = createParticleRenderer(gl, built)
    if (!renderer) throw new Error('createParticleRenderer gave no renderer')
    for (const entry of linked.slice(own)) entry.name = `createParticleRenderer: ${entry.asker}`
    const made = linked.length
    // Asked until it says every program is started: its second stage waits for the first, which the driver is
    // told is done. A tree from before the stages (7b82f793) returns nothing from its one call. A program is
    // named by what it is, not by its stage, so two trees' programs meet by name
    for (let calls = 0; renderer.prepare() === false && calls < 10; calls++);
    for (const entry of linked.slice(made)) entry.name = entry.asker === 'prepare' ? `prepare${ownName(entry)}` : entry.asker === 'startVariant' ? 'prepare' : `prepare: ${entry.asker}`
    // and those the page starts with the first frame that wants them, which a render's waiting starts at once (lab/shaders.js):
    // the composite's variants, a telescope's sky among them, a supernova's programs, a near star's, a neighbour's, a cluster's, a star system's
    const prepared = linked.length
    const beside = [0, 1, 4, 13, 16, 32, 36, 45]
    if (renderer.expect) {
      const telescope = scene.compositeVariant(true, false, false, false, false, false, false, false)
      renderer.expect({ parts: Object.keys(scene.PROGRAM_PARTS), variants: [...scene.VARIANT_ORDER, ...beside.map(parts => telescope + parts)], steps: [], pasts: [] })
    } else {
      // A tree from before the one list, whose waiting starts all but these two
      renderer.expectTelescope?.(beside)
      renderer.expectSystem?.(true)
    }
    for (let calls = 0; renderer.waiting?.() > 0 && calls < 10; calls++);
    for (const entry of linked.slice(prepared)) entry.name = `waiting: ${entry.asker}`
  } catch (error) {
    note = `the renderer's own programs were read and those its prepare starts were not: ${error.message ?? error}`
  }
  return { programs: linked.map(told), note }
}
