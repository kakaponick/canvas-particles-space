// The pair of black holes (src/lib/companion.ts) and a horizon's ringing (src/lib/ringdown.ts).
//
// The pair's unit is the main hole's Schwarzschild radius and the speed of light, G m1 = 1/2: its gap in
// them is `pair.gap` times SHADOW_RADII, and a second of the scene is `clock` of r_s / c.

export default function pair ({ law }, m) {
  const { createPair, stepPair } = m.companion
  const { SHADOW_RADII, LIGHT_SPEED } = m.units
  const { RINGDOWN_PHYSICAL_FREQUENCY, RINGDOWN_PHYSICAL_DECAY, getRingdownTiming } = m.ringdown

  // A second hole of half the main one's mass, 8 radii away, round a hole 8% of the screen's short side: the
  // scene's defaults but for the mass, which is none there. Inspiral 1 is nature's
  const SIZE = 0.5
  const DISTANCE = 8
  const SHADOW_SHARE = 0.08
  const CLOSEST = 0.6
  const clock = LIGHT_SPEED * SHADOW_RADII / SHADOW_SHARE
  // Peters' law in these units: d(a^4) / dt = -(256 / 5) G^3 m1 m2 (m1 + m2) / c^5 = -6.4 size (1 + size)
  const closing = 6.4 * SIZE * (1 + SIZE)

  // The pair after `seconds` of the scene in frames of `dt`; the step of no length before them sets the gap
  function flown (seconds, dt) {
    const pair = createPair()
    stepPair(pair, SIZE, DISTANCE, 1, 0, SHADOW_SHARE, 0, 0, CLOSEST, 1, 1)
    const from = pair.gap * SHADOW_RADII
    const frames = Math.round(seconds / dt)
    for (let frame = 1; frame <= frames; frame++) stepPair(pair, SIZE, DISTANCE, 1, 0, SHADOW_SHARE, dt, frame * dt, CLOSEST, 1, 1)
    return { pair, from, to: pair.gap * SHADOW_RADII, time: frames * dt * clock }
  }

  law('The pair\'s waves close its gap from a0 to a1 in (a0^4 - a1^4) / (6.4 size (1 + size)) r_s / c at Inspiral 1, the same at any frame rate', t => {
    const slow = flown(600, 1 / 30)
    const fast = flown(600, 1 / 240)
    t.above('r_s the gap closed in 600 s', slow.from - slow.to, 1)
    t.within('r_s / c it took, in frames of 1/30 s', slow.time, (slow.from ** 4 - slow.to ** 4) / closing, 1e-3)
    t.within('r_s / c it took, in frames of 1/240 s', fast.time, (fast.from ** 4 - fast.to ** 4) / closing, 1e-3)
    t.within('the gap after 600 s in frames of 1/240 s against 1/30 s, r_s', fast.to, slow.to, 1e-9)
    // The two are one hole when the fourth power is spent
    const merger = DISTANCE ** 4 * SHADOW_RADII ** 4 / closing / clock
    const before = flown(merger - 0.5, 1 / 30)
    const after = flown(merger + 0.5, 1 / 30)
    t.above('the gap half a second before a0^4 / (6.4 size (1 + size)), r_s', before.to, 0)
    t.is('the gap half a second after it, r_s', after.to, 0)
  })

  law('The pair turns at Kepler\'s rate for its two masses, omega^2 a^3 = G (m1 + m2) = (1 + size) / 2', t => {
    for (const seconds of [0, 300, 900]) {
      const { pair, to } = flown(seconds, 1 / 60)
      const omega = pair.omega / clock
      t.within(`omega^2 a^3 at a gap of ${to.toFixed(2)} r_s`, omega * omega * to * to * to, (1 + SIZE) / 2, 1e-9)
    }
  })

  law('A horizon rings in the l = 2 mode of a hole without spin, omega M = 0.37367 - 0.08896i, its shadow sqrt(27) M wide', t => {
    // Leaver's five digits; their rounding is 6e-5 of the smaller, which is the precision of the law
    const pitch = 0.37367
    const fade = 0.08896
    const shadow = Math.sqrt(27)
    t.within('wobbles in R / c', RINGDOWN_PHYSICAL_FREQUENCY, pitch * shadow / (2 * Math.PI), 1e-4)
    t.within('R / c for the wobble to fade by e', RINGDOWN_PHYSICAL_DECAY, 1 / (fade * shadow), 1e-4)
    // On a screen: a shadow of 80 px where light runs 600 px a second rings as many radians in one fading,
    // whatever the two lengths
    const timing = getRingdownTiming(1, 1, 80, 600, { frequency: 0, decay: 0 })
    t.within('radians it rings while it fades by e, at Wobble Pitch 1 and Wobble Length 1', 2 * Math.PI * timing.frequency * timing.decay, pitch / fade, 1e-4)
    t.within('seconds it fades by e in, for a shadow of 80 px and light at 600 px / s', timing.decay, 80 / 600 / (fade * shadow), 1e-4)
  })
}
