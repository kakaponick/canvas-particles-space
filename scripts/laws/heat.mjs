// The light of what has a heat (src/lib/black_body.ts): a black body's colour and brightness in the screen's
// primaries, held against Planck's whole spectrum seen through the CIE 1931 observer. The observer's three
// curves are the multi-lobe fit of Wyman, Sloan and Shirley (2013, its table 1), within some 1% of the
// tabulated ones, and sRGB's matrix carries them to the screen's linear primaries.

// Planck's second radiation constant, hc / k, in metre kelvins
const C2 = 1.4387769e-2

// The CIE 1931 2-degree observer, from 360 to 830 nm
const lobe = (nm, middle, below, above) => {
  const t = (nm - middle) / (nm < middle ? below : above)
  return Math.exp(-0.5 * t * t)
}
const observer = nm => [
  1.056 * lobe(nm, 599.8, 37.9, 31.0) + 0.362 * lobe(nm, 442.0, 16.0, 26.7) - 0.065 * lobe(nm, 501.1, 20.4, 26.2),
  0.821 * lobe(nm, 568.8, 46.9, 40.5) + 0.286 * lobe(nm, 530.9, 16.3, 31.1),
  1.217 * lobe(nm, 437.0, 11.8, 36.0) + 0.681 * lobe(nm, 459.0, 26.0, 13.8)
]

// A black body at `kelvin` through the observer, a nanometre at a time, in sRGB's linear primaries: its scale
// is its own, so only ratios of it are read
function planckLight (kelvin) {
  let X = 0
  let Y = 0
  let Z = 0
  for (let nm = 360; nm <= 830; nm++) {
    const metres = nm * 1e-9
    const spectrum = 1 / (metres ** 5 * Math.expm1(C2 / (metres * kelvin)))
    const [x, y, z] = observer(nm)
    X += spectrum * x
    Y += spectrum * y
    Z += spectrum * z
  }
  return [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z]
}

export default function heat ({ law }, m) {
  const { blackBodyLight, lightLuma, LUMA } = m.black_body
  const engine = kelvin => {
    const color = blackBodyLight(kelvin, { source: '', r: 0, g: 0, b: 0 })
    return [color.r, color.g, color.b]
  }
  const luma = c => LUMA[0] * c[0] + LUMA[1] * c[1] + LUMA[2] * c[2]
  const chromaticity = c => [c[0] / (c[0] + c[1] + c[2]), c[1] / (c[0] + c[1] + c[2])]
  const MILLION = 1e6

  law('A black body\'s colour is Planck\'s spectrum\'s through the eye, within 0.005 of its chromaticity from 3000 K to 10 million', t => {
    for (const kelvin of [3000, 4000, 5800, 6500, 10000, 30000, 1e5, 1e6, 1e7]) {
      const [x, y] = chromaticity(engine(kelvin))
      const [lawX, lawY] = chromaticity(planckLight(kelvin))
      t.near(`r / (r + g + b) of the screen's primaries at ${kelvin} K`, x, lawX, 0.005)
      t.near(`g / (r + g + b) at ${kelvin} K`, y, lawY, 0.005)
    }
  })

  law('A black body\'s brightness goes as Planck\'s spectrum\'s through the eye, within 2.5% from 3000 K to 10 million, a million kelvin\'s 1', t => {
    const million = luma(planckLight(MILLION))
    // To the six figures its weights are written to
    t.within('the luminance of a body of a million kelvin', lightLuma(blackBodyLight(MILLION, { source: '', r: 0, g: 0, b: 0 })), 1, 1e-5)
    for (const kelvin of [3000, 4000, 5800, 10000, 30000, 1e5, 1e7]) {
      t.within(`the luminance at ${kelvin} K over a million kelvin's`, luma(engine(kelvin)), luma(planckLight(kelvin)) / million, 0.025)
    }
  })

  law('Far above 100 000 K a black body\'s light goes as its heat, Rayleigh and Jeans\'s tail, and from a million kelvin its colour is one blue white', t => {
    // Planck's law there is the heat times 1 - x / 2, x = hc / (lambda k T): the light goes as the heat to
    // that order, which is 1.2% at a million kelvin in the visible and a thousandth at a hundred million
    const million = luma(engine(MILLION))
    const rayleighJeans = (hot, cold) => hot / cold * (1 - 26000 / (2 * hot)) / (1 - 26000 / (2 * cold))
    t.within('the luminance at a hundred million kelvin over ten million\'s', luma(engine(1e8)) / luma(engine(1e7)), 10, 0.002)
    t.within('at ten million over a million\'s, the next order of Planck\'s law in', luma(engine(1e7)) / million, rayleighJeans(1e7, 1e6), 0.002)
    t.within('at a hundred thousand over a million\'s, the same', luma(engine(1e5)) / million, rayleighJeans(1e5, 1e6), 0.02)
    // Its colour comes to Rayleigh and Jeans's: Planck's spectrum moves it 0.006 from a hundred thousand
    // kelvin to ten million, and less than a thousandth from a million
    const [x, y] = chromaticity(engine(1e7))
    const [ox, oy] = chromaticity(engine(1e6))
    t.near('the colour\'s r share at a million kelvin against ten million', ox, x, 0.001)
    t.near('its g share', oy, y, 0.001)
    t.above('the blue over the red at a million kelvin', engine(MILLION)[2] / engine(MILLION)[0], 3)
  })
}
