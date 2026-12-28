// The scene itself, in Node: what `advance` hands the renderer for a frame, read with no graphics card.
//
// createScene asks for a WebGL2 context and draws through it. The stand-in here answers every call and
// draws nothing: a constant is a number of its own, a status is a yes, a handle is an empty object, and a
// uniform's place one that holds its name, so a law tells what was sent where. So the scene runs as it runs
// on the page up to the card's edge, and a law reads the frame it assembled
// (`scene.frame.composite` for the composite pass, `scene.frame.step` for the field's step). Nothing a
// shader does is here: the numbers are the main thread's.
//
// - A newborn's past is run whole by `advance`, up to 1e8 steps and more at a knob's far end, each a step's
//   calls here: read its span with `scene.settle(input)`, which runs one slice, then
//   `scene.frame.fieldSettle`; or put a setter on `scene.frame.fieldSettle` before `advance`
//   (Object.defineProperty, as `boundPast` in gl_calls.mjs does), which keeps the span and runs none of it.
// - frameOf takes a number as it is handed, where a film takes it to its slider's step: a tracer placed by it
//   gives its settings on their sliders' steps first (describe gives each step), or the still and the
//   stand-in part by the step (D6's second hole 4.9 pixels off at Position Y 0.755).
// - A setting is named by the store's key (`gravityFarClock`; `farClock` is the step's word for it): a key the
//   store does not hold is carried and changes nothing, so read `scene.frame.step` back once for a knob a
//   probe turns.

// `calls`, when given, gets each call the scene makes as [its name, its arguments]. `units`, when given, is
// kept as the card keeps its texture units: `bound` the 2D texture each unit holds (a Map by the unit's number),
// which a question for TEXTURE_BINDING_2D answers for the active one, and `made` the unit active at each
// texStorage2D and texImage2D, in order
export function standIn (width, height, calls = null, units = null) {
  const constants = new Map()
  let active = 0
  // Each name's answer, made when it is first asked for: a frame asks for some thousands
  const answers = new Map()
  const gl = new Proxy({}, {
    get (_, key) {
      let answer = answers.get(key)
      if (answer === undefined) answers.set(key, answer = answerTo(key))
      return answer
    }
  })
  function answerTo (key) {
    if (typeof key !== 'string') return undefined
    if (key === 'canvas') return { width, height }
    if (key === 'drawingBufferWidth') return width
    if (key === 'drawingBufferHeight') return height
    // A constant of the context, each its own number
    if (/^[A-Z][A-Z0-9_]*$/.test(key)) {
      if (!constants.has(key)) constants.set(key, 1000 + constants.size)
      return constants.get(key)
    }
    // The questions the renderer asks before it draws: a limit, an error, a status, a log
    if (key === 'getParameter') return what => units && what === gl.TEXTURE_BINDING_2D ? units.bound.get(active) ?? null : 16384
    if (units && (key === 'activeTexture' || key === 'bindTexture' || key === 'texStorage2D' || key === 'texImage2D')) {
      return (...args) => {
        if (key === 'activeTexture') active = args[0] - gl.TEXTURE0
        else if (key === 'bindTexture') { if (args[0] === gl.TEXTURE_2D) units.bound.set(active, args[1]) }
        else units.made.push(active)
        if (calls) calls.push([key, args])
      }
    }
    if (key === 'getError') return () => 0
    if (key === 'isContextLost') return () => false
    if (key === 'checkFramebufferStatus') return () => gl.FRAMEBUFFER_COMPLETE
    if (key === 'getShaderParameter' || key === 'getProgramParameter') return () => true
    if (key === 'getShaderInfoLog' || key === 'getProgramInfoLog') return () => ''
    if (key === 'getSupportedExtensions') return () => []
    if (key === 'getExtension') return () => ({})
    if (key === 'getUniformLocation') return (_, name) => ({ name })
    if (key === 'getAttribLocation') return () => 0
    if (key.startsWith('create')) return () => ({})
    if (calls) return (...args) => { calls.push([key, args]) }
    return () => undefined
  }
  return gl
}

/** Star System's list with one neutron star in the main hole's stead, its rim seen `rim` shadow radii out, and `more` of its fields */
export const steadStar = (m, rim, more = {}) => ({
  starSystem: m.star_system.starSystemText([{ name: 'Star', face: 'neutron', stead: 'main', radius: 1 / (m.ray_image.surfaceDepth(rim) * m.units.SHADOW_RADII), ...more }])
})

/** The real Earth alone, a Radius of 1 wide and as heavy as matter needs that falls to it, flown round; `others` go round it, and `more` of its fields */
export const realEarth = (m, others = [], more = {}) => ({
  blackHoleSize: 0, starSystem: m.star_system.starSystemText([{ name: 'Earth', face: 'earth', mass: m.earth.EARTH_MATTER_MASS, radius: 1, ...more }, ...others])
})

// The camera straight on and still: it looks along the line of flight, and the scene's own axes are the picture's
export const AT_REST = { cameraYaw: 0, cameraPitch: 0, cameraFloat: 0 }

/**
 * The scene made from the page's defaults with `settings` over them on a view of `width` by `height` CSS
 * pixels, its programs built and its hole placed, before its first step; and the input it was made from.
 * `m` is the laws' bundle, which holds the scene and the page's store; `calls`, when given, gets every
 * call it makes on the context from then on that is not a question or a making. It is handed the merger's
 * phases, as a film's render hands them to a film with a second hole (merger_load.ts), unless `phases` is false.
 * `units` ({ bound: new Map(), made: [] }), when given, keeps the context's texture units from its making on (standIn).
 */
export function sceneOf (m, settings, { width = 1920, height = 1080, calls = null, phases = true, units = null, unsettled = false } = {}) {
  const input = { settings: { ...m.particle_store.useParticleStore.getState(), ...settings }, reducedMotion: false, tilt: { x: 0, y: 0 }, unsettled }
  const scene = m.scene.createScene(standIn(width, height, calls, units), 1, input)
  scene.resize(width, height, 1, true)
  scene.ready(true)
  if (phases) scene.setMergerPhases(m.merger_attach)
  scene.placeHole(input)
  if (calls) calls.length = 0
  return { scene, input }
}

/**
 * The frame the scene assembles from the page's defaults with `settings` over them, after `frames` steps of
 * a sixtieth of a second on a view of `width` by `height` CSS pixels. `m` is the laws' bundle, which holds
 * the scene and the page's store.
 */
export function frameOf (m, settings, { frames = 2, width = 1920, height = 1080 } = {}) {
  const { scene, input } = sceneOf(m, settings, { width, height })
  for (let frame = 0; frame < frames; frame++) scene.advance(1 / 60, input)
  return scene.frame
}
