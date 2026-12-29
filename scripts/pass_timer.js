// What each draw of a frame costs the graphics card, by the program that drew. bench.mjs (passes) puts this
// script into the page before its own, so every WebGL2 call goes through it: each draw is timed with a
// query of EXT_disjoint_timer_query_webgl2 and added up under its pass's name. The page is not changed, and
// a build is measured as it is.
//
// On a card whose clock answers no query, bench.mjs passes --readback <n> sets window.passTimerReadback
// (and --readback-passes window.passTimerReadbackPasses, the composite unless it names others) before this
// script runs, and a draw of those passes is timed by the page's clock instead: one pixel of the frame
// buffer bound read back, which waits for every draw before it, the draw made once, the pixel read again,
// the draw made n times more, the pixel read a third time. The second wait less the first, over n - 1
// draws, is one draw's time with the read's own wait taken out. It holds for a pass that does the same work
// each time it is drawn again, one drawn over what is there (the composite, the sheet's lines, the
// photons), whatever light it adds; not for a pass that moves state (the step), which is counted, not timed.
(() => {
  const P = WebGL2RenderingContext.prototype
  const readback = Math.max(Math.round(Number(window.passTimerReadback) || 0), 0)
  const readbackPasses = new Set(window.passTimerReadbackPasses ?? ['composite'])
  const pixel = { bytes: new Uint8Array(4), floats: new Float32Array(4), words: new Uint32Array(4) }
  // A pass is known by a word only its program's shaders hold; one that matches none is named by its number
  // and its first attribute
  const PASSES = [
    ['shape census', /out vec2 v_counts/],
    ['shape tally', /sampler2D u_census/],
    ['step', /u_step\[/],
    ['ring deposit', /a_deposit/],
    ['fade', /u_fade/],
    ['stamp', /a_segment/],
    ['orbits', /u_orbitFrom/],
    ['pair rays', /u_pairCoarse/],
    ['composite', /u_frontImage/],
    // (a near star's own are drawn on the bodies' lattice too, and are told first)
    ['sun face', /void main[^]*granules \(|hugeCells/],
    ['sun far', /vec3 observatory/],
    ['system beams', /u_beamColor/],
    ['system neutron', /u_neutronLean\[/],
    ['system bodies', /u_bodyLattice/],
    ['system wipe', /sampler2D u_systemLayer/],
    ['echo table', /u_echoTableShape/],
    ['galaxy tiles', /u_tileGas/],
    ['galaxy map', /out vec4 over;/],
    ['galaxy shade', /out vec4 shade0/],
    ['galaxy rays', /sampler2DArray u_galaxyShade/],
    ['galaxy stars', /v_cloud/],
    ['galaxy crowd', /u_crowdAxes/],
    ['galaxy join', /u_galaxyRays/],
    ['sun beam', /u_sunPlate/],
    ['sun reach', /float open = 0\.0;/],
    ['sun skin', /vec3 lie \(/],
    ['sun lines', /u_sunBefore/],
    ['sun strands', /v_cool/],
    ['earth', /u_earthTarget/],
    ['cluster dust', /v_lamp/],
    ['cluster stars', /flat out vec2 v_flux/],
    ['cluster join', /u_clusterRays/],
    ['supernova march', /void starFace/],
    ['supernova haze', /sampler3D u_snHaze/],
    ['supernova threads', /sampler3D u_snRipples/],
    ['supernova threads laid', /sampler2DArray u_snThreads/],
    ['supernova knots', /sampler2DArray u_snMaps/],
    ['supernova dust', /vec\d u_dustShell\b/],
    ['neighbour star', /sampler3D u_dnVolume/],
    ['nebula sky', /u_nebulaReachMaps/],
    ['nebula reach', /u_nebulaPass\b/],
    ['echo sheet table', /u_sheetNormal/],
    ['sheet', /a_gridLine/],
    ['lattice', /a_latticeLine/],
    ['flows', /a_flowCorner/],
    ['photons', /vec4 u_run\b/],
    ['marks', /vec4 u_dash\b/],
    ['finish', /sampler2D u_bloom\b/],
    ['bloom levels', /sampler2D u_source\b/],
    ['screen', /u_finer/],
    ['smaa shares', /sampler2DArray u_area\b/],
    ['smaa edges', /sampler2DArray u_shown\b/],
    ['ring fade', /gl_VertexID == 1 \? 3\.0/]
  ]
  const sourceOf = new WeakMap()
  const textOf = new WeakMap()
  const nameOf = new WeakMap()
  const uniformOf = new WeakMap()
  // Frame buffers that write two targets at once (a layer the lens reads and its layer in front of the holes)
  const twoTargets = new WeakSet()
  const state = { program: null, framebuffer: null }
  let unnamed = 0
  let ext
  let context = null
  let timing = false
  // While held, draws are made and neither timed nor counted (whole steps, below); the context last drawn on
  let held = false
  let drawnOn = null
  const idle = []
  let waiting = []
  let passes = {}
  let uniforms = {}
  let ticks = 0
  let jumps = 0
  let run = 0

  const wrap = (name, make) => {
    P[name] = make(P[name])
  }
  wrap('shaderSource', original => function (shader, source) {
    sourceOf.set(shader, source)
    return original.call(this, shader, source)
  })
  wrap('attachShader', original => function (program, shader) {
    textOf.set(program, (textOf.get(program) ?? '') + '\n' + (sourceOf.get(shader) ?? ''))
    return original.call(this, program, shader)
  })
  wrap('useProgram', original => function (program) {
    state.program = program
    return original.call(this, program)
  })
  wrap('bindFramebuffer', original => function (target, framebuffer) {
    // Not the read frame buffer alone
    if (target !== 0x8CA8) state.framebuffer = framebuffer
    return original.call(this, target, framebuffer)
  })
  wrap('drawBuffers', original => function (buffers) {
    if (state.framebuffer && buffers.length > 1) twoTargets.add(state.framebuffer)
    return original.call(this, buffers)
  })

  function programName (program) {
    let name = nameOf.get(program)
    if (name === undefined) {
      const text = textOf.get(program) ?? ''
      const pass = PASSES.find(([, word]) => word.test(text))
      const attribute = /(?:attribute|in)\s+\w+\s+(a_\w+)/.exec(text)
      name = pass ? pass[0] : `program ${++unnamed} (${attribute ? attribute[1] : 'no attribute'})`
      nameOf.set(program, name)
    }
    return name
  }

  function passName () {
    if (!state.program) return 'no program'
    const name = programName(state.program)
    return state.framebuffer && twoTargets.has(state.framebuffer) ? name + ', 2 targets' : name
  }

  // Waits for everything the card was given: a read of one pixel of the frame buffer bound, a byte buffer's
  // as bytes and a float buffer's of any format as RGBA and FLOAT, which every one takes. An R11F_G11F_B10F
  // buffer names a packed type of its own, which none of these arrays takes: read in it, the read failed and
  // waited for nothing
  function waitForCard (gl) {
    if (gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE) === gl.UNSIGNED_BYTE) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel.bytes)
    else if (gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT) === gl.RGBA_INTEGER) gl.readPixels(0, 0, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, pixel.words)
    else gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel.floats)
  }

  // A draw timed by reading back (--readback): the passes named, wherever they draw
  function readTimed (gl, size, draw) {
    if (held) return draw()
    const name = passName()
    const pass = passes[name] ?? (passes[name] = { nanoseconds: 0, answered: 0, draws: 0, size: 0 })
    pass.draws++
    pass.size += size
    if (timing || !readbackPasses.has(name.replace(/, 2 targets$/, ''))) return draw()
    timing = true
    // One draw before the clock starts: the first after a wait also pays for the pass opened again and the card
    // woken, more than eight cheap draws take, and a cheap pass read below 0
    draw()
    waitForCard(gl)
    const start = performance.now()
    draw()
    waitForCard(gl)
    const once = performance.now()
    for (let i = 0; i < readback; i++) draw()
    waitForCard(gl)
    const end = performance.now()
    // Not held at 0: the waits' noise moves a quick draw's reading below 0 as often as above it, and the mean
    // stays true
    pass.nanoseconds += ((end - once) - (once - start)) * 1e6 / (readback - 1)
    pass.answered++
    timing = false
  }

  function timed (gl, size, draw) {
    drawnOn = gl
    if (readback > 0) return readTimed(gl, size, draw)
    if (held) return draw()
    if (ext === undefined) ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
    context = gl
    if (!ext || timing) return draw()
    const query = idle.pop() ?? gl.createQuery()
    timing = true
    gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
    draw()
    gl.endQuery(ext.TIME_ELAPSED_EXT)
    timing = false
    // A draw is counted as it is made and timed when its answer comes
    const name = passName()
    const pass = passes[name] ?? (passes[name] = { nanoseconds: 0, answered: 0, draws: 0, size: 0 })
    pass.draws++
    pass.size += size
    waiting.push({ query, pass, run })
  }
  wrap('drawArrays', original => function (mode, first, count) {
    timed(this, count, () => original.call(this, mode, first, count))
  })
  wrap('drawArraysInstanced', original => function (mode, first, count, instances) {
    timed(this, instances, () => original.call(this, mode, first, count, instances))
  })
  wrap('drawElements', original => function (mode, count, type, offset) {
    timed(this, count, () => original.call(this, mode, count, type, offset))
  })
  wrap('drawElementsInstanced', original => function (mode, count, type, offset, instances) {
    timed(this, instances, () => original.call(this, mode, count, type, offset, instances))
  })

  // The uniforms a frame sends, by name: what the dirty-checked setters let through
  wrap('getUniformLocation', original => function (program, name) {
    const location = original.call(this, program, name)
    if (location) uniformOf.set(location, [program, name])
    return location
  })
  for (const kind of ['uniform1f', 'uniform2f', 'uniform3f', 'uniform4f', 'uniform1i', 'uniform1ui', 'uniform1fv', 'uniform2fv', 'uniform3fv', 'uniform4fv']) {
    wrap(kind, original => function (location, ...values) {
      const known = location && uniformOf.get(location)
      if (known) {
        const name = `${known[1]} (${programName(known[0])})`
        uniforms[name] = (uniforms[name] ?? 0) + 1
      }
      return original.call(this, location, ...values)
    })
  }

  // A query's answer comes a few frames after its draw
  function collect () {
    requestAnimationFrame(collect)
    ticks++
    const gl = context
    if (!gl || !ext) return
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) jumps++
    let done = 0
    for (; done < waiting.length; done++) {
      const entry = waiting[done]
      if (!gl.getQueryParameter(entry.query, gl.QUERY_RESULT_AVAILABLE)) break
      const nanoseconds = gl.getQueryParameter(entry.query, gl.QUERY_RESULT)
      idle.push(entry.query)
      if (entry.run !== run) continue
      entry.pass.nanoseconds += nanoseconds
      entry.pass.answered++
    }
    if (done > 0) waiting = waiting.slice(done)
  }
  requestAnimationFrame(collect)

  window.passTimer = {
    // Starts the count over; draws made before it and still waiting for their answers are left out
    reset () {
      run++
      passes = {}
      uniforms = {}
      ticks = 0
      jumps = 0
    },
    // timer: whether the card's clock can be read; jumps: how often it lost its place (a run with any is void)
    read () {
      return JSON.stringify({ timer: Boolean(ext) || readback > 0, readback, ticks, jumps, passes, uniforms })
    },
    // Microseconds a step of `count` steps of the paused page (window.space.step with `options`) take by the
    // page's clock, made in one call with no draw timed, the card waited for by a fence before and after: the
    // card's work and the main thread's together, every pass of the step counted as it is in a frame. A
    // fence's answer comes between two tasks, so the wait looks again after each
    async wholeSteps (count, options) {
      const gl = drawnOn
      const settle = async () => {
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        gl.flush()
        while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise(resolve => setTimeout(resolve, 0))
        gl.deleteSync(fence)
      }
      held = true
      try {
        await settle()
        const start = performance.now()
        window.space.step(count, options)
        await settle()
        return (performance.now() - start) * 1000 / count
      } finally {
        held = false
      }
    }
  }
})()
