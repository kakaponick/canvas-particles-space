// The ends of the sliders that a number of the code sets (src/lib/simulation_specs.ts, the "Ends:" comment
// over a spec): what the code does at the end, held here so the end and the code do not drift apart. An end
// read off stills or timed on the card is the comment's alone; an end the code's arithmetic gives is a law.
export default function ends ({ law }, m) {
  const { stepSpring } = m.black_hole_motion
  const { SIMULATION_SETTING_SPECS: specs } = m.simulation_specs

  // A hole that follows the cursor, stepped over `seconds` at frames of `dt`, from a step of the cursor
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
          // An underdamped spring rings for about 4 / (ratio frequency) seconds a share e^-4 of the way out;
          // a soft one creeps for 2 ratio / frequency a time constant: given 12 of whichever is longer
          const seconds = Math.min(12 * Math.max(4 / (ratio * frequency), 2 * ratio / frequency + 1 / frequency), 3600)
          const { left, widest } = follow(frequency, ratio, dt, seconds)
          t.below(`stiffness ${frequency}, damping ${ratio}, a frame of ${(dt * 1000).toFixed(1)} ms: the farthest it swung, in steps of the cursor`, widest, 2)
          t.below(`stiffness ${frequency}, damping ${ratio}, a frame of ${(dt * 1000).toFixed(1)} ms: what is left of the step after ${seconds.toFixed(0)} s`, left, 0.01)
        }
      }
    }
  })

  const defaults = m.particle_store.useParticleStore.getState()
  const { LIGHT_SPEED, REFERENCE_FPS, SHADOW_RADII, noReturn } = m.units
  // The frame's reach in CSS pixels and a 1080p frame's focal length, half its long side (the head of
  // simulation_specs.ts, the sky's lens in particle_renderer.ts)
  const REACH_PX = 2400
  const FOCAL_1080P = 960
  const stepPast = spec => spec.max + spec.step

  // Radians space turns in a 60 Hz frame at the nearest a horizon takes (noReturn, in r_s), round the default
  // hole at the fastest spin, in its equator, where it turns fastest: Kerr's omega there (spaceTurn, the
  // step's twin in kerr_orbit.ts), radians for each r_s / c of a far camera's clock, the turn of what keeps no
  // angular momentum about the axis; times Frame Drag and Drag Falloff powers of shadow / r, r held at r_s
  // (dragAt in step_kerr.ts); c and r_s in short sides of the frame (LIGHT_SPEED a second, Size / 100 /
  // SHADOW_RADII)
  const turnAtHorizon = (drag, falloff) => {
    const spin = specs.blackHoleSpin.max
    const nearest = noReturn(defaults.horizonScale, spin)
    const schwarzschild = defaults.blackHoleSize / 100 / SHADOW_RADII
    const light = LIGHT_SPEED / REFERENCE_FPS
    return drag * (SHADOW_RADII / Math.max(nearest, 1)) ** falloff * m.kerr_orbit.spaceTurn(nearest, 0, spin) * light / schwarzschild
  }

  law('Frame Drag\'s and Drag Falloff\'s tops turn space round the default hole under half a turn a 60 Hz frame at the nearest a horizon takes, at the fastest spin, and a step past either over it', t => {
    t.below('Frame Drag at its top, Drag Falloff 0: radians a frame', turnAtHorizon(specs.frameDrag.max, 0), Math.PI)
    t.above('Frame Drag a step past its top: radians a frame', turnAtHorizon(stepPast(specs.frameDrag), 0), Math.PI)
    t.below('Drag Falloff at its top, Frame Drag 1: radians a frame', turnAtHorizon(defaults.frameDrag, specs.frameDragFalloff.max), Math.PI)
    t.above('Drag Falloff a step past its top: radians a frame', turnAtHorizon(defaults.frameDrag, stepPast(specs.frameDragFalloff)), Math.PI)
  })

  // The orbiting stars are taken where the field is (noReturn) and stepped by the field's clock times Orbit
  // Speed (stepOrbiters in orbiters.ts), and Spin Drag multiplies the same turn of space there (kerrTurn)
  law('Spin Drag\'s top turns space round the default hole under half a turn a 60 Hz frame of the stars\' clock at the nearest a horizon takes them, at the fastest spin, and a step past it over it', t => {
    t.below('Spin Drag at its top, the default Orbit Speed: radians a frame', defaults.orbitSpeed * turnAtHorizon(specs.orbitDrag.max, 0), Math.PI)
    t.above('Spin Drag a step past its top: radians a frame', defaults.orbitSpeed * turnAtHorizon(stepPast(specs.orbitDrag), 0), Math.PI)
  })

  law('Burst Speed\'s top takes the default flight to Base Speed\'s top at the burst\'s peak', t => {
    t.near('the default flight times 1 + Burst Speed\'s top', defaults.baseSpeed * (1 + specs.burstPeak.max), m.base_speed.BASE_SPEED_MAX, 1e-9)
  })

  law('Shake Up-Down\'s top takes the jolt of a Shake of a pixel to the frame\'s reach', t => {
    t.near('the up-down jolt at Shake 1 px, CSS pixels', specs.shakeVertical.max * 1, REACH_PX, 1e-9)
  })

  law('Wave Strength\'s top keeps the stretch of the default wave at the shadow\'s edge under a whole length, and a step past it over', t => {
    // composite_waves.ts: the sky slides across the way by Strength x Wobble Size x R at the shadow's edge, R
    // the shadow's radius, along sin 2 theta, so it stretches across by twice that over R where cos 2 theta is 1
    const stretch = gain => 2 * gain * defaults.ringdownAmplitude
    t.below('the stretch at the top', stretch(specs.gravityWaveGain.max), 1)
    t.above('the stretch a step past it', stretch(stepPast(specs.gravityWaveGain)), 1)
  })

  law('Grid Pull\'s top keeps the composite\'s search for the node a pixel shows within half a pixel of it round the default hole', t => {
    // The search of composite_grid.ts in 32-bit floats: GRID_PULL_STEPS halvings of the span the node lies in
    // and a straight line across the last, against the node found to the last bit; its miss on the screen is
    // the miss in the node times how fast the pull moves a node's place there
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

  // The default light path traced in a field `strength` times the hole's, as the scene hands the tracer its
  // ends (sheet_marks.ts: y turned, Path Side 1 the light's right), and the widest gap between two paths: each
  // point of one to the nearest piece of the other, both ways, in throat radii
  law('Path Field\'s top is where the default light path moves by under a quarter as the field doubles', t => {
    const side = defaults.lightPathSide < 0 ? 1 : -1
    const pathAt = strength => {
      const table = new Float32Array(m.sheet_marks.MARK_POINTS * 4)
      const time = m.sheet_marks.traceLightPath(table, 0, defaults.lightPathSourceX, -defaults.lightPathSourceY,
        defaults.lightPathObserverX, -defaults.lightPathObserverY, side, strength, 0, new Float64Array(4))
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
    const real = pathAt(defaults.lightPathStrength)
    const share = end => {
      const here = pathAt(end)
      return gap(here, pathAt(2 * end)) / gap(real, here)
    }
    t.below('the move a doubling past the top makes, a share of the default\'s to the top', share(specs.lightPathStrength.max), 0.25)
    t.above('the same a tenth under the top', share(0.9 * specs.lightPathStrength.max), 0.25)
  })

  law('Sky Size\'s top draws the default Star Spacing a pixel apart in a 1080p frame', t => {
    // The stars stand Star Spacing apart on the sphere, which the frame shows focal / radius as wide
    t.near('the stars\' spacing at the top, CSS pixels', defaults.starCell * FOCAL_1080P / specs.skySize.max, 1, 1e-9)
  })

  // The CSS pixels a cell of a cloud's noise spans at the top of each of its four knobs, and a step past it:
  // the layers read the place at Cloud Size x fineness^k for k under the layers, the curl's noise at Cloud
  // Size / Curl Size, the grain at the place the layers leave times Grain Size; the curl moves a place by
  // Curl times its noise, whose slope is at most 1.5 a cell times the noise's spread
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

  law('The nebula\'s noise is no finer than a pixel at the tops of Layer Scale, Curl Size, Grain Size and Curl, at its defaults, and finer a step past each', t => {
    // composite_sky.ts: nebulaSphere and nebulaLayers3, the curl's noise valueNoise33, spread 1.1602 times
    cloudCells(t, {
      scale: defaults.nebulaScale, finer: defaults.nebulaLacunarity, layers: defaults.nebulaDetail, curlSize: defaults.nebulaCurlSize, spread: 1.1602,
      fineness: specs.nebulaLacunarity, curlSizeSpec: specs.nebulaCurlSize, grainSize: specs.nebulaGrainSize, curl: specs.nebulaWarp
    })
  })

  law('The blast\'s dust is no finer than a pixel at the tops of Layer Fineness, Curl Size, Grain Size and Curl, at its defaults, and finer a step past each', t => {
    // composite_show.ts: dust, read in CSS pixels, its curl's noise valueNoise, spread as it is
    cloudCells(t, {
      scale: defaults.dustScale, finer: defaults.dustFineness, layers: defaults.dustLayers, curlSize: defaults.dustWarpScale, spread: 1,
      fineness: specs.dustFineness, curlSizeSpec: specs.dustWarpScale, grainSize: specs.dustGrainSize, curl: specs.dustWarp
    })
  })

  law('Supercluster Size\'s top makes a supercluster\'s cell the frame\'s reach at the default Void Size', t => {
    t.near('a supercluster\'s cell at the top, CSS pixels', specs.cosmicWebSuper.max * defaults.cosmicWebCell, REACH_PX, 1e-9)
  })

  law('Sheet Wave Lift\'s top lifts a fresh wave\'s crest at the shadow\'s edge to the frame\'s reach, at the sky wave\'s defaults in a 1080p frame', t => {
    // scene.ts and space_grid.ts: the sky slides Wave Strength x Wobble Size x the shadow's radius at the
    // shadow's edge (Size / 100 of the short side), and the sheet stands Wave Lift times that high
    const slide = defaults.gravityWaveGain * defaults.ringdownAmplitude * defaults.blackHoleSize / 100 * 1080
    t.within('the crest at the top, CSS pixels', specs.gridWaveLift.max * slide, REACH_PX, 0.01)
  })

  law('Flare Spread\'s top is where a star\'s flare\'s sides turn by under a quarter as it doubles', t => {
    // orbiters.ts: a side of the flare stands at (x - y s, y + x s) from the place (x, y) the star went in,
    // atan(s) round the ring from it
    const share = end => (Math.atan(2 * end) - Math.atan(end)) / (Math.atan(end) - Math.atan(defaults.ringStarSpread))
    t.below('the turn a doubling past the top makes, a share of the default\'s to the top', share(specs.ringStarSpread.max), 0.25)
    t.above('the same a tenth under the top', share(0.9 * specs.ringStarSpread.max), 0.25)
  })

  law('Halo Streak\'s top at the default Halo Size leaves the title\'s glow the room Halo Size\'s top does at the default streak', t => {
    // title_draw.ts: the sprite leaves the glow 2 x Halo Size x Halo Streak of room beside the words, and past
    // 1 140 px of it the default title's sprite is wider than its 4 096 px at a pixel ratio of 2 (the widest
    // view drawn at 2, 1 414 CSS px, fits the words to 848 px in Unbounded at 59 px): both tops are that room
    t.near('the glow\'s room at Halo Streak\'s top, CSS pixels', 2 * defaults.titleHaloRadius * specs.titleStreak.max,
      2 * specs.titleHaloRadius.max * defaults.titleStreak, 1e-9)
  })
}
