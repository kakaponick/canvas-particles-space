// Slider ends a number of the code sets (the "Ends:" comment over a spec, src/lib/simulation_specs.ts), held here so
// end and code do not drift apart. An end read off stills or timed on the card is that comment's alone; one the code's
// arithmetic gives is a law.
//
// Finding an end off stills:
// - a copy of dist/ whose spec() widens every range 64 times (a throwaway patch, restored after the build), its page
//   loaded once outside the turn (getReady of scripts/turn.mjs), the turn taken per sweep
// - each `film.preview(..., { still: true })` raced against a timeout; the sweep stops at the first lost context
// - a width or size stamped by a quad a particle or a piece of a line is left out: frame time ends it
//   (docs/frame_cost.md, "Where a width's frame time ends it")
// - a still shows the title once it has come in (`title` 1, `titleEntrance` 1, 2 s in; `titleLeave` 0.5 with an exit
//   for its leaving) and a blast's dust and echo at Blast Clock 0.5, before the matter front sweeps the dust away by 3
// - where stills never stop moving (a pattern drawn anew by chance at each value: Flow Arms, Nebula Curl, Sky Size),
//   the end is found in the code's arithmetic (a cell under a pixel, half a turn a frame, a search that misses by half
//   a pixel) and held here as a law
// - what runs on the main thread is timed in Node
import { frameOf } from './stand_in.mjs'

export default function ends ({ law }, m) {
  const { stepSpring } = m.black_hole_motion
  const { SIMULATION_SETTING_SPECS: specs } = m.simulation_specs

  // The followed hole's step response to the cursor
  const follow = (frequency, ratio, dt, seconds) => {
    const spring = { x: 0, y: 0, vx: 0, vy: 0 }
    let widest = 0
    for (let time = 0; time < seconds; time += dt) {
      stepSpring(spring, 1, 0, dt, frequency, ratio)
      widest = Math.max(widest, Math.abs(spring.x), Math.abs(spring.y))
    }
    return { left: Math.abs(1 - spring.x), widest }
  }

  law('The hole follows the cursor and settles at every corner of Follow Stiffness and Follow Damping, at 60 Hz and at a frame six times as long', t => {
    const stiffness = specs.followFrequency
    const damping = specs.followDamping
    for (const frequency of [stiffness.min, stiffness.max]) {
      for (const ratio of [damping.min, 1, damping.max]) {
        for (const dt of [1 / 60, 6 / 60]) {
          // 12 times the longer of: an underdamped spring's ring down to e^-4, about 4 / (ratio frequency) s; a soft
          // one's time constant, 2 ratio / frequency
          const seconds = Math.min(12 * Math.max(4 / (ratio * frequency), 2 * ratio / frequency + 1 / frequency), 3600)
          const { left, widest } = follow(frequency, ratio, dt, seconds)
          t.below(`stiffness ${frequency}, damping ${ratio}, a frame of ${(dt * 1000).toFixed(1)} ms: the farthest it swung, in steps of the cursor`, widest, 2)
          t.below(`stiffness ${frequency}, damping ${ratio}, a frame of ${(dt * 1000).toFixed(1)} ms: what is left of the step after ${seconds.toFixed(0)} s`, left, 0.01)
        }
      }
    }
  })

  const defaults = m.particle_store.useParticleStore.getState()

  law('Size\'s bottom is a particle under a CSS pixel at Zoom\'s top, so every zoom can draw the field in points', t => {
    // Stamp width at the hole's depth: Size x Zoom (stroke_shaders.ts). Under a pixel its light is laid over the pixel:
    // narrower is only dimmer
    t.below('CSS pixels wide at the hole\'s depth', specs.particleSize.min * specs.cameraZoom.max, 1)
  })

  law('Follow Damping\'s top is where the hole\'s place 2 s after a step of the cursor moves by under a quarter as the damping doubles, at the default stiffness', t => {
    // The spring is solved in closed form, so 60 Hz stands for any frame rate. 2 s in: the still knobs read off stills
    // are measured by (simulation_specs.ts)
    const placeAt = ratio => {
      const spring = { x: 0, y: 0, vx: 0, vy: 0 }
      for (let frame = 0; frame < 120; frame++) stepSpring(spring, 1, 0, 1 / 60, defaults.followFrequency, ratio)
      return spring.x
    }
    const share = end => Math.abs(placeAt(2 * end) - placeAt(end)) / Math.abs(placeAt(end) - placeAt(defaults.followDamping))
    const damping = specs.followDamping
    t.below('the move a doubling past the top makes, a share of the default\'s to the top', share(damping.max), 0.25)
    t.above('the same a step under the top', share(damping.max - damping.step), 0.25)
  })

  const { LIGHT_SPEED, REFERENCE_FPS, SHADOW_RADII, noReturn } = m.units
  // CSS px: the frame's reach (head of simulation_specs.ts) and a 1080p frame's focal length, half its long side (the
  // sky's lens, particle_renderer.ts)
  const REACH_PX = 2400
  const FOCAL_1080P = 960
  const stepPast = spec => spec.max + spec.step

  // Radians space turns in a 60 Hz frame at noReturn (r_s), the nearest a horizon takes, round the default hole at the
  // fastest spin, in the equator, where it turns fastest:
  // - Kerr's omega (spaceTurn in kerr_orbit.ts, the step's twin), the ZAMO's turn: radians per r_s / c of a far
  //   camera's clock
  // - times Frame Drag and Drag Falloff powers of shadow / r, r held at r_s (dragAt in step_kerr.ts)
  // - c and r_s in short sides of the frame (LIGHT_SPEED a second, Size / 100 / SHADOW_RADII)
  const turnAtHorizon = (drag, falloff) => {
    const spin = specs.blackHoleSpin.max
    const nearest = noReturn(defaults.horizonScale, spin)
    const schwarzschild = defaults.blackHoleSize / 100 / SHADOW_RADII
    const light = LIGHT_SPEED / REFERENCE_FPS
    return drag * (SHADOW_RADII / Math.max(nearest, 1)) ** falloff * m.kerr_orbit.spaceTurn(nearest, 0, spin) * light / schwarzschild
  }

  // Orbiting stars are taken at noReturn like the field, run on the field's clock x Orbit Speed and are turned by the
  // same Frame Drag and Drag Falloff (bodyPull in orbiters.ts): at the default Orbit Speed this turn is theirs
  law('Frame Drag\'s and Drag Falloff\'s tops turn space round the default hole under half a turn a 60 Hz frame at the nearest a horizon takes, at the fastest spin, the field\'s and the stars\' at the default Orbit Speed, and a step past either over it', t => {
    t.is('the stars\' clock against the field\'s at the default Orbit Speed', defaults.orbitSpeed, 1)
    t.below('Frame Drag at its top, Drag Falloff 0: radians a frame', turnAtHorizon(specs.frameDrag.max, 0), Math.PI)
    t.above('Frame Drag a step past its top: radians a frame', turnAtHorizon(stepPast(specs.frameDrag), 0), Math.PI)
    t.below('Drag Falloff at its top, Frame Drag 1: radians a frame', turnAtHorizon(defaults.frameDrag, specs.frameDragFalloff.max), Math.PI)
    t.above('Drag Falloff a step past its top: radians a frame', turnAtHorizon(defaults.frameDrag, stepPast(specs.frameDragFalloff)), Math.PI)
  })

  law('Burst Speed\'s top takes the default flight to Base Speed\'s top at the burst\'s peak', t => {
    t.near('the default flight times 1 + Burst Speed\'s top', defaults.baseSpeed * (1 + specs.burstPeak.max), m.base_speed.BASE_SPEED_MAX, 1e-9)
  })

  law('Shake Up-Down\'s top takes the jolt of a Shake of a pixel to the frame\'s reach', t => {
    t.near('the up-down jolt at Shake 1 px, CSS pixels', specs.shakeVertical.max * 1, REACH_PX, 1e-9)
  })

  law('Grid Pull\'s top keeps the composite\'s search for the node a pixel shows within half a pixel of it round the default hole', t => {
    // composite_grid.ts's search in f32 (GRID_PULL_STEPS halvings of the node's span, then linear across the last),
    // against the node found to the last bit. Screen miss = the node's miss x how fast the pull moves a node's place
    // there
    const steps = Number(/const int GRID_PULL_STEPS = (\d+);/.exec(m.composite_shader.compositeFragmentShaderSource)[1])
    const { dent } = m.space_grid
    const f32 = Math.fround
    const horizon = defaults.blackHoleSize / 100 * 1080
    const pulledIn = (away, pull) => away * away / (away + pull * (away >= horizon ? horizon * dent(away, horizon) : away))
    const search = (seen, pull) => {
      let near = seen
      let far = seen + pull * horizon
      for (let i = 0; i < steps; i++) {
        const mid = f32(0.5 * (near + far))
        if (f32(pulledIn(mid, pull)) < seen) near = mid; else far = mid
      }
      const nearMiss = f32(pulledIn(near, pull) - seen)
      const farMiss = f32(pulledIn(far, pull) - seen)
      return near - nearMiss * f32((far - near) / Math.max(farMiss - nearMiss, 0.0001))
    }
    const root = (seen, pull) => {
      let near = seen
      let far = seen + pull * horizon
      for (let i = 0; i < 80; i++) {
        const mid = 0.5 * (near + far)
        if (pulledIn(mid, pull) < seen) near = mid; else far = mid
      }
      return 0.5 * (near + far)
    }
    const worst = pull => {
      let most = 0
      for (let seen = horizon * 1.001; seen <= Math.hypot(960, 540); seen += 0.5) {
        const node = root(seen, pull)
        const rate = (pulledIn(node * 1.0001, pull) - pulledIn(node * 0.9999, pull)) / (node * 0.0002)
        most = Math.max(most, Math.abs(search(seen, pull) - node) * rate)
      }
      return most
    }
    t.below('the widest miss at the top, CSS pixels of a 1080p frame', worst(specs.gridSkyPull.max), 0.5)
    t.above('the widest miss a tenth past the top', worst(1.1 * specs.gridSkyPull.max), 0.5)
  })

  // The default light path in a field `strength` times the hole's:
  // - its ends handed to the tracer as the scene hands them (sheet_marks.ts: y turned, Path Side 1 the light's right)
  // - the gap between two paths is their Hausdorff distance, point to nearest piece, in throat radii
  // - Light Strength bends all light on the sheet, the path and Light Front (LightMedium, light_front.ts); its top is
  //   where the last of them stops changing: the path near 50 (a doubling there moves it under a quarter of its move
  //   from the real field), Light Front at the top (its spec's comment)
  law('Light Strength\'s top lies past where the default light path stops: a doubling past it moves the path under a quarter of its move from the real field', t => {
    const side = defaults.lightPathSide < 0 ? 1 : -1
    const pathAt = strength => {
      const table = new Float32Array(m.sheet_marks.MARK_POINTS * 4)
      const time = m.sheet_marks.traceLightPath(table, 0, defaults.lightPathSourceX, -defaults.lightPathSourceY,
        defaults.lightPathObserverX, -defaults.lightPathObserverY, side, { ...m.light_front.createLightMedium(), strength }, new Float64Array(4))
      t.above(`the path's time at ${strength}`, time, 0)
      return Array.from({ length: m.sheet_marks.MARK_POINTS }, (_, point) => [table[4 * point], table[4 * point + 1]])
    }
    const toLine = ([x, y], line) => {
      let least = Infinity
      for (let point = 0; point + 1 < line.length; point++) {
        const [ax, ay] = line[point]
        const dx = line[point + 1][0] - ax
        const dy = line[point + 1][1] - ay
        const along = dx * dx + dy * dy > 0 ? Math.min(Math.max(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0), 1) : 0
        least = Math.min(least, Math.hypot(x - ax - along * dx, y - ay - along * dy))
      }
      return least
    }
    const gap = (a, b) => Math.max(...a.map(place => toLine(place, b)), ...b.map(place => toLine(place, a)))
    const real = pathAt(defaults.gridFrontStrength)
    const share = end => {
      const here = pathAt(end)
      return gap(here, pathAt(2 * end)) / gap(real, here)
    }
    t.below('the move a doubling past the top makes, a share of the default\'s to the top', share(specs.gridFrontStrength.max), 0.25)
  })

  law('Sky Size\'s top draws the default Star Spacing a pixel apart in a 1080p frame', t => {
    // On screen: Star Spacing x focal / the radius of the stars' sphere (Sky Size)
    t.near('the stars\' spacing at the top, CSS pixels', defaults.starCell * FOCAL_1080P / specs.skySize.max, 1, 1e-9)
  })

  // CSS px a cell of a cloud's noise spans: layer k < layers, Cloud Size / fineness^k; the curl's noise, Cloud Size /
  // Curl Size; the grain, read at the place the layers leave, Cloud Size / (fineness^layers x Grain Size). Curl moves a
  // place by Curl x its noise, slope at most 1.5 a cell x the noise's spread
  const cloudCells = (t, cloud) => {
    const { scale, finer, layers, curlSize, spread } = cloud
    const finest = fineness => scale / fineness ** (layers - 1)
    const curl = size => scale / size
    const grain = size => scale / (finer ** layers * size)
    const warp = strength => finest(finer) / (strength * curlSize * 1.5 * spread)
    for (const [name, spec, cell] of [['Fineness', cloud.fineness, finest], ['Curl Size', cloud.curlSizeSpec, curl], ['Grain Size', cloud.grainSize, grain], ['Curl', cloud.curl, warp]]) {
      t.above(`${name} at its top: CSS pixels a cell`, cell(spec.max), 1 - 1e-9)
      t.below(`${name} a step past it: CSS pixels a cell`, cell(stepPast(spec)), 1)
    }
  }

  law('Nebula Drift Speed\'s top moves a cloud of the default Cloud Size half its width in a 60 Hz frame of 1080p', t => {
    // composite_sky.ts: nebulaDrifted, the near clouds' turn; half the long side is the focal length
    t.within('half a cloud over a frame\'s way', 0.5 * defaults.nebulaSize * Math.PI / 180 * 960 * 60 / specs.nebulaDrift.max, 1, 0.01)
  })

  law('The blast\'s dust is no finer than a pixel at the tops of Layer Fineness, Curl Size, Grain Size and Curl, at its defaults, and finer a step past each', t => {
    // composite_show.ts's dust, in CSS px; its curl reads valueNoise unscaled: spread 1
    cloudCells(t, {
      scale: defaults.dustScale, finer: defaults.dustFineness, layers: defaults.dustLayers, curlSize: defaults.dustWarpScale, spread: 1,
      fineness: specs.dustFineness, curlSizeSpec: specs.dustWarpScale, grainSize: specs.dustGrainSize, curl: specs.dustWarp
    })
  })

  law('Supercluster Size\'s top makes a supercluster\'s cell the frame\'s reach at the default Void Size', t => {
    t.near('a supercluster\'s cell at the top, CSS pixels', specs.cosmicWebSuper.max * defaults.cosmicWebCell, REACH_PX, 1e-9)
  })

  law('Sheet Wave Lift\'s top lifts the crest two equal holes send as they touch, at the default Waves, to the frame\'s reach at the shadow\'s edge in a 1080p frame', t => {
    // companion.ts, scene.ts and sheet_glsl.ts: two equal holes touching at a gap of two radii send h D / 2 =
    // Waves x 2 / 27 x 1 / 2 radii, and the sheet stands Wave Lift x h R / 2 off itself, R the shadow's radius
    // (Size / 100 of the short side), which at the shadow's edge, D = R, is Wave Lift x h D / 2
    const R = defaults.blackHoleSize / 100 * 1080
    const slide = defaults.companionWaves * 2 / (4 * m.units.SHADOW_RADII * m.units.SHADOW_RADII) / 2 * R
    t.within('the crest at the top, CSS pixels', specs.gridWaveLift.max * slide, REACH_PX, 0.01)
  })

  law('Flare Spread\'s top is where a star\'s flare\'s sides turn by under a quarter as it doubles', t => {
    // orbiters.ts: a side of the flare stands at (x - y s, y + x s) from the place (x, y) the star went in,
    // atan(s) round the ring from it
    const share = end => (Math.atan(2 * end) - Math.atan(end)) / (Math.atan(end) - Math.atan(defaults.ringStarSpread))
    t.below('the turn a doubling past the top makes, a share of the default\'s to the top', share(specs.ringStarSpread.max), 0.25)
    t.above('the same a tenth under the top', share(0.9 * specs.ringStarSpread.max), 0.25)
  })

  law('Dust Swirl\'s top turns the fastest dust by under 4 096 radians, past which the last bit of the turn moves dust at the frame\'s reach more than half a pixel', t => {
    // titleSource (composite_show.ts): a speck turns by u_titleSwirl x its fall x its winding in f32, the turn rounded
    // to half its last bit; dust r from the hole moves r times that. Taken at:
    // - Orbital Force 40, gravity 1: the knob's unit, the swirl as the scene hands it to the composite
    // - the fastest speck, fall 1 + Spread
    // - Spiral Tightness 0: every part winds as the pivot does
    // - the frame's reach: device pixels from a 4K frame's middle past its corner
    const swirlAt = value => frameOf(m, { title: 1, titleLeave: 0.5, titleExit: 0, orbitalStrength: 40, titleSwirl: value }).title.swirl
    t.near('the swirl at Dust Swirl 1, radians', swirlAt(1), 0.35, 1e-9)
    const miss = value => 2 ** (Math.floor(Math.log2(swirlAt(value) * (1 + defaults.titleSpread))) - 24) * REACH_PX
    t.below('the miss at the top, pixels', miss(specs.titleSwirl.max), 0.5)
    t.above('the miss a step past the top, pixels', miss(stepPast(specs.titleSwirl)), 0.5)
  })

  law('Skim Reach\'s bottom lies inside what the real horizon takes at every spin, and a step above it outside it at the fastest', t => {
    // step_space.ts: a particle within Skim Reach of the shadow's radius (SHADOW_RADII r_s) lights the ring unless the
    // horizon took it first, noReturn r_s out, nearest at the fastest spin
    const taken = noReturn(defaults.horizonScale, specs.blackHoleSpin.max) / SHADOW_RADII
    t.below('the bottom, radii', specs.ringFeedReach.min, taken)
    t.above('a step above it, radii', specs.ringFeedReach.min + specs.ringFeedReach.step, taken)
  })

  law('Halo Streak\'s top at the default Halo Size leaves the title\'s glow the room Halo Size\'s top does at the default streak', t => {
    // title_draw.ts: the sprite leaves the glow 2 x Halo Size x Halo Streak of room beside the words. Past 1 140 px of
    // it the default title's sprite passes 4 096 px at pixel ratio 2 (the widest view drawn at 2, 1 414 CSS px, fits
    // the words to 848 px, Unbounded at 59 px): both tops are that room
    t.near('the glow\'s room at Halo Streak\'s top, CSS pixels', 2 * defaults.titleHaloRadius * specs.titleStreak.max,
      2 * specs.titleHaloRadius.max * defaults.titleStreak, 1e-9)
  })

  law('Orbit Reach\'s top is where a float stops telling a move at light\'s speed in a 60 Hz frame from its place to a hundredth, at the default size; the step makes matter in orbit anew past it in one place', t => {
    // Matter flung out at c moves a whole frame's way in one piece far out. Its place is a float in scene coordinates,
    // worst away along the line of sight, where the hole's depth adds
    const step = frameOf(m, {}).step
    const worldPerPixel = step.holeDepth / step.focal
    const radius = step.holeRadius * worldPerPixel
    const light = m.particle_simulation.fieldLight(step) * worldPerPixel
    // The most of a move lost to rounding its end: half the gap between two floats there, 24 bits each
    const lost = distance => {
      const place = Math.fround(Math.abs(step.holeWorldZ) + distance * radius)
      return 2 ** (Math.floor(Math.log2(place)) - 24) / light
    }
    const top = specs.orbitReach.max
    t.near('light\'s move in a 60 Hz frame at the default size, hole radii', light / radius, 0.25, 1e-9)
    t.below('the most of the move a float loses at the top', lost(top), 0.01)
    t.above('the most it loses at a twentieth past the top and on', Math.max(lost(top * 1.05), lost(top * 1.5)), 0.01)
    const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    t.is('the step\'s tests of a distance against it', (text.match(/> s_orbitReach \* radius/g) ?? []).length, 1)
  })
}
