# Render performance: the frame's pipeline and its invariants

The mechanics behind CLAUDE.md's "Render performance": how a frame is made, and for each invariant what holds
it and why. CLAUDE.md keeps the rules; read the invariant here before a change to the code it names.

## Frame pipeline

1. `renderFrame` reads both stores with `getState()`, applies the frame-rate cap (`nextFrameSlot`), derives
   `frameScale` from the real elapsed time and hands both stores to the scene as its `SceneInput`; `advance`
   assembles the frame from that input alone.
2. `render` steps the field on the graphics card: the step's vertex shader reads each particle's record from
   one buffer and transform feedback writes the next into a second (`FIELD_FLOATS` floats: its state, the
   clipped stroke it draws this frame and its side of the holes, the light it leaves in the photon ring, and
   how much of the frame its step's pieces did not cover). The main thread hands over the step's numbers as
   uniforms and sends up only the newborn, when the field grows, which the step first carries through their
   past (`settle`; docs/scene.md, "The field is born as the stream").
3. `render` draws the strokes from that buffer as instanced quads, a strip of four vertices each
   (`QUAD_VERTICES`), into a layer cleared for the frame, which the fade's one draw over the screen adds into
   a persistent scene FBO that holds the trails, in half floats of linear light, and the orbits' traces, the
   lattice and the flows into a layer of lines drawn anew; while something can stand in front of the holes, a
   front FBO and a front layer of lines sit beside them. One full-screen composite pass then does the lens,
   the blast's light, the title and the film look and lays the front layers over the holes; the space sheet is
   drawn over it while it is on.

## Invariants

- **The scene reads no store, no window and no clock.** `createScene` owns the field, the black hole and the
  renderer; a frame depends only on its `SceneInput` (settings, reduced motion, the device's tilt) with
  `frameScale` and `dt`. What the scene cannot make without the page it is handed by whoever makes the scene,
  the page or a film's render: the title's words as a sprite (`useTitle`, drawn by `title_draw.ts`), a
  planet's map (`setPlanetMap`), a shape's places (`setShape`). It keeps what it is handed for a renderer made
  later, and makes no canvas, waits for no font and reads no network, so the title changes at a frame and
  never at the moment a face loads; a new thing of that sort is handed the same way.
  `scripts/scene_kinds.mjs`, part of `pnpm lint`, holds it: no module `createScene` reaches reads `document`,
  `window`, a clock or the network, or imports a store, a component or a package. What plays out in time is a
  setting too: a supernova is read off the Blast Clock (`blast`, `src/lib/blast.ts`), a struck horizon off the
  Ringdown Clock (`ringing`, `ringdown.ts`), a title off how far it has arrived and left (`title`,
  `titleLeave`, `title_life.ts`), each a pure function of the settings, so the scene keeps no clock of its own
  and a film, the panel or an agent moves the clock. A new thing that happens over time joins them as a
  setting on a clock. The page keeps the loop, the frame-rate cap, input handling and every store write.
  Random numbers come from the scene's seeded generator (`src/lib/random.ts`), never `Math.random`, and the
  step draws its own from the particle's number, the step's number and the seed (`chance` in
  `step_chance.ts`), so one seed and one sequence of inputs draw the same frames, which is what lets a film
  render the scene in a plain loop.
- **The modules the scene reaches are laws or show**, each entered by name in `scripts/scene_kinds.mjs`,
  which `pnpm lint` runs. The laws are what moves matter and light (gravity, spin, the gas, the magnetic
  field, light) and the ground they stand on (numbers, colours, the camera); the show is what a film puts on
  the frame beside them (the shape the field gathers into, the title, the sky, a planet's map, the film look).
  A law's module imports no show's, by value or by type, and the show may read the laws. The few modules that
  put the two together are joints, named there with what each joins (`scene.ts`, the renderer, the step, the
  composite); a law imports no joint either, but for the imports listed there as waiting for a cut. A new
  module the scene imports gets its line there in the commit that adds it; a law that needs something of the
  show is handed it by a joint.
- **The per-frame path allocates nothing.** `frame`, `settings` and `composite` are created once with the
  scene, the page's `input` once in the effect, all mutated in place. New per-frame data becomes fields on
  these objects or preallocated typed arrays; no closure is made per frame. A number allocates too: V8 boxes
  one written to a module-level `let` at each write, and one handed to or returned by a function it does not
  fold into its caller. Per-frame scratch numbers live in a module's `Float64Array` (`sums`, `place` in
  `magnetosphere.ts`), reach hot helpers and come back through it, and a hot loop's body is written out in its
  function, never at a module's top level, which runs once, in the interpreter; `Math.hypot` of three takes
  their list too, and an index is never a negated number (`-0` throws the function's compiled code away). The
  heap's own counts miss it: count the young heap's collections over the frames with a `PerformanceObserver`
  of `gc` entries (`scripts/magnetosphere/lay_bench.mjs`), and `node --trace-deopt` names a function compiled
  and thrown away.
- **React never renders per frame.** The loop reads stores through `getState()` and writes only when a value
  changes, throttled: `measuredFps` every 500 ms. Every `set()` wakes every subscriber, `syncLoop` in the
  canvas included. A component that shows `measuredFps` is a leaf subscribed through a narrow selector
  (`MeasuredFps`); large components (`ControlPanel`) never subscribe to it. The film mode's time is reported a
  few times a second, and what follows it is a leaf too (the timeline's `Playhead` and `LaneValue`).
- **The first script carries the scene and Settings only.** The film and Mandelbrot modes are chunks of their
  own (`src/lib/mode_chunks.ts`), mounted the first time they open by `mode_shell.tsx`, which also holds what
  of them the page needs from the start (the Films button, the drop), and fetched in idle time a few seconds
  after the page starts. The film mode's timeline is a chunk again (`loadFilmTimeline`), fetched when it first
  opens. A new mode or dock joins them; a module that only a mode imports stays out of the page's own imports.
- **Opening Settings builds nothing.** `SettingsBody` is built once with the page, before the first frame, in
  a detached element the open panel attaches, since a long task while the scene runs makes the next frame
  jump. A category not on show stays mounted and hidden, every toggle is a leaf bound to its own setting, each
  slider subscribes to its own setting through `SettingSlider`, and `settings_persistence.ts` writes in idle
  time.
- **The field is the graphics card's**, and nothing of it is read back by a frame: only `scene.measure()`,
  asked on demand, reads its records (`read` in `field_feedback.ts`). The scene makes a particle only when the
  field grows (`spawnParticle`, sent up once, `fieldBorn`, and carried by the step through its past before its
  first frame, `settle`); after that the step's shader moves it, takes it at a horizon, makes it anew and
  draws its random numbers (`chance`). A new per-particle value is a float of the record (`FIELD_FLOATS`,
  `FIELD_VARYINGS` and the offsets in `step_record.ts`, `send` in `field_feedback.ts`). A new numeric step
  setting is a name in `STEP_KEYS` (`step_numbers.ts`), read in the shader as `s_<name>`, with its resting
  value in `createStepSettings`; they go up four to a vec4 of `u_step`, since a card keeps a whole vec4 for
  each element of an array of floats. An effect's own numbers, sent only while it is on, go packed into a
  uniform of their own (`u_ride`, `u_shape`, `u_gas`), and the part of the step that reads the uniform names
  its numbers once, in a list (`packed` in `step_numbers.ts`): the list gives each number its name in the
  shader (`shape_<name>`, `gas_<name>`), its place among the floats sent and the uniform's declaration, and
  the part's own function packs them (`fillShape`, `fillGas`), which `field_feedback.ts` sends. A uniform
  another program reads as well is named by its row instead (`u_ride`, a row of `RIDE_ROWS`, which the flows
  read too), and its function packs it by the row's names (`fillRide`, through `fill4`). No component of a
  packed uniform is read as `.x` or told by a comment alone. What a particle leaves for the rest of the scene
  goes out as the ring's light does: a value of its record that a pass adds into a texture (`lightRing`).
- **The step is its parts.** `field_step.ts` is the step's door and its join: it holds the shader's `main`,
  which picks the loop a particle takes, and joins the text of every law from a module of its own
  (`src/lib/step_*.ts`; its header maps each function to its part), in the order of what each reads of those
  before it. A part holds what is its own: its functions, its constants, the uniforms only it reads, a packed
  uniform's list and the function that packs it; a text two shaders read (the step and a census) is one
  exported text of its part. No part is over 400 lines (`scripts/step_parts.mjs`, part of `pnpm lint`, counts
  them): one that grows past that is cut by what its functions do, its text joined where it stood. The shader
  keeps no global but the particle's own record (`place`, `drift`, `look`, `segment`, `style`, `deposit`,
  `rushed`) and its random sequence: `main` hands a loop a `Stepped` to fill (`step_record.ts`: what became of
  the particle, and the stroke it is to draw) and hands that on to `rebirth` or to `stroke`, what a frame
  found of the gas is handed to the loop (`Gas`), and a function that adds to the stroke's shift is handed it.
  A loop is handed its `Stepped` and returns none: a struct a loop returned took the driver twice as long to
  compile (`docs/frame_cost.md`, "The step in parts"). Each loop is called in one place, `main`: a card's
  compiler writes a function out again wherever it is called, and a loop of a count it knows out again for
  each pass, so a loop over the holes runs to `holes`, a number it is not told (`docs/frame_cost.md`, "Kerr's
  law written out once"). What the page and the labs read of the step they import from `field_step.ts`.
- **Motion is frame-rate independent.** Per-frame motion is scaled by `frameScale` (relative to 60 Hz, capped
  at 6), seconds-based motion by `dt`; `src/lib/frame_pacing.ts` treats a one-off stall as a normal frame;
  trails keep e^(-rate frameScale) of their light a frame, the rate Trail Fade's for a 60 Hz frame
  (`trailRate`), their fade owed and taken in one draw once it comes to a halving (`trailCarried`). A particle
  is a disc sweeping a capsule over a frame and lays on it the light it gives off over the frame, whatever its
  speed: Light Energy for each device pixel of its disc and 60 Hz frame, times the frame's share of one and
  the mean of the trails' fade over it, so a trail holds the same light at any refresh rate, and strokes add,
  in linear light (`ONE, ONE`); a particle that stands still lays its light on its disc (docs/scene.md, "A
  particle's light adds"). Gravity is never scaled by the flight speed.
- **The composite shader is gated effect by effect.** It runs for every device pixel every frame, so each
  effect sits behind its uniform; with no clock running only the lens, the shadow, the ring, the background
  stars and, while something can stand in front of the holes, the front layers (`u_front`) do work. A new
  effect is gated the same way.
- **Uniforms go through the dirty-checked setters** `setUniform1f` to `setUniform4f`
  (`src/lib/gl_uniforms.ts`, which the renderer, the photons' and Sheet Marks' programs send through), and a
  packed one through its row. A vector whose components are numbers of their own (a radius, a share, a rate)
  is a row of a table beside its shader (`src/lib/uniform_rows.ts` says how; `LENS_ROWS`, `SHEET_ROWS`,
  `FLOW_ROWS` and the rest): the row declares it, gives the GLSL a name for each component
  (`u_ringLine_floor`, never `u_ringLine.x`) and types its send (`put2` to `put4`, each value after its
  component's name), so tsc stops a value sent in another's place and a packed uniform handed to a plain
  setter. A vector that is one thing throughout (a place, a direction, a colour) is declared as it is and sent
  whole. A new uniform of the composite is a row of its part's table (`composite_*.ts`), or is declared among
  its part's in `composite_shader.ts` and named in `COMPOSITE_UNIFORMS`. The texture units are fixed, a row
  each of `TEXTURE_UNITS` in `src/lib/texture_units.ts`, which says what stands on each and where tsc refuses
  a number used twice: a new texture takes its unit there, and no module writes a unit's number. A texture the
  field's step or a line program reads is sent before the step, not in the composite pass alone, which a frame
  that is not shown skips.
- **Every GL resource is created inside `createParticleRenderer`** (its programs by `startRendererPrograms`,
  which it calls when it is given none), so `webglcontextrestored` rebuilds it all; a new texture or buffer
  belongs there. The field's two buffers grow ×1.5 and carry over what they hold (`reserve` in
  `field_feedback.ts`); the orbits' rows are refilled with `bufferSubData`. The resolution follows
  `PIXEL_BUDGET` (4.5 M device pixels), with `MAX_PIXEL_RATIO` 2. A resize is coalesced into one rAF and
  reallocates only GPU targets, keeping the field, since world coordinates do not depend on the viewport. The
  copies a film keeps to seek to (`save` in the renderer) are made by it and go with its context; what the
  renderer carries from one frame to the next joins them (`docs/films.md`, "Every film seeks").
- **The page never waits for a shader.** A cold compile of the composite takes seconds on Windows (ANGLE on
  D3D11), so programs are handed to the driver together and asked about only after (`startProgram`, then
  `finishProgram`, in `gl_program.ts`), and the page makes the renderer once the driver is done
  (`scene.ready()`, `rendererProgramsDone`), staying live meanwhile; a film's render waits for them
  (`ready(true)`). A program built only when an effect first turns on is started by the renderer's `prepare`,
  which the page calls a few seconds after the scene is up, so turning the effect on finds it compiled. A new
  program joins `startRendererPrograms`, or `prepare` when it is built on first use. A program that only does
  faster what another already does stays out of the programs a first frame waits for, starts when it would pay
  or in `prepare`, and is waited for by nothing, a render's included: the step of the newborn's past (many
  steps a draw, half a minute and more of cold compile) starts with a long past or in `prepare`, and the past
  takes the frame's step until the driver has it (`startPast` in `field_feedback.ts`).
- **The loop runs only while it is visible**: `syncLoop` stops it while the scene is paused, the tab is
  hidden or the WebGL context is lost.
- **The renderer calls WebGL2 directly**; a browser without it gets the message in `particle_canvas.tsx`. The
  composite pass and the sheet are GLSL ES 1.00, which WebGL2 compiles as it is; the field's step and the
  passes of the ring's light are GLSL ES 3.00, which transform feedback asks for, and so are the programs that
  fade and stamp strokes, which write two targets in one draw (their vertex shaders are written as the others
  are and read as 3.00 through `MODERN_VERTEX`).
