// The camera that falls into the hole (src/lib/falling_camera.ts): where each ray it sees comes from, how much bluer its
// light is and where the hole's dark begins, against the photon followed directly back from the camera in the rain's own
// coordinates (Painleve 1921, Gullstrand 1922: ds^2 = -dt^2 + (dr + v dt)^2 + r^2 dphi^2, v = sqrt(r_s / r)), which run
// through the horizon; and against the static camera's sweep outside it, one frame carried into the other.

// The photon seen at psi from straight up by the camera falling at r0, followed back by Runge and Kutta's fourth order on
// its Hamiltonian: the angle it swept from far away, null where it comes from inside. What is left of the way past
// `far`, where the hole bends nothing, is a straight line's
function followed (psi, r0) {
  const far = 3e4
  const energy = 1 + Math.sqrt(1 / r0) * Math.cos(psi)
  const spin = r0 * Math.sin(psi)
  const rate = (r, pr) => {
    const v = Math.sqrt(1 / r)
    const w = -energy - v * pr
    return [w * v + pr, w * 0.5 * v / r * pr + spin * spin / r ** 3, spin / (r * r)]
  }
  let r = r0
  let pr = -Math.cos(psi)
  let swept = 0
  for (let n = 0; n < 2e5; n++) {
    const h = -0.004 * r / (1 + Math.abs(pr))
    const a = rate(r, pr)
    const b = rate(r + 0.5 * h * a[0], pr + 0.5 * h * a[1])
    const c = rate(r + 0.5 * h * b[0], pr + 0.5 * h * b[1])
    const d = rate(r + h * c[0], pr + h * c[1])
    r += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
    pr += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
    swept -= h / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2])
    if (!(r > 0.3 * Math.min(r0, 1))) return null
    if (r > far) return swept + Math.asin(Math.min(spin / energy / r, 1))
  }
  return null
}

const PLACES = [20, 3, 1.6, 1.5, 1.4, 1, 0.5, 0.1, 0.02]

export default function fall ({ law }, m) {
  const { fallFrame, fallSweep, fallEdge, fallDoublings, lineLight, heatOfColor, layFall, createFallLaid } = m.falling_camera
  const { traceSweep } = m.lens_trace
  const { SHADOW_RADII } = m.units
  // What the camera r away counts a photon by, in free fall and hovering
  const falling = r => { const frame = [0, 0, 0, 0]; fallFrame(frame, 1 / r, true); return frame }
  const hovering = r => { const frame = [0, 0, 0, 0]; fallFrame(frame, 1 / r, false); return frame }

  law('The camera falling into the hole sees each ray come from where the photon followed back from it came from, outside the horizon and inside', t => {
    for (const r of PLACES) {
      const edge = fallEdge(1 / r, falling(r))
      for (const share of [0.05, 0.3, 0.6, 0.9, 0.99]) {
        const psi = share * edge
        t.near(`from ${r} r_s, ${share} of the way to the dark`, fallSweep(Math.sin(psi), Math.cos(psi), 1 / r, falling(r)), followed(psi, r) ?? NaN, 1e-6)
      }
    }
  })

  law('The dark the falling camera sees begins where the photons followed back from it no longer come from the sky', t => {
    for (const r of PLACES) {
      const edge = fallEdge(1 / r, falling(r))
      t.is(`from ${r} r_s a ray a thousandth short of the edge comes from the sky`, followed(edge - 0.001, r) === null ? 1 : 0, 0)
      t.is(`and one a thousandth past it does not`, followed(edge + 0.001, r) === null ? 1 : 0, 1)
    }
    // At the horizon tan(psi / 2) = b_c; at the middle half of the view
    t.near('its edge at the horizon, 2 atan(b_c)', fallEdge(1, falling(1)), 2 * Math.atan(SHADOW_RADII), 1e-12)
    t.near('its edge at a millionth of r_s, a quarter turn', fallEdge(1e6, falling(1e-6)), Math.PI / 2, 0.003)
  })

  law('Outside the horizon the falling camera sees the static camera\'s sky, carried by its fall', t => {
    for (const r of [20, 3, 2, 1.6]) {
      const v = Math.sqrt(1 / r)
      for (const psi of [0.3, 1, 1.8]) {
        // Special relativity's aberration, the camera at rest seeing the one that falls pass at v
        const still = Math.acos((Math.cos(psi) + v) / (1 + v * Math.cos(psi)))
        // The static sweep of a ray that only climbs out is four points of Gauss's, good to some 2e-5 this near
        t.near(`from ${r} r_s at ${psi} from straight up`, fallSweep(Math.sin(psi), Math.cos(psi), 1 / r, falling(r)), traceSweep(Math.PI - still, 1 / r), 5e-5)
      }
    }
  })

  law('Light falls in after the camera redder from straight up, by its fall and no more: half its frequency at the horizon', t => {
    t.near('its doublings from straight up at the horizon', fallDoublings(1, falling(1)), -1, 1e-12)
    for (const r of [20, 3, 1.6]) {
      // The static camera's climb and the Doppler shift of the fall past it, met one after the other
      const v = Math.sqrt(1 / r)
      for (const psi of [0, 1, 2]) {
        const still = (Math.cos(psi) + v) / (1 + v * Math.cos(psi))
        t.near(`from ${r} r_s at ${psi}`, fallDoublings(Math.cos(psi), falling(r)), Math.log2((1 - v * still) / Math.sqrt(1 - v * v)) - 0.5 * Math.log2(1 - v * v), 1e-9)
      }
    }
  })

  law('The hovering camera sees the static camera\'s sky, down to the horizon, where it closes to a point and no camera hovers', t => {
    // Below the photon sphere too, where the static lens stops: against the falling camera there, carried back to rest
    for (const r of [20, 3, 1.6, 1.4, 1.1, 1.01]) {
      const v = Math.sqrt(1 / r)
      const edge = fallEdge(1 / r, hovering(r))
      for (const share of [0.1, 0.5, 0.95]) {
        const psi = share * edge
        const seen = Math.acos((Math.cos(psi) - v) / (1 - v * Math.cos(psi)))
        t.near(`from ${r} r_s, ${share} of the way to the dark`, fallSweep(Math.sin(psi), Math.cos(psi), 1 / r, hovering(r)), fallSweep(Math.sin(seen), Math.cos(seen), 1 / r, falling(r)), 1e-6)
      }
      if (r >= 1.6) t.near(`its dark from ${r} r_s, the lens's shadow`, Math.PI - edge, m.lens_trace.shadowAngle(1 / r), 1e-12)
      t.near(`all its light bluer by its climb from ${r} r_s`, fallDoublings(0.3, hovering(r)), -0.5 * Math.log2(1 - 1 / r), 1e-12)
    }
    t.near('at the photon sphere the dark is half of all it sees', fallEdge(1 / 1.5, hovering(1.5)), Math.PI / 2, 1e-7)
    t.below('0.001 r_s over the horizon the whole sky lies within 5 degrees of straight up', fallEdge(1 / 1.001, hovering(1.001)) * 180 / Math.PI, 5)
    t.is('at the horizon none hovers', fallFrame([0, 0, 0, 0], 1, false) ? 1 : 0, 0)
  })

  law('A line and a star\'s tint keep their light unshifted, and a line past the red or the blue is seen no more', t => {
    const into = { r: 0, g: 0, b: 0 }
    // CIE 1931's own V at the two lines of a nebula and the green's peak
    for (const [nanometres, bright] of [[656.3, 0.0733], [500.7, 0.3323], [555, 1]]) t.near(`how bright ${nanometres} nm is to the eye`, lineLight(nanometres, into), bright, 0.06)
    lineLight(656.3, into)
    t.above('the red line\'s red over its green', into.r / Math.max(into.g, 1e-9), 10)
    t.near('the red line seen an octave redder', lineLight(1312.6, into), 0, 1e-6)
    const tint = { r: 0, g: 0, b: 0 }
    for (const kelvin of [3000, 6000, 12000]) {
      m.black_body.blackBodyLight(kelvin, tint)
      const most = Math.max(tint.r, tint.g, tint.b)
      t.within(`the heat read off the tint of ${kelvin} K`, heatOfColor({ r: (tint.r / most) ** (1 / 2.2), g: (tint.g / most) ** (1 / 2.2), b: (tint.b / most) ** (1 / 2.2) }), kelvin, 0.01)
    }
  })

  law('Look turns the falling camera from the hole to straight up, and its head from there', t => {
    const colors = { starWarm: { r: 1, g: 0.8, b: 0.6 }, starCool: { r: 0.6, g: 0.8, b: 1 }, nebulaStarlight: { r: 0.6, g: 0.8, b: 1 } }
    const up = (look, head = {}, shadow = 1) => {
      const laid = { ...createFallLaid(), ...colors }
      layFall(laid, { cameraFall: 0.5, cameraFallFree: 1, cameraFallLook: look, gravityRedshift: 1 }, { roll: 0, lookYaw: 0, lookPitch: 0, ...head }, shadow)
      return laid
    }
    const seen = (name, laid, x, y, z) => t.near(name, Math.hypot(laid.fallUp[0] - x, laid.fallUp[1] - y, laid.fallUp[2] - z), 0, 1e-12)
    seen('looking at the hole, straight up is behind the camera', up(0), 0, 0, -1)
    seen('looking level, straight up is the top of the picture', up(90), 0, -1, 0)
    seen('looking straight up, it is ahead', up(180), 0, 0, 1)
    seen('the head turned up 30 degrees from level sees it 60 off', up(90, { lookPitch: Math.PI / 6 }), 0, -Math.cos(Math.PI / 6), 0.5)
    t.is('with no hole nothing falls', up(180, {}, 0).fallU, 0)
  })
}
