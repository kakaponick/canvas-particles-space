// The Earth's air as light goes through it (src/lib/air_light.ts), which a film's globe wears: how much of it there is, and the
// colour it gives the sky at sunset. What the globe's shader does with it is judged by stills beside the space station's
// photographs.
export default function air ({ law }, m) {
  const GROUND = m.units.EARTH_KM
  const { AIR_BANDS, AIR_KNOTS, AIR_WHOLE, airBands, whiteBalance } = m.air_light

  // The air presses on the ground with 101 325 pascals where it weighs 9.80665 newtons a kilogram and is 1.225 kg / m^3 thick
  // (US Standard Atmosphere, 1976): so much of it stands over a square metre
  law('The globe\'s air weighs what the Earth\'s does, and a Sun over it is white', t => {
    t.within('the whole air, kilometres of the ground\'s', AIR_WHOLE, 101325 / 9.80665 / 1.225 / 1000, 0.005)
    const { seen } = airBands(1, 1)
    for (let row = 0; row < 3; row++) {
      let sum = 0
      for (let band = 0; band < AIR_BANDS; band++) sum += seen[row * AIR_BANDS + band]
      t.within(`the Sun's ${['red', 'green', 'blue'][row]}`, sum, 1, 1e-6)
    }
    // A camera set for the Sun leaves its light alone, and one set for a colder body prints it bluer: by how much the two glow
    // apart on a screen, from their places on the CIE 1931 chart (CIE 15:2004: 4000 K at 0.3805, 0.3768, the Sun at 0.3264, 0.3358)
    const onScreen = ([x, y]) => {
      const [X, Z] = [x / y, (1 - x - y) / y]
      return (0.0557 * X - 0.204 + 1.057 * Z) / (3.2406 * X - 1.5372 - 0.4986 * Z)
    }
    const [red, , blue] = whiteBalance(m.units.SUN_KELVIN)
    t.within('the Sun by a camera set for it, blue over red', blue / red, 1, 1e-6)
    const cold = whiteBalance(4000)
    t.within('and by one set for 4000 K', cold[2] / cold[0], onScreen([0.3264, 0.3358]) / onScreen([0.3805, 0.3768]), 0.1)
  })

  // The sky over a place where the Sun has just set is blue by its ozone, not by its molecules alone: without it, it would be
  // a pale straw (Hulburt, 1953, "Explanation of the brightness and color of the sky, particularly the twilight sky"). The light
  // thrown down to the ground there, once, by the molecules of the whole height, each lit through the air on its grazing way in
  law('The ozone makes the sky blue at sunset, which without it is yellower than the Sun', t => {
    const { km, density, ozone } = AIR_KNOTS
    const most = Math.max(...ozone)
    const heldAt = high => {
      const at = Math.min(Math.max(high / km, 0), density.length - 1.001)
      const i = Math.floor(at)
      return [Math.exp(Math.log(density[i]) + (at - i) * Math.log(density[i + 1] / density[i])) / density[0], (ozone[i] + (at - i) * (ozone[i + 1] - ozone[i])) / most]
    }
    const colour = share => {
      const bands = airBands(1, share)
      const light = new Float64Array(AIR_BANDS)
      const STEP = 1
      const down = [0, 0]
      for (let high = 0.5; high < 100; high += STEP) {
        const here = heldAt(high)
        down[0] += here[0] * STEP
        down[1] += here[1] * STEP
        // In from a Sun two degrees under the horizon, whose rays climb to this place from their lowest
        const up = -Math.sin(2 * Math.PI / 180)
        const r = GROUND + high
        if (r * Math.sqrt(1 - up * up) < GROUND) continue
        const past = [0, 0]
        for (let along = 2.5; along < 1600; along += 5) {
          const there = heldAt(Math.sqrt(r * r + along * along + 2 * r * along * up) - GROUND)
          past[0] += there[0] * 5
          past[1] += there[1] * 5
        }
        for (let band = 0; band < AIR_BANDS; band++) {
          light[band] += bands.molecules[band] * here[0] * STEP * Math.exp(-bands.molecules[band] * (past[0] + down[0]) - bands.ozone[band] * (past[1] + down[1]))
        }
      }
      return [0, 1, 2].map(row => light.reduce((sum, one, band) => sum + one * bands.seen[row * AIR_BANDS + band], 0))
    }
    const [red, , blue] = colour(1)
    t.above('with the ozone: the sky\'s blue over its red', blue / red, 1)
    const [bareRed, , bareBlue] = colour(0)
    t.below('without it: its blue over its red', bareBlue / bareRed, 1)
  })
}
