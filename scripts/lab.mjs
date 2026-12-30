#!/usr/bin/env node
// The shaders from the shell: whether every program builds, whether a law written twice says one thing,
// what the field's step does to a particle, and whether the traced disc's map holds its flow. Each runs the
// source as it stands, in a headless Chrome on the graphics card: no build, no dev server, no page of the
// scene. Needs Node 22+ and Chrome, Chromium or Edge.
//
//   node scripts/lab.mjs shaders [--moved <commit>]
//   node scripts/lab.mjs mirrors [<row> ...] [--widest 5] [--text]
//   node scripts/lab.mjs step [--frames 300] [--every 100] [--set '<json>'] [--records '<json>'] ...
//   node scripts/lab.mjs disc [--frames 60] [--set '<json>']
//   node scripts/lab.mjs units [--frames 30] [--set '<json>']
//   node scripts/lab.mjs system [--frames 120] [--set '<json>'] [--cost]
//   node scripts/lab.mjs gas
//
// Each command first names the card its browser draws on and ends in a line that begins VERDICT, which is
// its answer; it exits 1 when the answer is no. The commands but hlsl and sheet run on a pod
// (pod_first.mjs), by Vulkan, a landing's too; the browser takes the card's turn (turn.mjs), as
// the bench and the film server's previews do, so a slow start is a place in the queue. shaders and mirrors, which leave
// the card idle, take none: they run beside others' drawing, though never beside a measurement.
//
// A page of your own beside these, with a shader of its own: the first WebGL context of a headless Chrome on a pod
// is lost some 2.5 s after the start whatever it draws. Such a page draws a first frame, waits 3 s and, where
// isContextLost(), makes its context anew before it blames the program.
//
// shaders builds every program the scene hands the driver: those startRendererPrograms starts, those the
// renderer's prepare starts for an effect's first use, and those its waiting starts before a render's
// first frame, the composite's variants (TRACED_DISC, a star, an echo) among them. It calls the three as
// the page does and watches what they link (lab/shaders.js), so a new program is built here once it joins
// one. --moved builds those alone whose texts, or what is set on them before the link, read otherwise than
// at that commit (land_owes.mjs), the rest standing as built there: what a landing runs. It prints a line
// a program with the seconds its cold compile took, and fails on one of GLSL ES 1.00 (startProgram of
// gl_program.ts). It prints all the driver said: for a shader that did not
// compile, its log and the lines of the source the log names (a shader's text is joined from parts, so the
// line is found by its words, not its number). pnpm build passes with a shader that does not compile; this
// does not, and a change that moves a program's text owes it (CLAUDE.md, "Checking a change"). The
// programs outside the scene's renderer are not built here: a film's globe says its own
// driver's log when it fails, and a render's frame packer falls back to the browser's encoder
// without a word.
// A cold compile moves with the card's load more than a change moves it (the composite, its text unchanged,
// read 9 to 22 s over eight runs). A change's compile is read against master's from a second worktree, both
// on one pod and in turn, each variant as a ratio to the TRACED_DISC variant of its own run, which compiles beside
// it (that ratio moved 0.08 at most); a change in every variant has no such control, and the step's program,
// read 10.8 to 32.2 s unchanged, is none either.
//
// mirrors runs each row of scripts/mirrors/rows.mjs (whose header gives a row's shape) on the card: a law
// written in GLSL and again in TypeScript, or in two shaders, which `pnpm test` holds in Node by a model of
// the card. Here the GLSL function is cut out of the program's text by its name with all it reads
// (mirrors/cut.mjs), run on the card itself on the row's inputs (lab/glsl.js), and compared with the other
// side. A line a row: how many inputs, the widest gap between the sides against the row's tolerance, and
// the input and the two numbers it was found at; a row that does not hold lists its five widest gaps. A
// row that `waits` for a package of docs/physics_plan.md is known not to hold until that package lands:
// it is printed with both numbers and does not fail the run, and fails it once it holds, so the package
// that repairs it takes the wait away. --text prints each GLSL side's program as it was built. A card's
// number that leaves the model's of `pnpm test` by more than a float's last digits is a finding about the
// model (mirrors/glsl_run.mjs). A number a doc or a comment says of the card is read off this run in the
// commit that says it; a row whose function inverts a flat stretch of a half-float table is read here, the
// model not doing what a card does to a half float.
//
// step runs the field's own step on made-up records and reads them back (lab/step.js): a ring of matter
// in orbit four radii round a hole the camera at rest sees straight on, told by its edges, its mean radius
// and its angular momentum, and the whole ring's two beside what they were at its birth.
//   --frames, --every       how many steps, and after how many a line is read back (300, 100)
//   --count, --half, --seed the particles, the ring's half width in radii, the seed of their places (24000, 0.15, 7)
//   --radius                the ring's middle in radii (4): far enough out (8) that a ring the gas spreads over
//                           3 000 steps meets no horizon, whose intake leaves the ring's sum (E4)
//   --shader-birth          the ring is born by the step's own orbitBirth instead
//   --collisions, --pressure, --delay   the gas's two numbers, and the steps it is held off for first (4, 0, 0)
//   --relativity, --far-clock           the step's (1, 0)
//   --push                  a speed given every particle alike at birth, as a share of a circular orbit's
//   --engine                the numbers of the page's own scene at 1600 x 900 (needs --shader-birth)
//   --tick                  the number the steps are counted from, which their random numbers are drawn by (0)
//   --gates <sum>           the variant of the step with these laws' gates alone (step_gates.ts), 0 the defaults': the
//                           whole text, which takes the card many minutes to compile cold, where none is given
//   --steps <n>             the matter's program in the past's loop instead, up to n steps a draw, one where the gas is
//                           mapped before each, and the frame's after it, a draw a step over the same records:
//                           the last line tells how many particles' matter the two leave the same bytes and how far
//                           apart the rest. The card's compiler rounds the two texts apart in a float's last digits,
//                           which a gas or a close pass of a hole grows: more, over a few steps, is a law lost
//   --aim <widths>          the flight instead, 1000 particles (--count) shot through the hole at that many of
//                           its horizon's widths a 60 Hz frame by the speed they keep (Inertia 1), evenly over
//                           the horizon's disc; told by how many the horizon took and how many came out
//   --slide                 aimed by the flight itself toward the camera (Base Speed) at Inertia 0 instead,
//                           born moving with it; --set '{"gravityInertia":0.5}' takes it below 1 elsewhere
//   --sheet                 particles on the sheet aimed across the well's bottom in the hole's equator instead
//                           (Particles on Sheet 1, Well Width 1), Gravity raised till they move at 0.9 of light;
//                           with --records, every particle given lives on the sheet, its place and speed in the
//                           hole's radii, and one whose share is not the sheet's mark (-2) is born there anew;
//                           its segment reads NaN, since no pose of the sheet's camera is sent here
//   --equator '<json>'      with --sheet, the equator in the scene, its two directions and the way it faces row
//                           by row, nine numbers (u_equator); the plane across the line of flight otherwise
//   --set '<json>'          any other step settings by their names: {"frameScale":6,"fieldViscosity":0}
//   --before <flight>       the flight the field last flew at, scene units a frame: the first step is the frame
//                           the flight changes in, from this to the step's own (speed), and pushes every
//                           particle by it (flightKick); the steps after it fly on at the step's own
//   --passes '[<span>,<n>]' the stream's own state instead: 2 000 particles of the flight (--count) with no
//                           flight, each waiting at the far end, carried through n passes of span steps from
//                           the first step on (redrawStands in step_birth.ts); a draw of --steps ends with its
//                           pass. Told by how many wait, go their cycle and stand kept at each reading; with
//                           --frames span times n none waits and none is kept at the last. The far end stands
//                           past the lab's Gravity Reach, 180 px: --set '{"gravityReach":1500,"orbitalStrength":40}'
//   --records '<json>'      steps these particles instead of the ring, each [x, y, z, its share of the
//                           flight, the speed it keeps (x, y, z), alpha, pulse, claim, colour], and prints
//                           each one's record as the step wrote it: place, drift, look, segment, style, deposit. A place
//                           drawn (left at) is checked by its own history: with --every 1 and no hole in front (frontAway,
//                           holeSeen, rayImage 0) it is the place of the step its delay (light left) goes back to
// Reading step: an angle read off a place is the angle modulo a turn, so a rate is read from a line every
// step, or each line's angle unwrapped by the rate the law expects (circleRun in scripts/laws/sheet_matter.mjs).
// A particle the step takes is made anew in its own slot and printed as the same particle: a fall read off
// --records ends at the first record whose alpha is not the one handed: drift.w, or -1 - drift.w where it is
// below 0, the speed kept in a growing space's hole's static frame (alphaOf in step_expansion.ts). The edge of
// a ring spread by collisions is ragged by a cell or two of the gas's map, the particles' grain, which the shear draws into
// a spiral: compare it by 64ths of a turn with a Node copy of the step before blaming the card (a map turned
// by a whole number of cells draws the same to the pixel, which proves its seam alone).
// --records against the step's model (scripts/laws/step_model.mjs): the model takes the step settings this lab
// lays (lab/step.js, `settings`, with --set over them; fieldOrbit 0 for the flight's matter, which the ring's 1
// would make anew), a record's first eight floats, and run(records, n, 1, 1, frame) a frame at a time; a
// throwaway law in scripts/laws/ prints its records. Card and model part by a float's digits, 2e-6 of a place or
// a speed over ten frames; more is a function that takes a card's sine or cosine of a small angle, good to an
// absolute 5e-7 only (turnOf in step_stream.ts). A record prints seven digits: a place near z 1 000 reads to
// 1e-3, 1.3e-5 of a distance some 75 from the hole, which is the printout's and not the card's.
//
// disc makes the scene itself, as a film's render does, from the Traced Disc preset (--set over it) on a
// view of 1280 x 720, steps it --frames frames of 60 Hz and reads the traced disc's map back off the unit the
// composite pass reads it from (lab/disc.js): a texture no frame reads back, which from 08.12 to 09.12.2026
// held every stroke on its middle while the disc drew nothing on the page and in films. It
// tells the texels a stroke covers, the share of the light inside the horizon, where no matter of a disc
// lies, the 2nd to the 98th hundredth of the light's radii against the map's reach (the far edge of the
// flows it takes), and the light in each eighth of the turn round the hole, and fails a map that the scene
// never traced, that covers under 1% of its texels, that holds over 2% of its light inside the horizon,
// whose far edge falls short of half its reach, or whose light leaves an eighth of the turn under a quarter
// of its even share. On the RTX 3070, 09.12.2026: master covered 748 884 texels (71.4%), 0.21% inside the
// horizon, light from 1.23 to 5.21 radii of a reach of 5.61, every eighth 12.3% to 12.7%; with seen()'s
// line for focal 0 taken out of line_shaders.ts (the bug) it covered 4 texels, all inside the horizon, its
// far edge at 0.008 radii, and exited 1. About half a minute, most of it the scene's cold compile.
//
// units holds that every texture keeps a unit no other texture takes (G18 of docs/physics_plan.md): the title's,
// the lines' table's, the light time's, and the unit the targets no shader reads are made on, which no sampler
// reads. It makes the scene as disc does, from the Traced Disc preset with the traced disc off, 16 stars round
// the hole and a title (--set over them), steps it --frames frames of 60 Hz, and at every draw reads the texture
// bound on each of those units for each sampler of the program in use that reads that unit (lab/units.js). It
// fails where a sampler reads two textures there, or two samplers one texture, or a sampler reads the unit kept
// for making, or the samplers it knows read a unit (the composite's u_title, the line programs' u_flowLookup) are
// not all seen. On the RTX 3070, 13.12.2026, before G18, when the lines' table borrowed the title's unit: u_title
// read one texture in 30 draws, the table another in 300 draws of the orbit and flow programs; with the title's
// binding taken out of drawFlows' end, u_title read the table, the context said 1282 (INVALID_OPERATION: the
// trace's integer sampler met the title) and it exited 1. Half a minute, most of it the scene's cold compile.
//
// gas holds a neighbour star's gas (src/lib/donor_gas.ts) to laws it shares no line with (lab/gas.js): mass kept, the stream's way
// Newton's, the disc's light all its gas loses in the fall, a body too wide to miss with no disc round it, and the same bytes run twice.
//
// system holds the field's step among the bodies of a star system (step_system.ts) on the card (lab/system.js): it makes
// the scene with matter in orbit and at rest among a list of bodies, reads the field's records a second in and --frames
// frames of 60 Hz later, and flies the matter nearest the centre between the two by the module that moves the bodies
// (system_motion.ts), as bodies of no mass on the same list. It tells how far apart the card and the module have it, as a
// share of its distance, beside how far the bodies moved it: round a lone hole with bodies that weigh nothing (what the
// step's own pieces part from the module by), with a companion of half its mass, round a pair and with no hole; and how far
// matter past every reach goes in the scene while the holes' centre goes round. --set lays settings over all of them. Fails
// where the card is farther off than the step's own share, or than a tenth of what the bodies did, or what rests does not.
// --cost times a frame instead, with no body, 2, 5 and 16, at 24 000 particles and at 200 000 (docs/step_cost.md): the card of
// a pod answers no query of its clock, so each frame is waited for by the page's.
//
// seek holds a film's seek to its play (docs/film_rules/player.md, "Every film seeks"): it makes the scene as
// disc does, from the page's defaults (--preset, then --set over them), steps it --frames frames of 60 Hz
// (--then laid over the settings from frame --change on), keeps a copy after frame --at (save), and reads the
// last frame's bytes, its measure() with the trails' light over the frame, and every number the scene handed
// the renderer for it (scene.frame: the step's settings, the composite's, the tables it lays); then puts the
// copy back (load), steps the same frames again and reads them again (lab/seek.js). It tells the numbers the
// two leave apart, by their path, and the frame's bytes that differ, and fails on either. With no
// --preset, --set or --then it runs SEEK_SCENES, each in a scene of its own: what a scene carries from one
// step to the next and its copy leaves out shows in one of them. A copy taken the frame before a setting
// changes is where a memo kept outside the copy is found: its key comes back as it was last, its output as
// it was then. About a minute, most of it the scene's cold compile.
//
// resume holds a render that goes on from a file of its scene (docs/film_rules/resume.md) to
// one never stopped: a scene steps to frame --at, its copy is told as a file's bytes (src/lib/copy_file.ts), and a second
// scene, just made on a context of its own, takes them and steps on (lab/resume.js). It fails on a byte of any frame after,
// or a number of the last, that parts. The defaults are told once more without the trails and the lines, as a copy that is
// to stay small, and it tells after how many frames the picture is the same again. It takes seek's options; with no --preset,
// --set or --then it runs RESUME_SCENES.
//
// views holds a second view of the matter (src/lib/second_view.ts) to the first, in VIEW_SCENES or the scene --preset and --set
// give: the first's own camera seen again over the whole picture draws the bytes of the scene alone, and another camera's in a
// window leaves the picture beside it and the matter as they were (lab/views.js). --cost times a frame of 1920 by 1080
// instead, with none, an inset of a third and one as large as half the picture, at 24 000 particles and at 200 000, by turns
// of 40 frames with the card waited for at each one's end.
//
// hlsl reads what a shader costs the card without the card's clock: every program the scene builds (those
// `shaders` builds, the step, the past and the composite's variants, the traced disc's among them), its text
// as ANGLE writes it in HLSL (WEBGL_debug_shaders, in a Chrome started with --enable-privileged-webgl-extensions)
// compiled by the Windows SDK's fxc, `/T vs_5_0` or `ps_5_0` at /O3, with the d3dcompiler_47.dll Chrome carries
// (lab/hlsl_compile.mjs says how the link's placeholders are filled). A line a shader: its temporaries
// (dcl_temps), slots, math (every instruction but a move, a read or a branch), divisions (div, udiv, rcp), the
// selects a flattened branch leaves (movc), the branches and loops the assembly keeps beside those the HLSL
// writes, and fxc's seconds. Given two trees, the one before and the one after, it prints each shader whose
// assembly differs, every count before -> after and the opcodes it gains and loses, and exits 1 when the one
// after holds more temporaries, slots or divisions, or keeps fewer branches, in any shader. A tree is a
// checkout's folder or a commit, whose src/ is written out of git into the temporary folder; --only takes
// words of the programs' names split at commas (field.matter,TRACED_DISC; the keys of startRendererPrograms, as
// bloomDown,finish; a program prepare starts itself by what it draws, `prepare: echo sheet table`), and words that name no
// program end the run unread, --keep a folder each shader's HLSL and assembly are written into, for reading where an
// opcode went, --loops each loop of over 100 slots the assembly keeps, with the temporaries' components live into it
// and the most live inside it (lab/hlsl_live.mjs), before -> after where two trees keep as many: a value carried
// through a long loop holds a register its whole run, which temps alone does not place; --gates the field's step of the
// variant whose gates' sum it names (src/lib/step_gates.ts: 0 the defaults', the whole text without it; a tree before the
// gates reads its whole text). It takes no turn: the browser compiles and never links, so
// Direct3D's compiler never runs in it, and the page draws nothing: its browser starts as a job getting ready
// (getReady), which waits out a measurement and which a measurement waits for, some two seconds. fxc then runs
// beside whatever the card does, below normal priority, which moves no bench: the step at 200 000 read 1.009 of
// the runs without it, its runs' spread 6.2% (bench.mjs passes, one build six times, fxc on 8 threads in every
// other run, 12.12.2026). It compiles on half the processor's threads, the longest texts first, and keeps
// each result by its text's hash
// (lab/hlsl_compile.mjs, CACHE): master's side is compiled once, and a run whose texts were compiled before
// takes seconds. A first run of every program took 171 s on 12.12.2026 (35 programs, 70 shaders), the step 62 s,
// the past's and the moving echo's variants 130 to 171 each; the SDK's own compiler took two to three times as long.
// The habit: a new or changed shader is compiled here once, `--only` the function that starts it (startSupernovaPrograms):
// the pods build by Vulkan, which takes what Direct3D's compiler refuses (a division by a 0 it can work out, X4010, in a
// branch never taken too), and Chrome then calls the program linked and loses the context at its first draw.
// The habit: a gate, a dormant branch or a reshape is read here before any bench, the change against master
// (`node scripts/lab.mjs hlsl master . --only field.matter,field.picture`); a path whose effect is off costs nothing when it
// holds master's temporaries and slots or fewer and keeps its branch (docs/checks.md, "A cost and its chase").
// The counts are the compiler's, the same at every run; the seconds are the processor's and move with its load,
// so a compile's time is still the card's to say (`step_pair.mjs compile`). What a count costs a frame is the
// card's too: E22's two divisions flattened after stepSpace took 1.04 of the frame's step. Proven on E22
// (12.12.2026): its passes as landed, 1cc2020b against d240c395, read temps 138 -> 139, slots 8 894 -> 8 988,
// `udiv` +2 run for every particle with three `movc` picking the result (--keep, the lines after the loops'
// `endif`); the repair, b1e55c7b against dbd78f64, `udiv` -2 and temps 166 -> 165.
//
// sheet reads the moving pair's sheet table whole, in Node, on no card and with no browser (lab/sheet.mjs says
// how): the 22 tables of F31's survey, each texel searched by the card's twin with its light, shots and march
// stages, against the blast's light front over the sheet (lab/sheet_front.mjs: launches over the whole sky followed
// past every row's sphere, every crossing kept, the triangles between them halved where they part, each texel lit at
// the least of its crossings' times), and each texel the two read apart found again in the fine steps, the front's
// light from its launch and its triangle's corners, the search's from its own launch. A line a table: its dark
// texels, its shots, its slowest lit and dark texels by stages (the table's time follows them, F38); the texels the
// front lights that the search leaves dark or lights later, those it lights by light the fine steps do not find (the
// search's to mend), and the front's own gaps: texels the search lights earlier than it or where it has none, its
// lights not found again, and those a triangle its halvings left could still light earlier (its bound). The verdict
// says whether the front is complete and whether the search holds to it; it exits 1 where any such texel stands.
// --tables takes the tables' names split at commas (p0-edge to p9-face, bench-turn, bench-spin), --every searches
// every n-th texel each way and follows the front over every n-th row, --deep the halvings of the sky by the holes
// (rows within twice the holes' reach and 12 r_s of the blast) and --far those of the rest, --beyond the halvings more
// by the holes while the bound says a triangle could still light some texel earlier, --keep a file the run's texels
// are written to as JSON.
//
// The card. A mirror compares numbers a card worked out, so each command names its card first. The rows'
// tolerances stand several times above the widest gap of the Node model of a card under Direct3D, where
// asin, acos and atan are short polynomials the compiler writes out, the same on every card, and set the
// widest gaps. Every run so far gave the model's numbers on
// "ANGLE (AMD, AMD Radeon(TM) Graphics (0x00001681) Direct3D11 vs_5_0 ps_5_0, D3D11)", the machine's
// integrated card and the only one Windows listed on 08.12.2026 (the RTX 3070 was not among its display
// adapters, so no flag of Chrome's could reach it).
//
// Its first whole run, 08.12.2026 at master 4c78236: `shaders` built all 21 programs (the composite in
// 18.8 s, the step in 15.2 s, the composite with TRACED_DISC in 19.6 s), and with one semicolon taken out
// of step_flat.ts exited 1, naming field.step and the line the driver stopped at; `mirrors` held 7 rows of
// 8, traceSweepFar waiting for B9 at 1.064377 where the model gives 1.063924; `step` printed, to the last
// digit, what step_lab.js, which it replaces, printed on the dev page for the same options. Once B9 took
// the card's arcsine out of the sweep's roots, `mirrors` held all 7 rows (traceSweepFar joined traceSweep):
// the sweep within 0.0000049 rad, the traced disc's crossings within 0.0000011 / r_s.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { findBrowser, openBrowser } from './chrome.mjs'
import { ON_LINUX } from './mirrors/on_linux.mjs'
import { podFirst } from './pod_first.mjs'
import { threads } from './threads.mjs'
import { getReady, takeTurn } from './turn.mjs'
import { programsOf, treeOf as treeAt } from './land_owes.mjs'
import { CACHE, compileAll } from './lab/hlsl_compile.mjs'
import { loopsOf } from './lab/hlsl_live.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const USAGE = 'node scripts/lab.mjs shaders [--moved <commit>]\n' +
  'node scripts/lab.mjs mirrors [<row> ...] [--widest 5] [--text]\n' +
  'node scripts/lab.mjs step [--frames 300] [--every 100] [--set \'<json>\'] [--records \'<json>\'] ...   (the header lists every option)\n' +
  'node scripts/lab.mjs disc [--frames 60] [--set \'<json>\']\n' +
  'node scripts/lab.mjs units [--frames 30] [--set \'<json>\']\n' +
  'node scripts/lab.mjs system [--frames 120] [--set \'<json>\'] [--cost]\n' +
  'node scripts/lab.mjs gas\n' +
  'node scripts/lab.mjs seek [--frames 240] [--at 120] [--preset <id>] [--set \'<json>\'] [--change <frame> --then \'<json>\'] [--seed 7]\n' +
  'node scripts/lab.mjs resume [--frames 200] [--at 60] [the rest as seek\'s]\n' +
  'node scripts/lab.mjs views [--preset <id>] [--set \'<json>\'] [--frames 400] [--cost]\n' +
  'node scripts/lab.mjs hlsl [<before> [<after>]] [--only <words>] [--keep <folder>] [--loops] [--gates <sum>]   (each a checkout\'s folder or a commit)\n' +
  'node scripts/lab.mjs sheet [--tables <names>] [--every 1] [--deep 4] [--far 5] [--beyond 0] [--keep <file>]'

// step's options: those that take a number, those that are said or not, those that take JSON
const STEP_NUMBERS = ['frames', 'every', 'count', 'half', 'radius', 'seed', 'collisions', 'pressure', 'delay', 'relativity', 'farClock', 'push', 'tick', 'aim', 'before', 'steps', 'gates']
const STEP_SWITCHES = ['shaderBirth', 'engine', 'slide', 'sheet']
const STEP_JSON = { set: 'settings', records: 'records', equator: 'equator', passes: 'passes' }

function stepOptions (args) {
  const opts = {}
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    const name = flag.replace(/^--/, '').replace(/-(\w)/g, (_, letter) => letter.toUpperCase())
    if (!flag.startsWith('--')) throw new Error(`step takes options only, got "${flag}"`)
    if (STEP_SWITCHES.includes(name)) {
      opts[name] = true
    } else if (STEP_NUMBERS.includes(name)) {
      opts[name] = Number(args[++i])
      if (!Number.isFinite(opts[name])) throw new Error(`${flag} takes a number`)
    } else if (name in STEP_JSON) {
      try {
        opts[STEP_JSON[name]] = JSON.parse(args[++i])
      } catch {
        throw new Error(`${flag} takes JSON`)
      }
    } else {
      throw new Error(`step has no option ${flag}`)
    }
  }
  if (opts.records && !(Array.isArray(opts.records) && opts.records.every(Array.isArray))) throw new Error('--records takes a list of particles, each a list of numbers')
  if (opts.equator && !(Array.isArray(opts.equator) && opts.equator.length === 9 && opts.equator.every(Number.isFinite))) throw new Error('--equator takes nine numbers')
  if (opts.passes && !(Array.isArray(opts.passes) && opts.passes.length === 2 && opts.passes.every(n => Number.isInteger(n) && n > 0))) throw new Error('--passes takes a pass\'s steps and the passes, two whole numbers: [450,8]')
  return opts
}

// The page's side with the scene's modules it imports, as one script that leaves `lab` on the page. The
// project's esbuild bundles it, as the audit bundles the registries, so the source is run as it stands
async function bundle () {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = fromRoot('esbuild')
  const built = await esbuild.build({
    entryPoints: [path.join(root, 'scripts', 'lab', 'page.js')],
    bundle: true, format: 'iife', globalName: 'lab', platform: 'browser', write: false, logLevel: 'silent'
  })
  return built.outputFiles[0].text
}

const seconds = value => `${value.toFixed(1).padStart(6)} s`
const indented = (text, by) => text.split('\n').map(line => by + line).join('\n')
// A number as short as it can be said and still be told from its neighbour
const short = value => (Number.isFinite(value) ? String(Number(value.toPrecision(7))) : String(value))

// The keys of the programs a commit's renderer hands the driver (land_owes.mjs)
async function programsAt (commit) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'space-lab-moved-'))
  try {
    return await programsOf(treeAt(commit, folder, root), root, folder, 'before')
  } finally {
    fs.rmSync(folder, { recursive: true, force: true })
  }
}

function tellShaders ({ programs, note, stood = 0 }) {
  for (const program of programs) {
    console.log(`${program.linked ? '  built ' : '  FAILED'} ${seconds(program.seconds)}  ${program.name}`)
    for (const { stage, compiled, log, lines } of program.said) {
      console.log(`    its ${stage} shader ${compiled ? 'compiled, and the driver said' : 'did not compile'}:`)
      console.log(indented(log, '      '))
      for (const { line, text } of lines) console.log(`      line ${line} is: ${text}`)
    }
    if (program.link && (!program.linked || program.said.length === 0)) console.log(`    the driver said of its link:\n${indented(program.link, '      ')}`)
  }
  const failed = programs.filter(program => !program.linked)
  if (failed.length > 0) {
    console.log(`VERDICT ${failed.length} of ${programs.length} programs did not build: ${failed.map(program => program.name).join(', ')}; ${note}`)
    return false
  }
  if (note) {
    console.log(`VERDICT not every program was built: ${note}`)
    return false
  }
  const old = programs.filter(program => program.old)
  if (old.length > 0) {
    console.log(`VERDICT ${old.length} of ${programs.length} programs are GLSL ES 1.00, whose gl_FragCoord is mediump: ${old.map(program => program.name).join(', ')}`)
    return false
  }
  const wide = programs.filter(program => program.samplers > 16)
  if (wide.length > 0) {
    console.log(`VERDICT ${wide.length} of ${programs.length} programs read more than the 16 samplers a shader may: ${wide.map(program => `${program.name} ${program.samplers}`).join(', ')}`)
    return false
  }
  const most = programs.reduce((one, other) => (other.samplers > one.samplers ? other : one), { samplers: 0 })
  if (most.samplers > 0) console.log(`  the most samplers a program reads: ${most.samplers}, ${most.name}`)
  console.log(`VERDICT every program builds: ${stood > 0 ? `${programs.length} whose text moved, ${stood} standing as they were built` : `${programs.length} of them`}`)
  return true
}

const gapLine = ({ gap, gives, input, values }) =>
  `${short(gap)} in ${gives}: ${short(values[0])} against ${short(values[1])} at ${Object.entries(input).map(([name, value]) => `${name} ${short(value)}`).join(', ')}`

// The programs' builds and the mirrors work the processor and wait for it: the card stood 3% busy over the 168 s of the
// mirrors (RTX 3070). So they run beside others' drawing, though never beside a measurement (getReady), and the mirrors
// in several browsers at once, each handed the next row as it ends one
const mirrorBrowsers = rows => Math.max(1, Math.min(8, rows, Math.floor(threads() / 2) - 1))
async function withBrowsers (count, script, act) {
  const browsers = []
  try {
    for (const one of await Promise.allSettled(Array.from({ length: count }, () => openBrowser()))) {
      if (one.status === 'fulfilled') browsers.push(one.value)
    }
    if (browsers.length === 0) throw new Error('no browser opened')
    const cards = await Promise.all(browsers.map(async browser => {
      await browser.evaluate(script)
      return browser.evaluate('lab.card()')
    }))
    console.log(`on ${cards[0]}`)
    return await act(browsers)
  } finally {
    await Promise.all(browsers.map(browser => browser.close()))
  }
}
async function mirrorsOver (browsers, named, opts) {
  const names = await browsers[0].evaluate(`lab.mirrorNames(${JSON.stringify(named)})`)
  const told = []
  let next = 0
  await Promise.all(browsers.map(async browser => {
    while (next < names.length) {
      const at = next++
      told[at] = JSON.parse(await browser.evaluate(`lab.run.mirrors(${JSON.stringify([names[at]])}, ${JSON.stringify(opts)})`))
    }
  }))
  return told.flat()
}

function tellMirrors (rows, { texts, widest }) {
  const broken = []
  const unjudged = []
  const waiting = []
  for (const row of rows) {
    const holds = !row.failed && row.over === 0
    const state = row.failed ? 'FAILED' : holds ? (row.waits ? `HOLDS, yet waits for ${row.waits}` : 'holds') : row.waits ? `waits for ${row.waits}` : 'DOES NOT HOLD'
    console.log(`${row.name}  ${state}  (${row.sides.join(' | ')}): ${row.law}`)
    if (row.failed) {
      console.log(indented(row.failed, '    '))
    } else {
      console.log(`    ${row.inputs} inputs, ${row.numbers} numbers; the widest gap ${short(row.widest[0].gap)} of the ${short(row.tolerance)} it may be${row.over > 0 ? `, and ${row.over} numbers are over it` : ''}`)
      // A row that holds tells its widest gap alone, unless more were asked for
      for (const one of row.widest.slice(0, row.over > 0 || widest !== undefined ? undefined : 1)) console.log(`      ${gapLine(one)}`)
    }
    for (const text of (texts && row.texts) || []) console.log(indented(text, '    | '))
    if (!holds && !row.failed && !row.waits && process.platform === 'linux' && ON_LINUX.includes(row.name)) unjudged.push(row.name)
    else if (row.failed || (!holds && !row.waits)) broken.push(row.name)
    else if (holds && row.waits) broken.push(`${row.name} (it holds: take its wait for ${row.waits} away)`)
    else if (row.waits) waiting.push(`${row.name} for ${row.waits}`)
  }
  const waits = `${waiting.length > 0 ? `; ${waiting.length} wait${waiting.length === 1 ? 's' : ''}: ${waiting.join(', ')}` : ''}${unjudged.length > 0 ? `; not judged on this driver: ${unjudged.join(', ')}` : ''}`
  if (broken.length > 0) {
    console.log(`VERDICT ${broken.length} of ${rows.length} mirrors ${broken.length === 1 ? 'does' : 'do'} not stand: ${broken.join(', ')}${waits}`)
    return false
  }
  console.log(`VERDICT the mirrors hold: ${rows.length - waiting.length - unjudged.length} of ${rows.length}${waits}`)
  return true
}

function discOptions (args) {
  const opts = {}
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--frames') {
      opts.frames = Number(args[++i])
      if (!(Number.isInteger(opts.frames) && opts.frames >= 1)) throw new Error('--frames takes a whole number, 1 or more')
    } else if (args[i] === '--set') {
      try {
        opts.settings = JSON.parse(args[++i])
      } catch {
        throw new Error('--set takes JSON')
      }
    } else if (args[i] === '--cost' && command === 'system') {
      opts.cost = true
    } else {
      throw new Error(`${command} has no option ${args[i]}`)
    }
  }
  return opts
}

// The samplers known to read a unit, each its own texture there, and the unit no sampler reads (units)
const UNIT_READERS = { title: ['u_title'], lineTable: ['u_flowLookup'] }
const UNIT_UNREAD = ['make']

function tellUnits (told) {
  console.log(`the Traced Disc preset with ${JSON.stringify(told.settings)} over it, ${told.frames} frames at 60 Hz`)
  const wrong = []
  if (told.error !== 0) wrong.push(`the context said error ${told.error}`)
  for (const { unit, samplers } of told.units) {
    const owner = new Map()
    for (const { sampler, textures } of samplers) {
      console.log(`  ${unit}: ${sampler} read ${textures.map(({ texture, draws }) => `texture ${texture} in ${draws} draws`).join(', ')}`)
      if (UNIT_UNREAD.includes(unit)) wrong.push(`${sampler} read the ${unit} unit, which no sampler reads`)
      if (textures.length > 1) wrong.push(`${sampler} read ${textures.length} textures on the ${unit}'s unit`)
      for (const { texture } of textures) {
        if (owner.has(texture) && owner.get(texture) !== sampler) wrong.push(`${owner.get(texture)} and ${sampler} read one texture on the ${unit}'s unit`)
        owner.set(texture, sampler)
      }
    }
    for (const name of UNIT_READERS[unit] ?? []) if (!samplers.some(({ sampler }) => sampler === name)) wrong.push(`no draw read ${name}`)
  }
  if (wrong.length > 0) {
    console.log(`VERDICT a unit is read bound to the wrong texture: ${wrong.join('; ')}`)
    return false
  }
  console.log('VERDICT every sampler on the units watched reads its own texture')
  return true
}

// What the traced disc's map must hold to hold the flow (disc's thresholds, each said in the header)
const DISC_COVERED = 0.01
const DISC_INSIDE = 0.02
const DISC_FAR = 0.5
const DISC_EIGHTH = 1 / 32

const percent = value => `${(100 * value).toFixed(value < 0.01 ? 2 : 1)}%`

function tellDisc (disc) {
  const looked = `the Traced Disc preset${disc.settings ? ` with ${disc.settings} over it` : ''}, ${disc.frames} frames at 60 Hz`
  console.log(`${looked}: the disc traced in ${disc.traced} of them`)
  const wrong = []
  if (disc.error !== 0) wrong.push(`the context said error ${disc.error}`)
  if (disc.traced === 0) {
    wrong.push('the scene traced no disc, so drew no map')
  } else if (disc.covered === undefined) {
    wrong.push('its map could not be read off its unit')
  } else {
    const texels = disc.size * disc.size
    console.log(`its map, ${disc.size} texels across ${short(2 * disc.reach)} radii: ${disc.covered} texels covered (${percent(disc.covered / texels)}, ${percent(DISC_COVERED)} at least), light ${Math.round(disc.light)}`)
    console.log(`  inside the horizon: ${percent(disc.inside)} of the light (${percent(DISC_INSIDE)} at most)`)
    console.log(`  its radii, the 2nd to the 98th hundredth of the light: ${disc.inner.toFixed(2)} to ${disc.outer.toFixed(2)} radii, the far edge ${(disc.outer / disc.reach).toFixed(2)} of the map's reach (${DISC_FAR} at least)`)
    const least = Math.min(...disc.eighths)
    console.log(`  by eighths of the turn: ${disc.eighths.map(percent).join(' ')} (${percent(DISC_EIGHTH)} each at least)`)
    if (disc.covered < DISC_COVERED * texels) wrong.push(`the map is empty: ${disc.covered} texels covered`)
    if (disc.inside > DISC_INSIDE) wrong.push(`its light is gathered in its middle: ${percent(disc.inside)} inside the horizon`)
    if (disc.outer < DISC_FAR * disc.reach) wrong.push(`its light falls short of the flow: its far edge at ${disc.outer.toFixed(3)} radii of the ${disc.reach.toFixed(2)} the map reaches`)
    if (least < DISC_EIGHTH) wrong.push(`its light is lopsided: an eighth of the turn holds ${percent(least)}`)
  }
  if (wrong.length > 0) {
    console.log(`VERDICT the traced disc's map does not hold the flow: ${wrong.join('; ')}`)
    return false
  }
  console.log('VERDICT the traced disc\'s map holds the flow: round the hole, outside the horizon, out to its reach')
  return true
}

// The scenes system runs: a list of bodies each, what stands at their centre, and whether it is the resting matter it reads
const COMPANION = { name: 'Companion', mass: 0.5, closest: 12, radius: 0.5 }
const LIGHT_BODY = { name: 'Planet', mass: 0.02, closest: 5, phase: 90, radius: 0.1 }
const PAIR = { companionSize: 0.4, companionDistance: 2.5, fieldOrbitRadius: 8 }
const PAIRED = [{ ...COMPANION, closest: 18 }, { ...LIGHT_BODY, closest: 9 }]
const SYSTEM_SCENES = [
  { name: 'a lone hole, the bodies weightless', bodies: [COMPANION, LIGHT_BODY].map(body => ({ ...body, mass: body.mass * 1e-9 })), weightless: true },
  { name: 'a lone hole, a neutron star of half its mass and a planet of a fiftieth', bodies: [{ ...COMPANION, face: 'neutron' }, LIGHT_BODY] },
  { name: 'a lone hole a neighbour star of 0.7 of its mass feeds', bodies: [{ name: 'Neighbour', face: 'donor', mass: 0.7, radius: 9, closest: 14, heat: 4100 }] },
  { name: 'a pair, the bodies weightless', bodies: PAIRED.map(body => ({ ...body, mass: body.mass * 1e-9 })), settings: PAIR, nearest: 14, weightless: true },
  { name: 'a pair, the two farther out', bodies: PAIRED, settings: PAIR, nearest: 14 },
  { name: 'no hole, a star and a companion of half its mass', bodies: [{ name: 'Star', mass: 1, radius: 4 }, COMPANION], settings: { blackHoleSize: 0 }, nearest: 30 },
  // Near enough for much matter to reach it, which is judged by its surface alone: matter that passes so near a heavy body is
  // thrown about, and a hair of the step's grows to a hundredth of its way
  { name: 'a neutron star close beside a hole', bodies: [{ ...COMPANION, face: 'neutron', closest: 7, radius: 1.5 }, LIGHT_BODY], settings: { numParticles: 20000 }, surface: true },
  {
    name: 'two neutron stars in the stead of a pair\'s holes', settings: { ...PAIR, numParticles: 20000, fieldOrbitRadius: 4 }, nearest: 14,
    bodies: [...PAIRED, { name: 'First', face: 'neutron', stead: 'main', mass: 0, radius: 1.14 }, { name: 'Second', face: 'neutron', stead: 'second', mass: 0, radius: 0.8 }]
  },
  { name: 'matter past every reach', bodies: [COMPANION, LIGHT_BODY], settings: { gravityReach: 0.5, fieldOrbit: 0 }, rests: true }
]
// How far off the module the card may have matter, as a share of its distance (the step's own pieces leave it so far with
// weightless bodies) and of what the bodies moved it by, and how far matter at rest may go, as a share of the centre's way
const SYSTEM_GAP = 2e-3
const SYSTEM_SHARE = 0.1
const SYSTEM_REST = 5e-3
// How far inside a neutron star's surface matter may stand, a share of its radius: a piece of its last step
const SYSTEM_INSIDE = 0.02

// What --cost times: the flight and matter in orbit, few particles and the most
const COST_SCENES = [
  ['the defaults', {}], ['24 000 in orbit', { fieldOrbit: 1, baseSpeed: 0 }],
  ['the defaults at 200 000', { numParticles: 200000 }], ['200 000 in orbit', { numParticles: 200000, fieldOrbit: 1, baseSpeed: 0 }]
]
const COST_COUNTS = [0, 2, 5, 16]

function tellSystemCost (scenes) {
  for (const [name, rows] of scenes) {
    const [none] = rows
    console.log(`${name}: ${Math.round(none.whole)} us a frame with no body, ${Math.round(none.handed)} of it the main thread's`)
    for (const { count, whole, handed } of rows.slice(1)) console.log(`  ${count} bodies: +${Math.round(whole - none.whole)} us, +${Math.round(handed - none.handed)} of it the main thread's`)
  }
  console.log('VERDICT a frame timed with a star system and without')
  return true
}

function tellSystem (scenes) {
  const wrong = []
  for (const scene of scenes) {
    console.log(`${scene.name}: ${scene.frames} frames, ${scene.bodies} bodies there${scene.gone.length > 0 ? ` (taken: ${scene.gone.join(', ')})` : ''}, the centre moved ${short(scene.centre)} r_s`)
    if (scene.error !== 0) wrong.push(`the context said error ${scene.error} in ${scene.name}`)
    if (scene.rests) {
      console.log(`  ${scene.resting} particles past every reach went ${short(scene.slid)} r_s in the scene, all but a hundredth of them ${short(scene.slidMost)} at the most`)
      if (!(scene.resting > 0)) wrong.push('no matter was past every reach')
      if (!(scene.centre > 1)) wrong.push(`the centre went ${short(scene.centre)} r_s only`)
      if (scene.slidMost > SYSTEM_REST * scene.centre) wrong.push(`matter at rest went ${percent(scene.slidMost / scene.centre)} of the centre's way`)
      continue
    }
    console.log(`  the module's own centre beside the scene's: ${short(scene.sync)} r_s`)
    if (scene.sync > 1e-4) wrong.push(`the module flew another system in ${scene.name}`)
    let compared = scene.surface ? 1 : 0
    for (const kind of scene.surface ? [] : ['orbit', 'flight']) {
      const { count, gap, worst, moved, movedMost, reach } = scene[kind]
      if (count === 0) continue
      compared += count
      console.log(`  ${kind}, ${count} particles within ${short(reach)} r_s: the card off the module by ${gap.toExponential(1)} of their distance (${worst.toExponential(1)} at the most); the bodies moved them by ${moved.toExponential(1)} (${movedMost.toExponential(1)})`)
      if (gap > SYSTEM_GAP) wrong.push(`the card has ${kind} matter ${gap.toExponential(1)} of its distance off in ${scene.name}`)
      if (!scene.weightless && gap > SYSTEM_SHARE * moved) wrong.push(`the card parts ${kind} matter by ${percent(gap / moved)} of what the bodies move it in ${scene.name}`)
    }
    for (const { name, surface, nearest, near } of scene.surfaces) {
      console.log(`  ${name}, its surface ${short(surface)} r_s out: ${near} particles within twice that, the nearest ${short(nearest)} of it from its middle`)
      if (nearest < 1 - SYSTEM_INSIDE) wrong.push(`matter stands ${percent(1 - nearest)} inside the surface of ${name} in ${scene.name}`)
      if (!(near > 0) && scene.surface) wrong.push(`no matter came near ${name} in ${scene.name}`)
    }
    if (compared === 0) wrong.push(`no matter was near the centre in ${scene.name}`)
  }
  if (wrong.length > 0) {
    console.log(`VERDICT the step does not move matter among the bodies as the module does: ${wrong.join('; ')}`)
    return false
  }
  console.log('VERDICT the step moves matter among the bodies as the module does, and what no body reaches rests')
  return true
}

// The pairs gas runs: the stream alone before it has reached the body, of a light neighbour, one of 0.7 and one heavier than the body;
// a disc fed for thirty turns; and a body the stream does not miss
const GAS_CASES = [
  ...[[0.2, 0.16], [0.7, 0.145], [2, 0.13]].map(([ratio, fed]) => ({ name: `the first gas of a neighbour of ${ratio}`, ratio, inner: 0.03, well: 0.01, fed, asks: ['mass', 'strays'] })),
  { name: 'a disc fed for thirty turns', ratio: 0.7, inner: 0.03, well: 0.0101, fed: 30, asks: ['light'] },
  { name: 'the same pair at six turns', ratio: 0.7, inner: 0.03, well: 0.0101, fed: 6, asks: ['round', 'again'] },
  { name: 'a body too wide to miss', ratio: 0.7, inner: 0.082, well: 0.0275, fed: 3, asks: ['round'] }
]
function tellGas ({ results, error }) {
  const wrong = error === 0 ? [] : [`the context said error ${error}`]
  const holds = (name, what, value, least, most) => {
    const held = value >= least && value <= most
    console.log(`  ${what}: ${short(value)} (${least} to ${most})${held ? '' : ', NOT held'}`)
    if (!held) wrong.push(`${name}: ${what} ${short(value)}`)
  }
  results.forEach(({ whole, mass, strays, rate, light, round, again }, k) => {
    const { name } = GAS_CASES[k]
    console.log(name)
    if (!whole) wrong.push(`${name}: a number that is none`)
    if (mass !== undefined) holds(name, 'what the grid gains over what the star lets go', mass, 0.95, 1.15)
    if (strays !== undefined) holds(name, 'the stream\'s middle off a falling thing\'s way, radians', strays, 0, 0.06)
    if (rate !== undefined) holds(name, 'what falls in over what comes', rate, 0.6, 1.4)
    if (light !== undefined) holds(name, 'the disc\'s light over what its fall gives it', light, 0.85, 1.15)
    if (round !== undefined) holds(name, 'the share of the gas behind the body', round, ...(k === GAS_CASES.length - 1 ? [0, 0.02] : [0.3, 0.6]))
    if (again !== undefined) holds(name, 'bytes that differ run a second time', again, 0, 0)
  })
  console.log(wrong.length > 0 ? `VERDICT the gas does not hold: ${wrong.join('; ')}` : 'VERDICT the gas keeps its mass, falls as a body does, shines by what it falls and is the same every time')
  return wrong.length === 0
}

function tellStep (lines) {
  for (const line of lines) console.log(line)
  console.log(`VERDICT stepped: ${lines.length} lines read back`)
  return true
}

// hlsl: the trees to read, each a checkout's folder or a commit, this checkout when none is named
// The scenes seek runs when given none: the page's defaults; a star torn with its Star Index changed the
// frame after the copy (the stars' table of mass and the index it was made for); the merger over the sheet,
// copied before the two meet (the sheet's rows of the merged hole's wave and what they were laid for); the
// sheet with its marks, beams and photons, which the module scratch of space_grid.ts, beams.ts and
// sheet_marks.ts serves; a star system, whose layer the copy leaves out and draws again; a film's hole cut to another
// place after the copy, whose step of the field reads where it stood. A scene that `waits` for a package of
// docs/physics_plan.md is known not to hold until it lands: it is told and fails nothing, and fails the run once it
// holds, so that package takes the wait away
const SEEK_SCENES = [
  { name: 'the defaults' },
  { name: 'a torn star whose Star Index changes after the copy', preset: 'tidal-disruption', frames: 300, at: 150, change: 150, then: { orbitStarIndex: 1.5 } },
  { name: 'the merger over the sheet, copied before the two meet', preset: 'merger', frames: 1500, at: 300 },
  { name: 'a star system, one body of it taken after the copy', settings: { starSystem: JSON.stringify([{ name: 'Star', mass: 0.02, radius: 0.7, closest: 6, tilt: 70, heat: 5800 }, { name: 'World', mass: 0.001, radius: 0.5, closest: 5, tilt: 80, phase: 120, color: '#4f7fb0' }, { name: 'Falls', mass: 0.0001, radius: 0.2, closest: 0.3, eccentricity: 1, tilt: 60, phase: -120 }]) }, frames: 240, at: 100 },
  { name: 'the sheet with its marks, beams and photons', preset: 'gravity-well', settings: { lightPath: 1, lightPathStraight: 1, spinAxisLine: 1, dragRings: 1, gridBeams: 1, gridFront: 1, gridFrontPhotons: 1, blackHoleSpin: 0.9 }, frames: 240, at: 100, change: 100, then: { gridBeamX: -8, gridFrontX: -6 } },
  { name: 'a film whose hole is cut aside after the copy', settings: { fieldOrbit: 0.5 }, filmed: true, frames: 200, at: 100, change: 130, then: { blackHoleX: 0.3, blackHoleY: 0.6 } },
  { name: 'a second view over a pair', settings: { companionSize: 0.7, orbitCount: 6 }, filmed: true, second: { camera: { cameraPitch: 80, cameraSpin: 30 } } },
  { name: 'a second view that begins after the copy', settings: { fieldOrbit: 0.5, flowA: 0.5 }, filmed: true, second: { from: 150, camera: { cameraPitch: 80 } } }
]

// The scenes `views` runs when given none, which together use what a view holds: the field and the ring's light, the stars'
// traces and the flows on the sheet, a star system's layer with a neutron star's beams, a galaxy under the trails, a blast
// round a moving pair, the traced disc with a finish, and a camera that moves by itself
const VIEW_SCENES = [
  { name: 'the defaults, the camera swaying and circling', settings: { cameraFloat: 3, cameraSpin: 40, cameraOwnSpeed: 1 } },
  { name: 'stars, flows and matter on the sheet', settings: { orbitCount: 8, flowA: 0.6, gridSheet: 0.6, gridRide: 0.5, gridLensed: 0.5, blackHoleSpin: 0.9, spinAxisLine: 1 } },
  { name: 'a pulsar', preset: 'pulsar' },
  { name: 'a spiral galaxy', preset: 'spiral-galaxy' },
  { name: 'a pair that turns', settings: { companionSize: 0.7, companionSpeed: 1 } },
  // (its echo takes a fifth of a second a frame, and with no field there is no first light to wait out)
  { name: 'a blast round a pair that moves, no field', settings: { companionSize: 0.7, companionSpeed: 1, blast: 2, fieldEnabled: false }, frames: 20 },
  { name: 'the traced disc, bloomed and graded', preset: 'traced-disc', settings: { bloom: 0.6, gradeContrast: 1.3, filmGrain: 0.3 } }
]
const VIEW_COSTS = [
  { name: 'the defaults' }, { name: 'the defaults at 200 000', settings: { numParticles: 200000 } }, { name: 'a pair', settings: { companionSize: 0.7, companionSpeed: 1, fieldOrbit: 0.5 } }
]
const COST_WINDOWS = [null, { x: 0.8, y: 0.2, width: 0.34, height: 0.34 }, { x: 0.75, y: 0.5, width: 0.5, height: 1 }]

function viewsOptions (args) {
  const opts = {}
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--cost') opts.cost = true
    else if (args[i] === '--preset') opts.preset = args[++i]
    else if (args[i] === '--set') opts.settings = JSON.parse(args[++i])
    else if (args[i] === '--frames' && Number(args[i + 1]) > 0) opts.frames = Number(args[++i])
    else throw new Error(`views has no option ${args[i]}`)
  }
  const { cost = false, frames, ...own } = opts
  const scenes = Object.keys(own).length > 0 ? [{ name: 'the scene given', ...own }] : cost ? VIEW_COSTS : VIEW_SCENES
  return { cost, scenes: scenes.map(scene => ({ ...scene, ...frames && { frames } })) }
}

function tellViews (results) {
  const wrong = []
  const told = ({ bytes, most }) => bytes === 0 ? 'the same bytes' : `${bytes} bytes apart, by ${most} at most`
  for (const { name, frames, own, beside, window, matter, error } of results) {
    console.log(`${name}, ${frames} frames: its own camera seen again: ${told(own)}; beside another camera's window: ${told(beside)}; the matter ${matter ? 'the same' : 'ANOTHER'}`)
    if (own.bytes > 0) wrong.push(`${name}: the second view of one camera is another picture`)
    if (beside.bytes > 0) wrong.push(`${name}: a second view moves the first`)
    if (window === 0) wrong.push(`${name}: another camera's window shows what the first's did, so no second view was drawn`)
    if (!matter) wrong.push(`${name}: a second view moves the matter`)
    if (error !== 0) wrong.push(`${name}: the context said error ${error}`)
  }
  console.log(wrong.length > 0 ? `VERDICT a second view does not hold: ${wrong.join('; ')}` : `VERDICT a second view of one camera is the first's picture, and another's moves nothing of it, in ${results.length} scenes`)
  return wrong.length === 0
}

function tellViewsCost (results) {
  for (const { name, particles, runs } of results) {
    const [alone] = runs
    for (const { window, frame, main } of runs) {
      const what = window ? `a window of ${window.width} by ${window.height}` : 'one view'
      console.log(`${name}, ${particles} particles, ${what}: ${frame.toFixed(2)} ms a frame${window ? ` (+${(frame - alone.frame).toFixed(2)})` : ''}, ${main.toFixed(2)} of them the main thread's`)
    }
  }
  console.log('VERDICT the cost of a second view, told')
  return true
}

// The scenes resume runs when given none: each of the card's own memories in a scene it works in, the trails and the ring's
// light, a torn star's table, a merged pair's ring on the sheet, the bodies of every face, the marks, the blast's echo round
// a moving pair, the traced disc's map
const row = body => JSON.stringify([body].flat())
const RESUME_SCENES = [
  { name: 'the defaults', frames: 260, at: 60, dark: true },
  { name: 'a star torn after the copy', preset: 'tidal-disruption', frames: 150, at: 60 },
  { name: 'two holes merged before the copy, over the sheet', preset: 'merger', settings: { companionDistance: 3 }, frames: 130, at: 100 },
  { name: 'a star seen near, a moon before it and a mapped world', settings: { starSystem: row([{ name: 'Sun', face: 'sun', mass: 0.0001, radius: 2, closest: 9 }, { name: 'Moon', mass: 0.00001, radius: 0.5, closest: 7 }, { name: 'Earth', face: 'planet', radius: 1, closest: 12 }]) }, frames: 100, at: 60 },
  { name: 'a neutron star fed by a neighbour', settings: { starSystem: row([{ name: 'Dead', face: 'neutron', stead: 'main', radius: 1.35 }, { name: 'Neighbour', face: 'donor', mass: 0.7, radius: 9, closest: 20, heat: 4100 }]), neutronBeam: 1, orbitCount: 3 }, frames: 100, at: 60 },
  { name: 'a hole a neighbour\'s disc fills', settings: { blackHoleSize: 1, systemSpeed: 1, donorFed: 1, starSystem: row({ name: 'Neighbour', face: 'donor', mass: 0.7, radius: 17, closest: 38, heat: 4100 }) }, frames: 100, at: 60 },
  { name: 'the sheet with its marks, beams and photons', preset: 'gravity-well', settings: { lightPath: 1, spinAxisLine: 1, dragRings: 1, gridBeams: 1, gridFront: 1, gridFrontPhotons: 1, blackHoleSpin: 0.9 }, frames: 100, at: 60 },
  { name: 'a blast round a moving pair, in dust', settings: { companionSize: 0.5, blast: 2, supernova: 1, dustVolume: 1, bloom: 1 }, frames: 100, at: 60 },
  { name: 'the traced disc round a spin', settings: { flowA: 1, flowTrace: 1, blackHoleSpin: 0.9, fieldOrbit: 0.5 }, frames: 100, at: 60 },
  { name: 'a second view over a pair', settings: { companionSize: 0.7, orbitCount: 6 }, filmed: true, second: { camera: { cameraPitch: 80, cameraSpin: 30 } }, frames: 240, at: 73, dark: true }
]

function seekOptions (args, scenes = SEEK_SCENES) {
  const opts = {}
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    const name = flag.replace(/^--/, '')
    if (['frames', 'at', 'change', 'seed'].includes(name)) {
      opts[name] = Number(args[++i])
      if (!Number.isInteger(opts[name])) throw new Error(`${flag} takes a whole number`)
    } else if (name === 'preset') {
      opts.preset = args[++i]
    } else if (name === 'set' || name === 'then') {
      try {
        opts[name === 'set' ? 'settings' : 'then'] = JSON.parse(args[++i])
      } catch {
        throw new Error(`${flag} takes JSON`)
      }
    } else {
      throw new Error(`seek has no option ${flag}`)
    }
  }
  if ((opts.then === undefined) !== (opts.change === undefined)) throw new Error('--then and --change go together: what changes, and from which frame')
  const own = opts.preset !== undefined || opts.settings !== undefined || opts.then !== undefined
  return own ? [{ name: 'the scene given', ...opts }] : scenes.map(scene => ({ ...scene, seed: opts.seed, frames: opts.frames ?? scene.frames, at: opts.at ?? scene.at }))
}

function tellResume (results) {
  const wrong = []
  for (const { name, frames, at, results: files, error } of results) {
    for (const { light, size, held, ms, back, last, apart, differ, error: laid } of files) {
      const cost = `${short(size / 1e6)} MB, asked in ${short(held)} ms and here in ${short(ms)}, laid back in ${short(back)}`
      if (!light) {
        console.log(`${name}, without the trails: ${cost}; ${last < 0 ? 'every frame after is the same' : last + 1 < apart.length ? `the same bytes from frame ${last + 2} after the copy on` : `not the same by frame ${apart.length}`} (bytes apart at frames 1, 31, 61, 91, 121: ${[0, 30, 60, 90, 120].map(k => apart[k]?.[0] ?? '-').join(', ')})`)
        continue
      }
      console.log(`${name}: the copy after frame ${at} of ${frames}, ${cost}`)
      const first = apart.findIndex(([bytes]) => bytes > 0)
      console.log(`  frames that part: ${apart.filter(([bytes]) => bytes > 0).length}${first < 0 ? '' : `, the first ${first + 1} after the copy by ${apart[first][0]} bytes, ${apart[first][1]} at most`}; numbers apart at the last: ${differ.length}`)
      for (const { path, played, sought } of differ.slice(0, 8)) console.log(`    ${path}: played ${played}, gone on ${sought}`)
      if (first >= 0 || differ.length > 0) wrong.push(name)
      if (error !== 0 || laid !== 0) wrong.push(`${name}: a context said error ${error || laid}`)
    }
  }
  console.log(wrong.length > 0 ? `VERDICT a scene that goes on from a file draws another frame than the one that left it: ${wrong.join('; ')}` : `VERDICT a scene just made goes on from a file as the scene that left it, in ${results.length} scenes`)
  return wrong.length === 0
}

function tellSeek (results) {
  const wrong = []
  for (const result of results) {
    const told = `${result.name}: ${result.frames} frames, the copy after frame ${result.at}${result.change >= 0 ? `, ${JSON.stringify(result.then)} from frame ${result.change}` : ''}`
    console.log(`${told}: ${result.numbers} numbers of measure() and the frame at second ${short(result.time)}`)
    console.log(`  numbers apart: ${result.differ.length}; the frame's bytes apart: ${result.bytes}${result.bytes > 0 ? `, by ${result.most} at most, within x ${result.box[0]} to ${result.box[2]} and y ${result.box[1]} to ${result.box[3]} of the frame` : ''}`)
    for (const { path, played, sought } of result.differ.slice(0, 12)) console.log(`    ${path}: played ${played}, sought ${sought}`)
    if (result.differ.length > 12) console.log(`    and ${result.differ.length - 12} more`)
    const apart = result.differ.length > 0 || result.bytes > 0
    if (result.error !== 0) wrong.push(`${result.name}: the context said error ${result.error}`)
    if (result.waits) {
      console.log(`  waits for ${result.waits}${apart ? '' : ', and holds: take the wait away'}`)
      if (!apart) wrong.push(`${result.name}: holds, and still waits for ${result.waits}`)
    } else if (apart) {
      wrong.push(`${result.name}: ${result.differ.length} numbers and ${result.bytes} bytes apart`)
    }
  }
  if (wrong.length > 0) {
    console.log(`VERDICT a seek shows another frame than the play: ${wrong.join('; ')}`)
    return false
  }
  const waiting = results.filter(result => result.waits).length
  console.log(`VERDICT a seek and a play give one measure() and one frame, in ${results.length - waiting} scenes${waiting > 0 ? ` (${waiting} waiting for its package)` : ''}`)
  return true
}

function hlslOptions (args) {
  const opts = { trees: [], only: [], keep: null, loops: false, gates: null }
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--only') opts.only = (args[++i] ?? '').split(',').map(word => word.trim()).filter(Boolean)
    else if (args[i] === '--loops') opts.loops = true
    else if (args[i] === '--gates') opts.gates = Number(args[++i])
    else if (args[i] === '--keep') opts.keep = path.resolve(args[++i] ?? '')
    else if (args[i].startsWith('--')) throw new Error(`hlsl has no option ${args[i]}`)
    else opts.trees.push(args[i])
  }
  if (opts.trees.length > 2) throw new Error('hlsl reads one tree or compares two: the one before, then the one after')
  if (opts.trees.length === 0) opts.trees.push(root)
  return opts
}

// sheet's options: the tables, how sparse the search and the front, the front's halvings, a file
function sheetOptions (args) {
  const opts = {}
  const whole = (flag, value, least) => {
    const number = Number(value)
    if (!(Number.isInteger(number) && number >= least)) throw new Error(`${flag} takes a whole number from ${least}`)
    return number
  }
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]
    if (flag === '--tables') opts.tables = (args[++i] ?? '').split(',').map(word => word.trim()).filter(Boolean)
    else if (flag === '--every') opts.every = whole(flag, args[++i], 1)
    else if (flag === '--deep' || flag === '--far' || flag === '--beyond') opts.front = { ...opts.front, [flag.slice(2)]: whole(flag, args[++i], 0) }
    else if (flag === '--keep') opts.keep = path.resolve(args[++i] ?? '')
    else throw new Error(`sheet has no option ${flag}`)
  }
  return opts
}

// A tree's src/: a folder as it stands, or a commit's, written out of git into the temporary folder once
function treeOf (name) {
  const own = path.resolve(name)
  if (fs.existsSync(path.join(own, 'src', 'lib', 'particle_renderer.ts'))) return { label: own === root ? 'this checkout' : path.basename(own), tree: own }
  let sha
  try {
    sha = execFileSync('git', ['rev-parse', '--verify', '--short', `${name}^{commit}`], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    throw new Error(`${name} is neither a checkout's folder nor a commit`)
  }
  const tree = path.join(fs.realpathSync.native(os.tmpdir()), 'space-hlsl-trees', sha)
  if (!fs.existsSync(path.join(tree, 'src', 'lib', 'particle_renderer.ts'))) {
    fs.rmSync(tree, { recursive: true, force: true })
    fs.mkdirSync(tree, { recursive: true })
    const archive = path.join(tree, 'src.tar')
    execFileSync('git', ['archive', '--format=tar', '-o', archive, sha, 'src'], { cwd: root })
    // By its name in its own folder: Git Bash's tar reads "C:" in a path as a host
    execFileSync('tar', ['-xf', 'src.tar'], { cwd: tree })
    fs.rmSync(archive)
  }
  return { label: sha, tree }
}

// The page's side bundled with a tree's renderer: `scene` is that tree's particle_renderer.ts, and what it
// imports from packages is found in this checkout's
async function bundleTree (tree) {
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = fromRoot('esbuild')
  const built = await esbuild.build({
    entryPoints: [path.join(root, 'scripts', 'lab', 'hlsl.js')],
    bundle: true, format: 'iife', globalName: 'hlsl', platform: 'browser', write: false, logLevel: 'silent',
    alias: { scene: path.join(tree, 'src', 'lib', 'particle_renderer.ts') }, nodePaths: [path.join(root, 'node_modules')]
  })
  return built.outputFiles[0].text
}

// What a shader's assembly is told by, in the order printed
const HLSL_COLUMNS = [['temps', 'temps'], ['slots', 'slots'], ['math', 'math'], ['divisions', 'div'], ['selects', 'movc'], ['branches', 'if'], ['loops', 'loop']]
const hlslRow = result => HLSL_COLUMNS.map(([key]) => result[key])
// A shader of a full-screen quad or a copy, too small to tell anything by
const TRIVIAL_SLOTS = 4
// A loop --loops prints: one of more slots than this, where a value kept through it holds a register its whole run
const LOOP_SLOTS = 100
// A shader's long loops, a line each: where it stands in the assembly, its slots, and the components live into it
// and at the most inside it (lab/hlsl_live.mjs)
const loopLines = job => job.result.asm ? loopsOf(fs.readFileSync(job.result.asm, 'utf8')).filter(loop => loop.slots > LOOP_SLOTS) : []
const loopText = loop => `the loop of lines ${loop.from} to ${loop.to}, ${loop.slots} slots: ${loop.into} components live into it, ${loop.most} at the most inside`

async function hlsl (opts) {
  const sides = opts.trees.map(treeOf)
  const bundles = []
  for (const side of sides) bundles.push(await bundleTree(side.tree))
  // Translating draws nothing and links nothing, so Direct3D's compiler never runs in Chrome; its browser starts
  // as a job getting ready, never beside a measurement, and takes no turn
  const read = await getReady(async () => {
    const browser = await openBrowser({ flags: ['--enable-privileged-webgl-extensions'], draws: false })
    try {
      const card = await browser.evaluate('(() => { const gl = document.createElement("canvas").getContext("webgl2"); const info = gl && gl.getExtension("WEBGL_debug_renderer_info"); return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "a card it does not name" })()')
      const chrome = await browser.evaluate('navigator.userAgent.match(/Chrome\\/[\\d.]+/)?.[0] ?? navigator.userAgent')
      const texts = []
      for (const script of bundles) {
        await browser.evaluate(script)
        texts.push(JSON.parse(await browser.evaluate(`JSON.stringify(hlsl.translate(${opts.gates ?? 'undefined'}))`)))
      }
      return { card, chrome, texts }
    } finally {
      await browser.close()
    }
  }, undefined, { draws: false })
  console.log(`ANGLE's HLSL from ${read.chrome} on ${read.card}`)
  const failed = []
  const jobs = []
  sides.forEach((side, at) => {
    const { programs, note } = read.texts[at]
    if (note) failed.push(`${side.label}: ${note}`)
    // Two programs of one name (prepare's two tables) are told apart by their order
    const seen = new Map()
    side.shaders = []
    for (const program of programs) {
      const times = (seen.get(program.name) ?? 0) + 1
      seen.set(program.name, times)
      const name = times > 1 ? `${program.name} #${times}` : program.name
      if (opts.only.length > 0 && !opts.only.some(word => name.includes(word))) continue
      for (const shader of program.shaders) {
        if (!shader.compiled) {
          failed.push(`${side.label}: ${name}'s ${shader.stage} shader did not compile: ${shader.log}`)
          continue
        }
        const job = { side: at, key: `${name} (${shader.stage})`, stage: shader.stage, hlsl: shader.hlsl }
        side.shaders.push(job)
        jobs.push(job)
      }
    }
  })
  // --only words that name no program read nothing, which a comparison would take for "no shader costs more"
  if (opts.only.length > 0 && jobs.length === 0) {
    const names = read.texts.flatMap(text => text.programs.map(program => program.name))
    console.log(`VERDICT --only ${opts.only.join(',')} names no program; the words, split at commas, are parts of these names: ${[...new Set(names)].join(', ')}`)
    return false
  }
  console.log(`compiling ${jobs.length} shaders with fxc /O3, below normal priority, those compiled before read from ${CACHE}`)
  const began = Date.now()
  const fxc = await compileAll(jobs, findBrowser())
  const fresh = jobs.filter(job => job.result && !job.result.cached).length
  console.log(`${fxc}: ${fresh} compiled, ${jobs.length - fresh} read from before, ${((Date.now() - began) / 1000).toFixed(0)} s`)
  for (const job of jobs) if (job.result.error) failed.push(`${sides[job.side].label}: fxc refused ${job.key}: ${job.result.error} (the text: ${job.result.hlsl})`)
  if (opts.keep) {
    for (const [at, side] of sides.entries()) {
      const folder = path.join(opts.keep, sides.length > 1 ? `${at === 0 ? 'before' : 'after'}-${side.label.replace(/[^\w.-]/g, '_')}` : side.label.replace(/[^\w.-]/g, '_'))
      fs.mkdirSync(folder, { recursive: true })
      for (const job of side.shaders) {
        const file = path.join(folder, job.key.replace(/[^\w.-]+/g, '_'))
        fs.writeFileSync(`${file}.hlsl`, job.filled)
        if (job.result.asm) fs.copyFileSync(job.result.asm, `${file}.asm`)
      }
    }
    console.log(`each shader's HLSL and assembly written into ${opts.keep}`)
  }
  const pad = (text, width) => String(text).padStart(width)
  const header = `${HLSL_COLUMNS.map(([, title]) => pad(title, 6)).join(' ')} ${pad('fxc s', 7)}  shader`
  const written = result => `  (the HLSL writes ${result.written.branches} if, ${result.written.loops} loops)`
  if (sides.length === 1) {
    const [side] = sides
    console.log(`\n${side.label}: what each shader compiles to; if and loop are the branches and loops the assembly keeps, movc the selects a flattened branch leaves`)
    console.log(header)
    const small = []
    for (const job of side.shaders) {
      if (job.result.error) continue
      if (job.result.slots <= TRIVIAL_SLOTS) {
        small.push(job.key)
        continue
      }
      console.log(`${hlslRow(job.result).map(value => pad(value, 6)).join(' ')} ${pad(job.result.seconds.toFixed(1), 7)}  ${job.key}${written(job.result)}`)
      if (opts.loops) for (const loop of loopLines(job)) console.log(`         ${loopText(loop)}`)
    }
    if (small.length > 0) console.log(`and ${small.length} shaders of ${TRIVIAL_SLOTS} slots or fewer (a full-screen quad, a copy)`)
    if (failed.length > 0) {
      console.log(`VERDICT ${failed.length} shaders could not be read: ${failed.join('; ')}`)
      return false
    }
    console.log(`VERDICT compiled: ${side.shaders.length} shaders of ${side.label}`)
    return true
  }
  // Two trees: each shader of either beside the other's, the same ones in a line
  const [before, after] = sides
  const byKey = list => new Map(list.filter(job => !job.result.error).map(job => [job.key, job]))
  const was = byKey(before.shaders)
  const now = byKey(after.shaders)
  const same = []
  const dearer = []
  console.log(`\n${after.label} against ${before.label}, the shaders whose assembly differs: each count before -> after (the change); fxc s is the seconds of each compile, read under whatever else the machine ran`)
  for (const key of new Set([...was.keys(), ...now.keys()])) {
    const a = was.get(key)?.result
    const b = now.get(key)?.result
    if (!a || !b) {
      console.log(`${key}: only in ${a ? before.label : after.label}`)
      continue
    }
    const deltas = HLSL_COLUMNS.map(([field]) => b[field] - a[field])
    const ops = new Set([...Object.keys(a.opcodes), ...Object.keys(b.opcodes)])
    const moved = [...ops].map(op => [op, (b.opcodes[op] ?? 0) - (a.opcodes[op] ?? 0)]).filter(([, change]) => change !== 0)
    if (deltas.every(change => change === 0) && moved.length === 0 && a.indexed === b.indexed) {
      same.push(key)
      continue
    }
    console.log(`${key}`)
    console.log(HLSL_COLUMNS.map(([field, title], at) => `${title} ${a[field]} -> ${b[field]}${deltas[at] ? ` (${deltas[at] > 0 ? '+' : ''}${deltas[at]})` : ''}`).join(', ') +
      `; fxc ${a.seconds.toFixed(1)} -> ${b.seconds.toFixed(1)} s${a.indexed !== b.indexed ? `; an indexed array of ${a.indexed} -> ${b.indexed}` : ''}`)
    console.log(`  the opcodes it gains and loses: ${moved.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]) || x[0].localeCompare(y[0])).map(([op, change]) => `${op} ${change > 0 ? '+' : ''}${change}`).join(', ')}`)
    if (opts.loops) {
      // Its long loops in the order written, before and after side by side where both keep as many
      const loopsBefore = loopLines(was.get(key))
      const loopsAfter = loopLines(now.get(key))
      if (loopsBefore.length === loopsAfter.length) {
        loopsBefore.forEach((loop, k) => console.log(`  the loop of ${loop.slots} -> ${loopsAfter[k].slots} slots: live into it ${loop.into} -> ${loopsAfter[k].into}, at the most inside ${loop.most} -> ${loopsAfter[k].most}`))
      } else {
        for (const loop of loopsBefore) console.log(`  before: ${loopText(loop)}`)
        for (const loop of loopsAfter) console.log(`  after: ${loopText(loop)}`)
      }
    }
    // Dearer: more temporaries, slots or divisions, or a branch the card kept now flattened
    const more = []
    if (b.temps > a.temps) more.push(`temps +${b.temps - a.temps}`)
    if (b.slots > a.slots) more.push(`slots +${b.slots - a.slots}`)
    if (b.divisions > a.divisions) more.push(`div +${b.divisions - a.divisions}`)
    if (b.branches < a.branches) more.push(`if ${b.branches - a.branches}`)
    if (more.length > 0) dearer.push(`${key} ${more.join(', ')}`)
  }
  console.log(`the same assembly in ${same.length} shaders${same.length > 0 && same.length <= 12 ? `: ${same.join(', ')}` : ''}`)
  if (failed.length > 0) {
    console.log(`VERDICT ${failed.length} shaders could not be read: ${failed.join('; ')}`)
    return false
  }
  if (dearer.length > 0) {
    console.log(`VERDICT ${after.label} costs more than ${before.label} in ${dearer.length} shaders: ${dearer.join('; ')}`)
    return false
  }
  console.log(`VERDICT ${after.label} costs no more than ${before.label}: no shader holds more temporaries, slots or divisions, or keeps fewer branches`)
  return true
}

const [command, ...rest] = process.argv.slice(2)
if (!['shaders', 'mirrors', 'step', 'disc', 'units', 'system', 'gas', 'seek', 'resume', 'views', 'hlsl', 'sheet'].includes(command)) {
  console.log(USAGE)
  process.exit(command ? 1 : 0)
}
// hlsl and sheet draw nothing
if (!['hlsl', 'sheet'].includes(command)) {
  podFirst(import.meta.url, { page: false })
}

let ok = false
try {
  if (command === 'hlsl') {
    ok = await hlsl(hlslOptions(rest))
    process.exit(ok ? 0 : 1)
  }
  if (command === 'sheet') {
    const { sheetSurvey } = await import('./lab/sheet.mjs')
    const { complete, held } = await sheetSurvey(sheetOptions(rest))
    console.log(`VERDICT lab.mjs sheet ${held ? 'held' : `did not hold${complete ? ' (the front complete)' : ''}`}`)
    process.exit(held ? 0 : 1)
  }
  if (command === 'shaders' && rest.length > 0 && !(rest.length === 2 && rest[0] === '--moved')) throw new Error('shaders takes --moved <commit> or nothing')
  const known = command === 'shaders' && rest.length > 0 ? await programsAt(rest[1]) : []
  // mirrors: the rows named, how many of each row's widest gaps are told, whether its programs are printed
  const names = command === 'mirrors' ? [...rest] : []
  const texts = names.includes('--text') ? (names.splice(names.indexOf('--text'), 1), true) : false
  const widest = names.includes('--widest') ? Number(names.splice(names.indexOf('--widest'), 2)[1]) : undefined
  if (widest !== undefined && !(widest >= 1)) throw new Error('--widest takes how many gaps to tell, 1 or more')
  if (names.some(name => name.startsWith('--'))) throw new Error(`mirrors has no option ${names.find(name => name.startsWith('--'))}`)
  const opts = command === 'step' ? stepOptions(rest) : ['disc', 'units', 'system', 'gas'].includes(command) ? discOptions(rest) : command === 'seek' ? seekOptions(rest) : command === 'resume' ? seekOptions(rest, RESUME_SCENES) : command === 'views' ? viewsOptions(rest) : null
  const script = await bundle()
  if (command === 'shaders' || command === 'mirrors') {
    await getReady(async () => {
      ok = command === 'shaders'
        ? await withBrowsers(1, script, async ([browser]) => {
          console.log(`building every program${known.length > 0 ? ` that reads otherwise than at ${rest[1].slice(0, 8)}` : ''} cold: the composite pass takes the longest, half a minute and more on a slow or a busy card`)
          return tellShaders(JSON.parse(await browser.evaluate(`lab.run.shaders(${JSON.stringify(known)})`)))
        })
        : await withBrowsers(mirrorBrowsers(names.length || Infinity), script, async browsers => tellMirrors(await mirrorsOver(browsers, names, { texts, widest }), { texts, widest }))
    })
    process.exit(ok ? 0 : 1)
  }
  const browser = await getReady(() => openBrowser())
  let release = null
  try {
    release = await takeTurn(`lab.mjs ${command}`)
    await browser.evaluate(script)
    console.log(`on ${await browser.evaluate('lab.card()')}`)
    if (command === 'disc') {
      ok = tellDisc({ ...JSON.parse(await browser.evaluate(`lab.run.disc(${JSON.stringify(opts)})`)), settings: opts.settings && JSON.stringify(opts.settings) })
    } else if (command === 'gas') {
      ok = tellGas(JSON.parse(await browser.evaluate(`lab.run.gas(${JSON.stringify(GAS_CASES)})`)))
    } else if (command === 'units') {
      ok = tellUnits(JSON.parse(await browser.evaluate(`lab.run.units(${JSON.stringify(opts)})`)))
    } else if (command === 'system' && opts.cost) {
      const scenes = []
      for (const [name, settings] of COST_SCENES) {
        scenes.push([name, JSON.parse(await browser.evaluate(`lab.run.system(${JSON.stringify({ counts: COST_COUNTS, settings: { ...settings, ...opts.settings }, ...opts.frames && { frames: opts.frames } })})`))])
      }
      ok = tellSystemCost(scenes)
    } else if (command === 'system') {
      const scenes = []
      for (const { settings, ...scene } of SYSTEM_SCENES) {
        const asked = { ...scene, ...opts.frames && { frames: opts.frames }, settings: { ...settings, ...opts.settings } }
        scenes.push({ ...scene, ...JSON.parse(await browser.evaluate(`lab.run.system(${JSON.stringify(asked)})`)) })
      }
      ok = tellSystem(scenes)
    } else if (command === 'seek') {
      const results = []
      for (const scene of opts) results.push({ ...JSON.parse(await browser.evaluate(`lab.run.seek(${JSON.stringify(scene)})`)), name: scene.name, waits: scene.waits })
      ok = tellSeek(results)
    } else if (command === 'resume') {
      const results = []
      for (const scene of opts) results.push({ ...JSON.parse(await browser.evaluate(`lab.run.resume(${JSON.stringify(scene)})`)), name: scene.name })
      ok = tellResume(results)
    } else if (command === 'views') {
      const results = []
      for (const { name, ...scene } of opts.scenes) {
        const asked = opts.cost ? `lab.run.viewsCost(${JSON.stringify({ ...scene, windows: COST_WINDOWS })})` : `lab.run.views(${JSON.stringify(scene)})`
        results.push({ name, ...JSON.parse(await browser.evaluate(asked)) })
      }
      ok = opts.cost ? tellViewsCost(results) : tellViews(results)
    } else {
      ok = tellStep(JSON.parse(await browser.evaluate(`lab.run.step(${JSON.stringify(opts)})`)))
    }
  } finally {
    release?.()
    await browser.close()
  }
} catch (error) {
  // esbuild's own errors say which file and line would not bundle
  for (const one of error.errors ?? []) console.error(`${one.location ? `${one.location.file}:${one.location.line}: ` : ''}${one.text}`)
  console.error(error.errors ? 'the page\'s side did not bundle' : String(error.message ?? error))
  console.log(`VERDICT lab.mjs ${command} did not run`)
}
process.exit(ok ? 0 : 1)
