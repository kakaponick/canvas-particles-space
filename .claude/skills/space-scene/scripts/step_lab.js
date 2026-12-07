// The field's own step on the graphics card, run on made-up records and read back: the check in numbers of a
// law of the step, which nothing in the scene reads back. It is one function for a page of a worktree's dev
// server (scripts/screen.mjs live starts one, on a port from 5200 up): run it there through chrome-devtools'
// evaluate_script with this file as its sourcePath. It imports the step's shaders from the page, steps a ring
// of matter in orbit four radii round a flat hole in a context of its own, the gas's census and means before
// each step as field_feedback.ts takes them, and returns lines: the ring's inner and outer edge by eighths of
// the turn (the 2nd and 98th hundredths of its distances from the hole, in the hole's radii), its mean radius
// there, its angular momentum, and before each such line its inner edge by 64ths with its largest jump
// between neighbours, which tells a ragged edge from a lopsided ring.
// Options are read from window.stepLab, set by an evaluate_script before the call:
//   frames, every       how many steps, and after how many a line is read back (300, 100)
//   count, half, seed   the particles, the ring's half width in radii, the seed of their places (24000, 0.15, 7)
//   shaderBirth         true: the ring is born by the step's own orbitBirth instead
//   collisions, pressure, delay   the gas's two numbers, and the steps it is held off for first (4, 0, 0)
//   relativity, farClock          the step's (1, 0)
//   push                a speed given every particle alike at birth, as a share of a circular orbit's
//   engine              true: the numbers of the page's own scene at 1600 x 900 (needs shaderBirth)
//   settings            any other step settings by their names (frameScale, viscosity)
// A new law of the step gets its option here and its numbers from here.
async () => {
  const opts = window.stepLab ?? {}
  const step = await import('/src/lib/field_step.ts')
  const shaders = await import('/src/lib/webgl_shaders.ts')
  const sim = await import('/src/lib/particle_simulation.ts')
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2')
  gl.getExtension('EXT_color_buffer_float')
  gl.getExtension('EXT_float_blend')
  const log = []
  const build = (vs, fs, attribs, varyings) => {
    const program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const shader = gl.createShader(type)
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) log.push('compile: ' + gl.getShaderInfoLog(shader))
      gl.attachShader(program, shader)
    }
    for (const [name, at] of Object.entries(attribs)) gl.bindAttribLocation(program, at, name)
    if (varyings) gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) log.push('link: ' + gl.getProgramInfoLog(program))
    return program
  }
  const cover = `#version 300 es
  void main () { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`
  const attribs = { a_place: 0, a_drift: 1, a_look: 2 }
  const stepProgram = build(step.fieldStepVertexShaderSource(shaders.RIDE_GLSL, shaders.BEHIND_GLSL), step.fieldStepFragmentShaderSource, attribs, step.FIELD_VARYINGS)
  const census = build(step.gasCensusVertexShaderSource, step.gasCensusFragmentShaderSource, attribs)
  const means = build(cover, step.gasMeansFragmentShaderSource, {})
  const SIDE = step.GAS_SIDE
  const FLOATS = step.FIELD_FLOATS
  const STRIDE = FLOATS * 4

  // The scene's numbers: flat, the hole 36 px across its shadow at the middle of a 1280 x 720 frame
  const R = opts.engine ? 72 : 36
  const G0 = opts.engine ? 0.86605 : (2 * Math.PI / 660) ** 2 * 125 * R
  const settings = sim.createStepSettings()
  Object.assign(settings, {
    frameScale: 1, time: 0, speed: 0, width: 1280, height: 720, focal: 1000, vanishX: 640, vanishY: 360, holeX: 640, holeY: 360,
    holeRadius: R, captureRadius: R, captureX: 640, captureY: 360, gravityReach: 5 * R, holeDepth: 1000, inertia: 0, farClock: opts.farClock ?? 0,
    gravityDepth: 180, gravityStrength: G0, gravityFalloff: 2, gravityBell: 3, farZ: 2000, threeD: 0, relativity: opts.relativity ?? 1,
    orbitShare: 1, orbitRadius: 4, orbitSpread: 0.3, orbitEscape: 12.9, orbitSense: 1, viscosity: 0, lineWidth: 2, minLineWidth: 1,
    baseBrightness: 1, maxOpacity: 1, opacityScale: 1, revealRadius: Infinity, swirlZ: -1
  }, opts.engine ? { width: 1600, height: 900, focal: 800, vanishX: 800, vanishY: 450, holeX: 800, holeY: 450, captureX: 800, captureY: 450, holeDepth: 1500, gravityDepth: 900, farZ: 5000, orbitalStrength: 40, redshift: 1, doppler: 1, beam: 3, shiftTint: 1, companionX: 800, companionY: 450 } : {}, opts.settings ?? {})
  const numbers = new Float32Array(step.STEP_VECTOR_COUNT * 4)
  step.fillStepNumbers(numbers, settings, 400, 0)

  const count = opts.count ?? 24000
  const half = opts.half ?? 0.15
  const records = new Float32Array(count * FLOATS)
  let seed = opts.seed ?? 7
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  const light = Math.sqrt(2 * (Math.sqrt(27) / 2) * G0 * R)
  for (let i = 0; i < count; i++) {
    const d = Math.sqrt((4 - half) ** 2 + ((4 + half) ** 2 - (4 - half) ** 2) * random()) * R
    const angle = random() * 2 * Math.PI
    const newton = d * G0 * (R / d) ** 2
    const speed = Math.sqrt(newton / Math.max(1 - 3 * settings.relativity * newton / (light * light), 0.1))
    if (opts.shaderBirth) { records.set([0, 0, settings.holeDepth, 1, 0, 0, 0, 1, 0, 0, 0], i * FLOATS); continue }
    records.set([Math.cos(angle) * d, Math.sin(angle) * d, 1000, 0, -Math.sin(angle) * speed + (opts.push ?? 0) * Math.sqrt(G0 * R / 4), Math.cos(angle) * speed, 0, 1, 0, 0, 0], i * FLOATS)
  }
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  const arrays = [gl.createVertexArray(), gl.createVertexArray()]
  for (let side = 0; side < 2; side++) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[side])
    gl.bufferData(gl.ARRAY_BUFFER, records, gl.DYNAMIC_COPY)
    gl.bindVertexArray(arrays[side])
    for (const [at, size, offset] of [[0, 4, 0], [1, 4, 16], [2, 3, 32]]) {
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE, offset)
    }
  }
  gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER, null)
  const coverArray = gl.createVertexArray()
  const target = (unit, width, height) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return framebuffer
  }
  const sumsTarget = target(22, SIDE + 2, SIDE)
  const meansTarget = target(21, SIDE * 2, SIDE)
  // Stand-ins for the textures the step's other samplers read
  for (const unit of [4, 15, 19]) target(unit, 1, 1)
  gl.useProgram(means)
  gl.uniform1i(gl.getUniformLocation(means, 'u_gasSums'), 22)
  gl.useProgram(census)
  const censusStep = gl.getUniformLocation(census, 'u_step')
  const collisions = opts.collisions ?? 4
  const pressure = opts.pressure ?? 0
  // The packed uniforms go up as the step's own parts pack them (fillGas, fillRide, fillPaletteSize)
  const packedNumbers = (floats, fill, ...values) => {
    const out = new Float32Array(floats)
    fill(out, ...values)
    return out
  }
  const gasNumbers = on => packedNumbers(step.GAS_FLOATS, step.fillGas, on ? collisions : 0, on ? pressure : 0, on)
  gl.uniform4fv(gl.getUniformLocation(census, 'u_gas'), gasNumbers(true))
  // The means read Pressure: with none they leave the mass and its change unmade
  gl.useProgram(means)
  gl.uniform4fv(gl.getUniformLocation(means, 'u_gas'), gasNumbers(true))
  gl.useProgram(stepProgram)
  const at = name => gl.getUniformLocation(stepProgram, name)
  gl.uniform1i(at('u_behindShape'), 4)
  gl.uniform1i(at('u_shapePoints'), 15)
  gl.uniform1i(at('u_shapeTally'), 19)
  gl.uniform1i(at('u_gasMeans'), 21)
  gl.uniform4fv(at('u_ride'), packedNumbers(step.RIDE_FLOATS, step.fillRide, 0, 1, 1, 0))
  gl.uniform4fv(at('u_gas'), gasNumbers(collisions > 0 || pressure > 0))
  gl.uniform4fv(at('u_palette'), new Float32Array(step.FIELD_PALETTE * 4).fill(255))
  gl.uniform4fv(at('u_paletteSize'), packedNumbers(step.PALETTE_SIZE_FLOATS, step.fillPaletteSize, 1, 255))
  gl.uniform4fv(at('u_step'), numbers)
  gl.enable(gl.BLEND)

  let current = 0
  const frames = opts.frames ?? 300
  const back = new Float32Array(count * FLOATS)
  for (let f = 1; f <= frames; f++) {
    const on = f > (opts.delay ?? 0) && (collisions > 0 || pressure > 0)
    if (on) {
      gl.useProgram(census)
      gl.uniform4fv(censusStep, numbers)
      gl.bindFramebuffer(gl.FRAMEBUFFER, sumsTarget)
      gl.viewport(0, 0, SIDE + 2, SIDE)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.bindVertexArray(arrays[current])
      gl.drawArrays(gl.POINTS, 0, count)
      gl.disable(gl.BLEND)
      gl.bindVertexArray(coverArray)
      gl.bindFramebuffer(gl.FRAMEBUFFER, meansTarget)
      gl.viewport(0, 0, SIDE * 2, SIDE)
      gl.useProgram(means)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    gl.useProgram(stepProgram)
    gl.uniform1ui(at('u_tick'), f + (opts.tick ?? 0))
    gl.uniform4fv(at('u_gas'), gasNumbers(on))
    gl.bindVertexArray(arrays[current])
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buffers[1 - current])
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, 0, count)
    gl.endTransformFeedback()
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindVertexArray(null)
    current = 1 - current
    if (f % (opts.every ?? 100) === 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[current])
      gl.getBufferSubData(gl.ARRAY_BUFFER, 0, back)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      const sectors = Array.from({ length: 8 }, () => [])
      let momentum = 0
      for (let i = 0; i < count; i++) {
        const o = i * FLOATS
        const seen = settings.focal / back[o + 2]
        const x = back[o] * seen + settings.vanishX - settings.holeX
        const y = back[o + 1] * seen + settings.vanishY - settings.holeY
        let turn = Math.atan2(y, x) / (2 * Math.PI)
        turn -= Math.floor(turn)
        sectors[Math.min(7, Math.floor(turn * 8))].push(Math.hypot(x, y) / R)
        momentum += (x * back[o + 5] - y * back[o + 4]) / (R * R)
      }
      { const fine = Array.from({ length: 64 }, () => []); for (let i = 0; i < count; i++) { const o = i * FLOATS; const seen = settings.focal / back[o + 2]; const x = back[o] * seen + settings.vanishX - settings.holeX; const y = back[o + 1] * seen + settings.vanishY - settings.holeY; let turn = Math.atan2(y, x) / (2 * Math.PI); turn -= Math.floor(turn); fine[Math.min(63, Math.floor(turn * 64))].push(Math.hypot(x, y) / R) } const edge = fine.map(s => { s.sort((a, b) => a - b); return s[Math.floor(s.length * 0.03)] }); const outer = fine.map(s => s[Math.floor(s.length * 0.97)]); let jump = 0; let where = 0; for (let k = 0; k < 64; k++) { const d = Math.abs(edge[k] - edge[(k + 1) % 64]); if (d > jump) { jump = d; where = k } } log.push('   inner edge ' + Math.min(...edge).toFixed(2) + '..' + Math.max(...edge).toFixed(2) + ', outer ' + Math.min(...outer).toFixed(2) + '..' + Math.max(...outer).toFixed(2) + ', largest jump ' + jump.toFixed(2) + ' at ' + (where / 64 * 360).toFixed(0) + ' deg; inner by 8ths of 64: ' + edge.filter((e, k) => k % 4 === 0).map(e => e.toFixed(2)).join(' ')) }
      log.push((f / 60).toFixed(1) + ' s: ' + sectors.map(s => { s.sort((a, b) => a - b); return s[Math.floor(s.length * 0.02)].toFixed(2) + '..' + s[Math.floor(s.length * 0.98)].toFixed(2) }).join('  ') + '  mean ' + sectors.map(s => (s.reduce((a, b) => a + b, 0) / s.length).toFixed(3)).join(' ') + '  L ' + (momentum * 60).toFixed(1))
    }
  }
  log.push('error ' + gl.getError())
  return log
}
