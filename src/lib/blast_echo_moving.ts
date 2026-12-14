// The light echo of a blast round a pair that moves or spins (F16): what blast_echo.ts draws round a still pair
// without spin, with light on the null geodesic of the pair's whole metric (pair_metric.ts, step_pair.ts and
// step_pair_kerr.ts; docs/scene/companion.md, "The field of two holes"): its shift, the holes' motion and each
// one's turn of space, the lapse's motion terms and each hole's Kerr space, the holes where they stand at the
// light's own time along its path.
//
// Light's pull is the step's own law in light's limit. A body's acceleration on the metric's geodesic is
// -Gamma(u, u), a square form of its four-velocity (dt / dl, u), and its dt / dl comes of g(u, u) = -c^2; at a
// speed so far past light's that c^2 is lost in the last digit of c^2 + u h u, g(u, u) is 0 and the path is
// light's. So light's pull at a velocity v is pairMotion's at LIGHT_LIMIT v, over LIGHT_LIMIT squared, and its
// clock, dt / dl, 1 over LIGHT_LIMIT times the pace it gives: a power of two, so the scaling rounds nothing, and
// these laws' text of the metric is not written again for light. The card's is, once: its pull and its clock are
// one function written for light (LIGHT_PULL_GLSL), the step's own with c^2 out of the clock's root, so a stage
// lays the metric once where the step's pull and pace asked in turn laid it twice; a mirror's row holds each to
// the step's text asked at ECHO_LIGHT_LIMIT v. The camera's ray is followed back from the camera, against light:
// the same curve with the velocity turned round, whose dt / dl is the root's other sign, so the pull is asked at
// -v and the clock runs back.
//
// The pair moves while the light runs, about its centre of mass, where the blast stands: on its circle at the
// frame's rate (pairHoleAt's, the step's), each hole's spin standing as it stands; or, where it closes (Inspiral),
// its spins turn its plane (Precession) or it merges while the light is out, on the orbit the scene's pair keeps,
// the pair's clock of pair_clock.ts (F27): Peters' gap and the phase it turns, the plane as precession carries it
// and the spins with it, and from the merger the one hole the two leave, each hole's motion the closed forms'
// exact rates. The blast's light runs Light Crossing times as slow as the world's (blast.ts), so the pair moves
// that many times as far along its path; the field at each moment is the world's own.
//
// That field is the near zone's, which turns with the holes in the same instant however far off it stands, only
// within c / Omega of a hole (F25): farther out a moving body bends and delays light as the body it was at the
// retarded moment, t_r = t - |x - X(t_r)| / c in the world's light (Kopeikin and Schaefer 1999, the
// Lienard-Wiechert potentials of the linear field), and the potentials there are those of a hole moving on
// uniformly from where it stood then at the velocity it had then. So past RETARDED_FROM of c / Omega each hole is
// heard where it stood at a moment between the light's own and its retarded one, the whole retarded one past
// RETARDED_TO (hearAt): its place carried on from there at its velocity then, its acceleration faded out, so at the
// join the field is the near zone's to its own order, the hole's place moved by half its acceleration times the
// delay squared standing for the acceleration's term the near zone carries. The terms the two share take the line
// between the holes as they stood at that moment (PAIR_APART of pair_metric.ts).

// The camera's clock is the scene's, set so that the blast's own light reaches the camera at Blast Clock 0: the
// camera stands T later than the frame, T the light-time of the blast's own light to the camera, and its ray,
// followed back, finds the pair of the frame where it has run T and the pair of later frames nearer the camera.
// tau, how much later than the blast's own light a grain is seen lit, is the blast's light-time to the grain,
// plus the grain's to the camera, less T, as round a still pair.
//
// The blast's light: the turn and a spin off the axis break the symmetry about the line through both holes, so
// its table is laid over the dust's sheet itself, where every grain a pixel shows lies: an angle round the foot
// of the blast on the sheet and a distance from it (ECHO_SHEET_ANGLES by ECHO_TABLE_RADII), each texel light
// shot from the blast through the pair as it stood when the star exploded and turned on from there, aimed in two
// angles (movingLeg). It is laid in the sheet's own frame, the blast's direction from the camera and the main
// hole's from the blast as it stood then, which a camera turning about itself does not turn, and traced when
// what it is traced for moves a ten-thousandth there (echoSheetShape): the pair as it stood at the blast, which
// a circular pair's frames all give alike, the sheet's depth, or the line of sight past the pair. The camera's
// distance along that line asks the blast's own shot to the camera again (sheetHere) and no trace.
//
// Lengths in the main hole's Schwarzschild radii, times in them over the world's light, places in the frame of
// the sky's camera (composite_lens.ts), as blast_echo.ts has them.

import type { UniformRows } from './uniform_rows'
import {
  ECHO_LEG_AIM, ECHO_LEG_STEP, ECHO_NONE, ECHO_PAIR_FRAME, ECHO_PAIR_GLSL, ECHO_PAIR_STEP, ECHO_PAIR_STEPS, ECHO_TABLE_RADII, PAIR_FINE, pairStride, roundLength,
  type PairSteps
} from './blast_echo'
import {
  PAIR_APART, PAIR_APART_RATE, PAIR_FALLS, PAIR_FLOORS, PAIR_JERKS, PAIR_LIGHT, PAIR_PLACES, PAIR_ROW, PAIR_SIZES, PAIR_SPEEDS, PAIR_SPIN, pairCarriesClock, pairMetric, pairMotion,
  pairMotionTimed, pairRootless, pairTimeRate
} from './pair_metric'
import { TURN_GLSL } from './step_laws'
import {
  CLOCK_HOLES, CLOCK_ON_GLSL, CLOCK_TABLE, CLOCK_VECTORS, PAIR_CLOCK, PAIR_CLOCK_GLSL, clockArgs, clockHoles, clockParams, clockLine, clockMerger, clockMoved, clockOn,
  clockTable, clockTurn, clockTurned
} from './pair_clock'
import { PAIR_HOLE_GLSL, PAIR_PULL_GLSL } from './step_pair'
import { PAIR_BOOST_GLSL } from './step_pair_boost'
import { PAIR_KERR_GLSL } from './step_pair_kerr'
import { CRITICAL_IMPACT, PHOTON_SPHERE, horizonRadius } from './units'

// How far past light's speed the pull is asked, here in doubles (2^30: c^2 is lost under 2^-53 of the square), and
// in the rows that hold the card's own text of light's pull to the step's, in floats (2^14, under 2^-24)
const LIGHT_LIMIT = 2 ** 30
export const ECHO_LIGHT_LIMIT = 2 ** 14
// The table over the sheet: its angles round the foot of the blast, a whole turn, at the spacing the still
// pair's table has over its half turn; the shots a texel is aimed with at most. A shot is taken where it lands
// within the still pair's miss (ECHO_LEG_AIM of the distance), its time carried to the place along the ray by
// light's clock there, as the still pair's is. A place behind a hole is sought on both sides of it and takes the
// first light (F31, 12.12.2026): round a moving hole the far side's may come first, by up to 1.1 r_s / c round the
// closing pair. 96: over every fourth texel each way of 22 tables round ten pairs a texel takes 3.6 to 10.8 shots on
// the mean, and 14 of 44 881 stand dark or late; 48 leaves 19 more so, 32 leaves 313. The bound is the search's cost:
// the table's time follows its slowest texels, those a hole leaves as their light gets there, lit at 48 to 96 shots,
// and 943 of those tables' 720 896 that run to it dark, a few dozen a table by a hole (the table 2.0 to 2.3 times its
// time at 32: F38 of docs/physics_plan.md). In nature light reaches every place a hole has left, there by going
// round the hole past the half turn movingMarch leaves: the card lays the table from the blast's light front first
// (ECHO_FRONT, F42), and the search runs only on the texels the front leaves dark
export const ECHO_SHEET_ANGLES = 256
const ECHO_MOVING_SHOTS = 96
// The search's own numbers (movingLeg), which hold its shots down and shape no picture: a launch's step at most,
// radians, aimed straight; how far outside the cone a hole takes of the blast's light a place counts as behind
// the hole; the shots a plane's bracket takes at most, and the planes a search turns through; the first turn of
// a search's planes and a turn at most, radians; how near two searches' lights are to be one, r_s / c; and how
// many misses off the light may land to be the place's once a search's shots or planes are spent
const ECHO_MOVING_REACH = 0.3
const ECHO_MOVING_CLEAR = 0.15
const ECHO_MOVING_BRACKET = 12
const ECHO_MOVING_ROUNDS = 8
const ECHO_MOVING_PROBE = 0.15
const ECHO_MOVING_SWING = 0.8
const ECHO_MOVING_SAME = 1e-3
const ECHO_MOVING_LOOSE = 5
// The share of a straight search's step that halved so far has stalled it: the place's light bends round the
// nearer hole, sought in its planes. Run on to the shots' end, such a search took up to 96 shots by a hole, for
// no light the sky's first image gives (F31, 12.12.2026)
const ECHO_MOVING_STALL = 1 / 64
// How near the hole's direction, as a share of the cone it takes, a place is sought from the other side once its
// own side has found light: over every fourth texel each way of 22 tables round 10 pairs (5 that turn, 2 held still
// with spins, 3 wider), a place whose first light came round the other side stood at most 0.54 of the cone from
// the direction (F31, 12.12.2026); none round the pairs at gap 20.8, Distance 8's
const ECHO_MOVING_SIDE = 0.7
// A bracket's end that took no light holds a miss of ECHO_MOVING_UNLIT, read as lit below ECHO_MOVING_LIT (the
// sheet table's text, where a flag would stand live through every shot's march)
const ECHO_MOVING_UNLIT = 1e30
const ECHO_MOVING_LIT = 1e20
// How many radii of its circle from a hole a step is held to the hole's own speed (movingMarch)
const ECHO_MOVING_SWEEP = 8
// Where a hole outruns the blast's light (F26: Light Crossing times Orbit Speed times the hole's speed, the
// `outrun`, past 1) a hole passes the light more than once, and a place's first light may come by any of the
// crossings (outrunSky). The march's steps then grow with the outrun: within ECHO_MOVING_SWEEP radii of its circle a
// step is held to the hole's run, a share 1 / outrun of the stride, and everywhere to a radian of the holes' turn, a
// light-time 1 / (Omega slow) a step, so both bounds ask steps in proportion to the outrun; the card's
// (ECHO_MOVING_STEPS) times the outrun, up to ECHO_OUTRUN_MOST times (light slowed twenty times round the closest
// pair: an outrun of 4.2; the products of F26's law, 10 and 20, ask 10 and 20 times). Past it the steps are spent
// before the light gets there, and the light is lost as below it. Frame time holds the bound: the sheet table's pass
// is traced when its shape changes, and an outrun's table is drawn a row a draw (particle_renderer.ts).
// A simplification, the operator's yes under the standing word of 09.12.2026, taken 13.12.2026 (F26): it leaves out
// light whose march wants more than ECHO_OUTRUN_MOST times the card's steps; it stops holding past an outrun of 20
// (Light Crossing times Orbit Speed past 95 round the closest pair, past some 170 round Size 0.7 at Distance 8), where
// light to the farther texels runs out of steps and they stand dark; nature's law, steps without bound, costs the
// table's pass and sheetHere's shot in proportion to the outrun past it (unmeasured: no bench, the operator's word of
// 13.12.2026)
export const ECHO_OUTRUN_MOST = 20
// The sky's launches where a hole outruns the light (outrunSky): rings of ECHO_OUTRUN_RINGS polar angles round the
// place's direction from the blast, each of twice as many launches round as its sine gives and its first again at
// its end, so the ring's landings close; the search's shots at most, the scan's 90 among them; a candidate's bracket
// along its ring at most, and its Newton's rounds of three shots at most, each nudge ECHO_OUTRUN_NUDGE radians across
// the launch; how near the place a ring's landings pass between two neighbours for the light between them to be
// sought, as a share of the two's spread; and the Newton steps halved at most before a candidate is left
const ECHO_OUTRUN_RINGS = 8
const ECHO_OUTRUN_SHOTS = 192
const ECHO_OUTRUN_BRACKET = 6
const ECHO_OUTRUN_ROUNDS = 6
const ECHO_OUTRUN_NUDGE = 1e-3
const ECHO_OUTRUN_CORRIDOR = 0.5
const ECHO_OUTRUN_HALVINGS = 4
// A hole is met a ten-thousandth outside its horizon, as the still pair's is
const HORIZON_MET = 1.0001
// The share of the time to the merger the search's aim takes the pair at, at most (movingLeg): the two as they last
// stood apart, which aims a shot and shapes no picture
const MERGER_SHY = 0.999999
// How far a step of the card's share (ECHO_PAIR_STEP) turns each hole's velocity at most, radians: a step's pair-time
// is held to that share of |v| / |w|, the time the hole takes to turn its velocity by one, as a step's length is held
// to a share of the distance from a hole. A stride by distance alone left the field of a close fast pair turning
// some 2 rad under a step far off: the camera's ray round two equal holes 5.7 r_s apart came 0.22 off the fine
// light where the bar is 0.02, 0.0088 at half the share. Held to one radian, 0.0091 for 11% more steps, and round
// the pair of Size 0.7 at Distance 8 no step more (F30, 12.12.2026)
const ECHO_MOVING_TURN = 1
// Where a hole's field is heard from its retarded moment (F25): from RETARDED_FROM to RETARDED_TO times c / Omega
// from the hole, Omega its turn's rate (|w| / |v|), the moment moves from the light's own to the retarded one by
// smoothstep's share, the whole retarded one past it; the retarded moment found by Newton's steps on t_r = t -
// |x - X(t_r)|, RETARDED.rounds lays of the pair a hole and stage, the last at the moment taken (the law's reference
// asks more). Newton's first delay is the place's distance from the centre, which the answer lies within the hole's
// circle of, then a step of Newton's on that circle as the hole turns now (its place from the centre turned back by
// Omega delay, no lay). Over 3 000 places from half c / Omega to 2 000 r_s (14.12.2026), against the moment solved to
// the last digit: that step leaves it 0.086 r_s / c off round the closest pair and 0.32 round Size 0.1 at 6 r_s, the
// first lay 7.4e-5 and 9.4e-4, the second 5.9e-11 and 8.8e-9. The hole's own distance carried back along its velocity,
// the start before, stood up to twice its circle off, and two lays left 3.4e-4 and 0.013. A step's pair-time is then held to its share of a
// radian's turn of the moment heard, not of the light's own: light running out at the world's speed rides the
// moment its field was sent at, and the turn's bound leaves its steps to the distance's.
// A simplification, the operator's yes under the standing word of 09.12.2026, taken 13.12.2026 (F25). What it
// leaves out: the pull is the geodesic of each hole's potentials with the moment it is heard at held where the
// light stands, Kopeikin and Schaefer's without the slope of the retarded moment (each hole's acceleration's own
// field, which summed over the two is the pair's wave, and the rate the moment heard runs at along the light); the
// join, where the field is a blend of the near zone's and the retarded one's, nature's in neither; the terms the two
// share heard from the line at the main hole's moment. Where it stops holding: the slope left out turns the light by
// some of the wave's strain, 4 G mu v^2 / (c^4 r) with v the holes' speed apart (0.18 r_s / r round the closest
// pair, 0.034 round Size 0.7 at Distance 8), against its bend of order r_s / b, and moves its light-time by that turn's square alone (Fermat's
// principle: the potentials, which give the light-time to first order, are the retarded ones); the join lies from
// 6.8 to 13.6 r_s of a hole of the closest pair, where the near zone's error is of order (Omega r)^2 of its motion
// terms. Nature's law: the slope of the retarded moment in the symbols, each hole's field differentiated again with
// its place moving at its acceleration times the delay and its velocity at its acceleration, a second pass of the
// boosted hole's symbols a hole and stage, and the waves' own field from the holes' quadrupole beside it (unmeasured:
// no bench, the operator's word of 13.12.2026)
const RETARDED_FROM = 0.5
const RETARDED_TO = 1
const RETARDED_ROUNDS = 3
// A step that would cross an edge of a hole's join (RETARDED_FROM or RETARDED_TO over Omega from it) ends this share of
// the edge's radius past it: smoothstep's second derivative steps there, and a step of Runge and Kutta's across that
// loses its order. Round the closest pair the camera's ray at (0.2, 0.5) edge on, 13 r_s behind the blast, crossed the
// second hole's outer edge in one step from 22.5 to 11.9 r_s of it, and its grain 59 r_s from the blast stood 0.0232 off
// the fine light's (echoMovingGrain's row, the bar 0.02); at half the card's share the step that crossed it alone moved
// the grain, and ended at the edge it moved none (14.12.2026)
const RETARDED_PAST = 0.01
export const RETARDED = { rounds: RETARDED_ROUNDS }
// The merger, where the pair's field is two holes on one side of a moment and one on the other: a step stops short of
// it, at a share of the pair-time to it, until it stands within MERGER_NEAR r_s / c of it, and crosses it then in a
// step of twice that, so no stage of a longer step stands across it. Stepped over, the stage that stood across it
// moved the camera's ray past a merging pair by 0.029 of its place at any share; a reference four times finer moved
// with it (F30, 12.12.2026)
const MERGER_NEAR = 0.001
const MERGER_APPROACH = 0.9
// Light followed toward the sheet's plane that heads away from it, outward from the pair's centre and farther out
// than LEAVES_REACH times either hole's distance from it, is lost: what the pair can still turn it by is less than
// the slope it leaves the plane at. A ray outward from the centre at d stays at least sqrt(d^2 + l^2) from it after
// l more, so 2 R less from a hole, R the holes' reach (doubled for a pair its waves had wider apart earlier in its
// clock); a pull of light at most LEAVES_PULL r_s / r^2 a hole at rest, (1 + v) / (1 - v) times that for one moving
// at v, a bound past the boosted field's (light's bend by a moving hole is sqrt((1 + v) / (1 - v)) times a still
// one's at most); its integral over the rest of the path at most pi / 2 sum r_s d / (d - 2 R)^2. Such a ray ran to
// the loop's end for no grain: 2.2% of the camera's rays round the pair of spins 0.9 and 0.7, a quarter of the pulls
// (F30, 12.12.2026). Holes outrunning LEAVES_SWIFT of light hold no stop
const LEAVES_REACH = 8
const LEAVES_PULL = 3
const LEAVES_SWIFT = 0.9
// Fewer camera rays (F30): a pass of the composite marches the ray of every second pixel each way into a texture of
// their places on the sheet and light-times (echoMovingSeen), and the composite reads a pixel between them from the
// four round it where a line between two rays misses the third by at most ECHO_GRID_BAR (r_s and r_s / c) along
// either row and column of the twelve round its block, the error of the read there an eighth of that miss; where
// they part, or some meet no sheet, the pixel marches its own ray. Half the bar the march itself is held to (0.02,
// echoMovingGrain's mirror row), so a read stands within the bar of its own ray: over 80 windows of 16 by 16 pixels of
// the bench's frames round the pair of Size 0.7 at Distance 8, turning and with spins 0.9 and 0.7, the widest read
// 0.0041 r_s off its own ray's place and 0.0043 r_s / c off its time, and 70% of the pixels facing the sheet were read
// so, a quarter more being the grid's own (scripts/laws/echo.mjs, "The coarse grid of the camera's rays").
// A simplification, the operator's yes under the standing word of 09.12.2026, taken 12.12.2026 (F30): it leaves out
// each pixel's own ray where its neighbours agree; it stops holding for features smaller than a block of two pixels
// that its twelve rays do not see (a sliver of light between rays that all meet no sheet is read dark: 0.010 to
// 0.020% of the pixels facing the sheet); nature's law, every pixel's own ray, costs the composite 22.3 to 22.5 ms a
// frame round the pair of spins 0.9 and 0.7 on the RTX 3070, the grid and the pixels it leaves 5.8 to 6.1
// (bench.mjs passes --rate 60, Blast Clock 3, 12.12.2026)
export const ECHO_GRID_BAR = 0.01

/**
 * Whether light `off` from the pair's centre, heading outward from it (`outward`, its place from the centre dotted
 * with its heading, at least 0) and away from the sheet's plane at the sine `away` of its slope, can no longer be
 * turned back to the plane by holes of r_s summing to `sizes` within `reach` of the centre, the faster running at
 * `swift` of light: the loop's end would hand it back lost (echoMovingMarch's leavesPair).
 */
export function leavesPair (off: number, outward: number, away: number, reach: number, swift: number, sizes: number) {
  if (outward < 0 || away <= 0 || swift >= LEAVES_SWIFT || off < LEAVES_REACH * reach) return false
  const room = off - 2 * reach
  return away > LEAVES_PULL * (1 + swift) / (1 - swift) * 0.5 * Math.PI * sizes * off / (room * room)
}

// A pair as light meets it: the holes' places at a moment, the centre they turn about, their sizes, the turn (its
// axis times its rate, radians per r_s / c of the world's light), how many times slower than the world's the
// light runs, and each hole's spin, chi along its axis; and the pair's clock (pair_clock.ts), which, where it closes,
// turns its plane or merges, says where the holes stand at every other moment, the sizes before they merge
export const LIGHT_PAIR = { first: 0, second: 3, centre: 6, sizes: 9, turn: 11, slow: 14, spins: 15, clock: 21, length: 21 + PAIR_CLOCK.length } as const

// What a march hands back: 1 where the light met the plane or the sphere, -1 or -2 where the first hole or the
// second took it, 0 where it was lost; its place, its velocity, its light-time, and light's clock there
export const MOVING_HIT = { state: 0, place: 1, heading: 4, time: 7, clock: 8, length: 9 } as const

// The shots the twin's searches have taken and the stages its marches have stepped, for the sheet table's survey
// (`node scripts/lab.mjs sheet`), which sets them to 0 before a texel and reads them after: the search's cost by
// texel, since the table's time follows its slowest texels (F31, F38)
export const MOVING_TALLY = { shots: 0, stages: 0 }
// The launch, a unit direction in the pair's frame from the blast, of the light movingLeg last took for a place (lab
// tools: the sheet's survey finds it again in the fine steps)
export const MOVING_FOUND = new Float64Array(3)

// The aim's launch `start` turned into the pair's frame, into MOVING_FOUND
function foundAt (x: number, y: number, z: number) {
  const l = Math.sqrt(x * x + y * y + z * z)
  for (let c = 0; c < 3; c++) MOVING_FOUND[c] = (x * basis[c] + y * basis[3 + c] + z * basis[6 + c]) / l
}

// The card's steps for the blast's light (the camera's ray takes the same count at the still pair's share of the
// stride): the still pair's share, and twice its steps at most, which light slowed five times and more spends by
// the holes that outrun it; where a hole outruns the light the sheet table's marches take these times the outrun
// (ECHO_OUTRUN_MOST)
const ECHO_MOVING_STEPS = 2 * ECHO_PAIR_STEPS
export const MOVING_LEG_CARD: PairSteps = { step: ECHO_LEG_STEP, steps: ECHO_MOVING_STEPS }
// The camera's ray in the composite (echoMovingRay): the still pair's share of a stride and the moving loop's steps
export const MOVING_CAMERA_CARD: PairSteps = { step: ECHO_PAIR_STEP, steps: ECHO_MOVING_STEPS }
// The references' steps, four times as fine as the still pair's (PAIR_FINE): the field of a turning pair changes
// as the pair turns, each moving hole's own field boosted (E36), which a stride by the distance to the holes alone
// does not follow far from them, the more the slower the light. Round two equal holes 5.7 r_s apart at Light
// Crossing 3, light sent 30 r_s out and followed back came back 3.2e-4 r_s off the blast at PAIR_FINE's step,
// 8.2e-5 at half of it and 2.2e-5 at a quarter. The habit: a reference is run at twice its fineness on the inputs it
// is added for; across a merger, before steps stopped short of it (F30), this one and twice as fine stood 0.17 r_s
// of a grain's place apart, the card's march and the reference stepping over it alike
export const MOVING_FINE: PairSteps = { step: PAIR_FINE.step / 4, steps: 4 * PAIR_FINE.steps }

/** The nearest light's distance from a hole is taken: its horizon met, the hole's r_s `size` and its spin chi along its axis. */
export const lightFloor = (size: number, spinX: number, spinY: number, spinZ: number) => HORIZON_MET * size * horizonRadius(Math.sqrt(spinX * spinX + spinY * spinY + spinZ * spinZ))

// The pair's row where the light stands (pair_metric.ts), a body, what pairMotion hands back, and the march's
// own numbers: a frame allocates none of them
const row = new Float64Array(PAIR_ROW)
const body = new Float64Array(6)
const motion = new Float64Array(5)
const pull = new Float64Array(3)
// The rate of light's clock, d(dt / dl) / dl, where lightAt last laid it (0 round a still pair that does not spin)
const ticking = new Float64Array(1)
const near = new Float64Array(2)
const at = new Float64Array(3)
const going = new Float64Array(3)
const stageAt = new Float64Array(3)
const stageGoing = new Float64Array(3)
const sumAt = new Float64Array(3)
const sumGoing = new Float64Array(3)
const nextAt = new Float64Array(3)
const nextGoing = new Float64Array(3)
const cutAt = new Float64Array(3)
const holes = new Float64Array(CLOCK_HOLES.length)
// The row light is pulled by, each hole where its field is heard from (hearAt), and the pair laid at a hole's
// retarded moment; each hole's share of that moment, its delay, the slope of the share along the distance times
// the delay, and its unit direction and speed where heard, for the swing a step is held to (swingOf); and the swing
const heard = new Float64Array(PAIR_ROW)
const sounded = new Float64Array(PAIR_ROW)
const heardShare = new Float64Array(2)
const heardDelay = new Float64Array(2)
const heardSlope = new Float64Array(2)
const heardFrom = new Float64Array(6)
const heardSpeed = new Float64Array(6)
// The line from the main hole to the second and its rate at each hole's moment heard, as they stand where it is not
const heardLines = new Float64Array(12)
const swing = new Float64Array(2)

/**
 * The pair's row `after` the moment `pair` holds it at, by the world's clock, into `row`: each hole turned about
 * the centre by the turn's rate, a circle's motion, with its speed, its acceleration and that one's rate there
 * (pairHoleAt's law, which a law of pnpm test holds this to), the nearest a distance is taken its horizon met.
 */
export function layLightPair (pair: ArrayLike<number>, after: number, into: Float64Array = row) {
  const P = LIGHT_PAIR
  if (clockOn(pair, P.clock)) {
    // The pair's clock: the gap, the phase and the plane at that moment, or the one hole the two leave
    const H = CLOCK_HOLES
    clockHoles(pair, P.clock, pair[P.centre], pair[P.centre + 1], pair[P.centre + 2], pair[P.sizes], pair[P.sizes + 1], after, holes)
    for (let c = 0; c < 6; c++) {
      into[PAIR_PLACES + c] = holes[H.places + c]
      into[PAIR_SPEEDS + c] = holes[H.speeds + c]
      into[PAIR_FALLS + c] = holes[H.falls + c]
      into[PAIR_JERKS + c] = holes[H.jerks + c]
      into[PAIR_SPIN + c] = holes[H.spins + c]
    }
    for (let a = 0; a < 2; a++) {
      into[PAIR_SIZES + a] = holes[H.sizes + a]
      into[PAIR_FLOORS + a] = lightFloor(holes[H.sizes + a], holes[H.spins + 3 * a], holes[H.spins + 3 * a + 1], holes[H.spins + 3 * a + 2])
    }
    into[PAIR_LIGHT] = 1
    return into
  }
  const ox = pair[P.turn]
  const oy = pair[P.turn + 1]
  const oz = pair[P.turn + 2]
  const rate = Math.sqrt(ox * ox + oy * oy + oz * oz)
  const nx = rate > 0 ? ox / rate : 0
  const ny = rate > 0 ? oy / rate : 0
  const nz = rate > 0 ? oz / rate : 0
  const cos = Math.cos(rate * after)
  const sin = Math.sin(rate * after)
  for (let a = 0; a < 2; a++) {
    const from = a === 0 ? P.first : P.second
    const rx = pair[from] - pair[P.centre]
    const ry = pair[from + 1] - pair[P.centre + 1]
    const rz = pair[from + 2] - pair[P.centre + 2]
    const along = (nx * rx + ny * ry + nz * rz) * (1 - cos)
    const px = rx * cos + (ny * rz - nz * ry) * sin + nx * along
    const py = ry * cos + (nz * rx - nx * rz) * sin + ny * along
    const pz = rz * cos + (nx * ry - ny * rx) * sin + nz * along
    const vx = oy * pz - oz * py
    const vy = oz * px - ox * pz
    const vz = ox * py - oy * px
    const wx = oy * vz - oz * vy
    const wy = oz * vx - ox * vz
    const wz = ox * vy - oy * vx
    into[PAIR_PLACES + 3 * a] = pair[P.centre] + px
    into[PAIR_PLACES + 3 * a + 1] = pair[P.centre + 1] + py
    into[PAIR_PLACES + 3 * a + 2] = pair[P.centre + 2] + pz
    into[PAIR_SPEEDS + 3 * a] = vx
    into[PAIR_SPEEDS + 3 * a + 1] = vy
    into[PAIR_SPEEDS + 3 * a + 2] = vz
    into[PAIR_FALLS + 3 * a] = wx
    into[PAIR_FALLS + 3 * a + 1] = wy
    into[PAIR_FALLS + 3 * a + 2] = wz
    into[PAIR_JERKS + 3 * a] = oy * wz - oz * wy
    into[PAIR_JERKS + 3 * a + 1] = oz * wx - ox * wz
    into[PAIR_JERKS + 3 * a + 2] = ox * wy - oy * wx
    const sx = pair[P.spins + 3 * a]
    const sy = pair[P.spins + 3 * a + 1]
    const sz = pair[P.spins + 3 * a + 2]
    into[PAIR_SPIN + 3 * a] = sx
    into[PAIR_SPIN + 3 * a + 1] = sy
    into[PAIR_SPIN + 3 * a + 2] = sz
    into[PAIR_SIZES + a] = pair[P.sizes + a]
    into[PAIR_FLOORS + a] = lightFloor(pair[P.sizes + a], sx, sy, sz)
  }
  into[PAIR_LIGHT] = 1
  return into
}

/**
 * How many times a radian of a hole's turn a step's pair-time may take, `near` from the hole that circles `circle`
 * from the centre: 1 within ECHO_MOVING_SWEEP of its circle, its distance over that past it. A hole's turn by a radian
 * moves it by its circle, which turns its field at the light by circle / near of it: the bound held to the light's own
 * turn kept a step to a radian of the hole's however far, some 6 r_s a step at Light Crossing 3 round the closest
 * pair, and 96 steps took the blast's light no farther than 500 r_s (F25's sphere of 1 000, 14.12.2026)
 */
export function echoLever (near: number, circle: number) {
  return Math.max(1, near / Math.max(ECHO_MOVING_SWEEP * circle, 0.000001))
}

/** The share of a hole's field heard from its retarded moment at `turned`, its turn's rate times the distance (RETARDED_FROM). */
export function retardedShare (turned: number) {
  const s = Math.min(Math.max((turned - RETARDED_FROM) / (RETARDED_TO - RETARDED_FROM), 0), 1)
  return s * s * (3 - 2 * s)
}

/**
 * The row light at `x` is pulled by, `time` after the pair's moment, into `heard`, from `row`, which layLightPair
 * laid at that time (F25): a hole that turns at Omega (|w| / |v|) farther than RETARDED_FROM times c / Omega from x is
 * heard from the moment m = t - share delay, its delay solved by Newton's steps on delay = |x - X(t - delay)| from
 * the place's distance from the centre and a step on the hole's circle as it turns now, `rounds` lays of the pair, the last at m: its place there carried on at
 * its velocity then for share delay, that velocity, its acceleration and that one's rate times 1 - share^2, its spin
 * then (its size and floor as it stands, which change only at a merger); and the line between the holes and its rate as they stood at the main
 * hole's moment, joined to the second's over the main's join by its share (heardLines).
 * A still pair, a hole that does not turn and a place near the pair are heard as they stand.
 */
function hearAt (pair: ArrayLike<number>, x: ArrayLike<number>, time: number, rounds = RETARDED.rounds) {
  heard.set(row)
  heardShare.fill(0)
  for (let c = 0; c < 3; c++) {
    heardLines[c] = heardLines[6 + c] = row[PAIR_PLACES + 3 + c] - row[PAIR_PLACES + c]
    heardLines[3 + c] = heardLines[9 + c] = row[PAIR_SPEEDS + 3 + c] - row[PAIR_SPEEDS + c]
  }
  for (let a = 0; a < 2; a++) {
    if (!(row[PAIR_SIZES + a] > 0)) continue
    let run = 0
    let fall = 0
    for (let c = 0; c < 3; c++) {
      run += row[PAIR_SPEEDS + 3 * a + c] * row[PAIR_SPEEDS + 3 * a + c]
      fall += row[PAIR_FALLS + 3 * a + c] * row[PAIR_FALLS + 3 * a + c]
    }
    if (!(run > 0 && fall > 0)) continue
    const dx = x[0] - row[PAIR_PLACES + 3 * a]
    const dy = x[1] - row[PAIR_PLACES + 3 * a + 1]
    const dz = x[2] - row[PAIR_PLACES + 3 * a + 2]
    const far = Math.sqrt(dx * dx + dy * dy + dz * dz)
    const omega = Math.sqrt(fall / run)
    const share = retardedShare(omega * far)
    if (!(share > 0)) continue
    // Newton's start, the place's distance from the centre, then a step of Newton's on the hole's circle as it turns
    // now (its place from the centre turned back by Omega delay, no lay); then a step a lay
    const centred = Math.hypot(x[0] - pair[LIGHT_PAIR.centre], x[1] - pair[LIGHT_PAIR.centre + 1], x[2] - pair[LIGHT_PAIR.centre + 2])
    const cosine = Math.cos(omega * centred)
    const sine = Math.sin(omega * centred)
    let circled = 0
    let circling = 0
    for (let c = 0; c < 3; c++) {
      const round = row[PAIR_PLACES + 3 * a + c] - pair[LIGHT_PAIR.centre + c]
      const going = row[PAIR_SPEEDS + 3 * a + c]
      const e = x[c] - pair[LIGHT_PAIR.centre + c] - (round * cosine - going / omega * sine)
      circled += e * e
      circling += e * (going * cosine + omega * round * sine)
    }
    circled = Math.sqrt(circled)
    let delay = centred - (centred - circled) / Math.max(1 - circling / Math.max(circled, 0.000001), 0.001)
    for (let k = 1; k < rounds; k++) {
      layLightPair(pair, time - delay, sounded)
      const ex = x[0] - sounded[PAIR_PLACES + 3 * a]
      const ey = x[1] - sounded[PAIR_PLACES + 3 * a + 1]
      const ez = x[2] - sounded[PAIR_PLACES + 3 * a + 2]
      const there = Math.sqrt(ex * ex + ey * ey + ez * ez)
      const along = (ex * sounded[PAIR_SPEEDS + 3 * a] + ey * sounded[PAIR_SPEEDS + 3 * a + 1] + ez * sounded[PAIR_SPEEDS + 3 * a + 2]) / Math.max(there, 0.000001)
      delay -= (delay - there) / Math.max(1 - along, 0.001)
    }
    const moment = share * delay
    const kept = 1 - share * share
    layLightPair(pair, time - moment, sounded)
    for (let c = 0; c < 3; c++) {
      const o = 3 * a + c
      heard[PAIR_PLACES + o] = sounded[PAIR_PLACES + o] + moment * sounded[PAIR_SPEEDS + o]
      heard[PAIR_SPEEDS + o] = sounded[PAIR_SPEEDS + o]
      heard[PAIR_FALLS + o] = kept * sounded[PAIR_FALLS + o]
      heard[PAIR_JERKS + o] = kept * sounded[PAIR_JERKS + o]
      heard[PAIR_SPIN + o] = sounded[PAIR_SPIN + o]
      heardFrom[o] = x[c] - sounded[PAIR_PLACES + o]
      heardSpeed[o] = sounded[PAIR_SPEEDS + o]
      heardLines[6 * a + c] = sounded[PAIR_PLACES + 3 + c] - sounded[PAIR_PLACES + c]
      heardLines[6 * a + 3 + c] = sounded[PAIR_SPEEDS + 3 + c] - sounded[PAIR_SPEEDS + c]
    }
    heardShare[a] = share
    heardDelay[a] = delay
    // d share / d distance times the delay, smoothstep's slope
    const s = Math.min(Math.max((omega * far - RETARDED_FROM) / (RETARDED_TO - RETARDED_FROM), 0), 1)
    heardSlope[a] = 6 * s * (1 - s) / (RETARDED_TO - RETARDED_FROM) * omega * delay
  }
  // The line at the main hole's moment, joined over its join to the second's: taken from the first hole heard, it
  // stepped where the main's join began beside a second heard from its own moment, the pull by 2% of itself, three
  // times its change over a step of 0.03 r_s round the closest pair, and the camera's ray past it 2.5% off the fine
  // light at the card's steps (echoMovingGrain's row, 14.12.2026)
  if (heardShare[0] > 0 || heardShare[1] > 0) {
    const main = heardShare[0]
    for (let c = 0; c < 6; c++) heard[(c < 3 ? PAIR_APART : PAIR_APART_RATE - 3) + c] = main * heardLines[c] + (1 - main) * heardLines[6 + c]
  }
  return heard
}

/**
 * The row `pair` pulls light at `x` by `time` after its moment, into `into` (PAIR_ROW numbers): each hole as the light
 * hears it (F25), its retarded moment solved in `rounds` lays.
 */
export function lightRow (pair: ArrayLike<number>, x: ArrayLike<number>, time: number, into: Float64Array, rounds = RETARDED.rounds) {
  layLightPair(pair, time)
  into.set(hearAt(pair, x, time, rounds))
  return into
}

/** The delay lightRow last found to each hole's retarded moment, r_s / c of the world's light, where it heard the hole from there (the laws). */
export const LIGHT_ROW_DELAYS: ArrayLike<number> = heardDelay

// How many times faster than the light's own pair-time the moment each hole is heard at runs along the light, into
// `swing`: light at dx / dl = `v`, its pair-time running at `paced` by its affine parameter (with light or against
// it), the moment m = t - share delay, its rate (1 - share) dt / dl + share dt_r / dl - delay d share / dl, dt_r / dl
// = (dt / dl - n . v) / (1 - n . V) (V the hole's velocity then), the share's rate along the distance's; 1 where the
// hole is heard as it stands
function swingOf (v: ArrayLike<number>, paced: number) {
  for (let a = 0; a < 2; a++) {
    const share = heardShare[a]
    if (!(share > 0)) {
      swing[a] = 1
      continue
    }
    let far = 0
    for (let c = 0; c < 3; c++) far += heardFrom[3 * a + c] * heardFrom[3 * a + c]
    far = Math.max(Math.sqrt(far), 0.000001)
    let out = 0
    let toward = 0
    for (let c = 0; c < 3; c++) {
      out += heardFrom[3 * a + c] * v[c] / far
      toward += heardFrom[3 * a + c] * heardSpeed[3 * a + c] / far
    }
    const rate = (1 - share) * paced + share * (paced - out) / Math.max(1 - toward, 0.001) - heardSlope[a] * out
    swing[a] = Math.max(Math.abs(rate) / Math.max(Math.abs(paced), 1e-12), 1e-6)
  }
}

// The pair's row at `time` and how far `x` stands from each hole there, into `near`; then, outside both
// horizons, the pull on light moving at `v` (against it where `sense` is -1) into `pull`, each hole as the light
// hears it (hearAt), and light's clock, dt / dl, returned, with each hole's swing (swingOf) and the clock's rate
// (`ticking`); -1 at a horizon. The clock is the root of g U U = 0 read off the velocity, but where no root runs
// forward: along a moving hole's motion, out to 1 / (1 - v) r_s, the pair's metric has g_tt above 0 and light there
// runs with the hole in the coordinates. Coming head on its dx / dl turns through 0 where g_tt is 0, the root read off
// it 0 over 0 there, and a stage past that place with its velocity not yet turned has none: the root held there gave
// the light a clock of some 1e15 and stepped the pair that far (F25's law at Light Crossing 3, 14.12.2026). There the
// clock is `carried`, the one the light carries from where its step started, the root there moved on at the
// geodesic's rate (pairMotionTimed), whose lapse is the slices', N^2 = -g_00 + b . B, above 0 outside a horizon. Only
// there: in the field each hole is heard in from its retarded moment the geodesic's rate is not the root's, and a
// clock carried from the blast to 50 r_s stood 2.4% off the root at any fineness of the steps
function lightAt (pair: ArrayLike<number>, x: Float64Array, v: Float64Array, time: number, sense: number, carried = 0) {
  layLightPair(pair, time)
  for (let a = 0; a < 2; a++) {
    const dx = x[0] - row[PAIR_PLACES + 3 * a]
    const dy = x[1] - row[PAIR_PLACES + 3 * a + 1]
    const dz = x[2] - row[PAIR_PLACES + 3 * a + 2]
    near[a] = Math.sqrt(dx * dx + dy * dy + dz * dz)
  }
  if (near[0] <= row[PAIR_FLOORS] || near[1] <= row[PAIR_FLOORS + 1]) return -1
  for (let c = 0; c < 3; c++) {
    body[c] = x[c]
    body[3 + c] = sense * LIGHT_LIMIT * v[c]
  }
  const field = hearAt(pair, x, time)
  const carries = pairCarriesClock(field)
  pairMotion(field, body, motion)
  const rootless = carries && carried > 0 && pairRootless()
  if (rootless) pairMotionTimed(field, body, LIGHT_LIMIT * carried, motion)
  // (by the light's own parameter, which runs against the body's where `sense` is -1)
  ticking[0] = carries ? sense * (rootless ? motion[4] : pairTimeRate()) / (LIGHT_LIMIT * LIGHT_LIMIT) : 0
  for (let c = 0; c < 3; c++) pull[c] = motion[c] / (LIGHT_LIMIT * LIGHT_LIMIT)
  const clock = 1 / (LIGHT_LIMIT * motion[3])
  swingOf(v, sense * pair[LIGHT_PAIR.slow] * clock)
  edge[0] = edgeOf(x, v, sense * pair[LIGHT_PAIR.slow] * clock)
  return clock
}

// How far by its affine parameter light at `x` moving at `v`, its pair-time running at `paced`, may step before it
// stands RETARDED_PAST of an edge's radius past the nearer edge of a turning hole's join it heads for (Infinity where
// it heads for none), each hole where lightAt laid it: the rate the light leaves the hole at, the hole's run along the
// line between them taken off the light's own
const edge = new Float64Array(1)
function edgeOf (x: ArrayLike<number>, v: ArrayLike<number>, paced: number) {
  let most = Infinity
  for (let a = 0; a < 2; a++) {
    if (!(row[PAIR_SIZES + a] > 0)) continue
    let run = 0
    let fall = 0
    let rate = 0
    for (let c = 0; c < 3; c++) {
      run += row[PAIR_SPEEDS + 3 * a + c] * row[PAIR_SPEEDS + 3 * a + c]
      fall += row[PAIR_FALLS + 3 * a + c] * row[PAIR_FALLS + 3 * a + c]
      rate += (x[c] - row[PAIR_PLACES + 3 * a + c]) * (v[c] - paced * row[PAIR_SPEEDS + 3 * a + c])
    }
    if (!(run > 0 && fall > 0)) continue
    rate /= near[a]
    const turns = Math.sqrt(run / fall)
    for (const reach of [RETARDED_FROM, RETARDED_TO]) {
      const off = near[a] - reach * turns
      if (off * rate < 0) most = Math.min(most, (Math.abs(off) + RETARDED_PAST * reach * turns) / Math.abs(rate))
    }
  }
  return most
}

const askedAt = new Float64Array(3)
const askedGoing = new Float64Array(3)

/**
 * The march's pull and clock by themselves, for the laws: light at `x` moving at `v` through the pair `time`
 * after its moment, with light or against it (`sense` 1 or -1); the pull into `out`, light's clock returned, -1
 * at a horizon.
 */
export function lightPull (pair: ArrayLike<number>, x: ArrayLike<number>, v: ArrayLike<number>, time: number, sense: number, out: Float64Array | number[]) {
  for (let c = 0; c < 3; c++) {
    askedAt[c] = x[c]
    askedGoing[c] = v[c]
  }
  const clock = lightAt(pair, askedAt, askedGoing, time, sense)
  for (let c = 0; c < 3; c++) out[c] = pull[c]
  return clock
}

// What a march hands back, into `hit` (MOVING_HIT), and its state
function leave (hit: Float64Array | number[], state: number, place: Float64Array, heading: Float64Array, time: number, clock: number) {
  const H = MOVING_HIT
  hit[H.state] = state
  for (let c = 0; c < 3; c++) {
    hit[H.place + c] = place[c]
    hit[H.heading + c] = heading[c]
  }
  hit[H.time] = time
  hit[H.clock] = clock
  return state
}

/**
 * echoMovingMarch's twin: light from `x0` moving at `v0` (by its affine parameter) through the pair `pair`
 * (LIGHT_PAIR), which stands `t0` after its own moment as the light sets out, with light where `sense` is 1 and
 * against it where it is -1, to the plane dot(x, way) = level, or the sphere |x| = level with way 0, which light
 * whose heading has turned past `turns` radians does not reach (half a turn, the card's: F42 of
 * docs/physics_plan.md); into `hit` (MOVING_HIT), and its state returned. A step is the still pair's (pairMarch of
 * blast_echo.ts: its stride, its cut where the step's cubic crosses, its clock Simpson's), with the pair's time one
 * more number the step carries: each of its four stages lays the pair where it stands then. No step crosses an edge
 * of a turning hole's join (edgeOf).
 */
export function movingMarch (pair: ArrayLike<number>, x0: ArrayLike<number>, v0: ArrayLike<number>, t0: number, sense: number,
  way: ArrayLike<number>, level: number, { step, steps }: PairSteps, hit: Float64Array | number[], turns = Math.PI) {
  const P = LIGHT_PAIR
  const slow = pair[P.slow]
  const round = way[0] === 0 && way[1] === 0 && way[2] === 0
  for (let c = 0; c < 3; c++) {
    at[c] = x0[c]
    going[c] = v0[c]
    stageAt[c] = x0[c]
    stageGoing[c] = v0[c]
  }
  let t = t0
  let stageTime = t0
  let time = 0
  let bent = 0
  let close1 = Infinity
  let close2 = Infinity
  let size1 = pair[P.sizes]
  let size2 = pair[P.sizes + 1]
  let gap = (round ? Math.sqrt(at[0] * at[0] + at[1] * at[1] + at[2] * at[2]) : at[0] * way[0] + at[1] * way[1] + at[2] * way[2]) - level
  let h = 0
  // Light's clock where the step starts, the mean of its two middle stages' and where it ends; the clock it carries
  // where the step starts and where a stage stands, and the sum of its rates (lightAt says why it is carried)
  let first = 0
  let middle = 0
  let stage = 0
  let carried = 0
  let stageCarried = 0
  let sumCarried = 0
  for (let i = 0; i < 4 * steps; i++) {
    MOVING_TALLY.stages++
    const clock = lightAt(pair, stageAt, stageGoing, stageTime, sense, stageCarried)
    size1 = row[PAIR_SIZES]
    size2 = row[PAIR_SIZES + 1]
    close1 = Math.min(close1, near[0] / size1)
    close2 = size2 > 0 ? Math.min(close2, near[1] / size2) : close2
    if (clock < 0) return leave(hit, close1 < close2 ? -1 : -2, at, going, time, 0)
    if (stage === 0) {
      const speed = Math.sqrt(going[0] * going[0] + going[1] * going[1] + going[2] * going[2])
      if (!round && gap < 0) {
        // Light headed off the plane past what the pair can bend it back by is lost there, as the loop's end
        // would hand it back (leavesPair)
        let reach = 0
        let swiftest = 0
        let off = 0
        let outward = 0
        for (let a = 0; a < 2; a++) {
          if (!(row[PAIR_SIZES + a] > 0)) continue
          let circle = 0
          let run = 0
          for (let c = 0; c < 3; c++) {
            circle += (row[PAIR_PLACES + 3 * a + c] - pair[P.centre + c]) ** 2
            run += row[PAIR_SPEEDS + 3 * a + c] * row[PAIR_SPEEDS + 3 * a + c]
          }
          reach = Math.max(reach, Math.sqrt(circle))
          swiftest = Math.max(swiftest, Math.sqrt(run))
        }
        for (let c = 0; c < 3; c++) {
          off += (at[c] - pair[P.centre + c]) ** 2
          outward += (at[c] - pair[P.centre + c]) * going[c]
        }
        const away = -(going[0] * way[0] + going[1] * way[1] + going[2] * way[2]) / speed
        if (leavesPair(Math.sqrt(off), outward, away, reach, slow * swiftest, row[PAIR_SIZES] + Math.max(row[PAIR_SIZES + 1], 0))) {
          return leave(hit, 0, at, going, time, 0)
        }
      }
      // How fast each hole runs by this light's clock, where that is faster than the light, and how near the hole
      // a step is held to it: a hole no nearer than ECHO_MOVING_SWEEP times its distance from the centre stays as
      // far whatever it runs; a hole that is none (the second, once the two are one) holds no step. And how long
      // each takes to turn its velocity by a radian, |v| / |w|, which a step's pair-time is held to, over the swing
      // of the moment the light hears the hole at (F25: 1 near the pair), times the hole's lever past
      // ECHO_MOVING_SWEEP of its circle (echoLever)
      h = Infinity
      let turning = Infinity
      for (let a = 0; a < 2; a++) {
        if (!(row[PAIR_SIZES + a] > 0)) continue
        let run = 0
        let circle = 0
        let fall = 0
        for (let c = 0; c < 3; c++) {
          run += row[PAIR_SPEEDS + 3 * a + c] * row[PAIR_SPEEDS + 3 * a + c]
          circle += (row[PAIR_PLACES + 3 * a + c] - pair[P.centre + c]) ** 2
          fall += row[PAIR_FALLS + 3 * a + c] * row[PAIR_FALLS + 3 * a + c]
        }
        const swift = Math.max(1, slow * Math.sqrt(run))
        h = Math.min(h, pairStride(near[a], row[PAIR_FLOORS + a] / HORIZON_MET) / (near[a] < ECHO_MOVING_SWEEP * Math.sqrt(circle) ? swift : 1))
        if (run > 0 && fall > 0) turning = Math.min(turning, Math.sqrt(run / fall) / swing[a] * echoLever(near[a], Math.sqrt(circle)))
      }
      h *= step / speed
      // A step's pair-time, slow times its light-time, at most its share of a radian's turn of each hole
      // (ECHO_MOVING_TURN), and short of the merger until it stands at it (MERGER_NEAR)
      const paced = Math.max(slow * clock, 1e-6)
      h = Math.min(h, ECHO_MOVING_TURN * step / ECHO_PAIR_STEP * turning / paced)
      // and no step across an edge of a hole's join (RETARDED_PAST)
      h = Math.min(h, edge[0])
      const ahead = sense * (clockMerger(pair, P.clock) - t)
      if (ahead > 0) h = Math.min(h, (ahead > MERGER_NEAR ? MERGER_APPROACH * ahead : 2 * MERGER_NEAR) / paced)
      const outward = Math.sqrt(at[0] * at[0] + at[1] * at[1] + at[2] * at[2])
      const rate = round ? (outward > 0 ? (at[0] * going[0] + at[1] * going[1] + at[2] * going[2]) / outward : speed) : going[0] * way[0] + going[1] * way[1] + going[2] * way[2]
      if (rate > 0 && gap < 0) h = Math.min(h, (-gap + 0.5 * step * Math.min(near[0], near[1])) / rate)
      first = clock
      for (let c = 0; c < 3; c++) {
        sumAt[c] = going[c]
        sumGoing[c] = pull[c]
        stageAt[c] = at[c] + 0.5 * h * going[c]
        stageGoing[c] = going[c] + 0.5 * h * pull[c]
      }
      stageTime = t + sense * slow * 0.5 * h * clock
      carried = clock
      sumCarried = ticking[0]
      stageCarried = carried + 0.5 * h * ticking[0]
    } else if (stage < 3) {
      const reach = stage === 1 ? 0.5 * h : h
      middle = stage === 1 ? 0.5 * clock : middle + 0.5 * clock
      for (let c = 0; c < 3; c++) {
        sumAt[c] += 2 * stageGoing[c]
        sumGoing[c] += 2 * pull[c]
        stageAt[c] = at[c] + reach * stageGoing[c]
        stageGoing[c] = going[c] + reach * pull[c]
      }
      stageTime = t + sense * slow * reach * clock
      sumCarried += 2 * ticking[0]
      stageCarried = carried + reach * ticking[0]
    } else {
      for (let c = 0; c < 3; c++) {
        nextAt[c] = at[c] + h / 6 * (sumAt[c] + stageGoing[c])
        nextGoing[c] = going[c] + h / 6 * (sumGoing[c] + pull[c])
      }
      const next = (round ? Math.sqrt(nextAt[0] * nextAt[0] + nextAt[1] * nextAt[1] + nextAt[2] * nextAt[2]) : nextAt[0] * way[0] + nextAt[1] * way[1] + nextAt[2] * way[2]) - level
      if (round) {
        // How far the heading has turned, whichever way: past half a turn the light has gone round a hole, and
        // gets to the sphere later than light bent less
        const cx = going[1] * nextGoing[2] - going[2] * nextGoing[1]
        const cy = going[2] * nextGoing[0] - going[0] * nextGoing[2]
        const cz = going[0] * nextGoing[1] - going[1] * nextGoing[0]
        bent += Math.atan2(Math.sqrt(cx * cx + cy * cy + cz * cz), going[0] * nextGoing[0] + going[1] * nextGoing[1] + going[2] * nextGoing[2])
        if (bent > turns) return leave(hit, close1 < close2 ? -1 : -2, nextAt, nextGoing, time, 0)
      }
      if (next >= 0) {
        // Cut where the step's cubic crosses (echoCurve's), by two secants
        let share = -gap / (next - gap)
        let lo = 0
        let gapLo = gap
        let hi = 1
        let gapHi = next
        for (let k = 0; k < 3; k++) {
          const t2 = share * share
          const t3 = t2 * share
          for (let c = 0; c < 3; c++) {
            cutAt[c] = (2 * t3 - 3 * t2 + 1) * at[c] + (t3 - 2 * t2 + share) * h * going[c] + (3 * t2 - 2 * t3) * nextAt[c] + (t3 - t2) * h * nextGoing[c]
          }
          if (k === 2) break
          const crossed = (round ? Math.sqrt(cutAt[0] * cutAt[0] + cutAt[1] * cutAt[1] + cutAt[2] * cutAt[2]) : cutAt[0] * way[0] + cutAt[1] * way[1] + cutAt[2] * way[2]) - level
          if (crossed < 0) {
            lo = share
            gapLo = crossed
          } else {
            hi = share
            gapHi = crossed
          }
          share = lo + (hi - lo) * -gapLo / (gapHi - gapLo)
        }
        time += h * share * (first + share * (-1.5 * first + 2 * middle - 0.5 * clock) + share * share * (2 * first - 4 * middle + 2 * clock) / 3)
        for (let c = 0; c < 3; c++) nextGoing[c] = going[c] + (nextGoing[c] - going[c]) * share
        return leave(hit, 1, cutAt, nextGoing, time, first + share * (-3 * first + 4 * middle - clock) + share * share * (2 * first - 4 * middle + 2 * clock))
      }
      const ran = h * (first + 4 * middle + clock) / 6
      time += ran
      t += sense * slow * ran
      stageCarried = carried + h / 6 * (sumCarried + ticking[0])
      for (let c = 0; c < 3; c++) {
        at[c] = nextAt[c]
        going[c] = nextGoing[c]
        stageAt[c] = nextAt[c]
        stageGoing[c] = nextGoing[c]
      }
      gap = next
      stageTime = t
    }
    stage = stage === 3 ? 0 : stage + 1
  }
  return leave(hit, near[0] < 1.5 * size1 || near[1] < 1.5 * size2 ? (close1 < close2 ? -1 : -2) : 0, at, going, time, 0)
}

// The pair in the frame a place's shots are aimed in, what a shot's march hands back, and the aim: the place
// along the frame's axis and off it, its distance, the start a launch is stepped from and the two steps across
// it, a shot's miss, and the launch the search found; each
// hole's direction from the blast where the blast's light meets it, and how far from the blast it stands
const legPair = new Float64Array(LIGHT_PAIR.length)
const legHit = new Float64Array(MOVING_HIT.length)
const launch = new Float64Array(3)
const turned = new Float64Array(3)
const ORIGIN = new Float64Array(3)
// The launch of the light outrunSky found, while the search runs on (MOVING_FOUND's)
const skyFound = new Float64Array(3)
// The steps a march takes where a hole outruns the light, laid by movingLeg, which a frame allocates none of
const outrunSteps: PairSteps = { step: 0, steps: 0 }
const ROUND = new Float64Array(3)
const AIM = { px: 0, py: 1, dist: 2, start: 3, across: 6, lifted: 9, off: 12, out: 13, miss: 14, found: 15, length: 18 } as const
const aim = new Float64Array(AIM.length)
const poles = new Float64Array(6)
const away = new Float64Array(2)
const basis = new Float64Array(9)

// Where the blast's light meets each hole: the hole's direction from the blast once the pair has turned for as
// long as light takes over the hole's distance, a circle about the blast, into poles; the distance into away.
// The light a hole bends lies round this direction, as round a still hole's it lies round the hole's own: a ray
// through the hole's middle runs on straight, in the hole's frame and so in any
function meetAt (pair: ArrayLike<number>) {
  const P = LIGHT_PAIR
  for (let a = 0; a < 2; a++) {
    const from = a === 0 ? P.first : P.second
    const rx = pair[from] - pair[P.centre]
    const ry = pair[from + 1] - pair[P.centre + 1]
    const rz = pair[from + 2] - pair[P.centre + 2]
    const far = Math.max(Math.sqrt(rx * rx + ry * ry + rz * rz), 1e-9)
    // Light that meets the pair once the two are one meets the one hole: the shots are aimed round the two as they
    // last stood
    const merger = clockMerger(pair, P.clock)
    layLightPair(pair, merger > 0 ? Math.min(pair[P.slow] * far, MERGER_SHY * merger) : pair[P.slow] * far)
    // A unit direction: a pair that closes has brought the hole in from where it stood at the blast, and a pole
    // shorter than 1 skewed the frame the shots are aimed in (F37: 3e-3 r_s / c between the card's leg and this one
    // at (5, 3, 1) round the closing pair, which turns its clock by a matrix where this turns the clock's vectors)
    const mx = row[PAIR_PLACES + 3 * a] - pair[P.centre]
    const my = row[PAIR_PLACES + 3 * a + 1] - pair[P.centre + 1]
    const mz = row[PAIR_PLACES + 3 * a + 2] - pair[P.centre + 2]
    const met = Math.max(Math.sqrt(mx * mx + my * my + mz * mz), 1e-9)
    poles[3 * a] = mx / met
    poles[3 * a + 1] = my / met
    poles[3 * a + 2] = mz / met
    away[a] = far
  }
}

// The pair from its centre, into legPair: the shots march in the pair's own frame from the blast, as the card's
// do (F37), a launch turned out of the aim's frame and where it lands turned back into it (shoot)
function fromCentre (pair: ArrayLike<number>) {
  const P = LIGHT_PAIR
  for (let k = 0; k < P.length; k++) legPair[k] = pair[k]
  for (let c = 0; c < 3; c++) {
    legPair[P.first + c] -= pair[P.centre + c]
    legPair[P.second + c] -= pair[P.centre + c]
    legPair[P.centre + c] = 0
  }
}

// Lays the frame the shots to the place (toX, toY, toZ) are aimed in: x the direction in which the blast's light
// meets the hole `hole` (1 the main one, else the second: meetAt's), y toward the place's side of it, z square
// to both, the blast at the origin; the frame into basis and the place into aim. False where the place is the
// blast's own
function aimAt (pair: ArrayLike<number>, toX: number, toY: number, toZ: number, hole: number) {
  const P = LIGHT_PAIR
  const relX = toX - pair[P.centre]
  const relY = toY - pair[P.centre + 1]
  const relZ = toZ - pair[P.centre + 2]
  const dist = Math.sqrt(relX * relX + relY * relY + relZ * relZ)
  if (dist <= 0) return false
  const pole = hole === 1 ? 0 : 3
  const exX = poles[pole]
  const exY = poles[pole + 1]
  const exZ = poles[pole + 2]
  const px = relX * exX + relY * exY + relZ * exZ
  let eyX = relX - px * exX
  let eyY = relY - px * exY
  let eyZ = relZ - px * exZ
  let py = Math.sqrt(eyX * eyX + eyY * eyY + eyZ * eyZ)
  if (py <= 1e-9 * dist) {
    // The place on the axis: any side of it
    const wide = Math.abs(exX) < 0.9
    const along = wide ? exX : exY
    eyX = (wide ? 1 : 0) - along * exX
    eyY = (wide ? 0 : 1) - along * exY
    eyZ = -along * exZ
    const unit = Math.sqrt(eyX * eyX + eyY * eyY + eyZ * eyZ)
    eyX /= unit
    eyY /= unit
    eyZ /= unit
    py = 0
  } else {
    eyX /= py
    eyY /= py
    eyZ /= py
  }
  const ezX = exY * eyZ - exZ * eyY
  const ezY = exZ * eyX - exX * eyZ
  const ezZ = exX * eyY - exY * eyX
  basis[0] = exX
  basis[1] = exY
  basis[2] = exZ
  basis[3] = eyX
  basis[4] = eyY
  basis[5] = eyZ
  basis[6] = ezX
  basis[7] = ezY
  basis[8] = ezZ
  aim[AIM.px] = px
  aim[AIM.py] = py
  aim[AIM.dist] = dist
  return true
}

// The launches a search steps among: the direction `polar` from the frame's axis and `round` about it from the
// place's side, and the two steps across it, along the polar angle and round the axis
function startAt (polar: number, round: number) {
  const sine = Math.sin(polar)
  const cosine = Math.cos(polar)
  const c = Math.cos(round)
  const s = Math.sin(round)
  aim[AIM.start] = cosine
  aim[AIM.start + 1] = sine * c
  aim[AIM.start + 2] = sine * s
  aim[AIM.across] = -sine
  aim[AIM.across + 1] = cosine * c
  aim[AIM.across + 2] = cosine * s
  aim[AIM.lifted] = 0
  aim[AIM.lifted + 1] = -s
  aim[AIM.lifted + 2] = c
}

// One shot at the place aimAt laid: light launched along the start moved `a` and `b` of its two steps across, as
// far as the place's distance; the march's state, its hit into legHit, and where it landed its miss as angles,
// along the place's polar angle and out of its plane, and whole (2 where it landed past a right angle from the
// place, where the two say nothing)
function shoot (a: number, b: number, steps: PairSteps) {
  const H = MOVING_HIT
  MOVING_TALLY.shots++
  for (let c = 0; c < 3; c++) launch[c] = aim[AIM.start + c] + a * aim[AIM.across + c] + b * aim[AIM.lifted + c]
  // Marched in the pair's frame, and where it landed and its heading turned back into the aim's
  for (let c = 0; c < 3; c++) turned[c] = launch[0] * basis[c] + launch[1] * basis[3 + c] + launch[2] * basis[6 + c]
  const state = movingMarch(legPair, ORIGIN, turned, 0, 1, ROUND, aim[AIM.dist], steps, legHit)
  for (let k = 0; k < 2; k++) {
    const from = k === 0 ? H.place : H.heading
    const x = legHit[from]
    const y = legHit[from + 1]
    const z = legHit[from + 2]
    for (let c = 0; c < 3; c++) legHit[from + c] = x * basis[3 * c] + y * basis[3 * c + 1] + z * basis[3 * c + 2]
  }
  if (state > 0) {
    const dist = aim[AIM.dist]
    const tx = aim[AIM.px] / dist
    const ty = aim[AIM.py] / dist
    const qx = legHit[H.place] / dist
    const qy = legHit[H.place + 1] / dist
    const qz = legHit[H.place + 2] / dist
    aim[AIM.off] = qy * tx - qx * ty
    aim[AIM.out] = qz
    aim[AIM.miss] = qx * tx + qy * ty > 0 ? Math.sqrt((qx - tx) * (qx - tx) + (qy - ty) * (qy - ty) + qz * qz) : 2
  }
  return state
}

// How much later than its distance at c the light of a shot that landed gets to the place: its time carried on to
// the place along the ray, by light's clock where it landed
function landed () {
  const H = MOVING_HIT
  const hx = legHit[H.heading]
  const hy = legHit[H.heading + 1]
  const hz = legHit[H.heading + 2]
  const along = (hx * (aim[AIM.px] - legHit[H.place]) + hy * (aim[AIM.py] - legHit[H.place + 1]) - hz * legHit[H.place + 2]) / (hx * hx + hy * hy + hz * hz)
  return Math.max(legHit[H.time] + legHit[H.clock] * along - aim[AIM.dist], 0)
}

// The half angle of the cone a still hole alone takes of light sent from `far` from it, its r_s `size`: its
// photon sphere's rays, where the sender sees them (the shadow of lens_trace.ts, seen from the blast), a right
// angle from within the photon sphere
function takenCone (size: number, far: number) {
  const u = size / far
  return u < 1 / PHOTON_SPHERE ? Math.asin(Math.min(CRITICAL_IMPACT * u * Math.sqrt(1 - u), 1)) : 0.5 * Math.PI
}

/**
 * How far the fastest hole outruns the blast's light (F26): Light Crossing times Orbit Speed, the pair's `slow`,
 * times the hole's speed where the blast's light meets the second hole, as meetAt last laid the pair into the row
 * (a hole that is none, the second once the two are one, left out). Past 1 a hole passes the light more than once.
 */
function outrunOf (pair: ArrayLike<number>) {
  let swiftest = 0
  for (let a = 0; a < 2; a++) {
    if (a === 1 && !(row[PAIR_SIZES + 1] > 0)) continue
    const vx = row[PAIR_SPEEDS + 3 * a]
    const vy = row[PAIR_SPEEDS + 3 * a + 1]
    const vz = row[PAIR_SPEEDS + 3 * a + 2]
    swiftest = Math.max(swiftest, Math.sqrt(vx * vx + vy * vy + vz * vz))
  }
  return pair[LIGHT_PAIR.slow] * swiftest
}

const outrunPair = new Float64Array(LIGHT_PAIR.length)

/**
 * How far the fastest hole of a sheet's shape outruns the blast's light (outrunOf): past 1 its table is traced by
 * the pass that seeks the light over the whole sky (echoSheetOutrunShaderSource), below by the search alone.
 */
export function echoSheetOutrun (shape: ArrayLike<number>) {
  sheetPair(outrunPair, shape)
  meetAt(outrunPair)
  return outrunOf(outrunPair)
}

// One shot of outrunSky along the launch (x, y, z) of the aim's frame: the march's state, and in aim its miss
// (AIM.off and AIM.out, AIM.miss 2 past a right angle from the place)
function skyLaunch (x: number, y: number, z: number, steps: PairSteps) {
  aim[AIM.start] = x
  aim[AIM.start + 1] = y
  aim[AIM.start + 2] = z
  for (let c = 0; c < 3; c++) {
    aim[AIM.across + c] = 0
    aim[AIM.lifted + c] = 0
  }
  return shoot(0, 0, steps)
}

/**
 * The first light found over the whole sky where a hole outruns the blast's light (F26), at the place aimAt laid:
 * how much later than its distance at c it gets there, or ECHO_NONE where none was found. The launches over the
 * sky kept as their landings and inverted: rings of launches round the place's direction from the blast
 * (ECHO_OUTRUN_RINGS), and wherever the landings of two neighbours on a ring pass the place within
 * ECHO_OUTRUN_CORRIDOR of their spread, a light between them is sought: first along the ring, a bracket on the
 * landing's run along the line the two landed on (Illinois' false position), then from the bracket's nearest
 * landing by Newton's steps on both of the launch's angles, the slopes by nudges, a step of at most
 * ECHO_MOVING_REACH, halved where it lands nowhere or misses by half as much again. Light a hole has passed, or
 * that crossed the place's sphere and came back, lands where the hole has carried it: the ring's landings jump there,
 * and the place between two jumps is sought as one beside them. Every shot that lands within the miss `miss` of
 * the place gives its light, and the least is taken. One loop, a shot a round, as the card's (echoOutrunSky) is,
 * where the march is written out once: phase 0 the scan, 1 the bracket, 2 Newton's launch, 3 and 4 its nudges.
 */
function outrunSky (steps: PairSteps, miss: number) {
  const dist = aim[AIM.dist]
  const tx = aim[AIM.px] / dist
  const ty = aim[AIM.py] / dist
  let late = ECHO_NONE
  let phase = 0
  let ring = 0
  let k = 0
  let prevOff = ECHO_MOVING_UNLIT
  let prevLift = 0
  let prevAngle = 0
  let lo = 0
  let hi = 0
  let fLo = 0
  let fHi = 0
  let side = 0
  let taken = 0
  let acrossX = 0
  let acrossY = 0
  let bestAngle = -1
  let bestMiss = ECHO_MOVING_UNLIT
  let backX = 0
  let backY = 0
  let backZ = 0
  let stepX = 0
  let stepY = 0
  let stepZ = 0
  let prevMiss = ECHO_MOVING_UNLIT
  let halvings = 0
  let rounds = 0
  let baseOff = 0
  let baseLift = 0
  let offU = 0
  let liftU = 0
  for (let s = 0; s < ECHO_OUTRUN_SHOTS; s++) {
    let polar = Math.PI * (ring + 0.5) / ECHO_OUTRUN_RINGS
    let count = Math.max(1, Math.floor(2 * ECHO_OUTRUN_RINGS * Math.sin(polar) + 0.5))
    if (phase === 0 && k > count) {
      // The ring closed: the next, its landings afresh
      ring++
      k = 0
      prevOff = ECHO_MOVING_UNLIT
      if (ring >= ECHO_OUTRUN_RINGS) break
      polar = Math.PI * (ring + 0.5) / ECHO_OUTRUN_RINGS
      count = Math.max(1, Math.floor(2 * ECHO_OUTRUN_RINGS * Math.sin(polar) + 0.5))
    }
    // The launch: on the ring, at its k-th angle or the bracket's; Newton's, or one of its nudges across it
    const angle = phase === 0 ? 2 * Math.PI * (k + 0.5) / count : phase === 1 ? lo + (hi - lo) * -fLo / (fHi - fLo) : 0
    const wide = Math.abs(backX) < 0.9
    let ux = wide ? 0 : backZ
    let uy = wide ? backZ : 0
    let uz = wide ? -backY : -backX
    const nu = Math.sqrt(ux * ux + uy * uy + uz * uz)
    ux /= nu > 0 ? nu : 1
    uy /= nu > 0 ? nu : 1
    uz /= nu > 0 ? nu : 1
    const wx = backY * uz - backZ * uy
    const wy = backZ * ux - backX * uz
    const wz = backX * uy - backY * ux
    let lx: number
    let ly: number
    let lz: number
    if (phase < 2) {
      const sine = Math.sin(polar)
      lx = Math.cos(polar) * tx - sine * Math.cos(angle) * ty
      ly = Math.cos(polar) * ty + sine * Math.cos(angle) * tx
      lz = sine * Math.sin(angle)
    } else {
      const nudge = phase === 2 ? 0 : ECHO_OUTRUN_NUDGE
      lx = backX + (phase === 2 ? stepX : nudge * (phase === 3 ? ux : wx))
      ly = backY + (phase === 2 ? stepY : nudge * (phase === 3 ? uy : wy))
      lz = backZ + (phase === 2 ? stepZ : nudge * (phase === 3 ? uz : wz))
      const length = Math.sqrt(lx * lx + ly * ly + lz * lz)
      lx /= length
      ly /= length
      lz /= length
    }
    const state = skyLaunch(lx, ly, lz, steps)
    const lands = state > 0 && aim[AIM.miss] < 2
    const off = lands ? aim[AIM.off] : 0
    const lift = lands ? aim[AIM.out] : 0
    const hit = lands && Math.abs(off) < miss && Math.abs(lift) < miss
    if (hit) {
      const now = landed()
      if (late < 0 || now < late) {
        late = now
        foundAt(lx, ly, lz)
      }
    }
    if (phase === 0) {
      // The scan: the landings of this launch and the last on the ring, and the place between them
      if (lands && !hit && k > 0 && prevOff < ECHO_MOVING_LIT) {
        const dOff = off - prevOff
        const dLift = lift - prevLift
        const spread = dOff * dOff + dLift * dLift
        const share = spread > 0 ? -(prevOff * dOff + prevLift * dLift) / spread : -1
        const nearOff = prevOff + share * dOff
        const nearLift = prevLift + share * dLift
        if (share > 0 && share < 1 && nearOff * nearOff + nearLift * nearLift <= ECHO_OUTRUN_CORRIDOR * ECHO_OUTRUN_CORRIDOR * spread) {
          const unit = Math.sqrt(spread)
          acrossX = dOff / unit
          acrossY = dLift / unit
          lo = prevAngle
          hi = angle
          fLo = prevOff * acrossX + prevLift * acrossY
          fHi = off * acrossX + lift * acrossY
          side = 0
          taken = 0
          bestAngle = -1
          bestMiss = ECHO_MOVING_UNLIT
          phase = 1
        }
      }
      prevOff = lands ? off : ECHO_MOVING_UNLIT
      prevLift = lift
      prevAngle = angle
      k++
    } else if (phase === 1) {
      // The bracket along the ring: its ends where the landing runs short of the place and past it
      taken++
      if (lands) {
        const missed = Math.sqrt(off * off + lift * lift)
        if (bestAngle < 0 || missed < bestMiss) {
          bestAngle = angle
          bestMiss = missed
        }
        const f = off * acrossX + lift * acrossY
        if (f < 0) {
          lo = angle
          fLo = f
          if (side < 0) fHi *= 0.5
          side = -1
        } else {
          hi = angle
          fHi = f
          if (side > 0) fLo *= 0.5
          side = 1
        }
      }
      if (hit) phase = 0
      else if (!lands || taken >= ECHO_OUTRUN_BRACKET) {
        if (bestAngle >= 0) {
          // Newton's from the bracket's nearest landing
          const sine = Math.sin(polar)
          backX = Math.cos(polar) * tx - sine * Math.cos(bestAngle) * ty
          backY = Math.cos(polar) * ty + sine * Math.cos(bestAngle) * tx
          backZ = sine * Math.sin(bestAngle)
          stepX = 0
          stepY = 0
          stepZ = 0
          prevMiss = ECHO_MOVING_UNLIT
          halvings = 0
          rounds = 0
          phase = 2
        } else phase = 0
      }
    } else if (phase === 2) {
      // Newton's launch: kept where it lands nearer, else its step halved back
      const missed = Math.sqrt(off * off + lift * lift)
      if (hit) phase = 0
      else if (!lands || missed > 1.5 * prevMiss) {
        halvings++
        stepX *= 0.5
        stepY *= 0.5
        stepZ *= 0.5
        if (halvings > ECHO_OUTRUN_HALVINGS || prevMiss >= ECHO_MOVING_LIT) phase = 0
      } else {
        halvings = 0
        prevMiss = missed
        backX = lx
        backY = ly
        backZ = lz
        baseOff = off
        baseLift = lift
        rounds++
        phase = rounds > ECHO_OUTRUN_ROUNDS ? 0 : 3
      }
    } else if (phase === 3) {
      if (!lands) phase = 0
      else {
        offU = (off - baseOff) / ECHO_OUTRUN_NUDGE
        liftU = (lift - baseLift) / ECHO_OUTRUN_NUDGE
        phase = 4
      }
    } else {
      // The slopes whole: the step on both angles, at most ECHO_MOVING_REACH
      const offW = (off - baseOff) / ECHO_OUTRUN_NUDGE
      const liftW = (lift - baseLift) / ECHO_OUTRUN_NUDGE
      const whole = offU * liftW - offW * liftU
      if (!lands || Math.abs(whole) < 1e-12) phase = 0
      else {
        let moreA = -(liftW * baseOff - offW * baseLift) / whole
        let moreB = -(offU * baseLift - liftU * baseOff) / whole
        const reach = Math.sqrt(moreA * moreA + moreB * moreB)
        if (reach > ECHO_MOVING_REACH) {
          moreA *= ECHO_MOVING_REACH / reach
          moreB *= ECHO_MOVING_REACH / reach
        }
        stepX = moreA * ux + moreB * wx
        stepY = moreA * uy + moreB * wy
        stepZ = moreA * uz + moreB * wz
        phase = 2
      }
    }
  }
  return late
}

/**
 * echoMovingLeg's twin: the blast's light from the pair's centre to the place (toX, toY, toZ), through the pair
 * `pair` (LIGHT_PAIR) as it turns on from the moment it holds, which is the blast's: how much later it gets
 * there than its distance at c, or ECHO_NONE where none gets there.
 *
 * A place no hole stands before is aimed at straight, and the launch's two angles are found together (Broyden's
 * method: the slopes of the miss by the launch, moved by what each shot finds; a step of at most
 * ECHO_MOVING_REACH; a shot a hole takes, or that misses by half as much again as the last, is taken again at
 * half the step).
 *
 * A hole stands before a place within the cone the hole takes of the blast's light and ECHO_MOVING_CLEAR past
 * it, and that cone lies round the direction in which the light meets the hole, not the one the hole stood in at
 * the blast (meetAt). Light for such a place is sought in planes through that direction: in each the launch's
 * angle from the direction that lands at the place's angle in the plane (pairLeg's bracket, Anderson and
 * Bjorck's, between the rays the hole takes and those that land farther out), and from plane to plane the turn
 * round the direction where that light lands in the plane, by the secant on its miss out of it, the first turn
 * ECHO_MOVING_PROBE. Round a hole that moves or spins the light that reaches the place leaves in a plane turned
 * from the place's by up to some two radians, and the miss out of the plane turns with the plane by as little as a
 * twentieth of the turn by a place near the hole's direction, where a step on both angles at once ran off or
 * stalled (F31, 12.12.2026). The search starts from the place's side, then from the other, and the place takes
 * the first light: round a moving hole the far side's may come first, by up to 1.1 r_s / c round the closing
 * pair. Where both found one light the other is sought from opposite it, and where neither found any, from
 * square to the place's side either way. A plane is left once its light bent less than the place asks gets as
 * far as the place's distance no sooner than the light in hand: its own comes later.
 *
 * A plane's bracket spent, its light is taken within ECHO_MOVING_LOOSE misses of the place's angle in it, and a
 * search's planes spent, within ECHO_MOVING_LOOSE misses out of it: its time is carried to the place along the
 * ray, and what the miss leaves is its square. It is one loop, a shot a round, as the card's text is, where the
 * march is written out once.
 *
 * Where a hole outruns the light (outrunOf past 1, F26) the light the hole has passed, or that crossed the place's
 * sphere and came back, lands where no plane round the hole's direction finds it: the place is sought first over
 * the whole sky (outrunSky), and the search's planes are left once they get no sooner than its light. Every march
 * then takes the card's steps times the outrun, ECHO_OUTRUN_MOST times at most.
 */
export function movingLeg (pair: ArrayLike<number>, toX: number, toY: number, toZ: number, card: PairSteps = MOVING_LEG_CARD,
  shots = ECHO_MOVING_SHOTS, miss = ECHO_LEG_AIM) {
  const P = LIGHT_PAIR
  const H = MOVING_HIT
  meetAt(pair)
  fromCentre(pair)
  const outrun = outrunOf(pair)
  outrunSteps.step = card.step
  outrunSteps.steps = card.steps * Math.min(outrun, ECHO_OUTRUN_MOST)
  const steps = outrun > 1 ? outrunSteps : card
  const relX = toX - pair[P.centre]
  const relY = toY - pair[P.centre + 1]
  const relZ = toZ - pair[P.centre + 2]
  const dist = Math.sqrt(relX * relX + relY * relY + relZ * relZ)
  if (dist <= 0) return 0
  const cone1 = takenCone(pair[P.sizes], away[0])
  const cone2 = takenCone(pair[P.sizes + 1], away[1])
  // The hole the place stands behind, farther from the blast than the hole and within its cone: 2 the second, 1
  // the main one, 0 neither (a place before a hole is aimed at straight: its light leaves along the hole's
  // direction, round which no plane turns)
  const from1 = Math.acos(Math.max(-1, Math.min(1, (relX * poles[0] + relY * poles[1] + relZ * poles[2]) / dist)))
  const from2 = Math.acos(Math.max(-1, Math.min(1, (relX * poles[3] + relY * poles[4] + relZ * poles[5]) / dist)))
  let behind = dist > away[1] && from2 < cone2 + ECHO_MOVING_CLEAR ? 2 : dist > away[0] && from1 < cone1 + ECHO_MOVING_CLEAR ? 1 : 0
  aimAt(pair, toX, toY, toZ, behind)
  // The light over the whole sky where a hole outruns it, and its launch
  const sky = outrun > 1 ? outrunSky(steps, miss) : ECHO_NONE
  for (let c = 0; c < 3; c++) skyFound[c] = MOVING_FOUND[c]
  // How far off the frame's axis the place stands
  let place = Math.atan2(aim[AIM.py], aim[AIM.px])
  // Straight at a place no hole stands before: both of the launch's angles together, the last shot that landed
  // (its two angles, its miss and how late its light), whether there is one, the slopes of the miss by the angles,
  // and the share of a step taken
  let straight = behind === 0
  let started = false
  let goodA = 0
  let goodB = 0
  let goodOff = 0
  let goodOut = 0
  let goodLate = 0
  let offByA = 1
  let offByB = 0
  let outByA = 0
  let outByB = 1
  let shrink = 1
  // Round a hole, in a plane through the hole's direction turned `turn` round it from the place's: the launch's
  // angle `polar` from that direction, bracketed between `lo` and `hi` (their misses, whether each landed, the end
  // kept last), the shots this plane has taken, and the shot that landed nearest the place's angle in it (its
  // angle, its misses in the plane and out of it, and how late its light). The turn is found by the secant on
  // the miss out of the plane: the rounds taken, the last plane's turn and miss, and the angle the next plane's
  // bracket starts at (below 0: its own start)
  let fresh = true
  let polar = 0
  let lo = 0
  let hi = 0
  let missLo = 0
  let missHi = 0
  let finiteLo = false
  let finiteHi = false
  let side = 0
  let taken = 0
  // How the landing's angle in a plane moves with the launch's, from two shots of a bracket, kept from plane to plane
  // (1 till two have landed), and the bracket's last shot that landed
  let bend = 1
  let landedA = 0
  let landedOff = 0
  let hasLanded = false
  let hasBest = false
  let bestA = 0
  let bestOff = 0
  let bestOut = 0
  let bestLate = 0
  let turn = 0
  let rounds = 0
  let lastTurn = 0
  let lastOut = 0
  let fromA = -1
  // Which search: 0 from the place's side, 1 from the other, 2 from opposite the light both found, 3 and 4 from
  // square to the place's side where neither found any; what each found (its light, the plane's turn and the
  // launch's angle), and the first light of all
  let search = 0
  let nearLate = ECHO_NONE
  let nearTurn = 0
  let nearA = 0
  let otherLate = ECHO_NONE
  let otherA = 0
  let squareA = -1
  let earliest = sky
  for (let i = 0; i < shots; i++) {
    if (straight) {
      let a = 0
      let b = 0
      if (started) {
        let whole = offByA * outByB - offByB * outByA
        if (Math.abs(whole) < 1e-6) {
          offByA = 1
          offByB = 0
          outByA = 0
          outByB = 1
          whole = 1
        }
        let moreA = -(outByB * goodOff - offByB * goodOut) / whole
        let moreB = -(offByA * goodOut - outByA * goodOff) / whole
        const reach = Math.sqrt(moreA * moreA + moreB * moreB)
        if (reach > ECHO_MOVING_REACH) {
          moreA *= ECHO_MOVING_REACH / reach
          moreB *= ECHO_MOVING_REACH / reach
        }
        a = goodA + shrink * moreA
        b = goodB + shrink * moreB
      }
      startAt(place, 0)
      const state = shoot(a, b, steps)
      const lands = state > 0 && aim[AIM.miss] < 2
      if (!started) {
        if (!lands) {
          // A hole stands before the place after all: the one that took the shot, or the nearer
          behind = state === -1 ? 1 : state === -2 ? 2 : from2 < from1 ? 2 : 1
          aimAt(pair, toX, toY, toZ, behind)
          place = Math.atan2(aim[AIM.py], aim[AIM.px])
          straight = false
          continue
        }
        started = true
      } else {
        if (lands) {
          // The slopes, moved by what this shot found that they did not say (Broyden's), the shot kept or not
          const movedA = a - goodA
          const movedB = b - goodB
          const moved = movedA * movedA + movedB * movedB
          const moreOff = (aim[AIM.off] - goodOff - offByA * movedA - offByB * movedB) / moved
          const moreOut = (aim[AIM.out] - goodOut - outByA * movedA - outByB * movedB) / moved
          offByA += moreOff * movedA
          offByB += moreOff * movedB
          outByA += moreOut * movedA
          outByB += moreOut * movedB
        }
        // A shot that misses by half as much again as the last kept is not kept, and the step is halved
        if (!lands || aim[AIM.off] * aim[AIM.off] + aim[AIM.out] * aim[AIM.out] > 2.25 * (goodOff * goodOff + goodOut * goodOut)) {
          shrink *= 0.5
          if (shrink < ECHO_MOVING_STALL) {
            // Stalled: light that gets there bends round a hole, sought round the nearer
            behind = from2 < from1 ? 2 : 1
            aimAt(pair, toX, toY, toZ, behind)
            place = Math.atan2(aim[AIM.py], aim[AIM.px])
            straight = false
          }
          continue
        }
        shrink = 1
      }
      goodA = a
      goodB = b
      goodOff = aim[AIM.off]
      goodOut = aim[AIM.out]
      goodLate = landed()
      for (let c = 0; c < 3; c++) aim[AIM.found + c] = launch[c]
      foundAt(launch[0], launch[1], launch[2])
      if (Math.abs(goodOff) < miss && Math.abs(goodOut) < miss) break
      continue
    }
    const cos = Math.cos(turn)
    const sin = Math.sin(turn)
    // The place's angle from the hole's direction in the plane
    const within = Math.atan2(aim[AIM.py] * cos, aim[AIM.px])
    if (fresh) {
      // The bracket: from the hole's direction to the other hole's cone; the first shot where the last plane's
      // light was found, or ECHO_MOVING_CLEAR outside the cone or the place's angle
      const cone = behind === 2 ? cone2 : cone1
      lo = 0
      hi = Math.PI - (behind === 2 ? cone1 : cone2)
      polar = fromA >= 0 ? fromA : Math.min(Math.max(within, cone) + ECHO_MOVING_CLEAR, 0.5 * (cone + hi))
      finiteLo = false
      finiteHi = false
      side = 0
      taken = 0
      hasBest = false
      hasLanded = false
      fresh = false
    }
    startAt(polar, turn)
    const state = shoot(0, 0, steps)
    taken++
    // Where it landed: its angle from the hole's direction in the plane, counted on through that direction to the
    // far side and through the opposite one past half a turn, past the place's; and how far out of the plane past
    // the place
    const finite = state > 0
    const qx = legHit[H.place]
    const qy = legHit[H.place + 1]
    const qz = legHit[H.place + 2]
    const landing = Math.atan2(qy * cos + qz * sin, qx)
    const off = finite ? landing + (landing < polar - Math.PI ? 2 * Math.PI : 0) - within : 0
    // 1: the plane's light found; -1: none sooner than the light in hand; -2: none found in it
    let ended = 0
    if (finite) {
      if (hasLanded && polar !== landedA && (off - landedOff) / (polar - landedA) > 0.2) bend = (off - landedOff) / (polar - landedA)
      hasLanded = true
      landedA = polar
      landedOff = off
      if (!hasBest || Math.abs(off) < Math.abs(bestOff)) {
        hasBest = true
        bestA = polar
        bestOff = off
        bestOut = ((qz * cos - qy * sin) + aim[AIM.py] * sin) / dist
        bestLate = landed()
      }
      if (Math.abs(off) < miss && aim[AIM.miss] < 2) ended = 1
      // Light bent less than the place asks that gets as far as the place's distance no sooner than the light in
      // hand got to the place: this plane's light is later
      else if (off > 0 && earliest >= 0 && legHit[H.time] - dist >= earliest) ended = -1
    }
    if (ended === 0) {
      // The bracket (pairLeg's): its far end where the light landed past the place or the other hole took it
      if (finite ? off > 0 : state < 0 && state !== -behind) {
        if (side > 0) {
          const keep = finite && finiteLo && finiteHi ? 1 - off / missHi : 0.5
          missLo *= keep > 0 ? keep : 0.5
        }
        hi = polar
        finiteHi = finite
        missHi = off
        side = 1
      } else {
        if (side < 0) {
          const keep = finite && finiteLo && finiteHi ? 1 - off / missLo : 0.5
          missHi *= keep > 0 ? keep : 0.5
        }
        lo = polar
        finiteLo = finite
        missLo = off
        side = -1
      }
      if (finiteLo && finiteHi && missHi !== missLo) polar = lo + (hi - lo) * -missLo / (missHi - missLo)
      else {
        // One end's light landed: as far on as its miss over the bend says, no farther than half way to the other end
        const half = 0.5 * (lo + hi)
        const next = polar - off / bend
        polar = finite && next > lo && next < hi && (off > 0 ? next > half : next < half) ? next : half
      }
      if (taken < ECHO_MOVING_BRACKET) continue
      ended = hasBest && Math.abs(bestOff) < ECHO_MOVING_LOOSE * miss ? 1 : -2
    }
    fresh = true
    // The plane's light ended: the place's own where it lands within the miss out of the plane too, or within
    // ECHO_MOVING_LOOSE of it once the rounds are spent; else the next plane's turn by the secant, the first
    // ECHO_MOVING_PROBE on, no step past ECHO_MOVING_SWING
    let found = false
    let done = ended < 0
    if (ended < -1 && rounds > 0 && rounds + 1 < ECHO_MOVING_ROUNDS) {
      // A plane past the last whose bracket found no light: the first turn the other way, else half way back
      turn = rounds === 1 ? lastTurn - ECHO_MOVING_PROBE : 0.5 * (lastTurn + turn)
      rounds++
      done = false
    } else if (ended > 0) {
      if (Math.abs(bestOut) < miss) found = true
      else if (rounds + 1 >= ECHO_MOVING_ROUNDS) {
        found = Math.abs(bestOut) < ECHO_MOVING_LOOSE * miss
        done = true
      } else {
        const slope = (bestOut - lastOut) / (turn - lastTurn)
        let move = rounds === 0 ? ECHO_MOVING_PROBE : -bestOut / slope
        if (!(Math.abs(move) < Infinity)) done = true
        if (Math.abs(move) > ECHO_MOVING_SWING) move = move > 0 ? ECHO_MOVING_SWING : -ECHO_MOVING_SWING
        lastTurn = turn
        lastOut = bestOut
        turn += move
        fromA = bestA
        rounds++
      }
    }
    if (found) {
      done = true
      if (earliest < 0 || bestLate < earliest) {
        earliest = bestLate
        startAt(bestA, turn)
        foundAt(aim[AIM.start], aim[AIM.start + 1], aim[AIM.start + 2])
      }
      if (search === 0) {
        nearLate = bestLate
        nearTurn = turn
        nearA = bestA
      } else if (search === 1) {
        otherLate = bestLate
        otherA = bestA
      } else if (search === 3) squareA = bestA
    }
    // The place's side takes half the shots at most, so the other's is sought
    if (search === 0 && i + 1 >= shots >> 1) done = true
    if (!done) continue
    // The next search, or none
    rounds = 0
    if (search === 0) {
      // The other side's light comes first only for a place near the hole's direction (ECHO_MOVING_SIDE)
      if (nearLate >= 0 && place >= ECHO_MOVING_SIDE * (behind === 2 ? cone2 : cone1)) break
      search = 1
      turn = Math.PI
      fromA = nearLate >= 0 ? nearA : -1
    } else if (search === 1) {
      if (nearLate >= 0 && (otherLate < 0 || Math.abs(nearLate - otherLate) < ECHO_MOVING_SAME)) {
        // The other side found no light, or the place's side's: from opposite that
        search = 2
        turn = nearTurn + Math.PI
        fromA = otherLate >= 0 ? otherA : -1
      } else if (nearLate < 0 && otherLate < 0) {
        // Neither found any: from square to the place's side, either way
        search = 3
        turn = 0.5 * Math.PI
        fromA = -1
      } else break
    } else if (search === 3) {
      search = 4
      turn = -0.5 * Math.PI
      fromA = squareA
    } else break
  }
  const found = straight ? (started && goodOff * goodOff + goodOut * goodOut < ECHO_MOVING_LOOSE * ECHO_MOVING_LOOSE * miss * miss ? goodLate : ECHO_NONE) : earliest
  if (sky >= 0 && (found < 0 || sky < found)) {
    for (let c = 0; c < 3; c++) MOVING_FOUND[c] = skyFound[c]
    return sky
  }
  return found
}

// The reference's launches over the sky (movingLegFine): rings of SKY_RINGS polar angles, each of twice as many
// launches round as its sine gives; Newton's steps from each, at most SKY_ROUNDS, a step of at most SKY_REACH
// radians, to SKY_LANDED of the distance in the card's steps, then to FINE_LANDED in the fine ones; two images
// apart by SKY_APART radians of launch are two, and a launch stepped within SKY_HEADED of one found is that one's
// (7 rings and 0.05 gave the first light of 10 rings and 0.01 at the mirror rows' 35 places within 4e-12 r_s / c, in
// 0.6 of the time)
const SKY_RINGS = 7
const SKY_ROUNDS = 25
const SKY_REACH = 0.2
const SKY_LANDED = 1e-6
const FINE_LANDED = 1e-9
const SKY_APART = 1e-3
const SKY_HEADED = 0.05
// The rings a survey may ask the reference for at most (movingLegFine's `rings`), and the turn its march leaves
// light at, set by movingLegFine for its shots
export const SKY_MOST = 64
let skyTurns = Math.PI
const skyHit = new Float64Array(MOVING_HIT.length)
const skyImages = new Float64Array(3 * SKY_MOST * 2 * SKY_MOST)
const skyAt = { off: 0, out: 0, late: 0 }

// One shot of the reference from the blast along (dx, dy, dz) to the sphere through the place `to` (the pair from
// its centre, legPair): false where it lands nowhere or past a right angle from the place, else its miss across the
// place's direction along e1 and e2 and how late its light gets to the place, into skyAt
function skyShot (to: ArrayLike<number>, e1: ArrayLike<number>, e2: ArrayLike<number>, dx: number, dy: number, dz: number, steps: PairSteps) {
  const H = MOVING_HIT
  const dist = Math.hypot(to[0], to[1], to[2])
  const length = Math.hypot(dx, dy, dz)
  turned[0] = dx / length
  turned[1] = dy / length
  turned[2] = dz / length
  if (movingMarch(legPair, ORIGIN, turned, 0, 1, ROUND, dist, steps, skyHit, skyTurns) <= 0) return false
  const qx = skyHit[H.place] / dist
  const qy = skyHit[H.place + 1] / dist
  const qz = skyHit[H.place + 2] / dist
  if (qx * to[0] + qy * to[1] + qz * to[2] < 0) return false
  const hx = skyHit[H.heading]
  const hy = skyHit[H.heading + 1]
  const hz = skyHit[H.heading + 2]
  const on = (hx * (to[0] - skyHit[H.place]) + hy * (to[1] - skyHit[H.place + 1]) + hz * (to[2] - skyHit[H.place + 2])) / (hx * hx + hy * hy + hz * hz)
  skyAt.off = qx * e1[0] + qy * e1[1] + qz * e1[2]
  skyAt.out = qx * e2[0] + qy * e2[1] + qz * e2[2]
  skyAt.late = skyHit[H.time] + skyHit[H.clock] * on - dist
  return true
}

// Newton's steps from the launch `d` (unit, changed in place) until it lands within `landed` of the place, the
// slopes by differences: whether it did, the late of its light in skyAt
function skyNewton (to: ArrayLike<number>, e1: ArrayLike<number>, e2: ArrayLike<number>, d: number[], steps: PairSteps, landed: number, known = 0) {
  const NUDGE = 1e-6
  for (let round = 0; round < SKY_ROUNDS; round++) {
    // Headed for a launch already found: its image is that one's
    for (let j = 0; j < known; j++) {
      if (Math.hypot(d[0] - skyImages[3 * j], d[1] - skyImages[3 * j + 1], d[2] - skyImages[3 * j + 2]) < SKY_HEADED) return false
    }
    if (!skyShot(to, e1, e2, d[0], d[1], d[2], steps)) return false
    const off = skyAt.off
    const out = skyAt.out
    const miss = Math.hypot(off, out)
    if (miss < landed) return true
    // Two steps across the launch
    const wide = Math.abs(d[0]) < 0.9
    let ux = wide ? 0 : d[2]
    let uy = wide ? d[2] : 0
    let uz = wide ? -d[1] : -d[0]
    const nu = Math.hypot(ux, uy, uz)
    ux /= nu
    uy /= nu
    uz /= nu
    const wx = d[1] * uz - d[2] * uy
    const wy = d[2] * ux - d[0] * uz
    const wz = d[0] * uy - d[1] * ux
    if (!skyShot(to, e1, e2, d[0] + NUDGE * ux, d[1] + NUDGE * uy, d[2] + NUDGE * uz, steps)) return false
    const offA = (skyAt.off - off) / NUDGE
    const outA = (skyAt.out - out) / NUDGE
    if (!skyShot(to, e1, e2, d[0] + NUDGE * wx, d[1] + NUDGE * wy, d[2] + NUDGE * wz, steps)) return false
    const offB = (skyAt.off - off) / NUDGE
    const outB = (skyAt.out - out) / NUDGE
    const whole = offA * outB - offB * outA
    if (Math.abs(whole) < 1e-12) return false
    let da = -(outB * off - offB * out) / whole
    let db = -(offA * out - outA * off) / whole
    const reach = Math.hypot(da, db)
    if (reach > SKY_REACH) {
      da *= SKY_REACH / reach
      db *= SKY_REACH / reach
    }
    // A step that lands nowhere, or misses by half as much again, is halved
    let share = 1
    for (; share > 0.005; share *= 0.5) {
      const tx = d[0] + share * (da * ux + db * wx)
      const ty = d[1] + share * (da * uy + db * wy)
      const tz = d[2] + share * (da * uz + db * wz)
      if (skyShot(to, e1, e2, tx, ty, tz, steps) && Math.hypot(skyAt.off, skyAt.out) < 1.5 * miss) break
    }
    if (share <= 0.005) return false
    const tx = d[0] + share * (da * ux + db * wx)
    const ty = d[1] + share * (da * uy + db * wy)
    const tz = d[2] + share * (da * uz + db * wz)
    const length = Math.hypot(tx, ty, tz)
    d[0] = tx / length
    d[1] = ty / length
    d[2] = tz / length
  }
  return false
}

/**
 * The reference's leg, which shares no line with movingLeg's search (F31: one that started from that search's
 * launch shared its defects, a later image taken for the first): every image of the blast at the place, found by
 * Newton's steps from launches all round the sky in the card's steps, each then found again in steps finer
 * (MOVING_FINE) to a thousand millionth of the distance; how much later than its distance at c the first of them
 * gets there, or ECHO_NONE where none does. `rings` of launches (SKY_MOST at most), and light left once its heading
 * has turned past `turns` radians: half a turn, the card's march, or more for light that goes round a hole (F42).
 */
export function movingLegFine (pair: ArrayLike<number>, toX: number, toY: number, toZ: number, rings = SKY_RINGS, turns = Math.PI) {
  const P = LIGHT_PAIR
  if (!(rings >= 1 && rings <= SKY_MOST)) throw new Error(`movingLegFine: rings from 1 to ${SKY_MOST}, not ${rings}`)
  skyTurns = turns
  fromCentre(pair)
  const to = [toX - pair[P.centre], toY - pair[P.centre + 1], toZ - pair[P.centre + 2]]
  const dist = Math.hypot(to[0], to[1], to[2])
  if (dist <= 0) return 0
  const unit = to.map(c => c / dist)
  const wide = Math.abs(unit[0]) < 0.9
  const e1 = wide ? [0, unit[2], -unit[1]] : [-unit[2], 0, unit[0]]
  const n1 = Math.hypot(e1[0], e1[1], e1[2])
  for (let c = 0; c < 3; c++) e1[c] /= n1
  const e2 = [unit[1] * e1[2] - unit[2] * e1[1], unit[2] * e1[0] - unit[0] * e1[2], unit[0] * e1[1] - unit[1] * e1[0]]
  let images = 0
  let first = ECHO_NONE
  const d = [0, 0, 0]
  for (let i = 0; i < rings; i++) {
    const polar = Math.PI * (i + 0.5) / rings
    const round = Math.max(1, Math.round(2 * rings * Math.sin(polar)))
    for (let k = 0; k < round; k++) {
      const turn = 2 * Math.PI * (k + 0.5) / round
      d[0] = Math.cos(polar)
      d[1] = Math.sin(polar) * Math.cos(turn)
      d[2] = Math.sin(polar) * Math.sin(turn)
      if (!skyNewton(to, e1, e2, d, MOVING_LEG_CARD, SKY_LANDED, images)) continue
      let seen = false
      for (let j = 0; j < images && !seen; j++) {
        seen = Math.hypot(d[0] - skyImages[3 * j], d[1] - skyImages[3 * j + 1], d[2] - skyImages[3 * j + 2]) < SKY_APART
      }
      if (seen) continue
      skyImages.set(d, 3 * images++)
      if (!skyNewton(to, e1, e2, d, MOVING_FINE, FINE_LANDED)) continue
      if (first < 0 || skyAt.late < first) first = skyAt.late
    }
  }
  return first < 0 ? first : Math.max(first, 0)
}

// The shape the sheet's table is traced for (echoSheetShape): the holes from the blast as they stood when the
// star exploded, their sizes, the pair's turn, how slow the light, the spins; the sheet's normal (toward the
// camera's side: the blast's direction from the camera), how far toward the camera it lies from the blast, and
// the direction its angles are counted from; the camera from the blast; r0 and the span of the distances; and the
// pair's clock at the blast (PAIR_CLOCK's numbers)
export const ECHO_SHEET = {
  first: 0, second: 3, sizes: 6, turn: 8, slow: 11, spins: 12, normal: 18, depth: 21, axis: 22, camera: 25, r0: 28, span: 29, clock: 30,
  length: 30 + PAIR_CLOCK.length
} as const

// A vector of the shape, rounded: its length to a ten-thousandth of itself and its direction to a ten-thousandth
function roundVector (out: Float64Array, to: number, x: number, y: number, z: number) {
  const length = Math.sqrt(x * x + y * y + z * z)
  const rounded = length > 0 ? roundLength(length) : 0
  out[to] = length > 0 ? Math.round(x / length * 10000) / 10000 * rounded : 0
  out[to + 1] = length > 0 ? Math.round(y / length * 10000) / 10000 * rounded : 0
  out[to + 2] = length > 0 ? Math.round(z / length * 10000) / 10000 * rounded : 0
}

// The pair as it stood at the blast, in the camera's frame, while a shape is laid: the holes from the blast, their
// spins, the turn, and the clock held at the blast
const atBlast = new Float64Array(12)
const turnBlast = new Float64Array(3)
const clockBlast = new Float64Array(PAIR_CLOCK.length)
const holesBlast = new Float64Array(CLOCK_HOLES.length)

// A number of the shape rounded to a ten-thousandth of itself, either sign
const roundSigned = (x: number) => x === 0 || !Number.isFinite(x) ? x : Math.sign(x) * roundLength(Math.abs(x))

/**
 * The shape of the table a frame's moving pair wants (the frame echoPairFrame and echoMovingFrame laid), into
 * `out` (ECHO_SHEET's places), allocating nothing; and into the frame (its `axis`) the direction the table's
 * angles are counted from, in the camera's frame.
 *
 * The shape is laid in the sheet's own frame, which a camera that turns about itself does not turn: z the sheet's
 * normal, the blast's direction from the camera; y the main hole's direction from the blast as it stood when the
 * star exploded, laid into the sheet; x square to both, a quarter turn before it. (Where that hole stands on the
 * line of sight, y is the turn's axis laid into the sheet, and with no turn the camera's right.) The table's
 * angles are counted from x, so the two holes' sides of the sheet, where a texel's shots are many, lie in the
 * middle of the table's halves: counted from the hole's side, those texels across the table's seam, a trace read
 * 3% longer on the card (docs/frame_cost.md). In that frame: the pair taken back from the
 * frame's moment to the blast's, `since` r_s / c of the world's light before (a circle turned back about its axis,
 * or its clock run back), each hole's place from the blast, the turn, the light's pace, the spins and the clock,
 * rounded to a ten-thousandth, so a pair every frame takes back to one place keeps one table however the camera
 * sways, and a frame's table is the same whatever
 * frame came before it; the sheet's depth and the camera's distance rounded so too, the sheet's normal (0, 0, 1)
 * and its axis (1, 0, 0); r0 a quarter of the gap and the distances out to four times the camera's, the sheet's
 * and the gap's together, rounded up to a power of two, as the still pair's (echoTableShape). The rounding moves
 * the light-time read at a grain by 0.0002 r_s / c and the blast's own to the camera by 0.00019, of the table's
 * bar of 0.02 (scripts/laws/echo.mjs). With `exact` nothing is rounded: the pair the reference follows.
 */
export function echoSheetShape (out: Float64Array, frame: Float64Array, depth: number, since: number, exact = false) {
  const F = ECHO_PAIR_FRAME
  const S = ECHO_SHEET
  const clocked = clockOn(frame, F.clock)
  if (clocked) {
    // The pair's clock taken back to the blast: the holes, their spins and the turn as they stood then
    clockMoved(frame, F.clock, -since, clockBlast, 0)
    clockHoles(frame, F.clock, 0, 0, 0, frame[F.first + 3], frame[F.second + 3], -since, holesBlast)
    for (let c = 0; c < 6; c++) {
      atBlast[c] = holesBlast[CLOCK_HOLES.places + c]
      atBlast[6 + c] = holesBlast[CLOCK_HOLES.spins + c]
    }
    clockTurn(clockBlast, 0, turnBlast, 0)
  } else {
    // A circle: the frame's pair turned back about its own axis
    const rate = Math.sqrt(frame[F.turn] ** 2 + frame[F.turn + 1] ** 2 + frame[F.turn + 2] ** 2)
    const nx = rate > 0 ? frame[F.turn] / rate : 0
    const ny = rate > 0 ? frame[F.turn + 1] / rate : 0
    const nz = rate > 0 ? frame[F.turn + 2] / rate : 0
    const cos = Math.cos(rate * since)
    const sin = -Math.sin(rate * since)
    for (let a = 0; a < 2; a++) {
      const from = a === 0 ? F.first : F.second
      const rx = frame[from] - frame[F.blast]
      const ry = frame[from + 1] - frame[F.blast + 1]
      const rz = frame[from + 2] - frame[F.blast + 2]
      const along = (nx * rx + ny * ry + nz * rz) * (1 - cos)
      atBlast[3 * a] = rx * cos + (ny * rz - nz * ry) * sin + nx * along
      atBlast[3 * a + 1] = ry * cos + (nz * rx - nx * rz) * sin + ny * along
      atBlast[3 * a + 2] = rz * cos + (nx * ry - ny * rx) * sin + nz * along
      const spin = a === 0 ? F.firstSpin : F.secondSpin
      for (let c = 0; c < 3; c++) atBlast[6 + 3 * a + c] = frame[spin + c]
    }
    for (let c = 0; c < 3; c++) turnBlast[c] = frame[F.turn + c]
  }
  const ox = turnBlast[0]
  const oy = turnBlast[1]
  const oz = turnBlast[2]
  // The sheet's frame: its normal f, and the first of the main hole's place, the turn's axis, the camera's right
  // and its down that stands a millionth of itself off the line of sight, laid into the sheet
  const fx = frame[F.sheet]
  const fy = frame[F.sheet + 1]
  const fz = frame[F.sheet + 2]
  let ax = 0
  let ay = 0
  let az = 0
  for (let pick = 0; pick < 4; pick++) {
    const vx = pick === 0 ? atBlast[0] : pick === 1 ? ox : pick === 2 ? 1 : 0
    const vy = pick === 0 ? atBlast[1] : pick === 1 ? oy : pick === 2 ? 0 : 1
    const vz = pick === 0 ? atBlast[2] : pick === 1 ? oz : 0
    const along = vx * fx + vy * fy + vz * fz
    const wx = vx - along * fx
    const wy = vy - along * fy
    const wz = vz - along * fz
    const across = Math.sqrt(wx * wx + wy * wy + wz * wz)
    if (across > 0.000001 * Math.sqrt(vx * vx + vy * vy + vz * vz)) {
      ax = wx / across
      ay = wy / across
      az = wz / across
      break
    }
  }
  // That direction is the frame's y, and its x a quarter turn before it (y cross f), which keeps the two holes'
  // sides of the sheet off the table's seam
  const bx = ax
  const by = ay
  const bz = az
  ax = by * fz - bz * fy
  ay = bz * fx - bx * fz
  az = bx * fy - by * fx
  frame[F.axis] = ax
  frame[F.axis + 1] = ay
  frame[F.axis + 2] = az
  for (let a = 0; a < 2; a++) {
    const px = atBlast[3 * a]
    const py = atBlast[3 * a + 1]
    const pz = atBlast[3 * a + 2]
    const x = px * ax + py * ay + pz * az
    const y = px * bx + py * by + pz * bz
    const z = px * fx + py * fy + pz * fz
    if (exact) {
      out[S.first + 3 * a] = x
      out[S.first + 3 * a + 1] = y
      out[S.first + 3 * a + 2] = z
    } else roundVector(out, S.first + 3 * a, x, y, z)
    const from = a === 0 ? F.first : F.second
    out[S.sizes + a] = exact ? frame[from + 3] : roundLength(frame[from + 3])
    const sx = atBlast[6 + 3 * a]
    const sy = atBlast[6 + 3 * a + 1]
    const sz = atBlast[6 + 3 * a + 2]
    const spun = S.spins + 3 * a
    out[spun] = sx * ax + sy * ay + sz * az
    out[spun + 1] = sx * bx + sy * by + sz * bz
    out[spun + 2] = sx * fx + sy * fy + sz * fz
    if (!exact) for (let c = 0; c < 3; c++) out[spun + c] = Math.round(out[spun + c] * 10000) / 10000
  }
  const tx = ox * ax + oy * ay + oz * az
  const ty = ox * bx + oy * by + oz * bz
  const tz = ox * fx + oy * fy + oz * fz
  if (exact) {
    out[S.turn] = tx
    out[S.turn + 1] = ty
    out[S.turn + 2] = tz
  } else roundVector(out, S.turn, tx, ty, tz)
  out[S.slow] = exact ? frame[F.slow] : roundLength(frame[F.slow])
  out[S.normal] = 0
  out[S.normal + 1] = 0
  out[S.normal + 2] = 1
  out[S.depth] = exact || depth === 0 ? depth : Math.sign(depth) * roundLength(Math.abs(depth))
  out[S.axis] = 1
  out[S.axis + 1] = 0
  out[S.axis + 2] = 0
  // The camera stands the blast's distance back along the sheet's normal
  out[S.camera] = 0
  out[S.camera + 1] = 0
  out[S.camera + 2] = -(exact ? frame[F.blast + 3] : roundLength(frame[F.blast + 3]))
  const d1 = Math.sqrt(out[S.first] * out[S.first] + out[S.first + 1] * out[S.first + 1] + out[S.first + 2] * out[S.first + 2])
  const d2 = Math.sqrt(out[S.second] * out[S.second] + out[S.second + 1] * out[S.second + 1] + out[S.second + 2] * out[S.second + 2])
  const r0 = 0.25 * (d1 + d2)
  const reach = 2 ** Math.ceil(Math.log2(4 * (frame[F.blast + 3] + Math.abs(depth) + d1 + d2)))
  out[S.r0] = r0
  out[S.span] = Math.log(1 + reach / r0)
  // The clock as it stood at the blast, in the sheet's frame: none for a circle; rounded as the rest
  const C = PAIR_CLOCK
  if (!clocked) out.fill(0, S.clock, S.clock + C.length)
  else {
    clockTurned(clockBlast, 0, ax, ay, az, bx, by, bz, fx, fy, fz, out, S.clock)
    if (!exact) {
      for (const scalar of [C.kepler, C.closing, C.floor, C.merger, C.gap, C.precess, C.lean, C.mergedSize, C.top, C.meet]) {
        out[S.clock + scalar] = roundSigned(out[S.clock + scalar])
      }
      for (const vector of CLOCK_VECTORS) roundVector(out, S.clock + vector, out[S.clock + vector], out[S.clock + vector + 1], out[S.clock + vector + 2])
    }
  }
  return out
}

/**
 * A place of the camera's frame as the sheet's table has it (the frame echoSheetShape laid its axis into): from
 * the blast, along the sheet's axis, across it and along its normal, into `out`.
 */
export function sheetRel (out: Float64Array | number[], frame: ArrayLike<number>, x: number, y: number, z: number) {
  const F = ECHO_PAIR_FRAME
  const rx = x - frame[F.blast]
  const ry = y - frame[F.blast + 1]
  const rz = z - frame[F.blast + 2]
  const fx = frame[F.sheet]
  const fy = frame[F.sheet + 1]
  const fz = frame[F.sheet + 2]
  const ax = frame[F.axis]
  const ay = frame[F.axis + 1]
  const az = frame[F.axis + 2]
  out[0] = rx * ax + ry * ay + rz * az
  out[1] = rx * (fy * az - fz * ay) + ry * (fz * ax - fx * az) + rz * (fx * ay - fy * ax)
  out[2] = rx * fx + ry * fy + rz * fz
  return out
}

/** The pair a sheet's shape holds, as light meets it (LIGHT_PAIR), the blast at the origin, into `out`. */
export function sheetPair (out: Float64Array, shape: ArrayLike<number>) {
  const P = LIGHT_PAIR
  const S = ECHO_SHEET
  for (let c = 0; c < 3; c++) {
    out[P.first + c] = shape[S.first + c]
    out[P.second + c] = shape[S.second + c]
    out[P.centre + c] = 0
    out[P.turn + c] = shape[S.turn + c]
    out[P.spins + c] = shape[S.spins + c]
    out[P.spins + 3 + c] = shape[S.spins + 3 + c]
  }
  out[P.sizes] = shape[S.sizes]
  out[P.sizes + 1] = shape[S.sizes + 1]
  out[P.slow] = shape[S.slow]
  for (let c = 0; c < PAIR_CLOCK.length; c++) out[P.clock + c] = shape[S.clock + c]
  return out
}

/** The place of the sheet's table at `column` angles and `row` distances, from the blast, into `out`. */
export function sheetPlace (out: Float64Array | number[], shape: ArrayLike<number>, column: number, row: number) {
  const S = ECHO_SHEET
  const angle = 2 * Math.PI * column / ECHO_SHEET_ANGLES
  const r = shape[S.r0] * (Math.exp(shape[S.span] * row / (ECHO_TABLE_RADII - 1)) - 1)
  const nx = shape[S.normal]
  const ny = shape[S.normal + 1]
  const nz = shape[S.normal + 2]
  const ax = shape[S.axis]
  const ay = shape[S.axis + 1]
  const az = shape[S.axis + 2]
  const cos = r * Math.cos(angle)
  const sin = r * Math.sin(angle)
  out[0] = -shape[S.depth] * nx + cos * ax + sin * (ny * az - nz * ay)
  out[1] = -shape[S.depth] * ny + cos * ay + sin * (nz * ax - nx * az)
  out[2] = -shape[S.depth] * nz + cos * az + sin * (nx * ay - ny * ax)
  return out
}

const shapePair = new Float64Array(LIGHT_PAIR.length)
// The steps of the frame's one shot to the camera (sheetHere)
const HERE_STEPS: PairSteps = { step: 0.5 * ECHO_LEG_STEP, steps: 400 }
const texelAt = new Float64Array(3)

/** A texel of the sheet's table as its pass traces it: echoMovingLeg's twin at that texel's place. */
export function sheetTexel (shape: ArrayLike<number>, column: number, row: number, steps: PairSteps = MOVING_LEG_CARD) {
  sheetPair(shapePair, shape)
  sheetPlace(texelAt, shape, column, row)
  return movingLeg(shapePair, texelAt[0], texelAt[1], texelAt[2], steps)
}

/**
 * How much later than its distance at c the blast's own light reaches the camera through the pair a sheet's
 * shape holds: the frame's one shot, worked out when the shape changes, in steps half the card's and aimed to a
 * millionth, allocating nothing.
 */
export function sheetHere (shape: ArrayLike<number>) {
  const S = ECHO_SHEET
  sheetPair(shapePair, shape)
  return movingLeg(shapePair, shape[S.camera], shape[S.camera + 1], shape[S.camera + 2], HERE_STEPS, 60, 1e-6)
}

// The metric at the camera, the camera's space and the two matrices its root is found with
const metric = new Float64Array(10)
const rootY = new Float64Array(9)
const rootZ = new Float64Array(9)
const inverseY = new Float64Array(9)
const inverseZ = new Float64Array(9)
const framePair = new Float64Array(LIGHT_PAIR.length)

// The inverse of the 3 x 3 `a`, by rows, into `out`
function inverse3 (a: Float64Array, out: Float64Array) {
  const c0 = a[4] * a[8] - a[5] * a[7]
  const c1 = a[5] * a[6] - a[3] * a[8]
  const c2 = a[3] * a[7] - a[4] * a[6]
  const whole = 1 / (a[0] * c0 + a[1] * c1 + a[2] * c2)
  out[0] = c0 * whole
  out[1] = (a[2] * a[7] - a[1] * a[8]) * whole
  out[2] = (a[1] * a[5] - a[2] * a[4]) * whole
  out[3] = c1 * whole
  out[4] = (a[0] * a[8] - a[2] * a[6]) * whole
  out[5] = (a[2] * a[3] - a[0] * a[5]) * whole
  out[6] = c2 * whole
  out[7] = (a[1] * a[6] - a[0] * a[7]) * whole
  out[8] = (a[0] * a[4] - a[1] * a[3]) * whole
}

/** The pair of a frame as light meets it (LIGHT_PAIR), in the camera's frame at the frame's moment, into `out`. */
export function frameLightPair (out: Float64Array, frame: ArrayLike<number>) {
  const F = ECHO_PAIR_FRAME
  const P = LIGHT_PAIR
  for (let c = 0; c < 3; c++) {
    out[P.first + c] = frame[F.first + c]
    out[P.second + c] = frame[F.second + c]
    out[P.centre + c] = frame[F.blast + c]
    out[P.turn + c] = frame[F.turn + c]
    out[P.spins + c] = frame[F.firstSpin + c]
    out[P.spins + 3 + c] = frame[F.secondSpin + c]
  }
  out[P.sizes] = frame[F.first + 3]
  out[P.sizes + 1] = frame[F.second + 3]
  out[P.slow] = frame[F.slow]
  for (let c = 0; c < PAIR_CLOCK.length; c++) out[P.clock + c] = frame[F.clock + c]
  return out
}

/**
 * What a moving or spinning pair adds to the frame echoPairFrame laid, into `frame`, allocating nothing: the
 * pair's turn (its axis times its rate, radians per r_s / c of the world's light, in the camera's frame), how
 * many times slower than the world's the blast's light runs, each hole's spin (chi along its axis), and `here`,
 * how much later than its distance at c the blast's own light reaches the camera (sheetHere). The camera's own
 * frame is then the moving pair's: it stands still in the coordinates, and its space is the metric's on its rest
 * space, h + B B^T / L with B the shift and L the lapse squared, as the pair stands at the camera's moment, the
 * blast's light-time after the frame's; the frame's look is that space's inverse root, which takes a direction
 * the camera sees to the velocity light arrives along (found by Denman and Beavers' iteration). `clock` is the
 * pair's clock at the frame (pair_clock.ts), none for a circle: held to the frame's own pair while the two are
 * apart, its gap and line the frame's and its closing what reaches the merger the scene's puts.
 */
export function echoMovingFrame (frame: Float64Array, turnX: number, turnY: number, turnZ: number, slow: number,
  firstSpinX: number, firstSpinY: number, firstSpinZ: number, secondSpinX: number, secondSpinY: number, secondSpinZ: number, here: number,
  clock?: ArrayLike<number>) {
  const F = ECHO_PAIR_FRAME
  const C = PAIR_CLOCK
  if (clock) {
    for (let c = 0; c < C.length; c++) frame[F.clock + c] = clock[c]
    // The clock held to the frame's own pair while the two are apart: its gap and line the frame's, its merger
    // where the scene's closing puts it
    const merger = clockMerger(frame, F.clock)
    const ax = frame[F.second] - frame[F.first]
    const ay = frame[F.second + 1] - frame[F.first + 1]
    const az = frame[F.second + 2] - frame[F.first + 2]
    const gap = Math.sqrt(ax * ax + ay * ay + az * az)
    if (clockOn(frame, F.clock) && merger > 0 && gap > 0) {
      frame[F.clock + C.gap] = gap
      // The closing's rate that takes the frame's gap to the merging gap by then, at the closing's top speed
      const meet = frame[F.clock + C.meet]
      const room = merger - (gap - meet) / frame[F.clock + C.top]
      if (frame[F.clock + C.closing] > 0 && Number.isFinite(merger) && gap > meet && room > 0) {
        frame[F.clock + C.closing] = (gap - meet) * (gap + meet) * (gap * gap + meet * meet) / room
      }
      clockLine(frame, F.clock, ax / gap, ay / gap, az / gap)
    }
  } else frame.fill(0, F.clock, F.clock + C.length)
  frame[F.turn] = turnX
  frame[F.turn + 1] = turnY
  frame[F.turn + 2] = turnZ
  frame[F.slow] = slow
  frame[F.firstSpin] = firstSpinX
  frame[F.firstSpin + 1] = firstSpinY
  frame[F.firstSpin + 2] = firstSpinZ
  frame[F.secondSpin] = secondSpinX
  frame[F.secondSpin + 1] = secondSpinY
  frame[F.secondSpin + 2] = secondSpinZ
  frame[F.here] = here
  frameLightPair(framePair, frame)
  const seen = slow * (frame[F.blast + 3] + here)
  layLightPair(framePair, seen)
  pairMetric(hearAt(framePair, ORIGIN, seen), ORIGIN, metric)
  const lapse = -metric[0]
  let o = 4
  for (let i = 0; i < 3; i++) {
    for (let j = i; j < 3; j++) {
      const value = metric[o++] + metric[1 + i] * metric[1 + j] / lapse
      rootY[3 * i + j] = value
      rootY[3 * j + i] = value
      rootZ[3 * i + j] = i === j ? 1 : 0
      rootZ[3 * j + i] = i === j ? 1 : 0
    }
  }
  for (let round = 0; round < 12; round++) {
    inverse3(rootY, inverseY)
    inverse3(rootZ, inverseZ)
    for (let k = 0; k < 9; k++) {
      rootY[k] = 0.5 * (rootY[k] + inverseZ[k])
      rootZ[k] = 0.5 * (rootZ[k] + inverseY[k])
    }
  }
  for (let k = 0; k < 9; k++) frame[F.look + k] = rootZ[k]
  return frame
}

const tracedShape = new Float64Array(ECHO_SHEET.length)
const tracedPair = new Float64Array(LIGHT_PAIR.length)
const tracedHit = new Float64Array(MOVING_HIT.length)
const tracedLook = new Float64Array(3)
// The shape the camera's own light was last found for, and that light: a frame's grains share it
const tracedHereShape = new Float64Array(ECHO_SHEET.length).fill(NaN)
let tracedHere = ECHO_NONE
const tracedRel = new Float64Array(3)

/**
 * The reference echoMovingGrain is held to: the grain the camera's ray along `look` meets round a moving or
 * spinning pair (the frame echoPairFrame and echoMovingFrame laid), the blast `since` r_s / c of the world's
 * light before the frame, the sheet `depth` toward the camera: the ray followed back in steps forty times finer
 * through the pair where it stands at each moment, and the blast's light shot to the grain and to the camera
 * through the pair as it stood at the blast, unrounded, to a hundred millionth of the distance: [its place x, y,
 * z, its distance from the blast, tau], or null where none is seen.
 */
export function echoMovingTraced (frame: Float64Array, look: readonly number[], depth: number, since: number) {
  const F = ECHO_PAIR_FRAME
  const H = MOVING_HIT
  echoSheetShape(tracedShape, frame, depth, since, true)
  sheetPair(tracedPair, tracedShape)
  const S = ECHO_SHEET
  let same = true
  for (let k = 0; k < S.length && same; k++) same = tracedHereShape[k] === tracedShape[k]
  if (!same) {
    tracedHere = movingLegFine(tracedPair, tracedShape[S.camera], tracedShape[S.camera + 1], tracedShape[S.camera + 2])
    tracedHereShape.set(tracedShape)
  }
  const here = tracedHere
  if (here < 0) return null
  const length = Math.hypot(look[0], look[1], look[2])
  for (let row = 0; row < 3; row++) {
    tracedLook[row] = (frame[F.look + 3 * row] * look[0] + frame[F.look + 3 * row + 1] * look[1] + frame[F.look + 3 * row + 2] * look[2]) / length
  }
  frameLightPair(framePair, frame)
  const far = frame[F.blast + 3]
  const state = movingMarch(framePair, ORIGIN, tracedLook, frame[F.slow] * (far + here), -1, frame.subarray(F.sheet, F.sheet + 3), frame[F.sheet + 3], MOVING_FINE, tracedHit)
  if (state <= 0) return null
  const x = tracedHit[H.place]
  const y = tracedHit[H.place + 1]
  const z = tracedHit[H.place + 2]
  const time = tracedHit[H.time]
  sheetRel(tracedRel, frame, x, y, z)
  const there = movingLegFine(tracedPair, tracedRel[0], tracedRel[1], tracedRel[2])
  if (there < 0) return null
  const from = Math.hypot(x - frame[F.blast], y - frame[F.blast + 1], z - frame[F.blast + 2])
  return [x, y, z, from, from + there + time - far - here]
}

/**
 * Where a place `rel` from the blast, on the sheet, falls in the sheet's table: its column of angles, which may
 * run past either end of the turn, and its row of distances, into `out` (sheetPlace's inverse, echoSheetAt's own
 * reading).
 */
export function sheetCell (out: Float64Array | number[], shape: ArrayLike<number>, relX: number, relY: number, relZ: number) {
  const S = ECHO_SHEET
  const nx = shape[S.normal]
  const ny = shape[S.normal + 1]
  const nz = shape[S.normal + 2]
  const ax = shape[S.axis]
  const ay = shape[S.axis + 1]
  const az = shape[S.axis + 2]
  const off = relX * nx + relY * ny + relZ * nz
  const wx = relX - off * nx
  const wy = relY - off * ny
  const wz = relZ - off * nz
  const along = wx * ax + wy * ay + wz * az
  const across = wx * (ny * az - nz * ay) + wy * (nz * ax - nx * az) + wz * (nx * ay - ny * ax)
  out[0] = Math.atan2(across, along) / (2 * Math.PI) * ECHO_SHEET_ANGLES
  out[1] = Math.min(Math.max(Math.log(1 + Math.sqrt(wx * wx + wy * wy + wz * wz) / shape[S.r0]) / shape[S.span], 0), 1) * (ECHO_TABLE_RADII - 1)
  return out
}

// The pair's field of step_pair.ts, step_pair_kerr.ts and step_pair_boost.ts as the composite and the table's pass
// take it, GLSL ES 1.00: a loop there runs to a count the compiler is told, so the holes' loops, which the step runs
// to a count it is not told (a cold compile's cut, docs/step_cost.md), run to 2. Light takes a hole's place at a
// moment and the parts the step's pull is made of (pairOwn, pairHeld, pairKerr, pairBoosted and theirs)
const PAIR_LIGHT_GLSL = `${TURN_GLSL}

${[PAIR_HOLE_GLSL, PAIR_KERR_GLSL.trimEnd(), PAIR_BOOST_GLSL.trimEnd(), PAIR_PULL_GLSL].join('\n\n').split('k < two;').join('k < 2;')}`

const SHEET_SIZE = `vec2(${ECHO_SHEET_ANGLES.toFixed(1)}, ${ECHO_TABLE_RADII.toFixed(1)})`

// Light's own pull and clock in that field, written for light alone: the step's pairPull with its pace (pairPace),
// and pairSpun with pairSpunPace where a hole spins, at c 1 and in light's limit, where the body's own c^2 leaves
// the root of its clock and no other term does. One function hands back both, so the metric where the light
// stands is worked out once a stage and not a second time for the clock (the step's two asked one after the
// other cost the composite a tenth more and the sheet's table an eighth to a fifth, docs/frame_cost.md, "The
// composite"). A second text of the metric's geodesic: scripts/mirrors/rows.mjs holds each to the step's own,
// asked at ECHO_LIGHT_LIMIT v and taken over its square ("lightPull" and "lightSpun")
export const LIGHT_PULL_GLSL = `  // dt / dl of light moving at "velocity" by its affine parameter where L = -g_00 is "lapseSq", the shift "shift"
  // and "stretched" its v h v, c 1: g u u = 0 solved, L T^2 - 2 T (B . v) - v h v = 0, pairTime's root with the
  // body's own c^2 gone, in the same two forms and held where they are
  float lightTime (float lapseSq, vec3 shift, vec3 velocity, float stretched) {
    float along = dot(shift, velocity);
    if (along > 0.0) {
      float lapse = max(lapseSq, 0.000001);
      return (along + sqrt(along * along + lapse * stretched)) / lapse;
    }
    return stretched / max(sqrt(max(along * along + lapseSq * stretched, 0.0)) - along, ${(0.000001 / ECHO_LIGHT_LIMIT).toExponential(4)});
  }

  // pairKerr's field of one hole for light, the same terms with each distance's inverse taken once and multiplied
  // (four divisions where pairKerr's text writes some twenty: a division is the card's slowest arithmetic, F30)
  void lightKerr (vec3 from, float size, float least, vec3 spin, out vec3 n, out float r, out vec3 kerr, out vec3 m, out vec3 lapse,
    out vec4 parts, out vec4 byR, out vec4 byJ) {
    float placed = max(length(from), 0.000001);
    n = from * (1.0 / placed);
    r = max(placed, least);
    float inR = 1.0 / r;
    kerr = 0.5 * size * spin;
    float j = r * dot(n, kerr);
    float a2 = dot(kerr, kerr);
    float rr = r * r;
    float inRR = inR * inR;
    float inR4 = inRR * inRR;
    float jj = j * j;
    float sigma = rr + jj * inRR;
    float inSigma = 1.0 / sigma;
    float delta = rr - size * r + a2;
    float sigmaR = 2.0 * r - 2.0 * jj * inRR * inR;
    float sigmaJ = 2.0 * j * inRR;
    float h = size * r * inSigma;
    float hR = (size - h * sigmaR) * inSigma;
    float hJ = -h * sigmaJ * inSigma;
    float inDelta = inRR / delta;
    float g = (size * r - a2) * inDelta;
    float gR = (size - g * ((2.0 * r - size) * rr + 2.0 * r * delta)) * inDelta;
    float phi = size * inSigma * inR;
    m = cross(kerr, n) * r;
    lapse = vec3(1.0 - h, -hR, -hJ);
    parts = vec4(sigma * g, jj * inR4, (1.0 + h) * inR4, phi);
    byR = vec4(sigmaR * g + sigma * gR, -4.0 * jj * inR4 * inR, hR * inR4 - 4.0 * (1.0 + h) * inR4 * inR, -phi * (sigma + r * sigmaR) * inSigma * inR);
    byJ = vec4(sigmaJ * g, 2.0 * j * inR4, hJ * inR4, -phi * sigmaJ * inSigma);
  }

  // pairHole's boost of a moving hole for light, c 1, its field lightKerr's
  void lightHole (vec3 from, vec3 beta, vec3 betaRate, float size, float least, vec3 spin, out vec4 boost, out vec4 rate, out vec2 kappas,
    out vec3 drift, out vec3 n, out float r, out vec3 kerr, out vec3 m, out vec3 lapse, out vec4 parts, out vec4 byR, out vec4 byJ) {
    float bd = dot(beta, betaRate);
    float gamma = inversesqrt(1.0 - min(dot(beta, beta), 0.999999));
    float inGrown = 1.0 / (gamma + 1.0);
    float kappa = gamma * gamma * inGrown;
    float cubed = gamma * gamma * gamma;
    boost = vec4(beta, gamma);
    rate = vec4(betaRate, cubed * bd);
    kappas = vec2(kappa, cubed * gamma * (gamma + 2.0) * inGrown * inGrown * bd);
    float along = dot(beta, from);
    drift = kappas.y * along * beta + kappa * (along * betaRate + dot(betaRate, from) * beta);
    lightKerr(from + kappa * along * beta, size, least, spin, n, r, kerr, m, lapse, parts, byR, byJ);
  }

  // pairOwn's gradient through a hole with no lapse of its own (size and other 0, as pairShared asks it), "inR" the
  // distance's inverse
  vec3 lightOwn (vec3 n, vec3 otherN, float inR, float shared, float across, float k, float inverseSq, vec3 line, float sign) {
    float inRSq = inR * inR;
    float inR3 = inRSq * inR;
    return n * (-shared * inRSq + across * 2.0 * k * inR3) - (otherN - k * n) * (across * inverseSq * inR) + (line - 3.0 * dot(line, n) * n) * (sign * across * inR3);
  }

  // pairShared's L_I for light, c 1, each distance's inverse taken once; "apart" the main hole less the second and
  // "parting" its rate, the second's velocity less the main hole's: the places' and the speeds' differences, or the
  // line as the two stood where the light hears each hole from its retarded moment (F25)
  float lightShared (vec3 at, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall, vec3 firstJerk,
    vec3 secondJerk, vec4 sizes, vec2 held, vec3 heldGrad1, vec3 heldGrad2, vec2 heldRates, vec3 apart, vec3 parting, out vec3 gradient, out float rate) {
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    float l1 = length(d1);
    float l2 = length(d2);
    vec3 n1 = d1 * (1.0 / max(l1, 0.000001));
    vec3 n2 = d2 * (1.0 / max(l2, 0.000001));
    float in1 = 1.0 / max(l1, sizes.z);
    float in2 = 1.0 / max(l2, sizes.w);
    float in1Sq = in1 * in1;
    float in2Sq = in2 * in2;
    float inGap = 1.0 / max(length(apart), 0.000001);
    float across = 0.5 * sizes.x * sizes.y;
    float shared = across * inGap;
    float k = dot(n1, n2);
    float inverseSq = in1Sq + in2Sq;
    vec3 line = -apart * inGap;
    vec3 lineRate = (parting - line * dot(line, parting)) * inGap;
    vec3 through1 = lightOwn(n1, n2, in1, shared, across, k, inverseSq, line, -1.0) - 0.5 * sizes.x * in1 * (firstFall - n1 * dot(n1, firstFall));
    vec3 through2 = lightOwn(n2, n1, in2, shared, across, k, inverseSq, line, 1.0) - 0.5 * sizes.y * in2 * (secondFall - n2 * dot(n2, secondFall));
    gradient = held.y * heldGrad1 + held.x * heldGrad2 + through1 + through2;
    rate = -shared * dot(apart, -parting) * inGap * inGap * (in1 + in2) + across * (dot(n2, lineRate) * in2Sq - dot(n1, lineRate) * in1Sq) -
      dot(firstSpeed, through1) - dot(secondSpeed, through2) - 0.5 * (sizes.x * dot(n1, firstJerk) + sizes.y * dot(n2, secondJerk)) +
      held.y * heldRates.x + held.x * heldRates.y;
    return shared * (in1 + in2) - across * (k * inverseSq + dot(line, n1) * in1Sq - dot(line, n2) * in2Sq) -
      0.5 * (sizes.x * dot(n1, firstFall) + sizes.y * dot(n2, secondFall));
  }

  // pairBoosted's light, c 1 and no rest, into "pull", with its clock, dt / dl, returned: the same terms in the same
  // order, each hole laid once (lightHole, Kerr's field and the boost) and kept for both of its parts, where the
  // step's loops lay it a second time to hold its temporaries down; the composite's march holds them (F30). Its
  // own texts of the hole, Kerr's field, what the holes share and the space's solve take each inverse once. "apart"
  // and "parting" the line between the holes and its rate, as lightShared takes them. The clock is the root read off
  // the velocity, but where none runs forward (-g_00 below 0 and B . v above 0) the one the light carries, "carried",
  // where that is above 0; its rate by the light's parameter into "carriedRate" (the march's lightAt says why: F25 at
  // Light Crossing 3, 14.12.2026)
  float lightBoosted (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec3 firstSpin, vec3 secondSpin, vec4 sizes, vec3 apart, vec3 parting, float carried, out vec3 pull,
    out float carriedRate) {
    vec4 boost1; vec4 rate1; vec2 kappas1; vec3 drift1; vec3 n1; float r1; vec3 kerr1; vec3 m1; vec3 lapse1; vec4 parts1; vec4 byR1; vec4 byJ1;
    vec4 boost2; vec4 rate2; vec2 kappas2; vec3 drift2; vec3 n2; float r2; vec3 kerr2; vec3 m2; vec3 lapse2; vec4 parts2; vec4 byR2; vec4 byJ2;
    lightHole(at - first, firstSpeed, firstFall, sizes.x, sizes.z, firstSpin, boost1, rate1, kappas1, drift1, n1, r1, kerr1, m1, lapse1, parts1, byR1,
      byJ1);
    lightHole(at - second, secondSpeed, secondFall, sizes.y, sizes.w, secondSpin, boost2, rate2, kappas2, drift2, n2, r2, kerr2, m2, lapse2, parts2,
      byR2, byJ2);
    vec3 shift = vec3(0.0);
    vec3 hx = vec3(1.0, 0.0, 0.0);
    vec3 hy = vec3(0.0, 1.0, 0.0);
    vec3 hz = vec3(0.0, 0.0, 1.0);
    float excess1 = pairExcess(boost1, n1, m1, lapse1.x, parts1);
    float excess2 = pairExcess(boost2, n2, m2, lapse2.x, parts2);
    pairOwnField(boost1, kappas1.x, n1, m1, lapse1.x, parts1, 1.0, shift, hx, hy, hz);
    pairOwnField(boost2, kappas2.x, n2, m2, lapse2.x, parts2, 1.0, shift, hx, hy, hz);
    vec3 heldGrad1;
    vec3 heldGrad2;
    vec2 heldRates;
    vec2 held = vec2(pairHeldOf(boost1, rate1, kappas1, drift1, n1, r1, kerr1, m1, lapse1, parts1, byR1, byJ1, excess1, 1.0, heldGrad1, heldRates.x),
      pairHeldOf(boost2, rate2, kappas2, drift2, n2, r2, kerr2, m2, lapse2, parts2, byR2, byJ2, excess2, 1.0, heldGrad2, heldRates.y));
    vec3 gradient;
    float rate;
    float shared = lightShared(at, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstJerk, secondJerk, sizes, held, heldGrad1,
      heldGrad2, heldRates, apart, parting, gradient, rate);
    float lapseSq = (lapse1.x - excess1) * (lapse2.x - excess2) + shared;
    float time = carried > 0.0 && lapseSq < 0.0 && dot(shift, velocity) > 0.0 ? carried :
      pairRoot(lapseSq, shift, velocity, dot(velocity, hx * velocity.x + hy * velocity.y + hz * velocity.z), 1.0);
    vec4 U = vec4(time, velocity);
    vec4 q = vec4(-U.x * dot(velocity, gradient) - 0.5 * U.x * U.x * rate, 0.5 * U.x * U.x * gradient);
    // g U U = 0: as pairBoosted's, each hole's own eta(U, U) + H(U, U) less the other's H(U, U) and the product's
    float norm = (held.x * held.y + shared) * U.x * U.x;
    vec4 leans1;
    vec4 leans2;
    float on1;
    float on2;
    q += pairHoleSymbols(U, boost1, rate1, kappas1, drift1, n1, r1, kerr1, m1, lapse1, parts1, byR1, byJ1, norm, leans1, on1);
    q += pairHoleSymbols(U, boost2, rate2, kappas2, drift2, n2, r2, kerr2, m2, lapse2, parts2, byR2, byJ2, norm, leans2, on2);
    q -= leans1 * on2 + leans2 * on1;
    // pairSolve's h^-1 on the shift and on Q, by the cross products and the determinant's inverse once
    vec3 cx = cross(hy, hz);
    vec3 cy = cross(hz, hx);
    vec3 cz = cross(hx, hy);
    float inDet = 1.0 / dot(hx, cx);
    vec3 b = (cx * shift.x + cy * shift.y + cz * shift.z) * inDet;
    carriedRate = (q.x - dot(b, q.yzw)) / max(lapseSq + dot(b, shift), 0.000001);
    pull = -(cx * q.y + cy * q.z + cz * q.w) * inDet - b * carriedRate;
    return time;
  }

  // Light's acceleration by its affine parameter between two holes, into "pull", and its clock, dt / dl, returned:
  // where a hole moves pairBoosted's in light's limit, c 1 and no rest; where neither does the static metric's
  // geodesic, pairPull's -h^-1 Q at c 1 with lightTime's dt / dl, and that dt / dl in place of pairPace. "at" where
  // the light stands and "velocity" its dx / dl; the holes as pairPull takes them
  float lightPull (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec4 sizes, out vec3 pull) {
    if (dot(firstSpeed, firstSpeed) + dot(secondSpeed, secondSpeed) + dot(firstFall, firstFall) + dot(secondFall, secondFall) > 0.0) {
      float unused;
      return lightBoosted(at, velocity, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstJerk, secondJerk, vec3(0.0), vec3(0.0), sizes,
        first - second, secondSpeed - firstSpeed, 0.0, pull, unused);
    }
    vec3 d1 = at - first;
    vec3 d2 = at - second;
    vec3 n1 = d1 / max(length(d1), 0.000001);
    vec3 n2 = d2 / max(length(d2), 0.000001);
    float r1 = max(length(d1), sizes.z);
    float r2 = max(length(d2), sizes.w);
    float a1 = sizes.x / (r1 - sizes.x);
    float a2 = sizes.y / (r2 - sizes.y);
    float f1 = 1.0 - sizes.x / r1;
    float f2 = 1.0 - sizes.y / r2;
    vec3 apart = first - second;
    float gap = max(length(apart), 0.000001);
    float shared = sizes.x * sizes.y / (2.0 * gap);
    float across = 0.5 * sizes.x * sizes.y;
    float k = dot(n1, n2);
    float inverseSq = 1.0 / (r1 * r1) + 1.0 / (r2 * r2);
    vec3 line = -apart / gap;
    // The lapse squared and its gradient where the light stands
    float lapseSq = f1 * f2 + shared * (1.0 / r1 + 1.0 / r2) - across * (k * inverseSq + dot(line, n1) / (r1 * r1) - dot(line, n2) / (r2 * r2));
    vec3 gradient = pairOwn(n1, n2, r1, sizes.x, f2, shared, across, k, inverseSq, line, -1.0) + pairOwn(n2, n1, r2, sizes.y, f1, shared, across, k, inverseSq,
      line, 1.0);
    float along1 = dot(n1, velocity);
    float along2 = dot(n2, velocity);
    float speedSq = dot(velocity, velocity);
    float time = lightTime(lapseSq, vec3(0.0), velocity, speedSq + a1 * along1 * along1 + a2 * along2 * along2);
    float still1;
    float still2;
    vec3 held = time * time * (0.5 * gradient) +
      pairHeld(n1, r1, sizes.x, a1, -a1 / (r1 - sizes.x), firstSpeed, velocity, speedSq, time, still1) +
      pairHeld(n2, r2, sizes.y, a2, -a2 / (r2 - sizes.y), secondSpeed, velocity, speedSq, time, still2);
    pull = -spaceSolve(held, n1, n2, a1, a2);
    return time;
  }

  // The same where a hole spins, "firstSpin" and "secondSpin" chi along each one's axis: pairBoosted's in light's
  // limit, each hole's own field Kerr's
  float lightSpun (vec3 at, vec3 velocity, vec3 first, vec3 second, vec3 firstSpeed, vec3 secondSpeed, vec3 firstFall, vec3 secondFall,
    vec3 firstJerk, vec3 secondJerk, vec3 firstSpin, vec3 secondSpin, vec4 sizes, out vec3 pull) {
    float unused;
    return lightBoosted(at, velocity, first, second, firstSpeed, secondSpeed, firstFall, secondFall, firstJerk, secondJerk, firstSpin, secondSpin, sizes,
      first - second, secondSpeed - firstSpeed, 0.0, pull, unused);
  }`

// The moving pair's light, its march's loop `most` times the card's steps at most: past 1 the march is handed its
// steps (the sheet table's pass where a hole outruns the light, F26), at 1 it takes the card's
const echoMovingGlsl = (most: number) => `${ECHO_MOVING_PULL_GLSL}

${echoMovingMarchGlsl(most)}`

// The pair's light up to its march: the pull, the holes where they stand, the moment each is heard at, which the
// march and the blast's light front (ECHO_FRONT) share
const ECHO_MOVING_PULL_GLSL = `${PAIR_LIGHT_GLSL}

${LIGHT_PULL_GLSL}

${PAIR_CLOCK_GLSL}

  // Whether light "off" from the pair's centre, heading outward from it ("outward", at least 0) and away from the
  // sheet's plane at the sine "away" of its slope, can no longer be turned back to the plane by holes of r_s summing
  // to "sizes" within "reach" of the centre, the faster running at "swift" of light (leavesPair's, LEAVES_REACH)
  bool echoLeavesPair (float off, float outward, float away, float reach, float swift, float sizes) {
    if (outward < 0.0 || away <= 0.0 || swift >= ${LEAVES_SWIFT.toFixed(2)} || off < ${LEAVES_REACH.toFixed(1)} * reach) return false;
    float room = off - 2.0 * reach;
    return away > ${(LEAVES_PULL * 0.5 * Math.PI).toFixed(6)} * (1.0 + swift) / (1.0 - swift) * sizes * off / (room * room);
  }

  // The pair "after" its own moment: the holes at "first" and "second" then turned about "centre" by "turned" (the
  // axis, and the rate in .w), sizes.xy their r_s and sizes.zw the nearest a distance from each is taken, its
  // horizon met, each one's spin chi along its axis; or, where its clock moves it as a circle would not, the holes
  // its clock lays (pair_clock.ts), the sizes.xy theirs before they merge. Each hole's place, velocity,
  // acceleration, that one's rate and spin, and their sizes and nearest distances into "held"
  void echoMovingHoles (float after, vec3 first, vec3 second, vec3 centre, vec4 sizes, vec4 turned, vec3 firstSpin, vec3 secondSpin,
    ${clockParams()}, out vec3 at1, out vec3 at2, out vec3 speed1, out vec3 speed2, out vec3 fall1, out vec3 fall2, out vec3 jerk1, out vec3 jerk2,
    out vec3 spin1, out vec3 spin2, out vec4 held) {
    if (${CLOCK_ON_GLSL()}) {
      vec2 masses;
      clockHoles(${clockArgs()}, centre, sizes.xy, after, at1, at2, speed1, speed2, fall1, fall2, jerk1, jerk2, spin1, spin2, masses);
      held = vec4(masses, ${HORIZON_MET * 0.5} * masses * (1.0 + sqrt(max(1.0 - vec2(dot(spin1, spin1), dot(spin2, spin2)), 0.0))));
      return;
    }
    vec3 apart = second - first;
    float whole = max(dot(apart, apart), 0.000001);
    at1 = pairHoleAt(first, vec3(0.0), apart, turned, dot(first - centre, apart) / whole, -after, speed1, fall1, jerk1);
    at2 = pairHoleAt(second, vec3(0.0), apart, turned, dot(second - centre, apart) / whole, -after, speed2, fall2, jerk2);
    spin1 = firstSpin;
    spin2 = secondSpin;
    held = sizes;
  }

  // How many times faster than the light's own pair-time, "paced" by its affine parameter, the moment a hole is heard
  // at runs along light at dx / dl = v (swingOf's): "share" of its retarded moment, "slope" that share's slope along
  // the distance times the delay, "from" the place from the hole where it stood then and "speed" its velocity then
  float echoSwing (float share, float slope, vec3 from, vec3 speed, vec3 v, float paced) {
    if (share <= 0.0) return 1.0;
    float inFar = 1.0 / max(length(from), 0.000001);
    float outward = dot(from, v) * inFar;
    float rate = (1.0 - share) * paced + share * (paced - outward) / max(1.0 - dot(from, speed) * inFar, 0.001) - slope * outward;
    return max(abs(rate) / max(abs(paced), 1.0e-12), 0.000001);
  }

  // How far by its affine parameter light "near" a hole that turns a radian in "turns" of the world's time, leaving it
  // at "rate", may step before it stands RETARDED_PAST of an edge's radius past the nearer edge of the hole's join it
  // heads for (edgeOf's); 1.0e30 where it heads for none
  float echoEdge (float near, float turns, float rate) {
    float most = 1.0e30;
    for (int k = 0; k < 2; k++) {
      float reach = (k == 0 ? ${RETARDED_FROM.toFixed(4)} : ${RETARDED_TO.toFixed(4)}) * turns;
      float off = near - reach;
      if (off * rate < 0.0) most = min(most, (abs(off) + ${RETARDED_PAST.toFixed(4)} * reach) / abs(rate));
    }
    return most;
  }

  // Light in the field of a pair that moves or spins (blast_echo_moving.ts): the pull on light at x moving at v
  // by its affine parameter, with it where "sense" is 1 and against it where it is -1, and its clock, dt / dl,
  // returned; -1 at a horizon. The pair stands "after" its own moment, as echoMovingHoles lays it. The pull and the
  // clock are light's own (lightPull, lightBoosted where a hole spins or is heard from its retarded moment); "near"
  // is the distance from each hole, "held" the holes' sizes and nearest distances, "run" how fast each runs and how
  // far it stands from the centre, and "turning" the least time either takes to turn its velocity by a radian,
  // |v| / |w|, over the swing of the moment it is heard at, the light "slow" times slower than the world's.
  // Past RETARDED_FROM of c / Omega from a hole the light hears it from its retarded moment (F25, hearAt's): Newton's
  // steps on the delay from the place's distance from the centre and a step on the hole's circle, a lay of the pair each,
  // then the pair laid at the moment taken, the hole carried on from there at its velocity then, its acceleration
  // and that one's rate faded by 1 - share^2, its spin then; the line between the two as they stood at the first
  // heard hole's moment; "edge", how far by its parameter the light may step before it stands RETARDED_PAST of an
  // edge's radius past the nearer edge of a turning hole's join it heads for (edgeOf's). Round a pair that moves or
  // spins the clock's rate by the light's parameter goes into "carriedRate", and where no root runs forward the clock
  // is "carried", the one the light carries (lightAt of the march's twin says why); round a still pair that does not
  // spin the rate is 0
  float echoMovingPull (vec3 x, vec3 v, float after, float sense, float slow, vec3 first, vec3 second, vec3 centre, vec4 sizes, vec4 turned,
    vec3 firstSpin, vec3 secondSpin, ${clockParams()}, float carried, out vec3 pull, out vec2 near, out vec4 held, out vec4 run, out float turning,
    out float edge, out float carriedRate) {
    pull = vec3(0.0);
    carriedRate = 0.0;
    vec3 at1;
    vec3 at2;
    vec3 speed1;
    vec3 speed2;
    vec3 fall1;
    vec3 fall2;
    vec3 jerk1;
    vec3 jerk2;
    vec3 spin1;
    vec3 spin2;
    echoMovingHoles(after, first, second, centre, sizes, turned, firstSpin, secondSpin, ${clockArgs()}, at1, at2, speed1, speed2, fall1, fall2, jerk1, jerk2,
      spin1, spin2, held);
    near = vec2(length(x - at1), length(x - at2));
    run = vec4(length(speed1), length(speed2), length(at1 - centre), length(at2 - centre));
    float fell1 = dot(fall1, fall1);
    float fell2 = dot(fall2, fall2);
    vec2 turns = vec2(run.x > 0.0 && fell1 > 0.0 ? run.x * inversesqrt(fell1) : 1.0e30,
      held.y > 0.0 && run.y > 0.0 && fell2 > 0.0 ? run.y * inversesqrt(fell2) : 1.0e30);
    // Each hole's lever past ECHO_MOVING_SWEEP of its circle (echoLever)
    vec2 lever = max(near / max(${ECHO_MOVING_SWEEP.toFixed(1)} * run.zw, vec2(0.000001)), vec2(1.0));
    turning = min(turns.x * lever.x, turns.y * lever.y);
    edge = 1.0e30;
    if (near.x <= held.z || near.y <= held.w) return -1.0;
    // Each hole's share of its retarded moment, by its turn's rate times its distance
    vec2 reached = clamp((near / turns - ${RETARDED_FROM.toFixed(4)}) * ${(1 / (RETARDED_TO - RETARDED_FROM)).toFixed(4)}, 0.0, 1.0);
    vec2 share = reached * reached * (3.0 - 2.0 * reached);
    vec3 apart = at1 - at2;
    vec3 parting = speed2 - speed1;
    vec3 from1 = x - at1;
    vec3 from2 = x - at2;
    vec3 then1 = speed1;
    vec3 then2 = speed2;
    // The rate the light leaves each hole at where it stands, and the hole's run along the line between them, for "edge"
    vec2 leaving = vec2(dot(from1, v), dot(from2, v)) / near;
    vec2 trailing = vec2(dot(from1, speed1), dot(from2, speed2)) / near;
    // Newton's start, the place's distance from the centre, then a step of Newton's on each hole's circle as it
    // turns now, its place from the centre turned back by the delay over turns, no lay
    float centred = length(x - centre);
    vec2 cosine = cos(centred / turns);
    vec2 sine = sin(centred / turns);
    vec3 back1 = x - centre - ((at1 - centre) * cosine.x - speed1 * (turns.x * sine.x));
    vec3 back2 = x - centre - ((at2 - centre) * cosine.y - speed2 * (turns.y * sine.y));
    vec2 circled = vec2(length(back1), length(back2));
    vec2 circling = vec2(dot(back1, speed1 * cosine.x + (at1 - centre) * (sine.x / turns.x)), dot(back2, speed2 * cosine.y + (at2 - centre) * (sine.y / turns.y)));
    vec2 delay = centred - (centred - circled) / max(1.0 - circling / max(circled, vec2(0.000001)), vec2(0.001));
    bool heard = share.x + share.y > 0.0;
    if (heard) {
      // The line at the main hole's moment, joined over its join to the second's (hearAt's)
      vec3 apartMain = apart;
      vec3 partingMain = parting;
      vec3 apartSecond = apart;
      vec3 partingSecond = parting;
      for (int k = 0; k < ${2 * RETARDED_ROUNDS}; k++) {
        bool other = k >= ${RETARDED_ROUNDS};
        float part = other ? share.y : share.x;
        if (part <= 0.0) continue;
        bool last = k == ${RETARDED_ROUNDS - 1} || k == ${2 * RETARDED_ROUNDS - 1};
        float wait = other ? delay.y : delay.x;
        vec3 q1;
        vec3 q2;
        vec3 u1;
        vec3 u2;
        vec3 w1;
        vec3 w2;
        vec3 z1;
        vec3 z2;
        vec3 c1;
        vec3 c2;
        vec4 lay;
        echoMovingHoles(after - (last ? part * wait : wait), first, second, centre, sizes, turned, firstSpin, secondSpin, ${clockArgs()}, q1, q2, u1, u2, w1,
          w2, z1, z2, c1, c2, lay);
        vec3 place = other ? q2 : q1;
        vec3 speed = other ? u2 : u1;
        vec3 off = x - place;
        if (!last) {
          float there = length(off);
          wait -= (wait - there) / max(1.0 - dot(off, speed) / max(there, 0.000001), 0.001);
          delay = other ? vec2(delay.x, wait) : vec2(wait, delay.y);
          continue;
        }
        float kept = 1.0 - part * part;
        if (other) {
          apartSecond = q1 - q2;
          partingSecond = u2 - u1;
          from2 = off;
          then2 = u2;
          at2 = q2 + (part * wait) * u2;
          speed2 = u2;
          fall2 = kept * w2;
          jerk2 = kept * z2;
          spin2 = c2;
        } else {
          apartMain = q1 - q2;
          partingMain = u2 - u1;
          from1 = off;
          then1 = u1;
          at1 = q1 + (part * wait) * u1;
          speed1 = u1;
          fall1 = kept * w1;
          jerk1 = kept * z1;
          spin1 = c1;
        }
      }
      apart = mix(apartSecond, apartMain, share.x);
      parting = mix(partingSecond, partingMain, share.x);
    }
    float ticking;
    if (heard || dot(spin1, spin1) + dot(spin2, spin2) + dot(speed1, speed1) + dot(speed2, speed2) + dot(fall1, fall1) + dot(fall2, fall2) > 0.0) {
      ticking = lightBoosted(x, sense * v, at1, at2, speed1, speed2, fall1, fall2, jerk1, jerk2, spin1, spin2, held, apart, parting, carried, pull,
        carriedRate);
      carriedRate *= sense;
    } else {
      ticking = lightPull(x, sense * v, at1, at2, speed1, speed2, fall1, fall2, jerk1, jerk2, held, pull);
    }
    if (heard) {
      // The moment heard runs along the light at its swing (echoSwing): the share's slope times the delay
      vec2 slope = 6.0 * reached * (1.0 - reached) * ${(1 / (RETARDED_TO - RETARDED_FROM)).toFixed(4)} / turns * delay;
      float paced = sense * slow * ticking;
      turning = min(turns.x * lever.x / echoSwing(share.x, slope.x, from1, then1, v, paced), turns.y * lever.y / echoSwing(share.y, slope.y, from2, then2, v, paced));
    }
    vec2 rate = leaving - (sense * slow * ticking) * trailing;
    if (turns.x < 1.0e29) edge = min(edge, echoEdge(near.x, turns.x, rate.x));
    if (turns.y < 1.0e29) edge = min(edge, echoEdge(near.y, turns.y, rate.y));
    return ticking;
  }`

// The march of the pair's light, its loop `most` times the card's steps at most
const echoMovingMarchGlsl = (most: number) => `  // Light followed from x0 moving at v0 through that pair, which stands t0 after its moment as the light sets
  // out and turns on "slow" times as far as the light's own time runs, until it crosses the plane dot(x, way) =
  // level from below, or, with way 0, the sphere |x| = level round the origin outward: 1 where it does, with its
  // place, its velocity, its light-time and light's clock there; -1 or -2 where the first hole or the second
  // takes it, or it is lost within 1.5 r_s of one, or, toward the sphere, its heading has turned past half a
  // turn; 0 where it is lost elsewhere. The still pair's march (echoMarch) with the pair's time one more number
  // a step carries, each of its four stages laying the pair where it stands then; the stages are rounds of one
  // loop, so the pull is written out once. A step near a hole that outruns the light is held to the hole's speed,
  // where the hole stands as the step starts; a hole that is none, the second once the two are one, holds none.
  // A step's pair-time is held to its share of a radian's turn of each hole as the light hears it (ECHO_MOVING_TURN,
  // over echoSwing's swing), crosses no edge of a hole's join (RETARDED_PAST) and stops short of the
  // merger, clockY.w, until it stands at it, as movingMarch's
  float echoMovingMarch (vec3 x0, vec3 v0, float t0, float sense, vec3 way, float level, float share, ${most > 1 ? 'float steps, ' : ''}vec3 first, vec3 second, vec3 centre,
    vec4 sizes, vec4 turned, float slow, vec3 firstSpin, vec3 secondSpin, ${clockParams()}, out vec3 place, out vec3 heading, out float time,
    out float clock) {
    place = x0;
    heading = v0;
    time = 0.0;
    clock = 0.0;
    bool round = dot(way, way) == 0.0;
    vec4 held = sizes;
    vec4 run = vec4(0.0);
    vec3 at = x0;
    vec3 going = v0;
    vec3 stageAt = x0;
    vec3 stageGoing = v0;
    vec3 sumAt = vec3(0.0);
    vec3 sumGoing = vec3(0.0);
    float t = t0;
    float stageTime = t0;
    float bent = 0.0;
    float close1 = 1.0e30;
    float close2 = 1.0e30;
    float gap = (round ? length(at) : dot(at, way)) - level;
    float h = 0.0;
    // Light's clock where the step starts, and the mean of its two middle stages'; the clock it carries where the
    // step starts and where a stage stands, and the sum of its rates (movingMarch's)
    float begun = 0.0;
    float middle = 0.0;
    float carried = 0.0;
    float stageCarried = 0.0;
    float sumCarried = 0.0;
    vec2 near = vec2(0.0);
    float turning = 1.0e30;
    int stage = 0;
    for (int i = 0; i < ${4 * ECHO_MOVING_STEPS * most}; i++) {
${most > 1 ? '      if (float(i) >= 4.0 * steps) break;\n' : ''}      vec3 pull;
      float edge;
      float carriedRate;
      float ticking = echoMovingPull(stageAt, stageGoing, stageTime, sense, slow, first, second, centre, sizes, turned, firstSpin, secondSpin, ${clockArgs()},
        stageCarried, pull, near, held, run, turning, edge, carriedRate);
      close1 = min(close1, near.x / held.x);
      close2 = held.y > 0.0 ? min(close2, near.y / held.y) : close2;
      if (ticking < 0.0) {
        place = at;
        heading = going;
        return close1 < close2 ? -1.0 : -2.0;
      }
      if (stage == 0) {
        float speed = length(going);
        if (!round && gap < 0.0) {
          // Light headed off the plane past what the pair can bend it back by is lost there, as the loop's end
          // hands it back
          vec3 off = at - centre;
          bool second = held.y > 0.0;
          if (echoLeavesPair(length(off), dot(off, going), -dot(going, way) / speed, max(run.z, second ? run.w : 0.0),
            slow * max(run.x, second ? run.y : 0.0), held.x + max(held.y, 0.0))) {
            place = at;
            heading = going;
            return 0.0;
          }
        }
        vec2 swift = max(vec2(1.0), slow * run.xy);
        h = share * min(echoStride(near.x, held.z / ${HORIZON_MET}) / (near.x < ${ECHO_MOVING_SWEEP.toFixed(1)} * run.z ? swift.x : 1.0),
          held.y > 0.0 ? echoStride(near.y, held.w / ${HORIZON_MET}) / (near.y < ${ECHO_MOVING_SWEEP.toFixed(1)} * run.w ? swift.y : 1.0) : 1.0e30) / speed;
        float paced = max(slow * ticking, 0.000001);
        h = min(h, ${(ECHO_MOVING_TURN / ECHO_PAIR_STEP).toFixed(6)} * share * turning / paced);
        h = min(h, edge);
        float ahead = sense * (clockY.w - t);
        if (ahead > 0.0) h = min(h, (ahead > ${MERGER_NEAR.toFixed(4)} ? ${MERGER_APPROACH.toFixed(2)} * ahead : ${(2 * MERGER_NEAR).toFixed(4)}) / paced);
        float outward = length(at);
        float rate = round ? (outward > 0.0 ? dot(at, going) / outward : speed) : dot(going, way);
        if (rate > 0.0 && gap < 0.0) h = min(h, (-gap + 0.5 * share * min(near.x, near.y)) / rate);
        begun = ticking;
        sumAt = going;
        sumGoing = pull;
        stageAt = at + 0.5 * h * going;
        stageGoing = going + 0.5 * h * pull;
        stageTime = t + sense * slow * 0.5 * h * ticking;
        carried = ticking;
        sumCarried = carriedRate;
        stageCarried = carried + 0.5 * h * carriedRate;
      } else if (stage < 3) {
        float reach = stage == 1 ? 0.5 * h : h;
        middle = stage == 1 ? 0.5 * ticking : middle + 0.5 * ticking;
        sumAt += 2.0 * stageGoing;
        sumGoing += 2.0 * pull;
        stageAt = at + reach * stageGoing;
        stageGoing = going + reach * pull;
        stageTime = t + sense * slow * reach * ticking;
        sumCarried += 2.0 * carriedRate;
        stageCarried = carried + reach * carriedRate;
      } else {
        vec3 nextAt = at + h / 6.0 * (sumAt + stageGoing);
        vec3 nextGoing = going + h / 6.0 * (sumGoing + pull);
        float next = (round ? length(nextAt) : dot(nextAt, way)) - level;
        if (round) {
          // How far the heading has turned, whichever way
          bent += atan(length(cross(going, nextGoing)), dot(going, nextGoing));
          if (bent > ${Math.PI}) {
            place = nextAt;
            heading = nextGoing;
            return close1 < close2 ? -1.0 : -2.0;
          }
        }
        if (next >= 0.0) {
          float cut = -gap / (next - gap);
          float lo = 0.0;
          float gapLo = gap;
          float hi = 1.0;
          float gapHi = next;
          for (int k = 0; k < 2; k++) {
            vec3 on = echoCurve(at, going, nextAt, nextGoing, h, cut);
            float crossed = (round ? length(on) : dot(on, way)) - level;
            if (crossed < 0.0) {
              lo = cut;
              gapLo = crossed;
            } else {
              hi = cut;
              gapHi = crossed;
            }
            cut = lo + (hi - lo) * -gapLo / (gapHi - gapLo);
          }
          place = echoCurve(at, going, nextAt, nextGoing, h, cut);
          heading = mix(going, nextGoing, cut);
          time += h * cut * (begun + cut * (-1.5 * begun + 2.0 * middle - 0.5 * ticking) + cut * cut * (2.0 * begun - 4.0 * middle + 2.0 * ticking) / 3.0);
          clock = begun + cut * (-3.0 * begun + 4.0 * middle - ticking) + cut * cut * (2.0 * begun - 4.0 * middle + 2.0 * ticking);
          return 1.0;
        }
        float ran = h * (begun + 4.0 * middle + ticking) / 6.0;
        time += ran;
        t += sense * slow * ran;
        stageCarried = carried + h / 6.0 * (sumCarried + carriedRate);
        at = nextAt;
        going = nextGoing;
        stageAt = nextAt;
        stageGoing = nextGoing;
        gap = next;
        stageTime = t;
      }
      stage = stage == 3 ? 0 : stage + 1;
    }
    place = at;
    heading = going;
    return near.x < 1.5 * held.x || near.y < 1.5 * held.y ? (close1 < close2 ? -1.0 : -2.0) : 0.0;
  }`

export const ECHO_MOVING_GLSL = echoMovingGlsl(1)

// The sheet table's search, and where a hole outruns the light (`outrun`, F26) the sky's before it, every march
// taking the card's steps times the outrun, ECHO_OUTRUN_MOST times at most
const echoMovingLegGlsl = (outrun: boolean) => `  // The half angle of the cone a still hole alone takes of light sent from "far" from it, its r_s "size": its
  // photon sphere's rays as the sender sees them, a right angle from within the photon sphere
  float echoMovingCone (float size, float far) {
    float u = size / far;
    return u < ${1 / PHOTON_SPHERE} ? asin(min(${CRITICAL_IMPACT} * u * sqrt(1.0 - u), 1.0)) : ${0.5 * Math.PI};
  }

  // The frame the shots to the place "to" are aimed in: x along "pole", y toward the place's side of it, z
  // their cross, the blast, the pair's centre "centre", at the origin; how far off x the place stands, an angle.
  // The shots march in the pair's own frame, a launch turned out of this one and where it lands turned back, so
  // the march reads the pair as it is handed (F37: the pair turned into this frame, some forty numbers, stood
  // live through every shot's march, the sheet table's program at 125 temporaries); and z, the place's two
  // numbers along x and y, are worked out again each shot from x, y and that angle (F31, below)
  float echoMovingAim (vec3 to, vec3 pole, vec3 centre, out vec3 ex, out vec3 ey) {
    vec3 rel = to - centre;
    float dist = length(rel);
    ex = pole;
    float px = dot(rel, ex);
    ey = rel - px * ex;
    float py = length(ey);
    if (py <= 0.000000001 * dist) {
      // The place on the axis: any side of it
      bool wide = abs(ex.x) < 0.9;
      ey = (wide ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0)) - (wide ? ex.x : ex.y) * ex;
      ey /= length(ey);
      py = 0.0;
    } else {
      ey /= py;
    }
    return atan(py, px);
  }

${outrun ? OUTRUN_SKY_GLSL : ''}  // The blast's light from the pair's centre to the place "to", through the pair as it turns on from the moment
  // it is handed at, the blast's: how much later it gets there than its distance at c, or ECHO_NONE where none
  // gets there (movingLeg of blast_echo_moving.ts says how it is aimed: straight where no hole stands before the
  // place, both of the launch's angles found together; round a hole that does, in planes through the direction
  // in which the light meets it, from either side, the first light taken). One loop, a shot a round, so the march
  // is written out once.
  //
  // What the search carries from shot to shot stands live through each shot's march: a flag is a number past its
  // range (a shot not yet landed, an angle below 0, a miss of ECHO_MOVING_UNLIT), the straight search and the
  // planes' share no number, and what a shot can work out again from those carried is worked out again (F31,
  // 12.12.2026: the components live into the march's loop 199 -> 179, at the most 382 -> 362, master's 171 and
  // 354; the bench read it within the scatter, 3.94 against 4.05 ms a frame of traces round Size 0.7 turning)
  float echoMovingLeg (vec3 to, vec3 first, vec3 second, vec3 centre, vec4 sizes, vec4 turned, float slow, vec3 firstSpin, vec3 secondSpin,
    ${clockParams()}) {
    vec3 rel = to - centre;
    float dist = length(rel);
    if (dist <= 0.0) return 0.0;
    // Where the blast's light meets each hole: its direction once the pair has moved for as long as light takes
    // over the hole's distance (the two as they last stood where they merge before)
    float far1 = max(length(first - centre), 0.000000001);
    float far2 = max(length(second - centre), 0.000000001);
    float merger = clockY.w < 1.0e29 ? ${MERGER_SHY} * clockY.w : 1.0e30;
    vec3 at1;
    vec3 at2;
    vec3 speed1;
    vec3 speed2;
    vec3 fall1;
    vec3 fall2;
    vec3 jerk1;
    vec3 jerk2;
    vec3 spin1;
    vec3 spin2;
    vec4 held;
    vec3 pole1 = vec3(1.0, 0.0, 0.0);
    vec3 pole2 = vec3(1.0, 0.0, 0.0);
    // A loop of two, so the pair is laid out once in the text
    for (int k = 0; k < 2; k++) {
      echoMovingHoles(min(slow * (k == 0 ? far1 : far2), merger), first, second, centre, sizes, turned, firstSpin, secondSpin, ${clockArgs()}, at1, at2, speed1,
        speed2, fall1, fall2, jerk1, jerk2, spin1, spin2, held);
      // A unit direction, the hole brought in where the pair closes (meetAt's)
      if (k == 0) pole1 = (at1 - centre) / max(length(at1 - centre), 0.000000001);
      else pole2 = (at2 - centre) / max(length(at2 - centre), 0.000000001);
    }
${outrun ? `    // How far the fastest hole outruns the light (outrunOf), as the pair stands where the light meets the second hole,
    // and the steps a march may take
    float outrun = slow * max(length(speed1), held.y > 0.0 ? length(speed2) : 0.0);
    float steps = ${ECHO_MOVING_STEPS.toFixed(1)} * clamp(outrun, 1.0, ${ECHO_OUTRUN_MOST.toFixed(1)});
` : ''}    float cone1 = echoMovingCone(sizes.x, far1);
    float cone2 = echoMovingCone(sizes.y, far2);
    // The hole the place stands behind, farther from the blast than the hole and within its cone: 2 the second,
    // 1 the main one, 0 neither, where the place is aimed at straight
    float from1 = acos(clamp(dot(rel, pole1) / dist, -1.0, 1.0));
    float from2 = acos(clamp(dot(rel, pole2) / dist, -1.0, 1.0));
    float behind = dist > far2 && from2 < cone2 + ${ECHO_MOVING_CLEAR} ? 2.0 : dist > far1 && from1 < cone1 + ${ECHO_MOVING_CLEAR} ? 1.0 : 0.0;
    vec3 ex;
    vec3 ey;
    // How far off the frame's axis the place stands
    float stands = echoMovingAim(to, behind == 1.0 ? pole1 : pole2, centre, ex, ey);
${outrun ? `    // The light over the whole sky where a hole outruns it
    float sky = outrun > 1.0 ? echoOutrunSky(ex, ey, stands, dist, steps, first, second, centre, sizes, turned, slow, firstSpin, secondSpin, ${clockArgs()}) :
      ${ECHO_NONE.toFixed(1)};
` : ''}    // Straight at a place no hole stands before: both of the launch's angles together, the last shot that
    // landed (its two angles and its miss; none while "shrink", the share of a step taken, is 0), and the slopes
    // of the miss by the angles. Round a hole, in a plane through the hole's direction turned "turn" round it from
    // the place's: the launch's angle "polar" from that direction, bracketed between "lo" and "hi" (their misses,
    // ECHO_MOVING_UNLIT where the end took no light, and the end kept last), the shots this plane has taken (below
    // 0 till its bracket is laid). The straight search's angles, misses and slopes are the planes' bracket and
    // the bend and last landing below, which the bracket lays afresh
    float polar = 0.0;
    float lo = 0.0;
    float hi = 0.0;
    float missLo = 0.0;
    float missHi = 0.0;
    float side = 0.0;
    float taken = -1.0;
    float offByA = 1.0;
    float offByB = 0.0;
    float outByA = 0.0;
    float outByB = 1.0;
    float shrink = 0.0;
    // How the landing's angle in a plane moves with the launch's, from two shots of a bracket, kept from plane to
    // plane (1 till two have landed); the bracket's last shot that landed (below 0: none); and the shot that
    // landed nearest the place's angle in it (below 0: none), its misses in the plane and out of it, and how late
    // its light, or the straight search's. The turn is found by the secant on the miss out of the plane: the
    // rounds taken, the last plane's turn and miss, and the angle the next plane's bracket starts at (below 0: its
    // own start)
    float bend = 1.0;
    float landedA = -1.0;
    float landedOff = 0.0;
    float bestA = -1.0;
    float bestOff = 0.0;
    float bestOut = 0.0;
    float bestLate = 0.0;
    float turn = 0.0;
    float rounds = 0.0;
    float lastTurn = 0.0;
    float lastOut = 0.0;
    float fromA = -1.0;
    // Which search: 0 from the place's side, 1 from the other, 2 from opposite the light both found, 3 and 4
    // from square to the place's side where neither found any; the light the first two found, the plane the
    // first found it in, and the first light of all
    float search = 0.0;
    float nearLate = ${ECHO_NONE.toFixed(1)};
    float nearTurn = 0.0;
    float otherLate = ${ECHO_NONE.toFixed(1)};
    float earliest = ${outrun ? 'sky' : ECHO_NONE.toFixed(1)};
    for (int i = 0; i < ${ECHO_MOVING_SHOTS}; i++) {
      float a = 0.0;
      float b = 0.0;
      float cosTurn = cos(turn);
      float sinTurn = sin(turn);
      // The place along the frame's axis and off it
      vec2 aimed = dist * vec2(cos(stands), sin(stands));
      // The place's angle from the hole's direction in the plane
      float within = atan(aimed.y * cosTurn, aimed.x);
      if (behind == 0.0) {
        if (shrink > 0.0) {
          float det = offByA * outByB - offByB * outByA;
          if (abs(det) < 0.000001) {
            offByA = 1.0;
            offByB = 0.0;
            outByA = 0.0;
            outByB = 1.0;
            det = 1.0;
          }
          float moreA = -(outByB * landedOff - offByB * bestOff) / det;
          float moreB = -(offByA * bestOff - outByA * landedOff) / det;
          float reach = sqrt(moreA * moreA + moreB * moreB);
          if (reach > ${ECHO_MOVING_REACH}) {
            moreA *= ${ECHO_MOVING_REACH} / reach;
            moreB *= ${ECHO_MOVING_REACH} / reach;
          }
          a = lo + shrink * moreA;
          b = hi + shrink * moreB;
        }
      } else if (taken < 0.0) {
        // The bracket: from the hole's direction to the other hole's cone; the first shot where the last plane's
        // light was found, or ECHO_MOVING_CLEAR outside the cone or the place's angle
        float cone = behind == 2.0 ? cone2 : cone1;
        lo = 0.0;
        hi = ${Math.PI} - (behind == 2.0 ? cone1 : cone2);
        polar = fromA >= 0.0 ? fromA : min(max(within, cone) + ${ECHO_MOVING_CLEAR}, 0.5 * (cone + hi));
        missLo = ${ECHO_MOVING_UNLIT.toExponential(1)};
        missHi = ${ECHO_MOVING_UNLIT.toExponential(1)};
        side = 0.0;
        taken = 0.0;
        landedA = -1.0;
        bestA = -1.0;
      }
      // The launch: straight at the place moved a and b across, or at the bracket's angle in the plane
      vec3 launch = behind == 0.0 ? vec3(cos(stands) - a * sin(stands), sin(stands) + a * cos(stands), b) :
        vec3(cos(polar), sin(polar) * cosTurn, sin(polar) * sinTurn);
      vec3 ez = cross(ex, ey);
      vec3 landed;
      vec3 heading;
      float time;
      float ticking;
      // Marched in the pair's frame from the blast, and landed turned back into the aim's
      float state = echoMovingMarch(vec3(0.0), launch.x * ex + launch.y * ey + launch.z * ez, 0.0, 1.0, vec3(0.0), dist, ${ECHO_LEG_STEP.toFixed(2)},${outrun ? ' steps,' : ''}
        first - centre, second - centre, vec3(0.0), sizes, turned, slow, firstSpin, secondSpin, ${clockArgs()}, landed, heading, time, ticking);
      ez = cross(ex, ey);
      landed = vec3(dot(landed, ex), dot(landed, ey), dot(landed, ez));
      heading = vec3(dot(heading, ex), dot(heading, ey), dot(heading, ez));
      // Its miss as angles, along the place's polar angle and out of its plane, and whole (2 where it landed
      // past a right angle from the place); and how late its light, its time carried on to the place along the
      // ray by light's clock where it landed
      vec3 q = landed / dist;
      vec2 t = aimed / dist;
      float off = q.y * t.x - q.x * t.y;
      float lift = q.z;
      float miss = dot(q.xy, t) > 0.0 ? length(vec3(q.xy - t, q.z)) : 2.0;
      float along = (dot(heading.xy, aimed - landed.xy) - heading.z * landed.z) / dot(heading, heading);
      float lateNow = max(time + ticking * along - dist, 0.0);
      if (behind == 0.0) {
        bool lands = state > 0.0 && miss < 2.0;
        if (shrink == 0.0) {
          if (!lands) {
            // A hole stands before the place after all: the one that took the shot, or the nearer
            behind = state == -1.0 ? 1.0 : state == -2.0 ? 2.0 : from2 < from1 ? 2.0 : 1.0;
            stands = echoMovingAim(to, behind == 1.0 ? pole1 : pole2, centre, ex, ey);
            continue;
          }
        } else {
          if (lands) {
            // The slopes, moved by what this shot found that they did not say (Broyden's), the shot kept or not
            float movedA = a - lo;
            float movedB = b - hi;
            float span = movedA * movedA + movedB * movedB;
            float moreOff = (off - landedOff - offByA * movedA - offByB * movedB) / span;
            float moreOut = (lift - bestOff - outByA * movedA - outByB * movedB) / span;
            offByA += moreOff * movedA;
            offByB += moreOff * movedB;
            outByA += moreOut * movedA;
            outByB += moreOut * movedB;
          }
          // A shot that misses by half as much again as the last kept is not kept, and the step is halved
          if (!lands || off * off + lift * lift > 2.25 * (landedOff * landedOff + bestOff * bestOff)) {
            shrink *= 0.5;
            if (shrink < ${ECHO_MOVING_STALL}) {
              // Stalled: light that gets there bends round a hole, sought round the nearer
              behind = from2 < from1 ? 2.0 : 1.0;
              stands = echoMovingAim(to, behind == 1.0 ? pole1 : pole2, centre, ex, ey);
              bend = 1.0;
            }
            continue;
          }
        }
        shrink = 1.0;
        lo = a;
        hi = b;
        landedOff = off;
        bestOff = lift;
        bestLate = lateNow;
        if (abs(off) < ${ECHO_LEG_AIM} && abs(lift) < ${ECHO_LEG_AIM}) break;
        continue;
      }
      taken += 1.0;
      // Where it landed: its angle from the hole's direction in the plane, counted on through that direction to
      // the far side and through the opposite one past half a turn, past the place's; and how far out of the
      // plane past the place
      bool finite = state > 0.0;
      float landing = atan(q.y * cosTurn + q.z * sinTurn, q.x);
      float past = finite ? landing + (landing < polar - ${Math.PI} ? ${2 * Math.PI} : 0.0) - within : 0.0;
      // 1: the plane's light found; -1: none sooner than the light in hand; -2: none found in it
      float ended = 0.0;
      if (finite) {
        if (landedA >= 0.0 && polar != landedA && (past - landedOff) / (polar - landedA) > 0.2) bend = (past - landedOff) / (polar - landedA);
        landedA = polar;
        landedOff = past;
        if (bestA < 0.0 || abs(past) < abs(bestOff)) {
          bestA = polar;
          bestOff = past;
          bestOut = q.z * cosTurn - q.y * sinTurn + t.y * sinTurn;
          bestLate = lateNow;
        }
        if (abs(past) < ${ECHO_LEG_AIM} && miss < 2.0) ended = 1.0;
        // Light bent less than the place asks that gets as far as the place's distance no sooner than the light
        // in hand got to the place: this plane's light is later
        else if (past > 0.0 && earliest >= 0.0 && time - dist >= earliest) ended = -1.0;
      }
      if (ended == 0.0) {
        // The bracket (echoLeg's): its far end where the light landed past the place or the other hole took it
        bool both = finite && abs(missLo) < ${ECHO_MOVING_LIT.toExponential(1)} && abs(missHi) < ${ECHO_MOVING_LIT.toExponential(1)};
        if (finite ? past > 0.0 : state < 0.0 && state != -behind) {
          if (side > 0.0) {
            float keep = both ? 1.0 - past / missHi : 0.5;
            missLo *= keep > 0.0 ? keep : 0.5;
          }
          hi = polar;
          missHi = finite ? past : ${ECHO_MOVING_UNLIT.toExponential(1)};
          side = 1.0;
        } else {
          if (side < 0.0) {
            float keep = both ? 1.0 - past / missLo : 0.5;
            missHi *= keep > 0.0 ? keep : 0.5;
          }
          lo = polar;
          missLo = finite ? past : ${ECHO_MOVING_UNLIT.toExponential(1)};
          side = -1.0;
        }
        if (abs(missLo) < ${ECHO_MOVING_LIT.toExponential(1)} && abs(missHi) < ${ECHO_MOVING_LIT.toExponential(1)} && missHi != missLo) {
          polar = lo + (hi - lo) * -missLo / (missHi - missLo);
        } else {
          // One end's light landed: as far on as its miss over the bend says, no farther than half way to the other end
          float midway = 0.5 * (lo + hi);
          float next = polar - past / bend;
          polar = finite && next > lo && next < hi && (past > 0.0 ? next > midway : next < midway) ? next : midway;
        }
        if (taken < ${ECHO_MOVING_BRACKET.toFixed(1)}) continue;
        ended = bestA >= 0.0 && abs(bestOff) < ${ECHO_MOVING_LOOSE * ECHO_LEG_AIM} ? 1.0 : -2.0;
      }
      taken = -1.0;
      // The plane's light ended: the place's own where it lands within the miss out of the plane too, or within
      // ECHO_MOVING_LOOSE of it once the rounds are spent; else the next plane's turn by the secant, the first
      // ECHO_MOVING_PROBE on, no step past ECHO_MOVING_SWING
      bool found = false;
      bool done = ended < 0.0;
      if (ended < -1.0 && rounds > 0.0 && rounds + 1.0 < ${ECHO_MOVING_ROUNDS.toFixed(1)}) {
        // A plane past the last whose bracket found no light: the first turn the other way, else half way back
        turn = rounds == 1.0 ? lastTurn - ${ECHO_MOVING_PROBE} : 0.5 * (lastTurn + turn);
        rounds += 1.0;
        done = false;
      } else if (ended > 0.0) {
        if (abs(bestOut) < ${ECHO_LEG_AIM}) {
          found = true;
        } else if (rounds + 1.0 >= ${ECHO_MOVING_ROUNDS.toFixed(1)}) {
          found = abs(bestOut) < ${ECHO_MOVING_LOOSE * ECHO_LEG_AIM};
          done = true;
        } else {
          float slope = (bestOut - lastOut) / (turn - lastTurn);
          float move = rounds == 0.0 ? ${ECHO_MOVING_PROBE} : -bestOut / slope;
          if (!(abs(move) < 1.0e30)) done = true;
          move = clamp(move, -${ECHO_MOVING_SWING}, ${ECHO_MOVING_SWING});
          lastTurn = turn;
          lastOut = bestOut;
          turn += move;
          fromA = bestA;
          rounds += 1.0;
        }
      }
      if (found) {
        done = true;
        if (earliest < 0.0 || bestLate < earliest) earliest = bestLate;
        if (search == 0.0) {
          nearLate = bestLate;
          nearTurn = turn;
        } else if (search == 1.0) {
          otherLate = bestLate;
        }
      }
      // The place's side takes half the shots at most, so the other's is sought
      if (search == 0.0 && i + 1 >= ${ECHO_MOVING_SHOTS >> 1}) done = true;
      if (!done) continue;
      // The next search, or none, its bracket started where this one's light was found (a search ends on the
      // shot that finds its light)
      rounds = 0.0;
      fromA = found ? bestA : -1.0;
      if (search == 0.0) {
        // The other side's light comes first only for a place near the hole's direction (movingLeg's)
        if (nearLate >= 0.0 && stands >= ${ECHO_MOVING_SIDE.toFixed(4)} * (behind == 2.0 ? cone2 : cone1)) break;
        search = 1.0;
        turn = ${Math.PI};
      } else if (search == 1.0) {
        if (nearLate >= 0.0 && (otherLate < 0.0 || abs(nearLate - otherLate) < ${ECHO_MOVING_SAME})) {
          // The other side found no light, or the place's side's: from opposite that
          search = 2.0;
          turn = nearTurn + ${Math.PI};
        } else if (nearLate < 0.0 && otherLate < 0.0) {
          // Neither found any: from square to the place's side, either way
          search = 3.0;
          turn = ${0.5 * Math.PI};
        } else {
          break;
        }
      } else if (search == 3.0) {
        search = 4.0;
        turn = -${0.5 * Math.PI};
      } else {
        break;
      }
    }
    ${outrun ? 'float found =' : 'return'} behind == 0.0 ? (shrink > 0.0 && landedOff * landedOff + bestOff * bestOff < ${(ECHO_MOVING_LOOSE * ECHO_LEG_AIM) ** 2} ? bestLate : ${ECHO_NONE.toFixed(1)}) : earliest;
${outrun ? '    return sky >= 0.0 && (found < 0.0 || sky < found) ? sky : found;\n' : ''}  }`

// The sky's search where a hole outruns the light (outrunSky's text), joined to the leg only there
const OUTRUN_SKY_GLSL = `  // The first light found over the whole sky where a hole outruns the blast's light (F26; outrunSky of
  // blast_echo_moving.ts says how): at the place "stands" from the axis ex in the plane of ex and ey, "dist" from the
  // blast, each march of "steps" steps at most; how much later than its distance at c it gets there, or ECHO_NONE
  // where none was found. Rings of launches round the place's direction, and wherever two neighbours' landings pass
  // the place within ECHO_OUTRUN_CORRIDOR of their spread, a bracket along the ring and Newton's steps on both of
  // the launch's angles from its nearest landing. One loop, a shot a round, so the march is written out once: phase 0
  // the scan, 1 the bracket, 2 Newton's launch, 3 and 4 its nudges
  float echoOutrunSky (vec3 ex, vec3 ey, float stands, float dist, float steps, vec3 first, vec3 second, vec3 centre, vec4 sizes, vec4 turned,
    float slow, vec3 firstSpin, vec3 secondSpin, ${clockParams()}) {
    vec3 ez = cross(ex, ey);
    vec2 t = vec2(cos(stands), sin(stands));
    float late = ${ECHO_NONE.toFixed(1)};
    float phase = 0.0;
    // The scan: its ring and the next launch on it, and the last launch's landing (ECHO_MOVING_UNLIT where it
    // landed nowhere) and angle round the ring
    float ring = 0.0;
    float k = 0.0;
    float prevOff = ${ECHO_MOVING_UNLIT.toExponential(1)};
    float prevLift = 0.0;
    float prevAngle = 0.0;
    // The bracket: its ends' angles round the ring and their landings' run along the line its two neighbours
    // landed on ("across"), the end kept last, its shots, and its nearest landing (below 0: none)
    float lo = 0.0;
    float hi = 0.0;
    float fLo = 0.0;
    float fHi = 0.0;
    float side = 0.0;
    float taken = 0.0;
    vec2 across = vec2(0.0);
    float bestAngle = -1.0;
    float bestMiss = ${ECHO_MOVING_UNLIT.toExponential(1)};
    // Newton's: the launch kept and the step from it, the kept launch's miss, the halvings and the rounds taken,
    // the kept landing and its slope along the first nudge
    vec3 back = vec3(0.0);
    vec3 move = vec3(0.0);
    float prevMiss = ${ECHO_MOVING_UNLIT.toExponential(1)};
    float halvings = 0.0;
    float rounds = 0.0;
    vec2 base = vec2(0.0);
    vec2 byU = vec2(0.0);
    for (int s = 0; s < ${ECHO_OUTRUN_SHOTS}; s++) {
      float polar = ${Math.PI} * (ring + 0.5) / ${ECHO_OUTRUN_RINGS.toFixed(1)};
      float count = max(1.0, floor(${(2 * ECHO_OUTRUN_RINGS).toFixed(1)} * sin(polar) + 0.5));
      if (phase == 0.0 && k > count) {
        // The ring closed: the next, its landings afresh
        ring += 1.0;
        k = 0.0;
        prevOff = ${ECHO_MOVING_UNLIT.toExponential(1)};
        if (ring >= ${ECHO_OUTRUN_RINGS.toFixed(1)}) break;
        polar = ${Math.PI} * (ring + 0.5) / ${ECHO_OUTRUN_RINGS.toFixed(1)};
        count = max(1.0, floor(${(2 * ECHO_OUTRUN_RINGS).toFixed(1)} * sin(polar) + 0.5));
      }
      // The launch: on the ring, at its k-th angle or the bracket's; Newton's, or one of its nudges across it
      float angle = phase == 0.0 ? ${2 * Math.PI} * (k + 0.5) / count : phase == 1.0 ? lo + (hi - lo) * -fLo / (fHi - fLo) : 0.0;
      bool wide = abs(back.x) < 0.9;
      vec3 u = wide ? vec3(0.0, back.z, -back.y) : vec3(back.z, 0.0, -back.x);
      float nu = length(u);
      u /= nu > 0.0 ? nu : 1.0;
      vec3 w = cross(back, u);
      vec3 launch = phase < 1.5 ? vec3(cos(polar) * t + sin(polar) * cos(angle) * vec2(-t.y, t.x), sin(polar) * sin(angle)) :
        normalize(back + (phase == 2.0 ? move : ${ECHO_OUTRUN_NUDGE} * (phase == 3.0 ? u : w)));
      vec3 landed;
      vec3 heading;
      float time;
      float ticking;
      float state = echoMovingMarch(vec3(0.0), launch.x * ex + launch.y * ey + launch.z * ez, 0.0, 1.0, vec3(0.0), dist, ${ECHO_LEG_STEP.toFixed(2)}, steps,
        first - centre, second - centre, vec3(0.0), sizes, turned, slow, firstSpin, secondSpin, ${clockArgs()}, landed, heading, time, ticking);
      landed = vec3(dot(landed, ex), dot(landed, ey), dot(landed, ez));
      heading = vec3(dot(heading, ex), dot(heading, ey), dot(heading, ez));
      // Its miss across the place's direction, along the place's polar angle and out of its plane, where it
      // landed within a right angle of the place; its light where it lands within the still pair's miss
      vec3 q = landed / dist;
      float miss = dot(q.xy, t) > 0.0 ? length(vec3(q.xy - t, q.z)) : 2.0;
      bool lands = state > 0.0 && miss < 2.0;
      vec2 at = lands ? vec2(q.y * t.x - q.x * t.y, q.z) : vec2(0.0);
      bool hit = lands && abs(at.x) < ${ECHO_LEG_AIM} && abs(at.y) < ${ECHO_LEG_AIM};
      if (hit) {
        vec2 aimed = dist * t;
        float along = (dot(heading.xy, aimed - landed.xy) - heading.z * landed.z) / dot(heading, heading);
        float now = max(time + ticking * along - dist, 0.0);
        if (late < 0.0 || now < late) late = now;
      }
      if (phase == 0.0) {
        // The scan: the landings of this launch and the last on the ring, and the place between them
        if (lands && !hit && k > 0.0 && prevOff < ${ECHO_MOVING_LIT.toExponential(1)}) {
          vec2 last = vec2(prevOff, prevLift);
          vec2 spread = at - last;
          float apart = dot(spread, spread);
          float share = apart > 0.0 ? -dot(last, spread) / apart : -1.0;
          vec2 nearest = last + share * spread;
          if (share > 0.0 && share < 1.0 && dot(nearest, nearest) <= ${(ECHO_OUTRUN_CORRIDOR * ECHO_OUTRUN_CORRIDOR).toFixed(4)} * apart) {
            across = spread / sqrt(apart);
            lo = prevAngle;
            hi = angle;
            fLo = dot(last, across);
            fHi = dot(at, across);
            side = 0.0;
            taken = 0.0;
            bestAngle = -1.0;
            bestMiss = ${ECHO_MOVING_UNLIT.toExponential(1)};
            phase = 1.0;
          }
        }
        prevOff = lands ? at.x : ${ECHO_MOVING_UNLIT.toExponential(1)};
        prevLift = at.y;
        prevAngle = angle;
        k += 1.0;
      } else if (phase == 1.0) {
        // The bracket along the ring: its ends where the landing runs short of the place and past it
        taken += 1.0;
        if (lands) {
          float missed = length(at);
          if (bestAngle < 0.0 || missed < bestMiss) {
            bestAngle = angle;
            bestMiss = missed;
          }
          float f = dot(at, across);
          if (f < 0.0) {
            lo = angle;
            fLo = f;
            if (side < 0.0) fHi *= 0.5;
            side = -1.0;
          } else {
            hi = angle;
            fHi = f;
            if (side > 0.0) fLo *= 0.5;
            side = 1.0;
          }
        }
        if (hit) {
          phase = 0.0;
        } else if (!lands || taken >= ${ECHO_OUTRUN_BRACKET.toFixed(1)}) {
          // Newton's from the bracket's nearest landing
          back = vec3(cos(polar) * t + sin(polar) * cos(bestAngle) * vec2(-t.y, t.x), sin(polar) * sin(bestAngle));
          move = vec3(0.0);
          prevMiss = ${ECHO_MOVING_UNLIT.toExponential(1)};
          halvings = 0.0;
          rounds = 0.0;
          phase = bestAngle >= 0.0 ? 2.0 : 0.0;
        }
      } else if (phase == 2.0) {
        // Newton's launch: kept where it lands nearer, else its step halved back
        float missed = length(at);
        if (hit) {
          phase = 0.0;
        } else if (!lands || missed > 1.5 * prevMiss) {
          halvings += 1.0;
          move *= 0.5;
          if (halvings > ${ECHO_OUTRUN_HALVINGS.toFixed(1)} || prevMiss >= ${ECHO_MOVING_LIT.toExponential(1)}) phase = 0.0;
        } else {
          halvings = 0.0;
          prevMiss = missed;
          back = launch;
          base = at;
          rounds += 1.0;
          phase = rounds > ${ECHO_OUTRUN_ROUNDS.toFixed(1)} ? 0.0 : 3.0;
        }
      } else if (phase == 3.0) {
        byU = (at - base) / ${ECHO_OUTRUN_NUDGE};
        phase = lands ? 4.0 : 0.0;
      } else {
        // The slopes whole: the step on both angles, at most ECHO_MOVING_REACH
        vec2 byW = (at - base) / ${ECHO_OUTRUN_NUDGE};
        float whole = byU.x * byW.y - byW.x * byU.y;
        if (!lands || abs(whole) < 1.0e-12) {
          phase = 0.0;
        } else {
          vec2 more = -vec2(byW.y * base.x - byW.x * base.y, byU.x * base.y - byU.y * base.x) / whole;
          float reach = length(more);
          if (reach > ${ECHO_MOVING_REACH}) more *= ${ECHO_MOVING_REACH} / reach;
          move = more.x * u + more.y * w;
          phase = 2.0;
        }
      }
    }
    return late;
  }

`

// The pair's clock as the sheet table's pass is sent it, the five rows of four of its table (clockTableRows of
// pair_clock.ts)
export const SHEET_CLOCK_UNIFORMS = ['sheetClockX', 'sheetClockY', 'sheetClockZ', 'sheetClockA', 'sheetClockB'] as const

/**
 * The composite's table of the frame's clock (clockTable of pair_clock.ts), into `data` and `span`: over the light
 * the camera's rays follow back, from the blast, `since` before the frame, which no grain is lit before, and as long
 * before that as a hole the rays pass may be heard from (heardBefore, the blast's distance from the camera the
 * farthest they stand), to the camera's moment, the blast's own light-time to it on. The columns it fills. Allocates
 * nothing.
 */
export function frameClockTable (frame: ArrayLike<number>, since: number, data: Float32Array, span: Float64Array) {
  const F = ECHO_PAIR_FRAME
  const reach = Math.max(Math.hypot(frame[F.first] - frame[F.blast], frame[F.first + 1] - frame[F.blast + 1], frame[F.first + 2] - frame[F.blast + 2]),
    Math.hypot(frame[F.second] - frame[F.blast], frame[F.second + 1] - frame[F.blast + 1], frame[F.second + 2] - frame[F.blast + 2]))
  return clockTable(frame, F.clock, -since - heardBefore(frame[F.slow], frame[F.blast + 3], reach), frame[F.slow] * (frame[F.blast + 3] + frame[F.here]), 0,
    data, span)
}

/**
 * How long before the blast's light first stands `far` from the blast, by the pair's time, a hole the light hears
 * may be heard from (F25): by the holes' circle, `reach` from the blast, and where the blast's light is faster than
 * the world's (`slow` below 1, Light Crossing under 1) by 1 - slow of the distance too. The clock's tables reach that
 * far back, so the card lays a hole heard there as the closed forms do.
 */
export const heardBefore = (slow: number, far: number, reach: number) => Math.max(0, 1 - slow) * far + 2 * reach

/**
 * The sheet table's own table of the clock its shape holds at the blast, its rows after the composite's, into
 * `data` and `span`: from as long before the blast as a hole may be heard from (heardBefore) to twice its light's
 * run to the farthest texel, past which no light the table keeps lands. The columns it fills. Allocates nothing.
 */
export function sheetClockTable (shape: ArrayLike<number>, data: Float32Array, span: Float64Array) {
  const S = ECHO_SHEET
  const far = Math.hypot(shape[S.r0] * Math.expm1(shape[S.span]), shape[S.depth])
  const reach = Math.max(Math.hypot(shape[S.first], shape[S.first + 1], shape[S.first + 2]), Math.hypot(shape[S.second], shape[S.second + 1], shape[S.second + 2]))
  return clockTable(shape, S.clock, -heardBefore(shape[S.slow], far, reach), 2 * shape[S.slow] * far, CLOCK_TABLE.rows, data, span)
}

// The sheet table's pass: a texel an angle and a distance round the foot of the blast on the dust's sheet; where a
// hole outruns the blast's light (echoSheetOutrun past 1), its own, which seeks the light over the whole sky too
const echoSheetSource = (outrun: boolean) => `
  precision highp float;

  // The pair as it stood at the blast, from the blast (blast_echo_moving.ts, ECHO_SHEET): each hole's place; the
  // holes' r_s and the nearest a distance from each is taken; the turn's axis and its rate; the main hole's spin
  // and how slow the light; the second's spin and the span of the table's distances; the sheet's normal and how
  // far toward the camera it lies from the blast; the direction its angles are counted from, and r0
  uniform vec4 u_sheetFirst;
  uniform vec4 u_sheetSecond;
  uniform vec4 u_sheetSizes;
  uniform vec4 u_sheetTurn;
  uniform vec4 u_sheetFirstSpin;
  uniform vec4 u_sheetSecondSpin;
  uniform vec4 u_sheetNormal;
  uniform vec4 u_sheetAxis;
  // The pair's clock at the blast, its table's rows (sheetClockTable)
${SHEET_CLOCK_UNIFORMS.map(name => `  uniform vec4 u_${name};`).join('\n')}

${ECHO_PAIR_GLSL}

${outrun ? echoMovingGlsl(ECHO_OUTRUN_MOST) : ECHO_MOVING_GLSL}

${echoMovingLegGlsl(outrun)}

  void main () {
    vec2 cell = gl_FragCoord.xy - 0.5;
    float angle = ${2 * Math.PI} * cell.x / ${ECHO_SHEET_ANGLES.toFixed(1)};
    float r = u_sheetAxis.w * (exp(u_sheetSecondSpin.w * cell.y / ${(ECHO_TABLE_RADII - 1).toFixed(1)}) - 1.0);
    vec3 to = -u_sheetNormal.w * u_sheetNormal.xyz + r * cos(angle) * u_sheetAxis.xyz + r * sin(angle) * cross(u_sheetNormal.xyz, u_sheetAxis.xyz);
    gl_FragColor = vec4(echoMovingLeg(to, u_sheetFirst.xyz, u_sheetSecond.xyz, vec3(0.0), u_sheetSizes, u_sheetTurn, u_sheetFirstSpin.w, u_sheetFirstSpin.xyz,
      u_sheetSecondSpin.xyz, ${clockArgs('u_sheetClock')}), 0.0, 0.0, 1.0);
  }
`
export const echoSheetFragmentShaderSource = echoSheetSource(false)
export const echoSheetOutrunShaderSource = echoSheetSource(true)

// The blast's light front over the sheet (F42 by way B, the decision of 14.12.2026 under the operator's standing
// word of 09.12.2026; F26's law: a place is lit at the least of its images' times wherever light reaches it). The
// table is laid from the front itself, as the lab's reference front is (scripts/lab/sheet_front.mjs): launches over
// the whole sky, each followed by the march's own pull and steps (echoMovingPull, ECHO_LEG_STEP) past every sphere a
// row of the table stands on, each crossing kept, outward and inward, however often the light has gone round a
// hole and with no cut at half a turn; then the triangles between neighbouring launches laid on each row, a texel
// inside a triangle's three landings lit at their weighted time, and the least of all its crossings its first
// light. A place a hole has left is lit as one a hole outran: by the light that goes round the hole, which the
// search's planes miss. The search (echoMovingLeg) runs after it only on the texels no triangle lit (the depth the
// front leaves, ECHO_FRONT), so it seeks no light the front found.
//
// The sky's launches: `down` + 1 rings of polar angle from the sheet's foot direction (the blast's own toward the
// sheet, -normal), poles included, each of `across` launches round it and its first again at its end, so a
// triangle's corners stand at fixed offsets in the launches' records (n, n + 1, n + W, n + W + 1, W = across + 1).
// A march keeps the first `kept` crossings of each of `band` rows' spheres, and whether it made more; the march is
// run a band of rows at a time, its records the words a transform feedback keeps (no texture, no unit). The
// thresholds are the lab's: a triangle whose rays cross the row alike (as many times, each the same way) is laid
// where its landings stand within `rough` radians; one whose rays do not, as far as they go together (each
// crossing up to it the same way, its landings within `spread`, or `stretch` times the launches' spread and
// `widest`); on a row past the holes' (twice their reach and 12 r_s from the blast) a crossing whose three times
// stand farther apart than the slowest light crosses its landings and 0.05 r_s / c is two wavefronts' and lights
// nothing. A light lasts `late` r_s / c past the band's farthest sphere's distance at c, and within 1.5 horizons of
// a hole `hover` r_s / c, as the lab's.
// A simplification, the agent's under the operator's standing word of 09.12.2026, taken 14.12.2026 (F42, way B).
// What it leaves out: the lab's halvings, a triangle halved where its rays part down to where they cross alike,
// here a fixed sky of 512 by 256 launches (0.012 rad apart round the equator, half a texel's angle); a light in a
// sliver of launches narrower than that (by a photon sphere, where neighbouring launches part) lights no triangle,
// and its texel is the search's; a triangle about the sheet's foot direction (wider than a radian round it) or
// across the table's seam of angle lays no texel past the seam, which the search takes. Where it stops holding: by
// the holes' photon spheres, more the closer and faster the pair, and over texels a few hundredths of a radian
// from the foot. Nature's law, the halvings on the card, wants a pass that lays the triangles' own list as they part,
// some 5.9 million rays round the survey's pairs (33 minutes on the lab's 14 threads), past what a trace can take;
// the front's own cost is taken unmeasured (no tests, the operator's word of 13.12.2026)
export const ECHO_FRONT = {
  across: 512, down: 256, band: 8, kept: 3,
  rough: 0.5, spread: 0.03, stretch: 1.25, widest: 0.25, late: 64, hover: 16,
  // A crossing kept in two words, a band's records in a launch's (bytes), the draws a band's march is cut into at
  // the card's steps (each held under a driver's watchdog), and how wide in angle round the sheet's foot a triangle
  // is left to the search
  words: 0, stride: 0, draws: 4, pole: 1
}
ECHO_FRONT.words = ECHO_FRONT.band * ECHO_FRONT.kept * 2
ECHO_FRONT.stride = ECHO_FRONT.words * 4
// The launches' records, the column past the last included, and the triangles' pairs a row's draw lays (the last
// record's quad, past which no ring stands, left out)
export const ECHO_FRONT_RECORDS = (ECHO_FRONT.across + 1) * (ECHO_FRONT.down + 1)
export const ECHO_FRONT_QUADS = (ECHO_FRONT.across + 1) * ECHO_FRONT.down - 1
// What a march's transform feedback keeps, in order: four words a name
export const ECHO_FRONT_VARYINGS = Array.from({ length: ECHO_FRONT.words / 4 }, (_, k) => `v_front${k}`)
// The scatter's attributes, each corner's first two crossings and its third, in its own vertex array (location 0,
// the quad's in every other, left out)
export const ECHO_FRONT_ATTRIBUTES = {
  a_lead0: 1, a_last0: 2, a_lead1: 3, a_last1: 4, a_lead2: 5, a_last2: 6, a_lead3: 7, a_last3: 8
} as const
// A crossing's word where none was kept: its two angles past their range
const FRONT_EMPTY = 0x3FFFFFFF

/**
 * A row of the sheet table as the front's scatter is sent it, into `out`: its texels' polar angle from the sheet's
 * foot direction, the radius of its sphere round the blast, the slowest light on that sphere (0 on a row by the
 * holes, within twice their reach and 12 r_s of the blast, where the test of one wavefront's times is not made),
 * and how a light-time is laid in depth (over the farthest sphere and `late` past it). The slowest light is the weak
 * field's coordinate speed of light, 1 less the holes' r_s over their least distance from the sphere, 5% under it
 * (the lab's is the least over 400 places of the sphere, 5% under). Allocates nothing.
 */
export function frontRow (out: Float64Array, shape: ArrayLike<number>, row: number) {
  const S = ECHO_SHEET
  const r = shape[S.r0] * Math.expm1(shape[S.span] * row / (ECHO_TABLE_RADII - 1))
  const depth = shape[S.depth]
  const radius = Math.hypot(r, depth)
  const reach = Math.max(Math.hypot(shape[S.first], shape[S.first + 1], shape[S.first + 2]), Math.hypot(shape[S.second], shape[S.second + 1], shape[S.second + 2]))
  const far = shape[S.r0] * Math.expm1(shape[S.span])
  out[0] = Math.atan2(r, depth)
  out[1] = radius
  out[2] = radius > 2 * reach + 12 ? 0.95 * Math.max(1 - (shape[S.sizes] + shape[S.sizes + 1]) / (radius - reach), 0.05) : 0
  out[3] = 1 / (Math.hypot(far, depth) + ECHO_FRONT.late + 1)
  return out
}

// GLSL ES 1.00's text of the pair's light in a GLSL ES 3.00 shader: the clock's table read by texture() at high
// precision, and the march's flag "round", a function's name in 3.00, named again
const es3 = (text: string) => text.split('uniform sampler2D u_clockTable').join('uniform highp sampler2D u_clockTable').replace(/texture2D\(/g, 'texture(')
  .replace(/\bround\b/g, 'roundSphere')

const FRONT_W = ECHO_FRONT.across + 1
const TWO_PI = (2 * Math.PI).toFixed(8)
const PI = Math.PI.toFixed(8)

// The front's march: a launch's light followed through the pair as the sheet's pass has it, its crossings of the
// band's spheres kept (gl_InstanceID and u_frontBand.z the launch's record)
export const echoFrontMarchShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

  // The pair and the sheet as the sheet table's pass is sent them (echoSheetSource)
  uniform vec4 u_sheetFirst;
  uniform vec4 u_sheetSecond;
  uniform vec4 u_sheetSizes;
  uniform vec4 u_sheetTurn;
  uniform vec4 u_sheetFirstSpin;
  uniform vec4 u_sheetSecondSpin;
  uniform vec4 u_sheetNormal;
  uniform vec4 u_sheetAxis;
${SHEET_CLOCK_UNIFORMS.map(name => `  uniform vec4 u_${name};`).join('\n')}
  // The band's first row, how far the fastest hole outruns the light (echoSheetOutrun), the draw's first record
  uniform vec4 u_frontBand;

${es3(ECHO_PAIR_GLSL)}

${es3(ECHO_MOVING_PULL_GLSL)}

${ECHO_FRONT_VARYINGS.map(name => `  flat out uvec4 ${name};`).join('\n')}

  // The crossings kept, two words each, a row's ${ECHO_FRONT.kept} in turn: the landing's angle round the sheet's
  // foot direction and its polar angle from it in 15 bits each, 1 << 30 where the light crossed inward and, on a
  // row's last, 1 << 31 where it crossed more often than kept; and the light-time's bits. And each row's count
  uint frontKept[${ECHO_FRONT.words}];
  int frontCount[${ECHO_FRONT.band}];

  // Keeps the crossing of row b's sphere at "landed" (a unit direction) at light-time "time"
  void frontKeep (int b, vec3 landed, float time, bool outward, vec3 down, vec3 axis, vec3 side) {
    int count = frontCount[b];
    if (count >= ${ECHO_FRONT.kept}) {
      frontKept[${2 * ECHO_FRONT.kept} * b + ${2 * (ECHO_FRONT.kept - 1)}] |= 0x80000000u;
      return;
    }
    float polar = acos(clamp(dot(landed, down), -1.0, 1.0));
    float about = atan(dot(landed, side), dot(landed, axis));
    uint u = uint(clamp(floor((about + ${PI}) / ${TWO_PI} * 32766.0 + 0.5), 0.0, 32766.0));
    uint w = uint(clamp(floor(polar / ${PI} * 32766.0 + 0.5), 0.0, 32766.0));
    frontKept[${2 * ECHO_FRONT.kept} * b + 2 * count] = u | (w << 15u) | (outward ? 0u : 0x40000000u);
    frontKept[${2 * ECHO_FRONT.kept} * b + 2 * count + 1] = floatBitsToUint(time);
    frontCount[b] = count + 1;
  }

  // Light launched from the blast along v0 through the pair (echoMovingMarch's steps and pull, the pair "slow" times
  // as far as the light's own time, the outrun's steps), with no cut at half a turn: each crossing of the band's
  // spheres kept (frontKeep), the step's cubic cut at the sphere by two secants and its clock carried to there as
  // the march's. It ends where a hole takes it, where it hovers within 1.5 horizons of a hole for
  // ${ECHO_FRONT.hover} r_s / c, where it heads out past the band's farthest sphere and 8 times the holes' reach,
  // ${ECHO_FRONT.late} r_s / c past that sphere's distance at c, or where its steps are spent
  void echoFrontMarch (vec3 v0, float firstRow, float steps, vec3 first, vec3 second, vec4 sizes, vec4 turned, float slow, vec3 firstSpin,
    vec3 secondSpin, vec3 down, vec3 axis, vec3 side, float r0, float span, float depth, ${clockParams()}) {
    float radii[${ECHO_FRONT.band}];
    for (int b = 0; b < ${ECHO_FRONT.band}; b++) {
      float r = r0 * (exp(span * (firstRow + float(b)) / ${(ECHO_TABLE_RADII - 1).toFixed(1)}) - 1.0);
      radii[b] = sqrt(r * r + depth * depth);
    }
    float cap = radii[${ECHO_FRONT.band - 1}];
    float ends = max(1.05 * cap, 8.0 * max(length(first), length(second)));
    vec4 held = sizes;
    vec4 run = vec4(0.0);
    vec3 at = vec3(0.0);
    vec3 going = v0;
    vec3 stageAt = at;
    vec3 stageGoing = v0;
    vec3 sumAt = vec3(0.0);
    vec3 sumGoing = vec3(0.0);
    float t = 0.0;
    float stageTime = 0.0;
    float time = 0.0;
    float r = 0.0;
    float h = 0.0;
    float hovered = 0.0;
    float begun = 0.0;
    float middle = 0.0;
    float carried = 0.0;
    float stageCarried = 0.0;
    float sumCarried = 0.0;
    vec2 near = vec2(0.0);
    float turning = 1.0e30;
    int stage = 0;
    for (int i = 0; i < ${4 * ECHO_MOVING_STEPS * ECHO_OUTRUN_MOST}; i++) {
      if (float(i) >= 4.0 * steps) break;
      vec3 pull;
      float edge;
      float carriedRate;
      float ticking = echoMovingPull(stageAt, stageGoing, stageTime, 1.0, slow, first, second, vec3(0.0), sizes, turned, firstSpin, secondSpin, ${clockArgs()},
        stageCarried, pull, near, held, run, turning, edge, carriedRate);
      if (ticking < 0.0) return;
      if (stage == 0) {
        float speed = length(going);
        if (!(speed < 1.0e6)) return;
        vec2 swift = max(vec2(1.0), slow * run.xy);
        h = ${ECHO_LEG_STEP.toFixed(2)} * min(echoStride(near.x, held.z / ${HORIZON_MET}) / (near.x < ${ECHO_MOVING_SWEEP.toFixed(1)} * run.z ? swift.x : 1.0),
          held.y > 0.0 ? echoStride(near.y, held.w / ${HORIZON_MET}) / (near.y < ${ECHO_MOVING_SWEEP.toFixed(1)} * run.w ? swift.y : 1.0) : 1.0e30) / speed;
        float paced = max(slow * ticking, 0.000001);
        h = min(h, ${(ECHO_MOVING_TURN / ECHO_PAIR_STEP).toFixed(6)} * ${ECHO_LEG_STEP.toFixed(2)} * turning / paced);
        h = min(h, edge);
        float ahead = clockY.w - t;
        if (ahead > 0.0) h = min(h, (ahead > ${MERGER_NEAR.toFixed(4)} ? ${MERGER_APPROACH.toFixed(2)} * ahead : ${(2 * MERGER_NEAR).toFixed(4)}) / paced);
        // Light that hovers by a horizon winds round it ever faster in ever shorter steps: past its time there it
        // is the hole's (the lab's)
        if (near.x < 1.5 * held.z || (held.y > 0.0 && near.y < 1.5 * held.w)) {
          hovered += h * ticking;
          if (hovered > ${ECHO_FRONT.hover.toFixed(1)}) return;
        }
        begun = ticking;
        sumAt = going;
        sumGoing = pull;
        stageAt = at + 0.5 * h * going;
        stageGoing = going + 0.5 * h * pull;
        stageTime = t + slow * 0.5 * h * ticking;
        carried = ticking;
        sumCarried = carriedRate;
        stageCarried = carried + 0.5 * h * carriedRate;
      } else if (stage < 3) {
        float reach = stage == 1 ? 0.5 * h : h;
        middle = stage == 1 ? 0.5 * ticking : middle + 0.5 * ticking;
        sumAt += 2.0 * stageGoing;
        sumGoing += 2.0 * pull;
        stageAt = at + reach * stageGoing;
        stageGoing = going + reach * pull;
        stageTime = t + slow * reach * ticking;
        sumCarried += 2.0 * carriedRate;
        stageCarried = carried + reach * carriedRate;
      } else {
        vec3 nextAt = at + h / 6.0 * (sumAt + stageGoing);
        vec3 nextGoing = going + h / 6.0 * (sumGoing + pull);
        float r1 = length(nextAt);
        for (int b = 0; b < ${ECHO_FRONT.band}; b++) {
          float sphere = radii[b];
          if (sphere <= 0.0 || (r < sphere) == (r1 < sphere)) continue;
          float gapLo = r - sphere;
          float gapHi = r1 - sphere;
          float lo = 0.0;
          float hi = 1.0;
          float cut = -gapLo / (gapHi - gapLo);
          for (int k = 0; k < 2; k++) {
            float crossed = length(echoCurve(at, going, nextAt, nextGoing, h, cut)) - sphere;
            if ((crossed < 0.0) == (gapLo < 0.0)) {
              lo = cut;
              gapLo = crossed;
            } else {
              hi = cut;
              gapHi = crossed;
            }
            cut = lo + (hi - lo) * -gapLo / (gapHi - gapLo);
          }
          vec3 on = echoCurve(at, going, nextAt, nextGoing, h, cut);
          float there = time + h * cut * (begun + cut * (-1.5 * begun + 2.0 * middle - 0.5 * ticking) + cut * cut * (2.0 * begun - 4.0 * middle + 2.0 * ticking) / 3.0);
          frontKeep(b, on / max(length(on), 0.000001), there, r1 > r, down, axis, side);
        }
        float ran = h * (begun + 4.0 * middle + ticking) / 6.0;
        time += ran;
        t += slow * ran;
        stageCarried = carried + h / 6.0 * (sumCarried + carriedRate);
        at = nextAt;
        going = nextGoing;
        stageAt = nextAt;
        stageGoing = nextGoing;
        stageTime = t;
        r = r1;
        if (r > ends && dot(at, going) > 0.0) return;
        if (time > cap + ${ECHO_FRONT.late.toFixed(1)}) return;
      }
      stage = stage == 3 ? 0 : stage + 1;
    }
  }

  void main () {
    int n = gl_InstanceID + int(u_frontBand.z);
    int ring = n / ${FRONT_W};
    int column = n - ring * ${FRONT_W};
    float polar = ${PI} * float(ring) / ${ECHO_FRONT.down.toFixed(1)};
    float about = ${TWO_PI} * float(column) / ${ECHO_FRONT.across.toFixed(1)};
    vec3 down = -u_sheetNormal.xyz;
    vec3 axis = u_sheetAxis.xyz;
    vec3 side = cross(u_sheetNormal.xyz, axis);
    vec3 launch = cos(polar) * down + sin(polar) * (cos(about) * axis + sin(about) * side);
    for (int k = 0; k < ${ECHO_FRONT.words}; k++) frontKept[k] = k % 2 == 0 ? ${FRONT_EMPTY}u : 0u;
    for (int b = 0; b < ${ECHO_FRONT.band}; b++) frontCount[b] = 0;
    float steps = ${ECHO_MOVING_STEPS.toFixed(1)} * clamp(u_frontBand.y, 1.0, ${ECHO_OUTRUN_MOST.toFixed(1)});
    echoFrontMarch(launch, u_frontBand.x, steps, u_sheetFirst.xyz, u_sheetSecond.xyz, u_sheetSizes, u_sheetTurn, u_sheetFirstSpin.w, u_sheetFirstSpin.xyz,
      u_sheetSecondSpin.xyz, down, axis, side, u_sheetAxis.w, u_sheetSecondSpin.w, u_sheetNormal.w, ${clockArgs('u_sheetClock')});
${ECHO_FRONT_VARYINGS.map((name, k) => `    ${name} = uvec4(frontKept[${4 * k}], frontKept[${4 * k + 1}], frontKept[${4 * k + 2}], frontKept[${4 * k + 3}]);`).join('\n')}
    gl_Position = vec4(0.0, 0.0, 0.0, 1.0);
    gl_PointSize = 1.0;
  }
`

// The march's fragment shader, which the rasterizer's discard leaves unrun
export const echoFrontMarchFragmentShaderSource = `#version 300 es
  precision highp float;
  out vec4 texel;

  void main () {
    texel = vec4(0.0);
  }
`

// The front's scatter: a row of the table, a quad of four launches an instance (n, n + 1, n + W, n + W + 1), each of
// its two triangles laid once for each crossing kept, drawn into the row's one line of texels at the depth of its
// light-time, so each texel keeps the least (the depth test's): the texel's angle across, its row's polar angle
// down, a pixel to 2 pi / ${ECHO_SHEET_ANGLES} radians each way, the landings' two angles laid straight between
export const echoFrontScatterShaderSource = `#version 300 es
  precision highp float;
  precision highp int;

${Object.keys(ECHO_FRONT_ATTRIBUTES).map(name => `  in ${name.startsWith('a_lead') ? 'uvec4' : 'uvec2'} ${name};`).join('\n')}
  // The row (frontRow): its polar angle, its sphere's radius, the slowest light on it, how a light-time is laid in depth
  uniform vec4 u_frontRow;
  out float v_late;

  // A corner's k-th crossing: (its landing's word, its light-time's bits)
  uvec2 frontCrossing (int corner, int k) {
    uvec4 lead = corner == 0 ? a_lead0 : corner == 1 ? a_lead1 : corner == 2 ? a_lead2 : a_lead3;
    uvec2 last = corner == 0 ? a_last0 : corner == 1 ? a_last1 : corner == 2 ? a_last2 : a_last3;
    return k == 0 ? lead.xy : k == 1 ? lead.zw : last;
  }

  bool frontKeptOne (uvec2 crossing) {
    return (crossing.x & ${FRONT_EMPTY}u) != ${FRONT_EMPTY}u;
  }

  // How many crossings of the row a corner made: those kept, and ${ECHO_FRONT.kept + 1} more where it made more
  int frontCount (int corner) {
    int count = 0;
    for (int k = 0; k < ${ECHO_FRONT.kept}; k++) if (frontKeptOne(frontCrossing(corner, k))) count++;
    return count + ((frontCrossing(corner, ${ECHO_FRONT.kept - 1}).x >> 31u) == 1u ? ${ECHO_FRONT.kept + 1} : 0);
  }

  // A landing's angles, round the sheet's foot direction and from it, and its unit direction in the frame of the two
  void frontLanding (uint word, out float about, out float polar, out vec3 unit) {
    about = float(word & 32767u) / 32766.0 * ${TWO_PI} - ${PI};
    polar = float((word >> 15u) & 32767u) / 32766.0 * ${PI};
    unit = vec3(sin(polar) * cos(about), sin(polar) * sin(about), cos(polar));
  }

  // A launch's direction in that frame, by its record
  vec3 frontLaunch (int n) {
    int ring = n / ${FRONT_W};
    float polar = ${PI} * float(ring) / ${ECHO_FRONT.down.toFixed(1)};
    float about = ${TWO_PI} * float(n - ring * ${FRONT_W}) / ${ECHO_FRONT.across.toFixed(1)};
    return vec3(sin(polar) * cos(about), sin(polar) * sin(about), cos(polar));
  }

  // A corner's record: the quad's first launch n, the next round, and the two on the next ring
  int frontRecord (int n, int corner) {
    return n + (corner == 0 ? 0 : corner == 1 ? 1 : corner == 2 ? ${FRONT_W} : ${FRONT_W + 1});
  }

  float frontAngle (vec3 a, vec3 b) {
    return acos(clamp(dot(a, b), -1.0, 1.0));
  }

  // The widest of three directions' angles apart
  float frontSpread (vec3 a, vec3 b, vec3 c) {
    return max(max(frontAngle(a, b), frontAngle(b, c)), frontAngle(c, a));
  }

  // Whether the three crossings' times may be one wavefront's: on a row past the holes', no farther apart than the
  // slowest light on the sphere crosses their landings, and 0.05 r_s / c
  bool frontOneTime (vec3 times, float landed) {
    float apart = max(max(times.x, times.y), times.z) - min(min(times.x, times.y), times.z);
    return u_frontRow.z <= 0.0 || apart <= 2.0 * u_frontRow.y * sin(0.5 * landed) / u_frontRow.z + 0.05;
  }

  // Whether the corners' k-th crossings are one wavefront's as the rays go together: each kept, the same way,
  // their landings within the spread or the stretch of the launches' and the widest, their times one
  bool frontSame (ivec3 corners, int k, float launched) {
    uvec2 a = frontCrossing(corners.x, k);
    uvec2 b = frontCrossing(corners.y, k);
    uvec2 c = frontCrossing(corners.z, k);
    if (!frontKeptOne(a) || !frontKeptOne(b) || !frontKeptOne(c) || (((a.x ^ b.x) | (a.x ^ c.x)) & 0x40000000u) != 0u) return false;
    float ra; float pa; vec3 la;
    float rb; float pb; vec3 lb;
    float rc; float pc; vec3 lc;
    frontLanding(a.x, ra, pa, la);
    frontLanding(b.x, rb, pb, lb);
    frontLanding(c.x, rc, pc, lc);
    float landed = frontSpread(la, lb, lc);
    if (landed > ${ECHO_FRONT.spread} && (landed > ${ECHO_FRONT.stretch} * launched || landed > ${ECHO_FRONT.widest})) return false;
    return frontOneTime(vec3(uintBitsToFloat(a.y), uintBitsToFloat(b.y), uintBitsToFloat(c.y)), landed);
  }

  void main () {
    int n = gl_InstanceID;
    int slot = (gl_VertexID / 3) % ${ECHO_FRONT.kept};
    int corner = gl_VertexID - 3 * (gl_VertexID / 3);
    ivec3 corners = gl_VertexID < ${3 * ECHO_FRONT.kept} ? ivec3(0, 1, 2) : ivec3(1, 3, 2);
    // Laid nowhere unless it lights the row: past the far plane, clipped
    gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
    v_late = 0.0;
    // The column past the last, whose next record is the next ring's first
    if (n - ${FRONT_W} * (n / ${FRONT_W}) == ${FRONT_W - 1}) return;
    uvec2 a = frontCrossing(corners.x, slot);
    uvec2 b = frontCrossing(corners.y, slot);
    uvec2 c = frontCrossing(corners.z, slot);
    if (!frontKeptOne(a) || !frontKeptOne(b) || !frontKeptOne(c)) return;
    float ra; float pa; vec3 la;
    float rb; float pb; vec3 lb;
    float rc; float pc; vec3 lc;
    frontLanding(a.x, ra, pa, la);
    frontLanding(b.x, rb, pb, lb);
    frontLanding(c.x, rc, pc, lc);
    // The row's texels stand at its polar angle: a triangle off it lights none
    float row = u_frontRow.x;
    if (max(max(pa, pb), pc) < row || min(min(pa, pb), pc) > row) return;
    if ((((a.x ^ b.x) | (a.x ^ c.x)) & 0x40000000u) != 0u) return;
    float landed = frontSpread(la, lb, lc);
    vec3 times = vec3(uintBitsToFloat(a.y), uintBitsToFloat(b.y), uintBitsToFloat(c.y));
    if (!frontOneTime(times, landed)) return;
    int count = frontCount(corners.x);
    if (count == frontCount(corners.y) && count == frontCount(corners.z)) {
      // Crossing alike: laid where its landings stand within rough
      if (landed > ${ECHO_FRONT.rough}) return;
    } else {
      // Parting: laid as far as the rays go together
      float launched = frontSpread(frontLaunch(frontRecord(n, corners.x)), frontLaunch(frontRecord(n, corners.y)), frontLaunch(frontRecord(n, corners.z)));
      for (int k = 0; k < ${ECHO_FRONT.kept}; k++) {
        if (k > slot) break;
        if (!frontSame(corners, k, launched)) return;
      }
    }
    // Its angles round the foot laid on from the first corner's, a triangle wider than ${ECHO_FRONT.pole} rad round
    // the foot left to the search, and the triangle turned by whole turns so its middle stands within the table's
    vec3 about = vec3(ra, ra + (rb - ra) - ${TWO_PI} * floor((rb - ra + ${PI}) / ${TWO_PI}), ra + (rc - ra) - ${TWO_PI} * floor((rc - ra + ${PI}) / ${TWO_PI}));
    if (max(max(about.x, about.y), about.z) - min(min(about.x, about.y), about.z) > ${ECHO_FRONT.pole.toFixed(1)}) return;
    about -= ${TWO_PI} * floor((about.x + about.y + about.z) / ${(6 * Math.PI).toFixed(8)});
    float across = corner == 0 ? about.x : corner == 1 ? about.y : about.z;
    float polar = corner == 0 ? pa : corner == 1 ? pb : pc;
    float time = corner == 0 ? times.x : corner == 1 ? times.y : times.z;
    float pixels = ${(ECHO_SHEET_ANGLES / (2 * Math.PI)).toFixed(8)};
    gl_Position = vec4((across * pixels + 0.5) / ${(ECHO_SHEET_ANGLES / 2).toFixed(1)} - 1.0, 2.0 * (polar - row) * pixels, 2.0 * clamp(time * u_frontRow.w, 0.0, 0.999) - 1.0,
      1.0);
    v_late = time - u_frontRow.y;
  }
`

// The scatter's fragment: how much later than its distance at c the light gets to the texel
export const echoFrontScatterFragmentShaderSource = `#version 300 es
  precision highp float;
  in float v_late;
  out vec4 texel;

  void main () {
    texel = vec4(max(v_late, 0.0), 0.0, 0.0, 1.0);
  }
`

// The composite's reading (in the variant with the echo round a moving pair): the sheet's table and the grain
export const ECHO_MOVING_READ_GLSL = `  // A texel of the sheet's table, read at its centre, its angles running round
  float echoSheetTexel (vec2 texel) {
    return texture2D(u_echoSheetTable, (vec2(mod(texel.x, ${ECHO_SHEET_ANGLES.toFixed(1)}), texel.y) + 0.5) / ${SHEET_SIZE}).r;
  }

  // How much later than its distance at c the blast's light reaches the place rel from the blast, on the sheet,
  // read from the sheet's table (blast_echo_moving.ts); below 0 where it does not. The four texels round it are
  // weighed as echoTableAt weighs them, those where no light gets left out
  float echoSheetAt (vec3 rel) {
    vec3 facing = vec3(u_echoSheet_x, u_echoSheet_y, u_echoSheet_z);
    vec3 axis = vec3(u_echoSheetAxis_x, u_echoSheetAxis_y, u_echoSheetAxis_z);
    vec3 within = rel - dot(rel, facing) * facing;
    vec2 at = vec2(atan(dot(within, cross(facing, axis)), dot(within, axis)) / ${2 * Math.PI} * ${ECHO_SHEET_ANGLES.toFixed(1)},
      clamp(log(1.0 + length(within) / u_echoPair_r0) / u_echoPair_span, 0.0, 1.0) * ${(ECHO_TABLE_RADII - 1).toFixed(1)});
    vec2 low = vec2(floor(at.x), min(floor(at.y), ${(ECHO_TABLE_RADII - 2).toFixed(1)}));
    vec2 share = at - low;
    vec4 texels = vec4(echoSheetTexel(low), echoSheetTexel(low + vec2(1.0, 0.0)), echoSheetTexel(low + vec2(0.0, 1.0)), echoSheetTexel(low + vec2(1.0)));
    vec4 weights = vec4((1.0 - share.x) * (1.0 - share.y), share.x * (1.0 - share.y), (1.0 - share.x) * share.y, share.x * share.y);
    vec4 lit = step(${(ECHO_NONE / 2).toFixed(1)}, texels);
    float nearest = dot(lit, vec4(share.x < 0.5 && share.y < 0.5, share.x >= 0.5 && share.y < 0.5, share.x < 0.5 && share.y >= 0.5,
      share.x >= 0.5 && share.y >= 0.5));
    float weight = dot(weights, lit);
    return nearest > 0.0 && weight > 0.0 ? dot(weights * lit, texels) / weight : ${ECHO_NONE.toFixed(1)};
  }

  // The march of the camera's ray along look (the camera's frame) round a pair that moves or spins: where it meets
  // the sheet and its light-time from the camera there, (place, time), the time below 0 where it meets none or the
  // echo is drawn straight. The ray is followed back from the camera, against light, through the pair where it
  // stands at each moment of it: the camera's clock is the frame's and the blast's own light-time to the camera
  // on, so the pair stands that much past the frame's as the ray sets out and turns back along it
  vec4 echoMovingRay (vec3 look) {
    vec3 way = normalize(look);
    vec3 facing = vec3(u_echoSheet_x, u_echoSheet_y, u_echoSheet_z);
    if (dot(way, facing) <= 0.0 || u_echoSheet_level <= 0.0 || u_echo_traced <= 0.0) return vec4(0.0, 0.0, 0.0, -1.0);
    vec3 v = way.x * vec3(u_echoLookX_x, u_echoLookX_y, u_echoLookX_z) + way.y * vec3(u_echoLookY_x, u_echoLookY_y, u_echoLookY_z) +
      way.z * vec3(u_echoLookZ_x, u_echoLookZ_y, u_echoLookZ_z);
    vec3 grain;
    vec3 heading;
    float time;
    float clock;
    if (echoMovingMarch(vec3(0.0), v, u_echoMoving_slow * (u_echoBlast_far + u_echoMoving_here), -1.0, facing, u_echoSheet_level, ${ECHO_PAIR_STEP.toFixed(2)},
      vec3(u_echoFirst_x, u_echoFirst_y, u_echoFirst_z), vec3(u_echoSecond_x, u_echoSecond_y, u_echoSecond_z), vec3(u_echoBlast_x, u_echoBlast_y, u_echoBlast_z),
      vec4(u_echoFirst_size, u_echoSecond_size, u_echoMoving_firstFloor, u_echoMoving_secondFloor),
      vec4(u_echoTurn_x, u_echoTurn_y, u_echoTurn_z, u_echoTurn_rate), u_echoMoving_slow,
      vec3(u_echoFirstSpin_x, u_echoFirstSpin_y, u_echoFirstSpin_z), vec3(u_echoSecondSpin_x, u_echoSecondSpin_y, u_echoSecondSpin_z),
      vec4(u_echoClockX_way, u_echoClockX_closing), vec4(u_echoClockY_way, u_echoClockY_merger), vec4(u_echoClockZ_way, u_echoClockZ_gap),
      vec4(u_echoClockA_start, u_echoClockA_per, u_echoClockA_count, u_echoClockA_split), vec4(u_echoClockB_start, u_echoClockB_per, u_echoClockB_count, u_echoClockB_row),
      grain, heading, time, clock) <= 0.0) return vec4(0.0, 0.0, 0.0, -1.0);
    return vec4(grain, time);
  }

  // The grain of the blast's dust the camera's ray along look meets round a pair that moves or spins, as
  // echoPairGrain: (0, its distance from the blast, tau), y below 0 where none is seen, and its place, from what
  // the ray's march found ("marched", as echoMovingRay hands it). tau is the blast's light-time to the grain, read
  // from the sheet's table, plus the grain's to the camera, less the blast's to the camera, which the frame works
  // out (u_echoMoving_here)
  vec3 echoMovingFinish (vec3 look, vec4 marched, out vec3 place) {
    vec3 way = normalize(look);
    vec3 blast = vec3(u_echoBlast_x, u_echoBlast_y, u_echoBlast_z);
    vec3 facing = vec3(u_echoSheet_x, u_echoSheet_y, u_echoSheet_z);
    place = vec3(0.0, 0.0, 1.0);
    float toward = dot(way, facing);
    if (toward <= 0.0 || u_echoSheet_level <= 0.0) return vec3(0.0, -1.0, 0.0);
    vec3 straightAt = way * u_echoSheet_level / toward;
    float straightFrom = length(straightAt - blast);
    vec3 straight = vec3(0.0, straightFrom, straightFrom + length(straightAt) - u_echoBlast_far);
    place = straightAt;
    if (u_echo_traced <= 0.0) return straight;
    if (marched.w < 0.0) return vec3(0.0, -1.0, 0.0);
    float there = echoSheetAt(marched.xyz - blast);
    if (there < 0.0) return vec3(0.0, -1.0, 0.0);
    float from = length(marched.xyz - blast);
    place = mix(straightAt, marched.xyz, u_echo_traced);
    return mix(straight, vec3(0.0, from, from + there + marched.w - u_echoBlast_far - u_echoMoving_here), u_echo_traced);
  }

  // The grain the pixel's own ray meets: the march and what it finds (echoMovingRay, echoMovingFinish)
  vec3 echoMovingGrain (vec3 look, out vec3 place) {
    return echoMovingFinish(look, echoMovingRay(look), place);
  }

  // How far a straight line from l to r misses c, in place and in light-time, whichever is the more: a second
  // difference along the coarse grid
  float echoGridBend (vec4 l, vec4 c, vec4 r) {
    vec4 bend = l - 2.0 * c + r;
    return max(length(bend.xyz), abs(bend.w));
  }

  // The coarse grid's read for a pixel among four of its rays (F30's fewer rays): each ray (place, time) as
  // echoMovingRay hands it, "row0" four along the block's first row, from the one before its first corner to the
  // one past its second, "row1" the second row's, "up0" and "down0" the rays above and below the first column's
  // corners, "up1" and "down1" the second column's; "share" where the pixel stands in the block, 0 or a half each
  // way. The corners laid between, where a line between two of them misses the middle by at most ECHO_GRID_BAR,
  // its error there an eighth of the grid's second difference, the most of either row's or column's; no light,
  // time -1, where all twelve meet none; time -2 where they part, which its own ray decides
  vec4 echoGridBlend (vec4 a0, vec4 a1, vec4 a2, vec4 a3, vec4 b0, vec4 b1, vec4 b2, vec4 b3, vec4 up0, vec4 down0, vec4 up1, vec4 down1, vec2 share) {
    vec4 edge = vec4(-0.5);
    float dark = dot(step(vec4(a0.w, a1.w, a2.w, a3.w), edge) + step(vec4(b0.w, b1.w, b2.w, b3.w), edge) + step(vec4(up0.w, down0.w, up1.w, down1.w), edge), vec4(1.0));
    if (dark > 11.5) return vec4(0.0, 0.0, 0.0, -1.0);
    if (dark > 0.5) return vec4(0.0, 0.0, 0.0, -2.0);
    float across = max(max(echoGridBend(a0, a1, a2), echoGridBend(a1, a2, a3)), max(echoGridBend(b0, b1, b2), echoGridBend(b1, b2, b3)));
    float down = max(max(echoGridBend(up0, a1, b1), echoGridBend(a1, b1, down0)), max(echoGridBend(up1, a2, b2), echoGridBend(a2, b2, down1)));
    if (0.25 * (share.x * across + share.y * down) > ${ECHO_GRID_BAR.toFixed(4)}) return vec4(0.0, 0.0, 0.0, -2.0);
    return mix(mix(a1, a2, share.x), mix(b1, b2, share.x), share.y);
  }

  // A ray of the coarse grid: texel k, the ray of the pixel 2 (k - 1) each way
  vec4 echoGridRay (vec2 k) {
    return texture2D(u_echoGridTable, (k + 0.5) / vec2(u_echoGrid_width, u_echoGrid_height));
  }

  // What the march finds for the pixel at fc (its gl_FragCoord) whose ray runs along look, as echoMovingRay hands
  // it: in the coarse grid's pass its own ray's; drawn after it, a pixel of the grid's reads its ray, one between
  // reads the grid where it agrees (echoGridBlend) and marches its own ray where it does not, as every pixel does
  // without the grid
  vec4 echoMovingSeen (vec2 fc, vec3 look) {
    if (u_echoGrid_on > 0.0 && u_echoGrid_pass <= 0.0) {
      vec2 n = floor(fc);
      vec2 k = floor(0.5 * n) + 1.0;
      vec2 share = 0.5 * n - k + 1.0;
      vec4 a1 = echoGridRay(k);
      if (share.x + share.y <= 0.0) return a1;
      vec4 b1 = echoGridRay(k + vec2(0.0, 1.0));
      vec4 a2 = echoGridRay(k + vec2(1.0, 0.0));
      vec4 b2 = echoGridRay(k + vec2(1.0));
      vec4 found = echoGridBlend(echoGridRay(k - vec2(1.0, 0.0)), a1, a2, echoGridRay(k + vec2(2.0, 0.0)),
        echoGridRay(k + vec2(-1.0, 1.0)), b1, b2, echoGridRay(k + vec2(2.0, 1.0)),
        echoGridRay(k - vec2(0.0, 1.0)), echoGridRay(k + vec2(0.0, 2.0)), echoGridRay(k + vec2(1.0, -1.0)), echoGridRay(k + vec2(1.0, 2.0)), share);
      if (found.w > -1.5) return found;
    }
    return echoMovingRay(look);
  }`

// The moving echo's packed uniforms in the composite (uniform_rows.ts), which composite_shader.ts declares
export const ECHO_MOVING_ROWS = {
  // Round a pair that moves or spins (F16, blast_echo_moving.ts), in the variant that draws it: the pair's turn,
  // its axis and its rate in radians per r_s / c of the world's light; how many times slower than the world's
  // the blast's light runs, how much later than its distance at c the blast's own light reaches the camera, and
  // the nearest a distance from each hole is taken, its horizon met; each hole's spin, chi along its axis; and
  // the direction the sheet's table counts its angles from
  echoTurn: ['x', 'y', 'z', 'rate'],
  echoMoving: ['slow', 'here', 'firstFloor', 'secondFloor'],
  echoFirstSpin: ['x', 'y', 'z'],
  echoSecondSpin: ['x', 'y', 'z'],
  echoSheetAxis: ['x', 'y', 'z'],
  // The coarse grid of the camera's rays (F30, echoMovingSeen): 1 in its pass, 1 while it is drawn for the frame, and its
  // texels across and down
  echoGrid: ['pass', 'on', 'width', 'height'],
  // The pair's clock at the frame, its table's rows (clockTableRows of pair_clock.ts, frameClockTable of
  // blast_echo_moving.ts): the turn from the table's frame to the camera's with the closing's rate, the merger and
  // the gap; the run above the Orbit Floor, its first moment, steps a unit of time, moments and where the floor is
  // reached; the run below it and the table's first row
  echoClockX: ['way.x', 'way.y', 'way.z', 'closing'],
  echoClockY: ['way.x', 'way.y', 'way.z', 'merger'],
  echoClockZ: ['way.x', 'way.y', 'way.z', 'gap'],
  echoClockA: ['start', 'per', 'count', 'split'],
  echoClockB: ['start', 'per', 'count', 'row']
} as const satisfies UniformRows
