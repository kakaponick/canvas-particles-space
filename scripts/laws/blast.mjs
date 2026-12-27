// The blast's matter front on the dust (src/lib/composite_show.ts). The law is the composite's own function, cut out by
// name (cut.mjs) and run in Node (glsl_run.mjs), so it holds with no graphics card; uniforms as the renderer sends them
// (particle_renderer.ts). Places are composite pixels from the blast, the front's middle and width any two. The dust
// cloud is noise, outside the law, which reads the light a unit of it gives.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

// The matter front's middle and its width, pixels from the blast (u_waveRadius, u_waveWidth)
const MIDDLE = 400
const WIDTH = 60
// Matter Lights Dust, Flare Place, Flare Sharpness and Matter Clears Dust at their defaults (their specs')
const DEFAULTS = { shock: 1.2, offset: 0.6, sharpness: 3, sweep: 1 }

// The dust a front that clears `sweep` of it leaves `d` from the blast: all of it ahead of the front, `1 -
// sweep` behind it, a smoothstep across its width between
function leftByLaw (d, sweep) {
  const t = Math.min(Math.max((d - (MIDDLE - WIDTH)) / (2 * WIDTH), 0), 1)
  return 1 - sweep * (1 - t * t * (3 - 2 * t))
}

// On dust that is all there: the flare peaks at Matter Lights Dust, Flare Place widths outside the front's middle, and
// falls as exp(-Sharpness x^2) a width x from there
const flareByLaw = (d, { shock, offset, sharpness }) => shock * Math.exp(-sharpness * ((d - MIDDLE) / WIDTH - offset) ** 2)

// As films/dust_echo: a slow matter front on a sheet of dust at depth, a star with no hole mid-frame, a still camera,
// Echo Stays Lit 0, matter at a supernova ejecta's pace, Flare Place and Flare Sharpness at their defaults
const SLOW_FRONT = {
  fieldEnabled: false, blackHoleFormed: 0, lensingFormed: 0, ringFormed: 0, blackHoleX: 0.5, blackHoleY: 0.5,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, starsTwinkle: 0,
  echoPower: 2.5, echoFloor: 0, echoDecay: 0.08, matterSpeed: 0.03, dustShock: 2.4
}
// The sheet 4 radii before the star and 8 behind it
const SLOW_SHEETS = [4, -8]
// The Blast Clock's seconds between the frames read, and the pixels between the places read each way
const SLOW_TICK = 0.1
const SLOW_PIXEL = 12

// A star that explodes in a field, before a still camera: its shell is drawn some 0.03 of the short side out as it leaves
// the star's face and 0.45 fourteen seconds on. The field is hidden till the front has passed it, the dust stands in space
const EXPLODES = {
  supernova: 1, star: 1, starRadiusStart: 0.03, starRadiusGrowth: 0, blastBirth: 1, dustVolume: 1, dustDims: 1,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, numParticles: 1000
}
const EXPLODED_SHORT = 1080
// The Blast Clock's seconds and the suns of ejecta the drawn shell is read at
const EXPLODED_CLOCKS = [0.2, 1, 3, 8, 14]
const EXPLODED_MASSES = [2, 40]

export default function blast ({ law }, m) {
  // struckDust is cut out with dustLeft, which it reads: a flare that did not read it would still run, and show the
  // light it gives dust that is gone
  const run = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'struckDust', ['d', 'shock', 'dustLeft']).text)
  // struckDust: the light of a unit of cloud `d` from the blast where the front strikes it, `shock` as the renderer
  // sends it (u_dustShockNow) or as the light echo's grain has it there
  const struck = (d, knobs = {}) => {
    const { shock, offset, sharpness, sweep } = { ...DEFAULTS, ...knobs }
    return run({ d, shock }, '', ['struckDust(d, shock)'], {
      u_waveRadius: MIDDLE,
      u_waveWidth: WIDTH,
      u_dustSweep: sweep,
      // Flare Place, the thinness as a rate for exp2 (expRate in particle_renderer.ts), and the tint
      u_dustFlare: [offset, -sharpness * Math.LOG2E, 0.5]
    })[0]
  }
  const across = Array.from({ length: 61 }, (_, i) => MIDDLE + WIDTH * (i / 10 - 3))

  law('Dust is lit only where it is: the matter front\'s flare (Matter Lights Dust) lights the dust Matter Clears Dust leaves, and none it has wiped out', t => {
    const behind = { offset: -1 }
    t.near('the flare\'s peak a width inside the front\'s middle (Flare Place -1), where Matter Clears Dust 1 has wiped the dust out',
      struck(MIDDLE - WIDTH, behind), 0, 1e-12)
    t.near('the brightest the flare is there anywhere inside the front\'s inner edge',
      Math.max(...across.filter(d => d <= MIDDLE - WIDTH).map(d => struck(d, behind))), 0, 1e-12)
    t.near('the same peak at Matter Clears Dust 0, where the dust stays: Matter Lights Dust itself',
      struck(MIDDLE - WIDTH, { ...behind, sweep: 0 }), DEFAULTS.shock, 1e-9)
    t.near('the same peak at Matter Clears Dust 0.5: half of Matter Lights Dust',
      struck(MIDDLE - WIDTH, { ...behind, sweep: 0.5 }), DEFAULTS.shock / 2, 1e-9)
    t.near('the flare\'s peak at the defaults (Flare Place 0.6), on the 0.896 of the dust left four fifths across the front',
      struck(MIDDLE + DEFAULTS.offset * WIDTH), DEFAULTS.shock * 0.896, 1e-9)
    let widest = 0
    for (const sweep of [0, 0.5, 1]) {
      for (const offset of [-1, 0, 0.6, 1]) {
        for (const d of across) {
          widest = Math.max(widest, Math.abs(struck(d, { sweep, offset }) - flareByLaw(d, { ...DEFAULTS, offset }) * leftByLaw(d, sweep)))
        }
      }
    }
    t.below(`the widest gap between the flare's light and the flare as set times the dust left, over ${3 * 4 * across.length} places at Matter Clears Dust 0, 0.5 and 1 and Flare Place -1 to 1`, widest, 1e-9)
  })

  // The echo's variant (BLAST_ECHO) is drawn while advance says a grain of the frame may be seen lit. The scene on the
  // stand-in hands the composite that gate and the numbers the variant reads; the flare is worked out here as the
  // variant does, at the grain a pixel's straight ray meets (echoStraight, echoGrain's closed form with no hole),
  // struck while the front's radius is r + (Matter Speed)(tau - r), and as the flat front draws it without the variant,
  // at the pixel's own distance from the blast
  law('A slow matter front is seen striking a sheet at depth by the grain\'s delay for as long as its flare shows on the frame: the echo\'s variant is drawn on every frame where the flare it draws shows, and the frames it is not drawn on give the dust no flare in the blast\'s plane, at Echo Stays Lit 0 on sheets before a star and behind it', SLOW_SHEETS, (t, dustDepth) => {
    const { FADED } = m.blast
    const { echoStraight } = m.blast_echo
    const width = 1920
    const height = 1080
    const { scene, input } = sceneOf(m, { ...SLOW_FRONT, dustDepth, blast: 0 }, { width, height })
    const { dustShockOffset: offset, dustShockSharpness: sharpness, dustSweep: sweep } = input.settings
    // The composite's focal length, half the long side (skyCamera in particle_renderer.ts)
    const focal = Math.max(width, height) / 2
    let offVariant = 0
    let offFlat = 0
    let offFrames = 0
    let lastSeen = 0
    let lastHeld = 0
    let cornerRun = 0
    for (let clock = SLOW_TICK; ; clock += SLOW_TICK) {
      input.settings.blast = clock
      scene.advance(1 / 60, input)
      const c = scene.frame.composite
      const middle = c.waveRadius
      const band = c.waveWidth
      const pace = c.waveRadius / c.lightRadius
      // The flare struckDust draws `d` from the blast at strength `shock`, on the dust the front leaves there
      const flare = (d, shock) => {
        const edge = Math.min(Math.max((d - (middle - band)) / (2 * band), 0), 1)
        const left = 1 - sweep * (1 - edge * edge * (3 - 2 * edge))
        return shock * Math.exp(-sharpness * ((d - middle) / band - offset) ** 2) * left
      }
      let variant = 0
      let flat = 0
      for (let y = SLOW_PIXEL / 2; y < height; y += SLOW_PIXEL) {
        for (let x = SLOW_PIXEL / 2; x < width; x += SLOW_PIXEL) {
          const d = Math.hypot(x - c.centerX, y - c.centerY)
          const [, away, tau] = echoStraight(d / focal, c.echoCamera, c.echoDepth)
          if (away >= 0) {
            const r = away * c.echoUnit
            variant = Math.max(variant, flare((away + pace * (tau - away)) * c.echoUnit, c.dustShock * Math.max(1 - r / c.echoShockReach, 0)))
          }
          flat = Math.max(flat, flare(d, c.dustShockNow))
        }
      }
      // The seconds of the clock the matter takes to run from the blast to the frame's corner
      cornerRun = Math.hypot(Math.max(c.centerX, width - c.centerX), Math.max(c.centerY, height - c.centerY)) / (pace * c.lightSpeed)
      if (variant >= FADED) lastSeen = clock
      if (c.echo === 1) lastHeld = clock
      else {
        offFrames++
        offVariant = Math.max(offVariant, variant)
        offFlat = Math.max(offFlat, flat)
      }
      // Past the matter's reach by a fifth, which the farthest grain's seen radius, (1 + Matter Speed) of its
      // distance, stays short of
      if (middle > 1.2 * c.echoShockReach) break
    }
    t.above('the last second of the Blast Clock the flare shows on the frame, the light\'s ring long gone (the light crosses the frame in under a second)', lastSeen, 5)
    t.above('the frames of the clock the variant is not drawn on, before the matter is past its reach', offFrames, 0)
    t.below('the brightest the variant\'s flare would be on a frame it is not drawn on, of what 8 bits show', offVariant, FADED)
    t.is('the brightest the flat front\'s flare is on a frame the variant is not drawn on', offFlat, 0)
    t.below('the seconds of the clock the variant is held after the flare\'s last frame, under an eighth of the matter\'s run to the frame\'s corner', lastHeld - lastSeen, cornerRun / 8)
  })

  // The passes draw the forward shock `reach` short sides out (supernova_pass.ts); each reader is handed a length of its own
  law('While an exploding star is drawn its matter has one front, its forward shock as it is drawn, whatever Matter Speed says: the field\'s sweep, the births it reveals, the wave and the dust it clears at five moments of the Blast Clock, for two masses of ejecta', t => {
    let farthest = 0
    let told = ''
    let moved = 0
    for (const mass of EXPLODED_MASSES) {
      for (const clock of EXPLODED_CLOCKS) {
        const read = matterSpeed => {
          const { scene, input } = sceneOf(m, { ...EXPLODES, supernovaMass: mass, matterSpeed, blast: clock })
          scene.advance(1 / 60, input)
          const { step, composite, supernova, dust } = scene.frame
          return {
            drawn: supernova.frame.reach,
            swept: step.blastFront * step.focal / step.holeDepth / EXPLODED_SHORT,
            revealed: step.revealRadius / EXPLODED_SHORT,
            wave: composite.waveRadius / supernova.scale / EXPLODED_SHORT,
            cleared: dust.swept
          }
        }
        const one = read(0.4)
        for (const name of ['swept', 'revealed', 'wave', 'cleared']) {
          const gap = Math.abs(one[name] / one.drawn - 1)
          if (!(gap <= farthest)) [farthest, told] = [gap, `${name}, ${mass} suns at ${clock} s`]
        }
        moved = Math.max(moved, Math.abs(read(0.05).swept / one.swept - 1))
      }
    }
    t.below(`the farthest a reader's front stands off the drawn shell, as a share of it (${told})`, farthest, 1e-6)
    t.below('how far Matter Speed moves the swept front, as a share of it', moved, 1e-9)
    // With no star that explodes the front is the flash's own: Matter Speed of its light
    const { scene, input } = sceneOf(m, { ...EXPLODES, supernova: 0, star: 0, matterSpeed: 0.4, blast: 0.5 })
    scene.advance(1 / 60, input)
    t.within('a flash with no star: its matter front over its light\'s, Matter Speed', scene.frame.composite.waveRadius / scene.frame.composite.lightRadius, 0.4, 1e-9)
  })

  // blastSweep, cut from the step's text, on matter at rest as the clock runs with the scene: a shell that slows must slow
  // what it has swept, or that flies out ahead of the shell it was swept by. The matter moves freely by the far camera's
  // clock between two sweeps, as stepSpace moves it where nothing pulls
  law('What an exploding star\'s front sweeps up rides the drawn shell as it slows, and none is left behind: matter at rest round the star over eight seconds of the clock', t => {
    const { STEP_SLOTS, STEP_VECTOR_COUNT, fieldStepVertexShaderSource } = m.field_step
    const text = cutFunction(fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'blastSweep').text
    const run = readGlsl(text)
    const { scene, input } = sceneOf(m, { ...EXPLODES, blast: 0 })
    scene.advance(1 / 60, input)
    // Matter from inside the star to past where the shell ends, scene units from the blast, all along one way
    const matter = Array.from({ length: 60 }, (_, i) => ({ from: 0, at: 8 + 12 * i, kept: 0, began: 8 + 12 * i }))
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    let ahead = 0
    let behind = 0
    let missed = 0
    let front = 0
    for (let frame = 1; frame <= 480; frame++) {
      input.settings.blast = frame / 60
      scene.advance(1 / 60, input)
      const { step } = scene.frame
      for (const key of ['blastPush', 'blastSpeed', 'blastFront', 'frameScale', 'gravityFarClock']) numbers[STEP_SLOTS[key]] = step[key]
      const light = step.light * step.holeDepth / step.focal
      const drawn = scene.frame.supernova.frame.reach * EXPLODED_SHORT * step.holeDepth / step.focal
      front = drawn
      for (const one of matter) {
        const from = one.at
        const at = from + one.kept / Math.sqrt(1 + (one.kept / light) ** 2) * step.frameScale
        ;[one.at, one.kept] = run({ from, at, kept: one.kept, light },
          'vec3 place = vec3(at, 0.0, 0.0); vec3 keeps = vec3(kept, 0.0, 0.0); blastSweep(vec3(from, 0.0, 0.0), place, keeps, vec3(0.0), light);',
          ['place.x', 'keeps.x'], { u_step: numbers })
        const swept = one.at !== one.began
        if (swept) ahead = Math.max(ahead, one.at / drawn - 1)
        if (swept && frame > 60) behind = Math.max(behind, 1 - one.at / drawn)
        if (!swept && one.began < drawn * (1 - 1e-6)) missed++
      }
    }
    t.above('how much farther out the shell is drawn after eight seconds than the innermost matter stood', front / matter[0].began, 10)
    t.is('matter the shell has passed and not swept', missed, 0)
    t.below('the farthest what it swept stands outside the drawn shell, as a share of it', ahead, 1e-3)
    t.below('the farthest inside it, from the clock\'s first second on', behind, 1e-3)
  })

  // The echo's flare is drawn where the shell stood when a grain's light left it. The composite's own text (matterAgo), handed
  // what the renderer sends, against the drawn shell sampled at the earlier clock: seen as it stands, on its way, as it came
  // out (some 0.03 s of the clock) and while the shock was still in the star, for a small star's face and for a giant's
  law('The echo\'s dust is struck where the exploding star\'s drawn shell stood when the grain\'s light left it, however late, back to where the star still stood whole', t => {
    const run = readGlsl(cutFunction(m.webgl_shaders.compositeEchoFragmentShaderSource, 'matterAgo', ['late']).text)
    const frame = m.supernova.createSupernovaFrame()
    for (const [what, starRadiusGrowth] of [['a star of 0.03 of the short side', 0], ['a giant of 0.53', 0.5]]) {
      let farthest = 0
      for (const clock of [1, 3, 8, 14]) {
        const { scene, input } = sceneOf(m, { ...EXPLODES, starRadiusGrowth, blast: clock })
        scene.advance(1 / 60, input)
        const { composite, supernova } = scene.frame
        for (const late of [-0.5, 0, 0.1, 0.4 * clock, 0.9 * clock, clock - 0.1, clock - 0.04, clock - 0.01]) {
          const [seen] = run({ late }, '', ['matterAgo(late)'], {
            u_waveRadius: composite.waveRadius, u_matterRun: [composite.waveLeft, composite.waveSince, composite.wavePower, composite.waveStood]
          })
          m.supernova.sampleSupernova({ ...input.settings, blast: clock - late }, frame)
          farthest = Math.max(farthest, Math.abs(seen / (frame.reach * supernova.scale * EXPLODED_SHORT) - 1))
        }
      }
      t.below(`${what}: the farthest the front the flare is drawn by stands off the shell drawn that much earlier, as a share of it`, farthest, 1e-5)
    }
  })
}
