// The magnetic field's lines (src/lib/sheet_marks.ts, Field Lines): a neutron star's field, its loops and their
// light (src/lib/magnetosphere.ts, from its table; the untwisted dipole's closed form in src/lib/star_surface.ts),
// and the field that throws jets out of a disc's gas (src/lib/jet_table.ts, from the jets' table), each against
// the law it is drawn by. A star's twisted field is held against the solver its table was made by
// (scripts/magnetosphere/solve.mjs), at a depth and a twist off the table's nodes. Lengths are in a star's
// radii unless a line says otherwise.
import { frameOf, sceneOf } from './stand_in.mjs'
import { readTable } from './jets.mjs'
import { createFamily, mostTwisted } from '../magnetosphere/build.mjs'
import { gauss, lineAt, lineTwist, tlk } from '../magnetosphere/solve.mjs'

export default function field ({ law }, m) {
  const { MARK_POINTS, MARK_ROWS, MARK_ROW_FIELD_LIGHT, FIELD_POINTS, FIELD_ROWS, layDipoleLoop, layJetLines } = m.sheet_marks
  const { jetField, jetLines, createJetSpinPair } = m.jet_table
  const { dipoleFoot, dipoleLean, dipoleLoop, dipoleRadial, resonantField } = m.star_surface
  const M = m.magnetosphere
  const magnetosphere = M.decodeMagnetosphere(m.magnetosphere_table.MAGNETOSPHERE_TABLE)
  const table = new Float32Array(MARK_ROWS * MARK_POINTS * 4)
  const field = M.createMagnetoField()
  const trace = M.createLoopTrace(MARK_POINTS)
  // Lays the loop of `field` that crosses the magnetic equator `reach` out into row 0, its field into its row
  const lay = reach => layDipoleLoop(table, 0, MARK_ROW_FIELD_LIGHT, reach, field, trace, 1)
  // A row's points as distances from the middle, colatitudes from the north pole and turns round it
  const pointsOf = row => Array.from({ length: MARK_POINTS }, (_, point) => {
    const at = (row * MARK_POINTS + point) * 4
    const [x, y, z, along] = [table[at], table[at + 1], table[at + 2], table[at + 3]]
    const r = Math.hypot(x, y, z)
    return { x, y, z, along, r, theta: Math.acos(z / r), round: Math.atan2(y, x), out: Math.hypot(x, y), strength: table[(MARK_ROW_FIELD_LIGHT * MARK_POINTS + point) * 4] }
  })

  law('At Field Twist 0 a star\'s loop is a line of its dipole\'s flux: r = L sin^2 theta in flat space, and in the star\'s gravity the flux Wasserman and Shapiro give is one number along it', t => {
    M.fillDipole(field, 1e-9)
    lay(4)
    const flat = pointsOf(0)
    t.below('the farthest a flat-space loop of reach 4 stands from r = 4 sin^2 theta, star radii',
      Math.max(...flat.map(p => Math.abs(p.r - 4 * Math.sin(p.theta) ** 2))), 1e-5)
    // Round a star 3 r_s deep (r_s / R = 1/3), its radius 1: M = 1/6. The flux of a static dipole,
    // sin^2 theta r^2 (ln(1 - 2M / r) + 2M / r + 2 M^2 / r^2) (Rezzolla, Ahmedov and Miller 2001)
    const M6 = 1 / 6
    const flux = p => Math.sin(p.theta) ** 2 * p.r * p.r * (Math.log(1 - 2 * M6 / p.r) + 2 * M6 / p.r + 2 * M6 * M6 / (p.r * p.r))
    M.fillDipole(field, 1 / 3)
    lay(6)
    const deep = pointsOf(0)
    const top = flux({ r: 6, theta: Math.PI / 2 })
    t.below('the farthest its flux strays along a loop of reach 6 round a star 3 r_s deep, a share of its own',
      Math.max(...deep.map(p => Math.abs(flux(p) / top - 1))), 1e-5)
    t.within('where the loop leaves the surface, star radii', deep[0].r, 1, 1e-6)
    t.within('where it crosses the magnetic equator, star radii', deep[MARK_POINTS / 2].r, 6, 0.001)
    t.near('the colatitude of its foot, radians, the closed form\'s (dipoleFoot)', deep[0].theta, dipoleFoot(6, 1 / 3), 1e-6)
    t.below('the farthest it stands from the closed form\'s place at its colatitudes (dipoleLoop), a share of it',
      Math.max(...deep.slice(1, -1).map(p => Math.abs(p.r / dipoleLoop(Math.sin(p.theta) ** 2, 6, 1 / 3) - 1))), 1e-5)
    // The star's gravity strengthens the field near it, so a loop that crosses the equator as far out leaves
    // the star nearer its pole than in flat space
    t.below('the colatitude of its foot over flat space\'s, asin(sqrt(1 / 6))', dipoleFoot(6, 1 / 3) / Math.asin(Math.sqrt(1 / 6)), 1)
    t.near('the turn from its south foot to its north, untwisted, radians', deep[MARK_POINTS - 1].round - deep[0].round, 0, 1e-12)
  })

  law('At Field Twist 0 the field along a loop is the dipole\'s in the star\'s gravity, Wasserman and Shapiro\'s F and G, and the light it resonates with is the surface\'s climbed out of the well', t => {
    // The radial part F(x) 2 cos(theta) / r^3 and the part along the meridian G(x) sin(theta) / r^3, x = r_s / r,
    // over the pole's 2 F(r_s / R) / R^3; G = (G / F) F (dipoleLean, dipoleRadial). A photon of the surface is
    // sqrt(1 - x) / sqrt(1 - r_s / R) as energetic at r, so the field it resonates with there is that much less
    const depth = 1 / 3
    M.fillDipole(field, depth)
    lay(6)
    let worst = 0
    for (const p of pointsOf(0)) {
      const x = depth / p.r
      const radial = dipoleRadial(x) * 2 * Math.cos(p.theta)
      const meridian = dipoleLean(x) * dipoleRadial(x) * Math.sin(p.theta)
      const law = Math.log(Math.hypot(radial, meridian) / (p.r ** 3 * 2 * dipoleRadial(depth)) * Math.sqrt(1 - x) / Math.sqrt(1 - depth))
      worst = Math.max(worst, Math.abs(p.strength - law))
    }
    t.below('the farthest the log of the field over the pole\'s, times the climb, strays from the law along a loop of reach 6 round a star 3 r_s deep', worst, 1e-5)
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

  law('Where r_s / R goes to 0 the field is the self-similar twisted dipole of Thompson, Lyutikov and Kulkarni: their eigenvalue as Pavan et al. tabulate it, and the solved field\'s loops twisted as theirs', t => {
    // Pavan, Turolla, Zane and Nobili (2009), table 1: C_TLK by p, each to the digits printed, which TLK's C over
    // the p printed, half a unit of its last digit either way, holds. The row printed p 0.38 has C 0.43, TLK's at
    // p 0.370 (0.4322; 0.4468 at 0.375): it is read at 0.37, where the rows' spacing of 0.07 or 0.08 puts it
    const rows = [[0.97, 0.13], [0.89, 0.41], [0.82, 0.63], [0.74, 0.78], [0.67, 0.86], [0.59, 0.86], [0.52, 0.79], [0.45, 0.64],
      [0.37, 0.43], [0.30, 0.22], [0.22, 0.06], [0.15, 3.9e-3], [0.07, 4.3e-7]]
    let outside = 0
    for (const [p, C] of rows) {
      const half = 0.5 * 10 ** (Math.floor(Math.log10(C)) - 1)
      const [a, b] = [tlk(p - 0.005).C, tlk(p + 0.005).C]
      if (C + half < Math.min(a, b) || C - half > Math.max(a, b)) outside++
    }
    t.is('the rows of Pavan\'s table TLK\'s C over the printed p does not hold', outside, 0)
    const dipole = tlk(1)
    t.is('C at p 1, the untwisted dipole', dipole.C, 0)
    t.near('F(0) at p 1, (1 - mu^2) at the equator', dipole.F0, 1, 1e-9)
    // The field solved round a star 1e-4 deep against TLK's flat one, Psi = u^p F(mu): a line of flux psi leaves
    // the surface where F(mu_foot) = psi and twists by 2 sqrt(C / (p (1 + p))) int_0^mu_foot F^(1/p) / (1 - mu^2)
    const p = 0.9
    const family = createFamily(1e-4, { cells: 480 })
    const chi = family.at(p)
    const flat = tlk(p)
    const { x, w } = gauss(96)
    let worst = 0
    for (const reach of [1.5, 3, 6]) {
      const psi = reach ** -p * flat.F0
      let lo = 0
      let hi = 1
      for (let i = 0; i < 60; i++) {
        const mid = 0.5 * (lo + hi)
        if (flat.F(mid) > psi) lo = mid
        else hi = mid
      }
      const foot = 0.5 * (lo + hi)
      let sum = 0
      for (let i = 0; i < x.length; i++) {
        const mu = foot * (x[i] + 1) / 2
        sum += w[i] * foot / 2 * flat.F(mu) ** (1 / p) / (1 - mu * mu)
      }
      const twist = 2 * Math.sqrt(flat.C / (p * (1 + p))) * sum
      worst = Math.max(worst, Math.abs(lineTwist(family.solver, chi, reach, 96) - twist))
    }
    t.below(`the most the twist of a loop of reach 1.5, 3 or 6 round a star 1e-4 deep strays from TLK's at p ${p} (twist ${flat.twist.toFixed(3)}), radians`, worst, 1e-3)
  })

  // A star between the table's nodes: depth halfway between two, a twist between two of its row's
  const depth = 0.5 * (magnetosphere.dMin + (magnetosphere.dMax - magnetosphere.dMin) * 5 / (magnetosphere.depths - 1)) +
    0.5 * (magnetosphere.dMin + (magnetosphere.dMax - magnetosphere.dMin) * 6 / (magnetosphere.depths - 1))
  const twist = 0.6
  // The solver's family for that star, a law's own (ownFamily): a family solves a p from the nearest field it
  // has solved, so one kept from law to law gave a later law other last digits by the laws run before it
  let solved = null
  const solvedAt = p => {
    if (!solved) solved = createFamily(depth, { cells: 480 })
    return solved.at(p)
  }
  const ownFamily = () => { solved = null }

  law('The magnetosphere\'s table holds the field the solver gives between its nodes, twisted as Field Twist asks and out to the largest twist the star holds', t => {
    ownFamily()
    M.fillTwisted(field, magnetosphere, depth, twist)
    const chi = solvedAt(field.p)
    const parts = new Float64Array(3)
    let worst = 0
    for (const u of [0.95, 0.8, 0.5, 0.25, 0.1, 0.02, 0.005]) {
      for (const mu of [0.05, 0.3, 0.6, 0.9]) {
        const want = solved.solver.psiAt(chi, u, mu)
        worst = Math.max(worst, Math.abs(M.fluxAt(field, u, mu, parts)[0] / want - 1))
      }
    }
    t.below(`the most the table's flux strays from the solver's at 28 places, a star ${depth.toFixed(4)} deep twisted ${twist} rad, a share of it`, worst, 2e-4)
    t.near('the twist of the solved field\'s most twisted line at the p the table gives, radians', mostTwisted(solved.solver, chi).twist, twist, 2e-3)
    // The largest twist: the field the table gives there is the most twisted the family holds
    const largest = M.largestTwist(magnetosphere, depth)
    M.fillTwisted(field, magnetosphere, depth, largest)
    const end = field.p
    const most = mostTwisted(solved.solver, solvedAt(end)).twist
    t.near('the twist of the solved field\'s most twisted line at the largest\'s p, radians', most, largest, 2e-3)
    t.below('its twist 0.02 of p on, a share of it', mostTwisted(solved.solver, solvedAt(end - 0.02)).twist / most, 1)
    t.below('its twist 0.02 of p back, a share of it', mostTwisted(solved.solver, solvedAt(end + 0.02)).twist / most, 1)
    const ends = Array.from({ length: magnetosphere.depths }, (_, i) => magnetosphere.ends[2 * i])
    t.within('the largest twist any star Star Surface makes holds, the shallowest\'s (Star Surface 6), radians', Math.max(...ends), ends[0], 1e-12)
    t.within('the least, radians', Math.min(...ends), 0.937, 0.001)
  })

  law('A loop laid from the table is its field\'s line followed directly through the solved field: its place, its turn round the axis and its field', t => {
    ownFamily()
    M.fillTwisted(field, magnetosphere, depth, twist)
    const chi = solvedAt(field.p)
    const { p, C } = solved.solver.P
    const current = Math.sqrt(C * p / (1 + p))
    const parts = [0, 0]
    // The line's way in theta: dr / dtheta = alpha r B_r / B_theta, dphi / dtheta = B_phi / (sin(theta) B_theta)
    // (Kojima's eq. 12), its field from the solver's flux at each place
    const slope = (r, theta, out) => {
      const u = 1 / r
      const mu = Math.cos(theta)
      const psi = solved.solver.psiAt(chi, u, mu, parts)
      const alpha = Math.sqrt(1 - depth * u)
      const sine = Math.sin(theta)
      const radial = -u * u * parts[1]
      const meridian = alpha * u ** 3 * parts[0] / sine
      const round = u * current * Math.max(psi, 0) ** (1 + 1 / p) / (alpha * sine)
      out[0] = alpha * r * radial / meridian
      out[1] = round / (sine * meridian)
      out[2] = Math.log(Math.hypot(radial, meridian, round) / 2 * alpha / Math.sqrt(1 - depth))
      return out
    }
    let worstPlace = 0
    let worstTurn = 0
    let worstField = 0
    for (const reach of [2.5, 8]) {
      lay(reach)
      const loop = pointsOf(0)
      // its foot on the solver's surface, then RK4 in theta to the equator
      const psi = solved.solver.psiAt(chi, 1 / reach, 0)
      let lo = 0
      let hi = 1
      for (let i = 0; i < 60; i++) {
        const mid = 0.5 * (lo + hi)
        if (solved.solver.psiAt(chi, 1, mid) > psi) lo = mid
        else hi = mid
      }
      const foot = Math.acos(0.5 * (lo + hi))
      const k1 = [0, 0, 0]
      const k2 = [0, 0, 0]
      const k3 = [0, 0, 0]
      const k4 = [0, 0, 0]
      const steps = 4000
      const step = (Math.PI / 2 - foot) / steps
      let r = 1
      let phi = 0
      const path = [[foot, 1, 0, slope(1, foot, k1)[2]]]
      for (let i = 0; i < steps; i++) {
        const theta = foot + i * step
        slope(r, theta, k1)
        slope(r + 0.5 * step * k1[0], theta + 0.5 * step, k2)
        slope(r + 0.5 * step * k2[0], theta + 0.5 * step, k3)
        slope(r + step * k3[0], theta + step, k4)
        r += step / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])
        phi += step / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
        path.push([theta + step, r, phi, slope(r, theta + step, k1)[2]])
      }
      // the line's turn from its north foot to the equator is half its twist; the loop's is centred on it
      for (let k = 0; k < MARK_POINTS / 2; k += 3) {
        const at = (loop[k].theta - foot) / step
        const i = Math.min(Math.floor(at), steps - 1)
        const s = at - i
        const [ra, rb] = [path[i][1], path[i + 1][1]]
        const [pa, pb] = [path[i][2], path[i + 1][2]]
        const [fa, fb] = [path[i][3], path[i + 1][3]]
        worstPlace = Math.max(worstPlace, Math.abs(loop[k].r / (ra + (rb - ra) * s) - 1))
        worstTurn = Math.max(worstTurn, Math.abs(loop[k].round - (pa + (pb - pa) * s - phi)))
        worstField = Math.max(worstField, Math.abs(loop[k].strength - (fa + (fb - fa) * s)))
      }
      t.within(`where the loop of reach ${reach} crosses the equator, star radii`, r, reach, 2e-4)
    }
    t.below('the most a loop\'s place strays from the line followed directly, a share of it', worstPlace, 3e-4)
    t.below('the most its turn round the axis strays, radians', worstTurn, 2e-3)
    t.below('the most the log of its field strays', worstField, 1e-3)
  })

  law('A twisted star\'s caps are as hot as its twisted field stands at its surface: between the table\'s nodes, the angle the heat is read by is the solver\'s', t => {
    ownFamily()
    // The field a static observer measures at the surface (u = 1), from the solver's flux and its slopes:
    // B_r = -d_mu Psi, B_theta = alpha d_u Psi / sin(theta), B_phi = I(Psi) / (alpha sin(theta)); its angle to
    // the normal against the one the heat reads, tan Theta = sqrt(L) tan(theta) / 2, L read from the star's
    // table of its lean (surfaceLean) at cosines from the pole between the table's points, and the heat of
    // each, Greenstein and Hartke's at Cap Contrast 2.5
    const { LEAN_CELLS, surfaceHeat, surfaceLean } = m.star_surface
    const parts = [0, 0]
    const chiCaps = 2.5 ** -4
    const heatOf = upright => upright + chiCaps * (1 - upright)
    const largest = M.largestTwist(magnetosphere, depth)
    let worstAngle = 0
    let worstHeat = 0
    let mostTurned = 0
    for (const asked of [0.3, twist, 0.85, largest]) {
      M.fillTwisted(field, magnetosphere, depth, asked)
      const leans = M.fillSurfaceLean(field, new Float64Array(2 * LEAN_CELLS))
      const chi = solvedAt(field.p)
      const { p, C } = solved.solver.P
      const current = Math.sqrt(C * p / (1 + p))
      const alpha = Math.sqrt(1 - depth)
      for (let k = 0; k < LEAN_CELLS; k += 3) {
        const c = (k + 0.37) / LEAN_CELLS
        const sine = Math.sqrt(1 - c * c)
        const psi = solved.solver.psiAt(chi, 1, c, parts)
        const radial = -parts[1]
        const meridian = alpha * parts[0] / sine
        const round = current * Math.max(psi, 0) ** (1 + 1 / p) / (alpha * sine)
        const angle = Math.atan2(Math.hypot(meridian, round), Math.abs(radial))
        const read = Math.atan(Math.sqrt(surfaceLean(leans, c)) * sine / (2 * c))
        worstAngle = Math.max(worstAngle, Math.abs(read - angle))
        const upright = Math.cos(angle) ** 2
        worstHeat = Math.max(worstHeat, Math.abs(surfaceHeat(c, chiCaps, leans, 1, 0, 0) / heatOf(upright) - 1))
        // How far the twist leans the field from the untwisted dipole's, for the scale of the gaps
        mostTurned = Math.max(mostTurned, Math.abs(angle - Math.atan(m.star_surface.dipoleLean(depth) * sine / (2 * c))))
      }
    }
    t.below(`the most the field's angle to the normal the heat reads strays from the solver's, a star ${depth.toFixed(4)} deep twisted 0.3, ${twist}, 0.85 rad and its largest, ${largest.toFixed(4)}, at 43 cosines from the pole each, radians`, worstAngle, 1e-4)
    t.below('the most (T / T_pole)^4 there strays from the heat the solved field gives, a share of it', worstHeat, 1e-4)
    t.above('the most the twist moves that angle from the untwisted dipole\'s, radians', mostTurned, 0.05)
  })

  law('At Field Twist 0 a star\'s caps are as hot as the dipole in its gravity leaves them, as before; a twisted star\'s heat waits for the magnetosphere\'s table and is then its twisted field\'s', t => {
    const { LEAN_CELLS, surfaceHeat } = m.star_surface
    const { surfaceDepth } = m.ray_image
    const STAR = { neutronStar: 1, neutronSurface: 1.6, blackHoleSpin: 0, neutronCaps: 2.5 }
    const deep = surfaceDepth(1.6)
    const lean = dipoleLean(deep)
    const untwisted = frameOf(m, STAR).composite.neutronLean
    const points = Array.from({ length: LEAN_CELLS }, (_, k) => untwisted.table[2 * k])
    t.is('the least of the lean handed at Field Twist 0, (G / F)^2', Math.min(...points), lean * lean)
    t.is('the most of it', Math.max(...points), lean * lean)
    // Greenstein and Hartke's heat with that lean, as the heat was worked out before the table: the same
    // arithmetic, so the same number to the last bit
    const chi = 2.5 ** -4
    let unlike = 0
    for (const c of [1, 0.93, 0.71, 0.5, 0.2, 0.05, 0, -0.4, -1]) {
      const along = 4 * c * c / (4 * c * c + lean * lean * (1 - c * c))
      if (surfaceHeat(c, chi, untwisted.table, 1, 0, 0) !== along + chi * (1 - along)) unlike++
    }
    t.is('the cosines from the pole where (T / T_pole)^4 is not the closed form\'s to the bit, of nine', unlike, 0)
    // Twisted, before the table comes: the untwisted dipole's still; then the twisted field's, swollen by its
    // currents, which leaves the surface nearer upright than the dipole's on the magnetic equator
    const { scene, input } = sceneOf(m, { ...STAR, neutronTwist: 0.5 })
    scene.advance(1 / 60, input)
    const waiting = Float64Array.from(scene.frame.composite.neutronLean.table)
    t.is('the cells of a twisted star\'s lean that are not the dipole\'s before the table comes', waiting.filter((value, i) => i % 2 === 0 ? value !== lean * lean : value !== 0).length, 0)
    const before = scene.save()
    scene.setMagnetosphere(magnetosphere)
    scene.advance(1 / 60, input)
    const twisted = Float64Array.from(scene.frame.composite.neutronLean.table)
    M.fillTwisted(field, magnetosphere, deep, 0.5)
    const own = M.fillSurfaceLean(field, new Float64Array(2 * LEAN_CELLS))
    t.is('after, the cells that are not the twisted field\'s of the table', twisted.filter((value, i) => value !== own[i]).length, 0)
    t.below('its lean on the magnetic equator, a share of the dipole\'s', twisted[0] / (lean * lean), 1)
    // A seek back to a copy from before the table came takes the twisted field again at the next frame
    t.is('a copy of the scene keeps no table of its own', before !== null && scene.load(before), true)
    scene.advance(1 / 60, input)
    t.is('after a seek back to a frame from before it came, the cells not the twisted field\'s', scene.frame.composite.neutronLean.table.filter((value, i) => value !== own[i]).length, 0)
  })

  law('Field Twist past the largest twist a star holds draws its largest: no static field holds more', t => {
    const largest = M.largestTwist(magnetosphere, depth)
    M.fillTwisted(field, magnetosphere, depth, largest)
    const at = Float64Array.from(field.h)
    M.fillTwisted(field, magnetosphere, depth, 2 * largest)
    t.is('the twist the field holds at twice its largest, radians', field.twist, largest)
    t.below('the most its modes differ from the largest\'s', Math.max(...field.h.map((h, i) => Math.abs(h - at[i]))), 1e-15)
  })

  law('A twisted star\'s loops wait for the magnetosphere\'s table, which the page and a film hand over, and are drawn from it', t => {
    const STAR = { neutronStar: 1, neutronSurface: 1.6, blackHoleSpin: 0, fieldLines: 1, fieldLineFeet: 2, neutronTwist: 0.5 }
    const { scene, input } = sceneOf(m, STAR)
    scene.advance(1 / 60, input)
    t.is('the draws of a twisted star\'s field before the table comes', scene.frame.marks.count, 0)
    // a copy of the scene from before the table came, which a film's seek may put back (save, load)
    const before = scene.save()
    scene.setMagnetosphere(magnetosphere)
    scene.advance(1 / 60, input)
    t.is('after, a shell each', scene.frame.marks.count, 2)
    t.is('a copy of the scene keeps no table of its own', before !== null && scene.load(before), true)
    scene.advance(1 / 60, input)
    t.is('after a seek back to a frame from before it came, a shell each still', scene.frame.marks.count, 2)
    t.is('an untwisted star\'s, which need none', frameOf(m, { ...STAR, neutronTwist: 0 }).marks.count, 2)
  })

  law('A twisted loop\'s light is whole where its field resonates with the surface\'s light, and a tenth where it is 8.6 times off', t => {
    // 10^14 gauss and 3 million kelvin: electrons' cyclotron energy 11.577 keV at 10^12 gauss, light at 2.82 k T
    const resonant = 2.82 * 8.617333e-8 * 3e6 / 11.577 * 1e12
    t.within('the pole\'s field over the resonant field', resonantField(14, 3e6), 1e14 / resonant, 1e-12)
    const times = resonantField(14, 3e6)
    t.within('the light where the field over the pole\'s, times the climb, is 1 / that', M.loopLight(-Math.log(times), times), 1, 1e-12)
    t.within('where it is 8.6 times that', M.loopLight(-Math.log(times) + Math.sqrt(2 * Math.log(10)), times), 0.1, 1e-9)
    t.within('where it is 8.6 times under', M.loopLight(-Math.log(times) - Math.sqrt(2 * Math.log(10)), times), 0.1, 1e-9)
    t.is('a plain line\'s, resonance 0', M.loopLight(-3, 0), 1)
  })

  law('A line of the jets\' field is a level line of the table\'s flux, and winds round the axis by the table\'s B_phi / B_p a unit of its length over its distance from the axis, drawn round', t => {
    const tableFile = readTable(m, 'MAD_0.94.jet')
    if (!tableFile) return
    const field = jetField([tableFile])
    const pair = createJetSpinPair()
    const rates = new Float64Array(4)
    const half = FIELD_POINTS / 2
    const lines = new Float64Array(3)
    // A foot's line, FIELD_ROWS rows read on as one; its north side, the second half, from the outline out
    const northOf = foot => Array.from({ length: half }, (_, k) => {
      const at = (foot * FIELD_ROWS * MARK_POINTS + half + k) * 4
      const [x, y, z, along] = [table[at], table[at + 1], table[at + 2], table[at + 3]]
      const r = Math.hypot(x, y, z)
      return { x, y, z, along, r, out: Math.hypot(x, y), round: Math.atan2(y, x) }
    })
    // Two feet, from 6 r_g (a hole's outline) out to 500 r_g, at the field's own twist, a throat radius an r_g,
    // the field's north below the sheet and turning the plane's way
    layJetLines(table, 0, 2, rates, field, pair, 0, 6, 500, 1.7, 1, 1, 1, 1)
    const north = northOf(0)
    // Its psi at each point within the table's reach, against the level it was laid at (a share of the north
    // side's flux through the horizon), in the table's own step, a byte: 2 / 255 of the scale
    const psis = []
    for (const p of north) {
      if (p.r > 900 || p.r < 6.5) continue
      jetLines(field, pair, 0, Math.log(p.r), Math.acos(p.z / p.r), lines)
      psis.push(lines[0])
    }
    const mean = psis.reduce((a, b) => a + b, 0) / psis.length
    t.above('points of the first foot\'s north side read inside the table', psis.length, 500)
    t.below('the farthest psi strays along it, in the table\'s steps', Math.max(...psis.map(v => Math.abs(v - mean))) / (2 / 255), 0.5)
    // Its turn round the axis from the outline, against the table's B_phi / B_p over R summed along the drawn
    // line (the trapezoid's, read where it is drawn), and its length along the line, the helix's own
    let turned = 0
    let wanted = 0
    let worst = 0
    let longest = 0
    let lengthOff = 0
    let rate = 0
    for (let i = 1; i < north.length; i++) {
      const [a, b] = [north[i - 1], north[i]]
      let piece = b.round - a.round
      piece -= 2 * Math.PI * Math.round(piece / (2 * Math.PI))
      turned += piece
      longest = Math.max(longest, Math.abs(piece))
      lengthOff = Math.max(lengthOff, Math.abs(b.along - a.along - Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)))
      if (b.r > 900) continue
      if (i === 1) {
        jetLines(field, pair, 0, Math.log(a.r), Math.acos(a.z / a.r), lines)
        rate = lines[2] / a.out
      }
      jetLines(field, pair, 0, Math.log(b.r), Math.acos(b.z / b.r), lines)
      const next = lines[2] / b.out
      wanted += 0.5 * (rate + next) * Math.hypot(b.out - a.out, b.z - a.z)
      rate = next
      worst = Math.max(worst, Math.abs(turned - wanted))
    }
    t.above('its turns round the axis out to 900 r_g', Math.abs(wanted) / (2 * Math.PI), 10)
    t.below('the most its turn strays from the table\'s, radians', worst, 0.1)
    t.below('the most a drawn piece of it turns round the axis, radians (a fortieth of a turn)', longest, 2 * Math.PI / 40)
    t.below('the most a piece\'s length along the line strays from the piece, r_g', lengthOff, 1e-3)
    t.above('the rate the first foot\'s line turns at, c / r_g, a line through a hole of spin 0.94 (half its horizon\'s 0.35 is 0.17)', rates[0], 0.05)
    // At Line Length's end, 200 radii (1 040 r_g), a piece still turns under a quarter of a radian
    layJetLines(table, 0, 2, rates, field, pair, 0, 6, 1040, 1.7, 1, 1, 1, 1)
    let most = 0
    for (const foot of [0, 1]) {
      const side = northOf(foot)
      for (let i = 1; i < side.length; i++) {
        let piece = side[i].round - side[i - 1].round
        piece -= 2 * Math.PI * Math.round(piece / (2 * Math.PI))
        most = Math.max(most, Math.abs(piece))
      }
    }
    t.below('the most a drawn piece turns round the axis at Line Length\'s end, radians', most, 0.25)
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
