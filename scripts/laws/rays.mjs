// Light past a hole: the Ray Traced lens (src/lib/lens_trace.ts), the traced disc (src/lib/disc_trace.ts) and the image
// of matter near a hole (src/lib/ray_image.ts), each against the same ray followed directly (direct.mjs). Lengths are
// in Schwarzschild radii.
import { impactThrough, kerrReach, kerrTimeReach, lightTimeTo, rayAt, ringThrough, shadowThrough, slopeFrom, stepRay, sweepFrom } from './direct.mjs'
import { frameOf, sceneOf } from './stand_in.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table as glslTable } from '../mirrors/glsl_run.mjs'

const DEGREE = Math.PI / 180

export default function rays ({ law, waiting }, m) {
  const { CRITICAL_IMPACT } = m.units
  const { traceSweep, ringRatio, shadowSeen, cameraAt, comovingSweep, comovingShadow, comovingSeen, comovingRay, comovingCamera, comovingImage, comovingBack, comovingPast, growthHorizon, pastHorizon, sliceLead } = m.lens_trace
  const { comovingLightTime } = m.light_time
  const { rayImpact, weakDelta, secondRatio, rayImageTable, surfaceDepth, RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, RAY_IMAGE_CHANNELS } = m.ray_image
  const { discRay, discRadius } = m.disc_trace
  const { createRandom, nextRandom } = m.random

  law('Ray Image finds a point\'s primary image where the ray followed directly does, to 0.03% of its impact parameter', t => {
    for (const r of [1.05, 2, 6, 50]) {
      for (const degrees of [20, 90, 150, 178]) {
        const psi = degrees * DEGREE
        t.within(`b of a point ${r} r_s from the hole, ${degrees} degrees round it`, rayImpact(1 / r, psi), impactThrough(1 / r, psi), 3e-4)
      }
    }
  })

  law('Ray Image finds a point\'s second image, the ray the other way round the hole, where the ray followed directly does, to 0.03% of its impact parameter', t => {
    // 2 degrees: in front of the hole, where the second image winds nearly a whole turn
    for (const r of [1.05, 2, 6, 50]) {
      for (const degrees of [2, 20, 90, 150, 178]) {
        const psi = 2 * Math.PI - degrees * DEGREE
        t.within(`b2 of a point ${r} r_s from the hole, ${degrees} degrees round it`, rayImpact(1 / r, psi), impactThrough(1 / r, psi), 3e-4)
      }
    }
    // A point infinitely far, its ray bent by pi - psi: the sweep followed from a camera 10^7 r_s off, which it leaves
    // at b / 10^7 radians
    const far = 1e-7
    for (const degrees of [5, 60, 120, 175]) {
      const psi = degrees * DEGREE
      const weak = (1 - Math.cos(psi)) ** 2 / (2 * Math.sin(psi))
      const b = secondRatio(0, psi) * Math.hypot(weak, CRITICAL_IMPACT)
      t.near(`radians the ray of b2 for a point infinitely far, ${degrees} degrees round, sweeps`, sweepFrom(far, Math.asin(b * far)), 2 * Math.PI - psi, 1e-4)
    }
  })

  // A half float keeps eleven bits of a number
  const half = value => {
    if (value === 0) return 0
    const step = 2 ** (Math.floor(Math.log2(Math.abs(value))) - 10)
    return Math.round(value / step) * step
  }
  // The table as the card reads it (rayTexel in behind_glsl.ts), bilinearly: rows sqrt(r_s / r) within an image's block
  // (0 primary, 1 second), columns the angle; channel 0 the image's multiple, 1 and 2 its slopes
  const tableRead = (table, side, block, channel = 0) => (u, psi) => {
    const texel = (row, column) => half(table[((block * side + row) * side + column) * RAY_IMAGE_CHANNELS + channel])
    const y = Math.sqrt(u) * (side - 1)
    const x = psi / Math.PI * (side - 1)
    const row = Math.min(Math.floor(y), side - 2)
    const column = Math.min(Math.floor(x), side - 2)
    const fy = y - row
    const fx = x - column
    return (texel(row, column) * (1 - fx) + texel(row, column + 1) * fx) * (1 - fy) +
      (texel(row + 1, column) * (1 - fx) + texel(row + 1, column + 1) * fx) * fy
  }

  law('Ray Image\'s table, read as the card reads it, gives the second image\'s impact parameter to 0.05% within 60 r_s and 0.25% out to 10 000 r_s, over 20 000 points', t => {
    const read = tableRead(rayImageTable(), RAY_IMAGE_SIDE, 1)
    const random = createRandom(20001)
    // Two bands: beyond 60 r_s the Einstein ring's second image, straight behind the hole, turns within a table column
    // (1.4 degrees at 6 000 r_s)
    const worst = [0, 0]
    const worstAt = ['', '']
    for (let i = 0; i < 20000; i++) {
      const root = 0.01 + 0.98995 * nextRandom(random)
      const u = root * root
      const psi = Math.PI * (0.001 + 0.998 * nextRandom(random))
      const exact = rayImpact(u, 2 * Math.PI - psi)
      const off = Math.abs(read(u, psi) * Math.hypot(weakDelta(u, psi), CRITICAL_IMPACT) - exact) / exact
      const band = u > 1 / 60 ? 0 : 1
      if (off > worst[band]) {
        worst[band] = off
        worstAt[band] = `${(1 / u).toFixed(3)} r_s, ${(psi / DEGREE).toFixed(1)} degrees`
      }
    }
    t.below(`the farthest the table's b2 is from the sum's within 60 r_s, as a share of it (at ${worstAt[0]})`, worst[0], 5e-4)
    t.below(`and beyond (at ${worstAt[1]})`, worst[1], 2.5e-3)
    // A ray just inside the shadow's edge winds down onto the photon sphere, passing points just outside it: a second
    // image stands outside the edge for a point from 1.61 r_s out, inside it for one within the sphere
    const table = rayImageTable()
    let outside = Infinity
    let inside = 0
    for (let row = 1; row < RAY_IMAGE_SIDE; row++) {
      const u = (row / (RAY_IMAGE_SIDE - 1)) ** 2
      for (let column = 0; column < RAY_IMAGE_SIDE; column++) {
        const psi = Math.PI * column / (RAY_IMAGE_SIDE - 1)
        const b = table[((RAY_IMAGE_SIDE + row) * RAY_IMAGE_SIDE + column) * RAY_IMAGE_CHANNELS] * Math.hypot(column > 0 ? weakDelta(u, psi) : 0, CRITICAL_IMPACT)
        if (u < 1 / 1.61) outside = Math.min(outside, b / CRITICAL_IMPACT)
        else if (u > 2 / 3) inside = Math.max(inside, b / CRITICAL_IMPACT)
      }
    }
    t.above('the nearest a second image of a point from 1.61 r_s out stands, in shadow radii', outside, 1)
    t.below('the farthest one of a point inside it stands', inside, 1)
  })

  law('Ray Image\'s table, read as the card reads it, gives the impact parameter to 0.05% over 20 000 points', t => {
    const table = rayImageTable()
    const side = RAY_IMAGE_SIDE
    const read = tableRead(table, side, 0)
    const random = createRandom(20000)
    let worst = 0
    let worstAt = ''
    for (let i = 0; i < 20000; i++) {
      // From 1.0001 to 10 000 r_s, evenly down the table's rows, and every angle but the two ends
      const root = 0.01 + 0.98995 * nextRandom(random)
      const u = root * root
      const psi = Math.PI * (0.001 + 0.998 * nextRandom(random))
      const exact = rayImpact(u, psi)
      const off = Math.abs(Math.sin(psi) / u + read(u, psi) * weakDelta(u, psi) - exact) / exact
      if (off > worst) {
        worst = off
        worstAt = `${(1 / u).toFixed(3)} r_s, ${(psi / DEGREE).toFixed(1)} degrees`
      }
    }
    t.below(`the farthest the table's b is from the sum's, as a share of it (at ${worstAt})`, worst, 5e-4)
    // The table's ends: infinitely far it is the weak field itself; it adds most at the horizon straight behind the
    // hole, its last entry
    const primary = table.subarray(0, side * side * RAY_IMAGE_CHANNELS).filter((_, at) => at % RAY_IMAGE_CHANNELS === 0)
    const most = Math.max(...primary)
    t.is('the lens\'s share of the weak field\'s infinitely far away', primary[side - 1], 1)
    t.near('the most the lens adds, as a multiple of the weak field\'s', most, 1.58, 0.005)
    t.is('the entry that holds it, of the table\'s 4096', primary.indexOf(most), side * side - 1)
  })

  // Ray Image (BEHIND_GLSL, behind_glsl.ts) as the card runs it against the rays followed directly: a hole straight
  // ahead of a camera D r_s off, a point r from it, psi round from the camera's way. An image stands FOCAL px x tan of
  // its angle from the hole's centre, as the lens draws the shadow (a static camera's angle, slopeFrom)
  const FOCAL = 1000
  const imageText = cutFunction(m.webgl_shaders.BEHIND_GLSL, 'imageGain', ['imageShift']).text
  const imageTable = { u_rayImage: glslTable(RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, rayImageTable(), { channels: RAY_IMAGE_CHANNELS }) }
  const imageRuns = { exact: readGlsl(imageText, { uniforms: imageTable }), card: readGlsl(imageText, { ...CARD, uniforms: imageTable }) }
  // The camera's angle to the ray that sweeps `sweep` to 1 / r, by halving: a ray aimed nearer the hole is nearer it at
  // every sweep
  const seenThrough = (D, r, sweep) => {
    let inside = 1e-6
    let outside = 0.5 * Math.PI
    for (let i = 0; i < 50; i++) {
      const theta = 0.5 * (inside + outside)
      if (rayAt(1 / D, slopeFrom(1 / D, theta), sweep) > 1 / r) inside = theta
      else outside = theta
    }
    return 0.5 * (inside + outside)
  }
  // The shader's [primary, second, gain, gain] for the point (x, z) in the camera's plane through the hole: places in
  // px from the hole's centre along the line through the point (the second below 0, on the far side), each light a
  // multiple of the point's (imageGain from its solve's stretch, a particle no wider than a point)
  const shaderImages = (how, D, x, z) => {
    const inputs = { ax: FOCAL * x / z, away: z, hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL }
    const call = (other, stretch) => `imageShift(vec2(ax, 0.0), away, vec4(0.0, 0.0, hz, hw), vec3(0.0, 0.0, ez), vec2(0.0), ${other}, seed, true, ${stretch}, leaving)`
    const run = `float seed = 0.0; float stretchA = 0.0; float stretchB = 0.0; vec3 leaving = vec3(0.0); vec2 a = ${call('false', 'stretchA')}; seed = 0.0; vec2 b = ${call('true', 'stretchB')};`
    const gain = (moved, stretch) => `imageGain(vec2(ax, 0.0), ${moved}, ${stretch}, 0.0)`
    const [one, two, gainOne, gainTwo] = imageRuns[how](inputs, run, ['a.x', 'b.x', gain('a', 'stretchA'), gain('b', 'stretchB')])
    return [inputs.ax + one, inputs.ax + two, gainOne, gainTwo]
  }
  // Where the rays followed directly show the picture's place (x, y), `away` from the camera, by either image, on its
  // line from the hole's centre: the second on the far side, at its ray's angle; the primary at the straight line's
  // drawn place moved by its ray's turn from that line (both as a static camera sees them), so what is in front of the
  // hole stays where the scene draws it
  const directPlace = (D, x, y, away, other) => {
    const offset = Math.hypot(x, y)
    const lateral = offset * away / FOCAL
    const r = Math.hypot(lateral, D - away)
    const psi = Math.atan2(lateral, D - away)
    const camera = 1 / D
    const unbent = Math.asin(Math.min(D * Math.sin(Math.atan2(lateral, away)) * camera * Math.sqrt(1 - camera), 1))
    const seen = other
      ? -FOCAL * Math.tan(seenThrough(D, r, 2 * Math.PI - psi))
      : offset + FOCAL * (Math.tan(seenThrough(D, r, psi)) - Math.tan(unbent))
    return [x / offset * seen, y / offset * seen]
  }
  // Step either side of a place, px, for an image's stretch by the rays followed directly
  const ABOUT = 0.01
  // An image's light as a multiple of its place's, by the rays followed directly: image area over place area = (image's
  // distance from the centre over the place's) x (radial stretch, by central difference about the place)
  const directStretch = (D, x, y, away, other) => {
    const offset = Math.hypot(x, y)
    const seen = scale => Math.hypot(...directPlace(D, x * scale, y * scale, away, other))
    return seen(1) / offset * Math.abs(seen(1 + ABOUT / offset) - seen(1 - ABOUT / offset)) / (2 * ABOUT)
  }
  const directImages = (D, x, z) => {
    const offset = FOCAL * x / z
    return [directPlace(D, offset, 0, z, false)[0], directPlace(D, offset, 0, z, true)[0], directStretch(D, offset, 0, z, false), directStretch(D, offset, 0, z, true)]
  }
  // Points a frame can show (within 55 degrees of the camera's axis; a frame's corner is 49), from beside the photon
  // sphere to 10 000 r_s, seen from the default camera's 29 r_s and from one moved in to 12 r_s
  const IMAGED = [[29, 1.8], [29, 4], [29, 10.4], [29, 15.6], [29, 25], [29, 52], [29, 200], [29, 1000], [29, 10000],
    [12, 4], [12, 6], [12, 11], [12, 100]].flatMap(([D, r]) =>
    [10, 45, 90, 135, 170].map(degrees => {
      const psi = degrees * DEGREE
      return { D, r, degrees, x: r * Math.sin(psi), z: D - r * Math.cos(psi) }
    })).filter(({ x, z }) => z > x / Math.tan(55 * DEGREE))
  // Lazy: the rays take a second, which no start of the runner pays
  let followed = null
  const imaged = () => (followed ??= IMAGED.map(point => ({ ...point, direct: directImages(point.D, point.x, point.z) })))

  law('Ray Image draws a point\'s second image where the rays followed directly from the camera show it, and its primary moved as they move it, to 0.05% of the image\'s distance from the hole\'s centre, from the default camera and from one moved in to 12 r_s', t => {
    for (const { D, r, degrees, x, z, direct } of imaged()) {
      const where = `a point ${r} r_s from the hole, ${degrees} degrees round it, from ${D} r_s`
      // The secant's six steps leave 0.032% at most, as a card rounds it
      const share = 5e-4
      for (const how of ['exact', 'card']) {
        const [one, two] = shaderImages(how, D, x, z)
        const said = how === 'card' ? ', as a card rounds it' : ''
        t.within(`${where}: the primary image's distance from the centre, px${said}`, one, direct[0], share)
        t.within(`and the second image's, on the far side${said}`, two, direct[1], share)
      }
    }
  })

  // Nearer than 2.31 r_s, a 1920 x 1080 frame's corners (48.9 degrees off a centred hole) show rays whose b passes the
  // camera's distance, and a sweep past the camera in u = sin(t) / b cuts them short (cameraLeg, behind_glsl.ts). Hence
  // points between the camera and the horizon, where those rays fall, seen 40 to 49 degrees off the hole
  law('From a camera as near as the lens lets it, 2 and 2.2 r_s off, Ray Image draws a point seen toward a frame\'s corner, its ray\'s b past the camera\'s distance, where the rays followed directly show it, to 0.05% of the image\'s distance from the hole\'s centre, as a card rounds it', t => {
    let past = 0
    for (const D of [2, 2.2]) {
      for (const r of [1.2, 1.5, 1.8]) {
        for (let degrees = 20; degrees <= 120; degrees += 5) {
          const psi = degrees * DEGREE
          const x = r * Math.sin(psi)
          const z = D - r * Math.cos(psi)
          const seen = seenThrough(D, r, psi)
          if (z <= 0 || seen < 40 * DEGREE || seen > 49 * DEGREE) continue
          const b = Math.sin(seen) * D / Math.sqrt(1 - 1 / D)
          if (b > D) past++
          const [one] = shaderImages('card', D, x, z)
          const [direct] = directImages(D, x, z)
          t.within(`a point ${r} r_s from the hole, ${degrees} degrees round it, from ${D} r_s, seen ${(seen / DEGREE).toFixed(1)} degrees off the hole, b ${b.toFixed(3)}: the primary image's distance from the centre, px`, one, direct, 5e-4)
        }
      }
    }
    t.above('points whose ray\'s b passes the camera\'s distance', past, 3)
  })

  // A hole anywhere on the picture, `hole` px from the vanishing point: where the rays followed directly show the
  // picture's place `at`, `away` deep, by either image. The camera, the hole and the place stand in one plane, and in it
  // the image stands the same tan from the hole's direction as from a hole straight ahead (directPlace), carried onto the
  // picture: outline() is a spinning hole's edge over a round one's, by the angle on the plane square to the hole's
  // direction, right and down (holeFrame of camera_pose.ts)
  const holeLooks = new Float64Array(9)
  const placeOff = (D, hole, at, away, other, outline = () => 1) => {
    m.camera_pose.holeFrame(hole[0], hole[1], FOCAL, holeLooks)
    const [ahead, right, down] = [0, 3, 6].map(row => Array.from(holeLooks.slice(row, row + 3)))
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
    const point = [at[0] * away / FOCAL, at[1] * away / FOCAL, away]
    const from = point.map((part, i) => part - D * ahead[i])
    const r = Math.hypot(...from)
    const sight = [dot(point, right), dot(point, down)]
    const aside = Math.hypot(...sight)
    const psi = Math.atan2(aside, -dot(from, ahead))
    const theta = Math.atan2(aside, dot(point, ahead))
    const way = sight.map(part => part / aside)
    const unbent = Math.asin(Math.sin(theta) * Math.sqrt(1 - 1 / D))
    const seen = other
      ? -outline(Math.atan2(-way[1], -way[0])) * Math.tan(seenThrough(D, r, 2 * Math.PI - psi))
      : Math.tan(theta) + outline(Math.atan2(way[1], way[0])) * (Math.tan(seenThrough(D, r, psi)) - Math.tan(unbent))
    const look = ahead.map((part, i) => part + seen * (way[0] * right[i] + way[1] * down[i]))
    return [FOCAL * look[0] / look[2], FOCAL * look[1] / look[2]]
  }
  // Points round a hole at a 16:9 frame's corner and beside its edge, three ways round the line to it, those the frame
  // and a tenth past it hold by either image
  const CORNERED = [[960, 540], [-700, 60]].flatMap(hole => [[29, 1.8], [29, 4], [29, 10.4], [12, 4]].flatMap(([D, r]) => [45, 90, 150].flatMap(degrees => [40, 160, 280].map(round => {
    m.camera_pose.holeFrame(hole[0], hole[1], FOCAL, holeLooks)
    const psi = degrees * DEGREE
    const turn = round * DEGREE
    const parts = [D - r * Math.cos(psi), r * Math.sin(psi) * Math.cos(turn), r * Math.sin(psi) * Math.sin(turn)]
    const point = [0, 1, 2].map(i => parts[0] * holeLooks[i] + parts[1] * holeLooks[3 + i] + parts[2] * holeLooks[6 + i])
    return { D, hole, at: [FOCAL * point[0] / point[2], FOCAL * point[1] / point[2]], away: point[2], where: `a point ${r} r_s from a hole ${hole.join(', ')} px off the middle, ${degrees} degrees round it and ${round} round the line to it, from ${D} r_s` }
  }))))
  // The shader's two images of such a point and the light each carries. `turn`: the axis's turn of an outline a tenth
  // out of round, which the texture holds by the angle from the axis's right toward its up, a half turn back, so no
  // angle of a picture runs past the table's ends (glsl_run.mjs reads no texture round)
  const OVAL = angle => 1 + 0.1 * Math.cos(2 * angle) + 0.05 * Math.sin(angle)
  const ovalTable = () => {
    const values = new Float32Array(2 * m.kerr_shadow.SHADOW_SAMPLES)
    for (let i = 0; i < values.length; i++) values[i] = OVAL(2 * Math.PI * (i % m.kerr_shadow.SHADOW_SAMPLES) / m.kerr_shadow.SHADOW_SAMPLES)
    return glslTable(m.kerr_shadow.SHADOW_SAMPLES, 2, values)
  }
  const offRun = readGlsl(imageText, { ...CARD, uniforms: { ...imageTable, u_behindShape: ovalTable() } })
  const cornerImages = ({ D, hole, at, away }, spun, turn) => {
    // The shadow's radius and depth as the scene hands them: the depth the hole's own, D along its direction
    const deep = D * FOCAL / Math.hypot(...hole, FOCAL)
    const inputs = { ax: at[0], ay: at[1], away, hx: hole[0], hy: hole[1], hz: FOCAL * CRITICAL_IMPACT / deep, hw: deep, ez: FOCAL, spun: spun ? 0.25 : 0, turn }
    const call = (other, stretch) => `imageShift(vec2(ax, ay), away, vec4(hx, hy, hz, hw), vec3(0.0, 0.0, ez), vec2(spun, turn), ${other}, seed, true, ${stretch}, leaving)`
    const run = `float seed = 0.0; float stretchA = 0.0; float stretchB = 0.0; vec3 leaving = vec3(0.0); vec2 a = ${call('false', 'stretchA')}; seed = 0.0; vec2 b = ${call('true', 'stretchB')}; vec2 across = vec2(ax - hx, ay - hy);`
    const [ax, ay, bx, by, one, two] = offRun(inputs, run, ['ax + a.x', 'ay + a.y', 'ax + b.x', 'ay + b.y', 'imageGain(across, a, stretchA, 0.0)', 'imageGain(across, b, stretchB, 0.0)'])
    return { places: [[ax, ay], [bx, by]], lights: [one, two] }
  }

  law('A hole off the middle of the picture shows matter where its rays do too: round one at the corner of a 16:9 frame and one beside its edge a point\'s two images stand where the ray followed directly is seen, on the plane square to the hole\'s direction as the composite draws the shadow, to 0.1% of their distance from its centre, with the light their area holds, to 1% of the point\'s, still and with a spinning hole\'s outline', t => {
    let shown = 0
    for (const point of CORNERED) {
      const { D, hole, at, away, where } = point
      for (const turn of [null, -Math.PI]) {
        const outline = turn === null ? undefined : angle => OVAL(-angle - turn)
        const drawn = cornerImages(point, turn !== null, turn ?? 0)
        for (const other of [false, true]) {
          const direct = placeOff(D, hole, at, away, other, outline)
          if (Math.abs(direct[0]) > 1056 || Math.abs(direct[1]) > 594) continue
          shown++
          const from = Math.hypot(direct[0] - hole[0], direct[1] - hole[1])
          const said = `${where}${turn === null ? '' : ', its outline an oval'}: the ${other ? 'second' : 'primary'} image`
          t.below(`${said}'s miss, a share of its distance from the centre`, Math.hypot(drawn.places[+other][0] - direct[0], drawn.places[+other][1] - direct[1]) / from, 1e-3)
          const stand = Math.hypot(at[0] - hole[0], at[1] - hole[1])
          const step = ABOUT / stand
          const [out, back] = [1 + step, 1 - step].map(scale => placeOff(D, hole, [0, 1].map(i => hole[i] + (at[i] - hole[i]) * scale), away, other, outline))
          t.near('its light, a multiple of the point\'s', drawn.lights[+other], from / stand * Math.hypot(out[0] - back[0], out[1] - back[1]) / (2 * ABOUT), 0.01)
        }
      }
    }
    t.above('images the frame holds', shown, 60)
  })

  law('Each image of a point of the field carries the light its area holds, the rays\' stretch about the point itself as they are followed directly, to 1% of the point\'s own', t => {
    for (const { D, r, degrees, x, z, direct } of imaged()) {
      const [, , one, two] = shaderImages('card', D, x, z)
      const where = `a point ${r} r_s from the hole, ${degrees} degrees round it, from ${D} r_s`
      t.near(`${where}: the primary image's light, a multiple of the point's`, one, direct[2], 0.01)
      t.near('the second image\'s', two, direct[3], 0.01)
    }
  })

  // The way each image's ray runs through a body, along which the stroke carries its disc onto the plane of its depth
  // (imageDepth over imageShift's way, as a card rounds it), against the ray followed directly: its angle from the
  // radius in Schwarzschild's r and the angles round the hole, atan(|n_t| / (s |n_r|)), s = sqrt(1 - r_s / r), directly
  // atan(u / |du / dphi|). Not the static observer's angle: near a horizon that one is radial where the ray in r is
  // not, and gives an image up to a thousand times its light
  const wayText = cutFunction(m.webgl_shaders.BEHIND_GLSL, 'imageDepth', ['imageShift']).text
  const wayRun = readGlsl(wayText, { ...CARD, uniforms: imageTable })
  const shaderWays = (D, x, z) => {
    const inputs = { ax: FOCAL * x / z, away: z, hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL }
    const call = (other, leave) => `imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), ${other}, seed, true, stretch, ${leave})`
    const run = 'float seed = 0.0; float stretch = 0.0; vec3 leaveA = vec3(0.0); vec3 leaveB = vec3(0.0); vec4 hole = vec4(0.0, 0.0, hz, hw); vec3 eye = vec3(0.0, 0.0, ez);' +
      ` ${call('false', 'leaveA')}; seed = 0.0; ${call('true', 'leaveB')};`
    const parts = leave => [`imageDepth(vec2(ax, 0.0), away, hole, eye, ${leave})`, `${leave}.x`, `${leave}.z`]
    return wayRun(inputs, run, [...parts('leaveA'), ...parts('leaveB')])
  }
  // [angle, depth] of the ray followed directly from the camera to the body (the second image's sweeps the other way):
  // its angle from the radius there, atan(u / |du / dphi|), and the depth of its unit way toward the camera in r and
  // the angles, (u' / u) r_hat back along the sweep, -+ phi_hat
  const directWay = (D, r, psi, other) => {
    const sweep = other ? 2 * Math.PI - psi : psi
    const ray = [1 / D, slopeFrom(1 / D, seenThrough(D, r, sweep))]
    const steps = Math.ceil(sweep / 1e-4)
    for (let i = 0; i < steps; i++) stepRay(ray, sweep / steps)
    const lean = ray[1] / ray[0]
    const way = [lean * Math.sin(psi) + (other ? Math.cos(psi) : -Math.cos(psi)), -lean * Math.cos(psi) + (other ? Math.sin(psi) : -Math.sin(psi))]
    return [Math.atan2(ray[0], Math.abs(ray[1])), Math.abs(way[1]) / Math.hypot(...way)]
  }
  law('Each image of a body of the field carries the body\'s disc onto the plane of its depth along its own ray, as the ray followed directly runs through the body in Schwarzschild\'s r and the angles round the hole, to 1e-3 radians of its angle from the radius and 1e-3 of its depth, by both images, from where a horizon takes a body to 10 r_s round the hole, from 29 and 12 r_s', t => {
    for (const D of [29, 12]) {
      for (const r of [1.002, 1.01, 1.05, 1.2, 1.8, 4, 10]) {
        for (const degrees of [30, 60, 90, 120, 150]) {
          const psi = degrees * DEGREE
          const x = r * Math.sin(psi)
          const z = D - r * Math.cos(psi)
          const rise = Math.sqrt(1 - 1 / r)
          const radial = [x / r, (z - D) / r]
          const ways = shaderWays(D, x, z)
          const where = `a body ${r} r_s from the hole, ${degrees} degrees round it, from ${D} r_s`
          for (const [image, at, other] of [['primary', 0, false], ['second', 3, true]]) {
            const [depth, wx, wz] = ways.slice(at, at + 3)
            const along = wx * radial[0] + wz * radial[1]
            const across = Math.sqrt(Math.max(1 - along * along, 0))
            const [angle, deep] = directWay(D, r, psi, other)
            t.near(`${where}: the ${image} image's ray, its angle from the radius in r, radians`, Math.atan2(across, rise * Math.abs(along)), angle, 1e-3)
            // imageDepth is the unit way's depth times |(s n_r, n_t)| / s
            t.near('its depth, a unit way\'s', Math.abs(depth) * rise / Math.hypot(rise * along, across), deep, 1e-3)
          }
        }
      }
    }
  })

  // A particle's shift as the field's step takes it, as a card rounds it: climbedBy (the well), heldStill (its motion
  // as the observer at rest beside it counts it), motionShift (Doppler along the way its light leaves: each image's own
  // ray, as imageShift hands it, or with no image the straight line to the camera). The hole straight ahead of a camera
  // D r_s off; the point, r from it, psi round in the camera's plane, moves in that plane at u (c, by its own clock:
  // radial part dr / dtau). Returns the doublings of primary, second and straight-line light at Redshift 1, nature's
  const stepText = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
  const shiftRun = readGlsl(cutFunction(stepText, 'motionShift', ['heldStill', 'wellOf', 'climbedBy', 'imageShift']).text, { ...CARD, uniforms: imageTable })
  const shiftNumbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
  shiftNumbers[m.field_step.STEP_SLOTS.gravityRedshift] = 1
  shiftNumbers[m.field_step.STEP_SLOTS.particleBeam] = 4
  const shaderShifts = (D, r, psi, ux, uz) => {
    const x = r * Math.sin(psi)
    const z = D - r * Math.cos(psi)
    const inputs = { ax: FOCAL * x / z, away: z, hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL, px: x, pz: z - D, ux, uz }
    const run = [
      'float seed = 0.0; float stretchA = 0.0; float stretchB = 0.0; vec3 leaveA = vec3(0.0); vec3 leaveB = vec3(0.0);',
      'vec4 hole = vec4(0.0, 0.0, hz, hw); vec3 eye = vec3(0.0, 0.0, ez);',
      'vec2 a = imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), false, seed, true, stretchA, leaveA); seed = 0.0;',
      'vec2 b = imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), true, seed, true, stretchB, leaveB);',
      'vec3 from = vec3(px, 0.0, pz); float climb = wellOf(length(from), SHADOW_RADII, 0.0);',
      'float shifted = 0.0; float kept = climbedBy(climb, shifted);',
      'vec3 motion = heldStill(vec3(ux, 0.0, uz), from, climb, vec3(0.0));'
    ].join(' ')
    return shiftRun(inputs, run, ['shifted + motionShift(motion, leaveA)', 'shifted + motionShift(motion, leaveB)', 'shifted + motionShift(motion, -normalize(vec3(px, 0.0, pz + hw)))'], { u_step: shiftNumbers })
  }
  // The same shift by the null geodesic followed directly: a photon of energy 1, angular momentum p = -b toward the
  // camera for the primary, b the other way for the second, p_r = +-sqrt(1 - (1 - 1 / r) b^2 / r^2) / (1 - 1 / r),
  // outward while the ray followed from the camera still closes on the hole there. A body of energy E, dr / dtau = ur,
  // r dpsi / dtau = ut, meets it at -p . u = E / (1 - 1 / r) - p ut / r - p_r ur; the camera's frequency over the
  // body's is its inverse, as a far clock counts it and the scene does (no camera well)
  const directShift = (D, r, psi, other, E, ur, ut) => {
    const camera = 1 / D
    const sweep = other ? 2 * Math.PI - psi : psi
    const theta = seenThrough(D, r, sweep)
    const b = Math.sin(theta) / (camera * Math.sqrt(1 - camera))
    const ray = [camera, slopeFrom(camera, theta)]
    const steps = Math.ceil(sweep / 1e-3)
    for (let i = 0; i < steps; i++) stepRay(ray, sweep / steps)
    const well = 1 - 1 / r
    const outward = Math.sign(ray[1]) * Math.sqrt(Math.max(1 - well * b * b / (r * r), 0)) / well
    return 1 / (E / well - (other ? b : -b) * ut / r - outward * ur)
  }

  law('A particle\'s light is shifted along the ray that reaches the eye, by its motion as the observer at rest beside it counts it: matter on a circular orbit at 6 r_s seen edge on and a fall from rest far away seen along its radius, by both images, as the null geodesics followed directly from the camera shift them, and the fall as (1 - r_s / r) / (1 + sqrt(r_s / r)) down to where a horizon takes it, each g to 1%, as a card rounds it', t => {
    // A circular orbit at 6 r_s, its speed by its own clock L / r: sense 1 turns away from the camera's side, -1 toward
    // it
    const r = 6
    const E = (1 - 1 / r) / Math.sqrt(1 - 1.5 / r)
    const L = Math.sqrt(r / 2) / Math.sqrt(1 - 1.5 / r)
    for (const D of [29, 12]) {
      for (const degrees of [10, 45, 90, 135, 170]) {
        const psi = degrees * DEGREE
        for (const sense of [1, -1]) {
          const speed = sense * L / r
          const [one, two] = shaderShifts(D, r, psi, speed * Math.cos(psi), speed * Math.sin(psi))
          t.within(`the orbit at 6 r_s from ${D} r_s, ${degrees} degrees round, turning ${sense > 0 ? 'away from' : 'toward'} the camera: g of the primary image`, 2 ** one, directShift(D, r, psi, false, E, 0, speed), 0.01)
          t.within('g of the second', 2 ** two, directShift(D, r, psi, true, E, 0, speed), 0.01)
        }
      }
    }
    // A fall from rest far away, 0.1 degree off the camera's way, so the primary image's light leaves along the radius
    // by any way of taking it; `least` is where a horizon takes it, the step's least climb LEAST_CLIMB
    const least = 1 / (1 - m.units.LEAST_CLIMB)
    for (const fall of [20, 6, 3, 1.5, 1.1, 1.01, least]) {
      const psi = 0.1 * DEGREE
      const speed = -Math.sqrt(1 / fall)
      const [one, two, straight] = shaderShifts(29, fall, psi, speed * Math.sin(psi), -speed * Math.cos(psi))
      t.within(`a fall from rest, ${fall.toPrecision(6)} r_s from the hole, from 29 r_s: g of its primary image, against (1 - r_s / r) / (1 + sqrt(r_s / r))`, 2 ** one, (1 - 1 / fall) / (1 + Math.sqrt(1 / fall)), 0.01)
      t.within('and along the straight line, with no image', 2 ** straight, (1 - 1 / fall) / (1 + Math.sqrt(1 / fall)), 0.01)
      t.within('g of its second image, against the ray followed directly', 2 ** two, directShift(29, fall, psi, true, 1, speed, 0), 0.01)
    }
  })

  // The step's kerrSeen (motion as the observer who turns with space counts it), kerrLapse (that observer's clock) and
  // framed (that observer's own turn along the way the light leaves), against g = 1 / (-p . u): rays of pixels along
  // the equator followed back to a radius (kerrReach, M = 1), before and past their nearest point, and Kerr's E and L
  // of a circle going with the spin or against it (Bardeen, Press and Teukolsky 1972) or of a fall. The step takes the
  // body's w as it keeps it (L / r round the axis, dr / ds along the radius) and the way the ray leaves as that
  // observer sees it: (p_r sqrt(Delta / Sigma), lambda / sqrt(g_phi_phi)) over its energy (1 - omega lambda) / alpha
  const kerrRun = readGlsl(cutFunction(stepText, 'framed', ['kerrSeen', 'motionShift', 'climbedBy', 'kerrLapse']).text, CARD)
  law('Round a spinning hole a particle\'s light is shifted by its motion as the observer who turns with space counts it, and by that observer\'s own turn along the way the light leaves: matter on Kerr\'s circular orbits in the equator going with the spin and against it, at spins 0.5 and 0.9, and a fall from rest far away, seen edge on from 29 r_s, as the null geodesics followed directly shift them, each g to 1%, as a card rounds it', t => {
    const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
    numbers[m.field_step.STEP_SLOTS.gravityRedshift] = 1
    numbers[m.field_step.STEP_SLOTS.particleBeam] = 4
    const camera = 1 / (2 * 29)
    for (const spin of [0.5, 0.9]) {
      const a = spin
      // The last stable orbit going with the spin and against it, M = 1
      const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
      const z2 = Math.sqrt(3 * a * a + z1 * z1)
      const last = sense => 3 + z2 - sense * Math.sqrt((3 - z1) * (3 + 2 * z1 - z1 * z1))
      const bodies = []
      for (const sense of [1, -1]) {
        for (const r of [1.1 * last(sense), 6, 12]) {
          const root = Math.sqrt(r)
          const below = r ** 0.75 * Math.sqrt(r * root - 3 * root + 2 * sense * a)
          bodies.push({ what: `the circle ${(r / 2).toFixed(2)} r_s out going ${sense > 0 ? 'with' : 'against'} the spin`, r, E: (r * root - 2 * root + sense * a) / below, L: sense * (r * r - 2 * sense * a * root + a * a) / below, inward: false })
        }
      }
      for (const r of [20, 6, 3]) bodies.push({ what: `a fall from rest, ${r / 2} r_s from the hole`, r, E: 1, L: 0, inward: true })
      for (const { what, r, E, L, inward } of bodies) {
        const delta = r * r - 2 * r + a * a
        const big = (r * r + a * a) ** 2 - a * a * delta
        const P = E * (r * r + a * a) - a * L
        const ut = ((r * r + a * a) * P / delta - a * (a * E - L)) / (r * r)
        const uphi = ((L - a * E) + a * P / delta) / (r * r)
        const ur = (inward ? -1 : 1) * Math.sqrt(Math.max(P * P - delta * (r * r + (L - a * E) ** 2), 0)) / (r * r)
        const alpha = Math.sqrt(r * r * delta / big)
        const omega = 2 * a * r / big
        const across = Math.sqrt(big) / r
        let seen = 0
        for (const chi of [0, Math.PI]) {
          for (const shadows of [1.1, 1.5, 2.5, 4]) {
            for (const crossing of [0, 1]) {
              const psi = Math.asin(Math.min(shadows * 3 * Math.sqrt(3) * camera, 1))
              const ray = kerrReach(psi, chi, spin, Math.PI / 2, camera, 1 / r, crossing)
              if (!ray) continue
              seen++
              const direct = 1 / (ut - ray.pr * ur - ray.lambda * uphi)
              const energy = (1 - omega * ray.lambda) / alpha
              const n = [ray.pr * Math.sqrt(delta) / r / energy, ray.lambda / across / energy]
              // In the step's directions: the spin along y, the body on x, round the axis (the turn's way) -z
              const inputs = { r: r / 2, nx: n[0], nz: -n[1], wx: ur, wz: -L / r, spin }
              const run = [
                'vec3 from = vec3(r, 0.0, 0.0); vec3 frame = vec3(0.0);',
                'vec3 motion = kerrSeen(vec3(wx, 0.0, wz), from, 1.0, vec3(0.0, 1.0, 0.0), spin, vec3(0.0), frame);',
                'float shifted = 0.0; float kept = climbedBy(kerrLapse(r, 0.0, spin), shifted);',
                'vec3 toEye = vec3(nx, 0.0, nz);'
              ].join(' ')
              const [shift] = kerrRun(inputs, run, ['shifted + motionShift(motion, toEye) + framed(frame, toEye)'], { u_step: numbers })
              t.within(`spin ${spin}: ${what}, by the ray of the pixel ${shadows} shadows out on the ${chi ? 'left' : 'right'}${crossing ? ' past its nearest point' : ''}: g`, 2 ** shift, direct, 0.01)
            }
          }
        }
        t.above(`spin ${spin}: rays reached ${what}`, seen, 0)
      }
    }
  })

  // The stars' same law: orbiters.ts (kerrSeen of shift_light.ts) hands the orbit program each end's motion, climb and
  // the turning observer's frame in half floats; its program round a spin shifts along the way the light leaves
  // (starLight and framed of orbitFramedVertexShaderSource). A star flown a moment has its row read by the program's
  // own text, handed Kerr's ray to a camera 29 r_s off, edge on, as the step's law above
  const starText = cutFunction(m.webgl_shaders.orbitFramedVertexShaderSource, 'starLight').text
  const starRun = readGlsl(starText, CARD)
  law('Round a spinning hole an orbiting star\'s light is shifted by its motion as the observer who turns with space counts it, and by that observer\'s own turn along the way the light leaves: stars on Kerr\'s circular orbits in the equator going with the spin and against it, at spins 0.5 and 0.9, and a fall from rest far away, seen edge on from 29 r_s, as the null geodesics followed directly shift them, each g to 1%, through the half floats of their rows', t => {
    const { createOrbiters, createOrbitTuning, createStarBodies, stepOrbiters, STRETCH_FRAME, STRETCH_LIGHT } = m.orbiters
    const half = h => { const e = (h >> 10) & 31; const f = h & 1023; return (h & 0x8000 ? -1 : 1) * (e === 0 ? f * 2 ** -24 : (1 + f / 1024) * 2 ** (e - 15)) }
    const camera = 1 / (2 * 29)
    let reached = 0
    for (const spin of [0.5, 0.9]) {
      const a = spin
      const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
      const z2 = Math.sqrt(3 * a * a + z1 * z1)
      const last = sense => 3 + z2 - sense * Math.sqrt((3 - z1) * (3 + 2 * z1 - z1 * z1))
      const bodies = []
      for (const sense of [1, -1]) {
        for (const r of [1.1 * last(sense), 6, 12]) {
          const root = Math.sqrt(r)
          const below = r ** 0.75 * Math.sqrt(r * root - 3 * root + 2 * sense * a)
          bodies.push({ what: `the circle ${(r / 2).toFixed(2)} r_s out going ${sense > 0 ? 'with' : 'against'} the spin`, r, E: (r * root - 2 * root + sense * a) / below, L: sense * (r * r - 2 * sense * a * root + a * a) / below, inward: false })
        }
      }
      for (const r of [20, 6, 3]) bodies.push({ what: `a fall from rest, ${r / 2} r_s from the hole`, r, E: 1, L: 0, inward: true })
      for (const { what, r, E, L, inward } of bodies) {
        const delta = r * r - 2 * r + a * a
        const big = (r * r + a * a) ** 2 - a * a * delta
        const P = E * (r * r + a * a) - a * L
        const ut = ((r * r + a * a) * P / delta - a * (a * E - L)) / (r * r)
        const uphi = ((L - a * E) + a * P / delta) / (r * r)
        const ur = (inward ? -1 : 1) * Math.sqrt(Math.max(P * P - delta * (r * r + (L - a * E) ** 2), 0)) / (r * r)
        const alpha = Math.sqrt(r * r * delta / big)
        const omega = 2 * a * r / big
        const across = Math.sqrt(big) / r
        // In r_s: the star on x, the spin along y, its turn along -z. w as the stars keep it: dr / ds along the radius
        // (ds = dtau in the equator), L / r round the axis
        const orbiters = createOrbiters(m.random.createRandom(1))
        const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity }
        const bodies = createStarBodies()
        Object.assign(bodies[0], { mass: 1, radius: 1, spinY: spin })
        const fly = seconds => stepOrbiters(orbiters, 1, 4, 0, 1, seconds, m.units.SHADOW_RADII, bodies, [1, 0, 0, 0, 0, 1, 0, 1, 0], 1,
          1, 1, m.particle_simulation.createPaletteSampler([]), null, tuning, [1, 0, 0, 0, 1, 0], 0)
        fly(0)
        orbiters.x[0] = r / 2
        orbiters.y[0] = orbiters.z[0] = orbiters.vy[0] = 0
        orbiters.vx[0] = ur
        orbiters.vz[0] = -L / r
        fly(1e-7)
        const slot = k => orbiters.rowColors[k]
        const [mx, my] = [half(slot(STRETCH_LIGHT + 2) & 0xffff), half(slot(STRETCH_LIGHT + 2) >>> 16)]
        const [mz, climbed] = [half(slot(STRETCH_LIGHT + 3) & 0xffff), half(slot(STRETCH_LIGHT + 3) >>> 16)]
        const [fx, fy, fz] = [half(slot(STRETCH_FRAME + 1) >>> 16), half(slot(STRETCH_FRAME + 2) & 0xffff), half(slot(STRETCH_FRAME + 2) >>> 16)]
        t.near(`spin ${spin}: ${what}: where it was flown, r_s`, orbiters.x[0], r / 2, 1e-5)
        let seen = 0
        for (const chi of [0, Math.PI]) {
          for (const shadows of [1.1, 1.5, 2.5, 4]) {
            for (const crossing of [0, 1]) {
              const psi = Math.asin(Math.min(shadows * 3 * Math.sqrt(3) * camera, 1))
              const ray = kerrReach(psi, chi, spin, Math.PI / 2, camera, 1 / r, crossing)
              if (!ray) continue
              seen++
              const direct = 1 / (ut - ray.pr * ur - ray.lambda * uphi)
              const energy = (1 - omega * ray.lambda) / alpha
              const n = [ray.pr * Math.sqrt(delta) / r / energy, ray.lambda / across / energy]
              const [shift] = starRun({ mx, my, mz, climb: 2 ** (2 * climbed), fx, fy, fz, nx: n[0], nz: -n[1] },
                'float shifted = 0.0; float kept = starLight(vec4(mx, my, mz, climb), vec3(fx, fy, fz), vec3(0.0), vec4(nx, 0.0, nz, 1.0), shifted);', ['shifted'],
                { u_turnX: [1, 0, 0, 1000], u_turnY: [0, 1, 0, 1000], u_turnZ: [0, 0, 1], u_orbitFrom: [0, 0], u_light: [1, 1, 4, 0] })
              t.within(`spin ${spin}: ${what}, by the ray of the pixel ${shadows} shadows out on the ${chi ? 'left' : 'right'}${crossing ? ' past its nearest point' : ''}: g`, 2 ** shift, direct, 0.01)
            }
          }
        }
        t.above(`spin ${spin}: rays reached ${what}`, seen, 0)
        reached += seen
      }
    }
    t.above('rays reached the stars', reached, 0)
  })

  // A flow drawn as strokes round a spinning hole is the traced disc's gas (flowKerrLight of line_shaders.ts): on
  // Kerr's circle in the equator of the spin of its tilt, plunging inside that equator's last stable orbit, discShift
  // handed the photon's way as the observer who turns with space sees it. Read by its program's text at a place on its
  // x axis, orbiting the way a positive Swirl turns (-y), with the spin along its own turn and the edge advance works
  // out (discSpin of lastOrbit), handed Kerr's ray to a camera 29 r_s off, edge on. g against 1 / (-p . u) of a body on
  // Kerr's circle there, or plunging from the last stable orbit with its energy and angular momentum, R(r) followed
  // exactly
  const flowRun = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'flowLight').text, CARD)
  law('Round a spinning hole a flow drawn as strokes is shifted as the traced disc\'s gas: on Kerr\'s circles in the equator going with the spin and against it and plunging inside the last stable orbit, at spins 0.5 and 0.9, seen edge on from 29 r_s by both images, as the null geodesics followed directly shift them, each g to 1% and its light g^4, as a card rounds it; and at a spin of a millionth as Schwarzschild\'s text shifts it, a particle tipped off its plane too, to 1e-3 of g', t => {
    const { lastOrbit } = m.kerr_orbit
    const { discHeatPeak, discSpin } = m.disc_heat
    const camera = 1 / (2 * 29)
    const unit = 100
    let reached = 0
    for (const spin of [0.5, 0.9]) {
      const a = spin
      const horizon = 1 + Math.sqrt(1 - a * a)
      for (const sense of [1, -1]) {
        const going = sense > 0 ? 'with' : 'against'
        const last = lastOrbit(spin, sense)
        const along = discSpin(last)
        t.within(`spin ${spin}, a flow going ${going} it: the spin along its turn advance hands it, over the hole's`, along * sense, a, 1e-6)
        // In M: the last stable orbit's radius, energy and angular momentum (along the spin)
        const edge = 2 * last
        const edgeRoot = Math.sqrt(edge)
        const edgeBelow = edge ** 0.75 * Math.sqrt(edge * edgeRoot - 3 * edgeRoot + 2 * sense * a)
        const bodies = []
        for (const r of [1.1 * edge, 1.5 * edge, 3 * edge]) {
          const root = Math.sqrt(r)
          const below = r ** 0.75 * Math.sqrt(r * root - 3 * root + 2 * sense * a)
          bodies.push({ what: `the circle ${(r / 2).toFixed(2)} r_s out`, r, E: (r * root - 2 * root + sense * a) / below, L: sense * (r * r - 2 * sense * a * root + a * a) / below, inward: false })
        }
        for (const share of [0.85, 0.4]) {
          const r = horizon + (edge - horizon) * share
          bodies.push({
            what: `the plunge ${(r / 2).toFixed(3)} r_s out`, r, E: (edge * edgeRoot - 2 * edgeRoot + sense * a) / edgeBelow,
            L: sense * (edge * edge - 2 * sense * a * edgeRoot + a * a) / edgeBelow, inward: true
          })
        }
        for (const { what, r, E, L, inward } of bodies) {
          const delta = r * r - 2 * r + a * a
          const big = (r * r + a * a) ** 2 - a * a * delta
          const P = E * (r * r + a * a) - a * L
          const ut = ((r * r + a * a) * P / delta - a * (a * E - L)) / (r * r)
          const uphi = ((L - a * E) + a * P / delta) / (r * r)
          const ur = (inward ? -1 : 1) * Math.sqrt(Math.max(P * P - delta * (r * r + (L - a * E) ** 2), 0)) / (r * r)
          const alpha = Math.sqrt(r * r * delta / big)
          const omega = 2 * a * r / big
          const across = Math.sqrt(big) / r
          let seen = 0
          for (const chi of [0, Math.PI]) {
            for (const shadows of [1.1, 1.5, 2.5, 4]) {
              for (const crossing of [0, 1]) {
                const psi = Math.asin(Math.min(shadows * 3 * Math.sqrt(3) * camera, 1))
                const ray = kerrReach(psi, chi, spin, Math.PI / 2, camera, 1 / r, crossing)
                if (!ray) continue
                seen++
                const direct = 1 / (ut - ray.pr * ur - ray.lambda * uphi)
                const energy = (1 - omega * ray.lambda) / alpha
                // The way it leaves as that observer sees it: out along x, round the flow's turn along -y
                const nr = ray.pr * Math.sqrt(delta) / r / energy
                const turn = sense * ray.lambda / across / energy
                const nz = -Math.sqrt(Math.max(1 - nr * nr - turn * turn, 0))
                const [kept, shifted] = flowRun({ x: r / 2 * unit, nx: nr, ny: -turn, nz },
                  'float shifted = 0.0; float kept = flowLight(vec3(x, 0.0, 0.0), vec3(0.0, -1.0, 0.0), vec4(nx, ny, nz, 1.0), shifted);', ['kept', 'shifted'], {
                    u_turnX: [1, 0, 0, 1000], u_turnY: [0, 1, 0, 1000], u_turnZ: [0, 0, 1, 1], u_flowFrom: [0, 0], u_path: [1, 1, 0, 1],
                    u_shift: [unit, 1, 0, 0], u_heat: [0, 0, 0, 4], u_orbit: [along, last, discHeatPeak(last), 0]
                  })
                const where = `spin ${spin}, going ${going} it: ${what}, by the ray of the pixel ${shadows} shadows out on the ${chi ? 'left' : 'right'}${crossing ? ' past its nearest point' : ''}`
                t.within(`${where}: g`, 2 ** shifted, direct, 0.01)
                t.within('its light over g^4', kept / (2 ** shifted) ** 4, 1, 1e-4)
              }
            }
          }
          t.above(`spin ${spin}: rays reached ${what} going ${going} it`, seen, 0)
          reached += seen
        }
      }
    }
    t.above('rays reached the flows', reached, 0)
    // Spin 1e-6 takes the Kerr text, 0 Schwarzschild's: they agree, on a tipped orbit off the flow's plane too (swing
    // along "along"), to 1e-3 of g, under an 8-bit level in its light g^4. On the plunge Schwarzschild's text adds the
    // fall to the swing's radial part in one vector and discShift takes them apart: second order, swing x fall (5.7e-4
    // at 1.6 r_s and a swing of 0.06, 3e-5 on the circle at 3 r_s)
    const camera0 = { u_turnX: [1, 0, 0, 1000], u_turnY: [0, 1, 0, 1000], u_turnZ: [0, 0, 1, 1], u_flowFrom: [0, 300], u_path: [1, 1, 0, 1], u_shift: [unit, 1, 0, 0], u_heat: [0, 0, 0, 4] }
    for (const rs of [1.6, 2.5, 6, 20]) {
      for (const [lift, swing] of [[0, 0], [0.3, 0.06], [-0.2, -0.04]]) {
        const inputs = { x: rs * unit * Math.cos(lift * 0.1), z: rs * unit * Math.sin(lift * 0.1), swing }
        const run = 'float shifted = 0.0; float kept = flowLight(vec3(x, 0.0, z), vec3(0.0, -1.0, swing), vec4(0.0), shifted);'
        const [, still] = flowRun(inputs, run, ['kept', 'shifted'], { ...camera0, u_orbit: [0, 3, 0, 0] })
        const [, spun] = flowRun(inputs, run, ['kept', 'shifted'], { ...camera0, u_orbit: [1e-6, 3, discHeatPeak(3), 0] })
        t.within(`at ${rs} r_s, ${lift ? `tipped, its swing ${swing}` : 'in its plane'}: g at a spin of a millionth over g at none`, 2 ** spun / 2 ** still, 1, 1e-3)
      }
    }
  })

  // kerrLeaving (BEHIND_GLSL): the photon's lambda and eta read off the image's pixel as the lens reads them, its p_r
  // and p_theta at the body's r and theta, signed as Ray Image's still ray hands them, turned into the way the observer
  // who turns with space sees it.
  // - Camera frame: x right, y down, the depth; hole straight ahead, r_s 1 in the camera's measure; spin about the
  //   picture's up, down for a flow going against the spin (a flow keeps its own turn, flowKerrWay giving the spin it
  //   turns round).
  // - A body on Kerr's circle stands where a pixel's ray crosses its radius (kerrReach), either side of the hole,
  //   before and past the nearest point: so both images.
  // - Each program gets the body's place, that pixel and the still ray's signs (here the ray's own): the step's stroke
  //   (kerrSeen, motionShift, framed), starLight (motion and frame by kerrSeen of shift_light.ts), flowLight (the
  //   traced disc's gas).
  // - The pixel is Kerr's own image of the body; the frame reads Ray Image's, kerrLeaving's simplification.
  const leaveStep = readGlsl(cutFunction(stepText, 'framed', ['kerrSeen', 'motionShift', 'climbedBy', 'kerrLapse', 'kerrLeaving']).text, CARD)
  const leaveStar = readGlsl(cutFunction(m.webgl_shaders.orbitFramedVertexShaderSource, 'starLight', ['kerrLeaving']).text, CARD)
  const leaveFlow = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'flowLight', ['kerrLeaving', 'flowKerrWay', 'u_turnX_to', 'u_turnY_to']).text, CARD)
  law('Round a spinning hole each image\'s light leaves a body along Kerr\'s ray of its pixel: matter on Kerr\'s circles in the equator going with the spin and against it, at spins 0.5 and 0.9, seen edge on from 29 r_s by both images, the step\'s stroke, starLight and flowLight each handed the way kerrLeaving reads off the image\'s pixel, as the null geodesics followed directly shift them, each g to 1%, as a card rounds it', t => {
    const { lastOrbit } = m.kerr_orbit
    const { discHeatPeak, discSpin } = m.disc_heat
    const { kerrSeen } = m.shift_light
    const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
    numbers[m.field_step.STEP_SLOTS.gravityRedshift] = 1
    numbers[m.field_step.STEP_SLOTS.particleBeam] = 4
    const D = 29
    const camera = 1 / (2 * D)
    const focal = 1000
    const unit = 100
    const leave = `kerrLeaving(vec2(atx, aty), away, vec2(sx, sy), vec4(0.0, 0.0, ${(m.units.SHADOW_RADII * focal / D).toFixed(6)}, ${D.toFixed(1)}), vec3(0.0, 0.0, ${focal.toFixed(1)}),`
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2]
    // The flow's own axes in the camera's frame: x right, y toward the camera's back, so a positive Swirl turns it
    // about the picture's down
    const flowTurn = { u_turnX: [1, 0, 0, focal], u_turnY: [0, 0, -1, focal], u_turnZ: [0, 1, 0, 1], u_flowFrom: [0, 0], u_path: [1, 1, 0, 1], u_shift: [unit, 1, 0, 0], u_heat: [0, 0, 0, 4] }
    let reached = 0
    for (const spin of [0.5, 0.9]) {
      const a = spin
      for (const sense of [1, -1]) {
        const going = sense > 0 ? 'with' : 'against'
        const last = lastOrbit(spin, sense)
        const along = discSpin(last)
        // The hole's frame in the camera's: x toward the camera, z the spin's axis, y = z x x the static camera's right
        const zh = [0, -sense, 0]
        const xh = [0, 0, -1]
        const yh = cross(zh, xh)
        const edge = 2 * last
        for (const r of [1.1 * edge, 1.5 * edge, 3 * edge]) {
          const root = Math.sqrt(r)
          const below = r ** 0.75 * Math.sqrt(r * root - 3 * root + 2 * sense * a)
          const E = (r * root - 2 * root + sense * a) / below
          const L = sense * (r * r - 2 * sense * a * root + a * a) / below
          const delta = r * r - 2 * r + a * a
          const big = (r * r + a * a) ** 2 - a * a * delta
          const P = E * (r * r + a * a) - a * L
          const ut = ((r * r + a * a) * P / delta - a * (a * E - L)) / (r * r)
          const uphi = ((L - a * E) + a * P / delta) / (r * r)
          const what = `spin ${spin}, the circle ${(r / 2).toFixed(2)} r_s out going ${going} it`
          let seen = 0
          for (const chi of [0, Math.PI]) {
            for (const shadows of [1.1, 1.5, 2.5, 4]) {
              for (const crossing of [0, 1]) {
                const psi = Math.asin(Math.min(shadows * 3 * Math.sqrt(3) * camera, 1))
                const ray = kerrReach(psi, chi, spin, Math.PI / 2, camera, 1 / r, crossing)
                if (!ray) continue
                seen++
                // On a circle nothing moves along the radius: 1 / (-p . u) = 1 / (u^t - lambda u^phi)
                const direct = 1 / (ut - ray.lambda * uphi)
                const sine = Math.sin(ray.theta)
                const outward = [0, 1, 2].map(k => sine * (Math.cos(ray.phi) * xh[k] + Math.sin(ray.phi) * yh[k]) + Math.cos(ray.theta) * zh[k])
                const offset = outward.map(v => v * r / 2)
                const place = [offset[0], offset[1], D + offset[2]]
                const turning = cross(zh, outward)
                const turnSize = Math.hypot(...turning)
                const around = turning.map(v => v / turnSize)
                const south = cross(around, outward)
                // w, the motion as the programs keep it: L / r round the axis, none radial on a circle
                const w = around.map(v => v * L / r)
                const look = [0, 1, 2].map(k => Math.cos(psi) * [0, 0, 1][k] + Math.sin(psi) * (Math.cos(chi) * yh[k] + Math.sin(chi) * zh[k]))
                const still = [0, 1, 2].map(k => Math.sign(ray.pr) * outward[k] + Math.sign(ray.ptheta) * south[k])
                const inputs = {
                  atx: place[0] * focal / place[2], aty: place[1] * focal / place[2], away: place[2],
                  sx: look[0] * focal / look[2], sy: look[1] * focal / look[2], tx: still[0], ty: still[1], tz: still[2]
                }
                const where = `${what}, by the ray of the pixel ${shadows} shadows out on the ${chi ? 'left' : 'right'}${crossing ? ' past its nearest point' : ''}`
                const [stepShift] = leaveStep({ ...inputs, ox: offset[0], oy: offset[1], oz: offset[2], wx: w[0], wy: w[1], wz: w[2], ax: zh[0], ay: zh[1], az: zh[2], spin, rs: r / 2, cosine: Math.cos(ray.theta) }, [
                  'vec3 axis = vec3(ax, ay, az); vec3 frame = vec3(0.0);',
                  'vec3 motion = kerrSeen(vec3(wx, wy, wz), vec3(ox, oy, oz), 1.0, axis, spin, vec3(0.0), frame);',
                  'float shifted = 0.0; float kept = climbedBy(kerrLapse(rs, cosine, spin), shifted);',
                  `vec3 toEye = ${leave} vec4(axis, spin), vec3(tx, ty, tz));`
                ].join(' '), ['shifted + motionShift(motion, toEye) + framed(frame, toEye)'], { u_step: numbers })
                t.within(`${where}: the step's stroke, g`, 2 ** stepShift, direct, 0.01)
                const frame = new Float64Array(3)
                const motion = kerrSeen(Float64Array.from(w), offset[0], offset[1], offset[2], 1, zh[0], zh[1], zh[2], spin, 0, 0, 0, frame)
                const sigma = r * r + a * a * Math.cos(ray.theta) ** 2
                const climb = sigma * delta / ((r * r + a * a) ** 2 - a * a * delta * sine * sine)
                const [starShift] = leaveStar({ ...inputs, mx: motion[0], my: motion[1], mz: motion[2], climb, fx: frame[0], fy: frame[1], fz: frame[2], ax: zh[0], ay: zh[1], az: zh[2], spin },
                  `float shifted = 0.0; vec3 n = ${leave} vec4(ax, ay, az, spin), vec3(tx, ty, tz)); float kept = starLight(vec4(mx, my, mz, climb), vec3(fx, fy, fz), vec3(0.0), vec4(n, 1.0), shifted);`, ['shifted'],
                  { u_turnX: [1, 0, 0, focal], u_turnY: [0, 1, 0, focal], u_turnZ: [0, 0, 1], u_orbitFrom: [0, 0], u_light: [1, 1, 4, 0] })
                t.within(`${where}: starLight, g`, 2 ** starShift, direct, 0.01)
                // The flow's place in its own axes, in device pixels; it orbits a positive Swirl's way
                const own = [dot(offset, flowTurn.u_turnX), dot(offset, flowTurn.u_turnY), dot(offset, flowTurn.u_turnZ)].map(v => v * unit)
                const [flowShift] = leaveFlow({ ...inputs, px: own[0], py: own[1], pz: own[2] },
                  `float shifted = 0.0; vec3 n = ${leave} flowKerrWay(u_turnX_to, u_turnY_to), vec3(tx, ty, tz)); float kept = flowLight(vec3(px, py, pz), vec3(py, -px, 0.0), vec4(n, 1.0), shifted);`, ['shifted'],
                  { ...flowTurn, u_orbit: [along, last, discHeatPeak(last), 0] })
                t.within(`${where}: flowLight, g`, 2 ** flowShift, direct, 0.01)
              }
            }
          }
          t.above(`rays reached ${what}`, seen, 0)
          reached += seen
        }
      }
    }
    t.above('rays reached the bodies', reached, 0)
  })

  // Each program that shifts light gets the number advance hands it for the camera's own climb: the step's seenClimbing
  // (after the particle's own, climbed), the lines' (sendSides, in the screen's numbers), the traced disc's discSeen
  // (after discShift). The camera moves in along its axis from the default hole's 28.9 r_s, its distance read off the
  // lens's camera (traceU), which the frame works out apart
  const seenRun = readGlsl(cutFunction(stepText, 'seenClimbing', ['climbed', 'wellOf', 'climbedBy']).text, CARD)
  const discSeenRun = readGlsl(cutFunction(m.webgl_shaders.compositeDiscFragmentShaderSource, 'discSeen').text, CARD)
  law('A camera at rest in a hole\'s well sees all light bluer by its own climb, 1 / sqrt(1 - r_s / D): a body at rest 10 000 r_s from the hole seen from cameras 29, 12 and 3 r_s off, in the step (its light g^4 too), the lines and the traced disc, each g to 1%, as a card rounds it', t => {
    const { SHADOW_RADII } = m.units
    const { discShift } = m.disc_trace
    const { SCREEN_GAMMA } = m.shift_light
    const scene = { fieldEnabled: false, cameraFloat: 0, gravityRedshift: 1, particleBeam: 4 }
    // A flow drawn as lines, not traced, so the lines' programs are sent their numbers
    const flows = { flowA: 1, flowACount: 300, flowAFrom: 4.5, flowATo: 1.2, flowAThick: 0, flowTrace: 0 }
    const start = 1 / frameOf(m, scene).composite.traceU
    const far = 1e4
    for (const D of [29, 12, 3]) {
      const calls = []
      const { scene: made, input } = sceneOf(m, { ...scene, ...flows, cameraMoveIn: (start - D) / SHADOW_RADII }, { calls })
      for (let frame = 0; frame < 2; frame++) made.advance(1 / 60, input)
      const { step, composite } = made.frame
      const u = composite.traceU
      t.near(`the camera moved in to ${D} r_s: its distance as the lens's camera has it, r_s`, 1 / u, D, 0.01 * D)
      const g = Math.sqrt(1 - 1 / far) / Math.sqrt(1 - u)
      const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
      for (const key of ['gravityRedshift', 'particleBeam', 'cameraClimb']) numbers[m.field_step.STEP_SLOTS[key]] = step[key]
      const [shifted, kept] = seenRun({ dist: far }, 'float shifted = 0.0; float kept = climbed(dist, SHADOW_RADII, 0.0, shifted); kept *= seenClimbing(shifted);', ['shifted', 'kept'], { u_step: numbers })
      t.within(`from ${D} r_s, the step: g of the body at rest, against sqrt(1 - r_s / r) / sqrt(1 - r_s / D) = ${g.toFixed(5)}`, 2 ** shifted, g, 0.01)
      t.within('and its light, g^Beaming', kept, g ** 4, 0.01)
      const sent = calls.filter(([name, args]) => name === 'uniform1f' && args[0]?.name === 'u_seen').map(([, args]) => args[1])
      t.above('the lines\' light, sent', sent.length, 0)
      const lines = sent[sent.length - 1] ** (SCREEN_GAMMA / step.particleBeam)
      t.within('the lines: g of the camera\'s own climb, from the light sent them in the screen\'s numbers', lines, 1 / Math.sqrt(1 - u), 0.01)
      // r in M, twice r_s; the photon has no angular momentum about the axis
      const x0 = Math.sqrt(2 * 3)
      const [seen] = discSeenRun({ r: 2 * far, x0 }, 'float s = discSeen(r, 0.0, 0.0, x0);', ['s'],
        { u_disc: [1, 0, 1, 0], u_discOrbit: [3, 0, 0, 0], u_cameraClimb: [composite.cameraClimb] })
      t.within('the traced disc: g of its gas, its own discShift over sqrt(1 - r_s / D)', 2 ** seen, discShift(2 * far, 0, 0, 0, x0) / Math.sqrt(1 - u), 0.01)
    }
  })

  law('The sweep of a ray past the camera moves with its impact parameter as the sweep summed finely does: its slope at Gauss-Legendre\'s four points, as a card rounds it, to 0.002% of it from cameras 12, 29 and 770 r_s off and 0.01% from 2 and 2.2 to a 1920 x 1080 frame\'s corners, rays whose b passes the camera\'s distance among them, and the sweep to 1e-4 radians', t => {
    // cameraLeg's integral, du / sqrt(1 / b^2 - u^2 + u^3) from 0 to 1 / D, by 20 000 midpoints in w, u = (1 - w^2) /
    // D: unlike the card's form and its sum, smooth to its end where the camera is at the ray's nearest point. Slope: b
    // a ten-thousandth either side
    const leg = (b, D) => {
      let sum = 0
      for (let i = 0; i < 20000; i++) {
        const w = (i + 0.5) / 20000
        const u = (1 - w * w) / D
        sum += 2 * w / D / Math.sqrt(1 / (b * b) - u * u + u * u * u)
      }
      return sum / 20000
    }
    const run = readGlsl(cutFunction(m.webgl_shaders.BEHIND_GLSL, 'cameraLegSlope').text, CARD)
    // Rays to 0.9 of the camera's distance (64 degrees off the hole), and from 2 (CLOSEST_CAMERA) and 2.2 r_s to a 1920
    // x 1080 frame's corners round a centred hole: 48.9 degrees at a focal length of 960 px, 0.754 of the most b a ray
    // through the camera has, D / sqrt(1 - 1 / D); at 2 r_s b passes D from 0.71 of that (a sweep in u = sin(t) / b,
    // ending at asin(b / D), has none of those rays). There the card's four points read the slope 1.5e-5 off in doubles
    // and 2.7e-5 as a card rounds it (2 r_s, 0.75); held to 1e-4, a hundredth of the 1% that the image's light, which
    // the slope stretches, is held to (the law "Each image of a point of the field carries the light")
    const rays = []
    for (const D of [12, 29, 770]) for (const share of [0.01, 0.1, 0.4, 0.8, 0.9]) rays.push([D, share * D, 2e-5])
    for (const D of [2, 2.2]) for (const share of [0.1, 0.4, 0.75]) rays.push([D, share * D / Math.sqrt(1 - 1 / D), 1e-4])
    t.above('rays past the camera\'s distance', rays.filter(([D, b]) => b > D).length, 1)
    {
      for (const [D, b, bar] of rays) {
        const [swept, slope] = run({ b, D }, 'vec2 leg = cameraLegSlope(b, D);', ['leg.x', 'leg.y'])
        t.within(`a ray of b ${b} r_s from a camera ${D} r_s off: the slope of its sweep past the camera, radians a r_s`, slope, (leg(b * 1.0001, D) - leg(b * 0.9999, D)) / (0.0002 * b), bar)
        t.near('and the sweep itself, radians, which the image\'s solve takes', swept, leg(b, D), 1e-4)
      }
    }
  })

  // Each image's light time along its own ray (light_time.ts), as the step reads it: imageTime of LIGHT_TIME_GLSL,
  // joined after BEHIND_GLSL (it takes angleOf from there), b solved off Ray Image's table as imageShift does
  // (imageImpact), as a card rounds it
  const { LIGHT_TIME_GLSL, LIGHT_TIME_HEIGHT, LIGHT_TIME_COLUMNS, LIGHT_TIME_CHANNELS, lightTimeTable, imageLightTime } = m.light_time
  // Lazy: laying the table costs 2 s, which every process of a run would pay
  const timeTables = {
    ...imageTable, u_lightTime: Object.defineProperty(glslTable(LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT, null, { channels: LIGHT_TIME_CHANNELS }), 'data', { get: lightTimeTable })
  }
  const timeRun = readGlsl(cutFunction(m.webgl_shaders.BEHIND_GLSL + LIGHT_TIME_GLSL, 'imageTime', ['imageImpact']).text, { ...CARD, uniforms: timeTables })
  // The default camera, Size 8% of a 1080 px frame's height at the focal length of 960 px, in r_s from the hole
  const DEFAULT_CAMERA = 1 / cameraAt(0.08 * 1080 / CRITICAL_IMPACT, 960)
  // By rays followed finely from D: the sweep past the camera summed (cameraLeg), a ray's b through a point halved to b
  // = rayImpact(r, sweep + leg(b)); an image's place is focal x tan(the camera's angle) px from the hole's centre
  const imagesFrom = (D, focal) => {
    const GAUSS = [[0.0694318442, 0.1739274226], [0.3300094782, 0.3260725774], [0.6699905218, 0.3260725774], [0.9305681558, 0.1739274226]]
    const legOf = b => {
      // u = sin(t) / (b sqrt(1 - 1 / D)), which reaches every ray through the camera (cameraLeg)
      const rise = Math.sqrt(1 - 1 / D)
      const end = Math.asin(Math.min(b * rise / D, 1))
      let sum = 0
      for (let i = 0; i < 64; i++) {
        for (const [at, weight] of GAUSS) {
          const turn = (i + at) * end / 64
          const u = Math.sin(turn) / (b * rise)
          sum += weight / Math.sqrt(1 - b * b * u * u * (1 / D - u) / Math.cos(turn) ** 2)
        }
      }
      return sum * end / (64 * rise)
    }
    const scale = Math.sqrt(1 - 1 / D) / D
    const placeOf = (r, sweep) => {
      let low = 1e-9
      let high = 1 / scale * (1 - 1e-9)
      for (let i = 0; i < 60; i++) {
        const b = 0.5 * (low + high)
        if (rayImpact(1 / r, sweep + legOf(b)) > b) low = b
        else high = b
      }
      const sine = 0.5 * (low + high) * scale
      return focal * sine / Math.sqrt(1 - sine * sine)
    }
    return { legOf, placeOf }
  }
  law('Each image\'s light takes its time along its own bent ray: from where a field particle stands to the default camera (Size 8%, 28.9 r_s off) the time the card reads off the light time\'s table, by its b off Ray Image\'s, stands so near the time of the ray followed directly that the image is drawn under half a pixel from where that time puts it, at both images, for a particle at Base Speed 0.044 c anywhere on the frame, one falling from rest far away and one on a circle, from 2 r_s to the field\'s far end', t => {
    const D = DEFAULT_CAMERA
    const focal = 960
    const { legOf, placeOf } = imagesFrom(D, focal)
    // A particle at (x, w): x off the sight through the hole's centre, w along it toward the camera from the hole's
    // plane; (vx, vw) in c
    const flight = 0.044 / Math.hypot(1, 0.044)
    const cases = []
    for (const r of [2, 3, 6, 12]) {
      for (const degrees of [45, 90, 135]) {
        const psi = degrees * DEGREE
        // From rest far away, dr / dt = -(1 - r_s / r) sqrt(r_s / r)
        const fall = (1 - 1 / r) * Math.sqrt(1 / r)
        cases.push({ what: `a particle falling from rest far away, ${r} r_s from the hole, ${degrees} degrees round it`, x: r * Math.sin(psi), w: r * Math.cos(psi), vx: -fall * Math.sin(psi), vw: -fall * Math.cos(psi) })
      }
    }
    for (const r of [3, 6, 10, 20]) {
      for (const degrees of [45, 90, 135]) {
        const psi = degrees * DEGREE
        // A circle in the plane of the sight, d psi / dt = sqrt(r_s / (2 r^3))
        const turn = r * Math.sqrt(0.5 / r ** 3)
        cases.push({ what: `a particle on a circle of ${r} r_s in the plane of the sight, ${degrees} degrees round it`, x: r * Math.sin(psi), w: r * Math.cos(psi), vx: turn * Math.cos(psi), vw: -turn * Math.sin(psi) })
      }
    }
    // The flight streams toward the camera: depths from a quarter of the hole's to the field's far end (5000 / 1500 of
    // the camera's distance), off the sight from beside it to the frame's side
    for (const depth of [0.25, 0.5, 1, 2, 5000 / 1500]) {
      for (const tan of [0.1, 0.5, 1]) {
        const away = depth * D
        cases.push({ what: `a particle at Base Speed 0.044 c, ${depth.toFixed(2)} of the hole's depth from the camera, ${tan} of its depth off the sight`, x: away * tan, w: D - away, vx: 0, vw: flight })
      }
    }
    const step = 0.05
    for (const { what, x, w, vx, vw } of cases) {
      const r = Math.hypot(x, w)
      const psi = Math.atan2(x, w)
      for (const other of [false, true]) {
        const sweepOf = (px, pw) => (other ? 2 * Math.PI - Math.atan2(px, pw) : Math.atan2(px, pw))
        const sweep = sweepOf(x, w)
        const followed = lightTimeTo(1 / D, 1 / r, sweep)
        const [time] = timeRun({ far: r, sweep, camera: D, start: followed.b },
          'float b = imageImpact(far, sweep, camera, 0.0, start); float time = imageTime(far, sweep + cameraLeg(b, camera), b, camera);', ['time'])
        const placeAt = s => placeOf(Math.hypot(x + vx * s, w + vw * s), sweepOf(x + vx * s, w + vw * s))
        const pace = Math.abs(placeAt(step) - placeAt(-step)) / (2 * step)
        const image = other ? 'its second image' : 'its primary image'
        t.below(`${what}, ${image} (${(psi / DEGREE).toFixed(0)} degrees, ${pace.toFixed(2)} px a r_s / c): the image moved by the card's time less the ray's, px`, Math.abs(time - followed.time) * pace, 0.5)
        t.near('and the law the table is made of, its time less the ray\'s, r_s / c', imageLightTime(1 / r, sweep + legOf(followed.b), D), followed.time, 1e-6)
      }
    }
  })

  // kerrImageTime (LIGHT_TIME_GLSL), which lightDelay reads while the hole spins (imageKerr set), against Kerr's null
  // geodesics of pixels round the shadow followed back to a radius with the far clock's time (kerrTimeReach, M = 1). A
  // miss counts in pixels at the faster of the two paces of the law's title, taken round a still hole (imagesFrom). The
  // six cases take some 100 s of processor
  const kerrDelay = readGlsl(cutFunction(m.webgl_shaders.BEHIND_GLSL + LIGHT_TIME_GLSL + m.step_retarded.RETARDED_GLSL, 'lightDelay', []).text, { ...CARD, uniforms: timeTables })
  law('Round a spinning hole each image\'s light takes its time along Kerr\'s ray: from the default camera (Size 8%, 28.9 r_s off) in the spin\'s equator and 30 degrees off it, at spins 0.5, 0.9 and 0.998, the time the card reads off the spin\'s blocks of the light time\'s table for a place a pixel\'s Kerr ray reaches 2 to 12 r_s from the hole, by its primary image or its second, stands so near the time of that ray followed directly that the image is drawn under half a pixel from where that time puts it, at the paces of a body there falling from rest and at Base Speed 0.044 c', [0.5, 0.9, 0.998].flatMap(spin => [90, 60].map(degrees => ({ spin, degrees }))), (t, { spin, degrees }) => {
    const D = DEFAULT_CAMERA
    const focal = 960
    const { placeOf } = imagesFrom(D, focal)
    const flight = 0.044 / Math.hypot(1, 0.044)
    const step = 0.05
    const cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]
    // In the camera's frame: x right, y down, the depth
    const back = [0, 0, -1]
    const up = [0, -1, 0]
    let reached = 0
    {
      {
        const incl = degrees * DEGREE
        // The hole's frame in the camera's: the spin's axis, the camera's meridian square to it, and phi's way
        const ez = [0, 1, 2].map(k => Math.cos(incl) * back[k] + Math.sin(incl) * up[k])
        const ex = [0, 1, 2].map(k => Math.sin(incl) * back[k] - Math.cos(incl) * up[k])
        const ey = cross(ez, ex)
        for (const chi of [0, 0.5 * Math.PI, Math.PI, 1.5 * Math.PI]) {
          for (const shadows of [1.1, 1.5, 2.5, 4]) {
            const psi = Math.asin(Math.min(shadows * 3 * Math.sqrt(3) / (2 * D), 1))
            for (const r of [2, 3, 6, 12]) {
              for (const crossing of [0, 1]) {
                const ray = kerrTimeReach(psi, chi, spin, incl, 1 / (2 * D), 1 / (2 * r), crossing)
                if (!ray || ray.turned >= 2 * Math.PI) continue
                reached++
                const sine = Math.sin(ray.theta)
                const outward = [0, 1, 2].map(k => sine * (Math.cos(ray.phi) * ex[k] + Math.sin(ray.phi) * ey[k]) + Math.cos(ray.theta) * ez[k])
                const place = [r * outward[0], r * outward[1], D + r * outward[2]]
                const other = ray.turned > Math.PI
                const [time] = kerrDelay({ x: place[0], y: place[1], z: place[2], D, hz: focal * CRITICAL_IMPACT / D, focal, ax: ez[0], ay: ez[1], az: ez[2], spin, other: other ? 1 : 0 },
                  'imageKerr = vec4(ax, ay, az, spin); float seed = 0.0; float time = lightDelay(vec3(x, y, z), vec4(0.0, 0.0, hz, D), vec3(0.0, 0.0, focal), 1.0, other > 0.5, seed);', ['time'])
                const aside = Math.hypot(place[0], place[1])
                const depth = D - place[2]
                const sweepOf = (x, w) => (other ? 2 * Math.PI - Math.atan2(x, w) : Math.atan2(x, w))
                const at = (x, w) => placeOf(Math.hypot(x, w), sweepOf(x, w))
                const paceOf = (vx, vw) => Math.abs(at(aside + vx * step, depth + vw * step) - at(aside - vx * step, depth - vw * step)) / (2 * step)
                const fall = (1 - 1 / r) * Math.sqrt(1 / r)
                const pace = Math.max(paceOf(-fall * aside / r, -fall * depth / r), paceOf(0, flight))
                const where = `spin ${spin}, the camera ${90 - degrees} degrees off the equator: the ray of the pixel ${shadows} shadows out, ${(chi / DEGREE).toFixed(0)} degrees round, at ${r} r_s${crossing ? ' past its nearest point' : ''} (${other ? 'a second image' : 'a primary image'}, ${pace.toFixed(2)} px a r_s / c)`
                t.below(`${where}: the image moved by the card's time less the ray's, px`, Math.abs(time - 0.5 * ray.time) * pace, 0.5)
              }
            }
          }
        }
      }
    }
    t.above(`spin ${spin}, the camera ${90 - degrees} degrees off the equator: rays reached their radius`, reached, 0)
  })

  // The step solves an image's light time (retardedEnds' imageKerr) and the way its light leaves (the stroke's
  // kerrLeaving) round the spin of its image's hole, which holeKerr hands from the bodies' table, the second hole's as
  // the main one's
  const kerrOfHole = readGlsl(cutFunction(stepText, 'holeKerr').text, CARD)
  law('Each hole\'s images are solved round its own spin: holeKerr of the step\'s text, handed the numbers of a pair\'s frame, the main hole at Spin 0.9 and the second at Own Spin 0.5 or 0.998 about axes of their own, and a camera turned off the scene\'s axes, gives each hole\'s own axis in the camera\'s frame within 1e-6 and its chi, as a card rounds it; none for a second hole that does not spin, and none at Gravity 0', t => {
    const { STEP_SLOTS, STEP_VECTOR_COUNT, fillStepNumbers } = m.field_step
    const yaw = 35 * DEGREE
    const pitch = 20 * DEGREE
    const rows = [
      [Math.cos(yaw), 0, -Math.sin(yaw)],
      [Math.sin(pitch) * Math.sin(yaw), Math.cos(pitch), Math.sin(pitch) * Math.cos(yaw)],
      [Math.cos(pitch) * Math.sin(yaw), -Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)]]
    const pose = rows.flatMap((row, k) => [...row, 10 * k - 7])
    const KEEP = 'vec4 main = holeKerr(false); vec4 second = holeKerr(true);'
    const GIVES = ['main.x', 'main.y', 'main.z', 'main.w', 'second.x', 'second.y', 'second.z', 'second.w']
    for (const own of [0, 0.5, 0.998]) {
      const step = frameOf(m, { blackHoleSpin: 0.9, spinTilt: 60, spinAxis: -25, companionSize: 0.5, companionOwnSpin: own, companionSpinTilt: 30, companionSpinAxis: 70 }).step
      const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
      fillStepNumbers(numbers, step, 0, 0)
      // Each hole's spin in the scene's axes (y down, z away), turned into the camera's frame
      const seen = spin => {
        const chi = Math.hypot(...spin)
        return chi > 0 ? [...rows.map(row => (row[0] * spin[0] + row[1] * spin[1] + row[2] * spin[2]) / chi), chi] : [0, 0, 0, 0]
      }
      const wanted = [
        seen([step.spinRight, -step.spinUp, -step.spinToward]),
        seen([step.companionSpinRight, -step.companionSpinUp, -step.companionSpinToward])]
      t.near(`Own Spin ${own}: the main hole's chi the frame holds`, wanted[0][3], 0.9, 1e-9)
      t.near(`Own Spin ${own}: the second hole's chi the frame holds`, wanted[1][3], own, 1e-9)
      const given = kerrOfHole({}, KEEP, GIVES, { u_step: numbers, u_pose: pose })
      for (const [k, hole] of [[0, 'the main hole'], [1, 'the second hole']]) {
        for (let i = 0; i < 3; i++) t.near(`Own Spin ${own}: ${hole}'s axis in the camera's frame, part ${'xyz'[i]}`, given[4 * k + i], wanted[k][i], 1e-6)
        t.near(`Own Spin ${own}: ${hole}'s chi`, given[4 * k + 3], wanted[k][3], 1e-6)
      }
      numbers[STEP_SLOTS.gravityStrength] = 0
      const still = kerrOfHole({}, KEEP, GIVES, { u_step: numbers, u_pose: pose })
      t.is(`Own Spin ${own}, Gravity 0: chi of both holes`, still[3] === 0 && still[7] === 0, true)
    }
  })

  // The lines' images (stars' traces, flows) leave along Kerr's ray round their own image's hole, that hole's own spin
  // (pieceImage's one choice a solve), as the field's stroke. A piece a shadow and a half off a hole, away from the other
  // and 3 r_s behind it, is read at its second image: that hole alone images it, so its move is that hole's
  const pieceKerr = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'pieceImage', ['kerrLeaving']).text, { ...CARD, uniforms: imageTable })
  const flowHoleKerr = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'flowHoleKerr').text, CARD)
  const starKerr = readGlsl(cutFunction(m.webgl_shaders.orbitFramedVertexShaderSource, 'starKerr').text, CARD)
  law('A line\'s image round either hole of a pair leaves along Kerr\'s ray round that hole\'s own spin, as the field\'s stroke takes it: pieceImage of the line programs, handed each hole\'s spin, hands a piece\'s end beside the main hole or the second the way kerrLeaving gives round that hole\'s spin from the still ray within 1e-5, the other\'s spin left unread; the stars hand each hole\'s row turned into the camera\'s frame (starKerr), a flow the spin its gas turns round about the hole it turns about and the other hole\'s own (flowHoleKerr), as a card rounds it', t => {
    const D = 30
    const radius = FOCAL * CRITICAL_IMPACT / D
    const holes = [[-200, 0, radius, D], [200, 0, radius, D]]
    const unit = v => v.map(c => c / Math.hypot(...v))
    const spins = [[...unit([0.3, -0.8, 0.5]), 0.9], [...unit([-0.6, 0.2, 0.77]), 0.998]]
    const NONE = [0, 0, 0, 0]
    const vec = v => `vec4(${v.map(c => c.toFixed(9)).join(', ')})`
    for (const [k, hole] of [[0, 'the main hole'], [1, 'the second hole']]) {
      const [cx, cy] = holes[k]
      const out = k === 0 ? -1 : 1
      const inputs = { ax: cx + out * 1.5 * radius, ay: 0.3 * radius, bx: cx + out * (1.5 * radius + 4), by: 0.3 * radius + 3, az: D + 3, bz: D + 3.5, ez: FOCAL }
      const call = (main, second) => `pieceImage(vec2(ax, ay), vec2(bx, by), vec2(az, bz), 1.0, true, 1.0, ${vec(holes[0])}, ${vec(holes[1])}, vec3(0.0, 0.0, ez), vec4(0.0), ${vec(main)}, ${vec(second)}, vec4(0.0), moved, shape, ray, maps)`
      const run = `vec4 moved; vec4 shape; vec4 ray; vec4 maps; float lit = ${call(NONE, NONE)}; vec3 still = ray.xyz; vec2 to = vec2(bx, by) + moved.zw;
        ${call(spins[0], spins[1])}; vec3 both = ray.xyz;
        ${call(k === 0 ? NONE : spins[0], k === 0 ? spins[1] : NONE)}; vec3 otherOnly = ray.xyz;
        vec3 wanted = kerrLeaving(vec2(bx, by), bz, to, ${vec(holes[k])}, vec3(0.0, 0.0, ez), ${vec(spins[k])}, still);`
      const [lit, ...given] = pieceKerr(inputs, run, ['lit', 'both.x', 'both.y', 'both.z', 'wanted.x', 'wanted.y', 'wanted.z', 'otherOnly.x', 'otherOnly.y', 'otherOnly.z', 'still.x', 'still.y', 'still.z'])
      const [both, wanted, otherOnly, still] = [given.slice(0, 3), given.slice(3, 6), given.slice(6, 9), given.slice(9, 12)]
      t.above(`a piece beside ${hole}: its second image is drawn`, lit, 0)
      t.above(`a piece beside ${hole}: Kerr's ray parts from the still one by`, Math.hypot(...wanted.map((w, i) => w - still[i])), 1e-3)
      for (let i = 0; i < 3; i++) {
        t.near(`a piece beside ${hole}: its way round that hole's spin, part ${'xyz'[i]}`, both[i], wanted[i], 1e-5)
        t.near(`a piece beside ${hole}: with that hole still and the other spinning, the still way, part ${'xyz'[i]}`, otherOnly[i], still[i], 1e-5)
      }
    }
    const turn = [[0.8, 0, -0.6], [0.36, 0.8, 0.48], [0.48, -0.6, 0.64]]
    const rows = { u_turnX: [...turn.map(row => row[0]), FOCAL], u_turnY: [...turn.map(row => row[1]), D], u_turnZ: turn.map(row => row[2]) }
    const sceneAxes = [unit([0.1, 0.9, -0.2]), unit([-0.7, 0.1, 0.4])]
    const starGiven = starKerr({}, 'vec4 main = starKerr(false); vec4 second = starKerr(true);', ['main.x', 'main.y', 'main.z', 'main.w', 'second.x', 'second.y', 'second.z', 'second.w'],
      { ...rows, u_starSpin: [...sceneAxes[0], 0.9], u_starSecond: [...sceneAxes[1], 0.998] })
    for (const [k, hole] of [[0, 'the main hole'], [1, 'the second hole']]) {
      const seen = turn.map(row => row[0] * sceneAxes[k][0] + row[1] * sceneAxes[k][1] + row[2] * sceneAxes[k][2])
      for (let i = 0; i < 3; i++) t.near(`the stars: ${hole}'s axis in the camera's frame, part ${'xyz'[i]}`, starGiven[4 * k + i], seen[i], 1e-6)
      t.near(`the stars: ${hole}'s chi`, starGiven[4 * k + 3], k === 0 ? 0.9 : 0.998, 1e-6)
    }
    const starNone = starKerr({}, 'vec4 second = starKerr(true);', ['second.w'], { ...rows, u_starSpin: [...sceneAxes[0], 0.9], u_starSecond: [0, 0, 0, 0] })
    t.is('the stars: no second hole\'s spin, none', starNone[0], 0)
    for (const second of [0, 1]) {
      const flow = { u_orbit: [0.7, 3, 0, second], u_path: [1, 2, 0.1, 1], u_sideMainSpin: spins[0], u_sideSecondSpin: spins[1] }
      const [a, b, gas] = ['flowHoleKerr(0, x, y)', 'flowHoleKerr(1, x, y)', 'flowKerrWay(x, y)'].map(asked => flowHoleKerr({}, `vec3 x = vec3(1.0, 0.0, 0.0); vec3 y = vec3(0.0, 1.0, 0.0); vec4 k = ${asked};`, ['k.x', 'k.y', 'k.z', 'k.w'], flow))
      const turnsAbout = second ? [b, a] : [a, b]
      const said = `a flow turning about ${second ? 'the second hole' : 'the main hole'}`
      t.is(`${said}: round it, the spin its gas turns round`, turnsAbout[0].join(), gas.join())
      t.is(`${said}: which is about the flow's own axis at its spin`, Math.abs(gas[2]) === 1 && gas[3] === Math.fround(0.7), true)
      const own = spins[second ? 0 : 1]
      for (let i = 0; i < 4; i++) t.near(`${said}: round the other, that hole's own spin, part ${'xyzw'[i]}`, turnsAbout[1][i], own[i], 1e-6)
    }
  })

  // mapDelay (line_shaders.ts, seenEnd's time on the map) draws each crossing's flows where they stood when that
  // crossing's light left them: a time in r_s / c, which world.light times the flow's life turns into the lives the map
  // is drawn back by. Near the photon sphere the second image lags by b_c pi = 16 GM / c^3, its ray going half round
  // the sphere more. The third crossing (2 pi + psi) is not held: lightTimeTo's halving of the camera's angle finds no
  // single ray that winds so far
  const mapRun = readGlsl(cutFunction(m.webgl_shaders.flowCutVertexShaderSource, 'mapDelay').text, { ...CARD, uniforms: timeTables })
  law('A clump of a traced flow is drawn on each crossing\'s map where it stood when that crossing\'s light left it: seen edge on from the default camera (Size 8%, 28.9 r_s off) beside the hole, 1.6 to 6 r_s out, the second image\'s light lags the primary\'s by what the rays followed directly give, to 1% of the lag, and 1.6 r_s out, where the second\'s ray goes half round the photon sphere more, by 16 GM / c^3 within 10%, in the scene\'s own light', t => {
    const D = DEFAULT_CAMERA
    // Edge on: the flow's x the camera's right, its y ahead, its plane's normal up the picture; a texel 1 r_s, light 1
    // r_s a life, so lives are r_s / c
    const rows = {
      u_delay: [1, 0, 0, D], u_mapX: [1, 0, 0, 1], u_mapY: [0, 0, 1, 0], u_mapZ: [0, -1, 0],
      u_orbit: [0, 1.5, 0, 0], u_path: [1, 1, 0, 1]
    }
    for (const r of [1.6, 2, 3, 6]) {
      const lags = []
      for (const order of [0, 1]) {
        const sweep = order ? 1.5 * Math.PI : 0.5 * Math.PI
        const followed = lightTimeTo(1 / D, 1 / r, sweep)
        const [time] = mapRun({ x: r, order }, 'float time = mapDelay(vec3(x, 0.0, 0.0), order);', ['time'], rows)
        lags.push({ card: time, direct: followed.time })
      }
      const card = lags[1].card - lags[0].card
      const direct = lags[1].direct - lags[0].direct
      t.within(`a clump ${r} r_s out beside the hole: the second image's lag behind the primary on the card, r_s / c`, card, direct, 0.01)
      if (r === 1.6) t.within('a clump 1.6 r_s out: the second image\'s lag by the rays followed directly, against 16 GM / c^3 (8 r_s / c)', direct, 8, 0.1)
    }
  })

  // Each field image is drawn at the place on its world line where the light seen now left it (step_retarded.ts):
  // rounds of t_e = t - T(x(t_e)) on the line the step writes from the frame's two places (worldLine: the chord,
  // Schwarzschild's pull and its rate, the past to third order), T the light time's table along the image's ray
  // (lightDelay), as a card rounds it. Against the body's path followed exactly, the light followed directly
  // (lightTimeTo) and the image where the finely followed rays show it. Delays here and on the card are less the
  // camera's distance, which all share
  const retardedText = cutFunction(m.webgl_shaders.BEHIND_GLSL + LIGHT_TIME_GLSL + m.step_retarded.RETARDED_GLSL, 'retardedDelay', ['worldLine', 'linePlace', 'lineReach', 'delaySlope']).text
  const retardedRun = readGlsl(retardedText, { ...CARD, uniforms: timeTables })
  // A frame's step of one image: the world line through (x, z), where it ends, and (wx, wz) a span before; the camera
  // at the origin looking down z at the hole D off; kept = the delay and b the frame before left ([0, 0]: a newborn's).
  // Returns the end's delay (s), the stroke's frames along the line (slope), the ends' x and z, and what it keeps
  const retardedFrame = ({ x, z, wx, wz }, span, D, focal, other, kept) => {
    const [s, slope, ex, ez, sx, sz, kx, kb] = retardedRun({ x, z, wx, wz, span, D, hz: focal * CRITICAL_IMPACT / D, focal, other: other ? 1 : 0, kx: kept[0], kb: kept[1] },
      'vec3 speed; vec3 pull; vec3 rate; vec3 at = vec3(x, 0.0, z); worldLine(vec3(wx, 0.0, wz), at, span, vec3(0.0), vec3(0.0, 0.0, D), vec3(0.0), vec2(1.0, 0.0), vec2(1.0e9), 1.0, speed, pull, rate); ' +
      'vec2 kept = vec2(kx, kb); vec3 placeFrom; vec3 placeTo; vec2 delay = retardedDelay(at, speed, pull, rate, vec4(0.0, 0.0, hz, D), vec3(0.0, 0.0, focal), 1.0, D, span, other > 0.5, kept, false, -1.0, placeFrom, placeTo); ' +
      'vec3 end = linePlace(at, speed, pull, rate, delay.x); vec3 start = linePlace(at, speed, pull, rate, delay.y);',
      ['delay.x', '(delay.y - delay.x) / span', 'end.x', 'end.z', 'start.x', 'start.z', 'kept.x', 'kept.y'])
    return { s, slope, ex, ez, sx, sz, kept: [kx, kb] }
  }
  const retardedHolds = (t, speeds, bodies) => {
    const D = DEFAULT_CAMERA
    const focal = 960
    const { placeOf } = imagesFrom(D, focal)
    // A 60 Hz frame in r_s / c: the scene's light (s_light) crosses the default hole's shadow, 0.08 of the height, in
    // 1.2 s
    const span = (1 / 60) * (CRITICAL_IMPACT * 1.2) / 0.08 / 1
    t.within('a frame, r_s / c, as F43\'s size takes it', span, 0.65, 0.01)
    // A case's at(t) is its place (x, w) t r_s / c after now: x off the sight through the hole's centre, w along it
    // toward the camera from the hole's plane.
    // geodesic: through (x, w) at (vx, vw) per far time, in its plane through the hole, from energy and angular
    // momentum per mass, stepped in its own time (r'' = -1 / (2 r^2) + L^2 / r^3 - 3 L^2 / (2 r^4), phi' = L / r^2, t'
    // = E / (1 - 1 / r)) to the far time asked, between two steps' ends
    const geodesic = (x, w, vx, vw) => {
      const r0 = Math.hypot(x, w)
      const radial = (x * vx + w * vw) / r0
      const turn = (w * vx - x * vw) / (r0 * r0)
      const f0 = 1 - 1 / r0
      const gamma = 1 / Math.sqrt(f0 - radial * radial / f0 - r0 * r0 * turn * turn)
      const energy = f0 * gamma
      const momentum = r0 * r0 * turn * gamma
      const rate = ([r, pr]) => [pr, -0.5 / (r * r) + momentum * momentum / r ** 3 - 1.5 * momentum * momentum / r ** 4, momentum / (r * r), energy / (1 - 1 / r)]
      return s => {
        let state = [r0, radial * gamma, Math.atan2(x, w), 0]
        const back = s < 0 ? -1 : 1
        for (let i = 0; i < 1e6 && back * state[3] < back * s; i++) {
          const h = back * 0.02 * Math.min(1, state[0] / 10) * Math.sqrt(state[0])
          const k1 = rate(state)
          const k2 = rate(state.map((v, j) => v + 0.5 * h * k1[j]))
          const k3 = rate(state.map((v, j) => v + 0.5 * h * k2[j]))
          const k4 = rate(state.map((v, j) => v + h * k3[j]))
          const next = state.map((v, j) => v + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]))
          if (back * next[3] >= back * s) {
            const share = (s - state[3]) / (next[3] - state[3])
            state = state.map((v, j) => v + share * (next[j] - v))
            break
          }
          state = next
        }
        return [state[0] * Math.sin(state[2]), state[0] * Math.cos(state[2])]
      }
    }
    const cases = []
    for (const speed of speeds) {
      const v = speed / Math.hypot(1, speed)
      for (const depth of [0.25, 0.5, 1, 2, 5000 / 1500]) {
        for (const tan of [0.1, 0.5, 1]) {
          const away = depth * D
          // Within 4 r_s the past to third order stops holding
          if (Math.hypot(away * tan, D - away) < 4) continue
          cases.push({ what: `a particle at Base Speed ${speed} c, ${depth.toFixed(2)} of the hole's depth from the camera, ${tan} of its depth off the sight`, at: geodesic(away * tan, D - away, 0, v) })
        }
      }
    }
    // A fall from rest far away, by the far clock
    const fallAt = (r0, s) => {
      const rate = r => -(1 - 1 / r) * Math.sqrt(1 / r)
      const n = Math.max(1, Math.ceil(Math.abs(s) / 1e-3))
      const h = s / n
      let r = r0
      for (let i = 0; i < n; i++) {
        const k1 = rate(r)
        const k2 = rate(r + 0.5 * h * k1)
        const k3 = rate(r + 0.5 * h * k2)
        const k4 = rate(r + h * k3)
        r += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
      }
      return r
    }
    for (const r of bodies ? [5, 6, 12] : []) {
      for (const degrees of [45, 90, 135]) {
        const psi = degrees * DEGREE
        cases.push({ what: `a particle falling from rest far away, ${r} r_s from the hole, ${degrees} degrees round it`, at: s => { const now = fallAt(r, s); return [now * Math.sin(psi), now * Math.cos(psi)] } })
      }
    }
    for (const r of bodies ? [6, 10, 20] : []) {
      for (const degrees of [45, 90, 135]) {
        const psi = degrees * DEGREE
        const turn = Math.sqrt(0.5 / r ** 3)
        cases.push({ what: `a particle on a circle of ${r} r_s in the plane of the sight, ${degrees} degrees round it`, at: s => [r * Math.sin(psi + turn * s), r * Math.cos(psi + turn * s)] })
      }
    }
    // Where an image of a place is seen, px along the picture's x from the hole's centre: the primary on the
    // place's side, the second on the other
    const seen = ([x, w], other) => {
      const r = Math.hypot(x, w)
      const psi = Math.abs(Math.atan2(x, w))
      const side = x < 0 ? -1 : 1
      return other ? -side * placeOf(r, 2 * Math.PI - psi) : side * placeOf(r, psi)
    }
    // The light time from a place to the camera along an image's ray, less the camera's distance
    const delayOf = ([x, w], other) => {
      const psi = Math.abs(Math.atan2(x, w))
      return lightTimeTo(1 / D, 1 / Math.hypot(x, w), other ? 2 * Math.PI - psi : psi).time - D
    }
    // How long before now the light that arrives "late" after now left the body, by a secant
    const leftAt = (at, other, late) => {
      let s0 = 0
      let g0 = delayOf(at(0), other) - late
      let s1 = g0
      let g1 = delayOf(at(-s1), other) - late - s1
      for (let i = 0; i < 30 && Math.abs(g1) > 1e-9; i++) {
        const next = s1 - g1 * (s1 - s0) / (g1 - (g0 - s0))
        s0 = s1
        g0 = g1 + s1
        s1 = next
        g1 = delayOf(at(-s1), other) - late - s1
      }
      return s1
    }
    let widest = 0
    // The frame's two places k frames before now, in the card's frame (z from the camera)
    const placesOf = (at, k) => {
      const [x, w] = at(-k * span)
      const [wx, ww] = at(-(k + 1) * span)
      return { x, z: D - w, wx, wz: D - ww }
    }
    for (const { what, at } of cases) {
      for (const other of [false, true]) {
        const image = other ? 'its second image' : 'its primary image'
        const endAt = at(-leftAt(at, other, 0))
        const startAt = at(-leftAt(at, other, -span))
        // A newborn's frame, its solve unseeded; and the third frame of one, each seeded by the frame before's
        // delay and b (lightLeft)
        const newborn = retardedFrame(placesOf(at, 0), span, D, focal, other, [0, 0])
        let kept = [0, 0]
        for (const k of [2, 1]) kept = retardedFrame(placesOf(at, k), span, D, focal, other, kept).kept
        const third = retardedFrame(placesOf(at, 0), span, D, focal, other, kept)
        for (const [frame, { s, slope, ex, ez, sx, sz }] of [['a newborn\'s frame', newborn], ['its third frame', third]]) {
          // One that stood behind the camera when the light that arrives now left it is drawn by no frame
          if (D - endAt[1] < 1 || D - startAt[1] < 1) {
            t.below(`${what}, ${image}, ${frame}: behind the camera where its light left it, the card's end too (r_s before the camera)`, Number.isNaN(ez) ? -1 : ez, 1)
            continue
          }
          const endOff = Math.abs(seen([ex, D - ez], other) - seen(endAt, other))
          const startOff = Math.abs(seen([sx, D - sz], other) - seen(startAt, other))
          widest = Math.max(widest, endOff, startOff)
          t.below(`${what}, ${image}, ${frame} (its light ${s.toFixed(2)} r_s / c later than the camera's distance's): the end drawn from where its light left, px`, endOff, 0.5)
          t.below('and the start, a frame before, px', startOff, 0.5)
          t.within('the start\'s light a frame before the end\'s, in frames of the line: 1 over 1 less the delay\'s slope along it, which light\'s own bounds', slope, 1.25, 0.8)
        }
      }
    }
    t.above('the widest, px', widest, 0)
  }
  law('Every image of a field particle is drawn where the particle stood when its light left: from the default camera (Size 8%, 28.9 r_s off) the card\'s place on the line the step writes from the frame\'s two places, by the light time\'s table, is seen under half a pixel from where the light that arrives now left the body on its own path, at both images and both ends of a frame\'s stroke, for a particle at Base Speed 0.044 c from a quarter of the hole\'s depth to the field\'s far end, one falling from rest far away and one on a circle in the plane of the sight, all of them 4 r_s from the hole or farther', t => retardedHolds(t, [0.044], true))
  law('A camera moved by hand runs nothing on: moved in and out 15 hole radii, aside, round and with its head turned, the pivot shows the scene\'s own moment, a body at rest there its light\'s time 0, and one behind it the light\'s time between the two', t => {
    for (const [what, moved] of [
      ['at rest', {}], ['15 radii in', { cameraMoveIn: 15 }], ['15 radii out', { cameraMoveIn: -15 }], ['turned half round, 12 aside', { cameraYaw: 174, cameraPitch: -125, cameraMoveRight: 12 }],
      ['its head turned', { cameraLookYaw: 30, cameraMoveIn: -5 }]
    ]) {
      const { step } = frameOf(m, { cameraFloat: 0, blackHoleFollowing: false, blackHoleDepth: 83, ...moved })
      const pose = new Float64Array(12)
      m.camera_pose.cameraPose(step.cameraYaw, step.cameraPitch, step.cameraRoll, step.cameraLookYaw, step.cameraLookPitch, step.cameraMoveRight, step.cameraMoveUp, step.cameraMoveIn, step.holeDepth, pose)
      const unit = step.holeDepth / step.focal
      for (const [body, behind] of [['a body at the pivot', 0], ['one half the depth behind it', 0.5 * step.focal]]) {
        const at = [0, 1, 2].map(row => pose[9 + row] / unit + pose[3 * row + 2] * behind)
        const late = (Math.hypot(...at) - Math.hypot(pose[9], pose[10], pose[11]) / unit) / step.light
        const [delay] = retardedRun({ x: at[0], y: at[1], z: at[2], focal: step.focal, light: step.light, shared: step.pivotAway / step.light },
          'vec2 kept = vec2(0.0); vec3 placeFrom; vec3 placeTo; vec2 delay = retardedDelay(vec3(x, y, z), vec3(0.0), vec3(0.0), vec3(0.0), vec4(0.0), vec3(0.0, 0.0, focal), light, shared, 1.0, false, kept, false, -1.0, placeFrom, placeTo);',
          ['delay.x'])
        t.near(`${what}: ${body}, how long ago the light that shows it left, 60 Hz frames`, delay, late, 0.001)
      }
    }
  })

  // The past to third order holds over a short past only: at Base Speed 0.3 a particle a quarter of the hole's depth
  // from the camera is drawn where it will stand some 21 r_s / c on, and the line's fourth order leaves it 24 px off at
  // the frame's side
  law('Every image\'s delay along the step\'s world line is a time the body\'s own light can take: from the default camera (Size 8%, 28.9 r_s off), for a particle at Base Speed 0.044 and 0.3 c in any direction from beside the camera to the field\'s far end and across its side, one falling from rest and one on a circle from 1.5 r_s out, at both images, the card\'s two delays are numbers within the line\'s reach, a frame\'s stroke spans no more frames than light\'s bound by the body\'s speed lets it, and the light\'s time from behind the camera is the time of its ray', t => {
    const D = DEFAULT_CAMERA
    const focal = 960
    const span = (1 / 60) * (CRITICAL_IMPACT * 1.2) / 0.08
    const delayText = cutFunction(m.webgl_shaders.BEHIND_GLSL + LIGHT_TIME_GLSL + m.step_retarded.RETARDED_GLSL, 'lightDelay', []).text
    const delayRun = readGlsl(delayText, { ...CARD, uniforms: timeTables })
    for (const [z, x] of [[-0.5, 0.1], [-0.5, 1], [-2, 0.3], [-2, 3], [-7, 1], [-7, 6], [-15, 3], [-0.01, 3], [0.01, 3]]) {
      const [d] = delayRun({ x, z, D, hz: focal * CRITICAL_IMPACT / D, focal }, 'float seed = 0.0; float d = lightDelay(vec3(x, 0.0, z), vec4(0.0, 0.0, hz, D), vec3(0.0, 0.0, focal), 1.0, false, seed);', ['d'])
      const r = Math.hypot(x, z - D)
      const exact = lightTimeTo(1 / D, 1 / r, Math.abs(Math.atan2(x, D - z))).time
      t.within(`a place ${-z} r_s behind the camera's side, ${x} r_s across: its primary light's time, r_s / c`, d, exact, 0.005)
    }
    // A frame at (x, z) moving at (vx, vz), seeded by "kept" (lightLeft; [0, 0] a newborn's)
    const run = (x, z, vx, vz, other, kept) => retardedRun({ x, z, wx: x - vx * span, wz: z - vz * span, span, D, hz: focal * CRITICAL_IMPACT / D, focal, other: other ? 1 : 0, kx: kept[0], kb: kept[1] },
      'vec3 speed; vec3 pull; vec3 rate; vec3 at = vec3(x, 0.0, z); worldLine(vec3(wx, 0.0, wz), at, span, vec3(0.0), vec3(0.0, 0.0, D), vec3(0.0), vec2(1.0, 0.0), vec2(1.0e9), 1.0, speed, pull, rate); ' +
      'vec2 kept = vec2(kx, kb); vec3 placeFrom; vec3 placeTo; vec2 delay = retardedDelay(at, speed, pull, rate, vec4(0.0, 0.0, hz, D), vec3(0.0, 0.0, focal), 1.0, D, span, other > 0.5, kept, false, -1.0, placeFrom, placeTo); ' +
      'float reach = lineReach(speed, pull, rate, 1.0); float most = 0.0; for (int i = 0; i <= 8; i++) { float s = mix(min(0.0, delay.x), max(delay.x, delay.y), float(i) / 8.0); most = max(most, delaySlope(at, speed, pull, rate, s, vec4(0.0, 0.0, hz, D), vec3(0.0, 0.0, focal), 1.0)); }',
      ['delay.x', 'delay.y', 'reach', 'most', 'kept.x', 'kept.y'])
    let cases = 0
    let worst = { what: 'none', over: 0 }
    const check = (what, x, z, vx, vz) => {
      for (const other of [false, true]) {
        // A newborn's frame, and one seeded by a newborn's a span before on the straight line
        const newborn = run(x, z, vx, vz, other, [0, 0])
        const before = run(x - vx * span, z - vz * span, vx, vz, other, [0, 0])
        const seeded = run(x, z, vx, vz, other, before.slice(4, 6))
        for (const [frame, [end, start, reach, most]] of [['a newborn\'s frame', newborn], ['seeded by the frame before', seeded]]) {
          cases++
          const image = `${what}, ${other ? 'its second image' : 'its primary image'}, ${frame}`
          if (!Number.isFinite(end) || !Number.isFinite(start) || Math.abs(end) > reach + 1e-3 || start - end > span / (1 - most) * 1.01 || start - end < span / (1 + most) * 0.99) {
            t.below(`${image}: its delays ${end} and ${start} r_s / c, the line's reach ${reach.toFixed(2)}, a frame's stroke over light's bound`, 1, 0)
          }
          worst = Math.max(worst.over, (start - end) / span) > worst.over ? { what: image, over: (start - end) / span } : worst
        }
      }
    }
    for (const speed of [0.044, 0.3]) {
      const v = speed / Math.hypot(1, speed)
      for (const depth of [-0.3, -0.05, 0.003, 0.01, 0.03, 0.06, 0.1, 0.25, 0.5, 0.8, 0.95, 1.05, 1.5, 2, 3.3]) {
        for (const tan of [0.002, 0.05, 0.2, 0.5, 1, 2.5, 8]) {
          for (const [dx, dz] of [[0, -1], [0, 1], [1, 0], [-1, 0], [-0.6, -0.8], [0.6, 0.8]]) {
            const z = depth * D
            const x = Math.abs(z) * tan + (depth < 0 ? 0.5 : 0)
            if (Math.hypot(x, z - D) < 1.5) continue
            check(`a particle at Base Speed ${speed} c going (${dx}, ${dz}), ${depth} of the hole's depth from the camera, ${tan} of it across`, x, z, dx * v, dz * v)
          }
        }
      }
    }
    for (const r of [1.5, 2, 3, 4, 6, 10]) {
      for (let degrees = 10; degrees < 360; degrees += 20) {
        const psi = degrees * DEGREE
        const x = r * Math.sin(psi)
        const z = D - r * Math.cos(psi)
        const turn = Math.sqrt(0.5 / r ** 3)
        const fall = (1 - 1 / r) / Math.sqrt(r)
        check(`a particle on a circle of ${r} r_s, ${degrees} degrees round`, x, z, r * turn * Math.cos(psi), r * turn * Math.sin(psi))
        check(`a particle falling from rest far away, ${r} r_s out, ${degrees} degrees round`, x, z, -Math.sin(psi) * fall, Math.cos(psi) * fall)
      }
    }
    t.above('places held', cases, 4000)
    t.above(`the longest stroke, in frames of the line (${worst.what})`, worst.over, 0)
  })
  // The targets copyTarget makes are read by no shader, so they go on the unit kept for making (TEXTURE_UNITS). The
  // clock's table holds the Sheet Marks' below it
  law('Each texture stays on its unit: the targets copyTarget makes, the scene\'s copy of itself and the trails\' brightest light\'s, are made on the unit kept for making them, and the light time\'s table, the title, the lines\' table, the echo\'s coarse grid, the clock\'s and the marks\' table and the photons\' tables stay bound on their own units, so every step and draw after them reads its own', t => {
    const units = { bound: new Map(), made: [] }
    const { scene, input } = sceneOf(m, {}, { units })
    const { TEXTURE_UNITS } = m.texture_units
    const kept = ['lightTime', 'title', 'lineTable', 'echoGrid', 'clockTable', 'photons'].map(name => [name, TEXTURE_UNITS[name], units.bound.get(TEXTURE_UNITS[name])])
    for (const [name, , texture] of kept) t.is(`a texture bound on the ${name} unit once the renderer is made`, texture !== undefined && texture !== null, true)
    scene.advance(1 / 60, input)
    const madeBefore = units.made.filter(at => at === TEXTURE_UNITS.make).length
    scene.save()
    scene.brightest()
    scene.advance(1 / 60, input)
    scene.save()
    t.above('the textures made on the unit kept for making by the copy, its ring\'s and its layers\', and the brightest light\'s target', units.made.filter(at => at === TEXTURE_UNITS.make).length - madeBefore, 2)
    for (const [name, unit, texture] of kept) t.is(`the texture the ${name} unit holds after them, its own`, units.bound.get(unit) === texture, true)
  })
  // Each texture is bound as it is made, the bloom's when the view's size changes, which the first frame that blooms
  // sizes; after it the bloom's passes point their one texture at the level each reads, a texture parameter
  law('No frame binds a texture to a unit: with the bloom on and the sheet\'s lines, beams and photons asked for, the frames after the first bind none, the bloom\'s passes setting its texture\'s levels instead', t => {
    const units = { bound: new Map(), made: [] }
    const calls = []
    const { scene, input } = sceneOf(m, { bloom: 1, lightPath: 1, spinAxisLine: 1, dragRings: 1, gridBeams: 1, gridFront: 1, gridFrontPhotons: 1 }, { units, calls })
    for (let frame = 0; frame < 2; frame++) scene.advance(1 / 60, input)
    calls.length = 0
    for (let frame = 0; frame < 4; frame++) scene.advance(1 / 60, input)
    t.is('the textures four frames bind to a unit', calls.filter(([name]) => name === 'bindTexture').length, 0)
    t.above('the texture parameters they set, the bloom\'s levels its passes read', calls.filter(([name]) => name === 'texParameteri').length, 0)
  })
  waiting('F43', 'Every image of a field particle is drawn where the particle stood when its light left, at Base Speed 0.3 c too: from the default camera the card\'s place on the step\'s world line is seen under half a pixel from where the light that arrives now left the body on its own path, at both images and both ends of a frame\'s stroke, from a quarter of the hole\'s depth to the field\'s far end, 4 r_s from the hole or farther', t => retardedHolds(t, [0.3], false))

  // A piece of a line as the line programs draw it at an image (pieceImage of line_shaders.ts), between two places of
  // the picture, each `away` from the camera: where its two ends are drawn and, beside each, the map the line is
  // carried through there, where a step of a pixel along the picture's x is seen, and along its y
  const pieceText = cutFunction(m.webgl_shaders.flowVertexShaderSource, 'pieceImage').text
  const pieceRun = readGlsl(pieceText, { ...CARD, uniforms: imageTable })
  const shaderPiece = (D, from, to, other) => {
    const inputs = { ax: from.x, ay: from.y, az: from.away, bx: to.x, by: to.y, bz: to.away, hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL }
    const call = (own, moved, shape) => `pieceImage(vec2(ax, ay), vec2(bx, by), vec2(az, bz), ${own}, ${other}, 1.0, vec4(0.0, 0.0, hz, hw), vec4(0.0), vec3(0.0, 0.0, ez), vec4(0.0), vec4(0.0), vec4(0.0), vec4(0.0), ${moved}, ${shape}, ray, maps)`
    const run = `vec4 movedA = vec4(0.0); vec4 movedB = vec4(0.0); vec4 shapeA = vec4(0.0); vec4 shapeB = vec4(0.0); vec4 ray = vec4(0.0); vec4 maps = vec4(0.0); float litA = ${call('0.0', 'movedA', 'shapeA')}; float litB = ${call('1.0', 'movedB', 'shapeB')};`
    const [litA, litB, fromX, fromY, toX, toY, apart, ...maps] = pieceRun(inputs, run,
      ['litA', 'litB', 'ax + movedA.x', 'ay + movedA.y', 'bx + movedA.z', 'by + movedA.w', 'length(movedA - movedB)',
        'shapeA.x', 'shapeA.y', 'shapeA.z', 'shapeA.w', 'shapeB.x', 'shapeB.y', 'shapeB.z', 'shapeB.w'])
    // The two corners of a piece solve its ends alike (apart)
    return { lit: Math.min(litA, litB), from: [fromX, fromY], to: [toX, toY], apart, maps: [maps.slice(0, 4), maps.slice(4)] }
  }
  // The rays' map of the picture beside a place, in pieceImage's form: from a step outward along the line from the
  // centre (taken about the place itself, as the light's stretch is) and a step across it, which turns round the centre
  // with the image
  const directMap = (D, x, y, away, other) => {
    const offset = Math.hypot(x, y)
    const out = [x / offset, y / offset]
    const beside = [-out[1], out[0]]
    const here = directPlace(D, x, y, away, other)
    const beyond = directPlace(D, x + out[0] * ABOUT, y + out[1] * ABOUT, away, other)
    const before = directPlace(D, x - out[0] * ABOUT, y - out[1] * ABOUT, away, other)
    const radial = [(beyond[0] - before[0]) / (2 * ABOUT), (beyond[1] - before[1]) / (2 * ABOUT)]
    const turned = (here[0] * out[0] + here[1] * out[1]) / offset
    return [
      radial[0] * out[0] + turned * beside[0] * beside[0], radial[1] * out[0] + turned * beside[1] * beside[0],
      radial[0] * out[1] + turned * beside[0] * beside[1], radial[1] * out[1] + turned * beside[1] * beside[1]]
  }
  // Pieces of a line at points of the field above, each a tenth as long as it stands from the hole's centre on the
  // picture, 6 px at most, and a third as wide: along the line from the centre, across it, and of a circle round the
  // hole in the camera's plane, whose ends lie at two depths
  const PIECES = IMAGED.filter(({ D, r }) => [1.8, 4, 10.4, 52, 1000].includes(r) || D === 12).flatMap(({ D, r, degrees, x, z }) => {
    const offset = FOCAL * x / z
    const psi = degrees * DEGREE
    const length = Math.min(0.1 * offset, 6)
    // As far round the hole as is that long on the picture where the circle lies across the sight
    const round = psi + length / FOCAL * z / r
    const circled = { x: FOCAL * r * Math.sin(round) / (D - r * Math.cos(round)), y: 0, away: D - r * Math.cos(round) }
    const where = `${r} r_s from the hole, ${degrees} degrees round it, from ${D} r_s`
    return [
      { D, width: length / 3, where: `a piece along the line from the centre, ${where}`, from: { x: offset, y: 0, away: z }, to: { x: offset + length, y: 0, away: z } },
      { D, width: length / 3, where: `a piece across that line, ${where}`, from: { x: offset, y: -0.5 * length, away: z }, to: { x: offset, y: 0.5 * length, away: z } },
      { D, width: length / 3, where: `a piece of a circle round the hole, ${where}`, from: { x: offset, y: 0, away: z }, to: circled }
    ]
  })

  law('A line\'s piece is drawn at both its images where the rays followed directly show its ends, to 0.05% of their distance from the hole\'s centre, and carried there through their map beside each end, each of its numbers to 0.01', t => {
    for (const { D, width, where, from, to } of PIECES) {
      for (const other of [false, true]) {
        const drawn = shaderPiece(D, from, to, other)
        const image = other ? 'second image' : 'primary image'
        t.is(`${where}: its ${image} is drawn`, drawn.lit > 0, true)
        t.below('px between the moves its two corners solve', drawn.apart, 1e-3)
        t.within(`${image}: its first end's distance from the centre, px`, Math.hypot(...drawn.from), Math.hypot(...directPlace(D, from.x, from.y, from.away, other)), 5e-4)
        t.within('its last end\'s', Math.hypot(...drawn.to), Math.hypot(...directPlace(D, to.x, to.y, to.away, other)), 5e-4)
        const ends = [from, to]
        for (let end = 0; end < 2; end++) {
          const direct = directMap(D, ends[end].x, ends[end].y, ends[end].away, other)
          for (let i = 0; i < 4; i++) {
            t.near(`${image}, beside its ${end === 0 ? 'first' : 'last'} end: where a pixel's step along ${i < 2 ? 'x' : 'y'} is seen, its ${i % 2 === 0 ? 'x' : 'y'}`, drawn.maps[end][i], direct[i], 0.01)
          }
        }
      }
    }
  })

  // A piece of a line cut in slices where its image sweeps round the ring (pieceSlice of line_shaders.ts), its ends in
  // the camera's frame (r_s, z its depth). Hands back each drawn slice's ends on the picture, their depths and their
  // shares of the way along the path. The piece is given the slices its turn asks, as a flow's piece is wherever its
  // trail's spares reach (shareSlices, the law after)
  const sliceRun = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'pieceSlice').text, { ...CARD, uniforms: imageTable })
  const { MOST_SLICES, PIECE_SLICES, FLOW_SPARES, FLOW_SEGMENTS } = m.flows
  const shaderSlices = (D, start, end, other) => {
    const seen = point => [FOCAL * point[0] / point[2], FOCAL * point[1] / point[2]]
    const [ax, ay] = seen(start)
    const [bx, by] = seen(end)
    const inputs = { ax, ay, az: start[2], bx, by, bz: end[2], hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL }
    const slices = []
    for (let slice = 0; slice < MOST_SLICES; slice++) {
      const [drawn, fx, fy, tx, ty, fz, tz, sx, sy] = sliceRun({ ...inputs, slice },
        `vec2 from = vec2(ax, ay); vec2 to = vec2(bx, by); vec2 away = vec2(az, bz); vec2 share = vec2(0.0); bool drawn = pieceSlice(slice, -MOST_SLICES, ${other}, 1.0, vec4(0.0, 0.0, hz, hw), vec4(0.0), vec3(0.0, 0.0, ez), from, to, away, share);`,
        ['drawn ? 1.0 : 0.0', 'from.x', 'from.y', 'to.x', 'to.y', 'away.x', 'away.y', 'share.x', 'share.y'])
      if (drawn > 0) slices.push({ from: { x: fx, y: fy, away: fz }, to: { x: tx, y: ty, away: tz }, share: [sx, sy] })
    }
    return slices
  }
  // Pieces of a path behind the hole that pass beside the sight through its centre, as the far side of a disc seen from
  // just above its plane does (the Traced Disc preset's): `length` r_s long across the sight, `beside` r_s off it,
  // `behind` r_s behind the hole, the ends a tenth of the length apart in depth
  const SWEPT = [29, 12].flatMap(D => [[0.05, 1, 3], [0.3, 1, 3], [0.3, 2, 1.5], [1, 1, 3], [0.2, 0.6, 10]].map(([beside, length, behind]) => ({
    D, where: `a piece ${length} r_s long ${beside} r_s beside the sight through the hole's centre, ${behind} r_s behind the hole, from ${D} r_s`,
    start: [-0.5 * length, beside, D + behind - 0.05 * length], end: [0.5 * length, beside, D + behind + 0.05 * length]
  })))

  law('A piece of a line whose image the rays sweep round a hole\'s ring is drawn in slices along its path, none dropped: each slice\'s ends are points of the path seen where the scene sees them, to a thousandth of a pixel and 1e-5 of their depth, the slices run from the piece\'s first end to its last and meet, they turn evenly round the hole\'s centre, each a twenty-fourth of a turn or less, and the image of every point of the path stands off the slices drawn by no more than 1.15 times what an arc of that turn round the centre stands off its chord at the primary image, 1.65 times at the second, and 0.05% of its distance from the centre (the second image\'s distance from the centre is least on the sight\'s line, so a slice across it bends up to 1.6 times that arc), at most 1.2% of that distance where four slices left 6.7%', t => {
    const SLICE_TURN = 2 * Math.PI / 24
    for (const { D, where, start, end } of SWEPT) {
      const pointAt = share => [0, 1, 2].map(i => start[i] + share * (end[i] - start[i]))
      const seen = point => [FOCAL * point[0] / point[2], FOCAL * point[1] / point[2]]
      const angle = ([x, y]) => Math.atan2(y, x)
      const whole = Math.abs(Math.atan2(...(([a, b]) => [a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]])([seen(start), seen(end)])))
      for (const other of [false, true]) {
        const image = other ? 'second image' : 'primary image'
        const slices = shaderSlices(D, start, end, other)
        t.is(`${where}, its ${image}: slices drawn, as many as hold a twenty-fourth of its ${(whole / DEGREE).toFixed(1)} degrees round the centre`, slices.length, Math.min(Math.max(Math.ceil(whole / SLICE_TURN), 1), MOST_SLICES))
        t.near('the first slice\'s first end, its share of the path', slices[0].share[0], 0, 0)
        t.near('the last slice\'s last end\'s', slices[slices.length - 1].share[1], 1, 0)
        const drawnPath = []
        slices.forEach((slice, i) => {
          for (const [end, share] of [[slice.from, slice.share[0]], [slice.to, slice.share[1]]]) {
            const point = pointAt(share)
            const [x, y] = seen(point)
            t.below(`slice ${i + 1}: px from an end to where the scene sees the path's point at its share`, Math.hypot(end.x - x, end.y - y), 1e-3)
            t.within('its depth over that point\'s', end.away, point[2], 1e-5)
          }
          if (i > 0) t.below(`px between slice ${i}'s last end and slice ${i + 1}'s first`, Math.hypot(slice.from.x - slices[i - 1].to.x, slice.from.y - slices[i - 1].to.y), 1e-3)
          const turn = Math.abs(angle([slice.to.x, slice.to.y]) - angle([slice.from.x, slice.from.y]))
          const turned = Math.min(turn, 2 * Math.PI - turn)
          t.near(`slice ${i + 1}: its turn round the centre, degrees, over the piece's even share`, turned / DEGREE, whole / slices.length / DEGREE, 0.01)
          const drawn = shaderPiece(D, slice.from, slice.to, other)
          t.is(`slice ${i + 1}: its ${image} is drawn`, drawn.lit > 0, true)
          drawnPath.push([drawn.from, drawn.to, turned])
        })
        // The path's points as the rays followed directly show them, against the slices drawn: each by the slice
        // nearest it, past what an arc of that slice's turn round the centre stands off its chord, and in all
        let worst = -Infinity
        let widest = 0
        let nearest = Infinity
        for (let k = 0; k <= 64; k++) {
          const [x, y] = seen(pointAt(k / 64))
          const place = directPlace(D, x, y, pointAt(k / 64)[2], other)
          const distance = Math.hypot(...place)
          let off = Infinity
          for (const [a, b, turned] of drawnPath) {
            const ab = [b[0] - a[0], b[1] - a[1]]
            const along = Math.min(Math.max(((place[0] - a[0]) * ab[0] + (place[1] - a[1]) * ab[1]) / (ab[0] ** 2 + ab[1] ** 2), 0), 1)
            const gap = Math.hypot(place[0] - a[0] - along * ab[0], place[1] - a[1] - along * ab[1])
            off = Math.min(off, gap / distance - (other ? 1.65 : 1.15) * (1 - Math.cos(0.5 * turned)))
            nearest = Math.min(nearest, gap / distance)
          }
          worst = Math.max(worst, off)
          widest = Math.max(widest, nearest)
          nearest = Infinity
        }
        t.below(`${image}: the most a point of the path's image stands off the slices drawn, past ${other ? 1.65 : 1.15} times what an arc of the slice's turn round the centre does, as a share of its distance from the centre`, worst, 5e-4)
        t.below(`${image}: the most a point of the path's image stands off the slices drawn, as a share of its distance from the centre`, widest, 0.012)
      }
    }
  })

  // A flow's trail hands its spare slices to its pieces whose image sweeps (shareSlices of line_shaders.ts): each
  // piece's turn round the centre in, its slices out
  const shareRun = readGlsl(cutFunction(m.webgl_shaders.flowLookupVertexShaderSource, 'shareSlices').text, CARD)
  const shared = (turns, given) => shareRun({ given, ...Object.fromEntries(turns.map((turn, p) => [`t${p}`, turn])) },
    `float turns[${FLOW_SEGMENTS}]; ${turns.map((_, p) => `turns[${p}] = t${p};`).join(' ')} float count[${FLOW_SEGMENTS}]; shareSlices(turns, given, count);`,
    turns.map((_, p) => `count[${p}]`))
  // Trails as a disc's far side draws them: degrees round the centre each piece sweeps
  const TRAILS = [
    [0, 0, 0, 0, 3, 170, 40, 0, 0, 0, 0, 0],
    [16, 20, 31, 46, 61, 61, 46, 31, 20, 16, 10, 5],
    [50, 120, 170, 120, 50, 20, 50, 120, 170, 120, 50, 20],
    [10, 12, 14, 9, 3, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
  ]
  // All a trail asks, some, a few, none
  const GIVEN = [FLOW_SEGMENTS * (MOST_SLICES - 1), 36, 8, 0]
  law(`A flow's trail hands the spare slices it is given to its pieces whose image sweeps: each piece is given at least one and at most what its turn asks (a slice a twenty-fourth of a turn at most), at least what a star's stretch is given (${PIECE_SLICES} at most) wherever the spares reach that for every piece, and what its turn asks wherever they reach that; no spare is given past them; and where they fall short a spare goes to the piece whose slices turn the most`, t => {
    const SLICE_TURN = 2 * Math.PI / 24
    for (const degrees of TRAILS) {
      for (const given of GIVEN) {
        const turns = degrees.map(d => d * DEGREE)
        const asked = turns.map(turn => Math.min(Math.max(Math.ceil(turn / SLICE_TURN - 1e-6), 1), MOST_SLICES))
        const star = asked.map(n => Math.min(n, PIECE_SLICES))
        const extra = list => list.reduce((sum, n) => sum + n - 1, 0)
        const count = shared(turns, given)
        const where = `a trail turning ${degrees.join(', ')} degrees a piece, given ${given}`
        t.below(`${where}: spares given, past the ${given}`, extra(count), given + 0.5)
        count.forEach((n, p) => {
          t.is(`piece ${p + 1}: a whole number of slices`, Number.isInteger(n), true)
          t.below(`piece ${p + 1}: slices past what its turn asks`, n, asked[p] + 0.5)
          t.below(`piece ${p + 1}: no slice`, 0.5, n)
          if (extra(star) <= given) t.below(`piece ${p + 1}: slices short of a star's stretch's, where the spares reach them all`, star[p], n + 0.5)
          if (extra(asked) <= given) t.is(`piece ${p + 1}: slices, where the spares reach every piece's ask`, n, asked[p])
        })
        if (extra(asked) > given) {
          t.is(`${where}: spares given, where the pieces ask more`, extra(count), given)
          // Each spare went to a piece whose slices then turned at least as much as any left-short piece's: the least a
          // slice turned, among the pieces handed one, before the last came, against the most a slice of a piece left
          // short turns
          const first = extra(star) <= given ? star : asked.map(() => 1)
          const cap = extra(star) <= given ? asked : star
          const handed = count.flatMap((n, p) => n > first[p] ? [turns[p] / (n - 1)] : [])
          const short = count.flatMap((n, p) => n < cap[p] ? [turns[p] / n] : [])
          if (handed.length > 0 && short.length > 0) t.below(`${where}: the most a slice of a piece left short turns, over the least a piece turned a slice when it was given its last`, Math.max(...short) / Math.min(...handed), 1 + 1e-6)
        }
      }
    }
  })

  // What each trail of a flow is given (givenTo of line_shaders.ts), from its asks summed up to and with it across the
  // flow, for flows that ask less than the spares they draw, as much, and more
  const givenRun = readGlsl(cutFunction(m.webgl_shaders.flowLookupVertexShaderSource, 'givenTo').text, CARD)
  law(`A flow's trails are given what they ask wherever the flow asks no more than its ${FLOW_SPARES} spares a particle at an image, and past that each its share: the spares given to the trails up to each one never fall as the trails go on, come to the flow's own at most, and each trail's within one of its ask times the flow's spares over what it asks in all`, t => {
    let seed = 7
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    for (const [count, mean] of [[1, 3], [40, 3], [400, 6], [400, 12], [400, 40], [3000, 9]]) {
      const asks = Array.from({ length: count }, () => [Math.floor(random() * 2 * mean), Math.floor(random() * 2 * mean)].map(n => Math.min(n, 132)))
      const sums = [[0, 0]]
      for (const ask of asks) sums.push([sums.at(-1)[0] + ask[0], sums.at(-1)[1] + ask[1]])
      const total = sums.at(-1)
      const spares = count * FLOW_SPARES
      const where = `${count} trails asking ${mean} on average`
      let before = [0, 0]
      let worst = 0
      for (let i = 0; i < count; i++) {
        const [x, y, z, w] = givenRun({ sx: sums[i + 1][0], sy: sums[i + 1][1], ax: asks[i][0], ay: asks[i][1], tx: total[0], ty: total[1], spares },
          'vec4 given = givenTo(vec2(sx, sy), vec2(ax, ay), vec2(tx, ty), spares);', ['given.x', 'given.y', 'given.z', 'given.w'])
        const upTo = [x, y]
        const own = [z, w]
        for (const image of [0, 1]) {
          t.near(`${where}, trail ${i + 1}, image ${image + 1}: its own, the sum to it less the sum before it`, own[image], upTo[image] - before[image], 0)
          if (total[image] <= spares) t.near(`${where}, trail ${i + 1}, image ${image + 1}: given, where the flow asks no more than it draws`, own[image], asks[i][image], 0)
          worst = Math.max(worst, Math.abs(own[image] - asks[i][image] * Math.min(spares / total[image], 1)))
        }
        before = upTo
      }
      for (const image of [0, 1]) t.below(`${where}, image ${image + 1}: the spares given in all, past the flow's ${spares}`, before[image], spares + 0.5)
      t.below(`${where}: the most a trail's spares stand off its share of them`, worst, 1)
    }
  })

  // How long ago each image's light left each point of a flow's trail is solved once a frame, by the pass before its
  // draws (trailCuts), kept by transform feedback, laid into the lines' table as it stands
  // (flowLookupVertexShaderSource) and read by every corner (leftAt). Here each number the pass keeps is its own, laid
  // where the shaders' texts lay it and read back as a corner reads it
  const { CUT_TEXELS, LEFT_TEXELS, LEFT_FIRST, FLOW_LOOKUP_WIDTH, FLOW_LOOKUP_ROWS, FLOW_LOOKUP_HEIGHT, FLOW_CAPACITY } = m.flows
  law('A corner of a flow reads how long ago the light left its own point: for the first particle, the last of a row, the first of the next and the last a flow holds, each point of the trail at each image reads the number the pass before the draws solved for it, and no two points share one', t => {
    const flow = m.webgl_shaders.flowVertexShaderSource
    const cut = m.webgl_shaders.flowCutVertexShaderSource
    const lookup = m.webgl_shaders.flowLookupVertexShaderSource
    // The numbers in the order the pass hands them on, 1 more than each one's place in "kept", 0 for the asks
    const laid = new Map([...cut.matchAll(/(v_asks|v_left\d) = vec4\(((?:asks|kept).*)\);/g)].map(([, name, inside]) =>
      [name.slice(2), inside.split(', ').flatMap(part => part === 'asks' ? [0, 0] : [Number(/kept\[(\d+)\]/.exec(part)[1]) + 1])]))
    const order = /vec4\[\d+\]\((a_asks[^)]*)\)/.exec(lookup)[1].split(', ').map(name => laid.get(name.slice(2)))
    t.is('texels the light times are laid in', order.length, LEFT_TEXELS)
    const words = new Uint32Array(FLOW_LOOKUP_WIDTH * FLOW_LOOKUP_HEIGHT * 4)
    const floats = new Float32Array(words.buffer)
    const particles = [0, FLOW_LOOKUP_WIDTH - 1, FLOW_LOOKUP_WIDTH, FLOW_CAPACITY - 1]
    particles.forEach((particle, i) => order.forEach((texel, n) => {
      const row = Math.floor(particle / FLOW_LOOKUP_WIDTH) + (CUT_TEXELS + n) * FLOW_LOOKUP_ROWS
      texel.forEach((value, channel) => { floats[(row * FLOW_LOOKUP_WIDTH + particle % FLOW_LOOKUP_WIDTH) * 4 + channel] = value + 100 * i })
    }))
    const run = readGlsl(cutFunction(flow, 'leftAt').text, { ...CARD, uniforms: { u_flowLookup: glslTable(FLOW_LOOKUP_WIDTH, FLOW_LOOKUP_HEIGHT, words, { channels: 4, words: true }) } })
    particles.forEach((particle, i) => {
      const read = new Set()
      for (const image of [0, 1]) {
        for (let k = 0; k <= FLOW_SEGMENTS; k++) {
          const [left, place] = run({ particle, image, k }, 'float left = leftAt(int(particle), int(image), int(k)); float place = float(keptAt(int(image), int(k)));', ['left', 'place'])
          t.is(`particle ${particle + 1}, image ${image + 1}, point ${k}: the number read, against the one kept for it`, left, place + 1 + 100 * i)
          if (image === 0) t.below(`particle ${particle + 1}, point ${k}: the texel of the first image's, among those a flow drawn at one image lays`, Math.floor(place / 4), LEFT_FIRST - 0.5)
          read.add(left)
        }
      }
      t.is(`particle ${particle + 1}: numbers read`, read.size, 2 * (FLOW_SEGMENTS + 1))
    })
  })

  // The quad a piece is drawn in (pieceCorner of line_shaders.ts, in doubles): four corners, and what the fragment
  // shader is handed at each. Through a map that is the same everywhere the line's own capsule goes where the map puts
  // it
  const cornerRun = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'pieceCorner').text)
  const MAPS = [
    ['no map', [1, 0, 0, 1]],
    ['a stretch of 3 along x and a half along y', [3, 0, 0, 0.5]],
    ['a stretch of 2 and 0.7 turned 30 degrees', [2 * Math.cos(Math.PI / 6), 2 * Math.sin(Math.PI / 6), -0.7 * Math.sin(Math.PI / 6), 0.7 * Math.cos(Math.PI / 6)]],
    ['a shear', [1, 0, 0.8, 1]],
    ['a mirror that stretches and shears', [-1.3, 0.4, 0.2, 0.6]],
    ['a squeeze to a twentieth along y', [0.4, 0, 0, 0.05]]
  ]

  law('A piece of a line carried through a map that stretches, turns, shears or mirrors it is drawn over the map\'s picture of its own capsule: its edges and its round ends\' tips where the map puts them, to a millionth of a pixel, and its light the map\'s area times its own', t => {
    for (const [name, map] of MAPS) {
      const carried = ([x, y]) => [map[0] * x + map[2] * y, map[1] * x + map[3] * y]
      const area = Math.abs(map[0] * map[3] - map[2] * map[1])
      for (const [length, degrees, width] of [[40, 20, 4], [5, 110, 12], [0, 0, 6], [30, 75, 0.3]]) {
        const direction = [Math.cos(degrees * DEGREE), Math.sin(degrees * DEGREE)]
        const normal = [-direction[1], direction[0]]
        const ends = [[100, 50], [100 + length * direction[0], 50 + length * direction[1]]]
        const images = ends.map(carried)
        const inputs = { ax: images[0][0], ay: images[0][1], bx: images[1][0], by: images[1][1], width, sx: map[0], sy: map[1], sz: map[2], sw: map[3] }
        const corner = (toLast, side) => cornerRun({ ...inputs, ox: ends[1][0] - ends[0][0], oy: ends[1][1] - ends[0][1], toLast, side },
          'vec4 lie = vec4(0.0); float light = 0.0; vec2 corner = pieceCorner(vec2(ax, ay), vec2(bx, by), vec2(ox, oy), toLast, side, width, vec4(sx, sy, sz, sw), 0.0, lie, light);',
          ['corner.x', 'corner.y', 'lie.x', 'lie.y', 'lie.z', 'lie.w', 'light'])
        const seenLength = Math.hypot(images[1][0] - images[0][0], images[1][1] - images[0][1])
        const where = `${name}, a piece ${length} px long and ${width} wide`
        for (let end = 0; end < 2; end++) {
          const [left, right] = [corner(end, -1), corner(end, 1)]
          // The corners reach past the line's edge and its round end's tip by one share: the drawn half width over all
          // the quad reaches across
          const share = right[5] / right[4]
          const edge = [0, 1].map(i => images[end][i] + 0.5 * (right[i] - left[i]) * share)
          const tip = [0, 1].map(i => images[end][i] + (0.5 * (right[i] + left[i]) - images[end][i]) * share)
          const way = end === 0 ? -1 : 1
          const which = end === 0 ? 'first' : 'last'
          // Drawn no thinner than a pixel, nor its round end shorter than one: such a piece holds the line's light
          // alone, not the map's picture of it
          const whole = width * area / Math.hypot(...carried(direction)) >= 1 && width * Math.hypot(...carried(direction)) >= 1
          if (whole) {
            const edgeLaw = carried([ends[end][0] + 0.5 * width * normal[0], ends[end][1] + 0.5 * width * normal[1]])
            const tipLaw = carried([ends[end][0] + way * 0.5 * width * direction[0], ends[end][1] + way * 0.5 * width * direction[1]])
            t.below(`${where}: px from its edge beside its ${which} end to where the map puts it`, Math.hypot(edge[0] - edgeLaw[0], edge[1] - edgeLaw[1]), 1e-6)
            t.below(`from its ${which} round end's tip`, Math.hypot(tip[0] - tipLaw[0], tip[1] - tipLaw[1]), 1e-6)
          }
          // The light of a pixel times the area drawn: the body, and two round ends, each half an ellipse of the drawn
          // half width and the tip's reach, with the half pixel their edge is blurred over
          const half = right[5]
          const reach = Math.hypot(tip[0] - images[end][0], tip[1] - images[end][1])
          const drawnArea = seenLength * 2 * half + Math.PI * (half * half + 1 / 12) * reach / half
          t.within(`${where}: the light it lays by its ${which} end's corners, px^2 of its own light`, right[6] * drawnArea, area * (length * width + 0.25 * Math.PI * width * width), 1e-9)
          // What the fragment shader measures past the end is 0 at the end itself, the drawn half width at the tip
          t.within(`what the fragment shader is handed past its ${which} end at the tip, px`, -(end === 0 ? right[2] : right[3]) * share, half, 1e-9)
        }
      }
    }
  })

  // A line beside the sight through a hole's centre, drawn slice by slice (pieceSlice, pieceImage and pieceCorner of
  // line_shaders.ts): a stretch of a trace behind the hole as SWEPT's, its half width turning as far round the centre
  // where it passes nearest as a line still drawn as strips does (ROUND_FROM; a wider one is drawn in sectors, the law
  // after). Each slice's ends are carried through their maps from the slice's own way on the picture, its inner ends
  // joints
  const NEAR_SIGHT = [[29, 0.3, 1, 3], [29, 0.2, 0.6, 10], [29, 0.1, 1, 3], [12, 0.3, 1, 3], [12, 0.1, 1, 3]].map(([D, beside, length, behind]) => ({
    D, where: `a line ${length} r_s long ${beside} r_s beside the sight through the hole's centre, ${behind} r_s behind the hole, from ${D} r_s`,
    width: 2 * 0.999 * Math.sin(2 * Math.PI / 96) * FOCAL * beside / (D + behind),
    start: [-0.5 * length, beside, D + behind - 0.05 * length], end: [0.5 * length, beside, D + behind + 0.05 * length]
  }))
  law('A line passing behind a hole beside the sight through its centre is drawn as wide as its image is across its path, where the rays carry it round the ring: at every slice\'s ends, the band the rays followed directly make of the line\'s width there, to 2% of it or 0.05 px (one under a pixel by the light it is dimmed to), by both images, and a joint of two slices is round, reaching no farther past its end than the half width it is drawn with', t => {
    for (const { D, where, width, start, end } of NEAR_SIGHT) {
      const seen = point => [FOCAL * point[0] / point[2], FOCAL * point[1] / point[2]]
      const [ax, ay] = seen(start)
      const [bx, by] = seen(end)
      const own = [bx - ax, by - ay]
      const ownLength = Math.hypot(...own)
      const along = [own[0] / ownLength, own[1] / ownLength]
      const normal = [-along[1], along[0]]
      for (const other of [false, true]) {
        const image = other ? 'second image' : 'primary image'
        const slices = shaderSlices(D, start, end, other)
        slices.forEach((slice, i) => {
          const drawn = shaderPiece(D, slice.from, slice.to, other)
          const ends = [slice.from, slice.to]
          for (let e = 0; e < 2; e++) {
            const place = ends[e]
            const joint = (e === 1 ? slice.share[1] < 1 : slice.share[0] > 0) ? 1 : 0
            const map = drawn.maps[e]
            const corners = [-1, 1].map(side => cornerRun({
              ax: drawn.from[0], ay: drawn.from[1], bx: drawn.to[0], by: drawn.to[1], ox: slice.to.x - slice.from.x, oy: slice.to.y - slice.from.y,
              toLast: e, side, width, sx: map[0], sy: map[1], sz: map[2], sw: map[3], joint
            }, 'vec4 lie = vec4(0.0); float light = 0.0; vec2 corner = pieceCorner(vec2(ax, ay), vec2(bx, by), vec2(ox, oy), toLast, side, width, vec4(sx, sy, sz, sw), joint, lie, light);',
            ['corner.x', 'corner.y', 'lie.w', 'lie.z', 'light']))
            // A thinner image is drawn a pixel wide, its light the share of the pixel it covers, which a joint alone
            // holds (a line's own end adds its round end's light)
            const halfWidth = corners[0][2]
            if (halfWidth < 0.5 + 1e-9 && !joint) continue
            // The band by the rays followed directly: the line's two edges where the ray from the centre through the
            // end crosses them, each carried to its image on that ray, their gap taken across the image's own path
            // there
            const offset = Math.hypot(place.x, place.y)
            const out = [place.x / offset, place.y / offset]
            const reach = 0.5 * width / Math.abs(out[0] * normal[0] + out[1] * normal[1])
            const edge = sign => directPlace(D, place.x + sign * reach * out[0], place.y + sign * reach * out[1], place.away, other)
            const [inner, outer] = [edge(-1), edge(1)]
            const step = sign => directPlace(D, place.x + sign * ABOUT * along[0], place.y + sign * ABOUT * along[1], place.away, other)
            const [before, beyond] = [step(-1), step(1)]
            const path = [beyond[0] - before[0], beyond[1] - before[1]]
            const pathLength = Math.hypot(...path)
            const gap = [outer[0] - inner[0], outer[1] - inner[1]]
            const band = Math.abs(gap[0] * path[1] - gap[1] * path[0]) / pathLength
            const which = `${where}, its ${image}, slice ${i + 1} of ${slices.length}, its ${e === 0 ? 'first' : 'last'} end${joint ? ' (a joint)' : ''}`
            const drawnWidth = halfWidth < 0.5 + 1e-9 ? corners[0][4] : 2 * halfWidth
            t.near(`${which}: the width it is drawn with, px`, drawnWidth, band, Math.max(0.02 * band, 0.05))
            if (joint) {
              const endAt = e === 0 ? drawn.from : drawn.to
              const middle = [0.5 * (corners[0][0] + corners[1][0]), 0.5 * (corners[0][1] + corners[1][1])]
              t.below('how far its round end reaches past the end, over its drawn half width and the blur beside it', Math.hypot(middle[0] - endAt[0], middle[1] - endAt[1]) / Math.abs(corners[0][3]), 1 + 1e-6)
            }
          }
        })
      }
    }
  })

  // A line whose width the rays carry round a hole's ring, as the line programs draw it: the slices and sectors it asks
  // (roundCuts, roundSlice), each one's places solved (pieceImage), its quad's corners (roundCorner) and what a pixel
  // takes of the line there (roundCover of the line fragment shader)
  const roundText = cutFunction(m.webgl_shaders.flowVertexShaderSource, 'roundSlice', ['roundCuts', 'roundCorner', 'pieceImage']).text
  const roundRun = readGlsl(roundText, { ...CARD, uniforms: imageTable })
  const coverRun = readGlsl(cutFunction(m.webgl_shaders.lineFragmentShaderSource, 'roundCover').text, CARD)
  const HOLE_OF = 'vec4(0.0, 0.0, hz, hw), vec4(0.0), vec3(0.0, 0.0, ez)'
  const ENDS_OF = 'vec2 from = vec2(ax, ay); vec2 to = vec2(bx, by); vec2 away = vec2(az, bz); vec2 core; '
  const shaderSectors = (D, from, to, width, other, given = 0) => {
    const inputs = { ax: from.x, ay: from.y, az: from.away, bx: to.x, by: to.y, bz: to.away, hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL, width }
    const cuts = `${ENDS_OF} vec4 cuts = roundCuts(${other}, 1.0, ${HOLE_OF}, from, to, away, width, core);`
    const [lead, sectors, tail] = roundRun(inputs, cuts, ['cuts.x', 'cuts.y', 'cuts.z'])
    const slices = given || lead + sectors + tail
    const drawn = []
    for (let slice = 0; sectors > 0 && slice < slices; slice++) {
      const sides = [0, 1].map(toLast => roundRun({ ...inputs, slice, slices, toLast },
        `${cuts} vec2 share; vec4 sector; vec4 path; vec2 places; bool on = roundSlice(slice, slices, cuts, core, ${other}, 1.0, ${HOLE_OF}, width, from, to, away, share, sector, path, places);
        vec4 moved; vec4 shape; vec4 ray; vec4 maps; float lit = pieceImage(from, to, away, toLast, ${other}, 1.0, ${HOLE_OF}, vec4(0.0), vec4(0.0), vec4(0.0), sector, moved, shape, ray, maps);
        vec2 lieA = vec2(0.0); vec2 lieB = vec2(0.0); vec4 first = vec4(0.0); vec4 last = vec4(0.0); vec2 at = vec2(0.0);
        if (sector.w > 0.5) { at = roundCorner(vec2(0.0), sector, path, places, from, to, moved, maps, width, toLast, -1.0, lieA, first, last); at = roundCorner(vec2(0.0), sector, path, places, from, to, moved, maps, width, toLast, 1.0, lieB, first, last); }`,
        ['on ? lit : 0.0', 'sector.w', 'lieA.x', 'lieA.y', 'lieB.x', 'lieB.y', 'path.x', 'path.y', 'path.z', 'path.w', 'first.x', 'first.y', 'first.z', 'first.w', 'last.x', 'last.y', 'last.z', 'last.w', 'share.x', 'share.y',
          'from.x + moved.x', 'from.y + moved.y', 'to.x + moved.z', 'to.y + moved.w', 'shape.x', 'shape.y', 'shape.z', 'shape.w']))
      const [one, two] = sides
      if (one[1] < 0.5) {
        drawn.push({ lit: one[0], strip: true, share: one.slice(18, 20), ends: [one.slice(20, 22), one.slice(22, 24)] })
        continue
      }
      const held = Object.fromEntries(['px', 'py', 'pz', 'pw', 'fx', 'fy', 'fz', 'fw', 'lx', 'ly', 'lz', 'lw'].map((name, i) => [name, one[6 + i]]))
      drawn.push({ lit: one[0], alike: one.slice(6, 18).every((value, i) => Object.is(value, two[6 + i])), share: one.slice(18, 20), corners: [one.slice(2, 4), one.slice(4, 6), two.slice(4, 6), two.slice(2, 4)], held })
    }
    return { sectors, drawn }
  }
  // Corners in order round the quad, whichever way they go
  const holds = (corners, [x, y]) => {
    const sides = corners.map(([ax, ay], i) => {
      const [bx, by] = corners[(i + 1) % 4]
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    })
    return sides.every(side => side >= 0) || sides.every(side => side <= 0)
  }
  const covered = ({ drawn }, width, [x, y]) => drawn.reduce((most, one) => one.strip || !holds(one.corners, [x, y]) ? most : Math.max(most,
    coverRun({ x, y, reach: 0.5 * width, ...one.held }, 'float cover = roundCover(vec2(x, y), vec4(px, py, pz, pw), vec4(fx, fy, fz, fw), vec4(lx, ly, lz, lw), reach);', ['cover'])[0]), 0)
  // Lines at one depth past the sight through the hole's centre: `beside` half widths off it, `long` px, from `from` px
  // short of the place nearest it, as wide as stars are drawn, behind the hole and, for the second image alone, in
  // front of it
  const ROUND_LINES = [[29, 3, 12, 0, 20, -10], [29, 3, 12, 0.3, 6, -3], [29, 3, 12, 1.05, 6, 2], [29, 3, 12, 4, 40, -20], [29, 10, 6, 0.6, 3, 1], [12, 3, 20, 0, 60, -5],
    [12, 3, 20, 2.5, 90, -10], [29, 1.5, 4, 12, 120, -40], [29, -4, 16, 0.4, 10, -5]].map(([D, behind, width, beside, long, from]) => {
    const [x, y] = [0.8, 0.6]
    const place = along => ({ x: along * x - 0.5 * width * beside * y, y: along * y + 0.5 * width * beside * x, away: D + behind })
    return {
      D, width, behind, long, from: place(from), to: place(from + long),
      where: `a line ${width} px wide and ${long} long passing ${beside} half widths off the sight through the hole's centre, ${Math.abs(behind)} r_s ${behind > 0 ? 'behind' : 'before'} the hole, from ${D} r_s`
    }
  })
  law('A line whose width the rays carry round a hole\'s ring is drawn as its image: each pixel round the hole is lit as the place of the picture whose ray, followed directly, it sees lies in the line, its edge within a fifth of a pixel and no light past it, and along every way from the hole\'s centre the image holds the light of the stretch the line covers there to half a pixel, and to a quarter of it where that is under half a pixel, by both images; a piece as short as a star\'s stretch in one sector or three as well', ROUND_LINES, (t, { D, width, behind, long, where, from, to }) => {
    const reach = 0.5 * width
    const path = [to.x - from.x, to.y - from.y]
    const length2 = path[0] ** 2 + path[1] ** 2
    const nearest = (x, y) => {
      const along = Math.min(Math.max(((x - from.x) * path[0] + (y - from.y) * path[1]) / length2, 0), 1)
      return Math.hypot(x - from.x - along * path[0], y - from.y - along * path[1])
    }
    // The part of the line whose width goes round the ring: all of a short one, of a long one as far out as 5 widths or
    // 1.9 times its distance from the centre; past there its ends are drawn as strips (roundCuts)
    const ends = Math.max(Math.hypot(from.x, from.y), Math.hypot(to.x, to.y)) + reach + 2
    const beside = Math.abs(from.x * path[1] - from.y * path[0]) / Math.sqrt(length2)
    const farthest = Math.min(ends, Math.max(5 * width, 1.9 * beside))
    for (const other of behind > 0 ? [false, true] : [true]) {
      // Where the places so far from the centre are seen, followed directly
      const count = 160
      const stood = Array.from({ length: count + 1 }, (_, i) => 1e-3 + farthest * i / count)
      const seen = stood.map(offset => Math.abs(directPlace(D, offset, 0, from.away, other)[0]))
      const sense = other ? -1 : 1
      const [least, most] = [Math.min(...seen), Math.max(...seen)]
      for (const given of long > 10 ? [0] : [0, 1, 3]) {
        const image = shaderSectors(D, from, to, width, other, given)
        const which = `${where}, its ${other ? 'second' : 'primary'} image${given ? ` in ${given} slices` : ''}`
        t.above(`${which}: sectors it asks`, image.sectors, 0)
        t.is(`${which}: slices not drawn`, image.drawn.filter(({ lit }) => !(lit > 0)).length, 0)
        // The line and the map a pixel reads are handed on as varyings, not flat: they are to be one number
        t.is(`${which}: sectors whose two sides hand on another line or map`, image.drawn.filter(({ strip, alike }) => !strip && !alike).length, 0)
        let edge = 0
        let stray = 0
        let light = 0
        let thin = 0
        const TURNS = 24
        for (let i = 0; i < TURNS; i++) {
          const turn = (i + 0.37) / TURNS * 2 * Math.PI
          const place = distance => [sense * distance * Math.cos(turn), sense * distance * Math.sin(turn)]
          const inside = offset => nearest(...place(offset)) < reach
          // The stretch of this way the line covers, px of the picture
          let covers = 0
          for (let n = 1; n <= count; n++) for (const part of [0.125, 0.375, 0.625, 0.875]) if (inside(stood[n - 1] + part * farthest / count)) covers += Math.abs(seen[n] - seen[n - 1]) / 4
          let reaches = false
          for (let offset = farthest; offset < ends; offset += 1) reaches ||= inside(offset)
          // A line the centre lies under is drawn whole half a pixel past the ring, under its other image
          const shared = inside(0) && covers > 0.5 ? 0.5 : 0
          const STEP = 0.25
          let holdsLight = 0
          for (let r = Math.max(least - 3, 0.5); r <= most + (reaches ? 0 : 3); r += STEP) {
            const cover = covered(image, width, [r * Math.cos(turn), r * Math.sin(turn)])
            holdsLight += cover * STEP
            if (r < least - 2 || (r > most + 2 && !reaches)) stray = Math.max(stray, cover)
            if (r <= least || r >= most || covers < 2) continue
            const k = Math.max(seen.findIndex((value, n) => n > 0 && (value - r) * sense >= 0), 1)
            const share = (r - seen[k - 1]) / (seen[k] - seen[k - 1])
            const offset = stood[k - 1] + share * (stood[k] - stood[k - 1])
            const [x, y] = place(offset)
            const off = nearest(x, y)
            // How far the line's distance moves for a pixel out and for a pixel round
            const out = (nearest(...place(offset + 0.01)) - nearest(...place(offset - 0.01))) / 0.02 * (stood[k] - stood[k - 1]) / Math.abs(seen[k] - seen[k - 1])
            const [cos, sin] = [Math.cos(0.001), Math.sin(0.001)]
            const round = (nearest(x * cos - y * sin, x * sin + y * cos) - nearest(x * cos + y * sin, y * cos - x * sin)) / (0.002 * r)
            const grain = Math.hypot(out, round)
            if (reach / grain < 1) continue
            if (Math.abs(off - reach) / grain > 2) stray = Math.max(stray, Math.abs(cover - (off < reach ? 1 : 0)))
            else edge = Math.max(edge, Math.abs(cover - Math.min(Math.max((reach - off) / grain + 0.5, 0), 1)))
          }
          if (!reaches) light = Math.max(light, covers - holdsLight, holdsLight - covers - shared)
          if (!reaches && covers > 0 && covers < 0.5) thin = Math.max(thin, Math.abs(holdsLight - covers) / (covers + 0.05))
        }
        t.below(`${which}: px from its edge drawn to where the rays followed directly show it`, edge, 0.2)
        t.below(`${which}: the most light a pixel 2 px or more from its edge lacks inside it or holds outside it`, stray, 0.02)
        t.below(`${which}: px of light a way from the hole's centre holds off the stretch of it the line covers`, light, 0.5)
        t.below(`${which}: that light off the stretch, as a share of one under half a pixel`, thin, 0.25)
      }
    }
  })

  law('No dark seam parts the two images of a line the hole\'s centre lies under, where they meet on its ring: every pixel within 2 px of the ring that lies wholly in the one or the other, by the rays followed directly, is lit to 0.85 at least, all round it, from a line over the centre to one whose edge all but touches it', [0, 0.5, 0.9, 0.98], (t, beside) => {
    const [D, width, away] = [29, 9.6, 32]
    const reach = 0.5 * width
    const place = along => ({ x: 0.8 * along - 0.6 * reach * beside, y: 0.6 * along + 0.8 * reach * beside, away })
    const [from, to] = [place(-3), place(3)]
    const nearest = (x, y) => {
      const along = Math.min(Math.max((0.8 * (x - from.x) + 0.6 * (y - from.y)) / 6, 0), 1)
      return Math.hypot(x - from.x - along * (to.x - from.x), y - from.y - along * (to.y - from.y))
    }
    const images = [false, true].map(other => shaderSectors(D, from, to, width, other))
    const SPACING = 0.25
    const seen = [false, true].map(other => Array.from({ length: 41 }, (_, i) => Math.abs(directPlace(D, 1e-3 + SPACING * i, 0, away, other)[0])))
    const ring = seen[0][0]
    const lies = (r, turn) => {
      const second = r < ring
      const table = seen[second ? 1 : 0]
      const k = table.findIndex((value, i) => i > 0 && (second ? value <= r : value >= r))
      const offset = (second ? -SPACING : SPACING) * (k - 1 + (r - table[k - 1]) / (table[k] - table[k - 1]))
      return k > 0 && nearest(offset * Math.cos(turn), offset * Math.sin(turn)) < reach
    }
    let least = 1
    let whole = 0
    for (let i = 0; i < 8; i++) {
      const turn = (i + 0.37) / 8 * 2 * Math.PI
      for (let past = -2; past <= 2; past += 0.5) {
        const r = ring + past
        if (![-0.5, -0.25, -0.01, 0.01, 0.25, 0.5].every(part => lies(r + part, turn))) continue
        whole++
        const at = [r * Math.cos(turn), r * Math.sin(turn)]
        least = Math.min(least, Math.max(...images.map(image => covered(image, width, at))))
      }
    }
    t.above(`pixels that lie wholly in the images of a line passing ${beside} half widths off the centre`, whole, 8)
    t.above('the least of a pixel among them that is lit', least, 0.85)
  })

  // How far round a ball the rim's ray leaves it, by the card's own text (faceTurn of system_shaders.ts)
  const turnRun = readGlsl(cutFunction(m.neutron_shaders.neutronFragmentShaderSource, 'faceTurn').text)
  const surfaceEdge = u => turnRun({ leaves: 1, up: 0, deep: Math.max(u, 1e-9) }, 'float turn = faceTurn(leaves, up, deep);', ['turn'])[0]
  law('A neutron star whose rim is seen sqrt(2) shadow radii out lies 3 r_s deep, and its face is seen 119 degrees round, 74% of it', t => {
    // The rim is the ray that grazes the surface: b = R / sqrt(1 - r_s / R), here in shadow radii
    for (const seen of [1, 1.2, Math.SQRT2, 2, 6]) {
      const u = surfaceDepth(seen)
      t.within(`the grazing ray of the surface a rim seen ${seen.toFixed(2)} out gives, in shadow radii`, 1 / (u * Math.sqrt(1 - u)) / CRITICAL_IMPACT, seen, 1e-12)
    }
    const u = surfaceDepth(Math.SQRT2)
    t.within('r_s / R where the rim is seen sqrt(2) out', u, 1 / 3, 1e-12)
    // How far round the star the rim's ray leaves its surface: where the ray followed directly with the rim's b comes
    // nearest the star, at R
    const rim = 1 / (u * Math.sqrt(1 - u))
    let phi = 0
    let was = 0
    for (let now = rayAt(0, 1 / rim, 1e-3); now > was; now = rayAt(0, 1 / rim, phi + 1e-3)) {
      was = now
      phi += 1e-3
    }
    const edge = surfaceEdge(u)
    t.near('degrees round the star its rim shows, against the grazing ray followed directly', edge / DEGREE, phi / DEGREE, 0.1)
    t.near('degrees round the star its rim shows', edge / DEGREE, 119.1, 0.05)
    t.near('the share of its surface that is seen', 0.5 * (1 - Math.cos(edge)), 0.743, 0.001)
    // Its poles, a quarter turn round from the middle of its face, are inside the rim
    t.near('where its poles are seen, as a share of the rim', rayImpact(u, 0.5 * Math.PI) / rim, 0.9433, 0.0005)
    t.near('the same from the ray followed directly', impactThrough(u, 0.5 * Math.PI) / rim, 0.9433, 0.0005)
    // A ball that bends no light ends at a quarter turn; a star within 1.76 r_s shows all of itself
    t.near('degrees a flat ball shows', surfaceEdge(0) / DEGREE, 90, 1e-3)
    t.above('degrees a star 1.7 r_s deep shows', surfaceEdge(1 / 1.7) / DEGREE, 180)
    t.below('degrees a star 1.8 r_s deep shows', surfaceEdge(1 / 1.8) / DEGREE, 180)
  })

  // A neutron star's face (neutronPlace of NEUTRON_GLSL) for a camera D r_s off: the place round the star a
  // pixel d of the way from its middle to its rim shows, against the ray followed directly from that camera, at the
  // angle whose tan is d times the rim's, to the surface
  const placeRun = readGlsl(cutFunction(m.neutron_shaders.neutronFragmentShaderSource, 'neutronPlace').text, CARD)
  const starCamera = (D, seen) => {
    const uCamera = 1 / D
    const rimSine = seen * CRITICAL_IMPACT * uCamera * Math.sqrt(1 - uCamera)
    return { uCamera, reach: seen * CRITICAL_IMPACT * uCamera, rim: rimSine / Math.sqrt(1 - rimSine * rimSine) }
  }
  // Radians the ray from a camera at 1 / uCamera, theta from the star's direction, sweeps until it meets the surface at
  // 1 / uSurface; NaN for a ray that passes it
  const meetsSurface = (uCamera, theta, uSurface) => {
    const ray = [uCamera, slopeFrom(uCamera, theta)]
    let phi = 0
    for (let i = 0; i < 1e6 && ray[1] > 0; i++) {
      const before = ray.slice()
      stepRay(ray, 1e-3)
      if (ray[0] >= uSurface) {
        ray[0] = before[0]
        ray[1] = before[1]
        for (let k = 0; k < 6; k++) {
          const h = (uSurface - ray[0]) / ray[1]
          stepRay(ray, h)
          phi += h
        }
        return phi
      }
      phi += 1e-3
    }
    return NaN
  }
  // Radians the rim's ray sweeps from the camera to where it comes nearest
  const grazes = (uCamera, theta) => {
    const ray = [uCamera, slopeFrom(uCamera, theta)]
    let phi = 0
    while (ray[1] > 0) {
      stepRay(ray, 1e-4)
      phi += 1e-4
    }
    return phi
  }

  law('A neutron star seen from a camera near it shows less of itself: each pixel of its face shows the place the ray followed directly from the camera meets the surface, within 0.004 radians, and its rim the farthest place within 0.01, from 12, 33 and 100 r_s; one whose rim is seen 1.4 shadow radii out from 33 r_s, 70% of it', t => {
    for (const D of [12, 33, 100]) {
      for (const seen of [1.1, 1.4, 2]) {
        const u = surfaceDepth(seen)
        const camera = starCamera(D, seen)
        const uniforms = { u_neutronBend: [u, 0, 0, 0], u_neutronCamera: [camera.reach, camera.rim, 0, 0] }
        for (const d of [0.1, 0.3, 0.5, 0.7, 0.9, 0.97]) {
          const [x, y] = placeRun({ d }, 'vec3 place = neutronPlace(d);', ['place.x', 'place.y'], uniforms)
          const direct = meetsSurface(camera.uCamera, Math.atan(d * camera.rim), u)
          t.near(`radians round a star of the rim ${seen} a pixel ${d} of the way to its rim shows, from ${D} r_s`, Math.atan2(x, y), direct, 0.004)
        }
        const [x, y] = placeRun({ d: 1 }, 'vec3 place = neutronPlace(d);', ['place.x', 'place.y'], uniforms)
        const edge = grazes(camera.uCamera, Math.atan(camera.rim))
        t.near(`radians round a star of the rim ${seen} its rim shows, from ${D} r_s`, Math.atan2(x, y), edge, 0.01)
        if (D === 33 && seen === 1.4) {
          t.near('the share of the star of the rim 1.4 seen from 33 r_s, against the grazing ray', 0.5 * (1 - y), 0.5 * (1 - Math.cos(edge)), 0.005)
          t.near('the share the grazing ray followed directly from 33 r_s shows', 0.5 * (1 - Math.cos(edge)), 0.70, 0.005)
        }
      }
    }
    // A ball that bends no light (Surface Bend 0), its radius R the rim's, seen from D: the straight line meets the
    // sphere where |c + s v| = R, c the camera, v the way it looks
    for (const D of [12, 33]) {
      const R = 1.4 * CRITICAL_IMPACT
      const rimTan = Math.tan(Math.asin(R / D))
      for (const d of [0.2, 0.6, 0.9, 0.99]) {
        const [x, y] = placeRun({ d }, 'vec3 place = neutronPlace(d);', ['place.x', 'place.y'], { u_neutronBend: [0, 0, 0, 0], u_neutronCamera: [R / D, rimTan, 0, 0] })
        const theta = Math.atan(d * rimTan)
        const s = D * Math.cos(theta) - Math.sqrt(R * R - (D * Math.sin(theta)) ** 2)
        const place = Math.atan2(s * Math.sin(theta), D - s * Math.cos(theta))
        t.near(`radians round a flat ball a pixel ${d} of the way to its rim shows, from ${D} r_s`, Math.atan2(x, y), place, 0.0005)
      }
    }
  })

  law('Of the crossings of the disc\'s plane by a ray that ends on a star, those the traced disc keeps are those the ray makes before it meets the surface: farther out than it, on the ray\'s way in', t => {
    const discRun = readGlsl(cutFunction(m.webgl_shaders.compositeDiscFragmentShaderSource, 'discRadii').text)
    const surface = 2.96
    const u = 1 / 30
    const rim = surface / Math.sqrt(1 - 1 / surface)
    let kept = 0
    let hidden = 0
    let wrong = 0
    for (const share of [0.15, 0.4, 0.7, 0.9, 0.98]) {
      const sine = share * rim * u * Math.sqrt(1 - u)
      const theta = Math.asin(sine)
      // Where the ray followed directly meets the surface, radians from the camera
      const ends = meetsSurface(u, theta, 1 / surface)
      for (let phi0 = 0.2; phi0 < Math.PI; phi0 += 0.3) {
        const told = discRun({ slope: Math.tan(theta / 2), u, phi0 }, 'float b; vec3 there; vec3 rising; vec3 radii = discRadii(slope, u, phi0, b, there, rising);',
          ['radii.x', 'radii.y', 'radii.z', 'there.x', 'there.y', 'there.z', 'rising.x', 'rising.y', 'rising.z'])
        for (let i = 0; i < 3; i++) {
          if (!(told[3 + i] > 0)) continue
          const keeps = told[6 + i] > 0 && told[i] > surface
          if (keeps !== (phi0 + i * Math.PI < ends)) wrong++
          if (keeps) kept++
          else hidden++
        }
      }
    }
    t.above('crossings kept', kept, 10)
    t.above('crossings hidden by the star', hidden, 10)
    t.is('of all of them, those told wrong', wrong, 0)
    const rule = m.webgl_shaders.compositeDiscFragmentShaderSource.includes('!(climb[i] > 0.0 && radii[i] > 2.0 * u_discSurface)')
    t.is('the composite keeps them by that rule', rule, true)
  })

  const CAMERA = 1 / 30
  const aimed = share => Math.asin(share * CRITICAL_IMPACT * CAMERA * Math.sqrt(1 - CAMERA))
  const RAYS = [
    ['0.3 of the shadow\'s edge', aimed(0.3)],
    ['0.8', aimed(0.8)],
    ['0.995, inside the edge', aimed(0.995)],
    ['1.005, outside it', aimed(1.005)],
    ['1.05', aimed(1.05)],
    ['1.3', aimed(1.3)],
    ['2', aimed(2)],
    ['4', aimed(4)],
    ['8', aimed(8)],
    ['4, facing away', Math.PI - aimed(4)]
  ]

  law('A film\'s falling body draws each point along the ray that, followed directly from the camera, comes to it: both its pictures, from far off to the horizon', t => {
    for (const camera of [6, 29, 120]) {
      const from = 1 / camera
      // In turn, as a body's points come: each ray is looked for from where the last was found
      for (const r of [1.0002, 1.01, 1.3, 1.4999, 1.5, 1.5001, 1.6, 2, 4]) {
        for (const degrees of [0.5, 40, 90, 91, 150, 179]) {
          for (const image of [0, 1]) {
            const sweep = image === 0 ? degrees * DEGREE : 2 * Math.PI - degrees * DEGREE
            const b = m.film_body.rayTo(from, 1 / r, sweep, image)
            const what = `${image === 0 ? 'the near picture' : 'the far picture'} of a point ${r} r_s from the hole, ${degrees} degrees round it, from ${camera} r_s`
            t.near(`1 / r the ray comes to: ${what}`, rayAt(from, Math.sqrt(1 / (b * b) - from * from + from ** 3), sweep), 1 / r, 1e-6)
          }
        }
      }
    }
  })

  law('The Ray Traced lens sweeps a ray as far round the hole as the ray followed directly goes', t => {
    for (const [name, theta] of RAYS) {
      const direct = sweepFrom(CAMERA, theta)
      // A ray that falls in has no sweep: the lens takes it just outside the edge, where the shadow covers it
      if (direct === Infinity) continue
      t.within(`radians swept by the ray at ${name}`, traceSweep(theta, CAMERA), direct, 1e-6)
    }
  })

  law('In a growing space a ray round a still hole keeps the path the Ray Traced lens sweeps: Kottler\'s null geodesic, followed directly in the hole\'s own measure with every term of the growth, goes as far round from its nearest point as traceSweep of the same nearest point does, to 1e-6 of it, at the growth Expansion 1.2 and 10 give the default hole and at the most (GROWN_MOST)', t => {
    // Kottler's metric, f = 1 - r_s / r - (H r / c)^2, in r_s and c: a ray holds its energy E and angular momentum L,
    // its radius moves by the geodesic's own Christoffel symbols, each with the growth g = H r_s / c in it. The growth
    // leaves the path's shape in r and phi (Islam 1983), the measure the scene draws its places in, so the lens's sweep
    // of the ray's nearest point stands for every growth. RK4 from the nearest point out to where f falls to a
    // twentieth of its top, inside the growth's own horizon
    const followed = (g, near) => {
      const f = r => 1 - 1 / r - g * g * r * r
      const slope = r => 1 / (r * r) - 2 * g * g * r
      const energy = Math.sqrt(f(near)) / near
      const pull = (r, dr) => {
        const dt = energy / f(r)
        const dphi = 1 / (r * r)
        return -0.5 * f(r) * slope(r) * dt * dt + 0.5 * slope(r) / f(r) * dr * dr + r * f(r) * dphi * dphi
      }
      let top = 0
      let edge = near
      for (; f(edge) > 0 && edge < 100 * near; edge *= 1.0001) top = Math.max(top, f(edge))
      // Some twenty points along the way, however narrow the space
      const stride = (edge / near) ** 0.05
      const points = []
      const h = 2e-4 * near * near
      let r = near * (1 + 1e-10)
      let dr = 0
      let phi = 0
      let mark = near * stride
      while (f(r) > 0.05 * top || r < near * 1.001) {
        const a1 = pull(r, dr)
        const a2 = pull(r + 0.5 * h * dr, dr + 0.5 * h * a1)
        const a3 = pull(r + 0.5 * h * (dr + 0.5 * h * a1), dr + 0.5 * h * a2)
        const a4 = pull(r + h * (dr + 0.5 * h * a2), dr + h * a3)
        const r2 = r + 0.5 * h * dr
        const r3 = r + 0.5 * h * (dr + 0.5 * h * a1)
        const r4 = r + h * (dr + 0.5 * h * a2)
        phi += h / 6 * (1 / (r * r) + 2 / (r2 * r2) + 2 / (r3 * r3) + 1 / (r4 * r4))
        r += h / 6 * (dr + 2 * (dr + 0.5 * h * a1) + 2 * (dr + 0.5 * h * a2) + dr + h * a3)
        dr += h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)
        if (r >= mark) {
          points.push([r, phi])
          mark *= stride
        }
      }
      return points
    }
    // The lens's sweep from the nearest point out to r: from the nearest point less from r facing away, b in
    // Schwarzschild's form, b^-2 = u0^2 (1 - u0)
    const swept = (near, r) => {
      const b = near / Math.sqrt(1 - 1 / near)
      const u = 1 / r
      return traceSweep(0.5 * Math.PI, 1 / near) - traceSweep(Math.PI - Math.asin(b * u * Math.sqrt(1 - u)), u)
    }
    // r_s / c of the default hole, s: Size 8% of a 1920 x 1080 frame
    const crossing = 0.08 / (CRITICAL_IMPACT * 1.2)
    for (const [name, g, nears] of [['Expansion 1.2', 1.2 * crossing, [3, 6, 20]], ['Expansion 10', 10 * crossing, [1.6, 2, 3]], ['the most', m.units.GROWN_MOST, [1.505, 1.52]]]) {
      for (const near of nears) {
        const points = followed(g, near)
        t.above(`${name}, growth ${g.toFixed(4)}, nearest ${near} r_s: points followed`, points.length, 2)
        let worst = 0
        for (const [r, phi] of points) worst = Math.max(worst, Math.abs(swept(near, r) / phi - 1))
        t.below(`${name}, growth ${g.toFixed(4)}, nearest ${near} r_s: the lens's sweep off the geodesic's, out to ${points[points.length - 1][0].toFixed(3)} r_s`, worst, 1e-6)
      }
    }
  })

  // The camera that moves with the growth: Kottler's null geodesic launched from McVittie's comoving observer D r_s
  // from a still hole growing at g = H r_s / c, followed back in its affine parameter, with nothing of lens_trace.ts in
  // it.
  // - The observer's four-velocity is (s / f, g D) in (t, R), s = sqrt(1 - 1 / D), its radial leg (g D / f, s): a ray
  //   it sees theta from the hole's direction has E = s + g D cos(theta), L = D sin(theta) and dR / dlambda = g D + s
  //   cos(theta) toward the camera
  // - Back from the camera R'' = -f' L^2 / (2 R^2) + f L^2 / R^3, phi' = L / R^2
  // - `hole` weighs the hole's term (0: de Sitter's space alone)
  // - Stops where stop(next, before, measure) says, each state [R, R', phi]: null to go on, {share} of the step where
  //   it crossed, or with measure {miss, rate}; the last step is cut to land there. Hands back [R, R', phi], null once
  //   the ray falls in
  const comovingFollowed = (theta, D, g, stop, hole = 1) => {
    const f = r => 1 - hole / r - g * g * r * r
    const slope = r => hole / (r * r) - 2 * g * g * r
    const s = Math.sqrt(1 - hole / D)
    const L = D * Math.sin(theta)
    const pull = r => -0.5 * slope(r) * L * L / (r * r) + f(r) * L * L / (r * r * r)
    const rk4 = (state, h) => {
      const [r, dr, phi] = state
      const a1 = pull(r)
      const a2 = pull(r + 0.5 * h * dr)
      const a3 = pull(r + 0.5 * h * dr + 0.25 * h * h * a1)
      const a4 = pull(r + h * dr + 0.5 * h * h * a2)
      const r2 = r + 0.5 * h * dr
      const r3 = r + 0.5 * h * dr + 0.25 * h * h * a1
      const r4 = r + h * dr + 0.5 * h * h * a2
      return [r + h * dr + h * h * (a1 + a2 + a3) / 6, dr + h * (a1 + 2 * a2 + 2 * a3 + a4) / 6,
        phi + h / 6 * L * (1 / (r * r) + 2 / (r2 * r2) + 2 / (r3 * r3) + 1 / (r4 * r4))]
    }
    let state = [D, -(g * D + s * Math.cos(theta)), 0]
    for (let i = 0; i < 4e6; i++) {
      const [r, dr] = state
      if (hole > 0 && r < 1 + 1e-6) return null
      // Gone for good short of where it was to stop
      if (r > 1e9) return [Infinity, dr, state[2]]
      const h = 2e-4 * r / (Math.abs(dr) + Math.abs(L) / r)
      const next = rk4(state, h)
      const miss = stop(next, state)
      if (miss !== null) {
        let cut = h * miss.share
        for (let k = 0; k < 6; k++) {
          const tried = rk4(state, cut)
          const left = stop(tried, state, true)
          cut -= left.miss / left.rate
        }
        return rk4(state, cut)
      }
      state = next
    }
    return null
  }
  // phi where the ray reaches the growth's horizon R_c, the sky: one of E above 0 on its way out, past the hole; one
  // below it on its way in, from outside. null for a ray that falls in
  const skyOf = (theta, D, g, hole = 1) => {
    const horizonR = hole > 0 ? 1 / growthHorizon(g) : 1 / g
    const energy = Math.sqrt(1 - hole / D) + g * D * Math.cos(theta)
    const outward = energy > 0
    const stop = (next, before, measure) => {
      if (measure) return { miss: next[0] - horizonR, rate: next[1] }
      const crossed = outward ? next[1] > 0 && before[0] < horizonR && next[0] >= horizonR : next[0] <= horizonR
      return crossed ? { share: (horizonR - before[0]) / (next[0] - before[0]) } : null
    }
    const end = comovingFollowed(theta, D, g, stop, hole)
    return end && end[2]
  }

  // The default hole is Size 8% of a 1920 x 1080 frame, focal length 960 px: r_s / c 0.08 / (CRITICAL_IMPACT 1.2) s,
  // the camera with no growth 28.9 r_s off
  const FRAME_FOCAL = 960
  const crossingOf = size => size / 100 / (CRITICAL_IMPACT * 1.2)
  const cameraOf = size => cameraAt(size / 100 * 1080 / CRITICAL_IMPACT, FRAME_FOCAL)

  law('A camera that moves with the growth reads each ray\'s sky where it leaves for the space carried with the growth: from the comoving observer Kottler\'s null geodesic followed directly reaches the growth\'s horizon as far round as comovingSweep says, to 1e-6 of a radian, at Expansion 1.2 and 10 round the default hole (the camera inside the growth\'s horizon and past it, rays that pass the hole and rays that never reach it), and with no hole each ray\'s sky is the camera\'s own direction, to 1e-9: a comoving camera sees the growing space unbent', t => {
    const u0 = cameraOf(8)
    for (const [name, g, u] of [['Expansion 1.2, the camera of Size 8%', 1.2 * crossingOf(8), u0], ['Expansion 10, the camera of Size 8%', 10 * crossingOf(8), u0],
      ['Expansion 10, the comoving camera that sees Size 8%\'s shadow', ...(c => [c.g, c.u])(comovingCamera(u0, 10 * crossingOf(8)))]]) {
      const D = 1 / u
      const thetaEdge = Math.atan(comovingShadow(u, g))
      let worst = 0
      let passing = 0
      let outside = 0
      for (const theta of [1.02 * thetaEdge, 1.2 * thetaEdge, 0.3, 0.7, 1.2, 1.6, 2.0, 2.6, 3.0]) {
        const phi = skyOf(theta, D, g)
        if (phi === null) continue
        if (Math.sqrt(1 - u) + g * D * Math.cos(theta) > 0) passing++
        else outside++
        worst = Math.max(worst, Math.abs(comovingSweep(theta, u, g) - phi))
      }
      t.above(`${name}: rays that reach the sky past the hole`, passing, 3)
      if (g * D > Math.sqrt(1 - u)) t.above(`${name}: rays that reach it from outside, never passing the hole`, outside, 1)
      t.below(`${name}, g D ${(g * D).toFixed(3)}: comovingSweep off the geodesic's sweep to the growth's horizon, radians`, worst, 1e-6)
    }
    for (const gD of [0.5, 0.89, 7.4, 100]) {
      let worst = 0
      for (const theta of [0.05, 0.4, 1.0, 1.5, 1.7, 2.2, 2.9, 3.1]) worst = Math.max(worst, Math.abs(Math.PI - skyOf(theta, 1, gD, 0) - theta))
      t.below(`de Sitter's space alone, H D / c ${gD}: the sky's direction off the camera's own, radians`, worst, 1e-9)
    }
  })

  law('A camera that moves with the growth sees a still hole\'s shadow where its rays followed directly fall in, within a pixel, at Expansion 1.2, 10 and 128 round the default hole: as large as Black Hole Size draws it with r_s worked out from it with the growth, and, with the r_s Size gives with no growth, 163 px at Expansion 1.2, 286 at 3 and 1 025 at 10 against 85.2', t => {
    const u0 = cameraOf(8)
    const drawn = FRAME_FOCAL * shadowSeen(u0)
    t.near('the shadow Size 8% draws with no growth, px', drawn, 85.2, 0.05)
    const falls = (px, u, g) => skyOf(Math.atan(px / FRAME_FOCAL), 1 / u, g) === null
    for (const [expansion, size] of [[1.2, 163], [3, 286], [10, 1025]]) {
      const g = expansion * crossingOf(8)
      const seen = FRAME_FOCAL * comovingShadow(u0, g)
      t.near(`Expansion ${expansion}, the r_s Size gives with no growth: the shadow, px`, seen, size, 1)
      t.is(`Expansion ${expansion}, that r_s: a ray a pixel inside it falls in`, falls(seen - 1, u0, g), true)
      t.is(`Expansion ${expansion}, that r_s: a ray a pixel outside it does not`, falls(seen + 1, u0, g), false)
    }
    for (const expansion of [1.2, 10, 128]) {
      const { u, g } = comovingCamera(u0, expansion * crossingOf(8))
      const seen = FRAME_FOCAL * comovingShadow(u, g)
      t.near(`Expansion ${expansion}: r_s worked out from the shadow (${(u / u0).toFixed(4)} of Size's with no growth, the camera ${(1 / u).toFixed(1)} r_s off, growth ${g.toFixed(4)}): the shadow, px`, seen, drawn, 1e-6)
      t.is(`Expansion ${expansion}: a ray a pixel inside it falls in`, falls(seen - 1, u, g), true)
      t.is(`Expansion ${expansion}: a ray a pixel outside it does not`, falls(seen + 1, u, g), false)
    }
  })

  // In a shrinking space McVittie's comoving observer moves in; Kottler's null geodesic followed directly from it
  // (skyOf, g below 0) is the reference. Past Expansion -1.01 round the default hole no hole the comoving camera can
  // stand still beside shows Size's shadow, the boost toward the hole shrinking it to nothing at the growth's horizon
  // (comovingCamera): there the camera takes the hole that shows it largest
  law('A camera that moves in with a shrinking space sees a still hole\'s shadow where its rays followed directly fall in, within a pixel, at Expansion -0.6 and -1.2 round the default hole: at -0.6 as large as Black Hole Size draws it with r_s worked out from it, heavier than Size\'s with no growth, at -1.2, where no hole the camera can stand still beside shows Size\'s, the largest any shows, from a hole heavier than Size\'s; each ray\'s sky at the growth\'s horizon past the hole as far round as comovingSweep says, to 1e-6 of a radian; and at Expansion -3, the camera past the growth\'s horizon, no shadow and the sky in its own direction', t => {
    const u0 = cameraOf(8)
    const drawn = FRAME_FOCAL * shadowSeen(u0)
    const falls = (px, u, g) => skyOf(Math.atan(px / FRAME_FOCAL), 1 / u, g) === null
    for (const expansion of [-0.6, -1.2]) {
      const g0 = expansion * crossingOf(8)
      const { u, g } = comovingCamera(u0, g0)
      const k = u / u0
      t.above(`Expansion ${expansion}: r_s worked out from the shadow, of Size's with no growth (the camera ${(1 / u).toFixed(1)} r_s off, growth ${g.toFixed(4)})`, k, 1)
      t.is(`Expansion ${expansion}: the camera within the growth's horizon`, pastHorizon(u, g), false)
      const seen = FRAME_FOCAL * comovingShadow(u, g)
      if (expansion === -0.6) t.near(`Expansion ${expansion}: the shadow, px`, seen, drawn, 1e-6)
      else {
        t.below(`Expansion ${expansion}: the shadow, px, under Size's ${drawn.toFixed(1)}`, seen, drawn)
        const near = share => FRAME_FOCAL * comovingShadow(k * share * u0, k * share * g0)
        t.below(`Expansion ${expansion}: the shadow of a hole a thousandth lighter or heavier, past this one's, px`, Math.max(near(0.999), near(1.001)) - seen, 1e-6)
      }
      t.is(`Expansion ${expansion}: a ray a pixel inside it falls in`, falls(seen - 1, u, g), true)
      t.is(`Expansion ${expansion}: a ray a pixel outside it does not`, falls(seen + 1, u, g), false)
      let worst = 0
      let passing = 0
      for (const theta of [1.02 * Math.atan(seen / FRAME_FOCAL), 1.2 * Math.atan(seen / FRAME_FOCAL), 0.7, 1.2, 1.6, 2.0, 2.6, 3.0]) {
        const phi = skyOf(theta, 1 / u, g)
        if (phi === null) continue
        passing++
        worst = Math.max(worst, Math.abs(comovingSweep(theta, u, g) - phi))
      }
      t.above(`Expansion ${expansion}: rays that reach the sky past the hole`, passing, 3)
      t.below(`Expansion ${expansion}: comovingSweep off the geodesic's sweep to the growth's horizon, radians`, worst, 1e-6)
    }
    const g3 = -3 * crossingOf(8)
    t.is('Expansion -3: the camera of Size 8% stands past the growth\'s horizon', pastHorizon(u0, g3), true)
    t.is('Expansion -3: comovingCamera keeps Size\'s r_s there', comovingCamera(u0, g3).u, u0)
    t.is('Expansion -3: no shadow', comovingShadow(u0, g3), 0)
    t.near('Expansion -3: the sky 1 radian off the hole\'s direction, its own', comovingSweep(1, u0, g3), Math.PI - 1, 1e-12)
  })

  law('A camera that moves with the growth sees a body at rest 6 r_s from a still hole where its ray from the body arrives, within half a pixel: the static camera\'s image of the body carried to its sky (comovingSeen) against the comoving camera\'s ray followed directly through the body, 30, 90 and 150 degrees round the hole from the camera, at Expansion 1.2, 10 and 128 round the default hole', t => {
    const u0 = cameraOf(8)
    const R = 6
    for (const expansion of [1.2, 10, 128]) {
      const { u, g } = comovingCamera(u0, expansion * crossingOf(8))
      const D = 1 / u
      let worst = 0
      for (const psi of [30 * DEGREE, 90 * DEGREE, 150 * DEGREE]) {
        // The static camera's ray through the body, Schwarzschild's path of b' (the scene's Ray Image, held by its own
        // law), b' found by halving: du / dphi = sqrt(1 / b'^2 - u^2 + u^3) inward from the camera
        let inside = CRITICAL_IMPACT * 1.0000001
        let outside = R / Math.sqrt(1 - 1 / R)
        for (let i = 0; i < 60; i++) {
          const b = 0.5 * (inside + outside)
          const at = rayAt(u, Math.sqrt(1 / (b * b) - u * u + u * u * u), psi)
          if (at > 1 / R) inside = b
          else outside = b
        }
        const b = 0.5 * (inside + outside)
        const sine = b * u * Math.sqrt(1 - u)
        const seen = comovingSeen(sine, Math.sqrt(1 - sine * sine), u, g)
        // Where the comoving camera's ray stands at phi = psi, halved on its angle from the shadow's edge out
        const radiusAt = theta => {
          const stop = (next, before, measure) => measure ? { miss: next[2] - psi, rate: L(theta) / (next[0] * next[0]) } : next[2] >= psi ? { share: (psi - before[2]) / (next[2] - before[2]) } : null
          const end = comovingFollowed(theta, D, g, stop)
          return end ? end[0] : 0
        }
        const L = theta => D * Math.sin(theta)
        let low = Math.atan(comovingShadow(u, g))
        let high = 0.5 * Math.PI
        for (let i = 0; i < 50; i++) {
          const mid = 0.5 * (low + high)
          if (radiusAt(mid) > R) high = mid
          else low = mid
        }
        const direct = 0.5 * (low + high)
        worst = Math.max(worst, FRAME_FOCAL * Math.abs(seen.sine / seen.cosine - Math.tan(direct)))
      }
      t.below(`Expansion ${expansion}, the camera ${D.toFixed(1)} r_s off, g D ${(g * D).toFixed(3)}: the image off the ray's arrival, px`, worst, 0.5)
    }
  })

  // A neutron star in the hole's stead seen from the camera that moves with the growth: the face as the card draws it
  // (neutronPlace, advance's numbers: the rim's static sine carried to that camera's sky by comovingSeen, its g D / s
  // and the surface's (H R / c)^2) against Kottler's null geodesic followed directly from the comoving observer to the
  // surface, and the sine of the angle its light leaves the surface at by the observer at rest there, sqrt(f(R)) L / (R
  // E), E and L the ray's own
  law('A camera that moves with the growth sees a neutron star\'s face where its rays followed directly meet the surface: at Expansion 1.2, 10 and 128 round a star in the default hole\'s stead (Size 8%), r_s worked out from the shadow Size draws, the rim seen 1.1, 1.4 and 2 shadow radii out, each pixel of the face shows the place the comoving observer\'s ray meets the surface at within 0.004 radians, its light leaving there at the sine the observer at rest on the surface counts within 0.002, and a ray a thousandth inside the rim\'s angle meets the surface while one a thousandth outside passes it, as a card rounds it', t => {
    const u0 = cameraOf(8)
    for (const expansion of [1.2, 10, 128]) {
      const { u, g } = comovingCamera(u0, expansion * crossingOf(8))
      const D = 1 / u
      const s = Math.sqrt(1 - u)
      for (const seen of [1.1, 1.4, 2]) {
        const depth = surfaceDepth(seen)
        const R = 1 / depth
        const f = 1 - depth - g * g * R * R
        t.above(`Expansion ${expansion}, the rim ${seen}: the surface inside the growth's horizon, f there`, f, 0)
        const sine = Math.min(seen * CRITICAL_IMPACT * u * s, 0.999)
        const rimSeen = comovingSeen(sine, Math.sqrt(1 - sine * sine), u, g)
        const rim = rimSeen.sine / rimSeen.cosine
        const uniforms = { u_neutronBend: [depth, (g * R) ** 2, 0, 0], u_neutronCamera: [seen * CRITICAL_IMPACT * u, rim, g / (u * s), sine] }
        // Where the ray seen at theta first stands R from the star's middle; one that misses runs to 1e9 r_s
        const meets = theta => comovingFollowed(theta, D, g, (next, before, measure) => measure ? { miss: next[0] - R, rate: next[1] } :
          next[0] <= R ? { share: (before[0] - R) / (before[0] - next[0]) } : null)
        let worstPlace = 0
        let worstLeaving = 0
        for (const d of [0.1, 0.3, 0.5, 0.7, 0.9, 0.97]) {
          const theta = Math.atan(d * rim)
          const [x, y, z] = placeRun({ d }, 'vec3 place = neutronPlace(d);', ['place.x', 'place.y', 'place.z'], uniforms)
          const end = meets(theta)
          if (!end || !(end[0] <= R * (1 + 1e-9))) {
            t.is(`Expansion ${expansion}, the rim ${seen}: the ray ${d} of the way to the rim meets the surface`, false, true)
            continue
          }
          worstPlace = Math.max(worstPlace, Math.abs(Math.atan2(x, y) - end[2]))
          const leaving = Math.sqrt(f) * D * Math.sin(theta) / (R * (s + g * D * Math.cos(theta)))
          worstLeaving = Math.max(worstLeaving, Math.abs(z - leaving))
        }
        t.below(`Expansion ${expansion}, the camera ${D.toFixed(1)} r_s off, the rim ${seen}: radians the face's places stand off the rays'`, worstPlace, 0.004)
        t.below(`Expansion ${expansion}, the rim ${seen}: the sine the light leaves the surface at, off the observer at rest's`, worstLeaving, 0.002)
        const inside = meets(Math.atan(0.999 * rim))
        const outside = meets(Math.atan(1.001 * rim))
        t.is(`Expansion ${expansion}, the rim ${seen}: a ray a thousandth inside the rim's angle meets the surface`, Boolean(inside) && inside[0] <= R * (1 + 1e-9), true)
        t.is(`Expansion ${expansion}, the rim ${seen}: a ray a thousandth outside it passes`, Boolean(outside) && outside[0] > R, true)
      }
    }
  })

  // Light followed finely in McVittie's own coordinates, with nothing of lens_trace.ts in it: ds^2 = -N^2 dt^2 + A^2
  // a^2 (dr^2 + r^2 dphi^2), a = e^(g t), mu = 1 / (4 a r) (r_s 1, c 1), N = (1 - mu) / (1 + mu), A = (1 + mu)^2, the
  // areal radius R = a r A.
  // - A place carried with the growth stands still at its r, so its world line is one number
  // - The comoving camera at r_c, t = 0, sees a ray from theta off the hole's direction with p = (1 / N, cos(theta) /
  //   (A a), -sin(theta) / (A a r)) in its own frame
  // - Hamilton's equations of the null geodesic, H = (-p_t^2 / N^2 + (p_r^2 + p_phi^2 / r^2) / (A a)^2) / 2, in RK4
  //   back from the camera, no step past 1e-4 of the distance
  // - Stops at phi = `sweep`, or says the ray fell in (mu at 0.999) or its past ended first (back past 60 / g, its sky)
  const isotropicOf = R => ((16 * R - 8) + Math.sqrt((16 * R - 8) ** 2 - 64)) / 32
  const mcVittieBack = (theta, D, g, sweep) => {
    const rc = isotropicOf(D)
    const mu0 = 1 / (4 * rc)
    const A0 = (1 + mu0) ** 2
    const L = -A0 * rc * Math.sin(theta)
    const forward = ([time, r, , pt, pr]) => {
      const a = Math.exp(g * time)
      const mu = 1 / (4 * a * r)
      const N = (1 - mu) / (1 + mu)
      const K = 1 / ((1 + mu) ** 4 * a * a)
      const Nt = 2 * g * mu / (1 + mu) ** 2
      const Nr = 2 * mu / (r * (1 + mu) ** 2)
      const Kt = K * (4 * g * mu / (1 + mu) - 2 * g)
      const Kr = K * 4 * mu / (r * (1 + mu))
      const across = pr * pr + L * L / (r * r)
      return [-pt / (N * N), K * pr, K * L / (r * r), -(pt * pt * Nt / N ** 3 + 0.5 * Kt * across),
        -(pt * pt * Nr / N ** 3 + 0.5 * Kr * across - K * L * L / r ** 3)]
    }
    const backward = y => forward(y).map(x => -x)
    const rk4 = (y, h) => {
      const k1 = backward(y)
      const k2 = backward(y.map((x, i) => x + 0.5 * h * k1[i]))
      const k3 = backward(y.map((x, i) => x + 0.5 * h * k2[i]))
      const k4 = backward(y.map((x, i) => x + h * k3[i]))
      return y.map((x, i) => x + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))
    }
    let y = [0, rc, 0, -(1 - mu0) / (1 + mu0), A0 * Math.cos(theta)]
    for (let i = 0; i < 2e7; i++) {
      if (1 / (4 * Math.exp(g * y[0]) * y[1]) > 0.999) return 'fell'
      if (g * y[0] < -60) return 'gone'
      const d = backward(y)
      const h = 1e-4 * y[1] / (Math.abs(d[1]) + Math.abs(y[1] * d[2]))
      const next = rk4(y, h)
      if (next[2] >= sweep) {
        let cut = h * (sweep - y[2]) / (next[2] - y[2])
        for (let k = 0; k < 5; k++) {
          const tried = rk4(y, cut)
          cut -= (tried[2] - sweep) / backward(tried)[2]
        }
        return rk4(y, cut)
      }
      y = next
    }
    return 'gone'
  }

  // A case an image, each side of its bracket a ray followed finely back, some 10 s
  const GROWN_SEEN = [0, 1].flatMap(far => [30, 90, 150].flatMap(turn => [false, true].map(other => [far, turn * DEGREE, other])))
  const grownCamera = () => {
    const u0 = cameraOf(8)
    const { u, g } = comovingCamera(u0, 3 * crossingOf(8))
    const D = 1 / u
    const horizon = 1 / growthHorizon(g)
    const edge = Math.atan(comovingShadow(u, g))
    return { u, g, D, horizon, edge }
  }
  law('A camera that moves with the growth sees a place carried with the growth where the light it sent from where it stood arrives, within half a pixel: at Expansion 3 round the default hole, the camera past the growth\'s horizon, places past that horizon, between it and the camera and beyond the camera, 30, 90 and 150 degrees round the hole, by both images, against light followed finely in McVittie\'s own coordinates, where such a place stands still', GROWN_SEEN, ([far, psi, other]) => {
    const { u, g, D, horizon, edge } = grownCamera()
    const now = far === 0 ? 1.2 * horizon : 1.5 * D
    const seen = comovingImage(u, g, 1 / now, psi, other)
    if (!seen) return null
    // The ray through the place's r, halved from either side of the image found
    const place = isotropicOf(now)
    const sweep = other ? 2 * Math.PI - psi : psi
    const miss = theta => {
      const end = mcVittieBack(theta, D, g, sweep)
      return end === 'fell' ? -1 : end === 'gone' ? 1 : Math.log(end[1] / place)
    }
    const spread = Math.min(0.01, 0.5 * (seen.theta - edge))
    let low = seen.theta - spread
    let high = seen.theta + spread
    const lowMiss = miss(low)
    const said = `R ${now.toFixed(1)} r_s, ${Math.round(psi / DEGREE)} degrees, ${other ? 'the second' : 'the primary'}: the ray followed finely passes the place between ${spread.toFixed(4)} radians either side`
    const passes = lowMiss > 0 !== miss(high) > 0
    for (let k = 0; k < 45; k++) {
      const middle = 0.5 * (low + high)
      if (miss(middle) > 0 === lowMiss > 0) low = middle
      else high = middle
    }
    const direct = 0.5 * (low + high)
    return { said, passes, beyond: seen.at < 1 / horizon, off: FRAME_FOCAL * Math.abs(Math.tan(seen.theta) - Math.tan(direct)) }
  }, (t, parts) => {
    const { D, horizon } = grownCamera()
    t.above('the camera past the growth\'s horizon, r_s', D, horizon)
    const found = parts.filter(Boolean)
    for (const { said, passes } of found) t.is(said, passes, true)
    t.is('images found, both of each place', found.length, 12)
    t.above('of them light that left from past the growth\'s horizon', found.filter(one => one.beyond).length, 0)
    t.below(`the camera ${D.toFixed(1)} r_s off, the horizon ${horizon.toFixed(1)}: the image off the arrival of the light followed finely, px`, Math.max(...found.map(one => one.off)), 0.5)
  })

  // The image of a place carried with the growth as the step solves it (mcVittieTime and pastPlace of the card,
  // comovingLightTime its law): Schwarzschild's path through the place, b' found by halving on the ray from the camera
  // (a ray that falls in stands nearer), and whether its light passed the ray's nearest point on the way: the ray turns
  // back out by the sweep's end
  const staticPath = (u, at, psi) => {
    let inside = 1e-3
    let outside = 1 / (at * Math.sqrt(1 - at))
    const slope = b => Math.sqrt(Math.max(1 / (b * b) - u * u + u * u * u, 0))
    for (let i = 0; i < 60; i++) {
      const b = 0.5 * (inside + outside)
      if (rayAt(u, slope(b), psi) > at) inside = b
      else outside = b
    }
    const b = 0.5 * (inside + outside)
    return { b, turned: b > CRITICAL_IMPACT && rayAt(u, slope(b), psi) < rayAt(u, slope(b), psi - 1e-4) }
  }

  law('The light of an image takes by McVittie\'s clock to the camera that moves with the growth what its ray followed back from that camera takes, within 0.05 r_s / c: comovingLightTime, Schwarzschild\'s time along the path of b\' with the growth\'s legs in closed form, against comovingBack\'s time stepped along the ray, rays from just outside the shadow to 1.4 radians from the hole, swept back 0.5, 1.5 and 3 radians, at Expansion 1.2, 3 and 10 round the default hole', t => {
    const u0 = cameraOf(8)
    for (const expansion of [1.2, 3, 10]) {
      const { u, g } = comovingCamera(u0, expansion * crossingOf(8))
      const edge = Math.atan(comovingShadow(u, g))
      let worst = 0
      let rays = 0
      for (const share of [1.05, 1.3, 2]) {
        const theta = Math.min(share * edge, 1.4)
        // Kottler's E / L of the ray, and b' = L / sqrt(E^2 + (g L)^2) (comovingRay)
        const e = (Math.sqrt(1 - u) + g * Math.cos(theta) / u) * u / Math.sin(theta)
        const b = 1 / Math.sqrt(e * e + g * g)
        for (const sweep of [0.5, 1.5, 3]) {
          const ray = comovingBack(theta, u, g, sweep)
          if (!ray || ray.fell) continue
          const time = comovingLightTime(ray.at, b, 1 / u, g, ray.turned)
          t.is(`Expansion ${expansion}, ${theta.toFixed(3)} radians from the hole, swept ${sweep}: a light time`, time < Infinity, true)
          rays++
          worst = Math.max(worst, Math.abs(time - ray.back))
        }
      }
      t.above(`Expansion ${expansion}: rays read`, rays, 3)
      t.below(`Expansion ${expansion}, the camera ${(1 / u).toFixed(1)} r_s off: McVittie's time off the ray's, r_s / c`, worst, 0.05)
    }
  })

  // Far from the hole McVittie's light time is the flat FLRW one of the frame that moves with the space, the time the
  // step's solve is to find (45 to 250 frames at Expansion -0.3). A place R_p r_s from the hole at its light's leaving,
  // the camera R_c from it now, the space's scale e^(g t): its comoving distance from the camera along the radius, R_c
  // - R_p e^(g T), is light's (e^(g T) - 1) / g, so e^(g T) = (R_c + 1 / g) / (R_p + 1 / g)
  law('In a shrinking space the light of a place far from a still hole takes the time of the space that moves with it: comovingLightTime along the radius out to the camera, at g = -1e-4 and -5e-4 r_s / c with the camera 1 000 r_s off and the place 300 and 700 r_s from the hole, is FLRW\'s ln((R_c + 1 / g) / (R_p + 1 / g)) / g, within 1% and the few r_s / c of Schwarzschild\'s delay', t => {
    const camera = 1000
    for (const g of [-1e-4, -5e-4]) {
      for (const place of [300, 700]) {
        const out = comovingLightTime(1 / place, 1e-3, camera, g, false)
        const schwarzschildOut = comovingLightTime(1 / place, 1e-3, camera, 0, false) - (camera - place)
        t.within(`g ${g}, the place ${place} r_s out from the hole toward the camera: r_s / c`, out - schwarzschildOut, Math.log((camera + 1 / g) / (place + 1 / g)) / g, 0.01)
      }
    }
  })

  // Far from the hole McVittie's space is de Sitter's, which flat FLRW slices too: a camera and a place that move with
  // the space, the camera D = 1 from the hole, H D its speed (the default hole's comoving cameras' g / u), the place at
  // comoving x, its light leaving at the scale a_e = 1 / (1 + H chi), chi = |x - x_c| light's comoving way. The FLRW
  // observer sees it along x - x_c, at a solid angle 1 / (a_e chi)^2 for a body of unit size. The scene draws it on the
  // straight line in the hole's static measure to where it stood, a_e x (Kottler's light runs straight in R and phi
  // with no mass), and turns that line's angle from the hole by comovingSeen; its disc is the straight line's at that
  // depth, stretched by comovingSeen's map (footprint, imageGain)
  const flrwPlaces = [[0, 0.001, 0.2], [0.2, 0, 0], [0.32, 0.16, -0.2], [0, 0.24, 0.4], [0.12, 0.12, -0.6], [0.4, 0, 0], [0, 0.08, -0.8]]
  const flrwSeen = (beta, x) => {
    const rs = 1e-9
    const xc = [0, 0, -1]
    const H = beta
    const d = x.map((v, i) => v - xc[i])
    const chi = Math.hypot(...d)
    const ae = 1 / (1 + H * chi)
    if (!(ae > 0)) return null
    const angleOf = p => Math.acos(p[2] / Math.hypot(...p))
    const at = x.map(v => v * ae)
    const line = at.map((v, i) => v - xc[i])
    const depth = Math.hypot(...line)
    const alpha = angleOf(line)
    const turned = a => { const c = comovingSeen(Math.sin(a), Math.cos(a), rs, H * rs); return c && Math.atan2(c.sine, c.cosine) }
    const seen = turned(alpha)
    const step = 1e-5
    const slope = (turned(alpha + step) - turned(alpha - step)) / (2 * step)
    const stretch = alpha > 1e-3 ? slope * Math.sin(seen) / Math.sin(alpha) : slope * slope
    // b: the impact parameter b' of its straight line (Kottler's path is Schwarzschild's of it, comovingRay)
    return { nature: angleOf(d), seen, straight: alpha, share: stretch / depth ** 2 * (ae * chi) ** 2, b: Math.hypot(xc[1] * at[2] - xc[2] * at[1], xc[2] * at[0] - xc[0] * at[2], xc[0] * at[1] - xc[1] * at[0]) / depth }
  }
  // imageSpread: the step's share of an image's area the camera that moves with the growth sees, as a card works it
  const spreadRun = readGlsl(cutFunction(m.webgl_shaders.BEHIND_GLSL, 'imageSpread', []).text, CARD)
  const spreadOf = (g, b) => spreadRun({ g, b }, 'imageGrowth = g; float spread = imageSpread(b);', ['spread'])[0]
  // The default hole seen 28.87 r_s off, its growth 0.0257 a unit of Expansion, as the mirror rows' comoving cameras
  const flrwBetas = () => [1.2, 3, 10, -0.3, -1].map(expansion => comovingCamera(1 / 28.87, 0.02567 * expansion)).filter(({ u, g }) => !pastHorizon(u, g)).map(({ u, g }) => g / u)
  law('A camera that moves with the space sees a place far from a still hole where the FLRW observer that moves with it does, to 0.01 degree, at the default hole\'s comoving cameras growing (Expansion 1.2, 3, 10) and shrinking (-0.3, -1): its straight line in the hole\'s measure turned by comovingSeen. Shrinking, that turn draws the picture in toward the hole, so a place the straight line puts past the frame\'s edge is seen inside it, and the step cuts a stroke where the rays put it (stroke, seenStroke)', t => {
    for (const beta of flrwBetas()) {
      let drawnIn = 0
      for (const x of flrwPlaces) {
        const seen = flrwSeen(beta, x)
        if (!seen) continue
        t.within(`H D ${beta.toFixed(3)}, the place at ${x.join(', ')}: degrees from the hole`, seen.seen / DEGREE, seen.nature / DEGREE, 0.01)
        drawnIn = Math.max(drawnIn, beta < 0 ? seen.straight / seen.seen : 0)
      }
      if (beta < -0.2) t.above(`H D ${beta.toFixed(3)}: the most the turn draws a place in toward the hole, the straight line's angle over the seen`, drawnIn, 1.2)
    }
  })
  law('A camera that moves with the space sees a body far from a still hole as large as the FLRW observer does, within 0.5% of its solid angle, at the default hole\'s comoving cameras growing (Expansion 1.2, 3, 10) and shrinking (-0.3, -1): its disc at the straight line\'s depth in the hole\'s measure stretched by comovingSeen\'s map and by the share of it Kottler\'s measure leaves (imageSpread, as a card works it), against 1 / (a_e chi)^2. Without that share the image was drawn up to 37% too large at -1, 7% at 10', t => {
    // r_s a thousandth of the camera's distance: g and b in r_s as the step holds them
    const rs = 1e-3
    for (const beta of flrwBetas()) {
      for (const x of flrwPlaces) {
        const seen = flrwSeen(beta, x)
        if (seen) t.within(`H D ${beta.toFixed(3)}, the place at ${x.join(', ')}: the solid angle drawn over FLRW's`, seen.share * spreadOf(beta * rs, seen.b / rs), 1, 0.005)
      }
    }
  })

  // A frame of the step's far clock between two of its slices (sliceLead: t_far = e t + k(R)). The camera stands at the
  // same distance every frame, so its moment moves cameraSpan of McVittie's clock; a place carried with the growth
  // moves along McVittie's comoving line, dR / dt = g R s, its far clock s / pace of McVittie's (shellPace). Taken back
  // one frame on the slice, from the camera's moment less the slice's lead where it stands, it is where that line put
  // it when cameraSpan less the lead's change is the line's own McVittie time over the frame
  const spanRun = readGlsl(cutFunction(m.webgl_shaders.BEHIND_GLSL + m.step_retarded.RETARDED_GLSL, 'cameraSpan', []).text
    .replaceAll('s_holeLift', 'holeLift').replaceAll('s_holeTurn', 'holeTurn').replace('float cameraSpan', 'float holeLift = 0.0;\n  float holeTurn = 0.0;\n  float cameraSpan'), CARD)
  law('A place carried with the growth, taken one frame back on the step\'s slice, stands where McVittie\'s comoving line put it a frame before: the camera\'s moment a frame back (cameraSpan, as a card works it) less the change of the slice\'s lead (sliceLead) between the two places is the McVittie time the line takes over that frame of the far clock, within 0.2% of it, at the default hole\'s comoving cameras from Expansion -3 to 10, places 1.5 to 200 r_s off and frames of 0.25 to 4 60 Hz frames. Before, the comoving line\'s span pace / s at the camera left the stroke\'s start 1 / e behind (1.46 at Expansion -1), a third of a frame\'s move, the dashes of a shrinking space', t => {
    const { turnaroundLift, shellPace, PHOTON_SPHERE } = m.units
    let cameras = 0
    for (const expansion of [-3, -1, -0.3, 0.3, 1.2, 3, 10]) {
      const { u, g } = comovingCamera(1 / 28.87, 0.02567 * expansion)
      if (pastHorizon(u, g)) continue
      cameras++
      const lift = turnaroundLift(Math.abs(g))
      const camera = 1 / u
      for (const frame of [0.25, 1, 4]) {
        // a frame in r_s / c: the default hole's light crosses its r_s in 30 60 Hz frames
        const span = frame / 30
        const [moment] = spanRun({ g, lift, turn: PHOTON_SPHERE + lift, span },
          'imageGrowth = g; holeLift = lift; holeTurn = turn; float moment = cameraSpan(span, vec4(0.0, 0.0, 1.0, 1.0), vec3(0.0, 0.0, 1.0));', ['moment'])
        for (const R of [1.5, 3, 6, 12, 40, 200]) {
          if (!(1 - 1 / R - (g * R) ** 2 > 0)) continue
          // The line's McVittie time over the frame and where it took the place, its far clock s / pace (Simpson's)
          let along = 0
          let r = R
          const steps = 64
          const h = span / steps
          const rate = x => shellPace(x, lift) / Math.sqrt(1 - 1 / x)
          for (let i = 0; i < steps; i++) {
            const k1 = rate(r)
            const mid = r * Math.exp(g * Math.sqrt(1 - 1 / r) * 0.5 * h * k1)
            const k2 = rate(mid)
            const dt = h * k2
            r *= Math.exp(g * Math.sqrt(1 - 1 / mid) * dt)
            along += dt
          }
          const back = moment + sliceLead(r, camera, g) - sliceLead(R, camera, g)
          t.within(`Expansion ${expansion}, a frame of ${frame}, ${R} r_s off: the McVittie time a frame back on the slice over the line's`, back, along, 0.002)
        }
      }
    }
    t.above('comoving cameras read', cameras, 5)
  })

  // Near the hole the same share by the ray followed directly.
  // - The comoving camera's ray of the angle theta is the static ray of b' (comovingRay; Kottler's path is
  //   Schwarzschild's of b', Islam 1983), followed back psi round the hole to the body, found by halving theta
  // - There the observer at rest in Kottler's well, f = 1 - r_s / R - (g R)^2, sees the ray at sin = L sqrt(f) / (R E),
  //   E = sqrt(1 - r_s / D) + g D cos(theta), L = D sin(theta); the step's map took the body square to it as
  //   Schwarzschild's observer sees the same path, at b' sqrt(1 - r_s / R) / R. A neighbouring ray stands d R / sqrt(f)
  //   times the sine off it, so the image holds the ratio of the two of the area the map gave it
  // - Against imageSpread of the b' the step's own solve finds (imageShift), to 1%: the share takes b' (g b')^2 / (1 -
  //   (g b')^2) times over, 2.2 at g b' 0.83, and the solve leaves b' 0.16% off the ray's own there (Expansion -1, a
  //   body 6 r_s off 40 degrees round)
  const nearText = cutFunction(m.webgl_shaders.BEHIND_GLSL, 'imageSpread', ['imageShift']).text
  const nearRun = readGlsl(nearText, { ...CARD, uniforms: imageTable })
  const nearSpread = (D, g, r, psi) => {
    const u = 1 / D
    const meets = theta => {
      const ray = comovingRay(Math.sin(theta), Math.cos(theta), u, g)
      return rayAt(u, slopeFrom(u, Math.atan2(ray.sine, ray.cosine)), psi)
    }
    let inside = 1e-6
    let outside = 0.5 * Math.PI
    for (let i = 0; i < 60; i++) {
      const theta = 0.5 * (inside + outside)
      if (meets(theta) > 1 / r) inside = theta
      else outside = theta
    }
    const theta = 0.5 * (inside + outside)
    if (!(Math.abs(meets(theta) * r - 1) < 1e-6)) return null
    const E = Math.sqrt(1 - u) + g * D * Math.cos(theta)
    const L = D * Math.sin(theta)
    const bent = L / Math.hypot(E, g * L)
    const fK = 1 - 1 / r - (g * r) ** 2
    const fS = 1 - 1 / r
    // Each observer's distance of a neighbouring ray square to this one, per d R: its sine over sqrt(f)
    const direct = (L / (r * E)) / (bent / r)
    const x = r * Math.sin(psi)
    const z = D - r * Math.cos(psi)
    const inputs = { ax: FOCAL * x / z, away: z, hz: FOCAL * CRITICAL_IMPACT / D, hw: D, ez: FOCAL, g }
    const run = 'imageGrowth = g; float seed = 0.0; float stretch = 0.0; vec3 leaving = vec3(0.0); ' +
      'vec2 moved = imageShift(vec2(ax, 0.0), away, vec4(0.0, 0.0, hz, hw), vec3(0.0, 0.0, ez), vec2(0.0), false, seed, true, stretch, leaving); float spread = imageSpread(seed);'
    return fK > 0 && fS > 0 ? [nearRun(inputs, run, ['spread'])[0], 1 / direct] : null
  }
  law('A camera that moves with the space sees a body near a still hole as large as the ray followed directly from it to the body shows it, by the share of the static map\'s area Kottler\'s observer at rest there keeps (imageSpread), within 1%: the primary image of a body 3 to 12 r_s from the default hole, 40 to 150 degrees round it, at Expansion 1.2, 3, -0.3 and -1', t => {
    let bodies = 0
    for (const { u, g } of [1.2, 3, -0.3, -1].map(expansion => comovingCamera(1 / 28.87, 0.02567 * expansion)).filter(({ u, g }) => !pastHorizon(u, g))) {
      for (const r of [3, 6, 12]) {
        for (const degrees of [40, 90, 150]) {
          const pair = nearSpread(1 / u, g, r, degrees * DEGREE)
          if (!pair) continue
          bodies++
          t.near(`g ${g.toFixed(4)}, a body ${r} r_s from the hole, ${degrees} degrees round it: the share of its image's area`, pair[0], pair[1], 0.01)
        }
      }
    }
    t.above('bodies a ray of the camera meets', bodies, 20)
  })

  // The step's place stands on its far clock's slice of the frame's end, sliceLead later by McVittie's clock than the
  // camera's moment there: the place comovingImage names at 1 / `now` on McVittie's slice is carried on along its
  // comoving line to where the step has it, R_p = comovingPast(1 / now, -sliceLead(R_p)), and the step takes it back
  // from there by its light's time and that lead
  law('The step draws a place carried with the growth where comovingImage sees it, within half a pixel: the place on the step\'s far clock\'s slice, its light time by McVittie\'s clock (comovingLightTime) and the place taken back along its comoving line (comovingPast) by that time and the slice\'s lead there (sliceLead), solved for where its light left, that place\'s path seen by the comoving camera (comovingSeen), at Expansion 3 and 10 round the default hole, the camera past the growth\'s horizon, places past that horizon and between it and the camera, 30, 90 and 150 degrees round, their primary images', t => {
    const u0 = cameraOf(8)
    for (const expansion of [3, 10]) {
      const { u, g } = comovingCamera(u0, expansion * crossingOf(8))
      const D = 1 / u
      const horizon = 1 / growthHorizon(g)
      let worst = 0
      let images = 0
      for (const now of [1.2 * horizon, 0.5 * (horizon + D)]) {
        // Carried on by the slice's lead at its own radius
        let stepped = now
        for (let k = 0; k < 40; k++) stepped = 1 / comovingPast(1 / now, -sliceLead(stepped, D, g), g)
        const lead = sliceLead(stepped, D, g)
        for (const psi of [30 * DEGREE, 90 * DEGREE, 150 * DEGREE]) {
          const seen = comovingImage(u, g, 1 / now, psi, false)
          if (!seen) continue
          // s = T(place(s)), halved from now back to where the place's line leaves the hole's horizon
          const timeAt = back => {
            const at = comovingPast(1 / stepped, back + lead, g)
            const { b, turned } = staticPath(u, at, psi)
            return comovingLightTime(at, b, D, g, turned)
          }
          const rapidity = Math.atanh(Math.sqrt(1 - 1 / stepped))
          let low = 0
          let high = Math.max(2 * rapidity / g - lead, 0)
          for (let k = 0; k < 60; k++) {
            const middle = 0.5 * (low + high)
            const time = timeAt(middle)
            if (!(time < Infinity) || time > middle) low = middle
            else high = middle
          }
          const back = 0.5 * (low + high)
          const { b } = staticPath(u, comovingPast(1 / stepped, back + lead, g), psi)
          const sine = b * u * Math.sqrt(1 - u)
          const drawn = comovingSeen(sine, Math.sqrt(1 - sine * sine), u, g)
          t.is(`R ${now.toFixed(1)} r_s, ${Math.round(psi / DEGREE)} degrees: the step's image on the camera's sky`, drawn !== null, true)
          if (!drawn) continue
          images++
          worst = Math.max(worst, FRAME_FOCAL * Math.abs(drawn.sine / drawn.cosine - Math.tan(seen.theta)))
        }
      }
      t.above(`Expansion ${expansion}: images read`, images, 3)
      t.below(`Expansion ${expansion}, the camera ${D.toFixed(1)} r_s off, the horizon ${horizon.toFixed(1)}: the step's image off comovingImage's, px`, worst, 0.5)
    }
  })

  // The blast's echo seen from the camera that moves with the growth (echoGrain and echoLine of blast_echo.ts).
  // - The grain is where the comoving camera's ray followed back (comovingBack) first meets the sheet, its light's time
  //   McVittie's along that ray
  // - The blast's radial light runs by McVittie's clock, dt / dR = 1 / (s (s + g R)), summed finely
  // - The camera's comoving line is taken back (comovingPast) to where it saw the blast's own light, the step's far
  //   clock along it e (t + sliceLead), the clock the scene's fronts run by
  // - tau by McVittie's clock is the ray's time plus the blast's to the grain less its time to where the camera stood
  //   then, and the card hands the far clock's run over it
  law('A camera that moves with the growth sees a grain of the blast\'s dust lit when the blast\'s light gets there: round the default hole at Expansion 1.2, 3 and 10, r_s worked out from the shadow Size draws, sheets 5 radii in front of the blast, at it and 5 behind, pixels from 1.05 to 6 of the shadow\'s angle, the front 10 and 60 r_s / c of the step\'s far clock past the camera\'s sight of the blast: the card\'s echoGrain hands the grain where the comoving camera\'s ray followed back meets the sheet, its direction round the blast within 0.002 and its distance and seen time together within 2% (F11\'s bar), that time the far clock\'s run along the camera\'s comoving line over McVittie\'s; and echoLine\'s carry and McVittie\'s time since the blast was seen within 1e-4 of their own', t => {
    const { SHADOW_RADII, PHOTON_SPHERE, turnaroundLift, grownHorizon } = m.units
    const { echoLine } = m.blast_echo
    const grainRun = readGlsl(cutFunction(m.webgl_shaders.compositeEchoFragmentShaderSource, 'echoGrain').text, CARD)
    // McVittie's time of the blast's radial light from `from` to `to` r_s, below 0 inward: midpoints in ln R
    const radial = (from, to, g) => {
      const a = Math.log(from)
      const b = Math.log(to)
      const n = 20000
      let sum = 0
      for (let i = 0; i < n; i++) {
        const r = Math.exp(a + (i + 0.5) * (b - a) / n)
        const s = Math.sqrt(1 - 1 / r)
        sum += r / (s * (s + g * r))
      }
      return sum * (b - a) / n
    }
    // Where the comoving camera's ray theta from the hole first meets the sheet `depth` toward the camera; null where
    // its sky or the hole comes first
    const grainOf = (theta, u, g, depth) => {
      const along = sweep => {
        const ray = comovingBack(theta, u, g, sweep)
        return ray && !ray.fell ? ray : null
      }
      let low = 0
      for (let sweep = 0.01; sweep < Math.PI; sweep += 0.01) {
        const ray = along(sweep)
        if (!ray) return null
        if (Math.cos(sweep) / ray.at > depth) {
          low = sweep
          continue
        }
        let a = low
        let b = sweep
        for (let k = 0; k < 50; k++) {
          const middle = 0.5 * (a + b)
          const there = along(middle)
          if (!there) return null
          if (Math.cos(middle) / there.at > depth) a = middle
          else b = middle
        }
        const met = along(b)
        return met ? { side: Math.sin(b) / met.at, from: 1 / met.at, back: met.back } : null
      }
      return null
    }
    const u0 = cameraOf(8)
    for (const expansion of [1.2, 3, 10]) {
      const { u, g } = comovingCamera(u0, expansion * crossingOf(8))
      const D = 1 / u
      const lift = turnaroundLift(g)
      const turn = PHOTON_SPHERE + lift
      const e = Math.sqrt(lift / turn)
      const deep = grownHorizon(g)
      // The far clock's run along the camera's line over the last `back` of McVittie's
      const farRun = back => e * (back + sliceLead(1 / comovingPast(u, back, g), D, g))
      const edge = Math.atan(comovingShadow(u, g))
      let worstWay = 0
      let worstTime = 0
      let grains = 0
      for (const run of [10, 60]) {
        // McVittie's time since the camera saw the blast (by halving) and the carry
        let low = 0
        let high = run / e
        for (let k = 0; k < 60; k++) {
          const middle = 0.5 * (low + high)
          if (farRun(middle) < run) low = middle
          else high = middle
        }
        const since = 0.5 * (low + high)
        const carry = radial(1 / comovingPast(u, since, g), D, g)
        const lined = echoLine(D, g, lift, deep, run, true, new Float64Array(3))
        t.within(`Expansion ${expansion}, the front ${run} r_s / c on: echoLine's McVittie time since the blast was seen, a share`, lined[1] / since, 1, 1e-4)
        t.within(`Expansion ${expansion}, the front ${run} r_s / c on: echoLine's carry, a share`, lined[2] / carry, 1, 1e-4)
        const uniforms = { u_traceGrowth: [g, growthHorizon(g)], u_echoGrowth: [carry, lift, turn, deep] }
        for (const radii of [5, 0, -5]) {
          const depth = radii * SHADOW_RADII
          for (const share of [1.05, 1.3, 2, 4, 6]) {
            const theta = share * edge
            if (!(theta < 1.4)) continue
            const seen = grainOf(theta, u, g, depth)
            if (!seen) continue
            const tau = seen.back - radial(Math.min(seen.from, D), Math.max(seen.from, D), g) * Math.sign(D - seen.from) + carry
            const delay = farRun(tau)
            const [way, from, both] = grainRun({ slope: Math.tan(theta), u, depth }, 'vec3 grain = echoGrain(slope, u, depth, 1.0);',
              ['grain.x / max(grain.y, 1.0)', 'grain.y', 'grain.y + grain.z'], uniforms)
            t.above(`Expansion ${expansion}, sheet ${radii} radii, ${share} of the shadow's angle: the card finds the grain`, from, 0)
            grains++
            worstWay = Math.max(worstWay, Math.abs(way - seen.side / Math.max(seen.from, 1)))
            worstTime = Math.max(worstTime, Math.abs(from - seen.from) / seen.from, Math.abs(both - (seen.from + delay)) / Math.abs(seen.from + delay))
          }
        }
      }
      t.above(`Expansion ${expansion}: grains read`, grains, 10)
      t.below(`Expansion ${expansion}, the camera ${D.toFixed(1)} r_s off: the grain's direction round the blast off the ray's`, worstWay, 0.002)
      t.below(`Expansion ${expansion}: the grain's distance and seen time off the ray's and the clocks', a share`, worstTime, 0.02)
    }
  })

  law('The camera that moves with the growth keeps the growth under Nariai\'s for any shadow under the frame: at Expansion 128 and -215 round a hole of Size 102, and round the default hole, r_s worked out from the shadow leaves H r_s / c under GROWN_MOST', t => {
    for (const [size, expansion] of [[102, 128], [102, -215], [8, 128], [8, -215]]) {
      const u0 = cameraOf(size)
      const g0 = Math.abs(expansion) * crossingOf(size)
      const { u, g } = comovingCamera(u0, g0)
      t.below(`Size ${size}, Expansion ${expansion} (${g0.toFixed(2)} with Size's r_s at no growth): the growth`, g, m.units.GROWN_MOST)
      t.near(`Size ${size}, Expansion ${expansion}: the shadow seen, px`, FRAME_FOCAL * comovingShadow(u, g), FRAME_FOCAL * shadowSeen(u0), 1e-6)
    }
  })

  law('The lens sees the hole from the scene\'s own camera, as far off as the frame draws it, and hands the shadow where the ray followed directly from there falls in, within a pixel: smaller than the projection of SHADOW_RADII r_s near the hole, and that projection far off', t => {
    // A 1920 x 1080 frame's focal length is half its long side; the hole's direction off the camera's axis makes it
    // farther than its depth
    const focal = 960
    let gap = 1
    for (const [name, over] of [['Size 30%', { blackHoleSize: 30 }], ['the default hole, Size 8%', {}], ['Size 8% with the camera 6 radii nearer', { cameraMoveIn: 6 }],
      ['Size 2%', { blackHoleSize: 2 }], ['Size 0.3%', { blackHoleSize: 0.3 }]]) {
      const { composite } = frameOf(m, { fieldEnabled: false, cameraFloat: 0, ...over })
      const slant = Math.hypot(1, (composite.holeX - 960) / focal, (composite.holeY - 540) / focal)
      const u = composite.holeProjected / (CRITICAL_IMPACT * focal * slant)
      t.near(`${name}: the lens's camera, 1 / r_s from the hole, against the frame's (${(1 / u).toFixed(1)} r_s)`, composite.traceU, u, 1e-12)
      t.near(`${name}: the shadow handed, pixels, against the edge the ray followed directly draws from there`, composite.horizon, focal * shadowThrough(u), 1)
      gap = 1 - composite.horizon / composite.holeProjected
      t.above(`${name}: the share by which it is smaller than the projection of SHADOW_RADII r_s (${composite.holeProjected.toFixed(2)} px)`, gap, 0)
    }
    t.below('the same share 770 r_s away, Size 0.3%', gap, 0.001)
  })

  law('A hole\'s Einstein ring is where the ray followed directly from the camera comes from straight behind the hole, from 2 r_s to 100 000: near a hole it is no point mass\'s, whose ring goes as the root of the mass', t => {
    // What the engine draws both holes' rings by
    const ring = u => shadowSeen(u) * ringRatio(u)
    for (const far of [2, 5.2, 8, 28.87, 115.5, 1e3, 1e5]) {
      t.within(`the ring a camera ${far} r_s from the hole sees, over its focal length`, ring(1 / far), ringThrough(1 / far), 1e-5)
    }
    // A hole a quarter as heavy as the first, as far from the camera: 0.5 of the first's ring far off, the point mass's
    // root of the mass, and less near, where the first is a strong lens. The camera stands 28.9 r_s from the default
    // hole (Size 8% on a 1920 x 1080 frame), 2 r_s from one as large as the frame
    const u = cameraAt(0.08 * 1080 / CRITICAL_IMPACT, 960)
    t.near('the scene\'s camera round the default hole, r_s from it', 1 / u, 28.87, 0.01)
    for (const [where, at] of [['10 000 r_s', 1e-4], ['1000 r_s', 1e-3], ['the default hole\'s 28.9 r_s', u], ['5.2 r_s', 1 / 5.2], ['the nearest camera\'s 2 r_s', 0.5]]) {
      const direct = ringThrough(0.25 * at) / ringThrough(at)
      t.within(`a quarter as heavy from ${where}: its ring over the first's (the ray's ${direct.toFixed(4)})`, ring(0.25 * at) / ring(at), direct, 1e-5)
    }
    t.within('far off, 10 000 r_s, that is the point mass\'s root of the mass', ring(0.25e-4) / ring(1e-4), 0.5, 0.01)
  })

  law('Einstein Radius draws the ring it asks for at the same shadow, the ray followed directly from the lens\'s own camera coming there from straight behind the hole, and at nature\'s values the lens has no knob\'s numbers', t => {
    const scene = { fieldEnabled: false, cameraFloat: 0, companionSize: 0 }
    const nature = frameOf(m, scene).composite
    t.is('the knobs\' ring at nature\'s values, which shuts their block', nature.holeLens.ring, 0)
    const { einstein, horizon } = nature
    for (const wider of [0.2, 0.6, 1.5, 4]) {
      const { composite } = frameOf(m, { ...scene, lensingRing: wider })
      t.is(`Einstein Radius ${wider}: the shadow, pixels`, composite.horizon, horizon)
      t.within(`Einstein Radius ${wider}: the ring handed, over nature's`, composite.einstein / einstein, wider, 1e-5)
      t.within(`Einstein Radius ${wider}: the ring of the ray followed directly from the lens's camera, pixels`, 960 / composite.holeLens.aim * ringThrough(composite.holeLens.camera), composite.einstein, 1e-5)
      t.is(`Einstein Radius ${wider}: the ring matter's images go by`, composite.einsteinMass, einstein)
      t.is(`Einstein Radius ${wider}: the camera the disc and the grid are seen from`, composite.traceU, nature.traceU)
    }
    const most = frameOf(m, { ...scene, blackHoleSize: 2, lensingRing: 9 }).composite
    t.near('the widest ring round a hole of Size 2% is held at the farthest camera, r_s', 1 / most.holeLens.camera, 3000, 1)
    t.is('no knob beside a second hole', frameOf(m, { ...scene, companionSize: 0.5, lensingRing: 2 }).composite.holeLens.ring, 0)
    t.is('Einstein Radius 0 is no lens', frameOf(m, { ...scene, lensingRing: 0 }).composite.einstein, 0)
  })

  law('The Free Lens shows what lies right behind it on its ring, whatever its core and falloff, a point mass\'s two images where the lens equation puts them, and a stretched mass\'s cross on its axes', t => {
    const run = readGlsl(cutFunction(m.composite_shader.compositeFragmentShaderSource, 'freeLensSeen').text)
    // Round a middle at (500, 300), its ring 100 pixels: where the light of a pixel comes from, both from the middle
    const seen = ({ power = 1, core = 0, stretch = 0, twist = 0 }, at) => run({ x: 500 + at[0], y: 300 + at[1] }, 'vec2 from = freeLensSeen(vec2(x, y));', ['from.x', 'from.y'],
      { u_freeLens: [500, 300, 100, 1], u_freeLensShape: [power, core, stretch, twist], u_freeLensWay: [1, 0, 0, 0] }).map((value, c) => value - [500, 300][c])
    for (const [name, over] of [['a point mass', {}], ['a soft core', { core: 0.25 }], ['a halo', { power: 0.5 }], ['a bubble', { power: 4, core: 0.04 }]]) {
      for (const turn of [0.3, 2, 4]) {
        const from = seen(over, [100 * Math.cos(turn), 100 * Math.sin(turn)])
        t.near(`${name}, ${turn} radians round its ring: how far from its middle the light comes from, pixels`, Math.hypot(...from), 0, 0.01)
      }
    }
    // y = x - 1 / x: a thing half a ring off is seen at (0.5 +- sqrt(4.25)) / 2 rings
    for (const sign of [1, -1]) t.near('a point mass\'s image of a thing half a ring off, pixels', seen({}, [50 * (0.5 + sign * Math.sqrt(4.25)), 0])[0], 50, 0.01)
    // On an axis of a stretched point mass x^2 = 1: all four images of what lies behind its middle stand on the ring
    for (const at of [[100, 0], [-100, 0], [0, 100], [0, -100]]) t.near(`a stretched mass: the light at ${at}, pixels from the middle`, Math.hypot(...seen({ stretch: 0.4 }, at)), 0, 0.01)
    t.above('and off its axes the ring is broken: the light there comes from beside the middle, pixels', Math.hypot(...seen({ stretch: 0.4 }, [70.7, 70.7])), 20)
    const wound = seen({ twist: 0.5 }, [300, 0])
    t.near('Twist: the turn three rings out, a fifth of the ring\'s, radians', Math.atan2(wound[1], wound[0]), 0.1, 1e-3)
  })

  law('The traced disc\'s ray stands where the ray followed directly does, at every angle round the hole', t => {
    for (const [name, theta] of RAYS) {
      const ray = discRay(Math.tan(theta / 2), CAMERA)
      const slope = slopeFrom(CAMERA, theta)
      // A turn and a half is as far as the disc's three crossings go
      let worst = 0
      let there = 0
      let wrong = 0
      for (let phi = 1 / 3; phi < 3 * Math.PI; phi += 1 / 3) {
        const direct = rayAt(CAMERA, slope, phi)
        const radius = discRadius(ray, phi)
        const gone = direct === 0 || direct === Infinity
        if (gone !== (radius === 0)) wrong++
        if (gone || radius === 0) continue
        there++
        worst = Math.max(worst, Math.abs(1 / radius - direct))
      }
      t.is(`angles at which the ray at ${name} is there for one and gone for the other`, wrong, 0)
      t.below(`r_s / r of the ray at ${name}, its farthest from the direct ray's over ${there} angles`, worst, 1e-6)
    }
  })

  // The photon ring is the second and later images of what shines: under the traced disc the disc's own crossings past
  // its first, so the line drawn at the shadow's edge keeps no light of its own
  law('Under the traced disc the photon ring is the disc\'s own: its third crossing lies within 2.5% of the shadow\'s edge all round at any tilt, its second within 14% face on, brighter where the gas comes on, and advance hands the drawn ring no light of its own', t => {
    const { discCrossings, discShift } = m.disc_trace
    const { LAST_ORBIT } = m.units
    const DISC_OUT = 20
    for (const tilt of [0, 30, 60, 80, 89]) {
      const widest = [0, 0]
      const missed = [0, 0]
      for (let round = 0; round < 360; round += 5) {
        const met = [false, false]
        for (let k = 0; k <= 3000; k++) {
          const share = 1 + 0.3 * k / 3000 + 1e-7
          const theta = Math.asin(share * CRITICAL_IMPACT * CAMERA * Math.sqrt(1 - CAMERA))
          const crossings = discCrossings(Math.tan(theta / 2), CAMERA, Math.sin(tilt * DEGREE) * Math.cos(round * DEGREE), Math.cos(tilt * DEGREE))
          for (const i of [1, 2]) {
            const r = crossings[i].radius
            if (r < LAST_ORBIT || r > DISC_OUT) continue
            met[i - 1] = true
            widest[i - 1] = Math.max(widest[i - 1], share)
          }
        }
        for (const i of [0, 1]) if (!met[i]) missed[i]++
      }
      t.is(`directions round the hole, of 72, where no third crossing meets the disc at tilt ${tilt}`, missed[1], 0)
      t.below(`the farthest the third crossing meets it, in the shadow's radii, at tilt ${tilt}`, widest[1], 1.025)
      t.is(`directions where no second crossing meets it at tilt ${tilt}`, missed[0], 0)
      if (tilt === 0) t.below('the farthest the second crossing meets it face on, in the shadow\'s radii', widest[0], 1.14)
    }
    // A ring pixel's ray has an angular momentum of b sin(tilt) about the axis, + on the side the gas comes toward the
    // camera; its light goes as g^4 (discShift takes M: the radius and the momentum twice their Schwarzschild radii,
    // the last orbit at 6 M)
    const b = CRITICAL_IMPACT
    for (const r of [LAST_ORBIT, 6, DISC_OUT]) {
      const shift = side => discShift(2 * r, 2 * side * b * Math.sin(80 * DEGREE), 0, 0, Math.sqrt(2 * LAST_ORBIT))
      const sides = (shift(1) / shift(-1)) ** 4
      t.above(`the ring's light on the approaching side over the receding at ${r} r_s, seen 10 degrees above the disc`, sides, 1)
    }
    // The Traced Disc preset's flow, drawn into the map, and the drawn ring's light with nothing falling in
    const DISC = { fieldEnabled: false, cameraYaw: 0, cameraPitch: -80, flowA: 1, flowACount: 3000, flowAFrom: 4.5, flowATo: 1.2, flowASpread: 2, flowASwirl: 0.6, flowAThick: 0 }
    const base = m.particle_store.useParticleStore.getState().ringBase
    for (const share of [0, 0.5, 1]) {
      const composite = frameOf(m, { ...DISC, flowTrace: share }).composite
      t.is(`the disc's share at Traced Disc ${share}`, composite.discShare, share)
      t.near(`the drawn ring's light with nothing falling in at Traced Disc ${share}`, composite.ringBase, base * (1 - share), 1e-12)
      t.is(`the second hole's ring's at Traced Disc ${share}, which no crossing goes round`, composite.companionRingBase, base)
    }
  })
  // Round a spinning hole the traced disc follows Kerr's ray (disc_kerr.ts), stepped in Mino time. Held against the
  // closed forms it must meet: the ray's direction at infinity (kerrRayFrom, Carlson's integrals and Jacobi's
  // functions) and, round no spin, the equator's crossings (disc_trace.ts, held to the ray followed directly above);
  // and the shader's 32 steps against the same ray taken a hundred times finer
  const { kerrDiscCrossings, DISC_KERR_FLOATS, DISC_KERR_CROSSINGS } = m.disc_kerr
  const { kerrRayFrom } = m.kerr_trace
  const { shadowAngle } = m.lens_trace
  const KERR_OUT = DISC_KERR_CROSSINGS * DISC_KERR_FLOATS + 4
  const FINE = [3200, 0.0035]
  const pixelOf = (psi, chi, spin, incl, u, normal, out, steps, stride) =>
    kerrDiscCrossings(Math.sin(psi), Math.cos(psi), Math.sin(chi), Math.cos(chi), spin, Math.cos(incl), Math.sin(incl), u, normal, out, steps, stride)
  const TILTED = [0.3, 0.2, Math.sqrt(1 - 0.13)]

  law('Round a spinning hole the traced disc follows Kerr\'s ray: taken in fine steps it leaves toward kerrRayFrom\'s direction within 1e-7 at spins 0.5, 0.9 and 0.998, and round no spin it crosses the equator where the closed form does within 1e-6 of a radius or of the share of the pixel\'s angle that moves it as far', t => {
    const fine = new Float64Array(KERR_OUT)
    const from = [0, 0, 0]
    let widest = 0
    let rays = 0
    for (const spin of [0.5, 0.9, 0.998]) {
      for (const incl of [0.3, 1.2, 1.55]) {
        for (const u of [0.05, 0.001]) {
          const shadow = shadowAngle(u)
          for (const share of [1.6, 2.5, 6]) {
            for (const chi of [0.4, 2.0, 3.6, 5.2]) {
              const psi = share * shadow
              if (!kerrRayFrom(Math.sin(psi), Math.cos(psi), Math.sin(chi), Math.cos(chi), spin, Math.cos(incl), Math.sin(incl), u, from)) continue
              pixelOf(psi, chi, spin, incl, u, TILTED, fine, 6000, 0.004)
              const end = DISC_KERR_CROSSINGS * DISC_KERR_FLOATS
              const [x, y, z] = [fine[end], fine[end + 1], fine[end + 2]]
              // The frame's place to the camera's right, up and forward, as kerrRayFrom gives its direction
              const lens = [y, Math.sin(incl) * z - Math.cos(incl) * x, -(Math.sin(incl) * x + Math.cos(incl) * z)]
              widest = Math.max(widest, Math.hypot(lens[0] - from[0], lens[1] - from[1], lens[2] - from[2]))
              rays++
            }
          }
        }
      }
    }
    t.below(`the farthest a ray's end stands from kerrRayFrom's direction, over ${rays} rays`, widest, 1e-7)
    // Round no spin (a ten-millionth), the disc in the equator: each crossing within 30 r_s against the closed form's,
    // rays from inside the shadow to four times it
    let apartMost = 0
    let crossings = 0
    let unmatched = 0
    for (const u of [0.05, 0.003, 1e-5]) {
      for (const incl of [0.2, 0.8, 1.3, 1.5]) {
        for (const share of [0.5, 0.95, 1.001, 1.05, 1.6, 4]) {
          for (const degrees of [5, 95, 230, 355]) {
            const psi = Math.asin(Math.min(share * CRITICAL_IMPACT * u * Math.sqrt(1 - u), 1))
            const chi = degrees * DEGREE
            pixelOf(psi, chi, 1e-7, incl, u, [0, 0, 1], fine, ...FINE)
            // The equator's axis along the pixel's direction on the screen and along the line to the camera
            const closedAt = angle => m.disc_trace.discCrossings(Math.tan(angle / 2), u, Math.sin(incl) * Math.sin(chi), Math.cos(incl))
            const closed = closedAt(psi)
            const moved = closedAt(psi * (1 + 1e-7))
            for (let i = 0; i < DISC_KERR_CROSSINGS; i++) {
              const kerr = fine[i * DISC_KERR_FLOATS] / 2
              const near = closed[i].radius
              const inKerr = kerr > 0 && kerr < 30
              const inClosed = near > 0 && near < 30
              if (inKerr !== inClosed) unmatched++
              if (inKerr && inClosed && moved[i].radius > 0) {
                // As the share of the pixel's angle that moves the closed form's crossing as far: beside the photon
                // sphere the crossings move without bound with that angle
                const rate = Math.abs(moved[i].radius - near) / 1e-7
                apartMost = Math.max(apartMost, Math.abs(kerr - near) / Math.max(rate, near))
                crossings++
              }
            }
          }
        }
      }
    }
    t.is('crossings one finds within 30 r_s and the other does not', unmatched, 0)
    t.below(`the widest share of a radius, or of the pixel's angle, the two part by, over ${crossings} crossings`, apartMost, 1e-6)
  })

  law('The traced disc\'s 32 steps hold each crossing of a spinning hole\'s ray within a thousandth of the pixel\'s angle from the hole, a pixel of a shadow 1000 pixels in radius: where the ray taken a hundred times finer crosses as far from there', t => {
    const coarse = new Float64Array(KERR_OUT)
    const fine = new Float64Array(KERR_OUT)
    const finer = [new Float64Array(KERR_OUT), new Float64Array(KERR_OUT)]
    const placeOf = (out, i) => [1, 2, 3].map(k => out[i * DISC_KERR_FLOATS] * out[i * DISC_KERR_FLOATS + k])
    let widest = 0
    let read = 0
    let unmatched = 0
    for (const spin of [1e-7, 0.9, 0.998]) {
      for (const normal of [[0, 0, 1], [0, 0, -1], TILTED]) {
        for (const incl of [0.3, 1.2, 1.5]) {
          const u = 0.003
          const shadow = shadowAngle(u)
          for (const share of [0.6, 0.85, 1.02, 1.1, 1.3, 1.7, 2.5, 4]) {
            for (const chi of [0.4, 1.7, 3.0, 4.3, 5.6]) {
              const psi = share * shadow
              pixelOf(psi, chi, spin, incl, u, normal, coarse)
              pixelOf(psi, chi, spin, incl, u, normal, fine, ...FINE)
              pixelOf(psi * (1 - 1e-5), chi, spin, incl, u, normal, finer[0], ...FINE)
              pixelOf(psi * (1 + 1e-5), chi, spin, incl, u, normal, finer[1], ...FINE)
              for (let i = 0; i < DISC_KERR_CROSSINGS; i++) {
                const at = i * DISC_KERR_FLOATS
                // Within 60 M of the hole and a tenth of its horizon's radius off it, where the drag winds the place
                // round without end; its neighbours a hundred-thousandth of the angle either way there too. A crossing
                // one step finds and the other does not counts only well inside those bounds
                const horizon = 1 + Math.sqrt(1 - spin * spin)
                const within = (out, low, high) => out[at + 6] > 0 && out[at] > low * horizon && out[at] < high
                if (within(fine, 1.2, 50) && within(finer[0], 1.2, 50) && within(finer[1], 1.2, 50) && coarse[at + 6] === 0) unmatched++
                if (coarse[at + 6] > 0 && within(coarse, 1.2, 50) && fine[at + 6] === 0) unmatched++
                if (!within(fine, 1.1, 60) || !within(finer[0], 1.1, 60) || !within(finer[1], 1.1, 60) || !within(coarse, 1.1, 60)) continue
                const rate = placeOf(finer[1], i).map((value, k) => (value - placeOf(finer[0], i)[k]) / 2e-5)
                const gap = placeOf(coarse, i).map((value, k) => value - placeOf(fine, i)[k])
                widest = Math.max(widest, Math.hypot(...gap) / Math.max(Math.hypot(...rate), 1e-9))
                read++
              }
            }
          }
        }
      }
    }
    t.is('settled crossings the 32 steps find and the fine steps do not, or the other way', unmatched, 0)
    t.below(`the widest gap of the 32 steps' place from the fine one's, as the share of the pixel's angle that moves it as far, over ${read} crossings`, widest, 1e-3)
  })

  law('A disc\'s gas shifts light as Kerr\'s metric says, 1 / (-p . u), within 1e-9: on a circular orbit outside its last stable one and plunging inside it with that orbit\'s energy and angular momentum, round spins 0, 0.9 with it and 0.9 against it; the two meet at the last orbit, and the plunge\'s light goes to nothing at the horizon', t => {
    const { discShift } = m.disc_trace
    const { lastOrbit } = m.kerr_orbit
    // Kerr's metric in the equator, in M; its determinant in t and phi is -Delta
    const metric = (r, a) => ({ tt: -(1 - 2 / r), tp: -2 * a / r, pp: r * r + a * a + 2 * a * a / r, delta: r * r - 2 * r + a * a })
    const circleOf = (r, a) => {
      const x = Math.sqrt(r)
      const free = Math.sqrt(r * x - 3 * x + 2 * a)
      return { energy: (r * x - 2 * x + a) / (Math.pow(r, 0.75) * free), turn: (r * r - 2 * a * x + a * a) / (Math.pow(r, 0.75) * free) }
    }
    const shiftByMetric = (r, a, edge, ell, pr) => {
      const g = metric(r, a)
      const upTT = -g.pp / g.delta
      const upTP = g.tp / g.delta
      const upPP = -g.tt / g.delta
      const upRR = g.delta / (r * r)
      if (r >= edge) {
        const omega = 1 / (Math.pow(r, 1.5) + a)
        const time = 1 / Math.sqrt(-(g.tt + 2 * omega * g.tp + omega * omega * g.pp))
        return 1 / (time * (1 - omega * ell))
      }
      // The plunge: u_t = -E, u_phi = L of the last orbit, u_r from u . u = -1, falling
      const { energy, turn } = circleOf(edge, a)
      const ur2 = (-1 - upTT * energy * energy + 2 * upTP * energy * turn - upPP * turn * turn) / upRR
      const ur = -Math.sqrt(Math.max(ur2, 0))
      const dot = upTT * energy + upTP * (-turn - ell * energy) + upPP * ell * turn + upRR * pr * ur
      return 1 / -dot
    }
    for (const [spin, sense] of [[0, 1], [0.9, 1], [0.9, -1]]) {
      const a = spin * sense
      const edge = 2 * lastOrbit(spin, sense)
      const x0 = Math.sqrt(edge)
      const horizon = 1 + Math.sqrt(1 - a * a)
      for (const r of [horizon * 1.02, horizon * 1.3, 0.9 * edge, 0.999 * edge, edge, 1.5 * edge, 20]) {
        for (const ell of [-5, 0, 3]) {
          // A photon in the equator with this momentum, climbing out or falling: p_r^2 = R / Delta^2, where R
          // is not below 0, ...
          const delta = r * r - 2 * r + a * a
          const R = (r * r + a * a - a * ell) ** 2 - delta * (ell - a) ** 2
          // ... and that goes forward in time there: inside the ergosphere a photon of energy 1 against the
          // drag's turn has p^t below 0, and no light of the camera's is such
          const g = metric(r, a)
          const ahead = (g.pp + g.tp * ell) / g.delta
          if (R < 0 || ahead <= 0) continue
          for (const side of [1, -1]) {
            const pr = side * Math.sqrt(R) / delta
            t.within(`g at ${r.toFixed(3)} M, spin ${a}, momentum ${ell}, p_r ${pr.toFixed(3)}`, discShift(r, ell, pr, a, x0), shiftByMetric(r, a, edge, ell, pr), 1e-9)
          }
        }
      }
      const inside = discShift(edge * (1 - 1e-7), 2, 0.3, a, x0)
      t.within(`the plunge's g against the circle's at the last orbit, spin ${a}`, inside, discShift(edge, 2, 0.3, a, x0), 1e-5)
      t.below(`g at a millionth of the horizon's radius outside it, spin ${a}`, discShift(horizon * (1 + 1e-6), 2, 0.3, a, x0), 0.01)
    }
  })

  law('advance hands the traced disc its gas\'s inner edge, the last stable orbit of the disc\'s tilt round the spin (1.16 r_s at Spin 0.9 in its equator going with it), its hottest flux and the equator\'s spin with that edge, and the step those of its own discs', t => {
    const { lastOrbit } = m.kerr_orbit
    const { discHeatPeak, discSpin } = m.disc_heat
    const DISC = { fieldEnabled: false, cameraYaw: 0, cameraPitch: -80, flowA: 1, flowACount: 3000, flowAFrom: 4.5, flowATo: 1.2, flowASpread: 2, flowASwirl: 0.6, flowAThick: 0, flowTrace: 1 }
    const cases = [
      ['no spin', {}, 3],
      ['Spin 0.9, its axis along the line of flight, the disc going with it', { blackHoleSpin: 0.9, spinTilt: 180 }, lastOrbit(0.9, 1)],
      ['the same, the disc going against it', { blackHoleSpin: 0.9, spinTilt: 180, flowASwirl: -0.6 }, lastOrbit(0.9, -1)]
    ]
    for (const [name, sets, last] of cases) {
      const frame = frameOf(m, { ...DISC, ...sets })
      const composite = frame.composite
      t.near(`the disc's inner edge, ${name}, r_s`, composite.discLast, last, 1e-6)
      t.near(`its hottest flux's log2`, composite.discPeak, discHeatPeak(composite.discLast), 1e-12)
      t.near('the equator\'s spin with that edge', composite.discSpin, discSpin(composite.discLast), 1e-12)
      t.near('the step\'s hottest flux round the main hole', frame.step.heatPeak, discHeatPeak(frame.step.lastOrbit), 1e-12)
      t.near('on the sheet', frame.step.sheetHeatPeak, discHeatPeak(frame.step.sheetLastOrbit), 1e-12)
    }
    t.near('the inner edge at Spin 0.9 going with it, r_s', lastOrbit(0.9, 1), 1.16, 0.005)
  })

  law('advance hands each flow drawn as strokes its gas\'s inner edge, the last stable orbit of its tilt round the spin as the traced disc\'s, its hottest flux and the equator\'s spin with that edge, Schwarzschild\'s with no spin, and a flow tilted out of the equator one between the edges going with the spin and against it', t => {
    const { lastOrbit } = m.kerr_orbit
    const { discHeatPeak, discSpin } = m.disc_heat
    const FLOW = { fieldEnabled: false, cameraYaw: 0, cameraPitch: -80, flowA: 1, flowACount: 3000, flowAFrom: 4.5, flowATo: 1.2, flowASpread: 2, flowASwirl: 0.6, flowAThick: 0, flowTrace: 0 }
    const none = frameOf(m, FLOW).flows[0].orbit
    t.is('with no spin, the spin along its turn', none[0], 0)
    t.is('and its edge, r_s', none[1], 3)
    for (const [name, sets, sense] of [['going with it', {}, 1], ['going against it', { flowASwirl: -0.6 }, -1]]) {
      const spun = { ...FLOW, blackHoleSpin: 0.9, spinTilt: 180, ...sets }
      const orbit = frameOf(m, spun).flows[0].orbit
      const disc = frameOf(m, { ...spun, flowTrace: 1 }).composite
      t.near(`Spin 0.9, a flow in its equator ${name}: its edge over the traced disc's, r_s`, orbit[1], disc.discLast, 1e-6)
      t.near('and over the last stable orbit there', orbit[1], lastOrbit(0.9, sense), 1e-6)
      t.near('the equator\'s spin with that edge', orbit[0], discSpin(orbit[1]), 1e-6)
      t.near('its hottest flux\'s log2', orbit[2], discHeatPeak(orbit[1]), 1e-5)
    }
    const tilted = frameOf(m, { ...FLOW, blackHoleSpin: 0.9, spinTilt: 180, flowATilt: 50 }).flows[0].orbit
    t.above('a flow tilted 50 degrees: its edge past the one going with the spin, r_s', tilted[1], lastOrbit(0.9, 1) + 0.01)
    t.above('and short of the one going against it', lastOrbit(0.9, -1) - 0.01, tilted[1])
    t.near('the equator\'s spin with that edge', tilted[0], discSpin(tilted[1]), 1e-6)
  })

  // An image of a body as the step lays it (imageShape of step_disc.ts): the body's disc across its ray mapped by the
  // rays to an ellipse, drawn as one capsule as large as the area it sweeps over the frame along the stroke's move,
  // every pixel the stamp covers taking the body's light on the mean. Drawn only as wide as its narrow axis, an image
  // long round the centre (matter falling in past the ring) is a dash too bright by its long axis over its narrow one
  law('An image of a body is drawn as large as the ellipse the rays map its disc to swept along its move, its light the image\'s and each pixel of it as bright as the body: the stroke\'s capsule covers the ellipse\'s area and its width across the move times the move within 1e-5, moved round the centre or along the line from it, it holds the light it is handed, and round the centre it reaches no farther than a forty-eighth of a turn each way', t => {
    const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const shape = readGlsl(cutFunction(text, 'imageShape').text, CARD)
    const apart = 110
    const ARC = Math.sin(Math.PI / 24)
    const cases = [[1, 1], [20, 0.5], [0.5, 3], [0.031, 0.0009], [300, 0.2], [60, 60], [2, 0.01]]
    const moves = [['moved 2 px round the centre', [apart, -1], [apart, 1]], ['moved 10 px along the line from the centre', [apart - 5, 0], [apart + 5, 0]]]
    for (const [how, [fx, fy], [tx, ty]] of moves) {
      for (const [across, along] of cases) {
        const width = 2
        const light = across * along
        const [ax, ay, bx, by, wide, handed] = shape({ w: width, l: light, t: across * width, r: along * width, fx, fy, tx, ty },
          'vec2 drawn; vec4 ends = imageShape(vec2(fx, fy), vec2(tx, ty), vec2(0.0), vec2(t, r), l, w, drawn);',
          ['ends.x', 'ends.y', 'ends.z', 'ends.w', 'drawn.x', 'drawn.y'])
        const out = [tx / Math.hypot(tx, ty), ty / Math.hypot(tx, ty)]
        const [mx, my] = [tx - fx, ty - fy]
        const outward = mx * out[0] + my * out[1]
        const round = -mx * out[1] + my * out[0]
        const swept = Math.PI / 4 * across * along * width * width + Math.hypot(across * width * outward, along * width * round)
        const capsule = wide * Math.hypot(bx - ax, by - ay) + Math.PI * wide * wide / 4
        const said = `an image ${across} times the disc round the centre and ${along} along the line from it, ${how}`
        // the capsule as large as the area swept, past the floor of a thousandth of a pixel that the width keeps
        if (wide > 0.0011) t.within(`${said}: the capsule's area over the swept ellipse's`, capsule, swept, 1e-5)
        t.within('and the light it lays, as a multiple of the body\'s disc\'s', handed * wide * wide, light * width * width, 1e-5)
        // each end pushed apart from where it was handed, along one axis
        const reach = Math.hypot(bx - tx, by - ty)
        t.below('and how far each end is pushed, as a share of the centre\'s distance', reach / Math.hypot(tx, ty), across >= along ? ARC + 1e-6 : 1)
      }
    }
  })
}
