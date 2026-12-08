// The magnetic field's lines (src/lib/sheet_marks.ts, Field Lines): a neutron star's dipole, its loops and
// their light (src/lib/star_surface.ts), and the field that throws jets out of a disc's gas, each against the
// law it is drawn by. Lengths are in a star's radii unless a line says otherwise.
import { frameOf } from './stand_in.mjs'

export default function field ({ law }, m) {
  const { MARK_POINTS, MARK_ROWS, layDipoleLoop, layFieldLine } = m.sheet_marks
  const { dipoleFoot, dipoleLean, dipoleLoop, loopLight, resonantField } = m.star_surface
  const table = new Float32Array(MARK_ROWS * MARK_POINTS * 4)
  // A row's points as distances from the middle, colatitudes from the north pole and turns round it
  const pointsOf = row => Array.from({ length: MARK_POINTS }, (_, point) => {
    const at = (row * MARK_POINTS + point) * 4
    const [x, y, z, along] = [table[at], table[at + 1], table[at + 2], table[at + 3]]
    const r = Math.hypot(x, y, z)
    return { x, y, z, along, r, theta: Math.acos(z / r), round: Math.atan2(y, x), out: Math.hypot(x, y) }
  })

  law('A star\'s dipole loop is a line of its flux: r = L sin^2 theta in flat space, and in the star\'s gravity the flux Wasserman and Shapiro give is one number along it', t => {
    layDipoleLoop(table, 0, 4, 1e-9, 0, 1)
    const flat = pointsOf(0)
    t.below('the farthest a flat-space loop of reach 4 stands from r = 4 sin^2 theta, star radii',
      Math.max(...flat.map(p => Math.abs(p.r - 4 * Math.sin(p.theta) ** 2))), 1e-5)
    // Round a star 3 r_s deep (r_s / R = 1/3), its radius 1: M = 1/6. The flux of a static dipole,
    // sin^2 theta r^2 (ln(1 - 2M / r) + 2M / r + 2 M^2 / r^2) (Rezzolla, Ahmedov and Miller 2001)
    const M = 1 / 6
    const flux = p => Math.sin(p.theta) ** 2 * p.r * p.r * (Math.log(1 - 2 * M / p.r) + 2 * M / p.r + 2 * M * M / (p.r * p.r))
    layDipoleLoop(table, 0, 6, 1 / 3, 0, 1)
    const deep = pointsOf(0)
    const top = flux({ r: 6, theta: Math.PI / 2 })
    t.below('the farthest its flux strays along a loop of reach 6 round a star 3 r_s deep, a share of its own',
      Math.max(...deep.map(p => Math.abs(flux(p) / top - 1))), 1e-5)
    t.within('where the loop leaves the surface, star radii', deep[0].r, 1, 1e-6)
    t.within('where it crosses the magnetic equator, star radii', deep[MARK_POINTS / 2].r, 6, 0.001)
    // The star's gravity strengthens the field near it, so a loop that crosses the equator as far out leaves
    // the star nearer its pole than in flat space
    t.below('the colatitude of its foot over flat space\'s, asin(sqrt(1 / 6))', dipoleFoot(6, 1 / 3) / Math.asin(Math.sqrt(1 / 6)), 1)
  })

  law('A dipole\'s loop leaves the star at the angle to the normal its cap\'s heat is worked out by: tan Theta = (G / F) tan(theta) / 2', t => {
    for (const [reach, depth] of [[3, 1 / 3], [8, 1 / 3], [5, 0.2]]) {
      const foot = dipoleFoot(reach, depth)
      // The loop's way just past its foot, along the surface (r dtheta) and up from it (dr, in proper length dr / N)
      const step = 1e-6
      const r = dipoleLoop(Math.sin(foot + step) ** 2, reach, depth)
      const across = step
      const up = (r - 1) / Math.sqrt(1 - depth)
      t.within(`tan Theta at the foot of a loop of reach ${reach} round a star ${depth.toFixed(2)} deep`, across / up,
        dipoleLean(depth) * Math.tan(foot) / 2, 1e-4)
    }
  })

  law('Field Twist turns a loop\'s two feet against each other by the twist times the cosine of its foot\'s colatitude', t => {
    layDipoleLoop(table, 0, 5, 0.25, 1.2, 1)
    const points = pointsOf(0)
    const foot = dipoleFoot(5, 0.25)
    t.within('the turn from its south foot to its north, radians', points[MARK_POINTS - 1].round - points[0].round, 1.2 * Math.cos(foot), 1e-5)
    t.near('its turn where it crosses the magnetic equator, radians', points[MARK_POINTS / 2].round, 0, 0.01)
  })

  law('A twisted loop\'s light is whole where the dipole\'s field resonates with the surface\'s light, and a tenth where it is 8.6 times off', t => {
    // 10^14 gauss and 3 million kelvin: electrons' cyclotron energy 11.577 keV at 10^12 gauss, light at 2.82 k T
    const resonant = 2.82 * 8.617333e-8 * 3e6 / 11.577 * 1e12
    t.within('the pole\'s field over the resonant field', resonantField(14, 3e6), 1e14 / resonant, 1e-12)
    const times = resonantField(14, 3e6)
    // Along the magnetic equator the field is half the pole's at the surface, falling as 1 / r^3
    const equator = Math.cbrt(times / 2)
    t.within('the light on the magnetic equator where it resonates, some 9 star radii out', loopLight(equator, 0, 0, 1, times), 1, 1e-9)
    t.within('on the axis where it resonates', loopLight(0, 0, Math.cbrt(times), 1, times), 1, 1e-9)
    t.within('on the equator 8.6^(1/3) times as far, the field 8.6 times off', loopLight(equator * Math.cbrt(Math.exp(Math.sqrt(2 * Math.log(10)))), 0, 0, 1, times), 0.1, 1e-9)
    t.is('a plain line\'s, resonance 0', loopLight(3, 1, 2, 1, 0), 1)
  })

  law('A jet\'s field line winds round the axis from nothing at its lever, as the gas\'s angular momentum gives it, so it bends there with no corner', t => {
    // Past the lever (the Alfven point) the gas keeps the angular momentum it had there, Omega lever^2, so
    // B_phi / B_p = -(Omega out / v_p) (1 - (lever / out)^2) and the line turns round the axis by
    // B_phi / (out B_p) = wind (1 - (lever / out)^2) a unit of its length. A line of foot 1.25 and shape 1,
    // its lever 3 times its foot, winding 0.4 radians a throat radius far out
    const [foot, lever, wind] = [1.25, 3, 0.4]
    layFieldLine(table, 0, foot, 1, 1, 40, lever, wind)
    const half = pointsOf(0).slice(MARK_POINTS / 2)
    const levered = lever * foot
    let first = -1
    let before = 0
    let worst = 0
    for (let i = 1; i < half.length; i++) {
      const [a, b] = [half[i - 1], half[i]]
      const middle = 0.5 * (a.out + b.out)
      let turned = b.round - a.round
      turned -= 2 * Math.PI * Math.round(turned / (2 * Math.PI))
      const along = b.along - a.along
      if (middle <= levered) {
        before = Math.max(before, Math.abs(turned))
        continue
      }
      if (first < 0) first = turned / along / wind
      worst = Math.max(worst, Math.abs(turned / along - wind * (1 - (levered / middle) ** 2)) / wind)
    }
    t.below('the most it turns round the axis in a piece inside the lever, radians', before, 1e-6)
    t.below('its winding a unit of length in the first piece past the lever, a share of the winding far out', first, 0.1)
    t.below('the farthest its winding strays from wind (1 - (lever / out)^2), a share of the winding far out', worst, 0.002)
  })

  law('Field Kind by body draws a neutron star\'s dipole, about a magnetic axis Magnetic Tilt from the spin\'s axis Sheet Marks draw', t => {
    const STAR = { neutronStar: 1, neutronSurface: 1.6, blackHoleSpin: 0, fieldLines: 1, fieldLineFeet: 2, spinAxisLine: 1, neutronTilt: 40 }
    const marks = frameOf(m, STAR).marks
    t.is('the draws of the field, a shell each, beside the axis\'s two halves', marks.count, 4)
    const loop = marks.draws[2]
    const cosine = loop.frame[6] * marks.axisX + loop.frame[7] * marks.axisY + loop.frame[8] * marks.axisZ
    t.within('the cosine of the dipole\'s north pole from the spin\'s axis, in the sheet\'s frame', cosine, Math.cos(40 * Math.PI / 180), 1e-6)
    t.is('the loops a shell holds, Line Count', loop.copies, 4)
    // The jets' field needs Magnetic Field, and a star with Field Kind jets draws it, not its dipole
    t.is('the draws with Field Kind jets and no Magnetic Field: the axis alone', frameOf(m, { ...STAR, fieldKind: 1 }).marks.count, 2)
    t.is('a hole with no star draws no dipole at Field Kind dipole', frameOf(m, { ...STAR, neutronStar: 0, fieldKind: 2 }).marks.count, 2)
  })
}
